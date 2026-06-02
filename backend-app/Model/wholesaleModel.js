const mongoose = require('mongoose');

const stockDetailSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true },
    unitMeasure: { type: mongoose.Schema.Types.ObjectId, ref: "Unit"},
    expired_date: { type: Date, required: true },
  },
  { _id: false } // 🚫 disable _id for this subdocument
);

const productWholesaleSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: Number,
    unitMeasure: { type: mongoose.Schema.Types.ObjectId, ref: "Unit"},
    unit_price: Number,
    batches: [stockDetailSchema],
  },
  { _id: false } // 🚫 disable _id for this subdocument
);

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
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Distributor',
        required: [true, 'Wholesale ID is required'],
    },
    productWholesale: {
        type: [productWholesaleSchema],
        required: [true, 'Product wholesale details are required'],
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