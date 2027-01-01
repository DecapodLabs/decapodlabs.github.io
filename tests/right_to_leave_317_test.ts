// Regression tests for "The right to leave" (#311/#312/#315/#316/#317)
// and the strict Human vs. Agent Interface boundary across Decapod docs.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`right_to_leave_317_failed: ${msg}`);
};

Deno.test("Homepage /#right-to-leave states exact core lines, boundaries, and required links", async () => {
  const html = await Deno.readTextFile("index.html");
  assert(html.includes('id="right-to-leave"'), "index.html must include id=\"right-to-leave\"");
  assert(
    html.includes("You should be able to fire your AI provider mid-task without losing your knowledge, governance or audit history."),
    "index.html must include the exact provider-switch line",
  );
  assert(
    html.includes("If a test fails halfway through a change, the next agent should be able to find the goal, the rules and the failed check without asking you to tell the story again."),
    "index.html must include the exact mid-task failed-check continuity line",
  );
  assert(html.includes('href="/docs/#right-to-leave"'), "index.html must link to /docs/#right-to-leave");
  assert(html.includes('href="/research/cases/right-to-leave/"'), "index.html must link to /research/cases/right-to-leave/");
  assert(html.includes('href="/trust/#procurement-data"'), "index.html must link to /trust/#procurement-data");
  assert(!html.includes("\u2014"), "index.html must contain zero U+2014 em-dashes");
});

Deno.test("Products, Enterprise, README, Trust, Docs, and Search Index preserve The right to leave routing", async () => {
  const [productsHtml, enterpriseHtml, readmeMd, trustHtml, docsIndexHtml, searchIndexRaw] = await Promise.all([
    Deno.readTextFile("products.html"),
    Deno.readTextFile("enterprise/index.html"),
    Deno.readTextFile("README.md"),
    Deno.readTextFile("trust/index.html"),
    Deno.readTextFile("docs/index.html"),
    Deno.readTextFile("docs/search-index.json"),
  ]);

  assert(productsHtml.includes('href="/#right-to-leave"'), "products.html must link to /#right-to-leave");
  assert(enterpriseHtml.includes('href="/#right-to-leave"'), "enterprise/index.html must link to /#right-to-leave");
  assert(readmeMd.includes("The right to leave"), "README.md must record The right to leave under Design and product intent");
  assert(trustHtml.includes('id="procurement-data"'), "trust/index.html must include id=\"procurement-data\"");
  assert(docsIndexHtml.includes('id="right-to-leave"'), "docs/index.html must include id=\"right-to-leave\"");
  assert(
    docsIndexHtml.includes('href="/docs/decapod/workflows/clean-clone-continuity/"') &&
      docsIndexHtml.includes('href="/docs/memoria/"') &&
      docsIndexHtml.includes('href="/docs/abaxi-studio/first-investigation/"') &&
      docsIndexHtml.includes('href="/research/cases/right-to-leave/"') &&
      docsIndexHtml.includes('href="/trust/#procurement-data"'),
    "docs/index.html #right-to-leave must link to Decapod, Memoria, Darkmatter, case study, and Trust routes",
  );

  const searchIndex = JSON.parse(searchIndexRaw) as Array<{ title: string; url: string; text: string }>;
  const rtlEntry = searchIndex.find((e) =>
    e.text.toLowerCase().includes("right to leave") && e.url.startsWith("/docs/")
  );
  assert(rtlEntry, "docs/search-index.json must index 'The right to leave' under /docs/");
});

Deno.test("Reproducible /research/cases/right-to-leave/ case study exists, is indexed, and enforces human-vs-agent roles", async () => {
  const [caseHtml, researchHtml, sitemapXml] = await Promise.all([
    Deno.readTextFile("research/cases/right-to-leave/index.html"),
    Deno.readTextFile("research/index.html"),
    Deno.readTextFile("sitemap.xml"),
  ]);

  assert(!caseHtml.includes("\u2014"), "research/cases/right-to-leave/index.html must contain zero U+2014 em-dashes");
  assert(caseHtml.includes("Humans do not interface with Decapod."), "case study must state Humans do not interface with Decapod.");
  assert(caseHtml.includes("decapod 0.206.0") && caseHtml.includes("memoria 0.5.5"), "case study must cite observed tool versions");
  assert(caseHtml.includes("git log -n 2 --oneline") && caseHtml.includes("jq '.sections.trajectory"), "case study must show tool-free git/jq inspection");
  assert(caseHtml.includes("SCRATCH_ABSENT=true") && caseHtml.includes("48cf8ad"), "case study must report negative controls and rev2 verification");
  assert(researchHtml.includes('href="/research/cases/right-to-leave/"'), "research/index.html must link to /research/cases/right-to-leave/");
  assert(sitemapXml.includes("https://decapodlabs.ai/research/cases/right-to-leave/"), "sitemap.xml must include /research/cases/right-to-leave/");
});

Deno.test("Decapod Quickstart and core docs strip human-facing decapod subcommand walkthroughs", async () => {
  const [quickstartHtml, decapodOverviewHtml, singleAgentHtml, multiAgentHtml] = await Promise.all([
    Deno.readTextFile("docs/decapod/quickstart/index.html"),
    Deno.readTextFile("docs/decapod/index.html"),
    Deno.readTextFile("docs/decapod/workflows/single-agent/index.html"),
    Deno.readTextFile("docs/decapod/workflows/multi-agent/index.html"),
  ]);

  for (const [name, html] of [
    ["docs/decapod/quickstart/index.html", quickstartHtml],
    ["docs/decapod/index.html", decapodOverviewHtml],
    ["docs/decapod/workflows/single-agent/index.html", singleAgentHtml],
    ["docs/decapod/workflows/multi-agent/index.html", multiAgentHtml],
  ]) {
    assert(html.includes("Humans do not interface with Decapod."), `${name} must state Humans do not interface with Decapod.`);
    assert(!html.includes("decapod govern artifacts checkpoint"), `${name} must not instruct humans with decapod govern CLI blocks`);
    assert(!html.includes("decapod workspace publish"), `${name} must not instruct humans with decapod workspace publish CLI blocks`);
    assert(!html.includes("decapod todo done"), `${name} must not instruct humans with decapod todo done CLI blocks`);
    assert(!html.includes("\u2014"), `${name} must contain zero U+2014 em-dashes`);
  }
});
