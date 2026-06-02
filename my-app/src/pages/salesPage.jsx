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
import { set } from "lodash";

export default function SalesPage() {
    const shiftId = sessionStorage.getItem('currentShiftId');
    const location = useLocation();
    const navigate = useNavigate();
    
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userRole, setUserRole] = useState(null);
    const [page, setPage] = useState("Non Resep");
    
    // Dialog states
    const [openShiftDialog, setOpenShiftDialog] = useState(false);
    const [processingFinish, setProcessingFinish] = useState(false);
    const [isFinishingShift, setIsFinishingShift] = useState(false);
    const [shiftDetail, setShiftDetail] = useState(null);
    const [shiftSummary, setShiftSummary] = useState({
        totalTransactions: 0,
        totalSubtotal: 0,
        totalTuslah: 0,
        totalAmount: 0,
        startTime: null,
        endTime: null,
        duration: ''
    });
    const [transactions, setTransactions] = useState([]);

    const isMobile = useMediaQuery("(max-width:1200px)");
    const token = localStorage.getItem("token");

    // ALWAYS BLOCK NAVIGATION - Set POS mode immediately
    useEffect(() => {
        // Mark that we're in POS mode
        localStorage.setItem('isPOSActive', 'true');
        sessionStorage.setItem('isPOSActive', 'true');
        
        // Push initial state to trap back button
        window.history.pushState(null, '', window.location.href);
        
        return () => {
            // Only clear if we're not finishing shift properly
            if (isFinishingShift) {
                localStorage.removeItem('isPOSActive');
                sessionStorage.removeItem('isPOSActive');
            }
            setIsFinishingShift(false)
        };
    }, []);

    // ALWAYS ACTIVE - Block browser back button and navigation
    useEffect(() => {
        // Handle popstate (back/forward buttons)
        const handlePopState = (event) => {
            // ALWAYS prevent back navigation when in POS mode
            event.preventDefault();
            window.history.pushState(null, '', window.location.href);
            alert('You are in POS mode. You cannot leave until finishing the shift.\n\nPlease click "Finish Shift" button to exit.');
            return false;
        };
        
        // Block beforeunload (page refresh/close)
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = 'You are in POS mode. Please finish your shift first.';
            return e.returnValue;
        };
        
        // Block keyboard shortcuts
        const handleKeyDown = (e) => {
            // Block Ctrl+R, F5 (refresh)
            if ((e.ctrlKey && e.key == 'r') || e.key == 'F5') {
                e.preventDefault();
                alert('Please use Finish Shift button to exit POS mode');
                return false;
            }
            // Block Alt+Left Arrow (back)
            if (e.altKey && e.key == 'ArrowLeft') {
                e.preventDefault();
                alert('Back navigation is disabled in POS mode');
                return false;
            }
            // Block backspace (can also navigate back)
            if (e.key == 'Backspace' && !e.target.matches('input, textarea')) {
                e.preventDefault();
                alert('Back navigation is disabled in POS mode');
                return false;
            }
            // Block Ctrl+U (view source)
            if (e.ctrlKey && e.key == 'u') {
                e.preventDefault();
                return false;
            }
        };
        
        // Add event listeners
        window.addEventListener('popstate', handlePopState);
        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('keydown', handleKeyDown);
        
        // Periodically ensure we're still on POS page (every second)
        const interval = setInterval(() => {
            if (localStorage.getItem('isPOSActive') ) {
                if (!window.location.pathname.startsWith('/POS')) {
                    console.log('Forcing redirect back to POS');
                    window.location.replace('/POS/NonResep');
                }
            }
        }, 1000);
        
        return () => {
            window.removeEventListener('popstate', handlePopState);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            window.removeEventListener('keydown', handleKeyDown);
            clearInterval(interval);
        };
    }, []);

    useEffect(() => {
        const isPOSActive = localStorage.getItem('isPOSActive') ;
        
        console.log('Location changed:', location.pathname);
        if (isPOSActive && !location.pathname.startsWith('/POS')) {
            alert('You cannot leave POS mode. Please finish your shift first.');
            navigate('/POS/NonResep', { replace: true });
        }
    }, [location.pathname, navigate]);

    // Override history methods to block all navigation
    useEffect(() => {
        // Save original methods
        const originalPushState = window.history.pushState;
        const originalReplaceState = window.history.replaceState;
        
        // Override pushState
        window.history.pushState = function(...args) {
            const isPOSActive = localStorage.getItem('isPOSActive');
            if (isPOSActive) {
                console.log('Blocked pushState navigation');
                // Still call original but we'll force redirect
                originalPushState.apply(this, args);
                // Force back to POS
                setTimeout(() => {
                    if (!window.location.pathname.startsWith('/POS')) {
                        window.location.replace('/POS/NonResep');
                    }
                }, 0);
                return;
            }
            return originalPushState.apply(this, args);
        };
        
        // Override replaceState
        window.history.replaceState = function(...args) {
            const isPOSActive = localStorage.getItem('isPOSActive') ;
            if (isPOSActive) {
                console.log('Blocked replaceState navigation');
                // Only allow if it's to a POS route
                const newUrl = args[2];
                if (newUrl && !newUrl.includes('/POS')) {
                    return;
                }
            }
            return originalReplaceState.apply(this, args);
        };
        
        return () => {
            window.history.pushState = originalPushState;
            window.history.replaceState = originalReplaceState;
        };
    }, []);

    const handleFinishClick = async () => {
        // Mark that we're finishing shift so cleanup doesn't clear the flag
        setIsFinishingShift(true);
        setProcessingFinish(true);
        
        try {
            // Call finishShift endpoint which returns the shift detail
            const response = await client.get(`/getShiftDetail?shiftId=${shiftId}`);
            const shiftData = response.data.shiftDetail || response.data;
            
            setShiftDetail(shiftData);
            
            // Get all transaction IDs from the shift
            const transactionIds = shiftData.transaction_made || [];
            
            let allTransactions = [];
            let totalSubtotal = 0;
            let totalTuslah = 0;
            let totalAmount = 0;
            
            // Fetch details for each transaction
            for (const trans of transactionIds) {
                try {
                    let transaction = null;
                    let transactionType = null;
                    
                    try {
                        const noResepResponse = await client.get(`/transaction/${trans.transactionId}`);
                        if (noResepResponse.data) {
                            transaction = noResepResponse.data.transaction;
                            transactionType = 'Non Resep';
                        }
                    } catch (err) {
                        try {
                            const resepResponse = await client.get(`/transaction-resep/${trans.transactionId}`);
                            if (resepResponse.data) {
                                transaction = resepResponse.data.data;
                                transactionType = 'Resep';
                            }
                        } catch (err2) {
                            console.error(`Transaction ${trans.transactionId} not found:`, err2);
                        }
                    }
                    
                    if (transaction) {
                        allTransactions.push({
                            ...transaction,
                            transactionType,
                            transactionNumber: trans.transactionNumber
                        });
                        
                        totalSubtotal += transaction.subtotal || 0;
                        totalTuslah += transaction.tuslah || 0;
                        totalAmount += transaction.total || 0;
                    }
                } catch (err) {
                    console.error(`Failed to fetch transaction ${trans.transactionId}:`, err);
                }
            }
            
            // Calculate duration
            const start = new Date(shiftData.bgn_dttm);
            const end = new Date();
            const diffMs = end - start;
            const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
            const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            
            setTransactions(allTransactions);
            setShiftSummary({
                totalTransactions: transactionIds.length,
                totalSubtotal: totalSubtotal,
                totalTuslah: totalTuslah,
                totalAmount: totalAmount,
                startTime: start,
                endTime: end,
                duration: `${diffHrs} jam ${diffMins} menit`
            });
            
            setOpenShiftDialog(true);
        } catch (error) {
            console.error("Failed to finish shift:", error);
            alert("Failed to finish shift. Please try again.");
            setIsFinishingShift(false);
        } finally {
            setProcessingFinish(false);
        }
    };

    const handleConfirmFinish = async () => {
        try {
            const response = await client.post(`/finishShift?shiftId=${shiftId}`);
            // Clear POS mode flags
            localStorage.removeItem('isPOSActive');
            sessionStorage.removeItem('isPOSActive');
            setIsFinishingShift(false);
            
            setOpenShiftDialog(false);
            
            // Navigate to cashier mode with shift summary
            navigate("/CashierMode", {
                state: {
                    finishedShift: true,
                    shiftSummary: shiftSummary,
                    shiftDetail: shiftDetail,
                    transactions: transactions
                }
            });
        } catch (error) {
            console.error("Failed to finish shift:", error);
            alert("Error finishing shift: " + error.message);
        }
    };

    const handleCancelFinish = () => {
        setOpenShiftDialog(false);
        setIsFinishingShift(false);
    };

    // Rest of your existing functions remain the same...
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
        if (page == "Non Resep") {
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
            <Box 
                elevation={0} 
                sx={{ 
                    borderRadius: 0,
                    borderBottom: '1px solid #e0e0e0',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    height: "8%"
                }}
            >
                <Box sx={{ px: 3, height: "100%" }}>
                    <Grid container alignItems="center" justifyContent="space-between" sx={{height: "100%"}}>
                        {/* Left side - Pharmacy Logo and Name */}
                        <Grid item size={4}>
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
                        <Grid item size={4}>
                            <Stack 
                                direction="row" 
                                spacing={1} 
                                justifyContent="center"
                                sx={{
                                    backgroundColor: 'rgba(255,255,255,0.1)',
                                    borderRadius: 3,
                                    p: 0.5,
                                    backdropFilter: 'blur(10px)',
                                }}
                            >
                                <Button
                                    variant={page == "Non Resep" ? "contained" : "text"}
                                    onClick={() => setPage("Non Resep")}
                                    disabled={page == "Non Resep"}
                                    startIcon={<Receipt />}
                                    sx={{
                                        flex: 1,
                                        py: 1,
                                        borderRadius: 2,
                                        color: page == "Non Resep" ? 'white' : 'rgba(255,255,255,0.8)',
                                        backgroundColor: page == "Non Resep" ? 'white' : 'transparent',
                                        '&:hover': {
                                            backgroundColor: page == "Non Resep" 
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
                                    variant={page == "Resep" ? "contained" : "text"}
                                    onClick={() => setPage("Resep")}
                                    disabled={page == "Resep"}
                                    startIcon={<ReceiptLong />}
                                    sx={{
                                        flex: 1,
                                        py: 1,
                                        borderRadius: 2,
                                        color: page == "Resep" ? 'white' : 'rgba(255,255,255,0.8)',
                                        backgroundColor: page == "Resep" ? 'white' : 'transparent',
                                        '&:hover': {
                                            backgroundColor: page == "Resep" 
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
                        <Grid item size={4}>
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
            </Box>

            <Box display="flex" sx={{ flex: 1, height: "92%" }}>
                {/* Main content */}
                <Box
                    component="main"
                    sx={{
                        flex: 1,
                        bgcolor: "#f5f5f5",
                        height: "100%"
                    }}
                >
                    <Outlet />
                </Box>
            </Box>

            {/* Shift Summary Dialog - Keep your existing JSX here */}
            <Dialog 
                open={openShiftDialog} 
                onClose={handleCancelFinish}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        p: 1,
                        maxHeight: '90vh'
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
                
                <DialogContent dividers sx={{ overflowY: 'auto' }}>
                    {shiftDetail && (
                        <Box>
                            {/* Shift Info Cards */}
                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                <Grid item size={5}>
                                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                                        <Typography variant="body2" color="text.secondary">Shift Code</Typography>
                                        <Typography variant="h6" fontWeight="bold">{shiftDetail.kode_shift}</Typography>
                                    </Paper>
                                </Grid>
                                <Grid item size={2}>
                                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                                        <Typography variant="body2" color="text.secondary">Transactions</Typography>
                                        <Typography variant="h6" fontWeight="bold">{shiftSummary.totalTransactions}</Typography>
                                    </Paper>
                                </Grid>
                                <Grid item size={5}>
                                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                                        <Typography variant="body2" color="text.secondary">Duration</Typography>
                                        <Typography variant="h6" fontWeight="bold">{shiftSummary.duration}</Typography>
                                    </Paper>
                                </Grid>
                            </Grid>

                            {/* Financial Summary Cards */}
                            <Paper sx={{ p: 2, mb: 3, bgcolor: '#f0f7ff' }}>
                                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                                    Financial Summary
                                </Typography>
                                <Grid container spacing={2}>
                                    <Grid item size={4}>
                                        <Box textAlign="center">
                                            <Typography variant="body2" color="text.secondary">Total Subtotal</Typography>
                                            <Typography variant="h6" fontWeight="bold" color="success.main">
                                                {formatRupiah(shiftSummary.totalSubtotal)}
                                            </Typography>
                                        </Box>
                                    </Grid>
                                    <Grid item size={4}>
                                        <Box textAlign="center">
                                            <Typography variant="body2" color="text.secondary">Total Tuslah</Typography>
                                            <Typography variant="h6" fontWeight="bold" color="warning.main">
                                                {formatRupiah(shiftSummary.totalTuslah)}
                                            </Typography>
                                        </Box>
                                    </Grid>
                                    <Grid item size={4}>
                                        <Box textAlign="center">
                                            <Typography variant="body2" color="text.secondary">Total Amount</Typography>
                                            <Typography variant="h6" fontWeight="bold" color="primary.main">
                                                {formatRupiah(shiftSummary.totalAmount)}
                                            </Typography>
                                        </Box>
                                    </Grid>
                                </Grid>
                            </Paper>

                            {/* Time Information */}
                            <Paper sx={{ p: 2, mb: 3, bgcolor: '#f0f7ff' }}>
                                <Grid container spacing={2}>
                                    <Grid item size={6}>
                                        <Typography variant="body2" color="text.secondary">Start Time</Typography>
                                        <Typography variant="body1" fontWeight="500">
                                            {formatDateTime(shiftSummary.startTime)}
                                        </Typography>
                                    </Grid>
                                    <Grid item size={6} sx={{textAlign: 'right'}}>
                                        <Typography variant="body2" color="text.secondary">End Time</Typography>
                                        <Typography variant="body1" fontWeight="500">
                                            {formatDateTime(shiftSummary.endTime)}
                                        </Typography>
                                    </Grid>
                                </Grid>
                            </Paper>

                            {/* Transactions List */}
                            {transactions.length > 0 && (
                                <Paper sx={{ p: 2 }}>
                                    <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                                        Transaction Details
                                    </Typography>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Transaction #</TableCell>
                                                <TableCell>Type</TableCell>
                                                <TableCell align="right">Subtotal</TableCell>
                                                <TableCell align="right">Tuslah</TableCell>
                                                <TableCell align="right">Total</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {transactions.map((trans, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell>
                                                        <Typography variant="body2" fontWeight="500">
                                                            {trans.transactionNumber}
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip 
                                                            label={trans.transactionType} 
                                                            size="small"
                                                            color={trans.transactionType == 'Resep' ? 'secondary' : 'primary'}
                                                        />
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        {formatRupiah(trans.subtotal)}
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        {formatRupiah(trans.tuslah || 0)}
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        {formatRupiah(trans.total)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {/* Summary Row */}
                                            <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                                                <TableCell colSpan={2} align="right">
                                                    <Typography fontWeight="bold">Total:</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography fontWeight="bold">{formatRupiah(shiftSummary.totalSubtotal)}</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography fontWeight="bold">{formatRupiah(shiftSummary.totalTuslah)}</Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography fontWeight="bold" color="primary">
                                                        {formatRupiah(shiftSummary.totalAmount)}
                                                    </Typography>
                                                </TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </Paper>
                            )}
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