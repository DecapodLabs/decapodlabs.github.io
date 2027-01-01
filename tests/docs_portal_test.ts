// Verifies the unified documentation portal and its product guides.
import {
  buildProduct,
  DECAPOD_SPONSOR_BUTTON_SRC,
  DECAPOD_SPONSOR_CARD_SRC,
  DECAPOD_SPONSOR_URL,
  extractCargoVersion,
  renderDecapodSponsor,
  renderHub,
  renderHubCards,
  resolveDecapodSponsorVariant,
  studioDisplay,
  type BuildIo,
} from "../scripts/build-docs.ts";
import { checkDocsInputs } from "./support/docs-export.ts";

Deno.test("documentation inputs require matching public routes or an exact reviewed export", checkDocsInputs);

Deno.test("regeneration preserves the published hub guidance, product copy and continuity links", async () => {
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const entries = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  const rendered = renderHub(renderHubCards(products, new Map(), entries));
  const published = await Deno.readTextFile("docs/index.html");
  const main = published.match(/<main id="main">[\s\S]*?<\/main>/)?.[0];
  // A partial build has no upstream release versions. Guide counts still come from the index.
  const withoutVersion = (html: string) => html.replace(/(<span class="docs-badge docs-badge-accent">)[^<]+/g, "$1");
  if (!main || withoutVersion(rendered) !== withoutVersion(main)) throw new Error("Docs hub content differs after regeneration");
  if (!rendered.includes('href="#right-to-leave"') || !rendered.includes('id="right-to-leave"') ||
    !rendered.includes('href="/research/cases/right-to-leave/"')) throw new Error("Missing portability guide or case study");
});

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
    "docs/abaxi-studio/index.html",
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
  const agentIndex = await Deno.readTextFile("docs/decapod/llms.txt");
  if (!agentIndex.includes("ABAXI Studio") || /\bdarkmatter\b/i.test(agentIndex)) {
    throw new Error("The Decapod discovery index must use the same product name as the rendered manual");
  }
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
    if (!agentIndex.includes(`](${origin}${url})`)) {
      throw new Error(`Missing chapter in Decapod agent index: ${url}`);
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
    ["", 'id="decapod-why-metacognition"'],
    ["", 'id="decapod-offerings-heading"'],
    ["", 'brew install decapodlabs/tap/decapod'],
    ["quickstart/", 'brew install decapodlabs/tap/decapod'],
    ["introduction/", 'id="human--agent--kernel--repository"'],
    ["workflows/single-agent/", 'id="single-agent--handoff-workflow"'],
    ["quickstart/", 'id="1-installation-human"'],
    ["quickstart/", '<ol start="3">'],
    ["concepts/overrides/", '<h2 id="policy-as-code">'],
    ["reference/cli/", 'id="task-tracking"'],
  ]) {
    if (!pages.get("/docs/decapod/" + path)?.includes(expected)) {
      throw new Error(`Missing ${expected} on Decapod ${path || "overview"}`);
    }
  }
  const decapodOverview = pages.get("/docs/decapod/") ?? "";
  if (decapodOverview.indexOf("brew install decapodlabs/tap/decapod") > decapodOverview.indexOf("cargo binstall decapod")) {
    throw new Error("Decapod overview must show Homebrew before Cargo");
  }
  const decapodQuickstart = pages.get("/docs/decapod/quickstart/") ?? "";
  if (decapodQuickstart.indexOf("brew install decapodlabs/tap/decapod") > decapodQuickstart.indexOf("cargo binstall decapod")) {
    throw new Error("Decapod quickstart must show Homebrew before Cargo");
  }
  const memoriaInstall = await Deno.readTextFile("docs/memoria/installation/index.html");
  if (memoriaInstall.indexOf("brew install decapodlabs/tap/memoria") < 0 ||
      memoriaInstall.indexOf("brew install decapodlabs/tap/memoria") > memoriaInstall.indexOf("cargo install memoria-ai")) {
    throw new Error("Memoria installation docs must show Homebrew before Cargo");
  }
});

