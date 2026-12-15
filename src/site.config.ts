/** Canonical production origin: must match astro.config.mjs `site` and public/CNAME. */
export const siteOrigin = "https://papertidy.lixul.com";

export const site = {
  name: "PaperTidy",
  lastUpdated: "December 15, 2026",
  copyrightYear: 2026,
} as const;

/** IndexNow key. The same value is served at `/<key>.txt` (see `public/`), which proves ownership. */
export const indexNowKey = "7c1e5b0a94d34f6e8a2b6d0f3c9e7a15";
