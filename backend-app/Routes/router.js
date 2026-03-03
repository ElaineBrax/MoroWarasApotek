const { response } = require("express");
const express = require("express");

const router = express.Router();
const userController = require("../Controller/userController");
const inventoryController = require("../Controller/inventoryController");
const menuroleController = require("../Controller/menuroleController");
const wholesaleController = require("../Controller/wholesaleController");
const transnoresepController = require("../Controller/transnoresepController")
const distributorsController = require("../Controller/distributorController")

router.get("/checkToken", userController.checkToken);
router.post("/login", userController.login);
router.post("/firstLogin", userController.firstLogin);
router.post("/registerUser", userController.registerUser);
router.get("/getMenu", userController.getMenu);
router.get("/getUser", userController.getUser);
router.get("/getUserCount", userController.getUserCount)
router.delete("/deleteUser/:userId", userController.deleteUser);
router.get("/getApotek", userController.getApotek);
router.get("/getRoles", userController.getRoles);
router.get("/getLastId", userController.getLastId);
router.get("/getUserById", userController.getUserById);
router.get("/getUserRole", userController.getUserRole);
router.get("/getUserSearch", userController.getUserSearch);
router.post("/verifyShiftPassword", userController.verifyShiftPassword);
router.get("/getApotekUser", userController.getApotekUser)
router.get("/getApotekById", userController.getApotekById)
router.get("/getCurrentUser", userController.getCurrentUser)
router.post("/finishShift", userController.finishShift)

router.get("/getProduct", inventoryController.getProducts);
router.get("/getProductsSearch", inventoryController.getProductSearch);
router.get("/getSatuan", inventoryController.getSatuan);
router.get("/getProductById", inventoryController.getProductById);
router.put("/updateProduct", inventoryController.updateProduct);
router.post("/addProduct", inventoryController.addProduct);
router.delete("/deleteProduct", inventoryController.deleteProduct);
router.post("/syncSatuan", inventoryController.syncSatuan);

router.get("/getMenuAndRole", menuroleController.getMenuAndRole);
router.put("/updateMenuAndRole", menuroleController.updateMenuRoles);
router.post("/addRole", menuroleController.addRole)

router.get("/getWholesaleTransactions", wholesaleController.getWholesaleTransactions);
router.get("/getTotalTransactions", wholesaleController.getTotalTransactions);
router.get("/getActiveDistributors", wholesaleController.getActiveDistributors);
router.post("/createWholesale", wholesaleController.createWholesale);
router.get("/getWholesaleById", wholesaleController.getWholesaleById);
router.put("/updateWholesale", wholesaleController.updateWholesale)

router.post('/transaction/create', transnoresepController.createTransaction);
router.get('/getPendingOrders', transnoresepController.getPendingOrders);
router.get('/transaction/:id', transnoresepController.getTransactionById);
router.patch('/transaction/:id', transnoresepController.updateOrderStatus);
router.get('/transactions', transnoresepController.getTransactionsByDateRange);
router.get('/transaction-stats', transnoresepController.getTransactionStats);

router.get("/getDistributors", distributorsController.getDistributors);
router.post("/addDistributor", distributorsController.addDistributor);
router.put("/updateDistributor/:id", distributorsController.updateDistributor)
router.get("/getDistributorById/:id", distributorsController.getDistributorById)

exports.default = router;