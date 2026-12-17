const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const mongoose = require('mongoose');
const User = require('./models/user');
const Issue = require('./models/issue');

const dataDirectory = process.env.THANEFIX_DATA_DIR || path.join(__dirname, 'data');
const dataFile = path.join(dataDirectory, 'store.json');
const secretFile = path.join(dataDirectory, 'jwt-secret');
let pendingWrite = Promise.resolve();
let generatedSecret;
const categories = ['Pothole', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Other'];

const emptyStore = () => ({ users: [], issues: [] });

async function loadStore() {
  try {
    const data = JSON.parse(await fs.readFile(dataFile, 'utf8'));
    if (!Array.isArray(data.users) || !Array.isArray(data.issues)) {
      throw new Error('Local data store has an invalid format.');
    }
    return data;
  } catch (error) {
    if (error.code === 'ENOENT') return emptyStore();
    throw error;
  }
}

async function readStore() {
  await pendingWrite;
  return loadStore();
}

async function updateStore(update) {
  const operation = pendingWrite.then(async () => {
    const data = await loadStore();
    const result = await update(data);
    await fs.mkdir(dataDirectory, { recursive: true });
    const temporaryFile = dataFile + '.tmp';
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(temporaryFile, dataFile);
    return result;
  });
  pendingWrite = operation.then(() => undefined, () => undefined);
  return operation;
}

async function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!generatedSecret) {
    generatedSecret = (async () => {
      await fs.mkdir(dataDirectory, { recursive: true });
      try {
        return await fs.readFile(secretFile, 'utf8');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }

      const secret = crypto.randomBytes(48).toString('hex');
      try {
        await fs.writeFile(secretFile, secret, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
        return secret;
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        return fs.readFile(secretFile, 'utf8');
      }
    })();
  }
  return generatedSecret;
}

function mongoEnabled() {
  if (!process.env.MONGO_URI) return false;
  if (mongoose.connection.readyState !== 1) {
    throw new Error('MongoDB is configured but not connected.');
  }
  return true;
}

function serializeUser(user) {
  if (!user) return null;
  const result = user.toObject ? user.toObject() : user;
  return { ...result, _id: String(result._id) };
}

function serializeIssue(issue) {
  if (!issue) return null;
  const result = issue.toObject ? issue.toObject() : issue;
  const reporter = result.reportedBy;
  return {
    ...result,
    _id: String(result._id),
    upvotes: (result.upvotes || []).map(String),
    reportedBy: reporter
      ? { _id: String(reporter._id || reporter), name: reporter.name || '' }
      : null,
  };
}

