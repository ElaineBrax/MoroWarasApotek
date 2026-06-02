const Product = require('../Model/productModel');
const Apotek = require('../Model/apotekModel');
const User = require('../Model/userModel');
const Patient = require('../Model/patientModel');
const Shift = require('../Model/shiftModel');
const Visit = require('../Model/visitModel');
const Transaction = require('../Model/transResepModel');
const mongoose = require('mongoose');

// Get products with pagination and search
async function getProducts(req, res) {
    try {
        const { start = 0, limit = 10, search = '' } = req.query;

        let query = { deletedAt: null };
        if (search) {
            query = {
                ...query,
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { sku: { $regex: search, $options: 'i' } }
                ]
            };
        }

        const products = await Product.find(query)
            .skip(parseInt(start))
            .limit(parseInt(limit))
            .populate('smallest_unit')
            .populate('satuan.unit');

        const count = await Product.countDocuments(query);

        res.status(200).json({
            products,
            count
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ message: 'Failed to fetch products', error: error.message });
    }
};

// Get visits by apotek (patient queue)
async function getVisitsByApotek(req, res) {
    try {
        const { apotekId, statusPrescriptions } = req.query;
        console.log('Fetching visits for apotek:', apotekId, 'with status:', statusPrescriptions);
        if (!apotekId) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }

        const visits = await Visit.find({
            apotekId: apotekId,
            statusPrescriptions: statusPrescriptions
        }).populate('patientId')
            .populate('doctorId', 'name')
            .populate('apotekId', 'name')
            .sort({ queueNumber: 1, visitDate: 1 });

        res.status(200).json({ visits: visits });
    } catch (error) {
        console.error('Error fetching visits:', error);
        res.status(500).json({ message: 'Failed to fetch visits', error: error.message });
    }
};

// Update visit status (prescription status)
async function updateVisitStatus(req, res) {
    try {
        const { id } = req.params;
        const { statusPrescriptions } = req.body;

        const visit = await Visit.findByIdAndUpdate(
            id,
            { statusPrescriptions: statusPrescriptions },
            { new: true }
        );

        if (!visit) {
            return res.status(404).json({ message: 'Visit not found' });
        }

        res.status(200).json({
            message: 'Visit status updated successfully',
            visit
        });
    } catch (error) {
        console.error('Error updating visit status:', error);
        res.status(500).json({ message: 'Failed to update visit status', error: error.message });
    }
};

// Get patient by ID
async function getPatientById(req, res) {
    try {
        const { id } = req.query;

        const patient = await Patient.findOne({
            _id: id,
            deletedAt: null
        });

        if (!patient) {
            return res.status(404).json({ message: 'Patient not found' });
        }

        // Calculate age from dateOfBirth
        const patientObj = patient.toObject();
        patientObj.age = calculateAge(patient.dateOfBirth);

        res.status(200).json({ patient: patientObj });
    } catch (error) {
        console.error('Error fetching patient:', error);
        res.status(500).json({ message: 'Failed to fetch patient', error: error.message });
    }
};

// Get pending orders (transactions)
async function getPendingOrders(req, res) {
    try {
        const { apotek } = req.query;

        if (!apotek) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }

        const orders = await Transaction.find({
            apotek: apotek,
            paymentStatus: { $in: ['pending', 'paid_not_picked'] }
        })
            .sort({ transactionDate: -1 });

        res.status(200).json({ orders });
    } catch (error) {
        console.error('Error fetching pending orders:', error);
        res.status(500).json({ message: 'Failed to fetch pending orders', error: error.message });
    }
};

