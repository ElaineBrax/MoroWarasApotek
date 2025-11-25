const { response } = require("express");
const express = require("express");

const router = express.Router();
const userController = require("../Controller/userController");
const inventoryController = require("../Controller/inventoryController");
const menuroleController = require("../Controller/menuroleController");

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

router.get("/getMedicines", inventoryController.getMedicines);
router.get("/getSatuan", inventoryController.getSatuan);

router.get("/getMenuAndRole", menuroleController.getMenuAndRole);
router.put("/updateMenuAndRole", menuroleController.updateMenuRoles);
router.post("/addRole", menuroleController.addRole)

exports.default = router;