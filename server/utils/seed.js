const fs = require('fs');
const path = require('path');

// Manually parse .env to bypass dotenvx
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const idx = trimmed.indexOf('=');
    if (idx === -1) return;
    process.env[trimmed.substring(0, idx).trim()] = trimmed.substring(idx + 1).trim();
  });
}
const mongoose = require('mongoose');
const ComplianceRule = require('../models/ComplianceRule');
const User = require('../models/User');
const RegulatoryUpdate = require('../models/RegulatoryUpdate');

const complianceRules = [
  {
    title: 'GST Registration & Filing',
    description: 'Goods and Services Tax registration and periodic filing of returns (GSTR-1, GSTR-3B, GSTR-9)',
    category: 'tax',
    applicableIndustries: ['textile_manufacturing', 'food_restaurant', 'it_software', 'retail_trade', 'construction', 'healthcare', 'education', 'logistics', 'agriculture', 'chemical_manufacturing', 'metal_manufacturing', 'printing', 'hospitality', 'other'],
    frequency: 'monthly',
    priority: 'critical',
    penalty: 'Late fee ₹50/day, Interest 18% p.a.',
    governingBody: 'GST Council / CBIC',
    filingLink: 'https://www.gst.gov.in',
    requiredDocuments: ['PAN Card', 'Aadhaar Card', 'Business Registration', 'Bank Statement'],
  },
  {
    title: 'Income Tax Filing',
    description: 'Annual income tax return filing for business income',
    category: 'tax',
    applicableIndustries: ['textile_manufacturing', 'food_restaurant', 'it_software', 'retail_trade', 'construction', 'healthcare', 'education', 'logistics', 'agriculture', 'chemical_manufacturing', 'metal_manufacturing', 'printing', 'hospitality', 'other'],
    frequency: 'annually',
    priority: 'critical',
    penalty: 'Penalty up to ₹10,000 + interest',
    governingBody: 'Income Tax Department',
    filingLink: 'https://www.incometax.gov.in',
    requiredDocuments: ['PAN Card', 'Financial Statements', 'Bank Statements'],
  },
  {
    title: 'EPF Registration & Contribution',
    description: 'Employee Provident Fund registration and monthly contribution for establishments with 20+ employees',
    category: 'labor',
    applicableIndustries: ['textile_manufacturing', 'food_restaurant', 'it_software', 'retail_trade', 'construction', 'healthcare', 'logistics', 'chemical_manufacturing', 'metal_manufacturing', 'printing', 'hospitality'],
    applicableEmployeeCount: ['51_100', '101_500', 'above_500'],
    frequency: 'monthly',
    priority: 'high',
    penalty: 'Penalty 5-25% of dues + prosecution',
    governingBody: 'EPFO',
    filingLink: 'https://www.epfindia.gov.in',
    requiredDocuments: ['Employee List', 'Salary Register', 'Bank Details'],
  },
  {
    title: 'ESI Registration & Contribution',
    description: 'Employee State Insurance registration for establishments with 10+ employees earning ≤₹21,000/month',
    category: 'labor',
    applicableIndustries: ['textile_manufacturing', 'food_restaurant', 'it_software', 'retail_trade', 'construction', 'healthcare', 'logistics', 'chemical_manufacturing', 'metal_manufacturing', 'printing', 'hospitality'],
    applicableEmployeeCount: ['11_50', '51_100', '101_500', 'above_500'],
    frequency: 'monthly',
    priority: 'high',
    penalty: 'Penalty + interest on delayed payment',
    governingBody: 'ESIC',
    filingLink: 'https://www.esic.in',
    requiredDocuments: ['Employee List', 'Salary Details', 'Registration Certificate'],
  },
  {
    title: 'Factory License',
    description: 'License under Factories Act 1948 for manufacturing units with 10+ workers (with power) or 20+ workers (without power)',
    category: 'factory',
    applicableIndustries: ['textile_manufacturing', 'chemical_manufacturing', 'metal_manufacturing', 'printing'],
    frequency: 'annually',
    priority: 'critical',
    penalty: 'Imprisonment up to 2 years or fine up to ₹2 lakhs',
    governingBody: 'State Factory Inspector',
    requiredDocuments: ['Site Plan', 'Building Plan', 'Machinery List', 'NOC from Local Authority'],
  },
  {
    title: 'FSSAI License',
    description: 'Food Safety and Standards Authority of India license for food businesses',
    category: 'food_safety',
    applicableIndustries: ['food_restaurant'],
    frequency: 'annually',
    priority: 'critical',
    penalty: 'Fine up to ₹5 lakhs, business closure',
    governingBody: 'FSSAI',
    filingLink: 'https://foscos.fssai.gov.in',
    requiredDocuments: ['Identity Proof', 'Address Proof', 'Food Safety Management Plan', 'NOC from Municipality'],
  },
  {
    title: 'Trade License',
    description: 'Municipal trade license for operating a business within municipal limits',
    category: 'trade',
    applicableIndustries: ['food_restaurant', 'retail_trade', 'hospitality', 'other'],
    frequency: 'annually',
    priority: 'high',
    penalty: 'Fine + business closure',
    governingBody: 'Municipal Corporation / Local Body',
    requiredDocuments: ['Identity Proof', 'Address Proof', 'Property Documents', 'NOC from Owner'],
  },
  {
    title: 'Fire Safety NOC',
    description: 'No Objection Certificate from Fire Department for commercial establishments',
    category: 'fire_safety',
    applicableIndustries: ['food_restaurant', 'textile_manufacturing', 'hospitality', 'chemical_manufacturing', 'metal_manufacturing'],
    frequency: 'annually',
    priority: 'high',
    penalty: 'Business closure, criminal liability',
    governingBody: 'State Fire Department',
    requiredDocuments: ['Building Plan', 'Fire Safety Equipment List', 'Occupancy Certificate'],
  },
  {
    title: 'Pollution Control Certificate',
    description: 'Consent to Establish and Consent to Operate from State Pollution Control Board',
    category: 'environmental',
    applicableIndustries: ['textile_manufacturing', 'chemical_manufacturing', 'metal_manufacturing', 'printing'],
    frequency: 'annually',
    priority: 'critical',
    penalty: 'Closure, fine up to ₹1 lakh/day',
    governingBody: 'State Pollution Control Board',
    requiredDocuments: ['Site Plan', 'Process Flow Chart', 'Effluent Treatment Details'],
  },
  {
    title: 'Shops & Establishments Registration',
    description: 'Registration under State Shops and Establishments Act for commercial establishments',
    category: 'labor',
    applicableIndustries: ['it_software', 'retail_trade', 'healthcare', 'education', 'hospitality', 'other'],
    frequency: 'one_time',
    priority: 'high',
    penalty: 'Fine up to ₹5,000',
    governingBody: 'State Labour Department',
    requiredDocuments: ['Identity Proof', 'Address Proof', 'Employee List', 'Rent Agreement'],
  },
  {
    title: 'Professional Tax Registration',
    description: 'Professional tax registration and payment for businesses and employees',
    category: 'professional',
    applicableIndustries: ['it_software', 'healthcare', 'education', 'retail_trade', 'hospitality', 'other'],
    applicableStates: ['Maharashtra', 'Karnataka', 'West Bengal', 'Andhra Pradesh', 'Telangana', 'Tamil Nadu', 'Gujarat', 'Madhya Pradesh'],
    frequency: 'monthly',
    priority: 'medium',
    penalty: 'Penalty 10% + interest',
    governingBody: 'State Commercial Tax Department',
    requiredDocuments: ['PAN Card', 'Employee List', 'Salary Register'],
  },
  {
    title: 'Udyam Registration (MSME)',
    description: 'Online registration for Micro, Small and Medium Enterprises on Udyam portal',
    category: 'trade',
    applicableIndustries: ['textile_manufacturing', 'food_restaurant', 'it_software', 'retail_trade', 'construction', 'healthcare', 'education', 'logistics', 'agriculture', 'chemical_manufacturing', 'metal_manufacturing', 'printing', 'hospitality', 'other'],
    frequency: 'one_time',
    priority: 'medium',
    penalty: 'Loss of MSME benefits',
    governingBody: 'Ministry of MSME',
    filingLink: 'https://udyamregistration.gov.in',
    requiredDocuments: ['Aadhaar Card', 'PAN Card', 'Bank Account Details'],
  },
  {
    title: 'TDS Deduction & Filing',
    description: 'Tax Deducted at Source - deduction and quarterly filing of TDS returns',
    category: 'tax',
    applicableIndustries: ['it_software', 'construction', 'healthcare', 'education', 'hospitality', 'retail_trade'],
    frequency: 'quarterly',
    priority: 'high',
    penalty: 'Interest 1-1.5% per month + penalty equal to TDS amount',
    governingBody: 'Income Tax Department / TRACES',
    filingLink: 'https://www.tdscpc.gov.in',
    requiredDocuments: ['TAN Registration', 'Payment Challans', 'Deductee Details'],
  },
  {
    title: 'Labour Welfare Fund',
    description: 'Contribution to Labour Welfare Fund as per state-specific rules',
    category: 'labor',
    applicableIndustries: ['textile_manufacturing', 'food_restaurant', 'retail_trade', 'hospitality', 'chemical_manufacturing', 'metal_manufacturing'],
    frequency: 'half_yearly',
    priority: 'low',
    penalty: 'Fine as per state rules',
    governingBody: 'State Labour Welfare Board',
    requiredDocuments: ['Employee List', 'Salary Register'],
  },
  {
    title: 'Annual Return Filing (Companies)',
    description: 'Annual return and financial statements filing with Registrar of Companies',
    category: 'trade',
    applicableBusinessTypes: ['private_limited', 'public_limited', 'opc'],
    applicableIndustries: ['it_software', 'construction', 'healthcare', 'education', 'hospitality', 'retail_trade', 'textile_manufacturing', 'chemical_manufacturing', 'metal_manufacturing'],
    frequency: 'annually',
    priority: 'critical',
    penalty: 'Late fee ₹100/day, disqualification of directors',
    governingBody: 'Ministry of Corporate Affairs',
    filingLink: 'https://www.mca.gov.in',
    requiredDocuments: ['Financial Statements', 'Board Resolution', 'Auditor Report'],
  },
];

