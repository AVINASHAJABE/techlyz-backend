console.log("Hello Boys");
const express = require("express");
const cors = require("cors")
const serverContact = express();
const mongoose = require('mongoose');
serverContact.use(express.json()); // ✅ Middleware to parse JSON body
serverContact.use(cors()); // ✅ Enable CORS for frontend
const nodemailer = require('nodemailer');

serverContact.listen(3530,()=>{
    console.log("Server started at 3530");
})

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'sumeetb271001@gmail.com', // Your Gmail
    pass: 'dapd iisz fhzb rivc', // Use App Password (if 2FA enabled)
  },
});

mongoose.connect("mongodb://localhost:27017/contactLeads", {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Connected to MongoDB"))
  .catch(err => console.error("MongoDB connection error:", err))


const contactSchema = mongoose.Schema({
    name: {type:String, required: true}, 
    mobile: {type:Number, required: true}, 
    email: {type:String, required: true},
    website: {type:String},
    subject: {type:String, required: true},
    message: {type:String, required: true}
})

const Contact = mongoose.model("contact",contactSchema);
module.exports = Contact;

serverContact.post("/lead",async (req,res)=>{
    try {
        const lead = new Contact({
            name: req.body.name,
            mobile: req.body.mobile, 
            email: req.body.email, 
            website: req.body.website,
            subject: req.body.subject,
            message: req.body.message
        })
    
        await lead.save();
        console.log("Lead received:", lead);
    
        
        if (req.body.email) {
          const mailOptions = {
              from: 'sumeetb271001@gmail.com',
              to: 'salim.m@rediffmail.com', // Single email address (string)
              subject: req.body.subject,
              html: `
                  <h1>The following student has contacted you: ${req.body.name}!</h1>
                  You have a new lead!!
                  <p>Email: ${req.body.email}</p>
                  <p>Mobile number: ${req.body.mobile}</p>
                  <p>Message: ${req.body.message}</p>
              `,
          };

          await transporter.sendMail(mailOptions);
        }

        res.status(201).json({ message: "Lead generated successfully"});



        
    } catch (error) {
        console.error("Error sending lead:", error);
        res.status(400).json({ error: error.message });
    }
})