Deno.test("the portal retains the published Decapod book and its examples", async () => {
  const manifest = JSON.parse(await Deno.readTextFile("scripts/decapod-book.json"));
  let chapters = 0;
  let examples = 0;
  for (const section of manifest.sections) {
    for (const { slug } of section.pages) {
      if (slug === "reference/nix") continue; // Additional guide outside the old sitemap.
      const route = manifest.route_base + (slug ? slug + "/" : "");
      const html = await Deno.readTextFile(route.slice(1) + "index.html");
      examples += html.match(/<pre><code>/g)?.length ?? 0;
      chapters++;
    }
  }
  // Baseline adjusted after stripping human-facing decapod CLI walkthrough blocks under agent-only doctrine.
  if (chapters < 31 || examples < 45) {
    throw new Error(`Incomplete Decapod book: ${chapters} chapters, ${examples} examples`);
  }
});

Deno.test("only the site can authorize a public editor for the exact documentation source", async () => {
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const source = products.find((p: { id: string }) => p.id === "memoria");
  const render = async (overrides: object, file = "guides/a #1.md") => {
    const manifest = {
      product: "memoria", route_base: "/docs/memoria/", title: "Memoria", tagline: "Guide", description: "Guide",
      repo: "https://github.com/DecapodLabs/memoria", default_branch: "main", docs_root: "docs",
      sections: [{ title: "Guide", pages: [{ title: "Guide", slug: "", file }] }],
      ...overrides,
    };
    let html = "";
    await buildProduct(source, "product", "manifest", [], {
      readTextFile: async (path) => path === "manifest" ? JSON.stringify(manifest) : "# Guide",
      fileExists: async () => false,
      writeTextFile: async (_, content) => { html = content; },
      copyImages: false,
    });
    if (!html.includes("docs-article")) throw new Error("Expected a rendered guide");
    return html;
  };
  if (!(await render({})).includes('href="https://github.com/DecapodLabs/memoria/edit/main/docs/guides/a%20%231.md"')) {
    throw new Error("The public editor must target the exact document path");
  }
  for (const html of [
    await render({ repo: undefined }), await render({ repo: "https://github.com/sample-team/unlisted" }),
    await render({ default_branch: undefined }), await render({ default_branch: "other" }),
    await render({ docs_root: undefined }), await render({ docs_root: "other" }),
    await render({ product: "other" }), await render({ route_base: "/docs/other/" }),
    await render({}, "../other.md"), await render({}, "/root.md"),
  ]) {
    if (/docs-article-meta|docs-edit-link|Owned by|sample-team/.test(html)) {
      throw new Error("An unverified document received source metadata");
    }
  }
});

Deno.test("site copy supplies the article and search together even when the upstream title changes", async () => {
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const source = products.find((p: { id: string }) => p.id === "decapod");
  const render = async (slug: string) => {
    let html = "";
    const search: Parameters<typeof buildProduct>[3] = [];
    await buildProduct(source, "product", "manifest", search, {
      readTextFile: async (path) => {
        if (path === "scripts/decapod-example.md") return "# Public chapter\n\nReviewed guidance";
        const local = path === source.fallback_manifest;
        if (!local && path !== "manifest") throw new Error(`Unexpected read: ${path}`);
        const title = local ? "Chapter" : "Renamed";
        return JSON.stringify({
          product: "decapod", route_base: "/docs/decapod/", title: "Decapod", tagline: "Guide", description: "Guide",
          repo: "https://github.com/DecapodLabs/decapod", default_branch: "master", docs_root: "docs/book/src",
          sections: [{ title: "Guide", pages: [{ title, slug: local ? "guide" : slug, file: "guide.md" }] }],
          site_sources: { [title]: local ? "decapod-example.md" : "decapod-other.md" },
        });
      },
      fileExists: async () => false,
      writeTextFile: async (path, content) => { if (path.endsWith("index.html")) html = content; },
      copyImages: false,
    });
    if (!html.includes("Reviewed guidance") || !search[0].text.includes("Reviewed guidance") ||
      !html.includes("/edit/main/scripts/decapod-example.md")) throw new Error("Mismatched chapter sources");
  };
  await render("guide");
  try {
    await render("moved");
  } catch (error) {
    if (String(error).includes("Missing or ambiguous site chapter")) return;
    throw error;
  }
  throw new Error("Unexpected change of a site chapter route");
});

