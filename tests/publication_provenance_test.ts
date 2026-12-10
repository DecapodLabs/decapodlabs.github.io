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
  assert(manifest.asset_release === '20261210-darkmatter-v44-superstructure', 'manifest asset_release');
  assert(typeof manifest.source_revision === 'string' && /^[a-f0-9]{40}$/.test(manifest.source_revision), 'source_revision 40-char git SHA');
  assert(manifest.source_clean === true, 'source_clean === true');
  assert(manifest.files && typeof manifest.files === 'object', 'manifest.files object present');

  const expectedPaths = [
    'shared/commercial-ui.css',
    'assets/fonts/Geist-Variable.woff2',
    'assets/fonts/GeistMono-Variable.woff2',
    'assets/fonts/OFL-LICENSE.txt',
    'cloud/index.html',
    'pricing.html',
    'pricing/index.html',
    'pricing.css',
    'pricing.js',
    'cloud-flow.js',
    'signup/index.html',
    'signup/signup.css',
    'signup/signup.js',
    'cloud/admin/index.html',
    'admin/index.html',
    'darkmatter/index.html',
    'admin/admin.css',
    'admin/admin.js',
    'admin/darkmatter-ui.css',
    'admin/darkmatter-cloud-parity.js',
    'admin/darkmatter-ui.js',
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

  for (const pricingPath of ['cloud/index.html', 'pricing.html', 'pricing/index.html']) {
    const html = await Deno.readTextFile(pricingPath);
    assert(!html.includes('noindex,nofollow'), `${pricingPath} must not declare noindex,nofollow when Decapod Cloud is live`);
    assert(!/content="0;\s*url=\/"/i.test(html), `${pricingPath} must not redirect to / when Decapod Cloud is live`);
    assert(!/UNDER WRAPS|coming soon|opening soon|\$550|\bV10\b/i.test(html), `${pricingPath} must not contain pre-launch placeholders, $550, or V10 references`);
    assert(!/type="range"|pricing-slider/i.test(html), `${pricingPath} must present calm Cloud sign-in without an upfront pricing slider wall`);
    assert(html.includes('Sign in with GitHub') && html.includes('Connect repositories') && html.includes('/darkmatter/index.html'), `${pricingPath} must expose Sign in with GitHub, Connect repositories, and Darkmatter links`);
    assert(html.includes('Decapod Local') && html.includes('decapod init'), `${pricingPath} must include the Decapod Local open-source CLI option`);
  }

  const signupHtml = await Deno.readTextFile('signup/index.html');
  assert(signupHtml.includes('repo-multi-input') && signupHtml.includes('Verify repositories'), 'signup/index.html must expose single-screen multi-repository verification');
  assert(signupHtml.includes('Organization capacity and checkout appear once verified.'), 'signup/index.html must gate capacity and checkout behind repository verification');

  for (const adminPath of ['darkmatter/index.html', 'cloud/admin/index.html', 'admin/index.html']) {
    const html = await Deno.readTextFile(adminPath);
    assert(
      html.includes('tab-btn-darkmatter') &&
        html.includes('tab-panel-darkmatter') &&
        html.includes('admin-darkmatter-mount') &&
        html.includes('admin-auth-signup-btn') &&
        html.includes('/admin/darkmatter-ui.css?v=20261210-darkmatter-v44-superstructure') &&
        html.includes('/admin/darkmatter-cloud-parity.js?v=20261210-darkmatter-v44-superstructure') &&
        html.includes('/admin/darkmatter-ui.js?v=20261210-darkmatter-v44-superstructure'),
      `${adminPath} must embed the fullscreen Darkmatter v4.4.0 observatory and versioned darkmatter-ui + parity assets`,
    );
    assert(
      html.includes('admin-open-settings-btn') &&
        html.includes('admin-settings-view') &&
        html.includes('admin-back-to-darkmatter-btn') &&
        html.includes('tab-btn-preferences') &&
        html.includes('tab-btn-repositories') &&
        html.includes('tab-btn-billing') &&
        html.includes('tab-btn-settings'),
      `${adminPath} must expose the consolidated Settings shell (Preferences, Repositories, Billing & Usage, Organization)`,
    );
    assert(
      html.includes('admin-theme-toggle-btn') && html.includes('admin-theme-toggle-label'),
      `${adminPath} must expose the Light/Dark appearance toggle`,
    );
    assert(html.includes('admin-expansion-modal') && html.includes('+ Add user') && html.includes('+ Add repository'), `${adminPath} must expose inline + Add user and + Add repository modal controls`);
    assert(html.includes('No seats') && html.includes('admin-drop-repo-btn') && html.includes('Drop repository'), `${adminPath} must expose No seats status and Drop repository controls`);
  }

  const dmUiJs = await Deno.readTextFile('admin/darkmatter-ui.js');
  assert(dmUiJs.includes("const VERSION = '4.4.0';"), 'admin/darkmatter-ui.js must ship Darkmatter v4.4.0');
  assert(dmUiJs.includes("const PRESENTATION_CONTRACT_VERSION = 'darkmatter.presentation.v1';"), 'admin/darkmatter-ui.js must export darkmatter.presentation.v1');
  assert(!dmUiJs.includes('\u2014') && !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(dmUiJs), 'admin/darkmatter-ui.js must contain zero unsafe DOM sinks, storage, or em-dashes');
  const dmParityJs = await Deno.readTextFile('admin/darkmatter-cloud-parity.js');
  assert(dmParityJs.includes("const VERSION = '4.4.0';"), 'admin/darkmatter-cloud-parity.js must ship Darkmatter v4.4.0');
  assert(dmParityJs.includes("const QUANTITATIVE_METRICS_SCHEMA_VERSION = 'darkmatter.quantitative_metrics.v1';"), 'admin/darkmatter-cloud-parity.js must export darkmatter.quantitative_metrics.v1');
  assert(!dmParityJs.includes('\u2014') && !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(dmParityJs), 'admin/darkmatter-cloud-parity.js must contain zero unsafe DOM sinks, storage, or em-dashes');
  const dmUiCss = await Deno.readTextFile('admin/darkmatter-ui.css');
  assert(!dmUiCss.includes('\u2014'), 'admin/darkmatter-ui.css must contain zero U+2014 em-dashes');

  const metricsHtml = await Deno.readTextFile('metrics/index.html');
  for (const view of ['overview', 'capacity', 'health', 'edge', 'database', 'tenant']) {
    assert(metricsHtml.includes(`data-view="${view}"`), `metrics/index.html must expose Operations Hub view: ${view}`);
  }
  const metricsJs = await Deno.readTextFile('metrics/metrics.js');
  for (const symbol of ['schedule_status', 'missed_executions', 'usage_reconciliation_freshness', 'billing_reconciliation']) {
    assert(metricsJs.includes(symbol), `metrics/metrics.js must expose Scheduled Operational Verification metric: ${symbol}`);
  }

  const signupJs = await Deno.readTextFile('signup/signup.js');
  assert(signupJs.includes('updateSignupCapacityDisplay') && signupJs.includes('signup-cap-write-vol') && signupJs.includes('totalCapSeats * 800'), 'signup/signup.js must display the 800 MiB/seat write-volume allowance consistently');
  assert(signupJs.includes('accountSnapshot.project_details'), 'signup/signup.js must support project_details[] CLI compatibility');

  const adminJs = await Deno.readTextFile('admin/admin.js');
  assert(adminJs.includes('deltaSeats * 800') && adminJs.includes('MiB write volume'), 'admin/admin.js must display the 800 MiB/seat write-volume allowance in inline expansion modals');
  assert(adminJs.includes('billing_portal_available === false') && adminJs.includes('External payment portal is not available for this organization.'), 'admin/admin.js must hide and gracefully handle unavailable external billing portal');
  for (const symbol of ['formatMeasurementAge', 'isUsageSnapshotIncomplete', 'measurement_coverage', 'reconciled_at']) {
    assert(adminJs.includes(symbol), `admin/admin.js must expose usage measurement freshness helper/field: ${symbol}`);
  }
  for (const symbol of ['normalizeCloudManifoldPayload', 'normalizeCloudManifoldPayloadPure', 'spec_citations', 'exported_contracts', 'fetchManifold', 'fetchManifoldLineage', 'repo-structural-projection']) {
    assert(adminJs.includes(symbol), `admin/admin.js must wire Darkmatter v3.1 System Manifold projection helper/endpoint: ${symbol}`);
  }

  const darkmatterJs = await Deno.readTextFile('admin/darkmatter-ui.js');
  for (const symbol of ['System Manifold', 'renderManifoldLens', 'renderManifoldAssemblyView', 'fetchManifold', 'fetchManifoldLineage']) {
    assert(darkmatterJs.includes(symbol), `admin/darkmatter-ui.js must expose Darkmatter v3.1 System Manifold symbol: ${symbol}`);
  }

  // Website #164: legacy route alias parity, referrer/no-store hygiene, and customer transition continuity (#442/#477)
  assert(
    manifest.files['cloud/index.html'] === manifest.files['pricing.html'] &&
      manifest.files['cloud/index.html'] === manifest.files['pricing/index.html'],
    'legacy /pricing.html and /pricing/ aliases must match /cloud/ byte-for-byte without redirect loops',
  );
  assert(
    manifest.files['cloud/admin/index.html'] === manifest.files['admin/index.html'],
    'legacy /admin/ alias must match /cloud/admin/ byte-for-byte without redirect loops',
  );
  for (const cloudHtml of ['cloud/index.html', 'pricing.html', 'pricing/index.html', 'signup/index.html', 'cloud/admin/index.html', 'admin/index.html']) {
    const html = await Deno.readTextFile(cloudHtml);
    assert(html.includes('<meta name="referrer" content="no-referrer">'), `${cloudHtml} must enforce no-referrer metadata`);
  }
  const cloudFlowJs = await Deno.readTextFile('cloud-flow.js');
  for (const symbol of ['classifyCustomerTransition', 'capacity_limit', 'payment_pending', 'service_maintenance', 'unknown_outcome', 'computeRetryDelayMs', 'extractRetryAfterSeconds']) {
    assert(cloudFlowJs.includes(symbol), `cloud-flow.js must expose customer transition continuity helper/state: ${symbol}`);
  }
  assert(
    signupJs.includes('classifyCustomerTransition') &&
      signupJs.includes('service_maintenance') &&
      signupJs.includes('unknown_outcome') &&
      signupJs.includes('capacity_limit') &&
      signupJs.includes('payment_pending'),
    'signup/signup.js must handle degraded, maintenance, capacity-limit, payment-pending, and unknown-outcome customer transitions',
  );
  assert(
    adminJs.includes('classifyCustomerTransition') &&
      adminJs.includes('placement_generation_stale') &&
      adminJs.includes('reconcileRequired') &&
      adminJs.includes('isNetworkDrop'),
    'admin/admin.js must handle customer transition continuity, stale placement recovery, and post-drop reconciliation',
  );
  for (const [label, src] of [['cloud-flow.js', cloudFlowJs], ['signup/signup.js', signupJs], ['admin/admin.js', adminJs]] as const) {
    assert(src.includes('no-store'), `${label} must enforce cache: no-store on control-plane requests`);
  }

  for (const removedInternalPath of [
    'docs/asset-compatibility-matrix.md',
    'docs/availability-readiness-slos.md',
    'docs/decisions/0010-admin-route-hosting.md',
    'tests/live_headers_check.ts',
    'admin/cockpit-ui.css',
    'admin/cockpit-ui.js',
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

function containsRendererSourceLocator(text: string): boolean {
  const withoutAllowedPublicRefs = text
    .replace(/https:\/\/decapodlabs\.ai\/darkmatter(?=$|[\s'"\x60/.?#])/gi, '')
    .replace(/\bdecapodlabs\/tap\/darkmatter(?=$|[\s'"\x60/.?#])/gi, '');
  return /\b[\w.-]+\\?\/darkmatter(?=$|[\s'"\x60/.?#])/i.test(withoutAllowedPublicRefs);
}

Deno.test('The Cloud renderer name is portable and source locators remain private', async () => {
  const syntheticNamespace = 'sample-private-team';
  assert(containsRendererSourceLocator([syntheticNamespace, 'darkmatter'].join('/')), 'reject repository locator');
  assert(containsRendererSourceLocator([syntheticNamespace, 'Darkmatter'].join('\\/')), 'reject escaped repository locator');
  assert(!containsRendererSourceLocator('Darkmatter'), 'allow the product label');
  assert(!containsRendererSourceLocator('https://decapodlabs.ai/darkmatter/'), 'allow first-party Darkmatter product route');
  assert(!containsRendererSourceLocator('brew install decapodlabs/tap/darkmatter && darkmatter'), 'allow public Homebrew tap install command');
  assert(!containsRendererSourceLocator('/admin/darkmatter-ui.js'), 'allow versioned browser assets');

  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  const sources = Object.keys(manifest.files).filter((name) => /\.(?:html|js|css|txt)$/.test(name));
  sources.push('tests/publication_provenance_test.ts');
  for (const source of sources) {
    assert(!containsRendererSourceLocator(await Deno.readTextFile(source)), `${source} contains a source locator`);
  }
});

Deno.test('Commercial confidentiality gate across all published website assets and living specs', async () => {
  const confidentialPatterns: [string, RegExp][] = [
    ['provider_entitlement_ratio', /\b(?:free[- ]tier[- ]equivalent|free[- ]tier\s+baseline|supabase\s+(?:resource|allocation|free[- ]tier|cap|limit|allowance|baseline)|cloudflare\s+(?:resource|allocation|free[- ]tier|cap|limit|allowance)|provider\s+(?:allowance|allocation|free[- ]tier|subsidy)|[0-9]{1,3}%\s+of\s+(?:our|the|a)?\s*(?:defined\s+)?(?:free[- ]tier|supabase|cloudflare|provider|upstream)\b)/i],
    ['economic_model_disclosure', /\b(?:gross\s+margin|contribution\s+margin|profitability\s+model|marginal\s+cost|cost_basis_status|conservative_unverified|2026_12_03_econ|fixed\s+infrastructure\s+(?:cost|expenditure)|break[- ]even\s+(?:unit|threshold|cohort)|unit\s+economics)\b/i],
    ['internal_capacity_policy', /\b(?:scaling\s+headroom|pooled\s+(?:platform\s+)?infrastructure|aggregate\s+(?:capacity|entitlement)\s+ceiling|physical\s+capacity\s+protection|reserved\s+(?:provider\s+)?headroom|20%\s+headroom|80%\s+aggregate)\b/i],
    ['unpublished_commercial_terms', /\b(?:complimentary\s+operator|internal\s+complimentary|strategic\s+(?:partner|annual\s+cap)|unpublished\s+commercial)\b/i],
    ['internal_operator_identifiers', /\b(?:pooler_host|opaque_database_name|instance_id|operator_exempt|stripe_skip)\b/i],
  ];
  const pricingForbiddenPatterns: [string, RegExp][] = [
    ['pricing_provider_reference', /\b(?:supabase|cloudflare)\b/i],
    ['pricing_implementation_jargon', /\b(?:hardware-bound|ed25519|dpop|paid units|seat units|authoritative quote|term concession|distinct-human points)\b/i],
  ];

  const targets: string[] = [];
  async function walk(dir: string) {
    for await (const entry of Deno.readDir(dir)) {
      if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'evidence' || entry.name === 'metrics' || entry.name === 'tests') {
        continue;
      }
      const rel = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory) {
        if (rel === '.decapod') {
          await walk('.decapod/managed/specs');
        } else {
          await walk(rel);
        }
      } else if (entry.isFile && (/\.(?:html|js|css|md)$/.test(entry.name) || rel === 'llms.txt')) {
        targets.push(rel);
      }
    }
  }
  await walk('.');
  assert(targets.length >= 20, `expected >= 20 website/spec files to audit, found ${targets.length}`);

  const violations: string[] = [];
  for (const rel of targets.sort()) {
    const text = await Deno.readTextFile(rel);
    for (const [label, rx] of confidentialPatterns) {
      if (rx.test(text)) violations.push(`${rel}:${label}`);
    }
    if (containsRendererSourceLocator(text)) {
      violations.push(`${rel}:renderer_source_locator`);
    }
    if (rel === 'cloud/index.html' || rel === 'pricing.html' || rel === 'pricing/index.html') {
      for (const [label, rx] of pricingForbiddenPatterns) {
        if (rx.test(text)) violations.push(`${rel}:${label}`);
      }
    }
  }
  assert(violations.length === 0, `commercial confidentiality violation(s): ${violations.join(', ')}`);
});

Deno.test('The homepage Thesis link opens four responsive founder essays in order', async () => {
  const [home, product, css] = await Promise.all(
    ['index.html', 'decapod.html', 'styles.css'].map((path) => Deno.readTextFile(path)),
  );
  const thesis = product.match(/<section\b[^>]*\bid="thesis"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(thesis, 'product has a Thesis section');
  const cards = [...(thesis ?? '').matchAll(/<article\b[^>]*class="research-card"[^>]*>[\s\S]*?<\/article>/g)];
  const links = cards.map(([card]) => card.match(/href="(\/(?:trwa|tbop|tecr|teea)\.html)"/)?.[1]);
  assert(cards.length === 4 && (thesis ?? '').match(/<article\b/g)?.length === 4, 'Thesis has exactly four unspanned cards');
  assert(links.join(',') === '/trwa.html,/tbop.html,/tecr.html,/teea.html', 'Engineering Attention is the fourth essay');
  assert(/\.research-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(css), 'two desktop columns');
  assert(/@media\s*\(max-width:\s*640px\)\s*\{[^}]*\.research-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(css), 'single column on narrow screens');
  assert(/window\.location\.hash === "#thesis"\) window\.location\.replace\("\/decapod\.html#thesis"\)/.test(home), 'legacy homepage fragment reaches the product section');
  assert(product.includes('id="accountable-agentic-execution"'), 'the peer research paper remains available');
});

Deno.test('Decapod page explains cross-task evolving context with verified CLI/RPC boundaries (#132)', async () => {
  const [product, css, llms] = await Promise.all(
    ['decapod.html', 'styles.css', 'llms.txt'].map((path) => Deno.readTextFile(path)),
  );
  const section = product.match(/<section\b[^>]*\bid="evolving-context"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert(section, 'decapod.html has an #evolving-context section');
  assert(product.includes('href="#evolving-context"'), 'decapod.html jump nav links to #evolving-context');

  // Verified Decapod v0.183.0 CLI/RPC commands and 3-agent supersession walkthrough
  for (const snippet of [
    'decapod data knowledge add',
    '--on-conflict supersede --supersedes K_RETRY_CEILING_V1',
    'decapod data knowledge search --query "retry"',
    'decapod data knowledge show --id K_RETRY_CEILING_V1',
    'decapod infer orientation',
    'decapod observe context-provenance --format json',
    'decapod decide',
    'decapod obligation',
    'decapod validate',
    'Agent A',
    'Agent B',
    'Agent C',
    'docs/datastore-v2/logical_contract_v1.json',
    'sha256:a4dbe4678866d38259cf6878369d7f13888ad65f44c83103324f891f8919b26a',
    'dactyl-db v0.26.0',
  ]) {
    assert(section!.includes(snippet), `#evolving-context must include verified snippet: ${snippet}`);
  }

  // Honest qualification badges and four visitor comprehension boundaries
  for (const marker of [
    'is-local-verified">local verified',
    'is-not-demonstrated">not demonstrated',
    'is-planned">planned',
    'What is shared across tasks',
    'What stays strictly isolated',
    'What happens on contradiction',
    'Why a graph relationship is not proof',
    'Sole agent entrypoint:',
  ]) {
    assert(section!.includes(marker), `#evolving-context must include boundary marker: ${marker}`);
  }

  // Negative controls: no false hosted-verified claim, no raw SQL usage recipe, no private endpoint leakage
  assert(!/hosted verified/i.test(section!), '#evolving-context must not falsely assert hosted verified Cloud context parity');
  assert(!/\bsqlite3\s+|SELECT\s+\*\s+FROM\b/i.test(section!), '#evolving-context must not publish raw SQLite/SQL usage recipes');
  assert(!/\bpropodus\b/i.test(section!), '#evolving-context must keep private hosted implementation names out of public copy');

  // Responsive layout rules and llms.txt index
  assert(/\.context-flow-diagram\s*\{/.test(css) && /\.context-qa-grid\s*\{/.test(css), 'styles.css defines evolving context layout rules');
  assert(/@media\s*\(max-width:\s*820px\)[\s\S]*\.context-flow-diagram\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(css), 'evolving context flow stacks cleanly on mobile');
  assert(llms.includes('https://decapodlabs.ai/decapod.html#evolving-context'), 'llms.txt indexes #evolving-context');
});
