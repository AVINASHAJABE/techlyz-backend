// routes/contactRoutes.js
const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const Contact = require('../models/contactus-model'); // Import the contact model
require('dotenv').config();
const fetch = require('node-fetch'); 
const projectID = "v2captcha-1736826007499";
const siteKey = "6LcEHn8rAAAAAF4OEEiuQ4FRTJHiW_CF-RLxGISs";
const { RecaptchaEnterpriseServiceClient } = require('@google-cloud/recaptcha-enterprise');

// Configure the mail transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.hostinger.com',
  port: 465,
  secure: true, // Secure connection for Gmail
  auth: {
    user: process.env.EMAIL_CONTACT,
    pass: process.env.EMAIL_PASS_HOSTINGER,
  },
  // logger: true,
  // debug: true // Turn on for debugging
});

transporter.verify(function (error, success) {
  if (error) {
    console.error("SMTP Verification Error:", error);
  } else {
    console.log("SMTP Server is ready to send emails");
  }
});


// GMAIL
// const transporter = nodemailer.createTransport({
//   service: 'gmail',
//   secure: true, // Secure connection for Gmail
//   auth: {
//     user: process.env.EMAIL_USER, // your Gmail address
//     pass: process.env.EMAIL_PASS, // your Gmail app password
//   },
//   logger: true,
//   debug: true // Turn on for debugging
// });

const transporterContact = nodemailer.createTransport({
  host: 'smtp.hostinger.com',
  port: 465,
  secure: true, // Secure connection for Gmail
  auth: {
    user: process.env.EMAIL_CAREERG, // your Gmail address
    pass: process.env.EMAIL_PASS_HOSTINGER, // your Gmail app password
  }

});

transporterContact.verify(function (error, success) {
  if (error) {
    console.error("SMTP Verification Error:", error);
  } else {
    console.log("SMTP Server is ready to send emails");
  }
});


// router.post("/lead", async (req, res) => {
//   try {
//     const lead = new Contact({
//       name: req.body.name,
//       mobile: req.body.mobile,
//       email: req.body.email,
//       website: req.body.website,
//       subject: req.body.subject,
//       message: req.body.message
//     });

//     // Save the lead to MongoDB
//     await lead.save();
//     console.log("Lead received:", lead);

//     // Send email notification
//     if (req.body.email) {
//       const mailOptions = {
//         from: `Contact Us <${process.env.EMAIL_CONTACT}>`,
//         to: process.env.EMAIL_CONTACT, // Replace with the recipient's email
//         subject: req.body.subject,
//         html: `
//             <h1>The following student has contacted you: ${req.body.name}!</h1>
//             <p>You have a new lead!!</p>
//             <p>Email: ${req.body.email}</p>
//             <p>Mobile number: ${req.body.mobile}</p>
//             <p>Message: ${req.body.message}</p>
//         `,
//       };

//       await transporter.sendMail(mailOptions);
//     }

//     // Send a success response
//     res.status(201).json({ message: "Lead generated successfully" });

//   } catch (error) {
//     console.error("Error sending lead:", error);
//     res.status(400).json({ error: error.message });
//   }
// });


// router.post("/lead", async (req, res) => {
//   try {
//     const {
//       name,
//       mobile,
//       email,
//       website,
//       subject,
//       message,
//       captchaValue  // ✅ this is coming from the frontend
//     } = req.body;

//     // ✅ Verify reCAPTCHA
//     if (!captchaValue) {
//       return res.status(400).json({ message: "Captcha is required" });
//     }

//     const secretKey = process.env.RECAPTCHA_SECRET_KEY;
//     const verificationUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${secretKey}&response=${captchaValue}`;

//     const captchaRes = await fetch(verificationUrl, { method: 'POST' });
//     const captchaData = await captchaRes.json();

//     if (!captchaData.success) {
//       return res.status(403).json({ message: "Captcha verification failed" });
//     }

//     // ✅ Save the lead
//     const lead = new Contact({
//       name,
//       mobile,
//       email,
//       website,
//       subject,
//       message
//     });

//     await lead.save();
//     console.log("Lead received:", lead);

//     // ✅ Send email notification
//     if (email) {
//       const mailOptions = {
//         from: `Contact Us <${process.env.EMAIL_CONTACT}>`,
//         to: process.env.EMAIL_CONTACT,
//         subject,
//         html: `
//           <h1>The following student has contacted you: ${name}!</h1>
//           <p>You have a new lead!!</p>
//           <p>Email: ${email}</p>
//           <p>Mobile number: ${mobile}</p>
//           <p>Message: ${message}</p>
//         `,
//       };

