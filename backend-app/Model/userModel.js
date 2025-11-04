// models/UserModel.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required']
  },
  email: {
    type: String,
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    min: 1
  },
  apotek: {
    type: String,
    required: [true, 'Apotek ID is required']
  },
  firstLogin: {
    type: Date,
    default: null
  },
  lastLogin: {
    type: Date,
    default: null
  },
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  versionKey: false
});

// Create and export the model
const User = mongoose.model('User', userSchema);

module.exports = User;