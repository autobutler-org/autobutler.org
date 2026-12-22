import { execFileSync } from "node:child_process";

import { queryCollection } from "@nuxt/content/server";

const SITE = "https://autobutler.org";
// Keep in sync with the non-blog pages under pages/.
const PAGES = {
  "/": "pages/index.vue",
  "/about": "pages/about.vue",
  "/community": "pages/community.vue",
  "/contact": "pages/contact.vue",
  "/enterprise": "pages/enterprise.vue",
  "/privacy": "pages/privacy.vue",
  "/stories": "pages/stories.vue",
  "/support": "pages/support.vue",
  "/terms": "pages/terms.vue",
  "/waitlist": "pages/waitlist.vue",
} as const;

// Needs full git history: a shallow clone dates every file to its one commit.
const lastCommitDate = (file: string): string =>
  execFileSync("git", ["log", "-1", "--format=%cs", "--", file], {
    encoding: "utf8",
  }).trim();

const isoDay = (date: string): string =>
  new Date(date).toISOString().slice(0, 10);

const urlEntry = (path: string, lastmod: string): string =>
  `  <url><loc>${SITE}${path}</loc><lastmod>${lastmod}</lastmod></url>`;

export default defineEventHandler(async (event) => {
  const posts = (
    await queryCollection(event, "content")
      .select("path", "date", "updated")
      .all()
  ).flatMap(({ path, date, updated }) => {
    const lastmod = updated ?? date;
    return path.startsWith("/blogs/") && lastmod
      ? [{ path, lastmod: isoDay(lastmod) }]
      : [];
  });
  const newestPost = posts
    .map(({ lastmod }) => lastmod)
    .reduce((newest, day) => (day > newest ? day : newest));
  const urls = [
    ...Object.entries(PAGES).map(([path, file]) =>
      urlEntry(path, lastCommitDate(file)),
    ),
    urlEntry("/blogs", newestPost),
    ...posts.map(({ path, lastmod }) => urlEntry(path, lastmod)),
  ].join("\n");
  setHeader(event, "content-type", "application/xml");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
});
