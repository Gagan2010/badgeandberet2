import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Translation data
const translations = {
  english: {
    // Dashboard Layout
    candidatePortal: "Candidate Portal",
    teacherPortal: "Teacher Portal", 
    adminPortal: "Admin Portal",
    candidate: "Candidate",
    teacher: "Teacher",
    administrator: "Administrator",
    profile: "Profile",
    settings: "Settings",
    logout: "Logout",
    
    // Settings Dialog
    settingsTitle: "Settings",
    settingsDescription: "Manage your account settings and preferences.",
    profileInformation: "Profile Information",
    profileDescription: "Update your personal information and account details.",
    fullName: "Full Name",
    email: "Email",
    appearance: "Appearance",
    appearanceDescription: "Customize the look and feel of your dashboard.",
    theme: "Theme",
    themeDescription: "Choose your preferred theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    languageRegion: "Language & Region",
    languageDescription: "Set your preferred language and regional settings.",
    language: "Language",
    languageSelectDescription: "Choose your preferred language for the interface.",
    notifications: "Notifications",
    markAllRead: "Mark all read",
    noNotifications: "No notifications yet",
    notificationsDescription: "Manage how you receive notifications and updates.",
    pushNotifications: "Push Notifications",
    pushNotificationsDescription: "Receive notifications about test updates and results.",
    emailNotifications: "Email Notifications",
    emailNotificationsDescription: "Receive important updates via email.",
    security: "Security",
    securityDescription: "Manage your account security preferences.",
    autoLogout: "Auto Logout",
    autoLogoutDescription: "Automatically logout after 30 minutes of inactivity.",
    cancel: "Cancel",
    saveSettings: "Save Settings",
    saving: "Saving...",
    
    // Common
    loading: "Loading...",
    success: "Success",
    error: "Error",
    settingsUpdated: "Settings updated successfully",
    failedToLoadSettings: "Failed to load settings",
    failedToUpdateSettings: "Failed to update settings",
    
    // Dashboard content
    welcome: "Welcome",
    dashboard: "Dashboard",
    testHistory: "Test History",
    submitTest: "Submit Test",
    viewResults: "View Results",
  },
  hindi: {
    // Dashboard Layout
    candidatePortal: "अभ्यर्थी पोर्टल",
    teacherPortal: "शिक्षक पोर्टल",
    adminPortal: "प्रशासक पोर्टल", 
    candidate: "अभ्यर्थी",
    teacher: "शिक्षक",
    administrator: "प्रशासक",
    profile: "प्रोफ़ाइल",
    settings: "सेटिंग्स",
    logout: "लॉग आउट",
    
    // Settings Dialog
    settingsTitle: "सेटिंग्स",
    settingsDescription: "अपने खाता सेटिंग्स और प्राथमिकताओं को प्रबंधित करें।",
    profileInformation: "प्रोफ़ाइल जानकारी",
    profileDescription: "अपनी व्यक्तिगत जानकारी और खाता विवरण अपडेट करें।",
    fullName: "पूरा नाम",
    email: "ईमेल",
    appearance: "रूप-रंग",
    appearanceDescription: "अपने डैशबोर्ड का रूप और अनुभव कस्टमाइज़ करें।",
    theme: "थीम",
    themeDescription: "अपनी पसंदीदा थीम चुनें",
    light: "हल्का",
    dark: "गहरा",
    system: "सिस्टम",
    languageRegion: "भाषा और क्षेत्र",
    languageDescription: "अपनी पसंदीदी भाषा और क्षेत्रीय सेटिंग्स सेट करें।",
    language: "भाषा",
    languageSelectDescription: "इंटरफ़ेस के लिए अपनी पसंदीदा भाषा चुनें।",
    notifications: "सूचनाएं",
    markAllRead: "सभी को पढ़े गए के रूप में चिह्नित करें",
    noNotifications: "अभी तक कोई सूचना नहीं",
    notificationsDescription: "प्रबंधित करें कि आप सूचनाएं और अपडेट कैसे प्राप्त करते हैं।",
    pushNotifications: "पुश सूचनाएं",
    pushNotificationsDescription: "टेस्ट अपडेट और परिणामों के बारे में सूचनाएं प्राप्त करें।",
    emailNotifications: "ईमेल सूचनाएं",
    emailNotificationsDescription: "ईमेल के माध्यम से महत्वपूर्ण अपडेट प्राप्त करें।",
    security: "सुरक्षा",
    securityDescription: "अपने खाते की सुरक्षा प्राथमिकताओं को प्रबंधित करें।",
    autoLogout: "स्वचालित लॉगआउट",
    autoLogoutDescription: "30 मिनट निष्क्रियता के बाद स्वचालित रूप से लॉगआउट करें।",
    cancel: "रद्द करें",
    saveSettings: "सेटिंग्स सेव करें",
    saving: "सेव हो रहा है...",
    
    // Common
    loading: "लोड हो रहा है...",
    success: "सफलता",
    error: "त्रुटि",
    settingsUpdated: "सेटिंग्स सफलतापूर्वक अपडेट हो गईं",
    failedToLoadSettings: "सेटिंग्स लोड करने में विफल",
    failedToUpdateSettings: "सेटिंग्स अपडेट करने में विफल",
    
    // Dashboard content
    welcome: "स्वागत",
    dashboard: "डैशबोर्ड",
    testHistory: "टेस्ट इतिहास",
    submitTest: "टेस्ट जमा करें",
    viewResults: "परिणाम देखें",
  }
};

type Language = 'english' | 'hindi';
type TranslationKey = keyof typeof translations.english;

interface TranslationContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

interface TranslationProviderProps {
  children: ReactNode;
}

export const TranslationProvider = ({ children }: TranslationProviderProps) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('language') as Language;
    return saved && (saved === 'english' || saved === 'hindi') ? saved : 'english';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('language', lang);
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] || translations.english[key] || key;
  };

  useEffect(() => {
    // Listen for language changes from other tabs/windows
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'language' && e.newValue) {
        const newLang = e.newValue as Language;
        if (newLang === 'english' || newLang === 'hindi') {
          setLanguageState(newLang);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <TranslationContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};