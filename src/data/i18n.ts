/** Languages the site is published in. English lives at the root; the others under `/<lang>/`. */
export const langs = ["en", "es", "fr", "de", "pt", "it"] as const;
export type Lang = (typeof langs)[number];
export const defaultLang: Lang = "en";
/**
 * Languages offered to search engines. The others are machine translations nobody has reviewed:
 * they stay browsable but are `noindex` and left out of the sitemap and hreflang until a native
 * speaker has read them (seo/PLAN.md, B4).
 */
export const indexedLangs: readonly Lang[] = ["en"];
export const isIndexed = (lang: Lang) => indexedLangs.includes(lang);

export const langNames: Record<Lang, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  it: "Italiano",
};

/** `<html lang>` and hreflang value. */
export const htmlLang: Record<Lang, string> = { en: "en", es: "es", fr: "fr", de: "de", pt: "pt-BR", it: "it" };
export const ogLocale: Record<Lang, string> = {
  en: "en_US",
  es: "es_MX",
  fr: "fr_FR",
  de: "de_DE",
  pt: "pt_BR",
  it: "it_IT",
};

/** App Store storefront each language's download links point at. */
export const storefront: Record<Lang, string> = { en: "us", es: "mx", fr: "fr", de: "de", pt: "br", it: "it" };

/** URL segment of the guide directory in each language. */
export const guidesSegment: Record<Lang, string> = {
  en: "guides",
  es: "guias",
  fr: "guides",
  de: "anleitungen",
  pt: "guias",
  it: "guide",
};

/** Languages the app's own interface is translated into (Localizable.xcstrings). */
export const appUiLangs: Lang[] = ["en", "es"];
