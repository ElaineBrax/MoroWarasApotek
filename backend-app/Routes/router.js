const { response } = require("express");
const express = require("express");


const router = express.Router();
const userController = require("../Controller/userController");
const inventoryController = require("../Controller/inventoryController");

router.post("/login", userController.login);
router.post("/firstLogin", userController.firstLogin);
router.post("/registerUser", userController.registerUser);
router.get("/getMenu", userController.getMenu);
router.get("/getUser", userController.getUser);
router.delete("/deleteUser/:userId", userController.deleteUser);
router.get("/getApotek", userController.getApotek);
router.get("/getRoles", userController.getRoles);
router.get("/getLastId", userController.getLastId);

router.get("/getMedicines", inventoryController.getMedicines);
router.get("/getSatuan", inventoryController.getSatuan);

exports.default = router;