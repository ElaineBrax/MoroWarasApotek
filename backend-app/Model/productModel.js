const mongoose = require("mongoose");

const stockDetailSchema = new mongoose.Schema(
  {
    wholesaleId: { type: mongoose.Schema.Types.ObjectId, ref: "wholesale", required: true },
    quantity: { type: Number, required: true },
    expired_date: { type: Date, required: true },
  },
);

const conversionSchema = new mongoose.Schema(
  {
    unit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", required: true },
    conversion: { type: Number, required: true },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const apotekStockSchema = new mongoose.Schema(
  {
    apotek: {
      type: String, // atau ObjectId kalau kamu punya model Apotek
      required: true,
    },
    stock_smallest_unit: { type: Number, required: true },
  },
  { _id: false }
);

const apotekStockDetailSchema = new mongoose.Schema(
  {
    apotek: {
      type: String, // atau ObjectId kalau kamu punya model Apotek
      required: true,
    },
    batches: [stockDetailSchema],
  },
  { _id: false }
);

const productSchema = new mongoose.Schema({
  name: String,
  sku: String,
  category: String,
  stock_smallest_unit: [apotekStockSchema],
  stock_smallest_unit_detail: [apotekStockDetailSchema],
  smallest_unit: { type: mongoose.Schema.Types.ObjectId, ref: "Unit", required: true },
  satuan: [conversionSchema],
  mass_per_smallest_unit_inGram: Number,
  price: Number,
  apotek: String,
  deletedAt: Date,
});

module.exports = mongoose.model("Product", productSchema);