// Read-only verification of Propodus Cloud web artifact digests and provenance.
const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('publication_provenance_failed: ' + msg);
};

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.test('Published Cloud web bundle matches cloud-app-manifest.json digests and provenance', async () => {
  const manifestRaw = await Deno.readTextFile('cloud-app-manifest.json');
  const manifest = JSON.parse(manifestRaw);

  assert(manifest.version === 1, 'manifest version === 1');
  assert(manifest.product === 'decapod-cloud-web', 'manifest product === decapod-cloud-web');
  assert(manifest.contract_version === 1, 'manifest contract_version === 1');
  assert(manifest.asset_release === '20261203-billing-live', 'manifest asset_release');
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
  assert(Object.keys(manifest.files).length === expectedPaths.length, 'exact public bundle inventory');
  for (const rel of expectedPaths) {
    const expectedHash = manifest.files[rel];
    assert(typeof expectedHash === 'string' && /^[a-f0-9]{64}$/.test(expectedHash), `valid sha256 entry for ${rel}`);
    const fileBytes = await Deno.readFile(rel);
    const actualHash = await sha256Hex(fileBytes);
    assert(actualHash === expectedHash, `sha256 mismatch for ${rel}: expected ${expectedHash}, got ${actualHash}`);
  }

  for (const htmlRel of expectedPaths.filter(path => path.endsWith('.html'))) {
    const html = await Deno.readTextFile(htmlRel);
    assert(html.includes(`<meta name="decapod-asset-release" content="${manifest.asset_release}">`), `${htmlRel} asset release tag mismatch`);
  }

  for (const pricingPath of ['pricing.html', 'pricing/index.html']) {
    const html = await Deno.readTextFile(pricingPath);
    assert(!html.includes('noindex,nofollow'), `${pricingPath} must not declare noindex,nofollow when pricing is live`);
    assert(!/content="0;\s*url=\/"/i.test(html), `${pricingPath} must not redirect to / when pricing is live`);
    assert(!/UNDER WRAPS|coming soon|opening soon|\$550|\bV10\b/i.test(html), `${pricingPath} must not contain pre-launch placeholders, $550, or V10 references`);
    assert(html.includes('$50') && html.includes('$552'), `${pricingPath} must show live V9 $50/$552 commercial pricing`);
    assert(html.includes('400 MiB') && html.includes('4 GiB') && html.includes('default-OFF'), `${pricingPath} must declare per-unit capacity entitlements and default-OFF paid overages`);
    assert(html.includes('Decapod Local') && /free forever/i.test(html), `${pricingPath} must include Decapod Local Free forever option`);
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
