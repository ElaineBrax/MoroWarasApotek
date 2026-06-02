// controllers/userController.js
const jwt = require("jsonwebtoken");
const User = require("../Model/userModel");
const Apotek = require("../Model/apotekModel");
const Role = require("../Model/roleModel");
const Menu = require("../Model/menuModel");
const Shift = require("../Model/shiftModel")
const JWT_KEY = process.env.JWT_KEY;


// 🟢 LOGIN FUNCTION
async function login(req, res) {
  try {
    const { username, password } = req.body.data;
    const user = await User.findOne({ username }).populate("role apotek");

    if (!user) {
      return res.status(401).send({ message: "User tidak ditemukan" });
    }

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

    // Generate JWT token
    let token = "";
    if (user.firstLogin.toString() !== user.lastLogin.toString()) {
      token = jwt.sign({ userID: user._id }, JWT_KEY, { expiresIn: "12h" });
    }

    if (!token) {
      return res.status(200).send({
        message: "First login, silahkan register terlebih dahulu",
        userID: user._id,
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

async function checkToken(req, res) {
  const { token } = req.query;
  console.log("Checking token:", token);

  jwt.verify(token, JWT_KEY, async (err, decoded) => {
    if (err) {
      console.log("Invalid token");
      return res.status(401).json({ msg: "Unauthorized" });
    }

    // If valid
    return res.status(200).json({ msg: "Authorized" });
  });
}


// 🟢 REGISTER NEW USER
async function registerUser(req, res) {
  try {
    const { name, username, password, role, apotek } = req.body.data;

    const newUser = new User({
      username,
      name,
      password,
      email: null,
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


// 🟢 GET MENU (Now Dynamic from MongoDB)
async function getMenu(req, res) {
  const { token, role } = req.query;
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    try {
      // find role document first (role id is in query)
      const roleDoc = await Role.findById(role);
      if (!roleDoc) {
        return res.status(404).json({ msg: "Role tidak ditemukan" });
      }

      // find all menus that include this role
      const menuUser = await Menu.find({ role: { $in: [roleDoc._id] } });

      return res.status(200).json({ msg: "Authorized", menuUser });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal mengambil menu" });
    }
  });
}

async function getUserById(req, res){
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ message: "Token a required" });
    }

    // Verify JWT
    const decoded = jwt.verify(token, JWT_KEY);

    // Find user by ID, exclude password field
    const user = await User.findById(decoded.userID).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ user });
  } catch (err) {
    console.error(err);
    if (err.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

async function getUserRole(req, res){
  try {
    const { roleID } = req.query;
    console.log("Fetching role for ID:", roleID);
    // Find user by ID, exclude password field
    const role = await Role.findById(roleID);
    console.log(role);
    res.status(200).json({ role });
  } catch (err) {
    console.error(err);
  }
};

async function getUser(req, res) {
  const { start = 0, limit = 10, token, search = "", searchBy = "" } = req.query;

  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    try {
      // Build filter
      let filter = { deletedAt: null };

      if (search && searchBy) {
        switch (searchBy) {
          case "name":
            filter.name = { $regex: search, $options: "i" };
            break;

          case "email":
            filter.email = { $regex: search, $options: "i" };
            break;

          case "username":
            filter.username = { $regex: search, $options: "i" };
            break;

          case "role":
            const matchedRole = await Role.findOne({
              name: { $regex: search, $options: "i" },
            });
            filter.role = matchedRole ? matchedRole._id : null;
            break;

          case "apotek":
            const matchedApotek = await Apotek.findOne({
              name: { $regex: search, $options: "i" },
            });
            filter.apotek = matchedApotek ? matchedApotek._id : null;
            break;
        }
      }

      // Find users with filter + pagination
      console.log(start, limit);
      const users = await User.find(filter).skip(start).limit(limit).populate("apotek","name").populate("role","name");

      return res.status(200).json({ msg: "Authorized", user: users });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal mengambil data user" });
    }
  });
}


async function getUserCount(req, res) {
  const { search = "", searchBy = "" } = req.query;

  try {
    let filter = { deletedAt: null };

    if (search && searchBy) {
      switch (searchBy) {
        case "name":
          filter.name = { $regex: search, $options: "i" };
          break;

        case "email":
          filter.email = { $regex: search, $options: "i" };
          break;

        case "username":
          filter.username = { $regex: search, $options: "i" };
          break;

        case "role":
          const matchedRole = await Role.findOne({
            name: { $regex: search, $options: "i" },
          });
          filter.role = matchedRole ? matchedRole._id : null;
          break;

        case "apotek":
          const matchedApotek = await Apotek.findOne({
            name: { $regex: search, $options: "i" },
          });
          filter.apotek = matchedApotek ? matchedApotek._id : null;
          break;
      }
    }

    const userCount = await User.countDocuments(filter);

    return res.status(200).json({ count: userCount });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ msg: "Gagal mengambil user count" });
  }
}

