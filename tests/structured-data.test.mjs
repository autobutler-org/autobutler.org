import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ORGANIZATION_ID,
  blogBreadcrumbs,
  blogPosting,
  jsonLdScript,
  organization,
  webSite,
} from "../utils/structuredData.ts";

const post = {
  path: "/blogs/example",
  title: "Example",
  description: "An example post.",
  date: "2026-09-11",
  author: "Brandon Apol and James Orson",
};

test("the organization has a stable id and links to Quark", () => {
  const org = organization();
  assert.equal(org["@type"], "Organization");
  assert.equal(org["@id"], "https://autobutler.org/#organization");
  assert.deepEqual(org.brand, {
    "@id": "https://quark.autobutler.org/#software",
  });
  assert.deepEqual(
    org.founder.map((person) => person.name),
    ["Brandon Apol", "James Orson"],
  );
  assert.equal(org.contactPoint.email, "support@autobutler.org");
  assert.ok(org.description);
});

test("the website is published by the organization", () => {
  const site = webSite();
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.url, "https://autobutler.org");
  assert.deepEqual(site.publisher, { "@id": ORGANIZATION_ID });
});

test("a blog post carries its dates, publisher and each author", () => {
  const article = blogPosting(post);
  assert.equal(article["@type"], "BlogPosting");
  assert.equal(article.headline, "Example");
  assert.equal(article.datePublished, "2026-09-11");
  assert.equal(article.dateModified, "2026-09-11");
  assert.equal(article.publisher["@id"], ORGANIZATION_ID);
  assert.deepEqual(article.author, [
    { "@type": "Person", name: "Brandon Apol" },
    { "@type": "Person", name: "James Orson" },
  ]);
});

test("an updated date becomes dateModified", () => {
  const article = blogPosting({ ...post, updated: "2026-10-01" });
  assert.equal(article.datePublished, "2026-09-11");
  assert.equal(article.dateModified, "2026-10-01");
});

test("a team byline credits the organization, not a person", () => {
  const [author] = blogPosting({ ...post, author: "AutoButler Team" }).author;
  assert.equal(author["@type"], "Organization");
  assert.equal(author["@id"], ORGANIZATION_ID);
});

test("missing dates are left out rather than guessed", () => {
  const article = blogPosting({ path: post.path, title: post.title });
  assert.equal("datePublished" in article, false);
  assert.equal("dateModified" in article, false);
});

test("breadcrumbs go from the blog to the post", () => {
  assert.deepEqual(
    blogBreadcrumbs(post).itemListElement.map(({ position, item }) => [
      position,
      item,
    ]),
    [
      [1, "https://autobutler.org/blogs"],
      [2, "https://autobutler.org/blogs/example"],
    ],
  );
});

test("no node claims ratings, reviews or offers", () => {
  const nodes = [organization(), webSite(), blogPosting(post)];
  for (const node of nodes) {
    for (const key of ["aggregateRating", "review", "offers", "makesOffer"]) {
      assert.equal(key in node, false);
    }
  }
});

test("serialized JSON-LD cannot close its script tag", () => {
  const { innerHTML } = jsonLdScript({ name: "</script>" });
  assert.doesNotMatch(innerHTML, /<\/script>/);
  assert.deepEqual(JSON.parse(innerHTML), { name: "</script>" });
});
