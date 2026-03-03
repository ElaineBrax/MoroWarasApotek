const Menu = require("../Model/menuModel");
const Role = require("../Model/roleModel");
const jwt = require("jsonwebtoken");
const JWT_KEY = process.env.JWT_KEY;

// 🟢 Get all menus with populated roles
async function getMenuAndRole(req, res) {
  const { token } = req.query;
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });

    try {
      const menus = await Menu.find().populate("role");
      const roles = await Role.find();
      return res.status(200).json({ msg: "Authorized", menus, roles });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal mengambil data menu" });
    }
  });
}

// 🟢 Bulk update roles for all menus
async function updateMenuRoles(req, res) {
  const { token } = req.query;
  const { updatedMenus } = req.body.data; // array of { menuId, roleIds }
    console.log(updatedMenus);
  jwt.verify(token, JWT_KEY, async (err) => {
    if (err) return res.status(401).json({ msg: "Unauthorized" });
    console.log(updatedMenus);
    try {
      for (const menuData of updatedMenus) {
        await Menu.findByIdAndUpdate(menuData.menuId, {
          role: menuData.roleIds,
        });
      }

      const refreshedMenus = await Menu.find().populate("role");
      return res.status(200).json({
        msg: "Berhasil menyimpan semua perubahan",
        menus: refreshedMenus,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ msg: "Gagal menyimpan perubahan menu" });
    }
  });
}

async function addRole(req, res) {
  const { name } = req.body.data;
  console.log(name);
  if (!name) return res.status(400).json({ msg: "Role name required" });

  const newRole = new Role({ name });
    await newRole.save();
  const roles = await Role.find();
  const menus = await Menu.find().populate("role");
  res.json({ roles, menus });
}

module.exports = { getMenuAndRole, updateMenuRoles, addRole };