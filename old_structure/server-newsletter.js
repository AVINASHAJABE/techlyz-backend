console.log("Hello Boys");
const express = require("express");
const cors = require("cors");
const serverNews = express();
const mongoose = require('mongoose');

// Middleware setup
serverNews.use(express.json());
serverNews.use(cors());

// Database connection
mongoose.connect("mongodb://localhost:27017/newsLettersWalkin", {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log("Connected to MongoDB"))
  .catch(err => console.error("MongoDB connection error:", err));

// Newsletter Schema
const newsletterSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: [
      'Walk In',
      'Campus'
    ]
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  imageUrl: {
    type: String,
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  }
});

// Indexes
newsletterSchema.index({ category: 1 });
newsletterSchema.index({ createdAt: -1 });

// Update timestamp before saving
newsletterSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Newsletter = mongoose.model('Newsletter', newsletterSchema);

// API Routes

// Create new newsletter (including startDate and endDate)
serverNews.post('/api/newsletters', async (req, res) => {
  try {
    const { category, title, description, startDate, endDate } = req.body;
    
    // In a real app, you'd get this from authentication
    const createdBy = new mongoose.Types.ObjectId(); // Temporary dummy user ID
    
    const newsletter = new Newsletter({
      category,
      title,
      description,
      startDate,
      endDate,
      createdBy
    });

    const savedNewsletter = await newsletter.save();
    
    res.status(201).json({
      success: true,
      message: 'Newsletter created successfully',
      data: savedNewsletter
    });
  } catch (error) {
    console.error('Error saving newsletter:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create newsletter',
      error: error.message
    });
  }
});

// Get all newsletters
serverNews.get('/api/newsletters', async (req, res) => {
  try {
    const newsletters = await Newsletter.find({ isActive: true })
      .sort({ createdAt: -1 })
      .exec();
    
    res.json({
      success: true,
      data: newsletters
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch newsletters',
      error: error.message
    });
  }
});

// Start server
serverNews.listen(4540, () => {
  console.log("Server started on port 4540");
});
