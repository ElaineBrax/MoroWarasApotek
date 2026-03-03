import React, { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Stack,
  Divider,
  MenuItem,
  InputAdornment,
  Paper,
  Grid,
  IconButton,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import MinusIcon from "@mui/icons-material/Remove";
import { useNavigate, useParams } from "react-router-dom";
import client from "../client";

export default function DetailPage() {
  const { id, store } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [units, setUnits] = useState([]);
  const [apoteks, setApoteks] = useState([]);
  const token = localStorage.getItem("token");

  const fetchProductbyId = async (id) => {
    try {
      const res = await client.get(`/getProductById?id=${id}`);
      const productData = res.data.product;

      const selectedStock = productData.stock_smallest_unit?.find(
        (s) => s.apotek === store
      );

      const stockValue = selectedStock?.stock_smallest_unit || 0;

      const selectedStockDetail = productData.stock_smallest_unit_detail?.find(
        (sd) => sd.apotek === store
      );

      const stockDetailValue = selectedStockDetail?.batches || [];
      console.log("Fetched product:", stockDetailValue);

      setForm({
        name: productData.name || "",
        smallest_unit: productData.smallest_unit || "",
        price_smallest_unit: productData.price || 0,
        mass_per_smallest_unit_inGram: productData.mass_per_smallest_unit_inGram || 0,

        unitMeasurements:
            productData.satuan.map((item) => ({
                satuan: item.unit, // ID of unit
                conversion: item.conversion || 1,
                price: item.price || 0,
            })),

        stock: Number(stockValue) || 0,
        stockDetails: stockDetailValue || [],
        price: productData.price || 0,
      });
    } catch (error) {
      console.error("Failed to fetch product:", error);
      alert("Failed to fetch product!");
    }
  };

  async function fetchApoteks() {
      try {
        const resApotek = await client.get("/getApotek?token=" + localStorage.getItem("token"));
        setApoteks(resApotek.data.apotek);
      } catch (err) {
        console.error("Failed to load apoteks:", err);
      }
    }

  useEffect(() => {
    fetchUnits();
    fetchProductbyId(id);
    fetchApoteks();
  }, [id]);
  
  const fetchUnits = async () => {
    try {
      const res = await client.get("/getSatuan");
      console.log(res.data.satuan);
      setUnits(res.data.satuan);
    } catch (error) {
      console.error("Failed to fetch units:", error);
      alert("Failed to fetch units!");
    }
  };

  const handleChange = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value });
  };

  const handleUnitChange = (index, field) => (event) => {
    const updated = [...form.unitMeasurements];
    updated[index][field] = event.target.value;

    setForm({
      ...form,
      unitMeasurements: updated,
    });
  };

  const handleSave = async () => {
    try {
      if (!form.name) {
        alert("Product name is required");
        return;
      }

      const totalStock = form.stockDetails.reduce((sum, batch) => sum + Number(batch.quantity), 0);
      if (totalStock !== Number(form.stock)) {
        alert("Total stock from batch details must equal the main stock value");
        return;
      }

      const payload = {
        apotek: store,
        name: form.name,
        stock_smallest_unit: Number(form.stock),
        smallest_unit: form.smallest_unit || "",
        price_smallest_unit: form.price_smallest_unit || 0,
        mass_per_smallest_unit_inGram: form.mass_per_smallest_unit_inGram || 0,
        satuan: form.unitMeasurements.map((item) => ({
          unit: item.satuan, // ID
          conversion: Number(item.conversion),
          price: Number(item.price),
        })),
        batches: form.stockDetails.map((batch) => ({
          quantity: Number(batch.quantity),
          expired_date: batch.expired_date,
        })),
      };

      console.log("Payload to update:", payload);

      await client.put(`/updateProduct?id=${id}`, payload);
      navigate(-1);
      alert("Product updated successfully!");
    } catch (error) {
      console.error("Failed to update product:", error);
      alert("Failed to update product!");
    }
  };

  const handleAddUnit = () => {
      setForm((prev) => ({
          ...prev,
          unitMeasurements: [
          ...(prev.unitMeasurements || []),
          {
              satuan: "",
              conversion: 1,
              mass: 0,
          },
          ],
      }));
  };

  const handleRemoveUnit = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      unitMeasurements: prev.unitMeasurements.filter(
        (_, index) => index !== indexToRemove
      ),
    }));
  };

  const handleBatchChange = (index, field) => (event) => {
    const updated = [...form.stockDetails];
    updated[index][field] = event.target.value;

    setForm({
      ...form,
      stockDetails: updated,
    });
  };

  const handleAddBatch = () => {
    setForm((prev) => ({
      ...prev,
      stockDetails: [
        ...(prev.stockDetails || []),
        {
          quantity: 0,
          expired_date: new Date().toISOString().split("T")[0],
        },
      ],
    }));
  };

  const handleRemoveBatch = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      stockDetails: prev.stockDetails.filter(
        (_, index) => index !== indexToRemove
      ),
    }));
  };

  if (!form) return <Typography p={4}>Loading...</Typography>;
  const firstConversion = form.unitMeasurements?.[0]?.conversion || 1;
  const totalStrips = Math.floor(form.stock / firstConversion);
  const formatRupiah = (value) => new Intl.NumberFormat("id-ID").format(value);

  return (
    <Box sx={{ backgroundColor: "#f6f8f6", minHeight: "100vh", p: { xs: 2, md: 6 } }}>
      
      {/* HEADER */}
      <Box
        mb={4}
        display="flex"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Edit Product Details
          </Typography>
          <Typography color="text.secondary">
            Update information for <b>{form.name}</b>
          </Typography>
        </Box>

        <Stack direction="row" spacing={2}>
          <Button variant="outlined" onClick={() => navigate(-1)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<SaveIcon />}
            onClick={handleSave}
          >
            Save Changes
          </Button>
        </Stack>
      </Box>

      {/* MAIN FLEX WRAPPER */}
      <Box
        display="flex"
        gap={3}
        flexDirection={{ xs: "column", md: "row" }}
        alignItems="flex-start"
      >
        {/* LEFT COLUMN */}
        <Box flex={2} display="flex" flexDirection="column" gap={3}>
          
          {/* GENERAL INFO */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={3}>
                General Information
              </Typography>

              <Stack spacing={2}>
                <TextField
                  fullWidth
                  label="Product Name"
                  value={form.name}
                  onChange={handleChange("name")}
                />
                <TextField
                  fullWidth
                  label="SKU / Barcode"
                  value={form.sku}
                  onChange={handleChange("sku")}
                />
              </Stack>
            </CardContent>
          </Card>

          {/* UNIT & MEASUREMENT */}
          <Card>
            <CardContent>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={3}
              >
                <Typography variant="h6" fontWeight={700}>
                  Unit Measurement & Price
                </Typography>
              </Box>
              <Grid
                  container
                  spacing={2}
                  sx={{
                    mb: 2,
                    p: 2,
                    border: "1px solid #e0e0e0",
                    borderRadius: 2,
                  }}
                >
                  <Grid item size={4} >
                    <TextField
                      select
                      fullWidth
                      label="Smallest Unit"
                      value={form.smallest_unit}
                      onChange={handleChange("smallest_unit")}
                    >
                      {units.map((u) => (
                        <MenuItem key={u._id} value={u._id}>
                          {u.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid item size={4}>
                    <TextField
                      fullWidth
                      label="Price"
                      type="number"
                      value={form.price_smallest_unit}
                      onChange={handleChange("price_smallest_unit")}
                    />
                  </Grid>
                  <Grid item size={4}>
                    <TextField
                      fullWidth
                      label="mass per unit (gram)"
                      type="number"
                      value={form.mass_per_smallest_unit_inGram}
                      onChange={handleChange("mass_per_smallest_unit_inGram")}
                    />
                  </Grid>
                </Grid>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={3}
              >
                <div style={{ borderBottom: '2px solid black', width: '90%' }}>
                </div>
                <IconButton color="success" onClick={handleAddUnit}>
                  <AddIcon />
                </IconButton>
              </Box>
              {form.unitMeasurements.length > 0 && form.unitMeasurements.map((unit, index) => (
                <Grid
                  container
                  spacing={2}
                  key={index}
                  sx={{
                    mb: 2,
                    p: 2,
                    border: "1px solid #e0e0e0",
                    borderRadius: 2,
                    position: "relative",
                  }}
                >
                  <Grid item size={4} >
                    <TextField
                      select
                      fullWidth
                      label="Unit"
                      value={unit.satuan}
                      onChange={handleUnitChange(index, "satuan")}
                    >
                      {units.map((u) => (
                        <MenuItem key={u._id} value={u._id}>
                          {u.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid item size={3}>
                    <TextField
                      fullWidth
                      label="Conversion Value"
                      type="number"
                      value={unit.conversion}
                      onChange={handleUnitChange(index, "conversion")}
                    />
                  </Grid>
                  <Grid item size={4}>
                    <TextField
                      fullWidth
                      label="Price"
                      type="number"
                      value={unit.price}
                      onChange={handleUnitChange(index, "price")}
                    />
                  </Grid>
                  <Grid item size={1} sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <IconButton
                      color="error"
                      size="small"
                      onClick={() => handleRemoveUnit(index)}
                      
                    >
                      <MinusIcon />
                    </IconButton>
                  </Grid>
                </Grid>
              ))}
            </CardContent>
          </Card>

          {/* STOCK BATCH DETAIL */}
        </Box>

        {/* RIGHT COLUMN */}
        <Box flex={1} display="flex" flexDirection="column" gap={3}>
          
          {/* STOCK MANAGEMENT */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Stock Management {apoteks.find(a => a._id === store)?.name || "Unknown"}
              </Typography>

              <Grid
                container
                spacing={2}
                sx={{
                  mb: 2,
                  p: 2,
                  border: "1px solid #e0e0e0",
                  borderRadius: 2,
                }}
              >
                <Grid item size={4} >
                  <TextField
                    fullWidth
                    type="number"
                    label="Update Stock"
                    value={form.stock}
                    onChange={handleChange("stock")}
                   
                  />
                </Grid>
                <Grid item size={4}>
                  <Typography variant="h5" fontWeight={700} mt={2}>
                    {
                      (units.find(u => u._id === form.smallest_unit)?.name || "")
                    }
                  </Typography>
                </Grid>
                  
              </Grid>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={3}
              >
                <Typography variant="h6" fontWeight={700}>
                  Stock Batch Detail
                </Typography>

                <IconButton color="success" onClick={handleAddBatch}>
                  <AddIcon />
                </IconButton>
              </Box>

              {form.stockDetails.length === 0 && (
                <Typography color="text.secondary">
                  No batch detail available.
                </Typography>
              )}

              {form.stockDetails.map((batch, index) => (
                <Paper
                  key={index}
                  variant="outlined"
                  sx={{ p: 2, mb: 2, position: "relative" }}
                >
                  <Grid container spacing={2} alignItems="center">
                    <Grid item size={5}>
                      <TextField
                        fullWidth
                        type="number"
                        label="Quantity"
                        value={batch.quantity}
                        onChange={handleBatchChange(index, "quantity")}
                      />
                    </Grid>

                    <Grid item size={6}>
                      <TextField
                        fullWidth
                        type="date"
                        label="Expired Date"
                        InputLabelProps={{ shrink: true }}
                        value={
                          batch.expired_date
                            ? batch.expired_date.split("T")[0]
                            : ""
                        }
                        onChange={handleBatchChange(index, "expired_date")}
                      />
                    </Grid>

                    <Grid item size={1} display="flex" justifyContent="center">
                      <IconButton
                        color="error"
                        onClick={() => handleRemoveBatch(index)}
                      >
                        <MinusIcon />
                      </IconButton>
                    </Grid>
                  </Grid>
                </Paper>
              ))}
            </CardContent>
          </Card>
        </Box>
      </Box>

      <Divider sx={{ my: 5 }} />
    </Box>
  );
}