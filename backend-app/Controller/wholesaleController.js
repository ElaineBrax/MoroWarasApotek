const jwt = require("jsonwebtoken");
const User = require("../Model/userModel");
const Apotek = require("../Model/apotekModel");
const Product = require("../Model/productModel");
const Role = require("../Model/roleModel");
const Unit = require("../Model/unitModel")
const Wholesale = require("../Model/wholesaleModel");
const DetailWholesale = require("../Model/detailWholesaleModel"); 
const Menu = require("../Model/menuModel"); // ✅ new import
const { default: mongoose } = require("mongoose");
const JWT_KEY = process.env.JWT_KEY;

async function getWholesaleTransactions(req, res) {
    const token = req.headers['authorization'];
    const menuName = req.headers['menuname'];
    const {start, limit, search} = req.query

    try {
        const decoded = jwt.verify(token, JWT_KEY);
        const user = await User.findById(decoded.userID);
        const menu = await Menu.findOne({menu: menuName});
        const hasAccess = menu.role.some(
            (roleId) => roleId.toString() === user.role.toString()
        );

        if (!hasAccess) {
            return res.status(403).json({ message: 'Access denied' });
        }

        try {
            let filter = { deletedAt: null };
            filter.distributor = { $regex: search, $options: "i" };
            filter.apotek = user.apotek;
            const wholesales = await Wholesale.find(filter).skip(start).limit(limit);
            const count = await Wholesale.countDocuments(filter);

            console.log("Fetched wholesales:", wholesales);
            console.log("Total count:", count);
            return res.status(200).json({ wholesales: wholesales, count: count });
        }catch (err) {
            return res.status(500).json({ message: 'Error fetching wholesales' });   
        }
    } catch (err) {
        return res.status(401).json({ message: 'Failed to authenticate token' });
    }
}
exports.getWholesaleTransactions = getWholesaleTransactions;

