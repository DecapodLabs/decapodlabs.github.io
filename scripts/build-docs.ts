#!/usr/bin/env -S deno run --no-remote --no-npm --allow-read --allow-write
/**
 * Decapod Labs Unified Documentation Builder
 *
 * Consumes repository-owned `docs/docs.json` manifests and Markdown sources
 * from public repositories or reviewed local exports and renders a
 * static, zero-CDN, accessible documentation portal under `/docs/`.
 *
 * Usage:
 *   deno run --no-remote --no-npm --allow-read --allow-write scripts/build-docs.ts \
 *     --source memoria=/path/to/memoria \
 *     --source decapod=/path/to/decapod
 */

import { prepareLocalDocs, type ExportPin } from "./docs-export.ts";

interface SourceProduct {
  reviewed_export?: ExportPin;
  id: string;
  public_source?: { repo: string; branch: string; docs_root: string };
  manifest: string;
  fallback_manifest?: string;
  badge?: string;
  route: string;
  status: string;
  summary: string;
  fallback_url: string;
}

interface SourcesConfig {
  schema_version: string;
  site_origin: string;
  docs_base: string;
  products: SourceProduct[];
}

interface ManifestPage {
  slug: string;
  title: string;
  file: string;
  description?: string;
}

interface ManifestSection {
  title: string;
  pages: ManifestPage[];
}

interface ProductManifest {
  schema_version: string;
  product: string;
  title: string;
  tagline: string;
  description: string;
  badge?: string;
  repo: string;
  default_branch: string;
  docs_root: string;
  route_base: string;
  primary_cta?: { label: string; href: string };
  sections: ManifestSection[];
  site_sources?: Record<string, string>;
  legacy_redirects?: Array<{ from: string; to: string }>;
}

interface Heading {
  level: number;
  text: string;
  id: string;
}

interface SearchEntry {
  product: string;
  product_label: string;
  title: string;
  description: string;
  url: string;
  headings: string[];
  text: string;
  snippet: string;
}

const CSS_VERSION = "20261224-docs-sponsors-v1";
const SITE_ORIGIN = "https://decapodlabs.ai";
const SHARED_CARD_URL = `${SITE_ORIGIN}/assets/social-preview.png?v=77be5fde439e`;
const SHARED_CARD_ALT = "Decapod Labs presents ABAXI Studio, Decapod, Memoria and research.";
export const DECAPOD_SPONSOR_URL = "https://github.com/sponsors/DecapodLabs";
export const DECAPOD_SPONSOR_BUTTON_SRC = "https://github.com/sponsors/DecapodLabs/button";
export const DECAPOD_SPONSOR_CARD_SRC = "https://github.com/sponsors/DecapodLabs/card";

export type DecapodSponsorVariant = "card" | "button" | null;

export function resolveDecapodSponsorVariant(
  product: string,
  slug: string,
): DecapodSponsorVariant {
  if (product !== "decapod") return null;
  if (slug === "" || slug === "contributing") return "card";
  return "button";
}

export function renderDecapodSponsor(variant: DecapodSponsorVariant): string {
  if (variant === "card") {
    return `<aside class="docs-sponsor docs-sponsor-card" aria-labelledby="docs-sponsor-heading">
      <div class="docs-sponsor-head">
        <p class="docs-sponsor-eyebrow">OPEN-SOURCE SUPPORT</p>
        <h2 id="docs-sponsor-heading" class="docs-sponsor-title">Support open-source Decapod</h2>
        <p class="docs-sponsor-copy">Decapod is free, local-first, and open source. Voluntary sponsorship via GitHub Sponsors supports ongoing maintenance and remains separate from ABAXI Studio team plans.</p>
      </div>
      <div class="docs-sponsor-frame-wrap docs-sponsor-frame-wrap-card">
        <iframe class="docs-sponsor-frame docs-sponsor-frame-card" src="${DECAPOD_SPONSOR_CARD_SRC}" title="Sponsor DecapodLabs" height="225" width="600" loading="lazy" referrerpolicy="no-referrer"></iframe>
      </div>
      <p class="docs-sponsor-fallback">Embed unavailable or blocked? <a class="docs-sponsor-fallback-link" href="${DECAPOD_SPONSOR_URL}" target="_blank" rel="noopener noreferrer">Sponsor DecapodLabs on GitHub <span aria-hidden="true">↗</span></a>.</p>
    </aside>`;
  }
  if (variant === "button") {
    return `<aside class="docs-sponsor docs-sponsor-bar" aria-label="Sponsor DecapodLabs">
      <div class="docs-sponsor-bar-copy">
        <span class="docs-sponsor-bar-label">Support open-source Decapod</span>
        <a class="docs-sponsor-fallback-link" href="${DECAPOD_SPONSOR_URL}" target="_blank" rel="noopener noreferrer">Sponsor DecapodLabs on GitHub <span aria-hidden="true">↗</span></a>
      </div>
      <div class="docs-sponsor-frame-wrap docs-sponsor-frame-wrap-button">
        <iframe class="docs-sponsor-frame docs-sponsor-frame-button" src="${DECAPOD_SPONSOR_BUTTON_SRC}" title="Sponsor DecapodLabs" height="32" width="114" loading="lazy" referrerpolicy="no-referrer"></iframe>
      </div>
    </aside>`;
  }
  return "";
}

function sanitizeEmDashes(text: string): string {
  return text
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/&mdash;|&#8212;|&#x2014;/gi, ", ");
}

function parseArgs(args: string[]): Map<string, string> {
  const sources = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--source" && args[i + 1]) {
      const pair = args[++i];
      const eq = pair.indexOf("=");
      if (eq > 0) {
        sources.set(pair.slice(0, eq), pair.slice(eq + 1));
      }
    }
  }
  return sources;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
}

function stripMarkdown(md: string): string {
  return md
    .replace(/^<div aria-hidden="true">(?:<span id="[a-z0-9-]+"><\/span>)+<\/div>$/gm, "")
    .replace(/^ *(`{3,})[^\n]*\n[\s\S]*?^ *\1 *$/gm, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/[*_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function rewriteLink(
  href: string,
  routeBase: string,
  fileToRoute: Map<string, string>,
  currentFileDir: string,
): string {
  if (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:") ||
    href.startsWith("#") ||
    href.startsWith("/")
  ) {
    return href;
  }
  const [rawPath, hash] = href.split("#");
  if (routeBase === "/docs/decapod/" && /^\.\.\/\.\.\/\.\.\/[\w/-]+\.md$/.test(rawPath)) {
    // Supporting documents live under docs/ outside the published book.
    return "https://github.com/DecapodLabs/decapod/blob/master/docs/" + href.slice(9);
  }
  const normalized = normalizeRelativePath(currentFileDir, rawPath);
  if (fileToRoute.has(normalized)) {
    // GitHub keeps consecutive hyphens for punctuation. Our slugify
    // collapses them in rendered headings.
    return fileToRoute.get(normalized)! + (hash ? `#${hash.replace(/-+/g, "-")}` : "");
  }
  // These Memoria references live outside the published chapters. Resolve
  // against the reviewed source tree, preserving links to individual tests.
  if (routeBase === "/docs/memoria/") {
    const source = normalizeRelativePath("docs/" + currentFileDir, rawPath);
    if (/^(?:docs\/benchmarks\/[\w-]+\.md|tests\/(?:[\w-]+\/)*[\w-]+\.rs)$/.test(source)) {
      return "https://github.com/DecapodLabs/memoria/blob/3d395119a70fbc6f83109d0556bbc32a04fdd3c3/" + source + (hash ? `#${hash}` : "");
    }
  }
  if (rawPath.endsWith("/")) {
    const candidate = rawPath.replace(/\/$/, "");
    if (candidate && !candidate.includes("..")) {
      return `${routeBase}${candidate}/${hash ? `#${hash}` : ""}`;
    }
  }
  return href;
}

function normalizeRelativePath(dir: string, rel: string): string {
  const parts = (dir ? `${dir}/${rel}` : rel).split("/");
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

function renderInline(
  text: string,
  routeBase: string,
  fileToRoute: Map<string, string>,
  currentFileDir: string,
  imageMap: Map<string, string>,
): string {
  // Protect inline code spans first
  const codeSpans: string[] = [];
  let s = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  s = escapeHtml(s);

  s = s.replace(/&lt;(https?:\/\/[^\s<>]+?)&gt;/g, "[$1]($1)");

  // Images ![alt](src)
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    const resolved = imageMap.get(src) || src;
    return `<img src="${escapeHtml(resolved)}" alt="${alt}" loading="lazy">`;
  });

  // Links [label](href)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawHref) => {
    const unescapedHref = rawHref.replace(/&amp;/g, "&");
    const target = rewriteLink(unescapedHref, routeBase, fileToRoute, currentFileDir);
    const external = target.startsWith("http://") || target.startsWith("https://");
    const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${escapeHtml(target)}"${attrs}>${label}</a>`;
  });

  // Bold & italic
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Restore code spans
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeSpans[Number(i)]);
  return s;
}

