require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/user');
const Issue = require('./models/issue');
const { updateStore } = require('./store');

const adminEmail = process.env.ADMIN_EMAIL || 'admin@thanefix.local';
const adminPassword = crypto.randomBytes(18).toString('hex');
const sampleIssues = [
  ['Large pothole near Majiwada junction', 'Deep pothole causing accidents for two-wheelers.', 'Pothole', 'Majiwada', 'Pending'],
  ['Garbage not collected for 5 days', 'Garbage pile near the society gate is smelling badly.', 'Garbage', 'Naupada', 'In Progress'],
  ['Water pipe leakage on main road', 'Clean water is being wasted daily since a week.', 'Water Leakage', 'Kopri', 'Resolved'],
  ['Streetlight not working', 'Whole lane is dark at night, unsafe for women.', 'Streetlight', 'Vartak Nagar', 'Pending'],
  ['Blocked drainage after rain', 'Water logging on road due to blocked drain.', 'Drainage', 'Ghodbunder Road', 'In Progress'],
  ['Road damaged near Wagle Estate', 'Multiple potholes after monsoon.', 'Pothole', 'Wagle Estate', 'Pending'],
  ['Overflowing dustbin at market', 'Dustbin overflowing, attracting stray animals.', 'Garbage', 'Kalwa', 'Resolved'],
  ['Broken streetlight pole', 'Pole is tilted and may fall.', 'Streetlight', 'Mumbra', 'Pending'],
  ['Sewage water on road', 'Sewage overflowing near bus stop.', 'Drainage', 'Majiwada', 'Pending'],
  ['Water leakage near school', 'Pipeline burst near school entrance.', 'Water Leakage', 'Naupada', 'In Progress'],
];

async function seedMongo(passwordHash) {
  await mongoose.connect(process.env.MONGO_URI);
  let admin = await User.findOne({ email: adminEmail.toLowerCase() });
  const createdAdmin = !admin;
  if (!admin) {
    admin = await User.create({
      name: 'ThaneFix Admin',
      email: adminEmail.toLowerCase(),
      password: passwordHash,
      role: 'admin',
    });
  }

  if (await Issue.countDocuments() === 0) {
    await Issue.insertMany(sampleIssues.map(([title, description, category, area, status]) => ({
      title,
      description,
      category,
      area,
      address: `${area}, Thane`,
      status,
      adminRemark: status === 'Resolved' ? 'Issue fixed by ward team.' : status === 'In Progress' ? 'Team assigned.' : '',
      upvotes: [],
      reportedBy: admin._id,
    })));
  }

  const issueCount = await Issue.countDocuments();
  await mongoose.disconnect();
  return { createdAdmin, issueCount };
}

async function seedLocal(passwordHash) {
  return updateStore((data) => {
    let admin = data.users.find((user) => user.email === adminEmail.toLowerCase());
    const createdAdmin = !admin;
    if (!admin) {
      admin = {
        _id: crypto.randomUUID(),
        name: 'ThaneFix Admin',
        email: adminEmail.toLowerCase(),
        password: passwordHash,
        role: 'admin',
        createdAt: new Date().toISOString(),
      };
      data.users.push(admin);
    }

    if (data.issues.length === 0) {
      const now = new Date().toISOString();
      data.issues.push(...sampleIssues.map(([title, description, category, area, status]) => ({
        _id: crypto.randomUUID(),
        title,
        description,
        category,
        area,
        address: `${area}, Thane`,
        image: '',
        status,
        adminRemark: status === 'Resolved' ? 'Issue fixed by ward team.' : status === 'In Progress' ? 'Team assigned.' : '',
        upvotes: [],
        reportedBy: { _id: admin._id, name: admin.name },
        createdAt: now,
        updatedAt: now,
      })));
    }

    return { createdAdmin, issueCount: data.issues.length };
  });
}

(async () => {
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  const result = process.env.MONGO_URI
    ? await seedMongo(passwordHash)
    : await seedLocal(passwordHash);

  if (result.createdAdmin) {
    console.log(`Admin login: ${adminEmail.toLowerCase()} / ${adminPassword}`);
  } else {
    console.log(`Admin ${adminEmail.toLowerCase()} already exists; password was not changed.`);
  }
  console.log(`Local store seeded with ${result.issueCount} issues.`);
})().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
