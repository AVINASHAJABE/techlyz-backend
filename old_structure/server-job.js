console.log("Hello Boys");
const express = require("express");
const cors = require("cors")
const serverJob = express();
const mongoose = require('mongoose');
serverJob.use(express.json()); // ✅ Middleware to parse JSON body
serverJob.use(cors()); // ✅ Enable CORS for frontend


serverJob.listen(4040,()=>{
    console.log("Server Started");
})

mongoose.connect("mongodb://localhost:27017/jobDatabase", {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Connected to MongoDB"))
  .catch(err => console.error("MongoDB connection error:", err)); 

  const jobSchema = new mongoose.Schema(
    {
      companyName: { type: String, required: true},
      role: { type: String, required: true },  // Role/Designation
      location: { type: String, required: true },  // Location
      openings: { type: Number, required: true },  // No. of Openings
      salary: { type: String, required: true },  // Salary (String to allow ranges like "50K - 70K")
      companyDetails: { type: String, required: true },  // Company Details
      responsibilities: { type: String, required: true },  // Responsibilities (Textarea)
      
      qualifications: {
        degree: { type: String, enum: ["Diploma","Bachelors", "Masters"], required: true },  // Degree (Dropdown)
        branch: { type: String, enum: [
          'Computer Science',
          'IT',
          'Mechanical',
          'Automobile',
          'Marine',
          'Petroleum',
          'Electronics & Telecommunication',
          'Electrical',
        ], required: true },  // Branch (Dropdown)
      },

      experience: {
        type: String,
        enum: ["Fresher", "1 year", "2 years", "3 years", "5 years+", "10 years+"],
        required: true },
      aggregateMarks: { type: String, required: true },  // Aggregate marks (String to support GPA or Percentage)
      technicalSkills: { type: [String], required: true },  // Array of technical skills
      additionalSkills: { type: [String] },  // Array of additional skills (Optional)
      emailid: { type: [String], required: true },  // Array of additional skills (Optional)
    },
    { timestamps: true } // ✅ Auto add createdAt and updatedAt
  );
  
  const Job = mongoose.model("Job", jobSchema);
  module.exports = Job;


  serverJob.post("/jobData", async (req, res) => {
    try {
        const job = new Job({
            companyName: req.body.companyName,
            role: req.body.role,
            location: req.body.location,
            openings: req.body.openings,
            salary: req.body.salary,
            companyDetails: req.body.companyDetails,
            responsibilities: req.body.responsibilities,
            experience: req.body.experience,

            qualifications: {
              degree: req.body.degree, // e.g. "Bachelors"
              branch: req.body.branch, // e.g. "Computer Science"
            },

            aggregateMarks: req.body.aggregateMarks, 
            technicalSkills: req.body.technicalSkills.split(","), // Convert comma-separated string to array
            additionalSkills: req.body.additionalSkills ? req.body.additionalSkills.split(",") : [], // Optional
            emailid: req.body.emailid
        });

        // Save job data to MongoDB
        await job.save();
        console.log("Job Posted:", job);

        // Send a success response
        res.status(201).json({ message: "Job posted successfully!", job });
    } catch (error) {
        console.error("Error saving job:", error);
        res.status(400).json({ error: error.message });
    }
});

serverJob.get('/jobDetails', async (req, res) => {
    try {
        const jobDetails = await Job.find(); // Fetch all users from MongoDB
        const count = await Job.countDocuments();
      res.json({
        jobs: jobDetails,  // Array of job documents
        totalJobs: count
      });
        
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

// Make sure your backend route uses _id
serverJob.get('/jobDetails/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id); // Fetch ONE job by ID
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch job" });
  }
});












