const Visit = require('../Model/visitModel');

// Helper function to generate Visit ID
async function generateVisitId() {
    const lastVisit = await Visit.findOne().sort({ createdAt: -1 });
    const lastId = lastVisit ? parseInt(lastVisit.visitId.split('-')[1]) : 0;
    const newId = (lastId + 1).toString().padStart(8, '0');
    return `VIS-${newId}`;
}

// Helper function to generate queue number for today
async function generateQueueNumber(visitDate) {
    const startOfDay = new Date(visitDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(visitDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    const todayVisits = await Visit.countDocuments({
        visitDate: { $gte: startOfDay, $lte: endOfDay }
    });
    
    return todayVisits + 1;
}

// Get all visits
async function getAllVisits(req, res) {
    try {
        const visits = await Visit.find()
            .populate('patientId', 'patientName')
            .populate('doctorId', 'name')
            .populate('apotekId', 'name')
            .sort({ createdAt: -1 });
        res.json(visits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get single visit
async function getVisitById(req, res) {
    try {
        const visit = await Visit.findById(req.params.id)
            .populate('patientId', 'patientName')
            .populate('doctorId', 'name')
            .populate('apotekId', 'name');
        if (!visit) {
            return res.status(404).json({ message: 'Visit not found' });
        }
        res.json(visit);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Create new visit
async function createVisit(req, res) {
    try {
        const visitId = await generateVisitId();
        const queueNumber = await generateQueueNumber(req.body.visitDate || new Date());
        const statusPrescriptions = 'pending'; // Default status for new visits

        console.log('Generated Visit:', req.body);
        
        const visit = new Visit({
            ...req.body,
            visitId,
            queueNumber,
            statusPrescriptions
        });
        
        await visit.save();
        res.status(201).json(visit);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Add this endpoint to your backend
async function getVisitsByPatient(req, res) {
    try {
        const visits = await Visit.find({ patientId: req.params.patientId })
            .populate('doctorId', 'name')
            .sort({ visitDate: -1 });
        res.json(visits);
        console.log('Fetched visit history:', visits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getAllVisits, getVisitById, createVisit, getVisitsByPatient };