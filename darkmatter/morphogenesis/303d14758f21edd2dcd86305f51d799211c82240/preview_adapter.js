// Copyright (c) DecapodLabs. All rights reserved. Proprietary and confidential.
// Deterministic Non-Customer Signed-Out Preview Adapter (darkmatter.superstructure.host.v1).
// Supplies a rich multi-region architectural reference specimen rendered through the
// exact WebGL2 Cook-Torrance GGX PBR Superstructure engine with zero network fetches
// and zero customer data.

import { evaluateReasoningLocal, formatExprFormula, formatPlainEnglishQuestion } from './reasoning_algebra.js';
import { SPATIAL_QUESTIONS } from './spatial_query.js';

export const PREVIEW_ADAPTER_ID = 'signed_out_preview';
export const PREVIEW_DISCLOSURE_LABEL = 'Preview · Reference Architecture (Non-Customer)';

const PREVIEW_REPOS = Object.freeze([
  {
    id: 'ref-observatory-core',
    name: 'Observatory Core (Preview)',
    label: 'Observatory Core (Preview)',
    branch: 'main',
    posture: 'preview',
    freshness: 'reference',
    description: 'Non-customer reference architecture specimen.',
  },
  {
    id: 'ref-telemetry-mesh',
    name: 'Telemetry Mesh (Preview)',
    label: 'Telemetry Mesh (Preview)',
    branch: 'main',
    posture: 'preview',
    freshness: 'reference',
    description: 'Secondary non-customer ecosystem specimen.',
  },
]);

const PREVIEW_COMMITS = Object.freeze([
  {
    index: 0,
    sha: '1000000000000000000000000000000000000001',
    short_sha: '1000001',
    is_genesis: true,
    is_head: false,
    governed_count: 5,
    timestamp: '2026-01-12T09:00:00Z',
    subject: 'chore(preview): initialize reference kernel and storage boundaries',
  },
  {
    index: 1,
    sha: '2000000000000000000000000000000000000002',
    short_sha: '2000002',
    is_genesis: false,
    is_head: false,
    governed_count: 5,
    timestamp: '2026-02-04T14:20:00Z',
    subject: 'feat(preview): add domain scheduler and verification contract',
  },
  {
    index: 2,
    sha: '3000000000000000000000000000000000000003',
    short_sha: '3000003',
    is_genesis: false,
    is_head: false,
    governed_count: 5,
    timestamp: '2026-03-18T11:10:00Z',
    subject: 'feat(preview): wire HTTP interface gateway and projection cache',
  },
  {
    index: 3,
    sha: '4000000000000000000000000000000000000004',
    short_sha: '4000004',
    is_genesis: false,
    is_head: false,
    governed_count: 5,
    timestamp: '2026-04-27T16:45:00Z',
    subject: 'feat(preview): add spatial surface shell and policy auditor',
  },
  {
    index: 4,
    sha: '5000000000000000000000000000000000000005',
    short_sha: '5000005',
    is_genesis: false,
    is_head: true,
    governed_count: 5,
    timestamp: '2026-05-15T18:30:00Z',
    subject: 'feat(preview): verify reference architecture proofs across all layers',
  },
]);

