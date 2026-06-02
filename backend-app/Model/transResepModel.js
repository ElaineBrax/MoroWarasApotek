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
    type: mongoose.Schema.Types.Mixed,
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
  
  // Link to Visit model - ONE WAY REFERENCE
  visitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visit',
    required: false,
    index: true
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
  
  // Additional fields from Visit (denormalized for quick access - optional)
  doctorID: {
    type: String,
    default: null
  },
  
  // Status Management
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid_not_picked', 'completed', 'cancelled'],
    default: 'pending',
    required: true
  },
  
  // Timestamps
  transactionDate: {
    type: Date,
    default: Date.now
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for better query performance
transactionSchema.index({ apotek: 1, paymentStatus: 1, transactionDate: -1 });
transactionSchema.index({ transactionNumber: 1 }, { unique: true });
transactionSchema.index({ customerName: 1 });
transactionSchema.index({ visitId: 1 }); // Index for visitId lookups
transactionSchema.index({ apotek: 1, visitId: 1 }); // Compound index for apotek + visit

// Virtual to populate visit data (when you need it)
transactionSchema.virtual('visitDetails', {
  ref: 'Visit',
  localField: 'visitId',
  foreignField: '_id',
  justOne: true
});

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
  }
  
  next();
});

// Static methods for common queries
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
  
  async getTransactionsByVisit(visitId) {
    return this.find({
      visitId: visitId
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
  },
  
  async getVisitTransactions(apotekId, visitId) {
    return this.find({
      apotek: apotekId,
      visitId: visitId
    }).sort({ transactionDate: -1 });
  }
};

// Instance methods for status transitions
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
  },
  
  // Link transaction to a visit
  async linkToVisit(visitId, prescriptionId, doctorName) {
    this.visitId = visitId;
    this.prescriptionId = prescriptionId;
    this.doctorName = doctorName;
    return this.save();
  }
};

module.exports = mongoose.model('TransactionResep', transactionSchema);