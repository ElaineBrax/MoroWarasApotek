// import React from "react";
// import {
//   AppBar,
//   Toolbar,
//   Typography,
//   IconButton,
//   Button,
//   Box,
//   Tooltip,
// } from "@mui/material";
// import NotificationsIcon from "@mui/icons-material/Notifications";
// import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
// import SettingsIcon from "@mui/icons-material/Settings";

// export default function Navbar({ onLogout }) {
//   return (
//     <AppBar
//       position="sticky"
//       elevation={1}
//       sx={{
//         bgcolor: "background.paper",
//         color: "text.primary",
//         borderBottom: 1,
//         borderColor: "divider",
//       }}
//     >
//       <Toolbar sx={{ justifyContent: "space-between" }}>
//         <Box display="flex" alignItems="center" gap={2}>
//           <Box
//             component="img"
//             src="https://lh3.googleusercontent.com/aida-public/AB6AXuDEY2gG8Z0Wt8cx2Ez2AsTak-u_Jkqs8sAlV9lhC_oFoHFwaVsm4QoPYMefdqdsyaQbW-aJ2fv27qwC7Gc7VlGAnIPFFUgbQLePqxNaGlJssUoc6MKbWaEXGXlAL9xD4Ml9eqdrzjChY2FSFODlnu8S0TJdyNWAZxy6d6HtKqBqlGW_JtYqU2S1Gj7wJjDSWpKMebYeMqs5q1EyXukrsdU05N3xk3_ncjzDp71n6MtEOHwAhZ8oXV6_genbZwyPzednVd5BMM2qSTk"
//             alt="Logo"
//             sx={{
//               width: 40,
//               height: 40,
//               borderRadius: "50%",
//               objectFit: "cover",
//             }}
//           />
//           <Typography variant="h6" fontWeight={700}>
//             Apotek Moro Waras
//           </Typography>
//         </Box>

//         <Box display="flex" alignItems="center" gap={1}>
//           <Tooltip title="Notifications">
//             <IconButton color="inherit">
//               <NotificationsIcon />
//             </IconButton>
//           </Tooltip>
//           <Tooltip title="Help">
//             <IconButton color="inherit">
//               <HelpOutlineIcon />
//             </IconButton>
//           </Tooltip>
//           <Tooltip title="Settings">
//             <IconButton color="inherit">
//               <SettingsIcon />
//             </IconButton>
//           </Tooltip>
//           <Button
//             variant="contained"
//             color="success"
//             onClick={onLogout}
//             sx={{ ml: 2, textTransform: "none", borderRadius: 2 }}
//           >
//             Logout
//           </Button>
//         </Box>
//       </Toolbar>
//     </AppBar>
//   );
// }
import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Button,
  Box,
  Tooltip,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import SettingsIcon from "@mui/icons-material/Settings";
import MenuIcon from "@mui/icons-material/Menu";

export default function Navbar({ onLogout, showMenuButton, onMenuClick }) {
  return (
    <AppBar
      position="sticky"
      elevation={1}
      sx={{
        bgcolor: "background.paper",
        color: "text.primary",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Toolbar sx={{ justifyContent: "space-between" }}>

        {/* LEFT SIDE */}
        <Box display="flex" alignItems="center" gap={2}>
          {/* BURGER BUTTON (only mobile/tablet) */}
          {showMenuButton && (
            <IconButton onClick={onMenuClick}>
              <MenuIcon />
            </IconButton>
          )}

          <Box
            component="img"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDEY2gG8Z0Wt8cx2Ez2AsTak-u_Jkqs8sAlV9lhC_oFoHFwaVsm4QoPYMefdqdsyaQbW-aJ2fv27qwC7Gc7VlGAnIPFFUgbQLePqxNaGlJssUoc6MKbWaEXGXlAL9xD4Ml9eqdrzjChY2FSFODlnu8S0TJdyNWAZxy6d6HtKqBqlGW_JtYqU2S1Gj7wJjDSWpKMebYeMqs5q1EyXukrsdU05N3xk3_ncjzDp71n6MtEOHwAhZ8oXV6_genbZwyPzednVd5BMM2qSTk"
            alt="Logo"
            sx={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />
          <Typography variant="h6" fontWeight={700}>
            Apotek Moro Waras
          </Typography>
        </Box>

        {/* RIGHT SIDE */}
        <Box display="flex" alignItems="center" gap={1}>
          <Tooltip title="Notifications">
            <IconButton color="inherit">
              <NotificationsIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Help">
            <IconButton color="inherit">
              <HelpOutlineIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Settings">
            <IconButton color="inherit">
              <SettingsIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            color="success"
            onClick={onLogout}
            sx={{ ml: 2, textTransform: "none", borderRadius: 2 }}
          >
            Logout
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
