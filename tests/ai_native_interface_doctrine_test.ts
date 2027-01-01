// Regression & negative-control test enforcing the strict Human vs. AI-Native Interface
// and BYOH/BYOA doctrine across decapodlabs.ai:
// - Humans work through ABAXI Studio (with Decapod and Memoria on the local host), Amnion, Pincher,
//   Clack, GitHub PRs, or their own coding harness/agent (Claude Code, Codex, Cursor,
//   Antigravity, OpenCode).
// - Under no circumstances do humans run `decapod` or `memoria` commands from a terminal;
//   Decapod, Dactyl, and Memoria are AI-native substrates operated exclusively by coding
//   agents and harnesses (humans only install standalone binaries so agents can invoke them).

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('ai_native_interface_doctrine_failed: ' + msg);
};

function assertThrows(fn: () => void, expectedSubstring: string, label: string) {
  let threw = false;
  let message = '';
  try {
    fn();
  } catch (err) {
    threw = true;
    message = err instanceof Error ? err.message : String(err);
  }
  assert(threw, `${label}: expected failure but verifier passed`);
  assert(
    message.includes(expectedSubstring),
    `${label}: expected error containing "${expectedSubstring}", got "${message}"`,
  );
}

const AUDITED_PUBLIC_SURFACES = [
  'index.html',
  'products.html',
  'decapod.html',
  'enterprise/index.html',
  'assurance/index.html',
  'contact/index.html',
  'research/index.html',
  'films/index.html',
  'gate/index.html',
  'specs/index.html',
  'clack/index.html',
  'docs/index.html',
  'main.js',
  'llms.txt',
] as const;

const FORBIDDEN_HUMAN_CLI_PATTERNS: ReadonlyArray<[string, RegExp]> = [
  ['from_your_terminal', /\bfrom your terminal\b/i],
  ['run_decapod_or_memoria_standalone', /\brun\s+(?:decapod|memoria|dactyl)(?:\s*\([^)]*\))?\s+(?:or\s+(?:decapod|memoria)\s+)?standalone\b/i],
  ['both_free_to_run_locally', /\bboth are free to run locally\b/i],
  ['run_decapod_and_darkmatter', /\brun decapod and darkmatter\b/i],
  ['run_open_source_decapod', /\brun open-source decapod\b/i],
  ['run_decapod_locally', /\brun decapod locally\b/i],
  ['run_everything_free', /\brun everything free\b/i],
  ['chained_decapod_init', /&&\s*decapod\s+init\b/i],
  ['chained_memoria_version', /&&\s*memoria\s+--version\b/i],
  ['manual_decapod_init_hint', /or run\s+`?decapod init`?\s+manually/i],
  ['standalone_memoria_cli_label', /\bstandalone memoria cli\b/i],
  ['cli_for_developers', /\bcli for developers\b/i],
  ['run_decapod_docs_ingest', /\brun\s+<code>decapod docs ingest<\/code>/i],
  ['copied_run_in_repo', /Copied to clipboard\. Run this inside your repository\./],
];

function verifySurfaceAgainstDoctrine(path: string, content: string) {
  assert(!content.includes('\u2014'), `${path} must contain zero U+2014 em-dashes`);
  for (const [label, pattern] of FORBIDDEN_HUMAN_CLI_PATTERNS) {
    assert(
      !pattern.test(content),
      `${path} violates Human vs AI-Native doctrine (${label}): matched ${pattern}`,
    );
  }
}

Deno.test('All audited public surfaces forbid human-runs-Decapod/Memoria terminal framing and U+2014 em-dashes', async () => {
  for (const path of AUDITED_PUBLIC_SURFACES) {
    const content = await Deno.readTextFile(path);
    verifySurfaceAgainstDoctrine(path, content);
  }
});

