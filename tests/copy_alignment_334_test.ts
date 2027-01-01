// Automated regression & negative-control gate for Website #334 copy & product-identity alignment:
// 1. decapod.html uses canonical repo.backend = "darkmatter" (zero repo.backend = "cloud") and
//    truthful qualification badges (local verified vs isolated full-stack qualified / hosted rollout gated).
// 2. Amnion is accurately described as "Terminal UI for governed agent work" across all site nav
//    dropdowns, docs templates/pages, main.js Cmd+K/mobile drawer, index.html #components, and llms.txt.
// 3. Homepage screen-1 preserves monumental ABAXI Studio plane -> untouched hero conversion panel
//    (single verbatim metacognitive autonomy line) -> features -> components -> #swarms -> #memoria.
// 4. Undated #swarms carousel screenshots and Carbon/Hydrogen or Propodus references are retired in
//    favor of a versioned public proof strip linking /decapod.html#proof, /gate/, and /research/.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('copy_alignment_334_failed: ' + msg);
};

async function walkHtmlFiles(dir: string, out: string[], skipSet: Set<string>) {
  for await (const entry of Deno.readDir(dir)) {
    if (entry.name === '.git' || entry.name === '.decapod' || entry.name === 'node_modules' || entry.name === 'evidence') {
      continue;
    }
    const rel = dir === '.' ? entry.name : `${dir}/${entry.name}`;
    if (entry.isDirectory) {
      await walkHtmlFiles(rel, out, skipSet);
    } else if (entry.isFile && entry.name.endsWith('.html') && !skipSet.has(rel)) {
      out.push(rel);
    }
  }
}

Deno.test('#334-1 decapod.html aligns ABAXI Studio enrollment and truthful qualification status without stale cloud key', async () => {
  const [decapodHtml, llmsTxt, stylesCss] = await Promise.all([
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('llms.txt'),
    Deno.readTextFile('styles.css'),
  ]);

  assert(!decapodHtml.includes('repo.backend = "cloud"'), 'decapod.html must not contain stale repo.backend = "cloud"');
  assert(decapodHtml.includes('repo.backend = "local"'), 'decapod.html must retain repo.backend = "local"');
  assert(decapodHtml.includes('Shared cross-machine ABAXI Studio context'), 'show ABAXI Studio as the shared workspace');
  assert(
    decapodHtml.includes('Configured by your agent on explicitly enrolled') &&
      decapodHtml.includes('is-local-verified">local verified') &&
      decapodHtml.includes('is-qualified">isolated full-stack qualified') &&
      decapodHtml.includes('is-gated">hosted rollout gated'),
    'decapod.html must distinguish local verified from isolated full-stack qualified and hosted rollout gated',
  );
  assert(!/hosted verified/i.test(decapodHtml), 'decapod.html must never falsely claim hosted verified production parity');
  assert(
    llmsTxt.includes('shared cross-machine ABAXI Studio context on enrolled repositories') &&
      llmsTxt.includes('isolated full-stack qualified') &&
      llmsTxt.includes('hosted rollout gated') &&
      !llmsTxt.includes('shared cross-machine Cloud context `not demonstrated` / `planned`'),
    'llms.txt must align with decapod.html #evolving-context status',
  );
  assert(
    stylesCss.includes('.context-status-badge.is-qualified') && stylesCss.includes('.context-status-badge.is-gated'),
    'styles.css must style is-qualified and is-gated badges',
  );
});

Deno.test('#334-2 Amnion copy aligns with terminal supervision UI boundary across all site pages, docs, main.js, and llms.txt', async () => {
  const cloudManifest = JSON.parse(await Deno.readTextFile('cloud-app-manifest.json')) as { files: Record<string, string> };
  const portalOwned = new Set(Object.keys(cloudManifest.files));

  const htmlFiles: string[] = [];
  await walkHtmlFiles('.', htmlFiles, portalOwned);
  assert(htmlFiles.length >= 75, `expected >= 75 site/docs HTML files, found ${htmlFiles.length}`);

  let navDropdownCount = 0;
  for (const rel of htmlFiles.sort()) {
    const html = await Deno.readTextFile(rel);
    assert(
      !/Voice\s*&(?:amp;)?\s*terminal\s+AI\s+operator/i.test(html),
      `${rel} still contains stale "Voice & terminal AI operator" copy`,
    );
    assert(
      !/VOICE\s*&(?:amp;)?\s*TERMINAL\s+OPERATOR/i.test(html),
      `${rel} still contains stale "VOICE & TERMINAL OPERATOR" copy`,
    );
    if (html.includes('<strong>Amnion</strong><span>Terminal UI for governed agent work</span>')) {
      navDropdownCount++;
    }
  }
  assert(navDropdownCount >= 80, `expected >= 80 site/docs pages with aligned Amnion nav copy, found ${navDropdownCount}`);

  const [indexHtml, mainJs, buildDocsTs, llmsTxt] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('scripts/build-docs.ts'),
    Deno.readTextFile('llms.txt'),
  ]);

  assert(
    indexHtml.includes('TERMINAL UI · LOCAL HOST &amp; STANDALONE') &&
      indexHtml.includes('without running an agent loop or calling a model provider') &&
      indexHtml.includes('https://github.com/DecapodLabs/amnion'),
    'index.html #components Amnion card must reflect local host and standalone terminal supervision UI boundary',
  );
  assert(
    mainJs.includes('sub: "Terminal UI for governed agent work"') &&
      mainJs.includes('<strong>Amnion</strong><small>Terminal UI for governed agent work</small>') &&
      !/Voice\s*&(?:amp;)?\s*terminal\s+AI\s+operator/i.test(mainJs),
    'main.js Cmd+K and mobile nav drawer must align Amnion description',
  );
  assert(
    buildDocsTs.includes('<strong>Amnion</strong><span>Terminal UI for governed agent work</span>') &&
      !/Voice\s*&(?:amp;)?\s*terminal\s+AI\s+operator/i.test(buildDocsTs),
    'scripts/build-docs.ts must emit aligned Amnion nav label',
  );
  assert(
    llmsTxt.includes('Amnion (terminal UI for governed agent work)') &&
      llmsTxt.includes('Terminal UI for governed agent work (`v0.4.1`)') &&
      !/bundled voice and terminal operator/i.test(llmsTxt),
    'llms.txt must align Amnion descriptions',
  );
});

