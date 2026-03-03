const mongoose = require('mongoose');

const transIdSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true
    },
    transactionNumber: {
      type: String,
      required: true
    },
  },
);

const shiftSchema = new mongoose.Schema({
  kode_shift: {
    type: String,
    required: [true, 'kode shift is required'],
  },
  penanggung_jawab: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true,
  },
  transaction_made: [transIdSchema],
  bgn_dttm: {
    type: Date,
    required: [true, 'Activity date is required'],
  },
  end_dttm: {
    type: Date,
  }
}, {
  timestamps: true, // adds createdAt & updatedAt
});

module.exports = mongoose.model('shift', shiftSchema);