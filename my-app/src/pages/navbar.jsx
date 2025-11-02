// src/components/Navbar.jsx
import React from "react";
import { AppBar, Toolbar, Typography, Button, Box } from "@mui/material";

export default function navbar({ username, onLogout }) {
  return (
    <AppBar position="static" color="primary">
      <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
        {/* App Name */}
        <Typography variant="h6" component="div">
          MyApp
        </Typography>

        {/* Username and Logout */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Typography variant="subtitle1">{username}</Typography>
          <Button
            variant="contained"
            color="secondary"
            onClick={onLogout}
            sx={{ borderRadius: 2 }}
          >
            Logout
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
