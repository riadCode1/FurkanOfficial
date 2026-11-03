import React, { createContext, memo, useContext } from "react";

export type AppLanguage = "en" | "ar" | "fr";

export const LanguageContext = createContext<AppLanguage>("en");

export const useAppLanguage = () => useContext(LanguageContext);

let activeLanguage: AppLanguage = "en";

export const LanguageProvider = memo(function LanguageProvider({
  language,
  children,
}: {
  language: AppLanguage;
  children: React.ReactNode;
}) {
  activeLanguage = language;
  return (
    <LanguageContext.Provider value={language}>
      {children}
    </LanguageContext.Provider>
  );
});

export const getActiveLanguage = () => activeLanguage;
