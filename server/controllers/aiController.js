const BusinessProfile = require('../models/BusinessProfile');
const UserCompliance = require('../models/UserCompliance');
const Document = require('../models/Document');

const ALLOWED_TOPICS = [
  'gst', 'pan', 'factory', 'trade license', 'fssai', 'food safety',
  'fire safety', 'pollution', 'epf', 'provident fund', 'esi', 'esic',
  'professional tax', 'shops', 'establishment', 'document', 'due date',
  'renewal', 'compliance', 'status', 'report', 'notification', 'dashboard',
  'business profile', 'registration', 'license', 'certificate', 'filing',
  'return', 'penalty', 'audit', 'tds', 'income tax', 'udyam', 'msme',
  'mca', 'roc', 'sebi', 'rbi', 'labour', 'labor', 'gratuity', 'esi',
  'overdue', 'pending', 'completed', 'in progress', 'score', 'health',
];

function isAllowedTopic(message) {
  const lower = message.toLowerCase();
  return ALLOWED_TOPICS.some(t => lower.includes(t));
}

exports.chat = async (req, res, next) => {
  try {
    const { message, language = 'en' } = req.body;

    if (!isAllowedTopic(message)) {
      const reply = language === 'ta'
        ? 'நான் உங்கள் MSME இணக்க உதவியாளர். என்னால் உங்கள் வணிக இணக்கம் மற்றும் ஆவணங்கள் தொடர்பான கேள்விகளுக்கு மட்டுமே பதில் சொல்ல முடியும்.'
        : 'I am your MSME Compliance Assistant. I can only answer questions related to your business compliance and documents.';
      return res.json({ success: true, reply });
    }

    const [profile, compliances, documents] = await Promise.all([
      BusinessProfile.findOne({ user: req.user._id }),
      UserCompliance.find({ user: req.user._id }).select('title status priority dueDate category').limit(20),
      Document.find({ user: req.user._id }).select('title category expiryDate').limit(10),
    ]);

    const profileCtx = profile
      ? `Business: ${profile.businessName}, Type: ${profile.businessType}, Industry: ${profile.industry}, State: ${profile.state}, Employees: ${profile.numberOfEmployees || 'N/A'}, Turnover: ₹${profile.annualTurnover || 'N/A'}, GST: ${profile.gstNumber || 'N/A'}, PAN: ${profile.panNumber || 'N/A'}`
      : 'No business profile set up yet';

    const complianceCtx = compliances.length
      ? compliances.map(c => `${c.title} (${c.status}, ${c.priority} priority${c.dueDate ? ', due: ' + new Date(c.dueDate).toLocaleDateString('en-IN') : ''})`).join('; ')
      : 'No compliances yet';

    const docCtx = documents.length
      ? documents.map(d => `${d.title} [${d.category}${d.expiryDate ? ', expires: ' + new Date(d.expiryDate).toLocaleDateString('en-IN') : ''}]`).join('; ')
      : 'No documents uploaded';

    const langInstruction = language === 'ta'
      ? 'IMPORTANT: Respond in Tamil language (தமிழ்). Use Tamil script.'
      : 'Respond in English.';

    const systemPrompt = `You are a compliance expert assistant for Indian MSMEs. ${langInstruction}
ONLY answer questions about: GST, PAN, Factory License, Trade License, FSSAI, Fire Safety, Pollution, EPF, ESI, Professional Tax, Shops & Establishment, Documents, Due Dates, Renewals, Compliance Status, Reports, Notifications, Dashboard, Business Profile.
If asked anything else, say you can only help with MSME compliance topics.

Business Context: ${profileCtx}
Current Compliances: ${complianceCtx}
Uploaded Documents: ${docCtx}

Be concise, practical, and specific to Indian regulations. Reference the user's actual business data when relevant.`;

    let reply = '';

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key') {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\nUser: ${message}` }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
          }),
        }
      );
      const data = await response.json();
      reply = data.candidates?.[0]?.content?.parts?.[0]?.text || getStaticResponse(message, profile, language);
    } else {
      reply = getStaticResponse(message, profile, language);
    }

    res.json({ success: true, reply });
  } catch (error) {
    next(error);
  }
};

