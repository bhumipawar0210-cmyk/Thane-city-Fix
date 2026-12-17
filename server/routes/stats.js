const express = require('express');
const { adminOnly, protect } = require('../middleware/auth');
const { readStore } = require('../store');

const router = express.Router();
const categories = ['Pothole', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Other'];

router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const { issues } = await readStore();
    const byCategory = Object.fromEntries(categories.map((category) => [
      category,
      issues.filter((issue) => issue.category === category).length,
    ]));
    return res.json({
      total: issues.length,
      pending: issues.filter((issue) => issue.status === 'Pending').length,
      inProgress: issues.filter((issue) => issue.status === 'In Progress').length,
      resolved: issues.filter((issue) => issue.status === 'Resolved').length,
      byCategory,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;