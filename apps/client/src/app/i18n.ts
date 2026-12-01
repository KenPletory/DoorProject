import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from '../locales/fr.json';
import en from '../locales/en.json';
const stored = localStorage.getItem('laporte.language');
void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: stored === 'fr' || stored === 'en' ? stored : navigator.language.startsWith('fr') ? 'fr' : 'en',
  fallbackLng: 'fr', supportedLngs: ['fr', 'en'],
  interpolation: { escapeValue: false }
});
function updateLanguage(language: string) {
  document.documentElement.lang = language;
  document.title = i18n.t('app.name');
  localStorage.setItem('laporte.language', language);
}
i18n.on('languageChanged', updateLanguage);
updateLanguage(i18n.language);
export default i18n;
