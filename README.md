# PaperTidy website (Astro)

Static site for the **PaperTidy** iOS app at https://papertidy.lixul.com/: a landing page, a directory
of scanning guides and one guide per PDF task and document type, in six languages, plus the Privacy
Policy and Help & Support (English only).

## Commands

```bash
yarn install
yarn dev       # http://localhost:4321/
yarn build     # builds dist/ and runs scripts/qa.mjs over every page
yarn preview   # serves dist/
```

Pushing to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`). There is no staging.

## Where things live

| Path | What |
|------|------|
| `src/data/i18n.ts` | Languages, storefront per language, URL segment of the guide directory |
| `src/data/topics.ts` | The list of guides, their order and related links; path, hreflang and App Store link helpers; the date the facts were checked |
| `src/data/content/<lang>.json` | All text. `en.json` is the source of truth; the others have the same shape |
| `src/components/TopicPage.astro` | A guide page: facts table, steps, limits, questions, related guides |
| `src/pages/sitemap.xml.ts`, `robots.txt.ts`, `llms.txt.ts` | Generated site files |
| `scripts/qa.mjs` | Checks run on every build |

URLs: English is at the root (`/`, `/guides/`, `/guides/<slug>/`); other languages are under
`/<lang>/<directory>/<slug>/` with translated slugs.

## Rules for the content

- Every statement must be true of the shipped app. The guides were checked against the app's code
  at version 1.1; when the app changes, update the text and `factsChecked` / `appVersion` in
  `src/data/topics.ts`.
- `**label**` in a step or answer marks a label exactly as the app shows it. English labels are keys
  in the app's `Localizable.xcstrings`; the Spanish file uses the app's Spanish values. The other
  languages keep the English label, because the app is only translated into English and Spanish.
- Each guide says what the app does not do for that case (`limits`). Keep those.
- No ratings, reviews or download numbers anywhere.
- Titles stay under 65 characters and descriptions under 160; the build fails otherwise.

## Adding a guide or a language

- Guide: add an entry to `topicMeta` in `src/data/topics.ts` and a matching object under `topics` in
  every `src/data/content/*.json`.
- Language: add it to `src/data/i18n.ts`, add `src/data/content/<lang>.json`, import it in
  `src/data/topics.ts`, and add the code to the list in `scripts/qa.mjs`.

## Search engines

- `public/<key>.txt` is the IndexNow key file; the key is also in `src/site.config.ts`.
- `robots.txt` allows everything and names the AI assistants' crawlers.
- `llms.txt` summarises the app and links every English guide.
