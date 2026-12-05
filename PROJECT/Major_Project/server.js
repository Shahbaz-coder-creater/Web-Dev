// server.js - Main starting file for the Express backend server
require('dotenv').config(); // Load variables from .env file

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDatabase = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const noticeRoutes = require('./routes/noticeRoutes');
const eventRoutes = require('./routes/eventRoutes');

// Step 1: Connect to MongoDB Atlas database
connectDatabase();

const app = express();

// Step 2: Basic middlewares
app.use(cors());
app.use(express.json({ limit: '100kb' })); // Limit request body size to protect database

// Step 3: API Routes
app.use('/api/auth', authRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/events', eventRoutes);

// Step 4: Serve frontend files from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// Step 5: Send index.html if user visits any unknown non-API page
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API route not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Step 6: Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('Server running on http://localhost:' + PORT);
});
