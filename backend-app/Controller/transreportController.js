const jwt = require('jsonwebtoken');
const Shift = require('../Model/shiftModel');
const TransactionNoResep = require('../Model/transnoResepModel');
const TransactionResep = require('../Model/transResepModel');
const User = require('../Model/userModel');
const Menu = require('../Model/menuModel');

const JWT_KEY = process.env.JWT_KEY || 'your_jwt_secret_key';

// Get shifts with pagination and search
async function getShifts(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    const { start, limit, search, startDate, endDate } = req.query;
    console.log(start, limit, search, startDate, endDate);

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        
        // Check menu access
        const menu = await Menu.findOne({ menu: menuName });
        if (!menu) {
            return res.status(403).json({ message: 'Menu access denied' });
        }
        
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Build filter
        let filter = {};
        
        // Add date range filter
        if (startDate && endDate) {
            filter.bgn_dttm = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }
        
        // Add search filter for kode_shift
        if (search && search.trim()) {
            filter.kode_shift = { $regex: search, $options: "i" };
        }

        // Fetch shifts with pagination
        const shifts = await Shift.find(filter)
            .populate('penanggung_jawab', 'name email')
            .sort({ bgn_dttm: -1 })
            .skip(parseInt(start) || 0)
            .limit(parseInt(limit) || 10);

            console.log("Fetched shifts:", shifts);
        
        const count = await Shift.countDocuments(filter);

        // Get transaction details for each shift
        const shiftsWithDetails = await Promise.all(shifts.map(async (shift) => {
            const transactions = [];
            let totalSales = 0;
            
            for (const trans of shift.transaction_made) {
                // Search in both transaction collections
                let transaction = await TransactionNoResep.findOne({ 
                    transactionNumber: trans.transactionNumber 
                });
                
                if (!transaction) {
                    transaction = await TransactionResep.findOne({ 
                        transactionNumber: trans.transactionNumber 
                    });
                }
                
                if (transaction && transaction.paymentStatus === 'completed') {
                    const transactionData = {
                        transactionNumber: transaction.transactionNumber,
                        total: transaction.total,
                        transactionDate: transaction.transactionDate,
                        customerName: transaction.customerName
                    };
                    transactions.push(transactionData);
                    totalSales += transaction.total;
                }
            }
            
            return {
                _id: shift._id,
                kode_shift: shift.kode_shift,
                penanggung_jawab: shift.penanggung_jawab,
                bgn_dttm: shift.bgn_dttm,
                end_dttm: shift.end_dttm,
                transaction_made: shift.transaction_made,
                transactions: transactions,
                totalSales: totalSales,
                totalTransactions: transactions.length,
                createdAt: shift.createdAt,
                updatedAt: shift.updatedAt
            };
        }));

        console.log("Fetched shifts:", shiftsWithDetails.length);
        console.log("Total count:", count);
        
        return res.status(200).json({ 
            shifts: shiftsWithDetails, 
            count: count 
        });
        
    } catch (error) {
        console.error("Get Shifts Error:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// Get single shift by ID
async function getShiftDetail(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    const { id } = req.query;

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        
        // Check menu access
        const menu = await Menu.findOne({ menu: menuName });
        if (!menu) {
            return res.status(403).json({ message: 'Menu access denied' });
        }
        
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        if (!id) {
            return res.status(400).json({ message: 'Shift ID is required' });
        }

        const shift = await Shift.findById(id)
            .populate('penanggung_jawab', 'name email');
        
        if (!shift) {
            return res.status(404).json({ message: 'Shift not found' });
        }

        // Get transaction details
        const transactions = [];
        let totalSales = 0;
        
        for (const trans of shift.transaction_made) {
            let transaction = await TransactionNoResep.findOne({ 
                transactionNumber: trans.transactionNumber 
            });
            
            if (!transaction) {
                transaction = await TransactionResep.findOne({ 
                    transactionNumber: trans.transactionNumber 
                });
            }
            
            if (transaction && transaction.paymentStatus === 'completed') {
                const transactionData = {
                    transactionNumber: transaction.transactionNumber,
                    total: transaction.total,
                    transactionDate: transaction.transactionDate,
                    customerName: transaction.customerName
                };
                transactions.push(transactionData);
                totalSales += transaction.total;
            }
        }

        const shiftDetail = {
            _id: shift._id,
            kode_shift: shift.kode_shift,
            penanggung_jawab: shift.penanggung_jawab,
            bgn_dttm: shift.bgn_dttm,
            end_dttm: shift.end_dttm,
            transaction_made: shift.transaction_made,
            transactions: transactions,
            totalSales: totalSales,
            totalTransactions: transactions.length,
            createdAt: shift.createdAt,
            updatedAt: shift.updatedAt
        };
        
        console.log("Fetched shift detail:", shiftDetail);
        return res.status(200).json({ shift: shiftDetail });
        
    } catch (error) {
        console.error("Get Shift Detail Error:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// Create new shift
async function createShift(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    const { kode_shift, penanggung_jawab, bgn_dttm } = req.body;

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        
        // Check menu access
        const menu = await Menu.findOne({ menu: menuName });
        if (!menu) {
            return res.status(403).json({ message: 'Menu access denied' });
        }
        
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Validate required fields
        if (!kode_shift || !penanggung_jawab || !bgn_dttm) {
            return res.status(400).json({ 
                message: 'kode_shift, penanggung_jawab, and bgn_dttm are required' 
            });
        }

        const shift = new Shift({
            kode_shift,
            penanggung_jawab,
            apotek: user.apotek,
            bgn_dttm: new Date(bgn_dttm),
            transaction_made: []
        });
        
        await shift.save();
        await shift.populate('penanggung_jawab', 'name email');
        
        console.log("Created shift:", shift);
        return res.status(201).json({ shift: shift });
        
    } catch (error) {
        console.error("Create Shift Error:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// End shift
async function endShift(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    const { id } = req.body;

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        
        // Check menu access
        const menu = await Menu.findOne({ menu: menuName });
        if (!menu) {
            return res.status(403).json({ message: 'Menu access denied' });
        }
        
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        if (!id) {
            return res.status(400).json({ message: 'Shift ID is required' });
        }

        const shift = await Shift.findById(id);
        
        if (!shift) {
            return res.status(404).json({ message: 'Shift not found' });
        }
        
        if (shift.end_dttm) {
            return res.status(400).json({ message: 'Shift already ended' });
        }
        
        shift.end_dttm = new Date();
        await shift.save();
        
        console.log("Ended shift:", shift);
        return res.status(200).json({ shift: shift });
        
    } catch (error) {
        console.error("End Shift Error:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// Add transaction to shift
async function addTransactionToShift(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    const { shiftId, transactionId, transactionNumber } = req.body;

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        
        // Check menu access
        const menu = await Menu.findOne({ menu: menuName });
        if (!menu) {
            return res.status(403).json({ message: 'Menu access denied' });
        }
        
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        if (!shiftId || !transactionId || !transactionNumber) {
            return res.status(400).json({ 
                message: 'shiftId, transactionId, and transactionNumber are required' 
            });
        }

        const shift = await Shift.findById(shiftId);
        
        if (!shift) {
            return res.status(404).json({ message: 'Shift not found' });
        }
        
        // Check if transaction already exists in shift
        const exists = shift.transaction_made.some(
            t => t.transactionId === transactionId || t.transactionNumber === transactionNumber
        );
        
        if (exists) {
            return res.status(400).json({ message: 'Transaction already in shift' });
        }
        
        shift.transaction_made.push({ transactionId, transactionNumber });
        await shift.save();
        
        console.log("Added transaction to shift:", shift);
        return res.status(200).json({ shift: shift });
        
    } catch (error) {
        console.error("Add Transaction to Shift Error:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// Get dashboard statistics
async function getDashboardStats(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    
    const { startDate, endDate } = req.query;

    try {
        // Verify JWT token
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        
        // Check menu access
        const menu = await Menu.findOne({ menu: menuName });
        console.log("User:", user);
        console.log("Menu:", menu);
        if (!menu) {
            return res.status(403).json({ message: 'Menu access denied' });
        }
        
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Set date range
        const start = startDate ? new Date(startDate) : new Date();
        start.setHours(0, 0, 0, 0);
        
        const end = endDate ? new Date(endDate) : new Date();
        end.setHours(23, 59, 59, 999);
        
        // Get all completed transactions in date range
        const transactionsNoResep = await TransactionNoResep.find({
            apotek: user.apotek,
            paymentStatus: 'completed',
            transactionDate: { $gte: start, $lte: end }
        });
        
        const transactionsResep = await TransactionResep.find({
            apotek: user.apotek,
            paymentStatus: 'completed',
            transactionDate: { $gte: start, $lte: end }
        });
        
        const allTransactions = [...transactionsNoResep, ...transactionsResep];
        
        const totalSales = allTransactions.reduce((sum, t) => sum + t.total, 0);
        const totalTransactions = allTransactions.length;
        
        // Get active shifts (shifts that haven't ended)
        let filter = {};
        
        // Add date range filter
        if (startDate && endDate) {
            filter.bgn_dttm = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }
        const Shifts = await Shift.countDocuments({
            ...filter,
        });
        console.log("Active shifts count:", Shifts);
        
        // Get shift performance by user
        const shifts = await Shift.find({
            apotek: user.apotek,
            bgn_dttm: { $gte: start, $lte: end }
        }).populate('penanggung_jawab', 'name');
        
        const userPerformance = {};
        
        for (const shift of shifts) {
            if (shift.penanggung_jawab) {
                const userName = shift.penanggung_jawab.name;
                if (!userPerformance[userName]) {
                    userPerformance[userName] = {
                        name: userName,
                        transactions: 0,
                        totalSales: 0,
                        shifts: 0
                    };
                }
                
                // Calculate shift transactions
                let shiftTransactions = 0;
                let shiftSales = 0;
                
                for (const trans of shift.transaction_made) {
                    let transaction = await TransactionNoResep.findOne({ 
                        transactionNumber: trans.transactionNumber 
                    });
                    
                    if (!transaction) {
                        transaction = await TransactionResep.findOne({ 
                            transactionNumber: trans.transactionNumber 
                        });
                    }
                    
                    if (transaction && transaction.paymentStatus === 'completed') {
                        shiftTransactions++;
                        shiftSales += transaction.total;
                    }
                }
                
                userPerformance[userName].transactions += shiftTransactions;
                userPerformance[userName].totalSales += shiftSales;
                userPerformance[userName].shifts++;
            }
        }
        
        const performanceData = Object.values(userPerformance);
        
        const stats = {
            totalSales,
            totalTransactions,
            activeShifts: Shifts,
            performanceData,
            dateRange: {
                start,
                end
            }
        };
        
        console.log("Dashboard stats:", stats);
        return res.status(200).json({ stats });
        
    } catch (error) {
        console.error("Get Dashboard Stats Error:", error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
}

module.exports = {
    getShifts,
    getShiftDetail,
    createShift,
    endShift,
    addTransactionToShift,
    getDashboardStats
};