import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'herbsafe-language';

// Same lazy-init + persist-on-change pattern as useTheme.js, so a reload
// keeps the selected language exactly the way it already keeps the theme.
function getInitialLanguage() {
  if (typeof window === 'undefined') return 'en';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'tw' || stored === 'en' ? stored : 'en';
}

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      /* storage can be unavailable (private browsing, quota) - language still
         works for the session, it just won't survive a reload */
    }
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}