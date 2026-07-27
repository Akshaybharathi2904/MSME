const BusinessProfile = require('../models/BusinessProfile');
const UserCompliance = require('../models/UserCompliance');
const Notification = require('../models/Notification');

// Document type → compliance title mapping
const DOC_COMPLIANCE_MAP = {
  gst: 'GST Registration & Filing',
  pan: 'Income Tax Filing',
  trade_license: 'Trade License',
  factory_license: 'Factory License',
  fire_safety: 'Fire Safety NOC',
  pollution: 'Pollution Control Certificate',
  fssai: 'FSSAI License',
  epf: 'EPF Registration & Contribution',
  esi: 'ESI Registration & Contribution',
  professional_tax: 'Professional Tax Registration',
  shops_establishment: 'Shops & Establishments Registration',
};

exports.analyzeDocument = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const profile = await BusinessProfile.findOne({ user: req.user._id });
    const businessName = profile?.businessName || '';
    const gstNumber = profile?.gstNumber || '';
    const panNumber = profile?.panNumber || '';

    let extracted = null;

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key') {
      extracted = await analyzeWithGemini(req.file, businessName);
    }

    if (!extracted) {
      extracted = inferFromFilename(req.file.originalname);
    }

    // Compute renewal date = expiryDate - 30 days (never fake dates)
    let renewalDate = null;
    if (extracted.expiryDate) {
      const exp = new Date(extracted.expiryDate);
      if (!isNaN(exp.getTime())) {
        const renewal = new Date(exp);
        renewal.setDate(renewal.getDate() - 30);
        renewalDate = renewal.toISOString().split('T')[0];
      }
    }

    // Find matching compliance
    let matchedCompliance = null;
    if (extracted.category && DOC_COMPLIANCE_MAP[extracted.category]) {
      const complianceTitle = DOC_COMPLIANCE_MAP[extracted.category];
      const compliance = await UserCompliance.findOne({
        user: req.user._id,
        title: { $regex: complianceTitle, $options: 'i' },
        status: { $ne: 'completed' },
      });
      if (compliance) matchedCompliance = compliance._id;
    }

    res.json({
      success: true,
      extracted: { ...extracted, renewalDate },
      matchedCompliance,
    });
  } catch (error) {
    next(error);
  }
};

exports.confirmUpload = async (req, res, next) => {
  try {
    const { documentId, complianceId } = req.body;

    // Link document to compliance and set status to in_progress
    if (complianceId) {
      await UserCompliance.findOneAndUpdate(
        { _id: complianceId, user: req.user._id },
        { status: 'in_progress' },
        { new: true }
      );
    }

    // Create notification
    await Notification.create({
      user: req.user._id,
      title: 'Document Uploaded Successfully',
      message: 'Your document has been uploaded and linked to the compliance. Please verify the details to mark it complete.',
      type: 'system',
      actionUrl: '/documents',
    });

    res.json({ success: true, message: 'Document confirmed and compliance updated to In Progress' });
  } catch (error) {
    next(error);
  }
};

// ─── Gemini Vision Analysis ───────────────────────────────────────────────────
async function analyzeWithGemini(file, businessName) {
  try {
    let base64 = null;
    if (file.buffer) {
      base64 = Buffer.from(file.buffer).toString('base64');
    } else if (file.path) {
      // Fetch file from cloudinary URL and convert to base64
      const res = await fetch(file.path);
      const arrayBuffer = await res.arrayBuffer();
      base64 = Buffer.from(arrayBuffer).toString('base64');
    }

    // If no buffer or path fetched, use filename inference
    if (!base64) return null;

    const mimeType = file.mimetype || 'application/pdf';

    const prompt = `You are an expert at reading Indian business compliance documents.
Analyze this document and extract the following information in JSON format only (no markdown, no explanation):
{
  "documentType": "one of: GST Certificate, PAN Card, Factory License, Trade License, Fire Safety NOC, Pollution Control Certificate, FSSAI License, EPF Registration, ESI Registration, Professional Tax, Shops & Establishment, Other",
  "category": "one of: gst, pan, factory_license, trade_license, fire_safety, pollution, fssai, epf, esi, professional_tax, shops_establishment, other",
  "title": "document title as shown",
  "businessName": "business name from document",
  "documentNumber": "certificate/registration number",
  "gstNumber": "GST number if present",
  "panNumber": "PAN number if present",
  "cinNumber": "CIN number if present",
  "udyamNumber": "Udyam registration number if present",
  "issueDate": "YYYY-MM-DD format or null",
  "expiryDate": "YYYY-MM-DD format or null - ONLY if explicitly stated, never guess",
  "issuingAuthority": "issuing authority name"
}
Business context: ${businessName}
Return ONLY valid JSON.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 512 },
        }),
      }
    );

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]);
  } catch {
    return null;
  }
}

// ─── Filename-based inference fallback ───────────────────────────────────────
function inferFromFilename(filename) {
  const name = filename.toLowerCase();
  if (name.includes('gst')) return { category: 'gst', title: 'GST Certificate', documentType: 'GST Certificate' };
  if (name.includes('pan')) return { category: 'pan', title: 'PAN Card', documentType: 'PAN Card' };
  if (name.includes('fssai') || name.includes('food')) return { category: 'fssai', title: 'FSSAI License', documentType: 'FSSAI License' };
  if (name.includes('factory')) return { category: 'factory_license', title: 'Factory License', documentType: 'Factory License' };
  if (name.includes('trade')) return { category: 'trade_license', title: 'Trade License', documentType: 'Trade License' };
  if (name.includes('fire')) return { category: 'fire_safety', title: 'Fire Safety NOC', documentType: 'Fire Safety NOC' };
  if (name.includes('pollution') || name.includes('pcb')) return { category: 'pollution', title: 'Pollution Control Certificate', documentType: 'Pollution Control Certificate' };
  if (name.includes('epf') || name.includes('provident')) return { category: 'epf', title: 'EPF Registration', documentType: 'EPF Registration' };
  if (name.includes('esi')) return { category: 'esi', title: 'ESI Registration', documentType: 'ESI Registration' };
  if (name.includes('professional') || name.includes('pt_')) return { category: 'professional_tax', title: 'Professional Tax Certificate', documentType: 'Professional Tax' };
  if (name.includes('shop') || name.includes('establishment')) return { category: 'shops_establishment', title: 'Shops & Establishment Certificate', documentType: 'Shops & Establishment' };
  return { category: 'other', title: filename.replace(/\.[^.]+$/, ''), documentType: 'Other' };
}
