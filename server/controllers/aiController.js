const BusinessProfile = require('../models/BusinessProfile');

exports.chat = async (req, res, next) => {
  try {
    const { message } = req.body;
    const profile = await BusinessProfile.findOne({ user: req.user._id });

    const context = profile
      ? `Business: ${profile.businessName}, Industry: ${profile.industry}, Type: ${profile.businessType}, State: ${profile.state}, Turnover: ${profile.annualTurnover}, Employees: ${profile.numberOfEmployees}`
      : 'No business profile set up yet';

    const systemPrompt = `You are a compliance expert assistant for Indian MSMEs. 
Business Context: ${context}
Help with: applicable compliances, required documents, filing procedures, renewal guidance, penalties.
Be concise, practical, and specific to Indian regulations. Format responses clearly.`;

    let reply = '';

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key') {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\nUser: ${message}` }] }],
          }),
        }
      );
      const data = await response.json();
      reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to get response';
    } else {
      reply = getStaticResponse(message, profile);
    }

    res.json({ success: true, reply });
  } catch (error) {
    next(error);
  }
};

function getStaticResponse(message, profile) {
  const msg = message.toLowerCase();
  const industry = profile?.industry || '';

  if (msg.includes('gst')) {
    return `**GST Compliance for your business:**\n\n• Registration required if turnover > ₹40 lakhs (goods) or ₹20 lakhs (services)\n• File GSTR-1 monthly/quarterly\n• File GSTR-3B monthly\n• Annual return GSTR-9\n• Keep invoices for 6 years\n\nVisit: https://www.gst.gov.in`;
  }
  if (msg.includes('epf') || msg.includes('provident fund')) {
    return `**EPF Compliance:**\n\n• Mandatory for establishments with 20+ employees\n• Employee contribution: 12% of basic salary\n• Employer contribution: 12% (3.67% EPF + 8.33% EPS)\n• Monthly filing by 15th of next month\n\nVisit: https://www.epfindia.gov.in`;
  }
  if (msg.includes('fssai') || msg.includes('food')) {
    return `**FSSAI License:**\n\n• Basic Registration: Turnover < ₹12 lakhs\n• State License: Turnover ₹12L - ₹20Cr\n• Central License: Turnover > ₹20Cr\n• Renewal: Annually\n• Penalty for non-compliance: Up to ₹5 lakhs\n\nVisit: https://foscos.fssai.gov.in`;
  }
  if (msg.includes('factory') || msg.includes('license')) {
    return `**Factory License:**\n\n• Required for manufacturing units with 10+ workers (with power) or 20+ workers (without power)\n• Apply to State Factory Inspector\n• Annual renewal required\n• Compliance with Factories Act 1948`;
  }
  if (msg.includes('document') || msg.includes('required')) {
    return `**Common Documents Required:**\n\n1. GST Certificate\n2. PAN Card\n3. Trade License\n4. Udyam Registration\n5. Factory License (if applicable)\n6. FSSAI License (food businesses)\n7. Fire Safety NOC\n8. Pollution Control Certificate\n9. EPF/ESI Registration\n10. Professional Tax Certificate`;
  }

  return `**MSME Compliance Assistant**\n\nI can help you with:\n• GST registration and filing\n• Labor law compliance (EPF, ESI, PT)\n• Industry-specific licenses\n• Document requirements\n• Filing deadlines and procedures\n• Penalty information\n\nPlease ask a specific question about your compliance requirements.`;
}
