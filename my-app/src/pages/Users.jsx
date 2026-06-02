import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../client";
import {
  Container,
  Typography,
  Button,
  Paper,
  Table,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Box,
  CircularProgress,
  TextField,
  Pagination,
  PaginationItem,
  TableContainer,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import { Delete } from "@mui/icons-material";
import DynamicTable from "../components/Table";
import RegisterEmployee from "../components/register";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchBy, setSearchBy] = useState("name");
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [countUser, setCountUser] = useState(0);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const fetchUsers = async (start, limit, search, searchBy) => {
    try {
      const resUser = await client.get(
        `/getUser?start=${start}&limit=${limit}&search=${search}&searchBy=${searchBy}&token=${token}`
      );

      const resCount = await client.get(
        `/getUserCount?search=${search}&searchBy=${searchBy}`
      );

      setCountUser(resCount.data.count);
      setUsers(resUser.data.user);
    } catch (error) {
      console.error("Failed to fetch users:", error);
      alert("Failed to fetch users!");
    } finally {
      setLoading(false);
    }
  };

  const checkToken = async () => {
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      await client.get(`/checkToken?token=${token}`);
    } catch (error) {
      localStorage.clear();
      navigate("/login");
    }
  };

  function paginationPaging(value){
    console.log((value-1)*rowsPerPage)
    fetchUsers((value-1)*rowsPerPage, rowsPerPage, search, searchBy);
    setPage(value - 1);
    return
  }

  useEffect(() => {
    checkToken();
    fetchUsers(0, rowsPerPage, search, searchBy);
  }, []);

  useEffect(() => {
    setPage(0); // reset page
    fetchUsers(0, rowsPerPage, search, searchBy);
  }, [search, searchBy]);

  // ⭐ Filtered users based on search
  const filteredUsers = users;

  const handleDelete = async (userId) => {
    if (window.confirm("Delete this user?")) {
      try {
        await client.delete(`/deleteUser/${userId}?token=${token}`);
        alert("User deleted successfully");
        fetchUsers(0, rowsPerPage, search, searchBy);
      } catch (error) {
        alert("Failed to delete user");
      }
    }
  };

  return (
    <Box component="main"
      sx={{
        p: {lg: 5, xs: 2},
        bgcolor: "background.default",
      }}>
      <Box sx={{ display:"flex", width: "100%", mb: 3, justifyContent: "space-between", }}>
        <Typography sx={{ fontWeight: 600, fontSize: {lg: 30, sm: 25, xs: 20} }}>
          User Management
        </Typography>

        <Button
          variant="contained"
          startIcon={<AddIcon/>}
          onClick={() => setOpenAddModal(true)}   // 👈 Open modal instead
          sx={{ 
            bgcolor: "primary.main", 
            height: {lg: 50, xs: 30}, 
            fontSize: {lg: 15, xs: 10}, 
            px: {lg: 3, xs: 1},
            "& .MuiButton-startIcon > *": {
              fontSize: { lg: 20, xs: 14 }
            } 
          }}
        >
          Add User
        </Button>
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" mt={5}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* ⭐ SEARCH BAR */}
          <Box sx={{ display: "flex", mb: 3 }}>
            <TextField
              placeholder="Search users..."
              variant="outlined"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{
                width: "100%",
                maxWidth: {lg: 450, md: 400, sm: 300, xs: 200},
                "& .MuiOutlinedInput-root": {
                  height: { lg: 50, md: 45, sm: 40, xs: 35 }, // 👈 Responsive height
                  borderRadius: { lg: 4, md: 3, xs: 2 },
                }
              }}
            />
            <TextField
              select
              label="Search by"
              value={searchBy}
              onChange={(e) => setSearchBy(e.target.value)}
              SelectProps={{ native: true }}
              sx={{
                width: { lg: 180, md: 160, sm: 140, xs: 120 },
                ml: 3,
                "& .MuiOutlinedInput-root": {
                  height: { lg: 50, md: 45, sm: 40, xs: 35 },
                  borderRadius: { lg: 4, md: 3, xs: 2 },
                },
              }}
            >
              <option value="name">Name</option>
              <option value="username">Username</option>
              <option value="email">Email</option>
              <option value="role">Role</option>
              <option value="apotek">Apotek</option>
            </TextField>
          </Box>

          <Paper elevation={3} sx={{ borderRadius: 3 }}>
            {/* <DynamicTable headers={headers} data={filteredUsers} /> */}
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                      <TableCell align="center">Name</TableCell>
                      <TableCell align="center">Username</TableCell>
                      <TableCell align="center">Email</TableCell>
                      <TableCell align="center">Role</TableCell>
                      <TableCell align="center">Apotek</TableCell>
                      <TableCell align="center">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredUsers.map((row) => (
                    <TableRow key={row._id} hover>
                      <TableCell align="center">{row.name}</TableCell>
                      <TableCell align="center">{row.username}</TableCell>
                      <TableCell align="center">{row.email}</TableCell>
                      <TableCell align="center">{row.role.name}</TableCell>
                      <TableCell align="center">{row.apotek.name}</TableCell>
                      <TableCell align="center">
                        <IconButton color="error" onClick={() => handleDelete(row._id)}>
                          <Delete />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                p: 2,
              }}
            >
              <Pagination
                  count={Math.ceil(countUser / rowsPerPage)}
                  page={page + 1}
                  onChange={(e, value) => paginationPaging(value)}
                  siblingCount={0}
                  boundaryCount={0}
                  renderItem={(item) => (
                    <PaginationItem
                      {...item}
                      sx={{
                        display:
                          item.type === "page" && item.page !== page + 1
                            ? "none"
                            : "flex",
                      }}
                    />
                  )}
                />
              <Box>
                {countUser > 0 ? page * rowsPerPage + 1 : 0} - {countUser > (page + 1) * rowsPerPage ? (page + 1) * rowsPerPage : countUser} of {countUser}
              </Box>
            </Box>
          </Paper>
        </>
      )}
      <Dialog open={openAddModal} onClose={() => setOpenAddModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New User</DialogTitle>

        <DialogContent dividers>
          {/* You can replace this with your own form */}
          <RegisterEmployee onCancel={() => setOpenAddModal(false)}/>
        </DialogContent>

        
      </Dialog>
    </Box>
  );
}
