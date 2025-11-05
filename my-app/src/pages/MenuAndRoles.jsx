import React, { useEffect, useState } from "react";
import {
  Container,
  Typography,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Checkbox,
  CircularProgress,
  Button,
  Stack,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import client from "../client";

export default function MenuRoleManager() {
  const [menus, setMenus] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [changedMenus, setChangedMenus] = useState({});
  const [openRoleModal, setOpenRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const res = await client.get(`/getMenuAndRole`, { params: { token } });
      setMenus(res.data.menus);
      setRoles(res.data.roles);
    } catch (err) {
      console.error(err);
      alert("Failed to load menus");
    } finally {
      setLoading(false);
    }
  };

  const toggleRole = (menuId, roleId, checked) => {
    setMenus((prev) =>
      prev.map((menu) => {
        if (menu._id === menuId) {
          let updatedRoles = menu.role.map((r) => r._id);
          if (checked) {
            if (!updatedRoles.includes(roleId)) updatedRoles.push(roleId);
          } else {
            updatedRoles = updatedRoles.filter((id) => id !== roleId);
          }
          return {
            ...menu,
            role: roles.filter((r) => updatedRoles.includes(r._id)),
          };
        }
        return menu;
      })
    );

    setChangedMenus((prev) => ({
      ...prev,
      [menuId]: true,
    }));
  };

  const handleSaveChanges = async () => {
    try {
      const updatedMenus = menus
        .filter((menu) => changedMenus[menu._id])
        .map((menu) => ({
          menuId: menu._id,
          roleIds: menu.role.map((r) => r._id),
        }));

      if (updatedMenus.length === 0) {
        alert("No changes to save");
        return;
      }

      const res = await client.put(`/updateMenuAndRole?token=${token}`, {
        data: { updatedMenus },
      });

      setMenus(res.data.menus);
      setChangedMenus({});
      alert("✅ Changes saved successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to save changes");
    }
  };

  // 🧩 Add Role modal logic
  const handleAddRole = async () => {
    console.log("Adding role:", newRoleName);
    if (!newRoleName.trim()) {
      alert("Please enter a role name");
      return;
    }
    try {
      await client.post(`/addRole`, {
         data:{
            name: newRoleName 
        }
    });
      setNewRoleName("");
      setOpenRoleModal(false);
      await fetchMenus(); // auto refresh after adding role
      alert("✅ Role added successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to add role");
    }
  };

  if (loading) {
    return (
      <Container sx={{ textAlign: "center", mt: 5 }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 5 }}>
      {/* 🔹 Header Section */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Button variant="outlined" color="secondary" onClick={() => navigate(-1)}>
          ← Back
        </Button>

        <Typography variant="h5" align="center" sx={{ flexGrow: 1 }}>
          🔐 Menu Role Management
        </Typography>

        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            color="success"
            onClick={() => setOpenRoleModal(true)}
          >
            + Add Role
          </Button>
        </Stack>
      </Box>

      {/* 🔹 Table Section */}
      <Paper sx={{ p: 2, overflowX: "auto" }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>
                <strong>Menu</strong>
              </TableCell>
              {roles.map((role) => (
                <TableCell key={role._id} align="center">
                  {role.name}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {menus.map((menu) => (
              <TableRow
                key={menu._id}
                sx={{
                  backgroundColor: changedMenus[menu._id]
                    ? "#fff8e1"
                    : "inherit",
                }}
              >
                <TableCell>{menu.menu}</TableCell>
                {roles.map((role) => {
                  const checked = menu.role.some((r) => r._id === role._id);
                  return (
                    <TableCell align="center" key={role._id}>
                      <Checkbox
                        checked={checked}
                        onChange={(e) =>
                          toggleRole(menu._id, role._id, e.target.checked)
                        }
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      {/* 🔹 Action Buttons */}
      <Stack direction="row" spacing={2} sx={{ mt: 3, justifyContent: "flex-end" }}>
        <Button variant="contained" color="primary" onClick={handleSaveChanges}>
          💾 Save Changes
        </Button>
        <Button variant="outlined" onClick={fetchMenus}>
          🔄 Refresh
        </Button>
      </Stack>

      {/* 🔹 Add Role Modal */}
      <Dialog open={openRoleModal} onClose={() => setOpenRoleModal(false)}>
        <DialogTitle>Add New Role</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Role Name"
            type="text"
            fullWidth
            variant="outlined"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenRoleModal(false)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleAddRole}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
