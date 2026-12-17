const express = require('express');
const { adminOnly, protect } = require('../middleware/auth');
const { getIssueStats } = require('../store');

const router = express.Router();

router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    return res.json(await getIssueStats());
  } catch (error) {
    return next(error);
  }
});

module.exports = router;