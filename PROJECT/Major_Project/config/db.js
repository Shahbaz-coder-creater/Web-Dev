// config/db.js - Connects our app to MongoDB Atlas database
const mongoose = require('mongoose');

async function connectDatabase() {
  try {
    const databaseUrl = process.env.MONGO_URL;
    await mongoose.connect(databaseUrl);
    console.log('MongoDB Connected Successfully');
  } catch (error) {
    console.log('MongoDB Connection Failed:', error.message);
    process.exit(1); // Stop server if database is not connected
  }
}

module.exports = connectDatabase;
