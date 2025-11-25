import React, { useEffect, useState } from "react";
import { Box, Typography, CircularProgress } from "@mui/material";
import { useNavigate } from "react-router-dom";
import client from "../client";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function Home() {
  const navigate = useNavigate();
  const [menus, setMenus] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);

  const token = localStorage.getItem("token");

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const checkToken = async () => {
    if (!token) {
      navigate("/login");
      return false;
    }
    try {
      await client.get(`/checkToken?token=${token}`);
      return true;
    } catch {
      handleLogout();
      return false;
    }
  };

  useEffect(() => {
    const init = async () => {
      const valid = await checkToken();
      if (!valid) return;

      try {
        const resUser = await client.get(`/getUserById?token=${token}`);
        const userData = resUser.data.user;

        const resRole = await client.get(`/getUserRole?roleID=${userData.role}`);
        const roleData = resRole.data.role;
        setUser(userData);
        setUserRole(roleData);

        const resMenu = await client.get(`/getMenu?token=${token}&role=${userData.role}`);
        setMenus(resMenu.data.menuUser);
      } catch (err) {
        console.error(err);
        setError("Failed to load user or menus.");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  if (loading)
    return (
      <Box height="100vh" display="flex" justifyContent="center" alignItems="center">
        <CircularProgress />
      </Box>
    );

  return (
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        p: 4,
        display: "flex",
        height: "100%",
        justifyContent: "center",
        alignItems: "center",
        bgcolor: "background.default",
      }}
    >
      {error ? (
        <Typography color="error">{error}</Typography>
      ) : (
        <Box textAlign="center">
          <Typography variant="h4" fontWeight={700}>
            Welcome, {user?.name}
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            as {userRole?.name}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
