console.log("Hello");
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // Add with other requires
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const server = express();



server.listen(4040, () => {
    console.log("Server started");
});



const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'sumeetb271001@gmail.com', // Your Gmail
    pass: 'dapd iisz fhzb rivc', // Use App Password (if 2FA enabled)
  },
});



const mongoURI1 = 'mongodb://localhost:27017/NewDatabase';
mongoose.connect(mongoURI1, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to NewDatabase successfully! 🚀'))
.catch(err => console.error('MongoDB connection error for NewDatabase:', err));


// THIS IS STUDENT SERVERRRRR
const userSchema = new mongoose.Schema({
    firstname: { type: String, trim: true },
    lastname: { type: String, trim: true },
    emailid: { type: String, unique: true, trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'] },
    password: { type: String, minlength: 6 },
    number: { type: String, unique: true, match: [/^\d{10}$/, 'Please enter a valid 10-digit mobile number'] },
    degree: { 
      type: String, 
      enum: ["Bachelors", "Masters", "PhD", "Diploma", ""],
      trim: true
  },
  branch: { 
      type: String, 
      enum: ["Computer Science", "IT", "Electrical", "Mechanical", "Other", ""],
      trim: true
  },
  passingYear: { 
      type: String,
      match: [/^\d{4}$/, 'Year must be 4 digits']
  },
  board: { 
      type: String, 
      enum: ["CBSE", "State Board", "ICSE", "Other", ""],
      trim: true
  },
  percentage: { 
      type: String,
      match: [/^\d{1,3}(\.\d{1,2})?%?$/, 'Enter valid percentage (e.g., 85 or 92.5%)']
  },
      
  jobStatus: {
    type: String,
    enum: [
      "Job Seeker",
      "Pursuing a course, job search on hold",
      "Employed!",
      ""
    ],
    default: ""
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

server.use(cors());
server.use(bodyParser.json());

server.post('/formData', async (req, res) => {
    try {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);
        const user = new User({
            firstname: req.body.firstname,
            lastname: req.body.lastname,
            emailid: req.body.emailid,
            password: hashedPassword,
            number: req.body.number,
            branch: req.body.branch,
            passingYear: req.body.passingYear,
            board: req.body.board,
            percentage: req.body.percentage
            
        });

        const doc = await user.save();
        console.log("User saved:", doc);
        

        if (req.body.emailid) {
          const mailOptions = {
              from: 'sumeetb271001@gmail.com',
              to: req.body.emailid, // Single email address (string)
              subject: 'Welcome to Our Platform!',
              html: `
                  <h1>Dear ${req.body.firstname}!</h1>
                  You are successfully registered with techlyz.com
                  <p>Your account has been successfully created.</p>
                  <p>Here are your details:</p>
                  <ul>
                      <li>Name: ${req.body.firstname} ${req.body.lastname}</li>
                      <li>Log in ID: ${req.body.emailid}</li>
                      <li>Password: </li>
                  </ul>
                  <p>You can start search and apply jobs. Avail free Interview tips, career guidelines and connect with experts for career related queries.</p>
                  <p>For any assistance contact at jobseeker@techlyz.com</p>
                  <p>techlyz.com wish you a best of luck for your future endeavours!! </p>
                  <p>Please Note : Techlyz.com does not call to pay money for any job placements. Please be cautious of any unsolicited offers or requests for payment. </p>
                  <p>Thanks & Regards, TEAM techlyz.com</p>
              `,
          };

          await transporter.sendMail(mailOptions);
          console.log("Welcome email sent to:", req.body.emailid);
      }

      res.status(201).json({ message: "User registered successfully! Welcome email sent.", user: doc });

    } catch (error) {
        console.error("Error saving user:", error);
        res.status(400).json({ error: error.message });
    }
});

// New endpoint to fetch all users
server.get('/users', async (req, res) => {
    try {
        const users = await User.find(); // Fetch all users from MongoDB
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

    // In your login endpoint (server.js)
    server.post('/login', async (req, res) => {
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


      server.get('/profile', async (req, res) => {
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

      server.post('/hash-passwords', async (req, res) => {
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
server.patch('/api/users/:id/skills', async (req, res) => {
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
        res.status(500).json({ error: "Internal server error" });
    }
});


// Update user education
server.patch('/api/users/:id/education', async (req, res) => {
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


server.patch('/api/users/:id/personal-details', async (req, res) => {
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



server.patch('/api/users/:id/job-status', async (req, res) => {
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

server.get('/api/users/:id', async (req, res) => {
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