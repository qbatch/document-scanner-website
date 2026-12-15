import type { APIRoute } from "astro";
import { langNames, langs } from "../data/i18n";
import { appStoreLink, appVersion, content, factsChecked, landingPath, plain, topic, topicMeta, topicPath } from "../data/topics";
import { site, siteOrigin } from "../site.config";

/** A plain-text summary of the site for AI assistants (https://llmstxt.org). */
export const GET: APIRoute = () => {
  const abs = (path: string) => new URL(path, siteOrigin).href;
  const en = content("en");
  const section = (kind: string, title: string) => [
    `## ${title}`,
    "",
    ...topicMeta
      .filter((item) => item.kind === kind)
      .map((item) => `- [${topic(item.id, "en").name}](${abs(topicPath(item.id, "en"))}): ${plain(topic(item.id, "en").summary)}`),
    "",
  ];
  const lines = [
    `# ${site.name}`,
    "",
    `> ${en.ui.llmsSummary}`,
    "",
    `- App Store: ${appStoreLink("en")}`,
    `- Support: ${abs("/support/")}`,
    `- Privacy policy: ${abs("/privacy/")}`,
    `- Facts on these pages were checked against ${site.name} ${appVersion} on ${factsChecked}.`,
    `- Languages: ${langs.map((lang) => `${langNames[lang]} (${abs(landingPath(lang))})`).join(", ")}`,
    "",
    ...section("task", en.ui.groupTasks),
    ...section("document", en.ui.groupDocuments),
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
