const BusinessProfile = require('../models/BusinessProfile');
const ComplianceRule = require('../models/ComplianceRule');
const UserCompliance = require('../models/UserCompliance');

exports.getProfile = async (req, res, next) => {
  try {
    const profile = await BusinessProfile.findOne({ user: req.user._id });
    res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

exports.createOrUpdateProfile = async (req, res, next) => {
  try {
    const data = { ...req.body, user: req.user._id, isProfileComplete: true };
    const profile = await BusinessProfile.findOneAndUpdate(
      { user: req.user._id },
      data,
      { new: true, upsert: true, runValidators: true }
    );

    await syncComplianceRules(req.user._id, profile);

    res.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

// ─── Rule Definitions ────────────────────────────────────────────────────────

const UNIVERSAL_RULES = [
  {
    title: 'GST Registration & Filing',
    description: 'Goods and Services Tax registration and periodic filing (GSTR-1, GSTR-3B, GSTR-9)',
    category: 'tax', priority: 'critical', frequency: 'monthly',
    governingBody: 'GST Council / CBIC', filingLink: 'https://www.gst.gov.in',
  },
  {
    title: 'Income Tax Filing',
    description: 'Annual income tax return filing for business income',
    category: 'tax', priority: 'critical', frequency: 'annually',
    governingBody: 'Income Tax Department', filingLink: 'https://www.incometax.gov.in',
  },
  {
    title: 'Udyam Registration (MSME)',
    description: 'Online registration for Micro, Small and Medium Enterprises on Udyam portal',
    category: 'trade', priority: 'medium', frequency: 'one_time',
    governingBody: 'Ministry of MSME', filingLink: 'https://udyamregistration.gov.in',
  },
  {
    title: 'Professional Tax Registration',
    description: 'Professional tax registration and payment for businesses and employees',
    category: 'professional', priority: 'medium', frequency: 'monthly',
    governingBody: 'State Commercial Tax Department',
  },
  {
    title: 'TDS Deduction & Filing',
    description: 'Tax Deducted at Source — deduction and quarterly filing of TDS returns',
    category: 'tax', priority: 'high', frequency: 'quarterly',
    governingBody: 'Income Tax Department / TRACES', filingLink: 'https://www.tdscpc.gov.in',
  },
];

// Rules by legal entity (businessType)
const ENTITY_RULES = {
  private_limited: [
    { title: 'Annual Return Filing (MCA)', description: 'Annual return and financial statements filing with Registrar of Companies (ROC)', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs', filingLink: 'https://www.mca.gov.in' },
    { title: 'Board Meeting Compliance', description: 'Minimum 4 board meetings per year as per Companies Act 2013', category: 'other', priority: 'high', frequency: 'quarterly', governingBody: 'Ministry of Corporate Affairs' },
    { title: 'Statutory Audit', description: 'Mandatory statutory audit by a Chartered Accountant', category: 'tax', priority: 'critical', frequency: 'annually', governingBody: 'ICAI' },
    { title: 'Director KYC (DIR-3 KYC)', description: 'Annual KYC filing for all directors of the company', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs' },
  ],
  public_limited: [
    { title: 'Annual Return Filing (MCA)', description: 'Annual return and financial statements filing with Registrar of Companies (ROC)', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs' },
    { title: 'Statutory Audit', description: 'Mandatory statutory audit by a Chartered Accountant', category: 'tax', priority: 'critical', frequency: 'annually', governingBody: 'ICAI' },
    { title: 'SEBI Compliance', description: 'Compliance with SEBI regulations for listed companies', category: 'trade', priority: 'critical', frequency: 'quarterly', governingBody: 'SEBI' },
    { title: 'Board Meeting Compliance', description: 'Minimum 4 board meetings per year as per Companies Act 2013', category: 'other', priority: 'high', frequency: 'quarterly', governingBody: 'Ministry of Corporate Affairs' },
  ],
  opc: [
    { title: 'Annual Return Filing (MCA)', description: 'Annual return filing for One Person Company with ROC', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs' },
    { title: 'Statutory Audit', description: 'Mandatory statutory audit by a Chartered Accountant', category: 'tax', priority: 'critical', frequency: 'annually', governingBody: 'ICAI' },
  ],
  section_8: [
    { title: 'Annual Return Filing (MCA)', description: 'Annual return filing for Section 8 Company with ROC', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs' },
    { title: 'FCRA Registration', description: 'Foreign Contribution Regulation Act registration if receiving foreign funds', category: 'trade', priority: 'medium', frequency: 'one_time', governingBody: 'Ministry of Home Affairs' },
    { title: 'Statutory Audit', description: 'Mandatory statutory audit by a Chartered Accountant', category: 'tax', priority: 'critical', frequency: 'annually', governingBody: 'ICAI' },
  ],
  llp: [
    { title: 'LLP Annual Return Filing', description: 'Annual return filing for LLP with Ministry of Corporate Affairs', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs' },
    { title: 'LLP Statement of Accounts', description: 'Filing of Statement of Accounts and Solvency with ROC', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Ministry of Corporate Affairs' },
  ],
  partnership_firm: [
    { title: 'Partnership Firm Registration', description: 'Registration of partnership firm with Registrar of Firms', category: 'trade', priority: 'high', frequency: 'one_time', governingBody: 'Registrar of Firms' },
  ],
  sole_proprietorship: [
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
  ],
  cooperative_society: [
    { title: 'Cooperative Society Registration', description: 'Registration under State Cooperative Societies Act', category: 'trade', priority: 'critical', frequency: 'one_time', governingBody: 'Registrar of Cooperative Societies' },
    { title: 'Annual General Meeting (AGM)', description: 'Mandatory AGM for cooperative societies', category: 'other', priority: 'high', frequency: 'annually', governingBody: 'Registrar of Cooperative Societies' },
  ],
  trust_ngo: [
    { title: 'Trust / NGO Registration', description: 'Registration under Indian Trusts Act or Societies Registration Act', category: 'trade', priority: 'critical', frequency: 'one_time', governingBody: 'Charity Commissioner / Registrar' },
    { title: '12A & 80G Registration', description: 'Income tax exemption registration for NGOs', category: 'tax', priority: 'high', frequency: 'one_time', governingBody: 'Income Tax Department' },
  ],
};

// Rules by industry
const INDUSTRY_RULES = {
  manufacturing: [
    { title: 'Factory License', description: 'License under Factories Act 1948 for manufacturing units', category: 'factory', priority: 'critical', frequency: 'annually', governingBody: 'State Factory Inspector' },
    { title: 'Pollution Control Certificate', description: 'Consent to Establish and Operate from State Pollution Control Board', category: 'environmental', priority: 'critical', frequency: 'annually', governingBody: 'State Pollution Control Board' },
    { title: 'Fire Safety NOC', description: 'No Objection Certificate from Fire Department', category: 'fire_safety', priority: 'high', frequency: 'annually', governingBody: 'State Fire Department' },
    { title: 'Labour Welfare Fund', description: 'Contribution to Labour Welfare Fund as per state rules', category: 'labor', priority: 'low', frequency: 'half_yearly', governingBody: 'State Labour Welfare Board' },
  ],
  food_beverage: [
    { title: 'FSSAI License', description: 'Food Safety and Standards Authority of India license', category: 'food_safety', priority: 'critical', frequency: 'annually', governingBody: 'FSSAI', filingLink: 'https://foscos.fssai.gov.in' },
    { title: 'Trade License', description: 'Municipal trade license for food business operations', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Municipal Corporation' },
    { title: 'Fire Safety NOC', description: 'Fire No Objection Certificate for food premises', category: 'fire_safety', priority: 'high', frequency: 'annually', governingBody: 'State Fire Department' },
    { title: 'Health Trade License', description: 'Health trade license from local municipal authority', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Municipal Health Department' },
  ],
  it_services: [
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
    { title: 'Software Export Declaration', description: 'Declaration for software exports under STPI/SEZ if applicable', category: 'trade', priority: 'medium', frequency: 'annually', governingBody: 'STPI / SEZ Authority' },
  ],
  healthcare: [
    { title: 'Clinical Establishment Registration', description: 'Registration under Clinical Establishments Act', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'State Health Department' },
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
    { title: 'Bio-Medical Waste Authorization', description: 'Authorization for bio-medical waste management', category: 'environmental', priority: 'high', frequency: 'annually', governingBody: 'State Pollution Control Board' },
    { title: 'Pharmacy License', description: 'License for pharmacy operations under Drugs and Cosmetics Act', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'State Drug Controller' },
  ],
  retail: [
    { title: 'Trade License', description: 'Municipal trade license for retail operations', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Municipal Corporation' },
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
  ],
  wholesale: [
    { title: 'Trade License', description: 'Municipal trade license for wholesale operations', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Municipal Corporation' },
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
  ],
  construction: [
    { title: 'Building Plan Approval', description: 'Approval of building plans from local authority', category: 'trade', priority: 'critical', frequency: 'one_time', governingBody: 'Local Municipal Authority' },
    { title: 'Labour License (Contract)', description: 'License under Contract Labour Act for construction', category: 'labor', priority: 'high', frequency: 'annually', governingBody: 'State Labour Department' },
    { title: 'RERA Registration', description: 'Real Estate Regulatory Authority registration for real estate projects', category: 'trade', priority: 'critical', frequency: 'one_time', governingBody: 'State RERA Authority' },
    { title: 'Environmental Clearance', description: 'Environmental clearance for construction projects above threshold', category: 'environmental', priority: 'high', frequency: 'one_time', governingBody: 'State Environment Department' },
  ],
  textile_garments: [
    { title: 'Factory License', description: 'License under Factories Act 1948 for textile units', category: 'factory', priority: 'critical', frequency: 'annually', governingBody: 'State Factory Inspector' },
    { title: 'Textile Committee Registration', description: 'Registration with Textile Committee', category: 'trade', priority: 'medium', frequency: 'one_time', governingBody: 'Textile Committee' },
    { title: 'Pollution Control Certificate', description: 'Consent from State Pollution Control Board for textile dyeing/processing', category: 'environmental', priority: 'critical', frequency: 'annually', governingBody: 'State Pollution Control Board' },
  ],
  pharmaceuticals: [
    { title: 'Drug License', description: 'License under Drugs and Cosmetics Act', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'State Drug Controller' },
    { title: 'Pollution Control Certificate', description: 'Consent from State Pollution Control Board', category: 'environmental', priority: 'critical', frequency: 'annually', governingBody: 'State Pollution Control Board' },
    { title: 'GMP Certification', description: 'Good Manufacturing Practice certification for pharmaceutical units', category: 'factory', priority: 'critical', frequency: 'annually', governingBody: 'CDSCO' },
  ],
  hospitality_tourism: [
    { title: 'Hotel License', description: 'License for hotel/hospitality establishment from local authority', category: 'trade', priority: 'critical', frequency: 'annually', governingBody: 'Municipal Corporation' },
    { title: 'FSSAI License', description: 'Food Safety license for food service in hospitality', category: 'food_safety', priority: 'critical', frequency: 'annually', governingBody: 'FSSAI' },
    { title: 'Fire Safety NOC', description: 'Fire NOC for hospitality premises', category: 'fire_safety', priority: 'high', frequency: 'annually', governingBody: 'State Fire Department' },
    { title: 'Tourism Registration', description: 'Registration with State Tourism Department', category: 'trade', priority: 'medium', frequency: 'annually', governingBody: 'State Tourism Department' },
  ],
  financial_services: [
    { title: 'RBI / SEBI Registration', description: 'Registration with RBI or SEBI depending on financial services offered', category: 'trade', priority: 'critical', frequency: 'one_time', governingBody: 'RBI / SEBI' },
    { title: 'KYC / AML Compliance', description: 'Know Your Customer and Anti-Money Laundering compliance', category: 'other', priority: 'critical', frequency: 'annually', governingBody: 'RBI / FIU-IND' },
  ],
  ecommerce: [
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
    { title: 'Consumer Protection Compliance', description: 'Compliance with Consumer Protection (E-Commerce) Rules 2020', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'Ministry of Consumer Affairs' },
  ],
  agriculture: [
    { title: 'APMC License', description: 'Agricultural Produce Market Committee license for trading', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'State APMC' },
    { title: 'Pesticide License', description: 'License for use/sale of pesticides under Insecticides Act', category: 'trade', priority: 'medium', frequency: 'annually', governingBody: 'State Agriculture Department' },
  ],
  logistics: [
    { title: 'Transport Vehicle Permits', description: 'Permits for commercial transport vehicles under Motor Vehicles Act', category: 'trade', priority: 'high', frequency: 'annually', governingBody: 'State Transport Authority' },
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
  ],
  education: [
    { title: 'School / Institution Recognition', description: 'Recognition from State Education Department or relevant board', category: 'trade', priority: 'critical', frequency: 'one_time', governingBody: 'State Education Department' },
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
  ],
  consulting: [
    { title: 'Shops & Establishments Registration', description: 'Registration under State Shops and Establishments Act', category: 'labor', priority: 'high', frequency: 'one_time', governingBody: 'State Labour Department' },
  ],
};

// Employee-count based rules
const EMPLOYEE_RULES = [
  { title: 'EPF Registration & Contribution', description: 'Employee Provident Fund registration and monthly contribution for establishments with 20+ employees', category: 'labor', priority: 'high', frequency: 'monthly', governingBody: 'EPFO', filingLink: 'https://www.epfindia.gov.in', minEmployees: 20 },
  { title: 'ESI Registration & Contribution', description: 'Employee State Insurance registration for establishments with 10+ employees earning ≤₹21,000/month', category: 'labor', priority: 'high', frequency: 'monthly', governingBody: 'ESIC', filingLink: 'https://www.esic.in', minEmployees: 10 },
  { title: 'Gratuity Act Compliance', description: 'Payment of Gratuity Act compliance for establishments with 10+ employees', category: 'labor', priority: 'medium', frequency: 'annually', governingBody: 'State Labour Department', minEmployees: 10 },
];

// Turnover-based rules
const TURNOVER_RULES = [
  { title: 'GST Audit (GSTR-9C)', description: 'GST audit and reconciliation statement for businesses with turnover above ₹5 crore', category: 'tax', priority: 'high', frequency: 'annually', governingBody: 'GST Council / CBIC', minTurnover: 50000000 },
];

// ─── Core Sync Engine ─────────────────────────────────────────────────────────

/**
 * Computes the full set of applicable rule titles for a given profile.
 * Returns a Map<title, ruleObject> for all applicable rules.
 */
function computeApplicableRules(profile) {
  const rulesMap = new Map();

  const add = (rule) => {
    if (!rulesMap.has(rule.title)) {
      rulesMap.set(rule.title, rule);
    }
  };

  // 1. Universal rules — always applicable
  UNIVERSAL_RULES.forEach(add);

  // 2. Legal entity rules
  (ENTITY_RULES[profile.businessType] || []).forEach(add);

  // 3. Industry rules
  (INDUSTRY_RULES[profile.industry] || []).forEach(add);

  // 4. Employee-count rules
  const empCount = Number(profile.numberOfEmployees) || 0;
  EMPLOYEE_RULES.forEach(rule => {
    if (empCount >= rule.minEmployees) {
      const { minEmployees, ...rest } = rule;
      add(rest);
    }
  });

  // 5. Turnover-based rules
  const turnover = Number(profile.annualTurnover) || 0;
  TURNOVER_RULES.forEach(rule => {
    if (turnover >= rule.minTurnover) {
      const { minTurnover, ...rest } = rule;
      add(rest);
    }
  });

  return rulesMap;
}

/**
 * Full sync: adds new applicable rules, removes non-applicable non-completed rules.
 * Preserves completed and in_progress records.
 */
async function syncComplianceRules(userId, profile) {
  const applicableRules = computeApplicableRules(profile);
  const applicableTitles = new Set(applicableRules.keys());

  // Load all existing compliances for this user
  const existing = await UserCompliance.find({ user: userId });
  const existingByTitle = new Map(existing.map(c => [c.title, c]));

  // --- Remove rules that are no longer applicable (only if not completed/in_progress and not custom) ---
  const toRemoveTitles = [];
  for (const [title, compliance] of existingByTitle) {
    if (
      !applicableTitles.has(title) &&
      !compliance.isCustom &&
      compliance.status !== 'completed' &&
      compliance.status !== 'in_progress'
    ) {
      toRemoveTitles.push(compliance._id);
    }
  }
  if (toRemoveTitles.length > 0) {
    await UserCompliance.deleteMany({ _id: { $in: toRemoveTitles } });
  }

  // --- Add new applicable rules that don't exist yet ---
  const toInsert = [];
  for (const [title, rule] of applicableRules) {
    if (!existingByTitle.has(title)) {
      toInsert.push({
        user: userId,
        title: rule.title,
        description: rule.description,
        category: rule.category,
        priority: rule.priority,
        frequency: rule.frequency,
        governingBody: rule.governingBody,
        filingLink: rule.filingLink,
        status: 'pending',
        isCustom: false,
      });
    }
  }

  if (toInsert.length > 0) {
    await UserCompliance.insertMany(toInsert);
  }

  // --- Also sync from DB ComplianceRules collection ---
  const dbRules = await ComplianceRule.find({ isActive: true });
  const dbToInsert = [];
  const refreshedExisting = await UserCompliance.find({ user: userId }).select('title');
  const refreshedTitles = new Set(refreshedExisting.map(c => c.title));

  for (const rule of dbRules) {
    if (refreshedTitles.has(rule.title)) continue;
    const industryMatch = rule.applicableIndustries.length === 0 ||
      rule.applicableIndustries.includes(profile.industry) ||
      rule.applicableIndustries.includes('all');
    const entityMatch = !rule.applicableBusinessTypes || rule.applicableBusinessTypes.length === 0 ||
      rule.applicableBusinessTypes.includes(profile.businessType);
    if (industryMatch && entityMatch) {
      dbToInsert.push({
        user: userId,
        complianceRule: rule._id,
        title: rule.title,
        description: rule.description,
        category: rule.category,
        priority: rule.priority,
        frequency: rule.frequency,
        status: 'pending',
        isCustom: false,
      });
    }
  }

  if (dbToInsert.length > 0) {
    await UserCompliance.insertMany(dbToInsert);
  }
}
