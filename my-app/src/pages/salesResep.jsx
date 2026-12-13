// PosTerminal.jsx - Updated to replace patient queue with prescription detail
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
  CircularProgress,
  Card,
  CardContent,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tooltip,
  Checkbox
} from "@mui/material";
import {
  Search,
  AddShoppingCart,
  Add,
  Remove,
  Close,
  Print,
  Save,
  Visibility,
  MedicalServices,
  LocalHospital,
  ExpandMore,
  Edit,
  NoteAdd,
  CheckCircle,
  Receipt,
  LocalPrintshop,
} from "@mui/icons-material";
import client from "../client";

export default function PosTerminal() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("token");
  const [cart, setCart] = useState([]);
  const [tuslah, setTuslah] = useState(0);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [pendingOrders, setPendingOrders] = useState([]);

  // Dialog states
  const [openPaymentDialog, setOpenPaymentDialog] = useState(false);
  const [openPendingOrdersDialog, setOpenPendingOrdersDialog] = useState(false);
  const [openPrescriptionModal, setOpenPrescriptionModal] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [isEditingPrescription, setIsEditingPrescription] = useState(false);
  const [expandedAccordion, setExpandedAccordion] = useState(false);
  const [localQuantity, setLocalQuantity] = useState({});

  // View state for showing prescription detail instead of queue
  const [showPrescriptionDetail, setShowPrescriptionDetail] = useState(false);
  const [currentPrescriptionDetail, setCurrentPrescriptionDetail] = useState(null);

  // pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // controls
  const [search, setSearch] = useState("");
  const [store, setStore] = useState(null);
  const [storeData, setStoreData] = useState(null);
  const [userData, setUserData] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");

  // Patient Queue states from Visit model
  const [visits, setVisits] = useState([]);
  const [activeVisit, setActiveVisit] = useState(null);
  const [patients, setPatients] = useState([]);

  // Prescription form states
  const [prescriptionForm, setPrescriptionForm] = useState({
    visitId: null,
    patientId: null,
    patientName: "",
    patientAge: "",
    patientGender: "",
    patientPhone: "",
    doctorName: "",
    doctorId: null,
    visitDate: new Date().toISOString().split('T')[0],
    prescriptions: [],
  });
  const [newPrescription, setNewPrescription] = useState({
    productId: "",
    productName: "",
    Signa: "",
    kode_jumlah: "",
    dain: "",
    doctorNote: "",
  });

  // Prescription status options

  useEffect(() => {
    fetchProducts(0, rowsPerPage, search);
    fetchApotekUser();
    fetchUserData();
  }, []);

  useEffect(() => {
    fetchProducts(0, rowsPerPage, search);
  }, [search]);

  useEffect(() => {
    if (store) {
      fetchPendingOrders();
      fetchVisitQueue();
    }
  }, [store]);

  // Fetch products from inventory
  const fetchProducts = async (start, limit, search) => {
    try {
      const resProduct = await client.get(
        `/getProducts?start=${start}&limit=${limit}&search=${search}`,
        {
          headers: {
            Authorization: `${token}`,
            menuname: "Inventory"
          }
        }
      );
      setProducts(resProduct.data.products);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch apotek user info
  const fetchApotekUser = async () => {
    try {
      const resApotek = await client.get(`/getApotekUser`, {
        headers: { Authorization: `${token}` },
      });

      console.log("Fetched apotek user data:", resApotek.data.apotek);
      setStore(resApotek.data.apotek);

      if (resApotek.data.apotek) {
        fetchApotekDetails(resApotek.data.apotek._id);
      }
    } catch (error) {
      console.error("Failed to fetch apotek:", error);
    }
  };

  const fetchApotekDetails = async (apotekId) => {
    try {
      const res = await client.get(`/getApotekById?id=${apotekId}`, {
        headers: { Authorization: `${token}` },
      });
      setStoreData(res.data.apotek);
    } catch (error) {
      console.error("Failed to fetch apotek details:", error);
    }
  };

  const fetchUserData = async () => {
    try {
      const res = await client.get(`/getCurrentUser`, {
        headers: { Authorization: `${token}` },
      });
      setUserData(res.data);
    } catch (error) {
      console.error("Failed to fetch user data:", error);
    }
  };

  // Fetch pending orders (transactions)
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

  const calculateAgeFromDOB = (dateOfBirth) => {
    if (!dateOfBirth) return "";
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Fetch visit queue (patients waiting for prescription fulfillment)
  const fetchVisitQueue = async () => {
    try {
      console.log('Fetching visit queue for apotek:', store);

      const response = await client.get(`/getVisitsByApotek`, {
        params: {
          apotekId: store._id,
          statusPrescriptions: 'pending'
        },
        headers: { Authorization: `${token}` },
      });

      const visitsData = response.data.visits || [];
      console.log('Fetched visits for queue:', visitsData);

      const formattedPatients = visitsData.map((visit) => {
        const visitDate = new Date(visit.visitDate);
        const now = new Date();
        const minutesElapsed = Math.floor((now - visitDate) / 60000);
        const timeElapsed = minutesElapsed < 60
          ? `${minutesElapsed}m ago`
          : `${Math.floor(minutesElapsed / 60)}h ago`;

        const patient = visit.patientId || {};
        const doctor = visit.doctorId || {};

        return {
          _id: visit._id,
          visitId: visit.visitId,
          patientId: patient._id || visit.patientId,
          patientName: patient.patientName || "Unknown Patient",
          patientAge: calculateAgeFromDOB(patient.dateOfBirth),
          patientGender: patient.gender || "",
          patientPhone: patient.phone || "",
          patientEmail: patient.email || "",
          patientAllergies: patient.allergies || [],
          patientBloodType: patient.bloodType || "",
          patientWeight: patient.bodyWeight || "",
          patientHeight: patient.bodyHeight || "",
          doctorName: doctor.name || "Unknown Doctor",
          doctorId: doctor._id || visit.doctorId,
          visitDate: visit.visitDate,
          queueNumber: visit.queueNumber,
          timeElapsed: timeElapsed,
          statusPrescriptions: visit.statusPrescriptions,
          prescriptions: (visit.prescriptions || []).map(p => ({
            ...p,
            status: p.status,
            pharmacistNote: p.pharmacistNote || p.pharmacyNote || ''
          })),
          pharmacyNotes: visit.pharmacyNotes || "",
          diagnosis: visit.diagnosis || [],
          symptoms: visit.symptoms || [],
          vitalSigns: visit.vitalSigns || [],
          medicalNotes: visit.medicalNotes || "",
          billing: visit.billing || {},
          urgent: false,
        };
      });

      setPatients(formattedPatients);
      console.log('Formatted patients:', formattedPatients);

    } catch (error) {
      console.error("Failed to fetch visit queue:", error);
    }
  };

  // Format currency to Rupiah
  const formatRupiah = (value) => `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;

  // Get status color for display
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'warning';
      case 'paid_not_picked': return 'info';
      case 'completed': return 'success';
      case 'cancelled': return 'error';
      default: return 'default';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending': return 'Pending (Not Paid)';
      case 'paid_not_picked': return 'Paid - Not Picked Up';
      case 'completed': return 'Completed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  // Add product to cart
  function addToCart(productId, customPrice = null, customQuantity = 1, customUnit = null, customUnitName = null, pharmacyNote = "") {
    const existingItemIndex = cart.findIndex(item => item.productId === productId);
    const product = products.find((a) => a._id === productId);

    console.log(product)

    if (!product) return;

    const smallest_unit = product.smallest_unit;
    const unitOptions = [];

    unitOptions.push(
      {
        _id: "mg",
        name: "mg",
        unit_selling_price: customPrice || (product.selling_price / product.mass_per_smallest_unit_inMilligram),
        conversion: 1
      },
      {
        _id: smallest_unit._id,
        name: smallest_unit.name,
        unit_selling_price: customPrice || product.selling_price,
        conversion: 1
      });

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

    const selectedUnit = customUnit
      ? unitOptions.find(u => u._id === customUnit)
      : unitOptions[0];

    if (existingItemIndex >= 0) {
      updateQuantity(productId, cart[existingItemIndex].quantity + customQuantity);
    } else {
      const newProductCart = {
        productId: product._id,
        productName: product.name,
        quantity: customQuantity,
        unitOptions: unitOptions,
        unitChosen: selectedUnit._id,
        unitName: customUnitName || selectedUnit.name,
        price: selectedUnit.unit_selling_price,
        total_price: selectedUnit.unit_selling_price * customQuantity,
        pharmacyNote: pharmacyNote,
        roundUp: false,
      };
      setCart([...cart, newProductCart]);
    }
  }

  // Update cart item quantity
  function updateQuantity(productId, newQuantity) {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const updatedCart = cart.map(item => {
      if (item.productId === productId) {
        const selectedUnit = item.unitOptions.find(u => u._id === item.unitChosen);
        return {
          ...item,
          quantity: newQuantity,
          total_price: Number(selectedUnit.unit_selling_price) * newQuantity,
          roundUp: item.roundUp || false,
        };
      }
      return item;
    });
    setCart(updatedCart);
  }

  // Remove item from cart
  function removeFromCart(productId) {
    const updatedCart = cart.filter(item => item.productId !== productId);
    setCart(updatedCart);
  }

  // Change unit for cart item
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
          total_price: selectedUnit.unit_selling_price,
          roundUp: item.roundUp || false,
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
        `/getProduct?start=${page}&limit=${rowsPerPage}&search=${search}&apotekId=${store._id}`,
        {
          headers: {
            Authorization: `${token}`,
            menuname: "Inventory"
          }
        }
      );
      console.log("Refreshed products:", resProduct.data.products);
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

  const subtotal = calculateSubtotal();
  const total = calculateTotal();

  // Print prescription
  const printPrescription = (prescriptionDetail) => {
    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'absolute';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = 'none';
      iframe.style.visibility = 'hidden';

      document.body.appendChild(iframe);

      const prescriptionContent = generatePrescriptionHTML(prescriptionDetail);

      const iframeDoc = iframe.contentWindow.document;
      iframeDoc.open();
      iframeDoc.write(prescriptionContent);
      iframeDoc.close();

      iframe.contentWindow.focus();

      setTimeout(() => {
        try {
          iframe.contentWindow.print();
        } catch (printError) {
          console.error('Print failed:', printError);
          showSimplePrintDialog(prescriptionContent);
        } finally {
          setTimeout(() => {
            if (iframe.parentNode) {
              document.body.removeChild(iframe);
            }
          }, 1000);
        }
      }, 250);

    } catch (error) {
      console.error('Error printing prescription:', error);
      showSimplePrintDialog(generatePrescriptionHTML(prescriptionDetail));
    }
  };

  const generatePrescriptionHTML = (prescriptionDetail) => {
    // Function to get status badge color

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Prescription - ${prescriptionDetail.patientName}</title>
      <style>
        @page { 
          size: 12cm auto;
          margin: 10mm;
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          margin: 0;
          padding: 0;
          font-size: 11pt;
          line-height: 1.4;
          width: 12cm;
        }
        .prescription-container {
          width: 100%;
          border: 1px solid #333;
          padding: 10px;
          box-sizing: border-box;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #333;
          padding-bottom: 8px;
          margin-bottom: 15px;
        }
        .store-name {
          font-size: 14pt;
          font-weight: bold;
        }
        .store-address {
          font-size: 9pt;
        }
        .rx-symbol {
          font-size: 20pt;
          font-weight: bold;
          font-style: italic;
        }
        .patient-info {
          margin-bottom: 15px;
          padding: 8px;
          background: #f5f5f5;
          font-size: 10pt;
        }
        .info-row {
          display: flex;
          margin-bottom: 3px;
        }
        .info-label {
          width: 100px;
          font-weight: bold;
        }
        .info-value {
          flex: 1;
        }
        .medication-item {
          margin-bottom: 15px;
          padding-bottom: 8px;
          border-bottom: 1px dashed #999;
        }
        .r-line {
          margin: 3px 0;
          font-weight: 500;
        }
        .signa {
          margin: 3px 0 3px 15px;
          font-style: italic;
          font-size: 10pt;
        }
        .pharmacist-note {
          margin: 3px 0 3px 15px;
          color: #0066cc;
          font-size: 9pt;
        }
        .doctor-note {
          margin: 3px 0 3px 15px;
          color: #ff9800;
          font-size: 9pt;
        }
        .status-badge {
          display: inline-block;
          padding: 2px 6px;
          border-radius: 10px;
          font-size: 8pt;
          font-weight: bold;
          color: white;
          margin-left: 8px;
        }
        .status-wrapper {
          display: inline-flex;
          align-items: center;
          margin-top: 5px;
          width: 100%;
        }
        .separator {
          display: inline-block;
          width: 50%;
          border-top: 1px dotted #999;
          margin-right: 8px;
        }
        .footer {
          margin-top: 20px;
          text-align: center;
          font-size: 9pt;
          border-top: 1px solid #333;
          padding-top: 10px;
        }
        .pharmacist-signature {
          margin-top: 20px;
          display: flex;
          justify-content: space-between;
          font-size: 9pt;
        }
        .signature-line {
          width: 150px;
          text-align: center;
        }
        .signature-line .line {
          border-top: 1px solid #000;
          margin-top: 25px;
          margin-bottom: 3px;
        }
        .items-dispensed {
          margin-top: 5px;
          font-size: 9pt;
        }
      </style>
    </head>
    <body>
      <div class="prescription-container">
        <div class="header">
          <div class="store-name">${storeData?.name || 'Apotek'}</div>
          <div class="store-address">${storeData?.address || ''}</div>
          <div class="store-address">Telp: ${storeData?.phone || ''}</div>
          <div class="rx-symbol">℞</div>
          <div>PRESCRIPTION</div>
        </div>

        <div class="patient-info">
          <div class="info-row">
            <div class="info-label">Patient Name:</div>
            <div class="info-value">${prescriptionDetail.patientName}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Age / Gender:</div>
            <div class="info-value">${prescriptionDetail.patientAge || '-'} / ${prescriptionDetail.patientGender || '-'}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Phone:</div>
            <div class="info-value">${prescriptionDetail.patientPhone || '-'}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Prescribing Doctor:</div>
            <div class="info-value">${prescriptionDetail.doctorName}</div>
          </div>
          <div class="info-row">
            <div class="info-label">Visit Date:</div>
            <div class="info-value">${new Date(prescriptionDetail.visitDate).toLocaleDateString('id-ID')}</div>
          </div>
        </div>

        <div style="margin-bottom: 8px;">
          <strong>MEDICATIONS PRESCRIBED:</strong>
        </div>

        ${prescriptionDetail.prescriptions.map((med, idx) => `
          <div class="medication-item">
            <div class="r-line">
              R/ ${med.prescription} ${med.kode_jumlah}
            </div>
            <div class="signa">
              S: ${med.Signa || 'No dosage instructions'} ${med.dain ? `| Dain ${med.dain}` : ''}
            </div>
            ${med.pharmacistNote || med.pharmacyNote ? `
              <div class="pharmacist-note">
                <strong>Pharmacist Note:</strong> ${med.pharmacistNote || med.pharmacyNote}
              </div>
            ` : ''}
            ${med.doctorNote ? `
              <div class="doctor-note">
                <strong>Doctor Note:</strong> ${med.doctorNote}
              </div>
            ` : ''}
            <div class="status-wrapper">
              <div class="separator"></div>
              <span class="status-badge">${med.status}</span>
            </div>
          </div>
        `).join('')}

        <div class="footer">
          <div>Dispensed on: ${new Date().toLocaleDateString('id-ID')} at ${new Date().toLocaleTimeString('id-ID')}</div>
        </div>

        <div class="pharmacist-signature">
          <div class="signature-line">
            <div class="line"></div>
            <div>Patient Signature</div>
          </div>
          <div class="signature-line">
            <div class="line"></div>
            <div>Pharmacist Signature</div>
            <div>${userData?.name || '_________________'}</div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
  };

  const showSimplePrintDialog = (content) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(content);
      printWindow.document.close();
      printWindow.print();
    } else {
      alert('Please allow popups to print the receipt. Alternatively, use Ctrl+P to print.');
    }
  };

  // Print receipt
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

  const generateReceiptHTML = (transaction) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Payment Receipt</title>
        <style>
          @page { size: 58mm auto; margin: 0; padding: 0; }
          body {
            font-family: system-ui;
            width: 56mm;
            margin: auto;
            padding: 2mm 1mm;
            box-sizing: border-box;
            font-size: 9pt;
            line-height: 1.3;
            background: white;
          }
          .store-name { font-size: 12pt; font-weight: bold; text-align: center; }
          .store-address { font-size: 9pt; text-align: center; }
          .transaction-info { margin-bottom: 2mm; font-size: 8pt; }
          .transaction-info p { margin: 0.5mm 0; display: flex; justify-content: space-between; }
          .item { margin-bottom: 2mm; border-bottom: 1px dotted #ccc; padding: 1mm 0; }
          .item-header { display: flex; justify-content: space-between; font-size: 9pt; margin-bottom: 1mm; }
          .item-details { display: flex; justify-content: space-between; font-size: 7pt; color: #666; }
          .doctor-note { font-size: 7pt; color: #ff9800; margin-top: 1mm; padding-left: 2mm; font-style: italic; }
          .pharmacy-note { font-size: 7pt; color: #2196f3; margin-top: 1mm; padding-left: 2mm; font-style: italic; }
          .summary { border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 1mm 0; margin-bottom: 2mm; }
          .summary-row { display: flex; justify-content: space-between; font-size: 9pt; margin-bottom: 0.5mm; }
          .total-row { font-weight: bold; font-size: 9pt; margin-top: 0.5mm; padding-top: 0.5mm; border-top: 1px dashed #000; }
          .footer { text-align: center; font-size: 9pt; margin-top: 2mm; }
          .thank-you { font-size: 10pt; font-weight: bold; margin: 1mm 0 0.5mm 0; }
          hr.centered { width: 80%; margin: 1mm auto; border: none; border-top: 1px dashed #000; }
        </style>
      </head>
      <body>
        <div class="store-name">${storeData?.name || 'Apotek'}</div>
        <div class="store-address">${storeData?.address || ''}</div>
        <div class="store-address">Telp: ${storeData?.phone || ''}</div>
        <hr class="centered">
        <div class="transaction-info">
          <p><span>No. Trans:</span><span>${transaction?.transactionNumber || 'TRX-' + Date.now()}</span></p>
          <p><span>Tanggal:</span><span>${new Date().toLocaleString('id-ID')}</span></p>
          <p><span>Kasir:</span><span>${userData?.name || 'Admin'}</span></p>
          <p><span>Customer:</span><span>${transaction?.customerName || customerName || 'Guest'}</span></p>
        </div>
        <hr class="centered">
        <div class="items">
          ${transaction.items.map(item => `
            <div class="item">
              <div class="item-header">
                <span>${item.productName}</span>
                <span>${formatRupiah(item.total_price)}</span>
              </div>
              <div class="item-details">
                <span>${item.quantity} x ${formatRupiah(item.price)} (${item.unitName})</span>
              </div>
              ${item.doctorNote ? `<div class="doctor-note">Doctor: ${item.doctorNote}</div>` : ''}
              ${item.pharmacyNote ? `<div class="pharmacy-note">Pharmacy: ${item.pharmacyNote}</div>` : ''}
            </div>
          `).join('')}
        </div>
        <div class="summary">
          <div class="summary-row"><span>Subtotal:</span><span>${formatRupiah(Number(transaction.subtotal))}</span></div>
          <div class="summary-row"><span>Tuslah:</span><span>${formatRupiah(Number(transaction.tuslah))}</span></div>
          <div class="summary-row total-row"><span>Total:</span><span>${formatRupiah(Number(transaction.total))}</span></div>
          <div class="summary-row"><span>Tunai:</span><span>${formatRupiah(Number(transaction.paymentAmount))}</span></div>
          <div class="summary-row"><span>Kembali:</span><span>${formatRupiah(Number(transaction.changeAmount))}</span></div>
        </div>
        <div class="footer">
          <div class="thank-you">Terima Kasih</div>
          <div>Semoga Lekas Sembuh</div>
          <div class="small-text">Barang yang sudah dibeli tidak dapat dikembalikan</div>
        </div>
        <hr class="centered">
        <script>window.onload = function() { setTimeout(function() { window.print(); setTimeout(function() { window.close(); }, 500); }, 300); }<\/script>
      </body>
      </html>
    `;
  };

  // Update prescription medication status
  const handleUpdatePrescriptionStatus = (index, status) => {
    const updatedPrescriptions = [...prescriptionForm.prescriptions];
    updatedPrescriptions[index] = {
      ...updatedPrescriptions[index],
      status: status,
      pharmacistNote: updatedPrescriptions[index].pharmacistNote || updatedPrescriptions[index].pharmacyNote || ''
    };
    setPrescriptionForm(prev => ({
      ...prev,
      prescriptions: updatedPrescriptions
    }));
  };

  // Update pharmacist note
  const handleUpdatePharmacistNote = (index, note) => {
    const updatedPrescriptions = [...prescriptionForm.prescriptions];
    updatedPrescriptions[index] = {
      ...updatedPrescriptions[index],
      pharmacistNote: note
    };
    setPrescriptionForm(prev => ({
      ...prev,
      prescriptions: updatedPrescriptions
    }));
  };

  // Edit existing prescription medication
  const handleEditPrescriptionMed = (index, field, value) => {
    const updatedPrescriptions = [...prescriptionForm.prescriptions];
    updatedPrescriptions[index] = {
      ...updatedPrescriptions[index],
      [field]: value
    };
    setPrescriptionForm(prev => ({
      ...prev,
      prescriptions: updatedPrescriptions
    }));
  };

  // Add prescription item to the form (only for manual prescriptions)
  const handleAddPrescriptionToForm = () => {
    if (!newPrescription.productId || !newPrescription.Signa) {
      alert("Please select a product and enter dosage instructions");
      return;
    }

    const product = products.find(p => p._id === newPrescription.productId);
    if (!product) return;

    const newPresc = {
      prescription: product.name,
      Signa: newPrescription.Signa,
      kode_jumlah: newPrescription.kode_jumlah,
      dain: newPrescription.dain,
      doctorNote: newPrescription.doctorNote,
      pharmacyNote: "",
      pharmacistNote: "",
      productId: product._id,
      unitId: product.smallest_unit?._id,
      unitName: product.smallest_unit?.name,
      price: product.selling_price,
      status: 'det',
    };

    setPrescriptionForm(prev => ({
      ...prev,
      prescriptions: [...prev.prescriptions, newPresc]
    }));

    setNewPrescription({
      productId: "",
      productName: "",
      Signa: "",
      kode_jumlah: "",
      dain: "",
      doctorNote: "",
    });
  };

  // Remove prescription from form
  const handleRemovePrescriptionFromForm = (index) => {
    setPrescriptionForm(prev => ({
      ...prev,
      prescriptions: prev.prescriptions.filter((_, i) => i !== index)
    }));
  };

  // Fill prescription from visit - add all medications to cart and replace patient queue with prescription detail
  const handleFillPrescription = async () => {
    // Add all medications from prescription to cart with their pharmacy notes
    for (const med of prescriptionForm.prescriptions) {
      addToCart(
        med.productId,
        med.price,
        med.kode_jumlah,
        med.dain,
        med.unitId,
        med.unitName,
        med.pharmacyNote || med.pharmacistNote || ""
      );
    }

    setCustomerName(prescriptionForm.patientName);

    // Store the prescription detail to show in the queue section
    const prescriptionDetail = {
      visitId: prescriptionForm.visitId,
      patientName: prescriptionForm.patientName,
      patientAge: prescriptionForm.patientAge,
      patientGender: prescriptionForm.patientGender,
      patientPhone: prescriptionForm.patientPhone,
      doctorId: prescriptionForm.doctorId,
      doctorName: prescriptionForm.doctorName,
      visitDate: prescriptionForm.visitDate,
      prescriptions: prescriptionForm.prescriptions,
      filledAt: new Date().toLocaleString(),
      status: 'Filled - Awaiting Payment'
    };

    setCurrentPrescriptionDetail(prescriptionDetail);
    setShowPrescriptionDetail(true);

    // Update visit status to completed and save pharmacy notes
    if (prescriptionForm.visitId) {
      try {

        // Remove the filled prescription from the patient list
        setPatients(prevPatients => {
          const updatedPatients = prevPatients.filter(p => p._id !== prescriptionForm.visitId);
          if (activeVisit?._id === prescriptionForm.visitId) {
            setActiveVisit(null);
          }
          return updatedPatients;
        });

      } catch (error) {
        console.error("Failed to update visit status:", error);
      }
    }

    setOpenPrescriptionModal(false);

    // Reset prescription form
    setPrescriptionForm({
      visitId: null,
      patientId: null,
      patientName: "",
      patientAge: "",
      patientGender: "",
      patientPhone: "",
      doctorName: "",
      doctorId: null,
      visitDate: new Date().toISOString().split('T')[0],
      prescriptions: [],
    });
    setIsEditingPrescription(false);

    // Refresh the queue to ensure consistency
    await fetchVisitQueue();

    // Show success message
    alert(`Prescription for ${prescriptionForm.patientName} has been added to cart.`);
  };

  // Clear the prescription detail view and go back to queue
  const handleBackToQueue = () => {
    fetchVisitQueue();
    setShowPrescriptionDetail(false);
    setCurrentPrescriptionDetail(null);
  };

  // View prescription from selected patient/visit
  const handleViewPrescription = async (patient) => {
    setSelectedVisit(patient);
    setIsEditingPrescription(true);

    let prescriptions = patient.prescriptions || [];

    if (patient._id && (!prescriptions || prescriptions.length === 0)) {
      try {
        const response = await client.get(`/getVisitById/${patient._id}`, {
          headers: { Authorization: `${token}` }
        });
        prescriptions = response.data.visit?.prescriptions || [];
      } catch (error) {
        console.error("Failed to fetch visit details:", error);
      }
    }

    const formattedPrescriptions = prescriptions.map(p => ({
      prescription: p.prescription || p.medicationName || "",
      Signa: p.Signa || p.dosage || "",
      kode_jumlah: p.kode_jumlah || "",
      dain: p.dain || "",
      doctorNote: p.doctorNote || p.notes || "",
      pharmacyNote: p.pharmacyNote || "",
      pharmacistNote: p.pharmacistNote || p.pharmacyNote || "",
      productId: p.productId || null,
      unitId: p.unitId || null,
      unitName: p.unitName || "unit",
      price: p.price || 0,
      status: p.status || 'det',
    }));

    setPrescriptionForm({
      visitId: patient._id,
      patientId: patient.patientId,
      patientName: patient.patientName,
      patientAge: patient.patientAge,
      patientGender: patient.patientGender,
      patientPhone: patient.patientPhone,
      doctorName: patient.doctorName,
      doctorId: patient.doctorId,
      visitDate: patient.visitDate ? new Date(patient.visitDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      prescriptions: formattedPrescriptions,
    });

    setOpenPrescriptionModal(true);
  };

  // Handle accordion expansion
  const handleAccordionChange = (panel) => (event, isExpanded) => {
    setExpandedAccordion(isExpanded ? panel : false);
  };

  // Handle pending payment (save order without completing)
  const handlePendingPayment = async () => {
    if (cart.length === 0) {
      setPaymentError("Cart is empty. Please add items to cart.");
      return;
    }

    if (!customerName) {
      setPaymentError("Customer name is required for pending orders.");
      return;
    }

    setProcessingPayment(true);
    setPaymentError("");

    try {
      let payload = {};
      if (total > Number(paymentAmount)) {
        payload = {
          transactionNumber: `PEND-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          apotek: store,
          doctorID: currentPrescriptionDetail?.doctorId,
          items: cart.map(item => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitId: item.unitChosen,
            unitName: item.unitName,
            price: item.price,
            total_price: item.total_price,
            pharmacyNote: item.pharmacyNote || "",
          })),
          subtotal: subtotal,
          tuslah: Number(tuslah),
          total: total,
          paymentAmount: Number(paymentAmount),
          changeAmount: Number(paymentAmount) - total,
          customerName: customerName,
          paymentStatus: "pending",
          transactionDate: new Date().toISOString(),
          prescription: currentPrescriptionDetail
        };
      } else {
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
            total_price: item.total_price,
            pharmacyNote: item.pharmacyNote || "",
          })),
          subtotal: subtotal,
          tuslah: Number(tuslah),
          total: total,
          paymentAmount: Number(paymentAmount),
          changeAmount: Number(paymentAmount) - total,
          customerName: customerName,
          paymentStatus: "paid_not_picked",
          transactionDate: new Date().toISOString(),
          prescription: prescriptionForm
        };
      }

      await client.post("/createTransaction", payload, {
        headers: {
          Authorization: `${token}`,
          "Content-Type": "application/json"
        }
      });

      setPaymentSuccess(true);

      setTimeout(() => {
        setCart([]);
        setTuslah(0);
        setPaymentAmount(0);
        setCustomerName("");
        setOpenPaymentDialog(false);
        setPaymentSuccess(false);
        fetchPendingOrders();
        alert(payload.paymentStatus === 'paid_not_picked'
          ? "Payment received! Order is ready for pickup."
          : "Order saved as pending. Customer can pay later.");
      }, 2000);

      await refreshProducts();
      handleBackToQueue();
    } catch (error) {
      console.error("Failed to save pending payment:", error);
      setPaymentError(error.response?.data?.message || "Failed to save pending payment. Please try again.");
    } finally {
      setProcessingPayment(false);
    }
  };

  // Process full payment
  const processPayment = async () => {
    if (cart.length === 0) {
      setPaymentError("Cart is empty. Please add items to cart.");
      return;
    }

    if (Number(paymentAmount) < total) {
      setPaymentError("Payment amount is less than total amount.");
      return;
    }

    setProcessingPayment(true);
    setPaymentError("");

    try {
      const payload = {
        transactionNumber: `TRX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        apotek: store,
        doctorID: currentPrescriptionDetail?.doctorId,
        items: cart.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitId: item.unitChosen,
          unitName: item.unitName,
          price: item.price,
          total_price: item.total_price,
          pharmacyNote: item.pharmacyNote || "",
          roundUp: item.roundUp || false,
        })),
        subtotal: subtotal,
        tuslah: Number(tuslah),
        total: total,
        paymentAmount: Number(paymentAmount),
        changeAmount: Number(paymentAmount) - total,
        customerName: customerName || "Guest",
        paymentStatus: "completed",
        transactionDate: new Date().toISOString(),
        prescription: currentPrescriptionDetail
      };

      await client.post("/createTransaction", payload, {
        headers: { "Content-Type": "application/json" }
      });

      setPaymentSuccess(true);
      printReceipt({ ...payload });

      // Print prescription as well
      // if (currentPrescriptionDetail) {
      //   printPrescription(currentPrescriptionDetail);
      // }

      setTimeout(() => {
        setCart([]);
        setTuslah(0);
        setPaymentAmount(0);
        setCustomerName("");
        setOpenPaymentDialog(false);
        setPaymentSuccess(false);
        alert("Payment successful! Transaction completed.");
      }, 2000);

      await refreshProducts();
      handleBackToQueue();
    } catch (error) {
      console.error("Payment failed:", error);
      setPaymentError(error.response?.data?.message || "Failed to process payment. Please try again.");
    } finally {
      setProcessingPayment(false);
    }
  };

  const processPaymentwithoutPrint = async () => {
    if (cart.length === 0) {
      setPaymentError("Cart is empty. Please add items to cart.");
      return;
    }

    if (Number(paymentAmount) < total) {
      setPaymentError("Payment amount is less than total amount.");
      return;
    }

    setProcessingPayment(true);
    setPaymentError("");

    try {
      const payload = {
        transactionNumber: `TRX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        apotek: store,
        doctorID: currentPrescriptionDetail?.doctorId,
        items: cart.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitId: item.unitChosen,
          unitName: item.unitName,
          price: item.price,
          total_price: item.total_price,
          pharmacyNote: item.pharmacyNote || "",
          roundUp: item.roundUp || false,
        })),
        subtotal: subtotal,
        tuslah: Number(tuslah),
        total: total,
        paymentAmount: Number(paymentAmount),
        changeAmount: Number(paymentAmount) - total,
        customerName: customerName || "Guest",
        paymentStatus: "completed",
        transactionDate: new Date().toISOString(),
        prescription: currentPrescriptionDetail
      };

      await client.post("/createTransaction", payload, {
        headers: { "Content-Type": "application/json" }
      });

      setPaymentSuccess(true);

      setTimeout(() => {
        setCart([]);
        setTuslah(0);
        setPaymentAmount(0);
        setCustomerName("");
        setOpenPaymentDialog(false);
        setPaymentSuccess(false);
        alert("Payment successful! Transaction completed.");
      }, 2000);

      await refreshProducts();
      handleBackToQueue();
    } catch (error) {
      console.error("Payment failed:", error);
      setPaymentError(error.response?.data?.message || "Failed to process payment. Please try again.");
    } finally {
      setProcessingPayment(false);
    }
  };

  // Update order status (for pending orders)
  const updateOrderStatus = async (orderId, newStatus, amount = null) => {
    try {
      let payload = {};

      if (newStatus === 'completed') {
        payload = { action: 'markAsCompleted', amount };
      } else if (newStatus === 'cancelled') {
        payload = { action: 'cancel', reason: 'Cancelled by cashier' };
      }

      const response = await client.patch(`/transaction/${orderId}`, payload, {
        headers: { Authorization: `${token}` }
      });

      const transactionData = response.data.transaction;

      const payloadPrint = {
        transactionNumber: transactionData.transactionNumber,
        apotek: transactionData.apotek,
        items: transactionData.items.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitId: item.unitId,
          unitName: item.unitName,
          price: item.price,
          total_price: item.total_price,
          pharmacyNote: item.pharmacyNote || "",
          roundUp: item.roundUp || false,
        })),
        subtotal: transactionData.subtotal,
        tuslah: Number(transactionData.tuslah),
        total: Number(transactionData.total),
        paymentAmount: Number(transactionData.paymentAmount),
        changeAmount: Number(transactionData.paymentAmount) - Number(transactionData.total),
        customerName: transactionData.customerName || "Guest",
        paymentStatus: transactionData.paymentStatus,
        transactionDate: transactionData.transactionDate,
      };

      if (newStatus === 'completed') {
        printReceipt({ ...payloadPrint });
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
      } else if (newStatus === 'cancelled') {
        payload = { action: 'cancel', reason: 'Cancelled by cashier' };
      }

      const response = await client.patch(`/transaction/${orderId}`, payload, {
        headers: { Authorization: `${token}` }
      });

      const transactionData = response.data.transaction;

      const payloadPrint = {
        transactionNumber: transactionData.transactionNumber,
        apotek: transactionData.apotek,
        items: transactionData.items.map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitId: item.unitId,
          unitName: item.unitName,
          price: item.price,
          total_price: item.total_price,
          pharmacyNote: item.pharmacyNote || "",
          roundUp: item.roundUp || false,
        })),
        subtotal: transactionData.subtotal,
        tuslah: Number(transactionData.tuslah),
        total: Number(transactionData.total),
        paymentAmount: Number(transactionData.paymentAmount),
        changeAmount: Number(transactionData.paymentAmount) - Number(transactionData.total),
        customerName: transactionData.customerName || "Guest",
        paymentStatus: transactionData.paymentStatus,
        transactionDate: transactionData.transactionDate,
      };

      if (newStatus === 'completed') {
        printReceipt({ ...payloadPrint });
      }

      fetchPendingOrders();
      alert(`Order status updated to ${getStatusLabel(newStatus)}`);
    } catch (error) {
      console.error("Failed to update order:", error);
      alert(error.response?.data?.message || "Failed to update order status");
    }
  };

  const handleOpenPaymentDialog = () => {
    if (cart.length === 0) {
      alert("Please add items to cart first.");
      return;
    }
    setPaymentError("");
    setPaymentSuccess(false);
    setOpenPaymentDialog(true);
  };

  const handleClosePaymentDialog = () => {
    if (!processingPayment) {
      setOpenPaymentDialog(false);
      setPaymentError("");
      setPaymentSuccess(false);
      setPaymentAmount(0);
    }
  };

  const handleOpenPendingOrders = () => {
    fetchPendingOrders();
    setOpenPendingOrdersDialog(true);
  };

  const handleManualPrescription = () => {
    setIsEditingPrescription(false);
    setPrescriptionForm({
      visitId: null,
      patientId: null,
      patientName: "",
      patientAge: "",
      patientGender: "",
      patientPhone: "",
      doctorName: "",
      doctorId: null,
      visitDate: new Date().toISOString().split('T')[0],
      prescriptions: [],
    });
    setOpenPrescriptionModal(true);
  };

  // Filter products by category
  const filteredProducts = products.filter(product => {
    if (activeFilter === "all") return true;
    if (activeFilter === "OTC") return product.category === "OTC";
    if (activeFilter === "Prescription") return product.category === "Prescription";
    if (activeFilter === "Supplies") return product.category === "Supplies";
    return true;
  });

  const pendingCount = pendingOrders.filter(o => o.paymentStatus === 'pending').length;
  const waitingCount = patients.filter(p => p.statusPrescriptions === 'pending').length;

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
      <Box sx={{ flex: 1, height: "100%", overflow: "auto" }}>
        <Grid container sx={{ height: '100%' }} spacing={3}>

          {/* LEFT - PATIENT QUEUE OR PRESCRIPTION DETAIL */}
          <Grid item size={3} sx={{ height: '100%' }}>
            <Paper sx={{ p: 2, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
              {showPrescriptionDetail ? (
                // Show Prescription Detail View
                <>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" fontWeight={700}>
                      Prescription Detail
                    </Typography>
                    <Box>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => printPrescription(currentPrescriptionDetail)}
                        sx={{ mr: 1 }}
                      >
                        <LocalPrintshop />
                      </IconButton>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={handleBackToQueue}
                        startIcon={<MedicalServices />}
                      >
                        Back to Queue
                      </Button>
                    </Box>
                  </Box>

                  <Box sx={{ flex: 1, overflow: 'auto' }}>
                    <Card sx={{ mb: 2, border: '2px solid #4caf50' }}>
                      <CardContent>
                        <Box display="flex" alignItems="center" gap={1} mb={2}>
                          <CheckCircle color="success" />
                          <Typography fontWeight={600} color="success.main">
                            {currentPrescriptionDetail?.status}
                          </Typography>
                          <Chip
                            label={currentPrescriptionDetail?.filledAt}
                            size="small"
                            variant="outlined"
                          />
                        </Box>

                        <Divider sx={{ my: 1 }} />

                        <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                          Patient Information
                        </Typography>
                        <Typography variant="body2">
                          <strong>Name:</strong> {currentPrescriptionDetail?.patientName}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Age:</strong> {currentPrescriptionDetail?.patientAge}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Gender:</strong> {currentPrescriptionDetail?.patientGender}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Phone:</strong> {currentPrescriptionDetail?.patientPhone}
                        </Typography>

                        <Divider sx={{ my: 1 }} />

                        <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                          Doctor Information
                        </Typography>
                        <Typography variant="body2">
                          <strong>Doctor:</strong> {currentPrescriptionDetail?.doctorName}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Visit Date:</strong> {currentPrescriptionDetail?.visitDate}
                        </Typography>

                        <Divider sx={{ my: 1 }} />

                        <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                          Medications ({currentPrescriptionDetail?.prescriptions?.length || 0} items)
                        </Typography>

                        {currentPrescriptionDetail?.prescriptions?.map((med, idx) => (
                          <Paper key={idx} sx={{ p: 1, mb: 1, bgcolor: '#f5f5f5' }}>
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Typography variant="body2" fontWeight={600}>
                                {med.prescription}
                              </Typography>
                            </Box>
                            <Typography variant="caption" display="block" color="text.secondary">
                              Quantity: {med.kode_jumlah}
                            </Typography>
                            <Typography variant="caption" display="block" sx={{ fontStyle: 'italic', mt: 0.5 }}>
                              S: {med.Signa} {med.dain}
                            </Typography>
                            {med.doctorNote && (
                              <Typography variant="caption" display="block" color="#ff9800">
                                Doctor: {med.doctorNote}
                              </Typography>
                            )}
                            {med.pharmacistNote && (
                              <Typography variant="caption" display="block" color="#2196f3">
                                Pharmacist: {med.pharmacistNote}
                              </Typography>
                            )}
                          </Paper>
                        ))}
                      </CardContent>
                    </Card>
                  </Box>
                </>
              ) : (
                // Show Patient Queue
                <>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" fontWeight={700}>
                      Patient Queue
                    </Typography>
                    <Chip
                      label={`${waitingCount} Waiting`}
                      color="warning"
                      size="small"
                    />
                  </Box>

                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<MedicalServices />}
                    onClick={handleManualPrescription}
                    sx={{ mb: 2 }}
                  >
                    Manual Prescription
                  </Button>

                  <Box sx={{ flex: 1, overflow: 'auto' }}>
                    {patients.map((patient) => (
                      <Card
                        key={patient._id}
                        sx={{
                          mb: 2,
                          cursor: 'pointer',
                          border: activeVisit?._id === patient._id ? '2px solid #4caf50' : '1px solid #e0e0e0',
                          transition: 'all 0.2s',
                          '&:hover': { boxShadow: 3 }
                        }}
                        onClick={() => setActiveVisit(patient)}
                      >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                          <Grid container spacing={1} alignItems="center">
                            <Grid item size={8}>
                              <Box display="flex" justifyContent="space-between" alignItems="start">
                                <Box>
                                  <Typography fontWeight={700}>{patient.patientName}</Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {patient.visitId} • {patient.timeElapsed}
                                  </Typography>
                                  {patient.queueNumber && (
                                    <Typography variant="caption" color="text.secondary" display="block">
                                      Queue #{patient.queueNumber}
                                    </Typography>
                                  )}
                                </Box>
                                {patient.urgent && (
                                  <Chip label="Urgent" color="error" size="small" />
                                )}
                              </Box>
                              <Chip
                                label={patient.doctorName}
                                size="small"
                                variant="outlined"
                                icon={<LocalHospital />}
                              />
                            </Grid>
                            <Grid item size={4} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }} >
                              {patient.prescriptions.length > 0 && (
                                <Chip
                                  label={`${patient.prescriptions.length} items`}
                                  size="small"
                                  color="info"
                                />
                              )}
                              <Button
                                size="small"
                                variant="contained"
                                color="primary"
                                startIcon={<Visibility />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleViewPrescription(patient);
                                }}
                                disabled={patient.prescriptions.length === 0}
                              >
                                View Rx
                              </Button>
                            </Grid>
                          </Grid>
                        </CardContent>
                      </Card>
                    ))}
                  </Box>
                </>
              )}
            </Paper>
          </Grid>

          {/* CENTER - PRODUCT CATALOG */}
          <Grid item size={5} sx={{ height: '100%' }}>
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Box display="flex" justifyContent="space-between" mb={3} flexWrap="wrap" gap={2}>
                <Typography variant="h5" fontWeight={700}>
                  Product Catalog
                </Typography>
                <Box display="flex" gap={2} flexWrap="wrap">
                  <Button
                    variant="outlined"
                    color="warning"
                    onClick={handleOpenPendingOrders}
                    startIcon={<Save />}
                  >
                    Pending Orders ({pendingCount})
                  </Button>
                  <TextField
                    size="small"
                    placeholder="Search medicines..."
                    sx={{ width: 250 }}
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
              <Box sx={{ flex: 1, overflow: 'auto' }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell><b>Product Name</b></TableCell>
                      <TableCell align="center"><b>Stock</b></TableCell>
                      <TableCell align="center"><b>Price</b></TableCell>
                      <TableCell align="center"><b>Action</b></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          <CircularProgress size={40} />
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredProducts.slice(0, 10).map((item) => {
                        const stockValue = item.stock_smallest_unit;
                        const smallestUnitName = item.smallest_unit?.name || 'unit';

                        return (
                          <TableRow key={item._id}>
                            <TableCell>
                              <Typography variant="body2" fontWeight={500}>{item.name}</Typography>
                              <Typography variant="caption" color="text.secondary">SKU: {item.sku}</Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                label={`${stockValue} ${smallestUnitName}`}
                                size="small"
                                color={stockValue <= 0 ? "error" : stockValue < 10 ? "warning" : "success"}
                              />
                            </TableCell>
                            <TableCell align="center">
                              <Typography variant="body2" fontWeight={500}>
                                {formatRupiah(item.selling_price)}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <IconButton
                                color="success"
                                onClick={() => addToCart(item._id)}
                                disabled={stockValue <= 0}
                                size="small"
                              >
                                <AddShoppingCart />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          </Grid>

          {/* RIGHT - CURRENT ORDER CART */}
          <Grid item size={4} sx={{ height: '100%' }}>
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Current Order
                {activeVisit && !showPrescriptionDetail && (
                  <Typography variant="caption" color="text.secondary" component="span" sx={{ ml: 2 }}>
                    for {activeVisit.patientName}
                  </Typography>
                )}
              </Typography>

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
                        position: 'relative'
                      }}
                    >
                      <Box display="flex" justifyContent="space-between" alignItems="start">
                        <Typography fontWeight={600}>{item.productName}</Typography>
                        <IconButton size="small" onClick={() => removeFromCart(item.productId)}>
                          <Close fontSize="small" />
                        </IconButton>
                      </Box>

                      <Box sx={{ mt: 1, mb: 1 }}>
                        <select
                          value={item.unitChosen}
                          onChange={(e) => changeUnit(item.productId, e.target.value)}
                          style={{ width: '100%', padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}
                        >
                          {item.unitOptions.map((unit) => (
                            <option key={unit._id} value={unit._id}>
                              {unit.name} - {formatRupiah(unit.unit_selling_price)}
                            </option>
                          ))}
                        </select>
                      </Box>

                      <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                        {item.unitChosen == "mg" ? (
                          <TextField
                            size="small"
                            type="number"
                            value={localQuantity[item.productId] !== undefined ? localQuantity[item.productId] : item.quantity}
                            onChange={(e) => {
                              const value = e.target.value;
                              setLocalQuantity(prev => ({
                                ...prev,
                                [item.productId]: value === "" ? "" : parseInt(value) || 0
                              }));
                            }}
                            onBlur={(e) => {
                              let finalQuantity = parseInt(e.target.value);
                              if (isNaN(finalQuantity) || finalQuantity <= 0) {
                                finalQuantity = 1;
                              }
                              updateQuantity(item.productId, finalQuantity);
                              setLocalQuantity(prev => {
                                const newState = { ...prev };
                                delete newState[item.productId];
                                return newState;
                              });
                            }}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                e.target.blur();
                              }
                            }}
                            sx={{ width: 120 }}
                            InputProps={{
                              inputProps: { min: 1, step: 1 }
                            }}
                          />
                        ) : (
                          <Box display="flex" alignItems="center" gap={1}>
                            <IconButton size="small" onClick={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}>
                              <Remove fontSize="small" />
                            </IconButton>
                            <Typography fontWeight={600}>{item.quantity}</Typography>
                            <IconButton size="small" onClick={() => updateQuantity(item.productId, item.quantity + 1)}>
                              <Add fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                        <Typography fontWeight={700}>{formatRupiah(item.total_price)}</Typography>
                      </Box>

                      {/* Rounding Checkbox - Only show for mg units or when conversion might need rounding */}
                      {(item.unitChosen == "mg" || item.unitName?.toLowerCase() === "mg") && (
                        <Box display="flex" alignItems="center" gap={1} mt={1}>
                          <Checkbox
                            size="small"
                            checked={item.roundUp || false}
                            onChange={(e) => {
                              const updatedCart = cart.map(cartItem =>
                                cartItem.productId === item.productId
                                  ? { ...cartItem, roundUp: e.target.checked }
                                  : cartItem
                              );
                              setCart(updatedCart);
                            }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            Round up stock deduction
                          </Typography>
                          <Tooltip title="When enabled, stock deduction will be rounded up to ensure sufficient stock is reserved">
                            <span style={{ cursor: 'help' }}>ⓘ</span>
                          </Tooltip>
                        </Box>
                      )}

                      {item.pharmacyNote && (
                        <Typography variant="caption" color="primary" sx={{ mt: 1, display: 'block', fontStyle: 'italic' }}>
                          <NoteAdd sx={{ fontSize: 12, mr: 0.5, verticalAlign: 'middle' }} />
                          Pharmacy: {item.pharmacyNote}
                        </Typography>
                      )}
                    </Paper>
                  ))
                )}
              </Box>

              {/* Rest of your cart footer remains the same */}
              <Box>
                <Divider sx={{ my: 2 }} />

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
                  sx={{ mt: 3, py: 1.5, fontWeight: 700, fontSize: 16 }}
                >
                  PROCESS PAYMENT
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* PRESCRIPTION MODAL */}
      <Dialog
        open={openPrescriptionModal}
        onClose={() => setOpenPrescriptionModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ borderBottom: '1px solid #e0e0e0' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" fontWeight={700}>
              {selectedVisit ? 'Prescription Details' : 'New Prescription'}
            </Typography>
            <IconButton onClick={() => setOpenPrescriptionModal(false)}>
              <Close />
            </IconButton>
          </Box>
          {selectedVisit && (
            <Typography variant="caption" color="text.secondary">
              {selectedVisit.visitId}
            </Typography>
          )}
        </DialogTitle>

        <DialogContent dividers>
          <Grid container spacing={2}>
            {/* Patient Information */}
            <Grid item size={6}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Patient Information
              </Typography>
              <TextField
                fullWidth
                label="Patient Name"
                value={prescriptionForm.patientName}
                onChange={(e) => setPrescriptionForm(prev => ({ ...prev, patientName: e.target.value }))}
                size="small"
                margin="dense"
              />
              <Box display="flex" gap={1}>
                <TextField
                  fullWidth
                  label="Age"
                  value={prescriptionForm.patientAge}
                  onChange={(e) => setPrescriptionForm(prev => ({ ...prev, patientAge: e.target.value }))}
                  size="small"
                  margin="dense"
                />
                <TextField
                  fullWidth
                  label="Gender"
                  value={prescriptionForm.patientGender}
                  onChange={(e) => setPrescriptionForm(prev => ({ ...prev, patientGender: e.target.value }))}
                  size="small"
                  margin="dense"
                />
              </Box>
              <TextField
                fullWidth
                label="Phone"
                value={prescriptionForm.patientPhone}
                onChange={(e) => setPrescriptionForm(prev => ({ ...prev, patientPhone: e.target.value }))}
                size="small"
                margin="dense"
              />
            </Grid>

            {/* Doctor Information */}
            <Grid item size={6}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Prescribing Physician
              </Typography>
              <TextField
                fullWidth
                label="Doctor Name"
                value={prescriptionForm.doctorName}
                onChange={(e) => setPrescriptionForm(prev => ({ ...prev, doctorName: e.target.value }))}
                size="small"
                margin="dense"
              />
              <TextField
                fullWidth
                label="Visit Date"
                type="date"
                value={prescriptionForm.visitDate}
                onChange={(e) => setPrescriptionForm(prev => ({ ...prev, visitDate: e.target.value }))}
                size="small"
                margin="dense"
              />
            </Grid>

            {/* Prescriptions Section */}
            <Grid item size={12}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Prescribed Medications
                {isEditingPrescription && (
                  <Chip label="Editable" size="small" color="warning" icon={<Edit />} sx={{ ml: 1 }} />
                )}
              </Typography>

              {/* Add New Medication - Only show for manual prescriptions */}
              {!isEditingPrescription && (
                <Paper sx={{ p: 2, mb: 2, bgcolor: '#f5f5f5' }}>
                  <Typography variant="caption" fontWeight={600}>Add Medication</Typography>
                  <Box display="flex" gap={1} flexWrap="wrap" mt={1}>
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                      <InputLabel>Product</InputLabel>
                      <Select
                        value={newPrescription.productId}
                        onChange={(e) => {
                          const product = products.find(p => p._id === e.target.value);
                          setNewPrescription({
                            ...newPrescription,
                            productId: e.target.value,
                            productName: product?.name || "",
                          });
                        }}
                        label="Product"
                      >
                        {products.map(p => (
                          <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <TextField
                      size="small"
                      label="Signa (Dosage)"
                      placeholder="3 x 1 cap, pc"
                      value={newPrescription.Signa}
                      onChange={(e) => setNewPrescription(prev => ({ ...prev, Signa: e.target.value }))}
                      sx={{ minWidth: 200 }}
                    />
                    <TextField
                      size="small"
                      label="Quantity"
                      value={newPrescription.kode_jumlah}
                      onChange={(e) => setNewPrescription(prev => ({ ...prev, kode_jumlah: e.target.value || "" }))}
                      sx={{ width: 100 }}
                    />
                    <TextField
                      size="small"
                      label="Quantity"
                      value={newPrescription.dain}
                      onChange={(e) => setNewPrescription(prev => ({ ...prev, dain: e.target.value || "" }))}
                      sx={{ width: 100 }}
                    />
                    <TextField
                      size="small"
                      label="Doctor's Note"
                      value={newPrescription.doctorNote}
                      onChange={(e) => setNewPrescription(prev => ({ ...prev, doctorNote: e.target.value }))}
                      sx={{ minWidth: 200 }}
                      placeholder="Doctor's instructions..."
                    />
                    <Button
                      variant="contained"
                      size="small"
                      onClick={handleAddPrescriptionToForm}
                    >
                      Add
                    </Button>
                  </Box>
                </Paper>
              )}

              {/* Prescriptions List */}
              <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                {prescriptionForm.prescriptions.map((med, idx) => (
                  <Accordion
                    key={idx}
                    expanded={expandedAccordion === `panel${idx}`}
                    onChange={handleAccordionChange(`panel${idx}`)}
                    sx={{ mb: 1 }}
                  >
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', pr: 2 }}>
                        <Box>
                          <Typography fontWeight={600}>{med.prescription} {med.kode_jumlah}</Typography>
                          <Typography fontWeight={600}>{med.Signa} {med.dain}</Typography>
                        </Box>
                        {isEditingPrescription && (
                          <Tooltip title="Remove medication">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemovePrescriptionFromForm(idx);
                              }}
                            >
                              <Close fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Grid container spacing={2}>
                        <Grid item size={12}>
                          <TextField
                            fullWidth
                            label="Medication Name"
                            value={med.prescription}
                            onChange={(e) => handleEditPrescriptionMed(idx, 'prescription', e.target.value)}
                            size="small"
                            disabled={!isEditingPrescription}
                          />
                        </Grid>
                        <Grid item size={3}>
                          <TextField
                            fullWidth
                            label="Signa (Dosage Instructions)"
                            value={med.Signa}
                            onChange={(e) => handleEditPrescriptionMed(idx, 'Signa', e.target.value)}
                            size="small"
                            rows={2}
                            disabled={!isEditingPrescription}
                          />
                        </Grid>
                        <Grid item size={3}>
                          <TextField
                            fullWidth
                            label="Quantity"
                            value={med.kode_jumlah}
                            onChange={(e) => handleEditPrescriptionMed(idx, 'kode_jumlah', e.target.value)}
                            size="small"
                            disabled={!isEditingPrescription}
                          />
                        </Grid>
                        <Grid item size={3}>
                          <TextField
                            fullWidth
                            label="Prescription Status"
                            value={med.status || 'det'}
                            onChange={(e) => handleUpdatePrescriptionStatus(idx, e.target.value)}
                            size="small"
                            disabled={!isEditingPrescription}
                            placeholder="e.g., det, ndet, etc."
                          />
                        </Grid>
                        <Grid item size={3}>
                          <TextField
                            fullWidth
                            label="Dain"
                            value={med.dain}
                            onChange={(e) => handleEditPrescriptionMed(idx, 'dain', e.target.value)}
                            size="small"
                            rows={2}
                            disabled={!isEditingPrescription}
                          />
                        </Grid>
                        <Grid item size={12}>
                          <TextField
                            fullWidth
                            label="Doctor's Note"
                            value={med.doctorNote || ''}
                            onChange={(e) => handleEditPrescriptionMed(idx, 'doctorNote', e.target.value)}
                            size="small"
                            multiline
                            rows={2}
                            placeholder="Doctor's instructions..."
                            disabled={!isEditingPrescription}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <LocalHospital fontSize="small" color="warning" />
                                </InputAdornment>
                              ),
                            }}
                          />
                        </Grid>
                        <Grid item size={12}>
                          <TextField
                            fullWidth
                            label="Pharmacist Note"
                            value={med.pharmacistNote || med.pharmacyNote || ''}
                            onChange={(e) => handleUpdatePharmacistNote(idx, e.target.value)}
                            size="small"
                            multiline
                            rows={2}
                            placeholder="Add pharmacist notes (e.g., substitution, warnings, counseling points)..."
                            disabled={!isEditingPrescription}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <NoteAdd fontSize="small" color="primary" />
                                </InputAdornment>
                              ),
                            }}
                          />
                        </Grid>
                      </Grid>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Box>

              {prescriptionForm.prescriptions.length === 0 && (
                <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                  No medications prescribed
                </Typography>
              )}
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
          <Button onClick={() => setOpenPrescriptionModal(false)} variant="outlined">
            Cancel
          </Button>
          <Button
            onClick={handleFillPrescription}
            variant="contained"
            color="success"
            startIcon={<AddShoppingCart />}
            disabled={prescriptionForm.prescriptions.length === 0}
          >
            Fill Prescription & Add to Cart
          </Button>
        </DialogActions>
      </Dialog>

      {/* PAYMENT DIALOG */}
      <Dialog open={openPaymentDialog} onClose={handleClosePaymentDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={700}>Process Payment</Typography>
        </DialogTitle>
        <DialogContent dividers>
          {paymentError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setPaymentError("")}>
              {paymentError}
            </Alert>
          )}

          {paymentSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Payment successful! Printing receipt...
            </Alert>
          )}

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" gutterBottom fontWeight={600}>Order Summary</Typography>
            <Box display="flex" justifyContent="space-between" mb={1}>
              <Typography>Total Items:</Typography>
              <Typography fontWeight={500}>{cart.reduce((sum, item) => sum + item.quantity, 0)}</Typography>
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
              <Typography variant="h6">Total Test:</Typography>
              <Typography variant="h6" color="primary" fontWeight={700}>{formatRupiah(total)}</Typography>
            </Box>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Box>
            <Typography variant="subtitle1" gutterBottom fontWeight={600}>Customer Information</Typography>
            <TextField
              fullWidth
              label="Customer Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              sx={{ mb: 2 }}
              size="small"
              required
            />
          </Box>

          <Divider sx={{ my: 2 }} />

          <Box>
            <Typography variant="subtitle1" gutterBottom fontWeight={600}>Payment Details</Typography>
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
            <Button onClick={handleClosePaymentDialog} disabled={processingPayment} variant="outlined" sx={{ flex: 1 }}>
              Cancel
            </Button>
            <Button
              variant="contained"
              color="success"
              onClick={processPayment}
              disabled={processingPayment || paymentSuccess || !paymentAmount || Number(paymentAmount) < total}
              startIcon={processingPayment ? <CircularProgress size={20} /> : <Print />}
              sx={{ flex: 2 }}
            >
              {processingPayment ? "Processing..." : "Pay, Complete & Print"}
            </Button>
            <Button
              variant="contained"
              color="success"
              onClick={processPaymentwithoutPrint}
              disabled={processingPayment || paymentSuccess || !paymentAmount || Number(paymentAmount) < total}
              startIcon={processingPayment ? <CircularProgress size={20} /> : <Print />}
              sx={{ flex: 2 }}
            >
              {processingPayment ? "Processing..." : "Pay & Complete"}
            </Button>
          </Box>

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

          <Typography variant="caption" color="text.secondary">
            * "Pay & Complete": Customer pays and receives items immediately
          </Typography>
        </DialogActions>
      </Dialog>

      {/* PENDING ORDERS DIALOG */}
      <Dialog open={openPendingOrdersDialog} onClose={() => setOpenPendingOrdersDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={700}>Pending Orders</Typography>
        </DialogTitle>
        <DialogContent dividers>
          {pendingOrders.length === 0 ? (
            <Typography color="text.secondary" align="center" sx={{ py: 4 }}>No pending orders</Typography>
          ) : (
            pendingOrders.map((order) => (
              <Paper key={order._id} sx={{ p: 2, mb: 2, border: "1px solid #e0e0e0", borderRadius: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                  <Typography fontWeight={600}>{order.transactionNumber}</Typography>
                  <Chip label={getStatusLabel(order.paymentStatus)} color={getStatusColor(order.paymentStatus)} size="small" />
                </Box>
                <Typography variant="body2" color="text.secondary">Customer: {order.customerName}</Typography>
                <Typography variant="body2" color="text.secondary">Date: {new Date(order.transactionDate).toLocaleString('id-ID')}</Typography>
                <Typography variant="body2" fontWeight={600}>Total: {formatRupiah(order.total)}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {order.paymentStatus === 'paid_not_picked' && `Paid: ${formatRupiah(order.paymentAmount)} | Change: ${formatRupiah(order.changeAmount)}`}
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
                      <Button size="small" variant="contained" color="error" onClick={() => updateOrderStatus(order._id, 'cancelled')}>
                        Cancel
                      </Button>
                    </>
                  )}
                  {order.paymentStatus === 'paid_not_picked' && (
                    <Button size="small" variant="contained" color="primary" onClick={() => updateOrderStatus(order._id, 'completed')}>
                      Mark Picked Up
                    </Button>
                  )}
                </Box>
              </Paper>
            ))
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPendingOrdersDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
