import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, Router, RouterProvider } from "react-router-dom";
import Login from "./pages/login";
import FirstLogin from "./pages/firstLogin";
import Home from "./pages/home";
import UserManagement from "./pages/UserManagement";
import Register from "./pages/register";
import InventoryManagement from "./pages/Inventory";
import MenuRoleManager from "./pages/MenuAndRoles";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/firstLogin",
    element: <FirstLogin />,
  },
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/userManagement",
    element: <UserManagement />,
  },
  {
    path: "/userManagement/register",
    element: <Register />,
  },
  {
    path: "/Inventory",
    element: <InventoryManagement />
  },
  {
    path: "/MenuAndRoles",
    element: <MenuRoleManager />
  }
]);

console.log(router.routes);

ReactDOM.createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />
);

