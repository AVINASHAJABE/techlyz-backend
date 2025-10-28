// routes/employerRoutes.js
const express = require('express');
const router = express.Router();
const Employer = require('../models/employer-model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
const FRONTEND_URL = process.env.FRONTEND_URL;


const transporter = nodemailer.createTransport({
  host: 'smtp.hostinger.com',
  port: 465,
  secure: true, // Secure connection for Gmail
  auth: {
    user: process.env.EMAIL_NOREPLY, // your Gmail address
    pass: process.env.EMAIL_PASS_HOSTINGER, // your Gmail app password
  },
  // logger: true,
  // debug: true // Turn on for debugging
});

const storageEmp = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './employer/uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const uploadEmp = multer({ storage: storageEmp });


// Employer photo upload
router.patch(
  '/update/empusers/:id/photoupload',
  uploadEmp.single('photo'), // field name must match frontend input
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No photo uploaded' });
      }

      // Step 1: Find the existing user to get old photo path
      const existingUser = await Employer.findById(req.params.id);
      if (!existingUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Step 2: Delete old photo if it exists
      if (existingUser.photo && fs.existsSync(existingUser.photo)) {
        fs.unlink(existingUser.photo, (err) => {
          if (err) {
            console.warn('⚠️ Failed to delete old photo:', err.message);
          } else {
            console.log('✅ Old photo deleted:', existingUser.photo);
          }
        });
      }

      // Step 3: Update user with new photo path
      existingUser.photo = req.file.path;
      await existingUser.save();

      res.json({ message: 'Photo updated successfully', user: existingUser });
    } catch (error) {
      console.error('Error uploading photo:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Employer registration route
router.post("/employerData", async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    const employer = new Employer({
      companyName: req.body.companyName,
      companyUrl: req.body.companyUrl,
      contactPerson: req.body.contactPerson,
      emailId: req.body.emailId,
      contactNo: req.body.contactNo,
      country: req.body.country,
      state: req.body.state,
      district: req.body.district,
      city: req.body.city,
      companyDetails: req.body.companyDetails,
      employees: req.body.employees,
      password: hashedPassword
    });

    // Save employer data to MongoDB
    await employer.save();

    if (req.body.emailId) {
      const mailOptions = {
        from: `Techlyz <${process.env.EMAIL_NOREPLY}>`,
        to: req.body.emailId,
        subject: 'Welcome to techlyz.com!',
        html: `
        <h1>Dear ${req.body.contactPerson},</h1>

        <h2>Greetings from Techlyz!</h2>
            <p>You are successfully registered with techlyz.com. Please do not share your login ID and password details with anyone. </p>
            <p>Here are your details:</p>
            <ul>
                <li>Name: ${req.body.contactPerson}</li>
                <li>Number: ${req.body.contactNo}</li>
                <li>Log in ID: ${req.body.emailId}</li>
            </ul>
            <ul>
                <li>Register and connect with job-ready tech talent</li>
                <li>Post unlimited jobs effortlessly—internships to full-time</li>
                <li>Hire freshers and experienced candidates across India</li>
                <li>Contribute in the mission to give lakhs of tech graduates their first break</li>
            </ul>
            <p>for any queries please reach out to us at employer@techlyz.com</p>
            <p>for advertisement contact at advertise@techlyz.com</p>
            <p>Thanks & Regards,</p>
            <p>TEAM techlyz.com</p>
        `,
      };

      await transporter.sendMail(mailOptions);
      console.log("Welcome email sent to:", req.body.emailId);
    }

    // Send a success response
    res.status(201).json({ message: "Employer data saved successfully!", employer });
  } catch (error) {
    console.error("Error saving user:", error);
    res.status(400).json({ error: error.message });
  }
});

// Employer login route
router.post('/login', async (req, res) => {
  try {
    const { emailId, password } = req.body;
    if (!emailId || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const user = await Employer.findOne({ emailId });
    if (!user) {
      return res.status(401).json({ error: "Invalid Credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid Credentials" });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        companyName: user.companyName,
        emailId: user.emailId
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Employer profile route
router.get('/profile', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'fallback_secret'
    );

    const employerProfile = await Employer.findById(decoded.userId).select("-password"); // Don't return password
    // console.log("employer profiles are:",employerProfile);

    if (!employerProfile) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(employerProfile); // Send user data back to frontend
    
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(401).json({ error: "Invalid token" });
  }
});

// PATCH request to update specific employer's profile
router.patch("/profile/:id", async (req, res) => {
  console.log("PATCH request received for ID:", req.params.id); // Log the ID
  const { id } = req.params;
  const updateFields = req.body;
  console.log(updateFields);

  try {
    const updatedEmployer = await Employer.findByIdAndUpdate(id, updateFields, {
      new: true,
    });

    if (!updatedEmployer) {
      return res.status(404).json({ error: "Employer not found" });
    }
    
    console.log("Updated Employer:", updatedEmployer); // Log after update
    
    res.status(200).json(updatedEmployer);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Hashing existing passwords for all employers (useful for initial setup)
router.post('/hash-passwords', async (req, res) => {
  const users = await Employer.find();
  for (const user of users) {
    if (!user.password.startsWith('$2a$')) { // If not already hashed
      user.password = await bcrypt.hash(user.password, 10);
      await user.save();
    }
  }
  res.json({ message: "Passwords hashed successfully" });
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const user = await Employer.findOne({ emailId: email });
    if (!user) {
      return res.status(404).json({ error: "No user with this email found." });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '15m' }
    );
    const userType = "employer";
    const resetLink = `${FRONTEND_URL}/reset-password/${userType}/${token}`;

    // Email content
    const mailOptions = {
      from: `Techlyz <${process.env.EMAIL_NOREPLY}>`,
      to: email,
      subject: 'Reset Your Password - techlyz.com',
      html: `
        <h2>Hello ${user.contactPerson},</h2>
        <p>You requested a password reset. Click the link below to reset it:</p>
        <a href="${resetLink}">${resetLink}</a>
        <p>This link will expire in 15 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
        <p>- techlyz.com Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);

    res.json({ message: "Password reset link sent to your email." });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ error: "Something went wrong. Please try again later." });
  }
});


router.post('/reset-password/:token', async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    const user = await Employer.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ message: "Password has been reset successfully!" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(400).json({ error: "Invalid or expired token." });
  }
});

router.get('/employer-all', async (req, res) => {
 

  const { companyName } = req.query; 
  const filter = {};

  if (companyName ) {
    filter.companyName = { $regex: companyName, $options: 'i' };
  }

  try {
    const employers = await Employer.find(filter);
    res.status(200).json(employers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch employers', details: err.message });
  }
});

// DELETE THE DAMN EMPLOYER
router.delete('/delete/:employerId', async (req, res)=>{
  
  try {
    const {employerId} = req.params;
    const deletedEmployer = await Employer.findByIdAndDelete(employerId);
    if(!deletedEmployer) {
      res.status(404).json({error: "Employer not found"})
    } else{
      res.status(200).json({message: "Employer Deleted Successfully"})
    }
  } catch (error) {
    console.error("EMployer could not be deleted: ", error)
    res.status(500).json({error: "Something went wrong"})
  }
})





module.exports = router;
