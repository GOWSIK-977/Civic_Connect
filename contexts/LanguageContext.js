import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

let AsyncStorage = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch (e) {
  AsyncStorage = null;
}

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (key, fallback) => fallback || key,
});

const translations = {
  en: {
    home_title: 'Transform Jharkhand Together',
    home_subtitle: 'Report civic issues, track their resolution, and help build a better Jharkhand. Your voice matters in shaping our community.',
    nav_home: 'Home',
    nav_contact: 'Contact',
    nav_feedback: 'Feedback',
    header_subtext: 'Government of Jharkhand',
    report_issue: 'Report an Issue',
    how_we_help: 'How We Help',
    how_it_works: 'How It Works',
    common_issues: 'Common Issues You Can Report',
    our_impact: 'Our Impact',
    cta_title: 'Ready to Make a Difference?',
    cta_desc: 'Join thousands of citizens who are transforming Jharkhand by reporting and resolving civic issues',
    cta_get_started: 'Get Started Now',
    cta_learn_more: 'Learn More',
    language_select_title: 'Select Language',

    // Feed/FAQ
    faq_title: 'Frequently Asked Questions',
    faq_subtitle: 'Find answers about reporting, tracking, and resolving civic issues in Jharkhand',
    faq_how_help: 'How Can We Help You?',
    faq_no_results: 'No questions found',
    faq_no_results_hint: 'Try adjusting your search or filter criteria',
    contact_support: 'Contact Support',
    still_questions: 'Still have questions?',
    still_questions_text: 'Cannot find the answer you are looking for? Please reach out to our friendly support team.',
  },
  hi: {
    home_title: 'झारखंड को साथ मिलकर बदलें',
    home_subtitle: 'नागरिक समस्याएँ रिपोर्ट करें, उनकी प्रगति ट्रैक करें और बेहतर झारखंड बनाने में मदद करें। आपका योगदान हमारे समुदाय को आकार देता है।',
    nav_home: 'होम',
    nav_contact: 'संपर्क',
    nav_feedback: 'फीडबैक',
    header_subtext: 'झारखंड सरकार',
    report_issue: 'समस्या रिपोर्ट करें',
    how_we_help: 'हम कैसे मदद करते हैं',
    how_it_works: 'यह कैसे काम करता है',
    common_issues: 'आप किन सामान्य समस्याओं की रिपोर्ट कर सकते हैं',
    our_impact: 'हमारा प्रभाव',
    cta_title: 'बदलाव लाने के लिए तैयार?',
    cta_desc: 'हजारों नागरिकों के साथ जुड़ें जो रिपोर्ट कर और समाधान कर झारखंड को बेहतर बना रहे हैं',
    cta_get_started: 'शुरू करें',
    cta_learn_more: 'और जानें',
    language_select_title: 'भाषा चुनें',

    // Feed/FAQ
    faq_title: 'अक्सर पूछे जाने वाले प्रश्न',
    faq_subtitle: 'झारखंड में रिपोर्टिंग, ट्रैकिंग और समाधान से जुड़े सवालों के जवाब पाएँ',
    faq_how_help: 'हम आपकी कैसे मदद कर सकते हैं?',
    faq_no_results: 'कोई प्रश्न नहीं मिला',
    faq_no_results_hint: 'कृपया अपनी खोज या फ़िल्टर बदलकर देखें',
    contact_support: 'सहायता से संपर्क करें',
    still_questions: 'क्या अभी भी प्रश्न हैं?',
    still_questions_text: 'जो उत्तर आप ढूंढ रहे हैं वह नहीं मिला? कृपया हमारी सहायता टीम से संपर्क करें।',
  },
};

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    (async () => {
      try {
        if (AsyncStorage) {
          const saved = await AsyncStorage.getItem('@app_language');
          if (saved) setLanguageState(saved);
        }
      } catch {}
    })();
  }, []);

  const setLanguage = async (lang) => {
    setLanguageState(lang);
    try {
      if (AsyncStorage) await AsyncStorage.setItem('@app_language', lang);
    } catch {}
  };

  const t = (key, fallback) => {
    const dict = translations[language] || translations.en;
    return dict[key] || fallback || key;
  };

  const value = useMemo(() => ({ language, setLanguage, t }), [language]);

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
