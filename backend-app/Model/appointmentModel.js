// models/menuModel.js
const mongoose = require("mongoose");

const appointSchema = new mongoose.Schema(
  {
    date: {type: Date, required: true},
    patientName: {type: String},
  },
);

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    appointment: [appointSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);