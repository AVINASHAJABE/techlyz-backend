const express = require('express');
const router = express.Router();
const Job = require('../models/job-model');
const jwt = require('jsonwebtoken');
const verifyJobseekerToken = require('../middleware/verifyJobseekerToken');
const nodemailer = require('nodemailer');
require('dotenv').config();
const User = require('../models/student-model.js');
const FRONTEND_URL = process.env.FRONTEND_URL;
const BACKEND_LOCAL_URL = process.env.BACKENDDEV_URL;
const path = require('path');
const fs = require('fs');

// const transporter = nodemailer.createTransport({
//   host: 'smtp.gmail.com',
//   port: 465,
//   secure: true, // Secure connection for Gmail
//   auth: {
//     user: process.env.EMAIL_USER, // your Gmail address
//     pass: process.env.EMAIL_PASS, // your Gmail app password
//   },
// });

router.post('/jobData', async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    const employerId = decoded.userId;

    

    const job = new Job({
      companyName: req.body.companyName,
      role: req.body.role,
      location: req.body.location,
      openings: req.body.openings,
      salary: req.body.salary,
      // jobcategory: req.body.jobcategory,
      companyDetails: req.body.companyDetails,
      responsibilities: req.body.responsibilities,
      experience: req.body.experience,
      qualifications: req.body.qualifications, 
      aggregateMarks: req.body.aggregateMarks,
      technicalSkills: req.body.technicalSkills.split(",").map(skill => skill.trim()),
      additionalSkills: req.body.additionalSkills ? req.body.additionalSkills.split(",").map(skill => skill.trim()) : [],
      emailid: req.body.emailid.split(",").map(email => email.trim()),
      postedBy: employerId, // ✅ Set employer ID from decoded JWT
     
    });

    await job.save();
    console.log("Job Posted:", job);
    res.status(201).json({ message: "Job posted successfully!", job });
  } catch (error) {
    console.error("Error saving job:", error);
    res.status(400).json({ error: error.message });
  }
});


// GET all jobs
router.get('/jobDetails', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const { branch, qualification, location, experience } = req.query;

  const filter = {};

  if (branch) filter.role = { $regex: branch, $options: 'i' };
  if (qualification) filter['qualifications.degree'] = { $regex: qualification, $options: 'i' };
  if (location) filter.location = { $regex: location, $options: 'i' };
  if (experience) filter.experience = { $regex: experience, $options: 'i' };
  
  try {
    const jobDetails = await Job.find(filter)
      .populate('postedBy', 'companyName photo')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalJobs = await Job.countDocuments(filter);
    const totalPages = Math.ceil(totalJobs / limit);

    res.json({
      jobs: jobDetails,
      totalJobs,
      currentPage: page,
      totalPages
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
});


// GET job by ID
router.get('/jobDetails/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch job" });
  }
});



router.get('/employer/jobspecific', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Total count (for pagination UI)
    const totalJobs = await Job.countDocuments({ postedBy: decoded.userId });

    // Paginated job fetch
    const jobDetails = await Job.find({ postedBy: decoded.userId })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }); // Optional: newest jobs first

    res.json({
      jobs: jobDetails,
      totalJobs,
      currentPage: page,
      totalPages: Math.ceil(totalJobs / limit)
    });

  } catch (error) {
    console.error("Error fetching employer jobs:", error);
    res.status(500).json({ error: "Failed to fetch employer jobs" });
  }
});

router.get('/employer/jobspecific/admin/:employerId', async (req, res) =>{
  try {
     const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;


  const{ employerId } = req.params;
  const totalJobs = await Job.countDocuments({ postedBy: employerId });
  const jobDetails = await Job.find({postedBy: employerId})
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }); // Optional: newest jobs first
    res.status(200).json({
    jobs: jobDetails,
    currentPage: page,
    totalPages: Math.ceil(totalJobs / limit)
  })
    
  } catch (error) {
     console.error("Error fetching employer jobs:", error); 
    res.status(500).json({error: "Failed to fetch"})
  }
  
 
})



