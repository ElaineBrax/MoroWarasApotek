// models/menuModel.js
const mongoose = require("mongoose");

const menuSchema = new mongoose.Schema(
  {
    menu: {
      type: String,
      required: true,
      trim: true,
    },
    role: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Role", // Reference to Role collection
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Menu", menuSchema);