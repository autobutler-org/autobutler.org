<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import geist from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
import newsreader from "~/assets/fonts/newsreader-latin-display.woff2?url";

const route = useRoute();

// Pages can still set their own ogUrl; this is the site-wide default.
useSeoMeta({
  ogUrl: () => `https://autobutler.org${route.path}`,
});

// One canonical per page so search engines index a single URL for each route.
useHead({
  link: [
    ...[newsreader, geist].map((href) => ({
      rel: "preload" as const,
      as: "font" as const,
      type: "font/woff2" as const,
      href,
      crossorigin: "anonymous" as const,
    })),
    { rel: "canonical", href: () => `https://autobutler.org${route.path}` },
  ],
});
</script>
