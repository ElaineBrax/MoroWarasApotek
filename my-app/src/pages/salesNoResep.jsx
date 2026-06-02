import React, { useEffect, useState } from "react";
import {
  Box,
  Grid,
  Paper,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Chip,
} from "@mui/material";
import {
  Search,
  AddShoppingCart,
  Add,
  Remove,
  Close,
  Print,
  Save,
  Money,
} from "@mui/icons-material";
import client from "../client";

export default function PosTerminal() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem("token");
    const [countProduct, setCountProduct] = useState(0);
    const [cart, setCart] = useState([]);
    const [tuslah, setTuslah] = useState(0);
    const [paymentAmount, setPaymentAmount] = useState(0);
    const [customerName, setCustomerName] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("pending");
    const [pendingOrders, setPendingOrders] = useState([]);
    
    // Dialog states
    const [openPaymentDialog, setOpenPaymentDialog] = useState(false);
    const [openPendingOrdersDialog, setOpenPendingOrdersDialog] = useState(false);
    const [processingPayment, setProcessingPayment] = useState(false);
    const [paymentError, setPaymentError] = useState("");
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [changeAmount, setChangeAmount] = useState(0);
    const [transactionData, setTransactionData] = useState(null);

    // pagination
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    // controls
    const [search, setSearch] = useState("");
    const [store, setStore] = useState(null);
    const [storeData, setStoreData] = useState(null);
    const [userData, setUserData] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
    
        fetchApotekUser();
        fetchUserData();
    
        return () => {
          cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (store) {
            fetchProducts(0, rowsPerPage, search);
        }
    }, [store, search]);

    useEffect(() => {
        if (store) {
            fetchPendingOrders();
        }
    }, [store]);

    const fetchProducts = async (start, limit, search) => {
        console.log("Fetching products with params:", store );
        try {
            const resProduct = await client.get(
                `/getProductsNonLimited?start=${start}&limit=${limit}&search=${search}&apotekId=${store._id}`,
                {
                    headers: {
                        Authorization: `${token}`,
                    }
                }
            );
            console.log(resProduct.data.products);
        
            setCountProduct(resProduct.data.count);
            setProducts(resProduct.data.products);
        } catch (error) {
            console.error("Failed to fetch products:", error);
            alert("Failed to fetch products!");
        } finally {
            setLoading(false);
        }
    };

    const fetchApotekUser = async () => {
        try {
            const resApotek = await client.get(`/getApotekUser`, {
                headers: { Authorization: `${token}` },
            });
            // resApotek.data.apotek contains the apotek ID string
            setStore(resApotek.data.apotek);
            
            // Fetch apotek details if needed
            if (resApotek.data.apotek) {
                console.log("test")
                fetchApotekDetails(resApotek.data.apotek._id);
            }
        } catch (error) {
            console.error("Failed to fetch apotek:", error);
            alert("Failed to fetch apotek!");
        }
    };

    const fetchApotekDetails = async (apotekId) => {
        try {
            const res = await client.get(`/getApotekById?id=${apotekId}`, {
                headers: { Authorization: `${token}` },
            });
            setStoreData(res.data.apotek);
            console.log("Apotek details:", res.data.apotek);
        } catch (error) {
            console.error("Failed to fetch apotek details:", error);
        }
    };

    const fetchUserData = async () => {
        try {
            // Assuming you have an endpoint to get current user data
            const res = await client.get(`/getCurrentUser`, {
                headers: { Authorization: `${token}` },
            });
            setUserData(res.data);
        } catch (error) {
            console.error("Failed to fetch user data:", error);
        }
    };

    const fetchPendingOrders = async () => {
        try {
            const response = await client.get(`/getPendingOrders`, {
                params: { apotek: store._id },
                headers: { Authorization: `${token}` },
            });
            setPendingOrders(response.data.orders || []);
        } catch (error) {
            console.error("Failed to fetch pending orders:", error);
        }
    };

    function addToCart(productId) {
        // Check if product already exists in cart
        const existingItemIndex = cart.findIndex(item => item.productId === productId);
        
        if (existingItemIndex >= 0) {
            // If product exists, increase quantity
            updateQuantity(productId, cart[existingItemIndex].quantity + 1);
        } else {
            // If product doesn't exist, add new item
            const product = products.find((a) => a._id === productId);
            
            // Get smallest unit info
            const smallest_unit = product.smallest_unit;
            
            // Build unit options array
            const unitOptions = [];
            
            // Add smallest unit
            unitOptions.push({
                _id: smallest_unit._id,
                name: smallest_unit.name,
                unit_selling_price: product.selling_price,
                conversion: 1 // Base conversion
            });
            
            // Add other units from satuan array
            if (product.satuan && product.satuan.length > 0) {
                product.satuan.forEach(unit => {
                    unitOptions.push({
                        _id: unit.unit._id,
                        name: unit.unit.name,
                        unit_selling_price: unit.selling_price,
                        conversion: unit.conversion
                    });
                });
            }

            const newProductCart = {
                productId: product._id,
                productName: product.name,
                quantity: 1,
                unitOptions: unitOptions,
                unitChosen: smallest_unit._id,
                unitName: smallest_unit.name,
                price: product.selling_price,
                total_price: product.selling_price,
            };

            setCart([
                ...cart,
                newProductCart
            ]);
        }
    }

    function updateQuantity(productId, newQuantity) {
        if (newQuantity <= 0) {
            // Remove item if quantity is 0 or negative
            removeFromCart(productId);
            return;
        }

        const updatedCart = cart.map(item => {
            if (item.productId === productId) {
                const selectedUnit = item.unitOptions.find(u => u._id === item.unitChosen);
                return {
                    ...item,
                    quantity: newQuantity,
                    total_price: Number(selectedUnit.unit_selling_price) * newQuantity
                };
            }
            return item;
        });
        setCart(updatedCart);
    }

    function removeFromCart(productId) {
        const updatedCart = cart.filter(item => item.productId !== productId);
        setCart(updatedCart);
    }

    function changeUnit(productId, unitId) {
        const updatedCart = cart.map(item => {
            if (item.productId === productId) {
                const selectedUnit = item.unitOptions.find(u => u._id === unitId);
                return {
                    ...item,
                    unitChosen: unitId,
                    unitName: selectedUnit.name,
                    quantity: 1,
                    price: selectedUnit.unit_selling_price,
                    total_price: selectedUnit.unit_selling_price
                };
            }
            return item;
        });
        setCart(updatedCart);
    }

    // Add this function to refresh products
