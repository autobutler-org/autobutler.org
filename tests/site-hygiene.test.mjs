import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const sourceDirs = ["pages", "components", "content", "layouts"];

const sourceFiles = sourceDirs.flatMap((dir) =>
  readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name)),
);

const filesMatching = (pattern) =>
  sourceFiles.filter((file) => pattern.test(readFileSync(file, "utf8")));

test("the login stub page is gone and nothing links to it", () => {
  assert.equal(existsSync(join(root, "pages/login.vue")), false);
  assert.deepEqual(filesMatching(/["'`]\/login\b/), []);
});

test("no links point at the old autobutler-org/autobutler repo", () => {
  assert.deepEqual(filesMatching(/autobutler-org\/autobutler(?![.\w-])/), []);
});

test("the custom error page uses the site layout and links home", () => {
  const errorPage = readFileSync(join(root, "error.vue"), "utf8");
  assert.match(errorPage, /<NuxtLayout>/);
  assert.match(errorPage, /href="\/"/);
});

test("the privacy policy names Mailchimp and GoatCounter", () => {
  const policy = readFileSync(join(root, "pages/privacy.vue"), "utf8");
  assert.match(policy, /Mailchimp/);
  assert.match(policy, /GoatCounter/);
  assert.match(policy, /Global\s+Privacy\s+Control/);
  assert.doesNotMatch(policy, /We may use a small number of cookies/);
});

test("the homepage loads no third-party scripts, styles or frames", () => {
  const home = readFileSync(join(root, "pages/index.vue"), "utf8");
  assert.doesNotMatch(home, /createElement\("script"\)|mc-validate|<iframe/);
  assert.doesNotMatch(home, /stylesheet/);
  assert.match(home, /type="email"[\s\S]*?\srequired\s/);
});

test("the sitemap covers every page", () => {
  const sitemap = readFileSync(
    join(root, "server/routes/sitemap.xml.ts"),
    "utf8",
  );
  for (const entry of readdirSync(join(root, "pages"))) {
    if (entry.endsWith(".vue"))
      assert.ok(sitemap.includes(`"pages/${entry}"`), entry);
  }
});

test("the founder photo carries no EXIF metadata such as its location", () => {
  const photo = readFileSync(
    join(root, "assets/images/brandon-james-atlanta.jpeg"),
  );
  assert.equal(photo.includes("Exif\0"), false);
});