// 🟢 GET APOTEK LIST (from MongoDB)
async function getApotek(req, res) {
  const { token } = req.query;
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    try {
      const apotek = await Apotek.find(); // return single object, not array
      if (!apotek) return res.status(404).json({ msg: "Apotek tidak ditemukan" });
      return res.status(200).json({ msg: "Authorized", apotek });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal mengambil data apotek" });
    }
  });
}

async function getApotekById(req, res) {
  const { id } = req.query;
  const token = req.headers['authorization'];
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    try {
      const apotek = await Apotek.findById(id); // return single object, not array
      if (!apotek) return res.status(404).json({ msg: "Apotek tidak ditemukan" });
      return res.status(200).json({ msg: "Authorized", apotek });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal mengambil data apotek" });
    }
  });
}

// 🟢 GET ROLES (from MongoDB)
async function getRoles(req, res) {
  const { token } = req.query;
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    try {
      const roles = await Role.find();
      return res.status(200).json({ msg: "Authorized", role: roles });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal mengambil data role" });
    }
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

async function getUserSearch(req, res){
  const { q } = req.query;

  try {
    const users = await User.find({
      name: { $regex: q, $options: "i" },
    });

    const roleIds = users.map(u => u.role);
    const apotekIds = users.map(u => u.apotek);

    const roles = await Role.find({ _id: { $in: roleIds } });
    const apoteks = await Apotek.find({ _id: { $in: apotekIds } });

    const enrichedUsers = users.map(user => {
      const role = roles.find(r => r._id.toString() === user.role?.toString());
      const apotek = apoteks.find(a => a._id.toString() === user.apotek?.toString());

      return {
        ...user.toObject(),
        roleName: role?.name || "",
        apotekName: apotek?.name || "",
      };
    });

    res.json({ users: enrichedUsers });

  } catch (err) {
    res.status(500).json({ message: "Error fetching users" });
  }
}

async function verifyShiftPassword (req, res){
  const { token, password, form } = req.body;

  const decoded = jwt.verify(token, JWT_KEY);
  const user = await User.findById(decoded.userID);
  if (!user) {
    return res.json({ success: false });
  }
  
  if (user.password == password) {
    const newShift = new Shift({
      kode_shift: form.kodeShift,
      penanggung_jawab: form.penanggungjawab,
      bgn_dttm: new Date(),
      end_dttm: null
    });

    await newShift.save();
    return res.json({ success: true, shiftId: newShift._id });
  }

  return res.json({ success: false });
};

async function getApotekUser(req, res){
  const token = req.headers['authorization'];
  const decoded = jwt.verify(token, JWT_KEY);
  const user = await User.findById(decoded.userID).populate("apotek");

  return res.json({ apotek: user.apotek });
}

async function getCurrentUser(req, res) {
  const token = req.headers['authorization'];
  const decoded = jwt.verify(token, JWT_KEY);
  const user = await User.findById(decoded.userID);
  return res.json({ user });
}

async function getShiftDetail(req, res) {
  const { shiftId } = req.query;
  const shift = await Shift.findById(shiftId);
  return res.json({ shiftDetail: shift });
}

async function finishShift(req, res) {
  const {shiftId} = req.query
  await Shift.findByIdAndUpdate(shiftId, {
    end_dttm: new Date()
  });

  const shiftDetail = await Shift.findById(shiftId)

  return res.json({ shiftDetail });
}


// Export all controllers
module.exports = {
  login,
  registerUser,
  firstLogin,
  getLastId,
  getMenu, // ✅ now uses Menu model
  getUser,
  getApotek, 
  getApotekById,
  getRoles,
  deleteUser,
  checkToken,
  getUserById,
  getApotekUser,
  getUserRole,
  getUserCount,
  getUserSearch,
  verifyShiftPassword,
  getCurrentUser,
  getShiftDetail,
  finishShift
};
