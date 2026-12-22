import { ORGANIZATION_DESCRIPTION, SITE_URL } from "./structuredData.ts";

export interface LlmsPost {
  readonly path: string;
  readonly title: string;
  readonly date?: string;
}

const link = (title: string, href: string, note?: string): string =>
  `- [${title}](${href.startsWith("/") ? `${SITE_URL}${href}` : href})${note ? `: ${note}` : ""}`;

const newestFirst = (a: LlmsPost, b: LlmsPost): number =>
  (b.date ?? "").localeCompare(a.date ?? "");

export const llmsTxt = (posts: readonly LlmsPost[]): string =>
  [
    "# AutoButler",
    "",
    `> ${ORGANIZATION_DESCRIPTION} Data autonomy for everyone.`,
    "",
    "## Company",
    "",
    link("About", "/about", "Who we are, what we make and key facts."),
    link("Blog", "/blogs", "Product updates and how we build Quark."),
    link("Enterprise", "/enterprise", "Quark for organizations."),
    link("Contact", "/contact", "Reach us by email or GitHub."),
    link("Privacy", "/privacy", "Our privacy policy."),
    link("Terms", "/terms", "Our terms of service."),
    "",
    "## Products",
    "",
    link(
      "Quark",
      "https://quark.autobutler.org",
      "A private home cloud on hardware you own. In beta. Remote access is live once an admin turns it on.",
    ),
    link(
      "Quark llms.txt",
      "https://quark.autobutler.org/llms.txt",
      "The product site and docs, mapped for assistants.",
    ),
    "",
    "## Blog posts",
    "",
    ...posts
      .toSorted(newestFirst)
      .map((post) => link(post.title, post.path, post.date)),
    "",
  ].join("\n");
