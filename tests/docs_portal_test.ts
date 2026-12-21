// Verifies the unified documentation portal and its product guides.

Deno.test("unified docs hub and Memoria routes exist with canonical metadata and accessibility baseline", async () => {
  const requiredPages = [
    "docs/index.html",
    "docs/memoria/index.html",
    "docs/memoria/getting-started/index.html",
    "docs/memoria/installation/index.html",
    "docs/memoria/interchangeable-librarian/index.html",
    "docs/memoria/capturing-and-recalling/index.html",
    "docs/memoria/time-provenance-and-truth/index.html",
    "docs/memoria/isolation-and-privacy/index.html",
    "docs/memoria/examples/index.html",
    "docs/memoria/sync-backup-and-migration/index.html",
    "docs/memoria/decapod-integration/index.html",
    "docs/memoria/cli-reference/index.html",
    "docs/memoria/architecture-and-security/index.html",
    "docs/memoria/limitations-and-troubleshooting/index.html",
    "docs/decapod/index.html",
    "docs/darkmatter/index.html",
  ];

  for (const path of requiredPages) {
    const html = await Deno.readTextFile(path);
    if (!html.includes('lang="en"') || !html.includes('name="viewport"')) {
      throw new Error(`Missing accessibility baseline in ${path}`);
    }
    if (!html.includes('class="skip" href="#main"')) {
      throw new Error(`Missing skip link in ${path}`);
    }
    if (!html.includes('class="docs-switcher"')) {
      throw new Error(`Missing product switcher in ${path}`);
    }
    if (!html.includes('id="docs-search-modal"')) {
      throw new Error(`Missing scoped search modal in ${path}`);
    }
    if (html.includes(".decapod/managed/specs")) {
      throw new Error(`Docs page must not link to .decapod/managed/specs: ${path}`);
    }
    // Zero external CDN fonts/scripts/analytics
    if (/https:\/\/fonts\.googleapis\.com|googletagmanager|google-analytics|cdn\.jsdelivr|unpkg\.com/i.test(html)) {
      throw new Error(`Forbidden third-party CDN or analytics reference in ${path}`);
    }
  }
});

Deno.test("Memoria pages include edit-on-GitHub links, copyable code blocks, and dialogue examples", async () => {
  const overview = await Deno.readTextFile("docs/memoria/index.html");
  if (!overview.includes("https://github.com/DecapodLabs/memoria/edit/main/docs/index.md")) {
    throw new Error("Missing direct Edit on GitHub link on Memoria overview");
  }
  if (!overview.includes('class="docs-dialogue"')) {
    throw new Error("Missing conversational dialogue styling on Memoria overview");
  }
  if (!overview.includes('class="docs-copy-btn"')) {
    throw new Error("Missing copyable code button on Memoria overview");
  }
  const install = await Deno.readTextFile("docs/memoria/installation/index.html");
  if (!install.includes("Planned") || !install.includes("Available")) {
    throw new Error("Installation page must distinguish Available vs Planned methods");
  }
});

Deno.test("scoped search index covers Memoria, Decapod, and Darkmatter pages and resolves valid local routes", async () => {
  const raw = await Deno.readTextFile("docs/search-index.json");
  const entries = JSON.parse(raw) as Array<{ product: string; url: string; title: string }>;
  const memoriaEntries = entries.filter((e) => e.product === "memoria");
  const decapodEntries = entries.filter((e) => e.product === "decapod");
  const darkmatterEntries = entries.filter((e) => e.product === "darkmatter");
  if (memoriaEntries.length < 13) {
    throw new Error(`Expected >= 13 Memoria search entries, got ${memoriaEntries.length}`);
  }
  if (decapodEntries.length < 31) {
    throw new Error(`Expected >= 31 Decapod search entries, got ${decapodEntries.length}`);
  }
  if (darkmatterEntries.length < 6) {
    throw new Error(`Expected >= 6 Darkmatter search entries, got ${darkmatterEntries.length}`);
  }
  for (const entry of entries) {
    if (!entry.url.startsWith("/docs/")) {
      throw new Error(`Unexpected search URL: ${entry.url}`);
    }
    const localFile = entry.url.slice(1) + "index.html";
    const info = await Deno.stat(localFile);
    if (!info.isFile || info.size === 0) {
      throw new Error(`Search index points to missing file: ${localFile}`);
    }
  }
});

Deno.test("Decapod chapters render as articles with working routes and fragments", async () => {
  const entries: Array<{ product: string; url: string; text: string }> =
    JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  const chapters = entries.filter((entry) => entry.product === "decapod");
  const pages = new Map<string, string>();
  const origin = "https://decapodlabs.ai";
  for (const { url, text } of chapters) {
    const html = await Deno.readTextFile(url.slice(1) + "index.html");
    if (pages.has(url) || !html.includes(`rel="canonical" href="${origin}${url}"`)) {
      throw new Error(`Duplicate or noncanonical chapter ${url}`);
    }
    if (!html.includes("<h1 ") || /&lt;(div|section|span|img|a)\s/.test(html) ||
        /<(div|section|span|img|a)\s/.test(text)) {
      throw new Error(`Missing title or visible book markup in ${url}`);
    }
    pages.set(url, html);
  }
  for (const [url, html] of pages) {
    for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      const target = new URL(href, origin + url);
      if (target.origin !== origin) continue;
      if (target.pathname.endsWith(".md") || target.pathname.startsWith("/decapod/")) {
        throw new Error(`Unconverted book link ${href} in ${url}`);
      }
      if (!target.pathname.startsWith("/docs/decapod/")) continue;
      const page = pages.get(target.pathname);
      if (!page || (target.hash && !page.includes(`id="${target.hash.slice(1)}"`))) {
        throw new Error(`Broken chapter link ${href} in ${url}`);
      }
    }
  }
  for (const [path, expected] of [
    ["", '<a href="/docs/decapod/quickstart/">quickstart</a>'],
    ["quickstart/", 'id="1-installation-human"'],
    ["quickstart/", '<ol start="3">'],
    ["concepts/overrides/", '<h2 id="policy-as-code">'],
    ["reference/cli/", 'id="task-tracking"'],
  ]) {
    if (!pages.get("/docs/decapod/" + path)?.includes(expected)) {
      throw new Error(`Missing ${expected} on Decapod ${path || "overview"}`);
    }
  }
});
