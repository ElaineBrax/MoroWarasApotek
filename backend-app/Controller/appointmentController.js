const express = require('express');
const Appointment = require('../Model/appointmentModel');
const jwt = require("jsonwebtoken");
const JWT_KEY = process.env.JWT_KEY;

async function getAppointmentByUser(req, res) {
    const token = req.headers['authorization'];
    const decoded = jwt.verify(token, JWT_KEY);
    const { startDate, endDate } = req.query;

    console.log(new Date(startDate))
    console.log(new Date(endDate + 'T23:59:59.999Z'))
    let query = { 
        userId: decoded.userID, 
        "appointment.date": {
            $gte: new Date(startDate),
            $lte: new Date(endDate + 'T23:59:59.999Z') // Include entire end day
        }
    };

    const getAppointment = await Appointment.findOne(query).sort({ date: 1 });
    console.log(getAppointment)
    return res.status(200).json({appointment: getAppointment}); 
}

async function addAppointmentByUser(req, res) {
    try {
        const token = req.headers['authorization'];
        const decoded = jwt.verify(token, JWT_KEY);
        
        const { patientName, date } = req.body;
        
        // Validation
        if (!patientName || !date) {
            return res.status(400).json({ 
                success: false, 
                message: "Patient name and date are required" 
            });
        }
        
        // Find user's appointment document
        let userAppointments = await Appointment.findOne({ userId: decoded.userID });
        
        if (!userAppointments) {
            // Create new document if user doesn't have one yet
            userAppointments = new Appointment({
                userId: decoded.userID,
                appointment: []
            });
        }
        
        // Add new appointment to the array
        userAppointments.appointment.push({
            date: new Date(date),
            patientName: patientName
        });
        
        await userAppointments.save();
        
        // Get the newly added appointment (last in the array)
        const newAppointment = userAppointments.appointment[userAppointments.appointment.length - 1];
        
        return res.status(201).json({ 
            success: true,
            message: "Appointment created successfully",
            appointment: newAppointment
        });
        
    } catch (error) {
        console.error("Error creating appointment:", error);
        return res.status(500).json({ 
            success: false, 
            message: "Failed to create appointment",
            error: error.message 
        });
    }
}

module.exports = {getAppointmentByUser, addAppointmentByUser}