// Create new transaction
async function createTransaction(req, res) {
    try {
        const transactionData = req.body;

        // Validate required fields
        if (!transactionData.apotek) {
            return res.status(400).json({ message: 'Apotek ID is required' });
        }

        if (!transactionData.items || !Array.isArray(transactionData.items) || transactionData.items.length === 0) {
            return res.status(400).json({ message: 'Items are required and must be an array' });
        }

        console.log("Checking stock for product:", transactionData);

        // Check stock availability for all items
        for (const item of transactionData.items) {

            const product = await Product.findById(item.productId);

            if (!product) {
                return res.status(404).json({
                    message: `Product not found: ${item.productName}`
                });
            }
            // Find stock for this apotek
            const stockEntry = product.stock_smallest_unit
            let conversionValue;
            // Get conversion value
            if (item.unitId.toString() == "mg") {
                conversionValue = (1 / product.mass_per_smallest_unit_inMilligram);
            }
            else {
                const conversionObj = product.satuan.find(
                    (a) => a.unit.toString() === item.unitId.toString()
                );
                console.log("Conversion object:", conversionObj);
                conversionValue = conversionObj ? conversionObj.conversion : 1;
            }

            let requiredStock;
            if (item.roundUp == true) {
                requiredStock = Math.ceil(conversionValue);
            } else {
                const requiredStock = item.quantity * conversionValue;
            }

            if (!stockEntry || stockEntry.stock_smallest_unit < requiredStock) {
                return res.status(400).json({
                    message: `Insufficient stock for ${item.productName}. Available: ${stockEntry?.stock_smallest_unit || 0}, Required: ${requiredStock}`
                });
            }
        }

        // Deduct stock for paid transactions (completed or paid_not_picked)
        if (transactionData.paymentStatus === 'completed' || transactionData.paymentStatus === 'paid_not_picked') {
            await deductStock(transactionData);
        }

        const activeShift = await Shift.findOne({ end_dttm: null });
        if (activeShift) {
            transactionData.shiftId = activeShift._id;
        }

        // Generate transaction number if not provided
        if (!transactionData.transactionNumber) {
            const date = new Date();
            const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
            const random = Math.floor(Math.random() * 10000);
            transactionData.transactionNumber = `TRX-${dateStr}-${random}`;
        }

        console.log('Creating transaction with data:', transactionData.transactionNumber);

        // Create and save transaction
        const newTransaction = new Transaction({
            ...transactionData,
            transactionDate: new Date(),
            visitId: transactionData.prescription?.visitId || null
        });

        await newTransaction.save();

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

        await Visit.findOneAndUpdate(
            {
                _id: transactionData.prescription.visitId,
            },
            {
                statusPrescriptions: 'completed'
            }
        );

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

// Update transaction status (for pending orders)
async function updateTransactionStatus(req, res) {
    try {
        const { id } = req.params;
        const { action, amount, reason } = req.body;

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

                        const stockEntry = product.stock_smallest_unit

                        let conversionValue;
                        // Get conversion value
                        if (item.unitId.toString() == "mg") {
                            conversionValue = (1 / product.mass_per_smallest_unit_inMilligram);
                        }
                        else {
                            const conversionObj = product.satuan.find(
                                (a) => a.unit.toString() === item.unitId.toString()
                            );
                            console.log("Conversion object:", conversionObj);
                            conversionValue = conversionObj ? conversionObj.conversion : 1;
                        }
                        let requiredStock;
                        if (item.roundUp == true) {
                            requiredStock = Math.ceil(conversionValue);
                        } else {
                            const requiredStock = item.quantity * conversionValue;
                        }

                        if (!stockEntry || stockEntry < requiredStock) {
                            return res.status(400).json({
                                message: `Insufficient stock for ${item.productName}. Available: ${stockEntry || 0}, Required: ${requiredStock}`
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
                    transaction.paymentStatus = 'completed';
                }

                updatedTransaction = await transaction.save();
                break;

            case 'cancel':
                // Restore stock if it was deducted
                if (transaction.paymentStatus === 'paid_not_picked') {
                    await restoreStock({
                        items: transaction.items,
                        apotek: transaction.apotek
                    });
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
            message: 'Transaction status updated successfully',
            transaction: updatedTransaction
        });
    } catch (error) {
        console.error('Error updating transaction status:', error);
        res.status(500).json({
            message: 'Failed to update transaction status',
            error: error.message
        });
    }
};

async function getTransactionById(req, res) {
    try {
        const { id } = req.params;
        console.log('Fetching transaction with ID:', id);
        
        // Validate ObjectId format
        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid transaction ID format' 
            });
        }
        
        const transaction = await Transaction.findById(id)
            .populate('apotek', 'name code address')
            .populate('items.productId', 'name code stock')
            .populate('visitId', 'visitDate doctorName patientName');
        
        if (!transaction) {
            return res.status(404).json({ 
                success: false, 
                message: 'Transaction not found' 
            });
        }
        
        res.status(200).json({
            success: true,
            data: transaction
        });
    } catch (error) {
        console.error('Error fetching transaction resep:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error', 
            error: error.message 
        });
    }
};

