import type { APIRoute } from "astro";
import { indexedLangs, type Lang } from "../data/i18n";
import { alternates, directoryPath, factsChecked, landingPath, topicIds, topicPath } from "../data/topics";
import { siteOrigin } from "../site.config";

/** One `<url>` per language of a page, each listing every language as an alternate. */
function localized(pathFor: (lang: Lang) => string, priority: string) {
  const links = alternates(pathFor, siteOrigin)
    .map((item) => `<xhtml:link rel="alternate" hreflang="${item.hreflang}" href="${item.href}"/>`)
    .join("");
  return indexedLangs
    .map(
      (lang) =>
        `<url><loc>${new URL(pathFor(lang), siteOrigin).href}</loc><lastmod>${factsChecked}</lastmod><priority>${priority}</priority>${links}</url>`,
    )
    .join("");
}

export const GET: APIRoute = () => {
  const plain = ["/support/", "/privacy/"]
    .map((path) => `<url><loc>${new URL(path, siteOrigin).href}</loc><priority>0.4</priority></url>`)
    .join("");
  const pages = [
    localized(landingPath, "1.0"),
    localized(directoryPath, "0.9"),
    ...topicIds.map((id) => localized((lang) => topicPath(id, lang), "0.8")),
  ].join("");
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${pages}${plain}</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
