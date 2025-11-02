// db.js
const mongoose = require('mongoose');

let db;

async function connectDB() {
const uri = process.env.MONGODB_URI;
  mongoose.connect(uri)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch(err => console.error('Could not connect to MongoDB', err));
}

module.exports = { connectDB };