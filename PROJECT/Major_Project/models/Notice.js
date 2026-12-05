// models/Notice.js - Schema for College Notices
const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    category: {
      type: String,
      required: true,
      enum: ['Examination', 'Holiday', 'Placement', 'Admission', 'General'],
      default: 'General',
    },
    department: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'General',
    },
    attachmentUrl: {
      type: String,
      trim: true,
      maxlength: 300, // Store only external link (no files inside MongoDB)
      default: null,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    isUrgent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Auto-delete old notices after 180 days to save 500 MB free MongoDB space
noticeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 15552000 });
noticeSchema.index({ category: 1 });

module.exports = mongoose.model('Notice', noticeSchema);
