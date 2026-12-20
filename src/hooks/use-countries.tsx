import { countryCodeEmoji } from 'country-code-emoji';
import translatedCountries from 'i18n-iso-countries';
import en from 'i18n-iso-countries/langs/en.json';
import es from 'i18n-iso-countries/langs/es.json';
import fr from 'i18n-iso-countries/langs/fr.json';
import nl from 'i18n-iso-countries/langs/nl.json';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

translatedCountries.registerLocale(en);
translatedCountries.registerLocale(fr);
translatedCountries.registerLocale(nl);
translatedCountries.registerLocale(es);

export const useCountries = () => {
  const { i18n } = useTranslation();

  const [countriesTranslated, setCountriesTranslated] = useState<[string, string][]>([]);
  const [countriesEmojis, setCountriesEmojis] = useState<string[]>([]);

  useEffect(() => {
    // Only en/fr/nl/es locales are registered; fall back to English for any other UI language
    // (otherwise getNames returns {} and the list is empty).
    const lang = (i18n.language || 'en').slice(0, 2);
    const byLang = translatedCountries.getNames(lang);
    const names = Object.keys(byLang).length ? byLang : translatedCountries.getNames('en');
    const sorted = Object.entries(names).sort((a, b) => (a[1].toLowerCase() < b[1].toLowerCase() ? -1 : 1));
    setCountriesEmojis(sorted.map((el) => el[0]).map(countryCodeEmoji));
    setCountriesTranslated(sorted);
  }, []);

  return {
    countries: countriesTranslated.map((country, i) => ({
      code: country[0],
      label: country[1],
      emoji: countriesEmojis[i],
    })),
  };
};
