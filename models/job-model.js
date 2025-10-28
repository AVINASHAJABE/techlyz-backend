const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    companyName: { type: String },
    role: { type: String, required: true },
    location: { type: String, required: true },
    openings: { type: Number, required: true },
    responseCount: {
      type: Number,
      default: 0,
    },
    jobApplicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    salary: {
      type: String,
      required: true
    },
    companyDetails: { type: String, required: true },
    responsibilities: { type: String, required: true },
    jobcategory: {
      type: String,
      // required: true
    },
    qualifications: [
      {
        degree: String,
        specialization: String
      }
    ],
    experience: {
      type: String,
      enum: ["Fresher", "1+ year", "3+ years", "5+ years", "10+ years", "15+ years"],
      required: true
    },
    status: {
      type: String,
      default: 'active'
    },
    aggregateMarks: { type: String, required: true },
    department: {type: String},
    technicalSkills: { type: [String], required: true },
    additionalSkills: { type: [String] },
    emailid: { type: [String], required: true },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId, // This will store the employer ID
      ref: 'Employer', // Reference to the Employer model
      required: true
    }
   
  },
  { timestamps: true }
);

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;




