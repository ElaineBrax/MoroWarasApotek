// controllers/transactionController.js
const Transaction = require('../Model/transnoResepModel');
const Product = require('../Model/productModel');
const Shift = require('../Model/shiftModel');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const JWT_KEY = process.env.JWT_KEY;
const User = require('../Model/userModel');
const Menu = require('../Model/menuModel');
const Category = require('../Model/categoryModel');

// Create new transaction
async function getProductsNonLimited(req, res) {
    const token = req.headers['authorization'];
    const { start, limit, search, apotekId } = req.query;
    console.log("apotekId:", apotekId);
    console.log("search:", search);

    try {
        const decoded = jwt.verify(token, JWT_KEY);
    } catch (err) {
        return res.status(401).json({ message: 'Invalid token' });
    }

    try {
        // Build search filter
        let searchFilter = {
            apotek: apotekId
        };

        if (search) {
            searchFilter.$or = [
                { name: { $regex: search, $options: "i" } },
                { sku: { $regex: search, $options: "i" } }
            ];
        }

        // First, find categories that are non-limited
        const nonLimitedCategories = await Category.find({ selling_status: "non-limited" });
        console.log("Non-limited categories:", nonLimitedCategories);

        const nonLimitedCategoryIds = nonLimitedCategories.map(cat => cat._id);

        // If no non-limited categories exist, return empty result
        if (nonLimitedCategoryIds.length === 0) {
            return res.status(200).json({ products: [], count: 0 });
        }

        // Build filter for products
        const filter = {
            deletedAt: null,
            category: { $in: nonLimitedCategoryIds },
            ...searchFilter
        };

        // Get products with pagination
        const products = await Product.find(filter)
            .skip(parseInt(start))
            .limit(parseInt(limit))
            .populate("smallest_unit")
            .populate("satuan.unit")
            .populate("category");

        // Get total count
        console.log("Filter for counting products:", products);
        const count = await Product.countDocuments(filter);

        return res.status(200).json({ products, count });
    } catch (err) {
        console.error('Error fetching non-limited products:', err);
        return res.status(500).json({ message: 'Error fetching products' });
    }
}
exports.getProductsNonLimited = getProductsNonLimited;


exports.createTransaction = async (req, res) => {
    try {
        const transactionData = req.body;
        console.log('Creating transaction:', transactionData);

        // Validate required fields
        if (!transactionData.apotek) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }
        
        if (!transactionData.items || !Array.isArray(transactionData.items) || transactionData.items.length === 0) {
            return res.status(400).json({ message: 'Items are required and must be an array' });
        }

        // Check stock availability for all items
        for (const item of transactionData.items) {
            const product = await Product.findById(item.productId);
            
            if (!product) {
                return res.status(404).json({ 
                    message: `Product not found: ${item.productName}` 
                });
            }

            console.log("Checking stock for product:", product);

            // Find stock for this apotek
            const stockEntry = product.stock_smallest_unit

            // Get conversion value
            const conversionObj = product.satuan.find(
                (a) => a.unit.toString() === item.unitId.toString()
            );
            
            const conversionValue = conversionObj ? conversionObj.conversion : 1;
            const requiredStock = item.quantity * conversionValue;
            

            if (!stockEntry || stockEntry < requiredStock) {
                return res.status(400).json({ 
                    message: `Insufficient stock for ${item.productName}. Available: ${stockEntry}, Required: ${requiredStock}` 
                });
            }
        }

        // Deduct stock for paid transactions (completed or paid_not_picked)
        if (transactionData.paymentStatus === 'completed' || transactionData.paymentStatus === 'paid_not_picked') {
            await deductStock(transactionData);
        }

        // Add shift information
        const activeShift = await Shift.findOne({ end_dttm: null });
        if (activeShift) {
            transactionData.shiftId = activeShift._id;
        }
        console.log(activeShift)

        // Create and save transaction
        const newTransaction = new Transaction({
            ...transactionData,
            transactionDate: new Date()
        });
        
        await newTransaction.save();

        // Update shift with transaction reference
        if (activeShift) {
            await Shift.updateOne(
                { end_dttm: null },
                {
                    $push: {
                        'transaction_made': {
                            transactionId: newTransaction._id,
                            transactionNumber: newTransaction.transactionNumber || `TRX-${Date.now()}`
                        }
                    }
                }
            );
        }

        res.status(201).json({
            message: 'Transaction created successfully',
            transaction: newTransaction
        });
    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ 
            message: 'Failed to create transaction', 
            error: error.message 
        });
    }
};

