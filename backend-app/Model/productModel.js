const mongoose = require("mongoose");

const stockDetailSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true },
    expired_date: { type: Date, required: true },
  },
  { _id: false } // 🚫 disable _id for this subdocument
);

const conversionSchema = new mongoose.Schema(
  {
    satuan: { type: String, required: true }, // ✅ store as plain string
    conversion: { type: Number, required: true },
  },
  { _id: false } // 🚫 disable _id for this subdocument
);

const productSchema = new mongoose.Schema({
  name: String,
  description: String,
  stock_smallest_unit: String,
  stock_smallest_unit_detail: [stockDetailSchema],
  smallest_unit: String,
  satuan: [String],
  Conversion_value_to_smallest: [conversionSchema],
  mass_per_pcs_inGram: Number,
  price: Number,
  apotek: String,
  deletedAt: Date,
});

module.exports = mongoose.model("Product", productSchema);