import { assertPortable, checkPublicLinks } from "./support/portable-links.ts";

Deno.test("public evidence rejects concrete host paths and loopback links", () => {
  for (
    const sample of [
      "/Users/example/scratch/query.json",
      "/home/demo/study/input",
      "`/tmp/report.json`",
      '["--proof-ref", "/tmp/receipt.json"]',
      "<code>/tmp/example/receipt.json</code>",
      "[private](~/history/results.txt)",
      '<a href="file:///etc/example">',
      "[result](%2Ftmp%2Fdata.json)",
      '<a href="&#47;private/tmp/report">',
      String.raw`C:\Users\demo\result.json`,
      '{"proof_refs":["/tmp/local/evidence"]}',
      '<img src="http://127.0.0.1:8000/data">',
      "[evidence](https://localhost/reports)",
    ]
  ) {
    try {
      assertPortable("fixture", sample);
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes("workstation")) {
        throw error;
      }
      continue;
    }
    throw Error("Accepted a workstation reference");
  }
  assertPortable(
    "guide",
    "Run in /tmp/sample and avoid <code>file://</code> links.",
  );
});

Deno.test("public links resolve throughout the site", async () => {
  const { sources, pages, local } = await checkPublicLinks();
  if (!sources || !pages || !local) throw Error("Empty website inventory");
});

Deno.test("the essay, study and discovery guide agree on immutable reproduction evidence", async () => {
  const pages = await Promise.all(
    [
      "research/index.html",
      "gate/index.html",
      "llms.txt",
      "docs/memoria/examples/index.html",
    ].map((path) => Deno.readTextFile(path)),
  );
  const pins = [
    /https:\/\/github\.com\/DecapodLabs\/research\/blob\/[a-f0-9]{40}\/studies\/DL-RES-002-authority-is-not-intelligence\/reproduction\/omnigent-v0\.199\.0\/README\.md/,
    /https:\/\/github\.com\/DecapodLabs\/decapod\/blob\/[a-f0-9]{40}\/docs\/conformance\/observed-omnigent-host-qualification-v0\.199\.md/,
    /https:\/\/github\.com\/DecapodLabs\/decapod\/blob\/[a-f0-9]{40}\/docs\/book\/src\/workflows\/clean-clone-continuity\.md/,
    /https:\/\/github\.com\/DecapodLabs\/memoria\/blob\/[a-f0-9]{40}\/docs\/benchmarks\/issue-212-omnigent-qualification\.md/,
  ];
  for (const pin of pins) {
    const url = pages[0].match(pin)?.[0];
    const required = url?.includes("/memoria/") ? pages : pages.slice(0, 3);
    if (!url || !required.every((page) => page.includes(url))) {
      throw Error(`Missing pinned citation for ${pin}`);
    }
    if (url.endsWith("README.md")) {
      const base = url.slice(0, -9);
      if (
        !required.every((page) => page.includes(base + "SHA256SUMS")) ||
        !pages[0].includes(base + "manifest.json")
      ) throw Error("Missing same-version checksum or manifest");
    }
  }
});