Deno.test("site HTML chapters keep their search records without upstream Markdown or a checkout", async () => {
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const source = products.find((p: { id: string }) => p.id === "decapod");
  const book = JSON.parse(await Deno.readTextFile(source.fallback_manifest));
  const previous: Parameters<typeof buildProduct>[3] = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  for (const section of book.sections) {
    section.pages = section.pages.filter((page: { title: string }) => book.site_sources[page.title] === "published");
  }
  book.site_sources = Object.fromEntries(Object.entries(book.site_sources).filter(([, file]) => file === "published"));
  const render = async (records: typeof previous) => {
    const search: typeof previous = [];
    await buildProduct(source, "offline", source.fallback_manifest, search, {
      previous: records, copyImages: false, fileExists: async () => false,
      readTextFile: async (path) => {
        if (path === source.fallback_manifest) return JSON.stringify(book);
        if (path.endsWith("/SUMMARY.md")) return "";
        if (path.startsWith("./docs/decapod/")) return await Deno.readTextFile(path);
        throw new Error(`Unexpected input: ${path}`);
      },
      writeTextFile: async (path) => {
        if (path !== "docs/decapod/llms.txt") throw new Error(`Unexpected write: ${path}`);
      },
    });
    return search;
  };
  const search = await render(previous);
  if (search.length !== 3 || search.some((entry) => !previous.includes(entry) ||
    !entry.text.includes("Humans do not interface with Decapod.") ||
    /decapod (?:govern artifacts checkpoint|workspace publish|todo done)/.test(entry.text))) {
    throw new Error("Published guides and their search records must stay together");
  }
  for (const records of [[], [...previous, search[0]]]) {
    try {
      await render(records);
    } catch (error) {
      if (String(error).includes("Missing or mismatched published chapter")) continue;
      throw error;
    }
    throw new Error("Missing or duplicate published search record passed");
  }
});

Deno.test("checked-in guides publish only reviewed editor destinations", async () => {
  const index = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const book = JSON.parse(await Deno.readTextFile("scripts/decapod-book.json"));
  const siteFiles = new Map<string, string>();
  for (const section of book.sections) {
    for (const { title, slug } of section.pages) {
      if (book.site_sources[title]) siteFiles.set(book.route_base + (slug ? slug + "/" : ""), book.site_sources[title]);
    }
  }
  if (siteFiles.size !== 7) throw new Error("Missing reviewed site chapters");
  for (const { product, url } of index) {
    const html = await Deno.readTextFile(`.${url}index.html`);
    const edits = [...html.matchAll(/class="docs-edit-link" href="([^"]+)"/g)];
    const { public_source } = products.find((p: { id: string }) => p.id === product);
    if (!public_source) {
      if (edits.length || html.includes("docs-article-meta")) throw new Error(`Unapproved editor on ${url}`);
      continue;
    }
    const { repo, branch, docs_root } = public_source;
    const siteFile = siteFiles.get(url);
    const sitePath = siteFile === "published" ? `${url.slice(1)}index.html` : `scripts/${siteFile}`;
    const correct = siteFile
      ? edits[0]?.[1] === `https://github.com/DecapodLabs/decapodlabs.github.io/edit/main/${sitePath}`
      : edits[0]?.[1].startsWith(`https://github.com/${repo}/edit/${branch}/${docs_root}/`);
    if (edits.length !== 1 || !correct) {
      throw new Error(`Missing or unexpected public editor on ${url}`);
    }
  }
});

