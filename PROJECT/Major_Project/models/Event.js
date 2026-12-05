// models/Event.js - Schema for Campus Events
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    eventDate: {
      type: Date,
      required: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'General',
    },
    posterUrl: {
      type: String,
      trim: true,
      maxlength: 300, // External image URL only
      default: null,
    },
    maxSeats: {
      type: Number,
      default: 200,
      min: 1,
      max: 5000,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Index for sorting upcoming events quickly
eventSchema.index({ eventDate: 1 });

module.exports = mongoose.model('Event', eventSchema);
