// Read-only publication provenance test verifying signed Propodus Cloud web artifacts.
const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('publication_provenance_failed: ' + msg);
};

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.test('Published Cloud web bundle matches signed cloud-app-manifest.json digests and provenance', async () => {
  const manifestRaw = await Deno.readTextFile('cloud-app-manifest.json');
  const manifest = JSON.parse(manifestRaw);

  assert(manifest.version === 1, 'manifest version === 1');
  assert(manifest.product === 'decapod-cloud-web', 'manifest product === decapod-cloud-web');
  assert(manifest.contract_version === 1, 'manifest contract_version === 1');
  assert(typeof manifest.asset_release === 'string' && manifest.asset_release === '20261128-cloud-team', 'manifest asset_release');
  assert(typeof manifest.source_revision === 'string' && /^[a-f0-9]{40}$/.test(manifest.source_revision), 'source_revision 40-char git SHA');
  assert(manifest.source_clean === true, 'source_clean === true');
  assert(manifest.files && typeof manifest.files === 'object', 'manifest.files object present');

  const expectedPaths = [
    'shared/commercial-ui.css',
    'assets/fonts/Geist-Variable.woff2',
    'assets/fonts/GeistMono-Variable.woff2',
    'assets/fonts/OFL-LICENSE.txt',
    'pricing.html',
    'pricing/index.html',
    'pricing.css',
    'pricing.js',
    'cloud-flow.js',
    'signup/index.html',
    'signup/signup.css',
    'signup/signup.js',
    'admin/index.html',
    'admin/admin.css',
    'admin/admin.js',
    'metrics/index.html',
    'metrics/metrics.css',
    'metrics/metrics.js',
    '404.html',
  ];
  for (const rel of expectedPaths) {
    const expectedHash = manifest.files[rel];
    assert(typeof expectedHash === 'string' && /^[a-f0-9]{64}$/.test(expectedHash), `valid sha256 entry for ${rel}`);
    const fileBytes = await Deno.readFile(rel);
    const actualHash = await sha256Hex(fileBytes);
    assert(actualHash === expectedHash, `sha256 mismatch for ${rel}: expected ${expectedHash}, got ${actualHash}`);
  }

  for (const htmlRel of ['pricing.html', 'pricing/index.html', 'signup/index.html', 'admin/index.html', 'metrics/index.html', '404.html']) {
    const html = await Deno.readTextFile(htmlRel);
    assert(html.includes(`<meta name="decapod-asset-release" content="${manifest.asset_release}">`), `${htmlRel} asset release tag mismatch`);
  }

  for (const pricingPath of ['pricing.html', 'pricing/index.html']) {
    const html = await Deno.readTextFile(pricingPath);
    assert(html.includes('noindex,nofollow'), `${pricingPath} must declare noindex,nofollow while pricing is hidden`);
    assert(/content="0;\s*url=\/"/i.test(html), `${pricingPath} must redirect to / while pricing is hidden`);
    assert(!/\$50|\$552|checkout\.stripe\.com|type="range"|pricing-slider|UNDER WRAPS|coming soon|opening soon|\$550/i.test(html), `${pricingPath} must not expose commercial pricing, checkout, or pricing sliders while hidden`);
    assert(html.includes('Decapod Local') && /free forever/i.test(html), `${pricingPath} must preserve Decapod Local Free forever guidance`);
  }

  for (const removedInternalPath of [
    'docs/asset-compatibility-matrix.md',
    'docs/availability-readiness-slos.md',
    'docs/decisions/0010-admin-route-hosting.md',
    'tests/live_headers_check.ts',
  ]) {
    let exists = true;
    try {
      await Deno.lstat(removedInternalPath);
    } catch {
      exists = false;
    }
    assert(!exists, `internal operational artifact must stay removed from public repo: ${removedInternalPath}`);
  }
});

Deno.test('Zero em-dashes across all published website HTML, JS, CSS, and llms.txt assets', async () => {
  const emDashPattern = /—|&mdash;|&#8212;|&#x2014;|\\u2014/i;
  const targets: string[] = [];
  async function walk(dir: string) {
    for await (const entry of Deno.readDir(dir)) {
      if (entry.name === '.git' || entry.name === '.decapod' || entry.name === 'node_modules' || entry.name === 'evidence') {
        continue;
      }
      const rel = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory) {
        await walk(rel);
      } else if (entry.isFile && (/\.(?:html|js|css)$/.test(entry.name) || rel === 'llms.txt')) {
        targets.push(rel);
      }
    }
  }
  await walk('.');
  assert(targets.length >= 15, `expected >= 15 website assets to scan, found ${targets.length}`);
  const hits: string[] = [];
  for (const rel of targets.sort()) {
    const text = await Deno.readTextFile(rel);
    if (emDashPattern.test(text)) {
      hits.push(rel);
    }
  }
  assert(hits.length === 0, `em-dash found in website assets: ${hits.join(', ')}`);
});
