const jwt = require("jsonwebtoken");
const Patient = require("../Model/patientModel");
const JWT_KEY = process.env.JWT_KEY

// Helper function to generate patient ID
async function generatePatientId() {
  const lastPatient = await Patient.findOne().sort({ createdAt: -1 });
  const lastId = lastPatient ? parseInt(lastPatient.patientId.split('-')[1]) : 0;
  const newId = (lastId + 1).toString().padStart(6, '0');
  return `PAT-${newId}`;
}

// Helper function to generate MRN
async function generateMRN() {
  const lastPatient = await Patient.findOne().sort({ createdAt: -1 });
  const lastMrn = lastPatient && lastPatient.mrn ? parseInt(lastPatient.mrn.split('-')[1]) : 0;
  const newMrn = (lastMrn + 1).toString().padStart(8, '0');
  return `MRN-${newMrn}`;
}

// API Endpoints

// Search patient by name (GET)
async function searchPatientByName(req, res) {
  try {
    const { patientName } = req.query;
    if (!patientName) {
      return res.status(400).json({ error: 'Patient name is required' });
    }
    
    const patient = await Patient.findOne({ 
      patientName: { $regex: new RegExp(`^${patientName}$`, 'i') } 
    });
    
    if (patient) {
      res.json(patient);
    } else {
      res.status(404).json({ message: 'Patient not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all patients
async function getAllPatients(req, res) {
  try {
    const patients = await Patient.find().sort({ createdAt: -1 });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get single patient by ID
async function getPatientById(req, res) {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Add new patient (POST)
async function addPatient(req, res) {
  try {
    const { patientName } = req.body;
    
    // Check if patient already exists
    const existingPatient = await Patient.findOne({ 
      patientName: { $regex: new RegExp(`^${patientName}$`, 'i') } 
    });
    
    if (existingPatient) {
      return res.status(409).json({ 
        message: 'Patient already exists',
        patient: existingPatient 
      });
    }
    
    // Generate IDs
    const patientId = await generatePatientId();
    const mrn = await generateMRN();
    
    console.log(req.body);
    const patient = new Patient({
      ...req.body,
      patientId,
      mrn,
    });
    
    await patient.save();
    res.status(201).json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update patient (PUT)
async function updatePatient(req, res) {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }
    
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  searchPatientByName,
  getAllPatients,
  getPatientById,
  addPatient,
  updatePatient
};