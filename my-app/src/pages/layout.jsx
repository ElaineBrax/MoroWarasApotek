import React, { useEffect, useState } from "react";
import { Box, Typography, CircularProgress, useMediaQuery } from "@mui/material";
import client from "../client";
import { Outlet, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function Layout() {
  const navigate = useNavigate();
  const [menus, setMenus] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false); // <= drawer state

  const isMobile = useMediaQuery("(max-width:1200px)"); // <= responsive switch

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
    const isPOSActive = localStorage.getItem('isPOSActive');

    console.log('Location changed:', location.pathname);
    if (isPOSActive && !location.pathname.startsWith('/POS')) {
      alert('You cannot leave POS mode. Please finish your shift first.');
      navigate('/POS/NonResep', { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    const init = async () => {
      const valid = await checkToken();
      if (!valid) return;

      try {
        const resUser = await client.get(`/getUserById?token=${token}`);
        const userData = resUser.data.user;

        const resRole = await client.get(`/getUserRole?roleID=${userData.role}`);
        setUser(userData);
        setUserRole(resRole.data.role);

        const resMenu = await client.get(`/getMenu?token=${token}&role=${userData.role}`);
        setMenus(resMenu.data.menuUser);
      } catch (err) {
        console.error(err);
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
    <Box height="100vh">
      {/* Navbar receives the burger toggle when small screen */}
      <Navbar
        user={user}
        role={userRole}
        onLogout={handleLogout}
        onMenuClick={() => setSidebarOpen(true)}
        showMenuButton={isMobile}
      />

      <Box display="flex" sx={{ height: "92%" }}>
        {/* ⬅️ Sidebar switches between a Drawer and permanent sidebar */}
        <Sidebar
          menus={menus}
          user={user}
          role={userRole}
          onNavigate={navigate}
          mobileOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          isMobile={isMobile}
        />

        {/* Main content */}
        <Box
          component="main"
          sx={{
            width: "100%",
            overflowY: "auto",
            bgcolor: "background.default",
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
