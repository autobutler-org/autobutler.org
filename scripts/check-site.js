#!/usr/bin/env node
/**
 * Generated-site check.
 *
 * Scans .output/public after `npm run generate` and exits non-zero when:
 *   - a sitemap URL has no page, no <lastmod>, or not exactly one <main>
 *   - an internal link or asset has no matching file
 *   - an outside link answers 404 or 410
 *
 * Other outside failures (403 from bot blocking, 429, timeouts) only warn, so
 * another site having a bad day never fails the build.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const OUTPUT_DIR = ".output/public";
const SITE = "https://autobutler.org";
const GONE = new Set([404, 410]);
const TIMEOUT_MS = 15_000;
const CONCURRENCY = 8;

if (!existsSync(OUTPUT_DIR)) {
  console.error(`❌ Output directory not found: ${OUTPUT_DIR}`);
  console.error("   Run `npm run generate` first.");
  process.exit(1);
}

const outputFile = (path) =>
  [join(OUTPUT_DIR, path), join(OUTPUT_DIR, path, "index.html")].find(
    (file) => existsSync(file) && statSync(file).isFile(),
  );

const htmlFiles = readdirSync(OUTPUT_DIR, { recursive: true })
  .filter((file) => file.endsWith(".html"))
  .map((file) => join(OUTPUT_DIR, file));

const sitemapErrors = () => {
  const sitemap = readFileSync(join(OUTPUT_DIR, "sitemap.xml"), "utf8");
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(
    ([, entry]) => entry,
  );
  if (entries.length === 0) return ["sitemap.xml lists no URLs"];
  return entries.flatMap((entry) => {
    const loc = entry.match(/<loc>([^<]*)<\/loc>/)[1];
    const file = outputFile(new URL(loc).pathname);
    if (!file) return [`${loc} is in the sitemap but was not generated`];
    const mains = readFileSync(file, "utf8").match(/<main[\s>]/g) ?? [];
    return [
      ...(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(entry)
        ? []
        : [`${loc} has no <lastmod>`]),
      ...(mains.length === 1
        ? []
        : [`${loc} has ${mains.length} <main> elements, expected 1`]),
    ];
  });
};

const linksIn = (file) => {
  const page = `${SITE}/${relative(OUTPUT_DIR, file).replace(/index\.html$/, "")}`;
  const html = readFileSync(file, "utf8").replace(
    /<script\b[^>]*>[\s\S]*?<\/script>/g,
    "",
  );
  return [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)]
    .map(([, value]) => new URL(value.replaceAll("&amp;", "&"), page))
    .filter((url) => /^https?:$/.test(url.protocol))
    .map((url) => {
      url.hash = "";
      return { url: url.href, page };
    });
};

const pagesByUrl = Map.groupBy(htmlFiles.flatMap(linksIn), ({ url }) => url);
const urls = [...pagesByUrl.keys()];
const isInternal = (url) => new URL(url).origin === SITE;
const linkedFrom = (url) =>
  [...new Set(pagesByUrl.get(url).map(({ page }) => page))].join(", ");

const internalErrors = urls
  .filter(isInternal)
  .filter((url) => !outputFile(decodeURIComponent(new URL(url).pathname)))
  .map((url) => `${url} does not exist (linked from ${linkedFrom(url)})`);

const checkOutside = async (url) => {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)" },
    });
    await response.body?.cancel();
    return { url, ok: response.ok, status: response.status };
  } catch (error) {
    return { url, ok: false, status: error.cause?.code ?? error.name };
  }
};

const outside = urls.filter((url) => !isInternal(url));
const queue = outside.values();
const results = (
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      const checked = [];
      for (const url of queue) checked.push(await checkOutside(url));
      return checked;
    }),
  )
).flat();

const describe = ({ url, status }) =>
  `${url} answered ${status} (linked from ${linkedFrom(url)})`;
const failed = results.filter(({ ok }) => !ok);
const warnings = failed.filter(({ status }) => !GONE.has(status)).map(describe);
const errors = [
  ...sitemapErrors(),
  ...internalErrors,
  ...failed.filter(({ status }) => GONE.has(status)).map(describe),
];

console.log(
  `Checked ${urls.length - outside.length} internal and ${outside.length} outside links.`,
);
for (const warning of warnings) console.warn(`⚠️  ${warning}`);
for (const error of errors) console.error(`❌ ${error}`);
if (errors.length > 0) process.exit(1);
console.log("✅ Landmarks, sitemap dates and links are good.");