Deno.test('#334-3 Homepage preserves screen-1 ABAXI Studio monumental hero, locked metacognitive sentence, and Memoria ordering', async () => {
  const indexHtml = await Deno.readTextFile('index.html');
  const monumentIdx = indexHtml.indexOf('id="dmMonumentPlane"');
  const heroHeadingIdx = indexHtml.indexOf('id="heroHeading"');
  const featuresIdx = indexHtml.indexOf('id="features"');
  const componentsIdx = indexHtml.indexOf('id="components"');
  const swarmsIdx = indexHtml.indexOf('id="swarms"');
  const memoriaIdx = indexHtml.indexOf('id="memoria"');

  assert(
    monumentIdx > 0 &&
      heroHeadingIdx > monumentIdx &&
      featuresIdx > heroHeadingIdx &&
      componentsIdx > featuresIdx &&
      swarmsIdx > componentsIdx &&
      memoriaIdx > swarmsIdx,
    'index.html must order monumental ABAXI Studio hero -> features -> components -> public proof (#swarms) -> standalone Memoria',
  );
  assert(
    (indexHtml.match(/Decapod gives agents metacognitive autonomy\./g) ?? []).length === 1,
    'index.html must preserve locked hero metacognitive autonomy sentence exactly once',
  );
});

Deno.test('#334-4 Retired undated #swarms carousel replaced by versioned public proof strip with zero Carbon/Hydrogen or Propodus leaks', async () => {
  const [indexHtml, mainJs, stylesCss, researchHtml, llmsTxt] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('styles.css'),
    Deno.readTextFile('research/index.html'),
    Deno.readTextFile('llms.txt'),
  ]);

  const swarmsSection = indexHtml.match(/<section\b[^>]*\bid="swarms"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '';
  assert(swarmsSection.length > 0, 'index.html retains #swarms landmark for existing inbound links');

  // Zero undated carousel markup, zero Carbon/Hydrogen, zero Propodus, zero em-dash
  for (const forbidden of [
    /data-swarm-carousel/i,
    /swarm-deck/i,
    /swarm-decapod-wog\.webp/i,
    /swarm-decapod-p0s\.webp/i,
    /swarm-platform-delivery\.webp/i,
    /swarm-propodus-delivery\.webp/i,
    /Carbon\/Hydrogen/i,
    /\bpropodus\b/i,
    /\u2014/,
  ]) {
    assert(!forbidden.test(indexHtml), `index.html contains forbidden retired/leaked pattern: ${forbidden}`);
  }
  assert(!/data-swarm-carousel|swarm-deck|Carbon\/Hydrogen|\bpropodus\b/i.test(mainJs), 'main.js must contain zero dead swarm carousel or leaked references');
  assert(!/\.swarm-deck\b|\.swarm-slide\b|\.swarm-stage\b/.test(stylesCss), 'styles.css must remove dead swarm carousel rules');
  assert(stylesCss.includes('.swarm-proof-grid') && stylesCss.includes('.swarm-proof-card'), 'styles.css must define responsive proof strip styles');

  // Versioned public proof links present in #swarms
  for (const required of [
    'href="/decapod.html#proof"',
    'href="/gate/"',
    'href="/research/"',
    'href="/research/benchmarks/"',
    'DECAPOD v0.183.0',
    'DECAPOD 0.199.0 + OMNIGENT 0.27.0',
    'e58e5f38',
    '22a4c789',
  ]) {
    assert(swarmsSection.includes(required), `#swarms public proof strip missing required reference: ${required}`);
  }

  assert(researchHtml.includes('href="/#swarms"') && !researchHtml.includes('View concurrent swarms'), 'research/index.html Tier B link must reflect updated #swarms proof strip');
  assert(llmsTxt.includes('https://decapodlabs.ai/#swarms') && llmsTxt.includes('/decapod.html#proof'), 'llms.txt must index updated #swarms proof strip');

  // Retired undated screenshot binaries stay deleted
  for (const retired of [
    'assets/swarm-decapod-wog.webp',
    'assets/swarm-decapod-p0s.webp',
    'assets/swarm-platform-delivery.webp',
  ]) {
    let exists = true;
    try {
      await Deno.stat(retired);
    } catch (err) {
      if (err instanceof Deno.errors.NotFound) exists = false;
      else throw err;
    }
    assert(!exists, `retired undated screenshot asset must stay removed: ${retired}`);
  }
});
