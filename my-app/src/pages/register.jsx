import React, { useState, useEffect } from "react";
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  MenuItem,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import client from "../client"; // optional, if you already have API client
import { set } from "react-hook-form";

export default function RegisterEmployee() {
  const navigate = useNavigate();

  const [apoteks, setApoteks] = useState([]);
  const [roles, setRoles] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",    
    apotek: "",
    role: "",
  });

  // Example: fetch apotek list from backend
  useEffect(() => {
    async function fetchDropdown() {
      try {
        const resApotek = await client.get("/getApotek?token=" + localStorage.getItem("token"));
        const resRole = await client.get("/getRoles?token=" + localStorage.getItem("token"));
        const resID = await client.get("/getLastId?token=" + localStorage.getItem("token"));
        setApoteks(resApotek.data.apotek);
        setRoles(resRole.data.role);
        setFormData({
            name: (resID.data.userID+1),
            username: (resID.data.userID+1),
            password: (resID.data.userID+1),
            apotek: "",
            role: "",
        });
      } catch (err) {
        console.error("Failed to load apoteks:", err);
      }
    }
    fetchDropdown();    
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
        console.log(formData);
      const res = await client.post("/registerUser", {
        data: formData
      }); // adjust your backend endpoint
      alert("Employee registered successfully!");
      navigate("/userManagement"); // back to user management page
    } catch (err) {
      console.error(err);
      alert("Failed to register employee");
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 6 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" align="center" gutterBottom>
          Register New Employee
        </Typography>

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            label="Name"
            name="name"
            fullWidth
            margin="normal"
            required
            disabled
            value={formData.name}
            onChange={handleChange}
          />

          <TextField
            label="Username"
            name="username"
            fullWidth
            margin="normal"
            required
            disabled
            value={formData.username}
            onChange={handleChange}
          />

          <TextField
            label="Password"
            name="password"
            fullWidth
            margin="normal"
            required
            disabled
            value={formData.password}
            onChange={handleChange}
          />

          <TextField
            select
            label="Apotek"
            name="apotek"
            fullWidth
            margin="normal"
            required
            value={formData.apotek}
            onChange={handleChange}
          >
            {apoteks.length > 0 ? (
              apoteks.map((a) => (
                <MenuItem key={a._id} value={a._id}>
                  {a.name}
                </MenuItem>
              ))
            ) : (
              <MenuItem disabled>No Apotek Available</MenuItem>
            )}
          </TextField>

          <TextField
            select
            label="Role"
            name="role"
            fullWidth
            margin="normal"
            required
            value={formData.role}
            onChange={handleChange}
          >
            {roles.map((role) => (
              <MenuItem key={role._id} value={role._id}>
                {role.name}
              </MenuItem>
            ))}
          </TextField>

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 2 }}
          >
            Register
          </Button>
          <Button
            variant="outlined"
            fullWidth
            sx={{ mt: 1 }}
            onClick={() => navigate("/userManagement")}
          >
            Cancel
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}