function renderMarkdown(
  md: string,
  routeBase: string,
  fileToRoute: Map<string, string>,
  currentFileDir: string,
  imageMap: Map<string, string>,
): { html: string; headings: Heading[] } {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  const headings: Heading[] = [];
  const usedIds = new Set<string>();

  const uniqueId = (base: string): string => {
    let id = base;
    let n = 2;
    while (usedIds.has(id)) {
      id = `${base}-${n++}`;
    }
    usedIds.add(id);
    return id;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // mdBook compatibility anchors are data. Never pass source HTML through.
    if (/^<div aria-hidden="true">(?:<span id="[a-z0-9-]+"><\/span>)+<\/div>$/.test(line)) {
      for (const [, id] of line.matchAll(/id="([a-z0-9-]+)"/g)) {
        out.push(`<span class="docs-legacy-anchor" id="${uniqueId(id)}" aria-hidden="true"></span>`);
      }
      i++;
      continue;
    }

    // Fenced code block (supports optional indentation, e.g. under list items)
    const fence = line.match(/^\s*(`{3,})(\S*)\s*$/);
    if (fence) {
      const indentLen = line.indexOf("```");
      const lang = fence[2] || "text";
      const codeLines: string[] = [];
      i++;
      const closingFence = new RegExp("^\\s*`{" + fence[1].length + ",}\\s*$");
      while (i < lines.length && !closingFence.test(lines[i])) {
        const rawCodeLine = lines[i];
        codeLines.push(
          indentLen > 0 && rawCodeLine.startsWith(" ".repeat(indentLen))
            ? rawCodeLine.slice(indentLen)
            : rawCodeLine,
        );
        i++;
      }
      i++; // skip closing fence
      const codeBody = escapeHtml(codeLines.join("\n"));
      out.push(
        `<div class="docs-code-block"><div class="docs-code-head"><span>${escapeHtml(lang)}</span><button type="button" class="docs-copy-btn" aria-label="Copy code example">Copy</button></div><pre><code>${codeBody}</code></pre></div>`,
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      out.push("<hr>");
      i++;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const rawText = hMatch[2].trim();
      const plain = stripMarkdown(rawText);
      const slug = slugify(routeBase === "/docs/darkmatter/" ? plain.replaceAll('"$LOCAL_HOST"', "darkmatter") : plain);
      // Keep old bookmarks and mdBook aliases as product labels change.
      const publishedSlugs: Record<string, string> = {
        "decapod-local-and-abaxi-studio": "decapod-local-and-darkmatter",
        "abaxi-studio": "darkmatter",
        "abaxi-studio-sign-in-and-task-access": "darkmatter-sign-in-and-task-access",
      };
      const previous = routeBase === "/docs/decapod/" ? publishedSlugs[slug] ?? slug : slug;
      const id = uniqueId(previous.replaceAll("darkmatter", "abaxi-studio"));
      if (previous !== id && !usedIds.has(previous)) {
        out.push(`<span class="docs-legacy-anchor" id="${uniqueId(previous)}" aria-hidden="true"></span>`);
      }
      if (level === 2 || level === 3) {
        headings.push({ level, text: plain, id });
      }
      if (routeBase === "/docs/decapod/") {
        // Preserve published mdBook fragments as well as the portal's existing IDs.
        const aliases: Record<string, string> = {
          decapod: "metacognition-for-coding-agents",
          "why-metacognition": "decapod-why-metacognition",
          "decapod-local-and-darkmatter": "decapod-offerings-heading",
          darkmatter: "darkmatterknow-your-software",
        };
        const legacy = plain.toLowerCase().replace(/[^a-z0-9 -]/g, "").replaceAll(" ", "-");
        const short = slugify(plain.split(" (alias:")[0]);
        for (const alias of new Set([aliases[previous], legacy, short])) {
          if (alias && !usedIds.has(alias)) {
            out.push(`<span class="docs-legacy-anchor" id="${uniqueId(alias)}" aria-hidden="true"></span>`);
          }
        }
      }
      const rendered = renderInline(rawText, routeBase, fileToRoute, currentFileDir, imageMap);
      const anchor = level >= 2 && level <= 3
        ? `<a class="docs-anchor" href="#${id}" aria-label="Link to ${escapeHtml(plain)}">#</a>`
        : "";
      out.push(`<h${level} id="${id}">${rendered}${anchor}</h${level}>`);
      i++;
      continue;
    }

    // Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const splitRow = (r: string) =>
        r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${
        headers.map((h) => `<th>${renderInline(h, routeBase, fileToRoute, currentFileDir, imageMap)}</th>`).join("")
      }</tr></thead>`;
      const tbody = `<tbody>${
        rows.map((r) =>
          `<tr>${
            r.map((c) => `<td>${renderInline(c, routeBase, fileToRoute, currentFileDir, imageMap)}</td>`).join("")
          }</tr>`
        ).join("")
      }</tbody>`;
      out.push(`<div class="docs-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote (with dialogue detection)
    if (line.startsWith(">")) {
      const bqLines: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        bqLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      const joined = bqLines.join("\n");
      const isDialogue = /\*\*(You|Your Agent|Agent)[^*]*:\*\*/.test(joined);
      const inner = renderMarkdown(joined, routeBase, fileToRoute, currentFileDir, imageMap).html;
      out.push(`<blockquote${isDialogue ? ' class="docs-dialogue"' : ""}>${inner}</blockquote>`);
      continue;
    }

    // Keep wrapped lines in the item and preserve numbering across code examples.
    const marker = /^(\s*)([-*+]|\d+\.)\s+(.+)$/;
    const first = line.match(marker);
    if (first) {
      const ordered = first[2].endsWith(".");
      const tag = ordered ? "ol" : "ul";
      const start = ordered && first[2] !== "1." ? ` start="${parseInt(first[2])}"` : "";
      const items: string[] = [];
      while (i < lines.length) {
        const item = lines[i].match(marker);
        if (!item || item[2].endsWith(".") !== ordered || item[1] !== first[1]) break;
        i++;
        const body = [item[3]];
        while (i < lines.length && /^\s+\S/.test(lines[i]) && !marker.test(lines[i]) &&
               !lines[i].trimStart().startsWith("```")) {
          body.push(lines[i++].trim());
        }
        items.push(`<li>${renderInline(body.join(" "), routeBase, fileToRoute, currentFileDir, imageMap)}</li>`);
      }
      out.push(`<${tag}${start}>${items.join("")}</${tag}>`);
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+\S/.test(lines[i]) &&
      !/^\s*```\S*\s*$/.test(lines[i]) &&
      !lines[i].startsWith(">") &&
      !marker.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${renderInline(paraLines.join(" "), routeBase, fileToRoute, currentFileDir, imageMap)}</p>`);
  }

  return { html: out.join("\n"), headings };
}

function siteHeader(): string {
  return `<header class="nav nav-obsidian">
  <div class="wrap nav-content">
    <a href="/" class="brand" aria-label="Decapod Labs home"><img class="site-wordmark" src="/assets/logo-b.png?v=20261214-metacog" alt="Decapod Labs" width="420" height="140"></a>
    <nav class="nav-links nav-links-editorial" aria-label="Site navigation">
      <a class="nav-marketplace" href="/marketplace/">Marketplace</a>
      <a class="nav-services" href="/services/">Services</a>
      <a href="/#architecture">Architecture</a>
      <a href="/#features">Features</a>
      <div class="nav-dropdown">
        <a href="/products.html" class="nav-dropdown-trigger">Products <span class="nav-caret" aria-hidden="true">▾</span></a>
        <div class="nav-dropdown-menu" role="group" aria-label="Products">
          <a href="/docs/memoria/" class="nav-dropdown-item">
            <img class="nav-product-icon" src="/assets/icons/memoria.webp" alt="" width="28" height="28">
            <span class="nav-dropdown-copy"><strong>Memoria</strong><span>Agent-operated Git second brain</span></span>
          </a>
          <a href="https://abaxistudio.com/" class="nav-dropdown-item">
            <img class="nav-product-icon" src="/assets/icons/abaxi-studio.svg" alt="" width="28" height="28">
            <span class="nav-dropdown-copy"><strong>ABAXI Studio</strong><span>Spatial workspace &amp; change provenance</span></span>
          </a>
          <a href="/decapod.html" class="nav-dropdown-item">
            <img class="nav-product-icon" src="/assets/icons/decapod.webp?v=b130270d" alt="" width="28" height="28">
            <span class="nav-dropdown-copy"><strong>Decapod</strong><span>Agent-operated governance kernel</span></span>
          </a>
          <a href="/clack/index.html" class="nav-dropdown-item">
            <img class="nav-product-icon" src="/assets/icons/clack.webp" alt="" width="28" height="28">
            <span class="nav-dropdown-copy"><strong>Clack</strong><span>Native macOS agent workspace</span></span>
          </a>
          <a href="/docs/abaxi-studio/amnion-and-tui/" class="nav-dropdown-item">
            <img class="nav-product-icon" src="/assets/icons/amnion.webp" alt="" width="28" height="28">
            <span class="nav-dropdown-copy"><strong>Amnion</strong><span>Terminal UI for governed agent work</span></span>
          </a>
        </div>
      </div>
      <a href="/enterprise/">For teams</a>
      <a href="/research/">Research</a>
      <a href="/docs/" aria-current="page">Docs</a>
      <a href="/specs/">Specs</a>
    </nav>
    <div class="nav-right-actions">
      <a class="nav-talk" href="/contact/">Talk to us</a>
      <a class="nav-cta" href="https://github.com/DecapodLabs" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
    </div>
  </div>
</header>`;
}

function docsSubbar(activeProduct: string, showMobileMenu: boolean): string {
  const tabs = [
    { id: "hub", label: "Docs Hub", href: "/docs/" },
    { id: "memoria", label: "Memoria", href: "/docs/memoria/" },
    { id: "decapod", label: "Decapod", href: "/docs/decapod/" },
    { id: "darkmatter", label: "ABAXI Studio", href: "/docs/abaxi-studio/" },
  ];
  const tabHtml = tabs.map((t) => {
    const active = t.id === activeProduct;
    return `<a class="docs-switch-tab${active ? " is-active" : ""}" href="${t.href}"${active ? ' aria-current="page"' : ""}>${t.label}</a>`;
  }).join("");

  return `<div class="docs-subbar" role="region" aria-label="Documentation product switcher">
  <div class="docs-subbar-inner">
    <nav class="docs-switcher" aria-label="Product documentation">${tabHtml}</nav>
    <div class="docs-subbar-actions">
      <button type="button" class="docs-search-btn" data-docs-search-open aria-label="Search documentation">
        <span aria-hidden="true">⌕</span>
        <span class="docs-search-label">Search docs…</span>
        <kbd class="docs-search-kbd">/</kbd>
      </button>
      ${showMobileMenu ? '<button type="button" id="docs-mobile-menu-btn" class="docs-mobile-menu-btn" aria-expanded="false" aria-controls="docs-sidebar">Menu</button>' : ""}
    </div>
  </div>
</div>`;
}

function searchModalHtml(): string {
  return `<div id="docs-search-modal" class="docs-search-modal" role="dialog" aria-modal="true" aria-label="Search Decapod Labs documentation" hidden>
  <div class="docs-search-dialog">
    <div class="docs-search-input-row">
      <input id="docs-search-input" class="docs-search-input" type="search" placeholder="Search Memoria, Decapod, or ABAXI Studio docs…" autocomplete="off" aria-label="Search documentation">
      <button type="button" id="docs-search-close" class="docs-search-close" aria-label="Close search">Esc</button>
    </div>
    <div class="docs-search-scopes" role="group" aria-label="Filter search by product">
      <button type="button" class="docs-scope-pill" data-docs-scope="all" aria-pressed="true">All Docs</button>
      <button type="button" class="docs-scope-pill" data-docs-scope="memoria" aria-pressed="false">Memoria</button>
      <button type="button" class="docs-scope-pill" data-docs-scope="decapod" aria-pressed="false">Decapod</button>
      <button type="button" class="docs-scope-pill" data-docs-scope="darkmatter" aria-pressed="false">ABAXI Studio</button>
    </div>
    <div id="docs-search-results" class="docs-search-results" role="region" aria-live="polite"></div>
  </div>
</div>`;
}

function siteFooter(): string {
  return `<footer class="footer">
  <div class="wrap footer-row docs-footer-row">
    <div class="docs-footer-brand">
      <a href="/" class="footer-brand" aria-label="Decapod Labs home"><img class="site-wordmark" src="/assets/logo-b.png?v=20261214-metacog" alt="Decapod Labs" width="420" height="140"></a>
      <p>&copy; Decapod Labs. Documentation is built reproducibly from each product repository.</p>
    </div>
    <nav class="footer-links" aria-label="Footer">
      <a href="/services/">Services</a>
      <a href="/docs/">Docs Hub</a>
      <a href="/docs/memoria/">Memoria</a>
      <a href="/docs/decapod/">Decapod</a>
      <a href="/docs/abaxi-studio/">ABAXI Studio</a>
      <a href="/specs/">Open Specs</a>
      <a href="/status/">Status</a>
      <a href="/trust/index.html">Trust &amp; Privacy</a>
    </nav>
  </div>
</footer>`;
}

// The reviewed documentation export keeps its original ID, slugs and asset paths.
// Project only published guides onto their public URLs, leaving source pins intact.
function studioGuideUrls(value: string): string {
  return value.replaceAll("/docs/darkmatter/teams-and-darkmatter-pro/", "/docs/abaxi-studio/teams-and-pro/")
    .replace(/\/docs\/darkmatter\/(?!assets\/)/g, "/docs/abaxi-studio/");
}

// Only a clean product link may cross origins. Account pages use explicit
// same-origin destinations before rendering. Refuse an unknown handoff.
export function studioDisplay(value: string): string {
  if (/decapodlabs\.ai\/darkmatter\/[?#]/.test(value)) {
    throw Error("Review account link before rendering the Studio guides");
  }
  return studioGuideUrls(value).replace(/\bDarkmatter\b/g, "ABAXI Studio")
    .replace(/\bDARKMATTER\b/g, "ABAXI Studio")
    .replaceAll("Abaxi Studio", "ABAXI Studio")
    .replaceAll("backend = &quot;darkmatter&quot;", "backend = &quot;cloud&quot;")
    .replaceAll("decapodlabs.ai/darkmatter/", "abaxistudio.com/");
}

// Adapt the older walkthrough while that reviewed export is still pinned.
// A newer product guide owns its steps and the published fixture identifiers.
function firstInvestigationCopy(markdown: string): string {
  if (!markdown.includes("Use the public demo to answer")) return markdown;
  const localCommands = markdown.match(/^- \*\*Locally[\s\S]*?(?=^Both modes watermark)/m)?.[0];
  if (!localCommands) throw Error("Review the First Investigation local commands");
  return markdown
    .replace(/^Use the public demo to answer[\s\S]*?(?=^---)/m,
      "Compare two revisions of a sample project in ABAXI Studio without signing in. You’ll see what changed in the module count and where the evidence stops. Then use Git to check a change in your own checkout.\n\n")
    .replace(/^Choose either entry point:[\s\S]*?(?=^---)/m,
      "Open [ABAXI Studio](https://abaxistudio.com/) and look for **Disconnected · Exploration Preview** and **Observatory Core (Preview)**. Leave the local host disconnected for this walkthrough.\n\n")
    .replace(/^In \*\*Observatory Core \(Preview\)\*\*:[\s\S]*?(?=^- \*\*Repository & branch)/m,
      [
        "1. In **Mesh**, the latest revision (HEAD) is `50000000`. The summary shows **12 modules** and **2 in cycles**.",
        "2. Open **Spacetime** and select **E02**. Check the selection label **E02 · 2026-02-04 · 20000000**. In **Source**, look for **Metadata view** and **8 modules · 20000000**.",
        "3. Open **Custody**. Record **Proof 1/3 (2 missing · incomplete)**, **1 stale** and **12 unverified**.",
        "4. Choose **Return to HEAD**, then open **Spacetime** again. You can also select **HEAD** on the Spacetime timeline.",
        "5. Select **E03** and check **E03 · 2026-03-18 · 30000000**. **Source** now shows **10 modules · 30000000**. Open **Custody** and compare its counts with E02.",
        "6. Choose **Return to HEAD** again. In **Custody**, select **Inspect Governance** to open **Reference Observatory Convergence Plan**. Look for one plan, two claims and three leases.",
        "",
        "The sample grew from eight modules to ten. Both historical views say **Dependencies unavailable**, so you cannot tell when the cycle began. In Source, look for “File contents, symbols and patches are available in Desktop.”",
        "",
        "Custody shows the same incomplete summary at E02, E03 and HEAD. Those counts alone cannot tell you which checks passed for a particular commit or whether it shipped.",
        "",
        "The separate reference graph fixture uses the short IDs `1000001`, `2000002`, `3000003` and `5000005`. Use the selection labels above for the browser walkthrough.",
        "",
        "**Optional local example.** The local sample labeled `OFFLINE FIXTURE` has its own repository and task.",
        "",
        localCommands.trimEnd(),
        "",
        "Open **Custody** in that fixture or select **Proofs** in the terminal viewer.",
        "",
        "",
      ].join("\n"))
    .replace(/^Darkmatter never hides.*$/m,
      "These are examples of evidence you may encounter in repository or fixture records. Check the recorded revision and the scope of each result.")
    .replace(/^\| Dimension \| Public Demo[\s\S]*?(?=^\x60{3}bash)/m,
      [
        "| What to check | Browser sample | Your checkout |",
        "|---|---|---|",
        "| Project | Observatory Core (Preview) | Choose **Connect Local Host**, authorize the project folder and check the repository and revision. |",
        "| Access | Explore without signing in. | Pairing and account sign-in are separate. The desktop viewer may check your access. You can read committed files locally with Git. |",
        "| Evidence | Sample metadata and incomplete proof counts. | Compare the commit with its recorded checks and deployment record. |",
        "",
        "To inspect your checkout locally with the desktop viewer in read-only mode, use the installed host.",
        "",
        "",
      ].join("\n"))
    .replace(/^Or in your terminal:$/m, "The terminal viewer has a separate command.")
    .replace("## The right to leave\n", "## The right to leave\n\n" +
      "On a real checkout, the local desktop viewer in version 5.6.0 may ask you to sign in with GitHub and check your access before opening Spacetime or Custody. You can still read committed records with Git and a text editor.\n")
    .replace(/^   Or in your terminal:[\s\S]*?^   Select the commit in \*\*Spacetime.*$/m,
      "   If you have access, select the commit in **Spacetime** and compare the revision in **Custody** with the failed check. If the viewer cannot show it, continue with Git.");
}

// The reviewed export also documents the separately distributed local host.
// Keep its commands and IDs. Never rebrand executable names or invent a Mac app.
function guideCopy(markdown: string, product: string, slug: string): string {
  if (product !== "darkmatter") {
    // Both spellings select the same released backend. Preserve the real command.
    markdown = markdown
      .replaceAll('--backend darkmatter', '--backend cloud')
      .replaceAll('"darkmatter"', '"cloud"')
      .replaceAll('`darkmatter`', 'the hosted backend');
  }
  if (product === "decapod" && slug === "reference/cloud-projects") {
    return markdown.replaceAll("https://decapodlabs.ai/darkmatter/", "https://abaxistudio.com/#settings");
  }
  if (product !== "darkmatter") return markdown;
  let copy = markdown
    .replaceAll("`Darkmatter.app` native macOS launcher", "the native macOS launcher")
    .replaceAll("packaged macOS `Darkmatter.app`", "packaged macOS host")
    .replaceAll("`Darkmatter.app`", "the macOS launcher")
    .replaceAll("Darkmatter → Check for Updates", "Check for Updates in the app menu")
    .replaceAll("Darkmatter desktop app", "local desktop app")
    .replaceAll("Darkmatter Desktop", "the local desktop app")
    .replaceAll("Darkmatter's graphical workspace", "The local host’s graphical workspace");
  if (slug === "") {
    copy = copy
      .replace(/^!\[Darkmatter Mesh.*$/m, "Open [ABAXI Studio](https://abaxistudio.com/) to explore a preview. To work on your project, connect an authorized local host and check the repository and revision. Signing in to [your account](https://abaxistudio.com/#settings) is separate from pairing.")
      .replace(/^1\. \*\*Native Mac app.*$/m, "1. **Local host** (separate Apple silicon package for macOS 14+)")
      .replace("Install in 30 seconds:", "Open the studio:");
  } else if (slug === "getting-started") {
    copy = copy
      .replace(/^Run Darkmatter natively.*$/m, "Open [ABAXI Studio](https://abaxistudio.com/) in a browser. Explore the preview without signing in. Pair an authorized local host to work on your own project.")
      .replace(/^## Install the Mac App with Homebrew[\s\S]*?(?=^- By default,)/m,
        '## Local host on macOS\n\nThe commands below apply to an existing local host on Apple silicon. The browser studio is separate. Its name does not change the installed `darkmatter` command.\n\n')
      .replace(/^Prefer zero installation\?.*$/m, "Check the repository name and revision after pairing. If the host is unavailable, the preview stays available. Use [your account](https://abaxistudio.com/#settings) for team seats and billing.");
  } else if (slug === "first-investigation") {
    copy = firstInvestigationCopy(copy);
  } else if (slug === "teams-and-darkmatter-pro") {
    copy = copy
      .replace(/^1\. \*\*Plan seats in Desktop or Web:.*$/m,
        "1. **Plan seats:** Open [ABAXI Studio Pro checkout](https://decapodlabs.ai/admin/?intent=onboard&purchase_contract=v1&source=web). Review your existing access before placing an order.")
      .replace(/^3\. \*\*Connect & activate in-app:.*$/m,
        "3. **Check access:** Return to [your account](https://abaxistudio.com/#settings) and confirm the shared repository and assigned seats. A return from checkout does not establish payment or grant access.");
  }
  // Existing installations have a local executable. Documentation uses its
  // path instead of inventing a new binary or renaming a package in a command.
  copy = copy
    .replaceAll("Its name does not change the installed `darkmatter` command.", "The installed host has a separate executable.")
    .replaceAll("[DecapodLabs/darkmatter-releases]", "[the local host release archive]")
    .replaceAll("Click **Continue with GitHub** in the browser, or install locally and run", "Connect your local host and choose the project folder, or use")
    .replace(/^!\[(?:Matrix|Spacetime).*$/gm, "")
    .replaceAll("`brew upgrade decapodlabs/tap/darkmatter`", "the original package manager")
    .replace(/^- To upgrade manually via Homebrew:[\s\S]*$/m,
      "- For a manual update, use the package manager that installed the local host. To roll back, select a previously installed version or reinstall a verified release. Ask your agent to recheck component digests.")
    .replace(/reinstall or upgrade via Homebrew:\s*`{3}bash\s*brew upgrade decapodlabs\/tap\/darkmatter\s*`{3}/g,
      "use your original package manager to repair the installation. Recheck the component digests before using the host.")
    .replace(/\s*\(env: `DARKMATTER_[A-Z_]+`\)/g, "")
    .replace(/; env: `DARKMATTER_[A-Z_]+`/g, "")
    .replaceAll(" / `DARKMATTER_CLOUD_SESSION_FILE`", "")
    .replaceAll("`darkmatter.remote_view.v1`", "remote view")
    .replaceAll(" (`darkmatter.local_query.v1`)", "")
    .replaceAll("`darkmatter.flight_path.v1` ", "")
    .replaceAll("`darkmatter`", "the local host")
    .replaceAll("| darkmatter tui                 |", "| Local host TUI                 |")
    .replace(/\bdarkmatter (?=--|tui\b|query\b|amnion\b|flightpath\b|components\b)/g, '"$LOCAL_HOST" ');
  if (copy.includes("$LOCAL_HOST")) {
    const instruction = "In command examples, `$LOCAL_HOST` means the full path to the local host executable already installed on your machine. Ask your coding agent to set that variable to the existing executable path before running a local example. The browser preview needs no installation.";
    copy = slug === "getting-started"
      ? copy.replace("The installed host has a separate executable.", instruction)
      : copy.includes("**Optional local example.**")
      ? copy.replace(/^- \*\*Locally/m, instruction + "\n\n- **Locally")
      : copy.replace(/^(# .+)$/m, (title) => title + "\n\n" + instruction);
  }
  return copy;
}

function wrapHtml(opts: {
  title: string;
  description: string;
  canonical: string;
  activeProduct: string;
  showMobileMenu: boolean;
  body: string;
  jsonLd: Record<string, unknown>;
}): string {
  return studioDisplay(sanitizeEmDashes(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#07080a">
<meta name="referrer" content="no-referrer">
<title>${escapeHtml(opts.title)}</title>
<meta name="description" content="${escapeHtml(opts.description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Decapod Labs">
<meta property="og:title" content="${escapeHtml(opts.title)}">
<meta property="og:description" content="${escapeHtml(opts.description)}">
<meta property="og:url" content="${escapeHtml(opts.canonical)}">
<meta property="og:image" content="${SHARED_CARD_URL}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SHARED_CARD_ALT}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(opts.title)}">
<meta name="twitter:description" content="${escapeHtml(opts.description)}">
<meta name="twitter:image" content="${SHARED_CARD_URL}">
<meta name="twitter:image:alt" content="${SHARED_CARD_ALT}">
<link rel="canonical" href="${escapeHtml(opts.canonical)}">
<link rel="icon" type="image/png" sizes="128x128" href="/assets/favicon.png?v=b130270d">
${opts.activeProduct === "darkmatter" ? '<link rel="icon" type="image/svg+xml" href="/assets/icons/abaxi-studio.svg">' : ""}
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=b130270d">
<link rel="stylesheet" href="/styles.css?v=20261225-molecular&amp;mark=b130270d&amp;abaxi=9de6a6d3b9">
<link rel="stylesheet" href="/docs/docs.css?v=${CSS_VERSION}">
<script type="application/ld+json">${JSON.stringify(opts.jsonLd)}</script>
</head>
<body class="docs-page" data-docs-product="${escapeHtml(opts.activeProduct === "hub" ? "all" : opts.activeProduct)}">
<a class="skip" href="#main">Skip to content</a>
${siteHeader()}
${docsSubbar(opts.activeProduct, opts.showMobileMenu)}
${opts.body}
${siteFooter()}
${searchModalHtml()}
<script src="/docs/docs.js?v=${CSS_VERSION}" defer></script>
</body>
</html>
`));
}

async function ensureDir(path: string): Promise<void> {
  await Deno.mkdir(path, { recursive: true });
}

async function fileExists(path: string): Promise<boolean> {
  try {
    const stat = await Deno.stat(path);
    return stat.isFile;
  } catch {
    return false;
  }
}

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export function extractCargoVersion(toml: string): string | null {
  let section = "";
  let packageVersion: string | null = null;
  let workspaceVersion: string | null = null;

  for (const rawLine of toml.replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const sectionMatch = line.match(/^\[([^\]]+)\]\s*(?:#.*)?$/);
    if (sectionMatch) {
      section = sectionMatch[1].trim();
      continue;
    }

    if (section !== "package" && section !== "workspace.package") continue;

    const versionMatch = line.match(/^version\s*=\s*"([^"]+)"\s*(?:#.*)?$/);
    if (!versionMatch) continue;

    const candidate = versionMatch[1].trim();
    if (!SEMVER_RE.test(candidate)) continue;

    if (section === "package" && !packageVersion) {
      packageVersion = candidate;
    } else if (section === "workspace.package" && !workspaceVersion) {
      workspaceVersion = candidate;
    }
  }

  return packageVersion ?? workspaceVersion;
}

export interface BuildIo {
  readTextFile(path: string): Promise<string>;
  fileExists(path: string): Promise<boolean>;
  writeTextFile(path: string, content: string): Promise<void>;
  copyImages?: boolean;
  previous?: SearchEntry[];
  verifiedImages?: Map<string, Uint8Array>;
}

const defaultBuildIo: BuildIo = {
  readTextFile: (path) => Deno.readTextFile(path),
  fileExists,
  writeTextFile: async (path, content) => {
    const slash = path.lastIndexOf("/");
    if (slash > 0) await ensureDir(path.slice(0, slash));
    await Deno.writeTextFile(path, content);
  },
  copyImages: true,
};

export async function resolveProductBadge(
  repoDir: string,
  manifestBadge: string | undefined,
  io: Pick<BuildIo, "readTextFile" | "fileExists"> = defaultBuildIo,
): Promise<string | undefined> {
  const cargoPath = `${repoDir}/Cargo.toml`;
  if (await io.fileExists(cargoPath)) {
    const version = extractCargoVersion(await io.readTextFile(cargoPath));
    if (version) return `v${version}`;
  }
  return manifestBadge;
}

export const ALLOWED_PUBLIC_EDIT_REPOS: ReadonlySet<string> = new Set([
  "DecapodLabs/decapod",
  "DecapodLabs/memoria",
  "DecapodLabs/decapodlabs.github.io",
  "DecapodLabs/darkmatter-releases",
]);

export function isAllowedPublicEditRepo(repo: string): boolean {
  return ALLOWED_PUBLIC_EDIT_REPOS.has(repo);
}

function renderEditor(source: SourceProduct, manifest: ProductManifest, page: ManifestPage, siteFile?: string): string {
  // Public editing is opt-in on the site and restricted to explicitly allowlisted public repositories.
  const target = source.public_source;
  if (
    !target || typeof target.repo !== "string" || !/^[\w-]+\/[\w-][\w.-]*$/.test(target.repo) ||
    !isAllowedPublicEditRepo(target.repo) ||
    !target.branch || !target.docs_root || !page.file ||
    source.id !== manifest.product || source.route !== manifest.route_base ||
    manifest.repo !== `https://github.com/${target.repo}` ||
    manifest.default_branch !== target.branch || manifest.docs_root !== target.docs_root
  ) return "";

  const owner = siteFile ? "DecapodLabs/decapodlabs.github.io" : target.repo;
  if (!isAllowedPublicEditRepo(owner)) return "";
  const path = siteFile === "published" ? `main/docs/${manifest.product}/${page.slug}/index.html`
    : siteFile ? `main/scripts/${siteFile}` : `${target.branch}/${target.docs_root}/${page.file}`;
  const parts = path.split("/");
  if (parts.some((part) => !part || part === "." || part === ".." || part.includes("\\"))) return "";
  const url = `https://github.com/${owner}/edit/${parts.map(encodeURIComponent).join("/")}`;
  return `
    <div class="docs-article-meta">
      <span>Owned by <code>${escapeHtml(owner)}</code></span>
      <a class="docs-edit-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Edit this page on GitHub ↗</a>
    </div>`;
}

export async function buildProduct(
  source: SourceProduct,
  repoDir: string,
  manifestPath: string,
  searchIndex: SearchEntry[],
  io: BuildIo = defaultBuildIo,
): Promise<{ manifest: ProductManifest; pageCount: number }> {
  const manifest: ProductManifest = JSON.parse(await io.readTextFile(manifestPath));
  manifest.badge = await resolveProductBadge(repoDir, manifest.badge, io);
  if (manifest.product === "decapod" && manifest.tagline === "Metacognition for AI coding agents.") {
    manifest.tagline = "Keep coding agents aligned with repo rules and commit-bound proof.";
  }
  const flatPages: Array<{ section: string; page: ManifestPage; route: string }> = [];
  const fileToRoute = new Map<string, string>();

  for (const section of manifest.sections) {
    for (const page of section.pages) {
      const route = page.slug
        ? `${manifest.route_base}${page.slug}/`
        : manifest.route_base;
      flatPages.push({ section: section.title, page, route });
      fileToRoute.set(page.file, route);
    }
  }

  let siteBook = manifestPath === source.fallback_manifest ? manifest : undefined;
  // Merge any fallback-manifest pages whose source file exists in the repo
  // (e.g. reference/nix.md linked from scripts/decapod-overview.md).
  if (source.fallback_manifest && manifestPath !== source.fallback_manifest) {
    const fallback: ProductManifest = JSON.parse(
      await io.readTextFile(source.fallback_manifest),
    );
    siteBook = fallback;
    for (const fbSection of fallback.sections) {
      for (const fbPage of fbSection.pages) {
        if (fileToRoute.has(fbPage.file)) continue;
        if (!await io.fileExists(`${repoDir}/${manifest.docs_root}/${fbPage.file}`)) {
          continue;
        }
        let targetSection = manifest.sections.find((s) => s.title === fbSection.title);
        if (!targetSection) {
          targetSection = { title: fbSection.title, pages: [] };
          manifest.sections.push(targetSection);
        }
        targetSection.pages.push(fbPage);
        const route = fbPage.slug
          ? `${manifest.route_base}${fbPage.slug}/`
          : manifest.route_base;
        flatPages.push({ section: targetSection.title, page: fbPage, route });
        fileToRoute.set(fbPage.file, route);
      }
    }
  }

  const book = manifest.product === "decapod" && manifest.docs_root === "docs/book/src";
  if (manifestPath === source.fallback_manifest) {
    const summary = await io.readTextFile(`${repoDir}/${manifest.docs_root}/SUMMARY.md`);
    for (const [, file] of summary.matchAll(/\]\(([^)]+\.md)\)/g)) {
      if (!fileToRoute.has(file)) {
        throw new Error(`Missing chapter ${file} in ${manifestPath}`);
      }
    }
  }

  // Only the site's own book may select local copy. Match routes even if upstream renames a chapter.
  const siteFiles = new Map<string, string>();
  const retained = new Map<string, SearchEntry>();
  if (siteBook?.site_sources) {
    const chapters = siteBook.sections.flatMap((section) => section.pages);
    for (const [title, file] of Object.entries(siteBook.site_sources)) {
      const chapter = chapters.find((page) => page.title === title);
      if (!chapter || (file !== "published" && !/^decapod-[a-z0-9-]+\.md$/.test(file))) throw new Error(`Invalid site chapter: ${title}`);
      const matches = flatPages.filter(({ page }) => page.slug === chapter.slug || page.file === chapter.file);
      if (matches.length !== 1 || matches[0].page.slug !== chapter.slug || matches[0].page.file !== chapter.file) {
        throw new Error(`Missing or ambiguous site chapter: ${title}`);
      }
      if (file === "published") {
        const { page, route } = matches[0];
        const records = io.previous?.filter((entry) => entry.url === route);
        const editor = renderEditor(source, manifest, page, file);
        const html = await io.readTextFile(`.${route}index.html`);
        if (records?.length !== 1 || records[0].product !== manifest.product || records[0].title !== title ||
          !editor || !html.includes(editor) || !html.includes(`rel="canonical" href="${SITE_ORIGIN}${route}"`)) {
          throw new Error(`Missing or mismatched published chapter: ${title}`);
        }
        // Keep published chapter edits and bookmarks while updating their display labels.
        const display = studioDisplay(html)
          .replaceAll(`image" content="${SITE_ORIGIN}/assets/social-preview.png?v=20261229-lab"`,
            `image" content="${SHARED_CARD_URL}"`)
          .replaceAll('image:alt" content="Decapod Labs: Frontier intelligence lab for computational organization of autonomous intelligence."',
            `image:alt" content="${SHARED_CARD_ALT}"`)
          .replaceAll("/assets/icons/darkmatter-mark.webp", "/assets/icons/abaxi-studio.svg")
          .replaceAll('mark=b130270d">', 'mark=b130270d&amp;abaxi=9ef65aaaa8">')
          .replaceAll('href="https://abaxistudio.com/" target="_blank" rel="noopener noreferrer">ABAXI Studio</a> for repository enrollment',
            'href="https://abaxistudio.com/#settings" target="_blank" rel="noopener noreferrer">ABAXI Studio Settings</a> for repository enrollment');
        if (display !== html) await io.writeTextFile("." + route + "index.html", display);
        const text = records[0].text.replaceAll('backend = "darkmatter"', 'backend = "cloud"');
        retained.set(route, text === records[0].text ? records[0] : { ...records[0], text });
        continue;
      }
      siteFiles.set(chapter.slug, file);
      fileToRoute.set(chapter.file.replace(/[^/]+$/, file), matches[0].route);
    }
  }

  const imageMap = new Map<string, string>();
  const outAssetsDir = `docs/${manifest.product}/assets`;
  const linkImage = (name: string) => {
    for (const prefix of ["", "./", "../"]) {
      imageMap.set(`${prefix}images/${name}`, `${manifest.route_base}assets/${name}`);
    }
  };
  if (io.verifiedImages) {
    for (const [name, bytes] of io.verifiedImages) {
      await ensureDir(outAssetsDir);
      await Deno.writeFile(`${outAssetsDir}/${name}`, bytes);
      linkImage(name);
    }
  } else if (io.copyImages !== false) {
    const imagesDir = `${repoDir}/${manifest.docs_root}/images`;
    try {
      for await (const entry of Deno.readDir(imagesDir)) {
        if (!entry.isFile) continue;
        await ensureDir(outAssetsDir);
        await Deno.copyFile(`${imagesDir}/${entry.name}`, `${outAssetsDir}/${entry.name}`);
        linkImage(entry.name);
      }
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
  }

  for (let idx = 0; idx < flatPages.length; idx++) {
    const { section, page, route } = flatPages[idx];
    const published = retained.get(route);
    if (published) {
      searchIndex.push(published);
      continue;
    }
    const mdPath = `${repoDir}/${manifest.docs_root}/${page.file}`;
    const siteFile = siteFiles.get(page.slug);
    let rawMd = await io.readTextFile(siteFile ? `scripts/${siteFile}` : mdPath);
    rawMd = guideCopy(rawMd, manifest.product, page.slug);
    if (manifest.product === "memoria") {
      rawMd = rawMd.replaceAll("DecapodLabs/tap/memoria", "decapodlabs/tap/memoria");
    }
    const currentFileDir = page.file.includes("/") ? page.file.slice(0, page.file.lastIndexOf("/")) : "";
    const { html: contentHtml, headings } = renderMarkdown(
      rawMd,
      manifest.route_base,
      fileToRoute,
      currentFileDir,
      imageMap,
    );

    const prev = idx > 0 ? flatPages[idx - 1] : null;
    const next = idx + 1 < flatPages.length ? flatPages[idx + 1] : null;

    const sidebarHtml = `<aside id="docs-sidebar" class="docs-sidebar" aria-label="${escapeHtml(manifest.title)} navigation">
  <div class="docs-sidebar-head">
    <p class="docs-sidebar-title"><span>${escapeHtml(manifest.title)}</span>${manifest.badge ? `<span class="docs-badge docs-badge-accent">${escapeHtml(manifest.badge)}</span>` : ""}</p>
    <p class="docs-sidebar-tagline">${escapeHtml(manifest.tagline)}</p>
  </div>
${manifest.sections.map((sec) => `
  <div class="docs-nav-group">
    <p class="docs-nav-group-title">${escapeHtml(sec.title)}</p>
    <ul class="docs-nav-list">
      ${sec.pages.map((p) => {
        const pRoute = p.slug ? `${manifest.route_base}${p.slug}/` : manifest.route_base;
        const isCurrent = pRoute === route;
        return `<li><a href="${pRoute}"${isCurrent ? ' aria-current="page"' : ""}>${escapeHtml(p.title)}</a></li>`;
      }).join("")}
    </ul>
  </div>`).join("")}
</aside>`;

    const tocHtml = headings.length > 0
      ? `<aside class="docs-toc" aria-label="On this page">
  <p class="docs-toc-title">On this page</p>
  <ul class="docs-toc-list">
    ${headings.map((h) => `<li class="is-h${h.level}"><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`).join("")}
  </ul>
</aside>`
      : `<aside class="docs-toc" aria-label="On this page"></aside>`;

    const pagerHtml = (prev || next)
      ? `<nav class="docs-pager" aria-label="Page navigation">
${prev ? `  <a class="docs-pager-card" href="${prev.route}"><span class="docs-pager-label">← Previous</span><span class="docs-pager-title">${escapeHtml(prev.page.title)}</span></a>` : ""}
${next ? `  <a class="docs-pager-card is-next" href="${next.route}"><span class="docs-pager-label">Next →</span><span class="docs-pager-title">${escapeHtml(next.page.title)}</span></a>` : ""}
</nav>`
      : "";

    const sponsorHtml = renderDecapodSponsor(
      resolveDecapodSponsorVariant(manifest.product, page.slug),
    );

    const body = `<main id="main" class="docs-shell">
  ${sidebarHtml}
  <article class="docs-article">
    <nav class="docs-breadcrumbs" aria-label="Breadcrumb">
      <a href="/docs/">Docs</a>
      <span aria-hidden="true">/</span>
      <a href="${manifest.route_base}">${escapeHtml(manifest.title)}</a>
${page.slug ? `      <span aria-hidden="true">/</span><span>${escapeHtml(section)}</span>` : ""}
    </nav>
    <div class="docs-prose">
      ${contentHtml}
    </div>${sponsorHtml ? `\n    ${sponsorHtml}` : ""}${renderEditor(source, manifest, page, siteFile)}
    ${pagerHtml}
  </article>
  ${tocHtml}
</main>`;

    const pageTitle = page.slug
      ? `${page.title} · ${manifest.title} Docs | Decapod Labs`
      : `${manifest.title} Documentation · ${manifest.tagline} | Decapod Labs`;
    const description = manifest.product === "darkmatter" && page.slug === "getting-started"
      ? "Open ABAXI Studio in a browser. Explore a preview and pair a local host to use your own repository."
      : manifest.product === "darkmatter" && page.slug === "first-investigation"
      ? "Compare E02 and E03 in the ABAXI Studio sample. Read module metadata, recognize missing proof and check a real commit in Git."
      : page.description || manifest.description;
    const canonical = `${SITE_ORIGIN}${route}`;
    const outPath = page.slug
      ? `docs/${manifest.product}/${page.slug}/index.html`
      : `docs/${manifest.product}/index.html`;

    const rendered = wrapHtml({
      title: pageTitle,
      description,
      canonical,
      activeProduct: manifest.product,
      showMobileMenu: true,
      body,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: page.title,
        description,
        url: canonical,
        isPartOf: {
          "@type": "WebSite",
          name: "Decapod Labs Documentation",
          url: `${SITE_ORIGIN}/docs/`,
        },
      },
    });
    const publicPath = studioGuideUrls("/" + outPath).slice(1);
    await io.writeTextFile(publicPath, rendered);
    if (outPath !== publicPath) {
      // Static mirrors keep old bookmarks and fragments usable without scripts.
      // Section permalinks also use the primary address. Keep the skip link in-page.
      const alias = rendered
        .replace("<head>", '<head>\n<meta name="robots" content="noindex,follow">')
        .replace(/href="#(?!main")/g, 'href="' + studioGuideUrls(route) + '#');
      await io.writeTextFile(outPath, alias);
    }

    const plainText = stripMarkdown(rawMd);
    searchIndex.push({
      product: manifest.product,
      product_label: manifest.title,
      title: page.title,
      description,
      url: studioGuideUrls(route),
      headings: headings.map((h) => h.text),
      text: book ? plainText : plainText.slice(0, 2800),
      snippet: plainText.slice(0, 180),
    });
  }

  if (manifest.product === "decapod") {
    const chapters = flatPages.map(({ page, route }) =>
      `- [${page.title}](${SITE_ORIGIN}${route})${page.description ? ": " + page.description : ""}`
    );
    await io.writeTextFile("docs/decapod/llms.txt",
      studioDisplay(`# Decapod documentation\n\n> ${manifest.description}\n\n${chapters.join("\n")}\n`));
  }
  return { manifest, pageCount: flatPages.length };
}

async function writeBridgePage(source: SourceProduct): Promise<void> {
  const title = source.id.charAt(0).toUpperCase() + source.id.slice(1);
  const canonical = `${SITE_ORIGIN}${source.route}`;
  const outPath = `docs/${source.id}/index.html`;
  await ensureDir(`docs/${source.id}`);
  const body = `<main id="main">
  <section class="docs-hub-hero">
    <div class="wrap">
      <p class="docs-eyebrow">DECAPOD LABS DOCUMENTATION</p>
      <h1>${escapeHtml(title)} Documentation</h1>
      <p class="docs-hub-lead">${escapeHtml(source.summary)}</p>
      <div class="docs-hub-actions">
        <a class="btn btn-primary" href="${escapeHtml(source.fallback_url)}">Open ${escapeHtml(title)} Docs →</a>
        <a class="btn btn-ghost-dark" href="/docs/memoria/">Explore Memoria Docs</a>
      </div>
    </div>
  </section>
</main>`;
  await Deno.writeTextFile(
    outPath,
    wrapHtml({
      title: `${title} Documentation | Decapod Labs`,
      description: source.summary,
      canonical,
      activeProduct: source.id,
      showMobileMenu: false,
      body,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${title} Documentation`,
        url: canonical,
        description: source.summary,
      },
    }),
  );
}

export function renderHubCards(
  products: SourceProduct[],
  builtProducts: Map<string, { manifest: ProductManifest; pageCount: number }>,
  searchIndex: SearchEntry[],
): string {
  return products.map((p) => {
    const built = builtProducts.get(p.id);
    const title = studioDisplay(built ? built.manifest.title : p.id.charAt(0).toUpperCase() + p.id.slice(1));
    const badge = built?.manifest.badge || p.badge || (p.id === "memoria" ? "v0.1.0" : "Docs");
    const featured = p.id === "memoria" ? " is-featured" : "";
    const count = built?.pageCount ?? searchIndex.filter((entry) => entry.product === p.id).length;
    const pagesNote = count ? `${count} guides` : "Product docs";
    return `<a class="docs-product-card${featured}" href="${studioGuideUrls(p.route)}">
      <div class="docs-card-top">
        <span class="docs-badge docs-badge-accent">${escapeHtml(badge)}</span>
        <span class="docs-badge">${escapeHtml(pagesNote)}</span>
      </div>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(p.summary)}</p>
      <span class="docs-card-cta">Read ${escapeHtml(title)} Docs →</span>
    </a>`;
  }).join("");
}

export function renderHub(cardsHtml: string): string {
  return `<main id="main">
  <section class="docs-hub-hero" aria-labelledby="docsHubHeading">
    <div class="wrap">
      <p class="docs-eyebrow">DECAPOD LABS DOCUMENTATION</p>
      <h1 id="docsHubHeading">Guides and reference for Decapod Labs tools.</h1>
      <p class="docs-hub-lead">Lucid guides, workflows, and source-verified technical references for spatial intent, agent metacognition, and fleet coherence across Memoria, Decapod, and ABAXI Studio, built reproducibly with scoped offline search. <strong>Humans do not interface with Decapod:</strong> Decapod is an industrial-grade agent interface and autonomous governance kernel driver operated by your coding agents. Install Decapod, tell your coding agent <code>use decapod in this repo</code>, and inspect outcomes in ABAXI Studio, Git, and PRs.</p>
      <div class="docs-hub-actions">
        <a class="btn btn-primary" href="/docs/memoria/">Start with Memoria →</a>
        <a class="btn btn-ghost-dark" href="#right-to-leave">The right to leave →</a>
        <button type="button" class="btn btn-ghost-dark" data-docs-search-open>Search all docs (/)</button>
      </div>
    </div>
  </section>
  <section class="wrap" aria-label="Product documentation directories">
    <div class="docs-hub-grid">
      ${cardsHtml}
    </div>
  </section>

  <section class="wrap docs-prose" id="right-to-leave" aria-labelledby="docsRightToLeaveHeading" style="margin-top:3.5rem;margin-bottom:3.5rem;">
    <p class="docs-eyebrow">PORTABILITY &amp; CONTINUITY</p>
    <h2 id="docsRightToLeaveHeading">The right to leave</h2>
    <p>You should be able to fire your AI provider mid-task, or stop using Decapod Labs tools altogether, without losing your committed knowledge, governance rules, or audit history. Because durable project state lives in Git, standard tools (<code>git log</code>, <code>git show</code>, <code>jq</code>, and plain text inspection) read the same committed record outside the original tool.</p>
    <div class="docs-table-wrap">
      <table>
        <thead>
          <tr>
            <th>State boundary</th>
            <th>Examples</th>
            <th>Survives a clean clone or provider switch?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Committed repository records</strong></td>
            <td>Git commits, <code>.decapod/governance.json</code>, living specs, and committed Memoria Git stores</td>
            <td>Yes. Independently readable with <code>git</code>, <code>jq</code>, and plain text even without Decapod Labs binaries.</td>
          </tr>
          <tr>
            <td><strong>Original workspace or authorized service</strong></td>
            <td>Local <code>.decapod/data/decapod.db</code> leases, active worktrees, or enrolled ABAXI Studio Pro shared task state</td>
            <td>Only in that original workspace or explicitly authorized service; never silently transferred by a clean clone.</td>
          </tr>
          <tr>
            <td><strong>Never saved automatically</strong></td>
            <td>Provider chat transcripts, uncommitted scratch edits, active session tokens, and unrecorded terminal thoughts</td>
            <td>No. Switching providers never transfers uncommitted work or write authority.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul>
      <li><a href="/docs/decapod/workflows/clean-clone-continuity/">Decapod Clean-Clone Continuity Guide →</a> (what ships in Git vs. local runtime state and how replacement agents verify historical commits)</li>
      <li><a href="/docs/memoria/">Memoria Portable Knowledge Guide →</a> (Git-native storage, backup, and migration across interchangeable agent librarians)</li>
      <li><a href="/docs/abaxi-studio/first-investigation/">ABAXI Studio First Investigation →</a> and <a href="/docs/abaxi-studio/architecture/">ABAXI Studio Architecture →</a> (read-only local inspection and local vs. hosted boundaries)</li>
      <li><a href="/research/cases/right-to-leave/">Reproducible Mid-Task Provider-Switch Case Study →</a> (observed clean-clone handoff with tool-free <code>git</code>/<code>jq</code> readback and negative controls)</li>
      <li><a href="/trust/#procurement-data">Hosted Export &amp; Retention Limits →</a> (what ABAXI Studio Pro stores, how data is exported, and deletion boundaries)</li>
    </ul>
  </section>
</main>`;
}

async function main() {
  const sourceOverrides = parseArgs(Deno.args);
  const config: SourcesConfig = JSON.parse(await Deno.readTextFile("docs/sources.json"));
  const searchIndex: SearchEntry[] = [];
  const builtProducts = new Map<string, { manifest: ProductManifest; pageCount: number }>();

  const previous: SearchEntry[] = await fileExists("docs/search-index.json")
    ? JSON.parse(await Deno.readTextFile("docs/search-index.json"))
    : [];
  const local = await prepareLocalDocs(config.products, previous, sourceOverrides);
  for (const product of config.products) {
    const input = local.get(product.id);
    if (input) {
      const built = await buildProduct(product, ".", "./" + product.manifest, searchIndex, {
        ...defaultBuildIo,
        verifiedImages: input.images,
        fileExists: async (path) => input.text.has(path.slice(2)),
        readTextFile: async (path) => {
          const value = input.text.get(path.slice(2));
          if (value === undefined) throw Error("Unverified documentation path: " + path);
          return value;
        },
      });
      builtProducts.set(product.id, built);
      console.log(`Built ${product.id}: ${built.pageCount} guides from verified export ${product.reviewed_export!.revision}.`);
      continue;
    }
    const repoDir = sourceOverrides.get(product.id);
    const upstream = repoDir && `${repoDir}/${product.manifest}`;
    const manifest = upstream && await fileExists(upstream) ? upstream : product.fallback_manifest;
    if (repoDir && manifest) {
      const built = await buildProduct(product, repoDir, manifest, searchIndex, { ...defaultBuildIo, previous });
      builtProducts.set(product.id, built);
      console.log(`Built ${product.id}: ${built.pageCount} pages from ${repoDir}`);
    } else if (product.public_source && !await fileExists(`docs/${product.id}/index.html`)) {
      await writeBridgePage(product);
      console.log(`Generated bridge page for ${product.id} (no local manifest provided)`);
    } else {
      const retained = previous.filter((entry) => entry.product === product.id);
      searchIndex.push(...retained);
      console.log(`Retained ${product.id}: ${retained.length} guides, assets and search entries unchanged. No source refresh.`);
    }
  }

  // Generate unified Docs Hub at /docs/index.html
  const cardsHtml = renderHubCards(config.products, builtProducts, searchIndex);

  await Deno.writeTextFile(
    "docs/index.html",
    wrapHtml({
      title: "Documentation · Memoria, Decapod & ABAXI Studio | Decapod Labs",
      description: "Unified product documentation for Decapod Labs: Memoria (Git-native personal knowledge graph), Decapod (agent governance kernel), and ABAXI Studio (spatial software observatory).",
      canonical: `${SITE_ORIGIN}/docs/`,
      activeProduct: "hub",
      showMobileMenu: false,
      body: renderHub(cardsHtml),
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Decapod Labs Documentation",
        url: `${SITE_ORIGIN}/docs/`,
        description: "Unified product documentation for Memoria, Decapod, and ABAXI Studio.",
      },
    }),
  );

  // Write scoped search index (merge if preserving unbuilt products, or fresh from built products)
  await Deno.writeTextFile("docs/search-index.json", studioDisplay(JSON.stringify(searchIndex, null, 2)) + "\n");
  console.log(`Wrote docs/index.html and docs/search-index.json (${searchIndex.length} entries).`);
}

if (import.meta.main) {
  await main();
}
