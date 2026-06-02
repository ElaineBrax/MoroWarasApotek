const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  selling_status: { type: String, enum: ['limited', 'non-limited'] },
});

module.exports = mongoose.model("Category", categorySchema);