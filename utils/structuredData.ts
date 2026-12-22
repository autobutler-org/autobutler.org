export const SITE_URL = "https://autobutler.org";
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const QUARK_SOFTWARE_ID = "https://quark.autobutler.org/#software";

export const ORGANIZATION_DESCRIPTION =
  "AutoButler is a small, independent company that builds open-source tools so households keep their own data, starting with Quark, a private home cloud that plugs into your router.";

const SUPPORT_EMAIL = "support@autobutler.org";
const TEAM_BYLINE = "AutoButler Team";

type JsonLd = Readonly<Record<string, unknown>>;

export interface BlogPostData {
  readonly path: string;
  readonly title: string;
  readonly description?: string;
  readonly date?: string;
  readonly updated?: string;
  readonly author?: string;
}

const organizationSummary: JsonLd = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "AutoButler",
  url: SITE_URL,
  logo: `${SITE_URL}/android-chrome-512x512.png`,
};

export const organization = (): JsonLd => ({
  "@context": "https://schema.org",
  ...organizationSummary,
  legalName: "AutoButler LLC",
  description: ORGANIZATION_DESCRIPTION,
  email: SUPPORT_EMAIL,
  founder: [
    {
      "@type": "Person",
      name: "Brandon Apol",
      sameAs: ["https://github.com/brandonapol"],
    },
    { "@type": "Person", name: "James Orson" },
  ],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: SUPPORT_EMAIL,
  },
  brand: { "@id": QUARK_SOFTWARE_ID },
  sameAs: ["https://github.com/autobutler-org"],
});

export const webSite = (): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: "AutoButler",
  url: SITE_URL,
  publisher: { "@id": ORGANIZATION_ID },
});

const bylineAuthors = (byline: string): readonly JsonLd[] =>
  byline === TEAM_BYLINE
    ? [organizationSummary]
    : byline
        .split(/\s+and\s+|\s*,\s*/)
        .filter((name) => name.length > 0)
        .map((name) => ({ "@type": "Person", name }));

export const blogPosting = (post: BlogPostData): JsonLd => {
  const url = `${SITE_URL}${post.path}`;
  const modified = post.updated ?? post.date;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: `${SITE_URL}/og-image.png`,
    inLanguage: "en-US",
    isPartOf: { "@id": WEBSITE_ID },
    publisher: organizationSummary,
    ...(post.description ? { description: post.description } : {}),
    ...(post.date ? { datePublished: post.date } : {}),
    ...(modified ? { dateModified: modified } : {}),
    ...(post.author ? { author: bylineAuthors(post.author) } : {}),
  };
};

export const blogBreadcrumbs = (
  post: Pick<BlogPostData, "path" | "title">,
): JsonLd => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Blog",
      item: `${SITE_URL}/blogs`,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: post.title,
      item: `${SITE_URL}${post.path}`,
    },
  ],
});

export const jsonLdScript = (data: JsonLd) => ({
  type: "application/ld+json" as const,
  innerHTML: JSON.stringify(data).replaceAll("<", "\\u003c"),
});
