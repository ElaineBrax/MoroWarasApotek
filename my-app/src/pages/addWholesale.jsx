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
import { useNavigate, useLocation } from "react-router-dom";
import client from "../client";

// Storage keys
const STORAGE_KEYS = {
  WHOLESALE_FORM: 'wholesale_form_data',
  PRODUCT_INDEX: 'wholesale_editing_product_index',
};

export default function AddWholesalePage() {
  const location = useLocation();
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const [productOptions, setProductOptions] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [store, setStore] = useState("");

  const [distributorOptions, setDistributorOptions] = useState([]);
  const [loadingDistributors, setLoadingDistributors] = useState(false);

  const [selectedDistributor, setSelectedDistributor] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const [form, setForm] = useState(() => {
    const savedForm = localStorage.getItem(STORAGE_KEYS.WHOLESALE_FORM);
    if (savedForm) {
      console.log("Loading saved form from localStorage:", JSON.parse(savedForm));
      return JSON.parse(savedForm);
    }
    return {
      kodeWholesale: "",
      distributor: null,
      activityDate: new Date().toISOString().split("T")[0],
      status: "unpaid",
      otherFees: 0,
      discount: 0,
      paidAmount: 0,
      productList: [],
    };
  });

  const subtotal = form.productList.reduce((acc, item) => {
    const price = Number(item.unit_price) || 0;
    return acc + price;
  }, 0);

  const grandTotal = subtotal + Number(form.otherFees || 0) - Number(form.discount || 0);
  const notPaidAmount = grandTotal - Number(form.paidAmount || 0);

  useEffect(() => {
    if (isInitialized && form && Object.keys(form).length > 0) {
      localStorage.setItem(STORAGE_KEYS.WHOLESALE_FORM, JSON.stringify(form));
      console.log("Saved form to localStorage");
    }
  }, [form, isInitialized]);

  useEffect(() => {
    restoreDisplayData();
    fetchStore();

    const productIndex = localStorage.getItem(STORAGE_KEYS.PRODUCT_INDEX);
    const shouldRefresh = location.state?.productUpdated ||
      location.state?.updated ||
      localStorage.getItem('product_updated') === 'true';

    if (productIndex !== null && shouldRefresh && form.productList[parseInt(productIndex)]?.productId) {
      console.log("Refreshing product data for index:", productIndex);
      refreshProductData(parseInt(productIndex));

      localStorage.removeItem(STORAGE_KEYS.PRODUCT_INDEX);
      localStorage.removeItem('product_updated');
    }

    if (location.state?.productUpdated) {
      window.history.replaceState({}, document.title);
    }
  }, []);

  async function fetchStore() {
    try {
      const resApotek = await client.get(`/getApotekUser`, {
        headers: { Authorization: `${token}` },
      });
      setStore(resApotek.data.apotek);
    } catch (error) {
      console.error("Failed to fetch store:", error);
    }
  }

  const restoreDisplayData = async () => {
    const savedForm = localStorage.getItem(STORAGE_KEYS.WHOLESALE_FORM);
    if (!savedForm) {
      setIsInitialized(true);
      return;
    }

    const savedData = JSON.parse(savedForm);

    if (savedData.distributor && savedData.distributor._id) {
      setSelectedDistributor(savedData.distributor);
      setDistributorOptions([savedData.distributor]);
    }

    if (savedData.productList && savedData.productList.length > 0) {
      const updatedProductList = [...savedData.productList];

      for (let i = 0; i < updatedProductList.length; i++) {
        const product = updatedProductList[i];
        if (product.productId && !product.selectedProduct) {
          try {
            const response = await client.get(`/getProductById?id=${product.productId}`, {
              headers: { Authorization: `${token}` }
            });

            const productData = response.data.product;

            const unitOptions = [];
            if (productData?.smallest_unit) {
              unitOptions.push({
                unitId: productData.smallest_unit._id,
                name: productData.smallest_unit.name,
              });
            }
            if (productData?.satuan?.length > 0) {
              productData.satuan.forEach((s) => {
                if (s.unit && s.unit._id) {
                  unitOptions.push({
                    unitId: s.unit._id,
                    name: s.unit.name,
                  });
                }
              });
            }

            updatedProductList[i] = {
              ...product,
              selectedProduct: productData,
              productName: productData.name,
              unitOptions: unitOptions,
            };
          } catch (error) {
            console.error(`Failed to fetch product ${product.productId}:`, error);
          }
        }
      }

      setForm(prev => ({
        ...prev,
        productList: updatedProductList
      }));
    }

    setIsInitialized(true);
  };

  const refreshProductData = async (productIndex) => {
    const productId = form.productList[productIndex]?.productId;
    if (!productId) return;

    try {
      const response = await client.get(`/getProductById?id=${productId}`, {
        headers: { Authorization: `${token}` }
      });

      const updatedProduct = response.data.product;

      console.log("Fetched updated product data:", updatedProduct);

      setForm((prev) => {
        const updated = [...prev.productList];

        // Rebuild unit options for the product
        const unitOptions = [];
        if (updatedProduct?.smallest_unit) {
          unitOptions.push({
            unitId: updatedProduct.smallest_unit._id,
            name: updatedProduct.smallest_unit.name,
          });
        }
        if (updatedProduct?.satuan?.length > 0) {
          updatedProduct.satuan.forEach((s) => {
            if (s.unit && s.unit._id) {
              unitOptions.push({
                unitId: s.unit._id,
                name: s.unit.name,
              });
            }
          });
        }

        console.log("Unit options for refreshed product:", unitOptions);

        const existingProduct = updated[productIndex];
        const currentUnitId = existingProduct.unitId;
        const currentPrice = existingProduct.unit_price;
        const currentQuantity = existingProduct.quantity;
        const existingBatches = existingProduct.batches;

        // Check if the current unit still exists in the new unit options
        const unitStillExists = unitOptions.some(u => u.unitId === currentUnitId);

        // If the unit doesn't exist anymore, reset the unit selection
        const newUnitId = unitStillExists ? currentUnitId : "";
        const newUnitName = unitStillExists ? existingProduct.unitName : "";

        updated[productIndex] = {
          ...existingProduct,
          selectedProduct: updatedProduct,
          productId: updatedProduct._id,
          productName: updatedProduct.name,
          unitOptions: unitOptions, // This is the key fix - ensure unitOptions is set
          unitId: newUnitId,
          unitName: newUnitName,
          unit_price: currentPrice,
          quantity: currentQuantity,
          batches: existingBatches.map(batch => ({
            ...batch,
            unitMeasure: unitStillExists ? batch.unitMeasure : newUnitName
          }))
        };

        return { ...prev, productList: updated };
      });
    } catch (error) {
      console.error("Failed to refresh product data:", error);
    }
  };

  const fetchDistributors = async (searchText) => {
    if (!searchText) {
      setDistributorOptions([]);
      return;
    }

    try {
      setLoadingDistributors(true);
      const response = await client.get(`/getDistributorSearch?q=${searchText}`, {
        headers: { Authorization: `${token}` }
      });
      setDistributorOptions(response.data.distributors || []);
    } catch (err) {
      console.error("Failed to fetch distributors:", err);
    } finally {
      setLoadingDistributors(false);
    }
  };

  const searchDistributors = useMemo(
    () => debounce(async (searchText) => {
      await fetchDistributors(searchText);
    }, 500),
    []
  );

  useEffect(() => {
    return () => {
      searchDistributors.cancel();
    };
  }, [searchDistributors]);

  const searchProducts = useMemo(
    () =>
      debounce(async (searchText) => {
        if (!searchText) return;
        try {
          setLoadingProducts(true);
          const res = await client.get(`/getProductsSearch?q=${searchText}`);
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

  const handleChange = (field) => (e) => {
    setForm((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleDistributorChange = (event, newValue) => {
    setSelectedDistributor(newValue);
    setForm((prev) => ({
      ...prev,
      distributor: newValue,
    }));
  };

  const handleAddProduct = () => {
    setForm((prev) => ({
      ...prev,
      productList: [
        ...prev.productList,
        {
          selectedProduct: null,
          productId: "",
          productName: "",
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
      productList: prev.productList.filter((_, i) => i !== index),
    }));
  };

  const handleProductChange = (index, product) => {
    if (!product) return;

    const unitOptions = [];

    if (product?.smallest_unit) {
      unitOptions.push({
        unitId: product.smallest_unit._id,
        name: product.smallest_unit.name,
      });
    }

    if (product?.satuan?.length > 0) {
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
        productName: product.name,
        unitOptions,
        unitId: "",
        unitName: "",
        unit_price: 0,
        quantity: 1,
        batches: updated[index].batches.map((batch) => ({
          ...batch,
          unitMeasure: ""
        }))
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
        unitMeasure: updated[productIndex].unitName || "",
        expired_date: "",
      });
      return { ...prev, productList: updated };
    });
  };

  const handleRemoveBatch = (productIndex, batchIndex) => {
    setForm((prev) => {
      const updated = [...prev.productList];
      updated[productIndex].batches = updated[productIndex].batches.filter(
        (_, i) => i !== batchIndex
      );
      return { ...prev, productList: updated };
    });
  };

  async function GoToDetail(productId, index) {
    localStorage.setItem(STORAGE_KEYS.PRODUCT_INDEX, index.toString());
    localStorage.setItem(STORAGE_KEYS.WHOLESALE_FORM, JSON.stringify(form));
    navigate(`/Inventory/Detail/${productId}`);
  }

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
      distributor: formState.distributor?._id,
      activityDate: formState.activityDate,
      status: formState.status,
      otherFees: Number(formState.otherFees) || 0,
      discount: Number(formState.discount) || 0,
      paidAmount: Number(formState.paidAmount) || 0,
      subtotal,
      grandTotal,
      notPaidAmount,
      productList: cleanedProducts
    };
  }

  const handleSave = async () => {
    try {
      const payload = transformWholesalePayload(form);
      console.log("Saving payload:", payload);

      await client.post("/createWholesale", payload, {
        headers: { Authorization: token }
      });

      localStorage.removeItem(STORAGE_KEYS.WHOLESALE_FORM);
      localStorage.removeItem(STORAGE_KEYS.PRODUCT_INDEX);
      localStorage.removeItem('product_updated');

      alert("Wholesale activity created successfully!");
      navigate(-1);
    } catch (error) {
      console.error("Failed to save wholesale:", error);
      alert("Failed to save wholesale!");
    }
  };

  const formatPrice = (value) =>
    Number(value || 0).toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
    });

  const cancel = () => {
    localStorage.removeItem(STORAGE_KEYS.WHOLESALE_FORM);
    localStorage.removeItem(STORAGE_KEYS.PRODUCT_INDEX);
    localStorage.removeItem('product_updated');
    navigate(-1);
  };

  return (
    <Box p={4}>
      <Box mb={4} display="flex" justifyContent="space-between" flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Add Wholesale Activity
          </Typography>
          <Typography color="text.secondary">
            Create a new distribution record for pharmaceutical supplies.
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          <Button variant="outlined" onClick={cancel}>Cancel</Button>
        </Stack>
      </Box>

      <Stack spacing={4}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={3} fontWeight={600}>
            General Information
          </Typography>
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
                <MenuItem value="unpaid">Unpaid</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </Paper>

        {form.productList.map((item, index) => (
          <Paper key={index} sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Autocomplete
                value={item.selectedProduct}
                options={productOptions}
                isOptionEqualToValue={(option, value) => option?._id === value?._id}
                getOptionLabel={(option) => option?.name || ""}
                onInputChange={(e, value) => searchProducts(value)}
                onChange={(e, value) => handleProductChange(index, value)}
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
                        const updated = [...prev.productList];
                        updated[index].quantity = value;
                        updated[index].unit_price = (updated[index].selectedProduct?.satuan.find(s => s.unit._id === item.unitId)?.buying_price * value) || (updated[index].selectedProduct?.buying_price * value) || 0;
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
                    value={item.unitId || ""}
                    onChange={(e) => handleUnitChange(index, e.target.value)}
                  >
                    {item.unitOptions?.map((u) => (
                      <MenuItem key={u.unitId} value={u.unitId}>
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

              <Grid item size={2}>
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={() => GoToDetail(item.productId, index)}
                  disabled={!item.productId}
                >
                  Edit Product
                </Button>
              </Grid>

              <Button startIcon={<AddIcon />} onClick={() => handleAddBatch(index)}>
                Add Batch
              </Button>

              {item.batches.map((batch, batchIndex) => (
                <Grid container spacing={2} key={batchIndex}>
                  <Grid item size={3}>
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
                  <Grid item size={3}>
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

                  <Grid item size={3}>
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

                  <Grid item size={1}>
                    <IconButton color="error" onClick={() => handleRemoveBatch(index, batchIndex)}>
                      <MinusIcon />
                    </IconButton>
                  </Grid>
                </Grid>
              ))}

              <IconButton color="error" onClick={() => handleRemoveProduct(index)}>
                <DeleteIcon />
              </IconButton>
            </Stack>
          </Paper>
        ))}

        <Button startIcon={<AddIcon />} onClick={handleAddProduct}>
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
                  <Typography color="text.secondary">Other Fees</Typography>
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
                  <Typography color="text.secondary">Discount</Typography>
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
                  <Typography color="text.secondary">Paid Amount</Typography>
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

        <Box display="flex" justifyContent="flex-end" gap={2}>
          <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave}>
            Add Wholesale
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}