const refreshProducts = async () => {
  try {
    const resProduct = await client.get(
      `/getProductsNonLimited?start=${page}&limit=${rowsPerPage}&search=${search}&apotekId=${store._id}`,
      {
        headers: {
          Authorization: `${token}`,
          menuname: "Inventory"
        }
      }
    );
    setProducts(resProduct.data.products);
  } catch (error) {
    console.error("Failed to refresh products:", error);
  }
};

    // Calculate cart totals
    const calculateSubtotal = () => {
        return cart.reduce((sum, item) => sum + item.total_price, 0);
    };

    const calculateTotal = () => {
        return calculateSubtotal() + Number(tuslah);
    };

    const formatRupiah = (value) => `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;

    const subtotal = calculateSubtotal();
    const total = calculateTotal();

    // Get payment status color
    const getStatusColor = (status) => {
        switch(status) {
            case 'pending': return 'warning';
            case 'paid_not_picked': return 'info';
            case 'completed': return 'success';
            case 'cancelled': return 'error';
            default: return 'default';
        }
    };

    // Get payment status label
    const getStatusLabel = (status) => {
        switch(status) {
            case 'pending': return 'Pending (Not Paid)';
            case 'paid_not_picked': return 'Paid - Not Picked Up';
            case 'completed': return 'Completed';
            case 'cancelled': return 'Cancelled';
            default: return status;
        }
    };

    // Print receipt function - SINGLE RELIABLE METHOD using iframe
const printReceipt = (transaction) => {
    try {
        // Try using WebUSB or direct printing if available
        if (window.printDirect) {
            // For Electron or custom browsers with printDirect API
            printDirect(transaction);
            return;
        }

        // Create an invisible iframe
        const iframe = document.createElement('iframe');
        iframe.style.position = 'absolute';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = 'none';
        iframe.style.visibility = 'hidden';
        
        document.body.appendChild(iframe);
        
        // Generate receipt HTML
        const receiptContent = generateReceiptHTML(transaction);
        
        // Write to iframe
        const iframeDoc = iframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(receiptContent);
        iframeDoc.close();
        
        // Focus and print with silent mode if possible
        iframe.contentWindow.focus();
        
        // Try different print methods
        setTimeout(() => {
            try {
                if (iframe.contentWindow.chrome && iframe.contentWindow.chrome.print) {
                    iframe.contentWindow.chrome.print();
                }
                
            } catch (printError) {
                console.error('Print failed:', printError);
                
                // Fallback to silent printing if available
                if (window.thermalPrinter) {
                    thermalPrinter.print(receiptContent);
                } else {
                    // Show simplified dialog with instructions
                    showSimplePrintDialog(receiptContent);
                }
            } finally {
                // Remove iframe after printing
                setTimeout(() => {
                    if (iframe.parentNode) {
                        document.body.removeChild(iframe);
                    }
                }, 1000);
            }
        }, 250);
        
    } catch (error) {
        console.error('Error printing receipt:', error);
        showSimplePrintDialog(generateReceiptHTML(transaction));
    }
};

// Simplified print dialog that bypasses browser print UI
const showSimplePrintDialog = (receiptContent) => {
    // Create a modal with print instructions
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 9999;
    `;
    
    const dialog = document.createElement('div');
    dialog.style.cssText = `
        background: white;
        padding: 20px;
        border-radius: 8px;
        max-width: 400px;
        text-align: center;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    `;
    
    dialog.innerHTML = `
        <h3 style="margin-top:0;">Print Receipt</h3>
        <p>Click the button below to print. The receipt will open in a new window.</p>
        <p style="font-size:12px; color:#666;">
            Note: The browser's print dialog may show "P..." or other information.<br>
            This is normal and won't appear on the actual receipt.
        </p>
        <div style="display: flex; gap: 10px; justify-content: center; margin-top: 20px;">
            <button onclick="window.open().document.write(\`${receiptContent.replace(/`/g, '\\`')}\`).print(); this.closest('.print-modal').remove();" 
                    style="padding: 10px 20px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">
                Print Receipt
            </button>
            <button onclick="this.closest('.print-modal').remove()" 
                    style="padding: 10px 20px; background: #f44336; color: white; border: none; border-radius: 4px; cursor: pointer;">
                Cancel
            </button>
        </div>
    `;
    
    modal.className = 'print-modal';
    modal.appendChild(dialog);
    document.body.appendChild(modal);
};

// For Electron or custom applications
const printDirect = (transaction) => {
    const receiptContent = generateReceiptHTML(transaction);
    
    // If using Electron
    if (window.require) {
        try {
            const { ipcRenderer } = window.require('electron');
            ipcRenderer.send('print-receipt', receiptContent);
        } catch (e) {
            console.error('Electron print failed:', e);
            showSimplePrintDialog(receiptContent);
        }
    }
    // If using TSPL/TSPL2 printer commands
    else if (window.usbPrinter) {
        window.usbPrinter.print(receiptContent);
    }
    else {
        showSimplePrintDialog(receiptContent);
    }
};

