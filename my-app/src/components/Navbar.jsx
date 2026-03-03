import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Button,
  Box,
  Tooltip,
  useMediaQuery,
  useTheme,
  Menu,
  MenuItem,
} from "@mui/material";

import NotificationsIcon from "@mui/icons-material/Notifications";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import SettingsIcon from "@mui/icons-material/Settings";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";

export default function Navbar({ user, role, onLogout, showMenuButton, onMenuClick }) {
  const theme = useTheme();
  const isBelow1200 = useMediaQuery("(max-width:1200px)"); // <1200px
  const isXS = useMediaQuery(theme.breakpoints.down("sm")); 2

  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = Boolean(anchorEl);

  const handleOpenMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  return (
    <>
    <AppBar
      position="sticky"
      elevation={1}
      sx={{
        bgcolor: "background.paper",
        color: "text.primary",
        borderBottom: 1,
        borderColor: "divider",
        height: "8%",
      }}
    >
      <Toolbar
        sx={{
          justifyContent: "space-between",
          height: "100%",
          px: { xs: 2, lg: 3 },
        }}
      >
        {/* LEFT AREA */}
        <Box display="flex" alignItems="center" gap={1}>

          {/* BURGER BUTTON appears ONLY under 1200px */}
          {showMenuButton && (
            <IconButton onClick={onMenuClick} sx={{ mr: {xs: 1} }}>
              <MenuIcon fontSize={"small"} />
            </IconButton>
          )}

          {/* LOGO */}
          <Box
            component="img"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDEY2gG8Z0Wt8cx2Ez2AsTak-u_Jkqs8sAlV9lhC_oFoHFwaVsm4QoPYMefdqdsyaQbW-aJ2fv27qwC7Gc7VlGAnIPFFUgbQLePqxNaGlJssUoc6MKbWaEXGXlAL9xD4Ml9eqdrzjChY2FSFODlnu8S0TJdyNWAZxy6d6HtKqBqlGW_JtYqU2S1Gj7wJjDSWpKMebYeMqs5q1EyXukrsdU05N3xk3_ncjzDp71n6MtEOHwAhZ8oXV6_genbZwyPzednVd5BMM2qSTk"
            alt="Logo"
            sx={{
              width: {xs: 34, lg: 40},
              height: {xs: 34, lg: 40},
              mr: {xs: 1, lg: 3},
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />

          {/* TITLE hidden under 1200px */}
          <Typography fontWeight={700} sx={{ fontSize: { xs: 12 , lg: 24 } }}>
            Apotek Moro Waras
          </Typography>
        </Box>

            {/* LOGOUT BUTTON */}
          {/* <Button
            variant="contained"
            color="success"
            onClick={onLogout}
            size={isBelow1200 ? "small" : "medium"}
            sx={{
              ml: 2,
              textTransform: "none",
              borderRadius: 2,
              px: isBelow1200 ? 1.5 : 2.5,
            }}
          >
            Logout
          </Button> */}
        {/* RIGHT AREA */}
        <Box display="flex" sx={{width: {sm: '20%', md: '15%', lg: '10%'}, cursor: 'pointer' }} alignItems="center" gap={isBelow1200 ? 0 : 1} onClick={handleOpenMenu}>
          <Box display="flex" alignItems="center" sx={{width: '100%'}} gap={2} p={2}>
            <Avatar alt={user?.name} src={user?.avatar} />
            {!isXS && (
              <Box>
                <Typography variant="body1" fontWeight={600}>
                  {user?.name || "User"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {role?.name}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
    <Menu
      id="user-menu"
      anchorEl={anchorEl}
      open={open}
      onClose={handleCloseMenu}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'right',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
    >
      <MenuItem onClick={onLogout}>
        <LogoutIcon sx={{ mr: 1 }} />
        Logout
      </MenuItem>
    </Menu>
    </>
  );
}
