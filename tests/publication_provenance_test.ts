// Read-only verification of Cloud web artifact digests and provenance.
const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('publication_provenance_failed: ' + msg);
};

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.test('Published Cloud web bundle requires a clean Git source', async () => {
  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  assert(manifest.source_clean === true, 'source_clean === true');
});

Deno.test('Published Cloud web bundle matches cloud-app-manifest.json digests and routes', async () => {
  const manifestRaw = await Deno.readTextFile('cloud-app-manifest.json');
  const manifest = JSON.parse(manifestRaw);

  assert(manifest.version === 1, 'manifest version === 1');
  assert(manifest.product === 'decapod-cloud-web', 'manifest product === decapod-cloud-web');
  assert(manifest.contract_version === 1, 'manifest contract_version === 1');
  const hasSettingsAlias = manifest.asset_release === '20270101-abaxi-studio-portal-2';
  const isStudio = manifest.asset_release === '20261231-abaxi-studio-portal-1' || hasSettingsAlias;
  assert(isStudio ? manifest.publication_profile === 'abaxi-identity'
    : manifest.asset_release === '20261225-darkmatter-153-pricing-polish' && manifest.publication_profile === undefined,
    'expected the reviewed 106-file account bundle for this release');
  assert(!Object.keys(manifest.files).some(path => path.startsWith('marketplace/')), 'the site owns Marketplace');
  const accountPath = isStudio ? '/admin/' : '/darkmatter/';
  const accountCanonical = '<link rel="canonical" href="https://decapodlabs.ai' + accountPath + '">';
  assert(typeof manifest.source_revision === 'string' && /^[a-f0-9]{40}$/.test(manifest.source_revision), 'source_revision 40-char git SHA');
  assert(manifest.files && typeof manifest.files === 'object', 'manifest.files object present');

  const sharedRoot = 'darkmatter/morphogenesis/';
  const sharedManifestName = 'darkmatter-superstructure-manifest.json';
  const superManifest = JSON.parse(await Deno.readTextFile(sharedRoot + sharedManifestName));
  assert(/^[a-f0-9]{40}$/.test(superManifest.source_commit), 'exact shared source commit');
  const scopedRoot = `${sharedRoot}${superManifest.source_commit}/`;

  const expectedPaths = [
    'shared/pricing-catalog.js',
    'cloud-flow.js',
    'shared/legacy-handoff.js',
    'shared/commercial-ui.css',
    'assets/fonts/Geist-Variable.woff2',
    'assets/fonts/GeistMono-Variable.woff2',
    'assets/fonts/OFL-LICENSE.txt',
    'assets/logo-b.png',
    'assets/icons/darkmatter-mark.webp',
    'cloud/index.html',
    'pricing.html',
    'pricing/index.html',
    'pricing.css',
    'pricing.js',
    'signup/index.html',
    'signup/signup.css',
    'signup/signup.js',
    'cloud/admin/index.html',
    'admin/index.html',
    'darkmatter/index.html',
    'darkmatter/preview/decapodlabs-darkmatter.json',
    'darkmatter/preview/decapodlabs-decapod.json',
    'darkmatter/preview/decapodlabs-memoria.json',
    'darkmatter/preview/decapodlabs-pincher.json',
    'darkmatter/preview/decapodlabs-amnion.json',
    'darkmatter/preview/decapodlabs-dactyl.json',
    'darkmatter/preview/decapodlabs-site.json',
    'darkmatter/preview/decapodlabs-homebrew-tap.json',
    'darkmatter/preview/decapodlabs-accountable-agentic-execution.json',
    'darkmatter/preview/decapodlabs-decapod-v0.201.2.json',
    'darkmatter/preview/decapodlabs-dactyl-v0.29.0.json',
    'darkmatter/preview/decapodlabs-constellation.json',
    'darkmatter/preview/ratelimit-v0.3.1.json',
    'darkmatter/preview/zap-v1.28.0.json',
    'darkmatter/preview/fx-v1.24.0.json',
    'darkmatter/preview/httprouter-v1.3.0.json',
    'darkmatter/preview/express-4.21.2.json',
    'darkmatter/preview/raft-v1.7.1.json',
    'darkmatter/preview/hcl-v2.25.0.json',
    'darkmatter/preview/terraform-v1.17.3.json',
    'darkmatter/preview/fastapi-0.115.6.json',
    'darkmatter/preview/axum-v0.7.9.json',
    'darkmatter/preview/redis-7.4.2.json',
    'darkmatter/preview/prometheus-v3.1.0.json',
    'darkmatter/preview/go-1.23.4.json',
    'darkmatter/preview/kubernetes-v1.32.0.json',
    'darkmatter/preview/apimachinery-v0.32.0.json',
    'darkmatter/preview/client-go-v0.32.0.json',
    'admin/admin.css',
    'admin/admin.js',
    'admin/darkmatter-ui.css',
    'admin/darkmatter-cloud-parity.js',
    'admin/darkmatter-ui.js',
    'admin/darkmatter-superstructure-adapter.js',
    'admin/darkmatter-repository.js',
    'admin/darkmatter-git-evidence.js',
    'darkmatter/morphogenesis/darkmatter-superstructure-manifest.json',
    'darkmatter/morphogenesis/topology_layout.js',
    'darkmatter/morphogenesis/spatial_query.js',
    'darkmatter/morphogenesis/reasoning_algebra.js',
    'darkmatter/morphogenesis/reasoning_program.js',
    'darkmatter/morphogenesis/design_space.js',
    'darkmatter/morphogenesis/split_comparator.js',
    'darkmatter/morphogenesis/morphogenesis.js',
    'darkmatter/morphogenesis/webgl2_engine.js',
    'darkmatter/morphogenesis/superstructure_controller.js',
    'darkmatter/morphogenesis/preview_adapter.js',
    'darkmatter/morphogenesis/superstructure.css',
    'darkmatter/morphogenesis/workspace_substrate.js',
    'darkmatter/morphogenesis/workspace_mesh3d.js',
    'darkmatter/morphogenesis/workspace_planar.js',
    'darkmatter/morphogenesis/workspace_amnion.js',
    'darkmatter/morphogenesis/workstation_perf.js',
    'darkmatter/morphogenesis/workstation_shell.js',
    'darkmatter/morphogenesis/workstation_commands.js',
    'darkmatter/morphogenesis/terminal_surface.js',
    'darkmatter/morphogenesis/browser_surface.js',
    'darkmatter/morphogenesis/workspace_shell.js',
    'darkmatter/morphogenesis/workspace.css',
    'metrics/index.html',
    'metrics/metrics.css',
    'metrics/metrics.js',
    '404.html',
  ];
  const sharedPaths = expectedPaths.filter(path => path.startsWith(sharedRoot));
  for (const path of sharedPaths) {
    const scopedPath = scopedRoot + path.slice(sharedRoot.length);
    assert(manifest.files[scopedPath] === manifest.files[path], `canonical digest shared across both served paths for ${path}`);
    expectedPaths.push(scopedPath);
  }
  const adapter = await Deno.readTextFile('admin/darkmatter-superstructure-adapter.js');
  const viewer = await Deno.readTextFile('admin/darkmatter-repository.js');
  assert(adapter.includes(`from './darkmatter-repository.js?v=${manifest.asset_release}'`), 'repository viewer release key');
  assert(viewer.includes(`from './darkmatter-git-evidence.js?v=${manifest.asset_release}'`), 'evidence reader release key');
  assert(expectedPaths.length === 106 && Object.keys(manifest.files).length === expectedPaths.length, 'exact 106-file public bundle inventory');
  for (const rel of expectedPaths) {
    const expectedHash = manifest.files[rel];
    assert(typeof expectedHash === 'string' && /^[a-f0-9]{64}$/.test(expectedHash), `valid sha256 entry for ${rel}`);
    const fileBytes = await Deno.readFile(rel);
    const actualHash = await sha256Hex(fileBytes);
    assert(actualHash === expectedHash, `sha256 mismatch for ${rel}: expected ${expectedHash}, got ${actualHash}`);
  }

  // Verify shared Darkmatter v5.0.0 Superstructure and Spatial Workspace sub-manifest digests & contract
  assert(superManifest.schema_version === 'darkmatter.shared_frontend.manifest.v1', 'superstructure manifest schema_version');
  assert(superManifest.darkmatter_version === '5.0.0', 'superstructure manifest darkmatter_version === 5.0.0');
  assert(superManifest.engine_contract?.engine_id === 'darkmatter.superstructure.webgl2.pbr.v1', 'superstructure engine_id');
  assert(superManifest.engine_contract?.renderer_family === 'cook_torrance_ggx_pbr_superstructure', 'superstructure renderer_family');
  for (const cap of [
    'design_space_pareto_prism',
    'structural_sensitivity_lens',
    'counterfactual_sandbox',
    'analytical_program_dag',
    'dual_scissor_split_comparator',
  ]) {
    assert(Array.isArray(superManifest.engine_contract?.capabilities) && superManifest.engine_contract.capabilities.includes(cap), `superstructure capability missing: ${cap}`);
  }
  for (const name of superManifest.allowlist) {
    const rel = `darkmatter/morphogenesis/${name}`;
    const bytes = await Deno.readFile(rel);
    const actualHash = await sha256Hex(bytes);
    assert(actualHash === superManifest.files[name].sha256, `superstructure sub-manifest sha256 mismatch for ${rel}`);
    assert(bytes.length === superManifest.files[name].bytes, `superstructure sub-manifest byte length mismatch for ${rel}`);
  }

  for (const htmlRel of expectedPaths.filter(path => path.endsWith('.html'))) {
    const html = await Deno.readTextFile(htmlRel);
    assert(html.includes(`<meta name="decapod-asset-release" content="${manifest.asset_release}">`), `${htmlRel} asset release tag mismatch`);
    assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), `${htmlRel} must contain zero inline <script> tags`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert(new Set(ids).size === ids.length, `${htmlRel} must contain zero duplicate element IDs`);
  }

  // Legacy /cloud/ and /signup/ routes perform parameter-preserving account handoff
  for (const legacyPath of ['cloud/index.html', 'signup/index.html']) {
    const html = await Deno.readTextFile(legacyPath);
    assert(html.includes('<meta name="robots" content="noindex,nofollow">'), `${legacyPath} must declare noindex,nofollow as legacy handoff route`);
    if (hasSettingsAlias) assert(!html.includes('darkmatter-public-preview'), 'protected account pages must not request a public demo');
    assert(html.includes(accountCanonical), `${legacyPath} must use the correct account origin and path`);
    assert(!/<meta[^>]+http-equiv=["']refresh["']/i.test(html), `${legacyPath} must not use meta-refresh redirect (must preserve query/hash via legacy-handoff.js)`);
    assert(html.includes(`/shared/legacy-handoff.js?v=${manifest.asset_release}`), `${legacyPath} must load versioned shared/legacy-handoff.js`);
    assert(html.includes('data-decapod-legacy-handoff="true"'), `${legacyPath} must declare data-decapod-legacy-handoff="true"`);
    assert(html.includes(isStudio ? 'href="https://abaxistudio.com/#settings" rel="noreferrer"' : 'href="/darkmatter/index.html"'), `${legacyPath} must expose an accessible fallback`);
    assert(html.includes('/trust/index.html') && html.includes('Trust &amp; Privacy'), `${legacyPath} must preserve /trust/index.html link`);
    assert(!/UNDER WRAPS|coming soon|opening soon|\$550|\bV10\b/i.test(html), `${legacyPath} must not contain pre-launch placeholders, $550, or V10 references`);
  }

  // Canonical /pricing/ public purchasing estimator + noindex /pricing.html alias
  const pricingDirHtml = await Deno.readTextFile('pricing/index.html');
  const pricingAliasHtml = await Deno.readTextFile('pricing.html');
  assert(!pricingDirHtml.includes('noindex,nofollow'), 'pricing/index.html must be indexable');
  assert(pricingDirHtml.includes('<link rel="canonical" href="https://decapodlabs.ai/pricing/">'), 'pricing/index.html must declare canonical /pricing/');
  assert(pricingAliasHtml.includes('<meta name="robots" content="noindex,nofollow">'), 'pricing.html must declare noindex,nofollow alias');
  assert(pricingAliasHtml.includes('<link rel="canonical" href="https://decapodlabs.ai/pricing/">'), 'pricing.html must point canonical to /pricing/');
  for (const [label, html] of [['pricing/index.html', pricingDirHtml], ['pricing.html', pricingAliasHtml]] as const) {
    assert(html.includes('id="dm-estimator-app"') && html.includes('id="est-checkout-cta"'), `${label} must render the public purchasing estimator`);
    assert(html.includes('/trust/index.html') && html.includes('Trust &amp; Privacy'), `${label} must preserve /trust/index.html link`);
    assert(!/UNDER WRAPS|coming soon|opening soon|\$550|\bV10\b/i.test(html), `${label} must not contain pre-launch placeholders, $550, or V10 references`);
  }

  const legacyHandoffJs = await Deno.readTextFile('shared/legacy-handoff.js');
  for (const symbol of ['DecapodLegacyHandoff', 'buildDarkmatterHandoffTarget', 'executeLegacyHandoff', 'HOSTILE_FRAGMENT_KEYS', 'access_token', 'refresh_token', 'provider_token', 'invitation_secret']) {
    assert(legacyHandoffJs.includes(symbol), `shared/legacy-handoff.js must expose symbol: ${symbol}`);
  }
  assert(!legacyHandoffJs.includes('\u2014') && !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(legacyHandoffJs), 'shared/legacy-handoff.js must contain zero unsafe DOM sinks, storage, or em-dashes');

  const dmIndexHtml = await Deno.readTextFile('darkmatter/index.html');
  assert(dmIndexHtml.includes('id="dm-preview-access-popover" popover'), 'account sign-in retains a dismissible popover');
  assert(!/<iframe\b/i.test(dmIndexHtml), 'the account handoff does not embed third-party media');
  assert(dmIndexHtml.includes(`admin.js?v=${manifest.asset_release}&amp;preview=film-dock`), 'versioned account host');
  if (isStudio) {
    assert(dmIndexHtml.includes('<meta name="robots" content="noindex,nofollow">') &&
      dmIndexHtml.includes('<link rel="canonical" href="https://abaxistudio.com/">') &&
      dmIndexHtml.includes('href="https://abaxistudio.com/" rel="noreferrer">Open ABAXI Studio</a>') &&
      !dmIndexHtml.includes('dm-preview-film-popover') && !dmIndexHtml.includes('darkmatter-v5.0.0-whole-system.webp'),
      'the retired route only supports compatibility and points visitors to ABAXI Studio');
    const host = await Deno.readTextFile('admin/admin.js');
    assert(host.includes('studioLaunchTarget(location, root.history && root.history.state)') && host.includes('location.replace(launchTarget)'),
      'the mounted host applies the launch target before opening the account UI');
    const runtime: Record<string, unknown> = { URL, URLSearchParams, TextEncoder, crypto, setTimeout, clearTimeout };
    for (const source of [await Deno.readTextFile('cloud-flow.js'), host]) {
      new Function('globalThis', 'window', 'self', source)(runtime, runtime, runtime);
    }
    const { studioLaunchTarget } = runtime.DecapodAdminApp as { studioLaunchTarget: (url: URL, history?: unknown) => string | null };
    const root = 'https://abaxistudio.com/';
    const entries = ['/darkmatter', '/admin'];
    if (hasSettingsAlias) entries.push('/cloud/admin');
    for (const entry of entries) {
      for (const ending of ['', '/', '/index.html']) {
        const url = new URL(entry + ending, 'https://decapodlabs.ai');
        const fresh = entry === '/darkmatter' ? root : root + '#settings';
        assert(studioLaunchTarget(url) === fresh, 'fixed product or settings destination for ' + url.pathname);
        for (const state of [null, {}, { abaxiAccount: false }, { abaxiAccount: 'true' }]) {
          assert(studioLaunchTarget(url, state) === fresh, 'unrelated history must preserve plain entry behavior');
        }
        assert(studioLaunchTarget(url, { abaxiAccount: true }) === (url.pathname === '/admin/' ? null : fresh),
          'only the scrubbed first-party account history entry can retain its active workflow on reload');
        for (const suffix of ['?intent=onboard', '?code=sample', '#feature=team-sharing', '#invite=sample', '?org=sample',
          '?checkout=canceled', '?checkout=returned', '#invitation_secret=fixture', '?purchase_contract=v1']) {
          assert(studioLaunchTarget(new URL(url.href + suffix)) === null, 'stateful links must stay on the account origin');
        }
      }
    }
  } else {
    assert(!dmIndexHtml.includes('noindex,nofollow'), 'darkmatter/index.html must be indexable (no noindex,nofollow)');
    assert(dmIndexHtml.includes('<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">'), 'darkmatter/index.html must declare canonical URL https://decapodlabs.ai/darkmatter/');
    assert(dmIndexHtml.includes('id="dm-preview-film-popover" popover') && dmIndexHtml.includes('popovertarget="dm-preview-film-popover"'), 'public preview has a keyboard-accessible film popover with dismiss control');
    for (const socialMeta of [
      '<meta property="og:type" content="website">',
      '<meta property="og:site_name" content="Decapod Labs">',
      '<meta property="og:url" content="https://decapodlabs.ai/darkmatter/">',
      '<meta property="og:image" content="https://decapodlabs.ai/assets/darkmatter-v5.0.0-whole-system.webp">',
      '<meta name="twitter:card" content="summary_large_image">',
      '<meta name="twitter:image" content="https://decapodlabs.ai/assets/darkmatter-v5.0.0-whole-system.webp">',
    ]) {
      const idx = dmIndexHtml.indexOf(socialMeta);
      const canonicalIdx = dmIndexHtml.indexOf('<link rel="canonical" href="https://decapodlabs.ai/darkmatter/">');
      assert(idx !== -1 && idx < canonicalIdx, `darkmatter/index.html must include ${socialMeta} before canonical link`);
    }

  }

  for (const legacyAdminPath of ['cloud/admin/index.html', 'admin/index.html']) {
    const html = await Deno.readTextFile(legacyAdminPath);
    assert(html.includes('<meta name="robots" content="noindex,nofollow">'), `${legacyAdminPath} must declare noindex,nofollow`);
    if (hasSettingsAlias) assert(!html.includes('darkmatter-public-preview'), 'protected account pages must not request a public demo');
    assert(html.includes(accountCanonical), `${legacyAdminPath} must use the correct account origin and path`);
  }

  for (const appPath of ['darkmatter/index.html', 'cloud/admin/index.html', 'admin/index.html']) {
    const html = await Deno.readTextFile(appPath);
    assert(
      html.includes('id="dm-stage-host"') &&
        html.includes('id="admin-darkmatter-mount"') &&
        html.includes('id="admin-auth-gate" hidden') &&
        html.includes('id="dm-onboarding-drawer" hidden') &&
        html.includes('tab-btn-darkmatter') &&
        html.includes('tab-panel-darkmatter') &&
        html.includes(`/${scopedRoot}superstructure.css?v=${manifest.asset_release}`) &&
        html.includes(`/${scopedRoot}workspace.css?v=${manifest.asset_release}`) &&
        html.includes(`<meta name="darkmatter-shared-source" content="${superManifest.source_commit}">`) &&
        html.includes(`/admin/darkmatter-ui.css?v=${manifest.asset_release}`) &&
        html.includes(`/admin/darkmatter-cloud-parity.js?v=${manifest.asset_release}`) &&
        html.includes(`/admin/darkmatter-ui.js?v=${manifest.asset_release}`) &&
        html.includes(`/admin/darkmatter-superstructure-adapter.js?v=${manifest.asset_release}`),
      `${appPath} must mount persistent #dm-stage-host, hidden #admin-auth-gate, and versioned Darkmatter v5.0.0 Superstructure and Spatial Workspace assets`,
    );
    assert(
      html.includes('admin-open-settings-btn') &&
        html.includes('admin-settings-drawer') &&
        html.includes('admin-settings-view') &&
        html.includes('admin-back-to-darkmatter-btn') &&
        html.includes('tab-btn-preferences') &&
        html.includes('tab-btn-control-plane') &&
        html.includes('drawer-control-plane') &&
        html.includes('control-plane-domains-list') &&
        html.includes('control-plane-audit-list') &&
        html.includes('tab-btn-repositories') &&
        html.includes('tab-btn-billing') &&
        html.includes('tab-btn-settings'),
      `${appPath} must expose the consolidated role-aware Settings slide-over drawer and Control Plane panel`,
    );
    assert(
      html.includes('admin-theme-toggle-btn') && html.includes('admin-theme-toggle-label'),
      `${appPath} must expose the Light/Dark appearance toggle`,
    );
    assert(html.includes('admin-expansion-modal') && html.includes('+ Add user') && html.includes('+ Add repository'), `${appPath} must expose inline + Add user and + Add repository modal controls`);
    assert(html.includes('No seats') && html.includes('admin-drop-repo-btn') && html.includes('Drop repository'), `${appPath} must expose No seats status and Drop repository controls`);
    assert(html.includes('/trust/index.html') && /Trust (?:&amp; Privacy|and privacy)/.test(html), `${appPath} must preserve the accessible Trust link`);
  }

  // Darkmatter v5.0.0 single-source WebGL2 Cook-Torrance GGX PBR Superstructure contract checks
  const webglEngineJs = await Deno.readTextFile('darkmatter/morphogenesis/webgl2_engine.js');
  assert(webglEngineJs.includes('darkmatter.superstructure.webgl2.pbr.v1'), 'darkmatter/morphogenesis/webgl2_engine.js must export darkmatter.superstructure.webgl2.pbr.v1');
  assert(webglEngineJs.includes('cook_torrance_ggx_pbr_superstructure'), 'darkmatter/morphogenesis/webgl2_engine.js must export cook_torrance_ggx_pbr_superstructure');
  const mesh3dJs = await Deno.readTextFile('darkmatter/morphogenesis/workspace_mesh3d.js');
  assert(mesh3dJs.includes('webgl2_unavailable') && mesh3dJs.includes('fallbackReason'), 'darkmatter/morphogenesis/workspace_mesh3d.js must expose #631 WebGL2 accessible fallback diagnostics');
  const shellJs = await Deno.readTextFile('darkmatter/morphogenesis/workspace_shell.js');
  assert(shellJs.includes('submitDecapodTodoFromAmnion'), 'darkmatter/morphogenesis/workspace_shell.js must carry updated Amnion/Cloud todo handoff bindings');
  assert(shellJs.includes('drawer-control-plane') && shellJs.includes('loadControlPlaneManifest'), 'darkmatter/morphogenesis/workspace_shell.js must expose the role-aware #drawer-control-plane surface');
  const substrateJs = await Deno.readTextFile('darkmatter/morphogenesis/workspace_substrate.js');
  assert(substrateJs.includes('exactDependencyGraph'), 'darkmatter/morphogenesis/workspace_substrate.js must enforce exact-revision dependency graph parity');
  assert(dmIndexHtml.includes('id="admin-renewal-inventory"'), 'darkmatter/index.html must expose #634 upcoming renewals inventory section');

  const dmUiJs = await Deno.readTextFile('admin/darkmatter-ui.js');
  assert(dmUiJs.includes('5.0.0'), 'admin/darkmatter-ui.js must ship Darkmatter v5.0.0');
  assert(dmUiJs.includes('darkmatter.presentation.v1'), 'admin/darkmatter-ui.js must export darkmatter.presentation.v1');
  assert(dmUiJs.includes('darkmatter.superstructure.webgl2.pbr.v1') && dmUiJs.includes('cook_torrance_ggx_pbr_superstructure'), 'admin/darkmatter-ui.js must enforce the shared WebGL2 Cook-Torrance GGX PBR engine contract');
  assert(!dmUiJs.includes('\u2014') && !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(dmUiJs), 'admin/darkmatter-ui.js must contain zero unsafe DOM sinks, storage, or em-dashes');

  const dmAdapterJs = await Deno.readTextFile('admin/darkmatter-superstructure-adapter.js');
  assert(dmAdapterJs.includes("EXPECTED_SUPERSTRUCTURE_VERSION = '5.0.0'"), 'admin/darkmatter-superstructure-adapter.js must enforce Darkmatter v5.0.0');
  assert(dmAdapterJs.includes('fetchEpochIndex') && dmAdapterJs.includes('fetchEpochDetail') && dmAdapterJs.includes("error: 'source_unavailable'") && dmAdapterJs.includes('sourceFree: true'), 'admin/darkmatter-superstructure-adapter.js must host the v5.0.0 Spatial Workspace source-free with explicit source-unavailable disclosures');
  assert(superManifest.allowlist.length === 17 && superManifest.allowlist.includes('workspace_shell.js') && superManifest.allowlist.includes('workspace.css'), 'superstructure manifest must declare the 17-file v5.0.0 shared frontend');
  assert(dmAdapterJs.includes('darkmatter.superstructure.host.v1'), 'admin/darkmatter-superstructure-adapter.js must export darkmatter.superstructure.host.v1');
  assert(dmAdapterJs.includes('darkmatter.control_plane_manifest.v1') && dmAdapterJs.includes('decapod.effective-config.v1') && dmAdapterJs.includes("'org-control-plane'") && dmAdapterJs.includes("'agent-effective-config'") && dmAdapterJs.includes('containsControlPlanePlaintextSecret') && dmAdapterJs.includes('stripControlPlaneSecretFields'), 'admin/darkmatter-superstructure-adapter.js must bind role-scoped org-control-plane and agent-effective-config contracts with plaintext-secret scrubbing');
  assert(dmAdapterJs.includes('darkmatter.superstructure.webgl2.pbr.v1') && dmAdapterJs.includes('cook_torrance_ggx_pbr_superstructure'), 'admin/darkmatter-superstructure-adapter.js must enforce WebGL2 Cook-Torrance GGX PBR contract');
  assert(
    dmAdapterJs.includes("PUBLIC_PREVIEW_DECAPODLABS_MARKER = 'decapodlabs-estate'") &&
      dmAdapterJs.includes("'decapodlabs-decapod-v0.201.2'") &&
      dmAdapterJs.includes("'decapodlabs-dactyl-v0.29.0'") &&
      dmAdapterJs.includes("'decapodlabs-constellation'") &&
      dmAdapterJs.includes(manifest.files['darkmatter/preview/decapodlabs-decapod-v0.201.2.json']) &&
      dmAdapterJs.includes(manifest.files['darkmatter/preview/decapodlabs-dactyl-v0.29.0.json']) &&
      dmAdapterJs.includes(manifest.files['darkmatter/preview/decapodlabs-constellation.json']) &&
      dmAdapterJs.includes('loadFleetConstellation') &&
      dmAdapterJs.includes('fetchFleetConstellation'),
    'admin/darkmatter-superstructure-adapter.js must wire SHA-256-verified pre-cached DecapodLabs public estate and governance constellation snapshots',
  );
  const publicEstateSnapshots: [string, string][] = [
    ['darkmatter/preview/decapodlabs-darkmatter.json', 'DecapodLabs/darkmatter'],
    ['darkmatter/preview/decapodlabs-decapod.json', 'DecapodLabs/decapod'],
    ['darkmatter/preview/decapodlabs-memoria.json', 'DecapodLabs/memoria'],
    ['darkmatter/preview/decapodlabs-pincher.json', 'DecapodLabs/pincher'],
    ['darkmatter/preview/decapodlabs-amnion.json', 'DecapodLabs/amnion'],
    ['darkmatter/preview/decapodlabs-dactyl.json', 'DecapodLabs/dactyl'],
    ['darkmatter/preview/decapodlabs-site.json', 'DecapodLabs/decapodlabs.github.io'],
    ['darkmatter/preview/decapodlabs-homebrew-tap.json', 'DecapodLabs/homebrew-tap'],
    ['darkmatter/preview/decapodlabs-accountable-agentic-execution.json', 'DecapodLabs/accountable-agentic-execution'],
  ];
  for (const [rel, expectedRepo] of publicEstateSnapshots) {
    assert(dmAdapterJs.includes(manifest.files[rel]), `adapter must pin SHA-256 digest for ${rel}`);
    const parsed = JSON.parse(await Deno.readTextFile(rel));
    assert(parsed.repository === expectedRepo && /^[a-f0-9]{40}$/.test(parsed.commit || ''), `public estate snapshot metadata valid for ${rel}`);
  }
  assert(
    (hasSettingsAlias
      ? !dmIndexHtml.includes('darkmatter-public-preview')
      : dmIndexHtml.includes('<meta name="darkmatter-public-preview" content="decapodlabs-estate">')) &&
      !dmIndexHtml.includes('id="dm-preview-estate-dock"') &&
      !dmIndexHtml.includes('id="dm-preview-orientation-bar"') &&
      !dmIndexHtml.includes('id="dm-account-dock"'),
    'retain the reviewed preview selection for each account release and omit retired floating docks',
  );
  assert(!dmAdapterJs.includes('\u2014') && !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(dmAdapterJs), 'admin/darkmatter-superstructure-adapter.js must contain zero unsafe DOM sinks, storage, or em-dashes');

  const decapodPreview = JSON.parse(await Deno.readTextFile('darkmatter/preview/decapodlabs-decapod-v0.201.2.json'));
  const dactylPreview = JSON.parse(await Deno.readTextFile('darkmatter/preview/decapodlabs-dactyl-v0.29.0.json'));
  const constellationPreview = JSON.parse(await Deno.readTextFile('darkmatter/preview/decapodlabs-constellation.json'));
  assert(decapodPreview.repository === 'DecapodLabs/decapod' && decapodPreview.tag === 'v0.201.2', 'pre-cached DecapodLabs/decapod governance snapshot metadata');
  assert(dactylPreview.repository === 'DecapodLabs/dactyl' && dactylPreview.tag === 'v0.29.0', 'pre-cached DecapodLabs/dactyl governance snapshot metadata');
  assert(
    constellationPreview.schema_version === 'darkmatter.fleet_constellation.v1' &&
      constellationPreview.read_only === true &&
      constellationPreview.grants_readiness === false &&
      Array.isArray(constellationPreview.ribbons) &&
      constellationPreview.ribbons.length > 0,
    'pre-cached DecapodLabs fleet constellation metadata and ribbons',
  );

  const adminCss = await Deno.readTextFile('admin/admin.css');
  assert(
    adminCss.includes('.dm-landing:has(#dm-preview-access-popover)') &&
      adminCss.includes('has-blocking-overlay') &&
      !adminCss.includes('body.dm-has-account-dock .workspace-app .pill-top-right'),
    'admin/admin.css must preserve overlay chrome hiding rules while maintaining Local == Webapp pill geometry parity',
  );
  assert(!adminCss.includes('\u2014'), 'admin/admin.css must contain zero U+2014 em-dashes');

  const dmParityJs = await Deno.readTextFile('admin/darkmatter-cloud-parity.js');
  assert(dmParityJs.includes("const QUANTITATIVE_METRICS_SCHEMA_VERSION = 'darkmatter.quantitative_metrics.v1';"), 'admin/darkmatter-cloud-parity.js must export darkmatter.quantitative_metrics.v1');
  assert(!dmParityJs.includes('\u2014') && !/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(dmParityJs), 'admin/darkmatter-cloud-parity.js must contain zero unsafe DOM sinks, storage, or em-dashes');

  const dmUiCss = await Deno.readTextFile('admin/darkmatter-ui.css');
  assert(!dmUiCss.includes('\u2014'), 'admin/darkmatter-ui.css must contain zero U+2014 em-dashes');

  const allMorphFiles = [
    ...superManifest.allowlist,
    'workstation_perf.js',
    'workstation_shell.js',
    'workstation_commands.js',
    'terminal_surface.js',
    'browser_surface.js',
  ];
  for (const morphFile of allMorphFiles) {
    const rel = `darkmatter/morphogenesis/${morphFile}`;
    const src = await Deno.readTextFile(rel);
    assert(!src.includes('\u2014'), `${rel} must contain zero U+2014 em-dashes`);
    if (morphFile.endsWith('.js')) {
      assert(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|serviceWorker)\b/.test(src), `${rel} must contain zero unsafe DOM sinks or browser storage`);
    }
  }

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
    assert(adminJs.includes(symbol), `admin/admin.js must wire Darkmatter System Manifold projection helper/endpoint: ${symbol}`);
  }

  // Website #164 & #131: route alias parity, referrer/no-store hygiene, and customer transition continuity (#442/#477)
  assert(
    manifest.files['cloud/admin/index.html'] === manifest.files['admin/index.html'],
    'legacy /admin/ alias must match /cloud/admin/ byte-for-byte without redirect loops',
  );
  for (const cloudHtml of ['darkmatter/index.html', 'cloud/index.html', 'pricing.html', 'pricing/index.html', 'signup/index.html', 'cloud/admin/index.html', 'admin/index.html']) {
    const html = await Deno.readTextFile(cloudHtml);
    assert(html.includes('<meta name="referrer" content="no-referrer">'), `${cloudHtml} must enforce no-referrer metadata`);
  }
  const cloudFlowJs = await Deno.readTextFile('cloud-flow.js');
  for (const symbol of ['classifyCustomerTransition', 'capacity_limit', 'payment_pending', 'service_maintenance', 'unknown_outcome', 'computeRetryDelayMs', 'extractRetryAfterSeconds', 'ACTIVATION_STAGES', 'buildActivationProgression']) {
    assert(cloudFlowJs.includes(symbol), `cloud-flow.js must expose customer transition/activation helper/state: ${symbol}`);
  }
  assert(
    signupJs.includes('classifyCustomerTransition') &&
      signupJs.includes('service_maintenance') &&
      signupJs.includes('unknown_outcome') &&
      signupJs.includes('capacity_limit') &&
      signupJs.includes('payment_pending') &&
      signupJs.includes('d.intentStorage'),
    'signup/signup.js must handle degraded, maintenance, capacity-limit, payment-pending, unknown-outcome transitions and durable intent storage',
  );
  assert(
    adminJs.includes('classifyCustomerTransition') &&
      adminJs.includes('placement_generation_stale') &&
      adminJs.includes('reconcileRequired') &&
      adminJs.includes('isNetworkDrop') &&
      adminJs.includes('flow.buildActivationProgression') &&
      adminJs.includes('data-activation-stage') &&
      adminJs.includes('data-payment-confirmed') &&
      adminJs.includes('Do not start a duplicate purchase.') &&
      adminJs.includes('!(resolvedSource === "cli" && !hasExplicitPurchaseContract)'),
    'admin/admin.js must handle customer transition continuity, 7-stage post-payment activation continuity, no-duplicate-purchase protection, and purchase-first source routing',
  );
  for (const [label, src] of [['cloud-flow.js', cloudFlowJs], ['signup/signup.js', signupJs], ['admin/admin.js', adminJs]] as const) {
    assert(src.includes('no-store'), `${label} must enforce cache: no-store on control-plane requests`);
  }

  // First-party public site CTA unification (#164, #131, #205) while preserving Decapod Local #quickstart
  const indexHtml = await Deno.readTextFile('index.html');
  assert(indexHtml.includes('id="quickstart"'), 'index.html must preserve Decapod Local account-free #quickstart flow');
  assert(
    indexHtml.includes('href="https://abaxistudio.com/">Open ABAXI Studio <span aria-hidden="true">→</span></a>'),
    'index.html hero and closing CTA must link directly to https://abaxistudio.com/',
  );
  assert(!indexHtml.includes('https://decapodlabs.ai/pricing') && !indexHtml.includes('https://decapodlabs.ai/cloud/'), 'index.html must retire legacy /pricing and /cloud/ CTAs');

  for (const sitePage of ['products.html', 'decapod.html', 'clack/index.html', 'tbop.html', 'tecr.html', 'teea.html', 'trwa.html', 'trust/index.html', 'offerings.html', 'sitemap.xml', 'llms.txt']) {
    const content = await Deno.readTextFile(sitePage);
    assert(!content.includes('https://decapodlabs.ai/pricing.html') && !content.includes('https://decapodlabs.ai/cloud/'), `${sitePage} must not point to legacy /pricing.html or /cloud/`);
    assert(!content.includes('https://decapodlabs.ai/darkmatter/'), `${sitePage} links to retired product page`);
    if (sitePage === 'sitemap.xml') {
      assert(!content.includes('<loc>https://abaxistudio.com/'), 'Sitemap may only advertise this site');
    } else {
      assert(content.includes('https://abaxistudio.com/'), `${sitePage} must link to ABAXI Studio`);
    }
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

function containsRendererSourceLocator(text: string, pinnedProjection = false): boolean {
  const withoutAllowedPublicRefs = (pinnedProjection ? text
    .replace(/(?<![\w./-])(?:https:\/\/github\.com\/)?DecapodLabs\/darkmatter(?=$|[\s'"\x60/.?#])/gi, '') : text)
    .replace(/(?<![\w./-])(?:https:\/\/)?decapodlabs\.ai\/darkmatter(?=$|[\s'"\x60/.?#])/gi, '')
    .replace(/(?<![\w./-])(?:https:\/\/decapodlabs\.ai)?\/?docs\/darkmatter(?=$|[\s'"\x60/.?#])/gi, '')
    .replace(/(?<![\w./-])decapodlabs\/tap\/darkmatter(?=$|[\s'"\x60/.?#<])/gi, '')
    .replace(/(?<![\w./-])Formula\/darkmatter\.rb(?=$|[\s'"\x60/.?#<])/g, '')
    .replace(/(?<![\w./-])\/opt\/homebrew\/bin\/darkmatter(?=$|[\s'"\x60/.?#<])/g, '');
  return /\b[\w.-]+\\?\/darkmatter(?=$|[\s'"\x60/.?#<)])/i.test(withoutAllowedPublicRefs);
}

Deno.test('The Cloud renderer name is portable and source locators remain private', async () => {
  const syntheticNamespace = 'sample-private-team';
  assert(containsRendererSourceLocator([syntheticNamespace, 'darkmatter'].join('/')), 'reject repository locator');
  assert(containsRendererSourceLocator([syntheticNamespace, 'Darkmatter'].join('\\/')), 'reject escaped repository locator');
  assert(containsRendererSourceLocator(['portal', 'app', 'darkmatter'].join('/')), 'reject internal portal subpath locator');
  assert(containsRendererSourceLocator([syntheticNamespace, 'docs', 'darkmatter'].join('/')), 'reject prefixed private docs locator');
  assert(containsRendererSourceLocator(['evil-decapodlabs.ai', 'darkmatter'].join('/')), 'reject spoofed domain locator');
  assert(containsRendererSourceLocator(['evil-DecapodLabs', 'darkmatter'].join('/')), 'reject spoofed org locator');
  assert(containsRendererSourceLocator(['DecapodLabs', 'darkmatter'].join('\\/')), 'reject escaped org locator');
  assert(containsRendererSourceLocator(['evil', 'Formula', 'darkmatter.rb'].join('/')), 'reject prefixed spoofed Homebrew formula locator');
  assert(containsRendererSourceLocator(['/evil', 'opt', 'homebrew', 'bin', 'darkmatter'].join('/')), 'reject prefixed spoofed Homebrew binary path');
  assert(containsRendererSourceLocator(['evil', 'bin', 'darkmatter'].join('/')), 'reject arbitrary binary path');
  assert(containsRendererSourceLocator(`<code>${syntheticNamespace}/darkmatter</code>`), 'reject repository owner labels');
  assert(containsRendererSourceLocator(`https://github.com/${syntheticNamespace}/darkmatter/issues/1`), 'reject tracker URLs');
  assert(!containsRendererSourceLocator('Darkmatter'), 'allow the product label');
  assert(!containsRendererSourceLocator('https://decapodlabs.ai/darkmatter/'), 'allow first-party Darkmatter product route');
  assert(!containsRendererSourceLocator('decapodlabs.ai/darkmatter/'), 'allow first-party Darkmatter domain link text');
  assert(!containsRendererSourceLocator('/docs/darkmatter/'), 'allow first-party Darkmatter docs route');
  assert(!containsRendererSourceLocator('https://decapodlabs.ai/docs/darkmatter/'), 'allow canonical Darkmatter docs URL');
  assert(!containsRendererSourceLocator('docs/darkmatter/'), 'allow repo-local public docs directory path');
  assert(!containsRendererSourceLocator('brew install decapodlabs/tap/darkmatter && darkmatter'), 'allow public Homebrew tap install command');
  assert(!containsRendererSourceLocator('Formula/darkmatter.rb'), 'allow public Homebrew formula path');
  assert(!containsRendererSourceLocator('/opt/homebrew/bin/darkmatter'), 'allow public Apple silicon Homebrew binary path');
  assert(!containsRendererSourceLocator('/admin/darkmatter-ui.js'), 'allow versioned browser assets');

  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  const sources = Object.keys(manifest.files).filter((name) => /\.(?:html|js|css|txt)$/.test(name));
  sources.push('tests/publication_provenance_test.ts');
  for (const source of sources) {
    // The pinned preview and its test fixture record historical source labels.
    assert(!containsRendererSourceLocator(await Deno.readTextFile(source), true), `${source} contains a source locator`);
  }

  for (const source of ['index.html', 'llms.txt']) {
    const text = await Deno.readTextFile(source);
    assert(text.includes('https://abaxistudio.com/') && text.includes('https://github.com/DecapodLabs/homebrew-tap'), 'retain browser launch and verifiable local tools');
    assert(!containsRendererSourceLocator(text), `${source} contains a source locator`);
  }
  const index = JSON.parse(await Deno.readTextFile('docs/search-index.json'));
  const guides = index.filter((entry: { product: string }) => entry.product === 'darkmatter');
  assert(guides.length > 0, 'expected published guides');
  const paths = guides.map(({ url }: { url: string }) => `.${url}index.html`);
  for (const source of ['docs/sources.json', 'docs/search-index.json', ...paths]) {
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

  const pinned = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json')).files;
  const violations: string[] = [];
  for (const rel of targets.sort()) {
    const text = await Deno.readTextFile(rel);
    for (const [label, rx] of confidentialPatterns) {
      if (rx.test(text)) violations.push(`${rel}:${label}`);
    }
    const recordsProjection = Object.hasOwn(pinned, rel) || rel.startsWith('.decapod/managed/specs/');
    if (containsRendererSourceLocator(text, recordsProjection)) {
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
  assert(/@media\s*\(max-width:\s*(?:640|820)px\)[\s\S]*\.research-grid,[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(css), 'single column on narrow screens');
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
    'is-qualified">isolated full-stack qualified',
    'is-gated">hosted rollout gated',
    'Shared cross-machine ABAXI Studio context',
    'What is shared across tasks',
    'What stays strictly isolated',
    'What happens on contradiction',
    'Why a graph relationship is not proof',
    'Sole agent entrypoint:',
  ]) {
    assert(section!.includes(marker), `#evolving-context must include boundary marker: ${marker}`);
  }

  // Negative controls: no stale repo.backend = "cloud", no false hosted-verified claim, no raw SQL usage recipe, no private endpoint leakage
  assert(!section!.includes('repo.backend = "cloud"'), '#evolving-context must use canonical repo.backend = "darkmatter", not stale "cloud"');
  assert(!/hosted verified/i.test(section!), '#evolving-context must not falsely assert hosted verified Cloud context parity');
  assert(!/\bsqlite3\s+|SELECT\s+\*\s+FROM\b/i.test(section!), '#evolving-context must not publish raw SQLite/SQL usage recipes');
  assert(!/\bpropodus\b/i.test(section!), '#evolving-context must keep private hosted implementation names out of public copy');

  // Responsive layout rules and llms.txt index
  assert(/\.context-flow-diagram\s*\{/.test(css) && /\.context-qa-grid\s*\{/.test(css), 'styles.css defines evolving context layout rules');
  assert(/@media\s*\(max-width:\s*820px\)[\s\S]*\.context-flow-diagram\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(css), 'evolving context flow stacks cleanly on mobile');
  assert(llms.includes('https://decapodlabs.ai/decapod.html#evolving-context'), 'llms.txt indexes #evolving-context');
});

function buildSelectiveDisclosureDetectors() {
  const privateServiceToken = ['pro', 'podus'].join('');
  const privateRepoRx = new RegExp(`\\b(?:DecapodLabs\\/)?${privateServiceToken}\\b`, 'i');
  const privateDoctrineRx = /\b(?:SELECTIVE_DISCLOSURE_POLICY|INTERNAL_OPERATIONS_MANUAL|PRIVATE_COMMERCIAL_MODEL|INTERNAL_PLAYBOOK)\.md\b/i;
  const doNotPublishRx = /\bDO\s+NOT\s+PUBLISH\b/i;
  const htmlCommentTrackerRx = /<!--[\s\S]*?(?:\(#\d+\)|\bWave\s+\d+\b)[\s\S]*?-->/i;
  return { privateRepoRx, privateDoctrineRx, doNotPublishRx, htmlCommentTrackerRx };
}

function scanSelectiveDisclosureSurface(rel: string, text: string, isHtml: boolean): string[] {
  const { privateRepoRx, privateDoctrineRx, doNotPublishRx, htmlCommentTrackerRx } = buildSelectiveDisclosureDetectors();
  const findings: string[] = [];
  // Strip legacy generated docs route path /docs/decapod/reference/<slug>/ and GitHub edit URL while still scanning page prose.
  const legacySlug = ['pro', 'podus'].join('');
  const sanitizedForProse = text
    .replace(new RegExp(`/docs/decapod/reference/${legacySlug}/`, 'g'), '')
    .replace(new RegExp(`reference/${legacySlug}\\.md`, 'g'), '');
  if (privateRepoRx.test(sanitizedForProse)) {
    findings.push(`${rel}:private_repo_or_service_marker`);
  }
  if (privateDoctrineRx.test(text)) {
    findings.push(`${rel}:private_doctrine_filename`);
  }
  if (doNotPublishRx.test(text)) {
    findings.push(`${rel}:do_not_publish_marker`);
  }
  if (isHtml && htmlCommentTrackerRx.test(text)) {
    findings.push(`${rel}:internal_tracker_html_comment`);
  }
  return findings;
}

Deno.test('Selective-disclosure boundary controls guard public site surfaces with negative and positive controls', async () => {
  // Synthetic restricted negative controls (must fail closed).
  const syntheticPrivateSlug = ['DecapodLabs/', 'pro', 'podus'].join('');
  assert(
    scanSelectiveDisclosureSurface('synthetic.html', '<!-- Internal rollout (#4242) -->', true).includes('synthetic.html:internal_tracker_html_comment'),
    'negative control: reject internal tracker ID in HTML comment',
  );
  assert(
    scanSelectiveDisclosureSurface('synthetic.html', '<!-- Wave 7 release prep -->', true).includes('synthetic.html:internal_tracker_html_comment'),
    'negative control: reject Wave N marker in HTML comment',
  );
  assert(
    scanSelectiveDisclosureSurface('synthetic.md', `Built from ${syntheticPrivateSlug}`, false).includes('synthetic.md:private_repo_or_service_marker'),
    'negative control: reject private repo slug',
  );
  assert(
    scanSelectiveDisclosureSurface('synthetic.md', 'See INTERNAL_OPERATIONS_MANUAL.md for details', false).includes('synthetic.md:private_doctrine_filename'),
    'negative control: reject private doctrine filename',
  );
  assert(
    scanSelectiveDisclosureSurface('synthetic.txt', 'DRAFT - DO NOT PUBLISH', false).includes('synthetic.txt:do_not_publish_marker'),
    'negative control: reject DO NOT PUBLISH marker',
  );

  // Legitimate public technical positive controls (must pass cleanly).
  const legitimatePublicSamples: [string, string, boolean][] = [
    ['positive-cli.md', 'brew install decapodlabs/tap/decapod && decapod docs ingest', false],
    ['positive-digest.html', '<code>sha256:a4dbe4678866d38259cf6878369d7f13888ad65f44c83103324f891f8919b26a</code>', true],
    ['positive-repo.html', '<a href="https://github.com/DecapodLabs/decapod">DecapodLabs/decapod</a>', true],
    ['positive-css.css', '.accent { color: #2563eb; background: #07080a; }', false],
    ['positive-anchor.html', '<a href="#quickstart">Install locally</a>', true],
  ];
  for (const [label, sample, isHtml] of legitimatePublicSamples) {
    const res = scanSelectiveDisclosureSurface(label, sample, isHtml);
    assert(res.length === 0, `positive control falsely flagged (${label}): ${res.join(', ')}`);
  }

  // Scan all public HTML (including all manifest-pinned portal HTML files with zero exemption),
  // plus all non-manifest JS, CSS, MD, llms.txt, and scripts/*.ts files.
  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  const manifestFiles = new Set<string>(Object.keys(manifest.files));
  const targets: string[] = [];

  async function walk(dir: string) {
    for await (const entry of Deno.readDir(dir)) {
      if (entry.name === '.git' || entry.name === '.decapod' || entry.name === 'node_modules' || entry.name === 'evidence' || entry.name === 'tests') {
        continue;
      }
      const rel = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory) {
        await walk(rel);
      } else if (entry.isFile) {
        const isHtml = entry.name.endsWith('.html');
        if (!isHtml && manifestFiles.has(rel)) continue;
        if (isHtml || /\.(?:js|css|md)$/.test(entry.name) || rel === 'llms.txt' || (rel.startsWith('scripts/') && entry.name.endsWith('.ts'))) {
          targets.push(rel);
        }
      }
    }
  }
  await walk('.');
  assert(targets.length >= 25, `expected >= 25 public files to scan, found ${targets.length}`);

  const violations: string[] = [];
  for (const rel of targets.sort()) {
    const text = await Deno.readTextFile(rel);
    violations.push(...scanSelectiveDisclosureSurface(rel, text, rel.endsWith('.html')));
  }
  assert(violations.length === 0, `selective-disclosure boundary violation(s): ${violations.join(', ')}`);
});

Deno.test('Public launches leave referral and account state on the original site', async () => {
  for (const page of ['index.html', 'products.html', 'marketplace/index.html', 'docs/index.html',
    'docs/darkmatter/index.html', 'enterprise/index.html', 'contact/index.html',
    'trust/index.html', 'offerings.html', 'whole-system/index.html']) {
    const html = await Deno.readTextFile(page);
    assert(html.includes('<meta name="referrer" content="no-referrer">'), page + ' must suppress the referrer');
    assert(html.includes('href="https://abaxistudio.com/"') &&
      !/https:\/\/abaxistudio\.com\/(?!#settings")[?#]/.test(html), page + ' must launch without account or referral data');
  }
  const contact = await Deno.readTextFile('contact/index.html');
  assert(contact.includes('<strong>Pro seats &amp; billing:</strong> <a href="https://abaxistudio.com/#settings">'), 'general settings open in the Studio with no account data');
  const products = await Deno.readTextFile('products.html');
  assert(products.includes('/assets/abaxi-studio-preview.png') && products.includes('SAMPLE DATA') &&
    !products.includes('darkmatter-v5.0.0-whole-system.webp'), 'only a disclosed Studio sample appears on the product card');
});