Deno.test("build-docs overrides stale manifest badge from Cargo.toml and falls back when absent", async () => {
  const virtualFiles = new Map<string, string>([
    [
      "mock-decapod/Cargo.toml",
      '[package]\nname = "decapod"\nversion = "0.200.0"\n',
    ],
    [
      "mock-decapod/docs/docs.json",
      JSON.stringify({
        schema_version: "1.0.0",
        product: "decapod",
        title: "Decapod",
        tagline: "Metacognitive governance kernel",
        description: "Decapod docs",
        badge: "v0.197",
        repo: "https://github.com/DecapodLabs/decapod",
        default_branch: "master",
        docs_root: "docs",
        route_base: "/docs/decapod/",
        sections: [{ title: "Overview", pages: [{ slug: "", title: "Overview", file: "index.md" }] }],
      }),
    ],
    ["mock-decapod/docs/index.md", "# Decapod\n\nGovernance kernel overview.\n"],
    [
      "mock-memoria/Cargo.toml",
      '[workspace]\nmembers = ["."]\n\n[workspace.package]\nversion = "0.1.1"\n\n[package]\nname = "memoria-ai"\nversion.workspace = true\n',
    ],
    [
      "mock-memoria/docs/docs.json",
      JSON.stringify({
        schema_version: "1.0.0",
        product: "memoria",
        title: "Memoria",
        tagline: "Personal knowledge graph",
        description: "Memoria docs",
        badge: "v0.1.0",
        repo: "https://github.com/DecapodLabs/memoria",
        default_branch: "main",
        docs_root: "docs",
        route_base: "/docs/memoria/",
        sections: [{ title: "Overview", pages: [{ slug: "", title: "Overview", file: "index.md" }] }],
      }),
    ],
    ["mock-memoria/docs/index.md", "# Memoria\n\nKnowledge graph overview.\n"],
    [
      "mock-darkmatter/docs/docs.json",
      JSON.stringify({
        schema_version: "1.0.0",
        product: "darkmatter",
        title: "Darkmatter",
        tagline: "Spatial software observatory",
        description: "Darkmatter docs",
        badge: "macOS + Web + TUI",
        repo: "https://github.com/sample-team/unlisted",
        default_branch: "main",
        docs_root: "docs",
        route_base: "/docs/darkmatter/",
        sections: [{ title: "Overview", pages: [{ slug: "", title: "Overview", file: "index.md" }] }],
      }),
    ],
    ["mock-darkmatter/docs/index.md", "# Darkmatter\n\nSpatial observatory overview.\n"],
  ]);

  const written = new Map<string, string>();
  const io: BuildIo = {
    readTextFile: (path) => {
      const content = virtualFiles.get(path);
      if (content === undefined) return Promise.reject(new Deno.errors.NotFound(path));
      return Promise.resolve(content);
    },
    fileExists: (path) => Promise.resolve(virtualFiles.has(path)),
    writeTextFile: (path, content) => {
      written.set(path, content);
      return Promise.resolve();
    },
    copyImages: false,
  };

  const searchIndex: Parameters<typeof buildProduct>[3] = [];
  const decapodSource = {
    id: "decapod",
    public_source: { repo: "DecapodLabs/decapod", branch: "master", docs_root: "docs" },
    manifest: "docs/docs.json",
    route: "/docs/decapod/",
    status: "published",
    summary: "Governance kernel",
    fallback_url: "https://github.com/DecapodLabs/decapod",
  };
  const memoriaSource = {
    id: "memoria",
    public_source: { repo: "DecapodLabs/memoria", branch: "main", docs_root: "docs" },
    manifest: "docs/docs.json",
    route: "/docs/memoria/",
    status: "published",
    summary: "Knowledge graph",
    fallback_url: "https://github.com/DecapodLabs/memoria",
  };
  const darkmatterSource = {
    id: "darkmatter",
    manifest: "docs/docs.json",
    badge: "Fallback Hub Badge",
    route: "/docs/darkmatter/",
    status: "published",
    summary: "Spatial observatory",
    fallback_url: "https://decapodlabs.ai/darkmatter/",
  };

  const decapodBuilt = await buildProduct(decapodSource, "mock-decapod", "mock-decapod/docs/docs.json", searchIndex, io);
  const memoriaBuilt = await buildProduct(memoriaSource, "mock-memoria", "mock-memoria/docs/docs.json", searchIndex, io);
  const darkmatterBuilt = await buildProduct(darkmatterSource, "mock-darkmatter", "mock-darkmatter/docs/docs.json", searchIndex, io);

  if (decapodBuilt.manifest.badge !== "v0.200.0") {
    throw new Error(`Expected Decapod badge v0.200.0, got ${decapodBuilt.manifest.badge}`);
  }
  const decapodHtml = written.get("docs/decapod/index.html") ?? "";
  if (!decapodHtml.includes('<span class="docs-badge docs-badge-accent">v0.200.0</span>') || decapodHtml.includes("v0.197")) {
    throw new Error("Decapod HTML must render v0.200.0 badge and override stale v0.197");
  }

  if (memoriaBuilt.manifest.badge !== "v0.1.1") {
    throw new Error(`Expected Memoria workspace badge v0.1.1, got ${memoriaBuilt.manifest.badge}`);
  }
  const memoriaHtml = written.get("docs/memoria/index.html") ?? "";
  if (!memoriaHtml.includes('<span class="docs-badge docs-badge-accent">v0.1.1</span>')) {
    throw new Error("Memoria HTML must render workspace version v0.1.1");
  }

  if (darkmatterBuilt.manifest.badge !== "macOS + Web + TUI") {
    throw new Error(`Expected Darkmatter fallback badge 'macOS + Web + TUI', got ${darkmatterBuilt.manifest.badge}`);
  }
  const darkmatterHtml = written.get("docs/darkmatter/index.html") ?? "";
  if (/docs-article-meta|docs-edit-link|Owned by|sample-team/.test(darkmatterHtml + JSON.stringify(searchIndex))) {
    throw new Error("Unlisted sources must omit the owner and editor from HTML and search");
  }
  if (!darkmatterHtml.includes('<span class="docs-badge docs-badge-accent">macOS + Web + TUI</span>')) {
    throw new Error("Darkmatter HTML must preserve manifest.badge when no Cargo.toml exists");
  }

  const hubCards = renderHubCards(
    [memoriaSource, decapodSource, darkmatterSource],
    new Map([
      ["memoria", memoriaBuilt],
      ["decapod", decapodBuilt],
      ["darkmatter", darkmatterBuilt],
    ]),
    searchIndex,
  );
  if (!hubCards.includes(">v0.200.0<") || hubCards.includes(">v0.197<") || !hubCards.includes(">v0.1.1<") || !hubCards.includes(">macOS + Web + TUI<")) {
    throw new Error("Docs hub cards must reflect Cargo.toml overrides and manifest fallback badges");
  }

  if (extractCargoVersion('[package]\nversion = "not-a-semver"\n') !== null) {
    throw new Error("extractCargoVersion must reject non-semver values");
  }
});