async function getTotalTransactions(req, res) {
    const token = req.headers['authorization'];
    const decoded = jwt.verify(token, JWT_KEY);
    const user = await User.findById(decoded.userID);
    console.log("User's apotek:", user.apotek);
    const {monthSearch, yearSearch} = req.query

    try {
        const totalAmount = await Wholesale.aggregate([
            {
                $match: {
                    apotek: new mongoose.Types.ObjectId(user.apotek),
                    $expr: {
                        $and: [
                            {
                                $eq: [
                                    { $month: "$createdAt" },
                                    Number(monthSearch)
                                ]
                            },
                            {
                                $eq: [
                                    { $year: "$createdAt" },
                                    Number(yearSearch)
                                ]
                            }
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$amount" }
                }
            }
        ]);

        console.log("Total transactions for month", monthSearch, ":", totalAmount[0]?.totalRevenue || 0);
        return res.status(200).json({ totalTransactions: totalAmount[0]?.totalRevenue || 0 });
    } catch (err) {
        console.error("Error calculating total transactions:", err);
        return res.status(500).json({ message: 'Error calculating total transactions' });
    }
}
exports.getTotalTransactions = getTotalTransactions;

async function getActiveDistributors(req, res) {
    const token = req.headers['authorization'];
    const decoded = jwt.verify(token, JWT_KEY);
    const user = await User.findById(decoded.userID);
    const {monthSearch, yearSearch} = req.query
    console.log("User's apotek:", user.apotek);
    try {
        const activeDistributors = await Wholesale.aggregate([
            {
                $match: {
                    apotek: new mongoose.Types.ObjectId(user.apotek),
                    $expr: {
                        $and: [
                            {
                                $eq: [
                                    { $month: "$createdAt" },
                                    Number(monthSearch)
                                ]
                            },
                            {
                                $eq: [
                                    { $year: "$createdAt" },
                                    Number(yearSearch)
                                ]
                            }
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: "$distributor"
                }
            },
            {
                $count: "total"
            }
        ]);

        console.log("Active distributors:", activeDistributors);
        return res.status(200).json({ activeDistributors: activeDistributors[0]?.total || 0 });
    } catch (err) {
        console.error("Error fetching active distributors:", err);
        return res.status(500).json({ message: 'Error fetching active distributors' });
    }
}
exports.getActiveDistributors = getActiveDistributors;

async function createWholesale(req, res) {
    const token = req.headers['authorization'];
    const decoded = jwt.verify(token, JWT_KEY);
    const user = await User.findById(decoded.userID);
    console.log("User's apotek:", user.apotek);
    const session = await mongoose.startSession();

    try {
        session.startTransaction();
        const {
            kodeWholesale,
            distributor,
            activityDate,
            status,
            otherFees,
            discount,
            paidAmount,
            productList,
            subtotal,
            notPaidAmount,
            grandTotal
        } = req.body;

        console.log(productList)
        console.log(productList[0].batches)
        const wholesale = new Wholesale({
            apotek: user.apotek,
            kode_wholesale: kodeWholesale,
            distributor: distributor,
            amount: grandTotal,
            paid: paidAmount,
            status,
            discount,
            otherFees,
            activity_date: activityDate,
        });
        await wholesale.save({session});

        const detailWholesale = new DetailWholesale({
            wholesaleId: wholesale._id,
            productWholesale: productList
        });
        await detailWholesale.save({session});

        for (let i = 0; i < productList.length; i++) {
            console.log(productList[i].productId)
            const productId = productList[i].productId;
            const productEdited = await Product.findById(productId);

            const selectedUnitId = productList[i].unitMeasure?.toString();

            let conversionValue = 1;

            if (selectedUnitId) {
                const foundSatuan = productEdited.satuan.find(
                    (s) => s.unit.toString() === selectedUnitId
                );

                if (foundSatuan) {
                    conversionValue = Number(foundSatuan.conversion) || 1;
                }
            }

            const quantity = Number(productList[i].quantity) || 0;
            const stockUpdate = quantity * conversionValue;
            console.log(productList[i].batches)
            productList[i].batches = productList[i].batches.map(batch => {
                const batchQuantity = Number(batch.quantity) || 0;
                return {
                    ...batch,
                    wholesaleId: wholesale._id,
                    quantity: batchQuantity * conversionValue
                };
            });

            const stockResult = await Product.updateOne(
                {
                    _id: productList[i].productId,
                    "stock_smallest_unit.apotek": user.apotek,
                },
                {
                    $inc: {
                    "stock_smallest_unit.$.stock_smallest_unit": Number(stockUpdate),
                    },
                },
                {session}
            );
    
            if (stockResult.modifiedCount === 0) {
                await Product.updateOne(
                    { _id: productList[i].productId },
                    {
                        $push: {
                            stock_smallest_unit: {
                            apotek: user.apotek,
                            stock_smallest_unit: Number(stockUpdate),
                            },
                        },
                    },
                    {session}
                );
            }
            const detailResult = await Product.updateOne(
                {
                    _id: productList[i].productId,
                    "stock_smallest_unit_detail.apotek": user.apotek,
                },
                {
                    $push: {
                    "stock_smallest_unit_detail.$.batches": productList[i].batches,
                    },
                },
                {session}
            );
    
            if (detailResult.modifiedCount === 0) {
                await Product.updateOne(
                    { _id: productList[i].productId },
                    {
                        $push: {
                            stock_smallest_unit_detail: {
                                apotek: user.apotek,
                                batches: batches,
                            },
                        },
                    },
                    {session}
                );
            }
        }

        await session.commitTransaction();
        session.endSession();
        return res.status(201).json({ message: 'Wholesale created successfully' });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error("Error creating wholesale:", err);
        return res.status(500).json({ message: 'Error creating wholesale' });
    }
}
exports.createWholesale = createWholesale;

async function getWholesaleById(req, res) {
    const token = req.headers['authorization'];
    const decoded = jwt.verify(token, JWT_KEY);
    const user = await User.findById(decoded.userID);
    console.log("User's apotek:", user.apotek);
    const { id } = req.query;

    try {
        const wholesale = await Wholesale.findById(id);
        if (!wholesale) {
            return res.status(404).json({ message: 'Wholesale not found' });
        }
        const detailWholesale = await DetailWholesale.findOne({ wholesaleId: id }).populate("productWholesale.productId").populate("productWholesale.unitMeasure").populate("productWholesale.batches.unitMeasure").populate({
            path: "productWholesale.productId",
            populate: [
                { path: "smallest_unit", select: "name" },
                { path: "satuan.unit", select: "name" }
            ]
        });
        if (!detailWholesale) {
            return res.status(404).json({ message: 'Detail wholesale not found' });
        }

        const products = detailWholesale.productWholesale.map((p) => ({
            product_id: p.productId,
            quantity: p.quantity,
            unit:p.unitMeasure,
            price: p.unit_price,
            batches: p.batches.map((b) => ({
                quantity: b.quantity,
                unit_measure: b.unitMeasure,
                expired_date: b.expired_date
            }))
        }));

        return res.status(200).json({
            wholesale: {
                ...wholesale.toObject(),
                products
            }
        });
    } catch (err) {
        console.error("Error fetching wholesale by ID:", err);
        return res.status(500).json({ message: 'Error fetching wholesale by ID' });
    }
}
exports.getWholesaleById = getWholesaleById;

async function updateWholesale(req, res) {
    const token = req.headers["authorization"];
    const decoded = jwt.verify(token, JWT_KEY);
    const user = await User.findById(decoded.userID);

    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const { wholesaleId } = req.query;

        const {
        kodeWholesale,
        distributor,
        activityDate,
        status,
        otherFees,
        discount,
        paidAmount,
        productList,
        subtotal,
        notPaidAmount,
        grandTotal
        } = req.body;

        // ==============================
        // 1️⃣ GET OLD DETAIL
        // ==============================
        const oldDetail = await DetailWholesale.findOne({
        wholesaleId,
        }).session(session);

        if (!oldDetail) {
        throw new Error("Wholesale detail not found");
        }

        // ==============================
        // 2️⃣ ROLLBACK OLD STOCK
        // ==============================
        for (let oldProduct of oldDetail.productWholesale) {

        const product = await Product.findById(oldProduct.productId).session(session);

        const selectedUnitId = oldProduct.unitMeasure?.toString();
        let conversionValue = 1;

        if (selectedUnitId) {
            const found = product.satuan.find(
            (s) => s.unit.toString() === selectedUnitId
            );
            if (found) conversionValue = Number(found.conversion) || 1;
        }

        const quantity = Number(oldProduct.quantity) || 0;
        const stockRollback = quantity * conversionValue;

        // 🔻 decrease stock
        await Product.updateOne(
            {
            _id: oldProduct.productId,
            "stock_smallest_unit.apotek": user.apotek,
            },
            {
            $inc: {
                "stock_smallest_unit.$.stock_smallest_unit": -stockRollback,
            },
            },
            { session }
        );

        // 🔻 remove old batches
        await Product.updateOne(
            {
            _id: oldProduct.productId,
            "stock_smallest_unit_detail.apotek": user.apotek,
            },
            {
            $pull: {
                "stock_smallest_unit_detail.$.batches": {
                    wholesaleId: wholesaleId,
                },
            },
            },
            { session }
        );
        }

        // ==============================
        // 3️⃣ UPDATE WHOLESALE HEADER
        // ==============================
        await Wholesale.updateOne(
        { _id: wholesaleId },
        {
            kode_wholesale: kodeWholesale,
            distributor,
            amount: grandTotal,
            paid: paidAmount,
            status,
            discount,
            otherFees,
            activity_date: activityDate,
        },
        { session }
        );

        // ==============================
        // 4️⃣ UPDATE DETAIL
        // ==============================
        await DetailWholesale.updateOne(
        { wholesaleId },
        { productWholesale: productList },
        { session }
        );

        // ==============================
        // 5️⃣ APPLY NEW STOCK
        // ==============================
        for (let i = 0; i < productList.length; i++) {

        const productId = productList[i].productId;
        const product = await Product.findById(productId).session(session);

        const selectedUnitId = productList[i].unitMeasure?.toString();
        let conversionValue = 1;

        if (selectedUnitId) {
            const found = product.satuan.find(
            (s) => s.unit.toString() === selectedUnitId
            );
            if (found) conversionValue = Number(found.conversion) || 1;
        }

        const quantity = Number(productList[i].quantity) || 0;
        const stockUpdate = quantity * conversionValue;

        // adjust batches conversion
        const convertedBatches = productList[i].batches.map(batch => ({
            ...batch,
            quantity: (Number(batch.quantity) || 0) * conversionValue,
            wholesaleId
        }));

        // 🔼 increase stock
        const stockResult = await Product.updateOne(
            {
            _id: productId,
            "stock_smallest_unit.apotek": user.apotek,
            },
            {
            $inc: {
                "stock_smallest_unit.$.stock_smallest_unit": stockUpdate,
            },
            },
            { session }
        );

        if (stockResult.modifiedCount === 0) {
            await Product.updateOne(
            { _id: productId },
            {
                $push: {
                stock_smallest_unit: {
                    apotek: user.apotek,
                    stock_smallest_unit: stockUpdate,
                },
                },
            },
            { session }
            );
        }

        await Product.updateOne(
            {
            _id: productId,
            "stock_smallest_unit_detail.apotek": user.apotek,
            },
            {
            $push: {
                "stock_smallest_unit_detail.$.batches": {
                    $each: convertedBatches,
                },
            },
            },
            { session }
        );
        }

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({
        message: "Wholesale updated successfully",
        });

    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error("Error updating wholesale:", err);
        return res.status(500).json({
        message: "Error updating wholesale",
        });
    }
}
exports.updateWholesale = updateWholesale;

module.exports = {
    getWholesaleTransactions,
    getTotalTransactions,
    getActiveDistributors,
    createWholesale,
    getWholesaleById,
    updateWholesale
}   