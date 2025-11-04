// models/RoleModel.js
const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Role name is required'],
    trim: true,
  }
}, {
  timestamps: true, // adds createdAt & updatedAt
});

module.exports = mongoose.model('Role', roleSchema);
