const mongoose = require('mongoose');


const userSchema = new mongoose.Schema({
    firstname: { type: String, trim: true },
    lastname: { type: String, trim: true },
    emailid: { type: String, unique: true, trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'] },
    password: { type: String, minlength: 6 },
    number: { type: String, unique: true, match: [/^\d{10}$/, 'Please enter a valid 10-digit mobile number'] },
    degree: { 
      type: String, 
      trim: true
  },
  branch: { 
      type: String, 
      trim: true
  },
  passingYear: { 
      type: String,
      match: [/^\d{4}$/, 'Year must be 4 digits']
  },
  board: { 
      type: String, 
      trim: true
  },
  photo: { type: String },
  cv: { type: String },
  percentage: { 
      type: String,
      match: [/^\d{1,3}(\.\d{1,2})?%?$/, 'Enter valid percentage (e.g., 85 or 92.5%)']
  },
      
  jobStatus: {
    type: String,
  },
    
      skills: { type: [String], default: [] }, // Add this line for skills

      education: [{
        qualification: String,
        university: String,
        passingYear: String
    }],

    personalDetails: [{
      dateOfBirth: { type: Date },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      country: { type: String, trim: true },
      gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say'] },
      maritalStatus: { type: String, enum: ['Single', 'Married', 'Divorced', 'Widowed'] }
    }]
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;