// Update order status with specific actions
exports.updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, amount, reason } = req.body;

        console.log('Update order status:', { id, action, amount, reason });

        const transaction = await Transaction.findById(id);
        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        let updatedTransaction;

        switch (action) {
            case 'markAsCompleted':
                // If it's pending, we need to deduct stock
                if (transaction.paymentStatus === 'pending') {
                    // Check stock availability
                    for (const item of transaction.items) {
                        const product = await Product.findById(item.productId);

                        const conversionObj = product.satuan.find(
                            (a) => a.unit.toString() === item.unitId.toString()
                        );
                        const conversionValue = conversionObj ? conversionObj.conversion : 1;
                        const requiredStock = item.quantity * conversionValue;

                        if (product.stock_smallest_unit < requiredStock) {
                            return res.status(400).json({ 
                                message: `Insufficient stock for ${item.productName}. Available: ${product.stock_smallest_unit || 0}, Required: ${requiredStock}` 
                            });
                        }
                    }
                    
                    // Deduct stock
                    await deductStock({
                        items: transaction.items,
                        apotek: transaction.apotek
                    });
                    
                    // Update payment
                    transaction.paymentAmount = Number(amount) || transaction.total;
                    transaction.changeAmount = Math.max(0, transaction.paymentAmount - transaction.total);
                    transaction.paymentStatus = 'completed';
                    
                } else if (transaction.paymentStatus === 'paid_not_picked') {
                    // Stock was already deducted, just update status
                    transaction.paymentStatus = 'completed';
                }
                
                updatedTransaction = await transaction.save();
                break;
                
            case 'cancel':
                // Restore stock if it was deducted (paid_not_picked)
                if (transaction.paymentStatus === 'paid_not_picked') {
                    // Restore stock
                    for (const item of transaction.items) {
                        const product = await Product.findById(item.productId);
                        
                        const conversionObj = product.satuan.find(
                            (a) => a.unit.toString() === item.unitId.toString()
                        );
                        const conversionValue = conversionObj ? conversionObj.conversion : 1;
                        const stockUpdate = item.quantity * conversionValue;
                        
                        await Product.findOneAndUpdate(
                            { 
                                _id: item.productId,
                                'stock_smallest_unit.apotek': transaction.apotek.toString()
                            },
                            { 
                                $inc: { 
                                    'stock_smallest_unit.$.stock_smallest_unit': stockUpdate 
                                } 
                            }
                        );
                    }
                }
                
                transaction.paymentStatus = 'cancelled';
                if (reason) {
                    transaction.notes = `Cancelled: ${reason}`;
                }
                updatedTransaction = await transaction.save();
                break;

            default:
                return res.status(400).json({ message: 'Invalid action' });
        }

        res.status(200).json({
            message: 'Order status updated successfully',
            transaction: updatedTransaction
        });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ 
            message: 'Failed to update order status', 
            error: error.message 
        });
    }
};

// Get pending orders
exports.getPendingOrders = async (req, res) => {
    try {
        const { apotek } = req.query;
        
        if (!apotek) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }

        const filter = { 
            apotek: apotek,
            paymentStatus: { $in: ['pending', 'paid_not_picked'] } 
        };
        
        const orders = await Transaction.find(filter)
            .sort({ transactionDate: -1 })
            .limit(50);
        
        // Add status display
        const ordersWithStatus = orders.map(order => ({
            ...order.toObject(),
            statusDisplay: getStatusDisplay(order.paymentStatus)
        }));
        
        res.status(200).json({ orders: ordersWithStatus });
    } catch (error) {
        console.error('Error fetching pending orders:', error);
        res.status(500).json({ 
            message: 'Failed to fetch pending orders', 
            error: error.message 
        });
    }
};

// Get transaction by ID
exports.getTransactionById = async (req, res) => {
    try {
        const { id } = req.params;
        const transaction = await Transaction.findById(id);
        
        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }
        
        res.status(200).json({ transaction });
    } catch (error) {
        console.error('Error fetching transaction:', error);
        res.status(500).json({ 
            message: 'Failed to fetch transaction', 
            error: error.message 
        });
    }
};

// Update transaction
exports.updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        
        const updatedTransaction = await Transaction.findByIdAndUpdate(
            id, 
            updateData, 
            { new: true, runValidators: true }
        );
        
        if (!updatedTransaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }
        
        res.status(200).json({ 
            message: 'Transaction updated successfully', 
            transaction: updatedTransaction 
        });
    } catch (error) {
        console.error('Error updating transaction:', error);
        res.status(500).json({ 
            message: 'Failed to update transaction', 
            error: error.message 
        });
    }
};

// Get transactions by date range
exports.getTransactionsByDateRange = async (req, res) => {
    try {
        const { apotek, startDate, endDate, status } = req.query;
        
        if (!apotek) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }
        
        const filter = { apotek: apotek };
        
        if (startDate && endDate) {
            filter.transactionDate = { 
                $gte: new Date(startDate), 
                $lte: new Date(endDate) 
            };
        }
        
        if (status) {
            filter.paymentStatus = status;
        }
        
        const transactions = await Transaction.find(filter)
            .sort({ transactionDate: -1 });
        
        res.status(200).json({ transactions });
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ 
            message: 'Failed to fetch transactions', 
            error: error.message 
        });
    }
};

