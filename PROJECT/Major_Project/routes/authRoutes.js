// routes/authRoutes.js - Admin Login and Setup APIs
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

// API 1: Admin Login (POST /api/auth/login)
router.post('/login', async (req, res) => {
  try {
    const email = req.body.email;
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Find admin by email
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if password matches the hashed password in MongoDB
    const isPasswordCorrect = await bcrypt.compare(password, admin.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Create a JWT login token valid for 12 hours
    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, {
      expiresIn: '12h',
    });

    res.json({
      success: true,
      token: token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        department: admin.department,
        role: admin.role,
      },
    });
  } catch (error) {
    console.log('Login error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API 2: Create or Update Super Admin (POST /api/auth/setup)
router.post('/setup', async (req, res) => {
  try {
    const authKey = req.body.authKey;
    const name = req.body.name;
    const email = req.body.email;
    const password = req.body.password;
    const department = req.body.department;

    // Verify secret setup key from .env
    if (!authKey || authKey !== process.env.ADMIN_AUTH_KEY) {
      return res.status(403).json({
        success: false,
        message: 'Invalid authorization key',
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      });
    }

    // Encrypt password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if admin with this email already exists
    let admin = await Admin.findOne({ email: email.toLowerCase() });

    if (admin) {
      admin.name = name;
      admin.password = hashedPassword;
      admin.department = department || 'Administration';
      admin.role = 'superadmin';
      await admin.save();

      return res.json({
        success: true,
        message: 'Admin account updated successfully',
      });
    }

    // Otherwise create a new Super Admin
    admin = await Admin.create({
      name: name,
      email: email.toLowerCase(),
      password: hashedPassword,
      department: department || 'Administration',
      role: 'superadmin',
    });

    res.status(201).json({
      success: true,
      message: 'Super Admin created successfully',
      adminId: admin._id,
    });
  } catch (error) {
    console.log('Setup error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API 3: Check current logged-in Admin (GET /api/auth/me)
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decodedData = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decodedData.id).select('-password');
    if (!admin) {
      return res.status(401).json({ success: false });
    }
    res.json({ success: true, admin: admin });
  } catch (error) {
    res.status(401).json({ success: false });
  }
});

module.exports = router;
