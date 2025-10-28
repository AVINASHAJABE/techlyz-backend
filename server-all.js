const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();
const port = 5050;
const path = require('path');

// Import routes
const jobRoutes = require('./routes/server-job1');
const walkinRoutes = require('./routes/server-walkin');
const employerRoutes = require('./routes/server-employer1');
const studentRoutes = require('./routes/server-student');
const contactusRoutes = require('./routes/server-contactus1');
// const adminRoutes = require('./routes/server-admin')


// Middleware
app.use(express.json());
// app.use(cors());

const allowedOrigins = [
  'https://techlyz.com',
  'https://www.techlyz.com',
  'http://localhost:5173'
];

app.use(cors({
  origin: function (origin, callback) {
    console.log('Origin:', origin); // <-- TEMP: see what origin is triggering the request
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS error: Not allowed by CORS: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// app.use(cors({
//   origin: '*', // Allow all origins
//   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
//   allowedHeaders: ['Content-Type', 'Authorization']
// }));



app.use('/uploads', express.static('uploads'));

//Server Employer Upload files
app.use('/employer/uploads', express.static('employer/uploads'))
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 100000
  }).then(() => {
    console.log("Connected to the database");
  }).catch(err => console.error("allDatabase connection error", err));
  
  
  
// Use Routes
app.use('/api/jobs', jobRoutes);
app.use('/api/walkin',walkinRoutes);
app.use('/api/employer',employerRoutes);
app.use('/api/student',studentRoutes);
app.use('/api/contactus',contactusRoutes);
// app.use('/api/admin',adminRoutes);

// Serve static files from React (dist folder)
app.use(express.static(path.join(__dirname, '../frontend/dist')));

app.get('*', (req, res, next) => {
  // Prevent index.html being sent for actual asset requests
  if (req.originalUrl.startsWith('/assets/')) {
    return res.status(404).send('Not found');
  }
  res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});
// Server Listen
app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});




