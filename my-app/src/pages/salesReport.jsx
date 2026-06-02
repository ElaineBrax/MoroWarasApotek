import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Select,
  MenuItem,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Grid,
  IconButton,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  Payments as PaymentsIcon,
  ReceiptLong as ReceiptLongIcon,
  Schedule as ScheduleIcon,
  TrendingUp as TrendingUpIcon,
  Download as DownloadIcon,
  ExpandMore as ExpandMoreIcon,
  Search as SearchIcon,
  CalendarMonth as CalendarMonthIcon
} from '@mui/icons-material';
import client from '../client';

const SalesShiftReport = () => {
  const [shifts, setShifts] = useState([]);
  const [stats, setStats] = useState({
    totalSales: 0,
    totalTransactions: 0,
    activeShifts: 0,
    performanceData: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedShift, setExpandedShift] = useState(null);

  const token = localStorage.getItem('token');
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  // Generate available years (last 5 years to next 2 years)
  const availableYears = [];
  for (let i = currentYear - 5; i <= currentYear + 2; i++) {
    availableYears.push(i);
  }

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  useEffect(() => {
    if (!selectedMonth && !selectedYear) {
      setSelectedMonth(currentMonth);
      setSelectedYear(currentYear);
    } else if (selectedMonth && selectedYear) {
      fetchData();
    }
  }, [selectedMonth, selectedYear, searchTerm]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    
    try {
      const [startDate, endDate] = getMonthYearDateRange(selectedYear, selectedMonth);
      
      // Fetch dashboard stats
      const statsResponse = await client.get('/getDashboardStats', {
        params: { startDate, endDate },
        headers: {
          Authorization: `${token}`,
          menuname: 'Transaction History'
        }
      });
      
      if (statsResponse.data.stats) {
        setStats(statsResponse.data.stats);
      }
      
      // Fetch shifts
      const shiftsResponse = await client.get('/getShifts', {
        params: {
          start: 0,
          limit: 100,
          search: searchTerm,
          startDate,
          endDate
        },
        headers: {
          Authorization: `${token}`,
          menuname: 'Transaction History'
        }
      });
      console.log('Shifts Response:', shiftsResponse.data);
      
      if (shiftsResponse.data.shifts) {
        setShifts(shiftsResponse.data.shifts);
      }
      
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err.response?.data?.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const getMonthYearDateRange = (year, month) => {
    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
    const endDate = new Date(parseInt(year), parseInt(month), 0);
    return [startDate.toISOString(), endDate.toISOString()];
  };

  const formatRupiah = (value) => {
    return `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTime = (date) => {
    if (!date) return 'Active';
    return new Date(date).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (name) => {
    return name ? name.charAt(0).toUpperCase() : '?';
  };

  const getRandomColor = (name) => {
    const colors = ['primary', 'secondary', 'tertiary'];
    const index = name ? name.length % colors.length : 0;
    return colors[index];
  };

  const handleExport = () => {
    const csvData = shifts.map(shift => ({
      'Kode Shift': shift.kode_shift,
      'Penanggung Jawab': shift.penanggung_jawab?.name || 'Unknown',
      'Start Time': formatDate(shift.bgn_dttm),
      'End Time': shift.end_dttm ? formatDate(shift.end_dttm) : 'Active',
      'Total Transactions': shift.totalTransactions,
      'Total Sales': shift.totalSales
    }));
    
    const csv = convertToCSV(csvData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shift_report_${selectedMonth}_${selectedYear}.csv`;
    a.click();
  };

  const convertToCSV = (data) => {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => headers.map(header => JSON.stringify(row[header])).join(','))
    ];
    return csvRows.join('\n');
  };

  const handleAccordionChange = (shiftId) => (event, isExpanded) => {
    setExpandedShift(isExpanded ? shiftId : null);
  };

  const getMonthLabel = (monthValue) => {
    const month = months.find(m => m.value === monthValue);
    return month ? month.label : '';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#f6f8f6', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          Sales & Shift Report
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Apotek Moro Waras
        </Typography>
        {selectedMonth && selectedYear && (
          <Typography variant="body2" sx={{ color: 'primary.main', fontWeight: 'bold', mt: 1 }}>
            Showing report for {getMonthLabel(selectedMonth)} {selectedYear}
          </Typography>
        )}
      </Box>

      {/* Controls */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 120, bgcolor: 'white' }}>
            <InputLabel>Month</InputLabel>
            <Select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              label="Month"
            >
              {months.map(month => (
                <MenuItem key={month.value} value={month.value}>
                  {month.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl size="small" sx={{ minWidth: 100, bgcolor: 'white' }}>
            <InputLabel>Year</InputLabel>
            <Select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              label="Year"
            >
              {availableYears.map(year => (
                <MenuItem key={year} value={year}>
                  {year}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <IconButton sx={{ bgcolor: 'white' }}>
            <CalendarMonthIcon />
          </IconButton>
        </Box>
        
        <TextField
          size="small"
          placeholder="Search shifts..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ bgcolor: 'white', minWidth: 250 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            )
          }}
        />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item size={{ xs: 12, md: 4 }}>
          <Card sx={{ position: 'relative', overflow: 'hidden' }}>
            <CardContent>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 'bold', textTransform: 'uppercase' }}>
                Total Sales
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 1 }}>
                {formatRupiah(stats.totalSales)}
              </Typography>
            </CardContent>
            <Box sx={{ position: 'absolute', top: 16, right: 16, opacity: 0.1 }}>
              <PaymentsIcon sx={{ fontSize: 80 }} />
            </Box>
          </Card>
        </Grid>
        
        <Grid item size={{ xs: 12, md: 4 }}>
          <Card sx={{ position: 'relative', overflow: 'hidden' }}>
            <CardContent>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 'bold', textTransform: 'uppercase' }}>
                Total Transactions
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 1 }}>
                {stats.totalTransactions.toLocaleString()}
              </Typography>
            </CardContent>
            <Box sx={{ position: 'absolute', top: 16, right: 16, opacity: 0.1 }}>
              <ReceiptLongIcon sx={{ fontSize: 80 }} />
            </Box>
          </Card>
        </Grid>
        
        <Grid item size={{ xs: 12, md: 4 }}>
          <Card sx={{ position: 'relative', overflow: 'hidden' }}>
            <CardContent>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 'bold', textTransform: 'uppercase' }}>
                Active Shifts
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 1 }}>
                {stats.activeShifts}
              </Typography>
            </CardContent>
            <Box sx={{ position: 'absolute', top: 16, right: 16, opacity: 0.1 }}>
              <ScheduleIcon sx={{ fontSize: 80 }} />
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content */}
      <Grid container spacing={3}>
        {/* Shift Reports Table */}
        <Grid item size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Shift Reports
              </Typography>
              <Button
                size="small"
                startIcon={<DownloadIcon />}
                onClick={handleExport}
                sx={{ textTransform: 'none' }}
                disabled={shifts.length === 0}
              >
                Export
              </Button>
            </Box>
            
            {shifts.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">No shifts found for {getMonthLabel(selectedMonth)} {selectedYear}</Typography>
              </Box>
            ) : (
              shifts.map((shift) => (
                <Accordion
                  key={shift._id}
                  expanded={expandedShift === shift._id}
                  onChange={handleAccordionChange(shift._id)}
                  sx={{ '&:before': { display: 'none' } }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', mr: 2, flexWrap: 'wrap', gap: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                          {shift.kode_shift}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              bgcolor: `${getRandomColor(shift.penanggung_jawab?.name)}.main`,
                              opacity: 0.2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                              {getInitials(shift.penanggung_jawab?.name)}
                            </Typography>
                          </Box>
                          <Typography variant="body2">
                            {shift.penanggung_jawab?.name || 'Unknown'}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {formatTime(shift.bgn_dttm)} - {formatTime(shift.end_dttm)}
                        </Typography>
                        <Chip
                          label={`${shift.totalTransactions || 0} Transactions`}
                          size="small"
                          variant="outlined"
                        />
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {formatRupiah(shift.totalSales || 0)}
                        </Typography>
                      </Box>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box sx={{ bgcolor: '#f8faf8', p: 2, borderRadius: 1 }}>
                      <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary', mb: 2, display: 'block' }}>
                        Shift Transactions Detail
                      </Typography>
                      {shift.transactions && shift.transactions.length > 0 ? (
                        shift.transactions.map((transaction, idx) => (
                          <Box
                            key={idx}
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              py: 1,
                              borderBottom: idx < shift.transactions.length - 1 ? '1px solid' : 'none',
                              borderColor: 'divider'
                            }}
                          >
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                              {transaction.transactionNumber}
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {formatRupiah(transaction.total)}
                            </Typography>
                          </Box>
                        ))
                      ) : (
                        <Typography variant="body2" color="text.secondary" align="center">
                          No transactions in this shift
                        </Typography>
                      )}
                    </Box>
                  </AccordionDetails>
                </Accordion>
              ))
            )}
          </Paper>
        </Grid>

        {/* Shift Performance Sidebar */}
        <Grid item size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: '#fafcfa' }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Shift Performance
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Transactions per User for {getMonthLabel(selectedMonth)} {selectedYear}
              </Typography>
            </Box>
            <Box sx={{ p: 2 }}>
              {stats.performanceData && stats.performanceData.length > 0 ? (
                stats.performanceData.map((user, idx) => {
                  const maxTransactions = Math.max(...stats.performanceData.map(u => u.transactions), 1);
                  const percentage = (user.transactions / maxTransactions) * 100;
                  
                  return (
                    <Box key={idx} sx={{ mb: 3 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              bgcolor: `${getRandomColor(user.name)}.main`,
                              opacity: 0.2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                              {getInitials(user.name)}
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                            {user.name}
                          </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {user.transactions} Tx
                        </Typography>
                      </Box>
                      <Box sx={{ width: '100%', bgcolor: '#e0e0e0', borderRadius: 1, height: 8 }}>
                        <Box
                          sx={{
                            width: `${percentage}%`,
                            bgcolor: idx === 0 ? 'primary.main' : idx === 1 ? 'secondary.main' : 'tertiary.main',
                            borderRadius: 1,
                            height: '100%'
                          }}
                        />
                      </Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block' }}>
                        Total Sales: {formatRupiah(user.totalSales || 0)} from {user.shifts} shifts
                      </Typography>
                    </Box>
                  );
                })
              ) : (
                <Typography variant="body2" color="text.secondary" align="center">
                  No performance data available for {getMonthLabel(selectedMonth)} {selectedYear}
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SalesShiftReport;