Deno.test("#320 Decapod docs render responsive GitHub Sponsors card and button without duplication or leakage", async () => {
  // Unit assertions on sponsor variant resolution and rendered markup
  if (resolveDecapodSponsorVariant("decapod", "") !== "card") {
    throw new Error("Decapod overview must resolve to card variant");
  }
  if (resolveDecapodSponsorVariant("decapod", "contributing") !== "card") {
    throw new Error("Decapod contributing page must resolve to card variant");
  }
  if (resolveDecapodSponsorVariant("decapod", "reference/cli") !== "button") {
    throw new Error("Decapod reference page must resolve to button variant");
  }
  if (resolveDecapodSponsorVariant("memoria", "") !== null ||
      resolveDecapodSponsorVariant("darkmatter", "") !== null ||
      resolveDecapodSponsorVariant("hub", "") !== null) {
    throw new Error("Non-Decapod products must not emit Decapod sponsor embeds");
  }
  if (renderDecapodSponsor(null) !== "") {
    throw new Error("Null sponsor variant must emit empty string");
  }

  const entries = JSON.parse(await Deno.readTextFile("docs/search-index.json")) as Array<{
    product: string;
    url: string;
  }>;
  const decapodPages = entries.filter((entry) => entry.product === "decapod");
  if (decapodPages.length < 31) {
    throw new Error(`Expected >= 31 Decapod pages, got ${decapodPages.length}`);
  }

  let cardCount = 0;
  let buttonCount = 0;

  for (const { url } of decapodPages) {
    const filePath = url.slice(1) + "index.html";
    const html = await Deno.readTextFile(filePath);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    if (new Set(ids).size !== ids.length) {
      throw new Error(`Duplicate id attribute found in ${filePath}`);
    }

    const cardIframes = html.match(/<iframe\b[^>]*src="https:\/\/github\.com\/sponsors\/DecapodLabs\/card"[^>]*>/g) ?? [];
    const buttonIframes = html.match(/<iframe\b[^>]*src="https:\/\/github\.com\/sponsors\/DecapodLabs\/button"[^>]*>/g) ?? [];
    const allSponsorIframes = [...cardIframes, ...buttonIframes];
    const expectsCard = url === "/docs/decapod/" || url === "/docs/decapod/contributing/";

    if (expectsCard) {
      if (cardIframes.length !== 1 || buttonIframes.length !== 0) {
        throw new Error(`${filePath} must render exactly 1 sponsor card iframe and 0 button iframes`);
      }
      const tag = cardIframes[0];
      for (const req of [
        `src="${DECAPOD_SPONSOR_CARD_SRC}"`,
        'title="Sponsor DecapodLabs"',
        'height="225"',
        'width="600"',
        'loading="lazy"',
        'referrerpolicy="no-referrer"',
      ]) {
        if (!tag.includes(req)) {
          throw new Error(`${filePath} card iframe missing ${req}`);
        }
      }
      cardCount++;
    } else {
      if (buttonIframes.length !== 1 || cardIframes.length !== 0) {
        throw new Error(`${filePath} must render exactly 1 sponsor button iframe and 0 card iframes`);
      }
      const tag = buttonIframes[0];
      for (const req of [
        `src="${DECAPOD_SPONSOR_BUTTON_SRC}"`,
        'title="Sponsor DecapodLabs"',
        'height="32"',
        'width="114"',
        'loading="lazy"',
        'referrerpolicy="no-referrer"',
      ]) {
        if (!tag.includes(req)) {
          throw new Error(`${filePath} button iframe missing ${req}`);
        }
      }
      buttonCount++;
    }

    // Security & CSP hygiene: no inline style=, no allow= permissions, no third-party scripts
    for (const tag of allSponsorIframes) {
      if (/\bstyle=|\ballow=|\bsrcdoc=/i.test(tag)) {
        throw new Error(`${filePath} sponsor iframe must not use inline style, allow permissions, or srcdoc`);
      }
    }

    // Plain accessible fallback link works when frames are blocked
    const fallbackRe = new RegExp(
      `<a[^>]*class="docs-sponsor-fallback-link"[^>]*href="${DECAPOD_SPONSOR_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*rel="noopener noreferrer"`,
    );
    if (!fallbackRe.test(html)) {
      throw new Error(`${filePath} missing accessible plain fallback link to ${DECAPOD_SPONSOR_URL}`);
    }
  }

  if (cardCount !== 2 || buttonCount < 29) {
    throw new Error(`Unexpected sponsor distribution: cards=${cardCount}, buttons=${buttonCount}`);
  }

  // Negative controls: no sponsor iframes on docs hub, Memoria, Darkmatter, or commercial/pricing pages
  const nonSponsorPages = [
    "docs/index.html",
    "pricing.html",
    "pricing/index.html",
    "signup/index.html",
    "darkmatter/index.html",
    ...entries
      .filter((entry) => entry.product !== "decapod")
      .map((entry) => entry.url.slice(1) + "index.html"),
  ];
  for (const path of nonSponsorPages) {
    const html = await Deno.readTextFile(path);
    if (html.includes(DECAPOD_SPONSOR_CARD_SRC) || html.includes(DECAPOD_SPONSOR_BUTTON_SRC)) {
      throw new Error(`Sponsor embed must not appear on non-Decapod or commercial route: ${path}`);
    }
  }

  // Responsive containment CSS invariants in docs/docs.css
  const docsCss = await Deno.readTextFile("docs/docs.css");
  for (const rule of [
    ".docs-sponsor {",
    "max-width: 100%;",
    ".docs-sponsor-frame-wrap-card {",
    "max-width: 600px;",
    "overflow: hidden;",
    ".docs-sponsor-frame-card {",
    "width: 100%;",
    ".docs-sponsor-frame-button {",
    "border-radius: 6px;",
    ".docs-sponsor-fallback-link:focus-visible {",
    "@media (max-width: 560px)",
  ]) {
    if (!docsCss.includes(rule)) {
      throw new Error(`docs/docs.css missing responsive sponsor styling contract: ${rule}`);
    }
  }
});

