import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Checkbox,
  Button,
  CircularProgress,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  List,
  ListItemButton,
  ListItemText,
} from "@mui/material";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

import client from "../client";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function RolePermissionPage() {
  const [menus, setMenus] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [changedMenus, setChangedMenus] = useState({});
  const [openRoleModal, setOpenRoleModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [newRoleName, setNewRoleName] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const res = await client.get(`/getMenuAndRole`, {
        params: { token },
      });
      setMenus(res.data.menus);
      setRoles(res.data.roles);
      console.log(res.data.menus);
      setSelectedRole(res.data.roles[0]); // Auto-select first role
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

    setChangedMenus((prev) => ({ ...prev, [menuId]: true }));
  };

  const handleSaveChanges = async () => {
    try {
      const updatedMenus = menus
        .filter((m) => changedMenus[m._id])
        .map((m) => ({
          menuId: m._id,
          roleIds: m.role.map((r) => r._id),
        }));

      if (updatedMenus.length === 0) return alert("No changes to save");

      const res = await client.put(`/updateMenuAndRole?token=${token}`, {
        data: { updatedMenus },
      });

      setMenus(res.data.menus);
      setChangedMenus({});
      alert("Changes saved successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to save changes");
    }
  };

  const handleAddRole = async () => {
    if (!newRoleName.trim()) return alert("Please enter role name");

    console.log("Adding role:", newRoleName);
    try {
      await client.post(`/addRole`, {
         data:{
            name: newRoleName 
        }
      });

      setNewRoleName("");
      setOpenRoleModal(false);
      fetchMenus();
    } catch (err) {
      console.error(err);
      alert("Failed to add role");
    }
  };

  if (loading) {
    return (
      <Box textAlign="center" mt={5}>
        <CircularProgress />
      </Box>
    );
  }

  // Group menus by parent
  const groupedMenus = menus.reduce((acc, menu) => {
    const parentId = menu.parent || "root";
    if (!acc[parentId]) acc[parentId] = [];
    acc[parentId].push(menu);
    return acc;
  }, {});


  return (
    <Box display="flex">

      {/* PAGE CONTENT */}
      <Box p={4} flexGrow={1}>
        <Typography variant="h4" fontWeight="bold">
          User Roles & Permissions
        </Typography>
        <Typography color="gray" mb={3}>
          Define roles, assign permissions, and control menu accessibility.
        </Typography>

        <Box display="grid" gridTemplateColumns="300px 1fr" gap={3}>
          {/* LEFT ROLES LIST */}
          <Paper sx={{ p: 2 }}>
            <Box display="flex" justifyContent="space-between">
              <Typography fontWeight="bold">Roles</Typography>
              <Button variant="contained" onClick={() => setOpenRoleModal(true)}>
                Add Role
              </Button>
            </Box>

            <List sx={{ mt: 2 }}>
              {roles.map((r) => (
                <ListItemButton
                  key={r._id}
                  onClick={() => setSelectedRole(r)}
                  selected={selectedRole?._id === r._id}
                >
                  <ListItemText primary={r.name} />
                </ListItemButton>
              ))}
            </List>
          </Paper>

          {/* RIGHT PERMISSIONS TABLE */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight="bold">
              Permissions for {selectedRole?.name}
            </Typography>

            <Divider sx={{ my: 2 }} />

            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>
                    <strong>Menu Item</strong>
                  </TableCell>
                  <TableCell align="center">
                    <strong>Access</strong>
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {/* Loop parents first (menus with parent=null) */}
                {groupedMenus["root"]?.map((parentMenu) => {
                  const children = groupedMenus[parentMenu._id] || [];

                  const isCheckedParent = parentMenu.role.some(
                    (r) => r._id === selectedRole._id
                  );

                  return (
                    <React.Fragment key={parentMenu._id}>

                      {/* PARENT ROW */}
                      <TableRow>
                        <TableCell>
                          {parentMenu.menu}
                        </TableCell>

                        <TableCell align="center">
                          {/* Only show checkbox if NO children */}
                          {children.length === 0 && (
                            <Checkbox
                              checked={isCheckedParent}
                              onChange={(e) =>
                                toggleRole(
                                  parentMenu._id,
                                  selectedRole._id,
                                  e.target.checked
                                )
                              }
                              icon={<RadioButtonUncheckedIcon />}
                              checkedIcon={<CheckCircleIcon />}
                            />
                          )}
                        </TableCell>
                      </TableRow>

                      {/* CHILD MENUS */}
                      {children.map((child) => {
                        const checkedChild = child.role.some(
                          (r) => r._id === selectedRole._id
                        );

                        return (
                          <TableRow key={child._id} >
                            <TableCell sx={{ pl: 7 }}>
                              {child.menu}
                            </TableCell>
                            <TableCell align="center">
                              <Checkbox
                                checked={checkedChild}
                                onChange={(e) =>
                                  toggleRole(child._id, selectedRole._id, e.target.checked)
                                }
                                icon={<RadioButtonUncheckedIcon />}
                                checkedIcon={<CheckCircleIcon />}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}

                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>

            <Stack direction="row" justifyContent="flex-end" spacing={2} mt={3}>
              <Button variant="outlined" onClick={fetchMenus}>
                Refresh
              </Button>

              <Button variant="contained" onClick={handleSaveChanges}>
                Save Changes
              </Button>
            </Stack>
          </Paper>
        </Box>

        {/* ADD ROLE MODAL */}
        <Dialog open={openRoleModal} onClose={() => setOpenRoleModal(false)}>
          <DialogTitle>Add New Role</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              label="Role Name"
              fullWidth
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              sx={{
                mt:1
              }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenRoleModal(false)}>Cancel</Button>
            <Button variant="submit" onClick={handleAddRole}>
              Save
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
}
