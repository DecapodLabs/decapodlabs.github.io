// Local zero-egress SKILL.md creator preview controller.
// Performs zero network requests, executes zero scripts/commands from drafts,
// and updates the DOM strictly via textContent and createElement (zero HTML sinks).

import {
  LOCAL_SAMPLE_FIXTURES,
  buildLocalSkillDraft,
  calculateMonthlyShareEstimate,
  inspectSkillDocument,
  parseLocalSkillDraft,
} from '../skill-preview.mjs';

const state = {
  filename: 'SKILL.md',
  fileCount: 1,
  sourceBytes: null,
  lastInspection: null,
  lastDraft: null,
  revision: 0,
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function getElements() {
  return {
    form: document.querySelector('#creatorForm'),
    skillFile: document.querySelector('#skillFile'),
    skillSource: document.querySelector('#skillSource'),
    publisher: document.querySelector('#publisherInput'),
    version: document.querySelector('#versionInput'),
    license: document.querySelector('#licenseInput'),
    supportUrl: document.querySelector('#supportUrlInput'),
    rightsConfirmed: document.querySelector('#rightsConfirmed'),
    pricingFree: document.querySelector('#pricingFree'),
    pricingMonthly: document.querySelector('#pricingMonthly'),
    monthlyUsdWrap: document.querySelector('#monthlyUsdWrap'),
    monthlyUsd: document.querySelector('#monthlyUsdInput'),
    estGross: document.querySelector('#estGross'),
    estCommission: document.querySelector('#estCommission'),
    estPublisher: document.querySelector('#estPublisher'),
    estNotice: document.querySelector('#estNotice'),
    resetBtn: document.querySelector('#resetPreviewBtn'),
    exportDraftBtn: document.querySelector('#exportDraftBtn'),
    exportSkillBtn: document.querySelector('#exportSkillBtn'),
    importDraftFile: document.querySelector('#importDraftFile'),
    fixtureFreeBtn: document.querySelector('#loadFixtureFree'),
    fixturePaidBtn: document.querySelector('#loadFixturePaid'),
    fixtureInvalidBtn: document.querySelector('#loadFixtureInvalid'),
    statusBanner: document.querySelector('#previewStatus'),
    errorsRegion: document.querySelector('#validationErrors'),
    warningsRegion: document.querySelector('#validationWarnings'),
    metaList: document.querySelector('#parsedMetadata'),
    sourceInspector: document.querySelector('#sourceInspector'),
    draftJsonPreview: document.querySelector('#draftJsonPreview'),
  };
}

function readPricingMode(ui) {
  return ui.pricingMonthly && ui.pricingMonthly.checked ? 'monthly_usd' : 'free';
}

function updateLiveEstimate(ui) {
  const mode = readPricingMode(ui);
  if (ui.monthlyUsdWrap) {
    ui.monthlyUsdWrap.hidden = mode !== 'monthly_usd';
  }
  const est = calculateMonthlyShareEstimate(mode, ui.monthlyUsd ? ui.monthlyUsd.value : '');
  if (ui.estGross) ui.estGross.textContent = est.monthly_price_formatted + ' / mo';
  if (ui.estCommission) ui.estCommission.textContent = est.platform_commission_formatted + ' (15%)';
  if (ui.estPublisher) ui.estPublisher.textContent = est.estimated_publisher_share_formatted + ' (85% est.)';
  if (ui.estNotice) ui.estNotice.textContent = est.notice;
}

function renderMetaRow(label, value, chips = null) {
  const row = el('div', 'meta-row');
  row.append(el('dt', '', label));
  const dd = el('dd');
  if (Array.isArray(chips)) {
    const wrap = el('div', 'chip-list');
    for (const chip of chips) {
      wrap.append(el('span', 'chip', chip));
    }
    dd.append(wrap);
  } else {
    dd.textContent = value;
  }
  row.append(dd);
  return row;
}

function triggerLocalDownload(filename, contentText, mimeType) {
  const blob = new Blob([contentText], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderInspection(ui, inspection, draftBundle) {
  state.lastInspection = inspection;
  state.lastDraft = draftBundle;

  if (ui.errorsRegion) {
    const list = document.createDocumentFragment();
    for (const err of inspection.errors) {
      const li = el('li', 'alert-item');
      li.append(
        el('strong', '', err.code + ' (' + err.field + '): ' + err.message),
        el('span', 'fix', 'Correction: ' + err.correction),
      );
      list.append(li);
    }
    ui.errorsRegion.replaceChildren(list);
    ui.errorsRegion.hidden = inspection.errors.length === 0;
  }

  if (ui.warningsRegion) {
    const list = document.createDocumentFragment();
    for (const warn of inspection.warnings) {
      list.append(el('li', 'warn-item', warn.message));
    }
    ui.warningsRegion.replaceChildren(list);
    ui.warningsRegion.hidden = inspection.warnings.length === 0;
  }

  if (ui.sourceInspector) {
    ui.sourceInspector.textContent = inspection.source_utf8 || '(No SKILL.md loaded yet.)';
  }

  if (ui.metaList) {
    const rows = document.createDocumentFragment();
    rows.append(
      renderMetaRow('Draft status', inspection.valid ? 'Valid local draft (unpublished, local only, grants_readiness: false)' : 'Blocked until corrections are fixed (unpublished, local only)'),
      renderMetaRow('Plugin ID & Version', (inspection.metadata.plugin_id || '(incomplete)') + '@' + (inspection.metadata.version || '?')),
      renderMetaRow('File & Encoding', inspection.filename + ' · ' + inspection.encoding + ' · ' + inspection.byte_length + ' bytes'),
      renderMetaRow('Content SHA-256', inspection.content_sha256),
      renderMetaRow('Description', inspection.metadata.description || '(missing)'),
      renderMetaRow('License & Support URL', (inspection.metadata.license || '(missing)') + ' · ' + (inspection.metadata.support_url || '(missing)')),
      renderMetaRow('Requested Capabilities (Read-Only)', '', [...inspection.capabilities]),
      renderMetaRow('Platform Compatibility (decapod>=' + inspection.compatibility.min_decapod_version + ')', '', [...inspection.compatibility.targets]),
      renderMetaRow(
        'Proposed Commercial Terms (Estimate Only)',
        inspection.commercial.model === 'free'
          ? 'Free ($0.00/mo) · 0% commission · Estimate only'
          : inspection.commercial.monthly_price_formatted + '/mo USD · 15% commission (' +
              inspection.commercial.platform_commission_formatted + ') · 85% est. publisher share (' +
              inspection.commercial.estimated_publisher_share_formatted + ') · Estimate only, not accrued earnings or payout',
      ),
    );
    ui.metaList.replaceChildren(rows);
  }

  if (ui.draftJsonPreview) {
    ui.draftJsonPreview.textContent = draftBundle
      ? draftBundle.json
      : 'Fix all reported validation errors to generate a deterministic decapod.skill-draft.v1 local draft.';
  }

  if (ui.exportDraftBtn) ui.exportDraftBtn.disabled = !draftBundle;
  if (ui.exportSkillBtn) ui.exportSkillBtn.disabled = !inspection.source_utf8;

  if (ui.statusBanner) {
    ui.statusBanner.classList.remove('is-ok', 'is-error');
    if (inspection.valid && draftBundle) {
      ui.statusBanner.classList.add('is-ok');
      ui.statusBanner.textContent =
        'Valid local SKILL.md draft ready (' + inspection.metadata.plugin_id + '@' + inspection.metadata.version +
        ', ' + inspection.byte_length + ' UTF-8 bytes, ' + draftBundle.draft.draft_digest.slice(0, 19) +
        '). Stays local and unpublished; zero network requests made.';
    } else {
      ui.statusBanner.classList.add('is-error');
      ui.statusBanner.textContent =
        'Preview rejected with ' + inspection.errors.length +
        ' error(s). Review the specific corrections below. File stayed local with zero network requests.';
    }
  }
}

// Every edit or replacement invalidates both downloads, including pending work.
function invalidatePreview(ui, message = 'Changes pending. Inspect SKILL.md again before saving.') {
  state.lastInspection = null;
  state.lastDraft = null;
  if (ui.exportDraftBtn) ui.exportDraftBtn.disabled = true;
  if (ui.exportSkillBtn) ui.exportSkillBtn.disabled = true;
  if (ui.metaList) ui.metaList.replaceChildren();
  if (ui.errorsRegion) {
    ui.errorsRegion.replaceChildren();
    ui.errorsRegion.hidden = true;
  }
  if (ui.warningsRegion) {
    ui.warningsRegion.replaceChildren();
    ui.warningsRegion.hidden = true;
  }
  if (ui.sourceInspector) ui.sourceInspector.textContent = '';
  if (ui.draftJsonPreview) ui.draftJsonPreview.textContent = '';
  if (ui.statusBanner) {
    ui.statusBanner.classList.remove('is-ok', 'is-error');
    ui.statusBanner.textContent = message;
  }
  return ++state.revision;
}

async function runInspection(ui) {
  const revision = invalidatePreview(ui, 'Inspecting locally…');
  updateLiveEstimate(ui);
  const terms = {
    publisher: ui.publisher ? ui.publisher.value : '',
    version: ui.version ? ui.version.value : '',
    license: ui.license ? ui.license.value : '',
    support_url: ui.supportUrl ? ui.supportUrl.value : '',
    rights_confirmed: Boolean(ui.rightsConfirmed && ui.rightsConfirmed.checked),
    pricing_mode: readPricingMode(ui),
    monthly_usd: ui.monthlyUsd ? ui.monthlyUsd.value : '',
  };

  const inspection = await inspectSkillDocument({
    sourceText: ui.skillSource ? ui.skillSource.value : '',
    sourceBytes: state.sourceBytes,
    filename: state.filename,
    fileCount: state.fileCount,
    terms,
  });
  if (revision !== state.revision) return;

  const draftBundle = inspection.valid ? await buildLocalSkillDraft(inspection) : null;
  if (revision !== state.revision) return;
  renderInspection(ui, inspection, draftBundle);
  return { inspection, draftBundle };
}

function applyFixture(ui, fixtureKey) {
  const fixture = LOCAL_SAMPLE_FIXTURES[fixtureKey];
  if (!fixture) return;
  state.filename = fixture.filename;
  state.fileCount = 1;
  state.sourceBytes = new TextEncoder().encode(fixture.source);
  if (ui.skillFile) ui.skillFile.value = '';
  if (ui.skillSource) ui.skillSource.value = fixture.source;
  if (ui.publisher) ui.publisher.value = fixture.terms.publisher;
  if (ui.version) ui.version.value = fixture.terms.version;
  if (ui.license) ui.license.value = fixture.terms.license;
  if (ui.supportUrl) ui.supportUrl.value = fixture.terms.support_url;
  if (ui.rightsConfirmed) ui.rightsConfirmed.checked = Boolean(fixture.terms.rights_confirmed);
  if (fixture.terms.pricing_mode === 'monthly_usd') {
    if (ui.pricingMonthly) ui.pricingMonthly.checked = true;
    if (ui.monthlyUsd) ui.monthlyUsd.value = fixture.terms.monthly_usd;
  } else {
    if (ui.pricingFree) ui.pricingFree.checked = true;
    if (ui.monthlyUsd) ui.monthlyUsd.value = '';
  }
  runInspection(ui);
}

function resetPreview(ui) {
  ++state.revision;
  state.filename = 'SKILL.md';
  state.fileCount = 1;
  state.sourceBytes = null;
  state.lastInspection = null;
  state.lastDraft = null;
  if (ui.skillFile) ui.skillFile.value = '';
  if (ui.importDraftFile) ui.importDraftFile.value = '';
  if (ui.skillSource) ui.skillSource.value = '';
  if (ui.publisher) ui.publisher.value = '';
  if (ui.version) ui.version.value = '1.0.0';
  if (ui.license) ui.license.value = 'Apache-2.0';
  if (ui.supportUrl) ui.supportUrl.value = '';
  if (ui.rightsConfirmed) ui.rightsConfirmed.checked = false;
  if (ui.pricingFree) ui.pricingFree.checked = true;
  if (ui.monthlyUsd) ui.monthlyUsd.value = '';
  updateLiveEstimate(ui);
  if (ui.errorsRegion) {
    ui.errorsRegion.replaceChildren();
    ui.errorsRegion.hidden = true;
  }
  if (ui.warningsRegion) {
    ui.warningsRegion.replaceChildren();
    ui.warningsRegion.hidden = true;
  }
  if (ui.metaList) ui.metaList.replaceChildren();
  if (ui.sourceInspector) ui.sourceInspector.textContent = '(No SKILL.md loaded yet.)';
  if (ui.draftJsonPreview) ui.draftJsonPreview.textContent = 'Choose a local SKILL.md file, paste Markdown, or load an offline test fixture to generate a local unpublished draft.';
  if (ui.exportDraftBtn) ui.exportDraftBtn.disabled = true;
  if (ui.exportSkillBtn) ui.exportSkillBtn.disabled = true;
  if (ui.statusBanner) {
    ui.statusBanner.classList.remove('is-ok', 'is-error');
    ui.statusBanner.textContent = 'Preview reset. Choose a local SKILL.md file or paste text to inspect locally with zero network egress.';
  }
}

function init() {
  const ui = getElements();
  if (!ui.form) return;

  updateLiveEstimate(ui);

  ui.form.addEventListener('input', () => invalidatePreview(ui));
  ui.form.addEventListener('change', event => {
    if (event.target !== ui.skillFile && event.target !== ui.importDraftFile) {
      invalidatePreview(ui);
    }
  });
  ui.form.addEventListener('submit', event => {
    event.preventDefault();
    runInspection(ui);
  });

  if (ui.skillFile) {
    ui.skillFile.addEventListener('change', async () => {
      const files = ui.skillFile.files;
      if (!files || files.length === 0) return;
      const revision = invalidatePreview(ui, 'Reading SKILL.md locally…');
      state.sourceBytes = null;
      if (ui.skillSource) ui.skillSource.value = '';
      const first = files[0];
      const bytes = new Uint8Array(await first.arrayBuffer());
      if (revision !== state.revision) return;
      state.fileCount = files.length;
      state.filename = first.name || 'SKILL.md';
      state.sourceBytes = bytes;
      try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        if (ui.skillSource) ui.skillSource.value = text;
      } catch {
        if (ui.skillSource) ui.skillSource.value = '';
      }
      await runInspection(ui);
    });
  }

  if (ui.skillSource) {
    ui.skillSource.addEventListener('input', () => {
      state.fileCount = 1;
      state.sourceBytes = null;
      if (!/\.md$/i.test(state.filename)) state.filename = 'SKILL.md';
    });
  }

  for (const input of [ui.pricingFree, ui.pricingMonthly, ui.monthlyUsd]) {
    if (input) {
      input.addEventListener('input', () => updateLiveEstimate(ui));
      input.addEventListener('change', () => updateLiveEstimate(ui));
    }
  }

  if (ui.fixtureFreeBtn) ui.fixtureFreeBtn.addEventListener('click', () => applyFixture(ui, 'free'));
  if (ui.fixturePaidBtn) ui.fixturePaidBtn.addEventListener('click', () => applyFixture(ui, 'paid'));
  if (ui.fixtureInvalidBtn) ui.fixtureInvalidBtn.addEventListener('click', () => applyFixture(ui, 'invalid'));
  if (ui.resetBtn) ui.resetBtn.addEventListener('click', () => resetPreview(ui));

  if (ui.exportDraftBtn) {
    ui.exportDraftBtn.addEventListener('click', () => {
      if (!state.lastDraft) return;
      triggerLocalDownload(state.lastDraft.filename, state.lastDraft.json, 'application/json;charset=utf-8');
      if (ui.statusBanner) {
        ui.statusBanner.classList.remove('is-error');
        ui.statusBanner.classList.add('is-ok');
        ui.statusBanner.textContent =
          'Saved local draft file "' + state.lastDraft.filename + '" to your machine. Draft stays local and unpublished with zero network transmission.';
      }
    });
  }

  if (ui.exportSkillBtn) {
    ui.exportSkillBtn.addEventListener('click', () => {
      if (!state.lastInspection || !state.lastInspection.source_utf8) return;
      triggerLocalDownload(state.lastInspection.filename || 'SKILL.md', state.lastInspection.source_utf8, 'text/markdown;charset=utf-8');
      if (ui.statusBanner) {
        ui.statusBanner.classList.remove('is-error');
        ui.statusBanner.classList.add('is-ok');
        ui.statusBanner.textContent =
          'Saved exact UTF-8 "' + (state.lastInspection.filename || 'SKILL.md') + '" locally with zero network transmission.';
      }
    });
  }

  if (ui.importDraftFile) {
    ui.importDraftFile.addEventListener('change', async () => {
      const files = ui.importDraftFile.files;
      if (!files || files.length !== 1) return;
      const revision = invalidatePreview(ui, 'Verifying draft locally…');
      try {
        const verified = await parseLocalSkillDraft(await files[0].text());
        if (revision !== state.revision) return;
        const meta = verified.draft.metadata;
        const terms = verified.draft.commercial_terms;
        state.filename = verified.draft.skill.filename;
        state.fileCount = 1;
        state.sourceBytes = new TextEncoder().encode(verified.draft.skill.source_utf8);
        if (ui.skillSource) ui.skillSource.value = verified.draft.skill.source_utf8;
        if (ui.publisher) ui.publisher.value = meta.publisher;
        if (ui.version) ui.version.value = meta.version;
        if (ui.license) ui.license.value = meta.license;
        if (ui.supportUrl) ui.supportUrl.value = meta.support_url;
        if (ui.rightsConfirmed) ui.rightsConfirmed.checked = Boolean(meta.rights_confirmed);
        if (terms.model === 'monthly_usd') {
          if (ui.pricingMonthly) ui.pricingMonthly.checked = true;
          if (ui.monthlyUsd) ui.monthlyUsd.value = (terms.monthly_price_cents / 100).toFixed(2);
        } else {
          if (ui.pricingFree) ui.pricingFree.checked = true;
          if (ui.monthlyUsd) ui.monthlyUsd.value = '';
        }
        updateLiveEstimate(ui);
        renderInspection(ui, verified.inspection, {
          draft: verified.draft,
          json: verified.json,
          filename: meta.plugin_id + '-' + meta.version + '.skill-draft.json',
        });
        if (ui.statusBanner) {
          ui.statusBanner.classList.remove('is-error');
          ui.statusBanner.classList.add('is-ok');
          ui.statusBanner.textContent =
            'Verified local draft round-trip (' + verified.draft.draft_digest.slice(0, 19) + '). Exact UTF-8 bytes and canonical digest matched locally.';
        }
      } catch (err) {
        if (revision !== state.revision) return;
        if (ui.statusBanner) {
          ui.statusBanner.classList.remove('is-ok');
          ui.statusBanner.classList.add('is-error');
          ui.statusBanner.textContent =
            'Rejected local draft JSON (' + (err instanceof Error ? err.message : 'invalid_skill_draft_json') + '). Use an unmodified decapod.skill-draft.v1 file.';
        }
      }
    });
  }

  globalThis.__DECAPOD_SKILL_CREATOR_PREVIEW = Object.freeze({
    getState: () => ({
      filename: state.filename,
      valid: Boolean(state.lastInspection && state.lastInspection.valid),
      content_sha256: state.lastInspection ? state.lastInspection.content_sha256 : null,
      draft_digest: state.lastDraft ? state.lastDraft.draft.draft_digest : null,
      error_codes: state.lastInspection ? state.lastInspection.errors.map(e => e.code) : [],
    }),
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}
