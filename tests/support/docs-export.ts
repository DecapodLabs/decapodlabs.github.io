import { checkRetained, prepareLocalDocs, verifyExport } from "../../scripts/docs-export.ts";

async function mustReject(name: string, check: () => unknown) {
  try {
    await check();
  } catch {
    return;
  }
  throw Error("Accepted invalid documentation input: " + name);
}

export async function checkDocsInputs() {
  const { products } = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const previous = JSON.parse(await Deno.readTextFile("docs/search-index.json"));
  await prepareLocalDocs(products, previous, new Map());

  // Fixed v1 test vector. The expected digest is independent of the consumer.
  const encode = (value: string) => new TextEncoder().encode(value);
  const name = "portal-docs-export.manifest.json";
  const pin = { revision: "1".repeat(40), digest: "sha256:128d25c5d35d3e5fc4f950a394c1ba7b5dcabcbd6cb6cb5b1a8cbfb5ffe7d6ba" };
  const meta = {
    product: "sample", schema_version: "sample.portal_docs_export.v1",
    revision: { commit_sha: pin.revision, tree_sha: "2".repeat(40), docs_tree_sha: "3".repeat(40) },
    public_repo: "", public_branch: "", verification: { redaction_clean: true },
    offline_renderable: true, repo_wide_access_required: false, export_digest: pin.digest,
    docs_manifest: {"export_path": "docs/docs.json", "bytes": 123, "sha256": "9006a3903ca013a3e8f0f2d0957dc3798fcf8e2e5368aeb5e224348a49ee603d"},
    pages: [{"export_path": "docs/index.md", "bytes": 7, "sha256": "ca85e859db5c1f8ab39081106a1ccbe7e2a618fac858824eb09033b48ea7ce05"}],
    assets: [{"export_path": "docs/images/test.png", "bytes": 4, "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"}],
  };
  const files = new Map([
    [name, encode(JSON.stringify(meta))],
    ["docs/docs.json", encode('{"product":"sample","route_base":"/docs/sample/","docs_root":"docs","sections":[{"pages":[{"file":"index.md","slug":""}]}]}')],
    ["docs/index.md", encode("# Guide")],
    ["docs/images/test.png", encode("test")],
  ]);
  const verified = await verifyExport("sample", pin, files);
  if (verified.text.get("docs/index.md") !== "# Guide" || !verified.images.has("test.png")) {
    throw Error("Expected the approved guide and image");
  }
  const missing = new Map(files);
  missing.delete("docs/index.md");
  await mustReject("missing guide", () => verifyExport("sample", pin, missing));
  await mustReject("changed image", () => verifyExport("sample", pin,
    new Map(files).set("docs/images/test.png", encode("edit"))));
  await mustReject("additional file", () => verifyExport("sample", pin,
    new Map(files).set("extra", encode("extra"))));
  await mustReject("stale revision", () => verifyExport("sample", { ...pin, revision: "4".repeat(40) }, files));
  const forged = { ...pin, digest: "sha256:" + "0".repeat(64) };
  await mustReject("self-reported digest", () => verifyExport("sample", forged,
    new Map(files).set(name, encode(JSON.stringify({ ...meta, export_digest: forged.digest })))));

  const route = "/docs/sample/";
  const retained = new Map([
    ["index.html", encode('<img src="/docs/sample/assets/test.png">')],
    ["assets/test.png", encode("test")],
  ]);
  checkRetained(route, retained, [route]);
  await mustReject("missing search entry", () => checkRetained(route, retained, []));
  await mustReject("orphaned search entry", () => checkRetained(route, retained, [route, route + "old/"]));
  retained.delete("assets/test.png");
  await mustReject("missing retained image", () => checkRetained(route, retained, [route]));
}