// router.post('/jobDetails/:id/respond', verifyJobseekerToken, async (req, res) => {
//   try {
//     const job = await Job.findById(req.params.id).populate('postedBy');
//     if (!job) return res.status(404).json({ message: 'Job not found' });

//     if (!job.jobApplicants.includes(req.userId)) {
//       job.jobApplicants.push(req.userId);
//     }

//     job.responseCount += 1;

//     await job.save();

//     const employerEmail = job.postedBy.emailId;

//     const transporter = nodemailer.createTransport({
//       service: 'Gmail',
//       auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
//     });

//     const jobseekerDetails = req.body.jobseekerDetails;

//     const mailOptions = {
//       from: process.env.EMAIL_USER,
//       to: employerEmail,
//       subject: `New Applicant for ${job.role}!`,
//       html: `
//         <h2>New Applicant Details</h2>

//         <p>Name: ${jobseekerDetails.name}</p>
//         <p>Email: ${jobseekerDetails.emailid}</p>
//         <p>Skills: ${jobseekerDetails.skills.join(', ')}</p>
//         <p>Number: ${jobseekerDetails.number}</p>
//         <p>Branch: ${jobseekerDetails.branch}</p>
//         <p>Degree: ${jobseekerDetails.degree}</p>
//         <p>Message: ${jobseekerDetails.message}</p>
//         <p>For More details log in to url <a href="${FRONTEND_URL}/employer-login" target="_blank">
//         Login
//       </a></p>
//       `
//     };

//     await transporter.sendMail(mailOptions);

//     res.json({
//       success: true,
//       message: 'Application response recorded and Application Sent!',
//       updatedResponseCount: job.responseCount,
//     });
//   } catch (err) {
//     console.error('Error updating job response count:', err);
//     res.status(500).json({ success: false, message: 'Server error' });
//   }
// });

router.post('/jobDetails/:id/respond', verifyJobseekerToken, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('postedBy');
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const alreadyApplied = job.jobApplicants.includes(req.userId);
    
    if (!alreadyApplied) {
      job.jobApplicants.push(req.userId);
      job.responseCount += 1;
      await job.save();
    }

    // Only send email if this is a new application
    if (!alreadyApplied) {
      const employerEmail = job.postedBy.emailId;
      // const transporter = nodemailer.createTransport({
      //   service: 'Gmail',
      //   auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
      // });

      const transporter = nodemailer.createTransport({
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true, // Secure connection for Gmail
        auth: {
          user: process.env.EMAIL_JOBAPP, // your Gmail address
          pass: process.env.EMAIL_PASS_HOSTINGER, // your Gmail app password
        },
        // logger: true,
        // debug: true // Turn on for debugging
      });
      
      // transporter.verify(function(error, success) {
      //   if (error) {
      //     console.error("SMTP Verification Error:", error);
      //   } else {
      //     console.log("SMTP Server is ready to send emails");
      //   }
      // });

      const jobseekerDetails = req.body.jobseekerDetails;
      const jobseeker = await User.findById(req.userId); // Fetch from DB
      const mailOptions = {
        from: `"Techlyz Careers" <${process.env.EMAIL_JOBAPP}>`,
        to: employerEmail,
        subject: `New Applicant for ${job.role}!`,
        html: `
          <h2>New Applicant Details</h2>
          <p>Name: ${jobseekerDetails.name}</p>
          <p>Email: ${jobseekerDetails.emailid}</p>
          <p>Skills: ${jobseekerDetails.skills.join(', ')}</p>
          <p>Number: ${jobseekerDetails.number}</p>
          <p>Branch: ${jobseekerDetails.branch}</p>
          <p>Degree: ${jobseekerDetails.specialization}</p>
          <p>Message: ${jobseekerDetails.message}</p>
      
          <p>CV:  
          ${jobseeker.cv
  ? `<a href="${BACKEND_LOCAL_URL}/api/student/download/cv/${path.basename(jobseeker.cv)}" target="_blank">Download CV</a>`
  : 'Not uploaded'}
  </p>
          <p>For More details log in to url <a href="${FRONTEND_URL}/employer-login" target="_blank">
          Login
          </a></p>
          <p>Regards, Techlyz.com</p>
        `
      };

      await transporter.sendMail(mailOptions);
    }

    res.json({
      success: true,
      message: alreadyApplied ? 'Already applied' : 'Application response recorded and Application Sent!',
      updatedResponseCount: job.responseCount,
      alreadyApplied
    });
  } catch (err) {
    console.error('Error updating job response count:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/:jobId/applicants', async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId).populate('jobApplicants'); // Populate applicant details

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const applicants = job.jobApplicants || [];
    console.log("job applied", applicants);

    res.json({
      applicants,
      totalApplicants: applicants.length
    });
  } catch (err) {
    console.error('Error fetching applicants:', err);
    res.status(500).json({ message: 'Server error' });
  }
});


