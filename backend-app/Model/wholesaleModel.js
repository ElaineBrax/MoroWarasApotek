const mongoose = require('mongoose');

const wholesaleSchema = new mongoose.Schema({
    apotek: {
        type: mongoose.Schema.Types.ObjectId,
        required: [true, 'Apotek name is required'],
        trim: true,
    },
    kode_wholesale: {
        type: String,
        required: [true, 'Kode wholesale is required'],
        unique: true,
        trim: true,
    },
    distributor: {
        type: String,
        required: [true, 'Distributor name is required'],
        trim: true,
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
    },
    paid: {
        type: Number,
        required: [true, 'Paid amount is required'],
    },
    status: {
        type: String,
        enum: ['paid', 'unpaid'],
        default: 'unpaid',
    },
    Discount: {
        type: Number,
        default: 0,
    },
    Other_Fee: {
        type: Number,
        default: 0,
    },
    activity_date: {
        type: Date,
        required: [true, 'Activity date is required'],
    },
}, {
  timestamps: true, // adds createdAt and updatedAt
});

module.exports = mongoose.model('wholesale', wholesaleSchema);