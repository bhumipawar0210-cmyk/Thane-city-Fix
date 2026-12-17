const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ['Pothole', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Other'],
      required: true,
    },
    area: { type: String, required: true },
    address: { type: String, default: '' },
    image: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'In Progress', 'Resolved'], default: 'Pending' },
    adminRemark: { type: String, default: '' },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Issue', issueSchema);