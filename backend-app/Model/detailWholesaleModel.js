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

const detailWholesaleSchema = new mongoose.Schema({
    wholesaleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'wholesale',
        required: [true, 'Wholesale ID is required'],
    },
    productWholesale: {
        type: [productWholesaleSchema],
        required: [true, 'Product wholesale details are required'],
    },
}, {
  timestamps: true, // adds createdAt and updatedAt
});

module.exports = mongoose.model('detailWholesale', detailWholesaleSchema);