const regulatoryUpdates = [
  {
    title: 'GST Annual Return Deadline Extended',
    summary: 'CBIC extends GSTR-9 filing deadline for FY 2023-24 to March 31, 2025',
    content: 'The Central Board of Indirect Taxes and Customs (CBIC) has extended the deadline for filing GSTR-9 (Annual Return) for FY 2023-24 to March 31, 2025. Taxpayers are advised to file their returns before the deadline to avoid late fees.',
    sector: 'all',
    category: 'gst',
    source: 'CBIC',
    sourceUrl: 'https://www.cbic.gov.in',
    effectiveDate: new Date('2025-03-31'),
    tags: ['GST', 'GSTR-9', 'Annual Return'],
  },
  {
    title: 'New EPF Wage Ceiling Notification',
    summary: 'EPFO proposes increase in EPF wage ceiling from ₹15,000 to ₹21,000',
    content: 'The Employees Provident Fund Organisation (EPFO) has proposed an increase in the EPF wage ceiling from ₹15,000 to ₹21,000 per month. This will bring more employees under the EPF coverage.',
    sector: 'manufacturing',
    category: 'labor',
    source: 'EPFO',
    sourceUrl: 'https://www.epfindia.gov.in',
    effectiveDate: new Date('2025-04-01'),
    tags: ['EPF', 'Wage Ceiling', 'Labor'],
  },
  {
    title: 'FSSAI Hygiene Rating Mandatory for Restaurants',
    summary: 'FSSAI makes hygiene rating mandatory for all food service establishments',
    content: 'The Food Safety and Standards Authority of India (FSSAI) has made hygiene rating mandatory for all food service establishments with effect from April 2025. Restaurants must display their hygiene rating prominently.',
    sector: 'food',
    category: 'other',
    source: 'FSSAI',
    sourceUrl: 'https://www.fssai.gov.in',
    effectiveDate: new Date('2025-04-01'),
    tags: ['FSSAI', 'Hygiene Rating', 'Restaurant'],
  },
  {
    title: 'Udyam Registration Portal Update',
    summary: 'New features added to Udyam Registration portal for easier MSME registration',
    content: 'The Ministry of MSME has updated the Udyam Registration portal with new features including bulk registration, integration with GST portal, and automated certificate generation.',
    sector: 'all',
    category: 'trade',
    source: 'Ministry of MSME',
    sourceUrl: 'https://udyamregistration.gov.in',
    effectiveDate: new Date('2025-01-01'),
    tags: ['Udyam', 'MSME', 'Registration'],
  },
  {
    title: 'Professional Tax Rate Revision in Maharashtra',
    summary: 'Maharashtra revises professional tax slabs effective April 2025',
    content: 'The Maharashtra government has revised professional tax slabs for FY 2025-26. The maximum professional tax remains at ₹2,500 per year but the income slabs have been revised.',
    sector: 'all',
    category: 'tax',
    source: 'Maharashtra Finance Department',
    effectiveDate: new Date('2025-04-01'),
    tags: ['Professional Tax', 'Maharashtra', 'Tax'],
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await ComplianceRule.deleteMany({});
    await RegulatoryUpdate.deleteMany({});

    await ComplianceRule.insertMany(complianceRules);
    console.log(`✓ Seeded ${complianceRules.length} compliance rules`);

    await RegulatoryUpdate.insertMany(regulatoryUpdates);
    console.log(`✓ Seeded ${regulatoryUpdates.length} regulatory updates`);

    // Create admin user
    const adminExists = await User.findOne({ email: 'admin@msme.com' });
    if (!adminExists) {
      await User.create({
        name: 'Admin User',
        email: 'admin@msme.com',
        password: 'Admin@123',
        role: 'admin',
      });
      console.log('✓ Admin user created: admin@msme.com / Admin@123');
    }

    console.log('\n✅ Seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
