// Deterministic verification & negative-control suite for the ABAXI Studio Pro
// downloadable/shareable procurement evaluation packet, UI controls, print CSS,
// and multi-viewport UX polish across /trust/, /enterprise/, /status/, and /contact/.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('procurement_packet_test_failed: ' + msg);
};

interface ProcurementPacketApi {
  BRIEF_DEFAULT_PATH: string;
  isSafeSameOriginBriefPath: (path: string) => boolean;
  copyTextWithFallback: (
    text: string,
    doc: unknown,
    nav: unknown,
  ) => Promise<{ ok: boolean; method: string }>;
  expandDetailsForPrint: (doc: unknown) => Array<{ open: boolean }>;
  restoreDetailsAfterPrint: (reopened: Array<{ open: boolean }>) => void;
}

async function loadProcurementScript(): Promise<ProcurementPacketApi> {
  const code = await Deno.readTextFile('trust/procurement-packet.js');
  const sandbox: Record<string, unknown> = {
    Map,
    Set,
    Promise,
    Error,
    Object,
    Array,
    Boolean,
    setTimeout,
    clearTimeout,
  };
  const fn = new Function('globalThis', code);
  fn(sandbox);
  const exported = sandbox.DecapodProcurementPacket;
  assert(exported, 'trust/procurement-packet.js must export globalThis.DecapodProcurementPacket');
  return exported as ProcurementPacketApi;
}

