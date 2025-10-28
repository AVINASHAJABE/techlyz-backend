const mongoose = require("mongoose");
const newsletterSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['Walk In', 'Campus'],
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  address: {
    type: String,
    // required: true,
    trim: true,
  },
  imageUrl: {
    type: String,
    default: null,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employer',  // Assuming you have a User model for reference
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'hold', 'edit'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  interestedCount: { type: Number, default: 0 },
  notInterestedCount: { type: Number, default: 0 },
 
});

// Indexes for better performance
newsletterSchema.index({ category: 1 });
newsletterSchema.index({ createdAt: -1 });

// Update the `updatedAt` before saving a document
newsletterSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Newsletter = mongoose.model("Newsletter", newsletterSchema);

module.exports = Newsletter;
