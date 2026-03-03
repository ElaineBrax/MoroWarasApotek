// controllers/transactionController.js
const Transaction = require('../Model/transnoResepModel');
const Product = require('../Model/productModel');
const Shift = require('../Model/shiftModel')
const mongoose = require('mongoose');

// Create new transaction
exports.createTransaction = async (req, res) => {
    try {
        const transactionData = req.body;

        // Deduct stock for ANY payment received (completed OR paid_not_picked)
        for (const item of transactionData.items) {
            const product = await Product.findById(item.productId);
            
            // Find stock for this apotek
            const stockEntry = product.stock_smallest_unit.find(
                s => s.apotek.toString() === transactionData.apotek.toString()
            );

            if (!stockEntry || stockEntry.stock_smallest_unit < item.quantity) {
                return res.status(400).json({ 
                    message: `Insufficient stock for ${item.productName}` 
                });
            }
        }

        // Deduct stock and update batches
        for (const item of transactionData.items) {
            const product = await Product.findById(item.productId);
            
            // Get conversion value
            const conversionObj = product.satuan.find((a) => a.unit.toString() === item.unitId.toString());
            const conversionValue = conversionObj ? conversionObj.conversion : 1;
            const stockUpdate = item.quantity * conversionValue;
            
            // Find the apotek stock detail
            const apotekStockDetail = product.stock_smallest_unit_detail.find(
                detail => detail.apotek.toString() === transactionData.apotek.toString()
            );

            if (apotekStockDetail && apotekStockDetail.batches.length > 0) {
                // Sort batches by expired_date (oldest first)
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
                                'stock_smallest_unit_detail.apotek': transactionData.apotek,
                                'stock_smallest_unit_detail.batches._id': batch._id
                            },
                            {
                                $inc: {
                                    'stock_smallest_unit_detail.$[detail].batches.$[batch].quantity': -remainingToDeduct
                                }
                            },
                            {
                                arrayFilters: [
                                    { 'detail.apotek': transactionData.apotek },
                                    { 'batch._id': batch._id }
                                ]
                            }
                        );
                        remainingToDeduct = 0;
                    } else {
                        // Need to use entire batch
                        await Product.updateOne(
                            {
                                _id: item.productId,
                                'stock_smallest_unit_detail.apotek': transactionData.apotek,
                                'stock_smallest_unit_detail.batches._id': batch._id
                            },
                            {
                                $set: {
                                    'stock_smallest_unit_detail.$[detail].batches.$[batch].quantity': 0
                                }
                            },
                            {
                                arrayFilters: [
                                    { 'detail.apotek': transactionData.apotek },
                                    { 'batch._id': batch._id }
                                ]
                            }
                        );
                        remainingToDeduct -= batch.quantity;
                    }
                }

                // Optional: Remove batches with zero quantity
                await Product.updateOne(
                    {
                        _id: item.productId,
                        'stock_smallest_unit_detail.apotek': transactionData.apotek
                    },
                    {
                        $pull: {
                            'stock_smallest_unit_detail.$[detail].batches': { quantity: 0 }
                        }
                    },
                    {
                        arrayFilters: [{ 'detail.apotek': transactionData.apotek }]
                    }
                );
            }

            // Update total stock
            await Product.findOneAndUpdate(
                { 
                    _id: item.productId,
                    'stock_smallest_unit.apotek': transactionData.apotek 
                },
                { 
                    $inc: { 
                        'stock_smallest_unit.$.stock_smallest_unit': -stockUpdate
                    } 
                }
            );
        }

        const newTransaction = new Transaction(transactionData);
        await newTransaction.save();
        await Shift.updateOne(
            {
                end_dttm: null
            },
            {
                $push: {
                    'transaction_made': {
                        transactionId: newTransaction._id,
                        transactionNumber: transactionData.transactionNumber
                    }
                }
            },
        )
        res.status(201).json({
            message: 'Transaction created successfully',
            transaction: newTransaction
        });
    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ message: 'Failed to create transaction', error: error.message });
    }
};

