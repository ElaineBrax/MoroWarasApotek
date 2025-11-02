import React, { useEffect, useState } from "react";
import {
  Container,
  Typography,
  Box,
  Paper,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
} from "@mui/material";
import { Info, ArrowBack } from "@mui/icons-material";
import client from "../client"; // axios instance
import { useNavigate } from "react-router-dom";

export default function InventoryManagement() {
  const [apoteks, setApoteks] = useState([]);
  const [satuans, setSatuans] = useState([]);
  const [selectedApotek, setSelectedApotek] = useState("");
  const [selectedUnits, setSelectedUnits] = useState({});
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const navigate = useNavigate();

  // Fetch apotek list
  useEffect(() => {
    async function fetchApoteks() {
      try {
        const res = await client.get("/getApotek?token=" + localStorage.getItem("token"));
        const resSatuan = await client.get("/getSatuan");
        setApoteks(res.data.apotek);
        setSatuans(resSatuan.data.satuan);
      } catch (err) {
        console.error("Failed to load apoteks:", err);
        alert("Gagal memuat daftar apotek");
      }
    }
    fetchApoteks();
  }, []);

  // Fetch items for selected apotek
  const fetchItems = async (apotekId) => {
    setLoading(true);
    try {
      const res = await client.get(
        `/getMedicines/?apotek=${apotekId}&token=` + localStorage.getItem("token")
      );
      console.log(res.data.obat);
      setItems(res.data.obat);
    } catch (err) {
      console.error("Failed to load inventory:", err);
      alert("Gagal memuat data inventory");
    } finally {
      setLoading(false);
    }
  };

  // Handle apotek change
  const handleApotekChange = (e) => {
    const apotekId = e.target.value;
    setSelectedApotek(apotekId);
    fetchItems(apotekId);
  };

   const handleAddItem = () => {
    navigate("/inventory/add");
  };

  const handleAddUnit = () => {
    navigate("/inventory/add-unit");
  };

  // Open item detail
  const handleViewDetail = (item) => {
    setSelectedItem(item);
    setDetailOpen(true);
  };

  // Close dialog
  const handleCloseDetail = () => {
    setDetailOpen(false);
    setSelectedItem(null);
  };

   const handleBack = () => {
    navigate("/"); 
  };

  return (
    <Container maxWidth="md" sx={{ mt: 5 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Button
            variant="outlined"
            color="secondary"
            startIcon={<ArrowBack />}
            onClick={handleBack}
            sx={{ borderRadius: 2 }}
        >
            Back
        </Button>
        <Typography variant="h4">Inventory Management</Typography>
        <Box>
          <Button
            variant="contained"
            color="primary"
            onClick={handleAddItem}
            sx={{ borderRadius: 2, mr: 1 }}
          >
            Tambah Barang
          </Button>
          <Button
            variant="contained"
            color="success"
            onClick={handleAddUnit}
            sx={{ borderRadius: 2 }}
          >
            Tambah Satuan
          </Button>
        </Box>
      </Box>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Pilih Apotek
        </Typography>
        <TextField
          select
          label="Apotek"
          fullWidth
          value={selectedApotek}
          onChange={handleApotekChange}
        >
          {apoteks.length > 0 ? (
            apoteks.map((a) => (
              <MenuItem key={a.id} value={a.id}>
                {a.name}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled>Tidak ada apotek tersedia</MenuItem>
          )}
        </TextField>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" mt={5}>
          <CircularProgress />
        </Box>
      ) : (
        selectedApotek && (
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Daftar Barang di Apotek{" "}
              {apoteks.find((a) => a.id == selectedApotek)?.name}
            </Typography>

            {items.length > 0 ? (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell align="center">
                        <strong>Nama Obat</strong>
                      </TableCell>
                      <TableCell align="center">
                        <strong>Stok</strong>
                      </TableCell>
                      <TableCell align="center">
                        <strong>Harga</strong>
                      </TableCell>
                      <TableCell align="center">
                        <strong>Satuan</strong>
                      </TableCell>
                      <TableCell align="center">
                        <strong>Aksi</strong>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {items.map((item) => {
                      const unitOptions = item.units || []; // array satuan dari backend
                      const selectedUnit =
                        selectedUnits[item.id] || unitOptions[0]?.name || "";

                      const currentUnitDetail = unitOptions.find(
                        (u) => u.name === selectedUnit
                      );

                      return (
                        <TableRow key={item.id}>
                          <TableCell align="center">{item.name}</TableCell>
                          <TableCell align="center">
                            {item.stock_smallest_unit}
                          </TableCell>
                          <TableCell align="center">
                            Rp{" "}
                            {Number(
                                item.price
                            ).toLocaleString("id-ID")}
                          </TableCell>

                          <TableCell align="center">
                            {satuans.find(nama_satuan => nama_satuan.id == item.smallest_unit).name || "Tidak ada data"}
                            </TableCell>

                          <TableCell align="center">
                            <IconButton
                              color="primary"
                              onClick={() => handleViewDetail(item)}
                            >
                              <Info />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography
                align="center"
                color="text.secondary"
                sx={{ mt: 2, mb: 2 }}
              >
                Tidak ada barang di apotek ini.
              </Typography>
            )}
          </Paper>
        )
      )}

      {/* === DETAIL DIALOG === */}
      <Dialog open={detailOpen} onClose={handleCloseDetail} fullWidth>
        <DialogTitle>Detail Stok Barang</DialogTitle>
        <DialogContent dividers>
          {selectedItem ? (
            <Box>
              <Typography>
                <strong>Nama Obat:</strong> {selectedItem.name}
              </Typography>
              <Typography>
                <strong>Stok:</strong>
              </Typography>
                <Box sx={{ ml: 2 }}>
                    {selectedItem.stock_smallest_unit_detail.map((detail, index) => (
                        <Typography key={index}>
                            • Qty: {detail.quantity}, Expired: {detail.expired_date}
                        </Typography>
                    ))}
                </Box>
              <Typography>
                <strong>Harga:</strong> Rp{" "}
                {Number(selectedItem.price).toLocaleString("id-ID")}
              </Typography>

              {/* Jika kamu punya data batch atau detail lainnya */}
              {selectedItem.details && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1">Detail Batch:</Typography>
                  {selectedItem.details.map((d, index) => (
                    <Typography key={index} sx={{ ml: 2 }}>
                      • Batch: {d.batch}, Exp: {d.expiry}, Stok: {d.stock}
                    </Typography>
                  ))}
                </Box>
              )}
            </Box>
          ) : (
            <Typography>Tidak ada data tersedia.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDetail}>Tutup</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
