const express = require('express');
const crypto = require('crypto');
const path = require('path');
const multer = require('multer');
const { protect, adminOnly } = require('../middleware/auth');
const { readStore, updateStore } = require('../store');

const router = express.Router();
const categories = ['Pothole', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Other'];
const statuses = ['Pending', 'In Progress', 'Resolved'];
const upload = multer({
  dest: path.join(__dirname, '..', 'uploads'),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get('/', async (req, res, next) => {
  try {
    const data = await readStore();
    const search = typeof req.query.search === 'string' ? req.query.search.toLowerCase() : '';
    const { category, status, area } = req.query;
    const issues = data.issues
      .filter((issue) => !search || issue.title.toLowerCase().includes(search))
      .filter((issue) => !category || issue.category === category)
      .filter((issue) => !status || issue.status === status)
      .filter((issue) => !area || issue.area === area)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return res.json(issues);
  } catch (error) {
    return next(error);
  }
});

router.post('/', protect, upload.single('image'), async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const category = req.body.category;
    const area = typeof req.body.area === 'string' ? req.body.area.trim() : '';
    if (!title || !description || !categories.includes(category) || !area) {
      return res.status(400).json({ message: 'Enter a title, description, category, and area.' });
    }

    const issue = await updateStore((data) => {
      const reporter = data.users.find((user) => user._id === req.user.id);
      if (!reporter) return null;

      const created = {
        _id: crypto.randomUUID(),
        title,
        description,
        category,
        area,
        address: typeof req.body.address === 'string' ? req.body.address.trim() : '',
        image: req.file ? req.file.filename : '',
        status: 'Pending',
        adminRemark: '',
        upvotes: [],
        reportedBy: { _id: reporter._id, name: reporter.name },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      data.issues.push(created);
      return created;
    });

    if (!issue) return res.status(401).json({ message: 'Please login again to report an issue.' });
    return res.status(201).json(issue);
  } catch (error) {
    return next(error);
  }
});

router.put('/:id/upvote', protect, async (req, res, next) => {
  try {
    const issue = await updateStore((data) => {
      const current = data.issues.find((item) => item._id === req.params.id);
      if (!current) return null;
      const userIndex = current.upvotes.indexOf(req.user.id);
      if (userIndex === -1) current.upvotes.push(req.user.id);
      else current.upvotes.splice(userIndex, 1);
      current.updatedAt = new Date().toISOString();
      return current;
    });
    if (!issue) return res.status(404).json({ message: 'Issue not found.' });
    return res.json(issue);
  } catch (error) {
    return next(error);
  }
});

router.put('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    if (!statuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Choose a valid issue status.' });
    }
    const issue = await updateStore((data) => {
      const current = data.issues.find((item) => item._id === req.params.id);
      if (!current) return null;
      current.status = req.body.status;
      current.adminRemark = typeof req.body.adminRemark === 'string' ? req.body.adminRemark.trim() : '';
      current.updatedAt = new Date().toISOString();
      return current;
    });
    if (!issue) return res.status(404).json({ message: 'Issue not found.' });
    return res.json(issue);
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const removed = await updateStore((data) => {
      const index = data.issues.findIndex((issue) => issue._id === req.params.id);
      if (index === -1) return false;
      data.issues.splice(index, 1);
      return true;
    });
    if (!removed) return res.status(404).json({ message: 'Issue not found.' });
    return res.json({ message: 'Issue deleted.' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;