Deno.test('Homepage, Products, Decapod, Enterprise, Assurance, main.js, and llms.txt positively articulate BYOH/BYOA + agent-only framing', async () => {
  const [indexHtml, productsHtml, decapodHtml, enterpriseHtml, assuranceHtml, mainJs, llmsTxt] = await Promise.all([
    Deno.readTextFile('index.html'),
    Deno.readTextFile('products.html'),
    Deno.readTextFile('decapod.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('assurance/index.html'),
    Deno.readTextFile('main.js'),
    Deno.readTextFile('llms.txt'),
  ]);

  // Homepage #features, #quickstart, #components, and #memoria
  assert(
    indexHtml.includes('Work in ABAXI Studio (with Decapod and Memoria on the local host) or your own coding harness (Claude Code, Codex, Cursor, Antigravity, OpenCode). Decapod and Memoria are AI-native substrates operated entirely by your agents, never manually in a terminal.'),
    'index.html #features must state ABAXI Studio + BYOH/BYOA for humans and agent-only AI-native framing for Decapod and Memoria',
  );
  assert(
    indexHtml.includes('Install Decapod or Memoria locally') &&
      indexHtml.includes('keep your own coding harness (Claude Code, Codex, Cursor, Antigravity, OpenCode) and install standalone <strong>Decapod</strong> (with Memoria) or <strong>Memoria</strong>'),
    'index.html #quickstart must clarify installing binaries for agents and BYOH/BYOA compatibility',
  );
  assert(
    indexHtml.includes('data-dl-command="brew install decapodlabs/tap/memoria"') &&
      !indexHtml.includes('memoria --version'),
    'index.html #memoria copybar must install Memoria without telling humans to execute memoria --version',
  );

  // Products page lead, covalent stack, and product cards
  assert(
    productsHtml.includes('Open <strong>ABAXI Studio</strong> to steer software and review proof (with <strong>Decapod</strong> and <strong>Memoria</strong> on the local host), or keep your own coding harness while your agents operate standalone <strong>Decapod</strong> (with Memoria) or <strong>Memoria</strong> directly in any repository. Local use is free. Teams pay for shared repository access.'),
    'products.html hero lead must frame ABAXI Studio + BYOH/BYOA for humans and agent-operated Decapod/Memoria',
  );
  assert(
    productsHtml.includes('Humans never run Decapod, Dactyl, or Memoria in a terminal.') &&
      productsHtml.includes('data-dl-command="brew install decapodlabs/tap/memoria"'),
    'products.html covalent stack and Memoria card must enforce human vs AI-native boundary',
  );

  // Enterprise, Assurance, Decapod, main.js, llms.txt
  assert(
    enterpriseHtml.includes('or their own coding harness (Claude Code, Codex, Cursor, Antigravity, OpenCode) while coding agents operate AI-native Decapod and Memoria underneath (built-in or standalone, never manually in a terminal)'),
    'enterprise/index.html must include BYOH/BYOA and agent-only framing',
  );
  assert(
    assuranceHtml.includes('data-dl-command="brew install decapodlabs/tap/decapod"') &&
      assuranceHtml.includes('invoked exclusively by coding agents and harnesses'),
    'assurance/index.html must install decapod for agent invocation without chaining && decapod init',
  );
  assert(
    decapodHtml.includes('never humans in a terminal') &&
      decapodHtml.includes('Give your agents Decapod locally, or check privacy boundaries'),
    'decapod.html must enforce agent-only framing across hero and closing callout',
  );
  assert(
    mainJs.includes('command: "brew install decapodlabs/tap/memoria"') &&
      mainJs.includes('You never run decapod manually; tell your agent: use decapod in this repo') &&
      mainJs.includes('Install once so your coding agents can operate it.'),
    'main.js installMeta and copy handler must reinforce agent-only invocation',
  );
  assert(
    llmsTxt.includes('Humans never run `decapod` or `memoria` commands from a terminal') &&
      llmsTxt.includes('BYOH/BYOA'),
    'llms.txt must document BYOH/BYOA and strict agent-only Decapod/Memoria doctrine',
  );
});

Deno.test('Negative controls fail closed if forbidden human-CLI phrases regress into public surfaces', () => {
  assertThrows(
    () =>
      verifySurfaceAgainstDoctrine(
        'index.html',
        '<p>ABAXI Studio ships with Decapod and Memoria on the local host, or run Decapod (with Memoria) or Memoria standalone from your terminal.</p>',
      ),
    'from_your_terminal',
    'reintroduced "from your terminal"',
  );
  assertThrows(
    () =>
      verifySurfaceAgainstDoctrine(
        'products.html',
        '<p>ABAXI Studio includes Decapod and Memoria; run Decapod or Memoria standalone too. Both are free to run locally.</p>',
      ),
    'run_decapod_or_memoria_standalone',
    'reintroduced "run Decapod or Memoria standalone"',
  );
  assertThrows(
    () =>
      verifySurfaceAgainstDoctrine(
        'assurance/index.html',
        '<code>brew install decapodlabs/tap/decapod && decapod init</code>',
      ),
    'chained_decapod_init',
    'reintroduced "&& decapod init"',
  );
  assertThrows(
    () =>
      verifySurfaceAgainstDoctrine(
        'main.js',
        'command: "brew install decapodlabs/tap/memoria && memoria --version"',
      ),
    'chained_memoria_version',
    'reintroduced "&& memoria --version"',
  );
});
