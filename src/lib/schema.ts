import { site, siteOrigin } from "../site.config";
import { htmlLang, type Lang } from "../data/i18n";
import { appStoreLink, appVersion, content, plain } from "../data/topics";

const abs = (path: string) => new URL(path, siteOrigin).href;

/** The app itself. No ratings or download counts: none are published here. */
export function appSchema(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: site.name,
    description: content(lang).home.description,
    applicationCategory: "ProductivityApplication",
    operatingSystem: "iOS 17.0 or later",
    softwareVersion: appVersion,
    inLanguage: ["en", "es"],
    url: abs("/"),
    downloadUrl: appStoreLink(lang),
    installUrl: appStoreLink(lang),
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: appStoreLink(lang) },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

export function faqSchema(faq: { q: string; a: string }[], lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: htmlLang[lang],
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: plain(item.q),
      acceptedAnswer: { "@type": "Answer", text: plain(item.a) },
    })),
  };
}

export function websiteSchema(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: abs("/"),
    inLanguage: htmlLang[lang],
  };
}