function getStaticResponse(message, profile, language) {
  const msg = message.toLowerCase();

  if (language === 'ta') {
    if (msg.includes('gst')) return '**GST இணக்கம்:**\n\n• ₹40 லட்சத்திற்கு மேல் வருவாய் இருந்தால் பதிவு கட்டாயம்\n• GSTR-1, GSTR-3B மாதாந்திர தாக்கல்\n• GSTR-9 வருடாந்திர தாக்கல்\n\nவலைதளம்: https://www.gst.gov.in';
    if (msg.includes('epf')) return '**EPF இணக்கம்:**\n\n• 20+ ஊழியர்கள் இருந்தால் கட்டாயம்\n• ஊழியர் பங்களிப்பு: அடிப்படை சம்பளத்தில் 12%\n• மாதாந்திர தாக்கல் 15ஆம் தேதிக்குள்\n\nவலைதளம்: https://www.epfindia.gov.in';
    return '**MSME இணக்க உதவியாளர்**\n\nGST, EPF, ESI, தொழிற்சாலை உரிமம், FSSAI பற்றி கேளுங்கள்.';
  }

  if (msg.includes('gst')) return `**GST Compliance:**\n\n• Registration required if turnover > ₹40 lakhs (goods) or ₹20 lakhs (services)\n• File GSTR-1 monthly/quarterly\n• File GSTR-3B monthly\n• Annual return GSTR-9\n\nVisit: https://www.gst.gov.in`;
  if (msg.includes('epf') || msg.includes('provident')) return `**EPF Compliance:**\n\n• Mandatory for 20+ employees\n• Employee: 12% of basic salary\n• Employer: 12% (3.67% EPF + 8.33% EPS)\n• Monthly filing by 15th\n\nVisit: https://www.epfindia.gov.in`;
  if (msg.includes('fssai') || msg.includes('food')) return `**FSSAI License:**\n\n• Basic: Turnover < ₹12 lakhs\n• State: ₹12L - ₹20Cr\n• Central: > ₹20Cr\n• Annual renewal required\n\nVisit: https://foscos.fssai.gov.in`;
  if (msg.includes('esi')) return `**ESI Compliance:**\n\n• Mandatory for 10+ employees earning ≤₹21,000/month\n• Employee: 0.75% of wages\n• Employer: 3.25% of wages\n• Monthly filing by 15th\n\nVisit: https://www.esic.in`;
  if (msg.includes('trade license')) return `**Trade License:**\n\n• Required for all commercial establishments\n• Apply to Municipal Corporation\n• Annual renewal required\n• Penalty for non-compliance varies by state`;
  if (msg.includes('document')) return `**Common Documents Required:**\n\n1. GST Certificate\n2. PAN Card\n3. Trade License\n4. Udyam Registration\n5. Factory License (manufacturing)\n6. FSSAI License (food businesses)\n7. Fire Safety NOC\n8. Pollution Control Certificate\n9. EPF/ESI Registration\n10. Professional Tax Certificate`;
  if (msg.includes('overdue') || msg.includes('pending')) {
    return profile
      ? `**Your Compliance Status:**\n\nPlease check your Compliance page for current status of all your compliances. Overdue items need immediate attention to avoid penalties.`
      : `**Compliance Status:**\n\nPlease set up your Business Profile first to see your applicable compliances.`;
  }
  return `**MSME Compliance Assistant**\n\nI can help you with:\n• GST registration and filing\n• Labor law compliance (EPF, ESI, PT)\n• Industry-specific licenses\n• Document requirements\n• Filing deadlines and penalties\n\nPlease ask a specific compliance question.`;
}
