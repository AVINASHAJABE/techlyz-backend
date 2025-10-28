const express = require('express');
const router = express.Router();
const Newsletter = require('../models/walkin-model');  // Ensure model is correctly referenced
const jwt = require('jsonwebtoken');


// Create new newsletter
router.post('/newsletters', async (req, res) => {

  const authHeader = req.headers.authorization;

  // Check if the Authorization header is present and starts with 'Bearer'
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const { category, title, description, startDate, endDate, address } = req.body;
     const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        const employerId = decoded.userId;
        console.log(employerId);

    const createdBy=  employerId
    
    const newsletter = new Newsletter({
      category,
      title,
      description,
      startDate,
      endDate,
      createdBy,
      address
    })

    const savedNewsletter = await newsletter.save();
    
    res.status(201).json({
      success: true,
      message: 'Newsletter created successfully',
      data: savedNewsletter,
    });
  } catch (error) {
    console.error('Error saving newsletter:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create newsletter',
      error: error.message,
    });
  }
});

// Get all newsletters
router.get('/newsletters', async (req, res) => {
  try {
    const newsletters = await Newsletter.find({ isActive: true })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'companyName')
      .exec();
    
    res.json({
      success: true,
      data: newsletters,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch newsletters',
      error: error.message,
    });
  }
});

// Get a single newsletter by ID
router.get('/newsletters/:id', async (req, res) => {
  try {
    const { id } = req.params; // Get the ID from the URL parameter

    // Fetch the newsletter by its ID
    const newsletter = await Newsletter.findById(id)
      .populate('createdBy', 'companyName') // Optionally populate the creator's company name
      .exec();

    // If no newsletter is found, return 404
    if (!newsletter) {
      return res.status(404).json({
        success: false,
        message: 'Newsletter not found',
      });
    }

    res.json({
      success: true,
      data: newsletter,
    });
  } catch (error) {
    console.error('Error fetching newsletter:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch newsletter',
      error: error.message,
    });
  }
});


// Update response count
router.post('/newsletters/:id/respond', async (req, res) => {
  const { response } = req.body; // "interested" or "not-interested"

  try {
    const newsletter = await Newsletter.findById(req.params.id);
    if (!newsletter) return res.status(404).json({ message: 'Newsletter not found' });

    if (response === 'interested') {
      newsletter.interestedCount += 1;
    } else if (response === 'not-interested') {
      newsletter.notInterestedCount += 1;
    } else {
      return res.status(400).json({ message: 'Invalid response type' });
    }

    await newsletter.save();

    res.json({
      success: true,
      message: 'Response recorded successfully',
      data: {
        interestedCount: newsletter.interestedCount,
        notInterestedCount: newsletter.notInterestedCount,
      }
    });
  } catch (err) {
    console.error('Error updating response:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get newsletters created by a specific employer
router.get('/newsletters/employer/:employerId', async (req, res) => {
  try {
    const { employerId } = req.params;

    const newsletters = await Newsletter.find({ createdBy: employerId })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'companyName');

    res.json({
      success: true,
      data: newsletters,
    });
  } catch (error) {
    console.error('Error fetching employer newsletters:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch newsletters',
      error: error.message,
    });
  }
});

router.patch('/:walkinId/status', async (req, res) => {
  const { walkinId } = req.params;
  const { status } = req.body;

  try {
    const updatedWalkin = await Newsletter.findByIdAndUpdate(
      walkinId,
      { status },
      { new: true } // return updated document
    );

    if (!updatedWalkin) return res.status(404).json({ message: 'Walkin not found' });

    res.json(updatedWalkin);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update job status' });
  }
});

// PATCH: Update a walk-in newsletter by ID
router.patch('/newsletters/:id/update', async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  try {
    const updatedNewsletter = await Newsletter.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!updatedNewsletter) {
      return res.status(404).json({
        success: false,
        message: 'Walk-in newsletter not found',
      });
    }

    res.json({
      success: true,
      message: 'Walk-in newsletter updated successfully',
      data: updatedNewsletter,
    });
  } catch (error) {
    console.error('Error updating walk-in newsletter:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update walk-in newsletter',
      error: error.message,
    });
  }
});

router.post('/:walkinId/repost', async (req, res) => {
  try {
    const originalWalkin = await Newsletter.findById(req.params.walkinId);

    if (!originalWalkin) {
      return res.status(404).json({ message: "Original Walkin not found" });
    }

    const repostedWalkin = new Newsletter({
      ...originalWalkin.toObject(),
      _id: undefined, // Let MongoDB generate a new ID
      createdAt: new Date(), // Refresh created time
      updatedAt: new Date()
    });

    await repostedWalkin.save();
    res.status(201).json({ message: "Walkin reposted successfully", repostedWalkin });
  } catch (err) {
    console.error("Repost error:", err);
    res.status(500).json({ message: "Failed to repost job" });
  }
});


module.exports = router;
