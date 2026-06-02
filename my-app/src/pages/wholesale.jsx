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
  Select,
  MenuItem,
  FormControl,
  IconButton,
  CircularProgress,
  Alert
} from "@mui/material";
import {
  Download,
  Add,
  TrendingUp,
  GridView,
  ViewList
} from "@mui/icons-material";
import client from "../client"; // your axios instance
import { useNavigate } from "react-router-dom";

const getStatusColor = (status) => {
  switch (status) {
    case "paid":
      return "success";
    case "unpaid":
      return "warning";
  }
};

export default function WholesaleActivities() {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [countTransactions, setCountTransactions] = useState(0);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [totalTransactions, setTotalTransactions] = useState(0);
    const [activeDistributors, setActiveDistributors] = useState(0);

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [store, setStore] = useState("");

    const token = localStorage.getItem("token");
    const navigate = useNavigate();

    const fetchActivities = async (start, limit, search) => {
        try {
            setLoading(true);
            const resWholesale = await client.get(`/getWholesaleTransactions?start=${start}&limit=${limit}&search=${search}`,
            {
                headers:{
                Authorization: `${token}`,
                menuname: "Wholesale Transactions"
                }
            }
            );
            setStore(resWholesale.data.wholesales[0]?.apotek || ""); // assuming each activity has a store field
            setActivities(resWholesale.data.wholesales);
            setCountTransactions(resWholesale.data.count);
            console.log("Activities fetched:", resWholesale.data.wholesales); // assuming backend returns array
        } catch (err) {
            console.error("Failed to fetch wholesale activities:", err);
            alert("Failed to fetch wholesale activities!");
        } finally {
        setLoading(false);
        }
    };

    async function totalAmount() {
        try {
            const resTotal = await client.get(`/getTotalTransactions?monthSearch=${month}&yearSearch=${year}`,
            {
                headers:{
                    Authorization: `${token}`,
                }
            }
            );
            console.log("Total amount:", resTotal.data.totalTransactions);
            setTotalTransactions(resTotal.data.totalTransactions);
        } catch (err) {
            console.error("Failed to fetch total amount:", err);
        }
    }

    async function activeDistributor() {
        try {
            const resActive = await client.get(`/getActiveDistributors?monthSearch=${month}&yearSearch=${year}`,
            {
                headers:{
                    Authorization: `${token}`,
                }
            }
            );
            console.log("Active distributors:", resActive.data.activeDistributors);
            setActiveDistributors(resActive.data.activeDistributors);
        } catch (err) {
            console.error("Failed to fetch active distributors:", err);
        }
    }

    useEffect(() => {
        fetchActivities(0, rowsPerPage, search); // initial fetch
        totalAmount();
        activeDistributor();
    }, []);

    const formatPrice = (p) => {
        if (typeof p === "number") return p.toLocaleString("id-ID", { style: "currency", currency: "IDR" });
        return p;
    };

    return (
        <Box p={4}>
        <Typography variant="body2" color="text.secondary" mb={1}>
            Home / Wholesale Activities
        </Typography>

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
                Recent Wholesale Activities
            </Typography>
            <Typography variant="body2" color="text.secondary">
                Review and manage recent distributor transactions and bulk orders.
            </Typography>
            </Box>

            <Box display="flex" gap={2}>
            <Button variant="contained" color="success" startIcon={<Add />} onClick={() => navigate(`/WholesaleTransactions/AddWholesale`)}>
                New Activity
            </Button>
            </Box>
        </Box>

        <Grid container spacing={3} mb={4}>
            <Grid item size={4}>
                <Card>
                    <CardContent>
                    <Typography variant="h6" fontWeight={1000}>
                        Total Transactions ({new Date(year, month - 1).toLocaleString("default", { month: "long", year: "numeric" })})
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1} mt={1}>
                        {countTransactions}
                    </Box>
                    </CardContent>
                </Card>
            </Grid>

            <Grid item size={4}>
                <Card>
                    <CardContent>
                    <Typography variant="h6" fontWeight={1000}>
                        Revenue ({new Date(year, month - 1).toLocaleString("default", { month: "long", year: "numeric" })})
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1} mt={1}>
                        {formatPrice(totalTransactions)}
                    </Box>
                    </CardContent>
                </Card>
            </Grid>

            <Grid item size={4} >
                <Card>
                    <CardContent>
                    <Typography variant="h6" fontWeight={1000}>
                        Active Distributors ({new Date(year, month - 1).toLocaleString("default", { month: "long", year: "numeric" })})
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1} mt={1}>
                        {activeDistributors}
                    </Box>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>

        {/* Loading */}
        {loading && (
            <Box display="flex" justifyContent="center" my={4}>
            <CircularProgress />
            </Box>
        )}

        {/* Error */}
        {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
            {error}
            </Alert>
        )}

        {/* Table */}
        {!loading && !error && (
            <TableContainer component={Paper}>
            <Table>
                <TableHead>
                <TableRow>
                    <TableCell align="center">Date</TableCell>
                    <TableCell align="center">Distributor</TableCell>
                    <TableCell align="center">Amount</TableCell>
                    <TableCell align="center">Status</TableCell>
                    <TableCell align="center">Action</TableCell>
                </TableRow>
                </TableHead>

                <TableBody>
                {activities.length === 0 ? (
                    <TableRow>
                    <TableCell colSpan={6} align="center">
                        No activities found
                    </TableCell>
                    </TableRow>
                ) : (
                    activities.map((row) => (
                    <TableRow key={row._id} hover>
                        <TableCell align="center">{new Date(row.activity_date).toLocaleDateString('id-ID', {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                        })}</TableCell>
                        <TableCell align="center">{row.distributor.name}</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 600 }}>
                        {formatPrice(row.amount)}
                        </TableCell>
                        <TableCell align="center">
                        <Chip
                            label={row.status}
                            color={getStatusColor(row.status)}
                            size="small"
                        />
                        </TableCell>
                        <TableCell align="center">
                        <Button size="small" onClick={() => navigate(`/WholesaleTransactions/Detail/${row._id}`)}>View Details</Button>
                        </TableCell>
                    </TableRow>
                    ))
                )}
                </TableBody>
            </Table>
            </TableContainer>
        )}
        </Box>
    );
}