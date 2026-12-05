// routes/noticeRoutes.js - APIs to view, add, edit, and delete Notices
const express = require('express');
const router = express.Router();
const Notice = require('../models/Notice');
const { verifyAdminToken } = require('../middleware/authMiddleware');

// API 1: Get all notices (Public - for Students & Admin)
router.get('/', async (req, res) => {
  try {
    const category = req.query.category;
    const search = req.query.search;
    const limit = Number(req.query.limit) || 50;

    // Build filter object
    const filter = {};
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
      ];
    }

    const totalNotices = await Notice.countDocuments(filter);
    const noticeList = await Notice.find(filter)
      .sort({ createdAt: -1 }) // Show newest notices first
      .limit(limit)
      .populate('postedBy', 'name department');

    res.json({
      success: true,
      count: noticeList.length,
      total: totalNotices,
      data: noticeList,
    });
  } catch (error) {
    console.log('Get notices error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API 2: Create a new notice (Admin only)
router.post('/', verifyAdminToken, async (req, res) => {
  try {
    const title = req.body.title;
    const description = req.body.description;
    const category = req.body.category || 'General';
    const department = req.body.department || 'General';
    const attachmentUrl = req.body.attachmentUrl || null;
    const isUrgent = req.body.isUrgent || false;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required',
      });
    }

    const newNotice = await Notice.create({
      title: title,
      description: description,
      category: category,
      department: department,
      attachmentUrl: attachmentUrl,
      isUrgent: isUrgent,
      postedBy: req.admin._id,
    });

    await newNotice.populate('postedBy', 'name department');
    res.status(201).json({ success: true, data: newNotice });
  } catch (error) {
    console.log('Create notice error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// API 3: Update a notice (Admin only)
router.put('/:id', verifyAdminToken, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    if (req.body.title) notice.title = req.body.title;
    if (req.body.description) notice.description = req.body.description;
    if (req.body.category) notice.category = req.body.category;
    if (req.body.department !== undefined) notice.department = req.body.department;
    if (req.body.attachmentUrl !== undefined) notice.attachmentUrl = req.body.attachmentUrl;
    if (req.body.isUrgent !== undefined) notice.isUrgent = req.body.isUrgent;

    await notice.save();
    await notice.populate('postedBy', 'name department');
    res.json({ success: true, data: notice });
  } catch (error) {
    console.log('Update notice error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// API 4: Delete a notice (Admin only)
router.delete('/:id', verifyAdminToken, async (req, res) => {
  try {
    const deletedNotice = await Notice.findByIdAndDelete(req.params.id);
    if (!deletedNotice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    res.json({ success: true, message: 'Notice deleted successfully' });
  } catch (error) {
    console.log('Delete notice error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