// Helper function to calculate age from date of birth
function calculateAge(dateOfBirth) {
    if (!dateOfBirth) return '';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}

// Helper function to deduct stock
async function deductStock(transactionData) {
    for (const item of transactionData.items) {
        const product = await Product.findById(item.productId);

        if (!product) {
            console.error(`Product not found: ${item.productId}`);
            continue;
        }

        // Get conversion value
        let conversionValue;
        // Get conversion value
        if (item.unitId.toString() == "mg") {
            conversionValue = (1 / product.mass_per_smallest_unit_inMilliram);
        }
        else {
            const conversionObj = product.satuan.find(
                (a) => a.unit.toString() === item.unitId.toString()
            );
            console.log("Conversion object:", conversionObj);
            conversionValue = conversionObj ? conversionObj.conversion : 1;
        }

        let stockUpdate;
        if (item.roundUp == true) {
            stockUpdate = Math.ceil(conversionValue);
        } else {
            stockUpdate = item.quantity * conversionValue;
        }
        console.log(item.productId, 'stock update:', stockUpdate, transactionData.apotek._id);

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

        // Update batch stock if exists
        const apotekStockDetail = product.stock_smallest_unit_detail

        if (apotekStockDetail && apotekStockDetail.batches?.length > 0) {
            // Sort batches by expired_date (oldest first - FEFO)
            const sortedBatches = [...apotekStockDetail.batches].sort(
                (a, b) => new Date(a.expired_date) - new Date(b.expired_date)
            );

            let remainingToDeduct = stockUpdate;

            for (let i = 0; i < sortedBatches.length && remainingToDeduct > 0; i++) {
                const batch = sortedBatches[i];

                if (batch.quantity >= remainingToDeduct) {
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

        let conversionValue;
        // Get conversion value
        if (item.unitId.toString() == "mg") {
            conversionValue = (1 / product.mass_per_smallest_unit_inMilligram);
        }
        else {
            const conversionObj = product.satuan.find(
                (a) => a.unit.toString() === item.unitId.toString()
            );
            console.log("Conversion object:", conversionObj);
            conversionValue = conversionObj ? conversionObj.conversion : 1;
        }
        let stockUpdate;
        if (item.roundUp == true) {
            stockUpdate = Math.ceil(conversionValue);
        } else {
            stockUpdate = item.quantity * conversionValue;
        }

        await Product.findOneAndUpdate(
            {
                _id: item.productId,
                apotek: transactionData.apotek._id
            },
            {
                $inc: {
                    'stock_smallest_unit': stockUpdate
                }
            }
        );
    }
}

module.exports = { getProducts, getVisitsByApotek, updateVisitStatus, getPatientById, getPendingOrders, createTransaction, updateTransactionStatus, getTransactionById };
// module.exports = { getProducts, getVisitsByApotek, updateVisitStatus, getPatientById, getPendingOrders, createTransaction, updateTransactionStatus };