import React, { useState, useEffect, useCallback } from 'react';
import {
    Container,
    Box,
    Typography,
    Grid,
    Paper,
    TextField,
    FormControl,
    RadioGroup,
    FormControlLabel,
    Radio,
    Select,
    MenuItem,
    InputLabel,
    Button,
    Chip,
    Alert,
    LinearProgress,
    Stack,
    Tooltip,
    Snackbar,
    Autocomplete,
    CircularProgress,
    Accordion,
    AccordionSummary,
    AccordionDetails,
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
    DialogContentText,
    DialogActions
} from '@mui/material';
import {
    Badge as BadgeIcon,
    MonitorHeart as MonitorHeartIcon,
    ContactMail as ContactMailIcon,
    HistoryEdu as HistoryEduIcon,
    Warning as WarningIcon,
    Info as InfoIcon,
    VerifiedUser as VerifiedUserIcon,
    Save as SaveIcon,
    Cancel as CancelIcon,
    Search as SearchIcon,
    ExpandMore as ExpandMoreIcon,
    History as HistoryIcon,
    Visibility as VisibilityIcon,
    MedicalInformation as MedicalInformationIcon,
    CheckCircle as CheckCircleIcon,
    PersonAdd as PersonAddIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { debounce } from 'lodash';
import client from "../client";
import { useNavigate } from 'react-router-dom';

// Styled components for custom styling
const StyledPaper = styled(Paper)(({ theme }) => ({
    padding: theme.spacing(4),
    borderRadius: theme.spacing(1.5),
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    border: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper
}));

const StyledChip = styled(Chip)(({ theme }) => ({
    fontWeight: 'bold',
    fontSize: '10px',
    height: '24px',
    backgroundColor: theme.palette.error.light,
    color: theme.palette.error.contrastText
}));

const MetricLabel = styled(Typography)(({ theme }) => ({
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    marginBottom: theme.spacing(0.5),
    color: theme.palette.text.secondary
}));

const AddPatient = () => {
    const [formData, setFormData] = useState({
        mrn: '',
        dateOfBirth: '',
        patientName: '',
        gender: '',
        bloodType: '',
        height: '',
        weight: '',
        email: '',
        phone: '',
        address: '',
        allergies: '',
        congenitalDisorders: ''
    });

    const [allergiesList, setAllergiesList] = useState([]);
    const [congenitalList, setCongenitalList] = useState([]);
    const [bmiWidth, setBmiWidth] = useState(0);
    const [bmiCategory, setBmiCategory] = useState('');
    const [bmiColor, setBmiColor] = useState('');
    const [bmiValue, setBmiValue] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchLoading, setSearchLoading] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [patientOptions, setPatientOptions] = useState([]);
    const [currentPatientId, setCurrentPatientId] = useState(null);
    const [searchValue, setSearchValue] = useState('');
    const [visitHistory, setVisitHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [expandedHistory, setExpandedHistory] = useState(false);
    const [saveOnlyDialog, setSaveOnlyDialog] = useState(false);
    const [saveAndContinueDialog, setSaveAndContinueDialog] = useState(false);
    const [savedPatientData, setSavedPatientData] = useState(null);
    const navigate = useNavigate();

    // Fetch all patients for autocomplete
    const fetchPatients = useCallback(async (searchTerm) => {
        if (!searchTerm || searchTerm.length < 2) {
            setPatientOptions([]);
            return;
        }

        setSearchLoading(true);
        try {
            const response = await client.get(`/getAllPatients`);
            const patients = response.data;
            const filtered = patients.filter(patient =>
                patient.patientName.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setPatientOptions(filtered);
        } catch (error) {
            console.error('Error fetching patients:', error);
        } finally {
            setSearchLoading(false);
        }
    }, []);

    // Fetch visit history for a patient
    const fetchVisitHistory = async (patientId) => {
        setLoadingHistory(true);
        try {
            const response = await client.get(`/getVisitsByPatient/${patientId}`);
            setVisitHistory(response.data);
            console.log('Fetched visit history:', response.data);
        } catch (error) {
            console.error('Error fetching visit history:', error);
            setVisitHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    };

    // Debounced search
    const debouncedFetchPatients = useCallback(
        debounce((searchTerm) => {
            fetchPatients(searchTerm);
        }, 500),
        [fetchPatients]
    );

    useEffect(() => {
        debouncedFetchPatients(searchValue);
        return () => {
            debouncedFetchPatients.cancel();
        };
    }, [searchValue, debouncedFetchPatients]);

    // Calculate BMI
    const calculateBMI = (height, weight) => {
        if (height && weight && height > 0 && weight > 0) {
            const heightInMeters = height / 100;
            const bmiVal = weight / (heightInMeters * heightInMeters);
            return parseFloat(bmiVal.toFixed(1));
        }
        return null;
    };

    const getBMICategoryAndColor = (bmiVal) => {
        if (!bmiVal) {
            setBmiCategory('');
            setBmiColor('#9e9e9e');
            setBmiWidth(0);
            return;
        }

        if (bmiVal < 18.5) {
            setBmiCategory('Underweight');
            setBmiColor('#ffc107');
        } else if (bmiVal >= 18.5 && bmiVal <= 24.9) {
            setBmiCategory('Normal weight');
            setBmiColor('#4caf50');
        } else if (bmiVal >= 25 && bmiVal <= 29.9) {
            setBmiCategory('Overweight');
            setBmiColor('#ff9800');
        } else if (bmiVal >= 30 && bmiVal <= 34.9) {
            setBmiCategory('Obesity Class I');
            setBmiColor('#f44336');
        } else if (bmiVal >= 35 && bmiVal <= 39.9) {
            setBmiCategory('Obesity Class II');
            setBmiColor('#d32f2f');
        } else {
            setBmiCategory('Severe Obesity');
            setBmiColor('#b71c1c');
        }

        const maxBMI = 40;
        const percentage = (bmiVal / maxBMI) * 100;
        setBmiWidth(Math.min(percentage, 100));
    };

    // Update BMI when height or weight changes
    useEffect(() => {
        const height = parseFloat(formData.height);
        const weight = parseFloat(formData.weight);
        const bmiVal = calculateBMI(height, weight);
        setBmiValue(bmiVal);
        getBMICategoryAndColor(bmiVal);
    }, [formData.height, formData.weight]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Handle allergy input
    const handleAllergyKeyPress = (e) => {
        if (e.key === 'Enter' && formData.allergies.trim()) {
            e.preventDefault();
            const newAllergy = formData.allergies.trim();
            if (!allergiesList.some(a => a.allergen === newAllergy)) {
                setAllergiesList([...allergiesList, { allergen: newAllergy }]);
                setFormData(prev => ({ ...prev, allergies: '' }));
            }
        }
    };

    const handleDeleteAllergy = (allergyToDelete) => {
        setAllergiesList(allergiesList.filter(a => a.allergen !== allergyToDelete.allergen));
    };

    // Handle congenital disorder input
    const handleCongenitalKeyPress = (e) => {
        if (e.key === 'Enter' && formData.congenitalDisorders.trim()) {
            e.preventDefault();
            const newCondition = formData.congenitalDisorders.trim();
            if (!congenitalList.some(c => c.condition === newCondition)) {
                setCongenitalList([...congenitalList, { condition: newCondition }]);
                setFormData(prev => ({ ...prev, congenitalDisorders: '' }));
            }
        }
    };

    const handleDeleteCongenital = (conditionToDelete) => {
        setCongenitalList(congenitalList.filter(c => c.condition !== conditionToDelete.condition));
    };

    // Handle patient selection from autocomplete
    const handlePatientSelect = async (event, patient) => {
        if (patient) {
            setCurrentPatientId(patient._id);
            setFormData({
                mrn: patient.mrn || '',
                dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.split('T')[0] : '',
                patientName: patient.patientName,
                gender: patient.gender || '',
                bloodType: patient.bloodType || '',
                height: patient.bodyHeight || '',
                weight: patient.bodyWeight || '',
                email: patient.email || '',
                phone: patient.phone || '',
                address: patient.address || '',
                allergies: '',
                congenitalDisorders: ''
            });
            setAllergiesList(patient.allergies || []);
            setCongenitalList(patient.congenitalDisorder || []);
            
            // Fetch visit history for this patient
            await fetchVisitHistory(patient._id);

            setSnackbar({
                open: true,
                message: `Patient "${patient.patientName}" loaded. ${visitHistory.length} previous visits found.`,
                severity: 'info'
            });
        }
    };

    // Save patient data only (without navigating)
    const handleSaveOnly = async () => {
        setLoading(true);
        
        const patientData = {
            patientName: formData.patientName,
            dateOfBirth: formData.dateOfBirth,
            gender: formData.gender,
            bloodType: formData.bloodType,
            bodyHeight: parseFloat(formData.height) || 0,
            bodyWeight: parseFloat(formData.weight) || 0,
            email: formData.email,
            phone: formData.phone,
            address: formData.address,
            allergies: allergiesList,
            congenitalDisorder: congenitalList
        };

        try {
            let savedPatient;
            if (currentPatientId) {
                // Update existing patient
                const response = await client.put(`/updatePatient/${currentPatientId}`, patientData);
                savedPatient = response.data;
                setSnackbar({ 
                    open: true, 
                    message: `Patient "${savedPatient.patientName}" updated successfully!`, 
                    severity: 'success' 
                });
            } else {
                // Add new patient
                const response = await client.post(`/addPatient`, patientData);
                savedPatient = response.data;
                setCurrentPatientId(savedPatient._id);
                setFormData(prev => ({ ...prev, mrn: savedPatient.mrn || '' }));
                setSnackbar({ 
                    open: true, 
                    message: `Patient "${savedPatient.patientName}" saved successfully! You can now continue with diagnosis.`, 
                    severity: 'success' 
                });
            }
            
            setSavedPatientData(savedPatient);
            setSaveOnlyDialog(false);
            
            // Refresh patient options
            if (searchValue) {
                fetchPatients(searchValue);
            }
        } catch (error) {
            if (error.response?.status === 409) {
                setSnackbar({ open: true, message: 'Patient already exists! Use search to find and update.', severity: 'error' });
            } else {
                setSnackbar({ open: true, message: `Error: ${error.response?.data?.error || 'Something went wrong'}`, severity: 'error' });
            }
        } finally {
            setLoading(false);
        }
    };

    // Save and navigate to PatientVisit
    const handleSaveAndContinue = async () => {
        setLoading(true);

        const patientData = {
            patientName: formData.patientName,
            dateOfBirth: formData.dateOfBirth,
            gender: formData.gender,
            bloodType: formData.bloodType,
            bodyHeight: parseFloat(formData.height) || 0,
            bodyWeight: parseFloat(formData.weight) || 0,
            email: formData.email,
            phone: formData.phone,
            address: formData.address,
            allergies: allergiesList,
            congenitalDisorder: congenitalList
        };

        try {
            let savedPatient;
            if (currentPatientId) {
                // Update existing patient
                const response = await client.put(`/updatePatient/${currentPatientId}`, patientData);
                savedPatient = response.data;
                setSnackbar({ open: true, message: 'Patient updated successfully!', severity: 'success' });
            } else {
                // Add new patient
                const response = await client.post(`/addPatient`, patientData);
                savedPatient = response.data;
                setSnackbar({ open: true, message: 'Patient added successfully!', severity: 'success' });
            }

            setTimeout(() => {
                handleClear();
                navigate('/PatientVisit', { 
                    state: { 
                        patientData: {
                            _id: savedPatient._id,
                            patientName: savedPatient.patientName,
                            patientId: savedPatient.patientId
                        }
                    }
                });
            }, 2000);
        } catch (error) {
            if (error.response?.status === 409) {
                setSnackbar({ open: true, message: 'Patient already exists! Use search to find and update.', severity: 'error' });
            } else if (error.response?.status === 404 && !currentPatientId) {
                try {
                    const response = await client.post(`/addPatient`, patientData);
                    setSnackbar({ open: true, message: 'Patient added successfully!', severity: 'success' });
                    setTimeout(() => {
                        handleClear();
                        navigate('/PatientVisit', { 
                            state: { 
                                patientData: {
                                    _id: response.data._id,
                                    patientName: response.data.patientName,
                                    patientId: response.data.patientId
                                }
                            }
                        });
                    }, 2000);
                } catch (postError) {
                    setSnackbar({ open: true, message: `Error: ${postError.response?.data?.error || 'Something went wrong'}`, severity: 'error' });
                }
            } else {
                setSnackbar({ open: true, message: `Error: ${error.response?.data?.error || 'Something went wrong'}`, severity: 'error' });
            }
        } finally {
            setLoading(false);
        }
    };

    // Handle Save button click (shows dialog)
    const handleSaveClick = () => {
        if (!formData.patientName) {
            setSnackbar({ 
                open: true, 
                message: 'Please enter patient name before saving', 
                severity: 'warning' 
            });
            return;
        }
        setSaveOnlyDialog(true);
    };

    // Handle Continue Diagnose button click
    const handleContinueClick = () => {
        if (!formData.patientName) {
            setSnackbar({ 
                open: true, 
                message: 'Please enter patient name before continuing', 
                severity: 'warning' 
            });
            return;
        }
        setSaveAndContinueDialog(true);
    };

    // Clear form
    const handleClear = () => {
        setFormData({
            mrn: '',
            dateOfBirth: '',
            patientName: '',
            gender: '',
            bloodType: '',
            height: '',
            weight: '',
            email: '',
            phone: '',
            address: '',
            allergies: '',
            congenitalDisorders: ''
        });
        setAllergiesList([]);
        setCongenitalList([]);
        setCurrentPatientId(null);
        setBmiValue(null);
        setBmiCategory('');
        setSearchValue('');
        setPatientOptions([]);
        setVisitHistory([]);
        setExpandedHistory(false);
    };

    const handleCancel = () => {
        handleClear();
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    return (
        <Box sx={{ backgroundColor: "#f6f8f6", minHeight: "100vh", p: { xs: 2, md: 6 } }}>
            <Box>
                {/* Header Section */}
                <Box sx={{ mb: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
                    <Box>
                        <MetricLabel sx={{ color: 'primary.main' }}>
                            Apotek Moro Waras Registry
                        </MetricLabel>
                        <Typography variant="h3" sx={{ fontWeight: 'bold', mt: 1, fontSize: { xs: '2rem', md: '2.5rem' } }}>
                            New Patient Entry
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                            Please ensure all medical records are double-verified before submission.
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                        <Button
                            variant="outlined"
                            onClick={handleCancel}
                            sx={{
                                px: 4,
                                py: 1.5,
                                borderRadius: 2,
                                fontWeight: 'bold'
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="contained"
                            onClick={handleSaveClick}
                            disabled={loading}
                            startIcon={<SaveIcon />}
                            sx={{
                                px: 4,
                                py: 1.5,
                                borderRadius: 2,
                                fontWeight: 'bold',
                                boxShadow: 3,
                                backgroundColor: '#4caf50',
                                '&:hover': {
                                    backgroundColor: '#45a049',
                                    transform: 'scale(1.02)',
                                    transition: 'transform 0.2s'
                                }
                            }}
                        >
                            {loading ? <CircularProgress size={24} /> : 'Save Patient'}
                        </Button>
                        <Button
                            variant="contained"
                            onClick={handleContinueClick}
                            disabled={loading}
                            startIcon={<MedicalInformationIcon />}
                            sx={{
                                px: 6,
                                py: 1.5,
                                borderRadius: 2,
                                fontWeight: 'bold',
                                boxShadow: 3,
                                '&:hover': {
                                    transform: 'scale(1.02)',
                                    transition: 'transform 0.2s'
                                }
                            }}
                        >
                            {loading ? <CircularProgress size={24} /> : 'Continue Diagnose'}
                        </Button>
                    </Box>
                </Box>

                <form>
                    <Grid container spacing={3}>
                        {/* Section: Personal Information */}
                        <Grid item size={8}>
                            <StyledPaper sx={{ height: '100%' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                                    <BadgeIcon color="primary" />
                                    <Typography variant="h6" fontWeight="bold">
                                        Personal Identification
                                    </Typography>
                                </Box>
                                <Grid container spacing={3}>
                                    <Grid item size={6}>
                                        <TextField
                                            fullWidth
                                            label="Medical Record Number (MRN)"
                                            name="mrn"
                                            value={formData.mrn}
                                            onChange={handleChange}
                                            placeholder="MRN-2024-XXXX"
                                            variant="outlined"
                                            size="medium"
                                            disabled
                                        />
                                    </Grid>
                                    <Grid item size={6}>
                                        <TextField
                                            fullWidth
                                            label="Date of Birth"
                                            name="dateOfBirth"
                                            type="date"
                                            value={formData.dateOfBirth}
                                            onChange={handleChange}
                                            InputLabelProps={{ shrink: true }}
                                            variant="outlined"
                                        />
                                    </Grid>
                                    <Grid item size={12}>
                                        <Autocomplete
                                            freeSolo
                                            options={patientOptions}
                                            getOptionLabel={(option) => option.patientName || option}
                                            loading={searchLoading}
                                            value={formData.patientName}
                                            onInputChange={(event, newValue) => {
                                                setSearchValue(newValue);
                                                setFormData(prev => ({ ...prev, patientName: newValue }));
                                            }}
                                            onChange={handlePatientSelect}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Patient Name"
                                                    placeholder="e.g. John Doe"
                                                    variant="outlined"
                                                    required
                                                    InputProps={{
                                                        ...params.InputProps,
                                                        endAdornment: (
                                                            <>
                                                                {searchLoading ? <CircularProgress color="inherit" size={20} /> : null}
                                                                {params.InputProps.endAdornment}
                                                            </>
                                                        ),
                                                    }}
                                                />
                                            )}
                                        />
                                    </Grid>
                                    <Grid item size={12}>
                                        <FormControl component="fieldset">
                                            <MetricLabel component="legend">Gender</MetricLabel>
                                            <RadioGroup
                                                row
                                                name="gender"
                                                value={formData.gender}
                                                onChange={handleChange}
                                                sx={{ flexWrap: 'wrap', gap: 1 }}
                                            >
                                                <FormControlLabel value="male" control={<Radio />} label="Male" />
                                                <FormControlLabel value="female" control={<Radio />} label="Female" />
                                                <FormControlLabel value="prefer_not_to_say" control={<Radio />} label="N/A" />
                                            </RadioGroup>
                                        </FormControl>
                                    </Grid>
                                </Grid>
                            </StyledPaper>
                        </Grid>

                        {/* Section: Physical Stats */}
                        <Grid item size={4}>
                            <StyledPaper>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                                    <MonitorHeartIcon color="primary" />
                                    <Typography variant="h6" fontWeight="bold">
                                        Physical Vitals
                                    </Typography>
                                </Box>
                                <Stack spacing={3}>
                                    <FormControl fullWidth>
                                        <InputLabel>Blood Type</InputLabel>
                                        <Select
                                            name="bloodType"
                                            value={formData.bloodType}
                                            onChange={handleChange}
                                            label="Blood Type"
                                        >
                                            <MenuItem value="A">A</MenuItem>
                                            <MenuItem value="B">B</MenuItem>
                                            <MenuItem value="AB">AB</MenuItem>
                                            <MenuItem value="O">O</MenuItem>
                                            <MenuItem value="Unknown">Unknown</MenuItem>
                                        </Select>
                                    </FormControl>

                                    <Grid container spacing={2}>
                                        <Grid item size={6}>
                                            <TextField
                                                fullWidth
                                                label="Height (cm)"
                                                name="height"
                                                type="number"
                                                value={formData.height}
                                                onChange={handleChange}
                                                placeholder="170"
                                                variant="outlined"
                                            />
                                        </Grid>
                                        <Grid item size={6}>
                                            <TextField
                                                fullWidth
                                                label="Weight (kg)"
                                                name="weight"
                                                type="number"
                                                value={formData.weight}
                                                onChange={handleChange}
                                                placeholder="65"
                                                variant="outlined"
                                            />
                                        </Grid>
                                    </Grid>

                                    <Box sx={{ p: 2, bgcolor: 'primary.light', borderRadius: 2 }}>
                                        <MetricLabel sx={{ color: 'primary.contrastText' }}>
                                            BMI Indicator {bmiValue && `(${bmiValue} - ${bmiCategory})`}
                                        </MetricLabel>
                                        <LinearProgress
                                            variant="determinate"
                                            value={bmiWidth}
                                            sx={{
                                                height: 8,
                                                borderRadius: 1,
                                                bgcolor: 'rgba(255,255,255,0.5)',
                                                '& .MuiLinearProgress-bar': {
                                                    bgcolor: bmiColor
                                                }
                                            }}
                                        />
                                        <Typography variant="caption" sx={{ mt: 1, display: 'block', color: 'primary.contrastText' }}>
                                            Stats will auto-calculate BMI upon save.
                                        </Typography>
                                    </Box>
                                </Stack>
                            </StyledPaper>
                        </Grid>

                        {/* Section: Contact Details */}
                        <Grid item size={4}>
                            <StyledPaper sx={{ height: '100%' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                                    <ContactMailIcon color="primary" />
                                    <Typography variant="h6" fontWeight="bold">
                                        Contact Channel
                                    </Typography>
                                </Box>
                                <Stack spacing={3}>
                                    <TextField
                                        fullWidth
                                        label="Email Address"
                                        name="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="patient@example.com"
                                        variant="outlined"
                                    />
                                    <TextField
                                        fullWidth
                                        label="Phone Number"
                                        name="phone"
                                        type="tel"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="+62 812-XXXX-XXXX"
                                        variant="outlined"
                                    />
                                    <TextField
                                        fullWidth
                                        label="Residential Address"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        placeholder="Full street address, city, and postal code"
                                        multiline
                                        rows={3}
                                        variant="outlined"
                                    />
                                </Stack>
                            </StyledPaper>
                        </Grid>

                        {/* Section: Medical History */}
                        <Grid item size={8}>
                            <StyledPaper>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                                    <HistoryEduIcon color="primary" />
                                    <Typography variant="h6" fontWeight="bold">
                                        Clinical History
                                    </Typography>
                                </Box>
                                <Stack spacing={3}>
                                    <Box>
                                        <MetricLabel>Allergies (Press Enter to add)</MetricLabel>
                                        <Box sx={{ position: 'relative' }}>
                                            <TextField
                                                fullWidth
                                                name="allergies"
                                                value={formData.allergies}
                                                onChange={handleChange}
                                                onKeyPress={handleAllergyKeyPress}
                                                placeholder="e.g. Peanuts, Penicillin, Latex"
                                                variant="outlined"
                                                InputProps={{
                                                    endAdornment: (
                                                        <Tooltip title="Warning: Allergies can be severe">
                                                            <WarningIcon color="error" sx={{ mr: 1 }} />
                                                        </Tooltip>
                                                    )
                                                }}
                                            />
                                        </Box>
                                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                                            {allergiesList.map((allergy, idx) => (
                                                <StyledChip
                                                    key={idx}
                                                    label={allergy.allergen}
                                                    onDelete={() => handleDeleteAllergy(allergy)}
                                                />
                                            ))}
                                        </Box>
                                    </Box>

                                    <Box>
                                        <MetricLabel>Congenital Disorders (Press Enter to add)</MetricLabel>
                                        <TextField
                                            fullWidth
                                            name="congenitalDisorders"
                                            value={formData.congenitalDisorders}
                                            onChange={handleChange}
                                            onKeyPress={handleCongenitalKeyPress}
                                            placeholder="List any known conditions from birth..."
                                            multiline
                                            rows={4}
                                            variant="outlined"
                                        />
                                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                                            {congenitalList.map((condition, idx) => (
                                                <Chip
                                                    key={idx}
                                                    label={condition.condition}
                                                    onDelete={() => handleDeleteCongenital(condition)}
                                                    color="info"
                                                    size="small"
                                                />
                                            ))}
                                        </Box>
                                    </Box>

                                    <Alert severity="info" icon={<InfoIcon />} sx={{ borderRadius: 2 }}>
                                        Ensure to note the severity of any recorded allergies in the patient's digital chart after initial registration.
                                    </Alert>
                                </Stack>
                            </StyledPaper>
                        </Grid>

                        {/* Visit History Section - Only shown when patient is selected */}
                        {currentPatientId && (
                            <Grid item size={12}>
                                <StyledPaper>
                                    <Accordion 
                                        expanded={expandedHistory} 
                                        onChange={() => setExpandedHistory(!expandedHistory)}
                                        sx={{ 
                                            boxShadow: 'none', 
                                            '&:before': { display: 'none' },
                                            backgroundColor: 'transparent'
                                        }}
                                    >
                                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <HistoryIcon color="primary" />
                                                <Typography variant="h6" fontWeight="bold">
                                                    Visit History
                                                </Typography>
                                                {visitHistory.length > 0 && (
                                                    <Chip 
                                                        label={`${visitHistory.length} visits`} 
                                                        size="small" 
                                                        color="primary" 
                                                        variant="outlined"
                                                    />
                                                )}
                                            </Box>
                                        </AccordionSummary>
                                        <AccordionDetails>
                                            {loadingHistory ? (
                                                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                                                    <CircularProgress />
                                                </Box>
                                            ) : visitHistory.length === 0 ? (
                                                <Alert severity="info">
                                                    No previous visit records found for this patient.
                                                </Alert>
                                            ) : (
                                                <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                                                    <Table stickyHeader size="small">
                                                        <TableHead>
                                                            <TableRow>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Visit ID</strong></TableCell>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Visit Date</strong></TableCell>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Doctor</strong></TableCell>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Diagnosis</strong></TableCell>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Prescription</strong></TableCell>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Amount</strong></TableCell>
                                                                <TableCell sx={{textAlign:"center"}}><strong>Status</strong></TableCell>
                                                            </TableRow>
                                                        </TableHead>
                                                        <TableBody>
                                                            {visitHistory.map((visit) => (
                                                                <TableRow key={visit._id} hover>
                                                                    <TableCell sx={{textAlign:"center"}}>
                                                                        <Typography variant="body2" fontWeight="medium">
                                                                            {visit.visitId}
                                                                        </Typography>
                                                                    </TableCell>
                                                                    <TableCell sx={{textAlign:"center"}}>
                                                                        {formatDate(visit.visitDate)}
                                                                    </TableCell>
                                                                    <TableCell sx={{textAlign:"center"}}>
                                                                        {visit.doctorId?.name || 'N/A'}
                                                                    </TableCell>
                                                                    <TableCell sx={{textAlign:"center"}}>
                                                                        {visit.diagnosis && visit.diagnosis.length > 0 ? (
                                                                            <Box>
                                                                                {visit.diagnosis.map((diag, idx) => (
                                                                                    <Typography key={idx} variant="caption" display="block">
                                                                                        {diag.name}
                                                                                    </Typography>
                                                                                ))}
                                                                            </Box>
                                                                        ) : (
                                                                            'N/A'
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell  sx={{textAlign:"center"}}>
                                                                        {visit.prescriptions && visit.prescriptions.length > 0 ? (
                                                                            <Box>
                                                                                {visit.prescriptions.map((presc, idx) => (
                                                                                    <Typography key={idx} variant="caption" display="block">
                                                                                        {presc.prescription}
                                                                                    </Typography>
                                                                                ))}
                                                                            </Box>
                                                                        ) : (
                                                                            'N/A'
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell  sx={{textAlign:"center"}}>
                                                                        {formatCurrency(visit.billing?.amount || 0)}
                                                                    </TableCell>
                                                                    <TableCell  sx={{textAlign:"center"}}>
                                                                        <Chip
                                                                            label={visit.billing?.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                                                                            size="small"
                                                                            color={visit.billing?.paymentStatus === 'paid' ? 'success' : 'warning'}
                                                                            sx={{ fontWeight: 'bold', fontSize: '10px' }}
                                                                        />
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            )}
                                        </AccordionDetails>
                                    </Accordion>
                                </StyledPaper>
                            </Grid>
                        )}
                    </Grid>
                </form>

                {/* Save Only Dialog */}
                <Dialog
                    open={saveOnlyDialog}
                    onClose={() => setSaveOnlyDialog(false)}
                >
                    <DialogTitle>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <SaveIcon color="primary" />
                            <Typography variant="h6">Save Patient Data</Typography>
                        </Box>
                    </DialogTitle>
                    <DialogContent>
                        <DialogContentText>
                            Would you like to save the patient data without proceeding to diagnosis?
                            <br /><br />
                            <strong>Patient Name:</strong> {formData.patientName || 'Not entered'}<br />
                            <strong>MRN:</strong> {formData.mrn || 'Auto-generated after save'}<br />
                            <strong>Action:</strong> Data will be saved but you will stay on this page.
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setSaveOnlyDialog(false)} color="inherit">
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleSaveOnly} 
                            variant="contained" 
                            color="primary"
                            startIcon={<CheckCircleIcon />}
                        >
                            Save Patient
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Save and Continue Dialog */}
                <Dialog
                    open={saveAndContinueDialog}
                    onClose={() => setSaveAndContinueDialog(false)}
                >
                    <DialogTitle>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <MedicalInformationIcon color="primary" />
                            <Typography variant="h6">Continue to Diagnosis</Typography>
                        </Box>
                    </DialogTitle>
                    <DialogContent>
                        <DialogContentText>
                            Save patient data and proceed to diagnosis page?
                            <br /><br />
                            <strong>Patient Name:</strong> {formData.patientName || 'Not entered'}<br />
                            <strong>Action:</strong> Data will be saved and you will be redirected to the Patient Visit page.
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setSaveAndContinueDialog(false)} color="inherit">
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleSaveAndContinue} 
                            variant="contained" 
                            color="primary"
                            startIcon={<MedicalInformationIcon />}
                        >
                            Save & Continue
                        </Button>
                    </DialogActions>
                </Dialog>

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

export default AddPatient;