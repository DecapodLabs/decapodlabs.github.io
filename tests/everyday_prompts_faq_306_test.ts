// Regression tests for plain-English everyday prompts and compact FAQ (#306/#312/#315)
// across decapod.html and docs/decapod/quickstart/index.html.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`everyday_prompts_faq_306_failed: ${msg}`);
};

const EVERYDAY_PROMPTS = [
  "use decapod in this repo",
  "what can Decapod do in this repo?",
  "configure Decapod to respect [project constraint]",
  "show me what was verified and what remains",
  "continue this work with my other agent",
  "if a capability is missing, prepare a reproducible GitHub issue for my review",
] as const;

Deno.test("decapod.html and quickstart lead with judgment-focused plain English and all 6 copyable everyday prompts", async () => {
  const [decapodHtml, quickstartHtml] = await Promise.all([
    Deno.readTextFile("decapod.html"),
    Deno.readTextFile("docs/decapod/quickstart/index.html"),
  ]);

  for (const [name, html] of [
    ["decapod.html", decapodHtml],
    ["docs/decapod/quickstart/index.html", quickstartHtml],
  ]) {
    assert(html.includes("Agent governance is about judgment."), `${name} must lead with judgment-focused plain English`);
    assert(html.includes('id="everyday-prompts"'), `${name} must expose #everyday-prompts anchor`);
    assert(!html.includes("\u2014"), `${name} must contain zero U+2014 em-dashes`);
    for (const prompt of EVERYDAY_PROMPTS) {
      assert(html.includes(prompt), `${name} must include everyday prompt: ${prompt}`);
    }
  }

  assert(
    !quickstartHtml.includes("decapod govern artifacts checkpoint") &&
      !quickstartHtml.includes("decapod workspace publish") &&
      !quickstartHtml.includes("decapod todo done"),
    "docs/decapod/quickstart/index.html must contain zero human decapod subcommand CLI walkthroughs",
  );
  assert(
    quickstartHtml.includes('href="/decapod.html#faq"'),
    "docs/decapod/quickstart/index.html must link to the compact plain-English FAQ on /decapod.html#faq",
  );
});

Deno.test("decapod.html publishes compact plain-English FAQ with safe issue reporting and honest boundaries", async () => {
  const decapodHtml = await Deno.readTextFile("decapod.html");
  assert(decapodHtml.includes('id="faq"'), 'decapod.html must expose id="faq"');
  assert(
    decapodHtml.includes("What does Decapod actually do, and what does it not enforce?") &&
      decapodHtml.includes("Does Decapod replace my coding agent?") &&
      decapodHtml.includes("What stays local?") &&
      decapodHtml.includes("When are humans needed?") &&
      decapodHtml.includes("How does the free local core compare to optional extensions?") &&
      decapodHtml.includes("How do I report bugs or propose capabilities safely?"),
    "decapod.html #faq must include all six plain-English FAQ topics",
  );
  assert(
    decapodHtml.includes("https://github.com/DecapodLabs/decapod/issues/new/choose"),
    "decapod.html #faq must link to the official GitHub issue chooser",
  );
  assert(
    decapodHtml.includes("no implied same-day fix SLA"),
    "decapod.html #faq must explicitly disclaim any same-day fix SLA",
  );
});

Deno.test("decapod.html and quickstart cover all 7 practical workflow guidelines cleanly", async () => {
  const [decapodHtml, quickstartHtml] = await Promise.all([
    Deno.readTextFile("decapod.html"),
    Deno.readTextFile("docs/decapod/quickstart/index.html"),
  ]);

  for (const [name, html] of [
    ["decapod.html", decapodHtml],
    ["docs/decapod/quickstart/index.html", quickstartHtml],
  ]) {
    assert(html.includes('id="complete-workflow"'), `${name} must include #complete-workflow`);
    assert(html.includes("minimal project-specific overrides"), `${name} must mention sensible defaults and minimal overrides`);
    assert(html.includes("CLAUDE.md") && html.includes(".cursorrules") && html.includes("reconcile"), `${name} must cover agent-led reconciliation of existing Markdown instructions`);
    assert(html.includes("Personal Memoria"), `${name} must distinguish Personal Memoria for user-owned preferences`);
    assert(html.includes("shared project knowledge"), `${name} must cover shared project knowledge for concurrent agents`);
    assert(html.includes("worktree isolation"), `${name} must cover Decapod custody and worktree isolation`);
    assert(html.includes('href="/trust/"'), `${name} must link to /trust/ for privacy disclosures`);
    assert(!html.includes("\u2014"), `${name} must contain zero U+2014 em-dashes`);
  }
});
