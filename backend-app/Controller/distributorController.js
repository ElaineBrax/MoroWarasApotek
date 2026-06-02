const express = require('express');
const router = express.Router();
const Distributor = require('../Model/distributorModel');

// Get distributors with pagination and search
async function getDistributors(req, res) {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        
        const skip = (page - 1) * limit;
        
        // Build search query
        const searchQuery = {
            $or: [
                { name: { $regex: search, $options: 'i' } },
                { address: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ]
        };
        
        // Get total count for pagination
        const total = await Distributor.countDocuments(searchQuery);
        
        // Get distributors with pagination
        const distributors = await Distributor.find(searchQuery)
            .sort({ name: 1 })
            .skip(skip)
            .limit(limit);
        
        res.json({
            distributors,
            total
        });
        
    } catch (error) {
        console.error('Error fetching distributors:', error);
        res.status(500).json({ 
            message: 'Failed to fetch distributors'
        });
    }
};

async function getDistributorSearch(req, res){
    try {
        const { q } = req.query;
        const distibutorSearch = await Distributor.find({ name: { $regex: q, $options: "i" } });
        if (!distibutorSearch || distibutorSearch.length === 0) {
            return res.status(404).json({ message: 'Distributor not found' });
        }
        return res.status(200).json({ distributors: distibutorSearch });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching distibutor' });
    }
    
}

// Add new distributor
async function addDistributor(req, res){
    try {
        const { name, address, phone } = req.body;
        
        // Validation
        if (!name || !address || !phone) {
            return res.status(400).json({ 
                message: 'All fields are required' 
            });
        }
        
        // Create new distributor
        const newDistributor = new Distributor({
            name,
            address,
            phone
        });
        
        await newDistributor.save();
        
        res.status(201).json({
            message: 'Distributor added successfully',
            distributor: newDistributor
        });
        
    } catch (error) {
        console.error('Error adding distributor:', error);
        res.status(500).json({ 
            message: 'Failed to add distributor'
        });
    }
};

// Update distributor
async function updateDistributor(req, res) {
    try {
        const { name, address, phone } = req.body;
        const distributorId = req.params.id;
        
        // Validation
        if (!name || !address || !phone) {
            return res.status(400).json({ 
                message: 'All fields are required' 
            });
        }
        
        // Update distributor
        const updatedDistributor = await Distributor.findByIdAndUpdate(
            distributorId,
            { name, address, phone },
            { new: true, runValidators: true }
        );
        
        if (!updatedDistributor) {
            return res.status(404).json({ 
                message: 'Distributor not found' 
            });
        }
        
        res.json({
            message: 'Distributor updated successfully',
            distributor: updatedDistributor
        });
        
    } catch (error) {
        console.error('Error updating distributor:', error);
        res.status(500).json({ 
            message: 'Failed to update distributor'
        });
    }
};

// Get single distributor by ID (for detail page)
async function getDistributorById(req, res) {
    try {
        const distributor = await Distributor.findById(req.params.id);
        
        if (!distributor) {
            return res.status(404).json({ 
                message: 'Distributor not found' 
            });
        }
        
        res.json({ distributor });
        
    } catch (error) {
        console.error('Error fetching distributor:', error);
        res.status(500).json({ 
            message: 'Failed to fetch distributor'
        });
    }
};

module.exports = {getDistributors, addDistributor, updateDistributor, getDistributorById, getDistributorSearch};