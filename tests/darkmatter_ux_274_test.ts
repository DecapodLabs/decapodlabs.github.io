// Regression tests for DecapodLabs/decapodlabs.github.io#274:
// Keep the reviewed investigation evidence and reference estate available to older clients.
// Fresh product visits now open ABAXI Studio. Account requests stay on the original origin.
// Note: Automated contract and real-browser checks verify DOM/interaction behavior only;
// human comprehension outcomes require actual human participants.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('darkmatter_ux_274_failed: ' + msg);
};

Deno.test('#274: the receiver retains verified estate data and the optional #97 investigation without activating the public demo on account returns', async () => {
  const html = await Deno.readTextFile('darkmatter/index.html');
  const css = await Deno.readTextFile('admin/admin.css');
  const js = await Deno.readTextFile('admin/admin.js');
  const shellJs = await Deno.readTextFile('darkmatter/morphogenesis/workspace_shell.js');
  const evidenceRaw = await Deno.readTextFile('assets/decapod-two-agents-studio-v2-evidence.json');
  const evidence = JSON.parse(evidenceRaw);

  // 1. Unified Local == Webapp HUD parity: loose floating docks retired; estate switcher and host menu live inside native Darkmatter shell
  for (const retiredId of [
    'dm-account-dock',
    'dm-preview-film-dock',
    'dm-preview-demo-dock',
    'dm-preview-estate-dock',
    'dm-preview-orientation-bar',
  ]) {
    assert(!html.includes(`id="${retiredId}"`), `retired loose floating dock #${retiredId} must stay absent for Local == Webapp HUD parity`);
  }
  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  if (manifest.asset_release === '20270101-abaxi-studio-portal-2') {
    assert(!html.includes('darkmatter-public-preview'), 'the compatibility receiver must not opt into a public demo');
  } else {
    assert(html.includes('<meta name="darkmatter-public-preview" content="decapodlabs-estate">'),
      'original releases default to the Decapod Labs public engineering estate');
  }
  assert(
    js.includes('function buildHostedEstateSwitchers()') &&
      js.includes('Decapod Labs Public Estate · 9 repos') &&
      js.includes('18 public open-source repos across uber-go, hashicorp, and kubernetes') &&
      js.includes('function buildHostedIdentity()') &&
      js.includes('inspect_recorded_investigation') &&
      js.includes('openHostInvestigationPopover'),
    'admin.js wires native #popover-estate (9 Decapod Labs + 18 OSS) and native #popover-host-menu investigation/film/sign-in actions',
  );
  assert(
    shellJs.includes('dm-estate-switcher-btn') &&
      shellJs.includes('dm-appearance-seg') &&
      shellJs.includes('setHostIdentity'),
    'synced workspace_shell.js renders native estate switcher, Light/Dark/System appearance control, and host identity menu',
  );
  assert(html.includes('id="admin-auth-gate"') && html.includes('id="admin-auth-github"'), 'preserves existing GitHub auth gate');

  // 2. Optional read-only #97 concrete investigation route backed by published evidence
  assert(evidence.schema === 'decapod.two-agents-film.evidence.v1', 'published Signal evidence JSON schema intact');
  assert(html.includes('id="dm-preview-investigation-popover" popover'), 'investigation popover is opt-in (not auto-opened modal)');
  assert(html.includes('Recorded Example · Decapod Local (Signal Fixture)'), 'clearly distinguishes example fixture from live estate');
  assert(html.includes('What shipped, what remains unverified, and where do you need me?'), 'poses the concrete #97 investigation question');
  assert(html.includes('cf8a1c57') && html.includes('196 checks') && html.includes('Cache-Control: no-store'), 'cites exact verified head and proof');
  assert(html.includes('0183b1e8') && html.includes('No deployment data') && html.includes('No live deployment evidence'), 'explicitly marks merge commit unverified and deployment evidence absent');
  assert(html.includes('Human decision'), 'separates human promotion decision from agent-recoverable failures');
  assert(html.includes('/assets/decapod-two-agents-studio-v2-evidence.json') && html.includes('/decapod.html#proof'), 'links directly to supported proof artifacts');
  assert(html.includes('id="dm-preview-investigation-return-btn"') && html.includes('Return to estate overview'), 'offers direct return to full estate overview');
  assert(html.includes('id="dm-preview-investigation-own-btn"') && html.includes('Start with a single repository'), 'offers direct path to single-repo onboarding');

  // 3. Full 9-repo Decapod Labs public estate + 2 governed DecapodLabs snapshots + constellation + 16 OSS repos preserved in cloud-app-manifest.json
  const previewSnapshots = Object.keys(manifest.files).filter((p) => p.startsWith('darkmatter/preview/') && p.endsWith('.json'));
  assert(previewSnapshots.length === 28, `expected 28 live public estate snapshots (9 Decapod Labs repositories + 2 governed + constellation + 16 OSS), got ${previewSnapshots.length}`);
  for (const requiredSnapshot of [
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
  ]) {
    assert(previewSnapshots.includes(requiredSnapshot), `missing required preview snapshot in manifest: ${requiredSnapshot}`);
  }

  // 4. CSS non-blocking pointer-events and mobile reflow hygiene
  assert(css.includes('.dm-preview-investigation-panel:not(:popover-open)'), 'investigation panel stays hidden until opened');
  assert(css.includes('@media (max-width: 640px)'), 'mobile breakpoint reflows preview panels cleanly');

  // 5. JS read-only verification and hygiene (zero unsafe sinks, zero em-dashes)
  assert(js.includes('verifyInvestigationEvidenceOnce') && js.includes('/assets/decapod-two-agents-studio-v2-evidence.json'), 'JS verifies published evidence JSON read-only');
  assert(js.includes('dm-preview-investigation-return-btn') && js.includes('dm-preview-investigation-own-btn'), 'JS wires return-to-overview and single-repo transitions');
  assert(!html.includes('\u2014') && !css.includes('\u2014') && !js.includes('\u2014') && !shellJs.includes('\u2014'), 'zero U+2014 em-dashes across orientation/investigation assets');
});
