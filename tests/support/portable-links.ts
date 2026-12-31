// Run from the website root with read-only permissions. Never dereference
// user-authored URLs or traverse symlinks while checking a proposed change.
const site = "https://decapodlabs.ai";
// Two archival records contain historical arguments. Neither record is an
// executable reproduction instruction. See docs/provenance-projections.md.
const historical = new Map([
  [
    "darkmatter/preview/decapodlabs-decapod-v0.201.2.json",
    "92806e502750f0fe5895a26b673456a16355d8a4b288d72ad5674ea411f228a2",
  ],
  [
    "evidence/pi-1758-20261117-01/fixture-ledger.json",
    "908e7979526ef101675e2b22864159fae56f98edd09be917f6f36ea1f73aaf12",
  ],
]);

function decode(text: string): string {
  return text
    .replace(
      /&#(?:x([\da-f]+)|(\d+));|%([\da-f]{2})|\\u([\da-f]{4})/gi,
      (token, hex, dec, pct, unicode) => {
        const n = dec ? Number(dec) : parseInt(hex ?? pct ?? unicode, 16);
        return n < 128 ? String.fromCharCode(n) : token;
      },
    )
    .replace(/&sol;|\\\//gi, "/")
    .replace(/&colon;/gi, ":");
}

export function assertPortable(path: string, raw: string) {
  const text = decode(raw);
  // Bare schemes and temporary directories in installation examples are
  // ordinary prose. Block concrete workstation paths and local link targets.
  if (
    /\bfile:\/{1,3}[\w.~%-]|(?:^|[\s"'(`>=])(?:\/(?:users|home)\/[\w.-]+\/|\/private\/tmp\/|[a-z]:[\\/]+(?:users|windows|temp)[\\/])[^\s<>"'`]/im
      .test(text) ||
    /["`]\/(?:tmp|var\/tmp)\/[^\s/"'`]+|<code>\/(?:tmp|var\/tmp)\/[^<]+\.[a-z0-9]+<\/code>/i
      .test(text) ||
    /(?:\b(?:href|src)\s*=\s*["']?|\]\(\s*<?|"(?:proof_refs?|url|artifact|path)"\s*:\s*\[?\s*")(?:(?:https?:)?\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/?#\s"\']|$)|[a-z]:[\\/]|~\/|\/(?:tmp|var\/tmp)\/)/i
      .test(text)
  ) throw Error(`workstation reference in ${path}`);
}

async function* publicFiles(dir = "."): AsyncGenerator<string> {
  for await (const item of Deno.readDir(dir)) {
    if (item.name.startsWith(".") || item.isSymlink) continue;
    const path = dir === "." ? item.name : dir + "/" + item.name;
    if (item.isDirectory && path !== "tests") yield* publicFiles(path);
    if (item.isFile) yield path;
  }
}

export async function checkPublicLinks() {
  let sources = 0;
  let local = 0;
  const pages = new Map<string, string>();
  const files = new Set<string>();
  for await (const path of publicFiles()) {
    files.add("/" + path);
    if (!/\.(?:html?|md|txt|json|xml|vtt|[cm]?js|svg|css)$/i.test(path)) {
      continue;
    }
    sources++;
    const text = await Deno.readTextFile(path);
    if (historical.has(path)) {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        await Deno.readFile(path),
      );
      if (new Uint8Array(digest).toHex() === historical.get(path)) continue;
    }
    assertPortable(path, text);
    if (path.endsWith(".html")) pages.set("/" + path, text);
  }
  for (const [page, text] of pages) {
    for (
      const [, ref] of text.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)
    ) {
      const url = new URL(ref, site + page);
      // A separate GitHub Pages repository publishes this project site.
      if (
        url.origin !== site ||
        url.pathname === "/accountable-agentic-execution/"
      ) continue;
      let path = decodeURIComponent(url.pathname);
      if (path.endsWith("/")) path += "index.html";
      if (pages.has(path + "/index.html")) path += "/index.html";
      const target = pages.get(path);
      if (target === undefined) {
        if (!files.has(path)) {
          throw Error(`missing ${path} from ${page}`);
        }
      } else if (
        url.hash &&
        !target.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)
      ) {
        throw Error(`missing fragment ${ref} from ${page}`);
      }
      local++;
    }
  }
  return { sources, pages: pages.size, local };
}
