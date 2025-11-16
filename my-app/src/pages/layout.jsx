// import React, { useEffect, useState } from "react";
// import { Box, Typography, CircularProgress } from "@mui/material";
// import client from "../client";
// import { Outlet, useNavigate } from "react-router-dom";
// import Navbar from "../components/Navbar";
// import Sidebar from "../components/Sidebar";

// export default function Layout() {
//     const navigate = useNavigate();
//       const [menus, setMenus] = useState([]);
//       const [user, setUser] = useState(null);
//       const [error, setError] = useState(null);
//       const [loading, setLoading] = useState(true);
//       const [userRole, setUserRole] = useState(null);
    
//       const token = localStorage.getItem("token");
    
//       const handleLogout = () => {
//         localStorage.clear();
//         navigate("/login");
//       };
    
//       const checkToken = async () => {
//         if (!token) {
//           navigate("/login");
//           return false;
//         }
//         try {
//           await client.get(`/checkToken?token=${token}`);
//           return true;
//         } catch {
//           handleLogout();
//           return false;
//         }
//       };
    
//       useEffect(() => {
//         const init = async () => {
//           const valid = await checkToken();
//           if (!valid) return;
    
//           try {
//             const resUser = await client.get(`/getUserById?token=${token}`);
//             const userData = resUser.data.user;
    
//             const resRole = await client.get(`/getUserRole?roleID=${userData.role}`);
//             const roleData = resRole.data.role;
//             setUser(userData);
//             setUserRole(roleData);
    
//             const resMenu = await client.get(`/getMenu?token=${token}&role=${userData.role}`);
//             console.log(resMenu.data);
//             setMenus(resMenu.data.menuUser);
//           } catch (err) {
//             console.error(err);
//             setError("Failed to load user or menus.");
//           } finally {
//             setLoading(false);
//           }
//         };
//         init();
//       }, []);
    
//       if (loading)
//         return (
//           <Box height="100vh" display="flex" justifyContent="center" alignItems="center">
//             <CircularProgress />
//           </Box>
//         );

//   return (
//     <Box display="flex" flexDirection="column" height="100vh">
//       <Navbar onLogout={handleLogout} />

//       {/* Sidebar + main content below navbar */}
//       <Box display="flex" flexGrow={1}>
//         <Sidebar menus={menus} user={user} role={userRole} onNavigate={navigate} />

//         <Box
//           component="main"
//           sx={{
//             flexGrow: 1,
//             display: "flex",
//             bgcolor: "background.default",
//           }}
//         >
//             <Outlet />
//         </Box>
//       </Box>
//     </Box>
//   );
// }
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
    <Box display="flex" flexDirection="column" height="100vh">
      {/* Navbar receives the burger toggle when small screen */}
      <Navbar
        onLogout={handleLogout}
        onMenuClick={() => setSidebarOpen(true)}
        showMenuButton={isMobile}
      />

      <Box display="flex" flexGrow={1}>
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
            flexGrow: 1,
            display: "flex",
            bgcolor: "background.default",
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
