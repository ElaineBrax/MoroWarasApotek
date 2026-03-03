import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Chip,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
  TextField,
  InputAdornment,
  IconButton,
  CircularProgress,
  Alert,
  Avatar,
  Stack,
  Menu,
  MenuItem,
  TablePagination,
  Tooltip,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText
} from "@mui/material";
import {
  Add,
  Search,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  Phone,
  LocationOn,
  Store,
  Refresh,
  Email,
  Close
} from "@mui/icons-material";
import { styled } from '@mui/material/styles';
import client from "../client"; // your axios instance
import { useNavigate } from "react-router-dom";

// Styled components
const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  transition: 'transform 0.2s, box-shadow 0.2s',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: theme.shadows[4],
  },
}));

const StyledAvatar = styled(Avatar)(({ theme }) => ({
  width: 56,
  height: 56,
  backgroundColor: theme.palette.primary.main,
  fontSize: '1.5rem',
  fontWeight: 600,
}));

const StyledDialogTitle = styled(DialogTitle)(({ theme }) => ({
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  marginBottom: theme.spacing(2),
  padding: theme.spacing(2),
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}));

export default function Distributors() {
  const [distributors, setDistributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalDistributors, setTotalDistributors] = useState(0);
  
  // Dialog states
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  
  // Form states
  const [newDistributor, setNewDistributor] = useState({
    name: '',
    address: '',
    phone: ''
  });
  
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedDistributor, setSelectedDistributor] = useState(null);
  
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const fetchDistributors = async () => {
    try {
      setLoading(true);
      const response = await client.get(`/getDistributors?page=${page + 1}&limit=${rowsPerPage}&search=${searchTerm}`, {
        headers: {
          Authorization: `${token}`,
          menuname: "Distributor Management"
        }
      });
      
      setDistributors(response.data.distributors || []);
      setTotalDistributors(response.data.total || 0);
      
    } catch (err) {
      console.error("Failed to fetch distributors:", err);
      setError("Failed to load distributors. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDistributors();
  }, [page, rowsPerPage]);

  const handleSearch = () => {
    setPage(0);
    fetchDistributors();
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleMenuOpen = (event, distributor) => {
    setAnchorEl(event.currentTarget);
    setSelectedDistributor(distributor);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedDistributor(null);
  };

  const handleViewDetails = () => {
    if (selectedDistributor) {
      navigate(`/Distributors/Detail/${selectedDistributor._id}`);
    }
    handleMenuClose();
  };

  const handleEdit = () => {
    if (selectedDistributor) {
      navigate(`/Distributors/Edit/${selectedDistributor._id}`);
    }
    handleMenuClose();
  };

  const handleDelete = async () => {
    if (selectedDistributor) {
      if (window.confirm(`Are you sure you want to delete ${selectedDistributor.name}?`)) {
        try {
          await client.delete(`/deleteDistributor/${selectedDistributor._id}`, {
            headers: { Authorization: `${token}` }
          });
          fetchDistributors();
        } catch (err) {
          console.error("Failed to delete distributor:", err);
          alert("Failed to delete distributor. Please try again.");
        }
      }
    }
    handleMenuClose();
  };

  // Dialog handlers
  const handleOpenAddDialog = () => {
    setOpenAddDialog(true);
    setFormErrors({});
    setNewDistributor({ name: '', address: '', phone: '' });
  };

  const handleCloseAddDialog = () => {
    setOpenAddDialog(false);
    setFormErrors({});
    setNewDistributor({ name: '', address: '', phone: '' });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewDistributor(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!newDistributor.name.trim()) {
      errors.name = 'Distributor name is required';
    }
    if (!newDistributor.address.trim()) {
      errors.address = 'Address is required';
    }
    if (!newDistributor.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^[0-9+\-\s()]+$/.test(newDistributor.phone)) {
      errors.phone = 'Please enter a valid phone number';
    }
    return errors;
  };

  const handleAddDistributor = async () => {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setAddLoading(true);
    try {
      await client.post('/addDistributor', newDistributor, {
        headers: { Authorization: `${token}` }
      });
      
      // Refresh the list
      fetchDistributors();
      
      // Close dialog
      handleCloseAddDialog();
      
      // Show success message (optional)
      alert('Distributor added successfully!');
      
    } catch (err) {
      console.error("Failed to add distributor:", err);
      alert(err.response?.data?.message || "Failed to add distributor. Please try again.");
    } finally {
      setAddLoading(false);
    }
  };

  // Get initials from name
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Box p={4}>
      {/* Breadcrumb */}
      <Typography variant="body2" color="text.secondary" mb={1}>
        Home / Distributor List
      </Typography>

      {/* Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        flexDirection={{ xs: "column", md: "row" }}
        gap={2}
        mb={4}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Distributor List
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage and view all your pharmacy distributors and suppliers
          </Typography>
        </Box>

        <Box display="flex" gap={2}>
          <Button 
            variant="contained" 
            startIcon={<Add />} 
            onClick={handleOpenAddDialog}
          >
            Add Distributor
          </Button>
        </Box>
      </Box>

      {/* Search Bar */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item size={10} md={10}>
            <TextField
              fullWidth
              placeholder="Search distributors by name, address, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
              size="small"
            />
          </Grid>
          <Grid item size={2} md={2}>
            <Button 
              fullWidth 
              variant="contained" 
              onClick={handleSearch}
              disabled={loading}
            >
              Search
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Loading State */}
      {loading && (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      )}

      {/* Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Distributor Table */}
      {!loading && !error && (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: 'background.default' }}>
                  <TableCell align="center">Distributor Name</TableCell>
                  <TableCell align="center">Address</TableCell>
                  <TableCell align="center">Phone</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {distributors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                      <Store sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary" gutterBottom>
                        No Distributors Found
                      </Typography>
                      <Typography variant="body2" color="text.secondary" paragraph>
                        {searchTerm ? 'Try adjusting your search terms' : 'Get started by adding your first distributor'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  distributors.map((distributor) => (
                    <TableRow key={distributor._id} hover>
                      <TableCell align="center">
                        <Typography variant="subtitle2" fontWeight={600}>
                            {distributor.name}
                        </Typography>
                      </TableCell>
                      
                      <TableCell align="center">
                          <Typography variant="body2">
                            {distributor.address}
                          </Typography>
                      </TableCell>
                      
                      <TableCell align="center">
                          <Typography variant="body2">
                            {distributor.phone}
                          </Typography>
                      </TableCell>
                      
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="View Details">
                            <IconButton 
                              size="small" 
                              color="info"
                              onClick={() => navigate(`/Distributors/Detail/${distributor._id}`)}
                            >
                              <Visibility fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          
          <Divider />
          
          {/* Pagination */}
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={totalDistributors}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      )}

      {/* Add Distributor Dialog */}
      <Dialog 
        open={openAddDialog} 
        onClose={handleCloseAddDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2 }
        }}
      >
        <StyledDialogTitle>
          <Typography variant="h6" fontWeight={600}>
            Add New Distributor
          </Typography>
          <IconButton 
            onClick={handleCloseAddDialog}
            sx={{ color: 'white' }}
            size="small"
          >
            <Close />
          </IconButton>
        </StyledDialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <DialogContentText sx={{ mb: 3 }}>
            Fill in the distributor details below. All fields are required.
          </DialogContentText>

          <Grid container spacing={2}>
            <Grid item size={12}>
              <TextField
                fullWidth
                label="Distributor Name"
                name="name"
                value={newDistributor.name}
                onChange={handleInputChange}
                error={!!formErrors.name}
                helperText={formErrors.name}
                required
                variant="outlined"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Store fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid item size={12}>
              <TextField
                fullWidth
                label="Address"
                name="address"
                value={newDistributor.address}
                onChange={handleInputChange}
                error={!!formErrors.address}
                helperText={formErrors.address}
                required
                multiline
                rows={2}
                variant="outlined"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOn fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid item size={12}>
              <TextField
                fullWidth
                label="Phone Number"
                name="phone"
                value={newDistributor.phone}
                onChange={handleInputChange}
                error={!!formErrors.phone}
                helperText={formErrors.phone}
                required
                variant="outlined"
                placeholder="e.g., 021-555-0123"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Phone fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button 
            onClick={handleCloseAddDialog}
            variant="outlined"
            disabled={addLoading}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleAddDistributor}
            variant="contained"
            disabled={addLoading}
            startIcon={addLoading ? <CircularProgress size={20} /> : <Add />}
          >
            {addLoading ? 'Adding...' : 'Add Distributor'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}