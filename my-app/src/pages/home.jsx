// src/pages/Home.jsx
import React, { useEffect, useState } from "react";
import { Container, Button, Typography, Grid, Paper, CircularProgress } from "@mui/material";
import { useNavigate } from "react-router-dom";
import Navbar from "./navbar";
import client from "../client";

export default function Home() {
  const navigate = useNavigate();
  const [menus, setMenus] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  const userID = localStorage.getItem("userID");
  console.log("UserID from localStorage:", userID);
  const token = localStorage.getItem("token");
  console.log("Token from localStorage:", token);

  // Handle logout
  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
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
    const init = async () => {
        
      // 🚫 No token or userID? Go to login
      checkToken()

      try {
        // ✅ Fetch user data first
        const resUser = await client.get(`/getUserById?token=${token}&id=${userID}`);
        const userData = resUser.data.user;
        console.log("Fetched user:", userData);
        setUser(userData);

        // ✅ Fetch menus based on role
        const response = await client.get(`/getMenu?token=${token}&role=${userData.role}`);
        console.log("Menus:", response.data.menuUser);
        setMenus(response.data.menuUser);
      } catch (err) {
        console.error("Error fetching user or menus:", err);
        setError("Failed to load user or menus. Please try again later.");
      }
    };

    init();
  }, []);

  return (
    <>
      <Navbar name={user?.name} onLogout={handleLogout} />

      <Container maxWidth="md" sx={{ mt: 5 }}>
        <Typography variant="h5" gutterBottom textAlign="center">
          Welcome, {user?.name}!
        </Typography>

        <Paper elevation={3} sx={{ p: 4, borderRadius: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom textAlign="center">
            Menu
          </Typography>

          {/* Menu Buttons */}
          <Grid container spacing={3} justifyContent="center" sx={{ mt: 1 }}>
            {menus.map((menu, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    textTransform: "none",
                    fontSize: "1rem",
                  }}
                  onClick={() => navigate(menu.replaceAll(" ", ""))}
                >
                  {menu}
                </Button>
              </Grid>
            ))}
          </Grid>

          {error && (
            <Typography color="error" textAlign="center" sx={{ mt: 2 }}>
              {error}
            </Typography>
          )}
        </Paper>
      </Container>
    </>
  );
}
