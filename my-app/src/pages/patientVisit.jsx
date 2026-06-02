import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Box,
    Typography,
    Grid,
    Paper,
    TextField,
    Button,
    IconButton,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Chip,
    Alert,
    Snackbar,
    CircularProgress,
    Divider,
    Card,
    CardContent
} from '@mui/material';
import {
    HistoryEdu as HistoryEduIcon,
    PersonalInjury as PersonalInjuryIcon,
    MonitorHeart as MonitoringIcon,
    Notes as ClinicalNotesIcon,
    Medication as PrescriptionsIcon,
    NoteAlt as NoteAltIcon,
    Person as PersonIcon,
    ReceiptLong as ReceiptLongIcon,
    Security as SecurityIcon,
    Add as AddIcon,
    Delete as DeleteIcon,
    Save as SaveIcon,
    ArrowBack as ArrowBackIcon,
    Payment as PaymentIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import client from '../client';

const StyledPaper = styled(Paper)(({ theme }) => ({
    padding: theme.spacing(4),
    borderRadius: theme.spacing(1.5),
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    border: '1px solid rgba(0,0,0,0.1)',
    backgroundColor: theme.palette.background.paper
}));

const MetricLabel = styled(Typography)(({ theme }) => ({
    fontSize: '10px',
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    marginBottom: theme.spacing(1),
    color: theme.palette.text.secondary
}));

const patientVisit = () => {
    const location = useLocation();
    const navigate = useNavigate();
    
    const [formData, setFormData] = useState({
        patientId: '',
        patientName: '',
        doctorId: '',
        doctorName: '',
        apotekId: '',
        apotekName: '',
        visitDate: new Date().toISOString().split('T')[0],
        appointmentTime: '',
        arrivalTime: '',
        symptoms: [],
        vitalSigns: [],
        diagnosis: [],
        prescriptions: [],
        medicalNotes: '',
        billing: {
            amount: 0,
            paymentStatus: 'pending'
        }
    });

    const [currentSymptom, setCurrentSymptom] = useState({ symptom: '', notes: '' });
    const [currentVital, setCurrentVital] = useState({ heathCheck: '', value: '' });
    const [currentDiagnosis, setCurrentDiagnosis] = useState({ name: '', type: 'primary', notes: '' });
    const [currentPrescription, setCurrentPrescription] = useState({ prescription: '', Signa: '', kode_jumlah: '', notes: '' });
    
    const [loading, setLoading] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [userData, setUserData] = useState(null);

    // Get patient data from navigation state
    useEffect(() => {
        const patientData = location.state?.patientData;
        if (!patientData) {
            navigate('/AddPatient', { state: { fromVisit: true } });
            return;
        }
        if (patientData) {
            setFormData(prev => ({
                ...prev,
                patientId: patientData._id || patientData.id,
                patientName: patientData.patientName
            }));
            setSnackbar({ 
                open: true, 
                message: `Creating visit for patient: ${patientData.patientName}`, 
                severity: 'info' 
            });
        } else {
            const queryParams = new URLSearchParams(location.search);
            const patientId = queryParams.get('patientId');
            if (patientId) {
                fetchPatientById(patientId);
            }
        }
    }, [location]);

    // Fetch current user (doctor) data from token
    useEffect(() => {
        fetchCurrentUser();
    }, []);

    const fetchCurrentUser = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setSnackbar({ open: true, message: 'User not authenticated', severity: 'error' });
                return;
            }

            const response = await client.get(`/getUserById`, {
                params: { token }
            });

            if (response.data.user) {
                const user = response.data.user;
                const responseApotek = await client.get(`/getApotekById?id=${user.apotek}`, {
                    headers: {
                        Authorization: `${token}`,
                    }
                });
                
                setUserData(user);
                setFormData(prev => ({
                    ...prev,
                    doctorId: user._id,
                    doctorName: user.name,
                    apotekId: user.apotek,
                    apotekName: responseApotek.data.name
                }));
            }
        } catch (error) {
            console.error('Error fetching user:', error);
            setSnackbar({ open: true, message: 'Error fetching user data', severity: 'error' });
        }
    };

    const fetchPatientById = async (patientId) => {
        try {
            const response = await client.get(`/patients/${patientId}`);
            if (response.data) {
                setFormData(prev => ({
                    ...prev,
                    patientId: response.data._id,
                    patientName: response.data.patientName
                }));
            }
        } catch (error) {
            console.error('Error fetching patient:', error);
            setSnackbar({ open: true, message: 'Error fetching patient data', severity: 'error' });
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name.includes('.')) {
            const [parent, child] = name.split('.');
            setFormData(prev => ({
                ...prev,
                [parent]: { ...prev[parent], [child]: value }
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    // Symptom handlers - FIXED
    const handleAddSymptom = () => {
        if (currentSymptom.symptom.trim()) {
            const newSymptom = {
                symptom: currentSymptom.symptom,
                notes: currentSymptom.notes
            };
            setFormData(prev => ({
                ...prev,
                symptoms: [...prev.symptoms, newSymptom]
            }));
            setCurrentSymptom({ symptom: '', notes: '' });
        } else {
            setSnackbar({ open: true, message: 'Please enter symptom name', severity: 'warning' });
        }
    };

    const handleRemoveSymptom = (index) => {
        setFormData(prev => ({
            ...prev,
            symptoms: prev.symptoms.filter((_, i) => i !== index)
        }));
    };

    // Vital signs handlers - FIXED
    const handleAddVital = () => {
        if (currentVital.heathCheck && currentVital.value) {
            const newVital = {
                heathCheck: currentVital.heathCheck,
                value: currentVital.value
            };
            setFormData(prev => ({
                ...prev,
                vitalSigns: [...prev.vitalSigns, newVital]
            }));
            setCurrentVital({ heathCheck: '', value: '' });
        } else {
            setSnackbar({ open: true, message: 'Please select health check and enter value', severity: 'warning' });
        }
    };

    const handleRemoveVital = (index) => {
        setFormData(prev => ({
            ...prev,
            vitalSigns: prev.vitalSigns.filter((_, i) => i !== index)
        }));
    };

    // Diagnosis handlers - FIXED
    const handleAddDiagnosis = () => {
        if (currentDiagnosis.name.trim()) {
            const newDiagnosis = {
                name: currentDiagnosis.name,
                type: currentDiagnosis.type,
                notes: currentDiagnosis.notes
            };
            setFormData(prev => ({
                ...prev,
                diagnosis: [...prev.diagnosis, newDiagnosis]
            }));
            setCurrentDiagnosis({ name: '', type: 'primary', notes: '' });
        } else {
            setSnackbar({ open: true, message: 'Please enter diagnosis name', severity: 'warning' });
        }
    };

    const handleRemoveDiagnosis = (index) => {
        setFormData(prev => ({
            ...prev,
            diagnosis: prev.diagnosis.filter((_, i) => i !== index)
        }));
    };

    // Prescription handlers - FIXED
    const handleAddPrescription = () => {
        if (currentPrescription.prescription.trim()) {
            const newPrescription = {
                prescription: currentPrescription.prescription,
                Signa: currentPrescription.Signa,
                kode_jumlah: currentPrescription.kode_jumlah,
                notes: currentPrescription.notes
            };
            setFormData(prev => ({
                ...prev,
                prescriptions: [...prev.prescriptions, newPrescription]
            }));
            setCurrentPrescription({ prescription: '', Signa: '', kode_jumlah: '', notes: '' });
        } else {
            setSnackbar({ open: true, message: 'Please enter prescription name', severity: 'warning' });
        }
    };

    const handleRemovePrescription = (index) => {
        setFormData(prev => ({
            ...prev,
            prescriptions: prev.prescriptions.filter((_, i) => i !== index)
        }));
    };

    // Handle payment and submit
    const handlePaidAndSubmit = async () => {
        // Validate required fields
        if (!formData.patientId) {
            setSnackbar({ open: true, message: 'Patient information is missing', severity: 'error' });
            return;
        }
        
        if (!formData.doctorId) {
            setSnackbar({ open: true, message: 'Doctor information is missing', severity: 'error' });
            return;
        }
        
        if (formData.billing.amount <= 0) {
            setSnackbar({ open: true, message: 'Please enter valid billing amount', severity: 'warning' });
            return;
        }
        
        setLoading(true);

        console.log('Submitting visit with data:', formData);

        try {
            // Update payment status to paid
            const visitData = {
                patientId: formData.patientId,
                doctorId: formData.doctorId,
                apotekId: formData.apotekId,
                visitDate: new Date(formData.visitDate),
                appointmentTime: formData.appointmentTime ? new Date(`${formData.visitDate}T${formData.appointmentTime}`) : null,
                arrivalTime: formData.arrivalTime ? new Date(`${formData.visitDate}T${formData.arrivalTime}`) : null,
                symptoms: formData.symptoms,
                vitalSigns: formData.vitalSigns,
                diagnosis: formData.diagnosis,
                prescriptions: formData.prescriptions,
                medicalNotes: formData.medicalNotes,
                billing: {
                    amount: formData.billing.amount,
                    paymentStatus: 'paid'
                }
            };

            const response = await client.post(`/createVisit`, visitData);
            setSnackbar({ open: true, message: 'Visit recorded and payment completed successfully!', severity: 'success' });
            
            // Reset form after successful submission
            setTimeout(() => {
                navigate('/AddPatient');
            }, 2000);
        } catch (error) {
            console.error('Error saving visit:', error);
            setSnackbar({ open: true, message: 'Error saving visit: ' + (error.response?.data?.error || error.message), severity: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setFormData({
            patientId: formData.patientId,
            patientName: formData.patientName,
            doctorId: formData.doctorId,
            doctorName: formData.doctorName,
            apotekId: formData.apotekId,
            apotekName: formData.apotekName,
            visitDate: new Date().toISOString().split('T')[0],
            appointmentTime: '',
            arrivalTime: '',
            symptoms: [],
            vitalSigns: [],
            diagnosis: [],
            prescriptions: [],
            medicalNotes: '',
            billing: {
                amount: 0,
                paymentStatus: 'pending'
            }
        });
        setCurrentSymptom({ symptom: '', notes: '' });
        setCurrentVital({ heathCheck: '', value: '' });
        setCurrentDiagnosis({ name: '', type: 'primary', notes: '' });
        setCurrentPrescription({ prescription: '', Signa: '', kode_jumlah: '', notes: '' });
    };

    const handleGoBack = () => {
        navigate(-1);
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    return (
        <Box sx={{ backgroundColor: "#f6f8f6", minHeight: "100vh", p: { xs: 2, md: 4 } }}>
            <Box>
                {/* Header */}
                <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
                    <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                            <IconButton onClick={handleGoBack} sx={{ bgcolor: 'rgba(0,0,0,0.05)' }}>
                                <ArrowBackIcon />
                            </IconButton>
                            <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                                Patient Visit Entry
                            </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ color: 'text.secondary', ml: 7 }}>
                            Documenting clinical progress for patient: <strong>{formData.patientName || 'Loading...'}</strong>
                        </Typography>
                    </Box>
                </Box>

                <form>
                    <Grid container spacing={3}>
                        {/* Main Content */}
                        <Grid item size={9}>
                            <Grid container spacing={3}>
                                {/* Visit Overview */}
                                <Grid item size={12}>
                                    <StyledPaper>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                                            <HistoryEduIcon sx={{ color: '#13ec5b' }} />
                                            <Typography variant="h6" fontWeight="bold">
                                                Visit Administrative Overview
                                            </Typography>
                                        </Box>
                                        
                                        {/* Patient Info Card */}
                                        <Card sx={{ mb: 3, p: 2, bgcolor: '#f0f4f1' }}>
                                            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                                Current Patient
                                            </Typography>
                                            <Typography variant="body1" fontWeight="bold">
                                                {formData.patientName}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Patient ID: {formData.patientId}
                                            </Typography>
                                        </Card>
                                        
                                        <Grid container spacing={2}>
                                            <Grid item size={4}>
                                                <TextField
                                                    fullWidth
                                                    label="Visit Date"
                                                    name="visitDate"
                                                    type="date"
                                                    value={formData.visitDate}
                                                    onChange={handleChange}
                                                    InputLabelProps={{ shrink: true }}
                                                    variant="outlined"
                                                    size="small"
                                                />
                                            </Grid>
                                            <Grid item size={4}>
                                                <TextField
                                                    fullWidth
                                                    label="Appointment Time"
                                                    name="appointmentTime"
                                                    type="time"
                                                    value={formData.appointmentTime}
                                                    onChange={handleChange}
                                                    InputLabelProps={{ shrink: true }}
                                                    variant="outlined"
                                                    size="small"
                                                />
                                            </Grid>
                                            <Grid item size={4}>
                                                <TextField
                                                    fullWidth
                                                    label="Arrival Time"
                                                    name="arrivalTime"
                                                    type="time"
                                                    value={formData.arrivalTime}
                                                    onChange={handleChange}
                                                    InputLabelProps={{ shrink: true }}
                                                    variant="outlined"
                                                    size="small"
                                                />
                                            </Grid>
                                        </Grid>
                                    </StyledPaper>
                                </Grid>

                                {/* Symptoms */}
                                <Grid item size={6}>
                                    <StyledPaper sx={{height: '100%'}}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <PersonalInjuryIcon sx={{ color: '#13ec5b' }} />
                                                <Typography variant="h6" fontWeight="bold">
                                                    Symptoms
                                                </Typography>
                                            </Box>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<AddIcon />}
                                                onClick={handleAddSymptom}
                                                sx={{ textTransform: 'none' }}
                                            >
                                                Add Symptom
                                            </Button>
                                        </Box>
                                        
                                        <Box sx={{ mb: 2 }}>
                                            <TextField
                                                fullWidth
                                                label="Symptom Name"
                                                value={currentSymptom.symptom}
                                                onChange={(e) => setCurrentSymptom({ ...currentSymptom, symptom: e.target.value })}
                                                size="small"
                                                sx={{ mb: 1 }}
                                            />
                                            <TextField
                                                fullWidth
                                                label="Notes"
                                                value={currentSymptom.notes}
                                                onChange={(e) => setCurrentSymptom({ ...currentSymptom, notes: e.target.value })}
                                                size="small"
                                                multiline
                                                rows={2}
                                            />
                                        </Box>

                                        <Box sx={{ mt: 2, maxHeight: '200px', overflow: 'auto' }}>
                                            {formData.symptoms.map((symptom, idx) => (
                                                <Card key={idx} sx={{ mb: 1, p: 1 }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                        <Box>
                                                            <Typography variant="body2" fontWeight="bold">{symptom.symptom}</Typography>
                                                            <Typography variant="caption" color="text.secondary">{symptom.notes}</Typography>
                                                        </Box>
                                                        <IconButton size="small" onClick={() => handleRemoveSymptom(idx)}>
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Card>
                                            ))}
                                        </Box>
                                    </StyledPaper>
                                </Grid>

                                {/* Vital Signs */}
                                <Grid item size={6}>
                                    <StyledPaper sx={{height: '100%'}}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <MonitoringIcon sx={{ color: '#13ec5b' }} />
                                                <Typography variant="h6" fontWeight="bold">
                                                    Vital Signs
                                                </Typography>
                                            </Box>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<AddIcon />}
                                                onClick={handleAddVital}
                                                sx={{ textTransform: 'none' }}
                                            >
                                                Add Vital
                                            </Button>
                                        </Box>
                                        
                                        <Grid container spacing={2} sx={{ mb: 2 }}>
                                            <Grid item size={8}>
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    label="Health Check"
                                                    placeholder="e.g., Blood Pressure, Body Temp, Heart Rate"
                                                    value={currentVital.heathCheck}
                                                    onChange={(e) => setCurrentVital({ ...currentVital, heathCheck: e.target.value })}
                                                />
                                            </Grid>
                                            <Grid item size={4}>    
                                                <TextField
                                                    size="small"
                                                    label="Value"
                                                    value={currentVital.value}
                                                    onChange={(e) => setCurrentVital({ ...currentVital, value: e.target.value })}
                                                />
                                            </Grid>
                                        </Grid>

                                        <Box sx={{ mt: 2 }}>
                                            {formData.vitalSigns.map((vital, idx) => (
                                                <Chip
                                                    key={idx}
                                                    label={`${vital.heathCheck}: ${vital.value}`}
                                                    onDelete={() => handleRemoveVital(idx)}
                                                    sx={{ m: 0.5 }}
                                                />
                                            ))}
                                        </Box>
                                    </StyledPaper>
                                </Grid>

                                {/* Diagnosis */}
                                <Grid item size={12}>
                                    <StyledPaper>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <ClinicalNotesIcon sx={{ color: '#13ec5b' }} />
                                                <Typography variant="h6" fontWeight="bold">
                                                    Diagnosis & Assessment
                                                </Typography>
                                            </Box>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<AddIcon />}
                                                onClick={handleAddDiagnosis}
                                                sx={{ textTransform: 'none' }}
                                            >
                                                Add Diagnosis
                                            </Button>
                                        </Box>
                                        
                                        <Grid container spacing={2} sx={{ mb: 2 }}>
                                            <Grid item size={6}>
                                                <TextField
                                                    fullWidth
                                                    label="Diagnosis Name"
                                                    value={currentDiagnosis.name}
                                                    onChange={(e) => setCurrentDiagnosis({ ...currentDiagnosis, name: e.target.value })}
                                                    size="small"
                                                />
                                            </Grid>
                                            <Grid item size={6}>
                                                <FormControl fullWidth size="small">
                                                    <InputLabel>Type</InputLabel>
                                                    <Select
                                                        value={currentDiagnosis.type}
                                                        onChange={(e) => setCurrentDiagnosis({ ...currentDiagnosis, type: e.target.value })}
                                                        label="Type"
                                                    >
                                                        <MenuItem value="primary">Primary</MenuItem>
                                                        <MenuItem value="secondary">Secondary</MenuItem>
                                                        <MenuItem value="differential">Differential</MenuItem>
                                                    </Select>
                                                </FormControl>
                                            </Grid>
                                            <Grid item size={12}>
                                                <TextField
                                                    fullWidth
                                                    label="Notes"
                                                    value={currentDiagnosis.notes}
                                                    onChange={(e) => setCurrentDiagnosis({ ...currentDiagnosis, notes: e.target.value })}
                                                    size="small"
                                                    multiline
                                                    rows={2}
                                                />
                                            </Grid>
                                        </Grid>

                                        <Box sx={{ mt: 2 }}>
                                            {formData.diagnosis.map((diagnosis, idx) => (
                                                <Card key={idx} sx={{ mb: 1, p: 1 }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                        <Box>
                                                            <Typography variant="body2" fontWeight="bold">
                                                                {diagnosis.name} ({diagnosis.type})
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary">{diagnosis.notes}</Typography>
                                                        </Box>
                                                        <IconButton size="small" onClick={() => handleRemoveDiagnosis(idx)}>
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Card>
                                            ))}
                                        </Box>
                                    </StyledPaper>
                                </Grid>

                                {/* Prescriptions */}
                                <Grid item size={12}>
                                    <StyledPaper>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <PrescriptionsIcon sx={{ color: '#13ec5b' }} />
                                                <Typography variant="h6" fontWeight="bold">
                                                    Medical Prescriptions
                                                </Typography>
                                            </Box>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                startIcon={<AddIcon />}
                                                onClick={handleAddPrescription}
                                                sx={{ textTransform: 'none' }}
                                            >
                                                Add Medication
                                            </Button>
                                        </Box>
                                        
                                        <Grid container spacing={2} sx={{ mb: 2 }}>
                                            <Grid size={8}>
                                                <TextField
                                                    fullWidth
                                                    label="Prescription Name"
                                                    value={currentPrescription.prescription}
                                                    onChange={(e) => setCurrentPrescription({ ...currentPrescription, prescription: e.target.value })}
                                                    size="small"
                                                />
                                            </Grid>
                                            <Grid size={4}>
                                                <TextField
                                                    fullWidth
                                                    label="Signa (Instructions)"
                                                    value={currentPrescription.Signa}
                                                    onChange={(e) => setCurrentPrescription({ ...currentPrescription, Signa: e.target.value })}
                                                    size="small"
                                                    placeholder="3x1 after meal"
                                                />
                                            </Grid>
                                            <Grid item size={6}>
                                                <TextField
                                                    fullWidth
                                                    label="Quantity"
                                                    value={currentPrescription.kode_jumlah}
                                                    onChange={(e) => setCurrentPrescription({ ...currentPrescription, kode_jumlah: e.target.value })}
                                                    size="small"
                                                    placeholder="X"
                                                />
                                            </Grid>
                                            <Grid item size={6}>
                                                <TextField
                                                    fullWidth
                                                    label="Notes"
                                                    value={currentPrescription.notes}
                                                    onChange={(e) => setCurrentPrescription({ ...currentPrescription, notes: e.target.value })}
                                                    size="small"
                                                />
                                            </Grid>
                                        </Grid>

                                        <Box sx={{ mt: 2 }}>
                                            {formData.prescriptions.map((prescription, idx) => (
                                                <Card key={idx} sx={{ mb: 1, p: 1 }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                        <Box sx={{ flex: 1 }}>
                                                            <Typography variant="body2" fontWeight="bold">{prescription.prescription}</Typography>
                                                            <Typography variant="caption" display="block">Signa: {prescription.Signa}</Typography>
                                                            <Typography variant="caption" display="block">Quantity: {prescription.kode_jumlah}</Typography>
                                                            {prescription.notes && <Typography variant="caption" color="text.secondary">Notes: {prescription.notes}</Typography>}
                                                        </Box>
                                                        <IconButton size="small" onClick={() => handleRemovePrescription(idx)}>
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Card>
                                            ))}
                                        </Box>
                                    </StyledPaper>
                                </Grid>

                                {/* Medical Notes */}
                                <Grid item size={12}>
                                    <StyledPaper>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                            <NoteAltIcon sx={{ color: '#13ec5b' }} />
                                            <Typography variant="h6" fontWeight="bold">
                                                General Clinical Notes
                                            </Typography>
                                        </Box>
                                        <TextField
                                            fullWidth
                                            name="medicalNotes"
                                            value={formData.medicalNotes}
                                            onChange={handleChange}
                                            placeholder="Summarize patient condition, future recommendations, or internal follow-up instructions..."
                                            multiline
                                            rows={6}
                                            variant="outlined"
                                        />
                                    </StyledPaper>
                                </Grid>
                            </Grid>
                        </Grid>

                        {/* Sidebar */}
                        <Grid item size={3}>
                            <Box sx={{ position: 'sticky', top: 24 }}>
                                {/* Patient & Provider Card */}
                                <StyledPaper sx={{ mb: 3 }}>
                                    <Box sx={{ mb: 3 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                            <PersonIcon sx={{ color: '#13ec5b' }} />
                                            <Typography variant="h6" fontWeight="bold">
                                                Provider Information
                                            </Typography>
                                        </Box>
                                        
                                        <Grid container spacing={2}>
                                            <Grid item size={12}>
                                                <Card sx={{ p: 2, bgcolor: '#f0f4f1' }}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Doctor
                                                    </Typography>
                                                    <Typography variant="body2" fontWeight="bold">
                                                        {userData?.name || formData.doctorName || 'Loading...'}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {userData?.specialization || 'Medical Doctor'}
                                                    </Typography>
                                                </Card>
                                            </Grid>
                                            
                                            <Grid item size={12}>
                                                <Card sx={{ p: 2, bgcolor: '#f0f4f1' }}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Apotek
                                                    </Typography>
                                                    <Typography variant="body2" fontWeight="bold">
                                                        {userData?.apotekId?.name || formData.apotekName || 'Apotek Moro Waras'}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {userData?.apotekId?.code || 'MORO-WARAS-01'}
                                                    </Typography>
                                                </Card>
                                            </Grid>
                                        </Grid>
                                    </Box>

                                    <Divider />

                                    {/* Billing Details */}
                                    <Box sx={{ mt: 3 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                            <ReceiptLongIcon sx={{ color: '#13ec5b' }} />
                                            <Typography variant="h6" fontWeight="bold">
                                                Billing Details
                                            </Typography>
                                        </Box>
                                        
                                        <Grid container spacing={2}>
                                            <Grid item size={12}>
                                                <TextField
                                                    fullWidth
                                                    label="Total Amount"
                                                    name="billing.amount"
                                                    type="number"
                                                    value={formData.billing.amount}
                                                    onChange={handleChange}
                                                    size="small"
                                                    InputProps={{ startAdornment: 'Rp ' }}
                                                />
                                            </Grid>
                                            <Grid item size={12}>
                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    onClick={handlePaidAndSubmit}
                                                    disabled={loading || !formData.patientId}
                                                    startIcon={loading ? <CircularProgress size={20} /> : <PaymentIcon />}
                                                    sx={{
                                                        py: 1.5,
                                                        borderRadius: 2,
                                                        fontWeight: 'bold',
                                                        backgroundColor: '#4caf50',
                                                        '&:hover': { backgroundColor: '#45a049', transform: 'scale(1.02)', transition: 'transform 0.2s' }
                                                    }}
                                                >
                                                    {loading ? 'Processing...' : 'PAID - Complete Visit'}
                                                </Button>
                                            </Grid>
                                        </Grid>
                                    </Box>
                                </StyledPaper>

                                {/* Security Notice */}
                                <Card sx={{ p: 3, bgcolor: '#13ec5b33', borderRadius: 2, textAlign: 'center' }}>
                                    <SecurityIcon sx={{ fontSize: 40, color: '#13ec5b', mb: 1 }} />
                                    <Typography variant="body2" fontWeight="bold" sx={{ mb: 0.5 }}>
                                        Clinical Data Protection
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        This record is encrypted and complies with healthcare privacy standards.
                                    </Typography>
                                </Card>
                            </Box>
                        </Grid>
                    </Grid>
                </form>

                <Snackbar
                    open={snackbar.open}
                    autoHideDuration={6000}
                    onClose={handleCloseSnackbar}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                >
                    <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
                        {snackbar.message}
                    </Alert>
                </Snackbar>
            </Box>
        </Box>
    );
};

export default patientVisit;