Deno.test("Memoria keeps portal fragments and resolves evidence outside the book to reviewed source", async () => {
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const source = products.find((p: { id: string }) => p.id === "memoria");
  const manifest = {
    product: "memoria", route_base: "/docs/memoria/", title: "Memoria", tagline: "Guide", description: "Guide",
    repo: "https://github.com/DecapodLabs/memoria", default_branch: "main", docs_root: "docs",
    sections: [{ title: "Guide", pages: [{ title: "Guide", slug: "", file: "examples.md" }] }],
  };
  const guide = [
    "# Guide", "## Clients & Boundaries", "[section](examples.md#clients--boundaries)",
    "[report](benchmarks/issue-212-omnigent-qualification.md#scope)",
    "[test](../tests/sync.rs)",
  ].join("\n\n");
  let page = "";
  await buildProduct(source, "product", "manifest", [], {
    readTextFile: async (path) => path === "manifest" ? JSON.stringify(manifest) : guide,
    fileExists: async () => false,
    writeTextFile: async (_, content) => { page = content; },
    copyImages: false,
  });
  const published = await Deno.readTextFile("docs/memoria/examples/index.html");
  const root = published.match(/https:\/\/github\.com\/DecapodLabs\/memoria\/blob\/[a-f0-9]{40}\//)?.[0];
  if (!root || !page.includes(`href="${root}docs/benchmarks/issue-212-omnigent-qualification.md#scope"`) ||
    !page.includes(`href="${root}tests/sync.rs"`) || !page.includes('href="/docs/memoria/#clients-boundaries"') ||
    !page.includes('id="clients-boundaries"')) throw Error("Broken rendered Memoria citation");
});

Deno.test("Published studio documentation keeps onboarding on the account origin and launch on the studio origin", async () => {
  for (const path of ["docs/darkmatter/index.html", "docs/darkmatter/getting-started/index.html", "docs/search-index.json"]) {
    const text = await Deno.readTextFile(path);
    if (text.includes("decapodlabs.ai/darkmatter/") || !text.includes("abaxistudio.com/")) {
      throw new Error("Stale studio launch link in " + path);
    }
  }
  const team = await Deno.readTextFile("docs/abaxi-studio/teams-and-pro/index.html");
  if (!team.includes('href="https://decapodlabs.ai/admin/?intent=onboard&amp;purchase_contract=v1&amp;source=web"') ||
      !team.includes(">ABAXI Studio Pro checkout</a>") || team.includes("https://abaxistudio.com/?intent=")) {
    throw new Error("Account handoff must stay on the existing account origin");
  }
});

Deno.test("First Investigation separates browser metadata, local examples and committed evidence", async () => {
  const route = "/docs/abaxi-studio/first-investigation/";
  const entries: { url: string; text: string }[] = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  const entry = entries.find(({ url }) => url === route);
  if (!entry) throw Error("Missing First Investigation in search");
  for (const url of [route, "/docs/darkmatter/first-investigation/"]) {
    const html = await Deno.readTextFile("." + url + "index.html");
    for (const text of [html, entry.text]) {
      for (const label of [
        "Observatory Core (Preview)", "E02", "20000000", "E03", "30000000", "Return to HEAD",
        "Metadata view", "Dependencies unavailable", "2 missing", "incomplete", "Inspect Governance",
        "swipe the bottom row", "8 modules · 20000000", "10 modules · 30000000",
      ]) {
        if (!text.includes(label)) throw Error("Missing sample boundary " + label + " at " + url);
      }
      if (/exact files, imports|apply to that exact revision|same chain|Pinpoint the exact commit/.test(text)) {
        throw Error("Browser sample promises unavailable evidence at " + url);
      }
    }
    for (const label of [
      'href="https://abaxistudio.com/"', 'id="the-right-to-leave"', "$LOCAL_HOST", "--repo . --read-only",
      "1000001", "2000002", "3000003", "5000005", "arch_01dm_topo01", "8f4c2a1d3493", "842cb988339a",
      "Apple silicon", "macOS 14", "Continue with GitHub", "A read-only launch does not unlock a project.",
      "git log -n 5 --oneline", "git show COMMIT_SHA:.decapod/governance.json", "deployment record",
      "git ls-tree -r COMMIT_SHA -- .decapod/managed/specs", "Git and a text editor",
    ]) {
      if (!html.includes(label)) throw Error("Missing inspection or evidence boundary " + label + " at " + url);
    }
    if (html.indexOf("Disconnected · Exploration Preview") > html.indexOf("$LOCAL_HOST")) {
      throw Error("Browser walkthrough should precede local prerequisites at " + url);
    }
    if (html.includes("<td>None.</td><td>None.</td>")) throw Error("Unconditional desktop access at " + url);
  }
});

Deno.test("Studio publication rejects stateful handoffs and preserves browser and local boundaries", async () => {
  for (const suffix of ["?code=sample", "#invite=sample", "?intent=onboard"]) {
    let rejected = false;
    try {
      studioDisplay("https://decapodlabs.ai/darkmatter/" + suffix);
    } catch {
      rejected = true;
    }
    if (!rejected) throw Error("Stateful link could leave the account origin");
  }
  const overview = await Deno.readTextFile("docs/decapod/index.html");
  for (const token of ['id="decapod-local-and-darkmatter"', 'id="decapod-offerings-heading"',
    'id="darkmatterknow-your-software"', 'href="https://abaxistudio.com/#settings"']) {
    if (!overview.includes(token)) throw Error("Missing compatibility destination " + token);
  }
  const guides = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  for (const { url, title, snippet, text, headings } of guides) {
    const html = await Deno.readTextFile("." + url + "index.html");
    const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<[^>]*>/g, " ");
    const labels = Array.from(html.matchAll(/\b(?:alt|title|aria-label|placeholder)="([^"]*)"/g), (match) => match[1]);
    if (/darkmatter|abaxi studio/i.test([title, snippet, text, ...headings, ...labels, body].join(" ").replaceAll("ABAXI Studio", ""))) {
      throw Error("Retired or incorrectly capitalized Studio identity in " + url);
    }
    if (url.startsWith("/docs/abaxi-studio/") && !html.includes('rel="icon" type="image/svg+xml" href="/assets/icons/abaxi-studio.svg"')) {
      throw Error("Missing Studio icon in " + url);
    }
    if (/ABAXI Studio\.app|brew install decapodlabs\/tap\/darkmatter|href="\/darkmatter\/|abaxistudio\.com\/(?!#settings")[?#]/.test(html)) {
      throw Error("Unexpected installation or product link in " + url);
    }
  }
  const gettingStarted = await Deno.readTextFile("docs/darkmatter/getting-started/index.html");
  if (!gettingStarted.includes("Pair an authorized local host") || !gettingStarted.includes("$LOCAL_HOST") || !gettingStarted.includes("components --json")) {
    throw Error("The paired host and its actual command must stay distinct");
  }
});

