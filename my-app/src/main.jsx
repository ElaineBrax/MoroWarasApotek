import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, Router, RouterProvider } from "react-router-dom";
import Login from "./pages/login";
import FirstLogin from "./pages/firstLogin";
import Home from "./pages/home";
import Users from "./pages/Users";
import Register from "./pages/register";
import InventoryManagement from "./pages/Inventory";
import MenuRoleManager from "./pages/MenuAndRoles";
import Layout from "./pages/layout";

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
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/Users", element: <Users /> },
      // { path: "/userManagement/register", element: <Register /> },
      { path: "/Inventory", element: <InventoryManagement /> },
      { path: "/MenuAndRoles", element: <MenuRoleManager /> },
    ],
  },
]);

console.log(router.routes);

ReactDOM.createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />
);

