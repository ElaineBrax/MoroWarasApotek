import React, { useEffect, useState, useCallback, useRef } from "react";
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Switch,
  Alert,
  Snackbar,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import SettingsIcon from "@mui/icons-material/Settings";
import CategoryIcon from "@mui/icons-material/Category";
import client from "../client";
import { useNavigate } from "react-router-dom";
import SatuanModal from "../components/satuan";

export default function Inventory() {
  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [apoteks, setApoteks] = useState([]);
  const [units, setUnits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [countProduct, setCountProduct] = useState(0);
  const [loading, setLoading] = useState(true);
  const [openUnitModal, setOpenUnitModal] = useState(false);
  const [openCategoryModal, setOpenCategoryModal] = useState(false);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Debounce timer ref
  const debounceTimerRef = useRef(null);

  // Category form states
  const [categoryForm, setCategoryForm] = useState({
    id: null,
    name: "",
    selling_status: "non-limited",
  });
  const [isEditingCategory, setIsEditingCategory] = useState(false);

  // pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // controls
  const [search, setSearch] = useState("");
  const [store, setStore] = useState("");

  // Debounced search function
  const debouncedFetchProducts = useCallback((newSearch, newPage, newStore) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      fetchProducts(newPage * rowsPerPage, rowsPerPage, newSearch, newStore);
    }, 500); // 500ms debounce delay
  }, [rowsPerPage]);

  // Fetch products with proper parameters
  const fetchProducts = async (start, limit, searchQuery, storeId) => {
    if (!storeId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const resProduct = await client.get(
        `/getProduct?start=${start}&limit=${limit}&search=${searchQuery}&apotek=${storeId}`,
        {
          headers: {
            Authorization: `${token}`,
            menuname: "Inventory"
          }
        }
      );
      
      setCountProduct(resProduct.data.count);
      setProducts(resProduct.data.products);
    } catch (error) {
      console.error("Failed to fetch products:", error);
      setError("Failed to fetch products!");
      setSnackbar({ open: true, message: "Failed to fetch products!", severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchApoteks();
    fetchCategories();
  }, []);

  // Load products when store changes
  useEffect(() => {
    if (store) {
      setPage(0);
      fetchProducts(0, rowsPerPage, search, store);
    }
  }, [store]);

  // Handle search with debounce
  useEffect(() => {
    if (store) {
      setPage(0);
      debouncedFetchProducts(search, 0, store);
    }
    
    // Cleanup debounce on unmount or when search changes
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [search, debouncedFetchProducts]);

  // Handle page change
  const handlePageChange = (event, newPage) => {
    const newPageIndex = newPage - 1;
    setPage(newPageIndex);
    fetchProducts(newPageIndex * rowsPerPage, rowsPerPage, search, store);
  };

  function GoToDetail(productId) {
    navigate(`/Inventory/Detail/${productId}`);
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
      setSnackbar({ open: true, message: "Failed to load stores", severity: "error" });
    }
  }

  async function fetchCategories() {
    try {
      const res = await client.get("/getCategories");
      setCategories(res.data.category || []);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
      setSnackbar({ open: true, message: "Failed to fetch categories", severity: "error" });
    }
  }

  async function addCategory() {
    if (!categoryForm.name.trim()) {
      setSnackbar({ open: true, message: "Category name is required", severity: "error" });
      return;
    }

    try {
      const payload = {
        name: categoryForm.name,
        selling_status: categoryForm.selling_status,
      };

      if (isEditingCategory && categoryForm.id) {
        await client.put(`/updateCategory/${categoryForm.id}`, payload, {
          headers: { Authorization: `${localStorage.getItem("token")}` }
        });
        setSnackbar({ open: true, message: "Category updated successfully!", severity: "success" });
      } else {
        await client.post("/createCategory", payload, {
          headers: { Authorization: `${localStorage.getItem("token")}` }
        });
        setSnackbar({ open: true, message: "Category added successfully!", severity: "success" });
      }

      resetCategoryForm();
      fetchCategories();
      // Refresh products to show updated category info
      fetchProducts(page * rowsPerPage, rowsPerPage, search, store);
    } catch (err) {
      console.error("Failed to save category:", err);
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to save category", severity: "error" });
    }
  }

  async function updateCategorySellingStatus(categoryId, currentStatus) {
    const newStatus = currentStatus === "limited" ? "non-limited" : "limited";
    
    try {
      await client.patch(`/updateCategory/${categoryId}`, {
        selling_status: newStatus
      }, {
        headers: { Authorization: `${localStorage.getItem("token")}` }
      });
      setSnackbar({ open: true, message: "Category status updated!", severity: "success" });
      fetchCategories();
    } catch (err) {
      console.error("Failed to update category status:", err);
      setSnackbar({ open: true, message: "Failed to update category status", severity: "error" });
    }
  }

  async function deleteCategory(categoryId) {
    if (!window.confirm("Are you sure you want to delete this category? Products with this category will be affected.")) return;
    
    try {
      await client.delete(`/deleteCategory/${categoryId}`, {
        headers: { Authorization: `${localStorage.getItem("token")}` }
      });
      setSnackbar({ open: true, message: "Category deleted successfully!", severity: "success" });
      fetchCategories();
      // Refresh products as categories may have changed
      fetchProducts(page * rowsPerPage, rowsPerPage, search, store);
    } catch (err) {
      console.error("Failed to delete category:", err);
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to delete category", severity: "error" });
    }
  }

  function editCategory(category) {
    setCategoryForm({
      id: category._id,
      name: category.name,
      selling_status: category.selling_status || "non-limited",
    });
    setIsEditingCategory(true);
    setOpenCategoryModal(true);
  }

  function resetCategoryForm() {
    setCategoryForm({
      id: null,
      name: "",
      selling_status: "non-limited",
    });
    setIsEditingCategory(false);
    setOpenCategoryModal(false);
  }

  async function deleteProduct(productId) {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await client.delete(`/deleteProduct?id=${productId}`);
      setSnackbar({ open: true, message: "Product deleted successfully!", severity: "success" });
      fetchProducts(page * rowsPerPage, rowsPerPage, search, store);
    } catch (err) {
      console.error("Failed to delete product:", err);
      setSnackbar({ open: true, message: "Failed to delete product!", severity: "error" });
    }
  }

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
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000} 
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>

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
          <Button variant="outlined" onClick={() => setOpenUnitModal(true)} startIcon={<SettingsIcon />}>
            Manage Unit
          </Button>
          <Button variant="outlined" onClick={() => {
            resetCategoryForm();
            setOpenCategoryModal(true);
            fetchCategories();
          }} startIcon={<CategoryIcon />}>
            Manage Category
          </Button>
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="contained" onClick={() => navigate(`/Inventory/addInventory`)} startIcon={<AddIcon />}>
            Add New Item
          </Button>
        </Box>
      </Paper>

      {/* Category Management Modal */}
      <Dialog open={openCategoryModal} onClose={() => setOpenCategoryModal(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={700}>
            Manage Categories
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Categories help organize products and control sales restrictions
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          {/* Add/Edit Category Form */}
          <Paper sx={{ p: 2, mb: 3, bgcolor: '#f5f5f5' }}>
            <Typography variant="subtitle2" fontWeight={600} gutterBottom>
              {isEditingCategory ? "Edit Category" : "Add New Category"}
            </Typography>
            <Box display="flex" gap={2} flexWrap="wrap" alignItems="flex-end">
              <TextField
                size="small"
                label="Category Name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                sx={{ flex: 1, minWidth: 200 }}
                placeholder="e.g., Antibiotics, Vitamins, Pain Relief"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={categoryForm.selling_status === "limited"}
                    onChange={(e) => setCategoryForm({ 
                      ...categoryForm, 
                      selling_status: e.target.checked ? "limited" : "non-limited" 
                    })}
                    color="warning"
                  />
                }
                label={categoryForm.selling_status === "limited" ? "Limited Sale" : "Non-Limited Sale"}
              />
              <Button
                variant="contained"
                onClick={addCategory}
                startIcon={isEditingCategory ? <EditIcon /> : <AddIcon />}
              >
                {isEditingCategory ? "Update Category" : "Add Category"}
              </Button>
              {isEditingCategory && (
                <Button variant="outlined" onClick={resetCategoryForm}>
                  Cancel
                </Button>
              )}
            </Box>
            {categoryForm.selling_status === "limited" && (
              <Typography variant="caption" color="warning.main" sx={{ mt: 1, display: "block" }}>
                ⚠️ Limited sale categories require special approval or prescription
              </Typography>
            )}
          </Paper>

          {/* Categories List */}
          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Existing Categories
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#fafafa' }}>
                  <TableCell><b>Category Name</b></TableCell>
                  <TableCell align="center"><b>Selling Status</b></TableCell>
                  <TableCell align="center"><b>Actions</b></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">No categories found. Add your first category above.</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  categories.map((category) => (
                    <TableRow key={category._id} hover>
                      <TableCell>
                        <Typography fontWeight={500}>{category.name}</Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={category.selling_status === "limited" ? "Limited Sale" : "Non-Limited Sale"}
                          color={category.selling_status === "limited" ? "warning" : "success"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton 
                          size="small" 
                          color="primary" 
                          onClick={() => editCategory(category)}
                          title="Edit category"
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton 
                          size="small" 
                          color="error" 
                          onClick={() => deleteCategory(category._id)}
                          title="Delete category"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          
          <Box sx={{ mt: 2, p: 1, bgcolor: '#e3f2fd', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Note:</strong> Categories marked as "Limited Sale" will require special handling or prescription verification at checkout.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCategoryModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Unit Management Modal */}
      <Dialog open={openUnitModal} onClose={() => setOpenUnitModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Manage Unit Measurement</DialogTitle>
        <DialogContent dividers>
          <SatuanModal onCancel={() => setOpenUnitModal(false)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenUnitModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Products Table */}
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
                    <TableCell sx={{ textAlign: "center" }}>Item Name</TableCell>
                    <TableCell sx={{ textAlign: "center" }}>SKU</TableCell>
                    <TableCell sx={{ textAlign: "center" }}>Category</TableCell>
                    <TableCell sx={{ textAlign: "center" }}>Stock</TableCell>
                    <TableCell sx={{ textAlign: "center" }}>Price</TableCell>
                    <TableCell sx={{ textAlign: "center" }}>Status</TableCell>
                    <TableCell sx={{ textAlign: "center" }}>Actions</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {products.map((row) => {
                    const stockValue = row.stock_smallest_unit || 0;
                    return (
                      <TableRow key={row._id || row.sku}>
                        <TableCell sx={{ fontWeight: 600, textAlign: "center" }}>{row.name}</TableCell>
                        <TableCell sx={{ textAlign: "center" }}>{row.sku}</TableCell>
                        <TableCell sx={{ textAlign: "center" }}>
                          {row.category ? (
                            <Chip 
                              label={row.category.name} 
                              size="small"
                              color={row.category.selling_status === "limited" ? "warning" : "default"}
                              variant={row.category.selling_status === "limited" ? "filled" : "outlined"}
                            />
                          ) : (
                            <Typography variant="caption" color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ textAlign: "center" }}>{stockValue} {row.smallest_unit?.name || 'unit'}</TableCell>
                        <TableCell sx={{ textAlign: "center" }}>{formatPrice(row.selling_price)}</TableCell>
                        <TableCell sx={{ textAlign: "center" }}>{renderStatusChip(stockValue)}</TableCell>
                        <TableCell sx={{ textAlign: "center" }}>
                          <IconButton size="small" onClick={() => GoToDetail(row._id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => deleteProduct(row._id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {products.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>No items found.</TableCell>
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
                onChange={handlePageChange}
                siblingCount={1}
                boundaryCount={1}
              />
              <Box>
                {countProduct > 0 ? page * rowsPerPage + 1 : 0} - {Math.min((page + 1) * rowsPerPage, countProduct)} of {countProduct}
              </Box>
            </Box>
          </>
        )}
      </Paper>
    </Box>
  );
}