async function registerUser({ name, email, password }) {
  if (mongoEnabled()) {
    try {
      return { user: serializeUser(await User.create({ name, email, password, role: 'citizen' })) };
    } catch (error) {
      if (error.code === 11000) return { duplicate: true };
      throw error;
    }
  }

  return updateStore((data) => {
    if (data.users.some((user) => user.email === email)) return { duplicate: true };
    const user = {
      _id: crypto.randomUUID(),
      name,
      email,
      password,
      role: 'citizen',
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    return { user };
  });
}

async function findUserByEmail(email) {
  if (mongoEnabled()) return serializeUser(await User.findOne({ email }));
  const data = await readStore();
  return data.users.find((user) => user.email === email) || null;
}

async function findUserById(id) {
  if (mongoEnabled()) return serializeUser(await User.findById(id));
  const data = await readStore();
  return data.users.find((user) => user._id === id) || null;
}

async function createIssue(fields, reporterId) {
  if (mongoEnabled()) {
    const issue = await Issue.create({ ...fields, reportedBy: reporterId });
    await issue.populate('reportedBy', 'name');
    return serializeIssue(issue);
  }

  return updateStore((data) => {
    const reporter = data.users.find((user) => user._id === reporterId);
    if (!reporter) return null;
    const now = new Date().toISOString();
    const issue = {
      _id: crypto.randomUUID(),
      ...fields,
      status: 'Pending',
      adminRemark: '',
      upvotes: [],
      reportedBy: { _id: reporter._id, name: reporter.name },
      createdAt: now,
      updatedAt: now,
    };
    data.issues.push(issue);
    return issue;
  });
}

async function listIssues(filters) {
  if (mongoEnabled()) {
    const query = {};
    if (filters.search) {
      const escapedSearch = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.title = { $regex: escapedSearch, $options: 'i' };
    }
    if (filters.category) query.category = filters.category;
    if (filters.status) query.status = filters.status;
    if (filters.area) query.area = filters.area;
    const issues = await Issue.find(query).sort({ createdAt: -1 }).populate('reportedBy', 'name').lean();
    return issues.map(serializeIssue);
  }

  const data = await readStore();
  return data.issues
    .filter((issue) => !filters.search || issue.title.toLowerCase().includes(filters.search.toLowerCase()))
    .filter((issue) => !filters.category || issue.category === filters.category)
    .filter((issue) => !filters.status || issue.status === filters.status)
    .filter((issue) => !filters.area || issue.area === filters.area)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function toggleIssueUpvote(issueId, userId) {
  if (mongoEnabled()) {
    const issue = await Issue.findById(issueId);
    if (!issue) return null;
    const alreadyVoted = issue.upvotes.some((id) => String(id) === userId);
    if (alreadyVoted) issue.upvotes.pull(userId);
    else issue.upvotes.push(userId);
    issue.updatedAt = new Date();
    await issue.save();
    await issue.populate('reportedBy', 'name');
    return serializeIssue(issue);
  }

  return updateStore((data) => {
    const issue = data.issues.find((item) => item._id === issueId);
    if (!issue) return null;
    const index = issue.upvotes.indexOf(userId);
    if (index === -1) issue.upvotes.push(userId);
    else issue.upvotes.splice(index, 1);
    issue.updatedAt = new Date().toISOString();
    return issue;
  });
}

async function updateIssueStatus(issueId, status, adminRemark) {
  if (mongoEnabled()) {
    const issue = await Issue.findByIdAndUpdate(
      issueId,
      { status, adminRemark },
      { new: true, runValidators: true }
    ).populate('reportedBy', 'name');
    return serializeIssue(issue);
  }

  return updateStore((data) => {
    const issue = data.issues.find((item) => item._id === issueId);
    if (!issue) return null;
    issue.status = status;
    issue.adminRemark = adminRemark;
    issue.updatedAt = new Date().toISOString();
    return issue;
  });
}

async function deleteIssue(issueId) {
  if (mongoEnabled()) return Boolean(await Issue.findByIdAndDelete(issueId));
  return updateStore((data) => {
    const index = data.issues.findIndex((issue) => issue._id === issueId);
    if (index === -1) return false;
    data.issues.splice(index, 1);
    return true;
  });
}

async function getIssueStats() {
  if (mongoEnabled()) {
    const [total, statuses, categoryCounts] = await Promise.all([
      Issue.countDocuments(),
      Issue.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Issue.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);
    const byStatus = Object.fromEntries(statuses.map(({ _id, count }) => [_id, count]));
    const byCategory = Object.fromEntries(categories.map((category) => [category, 0]));
    categoryCounts.forEach(({ _id, count }) => { byCategory[_id] = count; });
    return {
      total,
      pending: byStatus.Pending || 0,
      inProgress: byStatus['In Progress'] || 0,
      resolved: byStatus.Resolved || 0,
      byCategory,
    };
  }

  const { issues } = await readStore();
  const byCategory = Object.fromEntries(categories.map((category) => [
    category,
    issues.filter((issue) => issue.category === category).length,
  ]));
  return {
    total: issues.length,
    pending: issues.filter((issue) => issue.status === 'Pending').length,
    inProgress: issues.filter((issue) => issue.status === 'In Progress').length,
    resolved: issues.filter((issue) => issue.status === 'Resolved').length,
    byCategory,
  };
}

module.exports = {
  createIssue,
  deleteIssue,
  findUserByEmail,
  findUserById,
  getIssueStats,
  getJwtSecret,
  listIssues,
  readStore,
  registerUser,
  toggleIssueUpvote,
  updateIssueStatus,
  updateStore,
};
