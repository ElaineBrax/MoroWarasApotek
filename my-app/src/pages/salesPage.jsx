import React, { useEffect, useState } from "react";
import { 
  Box, 
  Typography, 
  CircularProgress, 
  useMediaQuery, 
  Grid, 
  Button,
  Paper,
  Stack,
  Divider,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  IconButton
} from "@mui/material";
import { 
  Receipt,
  ReceiptLong,
  ExitToApp,
  LocalPharmacy,
  Close,
  CheckCircle
} from "@mui/icons-material";
import client from "../client";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

export default function SalesPage() {
    const shiftId = sessionStorage.getItem('currentShiftId');

    console.log(shiftId)
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userRole, setUserRole] = useState(null);
    const [page, setPage] = useState("Non Resep");
    
    // Dialog states
    const [openShiftDialog, setOpenShiftDialog] = useState(false);
    const [processingFinish, setProcessingFinish] = useState(false);
    const [shiftDetail, setShiftDetail] = useState(null);
    const [shiftSummary, setShiftSummary] = useState({
        totalTransactions: 0,
        totalAmount: 0,
        startTime: null,
        endTime: null,
        duration: ''
    });

    const isMobile = useMediaQuery("(max-width:1200px)");
    const token = localStorage.getItem("token");

    const handleFinishClick = async () => {
        try {
            setProcessingFinish(true);
            
            // Call finishShift endpoint which returns the shift detail
            const response = await client.post(`/finishShift?shiftId=${shiftId}`);
            const shiftData = response.data.shiftDetail || response.data;
            
            setShiftDetail(shiftData);
            
            // Calculate shift summary - only count transactions, no total amount
            const transactions = shiftData.transaction_made || [];
            
            // Calculate duration
            const start = new Date(shiftData.bgn_dttm);
            const end = new Date(shiftData.end_dttm) || new Date();
            const diffMs = end - start;
            const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
            const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            
            setShiftSummary({
                totalTransactions: transactions.length,
                totalAmount: 0, // Can't calculate without transaction details
                startTime: start,
                endTime: end,
                duration: `${diffHrs} jam ${diffMins} menit`
            });
            
            setOpenShiftDialog(true);
        } catch (error) {
            console.error("Failed to finish shift:", error);
            alert("Failed to finish shift. Please try again.");
        } finally {
            setProcessingFinish(false);
        }
    };

    const handleConfirmFinish = async () => {
        // The shift is already finished from the API call
        // Just close dialog and navigate
        setOpenShiftDialog(false);
        
        // Navigate to cashier mode with shift summary
        navigate("/CashierMode", {
            state: {
                finishedShift: true,
                shiftSummary: shiftSummary,
                shiftDetail: shiftDetail
            }
        });
    };

    const handleCancelFinish = () => {
        setOpenShiftDialog(false);
    };

    const formatRupiah = (value) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(value);
    };

    const formatDateTime = (date) => {
        return new Date(date).toLocaleString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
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

    const handleLogout = () => {
        localStorage.clear();
        navigate("/login");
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
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        init();
    }, []);

    useEffect(() => {
        if (page === "Non Resep") {
            navigate("/POS/NonResep");
        } else {
            navigate("/POS/Resep");
        }
    }, [page]);

    if (loading)
        return (
            <Box height="100vh" display="flex" justifyContent="center" alignItems="center">
                <CircularProgress />
            </Box>
        );

    return (
        <Box height="100vh" sx={{ display: 'flex', flexDirection: 'column' }}>
            {/* Header with Pharmacy Info */}
            <Paper 
                elevation={0} 
                sx={{ 
                    borderRadius: 0,
                    borderBottom: '1px solid #e0e0e0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white'
                }}
            >
                <Box sx={{ px: 2}}>
                    <Grid container alignItems="center" justifyContent="space-between">
                        {/* Left side - Pharmacy Logo and Name */}
                        <Grid item xs={12} sm={4}>
                            <Box display="flex" alignItems="center" gap={1.5}>
                                <Avatar sx={{ bgcolor: 'white', color: '#667eea' }}>
                                    <LocalPharmacy />
                                </Avatar>
                                <Box>
                                    <Typography variant="h6" fontWeight="bold" lineHeight={1.2}>
                                        Apotek Sehat
                                    </Typography>
                                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                                        {user?.name || 'Cashier'} • {userRole?.name || 'Staff'}
                                    </Typography>
                                </Box>
                            </Box>
                        </Grid>

                        {/* Center - POS Type Selector */}
                        <Grid item xs={12} sm={4}>
                            <Stack 
                                direction="row" 
                                spacing={1} 
                                justifyContent="center"
                                sx={{
                                    backgroundColor: 'rgba(255,255,255,0.1)',
                                    borderRadius: 3,
                                    p: 0.5,
                                    backdropFilter: 'blur(10px)'
                                }}
                            >
                                <Button
                                    variant={page === "Non Resep" ? "contained" : "text"}
                                    onClick={() => setPage("Non Resep")}
                                    disabled={page === "Non Resep"}
                                    startIcon={<Receipt />}
                                    sx={{
                                        flex: 1,
                                        py: 1,
                                        borderRadius: 2,
                                        color: page === "Non Resep" ? 'white' : 'rgba(255,255,255,0.8)',
                                        backgroundColor: page === "Non Resep" ? 'white' : 'transparent',
                                        '&:hover': {
                                            backgroundColor: page === "Non Resep" 
                                                ? '#f5f5f5' 
                                                : 'rgba(255,255,255,0.2)',
                                        },
                                        '&.Mui-disabled': {
                                            color: '#667eea',
                                            backgroundColor: 'white',
                                            opacity: 1,
                                            fontWeight: 'bold',
                                            boxShadow: '0 4px 10px rgba(0,0,0,0.15)'
                                        }
                                    }}
                                >
                                    Non Resep
                                </Button>
                                
                                <Divider orientation="vertical" flexItem sx={{ backgroundColor: 'rgba(255,255,255,0.3)' }} />
                                
                                <Button
                                    variant={page === "Resep" ? "contained" : "text"}
                                    onClick={() => setPage("Resep")}
                                    disabled={page === "Resep"}
                                    startIcon={<ReceiptLong />}
                                    sx={{
                                        flex: 1,
                                        py: 1,
                                        borderRadius: 2,
                                        color: page === "Resep" ? 'white' : 'rgba(255,255,255,0.8)',
                                        backgroundColor: page === "Resep" ? 'white' : 'transparent',
                                        '&:hover': {
                                            backgroundColor: page === "Resep" 
                                                ? '#f5f5f5' 
                                                : 'rgba(255,255,255,0.2)',
                                        },
                                        '&.Mui-disabled': {
                                            color: '#764ba2',
                                            backgroundColor: 'white',
                                            opacity: 1,
                                            fontWeight: 'bold',
                                            boxShadow: '0 4px 10px rgba(0,0,0,0.15)'
                                        }
                                    }}
                                >
                                    Resep
                                </Button>
                            </Stack>
                        </Grid>

                        {/* Right side - Finish Shift button */}
                        <Grid item xs={12} sm={4}>
                            <Box display="flex" justifyContent="flex-end">
                                <Button
                                    variant="outlined"
                                    onClick={handleFinishClick}
                                    disabled={processingFinish}
                                    startIcon={processingFinish ? <CircularProgress size={20} /> : <ExitToApp />}
                                    sx={{
                                        borderColor: 'rgba(255,255,255,0.5)',
                                        color: 'white',
                                        '&:hover': {
                                            borderColor: 'white',
                                            backgroundColor: 'rgba(255,255,255,0.1)',
                                        }
                                    }}
                                >
                                    {processingFinish ? "Processing..." : "Finish Shift"}
                                </Button>
                            </Box>
                        </Grid>
                    </Grid>
                </Box>
            </Paper>

            <Box display="flex" sx={{ flex: 1, overflow: 'hidden' }}>
                {/* Main content */}
                <Box
                    component="main"
                    sx={{
                        flex: 1,
                        overflowY: "auto",
                        bgcolor: "#f5f5f5",
                        p: 3
                    }}
                >
                    <Outlet />
                </Box>
            </Box>

            {/* Shift Summary Dialog */}
            <Dialog 
                open={openShiftDialog} 
                onClose={handleCancelFinish}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        p: 1
                    }
                }}
            >
                <DialogTitle>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="h5" fontWeight="bold">
                            Shift Summary
                        </Typography>
                        <IconButton onClick={handleCancelFinish} size="small">
                            <Close />
                        </IconButton>
                    </Box>
                </DialogTitle>
                
                <DialogContent dividers>
                    {shiftDetail && (
                        <Box>
                            {/* Shift Info Cards */}
                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                <Grid item xs={6} md={4}>
                                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                                        <Typography variant="body2" color="text.secondary">Shift Code</Typography>
                                        <Typography variant="h6" fontWeight="bold">{shiftDetail.kode_shift}</Typography>
                                    </Paper>
                                </Grid>
                                <Grid item xs={6} md={4}>
                                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                                        <Typography variant="body2" color="text.secondary">Transactions</Typography>
                                        <Typography variant="h6" fontWeight="bold">{shiftSummary.totalTransactions}</Typography>
                                    </Paper>
                                </Grid>
                                <Grid item xs={6} md={4}>
                                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                                        <Typography variant="body2" color="text.secondary">Duration</Typography>
                                        <Typography variant="h6" fontWeight="bold">{shiftSummary.duration}</Typography>
                                    </Paper>
                                </Grid>
                            </Grid>

                            {/* Time Information */}
                            <Paper sx={{ p: 2, mb: 3, bgcolor: '#f0f7ff' }}>
                                <Grid container spacing={2}>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary">Start Time</Typography>
                                        <Typography variant="body1" fontWeight="500">
                                            {formatDateTime(shiftSummary.startTime)}
                                        </Typography>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary">End Time</Typography>
                                        <Typography variant="body1" fontWeight="500">
                                            {formatDateTime(shiftSummary.endTime)}
                                        </Typography>
                                    </Grid>
                                </Grid>
                            </Paper>
                        
                        </Box>
                    )}
                </DialogContent>
                
                <DialogActions sx={{ p: 3, justifyContent: 'space-between' }}>
                    <Button 
                        onClick={handleCancelFinish}
                        variant="outlined"
                        disabled={processingFinish}
                    >
                        Close
                    </Button>
                    <Button 
                        onClick={handleConfirmFinish}
                        variant="contained"
                        color="primary"
                        startIcon={<CheckCircle />}
                        sx={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            '&:hover': {
                                background: 'linear-gradient(135deg, #5a6fd6 0%, #6a4399 100%)',
                            }
                        }}
                    >
                        OK
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}