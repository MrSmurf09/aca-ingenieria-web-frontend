import { describe, it, expect } from 'vitest';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, toSupportedLanguage } from './languages.const';

describe('toSupportedLanguage', () => {
  it('keeps a supported code and strips the region', () => {
    expect(toSupportedLanguage('en')).toBe('en');
    expect(toSupportedLanguage('en-US')).toBe('en');
    expect(toSupportedLanguage('ES-co')).toBe('es');
  });

  it('falls back to the default for unsupported or missing languages', () => {
    expect(toSupportedLanguage('fr')).toBe(DEFAULT_LANGUAGE);
    expect(toSupportedLanguage(undefined)).toBe(DEFAULT_LANGUAGE);
  });
});

describe('SUPPORTED_LANGUAGES', () => {
  // Drift guard: adding a locales/<code>/ folder without listing it here (or the reverse) fails this test.
  it('matches the locale folders the app ships', () => {
    const folders = Object.keys(import.meta.glob('./locales/*/navbar.json')).map(
      (path) => path.split('/')[2]
    );

    expect([...folders].sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
  });
});
