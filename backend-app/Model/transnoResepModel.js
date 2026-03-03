// models/Transaction.js
const mongoose = require('mongoose');

const transactionItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Unit',
    required: true
  },
  unitName: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  total_price: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: false });

const transactionSchema = new mongoose.Schema({
  transactionNumber: {
    type: String,
    required: true,
    unique: true
  },
  apotek: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Apotek',
    required: true
  },
  items: [transactionItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  tuslah: {
    type: Number,
    default: 0,
    min: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Payment Information
  paymentAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  changeAmount: {
    type: Number,
    default: 0,
  },
  
  // Customer Information
  customerName: {
    type: String,
    required: true,
    default: 'Guest'
  },
  
  // Status Management
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid_not_picked', 'completed', 'cancelled'],
    default: 'pending',
    required: true
    // REMOVED: index: true (optional - you can keep if you want)
  },
  
  // Timestamps
  transactionDate: {
    type: Date,
    default: Date.now
    // REMOVED: index: true (now handled by compound index)
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for better query performance - SINGLE SOURCE OF TRUTH
transactionSchema.index({ apotek: 1, paymentStatus: 1, transactionDate: -1 });
transactionSchema.index({ transactionNumber: 1 }, { unique: true }); // Unique index for transactionNumber
transactionSchema.index({ customerName: 1 });

// Virtual for formatted status display
transactionSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    'pending': 'Pending (Not Paid)',
    'paid_not_picked': 'Paid - Not Picked Up',
    'completed': 'Completed',
    'cancelled': 'Cancelled'
  };
  return statusMap[this.paymentStatus] || this.paymentStatus;
});

// Pre-save middleware to update related fields
transactionSchema.pre('save', function(next) {
  // Ensure total is correct
  this.total = this.subtotal + (this.tuslah || 0);
  
  // For completed transactions, ensure change amount is correct
  if (this.paymentStatus === 'completed') {
    this.changeAmount = Math.max(0, this.paymentAmount - this.total);
    // Set payment date and pickup date (they happen at the same time)
    this.paymentDate = new Date();
    this.pickupDate = new Date();
  }
  
  next();
});

// Static methods for common queries (keep as is)
transactionSchema.statics = {
  async getPendingOrders(apotekId) {
    return this.find({
      apotek: apotekId,
      paymentStatus: { $in: ['pending', 'paid_not_picked'] }
    })
    .sort({ transactionDate: -1 });
  },
  
  async getUnpaidOrders(apotekId) {
    return this.find({
      apotek: apotekId,
      paymentStatus: 'pending'
    })
    .sort({ transactionDate: -1 });
  },
  
  async getPaidNotPickedOrders(apotekId) {
    return this.find({
      apotek: apotekId,
      paymentStatus: 'paid_not_picked'
    })
    .sort({ transactionDate: -1 });
  },
  
  async getTodaysCompletedTransactions(apotekId) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    
    return this.find({
      apotek: apotekId,
      transactionDate: { $gte: startOfDay, $lte: endOfDay },
      paymentStatus: 'completed'
    }).sort({ transactionDate: -1 });
  },
  
  async getTransactionsByDateRange(apotekId, startDate, endDate) {
    return this.find({
      apotek: apotekId,
      transactionDate: { $gte: startDate, $lte: endDate }
    }).sort({ transactionDate: -1 });
  },
  
  async getCustomerOrders(phoneNumber) {
    return this.find({
      customerPhone: phoneNumber
    }).sort({ transactionDate: -1 });
  },
  
  async getOrderStats(apotekId) {
    const stats = await this.aggregate([
      { $match: { apotek: new mongoose.Types.ObjectId(apotekId) } },
      { $group: {
        _id: '$paymentStatus',
        count: { $sum: 1 },
        totalAmount: { $sum: '$total' }
      }}
    ]);
    
    return stats;
  }
};

// Instance methods for status transitions (keep as is)
transactionSchema.methods = {
  // For regular POS - customer pays and gets items immediately
  async completeTransaction(amount) {
    this.paymentStatus = 'completed';
    this.paymentAmount = this.paymentAmount + amount || this.total;
    this.changeAmount = Math.max(0, this.paymentAmount - this.total);
    return this.save();
  },
  
  // For pre-orders - customer pays but will pick up later
  async markAsPaidNotPicked(amount) {
    this.paymentStatus = 'paid_not_picked';
    this.paymentAmount = amount || this.total;
    this.changeAmount = Math.max(0, this.paymentAmount - this.total);
    this.paymentDate = new Date();
    // pickupDate remains null until they actually pick up
    return this.save();
  },
  
  // For when customer picks up a pre-order
  async markAsPickedUp() {
    if (this.paymentStatus === 'paid_not_picked') {
      this.paymentStatus = 'completed';
      this.pickupDate = new Date();
      return this.save();
    }
    throw new Error('Can only mark paid_not_picked orders as picked up');
  },
  
  async cancel(reason = '') {
    this.paymentStatus = 'cancelled';
    this.notes = reason ? `Cancelled: ${reason}` : 'Cancelled';
    return this.save();
  },
  
  async updatePayment(amount) {
    if (amount >= this.total) {
      this.paymentAmount = amount;
      this.changeAmount = amount - this.total;
      this.paymentStatus = 'paid_not_picked';
      this.paymentDate = new Date();
    } else {
      this.paymentAmount = amount;
      this.changeAmount = 0;
    }
    return this.save();
  }
};

module.exports = mongoose.model('TransactionNoResep', transactionSchema);