// Get transaction stats
exports.getTransactionStats = async (req, res) => {
    try {
        const { apotek } = req.query;
        
        if (!apotek) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }
        
        // Get overall stats
        const stats = await Transaction.aggregate([
            { $match: { apotek: new mongoose.Types.ObjectId(apotek) } },
            { 
                $group: { 
                    _id: '$paymentStatus', 
                    count: { $sum: 1 }, 
                    totalAmount: { $sum: '$total' }, 
                    averageAmount: { $avg: '$total' } 
                } 
            }
        ]);

        // Get today's stats
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);
        
        const todayTotal = await Transaction.aggregate([
            { 
                $match: { 
                    apotek: new mongoose.Types.ObjectId(apotek),
                    paymentStatus: 'completed', 
                    transactionDate: { $gte: startOfDay, $lte: endOfDay } 
                } 
            },
            { 
                $group: { 
                    _id: null, 
                    total: { $sum: '$total' }, 
                    count: { $sum: 1 } 
                } 
            }
        ]);

        res.status(200).json({ 
            stats, 
            today: todayTotal[0] || { total: 0, count: 0 } 
        });
    } catch (error) {
        console.error('Error fetching transaction stats:', error);
        res.status(500).json({ 
            message: 'Failed to fetch stats', 
            error: error.message 
        });
    }
};

// Helper function to deduct stock
async function deductStock(transactionData) {
    for (const item of transactionData.items) {
        const product = await Product.findById(item.productId);
        
        if (!product) {
            console.error(`Product not found: ${item.productId}`);
            continue;
        }
        
        // Get conversion value
        const conversionObj = product.satuan.find(
            (a) => a.unit.toString() === item.unitId.toString()
        );
        const conversionValue = conversionObj ? conversionObj.conversion : 1;
        const stockUpdate = item.quantity * conversionValue;
        
        // Find the apotek stock detail for batch management
        const apotekStockDetail = product.stock_smallest_unit_detail
        console.log("Apotek stock detail:", apotekStockDetail)

        if (apotekStockDetail && apotekStockDetail.batches.length > 0) {
            // Sort batches by expired_date (oldest first - FEFO)
            
            console.log("Sorted batches:", transactionData.apotek)
            const sortedBatches = [...apotekStockDetail.batches].sort(
                (a, b) => new Date(a.expired_date) - new Date(b.expired_date)
            );
            
            let remainingToDeduct = stockUpdate;

            // Deduct from oldest batches first
            for (let i = 0; i < sortedBatches.length && remainingToDeduct > 0; i++) {
                const batch = sortedBatches[i];
                
                if (batch.quantity >= remainingToDeduct) {
                    // This batch has enough quantity
                    await Product.updateOne(
                        {
                            _id: item.productId,
                            apotek: transactionData.apotek._id,
                            'stock_smallest_unit_detail.batches._id': batch._id
                        },
                        {
                            $inc: {
                                'stock_smallest_unit_detail.batches.$[batch].quantity': -remainingToDeduct
                            }
                        },
                        {
                            arrayFilters: [
                                { apotek: transactionData.apotek._id },
                                { 'batch._id': batch._id }
                            ]
                        }
                    );
                    remainingToDeduct = 0;
                } else {
                    // Use entire batch
                    await Product.updateOne(
                        {
                            _id: item.productId,
                            apotek: transactionData.apotek._id,
                            'stock_smallest_unit_detail.batches._id': batch._id
                        },
                        {
                            $set: {
                                'stock_smallest_unit_detail.batches.$[batch].quantity': 0
                            }
                        },
                        {
                            arrayFilters: [
                                { apotek: transactionData.apotek._id },
                                { 'batch._id': batch._id }
                            ]
                        }
                    );
                    remainingToDeduct -= batch.quantity;
                }
            }

            // Remove batches with zero quantity
            await Product.updateOne(
                {
                    _id: item.productId,
                    apotek: transactionData.apotek._id  
                },
                {
                    $pull: {
                        'stock_smallest_unit_detail.batches': { quantity: 0 }
                    }
                },
                {
                    arrayFilters: [{ apotek: transactionData.apotek._id }]
                }
            );
        }

        // Update total stock
        await Product.findOneAndUpdate(
            { 
                _id: item.productId,
                apotek: transactionData.apotek._id
            },
            { 
                $inc: { 
                    'stock_smallest_unit': -stockUpdate
                } 
            }
        );
    }
}

// Helper function to restore stock (for cancellations)
async function restoreStock(transactionData) {
    for (const item of transactionData.items) {
        const product = await Product.findById(item.productId);
        
        if (!product) {
            console.error(`Product not found: ${item.productId}`);
            continue;
        }
        
        const conversionObj = product.satuan.find(
            (a) => a.unit.toString() === item.unitId.toString()
        );
        const conversionValue = conversionObj ? conversionObj.conversion : 1;
        const stockUpdate = item.quantity * conversionValue;
        
        await Product.findOneAndUpdate(
            { 
                _id: item.productId,
                apotek: transactionData.apotek._id
            },
            { 
                $inc: { 
                    'stock_smallest_unit.': stockUpdate 
                } 
            }
        );
    }
}

// Helper function for status display
function getStatusDisplay(status) {
    switch (status) {
        case 'pending':
            return 'Pending (Not Paid)';
        case 'paid_not_picked':
            return 'Paid - Not Picked Up';
        case 'completed':
            return 'Completed';
        case 'cancelled':
            return 'Cancelled';
        default:
            return status;
    }
}