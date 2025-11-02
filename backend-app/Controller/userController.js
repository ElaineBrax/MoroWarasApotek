// controllers/userController.js
const jwt = require("jsonwebtoken");
const User = require("../Model/userModel"); // Import the Mongoose model
const JWT_KEY = process.env.JWT_KEY


// Static data for apotek, role, and menu (you can later move these to DB too)
const apotek = [
  {
    id: 1,
    name: "Apotek Moro Waras",
    address: "Jl. Raya No. 123, Jakarta",
    phone: "021-12345678",
  },
];

const role = [
  { id: 1, name: "admin" },
  { id: 2, name: "apoteker" },
  { id: 3, name: "dokter" },
  { id: 4, name: "asisten" },
];

const menu = [
  { id: 1, menu: "User Management", role: [1] },
  { id: 2, menu: "Inventory", role: [1, 2, 4] },
  { id: 3, menu: "Reports", role: [1, 2, 3] },
  { id: 4, menu: "Settings", role: [1, 2, 3, 4] },
];


// 🟢 LOGIN FUNCTION
async function login(req, res) {
  try {
    const { username, password } = req.body.data;
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(401).send({ message: "User tidak ditemukan" });
    }

    // For simplicity: plain-text password check (in production, hash it)
    if (user.password !== password) {
      return res.status(401).send({ message: "Password salah" });
    }

    const date = new Date();

    // Set firstLogin & lastLogin timestamps
    if (!user.firstLogin) {
      user.firstLogin = date;
    }
    user.lastLogin = date;

    await user.save();

    // Generate JWT token (skip if first login)
    let token = "";
    if (user.firstLogin.toString() !== user.lastLogin.toString()) {
      token = jwt.sign({ username: user.username }, JWT_KEY, { expiresIn: "1h" });
    }

    if (!token) {
      return res.status(200).send({
        message: "First login, silahkan register terlebih dahulu",
        user,
      });
    }

    return res.status(200).send({
      token,
      user,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Server error" });
  }
}


// 🟢 REGISTER NEW USER
async function registerUser(req, res) {
  try {
    const { name, username, password, role, apotek } = req.body.data;

    const newUser = new User({
      username,
      name,
      password,
      email: "", // can update later
      role,
      apotek,
    });

    await newUser.save();
    return res.status(201).send({ message: "User berhasil dibuat" });
  } catch (err) {
    console.error(err);
    return res.status(500).send({ message: "Gagal membuat user", error: err.message });
  }
}


// 🟢 UPDATE FIRST LOGIN INFO
async function firstLogin(req, res) {
  try {
    const { id, username, email, password, name } = req.body.data;
    const user = await User.findById(id);

    if (!user) return res.status(404).send({ message: "User tidak ditemukan" });

    user.username = username;
    user.email = email;
    user.password = password;
    user.name = name;

    await user.save();
    return res.status(201).send({ message: "User berhasil diupdate" });
  } catch (err) {
    return res.status(500).send({ message: "Gagal update user" });
  }
}


// 🟢 GET LAST USER ID
async function getLastId(req, res) {
  try {
    const lastUser = await User.findOne().sort({ _id: -1 });
    if (!lastUser) return res.status(200).json({ msg: "No users found", userID: 0 });
    return res.status(200).json({ msg: "Authorized", userID: lastUser._id });
  } catch (err) {
    return res.status(500).json({ msg: "Server error" });
  }
}


// 🟢 GET MENU (JWT protected)
function getMenu(req, res) {
  const { token, role } = req.query;
  jwt.verify(token, JWT_KEY, (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    const menuUser = menu
      .filter((m) => m.role.includes(parseInt(role)))
      .map((m) => m.menu);

    return res.status(200).json({ msg: "Authorized", menuUser });
  });
}


// 🟢 GET USERS (JWT protected)
async function getUser(req, res) {
  const { token } = req.query;
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    const users = await User.find({ deletedAt: null });
    return res.status(200).json({ msg: "Authorized", user: users });
  });
}


// 🟢 GET APOTEK LIST (JWT protected)
function getApotek(req, res) {
  const { token } = req.query;
  jwt.verify(token, JWT_KEY, (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });
    return res.status(200).json({ msg: "Authorized", apotek });
  });
}


// 🟢 GET ROLES (JWT protected)
function getRoles(req, res) {
  const { token } = req.query;
  jwt.verify(token, JWT_KEY, (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });
    return res.status(200).json({ msg: "Authorized", role });
  });
}


// 🟢 DELETE USER (soft delete)
async function deleteUser(req, res) {
  const { token } = req.query;
  const { userId } = req.params;

  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: "User tidak ditemukan" });

    user.deletedAt = new Date();
    await user.save();

    return res.status(200).json({ msg: "Authorized - user deleted" });
  });
}


// Export all controllers
module.exports = {
  login,
  registerUser,
  firstLogin,
  getLastId,
  getMenu,
  getUser,
  getApotek,
  getRoles,
  deleteUser,
};
