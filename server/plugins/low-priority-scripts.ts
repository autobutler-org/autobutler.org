// Every page is readable before its JavaScript runs, so scripts give way to
// the fonts and images the first paint needs.
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook("render:html", (html) => {
    html.head = html.head.map((chunk) =>
      chunk.replace(
        /<(?=link rel="modulepreload"|script type="module")([^>]*)>/g,
        '<$1 fetchpriority="low">',
      ),
    );
  });
});
