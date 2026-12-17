const express = require('express');
const path = require('path');
const multer = require('multer');
const { protect, adminOnly } = require('../middleware/auth');
const {
  createIssue,
  deleteIssue,
  listIssues,
  toggleIssueUpvote,
  updateIssueStatus,
} = require('../store');

const router = express.Router();
const categories = ['Pothole', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Other'];
const statuses = ['Pending', 'In Progress', 'Resolved'];
const upload = multer({
  dest: path.join(__dirname, '..', 'uploads'),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get('/', async (req, res, next) => {
  try {
    return res.json(await listIssues({
      search: typeof req.query.search === 'string' ? req.query.search : '',
      category: typeof req.query.category === 'string' ? req.query.category : '',
      status: typeof req.query.status === 'string' ? req.query.status : '',
      area: typeof req.query.area === 'string' ? req.query.area : '',
    }));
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

    const issue = await createIssue({
      title,
      description,
      category,
      area,
      address: typeof req.body.address === 'string' ? req.body.address.trim() : '',
      image: req.file ? req.file.filename : '',
    }, req.user.id);

    if (!issue) return res.status(401).json({ message: 'Please login again to report an issue.' });
    return res.status(201).json(issue);
  } catch (error) {
    return next(error);
  }
});

router.put('/:id/upvote', protect, async (req, res, next) => {
  try {
    const issue = await toggleIssueUpvote(req.params.id, req.user.id);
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
    const issue = await updateIssueStatus(
      req.params.id,
      req.body.status,
      typeof req.body.adminRemark === 'string' ? req.body.adminRemark.trim() : ''
    );
    if (!issue) return res.status(404).json({ message: 'Issue not found.' });
    return res.json(issue);
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const removed = await deleteIssue(req.params.id);
    if (!removed) return res.status(404).json({ message: 'Issue not found.' });
    return res.json({ message: 'Issue deleted.' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;