// Regression & confidentiality verification for Issue #235:
// Public open specifications for Universal Extension SDK, Causal Inquisition & Commit-Throughline,
// Repo-Group Federation, and Post-Quantum Crypto-Agility / CBOM / Merkle Compliance Packs.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('open_specs_235_failed: ' + msg);
};

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const SPEC_PAGES = [
  {
    path: 'specs/index.html',
    canonical: 'https://decapodlabs.ai/specs/',
    requiredTerms: [
      'grants_readiness: false',
      'INV-ZERO-PLAINTEXT-SECRETS',
      'Shipped today',
      'Horizon 1 spec',
      'Horizon 2 spec',
      'decapod.extension-manifest.v1',
      'decapod.causal-graph.v1',
      'decapod.intent.intake.v1',
      'decapod.crypto-agility.v1',
      'decapod.cbom.v1',
    ],
  },
  {
    path: 'specs/extension-sdk/index.html',
    canonical: 'https://decapodlabs.ai/specs/extension-sdk/',
    requiredTerms: [
      'decapod.extension-manifest.v1',
      'decapod.infra.provider.v1',
      'wasm32-wasip2',
      'decapod:http-egress',
      'decapod.plugin.rpc.v1',
      'decapod-provider-sdk',
      'decapod ext verify',
      'INV-ZERO-PLAINTEXT-SECRETS',
      'decapod.secret.ref.v1',
      'SecretStorePlugin',
      'oci_tmpfs_0400',
      'CanaryRedactor',
      'decapod.infra.graph.v1',
      'read_only_observation',
      'operator_governed_execute',
      'autonomous_hook_delivery',
      'ObservationCoverage',
      'grants_readiness',
      'Status Disclosure:',
    ],
  },
  {
    path: 'specs/causal-inquisition/index.html',
    canonical: 'https://decapodlabs.ai/specs/causal-inquisition/',
    requiredTerms: [
      '(repo_id, commit_sha, hash_alg, branch, tag)',
      'decapod.causal-graph.v1',
      'CHECK(grants_readiness = 0)',
      'inquisition.impact',
      'inquisition.coverage',
      'inquisition.root_cause',
      'inquisition.delivery_chain',
      'inquisition.handoff',
      'InquisitionReceipt',
      'grants_current_readiness',
      'CauseUnknown',
      'unanchored_sha',
      'decapod.intent.intake.v1',
      'external_intent_uri',
      'decapod eval',
      'decapod.federation.group.v1',
      'atomic_global_snapshot: false',
      'CrossRepoReceiptRef',
      'Status Disclosure:',
    ],
  },
  {
    path: 'specs/crypto-agility/index.html',
    canonical: 'https://decapodlabs.ai/specs/crypto-agility/',
    requiredTerms: [
      'decapod.crypto-agility.v1',
      '(sig_alg, hash_alg, kem_alg)',
      'FIPS 203',
      'ML-KEM',
      'FIPS 204',
      'ML-DSA',
      'FIPS 205',
      'SLH-DSA',
      'x25519+ml-kem-768',
      'ed25519+ml-dsa-65',
      'decapod.cbom.v1',
      'decapod crypto cbom',
      'quantum_vulnerable',
      'hybrid_transition',
      'pq_ready',
      'decapod.compliance_pack.v1',
      'satisfied_independently_observed',
      'satisfied_asserted_only',
      'degraded_stale',
      'failed_gap',
      'out_of_scope_human_process',
      'Status Disclosure:',
    ],
  },
] as const;

const SCHEMA_FILES = [
  {
    path: 'specs/schemas/decapod.extension-manifest.v1.schema.json',
    id: 'https://decapodlabs.ai/specs/schemas/decapod.extension-manifest.v1.schema.json',
    requiresZeroReadiness: true,
  },
  {
    path: 'specs/schemas/decapod.causal-graph.v1.schema.json',
    id: 'https://decapodlabs.ai/specs/schemas/decapod.causal-graph.v1.schema.json',
    requiresZeroReadiness: true,
  },
  {
    path: 'specs/schemas/decapod.intent.intake.v1.schema.json',
    id: 'https://decapodlabs.ai/specs/schemas/decapod.intent.intake.v1.schema.json',
    requiresZeroReadiness: false,
  },
  {
    path: 'specs/schemas/decapod.crypto-agility.v1.schema.json',
    id: 'https://decapodlabs.ai/specs/schemas/decapod.crypto-agility.v1.schema.json',
    requiresZeroReadiness: false,
  },
  {
    path: 'specs/schemas/decapod.cbom.v1.schema.json',
    id: 'https://decapodlabs.ai/specs/schemas/decapod.cbom.v1.schema.json',
    requiresZeroReadiness: true,
  },
] as const;