function buildPreviewComponents(repoId, revIdx) {
  const isMeshRepo = repoId === 'ref-telemetry-mesh';
  const scope = isMeshRepo ? 'preview/telemetry-mesh' : 'preview/observatory-core';
  const baseDefs = isMeshRepo
    ? [
        { id: 'pkg/ingest', name: 'pkg/ingest', layer: 'interface', language: 'go', files: 6, bytes: 24200, minRev: 0, changeAt: 3, inCycle: false },
        { id: 'pkg/normalize', name: 'pkg/normalize', layer: 'domain', language: 'go', files: 8, bytes: 31800, minRev: 0, changeAt: 4, inCycle: false },
        { id: 'pkg/store', name: 'pkg/store', layer: 'data', language: 'go', files: 5, bytes: 21400, minRev: 0, changeAt: 2, inCycle: false },
        { id: 'pkg/policy', name: 'pkg/policy', layer: 'governance', language: 'go', files: 4, bytes: 15600, minRev: 1, changeAt: 4, inCycle: false },
        { id: 'pkg/relay', name: 'pkg/relay', layer: 'surface', language: 'go', files: 5, bytes: 18900, minRev: 2, changeAt: 4, inCycle: false },
        { id: 'pkg/verify', name: 'pkg/verify', layer: 'verification', language: 'go', files: 4, bytes: 14100, minRev: 1, changeAt: 4, inCycle: false },
      ]
    : [
        { id: 'kernel/policy', name: 'kernel/policy', layer: 'governance', language: 'rust', files: 6, bytes: 26400, minRev: 0, changeAt: 4, inCycle: false },
        { id: 'kernel/ledger', name: 'kernel/ledger', layer: 'data', language: 'rust', files: 9, bytes: 41200, minRev: 0, changeAt: 2, inCycle: false },
        { id: 'kernel/cache', name: 'kernel/cache', layer: 'data', language: 'rust', files: 5, bytes: 19800, minRev: 2, changeAt: 3, inCycle: false },
        { id: 'domain/planner', name: 'domain/planner', layer: 'domain', language: 'rust', files: 11, bytes: 52400, minRev: 0, changeAt: 4, inCycle: false },
        { id: 'domain/graph', name: 'domain/graph', layer: 'domain', language: 'rust', files: 10, bytes: 48600, minRev: 0, changeAt: 4, inCycle: true },
        { id: 'domain/metrics', name: 'domain/metrics', layer: 'domain', language: 'rust', files: 7, bytes: 33100, minRev: 1, changeAt: 4, inCycle: true },
        { id: 'api/gateway', name: 'api/gateway', layer: 'interface', language: 'go', files: 8, bytes: 36900, minRev: 2, changeAt: 4, inCycle: false },
        { id: 'api/contracts', name: 'api/contracts', layer: 'interface', language: 'go', files: 6, bytes: 22500, minRev: 1, changeAt: 3, inCycle: false },
        { id: 'surface/canvas', name: 'surface/canvas', layer: 'surface', language: 'javascript', files: 7, bytes: 44300, minRev: 3, changeAt: 4, inCycle: false },
        { id: 'surface/inspector', name: 'surface/inspector', layer: 'surface', language: 'javascript', files: 5, bytes: 24900, minRev: 3, changeAt: 4, inCycle: false },
        { id: 'verify/conformance', name: 'verify/conformance', layer: 'verification', language: 'go', files: 6, bytes: 28700, minRev: 1, changeAt: 4, inCycle: false },
        { id: 'specs/architecture', name: 'specs/architecture', layer: 'governance', language: 'markdown', files: 4, bytes: 16200, minRev: 0, changeAt: 4, inCycle: false },
      ];

  const growthScale = 0.72 + (revIdx / 4) * 0.28;
  return baseDefs
    .filter((d) => d.minRev <= revIdx)
    .map((d) => {
      let changeKind = 'unchanged';
      if (d.minRev === revIdx && revIdx > 0) changeKind = 'added';
      else if (d.changeAt === revIdx) changeKind = 'modified';
      const scaledBytes = Math.round(d.bytes * growthScale);
      return {
        id: d.id,
        canonical_id: `${scope}::${d.id}`,
        name: d.name,
        path: d.id,
        layer: d.layer,
        language: d.language,
        file_count: d.files,
        source_bytes: scaledBytes,
        delta_files: changeKind === 'added' ? d.files : (changeKind === 'modified' ? 1 : 0),
        delta_bytes: changeKind === 'added' ? scaledBytes : (changeKind === 'modified' ? Math.round(scaledBytes * 0.08) : 0),
        change_kind: changeKind,
        correspondence_basis: 'exact_path',
        in_cycle: Boolean(d.inCycle && revIdx >= 2),
        interfaces: [`${d.id}/contract`],
        files: [
          `${d.id}/index.${d.language === 'rust' ? 'rs' : (d.language === 'go' ? 'go' : (d.language === 'markdown' ? 'md' : 'js'))}`,
          `${d.id}/model.${d.language === 'rust' ? 'rs' : (d.language === 'go' ? 'go' : (d.language === 'markdown' ? 'md' : 'js'))}`,
        ],
      };
    });
}

function buildPreviewEdges(repoId, comps, revIdx) {
  const scope = repoId === 'ref-telemetry-mesh' ? 'preview/telemetry-mesh' : 'preview/observatory-core';
  const present = new Set(comps.map((c) => c.id));
  const rawEdges = repoId === 'ref-telemetry-mesh'
    ? [
        ['pkg/ingest', 'pkg/normalize', 'import', false],
        ['pkg/normalize', 'pkg/store', 'import', false],
        ['pkg/normalize', 'pkg/policy', 'import', false],
        ['pkg/relay', 'pkg/normalize', 'import', false],
        ['pkg/verify', 'pkg/policy', 'import', false],
        ['pkg/verify', 'pkg/store', 'import', false],
      ]
    : [
        ['domain/planner', 'kernel/policy', 'import', false],
        ['domain/planner', 'kernel/ledger', 'import', false],
        ['domain/graph', 'kernel/ledger', 'import', false],
        ['domain/graph', 'domain/metrics', 'import', revIdx >= 2],
        ['domain/metrics', 'domain/graph', 'import', revIdx >= 2],
        ['domain/metrics', 'kernel/cache', 'import', false],
        ['api/gateway', 'domain/planner', 'import', false],
        ['api/gateway', 'domain/graph', 'import', false],
        ['api/gateway', 'api/contracts', 'import', false],
        ['api/contracts', 'kernel/policy', 'import', false],
        ['surface/canvas', 'api/gateway', 'import', false],
        ['surface/canvas', 'surface/inspector', 'import', false],
        ['surface/inspector', 'api/contracts', 'import', false],
        ['verify/conformance', 'domain/planner', 'import', false],
        ['verify/conformance', 'api/gateway', 'import', false],
        ['specs/architecture', 'kernel/policy', 'spec_ref', false],
        ['specs/architecture', 'domain/planner', 'spec_ref', false],
        ['specs/architecture', 'api/gateway', 'spec_ref', false],
      ];

  return rawEdges
    .filter(([from, to]) => present.has(from) && present.has(to))
    .map(([from, to, kind, inCycle], i) => ({
      edge_id: `prev-edge-${i + 1}`,
      from_canonical_id: `${scope}::${from}`,
      to_canonical_id: `${scope}::${to}`,
      edge_kind: kind,
      basis: kind === 'spec_ref' ? 'spec_reference' : 'explicit_fk',
      in_cycle: Boolean(inCycle),
      change_kind: revIdx >= 3 && i >= rawEdges.length - 4 ? 'added' : 'unchanged',
      evidence_refs: [`${from} -> ${to}`],
    }));
}

