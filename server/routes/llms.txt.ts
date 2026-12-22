import { queryCollection } from "@nuxt/content/server";

import { llmsTxt } from "~/utils/llmsTxt";

export default defineEventHandler(async (event) => {
  const pages = await queryCollection(event, "content")
    .select("path", "title", "date")
    .all();
  setHeader(event, "content-type", "text/plain; charset=utf-8");
  return llmsTxt(pages.filter((page) => page.path.startsWith("/blogs/")));
});
