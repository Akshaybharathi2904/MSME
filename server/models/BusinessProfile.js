const mongoose = require('mongoose');

const businessProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  businessName: { type: String, required: true, trim: true },
  businessType: {
    type: String,
    required: true,
    enum: ['sole_proprietorship', 'partnership_firm', 'llp', 'opc', 'private_limited', 'public_limited', 'cooperative_society', 'trust_ngo', 'section_8', 'other'],
  },
  industry: {
    type: String,
    required: true,
    enum: ['manufacturing', 'retail', 'wholesale', 'it_services', 'healthcare', 'education', 'logistics', 'construction', 'agriculture', 'food_beverage', 'textile_garments', 'pharmaceuticals', 'financial_services', 'hospitality_tourism', 'ecommerce', 'consulting', 'other'],
  },
  state: { type: String, required: true },
  annualTurnover: { type: Number },
  numberOfEmployees: { type: Number },
  yearOfEstablishment: { type: Number },
  msmeCategory: { type: String, enum: ['micro', 'small', 'medium'] },
  udyamNumber: { type: String, trim: true },
  cinNumber: { type: String, trim: true },
  companyRegNumber: { type: String, trim: true },
  dateOfEstablishment: { type: Date },
  businessEmail: { type: String, trim: true },
  city: { type: String, trim: true },
  district: { type: String, trim: true },
  pincode: { type: String, trim: true },
  country: { type: String, default: 'India' },
  natureOfBusiness: { type: String },
  businessDescription: { type: String },
  gstNumber: { type: String, trim: true },
  panNumber: { type: String, trim: true },
  address: { type: String },
  phone: { type: String },
  website: { type: String },
  logoUrl: { type: String },
  isProfileComplete: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('BusinessProfile', businessProfileSchema);