function buildPreviewMetrics(repoId, comps, edges, compareRev) {
  const scope = repoId === 'ref-telemetry-mesh' ? 'preview/telemetry-mesh' : 'preview/observatory-core';
  const buildStratum = (includeSpecRef) => {
    const activeEdges = edges.filter((e) => includeSpecRef || e.edge_kind !== 'spec_ref');
    const inDeg = new Map();
    const outDeg = new Map();
    for (const c of comps) {
      inDeg.set(c.canonical_id, 0);
      outDeg.set(c.canonical_id, 0);
    }
    for (const e of activeEdges) {
      outDeg.set(e.from_canonical_id, (outDeg.get(e.from_canonical_id) || 0) + 1);
      inDeg.set(e.to_canonical_id, (inDeg.get(e.to_canonical_id) || 0) + 1);
    }
    const maxDeg = Math.max(1, ...comps.map((c) => (inDeg.get(c.canonical_id) || 0) + (outDeg.get(c.canonical_id) || 0)));
    const modules = comps.map((c) => {
      const ca = inDeg.get(c.canonical_id) || 0;
      const ce = outDeg.get(c.canonical_id) || 0;
      const instability = (ca + ce) > 0 ? Number((ce / (ca + ce)).toFixed(3)) : null;
      const centrality = Number((((ca * 1.4 + ce * 0.7) / (maxDeg * 1.6))).toFixed(3));
      return {
        id: c.id,
        canonical_id: c.canonical_id,
        layer: c.layer,
        ca,
        ce,
        instability,
        cb_dir: Math.min(1, centrality),
        cb_undir: Math.min(1, Number((centrality * 1.08).toFixed(3))),
        in_scc: Boolean(c.in_cycle),
        source_bytes: c.source_bytes,
      };
    });
    const byCid = new Map(modules.map((m) => [m.canonical_id, m]));
    const sdpViolations = [];
    for (const e of activeEdges) {
      const mf = byCid.get(e.from_canonical_id);
      const mt = byCid.get(e.to_canonical_id);
      if (mf && mt && mf.instability !== null && mt.instability !== null && mt.instability - mf.instability > 0.15) {
        sdpViolations.push({
          from: mf.id,
          to: mt.id,
          edge_kind: e.edge_kind,
          i_from: mf.instability,
          i_to: mt.instability,
          delta_i: Number((mt.instability - mf.instability).toFixed(3)),
        });
      }
    }
    const v = comps.length;
    const eUndir = activeEdges.length;
    return {
      v,
      e_undir: eUndir,
      beta_1: Math.max(0, eUndir - v + 1),
      triangles: activeEdges.some((e) => e.in_cycle) ? 1 : 0,
      hhi_in: 0.142,
      q_opt: 0.418,
      modules,
      sdp_violations: sdpViolations,
    };
  };

  const verifiedIds = comps.filter((c) => c.layer === 'governance' || c.layer === 'data' || c.layer === 'verification').map((c) => c.canonical_id);
  const unprovenIds = comps.filter((c) => c.layer === 'surface' || c.layer === 'interface').map((c) => c.canonical_id);
  const staleIds = comps.filter((c) => c.in_cycle).map((c) => c.canonical_id);
  const untouchedIds = comps
    .filter((c) => !verifiedIds.includes(c.canonical_id) && !unprovenIds.includes(c.canonical_id) && !staleIds.includes(c.canonical_id))
    .map((c) => c.canonical_id);

  const codeGraph = buildStratum(false);
  const fullGraph = buildStratum(true);

  return {
    schema_version: 'darkmatter.metrics.v1',
    repo_scope: scope,
    code_graph: codeGraph,
    full_graph: fullGraph,
    four_reality: {
      verified_current: { count: verifiedIds.length, entity_ids: verifiedIds },
      observed_unproven: { count: unprovenIds.length, entity_ids: unprovenIds },
      proven_stale: { count: staleIds.length, entity_ids: staleIds },
      intended_unobserved: { count: 0, entity_ids: [] },
      potential_untouched: { count: untouchedIds.length, entity_ids: untouchedIds },
      unobserved_knowledge_boundary: { count: 0, entity_ids: [] },
    },
    structural_diff: compareRev
      ? {
          delta_beta_1: 1,
          delta_triangles: 1,
          delta_q_opt: 0.042,
          delta_hhi_in: -0.018,
          delta_sdp: codeGraph.sdp_violations.length,
        }
      : null,
  };
}

