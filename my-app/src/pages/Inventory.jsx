import React, { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  TablePagination,
  TextField,
  Button,
  Chip,
  IconButton,
  CircularProgress,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Pagination,
  PaginationItem,
  Menu,
  Dialog,
  DialogTitle,
  DialogContent
} from "@mui/material";
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import FilterListIcon from "@mui/icons-material/FilterList";
import SettingsIcon from "@mui/icons-material/Settings";
import SearchIcon from "@mui/icons-material/Search";
import client from "../client";
import { useNavigate  } from "react-router-dom";
import SatuanModal from "../components/satuan";

export default function Inventory() {
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const [products, setProducts] = useState([]); // full dataset
  const [apoteks, setApoteks] = useState([]);
  const [units, setUnits] = useState([])
  const [countProduct, setCountProduct] = useState(0);
  const [filtered, setFiltered] = useState([]); // filtered & sorted
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(null);

  // pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // controls
  const [search, setSearch] = useState("");
  const [store, setStore] = useState("");

  const handleOpenMenu = (event) => {
    setAnchor(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchor(null);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchProducts(0, rowsPerPage, search);
    fetchApoteks();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
      setPage(0); // reset page
      fetchProducts(0, rowsPerPage, search);
    }, [search]);

  function paginationPaging(value){
    fetchProducts((value-1)*rowsPerPage, rowsPerPage, search);
    setPage(value - 1);
    return
  }

  function GoToDetail(productId) {
    navigate(`/Inventory/Detail/${productId}/${store}`);
  }

  async function fetchApoteks() {
    try {
      const resApotek = await client.get("/getApotek?token=" + localStorage.getItem("token"));
      setApoteks(resApotek.data.apotek);
      if (resApotek.data.apotek.length > 0) {
        setStore(resApotek.data.apotek[0]._id);
      }
    } catch (err) {
      console.error("Failed to load apoteks:", err);
    }
  }

  async function deleteProduct(productId) {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await client.delete(`/deleteProduct?id=${productId}`);
      alert("Product deleted successfully!");
      fetchProducts(page * rowsPerPage, rowsPerPage, search);
    } catch (err) {
      console.error("Failed to delete product:", err);
      alert("Failed to delete product!");
    }
  }

  const fetchProducts = async (start, limit, search) => {
      try {

        const resProduct = await client.get(
          `/getProduct?start=${start}&limit=${limit}&search=${search}`,
          {
            headers:{
              Authorization: `${token}`,
              menuname: "Inventory"
            }
          }
        );
        console.log(resProduct.data.products);
  
        setCountProduct(resProduct.data.count);
        setProducts(resProduct.data.products);
      } catch (error) {
        console.error("Failed to fetch products:", error);
        alert("Failed to fetch products!");
      } finally {
        setLoading(false);
      }
    };

  // simple client-side filtering by search and store (if backend doesn't accept query)
  useEffect(() => {
    const q = search.trim().toLowerCase();
    const filteredList = products.filter((it) => {
      if (!q) return true;
      return (
        (it.name || "").toLowerCase().includes(q) ||
        (it.sku || "").toLowerCase().includes(q)
      );
    });
    setFiltered(filteredList);
  }, [products, search, store]);

  const formatPrice = (p) => {
    if (typeof p === "number") return p.toLocaleString("id-ID", { style: "currency", currency: "IDR" });
    return p;
  };

  const renderStatusChip = (stock) => {
    if (stock === 0) return <Chip label="Out of Stock" color="error" />;
    if (stock < 20) return <Chip label="Low Stock" color="warning" />;
    return <Chip label="Available" color="success" />;
  };

  return (
    <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 6 } }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Inventory Management</Typography>

        <Box display="flex" gap={1} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel id="select-store-label">Select Store</InputLabel>
            <Select
              labelId="select-store-label"
              value={store}
              label="Select Store"
              onChange={(e) => setStore(e.target.value)}
            >
              {apoteks.map((u) => (
                <MenuItem key={u._id} value={u._id}>
                  {u.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      {/* Toolbar */}
      <Paper sx={{ p: 2, mb: 3, display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexGrow: 1, minWidth: 220 }}>
          <SearchIcon />
          <TextField
            size="small"
            placeholder="Search item name or SKU..."
            variant="standard"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
          />
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="contained" onClick={() => setOpen(true)} startIcon={<SettingsIcon />}>Manage Unit</Button>
        </Box>
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Manage Unit Measurement</DialogTitle>
          <DialogContent dividers>
            <SatuanModal onCancel={() => setOpen(false)}/>
          </DialogContent>
        </Dialog>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="contained" onClick={() => navigate(`/Inventory/addInventory/${store}`)} startIcon={<AddIcon />}>Add New Item</Button>
        </Box>
      </Paper>

      {/* Table */}
      <Paper>
        {loading ? (
          <Box sx={{ p: 6, display: "grid", placeItems: "center" }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Box sx={{ p: 4 }}>
            <Typography color="error">Error: {error}</Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{textAlign: "center" }}>Item Name</TableCell>
                    <TableCell sx={{textAlign: "center" }}>SKU</TableCell>
                    <TableCell sx={{textAlign: "center" }}>Stock</TableCell>
                    <TableCell sx={{textAlign: "center" }}>Price</TableCell>
                    <TableCell sx={{textAlign: "center" }}>Status</TableCell>
                    <TableCell sx={{textAlign: "center" }}>Actions</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filtered.map((row) => {
                    const selectedStock = row.stock_smallest_unit?.find(
                      (s) => s.apotek === store
                    );

                    const stockValue = selectedStock?.stock_smallest_unit || 0;
                    return (
                    <TableRow key={row.sku || `${row.name}-${Math.random()}`}>
                      <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>{row.name}</TableCell>
                      <TableCell sx={{textAlign: "center" }}>{row.sku}</TableCell>
                      <TableCell sx={{textAlign: "center" }}>{stockValue} {row.smallest_unit.name}</TableCell>
                      <TableCell sx={{textAlign: "center" }}>{formatPrice(row.price)}</TableCell>
                      <TableCell sx={{textAlign: "center" }}>{renderStatusChip(stockValue)}</TableCell>
                      <TableCell sx={{textAlign: "center" }}>
                        <IconButton size="small" onClick={() => GoToDetail(row._id)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => deleteProduct(row._id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  )})}

                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>No items found.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                p: 2,
              }}
            >
              <Pagination
                  count={Math.ceil(countProduct / rowsPerPage)}
                  page={page + 1}
                  onChange={(e, value) => paginationPaging(value)}
                  siblingCount={0}
                  boundaryCount={0}
                  renderItem={(item) => (
                    <PaginationItem
                      {...item}
                      sx={{
                        display:
                          item.type === "page" && item.page !== page + 1
                            ? "none"
                            : "flex",
                      }}
                    />
                  )}
                />
              <Box>
                {countProduct > 0 ? page * rowsPerPage + 1 : 0} - {countProduct > (page + 1) * rowsPerPage ? (page + 1) * rowsPerPage : countProduct} of {countProduct}
              </Box>
            </Box>
          </>
        )}
      </Paper>
    </Box>
  );
}
