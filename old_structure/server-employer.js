console.log("Hello Boys");
const express = require("express");
const cors = require("cors")
const serverEmployer = express();
const mongoose = require('mongoose');
serverEmployer.use(express.json()); // ✅ Middleware to parse JSON body
serverEmployer.use(cors()); // ✅ Enable CORS for frontend
const bcrypt = require('bcryptjs'); // Add with other requires
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

serverEmployer.listen(3030,()=>{
    console.log("Server Started");
})

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'sumeetb271001@gmail.com', // Your Gmail
    pass: 'dapd iisz fhzb rivc', // Use App Password (if 2FA enabled)
  },
});

mongoose.connect("mongodb://localhost:27017/employerDatabase", {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Connected to MongoDB"))
  .catch(err => console.error("MongoDB connection error:", err)); 

const employerSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true },
    companyUrl: { type: String, required: true },
    contactPerson: { type: String, required: true },
    emailId: { type: String, required: true, unique: true },
    contactNo: { type: String, required: true },
    country: { type: String, required: true },
    state: { type: String, required: true },
    district: { type: String, required: true },
    city: { type: String, required: true },
    password: {type: String, required: true},
    companyDetails: { type: String, required: true },
    employees: { type: Number, required: true },
  },
  { timestamps: true }
);

const Employer = mongoose.model("Employer", employerSchema);
module.exports = Employer;





serverEmployer.post("/employerData",async (req,res)=>{  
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

        console.log(employer)

        if (req.body.emailId) {
          const mailOptions = {
              from: 'sumeetb271001@gmail.com',
              to: req.body.emailId, // Single email address (string)
              subject: 'Welcome to Our Platform!',
              html: `
                  <h1>Greetings to ${req.body.companyName}!</h1>
                  You are successfully registered with techlyz.com
                  <p>You are successfully registered with techlyz.com. Please do not share your login ID and password details with anyone. </p>
                  <p>Here are your details:</p>
                  <ul>
                      <li>Name: ${req.body.contactPerson}</li>
                      <li>Number: ${req.body.contactNo}</li>
                      <li>Log in ID: ${req.body.emailId}</li>
                      <li>Password: </li>
                  </ul>
                  <p>Avail Below Services: </p>
                  <ul>
                      <li>Register and connect with job-ready tech talent</li>
                      <li>Post unlimited jobs effortlessly—internships to full-time</li>
                      <li>Hire freshers and experienced candidates across India</li>
                      <li>Contribute in the mission to give lakhs of tech graduates their first break</li>
                  </ul>
                  <p>Thanks & Regards, TEAM techlyz.com</p>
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
    
})

serverEmployer.get('/profile', async (req, res) => {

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

    const employerProfile = await Employer.findById(decoded.userId).select("-password"); // Don't return password

    if (!employerProfile) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(employerProfile); // Send user data back to frontend
  } catch (error) {
    console.error("Profile fetch error:", err);
    res.status(401).json({ error: "Invalid token" });
  }
});

serverEmployer.post('/login', async (req, res) => {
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

serverEmployer.post('/hash-passwords', async (req, res) => {
        const users = await Employer.find();
        for (const user of users) {
          if (!user.password.startsWith('$2a$')) { // If not already hashed
            user.password = await bcrypt.hash(user.password, 10);
            await user.save();
          }
        }
        res.json({ message: "Passwords hashed successfully" });
      });