function buildPreviewGovernanceScene(repoId, comps) {
  const scope = repoId === 'ref-telemetry-mesh' ? 'preview/telemetry-mesh' : 'preview/observatory-core';
  const anchorComp = comps[0]?.id || 'kernel/policy';
  const secondComp = comps[3]?.id || comps[1]?.id || 'domain/planner';
  const thirdComp = comps[6]?.id || comps[2]?.id || 'api/gateway';

  const entities = [
    {
      canonical_id: `${scope}::intent::ref-arch-1`,
      key: { kind: 'intent', id: 'intent_ref_arch', repo_scope: scope },
      label: 'Reference Architecture Contract',
      subtitle: 'Preview reference intent · read-only',
      stratum: 'seed',
      authority: 'authored_input',
      coverage: 'observed',
      epistemic_state: 'verified',
      epistemic_flags: [],
      provenance: { carrier: 'preview_reference', source_location: 'specs/architecture', primary_key: 'intent_ref_arch' },
      fields: { proof_applicability: 'currently_applicable', component_id: anchorComp },
    },
    {
      canonical_id: `${scope}::task::ref-task-1`,
      key: { kind: 'task', id: 'task_ref_planner', repo_scope: scope },
      label: 'Planner Deterministic Layout Proof',
      subtitle: 'Verified reference task',
      stratum: 'growth',
      authority: 'authoritative_operational',
      coverage: 'observed',
      epistemic_state: 'verified',
      epistemic_flags: [],
      provenance: { carrier: 'preview_reference', source_location: secondComp, primary_key: 'task_ref_planner' },
      fields: { status: 'done', proof_applicability: 'currently_applicable', component_id: secondComp },
    },
    {
      canonical_id: `${scope}::task::ref-task-2`,
      key: { kind: 'task', id: 'task_ref_gateway', repo_scope: scope },
      label: 'Gateway Contract Boundary Check',
      subtitle: 'Awaiting fresh proof verification',
      stratum: 'growth',
      authority: 'authoritative_operational',
      coverage: 'observed',
      epistemic_state: 'stale',
      epistemic_flags: ['unverified'],
      provenance: { carrier: 'preview_reference', source_location: thirdComp, primary_key: 'task_ref_gateway' },
      fields: { status: 'in_progress', proof_applicability: 'unverified', component_id: thirdComp },
    },
    {
      canonical_id: `${scope}::verification::ref-proof-1`,
      key: { kind: 'verification', id: 'proof_ref_suite', repo_scope: scope },
      label: 'Reference Conformance Proof',
      subtitle: 'Current at preview HEAD',
      stratum: 'living_object',
      authority: 'assertion',
      coverage: 'observed',
      epistemic_state: 'verified',
      epistemic_flags: [],
      provenance: { carrier: 'preview_reference', source_location: 'verify/conformance', primary_key: 'proof_ref_suite' },
      fields: { proof_applicability: 'currently_applicable', component_id: anchorComp },
    },
  ];

  const edges = [
    {
      edge_id: 'prev-gov-e1',
      from_canonical_id: entities[1].canonical_id,
      to_canonical_id: entities[0].canonical_id,
      edge_kind: 'implements',
      basis: 'explicit_fk',
      in_cycle: false,
      change_kind: 'unchanged',
    },
    {
      edge_id: 'prev-gov-e2',
      from_canonical_id: entities[2].canonical_id,
      to_canonical_id: entities[0].canonical_id,
      edge_kind: 'implements',
      basis: 'explicit_fk',
      in_cycle: false,
      change_kind: 'unchanged',
    },
    {
      edge_id: 'prev-gov-e3',
      from_canonical_id: entities[3].canonical_id,
      to_canonical_id: entities[1].canonical_id,
      edge_kind: 'verifies',
      basis: 'explicit_fk',
      in_cycle: false,
      change_kind: 'unchanged',
    },
  ];

  return {
    schema_version: 'darkmatter.scene.v1',
    observed_at: '2026-05-15T18:30:00Z',
    source: {
      mode: 'preview_reference',
      snapshot_id: PREVIEW_COMMITS[PREVIEW_COMMITS.length - 1].sha,
      repo_scope: scope,
      repository_name: repoId === 'ref-telemetry-mesh' ? 'Telemetry Mesh (Preview)' : 'Observatory Core (Preview)',
      branch: 'main',
      observed_head_sha: PREVIEW_COMMITS[PREVIEW_COMMITS.length - 1].sha,
      read_only: true,
      coverage: 'observed',
    },
    logical_contract: { abi_version: 'preview.v1', table_count: 6 },
    entities,
    edges,
    events: [
      { seq: 1, stream: 'governance', event_type: 'intent.created', subject_canonical_id: entities[0].canonical_id, timestamp: '2026-01-12T09:05:00Z' },
      { seq: 2, stream: 'governance', event_type: 'task.claimed', subject_canonical_id: entities[1].canonical_id, timestamp: '2026-02-04T14:25:00Z' },
      { seq: 3, stream: 'governance', event_type: 'proof.verified', subject_canonical_id: entities[3].canonical_id, timestamp: '2026-05-15T18:28:00Z' },
    ],
    event_streams: [{ stream: 'governance', min_seq: 1, max_seq: 3 }],
    collections: [
      { table: 'intents', coverage: 'observed', returned_rows: 1, total_rows: 1 },
      { table: 'tasks', coverage: 'observed', returned_rows: 2, total_rows: 2 },
      { table: 'verifications', coverage: 'observed', returned_rows: 1, total_rows: 1 },
    ],
    findings: [],
  };
}

