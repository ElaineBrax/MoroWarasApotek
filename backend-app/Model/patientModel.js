const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  patientId: { type: String, required: true, unique: true },
  mrn: { type: String, unique: true, sparse: true },
  patientName: { type: String, required: true },
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String },
  address: { type: String},
  bodyHeight: {type: Number},
  bodyWeight: {type: Number},
  bloodType: { type: String, enum: ['A', 'B', 'AB', 'O', 'Unknown'] },
  allergies: [{
    allergen: String,
  }],
  congenitalDisorder: [{
    condition: String,
  }],
}, { timestamps: true });

module.exports = mongoose.model('Patient', patientSchema);