const generateReceiptHTML = (transaction) => {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Payment Receipt</title>
            <style>
                @page {
                    size: 58mm auto;
                    margin: 0;
                    padding: 0;
                }
                
                body {
                    font-family: system-ui;
                    width: 56mm;
                    margin: auto;
                    padding: 2mm 1mm 2mm 1mm;
                    box-sizing: border-box;
                    font-size: 9pt;
                    line-height: 1.3;
                    background: white;
                    overflow-x: hidden;
                }
                
                /* Ensure all content stays within bounds */
                * {
                    max-width: 100%;
                    box-sizing: border-box;
                    word-wrap: break-word;
                }
                
                @media print {
                    @page {
                        margin: 0 !important;
                        padding: 0 !important;
                        border: 0 !important;
                        size: 58mm auto !important;
                    }
                    
                    html, body {
                        margin: 0 !important;
                        padding: 2mm 1mm 2mm 1mm !important; /* Match body padding */
                        border: 0 !important;
                        width: 58mm !important;
                        min-width: 56mm !important;
                        max-width: 56mm !important;
                    }
                    
                    * {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    
                    body::before,
                    body::after,
                    html::before,
                    html::after {
                        display: none !important;
                        content: none !important;
                    }
                }
                
                /* Center all text by default */
                .header, .license-info, .footer {
                    text-align: center;
                    width: 100%;
                }
                
                /* Left align for transaction details */
                .transaction-info, .items, .summary {
                    text-align: left;
                    width: 100%;
                }
                
                .store-name {
                    font-size: 12pt;
                    font-weight: bold;
                    margin: 0 0 1mm 0;
                    text-align: center;
                    word-wrap: break-word;
                }
                
                .store-address {
                    font-size: 9pt;
                    margin: 0.5mm 0;
                    text-align: center;
                    word-wrap: break-word;
                    color: #000;
                }
                
                .license-info {
                    margin-bottom: 2mm;
                    border-bottom: 1px dashed #000;
                    padding-bottom: 1mm;
                    font-size: 8pt;
                    color: #000;
                }
                
                .license-info p {
                    margin: 0.5mm 0;
                }
                
                .transaction-info {
                    margin-bottom: 2mm;
                    font-size: 8pt;
                }
                
                .transaction-info p {
                    margin: 0.5mm 0;
                    display: flex;
                    justify-content: space-between;
                    width: 100%;
                }
                
                .transaction-info span.label {
                    font-weight: bold;
                    flex-shrink: 0;
                    margin-right: 2mm;
                }
                
                .transaction-info span:last-child {
                    text-align: right;
                    flex: 1;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                
                .status {
                    font-weight: bold;
                    color: ${transaction.paymentStatus === 'completed' ? '#2e7d32' : transaction.paymentStatus === 'paid_not_picked' ? '#0288d1' : '#ed6c02'};
                    text-transform: uppercase;
                }
                
                .items {
                    margin-bottom: 2mm;
                }
                
                .item {
                    margin-bottom: 1.5mm;
                    border-bottom: 1px dotted #ccc;
                    padding: 0.5mm 0;
                }
                
                .item-header {
                    display: flex;
                    justify-content: space-between;
                    font-size: 9pt;
                    width: 100%;
                    gap: 2mm; /* Add gap between product name and price */
                }
                
                .item-header span:first-child {
                    flex: 1;
                    word-wrap: break-word;
                    white-space: normal; /* Allow text to wrap */
                    overflow: visible;
                    text-overflow: clip;
                    line-height: 1.4;
                }
                
                .item-header span:last-child {
                    flex-shrink: 0;
                    white-space: nowrap; /* Keep price on one line */
                    text-align: right;
                }
                
                .item-details {
                    display: flex;
                    justify-content: space-between;
                    font-size: 7pt;
                    color: #000;
                    margin-top: 0.5mm;
                    width: 100%;
                }
                
                .item-details span:first-child {
                    word-wrap: break-word;
                    white-space: normal;
                    flex: 1;
                }
                
                .summary {
                    border-top: 1px dashed #000;
                    border-bottom: 1px dashed #000;
                    padding: 1mm 0;
                    margin-bottom: 2mm;
                }
                
                .summary-row {
                    display: flex;
                    justify-content: space-between;
                    font-size: 9pt;
                    margin-bottom: 0.5mm;
                    width: 100%;
                    color: #000;
                }
                
                .summary-row span:first-child {
                    flex-shrink: 0;
                    margin-right: 2mm;
                }
                
                .summary-row span:last-child {
                    text-align: right;
                }
                
                .total-row {
                    font-weight: bold;
                    font-size: 9pt;
                    margin-top: 0.5mm;
                    padding-top: 0.5mm;
                    border-top: 1px dashed #000;
                }
                
                .footer {
                    text-align: center;
                    font-size: 9pt;
                    margin-top: 2mm;
                }
                
                .thank-you {
                    font-size: 10pt;
                    font-weight: bold;
                    margin: 1mm 0 0.5mm 0;
                }
                
                .small-text {
                    font-size: 7pt;
                }
                
                hr {
                    margin: 1mm auto;
                    border: none;
                    border-top: 1px dashed #000;
                    width: 95%; /* Slightly wider */
                }
                
                hr.centered {
                    width: 80%;
                    margin-left: auto;
                    margin-right: auto;
                }
                
                .no-wrap {
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    max-width: 32mm;
                    display: inline-block;
                }
                
                .transaction-info p,
                .item-header,
                .summary-row {
                    width: 100%;
                    box-sizing: border-box;
                }
                
                /* Shift content slightly to the left */
                .receipt-content {
                    width: 100%;
                    position: relative;
                    left: -2mm; /* Shift left by 1mm */
                }

                /* Handle long product names with wrapping */
                .product-name {
                    word-wrap: break-word;
                    white-space: normal;
                }
            </style>
        </head>
        <body>
            <div class="receipt-content">
                <div class="header">
                    <div class="store-name">${storeData?.name || 'Apotek'}</div>
                    <div class="store-address">${storeData?.address || ''}</div>
                    <div class="store-address">Telp: ${storeData?.phone || ''}</div>
                </div>

                <hr class="centered">

                <div class="license-info">
                    <div><strong>${storeData?.SIPA || ''}</strong></div>
                    <div>${storeData?.izin_apotek || ''}</div>
                </div>

                <div class="transaction-info">
                    <p>
                        <span class="label">No. Trans:</span>
                        <span class="no-wrap">${transaction?.transactionNumber || 'TRX-' + Date.now()}</span>
                    </p>
                    <p>
                        <span class="label">Tanggal:</span>
                        <span>${new Date().toLocaleString('id-ID')}</span>
                    </p>
                    <p>
                        <span class="label">Kasir:</span>
                        <span>${userData?.name || 'Admin'}</span>
                    </p>
                    <p>
                        <span class="label">Customer:</span>
                        <span>${transaction?.customerName || customerName || 'Guest'}</span>
                    </p>
                    <p>
                        <span class="label">Status:</span>
                        <span class="status">${getStatusLabel(transaction.paymentStatus)}</span>
                    </p>
                </div>

                <hr class="centered">

                <div class="items">
                    ${transaction.items.map(item => `
                        <div class="item">
                            <div class="item-header">
                                <span class="product-name">${item.productName}</span>
                                <span>${formatRupiah(item.total_price)}</span>
                            </div>
                            <div class="item-details">
                                <span>${item.quantity} x ${formatRupiah(item.price)} (${item.unitName})</span>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="summary">
                    <div class="summary-row">
                        <span>Subtotal:</span>
                        <span>${formatRupiah(Number(transaction.subtotal))}</span>
                    </div>
                    <div class="summary-row">
                        <span>Tuslah:</span>
                        <span>${formatRupiah(Number(transaction.tuslah))}</span>
                    </div>
                    <div class="summary-row total-row">
                        <span>Total:</span>
                        <span>${formatRupiah(Number(transaction.total))}</span>
                    </div>
                    <div class="summary-row">
                        <span>Tunai:</span>
                        <span>${formatRupiah(Number(transaction.paymentAmount))}</span>
                    </div>
                    <div class="summary-row">
                        <span>Kembali:</span>
                        <span>${formatRupiah(Number(transaction.changeAmount))}</span>
                    </div>
                </div>

                <div class="footer">
                    <div class="thank-you">Terima Kasih</div>
                    <div>Semoga Lekas Sembuh</div>
                    <div class="small-text">Barang yang sudah dibeli</div>
                    <div class="small-text">tidak dapat dikembalikan</div>
                </div>

                <hr class="centered">
            </div>

            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                        setTimeout(function() {
                            window.close();
                        }, 500);
                    }, 300);
                };
            </script>
        </body>
        </html>
    `;
};



    // Handle pending payment (not paid)
    // Handle pending payment (not paid)
    const handlePendingPayment = async () => {
        // Validate cart is not empty
        if (cart.length === 0) {
            setPaymentError("Cart is empty. Please add items to cart.");
            return;
        }

        // Validate customer name for pending orders
        if (!customerName) {
            setPaymentError("Customer name is required for pending orders.");
            return;
        }

        setProcessingPayment(true);
        setPaymentError("");

        try {  // ← ADD THIS MISSING TRY BLOCK
            // Prepare the payload with status based on payment amount
            let payload = {}
            if(total > Number(paymentAmount)){
                payload = {
                    transactionNumber: `PEND-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                    apotek: store,
                    items: cart.map(item => ({
                        productId: item.productId,
                        productName: item.productName,
                        quantity: item.quantity,
                        unitId: item.unitChosen,
                        unitName: item.unitName,
                        price: item.price,
                        total_price: item.total_price
                    })),
                    subtotal: subtotal,
                    tuslah: Number(tuslah),
                    total: total,
                    paymentAmount: Number(paymentAmount),
                    changeAmount: Number(paymentAmount) - total,
                    customerName: customerName,
                    paymentStatus: "pending",
                    transactionDate: new Date().toISOString(),
                };
            }
            else{
                payload = {
                    transactionNumber: `PEND-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                    apotek: store,
                    items: cart.map(item => ({
                        productId: item.productId,
                        productName: item.productName,
                        quantity: item.quantity,
                        unitId: item.unitChosen,
                        unitName: item.unitName,
                        price: item.price,
                        total_price: item.total_price
                    })),
                    subtotal: subtotal,
                    tuslah: Number(tuslah),
                    total: total,
                    paymentAmount: Number(paymentAmount),
                    changeAmount: Number(paymentAmount) - total,
                    customerName: customerName,
                    paymentStatus: "paid_not_picked", // If fully paid, mark as paid_not_picked
                    transactionDate: new Date().toISOString(),
                };
            }
            
            console.log("Pending payment payload:", payload);

            // Send to backend - using TransactionNoResep model
            const response = await client.post("/transaction/create", payload, {
                headers: { 
                    Authorization: `${token}`,
                    "Content-Type": "application/json"
                }
            });

            console.log("Pending payment response:", response.data);
            
            // Handle successful pending payment
            setPaymentSuccess(true);
            setPaymentStatus(payload.paymentStatus);
            setTransactionData(payload);
            
            // Reset cart and form after successful pending payment
            setTimeout(() => {
                // Clear cart and reset form
                setCart([]);
                setTuslah(0);
                setPaymentAmount(0);
                setCustomerName("");
                setOpenPaymentDialog(false);
                setPaymentSuccess(false);
                setTransactionData(null);
                
                // Refresh pending orders list
                fetchPendingOrders();
                
                // Show success message
                alert(payload.paymentStatus === 'paid_not_picked' 
                    ? "Payment received! Order is ready for pickup." 
                    : "Order saved as pending. Customer can pay later.");
            }, 2000);

            refreshProducts(); // Refresh products to update stock after pending order creation
        } catch (error) {  // ← CATCH BLOCK WITH ERROR PARAMETER
            console.error("Failed to save pending payment:", error);
            setPaymentError(
                error.response?.data?.message || 
                "Failed to save pending payment. Please try again."
            );
        } finally {  // ← FINALLY BLOCK TO ALWAYS RESET PROCESSING STATE
            setProcessingPayment(false);
        }
    };

    // Process payment function (immediate payment and pickup)
    const processPaymentwithPrint = async () => {
        // Validate cart is not empty
        if (cart.length === 0) {
            setPaymentError("Cart is empty. Please add items to cart.");
            return;
        }

        // Validate payment amount
        if (Number(paymentAmount) < total) {
            setPaymentError("Payment amount is less than total amount.");
            return;
        }

        setProcessingPayment(true);
        setPaymentError("");

        try {
            // Prepare the payload with status "completed" - customer pays AND gets items
            const payload = {
                transactionNumber: `TRX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                apotek: store,
                items: cart.map(item => ({
                    productId: item.productId,
                    productName: item.productName,
                    quantity: item.quantity,
                    unitId: item.unitChosen,
                    unitName: item.unitName,
                    price: item.price,
                    total_price: item.total_price
                })),
                subtotal: subtotal,
                tuslah: Number(tuslah),
                total: total,
                paymentAmount: Number(paymentAmount),
                changeAmount: Number(paymentAmount) - total,
                customerName: customerName || "Guest",
                paymentStatus: "completed", // COMPLETED - both paid and picked up
                transactionDate: new Date().toISOString(),
            };

            console.log("Payment payload:", payload);

            // Send to backend
            const response = await client.post("/transaction/create", payload, {
                headers: { 
                    "Content-Type": "application/json"
                }
            });

            console.log("Payment response:", response.data);
            
            // Handle successful payment
            setPaymentSuccess(true);
            setChangeAmount(payload.changeAmount);
            
            // Print receipt for completed transaction
            printReceipt({...payload});
            
            // Reset cart and form after successful payment
            setTimeout(() => {
                setCart([]);
                setTuslah(0);
                setPaymentAmount(0);
                setCustomerName("");
                setOpenPaymentDialog(false);
                setPaymentSuccess(false);
                
                alert("Payment successful! Transaction completed.");
            }, 2000);

            refreshProducts(); // Refresh products to update stock after payment
        } catch (error) {
            console.error("Payment failed:", error);
            setPaymentError(
                error.response?.data?.message || 
                "Failed to process payment. Please try again."
            );
        } finally {
            setProcessingPayment(false);
        }
    };

    const processPaymentwithoutPrint = async () => {
        // Validate cart is not empty
        if (cart.length === 0) {
            setPaymentError("Cart is empty. Please add items to cart.");
            return;
        }

        // Validate payment amount
        if (Number(paymentAmount) < total) {
            setPaymentError("Payment amount is less than total amount.");
            return;
        }

        setProcessingPayment(true);
        setPaymentError("");

        try {
            // Prepare the payload with status "completed" - customer pays AND gets items
            const payload = {
                transactionNumber: `TRX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                apotek: store,
                items: cart.map(item => ({
                    productId: item.productId,
                    productName: item.productName,
                    quantity: item.quantity,
                    unitId: item.unitChosen,
                    unitName: item.unitName,
                    price: item.price,
                    total_price: item.total_price
                })),
                subtotal: subtotal,
                tuslah: Number(tuslah),
                total: total,
                paymentAmount: Number(paymentAmount),
                changeAmount: Number(paymentAmount) - total,
                customerName: customerName || "Guest",
                paymentStatus: "completed", // COMPLETED - both paid and picked up
                transactionDate: new Date().toISOString(),
            };

            console.log("Payment payload:", payload);

            // Send to backend
            const response = await client.post("/transaction/create", payload, {
                headers: { 
                    "Content-Type": "application/json"
                }
            });

            console.log("Payment response:", response.data);
            
            // Handle successful payment
            setPaymentSuccess(true);
            setChangeAmount(payload.changeAmount);
            
            // Reset cart and form after successful payment
            setTimeout(() => {
                setCart([]);
                setTuslah(0);
                setPaymentAmount(0);
                setCustomerName("");
                setOpenPaymentDialog(false);
                setPaymentSuccess(false);
                
                alert("Payment successful! Transaction completed.");
            }, 2000);

            refreshProducts(); // Refresh products to update stock after payment
        } catch (error) {
            console.error("Payment failed:", error);
            setPaymentError(
                error.response?.data?.message || 
                "Failed to process payment. Please try again."
            );
        } finally {
            setProcessingPayment(false);
        }
    };

    // Update order status
    const updateOrderStatus = async (orderId, newStatus, amount = null) => {
        try {
            let payload = {};
            
            if (newStatus === 'completed') {
                payload = { action: 'markAsCompleted', amount };
            }
            else if (newStatus === 'cancelled') {
                payload = { action: 'cancel', reason: 'Cancelled by cashier' };
            }
            
            const response = await client.patch(`/transaction/${orderId}`, payload, {
                headers: { Authorization: `${token}` }
            });

            const transactionData = response.data.transaction;
            console.log('Transaction data:', transactionData);

            const payloadPrint = {
                transactionNumber: transactionData.transactionNumber,
                apotek: transactionData.apotek,
                items: transactionData.items.map(item => ({
                    productId: item.productId,
                    productName: item.productName,
                    quantity: item.quantity,
                    unitId: item.unitChosen,
                    unitName: item.unitName,
                    price: item.price,
                    total_price: item.total_price
                })),
                subtotal: transactionData.subtotal,
                tuslah: Number(transactionData.tuslah),
                total: Number(transactionData.total),
                paymentAmount: Number(transactionData.paymentAmount),
                changeAmount: Number(transactionData.paymentAmount) - Number(transactionData.total),
                customerName: transactionData.customerName || "Guest",
                paymentStatus: transactionData.paymentStatus, // COMPLETED - both paid and picked up
                transactionDate: transactionData.transactionDate,
            };
            
            if (newStatus === 'completed') {
                printReceipt({...payloadPrint});
            }
            
            fetchPendingOrders();
            alert(`Order status updated to ${getStatusLabel(newStatus)}`);
        } catch (error) {
            console.error("Failed to update order:", error);
            alert(error.response?.data?.message || "Failed to update order status");
        }
    };

    const updateOrderStatuswithoutPrint = async (orderId, newStatus, amount = null) => {
        try {
            let payload = {};
            
            if (newStatus === 'completed') {
                payload = { action: 'markAsCompleted', amount };
            }
            else if (newStatus === 'cancelled') {
                payload = { action: 'cancel', reason: 'Cancelled by cashier' };
            }
            
            const response = await client.patch(`/transaction/${orderId}`, payload, {
                headers: { Authorization: `${token}` }
            });

            const transactionData = response.data.transaction;
            console.log('Transaction data:', transactionData);

            const payloadPrint = {
                transactionNumber: transactionData.transactionNumber,
                apotek: transactionData.apotek,
                items: transactionData.items.map(item => ({
                    productId: item.productId,
                    productName: item.productName,
                    quantity: item.quantity,
                    unitId: item.unitChosen,
                    unitName: item.unitName,
                    price: item.price,
                    total_price: item.total_price
                })),
                subtotal: transactionData.subtotal,
                tuslah: Number(transactionData.tuslah),
                total: Number(transactionData.total),
                paymentAmount: Number(transactionData.paymentAmount),
                changeAmount: Number(transactionData.paymentAmount) - Number(transactionData.total),
                customerName: transactionData.customerName || "Guest",
                paymentStatus: transactionData.paymentStatus, // COMPLETED - both paid and picked up
                transactionDate: transactionData.transactionDate,
            };
            
            fetchPendingOrders();
            alert(`Order status updated to ${getStatusLabel(newStatus)}`);
        } catch (error) {
            console.error("Failed to update order:", error);
            alert(error.response?.data?.message || "Failed to update order status");
        }
    };

    // Handle opening payment dialog
    const handleOpenPaymentDialog = () => {
        if (cart.length === 0) {
            alert("Please add items to cart first.");
            return;
        }
        setPaymentError("");
        setPaymentSuccess(false);
        setOpenPaymentDialog(true);
    };

    // Handle closing payment dialog
    const handleClosePaymentDialog = () => {
        if (!processingPayment) {
            setOpenPaymentDialog(false);
            setPaymentError("");
            setPaymentSuccess(false);
            setPaymentAmount(0);
        }
    };

    // Handle open pending orders
    const handleOpenPendingOrders = () => {
        fetchPendingOrders();
        setOpenPendingOrdersDialog(true);
    };

    return (
        <Box
            component="main"
            sx={{
                display: "flex",
                height: "100%",
                p: 3,
                bgcolor: "background.default",
            }}
        >
            <Box
                sx={{
                    flex: 1,
                    bgcolor: "#f6f8f6",
                    height: "100%"
                }}
            >
                <Grid container sx={{ height: '100%' }} spacing={3}>
                    {/* LEFT - PRODUCT LIST */}
                    <Grid item sx={{ height: '100%' }} size={8}>
                        <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                            <Box display="flex" justifyContent="space-between" mb={3}>
                                <Typography variant="h5" fontWeight={700}>
                                    Product Catalog
                                </Typography>
                                <Box display="flex" gap={2}>
                                    <Button
                                        variant="outlined"
                                        color="warning"
                                        onClick={handleOpenPendingOrders}
                                        startIcon={<Save />}
                                    >
                                        Pending Orders ({pendingOrders.length})
                                    </Button>
                                    <TextField
                                        size="small"
                                        placeholder="Search medicines..."
                                        sx={{ width: 300 }}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <Search />
                                                </InputAdornment>
                                            ),
                                        }}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </Box>
                            </Box>

                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell align="center"><b>Product Name</b></TableCell>
                                        <TableCell align="center"><b>SKU</b></TableCell>
                                        <TableCell align="center"><b>Stock</b></TableCell>
                                        <TableCell align="center"><b>price</b></TableCell>
                                        <TableCell align="center"><b>Action</b></TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {products.map((item, index) => {
                                        // Get stock for current apotek

                                        const stockValue = item.stock_smallest_unit || 0;
                                        
                                        // Get smallest unit name
                                        const smallestUnitName = item.smallest_unit?.name || 'unit';
                                        
                                        return (
                                            <TableRow key={index}>
                                                <TableCell align="center">{item.name}</TableCell>
                                                <TableCell align="center">{item.sku}</TableCell>
                                                <TableCell align="center">
                                                    {stockValue} {smallestUnitName}
                                                </TableCell>
                                                <TableCell align="center">
                                                    {formatRupiah(item.selling_price)}
                                                </TableCell>
                                                <TableCell align="center">
                                                    <IconButton 
                                                        color="success" 
                                                        onClick={() => addToCart(item._id)}
                                                        disabled={stockValue <= 0}
                                                    >
                                                        <AddShoppingCart />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </Paper>
                    </Grid>

                    {/* RIGHT - CART */}
                    <Grid item sx={{ height: '100%' }} size={4}>
                        <Paper sx={{ p: 3, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column'  }}>
                            <Typography variant="h6" fontWeight={700} mb={2}>
                                Current Order
                            </Typography>

                            {/* Scrollable cart items section */}
                            <Box sx={{ flex: 1, overflow: 'auto', mb: 2, pr: 1 }}>
                                {cart.length === 0 ? (
                                    <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                                        No items in cart
                                    </Typography>
                                ) : (
                                    cart.map((item, index) => (
                                        <Paper
                                            key={index}
                                            sx={{
                                                p: 2,
                                                mb: 2,
                                                border: "1px solid #e0e0e0",
                                                borderRadius: 2,
                                                
                                            }}
                                        >
                                            <Box display="flex" justifyContent="space-between">
                                                <Typography fontWeight={600}>
                                                    {item.productName}
                                                </Typography>
                                                <IconButton size="small" onClick={() => removeFromCart(item.productId)}>
                                                    <Close fontSize="small" />
                                                </IconButton>
                                            </Box>

                                            {/* Unit selection dropdown */}
                                            <Box sx={{ mt: 1, mb: 1 }}>
                                                <select 
                                                    value={item.unitChosen}
                                                    onChange={(e) => changeUnit(item.productId, e.target.value)}
                                                    style={{ width: '100%', padding: '4px', borderRadius: '4px' }}
                                                >
                                                    {item.unitOptions.map((unit) => (
                                                        <option key={unit._id} value={unit._id}>
                                                            {unit.name} - {formatRupiah(unit.unit_selling_price)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </Box>

                                            <Box
                                                display="flex"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                mt={1}
                                            >
                                                <Box display="flex" alignItems="center" gap={1}>
                                                    <IconButton 
                                                        size="small"
                                                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                                                    >
                                                        <Remove />
                                                    </IconButton>
                                                    <Typography fontWeight={600}>
                                                        {item.quantity}
                                                    </Typography>
                                                    <IconButton 
                                                        size="small"
                                                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                                    >
                                                        <Add />
                                                    </IconButton>
                                                </Box>

                                                <Typography fontWeight={700}>
                                                    {formatRupiah(item.total_price)}
                                                </Typography>
                                            </Box>
                                        </Paper>
                                    ))
                                )}
                            </Box>

                            {/* Fixed summary section */}
                            <Box>
                                <Divider sx={{ my: 2 }} />
                                <Box>
                                    {/* SUMMARY */}
                                    <Box display="flex" justifyContent="space-between" mb={1}>
                                        <Typography>Subtotal</Typography>
                                        <Typography fontWeight={500}>{formatRupiah(subtotal)}</Typography>
                                    </Box>

                                    <Box display="flex" justifyContent="space-between" mb={1} alignItems="center">
                                        <Typography>Tuslah</Typography>
                                        <TextField
                                            size="small"
                                            type="number"
                                            value={tuslah}
                                            onChange={(e) => setTuslah(e.target.value)}
                                            sx={{ width: 120 }}
                                            InputProps={{
                                                startAdornment: <InputAdornment position="start">Rp</InputAdornment>,
                                            }}
                                        />
                                    </Box>

                                    <Box display="flex" justifyContent="space-between" mt={2}>
                                        <Typography variant="h6" fontWeight={700}>
                                            Total
                                        </Typography>
                                        <Typography variant="h6" fontWeight={700}>
                                            {formatRupiah(total)}
                                        </Typography>
                                    </Box>

                                    <Button
                                        variant="contained"
                                        color="success"
                                        fullWidth
                                        onClick={handleOpenPaymentDialog}
                                        disabled={cart.length === 0}
                                        sx={{
                                            mt: 3,
                                            py: 1.5,
                                            fontWeight: 700,
                                            fontSize: 16,
                                        }}
                                    >
                                        PROCESS PAYMENT
                                    </Button>
                                </Box>
                            </Box>
                        </Paper>
                    </Grid>
                </Grid>
            </Box>

            {/* Payment Dialog */}
            <Dialog 
                open={openPaymentDialog} 
                onClose={handleClosePaymentDialog}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>
                    <Typography variant="h6" fontWeight={700}>
                        Process Payment
                    </Typography>
                </DialogTitle>
                <DialogContent dividers>
                    {paymentError && (
                        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setPaymentError("")}>
                            {paymentError}
                        </Alert>
                    )}
                    
                    {paymentSuccess && (
                        <Alert severity="success" sx={{ mb: 2 }}>
                            {paymentStatus === 'pending' 
                                ? 'Order saved as pending!' 
                                : 'Payment successful! Printing receipt...'}
                        </Alert>
                    )}

                    <Box sx={{ mb: 3 }}>
                        <Typography variant="subtitle1" gutterBottom fontWeight={600}>
                            Order Summary
                        </Typography>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                            <Typography>Total Items:</Typography>
                            <Typography fontWeight={500}>{cart.length}</Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                            <Typography>Subtotal:</Typography>
                            <Typography fontWeight={500}>{formatRupiah(subtotal)}</Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                            <Typography>Tuslah:</Typography>
                            <Typography fontWeight={500}>{formatRupiah(Number(tuslah))}</Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between" mt={1}>
                            <Typography variant="h6">Total:</Typography>
                            <Typography variant="h6" color="primary" fontWeight={700}>
                                {formatRupiah(total)}
                            </Typography>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Box>
                        <Typography variant="subtitle1" gutterBottom fontWeight={600}>
                            Customer Information
                        </Typography>
                        
                        <TextField
                            fullWidth
                            label="Customer Name"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            sx={{ mb: 2 }}
                            size="small"
                            required={paymentStatus === 'pending'}
                        />
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Box>
                        <Typography variant="subtitle1" gutterBottom fontWeight={600}>
                            Payment Details
                        </Typography>

                        <TextField
                            fullWidth
                            label="Payment Amount (Cash)"
                            type="number"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            InputProps={{
                                startAdornment: <InputAdornment position="start">Rp</InputAdornment>,
                            }}
                            size="small"
                            helperText={
                                Number(paymentAmount) >= total 
                                    ? `Change: ${formatRupiah(Number(paymentAmount) - total)}`
                                    : "Insufficient amount for full payment"
                            }
                            error={Number(paymentAmount) < total && paymentAmount !== ""}
                            autoFocus
                        />
                    </Box>
                </DialogContent>
                <DialogActions sx={{ p: 3, flexDirection: 'column', gap: 1 }}>
                    <Box display="flex" gap={1} width="100%">
                        <Button 
                            onClick={handleClosePaymentDialog}
                            disabled={processingPayment}
                            variant="outlined"
                            sx={{ flex: 1 }}
                        >
                            Cancel
                        </Button>
                        
                        {/* For regular POS - immediate payment and pickup */}
                        <Button
                            variant="contained"
                            color="success"
                            onClick={processPaymentwithPrint}
                            disabled={processingPayment || paymentSuccess || !paymentAmount || Number(paymentAmount) < total}
                            startIcon={processingPayment ? null : <Print />}
                            sx={{ flex: 2 }}
                        >
                            {processingPayment ? "Processing..." : "Pay, Complete & Print"}
                        </Button>
                        <Button
                            variant="contained"
                            color="success"
                            onClick={processPaymentwithoutPrint}
                            disabled={processingPayment || paymentSuccess || !paymentAmount || Number(paymentAmount) < total}
                            startIcon={processingPayment ? null : <Money />}
                            sx={{ flex: 2 }}
                        >
                            {processingPayment ? "Processing..." : "Pay & Complete"}
                        </Button>
                    </Box>
                    
                    {/* Optional: For special cases where customer wants to pay but pick up later */}
                    <Box display="flex" width="100%">
                        <Button 
                            onClick={handlePendingPayment}
                            disabled={processingPayment || !customerName}
                            variant="contained"
                            color="warning"
                            startIcon={<Save />}
                            fullWidth
                            size="small"
                        >
                            Save as Pending
                        </Button>
                    </Box>
                    
                    <Typography variant="caption" color="text.secondary">
                        * "Pay & Complete": Customer pays and receives items immediately
                    </Typography>
                </DialogActions>
            </Dialog>

            {/* Pending Orders Dialog */}
            <Dialog
                open={openPendingOrdersDialog}
                onClose={() => setOpenPendingOrdersDialog(false)}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>
                    <Typography variant="h6" fontWeight={700}>
                        Pending Orders
                    </Typography>
                </DialogTitle>
                <DialogContent dividers>
                    {pendingOrders.length === 0 ? (
                        <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                            No pending orders
                        </Typography>
                    ) : (
                        <Box>
                            {pendingOrders.map((order) => (
                                <Paper
                                    key={order._id}
                                    sx={{
                                        p: 2,
                                        mb: 2,
                                        border: "1px solid #e0e0e0",
                                        borderRadius: 2,
                                    }}
                                >
                                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                        <Typography fontWeight={600}>
                                            {order.transactionNumber}
                                        </Typography>
                                        <Chip
                                            label={getStatusLabel(order.paymentStatus)}
                                            color={getStatusColor(order.paymentStatus)}
                                            size="small"
                                        />
                                    </Box>
                                    <Typography variant="body2" color="text.secondary">
                                        Customer: {order.customerName}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Date: {new Date(order.transactionDate).toLocaleString('id-ID')}
                                    </Typography>
                                    <Typography variant="body2" fontWeight={600}>
                                        minus: {formatRupiah(Math.abs(order.changeAmount))}
                                    </Typography>
                                    <Box display="flex" justifyContent="flex-end" gap={1} mt={2}>
                                        {order.paymentStatus === 'pending' && (
                                            <>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="success"
                                                    onClick={() => {
                                                        const amount = prompt("Enter payment amount:", Math.abs(order.changeAmount));
                                                        if (amount) {
                                                            // This is for pre-orders - customer pays now, will pick up later
                                                            updateOrderStatuswithoutPrint(order._id, 'completed', Number(amount));
                                                        }
                                                    }}
                                                >
                                                    Complete
                                                </Button>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="success"
                                                    onClick={() => {
                                                        const amount = prompt("Enter payment amount:", Math.abs(order.changeAmount));
                                                        if (amount) {
                                                            // This is for pre-orders - customer pays now, will pick up later
                                                            updateOrderStatus(order._id, 'completed', Number(amount));
                                                        }
                                                    }}
                                                >
                                                    Complete & Print
                                                </Button>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="error"
                                                    onClick={() => updateOrderStatus(order._id, 'cancelled')}
                                                >
                                                    Cancel
                                                </Button>
                                            </>
                                        )}

                                        {order.paymentStatus === 'paid_not_picked' && (
                                            <>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="primary"
                                                    onClick={() => updateOrderStatus(order._id, 'completed')}
                                                >
                                                    Complete
                                                </Button>
                                                <Typography variant="caption" display="block" color="text.secondary">
                                                    Paid: {formatRupiah(order.paymentAmount)} | Change: {formatRupiah(order.changeAmount)}
                                                </Typography>
                                            </>
                                        )}
                                    </Box>
                                </Paper>
                            ))}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenPendingOrdersDialog(false)}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}