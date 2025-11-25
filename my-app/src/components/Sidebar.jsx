import React, { useState, useEffect } from "react";
import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Divider,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";

import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DashboardIcon from "@mui/icons-material/Dashboard";
import StorefrontIcon from "@mui/icons-material/Storefront";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import MedicationIcon from "@mui/icons-material/Medication";
import GroupIcon from "@mui/icons-material/Group";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import SettingsIcon from "@mui/icons-material/Settings";

import { useLocation } from "react-router-dom";

// icon map
const iconMap = {
  Dashboard: <DashboardIcon />,
  "Point of Sale": <StorefrontIcon />,
  Inventory: <Inventory2Icon />,
  Prescriptions: <MedicationIcon />,
  Customers: <GroupIcon />,
  Reports: <AnalyticsIcon />,
  Settings: <SettingsIcon />,
};

export default function Sidebar({
  menus,
  user,
  role,
  onNavigate,
  mobileOpen,
  onClose,
  isMobile,
}) {
  const location = useLocation();

  const parentMenus = menus.filter((m) => m.parent === null);
  const childMenus = menus.filter((m) => m.parent !== null);

  // Active route name (Dashboard, PointofSale, etc)
  const activeMenu = location.pathname.replace("/", "");

  // Which accordion is open
  const [expandedAccordion, setExpandedAccordion] = useState(null);

  // FIND ACTIVE CHILD AND ITS PARENT
  const activeChild = childMenus.find(
    (c) => c.menu.replaceAll(" ", "") === activeMenu
  );
  const activeParentId = activeChild?.parent || null;

  // AUTO-OPEN ACCORDION WHEN ACTIVE ROUTE MATCHES A CHILD
  useEffect(() => {
    if (activeParentId) {
      setExpandedAccordion(activeParentId);
    }
  }, [activeParentId]);

  const sidebarContent = (
    <Box
      sx={{
        width: 300,
        bgcolor: "background.paper",
        borderRight: 1,
        borderColor: "divider",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <List sx={{ flexGrow: 1 }}>
        {parentMenus.map((parent) => {
          const routeName = parent.menu.replaceAll(" ", "");
          const children = childMenus.filter((c) => c.parent === parent._id);
          const icon = iconMap[parent.menu] || <DashboardIcon />;

          const isActiveParent = activeMenu === routeName;

          // ---------- NO CHILDREN ----------
          if (children.length === 0) {
            return (
              <ListItemButton
                key={parent._id}
                onClick={() => {
                  onNavigate(routeName);
                  onClose?.();
                  setExpandedAccordion(null);
                }}
                selected={isActiveParent}
                sx={{
                  borderRadius: 1,
                  mx: 1,
                  my: 0.5,
                  "&.Mui-selected": {
                    bgcolor: "primary.main",
                    color: "white !important",
                  },
                  "&.Mui-selected:hover": {
                    bgcolor: "primary.dark",
                  },
                }}
              >
                <ListItemIcon sx={{ color: isActiveParent ? "white" : "inherit" }}>
                  {icon}
                </ListItemIcon>
                <ListItemText primary={parent.menu} />
              </ListItemButton>
            );
          }

          // ---------- HAS CHILDREN (Accordion) ----------
          return (
            <Accordion
              key={parent._id}
              disableGutters
              elevation={0}
              square
              expanded={expandedAccordion === parent._id}
              onChange={() =>
                setExpandedAccordion(
                  expandedAccordion === parent._id ? null : parent._id
                )
              }
              sx={{
                mx: 1,
                my: 0.5,
                bgcolor: "transparent",
                "&:before": { display: "none" },
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <ListItemIcon sx={{ color: isActiveParent ? "white" : "inherit" }}>{icon}</ListItemIcon>
                <Typography>{parent.menu}</Typography>
              </AccordionSummary>

              <AccordionDetails sx={{ p: 0, pl: 6 }}>
                {children.map((child) => {
                  const childRoute = child.menu.replaceAll(" ", "");
                  const isActiveChild = activeMenu === childRoute;

                  return (
                    <ListItemButton
                      key={child._id}
                      onClick={() => {
                        onNavigate(childRoute);
                        onClose?.();
                      }}
                      selected={isActiveChild}
                      sx={{
                        borderRadius: 1,
                        my: 0.5,
                        "&.Mui-selected": {
                          bgcolor: "primary.main",
                          color: "white !important",
                        },
                        "&.Mui-selected:hover": {
                          bgcolor: "primary.dark",
                        },
                      }}
                    >
                      <ListItemIcon sx={{ color: isActiveParent ? "white" : "inherit" }}>
                        {iconMap[child.menu] || <DashboardIcon />}
                      </ListItemIcon>
                      <ListItemText primary={child.menu} />
                    </ListItemButton>
                  );
                })}
              </AccordionDetails>
            </Accordion>
          );
        })}
      </List>

      <Divider />

      <Box display="flex" alignItems="center" gap={2} p={2}>
        <Avatar alt={user?.name} src={user?.avatar} />
        <Box>
          <Typography variant="body1" fontWeight={600}>
            {user?.name || "User"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {role?.name}
          </Typography>
        </Box>
      </Box>
    </Box>
  );

  // MOBILE DRAWER
  if (isMobile) {
    return (
      <Drawer open={mobileOpen} onClose={onClose} variant="temporary">
        {sidebarContent}
      </Drawer>
    );
  }

  // DESKTOP SIDEBAR
  return (
    <Box sx={{ height: "100%" }}>
      {sidebarContent}
    </Box>
  );
}
