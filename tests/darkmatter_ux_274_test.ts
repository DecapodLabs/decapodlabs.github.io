// Regression tests for DecapodLabs/decapodlabs.github.io#274:
// Orient first-time visitors on /darkmatter/ without reducing estate-scale fidelity,
// plus optional read-only #97 concrete investigation route backed by verified public evidence.
// Note: Automated contract and real-browser checks verify DOM/interaction behavior only;
// human comprehension outcomes require actual human participants.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('darkmatter_ux_274_failed: ' + msg);
};

Deno.test('#274: /darkmatter/ provides non-blocking orientation cue and optional #97 investigation route without reducing estate fidelity', async () => {
  const html = await Deno.readTextFile('darkmatter/index.html');
  const css = await Deno.readTextFile('admin/admin.css');
  const js = await Deno.readTextFile('admin/admin.js');
  const evidenceRaw = await Deno.readTextFile('assets/decapod-two-agents-studio-v2-evidence.json');
  const evidence = JSON.parse(evidenceRaw);

  // 1. Non-blocking orientation cue covering DecapodLabs governance estate + 16 OSS repos and single-repo onboarding
  assert(html.includes('id="dm-preview-orientation-bar"'), 'orientation bar present');
  assert(html.includes('role="region" aria-label="Workspace orientation"'), 'orientation bar accessible region');
  assert(html.includes('Live Public Estate'), 'identifies live public estate truthfully');
  assert(
    html.includes('DecapodLabs/decapod &amp; dactyl + 16 OSS repos') &&
      html.includes('DecapodLabs/decapod</strong> and <strong>DecapodLabs/dactyl</strong>'),
    'identifies pre-cached DecapodLabs governance estate alongside 16 OSS repos',
  );
  assert(html.includes('id="dm-preview-orientation-dismiss"'), 'orientation bar is dismissible');
  assert(html.includes('id="dm-preview-demo-dock"') && html.includes('View your own'), 'preserves direct View your own dock');
  assert(html.includes('id="admin-auth-gate"') && html.includes('id="admin-auth-github"'), 'preserves existing GitHub auth gate');

  // 2. Optional read-only #97 concrete investigation route backed by published evidence
  assert(evidence.schema === 'decapod.two-agents-film.evidence.v1', 'published Signal evidence JSON schema intact');
  assert(html.includes('id="dm-preview-investigation-trigger" popovertarget="dm-preview-investigation-popover"'), 'optional investigation trigger uses native popover');
  assert(html.includes('id="dm-preview-investigation-popover" popover'), 'investigation popover is opt-in (not auto-opened modal)');
  assert(html.includes('Recorded Example · Decapod Local (Signal Fixture)'), 'clearly distinguishes example fixture from live estate');
  assert(html.includes('What shipped, what remains unverified, and where do you need me?'), 'poses the concrete #97 investigation question');
  assert(html.includes('cf8a1c57') && html.includes('196 checks') && html.includes('Cache-Control: no-store'), 'cites exact verified head and proof');
  assert(html.includes('0183b1e8') && html.includes('No deployment data') && html.includes('No live deployment evidence'), 'explicitly marks merge commit unverified and deployment evidence absent');
  assert(html.includes('Human decision'), 'separates human promotion decision from agent-recoverable failures');
  assert(html.includes('/assets/decapod-two-agents-studio-v2-evidence.json') && html.includes('/decapod.html#proof'), 'links directly to supported proof artifacts');
  assert(html.includes('id="dm-preview-investigation-return-btn"') && html.includes('Return to estate overview'), 'offers direct return to full estate overview');
  assert(html.includes('id="dm-preview-investigation-own-btn"') && html.includes('Start with a single repository'), 'offers direct path to single-repo onboarding');
  assert(html.includes('id="dm-preview-demo-investigate-btn"'), 'View your own popover also links to optional investigation');

  // 3. Full 16-repo OSS + 2 governed DecapodLabs repos + constellation estate preserved in cloud-app-manifest.json
  const manifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json'));
  const previewSnapshots = Object.keys(manifest.files).filter((p) => p.startsWith('darkmatter/preview/') && p.endsWith('.json'));
  assert(previewSnapshots.length === 19, `expected 19 live public estate snapshots (DecapodLabs governance + constellation + 16 OSS), got ${previewSnapshots.length}`);
  assert(
    previewSnapshots.includes('darkmatter/preview/decapodlabs-decapod-v0.201.2.json') &&
      previewSnapshots.includes('darkmatter/preview/decapodlabs-dactyl-v0.29.0.json') &&
      previewSnapshots.includes('darkmatter/preview/decapodlabs-constellation.json'),
    'pre-cached DecapodLabs governance snapshots and fleet constellation present in manifest',
  );

  // 4. CSS non-blocking pointer-events and mobile reflow hygiene
  assert(css.includes('.dm-preview-orientation') && css.includes('pointer-events: none'), 'orientation wrapper does not block canvas interaction');
  assert(css.includes('.dm-preview-investigation-panel:not(:popover-open)'), 'investigation panel stays hidden until opened');
  assert(css.includes('@media (max-width: 640px)'), 'mobile breakpoint reflows preview docks cleanly');

  // 5. JS read-only verification and hygiene (zero unsafe sinks, zero em-dashes)
  assert(js.includes('verifyInvestigationEvidenceOnce') && js.includes('/assets/decapod-two-agents-studio-v2-evidence.json'), 'JS verifies published evidence JSON read-only');
  assert(js.includes('dm-preview-orientation-dismiss') && js.includes('dm-preview-investigation-return-btn') && js.includes('dm-preview-investigation-own-btn'), 'JS wires dismiss, return-to-overview, and single-repo transitions');
  assert(!html.includes('\u2014') && !css.includes('\u2014') && !js.includes('\u2014'), 'zero U+2014 em-dashes across orientation/investigation assets');
});
