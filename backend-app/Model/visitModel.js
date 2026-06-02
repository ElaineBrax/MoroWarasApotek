// models/PatientVisit.js
const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema({
    visitId: { type: String, required: true, unique: true },  // VIS-202400001
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    apotekId: { type: mongoose.Schema.Types.ObjectId, ref: 'Apotek', required: true },
    visitDate: { type: Date, required: true, default: Date.now },
    queueNumber: { type: Number },
    appointmentTime: { type: Date },  // "09:00 AM"
    arrivalTime: { type: Date },
    symptoms: [{
        symptom: String,
        notes: String
    }],
    vitalSigns: [{
        heathCheck: String,  
        value: String,       
    }],
    diagnosis: [{
        name: { type: String, required: true },
        type: { type: String, enum: ['primary', 'secondary', 'differential'] },
        notes: String,
    }],
    prescriptions: [{
        prescription: { type: String, required: true },
        Signa: String,  // e.g., "Take one tablet twice daily"
        kode_jumlah: String,  // e.g., 30 tablets
        notes: String,
    }],
    statusPrescriptions: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    medicalNotes: {type: { type: String, enum: ['primary', 'secondary', 'differential'] },
        type: String,
    },
    billing: {
        amount: { type: Number, default: 0 },
        paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    },
}, {
    timestamps: true,
});


module.exports = mongoose.model('Visit', visitSchema);