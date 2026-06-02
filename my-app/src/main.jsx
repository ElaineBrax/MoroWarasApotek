import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, Router, RouterProvider } from "react-router-dom";
import Login from "./pages/login";
import FirstLogin from "./pages/firstLogin";
import Home from "./pages/home";
import Users from "./pages/Users";
import Register from "./components/register";
import MenuRoleManager from "./pages/MenuAndRoles";
import Layout from "./pages/layout";
import InventoryPage from "./pages/Inventory";
import DetailPage from "./pages/detailProduct";
import AddInventoryPage from "./pages/addInventory";
import WholesalePage from "./pages/wholesale";
import AddWholesalePage from "./pages/addWholesale";
import DetailWholesalePage from "./pages/detailWholesale";
import ModeKasir from "./pages/modeKasir";
import SalesPage from "./pages/salesPage"
import SalesNoResep from "./pages/salesNoResep";
import DistributorPage from "./pages/distributor"
import AppointmentPage from "./pages/appointment"
import AddPatient from "./pages/addPatient";
import PatientVisit from "./pages/patientVisit";
import SalesResep from "./pages/salesResep";
import TransactionHistory from "./pages/salesReport";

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
      { path: "/Inventory", element: <InventoryPage /> },
      { path: "/Inventory/addInventory", element: <AddInventoryPage /> },
      { path: "/Inventory/Detail/:id", element: <DetailPage /> },
      { path: "/MenuAndRoles", element: <MenuRoleManager /> },
      { path: "/WholesaleTransactions", element: <WholesalePage /> },
      { path: "/WholesaleTransactions/AddWholesale", element: <AddWholesalePage /> },
      { path: "/WholesaleTransactions/Detail/:id", element: <DetailWholesalePage /> },
      { path: "/CashierMode", element: <ModeKasir />},
      { path: "/Distributors", element: <DistributorPage />},
      { path: "/Appointment", element: <AppointmentPage />},   
      { path: "/AddPatient", element: <AddPatient /> },
      { path: "/PatientVisit", element: <PatientVisit /> },
      { path: "/TransactionHistory", element: <TransactionHistory /> }
    ],
  },
  {
    path: "/POS",
    element: <SalesPage />,
    children: [
      {path: "/POS/NonResep", element: <SalesNoResep />},
      {path: "/POS/Resep", element: <SalesResep />}
    ],
  },
]);

console.log(router.routes);

ReactDOM.createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />
);

