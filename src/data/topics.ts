import { defaultLang, guidesSegment, htmlLang, isIndexed, langs, storefront, type Lang } from "./i18n";
import en from "./content/en.json";
import es from "./content/es.json";
import fr from "./content/fr.json";
import de from "./content/de.json";
import pt from "./content/pt.json";
import it from "./content/it.json";

export const appStoreId = "6831075122";
/** Date the facts on the guide pages were last checked against the app (version below). */
export const factsChecked = "2026-12-15";
export const appVersion = "1.1";

export type TopicKind = "document" | "task";

/** Order here is the order of the directory. `related` lists other topic ids. */
export const topicMeta = [
  { id: "scan-to-pdf", kind: "task", related: ["searchable-pdf", "photo-to-pdf", "compress-pdf"] },
  { id: "searchable-pdf", kind: "task", related: ["scan-to-pdf", "search-scans", "redact-pdf"] },
  { id: "redact-pdf", kind: "task", related: ["password-protect-pdf", "bank-statement", "id-card"] },
  { id: "password-protect-pdf", kind: "task", related: ["redact-pdf", "compress-pdf", "passport"] },
  { id: "compress-pdf", kind: "task", related: ["merge-pdf", "password-protect-pdf", "scan-to-pdf"] },
  { id: "merge-pdf", kind: "task", related: ["split-pdf", "compress-pdf", "photo-to-pdf"] },
  { id: "split-pdf", kind: "task", related: ["merge-pdf", "compress-pdf", "scan-to-pdf"] },
  { id: "sign-pdf", kind: "task", related: ["contract", "redact-pdf", "password-protect-pdf"] },
  { id: "photo-to-pdf", kind: "task", related: ["scan-to-pdf", "merge-pdf", "searchable-pdf"] },
  { id: "search-scans", kind: "task", related: ["searchable-pdf", "receipt", "offline-scanner"] },
  { id: "expiry-reminders", kind: "task", related: ["passport", "id-card", "insurance"] },
  { id: "export-csv", kind: "task", related: ["receipt", "invoice", "search-scans"] },
  { id: "offline-scanner", kind: "task", related: ["scan-to-pdf", "redact-pdf", "password-protect-pdf"] },
  { id: "receipt", kind: "document", related: ["export-csv", "invoice", "search-scans"] },
  { id: "invoice", kind: "document", related: ["receipt", "export-csv", "utility-bill"] },
  { id: "id-card", kind: "document", related: ["passport", "redact-pdf", "expiry-reminders"] },
  { id: "passport", kind: "document", related: ["id-card", "expiry-reminders", "password-protect-pdf"] },
  { id: "bank-statement", kind: "document", related: ["redact-pdf", "password-protect-pdf", "utility-bill"] },
  { id: "utility-bill", kind: "document", related: ["invoice", "bank-statement", "redact-pdf"] },
  { id: "contract", kind: "document", related: ["sign-pdf", "expiry-reminders", "searchable-pdf"] },
  { id: "insurance", kind: "document", related: ["expiry-reminders", "medical", "contract"] },
  { id: "medical", kind: "document", related: ["redact-pdf", "insurance", "password-protect-pdf"] },
  { id: "education", kind: "document", related: ["employment", "scan-to-pdf", "compress-pdf"] },
  { id: "employment", kind: "document", related: ["bank-statement", "redact-pdf", "education"] },
] as const satisfies ReadonlyArray<{ id: string; kind: TopicKind; related: readonly string[] }>;

export type TopicId = (typeof topicMeta)[number]["id"];

export interface TopicText {
  /** URL slug in this language. */
  slug: string;
  /** Short name used in the directory, breadcrumbs and "related" lists. */
  name: string;
  /** One line under the name in the directory. */
  summary: string;
  /** `<title>`: search phrase first, under about 65 characters. */
  title: string;
  /** Meta description, under about 160 characters. */
  description: string;
  h1: string;
  intro: string;
  /** Facts table: [label, value]. */
  facts: [string, string][];
  /** Numbered steps in the app. `**bold**` marks a label in the app's interface. */
  steps: string[];
  /** What the app does not do for this case. */
  limits: string[];
  faq: { q: string; a: string }[];
}

export interface Content {
  ui: Record<string, string>;
  home: {
    title: string;
    description: string;
    h1: string;
    tagline: string;
    lead: string;
    highlights: { title: string; text: string }[];
    features: { icon: string; title: string; body: string }[];
    steps: string[];
    faq: { q: string; a: string }[];
  };
  directory: { title: string; description: string; h1: string; intro: string };
  topics: Record<TopicId, TopicText>;
}

const all = { en, es, fr, de, pt, it } as unknown as Record<Lang, Content>;

export function content(lang: Lang): Content {
  return all[lang];
}

export function topic(id: TopicId, lang: Lang): TopicText {
  return all[lang].topics[id];
}

export const topicIds = topicMeta.map((item) => item.id) as TopicId[];

function prefix(lang: Lang): string {
  return lang === defaultLang ? "/" : `/${lang}/`;
}

export function landingPath(lang: Lang): string {
  return prefix(lang);
}

export function directoryPath(lang: Lang): string {
  return `${prefix(lang)}${guidesSegment[lang]}/`;
}

export function topicPath(id: TopicId, lang: Lang): string {
  return `${directoryPath(lang)}${topic(id, lang).slug}/`;
}

/** hreflang set for one page: every language plus x-default (English). */
export function alternates(pathFor: (lang: Lang) => string, site: URL | string) {
  const items = langs.filter(isIndexed).map((lang) => ({ hreflang: htmlLang[lang], href: new URL(pathFor(lang), site).href }));
  return [...items, { hreflang: "x-default", href: new URL(pathFor(defaultLang), site).href }];
}

/** App Store link on the storefront that matches the page's language. */
export function appStoreLink(lang: Lang): string {
  return `https://apps.apple.com/${storefront[lang]}/app/id${appStoreId}`;
}

/** Turns `**label**` into <strong> and escapes the rest. Used for steps and answers. */
export function rich(text: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

/** Same text with the markers removed, for structured data and plain-text files. */
export function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1");
}
