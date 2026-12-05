// middleware/authMiddleware.js - Checks if the admin is logged in using JWT token
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

async function verifyAdminToken(req, res, next) {
  // Read "Authorization: Bearer <token>" header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Please login as admin first',
    });
  }

  // Get the token part after "Bearer "
  const token = authHeader.split(' ')[1];

  try {
    // Verify the token using our secret key
    const decodedData = jwt.verify(token, process.env.JWT_SECRET);

    // Find admin in database (hide password)
    const admin = await Admin.findById(decodedData.id).select('-password');
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin account not found',
      });
    }

    req.admin = admin;
    next(); // Allow request to continue
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Session expired. Please login again',
    });
  }
}

module.exports = { verifyAdminToken };
