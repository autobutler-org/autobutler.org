import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const output = join(root, ".output/public");
const options = {
  skip: existsSync(join(output, "index.html"))
    ? false
    : "run `npm run generate` first",
};
const read = (file) => readFileSync(join(output, file), "utf8");

const resolves = (path) =>
  ["", ".html", "/index.html"].some((suffix) =>
    existsSync(join(output, `${path}${suffix}`)),
  );

const jsonLd = (html) =>
  [
    ...html.matchAll(
      /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ].map((match) => JSON.parse(match[1]));

const nodeOfType = (html, type) =>
  jsonLd(html).find((node) => node["@type"] === type);

const slugs = readdirSync(join(root, "content/blogs"))
  .filter((file) => file.endsWith(".md"))
  .map((file) => file.replace(/\.md$/, ""));

test("robots.txt allows every crawler and names the sitemap", options, () => {
  const robots = read("robots.txt");
  for (const bot of ["OAI-SearchBot", "Claude-SearchBot", "GPTBot", "*"]) {
    assert.ok(robots.includes(`User-agent: ${bot}\n`), `no group for ${bot}`);
  }
  assert.doesNotMatch(robots, /^Disallow:/m);
  assert.match(robots, /^Sitemap: https:\/\/autobutler\.org\/sitemap\.xml$/m);
});

test("llms.txt lists every post and its site links resolve", options, () => {
  const llms = read("llms.txt");
  assert.match(llms, /^# AutoButler\n\n> AutoButler is /);
  assert.match(llms, /Remote access is live/);
  assert.doesNotMatch(llms, /remote access coming soon/i);
  for (const slug of slugs) {
    assert.ok(llms.includes(`(https://autobutler.org/blogs/${slug})`), slug);
  }
  const paths = [
    ...llms.matchAll(/\(https:\/\/autobutler\.org(\/[^)]*)\)/g),
  ].map((match) => match[1]);
  assert.deepEqual(
    paths.filter((path) => !resolves(path)),
    [],
  );
});

test("the homepage and about page describe the organization", options, () => {
  const home = read("index.html");
  assert.ok(nodeOfType(home, "WebSite"));
  for (const html of [home, read("about/index.html")]) {
    assert.equal(
      nodeOfType(html, "Organization")["@id"],
      "https://autobutler.org/#organization",
    );
  }
});

test("every blog post outputs BlogPosting and BreadcrumbList", options, () => {
  for (const slug of slugs) {
    const html = read(`blogs/${slug}/index.html`);
    const article = nodeOfType(html, "BlogPosting");
    assert.match(article.datePublished, /^\d{4}-\d{2}-\d{2}/, slug);
    assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}/, slug);
    assert.ok(article.author.length > 0, slug);
    assert.ok(nodeOfType(html, "BreadcrumbList"), slug);
  }
});

test("pages preload their fonts and wait on no stylesheet", options, () => {
  const pages = [
    "index.html",
    "about/index.html",
    `blogs/${slugs[0]}/index.html`,
  ];
  for (const page of pages) {
    const links = read(page).match(/<link [^>]*>/g);
    const fonts = links
      .filter((link) => link.includes('rel="preload" as="font"'))
      .map((link) => link.match(/href="([^"]*)"/)[1]);
    assert.equal(fonts.length, 2, page);
    assert.deepEqual(
      fonts.filter((href) => !resolves(href)),
      [],
      page,
    );
    assert.deepEqual(
      links.filter(
        (link) =>
          link.includes('rel="stylesheet"') && !link.includes("disabled"),
      ),
      [],
      page,
    );
  }
});

test("the blog list payload leaves out the post bodies", options, () => {
  assert.ok(read("blogs/_payload.json").length < 10_000);
});
