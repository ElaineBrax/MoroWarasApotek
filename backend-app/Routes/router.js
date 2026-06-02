const { response } = require("express");
const express = require("express");

const router = express.Router();
const userController = require("../Controller/userController");
const inventoryController = require("../Controller/inventoryController");
const menuroleController = require("../Controller/menuroleController");
const wholesaleController = require("../Controller/wholesaleController");
const transnoresepController = require("../Controller/transnoresepController")
const distributorsController = require("../Controller/distributorController")
const appointmentController = require("../Controller/appointmentController")
const patientController = require("../Controller/patientController")
const visitController = require("../Controller/visitController")
const transresepController = require("../Controller/transresepController")
const transreportController = require("../Controller/transreportController")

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
router.get("/getShiftDetail", userController.getShiftDetail)

router.get("/getProduct", inventoryController.getProducts);
router.get("/getProductsSearch", inventoryController.getProductSearch);
router.get("/getSatuan", inventoryController.getSatuan);
router.get("/getProductById", inventoryController.getProductById);
router.put("/updateProduct", inventoryController.updateProduct);
router.post("/addProduct", inventoryController.addProduct);
router.get("/getCategories", inventoryController.getCategories);
router.post("/createCategory", inventoryController.createCategory);
router.put("/updateCategory/:id", inventoryController.updateCategory);
router.delete("/deleteCategory/:id", inventoryController.deleteCategory);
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

router.get("/getProductsNonLimited", transnoresepController.getProductsNonLimited);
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
router.get("/getDistributorSearch", distributorsController.getDistributorSearch)

router.get("/getAppointmentByUser", appointmentController.getAppointmentByUser)
router.post("/addAppointmentByUser", appointmentController.addAppointmentByUser)

router.get("/getAllPatients", patientController.getAllPatients);
router.get("/getPatientById/:id", patientController.getPatientById);
router.post("/addPatient", patientController.addPatient);
router.put("/updatePatient/:id", patientController.updatePatient);
router.get("/searchPatientByName", patientController.searchPatientByName);

router.get("/getAllVisits", visitController.getAllVisits);
router.get("/getVisitById/:id", visitController.getVisitById);
router.post("/createVisit", visitController.createVisit);
router.get("/getVisitsByPatient/:patientId", visitController.getVisitsByPatient);

router.get("/getProducts", transresepController.getProducts);
router.post("/updateVisitStatus", transresepController.updateVisitStatus);
router.get("/getPatientById", transresepController.getPatientById);
router.get("/getPendingOrders", transresepController.getPendingOrders);
router.post("/createTransaction", transresepController.createTransaction);
router.put("/updateTransactionStatus", transresepController.updateTransactionStatus);
router.get("/getVisitsByApotek", transresepController.getVisitsByApotek);
router.get("/transaction-resep/:id", transresepController.getTransactionById);

router.get("/getShifts", transreportController.getShifts);
router.get("/getShiftDetail", transreportController.getShiftDetail);
router.post("/createShift", transreportController.createShift);
router.put("/endShift", transreportController.endShift);
router.post("/addTransactionToShift", transreportController.addTransactionToShift);
router.get("/getDashboardStats", transreportController.getDashboardStats);

exports.default = router;