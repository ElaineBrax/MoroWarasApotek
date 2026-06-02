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
import CalculateIcon from "@mui/icons-material/Calculate";
import { useNavigate, useParams } from "react-router-dom";
import client from "../client";

export default function AddInventoryPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState(null);
    const [units, setUnits] = useState([]);
    const [categories, setCategories] = useState([]);
    const [apotek, setApotek] = useState([]);
    const token = localStorage.getItem("token");

    // Helper function to round to nearest 500
    const roundToNearest500 = (value) => {
        return Math.ceil(value / 500) * 500;
    };

    // Helper function to calculate selling price from margin
    const calculateSellingPrice = (buyingPrice, marginPercentage) => {
        if (!buyingPrice || buyingPrice === 0) return 0;
        if (!marginPercentage || marginPercentage === 0) return buyingPrice;
        const rawPrice = buyingPrice + (buyingPrice * marginPercentage / 100);
        return roundToNearest500(rawPrice);
    };

    // Helper function to calculate actual margin from rounded selling price
    const calculateActualMargin = (buyingPrice, sellingPrice) => {
        if (!buyingPrice || buyingPrice === 0 || !sellingPrice || sellingPrice === 0) return 0;
        return Number(((sellingPrice - buyingPrice) / buyingPrice * 100).toFixed(2));
    };

    // Calculate main selling price
    const handleCalculateMain = () => {
        const buyingPrice = Number(form.buying_price) || 0;
        const marginPercentage = Number(form.margin) || 0;
        const newSellingPrice = calculateSellingPrice(buyingPrice, marginPercentage);
        const actualMargin = calculateActualMargin(buyingPrice, newSellingPrice);
        
        setForm({ 
            ...form, 
            margin: actualMargin,
            selling_price: newSellingPrice
        });
    };

    // Calculate unit selling price
    const handleCalculateUnit = (index) => {
        const updated = [...form.unitMeasurements];
        const buyingPrice = Number(updated[index].buying_price) || 0;
        const marginPercentage = Number(updated[index].margin) || 0;
        const newSellingPrice = calculateSellingPrice(buyingPrice, marginPercentage);
        const actualMargin = calculateActualMargin(buyingPrice, newSellingPrice);
        
        updated[index].margin = actualMargin;
        updated[index].selling_price = newSellingPrice;

        setForm({
            ...form,
            unitMeasurements: updated,
        });
    };

    async function setAddForm() {
        setForm({
            name: "",
            sku: "",
            category: "",
            smallest_unit: "",
            mass_per_smallest_unit_inMilligram: 0,
            unitMeasurements: [],
            stock: 0,
            stockDetails: [],
            selling_price: 0,
            buying_price: 0,
            margin: 0,
            no_batch: ""
        });
    }

    async function fetchApoteks() {
        try {
            const resApotek = await client.get(`/getApotekUser`, {
                headers: { Authorization: `${token}` },
            });
            setApotek(resApotek.data.apotek);
        } catch (err) {
            console.error("Failed to load apoteks:", err);
        }
    }

    useEffect(() => {
        fetchUnits();
        fetchCategories();
        setAddForm();
        fetchApoteks();
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await client.get("/getCategories");
            setCategories(res.data.category)
        } catch (error) {
            console.error("Failed to fetch units:", error);
            alert("Failed to fetch units!");
        }
    };
  
    const fetchUnits = async () => {
        try {
            const res = await client.get("/getSatuan");
            console.log("res.data.satuan:", res.data.satuan);
            setUnits(res.data.satuan);
        } catch (error) {
            console.error("Failed to fetch units:", error);
            alert("Failed to fetch units!");
        }
    };

    const handleChange = (field) => (event) => {
        const value = event.target.value;
        
        if (field === "buying_price" || field === "margin" || field === "selling_price") {
            setForm({ ...form, [field]: value });
        } else {
            setForm({ ...form, [field]: value });
        }
    };

    const handleUnitChange = (index, field) => (event) => {
        const value = event.target.value;
        const updated = [...form.unitMeasurements];
        updated[index][field] = value;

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
            apotek: apotek,
            sku: form.sku || "",
            category: form.category,
            name: form.name,
            stock_smallest_unit: Number(form.stock),
            smallest_unit: form.smallest_unit || "",
            selling_price: form.selling_price || 0,
            buying_price: form.buying_price || 0,
            mass_per_smallest_unit_inMilligram: form.mass_per_smallest_unit_inMilligram || 0,
            satuan: form.unitMeasurements.map((item) => ({
                unit: item.satuan, // ID
                conversion: Number(item.conversion),
                selling_price: Number(item.selling_price),
                buying_price: Number(item.buying_price)
            })),
            batches: form.stockDetails.map((batch) => ({
                no_batch: batch.no_batch,
                quantity: Number(batch.quantity),
                expired_date: batch.expired_date,
            })),
        };

        console.log("Payload to update:", payload);

        await client.post(`/addProduct`, payload);
        navigate(-1);
        alert("Product added successfully!");
        } catch (error) {
        console.error("Failed to add product:", error);
        alert("Failed to add product!");
        }
    };

    const handleAddUnit = () => {
        setForm((prev) => ({
            ...prev,
            unitMeasurements: [
            ...(prev.unitMeasurements || []),
            {
                satuan: "",
                conversion: 0,
                selling_price: 0,
                buying_price: 0,
                margin: 0,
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
            Add New Product
          </Typography>
          <Typography color="text.secondary">
            Fill in the details below to add a new product to inventory.
          </Typography>
        </Box>

        <Stack direction="row" spacing={2}>
          <Button variant="outlined" onClick={() => navigate(-1)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<AddIcon />}
            onClick={handleSave}
          >
            Add Product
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
                <TextField
                    select
                    fullWidth
                    label="Category"
                    value={form.category}
                    onChange={handleChange("category")}
                >
                    {categories.map((u) => (
                        <MenuItem key={u._id} value={u._id}>
                            {u.name}
                        </MenuItem>
                    ))}
                </TextField>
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
                    <Grid item size={6} >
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
                    <Grid item size={6}>
                        <TextField
                        fullWidth
                        label="mass per unit (milligram)"
                        type="number"
                        value={form.mass_per_smallest_unit_inMilligram}
                        onChange={handleChange("mass_per_smallest_unit_inMilligram")}
                        />
                    </Grid>
                    <Grid item size={4}>
                        <TextField
                            fullWidth
                            label="Buying Price"
                            type="number"
                            value={form.buying_price}
                            onChange={handleChange("buying_price")}
                        />
                    </Grid>
                    <Grid item size={3}>
                        <TextField
                            fullWidth
                            label="Margin"
                            type="number"
                            value={form.margin}
                            onChange={handleChange("margin")}
                            InputProps={{
                                endAdornment: <InputAdornment position="end">%</InputAdornment>
                            }}
                        />
                    </Grid>
                    <Grid item size={4}>
                        <TextField
                            fullWidth
                            label="Selling Price"
                            type="number"
                            value={form.selling_price}
                            disabled
                        />
                    </Grid>
                    <Grid item size={1}>
                        <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            onClick={handleCalculateMain}
                            sx={{ height: '56px' }}
                        >
                            Calc
                        </Button>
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
                        <Grid item size={6} >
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

                        <Grid item size={5}>
                            <TextField
                            fullWidth
                            label="Conversion"
                            type="number"
                            value={unit.conversion}
                            onChange={handleUnitChange(index, "conversion")}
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
                        <Grid item size={4}>
                            <TextField
                            fullWidth
                            label="Buying Price"
                            type="number"
                            value={unit.buying_price}
                            onChange={handleUnitChange(index, "buying_price")}
                            />
                        </Grid>
                        <Grid item size={3}>
                            <TextField
                                fullWidth
                                label="Margin"
                                type="number"
                                value={unit.margin}
                                onChange={handleUnitChange(index, "margin")}
                                InputProps={{
                                    endAdornment: <InputAdornment position="end">%</InputAdornment>
                                }}
                            />
                        </Grid>
                        <Grid item size={4}>
                            <TextField
                                fullWidth
                                label="Selling Price"
                                type="number"
                                value={unit.selling_price}
                                disabled
                            />
                        </Grid>
                        <Grid item size={1}>
                            <Button
                                fullWidth
                                variant="contained"
                                color="primary"
                                size="small"
                                onClick={() => handleCalculateUnit(index)}
                                sx={{ height: '56px' }}
                            >
                                Calc
                            </Button>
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
                Stock Management {apotek.name || "unknown apotek"}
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
                        <Grid item size={11}>
                            <TextField
                                fullWidth
                                label="No. Batch"
                                value={batch.no_batch}
                                onChange={handleBatchChange(index, "no_batch")}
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
                        <Grid item size={6}>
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