Deno.test('Downloadable /trust/abaxi-studio-pro-evaluation-brief.md matches authoritative pricing, terms, subprocessors, role separation, and honest enterprise-review posture', async () => {
  const [brief, trustHtml, enterpriseHtml] = await Promise.all([
    Deno.readTextFile('trust/abaxi-studio-pro-evaluation-brief.md'),
    Deno.readTextFile('trust/index.html'),
    Deno.readTextFile('enterprise/index.html'),
  ]);

  assert(brief.trim().length >= 3000, 'evaluation brief must be substantive and complete');

  // Authoritative commercial & pricing terms aligned with /trust/ and /enterprise/
  for (const required of [
    'ABAXI Studio Pro',
    'Decapod Labs',
    'https://decapodlabs.ai/contact/',
    'https://decapodlabs.ai/pricing/',
    'https://decapodlabs.ai/status/',
    'https://decapodlabs.ai/trust/#procurement',
    'human x repository',
    '$50/mo',
    '$552/yr',
    '$20/mo',
    '$220.80/yr',
    '8%',
    'ABAXI Studio Local',
    '$0',
    'Unlimited local repositories',
    'Zero per-agent fees',
    'Paid overages default to **OFF**',
    '24-month commitments are **not offered**',
    'Cancellation & Renewal',
    'Invoices & Payment Methods',
    'Supported Jurisdictions',
  ]) {
    assert(brief.includes(required), `evaluation brief missing authoritative commercial term: ${required}`);
  }

  // Exact pricing parity against trust/index.html and enterprise/index.html
  for (const rate of ['$50/mo', '$552/yr', '$20/mo', '$220.80/yr']) {
    assert(trustHtml.includes(rate), `trust/index.html missing rate ${rate}`);
    assert(enterpriseHtml.includes(rate), `enterprise/index.html missing rate ${rate}`);
    assert(brief.includes(rate), `evaluation brief missing rate ${rate}`);
  }

  // Role separation matrix parity (all 6 roles + strict procurement/console boundaries)
  for (const roleClause of [
    'CTO / Technical Evaluator',
    'Procurement / Finance / Billing Admin',
    'GitHub Repository Admin',
    'Organization Admin',
    'Contributor',
    'Observer / Operator',
    'zero GitHub repository admin privileges',
    'does **not** automatically grant organization financial or billing authority',
    'no unnecessary paid Contributor seats',
  ]) {
    assert(brief.includes(roleClause), `evaluation brief missing role-separation clause: ${roleClause}`);
  }

  // Data handling, portability, declared subprocessors, security, status & incident response
  for (const techClause of [
    'does **not** upload your source code tree',
    'Model Keys Never Stored',
    '.decapod/',
    'Retention & Deletion',
    'Cloudflare',
    'zero Worker KV, D1, R2, or Cache API persistence',
    'Supabase',
    'Row-Level Security (RLS)',
    'Stripe',
    'GitHub',
    'GitLab',
    'used once in memory and never persisted',
    'RFC 9449 DPoP',
    'AAL2 MFA',
    'api.decapodlabs.ai/functions/v1/decapod-onboarding/readyz',
    'https://github.com/DecapodLabs/decapod/security/advisories/new',
  ]) {
    assert(brief.includes(techClause), `evaluation brief missing technical/subprocessor disclosure: ${techClause}`);
  }

  // Explicit Requires Enterprise Review / Founder Decision / Written Agreement section
  for (const reviewClause of [
    'Requires Enterprise Review / Founder Decision / Written Agreement',
    'W-9',
    'MSA',
    'DPA',
    'Purchase Orders',
    'SOC 2',
    'ISO 27001',
    'HIPAA',
    'FedRAMP',
    'Contractual Uptime SLAs',
    'does **not** claim third-party certifications',
  ]) {
    assert(brief.includes(reviewClause), `evaluation brief missing enterprise-review boundary: ${reviewClause}`);
  }

  // Negative controls: ZERO fabricated certifications/SLAs, disabled prepaid ads, internal leaks, or em-dashes
  const forbiddenPatterns: [string, RegExp][] = [
    ['fabricated_certification', /\b(?:SOC\s*2\s+(?:Type\s+[12I]+\s+)?certified|ISO\s*27001\s+certified|HIPAA\s+compliant|FedRAMP\s+(?:authorized|certified))\b/i],
    ['fabricated_sla_or_uptime', /\b(?:99\.9+%\s+(?:uptime|SLA)|guaranteed\s+uptime|contractual\s+99\.)/i],
    ['disabled_prepaid_24m_ad', /\b(?:17\.2%\s+savings|24-Month\s+Prepaid\s+Discount|Save\s+17\.2%)\b/i],
    ['internal_codename_leak', /\bpropodus\b/i],
    ['em_dash', /\u2014|&mdash;|&#8212;|&#x2014;/i],
  ];
  for (const [label, pat] of forbiddenPatterns) {
    assert(!pat.test(brief), `evaluation brief triggered forbidden negative control (${label})`);
  }
});

Deno.test('/trust/index.html, /enterprise/index.html, and /contact/index.html expose accessible, CSP-compliant procurement packet controls', async () => {
  const [trustHtml, enterpriseHtml, contactHtml, statusHtml] = await Promise.all([
    Deno.readTextFile('trust/index.html'),
    Deno.readTextFile('enterprise/index.html'),
    Deno.readTextFile('contact/index.html'),
    Deno.readTextFile('status/index.html'),
  ]);

  for (const [doc, html] of [
    ['trust/index.html', trustHtml],
    ['enterprise/index.html', enterpriseHtml],
  ] as const) {
    assert(html.includes('id="procurement-packet"'), `${doc} must expose #procurement-packet landmark`);
    assert(html.includes('data-procurement-packet'), `${doc} must mark packet container with data-procurement-packet`);
    assert(
      html.includes('href="/trust/abaxi-studio-pro-evaluation-brief.md" download="abaxi-studio-pro-evaluation-brief.md"'),
      `${doc} must expose Download Evaluation Brief (.md) link with download attribute`,
    );
    assert(
      html.includes('data-packet-copy') && html.includes('data-packet-src="/trust/abaxi-studio-pro-evaluation-brief.md"'),
      `${doc} must expose Copy Brief (Markdown) button wired to /trust/abaxi-studio-pro-evaluation-brief.md`,
    );
    assert(html.includes('data-packet-print'), `${doc} must expose Print / Save as PDF button`);
    assert(
      html.includes('data-packet-status') && html.includes('role="status"') && html.includes('aria-live="polite"'),
      `${doc} must include accessible live status region for packet actions`,
    );
    assert(
      html.includes('<script src="/trust/procurement-packet.js?v=20261225-proc&amp;abaxi=d8c91b1c82" defer></script>'),
      `${doc} must load same-origin /trust/procurement-packet.js via defer script tag`,
    );
    assert(!/\bonclick\s*=/i.test(html), `${doc} must not use inline onclick handlers (CSP hygiene)`);
  }

  // Contact page exposes direct brief download link and shares print/focus stylesheet
  assert(
    contactHtml.includes('href="/trust/abaxi-studio-pro-evaluation-brief.md" download="abaxi-studio-pro-evaluation-brief.md"'),
    'contact/index.html must link downloadable evaluation brief',
  );
  for (const [doc, html] of [
    ['enterprise/index.html', enterpriseHtml],
    ['status/index.html', statusHtml],
    ['contact/index.html', contactHtml],
  ] as const) {
    assert(
      html.includes('href="/trust/procurement-packet.css?v=20261225-proc&amp;abaxi=6029ca4516"'),
      `${doc} must include scoped print/focus stylesheet /trust/procurement-packet.css`,
    );
  }
});

Deno.test('trust/procurement-packet.js enforces safe same-origin paths, clipboard fallback, print-details expansion, and zero unsafe DOM/tracker sinks', async () => {
  const code = await Deno.readTextFile('trust/procurement-packet.js');
  for (const forbidden of [
    /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|sessionStorage|sendBeacon)\b/,
    /https?:\/\//i,
    /\u2014/,
  ]) {
    assert(!forbidden.test(code), `trust/procurement-packet.js contains forbidden pattern: ${forbidden}`);
  }

  const api = await loadProcurementScript();

  // Path allowlist positive & negative controls
  assert(api.isSafeSameOriginBriefPath('/trust/abaxi-studio-pro-evaluation-brief.md'), 'canonical brief path allowed');
  const oldBrief = await Deno.readTextFile('trust/darkmatter-pro-evaluation-brief.md');
  const currentBrief = await Deno.readTextFile('trust/abaxi-studio-pro-evaluation-brief.md');
  assert(oldBrief === currentBrief, 'all bookmarks must serve the same evaluation brief');
  assert(!api.isSafeSameOriginBriefPath('https://evil.invalid/brief.md'), 'external URL rejected');
  assert(!api.isSafeSameOriginBriefPath('//evil.invalid/brief.md'), 'protocol-relative URL rejected');
  assert(!api.isSafeSameOriginBriefPath('/trust/../secret.md'), 'path traversal rejected');
  assert(!api.isSafeSameOriginBriefPath('/trust/brief.html'), 'non-markdown extension rejected');

  // Clipboard API path
  let captured = '';
  const clipRes = await api.copyTextWithFallback('ABAXI Studio Pro Brief', null, {
    clipboard: {
      writeText: async (txt: string) => {
        captured = txt;
      },
    },
  });
  assert(clipRes.ok && clipRes.method === 'clipboard' && captured === 'ABAXI Studio Pro Brief', 'Clipboard API copy succeeds');

  // execCommand fallback when Clipboard API rejects
  let fallbackValue = '';
  let removed = false;
  const fakeTextarea = {
    value: '',
    style: {} as Record<string, string>,
    parentNode: {
      removeChild: () => {
        removed = true;
      },
    },
    setAttribute: () => {},
    focus: () => {},
    select: () => {
      fallbackValue = fakeTextarea.value;
    },
  };
  const fakeDoc = {
    body: { appendChild: () => {} },
    createElement: () => fakeTextarea,
    execCommand: (cmd: string) => cmd === 'copy',
  };
  const fallbackRes = await api.copyTextWithFallback(
    'Fallback Brief',
    fakeDoc,
    { clipboard: { writeText: async () => { throw new Error('denied'); } } },
  );
  assert(
    fallbackRes.ok && fallbackRes.method === 'execCommand' && fallbackValue === 'Fallback Brief' && removed,
    'execCommand fallback copies and cleans up temporary textarea',
  );

  // Print details expand & restore
  const d1 = { open: false };
  const d2 = { open: true };
  const reopened = api.expandDetailsForPrint({ querySelectorAll: () => [d1, d2] });
  assert(d1.open && d2.open && reopened.length === 1, 'expandDetailsForPrint opens only closed details');
  api.restoreDetailsAfterPrint(reopened);
  assert(!d1.open && d2.open, 'restoreDetailsAfterPrint restores prior state');
});