//       await transporter.sendMail(mailOptions);
//     }

//     res.status(201).json({ message: "Lead generated successfully" });

//   } catch (error) {
//     console.error("Error sending lead:", error);
//     res.status(400).json({ error: error.message });
//   }
// });

router.post('/lead', async (req, res) => {
  const { captchaToken, ...leadData } = req.body;

  if (!captchaToken) {
    return res.status(400).json({ error: 'CAPTCHA token missing' });
  }

  const client = new RecaptchaEnterpriseServiceClient();
  const parent = client.projectPath(projectID);

  const request = {
    parent,
    assessment: {
      event: {
        token: captchaToken,
        siteKey,
        expectedAction: 'contact_form',
      },
    },
  };

  try {
    const [response] = await client.createAssessment(request);

    if (!response.tokenProperties.valid) {
      return res.status(400).json({ error: "Invalid reCAPTCHA token" });
    }

    const score = response.riskAnalysis.score;
    console.log("reCAPTCHA score:", score);

    if (score < 0.3) {
      return res.status(403).json({ error: "Suspicious activity detected" });
    }

    // Proceed to save leadData or send email
    console.log("Lead Data Received:", leadData);
    res.status(200).json({ message: "Lead received and verified" });
  } catch (error) {
    console.error("CAPTCHA Verification Failed:", error);
    res.status(500).json({ error: "reCAPTCHA verification failed" });
  }
});

router.post("/leadtech", async (req, res) => {

  try {
    const lead = new Contact({
      name: req.body.name,
      mobile: req.body.mobile,
      email: req.body.email,
      website: req.body.website,
      subject: req.body.subject,
      message: req.body.message
    });

    // Save the lead to MongoDB
    await lead.save();
    console.log("Lead received:", lead);

    // Send email notification
    if (req.body.email) {
      const mailOptions = {
        from: `TECHQs <${process.env.EMAIL_CAREERG}>`,
        to: process.env.EMAIL_CONTACT, // Replace with the recipient's email
        subject: req.body.subject,
        html: `
            <h1>The following student has contacted you: ${req.body.name}!</h1>
            <p>You have a new lead!!</p>
            <p>Email: ${req.body.email}</p>
            <p>Mobile number: ${req.body.mobile}</p>
            <p>Message: ${req.body.message}</p>
        `,
      };

      await transporterContact.sendMail(mailOptions);
    }

    // Send a success response
    res.status(201).json({ message: "Lead generated successfully" });

  } catch (error) {
    console.error("Error sending lead:", error);
    res.status(400).json({ error: error.message });
  }
  
});

router.post("/leadcourses", async (req, res) => {
  try {
    const lead = new Contact({
      name: req.body.name,
      mobile: req.body.mobile,
      email: req.body.email,
      website: req.body.website,
      subject: req.body.subject,
      message: req.body.message,
      city: req.body.city,
      district: req.body.district,
      state: req.body.state,
      mode: req.body.mode,
      course: req.body.course
    });

    // Save the lead to MongoDB
    await lead.save();
    console.log("Lead received:", lead);

    // Send email notification
    if (req.body.email) {
      const mailOptions = {
        from: `TECHQs <${process.env.EMAIL_CONTACT}>`,
        to: process.env.EMAIL_CONTACT, // Replace with the recipient's email
        subject: "New Lead",
        html: `
            <h1>The following student has contacted you: ${req.body.name}!</h1>
            <p>You have a new lead!!</p>
            <p>Email: ${req.body.email}</p>
            <p>Mobile number: ${req.body.mobile}</p>
            <p>Message: ${req.body.message}</p>
            <p>State: ${req.body.state}</p>
            <p>City: ${req.body.city}</p>
            <p>District: ${req.body.district}</p>
            <p>Preferred Mode: ${req.body.mode}</p>
            <p>Preferred Course: ${req.body.course}</p>
        `,
      };
      await transporter.sendMail(mailOptions);
    }

    // Send a success response
    res.status(201).json({ message: "Lead generated successfully" });

  } catch (error) {
    console.error("Error sending lead:", error);
    res.status(400).json({ error: error.message });
  }

});

module.exports = router;
