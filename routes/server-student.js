

const express = require('express');
const router = express.Router();
const User = require('../models/student-model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
console.log('Email User:', process.env.EMAIL_NOREPLY);
console.log('Email Pass:', process.env.EMAIL_PASS_HOSTINGER);
const FRONTEND_URL = process.env.FRONTEND_URL;
console.log('Front end URL', process.env.FRONTEND_URL);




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



const transporterJobalert = nodemailer.createTransport({
  host: 'smtp.hostinger.com',
  port: 465,
  secure: true, // Secure connection for Gmail
  auth: {
    user: process.env.EMAIL_JOBALERT, // your Gmail address
    pass: process.env.EMAIL_PASS_HOSTINGER, // your Gmail app password
  },
  logger: true,
  debug: true // Turn on for debugging
});

// transporterJobalert.verify(function(error, success) {
//   if (error) {
//     console.error("SMTP Verification Error:", error);
//   } else {
//     console.log("SMTP Server is ready to send emails");
//   }
// });


// router.post('/formData', async (req, res) => {
//     try {
//         const hashedPassword = await bcrypt.hash(req.body.password, 10);
//         const user = new User({
//             firstname: req.body.firstname,
//             lastname: req.body.lastname,
//             emailid: req.body.emailid,
//             password: hashedPassword,
//             number: req.body.number,
//             branch: req.body.branch,
//             passingYear: req.body.passingYear,
//             board: req.body.board,
//             percentage: req.body.percentage
            
//         });

//         const doc = await user.save();
//         console.log("User saved:", doc);
        

//         if (req.body.emailid) {
//           const mailOptions = {
//             from: `Techlyz <${process.env.EMAIL_NOREPLY}>`,
//               to: req.body.emailid, // Single email address (string)
//               subject: 'Welcome to techlyz.com!',
//               html: `
//                   <h1>Dear ${req.body.firstname}, </h1>
//                   <br></br>
//                   You are successfully registered with techlyz.com
//                   <p>Your account has been successfully created.</p>
//                   <p>Here are your details:</p>
//                   <ul>
//                       <li>Name: ${req.body.firstname} ${req.body.lastname}</li>
//                       <li>Log in ID: ${req.body.emailid}</li>
                      
//                   </ul>
//                    <ul>
//                       <li>You can start search and apply jobs.</li>
//                       <li>Avail free Interview tips</li>
//                       <li>Career guidelines and connect with experts for career related queries</li>
                      
//                   </ul>
                  
//                   <p>For any assistance contact at jobseeker@techlyz.com</p>
//                   <p>techlyz.com wish you a best of luck for your future endeavours!! </p>
//                   <p>Please Note : Techlyz.com does not call to pay money for any job placements. Please be cautious of any unsolicited offers or requests for payment.\n </p>
//                   <p>Thanks & Regards,</p>
//                   <p>TEAM techlyz.com</p>
                  
//               `,
//           };

//           await transporter.sendMail(mailOptions);
//           console.log("Welcome email sent to:", req.body.emailid);
//       }

//       res.status(201).json({ message: "User registered successfully! Welcome email sent.", user: doc });

//     } catch (error) {
//         console.error("Error saving user:", error);
//         res.status(400).json({ error: error.message });
//     }
// });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });


router.post('/formData', upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'cv', maxCount: 1 }
]), async (req, res) => {
  try {
    const { firstname, lastname, emailid, password, number, branch, passingYear, board, percentage } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      firstname,
      lastname,
      emailid,
      password: hashedPassword,
      number,
      branch,
      passingYear,
      board,
      percentage,
      photo: req.files?.photo?.[0]?.path || '',
      cv: req.files?.cv?.[0]?.path || ''
    });

    const doc = await user.save();
    console.log("User saved:", doc);

    // Send welcome email
    if (emailid) {
      const mailOptions = {
        from: `Techlyz <${process.env.EMAIL_NOREPLY}>`,
        to: emailid,
        subject: 'Welcome to techlyz.com!',
        html: `
          <h1>Dear ${firstname}, </h1>
          <p>Your account has been successfully created.</p>
          <ul>
              <li>Name: ${firstname} ${lastname}</li>
              <li>Log in ID: ${emailid}</li>
          </ul>
          <p>You can start searching and applying for jobs.</p>
          <p>techlyz.com wishes you the best of luck for your future endeavors!</p>
          <p>Note: Techlyz.com never asks for payment for job placements. Stay alert!</p>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log("Welcome email sent to:", emailid);
    }

    res.status(201).json({ message: "User registered successfully!", user: doc });

  } catch (error) {
    console.error("Error saving user:", error);
    res.status(400).json({ error: error.message });
  }
});


router.post('/sendMessageToApplicant', async (req, res) => {
  const { toEmail, subject, message } = req.body;
  if (!toEmail || !subject || !message) {
    return res.status(400).json({ error: 'Missing email, subject, or message body' });
  }

  try {
    const mailOptions = {
      from: `Techlyz <${process.env.EMAIL_JOBALERT}>`,
      to: toEmail,
      subject: subject,
      html: `<p>${message.replace(/\n/g, '<br>')}</p>`, // Convert line breaks to HTML <br>
    };

    await transporterJobalert.sendMail(mailOptions);
    console.log("Custom message sent to:", toEmail);

    res.status(200).json({ message: 'Email sent successfully!' });
  } catch (error) {
    console.error("Error sending custom message:", error);
    res.status(500).json({ error: 'Failed to send email.' });
  }
});

// New endpoint to fetch all users
router.get('/users', async (req, res) => {

  const {studentName} = req.query;
  const filter = {};

  if(studentName){
    filter.firstname = { $regex: studentName, $options: 'i' };
  }
    try {
        const users = await User.find(filter); // Fetch all users from MongoDB
        res.status(200).json(users);
    } catch (error) {
        console.error("Failed to fetch error", error)
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

    
router.post('/login', async (req, res) => {
  try {
    const { emailid, password, rememberMe } = req.body;
    if (!emailid || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const user = await User.findOne({ emailid });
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
      { expiresIn: rememberMe ? '30d' : '1d' } // 30 days if "remember me", else 1 day
    );

    res.json({
      token,
      user: {
        id: user._id,
        firstname: user.firstname,
        emailid: user.emailid
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// fetching user profile
router.get('/profile', async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'fallback_secret' // same secret used during login
    );

    const user = await User.findById(decoded.userId).select("-password"); // Don't return password

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user); // Send user data back to frontend
  } catch (err) {
    console.error("Profile fetch error:", err);
    res.status(401).json({ error: "Invalid token" });
  }
});

// hashing password
router.post('/hash-passwords', async (req, res) => {
  const users = await User.find();
  for (const user of users) {
    if (!user.password.startsWith('$2a$')) { // If not already hashed
      user.password = await bcrypt.hash(user.password, 10);
      await user.save();
    }
  }
  res.json({ message: "Passwords hashed successfully" });
});

// Update user skills
router.patch('/update/users/:id/skills', async (req, res) => {
    try {
        const { skills } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: { skills } },
            { new: true }
        );
        
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        
        res.json({ message: "Skills updated successfully!", user });
    } catch (error) {
        console.error("Error updating skills:", error);
        res.status(500).json({ error: "Internal router error" });
    }
});


// Update user education
router.patch('/update/users/:id/education', async (req, res) => {
    try {
        const { education } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: { education } }, // Overwrites the entire education array
            { new: true }
        );
        
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        
        res.json({ message: "Education updated successfully!", user });
    } catch (error) {
        console.error("Error updating education:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Update personal Details
router.patch('/update/users/:id/personal-details', async (req, res) => {
  try {
      const { personalDetails } = req.body; // Get the personal details from the request body
      const user = await User.findByIdAndUpdate(
          req.params.id,
          { $set: { personalDetails } }, // Overwrites the entire personalDetails field
          { new: true }
      );
      
      if (!user) {
          return res.status(404).json({ error: "User not found" });
      }
      
      res.json({ message: "Personal details updated successfully!", user });
  } catch (error) {
      console.error("Error updating personal details:", error);
      res.status(500).json({ error: "Internal server error" });
  }
});


router.patch('/update/users/:id/job-status', async (req, res) => {
  try {
    const { jobStatus } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { jobStatus } },
      { new: true }
    );
    
    if (!user) return res.status(404).json({ error: "User not found" });
    
    res.json({ message: "Job status updated!", user });
  } catch (error) {
    console.error("Error updating job status:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// Resume Upload
router.patch(
  '/update/users/:id/resumeupload',
  upload.single('cv'), // field name must match frontend
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No CV uploaded' });
      }

      // Step 1: Find the existing user to get old CV path
      const existingUser = await User.findById(req.params.id);
      if (!existingUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Step 2: Delete old CV if it exists
      if (existingUser.cv && fs.existsSync(existingUser.cv)) {
        fs.unlink(existingUser.cv, (err) => {
          if (err) {
            console.warn('⚠️ Failed to delete old CV:', err.message);
          } else {
            console.log('✅ Old CV deleted:', existingUser.cv);
          }
        });
      }

      // Step 3: Update user with new CV path
      existingUser.cv = req.file.path;
      await existingUser.save();
      res.json({ message: 'CV uploaded successfully', user: existingUser });
    } catch (error) {
      console.error('Error uploading CV:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Download resume
router.get('/download/cv/:filename', (req, res) => {
  const filePath = path.join(__dirname, '../uploads', req.params.filename);

  // Validate file existence
  if (fs.existsSync(filePath)) {
    res.download(filePath); // Sets Content-Disposition header
  } else {
    res.status(404).send('File not found');
  }
});


// Photo Upload
router.patch(
  '/update/users/:id/photoupload',
  upload.single('photo'), // field name must match frontend input
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No photo uploaded' });
      }

      // Step 1: Find the existing user to get old photo path
      const existingUser = await User.findById(req.params.id);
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



router.get('/update/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password'); // Don't return password
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user); // Send user data back to frontend
  } catch (err) {
    console.error("Error fetching user data:", err);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const user = await User.findOne({ emailid: email });
    if (!user) {
      return res.status(404).json({ error: "No user with this email found." });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '15m' }
    );
    const userType = "student";
    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${userType}/${token}`;

    // Email content
    const mailOptions = {
      from: `Techlyz <${process.env.EMAIL_NOREPLY}>`,
      to: email,
      subject: 'Reset Your Password - techlyz.com',
      html: `
        <h2>Hello ${user.firstname},</h2>
        <p>You requested a password reset. Click the link below to reset it:</p>
        <a href="${resetLink}">${resetLink}</a>
        <p>This link will expire in 15 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
        <p>– techlyz.com Team</p>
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
    const user = await User.findById(decoded.id);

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

router.post("/search", async (req, res) => {
  try {
    const {
      jobStatus,
      role,
      qualification,
      branch,
      experience,
      location,
      skills,
      college,
      gender,
    } = req.body;

    const orConditions = [];

    if (jobStatus) orConditions.push({ jobStatus });
    if (role) orConditions.push({ role: { $regex: role, $options: "i" } });
    if (qualification) orConditions.push({ qualification });
    if (branch) orConditions.push({ branch });
    if (experience) orConditions.push({ experience });
    if (location) orConditions.push({ location: { $regex: location, $options: "i" } });
    if (college) orConditions.push({ college: { $regex: college, $options: "i" } });
    if (gender) orConditions.push({ gender });

    if (skills?.length > 0) {
      orConditions.push({ skills: { $in: skills } }); // match any one skill
    }

    // Final query uses OR if any conditions exist
    const query = orConditions.length > 0 ? { $or: orConditions } : {};

    const matchedUsers = await User.find(query);
    res.status(200).json(matchedUsers);
  } catch (err) {
    console.error("Resume search failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/delete/:seekerId", async(req, res)=>{
  const {seekerId} = req.params
  console.log("Query Param jobseeker", seekerId);
  try {
    const deletedJobSeeker = await User.findByIdAndDelete(seekerId);
    if(!deletedJobSeeker){
      res.status(404).json("Job Seeker not found")
    }else{
      res.status(200).json("Job Seeker deleted successfully!")
    }
  } catch (error) {
    console.error("Some error", error);
    res.status(500).json({message: "COuld not Delete!", error: "Failed to delete jobseeker"})
  }
})





module.exports = router;