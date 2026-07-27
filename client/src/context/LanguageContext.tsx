import React, { createContext, useContext, useState } from 'react';

type Lang = 'en' | 'ta';

const translations = {
  en: {
    // Nav
    dashboard: 'Dashboard', compliance: 'Compliance', documents: 'Documents',
    regulatory: 'Regulatory', reports: 'Reports', aiAssistant: 'AI Assistant',
    notifications: 'Notifications', settings: 'Settings', adminPanel: 'Admin Panel',
    journey: 'Compliance Journey', signOut: 'Sign Out', collapse: 'Collapse',
    // Dashboard
    complianceScore: 'Compliance Score', totalCompliances: 'Total Compliances',
    completed: 'Completed', inProgress: 'In Progress', pending: 'Pending',
    overdue: 'Overdue', expiringSoon: 'Expiring Soon', riskLevel: 'Risk Level',
    lowRisk: 'Low Risk', mediumRisk: 'Medium Risk', highRisk: 'High Risk',
    nextAction: 'Recommended Next Action', recentActivity: 'Recent Activity',
    smartRecommendations: 'Smart Recommendations', uploadDocument: 'Upload Document',
    viewAll: 'View All', noActivity: 'No recent activity',
    // Compliance Journey
    complianceJourney: 'Compliance Journey',
    journeySubtitle: 'Step-by-step compliance workflow',
    todayTask: "Today's Next Task",
    estimatedTime: 'Estimated Time',
    recommendedNext: 'Recommended Next',
    allCompleted: 'All compliances completed!',
    // Documents
    documentVault: 'Document Vault', uploadDoc: 'Upload Document',
    aiScan: 'AI Scan', analyzing: 'Analyzing document...',
    autoFilled: 'Auto-filled by AI', confirmDetails: 'Confirm Details',
    verifyDoc: 'Verify Document', verified: 'Verified',
    // AI Assistant
    aiTitle: 'AI Compliance Assistant', typeMessage: 'Ask about compliance, licenses, GST...',
    send: 'Send', clearChat: 'Clear Chat',
    // Common
    save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit',
    search: 'Search', filter: 'Filter', loading: 'Loading...',
    noData: 'No data found', error: 'Something went wrong',
    // Status
    statusPending: 'Pending', statusInProgress: 'In Progress',
    statusCompleted: 'Completed', statusOverdue: 'Overdue',
    // Steps
    step_profile: 'Business Profile Setup',
    step_generated: 'Compliance Generated',
    step_document_upload: 'Upload Required Document',
    step_auto_filled: 'Document Details Verified',
    step_in_progress: 'Compliance In Progress',
    step_verification: 'Compliance Verification',
    step_completed: 'Completed',
  },
  ta: {
    // Nav
    dashboard: 'டாஷ்போர்டு', compliance: 'இணக்கம்', documents: 'ஆவணங்கள்',
    regulatory: 'ஒழுங்குமுறை', reports: 'அறிக்கைகள்', aiAssistant: 'AI உதவியாளர்',
    notifications: 'அறிவிப்புகள்', settings: 'அமைப்புகள்', adminPanel: 'நிர்வாக பலகை',
    journey: 'இணக்க பயணம்', signOut: 'வெளியேறு', collapse: 'சுருக்கு',
    // Dashboard
    complianceScore: 'இணக்க மதிப்பெண்', totalCompliances: 'மொத்த இணக்கங்கள்',
    completed: 'முடிந்தது', inProgress: 'நடைபெறுகிறது', pending: 'நிலுவையில்',
    overdue: 'தாமதமானது', expiringSoon: 'விரைவில் காலாவதி', riskLevel: 'ஆபத்து நிலை',
    lowRisk: 'குறைந்த ஆபத்து', mediumRisk: 'நடுத்தர ஆபத்து', highRisk: 'அதிக ஆபத்து',
    nextAction: 'பரிந்துரைக்கப்பட்ட அடுத்த நடவடிக்கை', recentActivity: 'சமீபத்திய செயல்பாடு',
    smartRecommendations: 'புத்திசாலி பரிந்துரைகள்', uploadDocument: 'ஆவணம் பதிவேற்று',
    viewAll: 'அனைத்தும் காண்க', noActivity: 'சமீபத்திய செயல்பாடு இல்லை',
    // Compliance Journey
    complianceJourney: 'இணக்க பயணம்',
    journeySubtitle: 'படிப்படியான இணக்க பணிப்பாய்வு',
    todayTask: 'இன்றைய அடுத்த பணி',
    estimatedTime: 'மதிப்பிடப்பட்ட நேரம்',
    recommendedNext: 'பரிந்துரைக்கப்பட்ட அடுத்தது',
    allCompleted: 'அனைத்து இணக்கங்களும் முடிந்தன!',
    // Documents
    documentVault: 'ஆவண கோட்டை', uploadDoc: 'ஆவணம் பதிவேற்று',
    aiScan: 'AI ஸ்கேன்', analyzing: 'ஆவணம் பகுப்பாய்வு செய்கிறது...',
    autoFilled: 'AI மூலம் தானாக நிரப்பப்பட்டது', confirmDetails: 'விவரங்களை உறுதிப்படுத்து',
    verifyDoc: 'ஆவணத்தை சரிபார்', verified: 'சரிபார்க்கப்பட்டது',
    // AI Assistant
    aiTitle: 'AI இணக்க உதவியாளர்', typeMessage: 'இணக்கம், உரிமம், GST பற்றி கேளுங்கள்...',
    send: 'அனுப்பு', clearChat: 'அரட்டையை அழி',
    // Common
    save: 'சேமி', cancel: 'ரத்து செய்', delete: 'நீக்கு', edit: 'திருத்து',
    search: 'தேடு', filter: 'வடிகட்டு', loading: 'ஏற்றுகிறது...',
    noData: 'தரவு இல்லை', error: 'பிழை ஏற்பட்டது',
    // Status
    statusPending: 'நிலுவையில்', statusInProgress: 'நடைபெறுகிறது',
    statusCompleted: 'முடிந்தது', statusOverdue: 'தாமதமானது',
    // Steps
    step_profile: 'வணிக சுயவிவர அமைப்பு',
    step_generated: 'இணக்கம் உருவாக்கப்பட்டது',
    step_document_upload: 'தேவையான ஆவணம் பதிவேற்று',
    step_auto_filled: 'ஆவண விவரங்கள் சரிபார்க்கப்பட்டன',
    step_in_progress: 'இணக்கம் நடைபெறுகிறது',
    step_verification: 'இணக்க சரிபார்ப்பு',
    step_completed: 'முடிந்தது',
  },
};

type TranslationKey = keyof typeof translations.en;

interface LangContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LangContext = createContext<LangContextType>({
  lang: 'en', setLang: () => {}, t: (k) => k,
});

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'en');

  const handleSetLang = (l: Lang) => {
    setLang(l);
    localStorage.setItem('lang', l);
  };

  const t = (key: TranslationKey): string => translations[lang][key] || translations.en[key] || key;

  return <LangContext.Provider value={{ lang, setLang: handleSetLang, t }}>{children}</LangContext.Provider>;
};

export const useLang = () => useContext(LangContext);