Deno.test("Studio search advertises only canonical guides while all original bookmarks remain readable", async () => {
  const entries: { product: string; url: string }[] = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  const guides = entries.filter(({ product }) => product === "darkmatter");
  const routes = new Set(guides.map(({ url }) => url));
  if (guides.length !== 9 || routes.size !== 9 || !routes.has("/docs/abaxi-studio/teams-and-pro/")) {
    throw Error("Expected the complete nine-guide export at the public addresses");
  }
  for (const route of routes) {
    if (!route.startsWith("/docs/abaxi-studio/") || route.includes("darkmatter")) throw Error("Unexpected guide URL " + route);
    const original = route.replace("/docs/abaxi-studio/", "/docs/darkmatter/").replace("/teams-and-pro/", "/teams-and-darkmatter-pro/");
    const primary = await Deno.readTextFile("." + route + "index.html");
    const alias = await Deno.readTextFile("." + original + "index.html");
    const exclude = '<meta name="robots" content="noindex,follow">\n';
    if (!primary.includes('<link rel="canonical" href="https://decapodlabs.ai' + route + '">') ||
        primary.includes("noindex") || !alias.includes(exclude) ||
        alias.replace(exclude, "") !== primary.replace(/href="#(?!main")/g, 'href="' + route + '#')) {
      throw Error("Archived bookmark differs from canonical document " + original);
    }
  }
  for (const { url } of [...entries, { url: "/docs/" }]) {
    const html = await Deno.readTextFile("." + url + "index.html");
    if (/href="[^"]*(\/docs\/darkmatter\/|teams-and-darkmatter-pro|#[^"]*darkmatter)/.test(html)) {
      throw Error("Retired address still advertised by " + url);
    }
  }
});
