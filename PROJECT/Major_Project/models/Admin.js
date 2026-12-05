// models/Admin.js - Schema for Admin login accounts
const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      unique: true, // No two admins can have the same email
      lowercase: true,
      trim: true,
      maxlength: 100,
    },
    password: {
      type: String,
      required: true,
      minlength: 6, // Stored as bcrypt hashed password
    },
    department: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Administration',
    },
    role: {
      type: String,
      enum: ['superadmin', 'coordinator'],
      default: 'coordinator',
    },
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt
);

module.exports = mongoose.model('Admin', adminSchema);
