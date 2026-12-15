#!/usr/bin/env node
/**
 * Checks every built page in dist/. Run after `astro build` (the build script does this).
 * Fails the build on: duplicate titles or headings, over-long titles and descriptions, missing
 * or extra h1, wrong canonical, broken internal links, links without a trailing slash, unfilled
 * placeholders, invalid structured data, hreflang pairs that do not return, repeated words,
 * guides that share a name within a language, and content files whose shape differs from English.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const dist = "dist";
const origin = "https://papertidy.lixul.com";
const titleMax = 65;
const descriptionMax = 160;
const errors = [];
const fail = (page, message) => errors.push(`${page}: ${message}`);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    // Search-engine verification files (google<id>.html) are not pages.
    else if (name.endsWith(".html") && !/^google[0-9a-f]+\.html$/.test(name)) out.push(path);
  }
  return out;
}

const decode = (text) =>
  text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
const strip = (html) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`)) ?? [])[1];

const pages = new Map();
for (const file of walk(dist)) {
  const rel = relative(dist, file);
  const url = "/" + rel.replace(/index\.html$/, "").replace(/\.html$/, "/");
  const html = readFileSync(file, "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  const body = html.slice(html.indexOf("<body"));
  const noScript = body
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<details class="lang-menu">[\s\S]*?<\/details>/g, "");
  pages.set(url, {
    url,
    html,
    lang: (html.match(/<html lang="([^"]+)"/) ?? [])[1],
    title: decode((head.match(/<title>([\s\S]*?)<\/title>/) ?? [])[1] ?? ""),
    description: decode(attr((head.match(/<meta name="description"[^>]*>/) ?? [""])[0], "content") ?? ""),
    canonical: attr((head.match(/<link rel="canonical"[^>]*>/) ?? [""])[0], "href"),
    noindex: /<meta name="robots" content="noindex/.test(head),
    h1: [...noScript.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1])),
    alternates: [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => ({
      hreflang: m[1],
      href: m[2],
    })),
    links: [...noScript.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map((m) => decode(m[1])),
    jsonLd: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]),
    text: strip(noScript),
    // Text nodes kept apart, so a heading and the line after it are not read as one sentence.
    blocks: noScript.split(/<[^>]+>/).map((part) => decode(part).replace(/\s+/g, " ").trim()).filter(Boolean),
  });
}

const indexable = [...pages.values()].filter((page) => !page.noindex && page.url !== "/404/");
const byTitle = new Map();
const byH1 = new Map();
const byDescription = new Map();

for (const page of indexable) {
  const { url } = page;
  if (!page.title) fail(url, "no title");
  if ([...page.title].length > titleMax) fail(url, `title is ${[...page.title].length} characters: "${page.title}"`);
  if (!page.description) fail(url, "no description");
  if ([...page.description].length > descriptionMax)
    fail(url, `description is ${[...page.description].length} characters`);
  if (page.h1.length !== 1) fail(url, `${page.h1.length} h1 elements`);
  if (page.canonical !== origin + url) fail(url, `canonical is ${page.canonical}`);
  if (!page.lang) fail(url, "no html lang");

  for (const [map, value, label] of [
    [byTitle, page.title, "title"],
    [byH1, `${page.lang}|${page.h1[0]}`, "h1"],
    [byDescription, page.description, "description"],
  ]) {
    if (map.has(value)) fail(url, `same ${label} as ${map.get(value)}`);
    else map.set(value, url);
  }

  // Internal links: must exist and end with a slash (or be a file).
  for (const href of page.links) {
    if (href.startsWith("#") || href.startsWith("mailto:")) continue;
    if (href.startsWith("http")) {
      if (href.startsWith(origin)) fail(url, `absolute internal link ${href}`);
      continue;
    }
    const path = href.split("#")[0];
    if (!path.startsWith("/")) fail(url, `relative link ${href}`);
    else if (/\.[a-z0-9]+$/.test(path)) {
      if (!existsSync(join(dist, path))) fail(url, `broken link ${href}`);
    } else if (!path.endsWith("/")) fail(url, `link without trailing slash ${href}`);
    else if (!pages.has(path)) fail(url, `broken link ${href}`);
  }

  // Placeholders and template leftovers.
  for (const pattern of [/\{\{|\}\}/, /\bundefined\b/, /\bNaN\b/, /\[object Object\]/, /\bTODO\b|\bTBD\b|[Ll]orem ipsum/, /\*\*/, /%@|%lld/]) {
    const hit = page.text.match(pattern) ?? page.title.match(pattern) ?? page.description.match(pattern);
    if (hit) fail(url, `placeholder "${hit[0]}"`);
  }

  // The same word twice in a row ("the the").
  for (const block of page.blocks) {
    // Case-sensitive: German "Sie sie" is correct. German relative clauses repeat articles ("die die").
    const repeated = block.match(/(^|[\s(])(\p{L}{2,})\s+\2(?=[\s.,;:!?)]|$)/u);
    if (repeated && !(page.lang === "de" && ["der", "die", "das", "den", "dem"].includes(repeated[2])))
      fail(url, `repeated word "${repeated[2]} ${repeated[2]}" in "${block.slice(0, 90)}"`);
  }

  // Structured data must parse and carry a type; FAQ answers must not be empty.
  for (const raw of page.jsonLd) {
    try {
      const data = JSON.parse(raw);
      if (!data["@context"] || !data["@type"]) fail(url, "structured data without @context or @type");
      if (data["@type"] === "FAQPage") {
        if (!data.mainEntity?.length) fail(url, "empty FAQ");
        for (const item of data.mainEntity ?? [])
          if (!item.name || !item.acceptedAnswer?.text) fail(url, "FAQ item without question or answer");
      }
      if (data["@type"] === "BreadcrumbList")
        for (const item of data.itemListElement ?? []) {
          const path = item.item?.replace(origin, "");
          if (!pages.has(path)) fail(url, `breadcrumb points at missing page ${item.item}`);
        }
      if (data["@type"] === "SoftwareApplication" && (data.aggregateRating || data.review))
        fail(url, "structured data claims ratings or reviews");
    } catch (error) {
      fail(url, `structured data does not parse: ${error.message}`);
    }
  }
}

