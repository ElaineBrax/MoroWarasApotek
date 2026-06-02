const mongoose = require("mongoose");

const stockDetailSchema = new mongoose.Schema(
  {
    wholesaleId: { type: mongoose.Schema.Types.ObjectId, ref: "Wholesale" },
    no_batch: {type: String, required: true},
    quantity: { type: Number, required: true },
    expired_date: { type: Date, required: true },
  },
);

const conversionSchema = new mongoose.Schema(
  {
    unit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", required: true },
    conversion: { type: Number, required: true },
    selling_price: { type: Number, required: true },
    buying_price: { type: Number, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema({
  name: String,
  sku: String,
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  stock_smallest_unit: { type: Number, required: true },
  stock_smallest_unit_detail: {batches: [stockDetailSchema]},
  smallest_unit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", required: true },
  satuan: [conversionSchema],
  mass_per_smallest_unit_inMilligram: Number,
  selling_price: Number,
  buying_price: Number,
  apotek: { type: mongoose.Schema.Types.ObjectId, ref: "Apotek", required: true },
  deletedAt: Date,
});

module.exports = mongoose.model("Product", productSchema);