export function createPreviewAdapter({ hostMenuActions = [] } = {}) {
  const actionsList = Array.isArray(hostMenuActions) ? hostMenuActions : [];

  function resolveCommitIndex(rev) {
    if (!rev || rev === 'HEAD') return PREVIEW_COMMITS.length - 1;
    const exact = PREVIEW_COMMITS.findIndex((c) => c.sha === rev || c.short_sha === rev);
    return exact >= 0 ? exact : PREVIEW_COMMITS.length - 1;
  }

  function resolveRepoId(repoId) {
    return PREVIEW_REPOS.some((r) => r.id === repoId) ? repoId : PREVIEW_REPOS[0].id;
  }

  return {
    id: PREVIEW_ADAPTER_ID,
    surface: 'signed_out_preview',
    sourceFree: true,
    localExecutionAvailable: false,

    getCapabilities() {
      return {
        surface: 'signed_out_preview',
        label: PREVIEW_DISCLOSURE_LABEL,
        shortLabel: 'Preview',
        detail: 'Deterministic non-customer reference architecture rendered locally in WebGL2 with zero network fetches.',
        sourceFree: true,
        localExecutionAvailable: false,
        amnionStatus: 'preview_only',
        cloudStatus: 'preview_reference',
        classicViewHref: null,
        canInitializeRepo: false,
      };
    },

    getHostMenuActions() {
      return typeof actionsList === 'function' ? actionsList() : [...actionsList];
    },

    async fetchHealth() {
      return {
        status: 'ok',
        version: '5.0.0',
        mode: 'preview',
        amnion_enabled: false,
        cloud_connect_enabled: false,
        disclosure: PREVIEW_DISCLOSURE_LABEL,
      };
    },

    async fetchRepositories() {
      return { repositories: PREVIEW_REPOS.map((r) => ({ ...r })) };
    },

    async fetchCloudStatus() {
      return {
        authenticated: false,
        connected: false,
        mode: 'signed_out_preview',
        detail: PREVIEW_DISCLOSURE_LABEL,
      };
    },

    async fetchCodebaseHistory({ repoId } = {}) {
      const rid = resolveRepoId(repoId);
      const head = PREVIEW_COMMITS[PREVIEW_COMMITS.length - 1];
      return {
        repository: rid,
        pinned_head_sha: head.sha,
        total_governed_commits: PREVIEW_COMMITS.length,
        anchor: {
          anchor_short_sha: PREVIEW_COMMITS[0].short_sha,
          basis: 'preview_reference_genesis',
          confidence: 'deterministic_fixture',
          history_completeness: 'complete_reference',
          governed_commit_count: PREVIEW_COMMITS.length,
          pre_decapod_commit_count: 0,
          is_shallow: false,
          disclosure: PREVIEW_DISCLOSURE_LABEL,
        },
        overview_samples: PREVIEW_COMMITS.map((c) => ({ ...c })),
        commits: PREVIEW_COMMITS.map((c) => ({ ...c })),
      };
    },

    // --- v5 Spatial Workspace: deterministic source-free epoch metadata ---
    // Preview never exposes file source, patches, or symbols (sourceFree); the
    // workspace discloses those capabilities as unavailable on this surface.
    async fetchEpochIndex({ repoId } = {}) {
      const rid = resolveRepoId(repoId);
      const head = PREVIEW_COMMITS[PREVIEW_COMMITS.length - 1];
      return {
        schema_version: 'darkmatter.workspace.epochs.v1',
        repository: rid,
        head_sha: head.sha,
        head_short: head.short_sha,
        anchor_sha: PREVIEW_COMMITS[0].sha,
        anchor_included: true,
        total_governed_commits_exact: PREVIEW_COMMITS.length,
        total_indexed_commits: PREVIEW_COMMITS.length,
        coverage_ratio: 1,
        epoch_count: PREVIEW_COMMITS.length,
        epochs: PREVIEW_COMMITS.map((c, idx) => {
          const comps = buildPreviewComponents(rid, idx);
          const touched = comps.filter((x) => x.change_kind !== 'unchanged' || idx === 0);
          return {
            epoch_id: `epoch_preview_${String(idx + 1).padStart(2, '0')}_${c.short_sha}`,
            index: idx,
            label: `E${String(idx + 1).padStart(2, '0')} · ${c.timestamp.slice(0, 10)}`,
            date_start: c.timestamp,
            date_end: c.timestamp,
            from_sha: c.sha,
            from_short: c.short_sha,
            to_sha: c.sha,
            to_short: c.short_sha,
            commit_count: 1,
            checkpoint_count: 1,
            pr_linked_count: 0,
            unlinked_count: 0,
            authors_count: 1,
            files_touched_count: touched.reduce((s, x) => s + (x.delta_files || x.file_count || 0), 0),
            touches_specs: idx === 0 || idx === PREVIEW_COMMITS.length - 1,
            touches_governance: true,
            epistemic_class: 'governed_checkpoint_with_specs',
            headline: c.subject,
            genesis_subject: c.subject,
            contains_anchor: idx === 0,
            top_components: touched.slice(0, 12).map((x) => ({ component_id: x.canonical_id, files_touched: x.delta_files || x.file_count })),
            component_ids: touched.slice(0, 12).map((x) => x.canonical_id),
            source_clock_span: `${c.timestamp.slice(0, 10)} .. ${c.timestamp.slice(0, 10)}`,
            governance_clock_latest: c.timestamp,
          };
        }),
        contributions: [],
        file_details: {},
        coverage: { disclosure: PREVIEW_DISCLOSURE_LABEL },
      };
    },

    async fetchEpochDetail({ repoId, epochId } = {}) {
      const rid = resolveRepoId(repoId);
      const idx = PREVIEW_COMMITS.findIndex((c, i) => `epoch_preview_${String(i + 1).padStart(2, '0')}_${c.short_sha}` === epochId);
      if (idx < 0) return { error: 'epoch_not_found' };
      const c = PREVIEW_COMMITS[idx];
      const headComps = buildPreviewComponents(rid, PREVIEW_COMMITS.length - 1);
      const cur = new Map(buildPreviewComponents(rid, idx).map((x) => [x.id, x]));
      const prev = new Map((idx > 0 ? buildPreviewComponents(rid, idx - 1) : []).map((x) => [x.id, x]));
      const summary = { absent_at_epoch: 0, born_in_epoch: 0, transformed_in_epoch: 0, preexisting_unchanged: 0, total_head_components: headComps.length };
      const componentStates = {};
      for (const h of headComps) {
        const a = cur.get(h.id);
        const p = prev.get(h.id);
        let status = 'preexisting_unchanged';
        if (!a) status = 'absent_at_epoch';
        else if (!p) status = 'born_in_epoch';
        else if (a.change_kind !== 'unchanged') status = 'transformed_in_epoch';
        summary[status] += 1;
        componentStates[h.id] = {
          canonical_id: h.canonical_id,
          component_id: h.id,
          status,
          files_at_epoch: a ? a.file_count : 0,
          bytes_at_epoch: a ? a.source_bytes : 0,
          files_at_prev: p ? p.file_count : 0,
          bytes_at_prev: p ? p.source_bytes : 0,
          files_at_head: h.file_count,
          bytes_at_head: h.source_bytes,
          files_delta_from_prev: (a ? a.file_count : 0) - (p ? p.file_count : 0),
          bytes_delta_from_prev: (a ? a.source_bytes : 0) - (p ? p.source_bytes : 0),
          scale_ratio_vs_head: a ? Math.min(1.35, Math.max(0.32, Number((a.source_bytes / Math.max(1, h.source_bytes)).toFixed(3)))) : 0,
          resolved_units_touching: 0,
          checkpoints_touching: 0,
          unlinked_touching: 0,
          attribution_class: status === 'absent_at_epoch' ? 'absent_at_epoch' : status === 'preexisting_unchanged' ? 'pre_window_baseline' : 'governed_checkpoint_with_specs',
        };
      }
      return {
        schema_version: 'darkmatter.workspace.epoch_detail.v1',
        repo_key: rid,
        epoch_id: epochId,
        index: idx,
        label: `E${String(idx + 1).padStart(2, '0')} · ${c.timestamp.slice(0, 10)}`,
        from_sha: c.sha,
        from_short: c.short_sha,
        to_sha: c.sha,
        to_short: c.short_sha,
        date_start: c.timestamp,
        date_end: c.timestamp,
        total_commits_in_epoch: 1,
        resolved_commits_count: 1,
        bounded_sampled: false,
        contributions: [],
        architecture_transformation: {
          schema_version: 'darkmatter.workspace.epoch_arch.v1',
          repo_key: rid,
          epoch_id: epochId,
          revision_sha: c.sha,
          revision_short: c.short_sha,
          prev_revision_sha: idx > 0 ? PREVIEW_COMMITS[idx - 1].sha : null,
          prev_revision_short: idx > 0 ? PREVIEW_COMMITS[idx - 1].short_sha : null,
          coverage_mode: 'full_dag_ancestry',
          first_parent_commits_in_epoch: 1,
          full_dag_commits_in_epoch: 1,
          summary,
          component_states: componentStates,
          epistemic_disclosure: `${PREVIEW_DISCLOSURE_LABEL}: deterministic reference epochs, not customer history.`,
        },
        coverage_disclosure: `${PREVIEW_DISCLOSURE_LABEL}: deterministic reference epochs, not customer history.`,
      };
    },

    async fetchCodebaseMesh({ repoId, rev = 'HEAD', compare = '' } = {}) {
      const rid = resolveRepoId(repoId);
      const revIdx = resolveCommitIndex(rev);
      const commit = PREVIEW_COMMITS[revIdx];
      const comps = buildPreviewComponents(rid, revIdx);
      const edges = buildPreviewEdges(rid, comps, revIdx);
      const repoMeta = PREVIEW_REPOS.find((r) => r.id === rid) || PREVIEW_REPOS[0];
      return {
        schema_version: 'darkmatter.codebase_mesh.v1',
        generated_at: commit.timestamp,
        repository: repoMeta.name,
        repo_scope: rid === 'ref-telemetry-mesh' ? 'preview/telemetry-mesh' : 'preview/observatory-core',
        default_branch: 'main',
        revision: { ...commit },
        compare_revision: compare ? { ...PREVIEW_COMMITS[resolveCommitIndex(compare)] } : null,
        anchor: {
          anchor_short_sha: PREVIEW_COMMITS[0].short_sha,
          basis: 'preview_reference_genesis',
          confidence: 'deterministic_fixture',
          history_completeness: 'complete_reference',
          governed_commit_count: PREVIEW_COMMITS.length,
          pre_decapod_commit_count: 0,
          is_shallow: false,
          disclosure: PREVIEW_DISCLOSURE_LABEL,
        },
        coverage: {
          analyzed_source_files: comps.reduce((acc, c) => acc + c.file_count, 0),
          total_tree_entries: comps.reduce((acc, c) => acc + c.file_count, 0) + 4,
          excluded_binary_files: 0,
          excluded_vendor_files: 0,
          excluded_generated_files: 2,
          edge_status: 'recorded',
        },
        components: comps,
        edges,
      };
    },

    async fetchCodebaseOverlay({ repoId, rev = 'HEAD' } = {}) {
      const rid = resolveRepoId(repoId);
      const revIdx = resolveCommitIndex(rev);
      const commit = PREVIEW_COMMITS[revIdx];
      const comps = buildPreviewComponents(rid, revIdx);
      return {
        status: 'observed',
        revision_sha: commit.sha,
        bindings: comps.slice(0, 4).map((c, i) => ({
          component_id: c.id,
          revision_sha: commit.sha,
          proof_status: i < 2 ? 'verified' : 'unverified',
          task_count: i === 0 ? 2 : 1,
          linked_tasks: i === 0 ? ['task_auth_policy', 'task_audit_trail'] : [`task_${c.id.replace(/[^a-z0-9]+/gi, '_')}`],
          linked_specs: [`specs/${c.layer || 'architecture'}.md`],
          blocker_count: c.in_cycle ? 1 : 0,
        })),
      };
    },

    async fetchCodebaseMetrics({ repoId, rev = 'HEAD', compare = '' } = {}) {
      const rid = resolveRepoId(repoId);
      const revIdx = resolveCommitIndex(rev);
      const comps = buildPreviewComponents(rid, revIdx);
      const edges = buildPreviewEdges(rid, comps, revIdx);
      return buildPreviewMetrics(rid, comps, edges, compare);
    },

    async fetchEcosystem() {
      return {
        generated_at: '2026-05-15T18:30:00Z',
        repositories: PREVIEW_REPOS.map((r, idx) => ({
          repo_id: r.id,
          name: r.name,
          module_count: idx === 0 ? 12 : 6,
          governed_commit_count: PREVIEW_COMMITS.length,
          governance_posture: 'quiet_verified_evolution',
          region_silhouettes: [
            { id: `${r.id}:core`, label: 'Core', count: 4 },
            { id: `${r.id}:interface`, label: 'Interface', count: 3 },
          ],
        })),
        cross_repo_edges: [
          {
            from_repo_id: PREVIEW_REPOS[1].id,
            to_repo_id: PREVIEW_REPOS[0].id,
            edge_kind: 'contract_ref',
            evidence: 'preview_reference_boundary',
          },
        ],
      };
    },

    async fetchComponentDetail({ repoId, compId, rev = 'HEAD' } = {}) {
      const rid = resolveRepoId(repoId);
      const revIdx = resolveCommitIndex(rev);
      const comps = buildPreviewComponents(rid, revIdx);
      const comp = comps.find((c) => c.id === compId) || comps[0];
      if (!comp) return null;
      const ext = comp.language === 'rust' ? 'rs' : (comp.language === 'go' ? 'go' : (comp.language === 'markdown' ? 'md' : 'js'));
      const f1 = `${comp.id}/engine.${ext}`;
      const f2 = `${comp.id}/contract.${ext}`;
      return {
        component_id: comp.id,
        revision_sha: PREVIEW_COMMITS[revIdx].sha,
        total_symbols: 4,
        files: [
          {
            path: f1,
            file_path: f1,
            bytes: Math.round(comp.source_bytes * 0.6),
            symbols: [
              { id: `${comp.id}::Engine`, name: 'Engine', kind: 'struct', visibility: 'public', line: 18 },
              { id: `${comp.id}::evaluate`, name: 'evaluate', kind: 'function', visibility: 'public', line: 64 },
            ],
          },
          {
            path: f2,
            file_path: f2,
            bytes: Math.round(comp.source_bytes * 0.4),
            symbols: [
              { id: `${comp.id}::Contract`, name: 'Contract', kind: 'interface', visibility: 'public', line: 12 },
              { id: `${comp.id}::verify`, name: 'verify', kind: 'function', visibility: 'public', line: 42 },
            ],
          },
        ],
        file_edges: [{ from: f1, to: f2, kind: 'import' }],
        symbol_edges: [{ from: `${comp.id}::Engine`, to: `${comp.id}::Contract`, kind: 'implements' }],
      };
    },

    async fetchComponentHistory({ compId } = {}) {
      return {
        component_id: compId || 'domain/planner',
        commits: PREVIEW_COMMITS.map((c) => ({
          sha: c.sha,
          short_sha: c.short_sha,
          timestamp: c.timestamp,
          subject: c.subject,
          change_kind: c.index === 0 ? 'added' : 'modified',
        })),
      };
    },

    async fetchCodebaseTrajectory({ repoId, compId } = {}) {
      const rid = resolveRepoId(repoId);
      const targetId = compId || 'domain/planner';
      return {
        component_id: targetId,
        repository: rid,
        unchanged_span_commits: 1,
        coverage: 'observed_reference',
        slices: PREVIEW_COMMITS.map((c, idx) => ({
          index: idx,
          sha: c.sha,
          short_sha: c.short_sha,
          timestamp: c.timestamp,
          subject: c.subject,
          change_kind: idx === 0 ? 'added' : (idx === 2 ? 'unchanged' : 'modified'),
          source_bytes: 28000 + idx * 5400,
          file_count: 6 + idx,
          observed_deps: idx > 0 ? ['kernel/policy', 'kernel/ledger'] : ['kernel/policy'],
          potential_deps: [],
        })),
        co_evolution_tracks: [
          { component_id: 'kernel/policy', co_change_count: 3 },
        ],
        untouched_static_tracks: [
          { component_id: 'kernel/cache', static_sightings: 2 },
        ],
      };
    },

    async fetchGovernanceScene({ repoId } = {}) {
      const rid = resolveRepoId(repoId);
      const comps = buildPreviewComponents(rid, PREVIEW_COMMITS.length - 1);
      return buildPreviewGovernanceScene(rid, comps);
    },

    async fetchSupervisoryReentry() {
      return {
        schema_version: 'decapod.observe-supervisory.v1',
        display_posture: {
          posture: 'quiet_verified_evolution',
          label: 'Preview Quiet',
          summary: `${PREVIEW_DISCLOSURE_LABEL}. Sign in to observe live governed repositories and human dependencies.`,
        },
        actionable_human_dependencies: [],
        verified_deltas: [
          { id: 'prev-delta-1', label: 'Reference specimen verified across 5 preview commits', status: 'verified' },
        ],
      };
    },

    async fetchGovernanceTrajectory({ repoId, canonicalId } = {}) {
      const rid = resolveRepoId(repoId);
      const scope = rid === 'ref-telemetry-mesh' ? 'preview/telemetry-mesh' : 'preview/observatory-core';
      return {
        subject_canonical_id: canonicalId || `${scope}::task::ref-task-1`,
        subject_label: 'Planner Deterministic Layout Proof',
        milestones: [
          { seq: 1, stage: 'intent_bound', status: 'verified_sequence', timestamp: '2026-01-12T09:05:00Z', label: 'Intent anchored' },
          { seq: 2, stage: 'claimed', status: 'verified_sequence', timestamp: '2026-02-04T14:25:00Z', label: 'Task claimed' },
          { seq: 3, stage: 'proof_verified', status: 'verified_sequence', timestamp: '2026-05-15T18:28:00Z', label: 'Proof verified at preview HEAD', component_id: 'domain/planner' },
        ],
      };
    },

    async fetchInterventionPreview({ canonicalId } = {}) {
      return {
        subject_canonical_id: canonicalId || '',
        read_only: true,
        summary: 'Preview mode is read-only and non-customer. Connect a repository or use Darkmatter Desktop to evaluate live interventions.',
        affected_ids: [],
      };
    },

    async evaluateReasoning({ state, expr, stratum = 'code_graph' } = {}) {
      const result = evaluateReasoningLocal(state || {}, expr, stratum);
      return {
        ...result,
        verified_by: 'local_preview_evaluator',
        formula: formatExprFormula(expr),
        plain_english: formatPlainEnglishQuestion(expr, 'Preview Reference', 'HEAD', stratum),
      };
    },

    async runSpatialQuery({ question, repoId, rev = 'HEAD', stratum = 'code_graph' } = {}) {
      const rid = resolveRepoId(repoId);
      const revIdx = resolveCommitIndex(rev);
      const comps = buildPreviewComponents(rid, revIdx);
      const edges = buildPreviewEdges(rid, comps, revIdx);
      const metrics = buildPreviewMetrics(rid, comps, edges, '');
      const qDef = SPATIAL_QUESTIONS.find((q) => q.id === question) || SPATIAL_QUESTIONS[0];
      const topBottlenecks = [...metrics.code_graph.modules]
        .sort((a, b) => (b.cb_dir || 0) - (a.cb_dir || 0))
        .slice(0, 3);
      return {
        question_id: qDef.id,
        title: qDef.title || qDef.chip || qDef.id,
        stratum,
        disclosure: PREVIEW_DISCLOSURE_LABEL,
        summary: `${qDef.chip || qDef.id} evaluated deterministically on ${rid} (${comps.length} reference modules, ${metrics.code_graph.sdp_violations.length} SDP arcs, ${comps.filter((c) => c.in_cycle).length} cycle members).`,
        facts: topBottlenecks.map((m) => ({
          label: m.id,
          value: `C_B=${m.cb_dir} · I=${m.instability === null ? 'n/a' : m.instability}`,
          canonical_id: m.canonical_id,
        })),
        citations: topBottlenecks.map((m) => ({
          id: m.canonical_id,
          label: m.id,
        })),
      };
    },

    investigations: {
      mode: 'disabled',
      async list() { return []; },
      async save() {
        return { error: 'Saved investigations are disabled in signed-out Preview mode. Sign in to save investigations.' };
      },
      async reopen() {
        return { error: 'Reopening saved investigations requires a signed-in or local Desktop session.' };
      },
      async remove() { return { ok: false }; },
    },

    subscribeEvents() {
      return () => {};
    },
  };
}
