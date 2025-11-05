import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../client";
import {
  Container,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Box,
  CircularProgress,
  Tab,
} from "@mui/material";
import { Edit, Delete, ArrowBack } from "@mui/icons-material";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [apoteks, setApoteks] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const userID = localStorage.getItem("userID");
  const token = localStorage.getItem("token");

  // Fetch users from backend
  const fetchUsers = async () => {
    try {
      const resUser = await client.get("/getUser?token=" + localStorage.getItem("token")); // Adjust endpoint
      const resApotek = await client.get("/getApotek?token=" + localStorage.getItem("token"));
      const resRole = await client.get("/getRoles?token=" + localStorage.getItem("token"));
      console.log(resApotek.data.apotek);
      console.log(resUser.data.user);
      setUsers(resUser.data.user);
      setApoteks(resApotek.data.apotek);
      setRoles(resRole.data.role);
    } catch (error) {
      console.error("Failed to fetch users:", error);
      alert("Failed to fetch users!");
    } finally {
      setLoading(false);
    }
  };

  const getApotekName = (apotekId) => {
    const apotek = apoteks.find((a) => a._id === apotekId || a.id === apotekId);
    return apotek ? apotek.name : "-";
  };

  const getRoleName = (roleId) => {
    const role = roles.find((r) => r._id === roleId || r.id === roleId);
    return role ? role.name : "-";
  };

  const checkToken = async () => {
    if (!token || !userID) {
        console.warn("No token or user found, redirecting...");
        navigate("/login");
        return;
      }

      // ✅ Check token
      try {
        const tokens = await client.get(`/checkToken?token=${token}`);
        console.log("Token status:", tokens.status);
      } catch (error) {
        localStorage.clear();
        navigate("/login");
        return;
      }
  }

  useEffect(() => {
    checkToken();
    fetchUsers();
  }, []);

  const handleBack = () => {
    navigate("/");
  };

  // Navigate to register page
  const handleRegister = () => {
    navigate("/userManagement/register"); // Adjust path to match your register page
  };

  // Edit user
  const handleEdit = (userId) => {
    navigate(`/users/edit/${userId}`); // Navigate to edit page
  };

  // Delete user
  const handleDelete = async (userId) => {
    if (window.confirm("Are you sure you want to delete this user?")) {
      try {
        await client.delete(`/deleteUser/${userId}?token=` + localStorage.getItem("token"));
        alert("User deleted successfully!");
        fetchUsers();
      } catch (error) {
        console.error("Failed to delete user:", error);
        alert("Failed to delete user!");
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 5 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Button
            variant="outlined"
            color="secondary"
            startIcon={<ArrowBack />}
            onClick={handleBack}
            sx={{ borderRadius: 2 }}
          >
            Back
        </Button>
        <Typography variant="h4">User Management</Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={handleRegister}
          sx={{ borderRadius: 2 }}
        >
          Register User
        </Button>
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" mt={5}>
          <CircularProgress />
        </Box>
      ) : (
        <Paper elevation={3} sx={{ borderRadius: 3 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell align="center"><strong>Name</strong></TableCell>
                  <TableCell align="center"><strong>Username</strong></TableCell>
                  <TableCell align="center"><strong>Email</strong></TableCell>
                  <TableCell align="center"><strong>Apotek</strong></TableCell>
                  <TableCell align="center"><strong>Role</strong></TableCell>
                  <TableCell align="center"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.length > 0 ? (
                  users.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell align="center">{user.name}</TableCell>
                      <TableCell align="center">{user.username}</TableCell>
                      <TableCell align="center">{user.email}</TableCell>
                      <TableCell align="center">
                        {getApotekName(user.apotek)}
                      </TableCell>
                      <TableCell align="center">
                        {getRoleName(user.role)}
                      </TableCell>
                      <TableCell align="center">
                        {/* <IconButton
                          color="primary"
                          onClick={() => handleEdit(user.id)}
                        >
                          <Edit />
                        </IconButton> */}
                        <IconButton
                          color="error"
                          onClick={() => handleDelete(user.id)}
                        >
                          <Delete />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Container>
  );
}