function hasPublicSpecLeakage(text: string): string | null {
  const forbidden: [string, RegExp][] = [
    ['em_dash', /\u2014/],
    ['propodus_reference', /\bpropodus\b/i],
    ['supabase_internal', /\bsupabase\b/i],
    ['stripe_billing', /\bstripe\b|\bbilling\b|\bpricing\b|\$50|\$552/i],
    ['margin_or_tier_leak', /\b(?:gross\s+margin|unit\s+economics|free[- ]tier|paid\s+overage|seat\s+price)\b/i],
    ['darkmatter_backend_or_portal_internals', /\b(?:darkmatter-superstructure|cloud-app-manifest|darkmatter-ui\.js|darkmatter-cloud-parity|repo-structural-projection)\b/i],
    ['private_repo_locator', /github\.com\/DecapodLabs\/(?:propodus|darkmatter)\b/i],
  ];
  for (const [label, rx] of forbidden) {
    if (rx.test(text)) return label;
  }
  return null;
}

Deno.test('#235 Open specification pages match site design system, SHA-256 CSS cache-buster, local links, anchors, and metadata hygiene', async () => {
  const cssBytes = await Deno.readFile('specs/specs.css');
  const cssSha256 = await sha256Hex(cssBytes);
  const cssText = new TextDecoder().decode(cssBytes);
  assert(!cssText.includes('\u2014'), 'specs/specs.css must contain zero U+2014 em-dashes');
  assert(cssText.includes('@media (prefers-reduced-motion: reduce)'), 'specs/specs.css respects prefers-reduced-motion');
  assert(cssText.includes('@media (max-width: 960px)') && cssText.includes('@media (max-width: 640px)'), 'specs/specs.css defines mobile responsive breakpoints');

  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const docIds = new Map<string, string[]>();

  async function idsFor(path: string): Promise<string[]> {
    if (!docIds.has(path)) {
      const src = await Deno.readTextFile(path);
      const ids = [...src.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      assert(new Set(ids).size === ids.length, `duplicate element id in ${path}`);
      docIds.set(path, ids);
    }
    return docIds.get(path)!;
  }

  for (const page of SPEC_PAGES) {
    const html = await Deno.readTextFile(page.path);
    await idsFor(page.path);

    // Core accessibility, privacy, and canonical hygiene
    assert(html.includes('lang="en"'), `${page.path} declares lang="en"`);
    assert(/<meta\s+name="viewport"/i.test(html), `${page.path} declares viewport`);
    assert(html.includes('<meta name="referrer" content="no-referrer">'), `${page.path} declares no-referrer`);
    assert(!/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html), `${page.path} must be indexable`);
    assert(html.includes(`<link rel="canonical" href="${page.canonical}">`), `${page.path} canonical URL mismatch`);
    assert(html.includes(`/specs/specs.css?v=${cssSha256}`), `${page.path} must pin exact SHA-256 cache-buster for specs/specs.css`);
    assert(html.includes('/styles.css?v=20261225-molecular'), `${page.path} loads shared site stylesheet`);

    // Zero inline or external scripts
    assert(!/<script(?![^>]*type="application\/ld\+json")[^>]*>/i.test(html), `${page.path} must contain zero executable scripts`);

    // Unique title, description, OG/Twitter, valid JSON-LD
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? '';
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? '';
    assert(title.length >= 20 && desc.length >= 60, `${page.path} requires meaningful title and description`);
    assert(!titles.has(title), `${page.path} duplicates title`);
    assert(!descriptions.has(desc), `${page.path} duplicates description`);
    titles.add(title);
    descriptions.add(desc);

    for (const meta of ['property="og:title"', 'property="og:description"', 'property="og:image"', 'property="og:url"', 'name="twitter:card"', 'name="twitter:image"']) {
      assert(html.includes(meta), `${page.path} missing social metadata ${meta}`);
    }
    const ldBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    assert(ldBlocks.length === 1, `${page.path} must contain exactly one JSON-LD block`);
    JSON.parse(ldBlocks[0][1]);

    // Standard site chrome continuity (Products dropdown order & Trust footer)
    const dropdown = html.match(/<div class="nav-dropdown-menu"[\s\S]*?<\/div>/)?.[0] ?? '';
    const dmPos = dropdown.indexOf('https://decapodlabs.ai/darkmatter/');
    const decPos = dropdown.indexOf('/decapod.html');
    const clackPos = dropdown.indexOf('/clack/index.html');
    assert(dmPos > 0 && decPos > dmPos && clackPos > decPos, `${page.path} Products dropdown must preserve Darkmatter, Decapod, Clack ordering`);
    assert(html.includes('/trust/index.html') && html.includes('Trust &amp; Privacy'), `${page.path} footer must link to /trust/index.html`);

    // Verify every local href/src resolves to an existing non-empty file and valid fragment target
    const origin = 'https://site.invalid';
    for (const [, ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const url = new URL(ref, new URL(page.path, origin + '/'));
      if (url.origin !== origin) continue;
      const raw = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
      const rel = raw.endsWith('/') ? raw + 'index.html' : raw;
      const st = await Deno.stat(rel);
      assert(st.isFile && st.size > 0, `${page.path} references missing local asset ${rel}`);
      if (url.hash) {
        const frag = decodeURIComponent(url.hash.slice(1));
        const targetIds = await idsFor(rel);
        assert(targetIds.includes(frag), `${page.path} links missing fragment #${frag} in ${rel}`);
      }
    }

    // Content completeness & strict public-only confidentiality gate on <main>
    for (const term of page.requiredTerms) {
      assert(html.includes(term), `${page.path} missing required specification term: ${term}`);
    }
    assert(!html.includes('\u2014'), `${page.path} must contain zero U+2014 em-dashes`);
    const mainBody = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? '';
    assert(mainBody.length > 1000, `${page.path} must contain substantive <main> specification content`);
    const leak = hasPublicSpecLeakage(mainBody);
    assert(leak === null, `${page.path} <main> failed public-only confidentiality check: ${leak}`);
  }

  // Negative controls on leakage helper
  assert(hasPublicSpecLeakage('contains \u2014 em dash') === 'em_dash', 'negative control rejects em-dash');
  assert(hasPublicSpecLeakage('internal propodus service') === 'propodus_reference', 'negative control rejects propodus');
  assert(hasPublicSpecLeakage('supabase schema details') === 'supabase_internal', 'negative control rejects supabase');
  assert(hasPublicSpecLeakage('https://github.com/DecapodLabs/darkmatter/issues/1') === 'private_repo_locator', 'negative control rejects private repo URL');
});

Deno.test('#235 Machine-readable JSON Schemas under /specs/schemas/ parse cleanly and enforce normative invariants', async () => {
  for (const item of SCHEMA_FILES) {
    const raw = await Deno.readTextFile(item.path);
    const leak = hasPublicSpecLeakage(raw);
    assert(leak === null, `${item.path} failed public-only confidentiality/em-dash check: ${leak}`);
    const schema = JSON.parse(raw);
    assert(schema.$schema === 'https://json-schema.org/draft/2020-12/schema', `${item.path} must declare Draft 2020-12`);
    assert(schema.$id === item.id, `${item.path} $id mismatch`);
    assert(schema.additionalProperties === false, `${item.path} must set additionalProperties: false`);
    if (item.requiresZeroReadiness) {
      assert(schema.properties?.grants_readiness?.const === false, `${item.path} must enforce grants_readiness const false`);
    }
  }
});

Deno.test('#235 Sitemap, llms.txt, and canonical hubs index /specs/ coherently', async () => {
  const [sitemap, llms, indexHtml, decapodHtml, productsHtml, trustHtml] = await Promise.all([
    Deno.readTextFile('sitemap.xml'),
    Deno.readTextFile('llms.txt'),
    Deno.readTextFile('index.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('trust/index.html'),
  ]);

  for (const page of SPEC_PAGES) {
    assert(sitemap.includes(`<loc>${page.canonical}</loc>`), `sitemap.xml missing ${page.canonical}`);
    assert(llms.includes(page.canonical), `llms.txt missing ${page.canonical}`);
  }
  for (const schema of SCHEMA_FILES) {
    assert(llms.includes(schema.id), `llms.txt missing schema link ${schema.id}`);
  }
  for (const [name, src] of [
    ['index.html', indexHtml],
    ['decapod.html', decapodHtml],
    ['products.html', productsHtml],
    ['trust/index.html', trustHtml],
  ]) {
    assert(src.includes('href="/specs/"'), `${name} should link to /specs/`);
  }
  assert(!sitemap.includes('\u2014') && !llms.includes('\u2014'), 'sitemap.xml and llms.txt must contain zero U+2014 em-dashes');
});