Deno.test('Trust and Enterprise print/layout UX fixes hold in trust/trust.css and trust/procurement-packet.css', async () => {
  const [trustCss, trustHtml, packetCss] = await Promise.all([
    Deno.readTextFile('trust/trust.css'),
    Deno.readTextFile('trust/index.html'),
    Deno.readTextFile('trust/procurement-packet.css'),
  ]);

  // Repaired #incident-accountability layout uses .trust-split-grid instead of gray .trust-grid-2 bleed
  assert(
    trustHtml.includes('<section class="trust-section" id="incident-accountability" aria-labelledby="incident-heading">\n    <div class="wrap trust-split-grid">'),
    'trust/index.html #incident-accountability must use .trust-split-grid to avoid hairline gray background bleed',
  );
  assert(trustCss.includes('.trust-split-grid'), 'trust/trust.css must style .trust-split-grid');
  assert(trustCss.includes('min-width: 600px;') && trustCss.includes('min-width: 0 !important;'), 'trust/trust.css must keep tables legible on mobile and full-width in print');
  assert(trustCss.includes('@media print') && trustCss.includes('.trust-page button:focus-visible'), 'trust/trust.css must define executive @media print and button focus styles');
  assert(
    packetCss.includes('@media print') &&
      packetCss.includes('body.enterprise-page') &&
      packetCss.includes('.status-page .dl-copybar-btn:focus-visible'),
    'trust/procurement-packet.css must style black-on-white print and focus visibility across enterprise, status, and contact',
  );
});
