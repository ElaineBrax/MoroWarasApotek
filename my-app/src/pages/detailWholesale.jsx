import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Typography,
  Grid,
  TextField,
  MenuItem,
  Button,
  Paper,
  IconButton,
  Stack,
  Autocomplete,
  CircularProgress,
} from "@mui/material";
import { debounce } from "lodash";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import SaveIcon from "@mui/icons-material/Save";
import MinusIcon from "@mui/icons-material/Remove";
import { useNavigate, useParams } from "react-router-dom";
import client from "../client";

export default function AddWholesalePage() {
  const { store, id } = useParams();
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const [productOptions, setProductOptions] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // New state for distributors
  const [distributorOptions, setDistributorOptions] = useState([]);
  const [loadingDistributors, setLoadingDistributors] = useState(false);

  // Add state to store the selected distributor object
  const [selectedDistributor, setSelectedDistributor] = useState(null);

  const [form, setForm] = useState({
    kodeWholesale: "",
    distributor: "", // This stores the distributor _id
    activityDate: new Date().toISOString().split("T")[0],
    status: "unpaid",
    otherFees: 0,
    discount: 0,
    paidAmount: 0,
    productList: [],
  });

  /* ===========================
     CALCULATIONS
  =========================== */

  const subtotal = form.productList.reduce((acc, item) => {
    const price = Number(item.unit_price) || 0;
    const qty = Number(item.quantity) || 0;
    return acc + price;
  }, 0);

  const grandTotal =
    subtotal + Number(form.otherFees || 0) - Number(form.discount || 0);

  const notPaidAmount =
    grandTotal - Number(form.paidAmount || 0);

  /* ===========================
     FETCH DISTRIBUTORS
  =========================== */

  const fetchDistributors = async (searchText) => {
    if (!searchText) {
      return;
    }

    try {
      setLoadingDistributors(true);
      const response = await client.get(`/getDistributorSearch?q=${searchText}`, {
        headers: { Authorization: `${token}` }
      });

      console.log(response.data)
      setDistributorOptions(response.data.distributors || []);
    } catch (err) {
      console.error("Failed to fetch distributors:", err);
    } finally {
      setLoadingDistributors(false);
    }
  };

  // Debounced distributor search
  const searchDistributors = useMemo(
    () =>
      debounce(async (searchText) => {
        await fetchDistributors(searchText);
      }, 500),
    []
  );

  useEffect(() => {
    return () => {
      searchDistributors.cancel();
    };
  }, [searchDistributors]);

  /* ===========================
     FETCH DETAIL (EDIT MODE)
  =========================== */

  useEffect(() => {
    fetchWholesaleDetail();
  }, []);

  const fetchWholesaleDetail = async () => {
    // try {
    const res = await client.get(`/getWholesaleById?id=${id}`, {
      headers: { Authorization: `${token}` },
    });

    const data = res.data.wholesale;
    console.log(data)

    const transformedProducts = data.products.map((item) => {
      const product = item.product_id;
      console.log(product)

      const unitOptions = [];

      // smallest unit
      if (product.smallest_unit) {
        unitOptions.push({
          unitId: product.smallest_unit._id,
          name: product.smallest_unit.name,
        });
      }

      // satuan units
      if (product.satuan?.length > 0) {
        product.satuan.forEach((s) => {
          console.log(item.unit?.name)
          unitOptions.push({
            unitId: s.unit._id,
            name: s.unit?.name || "", // use backend unit name
          });
        });
      }

      return {
        selectedProduct: product,
        productId: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitId: item.unit?._id,
        unitName: item.unit?.name,
        unit_price: item.price,
        unitOptions,
        batches: item.batches.map((batch) => ({
          no_batch: batch.no_batch || "",
          quantity: batch.quantity,
          unitMeasure: batch.unit_measure?.name,
          expired_date: batch.expired_date
            ? batch.expired_date.split("T")[0]
            : "",
        })),
      };
    });
    console.log(transformedProducts)

    // 🔥 VERY IMPORTANT: preload products into Autocomplete options
    const preloadOptions = data.products.map(
      (item) => item.product_id
    );

    setProductOptions(preloadOptions);

    // Fetch the selected distributor to add to options and set as selected
    if (data.distributor) {
      try {
        const distributorRes = await client.get(`/getDistributorById/${data.distributor}`, {
          headers: { Authorization: `${token}` }
        });
        console.log(distributorRes.data.distributor)
        if (distributorRes.data.distributor) {
          setSelectedDistributor(distributorRes.data.distributor);
          setDistributorOptions([distributorRes.data.distributor]);
        }
      } catch (err) {
        console.error("Failed to fetch distributor details:", err);
      }
    }

    setForm({
      kodeWholesale: data.kode_wholesale,
      distributor: data.distributor, // This is the _id
      activityDate: data.activity_date.split("T")[0],
      status: data.status,
      otherFees: data.Other_Fee || 0,
      discount: data.Discount || 0,
      paidAmount: data.paid || 0,
      productList: transformedProducts,
    });

    // } catch (error) {
    //   console.error("Failed to fetch wholesale detail:", error);
    // }
  };

  /* ===========================
     PRODUCT SEARCH (DEBOUNCE)
  =========================== */

  const searchProducts = useMemo(
    () =>
      debounce(async (searchText) => {
        if (!searchText) return;
        try {
          setLoadingProducts(true);
          const res = await client.get(
            `/getProductsSearch?q=${searchText}`
          );
          setProductOptions((prev) => {
            const existing = prev || [];

            const merged = [
              ...existing,
              ...res.data.products.filter(
                (newItem) =>
                  !existing.some(
                    (oldItem) => oldItem._id === newItem._id
                  )
              ),
            ];

            return merged;
          });
        } catch (err) {
          console.error(err);
        } finally {
          setLoadingProducts(false);
        }
      }, 500),
    []
  );

  useEffect(() => {
    return () => searchProducts.cancel();
  }, [searchProducts]);

  /* ===========================
     FORM HANDLERS
  =========================== */

  const handleChange = (field) => (e) => {
    setForm((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  // Fixed handler for distributor autocomplete - saves _id and selected object
  const handleDistributorChange = (event, newValue) => {
    setSelectedDistributor(newValue);
    setForm((prev) => ({
      ...prev,
      distributor: newValue ? newValue._id : "", // Save the _id, not the name
    }));
  };

  const handleAddProduct = () => {
    setForm((prev) => ({
      ...prev,
      productList: [
        ...prev.productList,
        {
          productId: "",
          quantity: 1,
          unitOptions: [],
          unitId: "",
          unitName: "",
          unit_price: 0,
          batches: [
            {
              no_batch: "",
              quantity: 0,
              unitMeasure: "",
              expired_date: "",
            },
          ],
        },
      ],
    }));
  };

  const handleRemoveProduct = (index) => {
    setForm((prev) => ({
      ...prev,
      productList: prev.productList.filter(
        (_, i) => i !== index
      ),
    }));
  };

  const handleProductChange = (index, product) => {
    if (!product) return;

    const unitOptions = [];

    if (product.smallest_unit) {
      unitOptions.push({
        unitId: product.smallest_unit._id,
        name: product.smallest_unit.name,
      });
    }

    if (product.satuan?.length > 0) {
      product.satuan.forEach((s) => {
        unitOptions.push({
          unitId: s.unit._id,
          name: s.unit.name,
        });
      });
    }

    setForm((prev) => {
      const updated = [...prev.productList];
      updated[index] = {
        ...updated[index],
        selectedProduct: product,
        productId: product._id,
        unitOptions,
        unitId: "",
        unitName: "",
        unit_price: 0,
        quantity: 1,
      };
      return { ...prev, productList: updated };
    });
  };

  const handleUnitChange = (index, unitId) => {
    setForm((prev) => {
      const updated = [...prev.productList];
      const selectedUnit = updated[index].unitOptions.find(
        (u) => u.unitId === unitId
      );

      updated[index] = {
        ...updated[index],
        unitId,
        unitName: selectedUnit?.name || "",
        unit_price: (updated[index].selectedProduct?.satuan.find(s => s.unit._id === unitId)?.buying_price * updated[index].quantity) || (updated[index].selectedProduct?.buying_price * updated[index].quantity) || 0,
        batches: updated[index].batches.map((b) => ({
          ...b,
          unitMeasure: selectedUnit?.name || "",
        })),
      };

      return { ...prev, productList: updated };
    });
  };

  const handleAddBatch = (productIndex) => {
    setForm((prev) => {
      const updated = [...prev.productList];
      updated[productIndex].batches.push({
        no_batch: "",
        quantity: 0,
        unitMeasure:
          updated[productIndex].unitName || "",
        expired_date: "",
      });
      return { ...prev, productList: updated };
    });
  };

  const handleRemoveBatch = (productIndex, batchIndex) => {
    setForm((prev) => {
      const updated = [...prev.productList];
      updated[productIndex].batches =
        updated[productIndex].batches.filter(
          (_, i) => i !== batchIndex
        );
      return { ...prev, productList: updated };
    });
  };

  /* ===========================
     SAVE (CREATE / UPDATE)
  =========================== */

  function transformWholesalePayload(formState) {
    const cleanedProducts = formState.productList.map(item => ({
      productId: item.productId,
      quantity: Number(item.quantity) || 0,
      unitMeasure: item.unitId,
      unit_price: Number(item.unit_price) || 0,
      batches: item.batches.map(batch => ({
        no_batch: batch.no_batch || "",
        quantity: Number(batch.quantity) || 0,
        expired_date: batch.expired_date,
        unitMeasure: item.unitId
      }))
    }));

    return {
      kodeWholesale: formState.kodeWholesale,
      distributor: formState.distributor, // This is now the _id
      activityDate: formState.activityDate,
      status: formState.status,
      otherFees: formState.otherFees,
      discount: formState.discount,
      paidAmount: formState.paidAmount,
      subtotal,
      grandTotal,
      notPaidAmount,
      productList: cleanedProducts
    };
  }

  const handleSave = async () => {
    try {
      // const payload = {
      //     ...form,
      //     subtotal,
      //     grandTotal,
      //     notPaidAmount,
      // };

      await client.put(
        `/updateWholesale?wholesaleId=${id}`,
        transformWholesalePayload(form),
        { headers: { Authorization: token } }
      );
      alert("Wholesale updated successfully!");

      navigate(-1);
    } catch (error) {
      console.error(error);
      alert("Failed to save wholesale!");
    }
  };

  const formatPrice = (value) =>
    Number(value || 0).toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
    });

  /* ===========================
     UI
  =========================== */

  return (
    <Box p={4}>
      <Box
        mb={4}
        display="flex"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Edit Wholesale Activity
          </Typography>
          <Typography color="text.secondary">
            Edit distribution record for pharmaceutical supplies.
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          <Button variant="outlined" onClick={() => navigate(-1)}>Cancel</Button>
        </Stack>
      </Box>

      <Stack spacing={4}>
        <Paper sx={{ p: 3 }}>
          <Grid container spacing={3}>
            <Grid item size={3}>
              <TextField
                fullWidth
                label="Kode Wholesale"
                value={form.kodeWholesale}
                onChange={handleChange("kodeWholesale")}
              />
            </Grid>

            <Grid item size={3}>
              <Autocomplete
                value={selectedDistributor}
                onChange={handleDistributorChange}
                options={distributorOptions}
                getOptionLabel={(option) => option?.name || ""}
                isOptionEqualToValue={(option, value) => option?._id === value?._id}
                loading={loadingDistributors}
                onInputChange={(event, newInputValue) => {
                  searchDistributors(newInputValue);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Distributor"
                    fullWidth
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingDistributors ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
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
                select
                fullWidth
                label="Status"
                value={form.status}
                onChange={handleChange("status")}
              >
                <MenuItem value="paid">Paid</MenuItem>
                <MenuItem value="unpaid">
                  Unpaid
                </MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </Paper>

        {/* Product List - Rest of the code remains the same */}
        {form.productList.map((item, index) => (
          <Paper key={index} sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Autocomplete
                value={item.selectedProduct || null}
                options={productOptions}
                isOptionEqualToValue={(option, value) =>
                  option._id === value._id
                }
                getOptionLabel={(option) => option?.name || ""}
                onInputChange={(e, value) => searchProducts(value)}
                onChange={(e, value) =>
                  handleProductChange(index, value)
                }
                renderInput={(params) => (
                  <TextField {...params} label="Product" />
                )}
              />

              <Grid container spacing={2}>
                <Grid item size={4}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Quantity"
                    value={item.quantity}
                    onChange={(e) => {
                      const value = e.target.value;
                      setForm((prev) => {
                        const updated = [
                          ...prev.productList,
                        ];
                        updated[index].unit_price = (updated[index].selectedProduct?.satuan.find(s => s.unit._id === item.unitId)?.buying_price * value) || (updated[index].selectedProduct?.buying_price * value) || 0;
                        updated[index].quantity =
                          value;
                        return {
                          ...prev,
                          productList: updated,
                        };
                      });
                    }}
                  />
                </Grid>

                <Grid item size={4}>
                  <TextField
                    select
                    fullWidth
                    label="Unit"
                    value={item.unitId || ""}
                    onChange={(e) =>
                      handleUnitChange(
                        index,
                        e.target.value
                      )
                    }
                  >
                    {item.unitOptions?.map((u) => (
                      <MenuItem
                        key={u.unitId}
                        value={u.unitId}
                      >
                        {u.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item size={4}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Price"
                    value={item.unit_price}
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
              </Grid>

              <Button
                startIcon={<AddIcon />}
                onClick={() =>
                  handleAddBatch(index)
                }
              >
                Add Batch
              </Button>

              {item.batches.map(
                (batch, batchIndex) => (
                  <Grid
                    container
                    spacing={2}
                    key={batchIndex}
                  >
                    <Grid item size={11}>
                      <TextField
                        fullWidth
                        label="No. Batch"
                        value={batch.no_batch}
                        onChange={(e) => {
                        const value = e.target.value;
                        setForm((prev) => {
                          const updated = [...prev.productList];
                          updated[index].batches[batchIndex].no_batch = value;
                          return { ...prev, productList: updated };
                        });
                      }}
                      />
                    </Grid>
                    <Grid item size={4}>
                      <TextField
                        fullWidth
                        type="number"
                        label="Batch Qty"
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

                    <Grid item size={4}>
                      <TextField
                        fullWidth
                        label="Unit"
                        value={batch.unitMeasure}
                        disabled
                      />
                    </Grid>

                    <Grid item size={3}>
                      <TextField
                        fullWidth
                        type="date"
                        label="Expired Date"
                        InputLabelProps={{
                          shrink: true,
                        }}
                        value={
                          batch.expired_date
                        }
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

                    <Grid item size={1}>
                      <IconButton
                        color="error"
                        onClick={() =>
                          handleRemoveBatch(
                            index,
                            batchIndex
                          )
                        }
                      >
                        <MinusIcon />
                      </IconButton>
                    </Grid>
                  </Grid>
                )
              )}

              <IconButton
                color="error"
                onClick={() =>
                  handleRemoveProduct(index)
                }
              >
                <DeleteIcon />
              </IconButton>
            </Stack>
          </Paper>
        ))}

        <Button
          startIcon={<AddIcon />}
          onClick={handleAddProduct}
        >
          Add Product
        </Button>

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