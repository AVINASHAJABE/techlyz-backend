const nodemailer = require('nodemailer');
require('dotenv').config(); // Load your .env

async function testSMTP() {
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true, // true for 465, false for 587
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // verify connection configuration
    transporter.verify(function (error, success) {
      if (error) {
        console.error('SMTP connection failed:', error);
      } else {
        console.log('SMTP server is ready to send emails! ✅');
      }
    });
  } catch (err) {
    console.error('Unexpected error:', err);
  }
}

testSMTP();