// Update order status with specific actions
exports.updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, amount, reason } = req.body;

        console.log('Action:', action);

        const transaction = await Transaction.findById(id);
        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        let updatedTransaction;

        switch (action) {
            case 'markAsCompleted':
                // If it's already paid_not_picked, just update status (stock already deducted)
                // If it's pending, we need to deduct stock
                if (transaction.paymentStatus === 'pending') {
                    // Check stock
                    for (const item of transaction.items) {
                        const product = await Product.findById(item.productId);
                        const stockEntry = product.stock_smallest_unit.find(
                            s => s.apotek.toString() === transaction.apotek.toString()
                        );

                        if (!stockEntry || stockEntry.stock_smallest_unit < item.quantity) {
                            return res.status(400).json({ 
                                message: `Insufficient stock for ${item.productName}` 
                            });
                        }
                    }
                }
                
                updatedTransaction = await transaction.completeTransaction(amount);
                break;
                
            case 'cancel':
                // RESTORE STOCK when cancelling - if stock was deducted
                if (transaction.paymentStatus === 'pending') {
                    // Restore stock
                    for (const item of transaction.items) {
                        const product = await Product.findById(item.productId);
                        const conversionValue = product.satuan.find((a) => a.unit = item.unitId).conversion
                        const stockUpdate = item.quantity * conversionValue;
                        await Product.findOneAndUpdate(
                            { 
                                _id: item.productId,
                                'stock_smallest_unit.apotek': transaction.apotek 
                            },
                            { 
                                $inc: { 
                                    'stock_smallest_unit.$.stock_smallest_unit': stockUpdate 
                                } 
                            }
                        );
                    }
                }
                
                updatedTransaction = await transaction.cancel(reason || 'Cancelled');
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
        res.status(500).json({ message: 'Failed to update order status', error: error.message });
    }
};

// Rest of the controller functions remain the same...
exports.getPendingOrders = async (req, res) => {
    try {
        const { apotek } = req.query;
        const filter = { apotek, paymentStatus: { $in: ['pending', 'paid_not_picked'] } };
        const orders = await Transaction.find(filter).sort({ transactionDate: -1 }).limit(50);
        res.status(200).json({ orders });
    } catch (error) {
        console.error('Error fetching pending orders:', error);
        res.status(500).json({ message: 'Failed to fetch pending orders', error: error.message });
    }
};

exports.getTransactionById = async (req, res) => {
    try {
        const { id } = req.params;
        const transaction = await Transaction.findById(id);
        if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
        res.status(200).json(transaction);
    } catch (error) {
        console.error('Error fetching transaction:', error);
        res.status(500).json({ message: 'Failed to fetch transaction', error: error.message });
    }
};

exports.updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        const updatedTransaction = await Transaction.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
        if (!updatedTransaction) return res.status(404).json({ message: 'Transaction not found' });
        res.status(200).json({ message: 'Transaction updated successfully', transaction: updatedTransaction });
    } catch (error) {
        console.error('Error updating transaction:', error);
        res.status(500).json({ message: 'Failed to update transaction', error: error.message });
    }
};

exports.getTransactionsByDateRange = async (req, res) => {
    try {
        const { apotek, startDate, endDate, status } = req.query;
        const filter = { apotek };
        if (startDate && endDate) filter.transactionDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
        if (status) filter.paymentStatus = status;
        const transactions = await Transaction.find(filter).sort({ transactionDate: -1 });
        res.status(200).json(transactions);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ message: 'Failed to fetch transactions', error: error.message });
    }
};

exports.getTransactionStats = async (req, res) => {
    try {
        const { apotek } = req.query;
        const stats = await Transaction.aggregate([
            { $match: { apotek: apotek } },
            { $group: { _id: '$paymentStatus', count: { $sum: 1 }, totalAmount: { $sum: '$total' }, averageAmount: { $avg: '$total' } } }
        ]);

        const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 999);
        const todayTotal = await Transaction.aggregate([
            { $match: { apotek: apotek, paymentStatus: 'completed', transactionDate: { $gte: startOfDay, $lte: endOfDay } } },
            { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }
        ]);

        res.status(200).json({ stats, today: todayTotal[0] || { total: 0, count: 0 } });
    } catch (error) {
        console.error('Error fetching transaction stats:', error);
        res.status(500).json({ message: 'Failed to fetch stats', error: error.message });
    }
};