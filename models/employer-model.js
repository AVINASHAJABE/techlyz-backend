
const mongoose = require('mongoose');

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
    password: { type: String, required: true },
    companyDetails: { type: String, required: true },
    employees: { type: Number, required: true },
    industryType: { type: String },
    photo: { type: String },
  },
  { timestamps: true }
);

const Employer = mongoose.model("Employer", employerSchema);

module.exports = Employer;
