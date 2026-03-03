import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Typography,
  Grid,
  TextField,
  MenuItem,
  Button,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Divider,
  Stack,
  Autocomplete,
  CircularProgress,
} from "@mui/material";
import {debounce} from "lodash";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import SaveIcon from "@mui/icons-material/Save";
import MinusIcon from "@mui/icons-material/Remove";
import { useNavigate, useParams } from "react-router-dom";
import client from "../client";

export default function AddWholesalePage() {
    const { store } = useParams();
    const [products, setProducts] = useState([]);
    const [units, setUnits] = useState([]);
    const [productOptions, setProductOptions] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [form, setForm] = useState(
        {
            kodeWholesale: "",
            distributor: "",
            activityDate: new Date().toISOString().split("T")[0],
            status: "unpaid",
            otherFees: 0,
            discount: 0,
            paidAmount: 0,
            productList: []
        }
    );

    const otherFees = Number(form.otherFees) || 0;
    const discount = Number(form.discount) || 0;
    const subtotal = form.productList.reduce((acc, item) => {
        const price = Number(item.unit_price) || 0;
        return acc + price;
    }, 0);
    const grandTotal = subtotal + otherFees - discount;
    const notPaidAmount = grandTotal - (Number(form.paidAmount) || 0);
    const token = localStorage.getItem("token");
    const navigate = useNavigate();

    useEffect(() => {
        fetchUnits();
        // setAddForm();
    }, []);

    const searchProducts = useMemo(
        () =>
            debounce(async (searchText) => {
            if (!searchText) return;

            try {
                setLoadingProducts(true);
                const res = await client.get(`/getProductsSearch?q=${searchText}`);
                setProductOptions(res.data.products);
            } catch (err) {
                console.error("Failed to search products", err);
            } finally {
                setLoadingProducts(false);
            }
            }, 500),
        []
    );

    useEffect(() => {
        return () => {
            searchProducts.cancel();
        };
    }, [searchProducts]);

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
        setForm({ ...form, [field]: event.target.value });
    };

    const handleAddProductList = () => {
        setForm((prev) => ({
            ...prev,
            productList: [
            ...(prev.productList || []),
            {
                productId: "",
                quantity: 1,
                unitOptions: [],
                unitMeasure: "",
                unitName: "",
                unit_price: 0,
                batches: [
                {
                    quantity: 0,
                    unitMeasure: "",
                    unitName: "",
                    expired_date: "",
                },
                ],
            },
            ],
        }));
    };

    const handleRemoveProductList = (indexToRemove) => {
        setForm((prev) => ({
        ...prev,
        productList: prev.productList.filter(
            (_, index) => index !== indexToRemove
        ),
        }));
    };

    const handleProductChange = (index, product) => {
        setForm((prev) => {
            const updated = [...prev.productList];

            const unitOptions = [];

            console.log("Selected product:", product);

            // 1️⃣ Smallest unit
            if (product?.smallest_unit) {
            unitOptions.push({
                unitId: product.smallest_unit._id,
                name: product.smallest_unit.name,
            });
            }

            // 2️⃣ Satuan units
            if (product?.satuan?.length > 0) {
            product.satuan.forEach((s) => {
                unitOptions.push({
                    unitId: s.unit._id,
                    name: s.unit.name,
                });
            });
            }

            updated[index] = {
                ...updated[index],
                productId: product._id,
                unitOptions,
                unitMeasure: "",
                unitName: "",
                unit_price: "",
                quantity: 1,
            };

            return { ...prev, productList: updated };
        });
    };

    const handleUnitChange = (index, selectedUnitId) => {
        setForm((prev) => {
            const updated = [...prev.productList];

            const selectedUnit = updated[index].unitOptions.find(
            (u) => u.unitId === selectedUnitId
            );

            // 🔥 Update product level
            updated[index].unitMeasure = selectedUnitId;
            updated[index].unitName = selectedUnit?.name || "";

            // 🔥 IMPORTANT: Update all batches
            updated[index].batches = updated[index].batches.map((batch) => ({
            ...batch,
            unitMeasure: selectedUnitId || "",
            unitName: selectedUnit?.name || ""
            }));

            return { ...prev, productList: updated };
        });
    };

    const handleAddBatch = (productIndex) => {
        setForm((prev) => {
            const updated = [...prev.productList];

            updated[productIndex].batches.push({
            quantity: 0,
            unitMeasure: updated[productIndex].unitMeasure || "",
            unitName: updated[productIndex].unitName || "",
            expired_date: "",
            });

            return { ...prev, productList: updated };
        });
    };

    const handleRemoveBatch = (productIndex, batchIndex) => {
        setForm((prev) => {
            const updated = [...prev.productList];

            updated[productIndex].batches = updated[productIndex].batches.filter(
                (_, index) => index !== batchIndex
            );

            return { ...prev, productList: updated };
        });
    };

    const handleSave = async () => {
        try {
            const payload = {
                ...form,
                subtotal,
                notPaidAmount,
                grandTotal
            };

            console.log("Saving payload:", payload);

            await client.post("/createWholesale", payload,
                {
                    headers:{
                    Authorization: `${token}`,
                    }
                }
            );

            alert("Wholesale activity created successfully!");
            navigate(-1)
        } catch (error) {
            console.error("Failed to save wholesale:", error);
            alert("Failed to save wholesale!");
        }
    };

    const formatPrice = (p) => {
        if (typeof p === "number") return p.toLocaleString("id-ID", { style: "currency", currency: "IDR" });
        return p;
    };

    return (
        <Box p={4}>
        {/* Page Header */}
        <Box
            mb={4}
            display="flex"
            justifyContent="space-between"
            flexWrap="wrap"
            gap={2}
        >
            <Box>
                <Typography variant="h4" fontWeight={700}>
                Add Wholesale Activity
                </Typography>
                <Typography color="text.secondary">
                Create a new distribution record for pharmaceutical supplies.
                </Typography>
            </Box>
            <Stack direction="row" spacing={2}>
                <Button variant="outlined" onClick={() => navigate(-1)}>Cancel</Button>
            </Stack>
        </Box>

        <Stack spacing={4}>
            {/* General Information */}
            <Paper sx={{ p: 3 }}>
            <Typography variant="h6" mb={3} fontWeight={600}>
                General Information
            </Typography>

            <Grid container spacing={3}>
                <Grid item size={3}>
                    <TextField
                        fullWidth
                        label="kode wholesale"
                        value={form.kodeWholesale}
                        onChange={handleChange("kodeWholesale")}
                    >
                    </TextField>
                </Grid>

                <Grid item size={3}>
                    <TextField
                        fullWidth
                        label="Distributor"
                        value={form.distributor}
                        onChange={handleChange("distributor")}
                    >
                    </TextField>
                </Grid>

                <Grid item size={3}>
                    <TextField
                        fullWidth
                        type="date"
                        label="Activity Date"
                        InputLabelProps={{ shrink: true }}
                        value={form.activityDate}
                        onChange={handleChange("activityDate")}
                    />
                </Grid>

                <Grid item size={3}>
                    <TextField
                        fullWidth
                        select
                        label="Activity Status"
                        value={form.status}
                        onChange={handleChange("status")}
                    >
                        <MenuItem value="paid">Paid</MenuItem>
                        <MenuItem value="unpaid">Unpaid</MenuItem>
                    </TextField>
                </Grid>
            </Grid>
            </Paper>

            {/* Product List */}
            <Paper sx={{ p: 3 }}>
                <Typography variant="h6" mb={3} fontWeight={600}>
                    Product List
                </Typography>
                {form.productList.length > 0 && form.productList.map((unit, index) => (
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
                        <Grid item size={12} >
                            <Autocomplete
                                fullWidth
                                options={productOptions}
                                loading={loadingProducts}
                                getOptionLabel={(option) => option.name || ""}
                                onInputChange={(event, newInputValue) => {
                                    searchProducts(newInputValue);
                                }}
                                onChange={(event, newValue) => {
                                    handleProductChange(index, newValue);
                                }}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label="Product"
                                        InputProps={{
                                            ...params.InputProps,
                                            endAdornment: (
                                                <>
                                                    {loadingProducts ? (
                                                        <CircularProgress size={20} />
                                                    ) : null}
                                                    {params.InputProps.endAdornment}
                                                </>
                                            ),
                                        }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid item size={4}>
                            <TextField
                                fullWidth
                                label="Quantity"
                                type="number"
                                value={unit.quantity}
                                onChange={(e) => {
                                    const value = e.target.value;

                                    setForm((prev) => {
                                        const updated = [...prev.productList];
                                        updated[index].quantity = value;
                                        return { ...prev, productList: updated };
                                    });
                                }}
                            />
                        </Grid>
                        <Grid item size={4}>
                            <TextField
                                select
                                fullWidth
                                label="Unit"
                                defaultValue={""}
                                onChange={(e) => handleUnitChange(index, e.target.value)}
                                >
                                {unit.unitOptions?.map((u) => (
                                    <MenuItem key={u.unitId} value={u.unitId}>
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
                                value={unit.unit_price}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setForm((prev) => {
                                        const updated = [...prev.productList];
                                        updated[index].unit_price = value;
                                        return { ...prev, productList: updated };
                                    });
                                }}
                            />
                        </Grid>
                        <Grid item size={12}>
                            <Box
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                                mb={3}
                            >
                                <Typography variant="subtitle2" mb={2}>
                                    Batches
                                </Typography>
                                <IconButton color="success" onClick={() => handleAddBatch(index)}>
                                    <AddIcon />
                                </IconButton>
                            </Box>
                            
                            {unit.batches.map((batch, batchIndex) => (
                                <Grid container spacing={2} key={batchIndex} sx={{ mt: 1 }}>
                                    <Grid item size={4}>
                                        <TextField
                                            fullWidth
                                            label="Batch Quantity"
                                            type="number"
                                            value={batch.quantity}
                                            onChange={(e) => {
                                            const value = e.target.value;
                                            setForm((prev) => {
                                                const updated = [...prev.productList];
                                                updated[index].batches[batchIndex].quantity = value;
                                                return { ...prev, productList: updated };
                                            });
                                            }}
                                        />
                                    </Grid>

                                    <Grid item size={3}>
                                        <TextField
                                            fullWidth
                                            label="Unit"
                                            value={batch.unitName}
                                            disabled
                                        />
                                    </Grid>

                                    <Grid item size={4}>
                                        <TextField
                                            fullWidth
                                            type="date"
                                            label="Expired Date"
                                            InputLabelProps={{ shrink: true }}
                                            value={batch.expired_date}
                                            onChange={(e) => {
                                            const value = e.target.value;
                                            setForm((prev) => {
                                                const updated = [...prev.productList];
                                                updated[index].batches[batchIndex].expired_date = value;
                                                return { ...prev, productList: updated };
                                            });
                                            }}
                                        />
                                    </Grid>
                                    <Grid item size={1} sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                                        <IconButton
                                        color="error"
                                        size="small"
                                        onClick={() => handleRemoveBatch(index, batchIndex)}
                                        >
                                            <MinusIcon />
                                        </IconButton>
                                    </Grid>
                                </Grid>
                            ))}
                            <IconButton
                                color="error"
                                onClick={() => handleRemoveProductList(index)}
                            >
                                <DeleteIcon />
                            </IconButton>
                        </Grid>
                    </Grid>
                ))}
                
                <Button
                    startIcon={<AddIcon />}
                    sx={{ mt: 2 }}
                    onClick={handleAddProductList}
                >
                    Add Product
                </Button>
            </Paper>

            {/* Shipping + Summary */}
            <Grid container spacing={3}>
                <Grid item size={12}>
                    <Paper sx={{ p: 3 }}>
                    <Typography variant="h6" mb={2} fontWeight={600}>
                        Order Summary
                    </Typography>

                    <Stack spacing={1}>
                        <Box display="flex" justifyContent="space-between">
                            <Typography color="text.secondary">Subtotal</Typography>
                            <Typography>{formatPrice(subtotal)}</Typography>
                        </Box>

                        <Box display="flex" justifyContent="space-between">
                            <Typography color="text.secondary" sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                                Other Fees
                            </Typography>
                            <TextField
                                label="Other Fees"
                                type="number"
                                value={form.otherFees}
                                onChange={(e) => {
                                    setForm((prev) => ({
                                        ...prev,
                                        otherFees: Number(e.target.value)
                                    }));
                                }}
                            />
                        </Box>

                        <Box display="flex" justifyContent="space-between">
                            <Typography color="text.secondary" sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                                Discount
                            </Typography>
                            <TextField
                                label="Discount"
                                type="number"
                                value={form.discount}
                                onChange={(e) => {
                                    setForm((prev) => ({
                                        ...prev,
                                        discount: Number(e.target.value)
                                    }));
                                }}
                            />
                        </Box>
                    </Stack>

                    <Stack spacing={1} mt={4}>
                        <Box display="flex" justifyContent="space-between">
                            <Typography fontWeight={700}>Grand Total</Typography>
                            <Typography variant="h6" fontWeight={700}>
                                {formatPrice(grandTotal)}
                            </Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between">
                            <Typography color="text.secondary" sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                                Paid Amount
                            </Typography>
                            <TextField
                                label="Paid Amount"
                                type="number"
                                value={form.paidAmount}
                                onChange={(e) => {
                                    setForm((prev) => ({
                                        ...prev,
                                        paidAmount: Number(e.target.value)
                                    }));
                                }}
                            />
                        </Box>
                        <Box display="flex" justifyContent="space-between">
                            <Typography fontWeight={700}>Not Paid Amount</Typography>
                            <Typography variant="h6" fontWeight={700}>
                                {formatPrice(notPaidAmount)}
                            </Typography>
                        </Box>
                    </Stack>
                    </Paper>
                </Grid>
            </Grid>

            {/* Footer Buttons */}
            <Box display="flex" justifyContent="flex-end" gap={2}>
                <Button variant="contained" startIcon={<SaveIcon />} onClick={() => handleSave()}>
                    Add Wholesale
                </Button>
            </Box>
        </Stack>
        </Box>
    );
}