// models/ApotekModel.js
const mongoose = require('mongoose');

const apotekSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Apotek name is required'],
    trim: true,
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  SIPA: {
    type: String,
    required: [true, 'SIPA is required'],
    trim: true,
  },
  izin_apotek: {
    type: String,
    required: [true, 'Izin Apotek is required'],
    trim: true,
  },
}, {
  timestamps: true, // adds createdAt and updatedAt
});

module.exports = mongoose.model('Apotek', apotekSchema);
