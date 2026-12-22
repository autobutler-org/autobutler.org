import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const read = (file) => readFileSync(join(root, file), "utf8");

const template = (file) => read(file).match(/<template>[\s\S]*<\/template>/)[0];

const headings = (html, level) =>
  [
    ...html.matchAll(
      new RegExp(`<h${level}[^>]*>([\\s\\S]*?)</h${level}>`, "g"),
    ),
  ].map((match) => match[1].replace(/\s+/g, " ").trim());

const about = template("pages/about.vue");

test("the about page has one h1 and the eight-section h2 outline", () => {
  assert.equal(headings(about, 1).length, 1);
  assert.deepEqual(headings(about, 2), [
    "What AutoButler does",
    "What makes AutoButler different",
    "Who uses AutoButler",
    "The team behind AutoButler",
    "How AutoButler works",
    "Key facts",
    "Frequently asked questions",
  ]);
});

test("the about page names Quark as the product and links to its site", () => {
  assert.ok(headings(about, 3).includes("Quark"));
  assert.match(about, /href="https:\/\/quark\.autobutler\.org"/);
  assert.match(about, /became\s+Quark/);
});

test("the about page names Errand and links to its site", () => {
  assert.ok(headings(about, 3).includes("Errand"));
  assert.match(about, /href="https:\/\/errand\.autobutler\.org"/);
});

test("the header and footer link to every product site", () => {
  for (const file of [
    "components/ButlerHeader.vue",
    "components/ButlerFooter.vue",
  ]) {
    const html = template(file);
    assert.match(html, /href="https:\/\/quark\.autobutler\.org"[^>]*>Quark</);
    assert.match(html, /href="https:\/\/errand\.autobutler\.org"[^>]*>Errand</);
  }
});

test("the header sets the product links apart with a border", () => {
  const html = template("components/ButlerHeader.vue");
  for (const site of ["quark", "errand"]) {
    assert.match(
      html,
      new RegExp(
        `<a\\s+href="https://${site}\\.autobutler\\.org"\\s+class="product"`,
      ),
    );
  }
  assert.match(
    read("components/ButlerHeader.vue"),
    /nav a\.product\s*\{[^}]*border:\s*1px solid/,
  );
});

test("the about page lists each founder and keeps the photo", () => {
  const h3s = headings(about, 3);
  assert.ok(h3s.includes("Brandon Apol"));
  assert.ok(h3s.includes("James Orson"));
  assert.match(about, /brandon-james-atlanta\.jpeg/);
  assert.match(about, /<img[^>]*\salt="[^"]+"/);
});

test("the about page key facts are a real description list", () => {
  const list = about.match(/<dl[^>]*>([\s\S]*?)<\/dl>/)[1];
  const terms = [...list.matchAll(/<dt>([\s\S]*?)<\/dt>/g)].map((match) =>
    match[1].trim(),
  );
  assert.equal(terms.length, [...list.matchAll(/<dd>/g)].length);
  for (const term of ["Company name", "Founders", "Products", "Funding"]) {
    assert.ok(terms.includes(term), `missing key fact: ${term}`);
  }
});

test("the about page FAQ asks its questions as h3s", () => {
  const faq = about.split("Frequently asked questions")[1];
  const questions = headings(faq, 3);
  assert.ok(questions.length >= 5);
  for (const question of questions) {
    assert.match(question, /\?$/);
  }
});

test("the about page follows the branding guardrails", () => {
  const page = read("pages/about.vue");
  assert.match(about, /\b[Ww]e\b/);
  assert.doesNotMatch(page, /Autobutler\b/);
  assert.doesNotMatch(page, /the AutoButler (team|app|platform)/i);
  assert.doesNotMatch(
    page,
    /Google|Apple|iCloud|Dropbox|Microsoft|OneDrive|Synology|\bMeta\b|Facebook|Amazon/,
  );
  assert.doesNotMatch(page, /(?<![/.-])\bquark\b(?![/.-])/);
});

test("the newsletter form has a hidden honeypot named for its Mailchimp list", () => {
  const home = template("pages/index.vue");
  const [, user, list] = home.match(/subscribe\/post\?u=(\w+)&amp;id=(\w+)/);
  const honeypot = home.match(
    /<div class="honeypot" aria-hidden="true">([\s\S]*?)<\/div>/,
  )[1];
  assert.match(honeypot, /type="text"/);
  assert.match(honeypot, new RegExp(`name="b_${user}_${list}"`));
  assert.match(honeypot, /tabindex="-1"/);
  assert.match(read("pages/index.vue"), /\.honeypot\s*\{[^}]*left:\s*-5000px/);
});

test("og:title, og:url and the 1200x630 og:image are set site-wide", () => {
  const config = read("nuxt.config.ts");
  assert.match(config, /property: "og:title", content: "AutoButler"/);
  assert.match(config, /name: "twitter:card", content: "summary_large_image"/);
  assert.match(config, /content: "https:\/\/autobutler\.org\/og-image\.png"/);
  for (const name of ["og-image.png", "og-image-dark.png"]) {
    const png = readFileSync(join(root, "public", name));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  }
  assert.match(
    read("app.vue"),
    /ogUrl: \(\) => `https:\/\/autobutler\.org\$\{/,
  );
});

test("remote access is only ever described as coming soon", () => {
  assert.doesNotMatch(about, /You can reach it from outside/);
  for (const html of [about, template("pages/index.vue")]) {
    assert.match(
      html,
      /Reaching\s+it\s+from\s+outside\s+the\s+house\s+is\s+coming\s+soon/,
    );
  }
});

test("the homepage lists chat as shipped", () => {
  const home = template("pages/index.vue");
  assert.match(home, /encrypted\s+household\s+chat/);
  assert.doesNotMatch(home, /chat[^.]*in\s+review/i);
});

test("the definition sits under the homepage h1 and in the meta description", () => {
  const home = read("pages/index.vue");
  assert.match(home, /<\/h1>\s*<p class="subhead">\s*{{ COMPANY_DEFINITION }}/);
  assert.match(home, /\bdescription: COMPANY_DEFINITION/);
  assert.match(read("nuxt.config.ts"), /content: COMPANY_DEFINITION/);
});

test("/ and /enterprise open with a question answered in 100 words", () => {
  for (const page of ["pages/index.vue", "pages/enterprise.vue"]) {
    const html = template(page);
    assert.match(headings(html, 2)[0], /\?$/);
    const answer = html.split("</h2>")[1].match(/<p>([\s\S]*?)<\/p>/)[1];
    const words = answer
      .replace(/<[^>]+>/g, " ")
      .trim()
      .split(/\s+/);
    assert.ok(words.length <= 100, `${page}: ${words.length} words`);
    assert.match(answer, /href="https:\/\/quark\.autobutler\.org"/);
  }
});

test("every beta claim carries its as-of month", () => {
  for (const page of ["index", "about", "enterprise"]) {
    const text = template(`pages/${page}.vue`).replace(/\s+/g, " ");
    const claims = text.match(/Quark is in beta/g) ?? [];
    const stamped = text.match(/As of {{ FACTS_AS_OF }}, Quark is in beta/g);
    assert.ok(claims.length > 0, page);
    assert.equal(stamped?.length, claims.length, page);
  }
});
