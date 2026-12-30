// Site-owned approval is separate from the files delivered by an export.
export interface ExportPin {
  revision: string;
  digest: string;
}

type Files = Map<string, Uint8Array>;
const envelope = "portal-docs-export.manifest.json";
const decoder = new TextDecoder("utf-8", { fatal: true });

async function sha256(bytes: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function readTree(root: string): Promise<Files> {
  const files: Files = new Map();
  async function visit(prefix: string) {
    for await (const entry of Deno.readDir(root + "/" + prefix)) {
      const path = prefix + entry.name;
      if (entry.isDirectory) await visit(path + "/");
      else if (entry.isFile) files.set(path, await Deno.readFile(root + "/" + path));
      else throw Error("Expected a regular documentation file: " + path);
    }
  }
  for (const dir of [root.split("/")[0], root]) {
    if (!(await Deno.lstat(dir)).isDirectory) throw Error("Invalid documentation directory: " + dir);
  }
  await visit("");
  return files;
}

export function checkRetained(route: string, files: Files, urls: string[]) {
  const pages = new Set<string>();
  for (const [path, bytes] of files) {
    if (!path.endsWith(".html")) continue;
    if (!/(^|\/)index\.html$/.test(path)) throw Error("Unexpected guide: " + path);
    pages.add(route + path.slice(0, -"index.html".length));
    for (const [, url] of decoder.decode(bytes).matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (url.startsWith(route + "assets/") && !files.has(url.slice(route.length))) {
        throw Error("Missing retained asset: " + url);
      }
    }
  }
  if (!pages.has(route) || urls.some((url) => !pages.delete(url)) || pages.size) {
    throw Error("Existing guide routes and search entries differ: " + route);
  }
}

export async function verifyExport(id: string, pin: ExportPin, files: Files) {
  const header = files.get(envelope);
  if (!header) throw Error("Missing documentation export manifest");
  const meta = JSON.parse(decoder.decode(header));
  const rev = meta.revision;
  if (!/^[a-f0-9]{40}$/.test(pin.revision) || rev.commit_sha !== pin.revision ||
      !/^[a-f0-9]{40}$/.test(rev.tree_sha) || !/^[a-f0-9]{40}$/.test(rev.docs_tree_sha) ||
      meta.offline_renderable !== true || meta.repo_wide_access_required !== false ||
      meta.schema_version !== id + ".portal_docs_export.v1" || meta.product !== id ||
      meta.export_digest !== pin.digest || meta.public_repo !== "" || meta.public_branch !== "" ||
      meta.verification?.redaction_clean !== true || meta.docs_manifest.export_path !== "docs/docs.json") {
    throw Error("Unexpected documentation export or revision: " + id);
  }

  // v1 hashes the product manifest first, then pages and assets in path order.
  const lines = ["schema=" + meta.schema_version, "commit=" + rev.commit_sha, "tree=" + rev.tree_sha,
    "docs_tree=" + rev.docs_tree_sha, "public_repo=", "public_branch="];
  const text = new Map<string, string>();
  const images: Files = new Map();
  const remaining = new Set(files.keys());
  remaining.delete(envelope);
  type Entry = { export_path: string; bytes: number; sha256: string };
  const entries: [string, Entry][] = [];
  for (const page of meta.pages) entries.push(["page", page]);
  for (const asset of meta.assets) entries.push(["asset", asset]);
  entries.sort(([, a], [, b]) => a.export_path < b.export_path ? -1 : a.export_path > b.export_path ? 1 : 0);
  entries.unshift(["manifest", meta.docs_manifest]);
  for (const [kind, entry] of entries) {
    const path = entry.export_path;
    const bytes = files.get(path);
    if (!remaining.delete(path) || !bytes || bytes.length !== entry.bytes || await sha256(bytes) !== entry.sha256) {
      throw Error("Missing, repeated or changed documentation file: " + path);
    }
    lines.push(kind + "=" + path + ":" + entry.sha256 + ":" + entry.bytes);
    if (kind === "asset") {
      if (!/^docs\/images\/[\w.-]+$/.test(path)) throw Error("Invalid image path");
      images.set(path.slice("docs/images/".length), bytes);
    } else {
      text.set(path, decoder.decode(bytes));
    }
  }
  const digest = await sha256(new TextEncoder().encode(lines.join("\n") + "\n"));
  if (remaining.size || "sha256:" + digest !== pin.digest) throw Error("Unapproved documentation export: " + id);
  const manifest = JSON.parse(text.get("docs/docs.json")!);
  if (manifest.product !== id || manifest.route_base !== "/docs/" + id + "/" ||
      manifest.docs_root !== "docs" || manifest.repo || manifest.default_branch) {
    throw Error("Invalid exported documentation target");
  }
  const pages = new Set(text.keys());
  pages.delete("docs/docs.json");
  const slugs = new Set<string>();
  for (const section of manifest.sections) {
    for (const page of section.pages) {
      if (!/^[a-z0-9-]*$/.test(page.slug) || slugs.has(page.slug) ||
          !/^[\w.-]+\.md$/.test(page.file) || !pages.delete("docs/" + page.file)) {
        throw Error("Invalid exported documentation page");
      }
      slugs.add(page.slug);
    }
  }
  if (pages.size || !slugs.has("")) throw Error("Incomplete documentation export");
  return { text, images };
}

interface Product {
  id: string;
  manifest: string;
  route: string;
  public_source?: unknown;
  reviewed_export?: ExportPin;
}

// Prepare every local product before the builder opens any output for writing.
export async function prepareLocalDocs(
  products: Product[],
  previous: { product: string; url: string }[],
  overrides: Map<string, string>,
) {
  const inputs = new Map<string, Awaited<ReturnType<typeof verifyExport>>>();
  try {
    if (!(await Deno.lstat("docs-inputs")).isDirectory) throw Error("Invalid documentation input directory");
    for await (const entry of Deno.readDir("docs-inputs")) {
      if (!entry.isDirectory || !products.some((p) => p.id === entry.name && p.reviewed_export)) {
        throw Error("Unpinned documentation input: " + entry.name);
      }
    }
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
  }
  for (const product of products) {
    const { id, route, reviewed_export: pin } = product;
    if (product.public_source && pin === undefined) continue;
    if (!/^[a-z0-9-]+$/.test(id) || route !== "/docs/" + id + "/" || product.manifest !== "docs/docs.json" ||
        overrides.has(id) || product.public_source) {
      throw Error("Invalid or conflicting local documentation source: " + id);
    }
    if (pin !== undefined) {
      inputs.set(id, await verifyExport(id, pin, await readTree("docs-inputs/" + id)));
    } else {
      const urls = previous.filter((entry) => entry.product === id).map((entry) => entry.url);
      checkRetained(route, await readTree("docs/" + id), urls);
    }
  }
  return inputs;
}