// hreflang: every alternate must exist, name this page back, and include x-default and itself.
for (const page of indexable) {
  if (page.alternates.length === 0) continue;
  const self = origin + page.url;
  if (!page.alternates.some((item) => item.href === self && item.hreflang === page.lang))
    fail(page.url, "hreflang set does not include the page itself");
  if (!page.alternates.some((item) => item.hreflang === "x-default")) fail(page.url, "no x-default");
  for (const item of page.alternates) {
    const other = pages.get(item.href.replace(origin, ""));
    if (!other) fail(page.url, `hreflang ${item.hreflang} points at missing page ${item.href}`);
    else if (!other.alternates.some((back) => back.href === self))
      fail(page.url, `hreflang ${item.hreflang} (${item.href}) does not link back`);
  }
}

// Content files: same shape as English, unique names and slugs within a language.
const load = (lang) => JSON.parse(readFileSync(`src/data/content/${lang}.json`, "utf8"));
const en = load("en");
const shape = (value) =>
  Array.isArray(value) ? "array" : value && typeof value === "object" ? Object.keys(value).sort().join(",") : typeof value;
for (const lang of ["en", "es", "fr", "de", "pt", "it"]) {
  const data = load(lang);
  if (shape(data.ui) !== shape(en.ui)) fail(`content/${lang}.json`, "ui keys differ from English");
  if (shape(data.topics) !== shape(en.topics)) fail(`content/${lang}.json`, "topic ids differ from English");
  const names = new Map();
  const slugs = new Map();
  for (const [id, item] of Object.entries(data.topics)) {
    const base = en.topics[id];
    if (!base) continue;
    if (shape(item) !== shape(base)) fail(`content/${lang}.json`, `${id}: keys differ from English`);
    for (const key of ["facts", "steps", "limits", "faq"])
      if ((item[key]?.length ?? -1) !== base[key].length)
        fail(`content/${lang}.json`, `${id}: ${key} has ${item[key]?.length} entries, English has ${base[key].length}`);
    if (item.faq.length < 3) fail(`content/${lang}.json`, `${id}: fewer than three questions`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.slug)) fail(`content/${lang}.json`, `${id}: bad slug "${item.slug}"`);
    for (const [map, value, label] of [
      [names, item.name.toLowerCase(), "name"],
      [slugs, item.slug, "slug"],
    ]) {
      if (map.has(value)) fail(`content/${lang}.json`, `${id} shares its ${label} with ${map.get(value)}`);
      else map.set(value, id);
    }
  }
}

// Site files.
const robots = existsSync(join(dist, "robots.txt")) ? readFileSync(join(dist, "robots.txt"), "utf8") : "";
for (const agent of ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended", "meta-externalagent", "Bingbot"])
  if (!robots.includes(`User-agent: ${agent}`)) fail("robots.txt", `does not name ${agent}`);
if (/Disallow: \S/.test(robots)) fail("robots.txt", "has a Disallow rule");
if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) fail("robots.txt", "no sitemap line");

const sitemap = existsSync(join(dist, "sitemap.xml")) ? readFileSync(join(dist, "sitemap.xml"), "utf8") : "";
const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
for (const page of indexable) if (!listed.has(origin + page.url)) fail("sitemap.xml", `does not list ${page.url}`);
for (const loc of listed) if (!pages.has(loc.replace(origin, ""))) fail("sitemap.xml", `lists missing page ${loc}`);

const llms = existsSync(join(dist, "llms.txt")) ? readFileSync(join(dist, "llms.txt"), "utf8") : "";
for (const page of indexable)
  if (page.lang === "en" && page.url.startsWith("/guides/") && page.url !== "/guides/" && !llms.includes(origin + page.url))
    fail("llms.txt", `does not link ${page.url}`);

for (const file of ["og.png", "404.html", "CNAME", "favicon.svg"])
  if (!existsSync(join(dist, file))) fail(file, "missing from the build");
const keyFiles = readdirSync(dist).filter((name) => /^[a-f0-9]{32}\.txt$/.test(name));
if (keyFiles.length !== 1) fail("IndexNow", `expected one key file, found ${keyFiles.length}`);
else if (readFileSync(join(dist, keyFiles[0]), "utf8").trim() !== keyFiles[0].replace(".txt", ""))
  fail("IndexNow", "key file content does not match its name");

if (errors.length) {
  console.error(`[qa] ${errors.length} problem(s):\n` + errors.map((line) => `  - ${line}`).join("\n"));
  process.exit(1);
}
console.log(`[qa] OK: ${pages.size} pages, ${indexable.length} indexable, ${listed.size} sitemap URLs`);
