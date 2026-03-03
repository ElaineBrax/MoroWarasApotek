const e = require("express");
const jwt = require("jsonwebtoken");
const User = require("../Model/userModel");
const Menu = require("../Model/menuModel");
const Product = require("../Model/productModel");
const Unit = require("../Model/unitModel");
const JWT_KEY = process.env.JWT_KEY

async function getProducts(req, res){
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
    } catch (err) {
        return res.status(401).json({ message: 'Failed to authenticate token' });
    }

    try {
        let filter = { deletedAt: null };
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { sku: { $regex: search, $options: "i" } }
        ];
        const products = await Product.find(filter).skip(start).limit(limit).populate("smallest_unit").populate("satuan.unit");
        const count = await Product.countDocuments(filter);
        return res.status(200).json({ products: products, count: count });
    }catch (err) {
        return res.status(500).json({ message: 'Error fetching products' });   
    }
}
exports.getProducts = getProducts;

async function getSatuan(req, res){
    const satuan = await Unit.find();
    return res.status(200).json({ msg: "Authorized", satuan: satuan });
}
exports.getSatuan = getSatuan;

async function getProductById(req, res){
    try {
        const { id } = req.query;
        console.log("Fetching product with ID:", id);
        const productbyId = await Product.findById(id);
        if (!productbyId || productbyId.deletedAt) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.status(200).json({ product: productbyId });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching product' });
    }
    
}
exports.getProductById = getProductById;

async function getProductSearch(req, res){
    try {
        const { q } = req.query;
        const productSearch = await Product.find({ name: { $regex: q, $options: "i" } }).populate("smallest_unit").populate("satuan.unit");
        if (!productSearch || productSearch.length === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }
        return res.status(200).json({ products: productSearch });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching product' });
    }
    
}
exports.getProductSearch = getProductSearch;

async function updateProduct(req, res){
    try {
        const { id } = req.query;
        console.log("Updating product with ID:", id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required",
            });
        }

        const {
            apotek,
            sku,
            name,
            stock_smallest_unit,
            smallest_unit,
            price_smallest_unit,
            mass_per_smallest_unit_inGram,
            satuan,
            batches
        } = req.body;

        // Basic validation
        if (!name) {
        return res.status(400).json({
            success: false,
            message: "Product name is required",
        });
        }

        if (satuan && Array.isArray(satuan)) {
        for (let item of satuan) {
            if (!item.unit || !item.conversion || item.price === undefined) {
            return res.status(400).json({
                success: false,
                message: "Invalid unit measurement structure",
            });
            }
        }
        }

        const baseUpdate = {
            name,
            sku,
            smallest_unit,
            mass_per_smallest_unit_inGram: Number(mass_per_smallest_unit_inGram),
            price: Number(price_smallest_unit), // schema uses "price"
            satuan: satuan?.map((item) => ({
                unit: item.unit,
                conversion: Number(item.conversion),
                price: Number(item.price),
            })),
        };

        await Product.findByIdAndUpdate(
            id,
            { $set: baseUpdate },
            { runValidators: true, new: true }
        );

        const stockResult = await Product.updateOne(
            {
                _id: id,
                "stock_smallest_unit.apotek": apotek,
            },
            {
                $set: {
                "stock_smallest_unit.$.stock_smallest_unit": Number(stock_smallest_unit),
                },
            }
        );

        if (stockResult.modifiedCount === 0) {
            await Product.updateOne(
                { _id: id },
                {
                $push: {
                    stock_smallest_unit: {
                    apotek: apotek,
                    stock_smallest_unit: Number(stock_smallest_unit),
                    },
                },
                }
            );
        }
        const detailResult = await Product.updateOne(
            {
                _id: id,
                "stock_smallest_unit_detail.apotek": apotek,
            },
            {
                $set: {
                "stock_smallest_unit_detail.$.batches": batches,
                },
            }
        );

        if (detailResult.modifiedCount === 0) {
            await Product.updateOne(
                { _id: id },
                {
                $push: {
                    stock_smallest_unit_detail: {
                    apotek: apotek,
                    batches: batches,
                    },
                },
                }
            );
        }

        const updatedProduct = await Product.findById(id);

        return res.status(200).json({
        success: true,
        message: "Product updated successfully",
        product: updatedProduct,
        });
    } catch (error) {
        console.error("Update Product Error:", error);
        return res.status(500).json({
        success: false,
        message: "Server error",
        });
    }
}
exports.updateProduct = updateProduct;

async function addProduct(req, res){
    try {
        const {
            apotek,
            sku,
            name,
            stock_smallest_unit,
            smallest_unit,
            price_smallest_unit,
            mass_per_smallest_unit_inGram,
            satuan,
            batches
        } = req.body;

        // Basic validation
        if (!name) {
        return res.status(400).json({ message: "Product name is required" });
        }

        const newProduct = await Product.create({
            name,
            sku,
            stock_smallest_unit: [
                {
                    apotek: apotek,
                    stock_smallest_unit: Number(stock_smallest_unit) || 0,
                }
            ],
            smallest_unit: smallest_unit || "",
            price: Number(price_smallest_unit) || 0,
            mass_per_smallest_unit_inGram:
                Number(mass_per_smallest_unit_inGram) || 0,
            satuan: Array.isArray(satuan) ? satuan : [],
            stock_smallest_unit_detail: [
                {
                    apotek: apotek,
                    batches: Array.isArray(batches) ? batches : [],
                }
            ],
        });

        res.status(201).json({
            message: "Product created successfully",
            data: newProduct,
        });
    } catch (error) {
        console.error("Create Product Error:", error);
        res.status(500).json({
        message: "Failed to create product",
        error: error.message,
        });
    }
}
exports.addProduct = addProduct;

async function deleteProduct(req, res){
    try {
        const { id } = req.query;
        if (!id) {
            return res.status(400).json({ message: "Product ID is required" });
        }
        await Product.findByIdAndUpdate(id, { deletedAt: new Date() });
        return res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {        
        console.error("Delete Product Error:", error);
        return res.status(500).json({ message: "Failed to delete product" });
    }
}
exports.deleteProduct = deleteProduct;

async function syncSatuan(req, res){
    try {
        const incomingUnits = req.body.units;
        const existingUnits = await Unit.find();
        const existingIds = existingUnits.map((u) =>u._id.toString());
        const incomingIds = incomingUnits.filter((u) => u._id).map((u) => u._id);

        await Unit.deleteMany({
            _id: { $nin: incomingIds },
        });

        for (let unit of incomingUnits) {
        if (unit._id) {
            await Unit.findByIdAndUpdate(unit._id, {
                name: unit.name,
            });
        } else {
            await Unit.create({
                name: unit.name,
            });
        }
        }

        res.json({ message: "Units synced successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Sync failed" });
    }
}
exports.syncSatuan = syncSatuan;

module.exports = { getProducts, getSatuan, getProductById, updateProduct, addProduct, deleteProduct, syncSatuan, getProductSearch };