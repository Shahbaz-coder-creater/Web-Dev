// routes/eventRoutes.js - APIs for Campus Events and Student Registrations
const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { verifyAdminToken } = require('../middleware/authMiddleware');

// API 1: Get all events along with seat counts (Public)
router.get('/', async (req, res) => {
  try {
    const search = req.query.search;
    const upcoming = req.query.upcoming;

    const filter = { isActive: true };
    if (upcoming === 'true') {
      filter.eventDate = { $gte: new Date() };
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { venue: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
      ];
    }

    const events = await Event.find(filter)
      .sort({ eventDate: 1 }) // Soonest event first
      .populate('createdBy', 'name department');

    // Count registered students for each event
    const eventList = [];
    for (const event of events) {
      const registeredCount = await Registration.countDocuments({ eventId: event._id });
      const eventData = event.toObject();
      eventData.registeredCount = registeredCount;
      eventData.availableSeats = event.maxSeats - registeredCount;
      eventData.isFull = registeredCount >= event.maxSeats;
      eventList.push(eventData);
    }

    res.json({ success: true, count: eventList.length, data: eventList });
  } catch (error) {
    console.log('Get events error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API 2: Create a new event (Admin only)
router.post('/', verifyAdminToken, async (req, res) => {
  try {
    const title = req.body.title;
    const description = req.body.description;
    const eventDate = req.body.eventDate;
    const venue = req.body.venue;
    const department = req.body.department || 'General';
    const posterUrl = req.body.posterUrl || null;
    const maxSeats = req.body.maxSeats || 200;

    if (!title || !description || !eventDate || !venue) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, date, and venue are required',
      });
    }

    const newEvent = await Event.create({
      title: title,
      description: description,
      eventDate: new Date(eventDate),
      venue: venue,
      department: department,
      posterUrl: posterUrl,
      maxSeats: maxSeats,
      createdBy: req.admin._id,
    });

    await newEvent.populate('createdBy', 'name department');
    const eventData = newEvent.toObject();
    eventData.registeredCount = 0;
    eventData.availableSeats = newEvent.maxSeats;

    res.status(201).json({ success: true, data: eventData });
  } catch (error) {
    console.log('Create event error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// API 3: Update an event (Admin only)
router.put('/:id', verifyAdminToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (req.body.title) event.title = req.body.title;
    if (req.body.description) event.description = req.body.description;
    if (req.body.eventDate) event.eventDate = new Date(req.body.eventDate);
    if (req.body.venue) event.venue = req.body.venue;
    if (req.body.department !== undefined) event.department = req.body.department;
    if (req.body.posterUrl !== undefined) event.posterUrl = req.body.posterUrl;
    if (req.body.maxSeats) event.maxSeats = req.body.maxSeats;
    if (req.body.isActive !== undefined) event.isActive = req.body.isActive;

    await event.save();
    await event.populate('createdBy', 'name department');

    const registeredCount = await Registration.countDocuments({ eventId: event._id });
    const eventData = event.toObject();
    eventData.registeredCount = registeredCount;
    eventData.availableSeats = event.maxSeats - registeredCount;

    res.json({ success: true, data: eventData });
  } catch (error) {
    console.log('Update event error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
});

// API 4: Delete an event and all its student registrations (Admin only)
router.delete('/:id', verifyAdminToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Delete linked student registrations first, then delete the event
    const deletedResult = await Registration.deleteMany({ eventId: event._id });
    await event.deleteOne();

    res.json({
      success: true,
      message: 'Event deleted and ' + deletedResult.deletedCount + ' registration(s) removed.',
    });
  } catch (error) {
    console.log('Delete event error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API 5: Register a student for an event (Public)
router.post('/:id/register', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event || !event.isActive) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const studentName = req.body.studentName;
    const studentId = req.body.studentId;
    const course = req.body.course;
    const email = req.body.email;

    if (!studentName || !studentId || !course || !email) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    // Check if seats are still available
    const registeredCount = await Registration.countDocuments({ eventId: event._id });
    if (registeredCount >= event.maxSeats) {
      return res.status(400).json({
        success: false,
        message: 'Event is full. No seats available.',
      });
    }

    const registration = await Registration.create({
      eventId: event._id,
      studentName: studentName.trim(),
      studentId: studentId.trim().toUpperCase(),
      course: course.trim(),
      email: email.trim().toLowerCase(),
    });

    res.status(201).json({
      success: true,
      message: 'Successfully registered for ' + event.title,
      data: registration,
    });
  } catch (error) {
    console.log('Registration error:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this event.',
      });
    }
    res.status(400).json({ success: false, message: error.message });
  }
});

// API 6: View all registered students for an event (Admin only)
router.get('/:id/registrations', verifyAdminToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const registrationList = await Registration.find({ eventId: event._id }).sort({
      createdAt: -1,
    });

    res.json({
      success: true,
      event: { title: event.title, eventDate: event.eventDate },
      count: registrationList.length,
      data: registrationList,
    });
  } catch (error) {
    console.log('Get registrations error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