// Express route example
router.patch('/:jobId/status', async (req, res) => {
  const { jobId } = req.params;
  const { status } = req.body;

  try {
    const updatedJob = await Job.findByIdAndUpdate(
      jobId,
      { status },
      { new: true } // return updated document
    );

    if (!updatedJob) return res.status(404).json({ message: 'Job not found' });

    res.json(updatedJob);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update job status' });
  }
});

// PATCH /api/jobs/:jobId — update a job post
router.patch('/:jobId/update', async (req, res) => {
  const { jobId } = req.params;
  const updatedData = req.body;

  try {
    const updatedJob = await Job.findByIdAndUpdate(jobId, updatedData, {
      new: true,
      runValidators: true,
    });

    if (!updatedJob) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.status(200).json(updatedJob);
  } catch (err) {
    console.error('Error updating job:', err);
    res.status(500).json({ message: 'Failed to update job' });
  }
});

router.get('/appliedJobs', verifyJobseekerToken, async (req, res) => {
  try {
    const jobseekerId = req.userId; // From verifyJobseekerToken middleware

    const appliedJobs = await Job.find({
      jobApplicants: jobseekerId
    }).select('_id');

    const appliedJobIds = appliedJobs.map(job => job._id);

    res.status(200).json(appliedJobIds);
  } catch (error) {
    console.error('Error fetching applied jobs:', error);
    res.status(500).json({ message: 'Failed to retrieve applied jobs' });
  }
});

router.post('/:jobId/repost', async (req, res) => {
  try {
    const originalJob = await Job.findById(req.params.jobId);

    if (!originalJob) {
      return res.status(404).json({ message: "Original job not found" });
    }

    const repostedJob = new Job({
      ...originalJob.toObject(),
      _id: undefined, // Let MongoDB generate a new ID
      createdAt: new Date(), // Refresh created time
      updatedAt: new Date()
    });

    await repostedJob.save();
    res.status(201).json({ message: "Job reposted successfully", repostedJob });
  } catch (err) {
    console.error("Repost error:", err);
    res.status(500).json({ message: "Failed to repost job" });
  }
});

router.get('/search', async (req, res) => {
  try {
    const { branch, qualification, location, page = 1, limit = 10 } = req.query;

    const conditions = [];

    if (branch) {
      conditions.push({ role: { $regex: branch, $options: 'i' } });
    }

    if (qualification) {
      conditions.push({ 'qualifications.degree': { $regex: qualification, $options: 'i' } });
    }

    if (location) {
      conditions.push({ location: { $regex: location, $options: 'i' } });
    }

    const query = conditions.length > 0 ? { $and: conditions } : {};

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalJobs = await Job.countDocuments(query);
    const totalPages = Math.ceil(totalJobs / limit);

    res.json({
      jobs,
      totalJobs,
      currentPage: parseInt(page),
      totalPages
    });
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: "Server error" });
  }
});




module.exports = router;
