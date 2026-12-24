// Darkmatter v4.4 Semantic Parity Superstructure Engine.
// Pure zero-dependency deterministic engine for source-free Cloud projections:
//   - darkmatter.quantitative_metrics.v1 (dual-stratum code_graph vs full_graph, 16 metrics, 6-state 4-Reality Tensor, A/B diff)
//   - darkmatter.reasoning_result.v1 (7 atoms, 6 composable spatial operators, canonical SHA-256 expr_digest, Amnion interpretation)
//   - darkmatter.investigation.v1 & darkmatter.investigation_reopen.v1 (local-first export/import + mandatory live seat re-verification)
//   - darkmatter.component_trajectory.v1 & darkmatter.governance_trajectory.v1 (independent axes + unavailable-history disclosure)
//   - darkmatter.spatial_context.v1 + Spatial Amnion Q1-Q8 + explicit hosted capability boundary
(function (root) {
  "use strict";

  const VERSION = '4.4.0';
  const QUANTITATIVE_METRICS_SCHEMA_VERSION = 'darkmatter.quantitative_metrics.v1';
  const REASONING_RESULT_SCHEMA_VERSION = 'darkmatter.reasoning_result.v1';
  const INVESTIGATION_SCHEMA_VERSION = 'darkmatter.investigation.v1';
  const INVESTIGATION_REOPEN_SCHEMA_VERSION = 'darkmatter.investigation_reopen.v1';
  const COMPONENT_TRAJECTORY_SCHEMA_VERSION = 'darkmatter.component_trajectory.v1';
  const GOVERNANCE_TRAJECTORY_SCHEMA_VERSION = 'darkmatter.governance_trajectory.v1';
  const SPATIAL_CONTEXT_SCHEMA_VERSION = 'darkmatter.spatial_context.v1';
  const MISSING_SEMANTICS_NULL_NEVER_ZERO = 'null_never_zero';

  const HOSTED_CAPABILITY_BOUNDARY = 'Read-only Cloud observation; local agent execution unavailable in hosted browser.';
  const INVESTIGATION_AUTHORITY_BOUNDARY = 'Darkmatter investigation snapshot is read-only observation memory; Decapod alone adjudicates governance.';
  const ADJUDICATOR_BOUNDARY = 'Read-only Cloud observation; local agent execution unavailable in hosted browser. Decapod alone adjudicates governance.';

  const REASONING_MAX_DEPTH = 8;
  const REASONING_MAX_NODES = 16;
  const REASONING_MAX_HOPS = 3;

  const INVESTIGATION_MAX_COUNT = 256;
  const INVESTIGATION_MAX_BYTES = 64 * 1024;
  const INVESTIGATION_MAX_ID_LEN = 96;
  const INVESTIGATION_MAX_TITLE_CHARS = 160;
  const INVESTIGATION_MAX_NOTES_CHARS = 1000;
  const INVESTIGATION_MAX_DIMENSIONS = 16;

  const VERIFIED_PROOF_STATES = Object.freeze(new Set([
    'independently_verified',
    'currently_admissible',
    'published',
  ]));

  const STALE_PROOF_STATES = Object.freeze(new Set([
    'stale',
    'superseded',
    'invalidated',
    'revoked',
    'expired',
  ]));

  const REASONING_OPERATORS = Object.freeze([
    Object.freeze({ op: 'union', glyph: '\u222a', label: 'Union', arity: 2, title: 'Combine two spatial sets (A \u222a B)' }),
    Object.freeze({ op: 'intersect', glyph: '\u2229', label: 'Intersect', arity: 2, title: 'Keep modules in both sets (A \u2229 B)' }),
    Object.freeze({ op: 'difference', glyph: '\\', label: 'Exclude', arity: 2, title: 'Subtract right set from left (A \\ B)' }),
    Object.freeze({ op: 'compare', glyph: '\u0394', label: 'Compare', arity: 2, title: '3-way spatial Venn and induced subgraph diff (A \u0394 B)' }),
    Object.freeze({ op: 'project', glyph: '\u03c0', label: 'Project', arity: 1, title: 'Project across verified Code / Governance / Spacetime bindings (\u03c0)' }),
    Object.freeze({ op: 'decompose', glyph: '\u229e', label: 'Decompose', arity: 1, title: 'Exact disjoint partition with 100% constituent conservation (\u229e)' }),
  ]);

  const REASONING_ATOMS = Object.freeze([
    'entity',
    'region',
    'neighborhood',
    'governed_by',
    'four_reality',
    'revision_delta',
    'metric_filter',
  ]);

  const ANALYTICAL_FIELDS = Object.freeze([
    Object.freeze({
      id: 'committed_bytes',
      label: 'Committed Bytes',
      shortLabel: 'Bytes',
      units: 'log2(bytes)',
      formula: 'byte_mass(m) + structural_degree(m)',
      scaleLabel: 'Mass & Degree Relief',
      stratumDefault: 'code_graph',
      description: 'Default architectural mass relief from published structural volume and recorded connectivity.',
    }),
    Object.freeze({
      id: 'brandes_bottleneck',
      label: 'Brandes Bottleneck',
      shortLabel: 'Brandes C_B',
      units: 'C_B^dir [0..1]',
      formula: 'sum_{s!=v!=t} (sigma_st(v)/sigma_st) / ((V-1)(V-2))',
      scaleLabel: 'Directed Betweenness Peaks',
      stratumDefault: 'code_graph',
      description: 'Exact directed Brandes betweenness centrality on code_graph; architectural choke points rise as sharp peaks.',
    }),
    Object.freeze({
      id: 'martin_instability',
      label: 'Martin Instability',
      shortLabel: 'Instability I',
      units: 'I = Ce/(Ca+Ce) [0..1]',
      formula: 'Ce / (Ca + Ce), null when Ca+Ce=0; SDP edge if I(u) < I(v)',
      scaleLabel: 'Instability & SDP Arcs',
      stratumDefault: 'code_graph',
      description: 'Martin instability relief with Stable Dependencies Principle violation arcs.',
    }),
    Object.freeze({
      id: 'four_reality',
      label: '4-Reality Epistemic',
      shortLabel: '4-Reality',
      units: 'set state (6-way)',
      formula: 'verified_current | observed_unproven | proven_stale | intended_unobserved | potential_untouched | unobserved_knowledge_boundary',
      scaleLabel: 'Epistemic Proof & Unknowns',
      stratumDefault: 'code_graph',
      description: 'Exact 6-state set-algebra separation of verified, unproven, stale, intended, potential, and unobserved boundaries.',
    }),
  ]);

  const ANALYTICAL_FIELD_MAP = Object.freeze(
    Object.fromEntries(ANALYTICAL_FIELDS.map(function (f) { return [f.id, f]; }))
  );

  const SPATIAL_QUESTIONS = Object.freeze([
    Object.freeze({ id: 'Q1', key: 'emergence', chip: 'Q1 Emergence', title: 'Where and when did this emerge in governed history?' }),
    Object.freeze({ id: 'Q2', key: 'dependents', chip: 'Q2 Dependents', title: 'What depends directly or transitively on this module?' }),
    Object.freeze({ id: 'Q3', key: 'governing_work', chip: 'Q3 Governance', title: 'What governing intents and tasks bind here?' }),
    Object.freeze({ id: 'Q4', key: 'unresolved_obligations', chip: 'Q4 Obligations', title: 'What unresolved obligations, stale proofs, or blockers remain?' }),
    Object.freeze({ id: 'Q5', key: 'material_changes', chip: 'Q5 Material \u0394', title: 'What structural invariants changed across revisions?' }),
    Object.freeze({ id: 'Q6', key: 'proof_support', chip: 'Q6 Proof', title: 'What verified proof artifacts currently support this scope?' }),
    Object.freeze({ id: 'Q7', key: 'knowledge_boundary', chip: 'Q7 Unknowns', title: 'What extraction limits or unobserved boundaries apply?' }),
    Object.freeze({ id: 'Q8', key: 'acceptance_requirements', chip: 'Q8 To Accept', title: 'What proof gaps or structural hazards must be reviewed before acceptance?' }),
  ]);

  const VALID_FOUR_REALITY = new Set([
    'intended_unobserved',
    'observed_unproven',
    'proven_stale',
    'potential_untouched',
    'verified_current',
    'unobserved_knowledge_boundary',
  ]);

  const VALID_METRICS = new Set([
    'cb_dir',
    'cb_undir',
    'instability',
    'ca',
    'ce',
    'in_scc',
    'sdp_violating',
    'bytes',
  ]);

  const VALID_CMP = new Set(['>=', '<=', '>', '<', '==']);
  const VALID_PROJECT_TARGETS = new Set(['governance', 'code', 'spacetime']);
  const VALID_DECOMPOSE_AXES = new Set(['layer', 'scc_vs_acyclic', 'four_reality', 'instability_band', 'language']);
  const VALID_CHANGE_KINDS = new Set(['added', 'modified', 'removed']);
  const VALID_PERSPECTIVES = new Set(['codebase', 'governance', 'unified']);
  const VALID_STRATA = new Set(['code_graph', 'full_graph']);
  const VALID_SCALE_LEVELS = new Set(['ecosystem', 'repository', 'region', 'module', 'file', 'symbol']);

  const ALLOWED_INVESTIGATION_KEYS = new Set([
    'schema_version',
    'investigation_id',
    'title',
    'notes',
    'created_at',
    'updated_at',
    'repository',
    'project_id',
    'organization_id',
    'rev',
    'tree_sha',
    'watermark',
    'compare_rev',
    'perspective',
    'stratum',
    'scale_level',
    'active_dimensions',
    'active_lens',
    'camera_pose',
    'expr',
    'expr_digest',
    'recorded_result_digest',
    'recorded_result_count',
    'recorded_total_universe_count',
    'recorded_amnion_question',
    'recorded_amnion_summary',
    'authority_boundary',
    'surface',
  ]);

  const FORBIDDEN_IMPORT_KEYS = new Set([
    'raw_source',
    'source_code',
    'raw_diff',
    'unified_diff',
    'file_contents',
    'file_content',
    'raw_governance',
    'governance_raw',
    'credentials',
    'credential',
    'secret',
    'secrets',
    'token',
    'access_token',
    'refresh_token',
    'api_key',
    'private_key',
    'password',
    'dsn',
    'connection_string',
    'authorization',
    'cookie',
    'cookies',
    'local_checkout_path',
  ]);

  const FORBIDDEN_IMPORT_VALUE_PATTERNS = [
    /\bpostgres(?:ql)?:\/\//i,
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/,
    /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|glpat-[A-Za-z0-9_-]{16,}|dpc_at_[A-Za-z0-9_-]{12,}\b/,
    /@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/,
    /(?:^|[\s"'`])(?:\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+|file:\/\/)/,
  ];

  const SAFE_ID_RE = /^[a-zA-Z0-9._-]{1,96}$/;
  const FULL_HEX_SHA_RE = /^[0-9a-fA-F]{40}$/;
  const SHORT_HEX_SHA_RE = /^[0-9a-fA-F]{7,40}$/;
  const SHA256_HEX_RE = /^[0-9a-fA-F]{64}$/;

  // Pure synchronous SHA-256 (FIPS 180-4) so canonical expr_digest and
  // recorded_result_digest match Go sha256.Sum256 identically in browsers, Deno, and Node.
  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str));
    }
    const s = unescape(encodeURIComponent(String(str)));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function sha256Hex(str) {
    const msg = utf8Bytes(str);
    const bitLen = msg.length * 8;
    const paddedLen = Math.ceil((msg.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(msg);
    buf[msg.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map(function (v) { return v.toString(16).padStart(8, '0'); })
      .join('');
  }

  function round6(v) {
    if (!Number.isFinite(v)) return 0;
    const r = Math.round(v * 1e6) / 1e6;
    return r === 0 ? 0 : r;
  }

  function dedupSorted(arr, lower) {
    const seen = new Set();
    const out = [];
    for (const raw of Array.isArray(arr) ? arr : []) {
      const s = lower ? String(raw || '').trim().toLowerCase() : String(raw || '').trim();
      if (!s || seen.has(s)) continue;
      seen.add(s);
      out.push(s);
    }
    out.sort();
    return out;
  }

  function canonicalStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(canonicalStringify).join(',') + ']';
    const keys = Object.keys(value).filter(function (k) { return value[k] !== undefined; }).sort();
    return '{' + keys.map(function (k) { return JSON.stringify(k) + ':' + canonicalStringify(value[k]); }).join(',') + '}';
  }

  function diffNullable(target, base) {
    if (target === null || target === undefined || base === null || base === undefined) return null;
    return round6(Number(target) - Number(base));
  }

  // =========================================================================
  // 1. Canonical 16-Metric Registry & darkmatter.quantitative_metrics.v1
  // =========================================================================

  function defaultMetricRegistry() {
    const dualEdges = ['import', 'contract', 'schema', 'spec_ref'];
    const codeEntity = ['codebase_component'];
    const cloudProv = 'authorized_cloud_structural_projection';
    return [
      {
        id: 'beta_0',
        label: 'Connected Components (Beta-0)',
        formula: 'count of connected components in undirected projection G_u',
        units: 'components',
        denominator: 'none (exact count)',
        normalization: 'unnormalized',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined for all |V| >= 0 over published structural components',
        limitations: 'Static structural projection only; dynamic runtime dispatch is not inferred.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'beta_1',
        label: 'Cyclomatic 1-Skeleton Betti Number (Beta-1)',
        formula: '|E_undir| - |V| + beta_0',
        units: 'independent cycles',
        denominator: 'none (exact integer invariant)',
        normalization: 'unnormalized',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined for all |V| >= 0 over undirected 1-skeleton projection',
        limitations: 'Counts undirected cycle rank; pair with Tarjan SCCs for directed circularity.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'triangles_decomposition',
        label: 'Triangle Motif Decomposition (Transitive vs Cyclic)',
        formula: 'T_total = T_transitive + T_cyclic over undirected 3-cliques',
        units: 'triangles',
        denominator: 'none (exact count)',
        normalization: 'unnormalized',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'requires |V| >= 3 for non-zero 3-cliques (0 when |V| < 3)',
        limitations: 'Sensitive to missing inter-language static edges.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'euler_chi',
        label: '2-Skeleton Euler Characteristic (Chi)',
        formula: '|V| - |E_undir| + T_total',
        units: 'topological index',
        denominator: 'none (exact integer invariant)',
        normalization: 'unnormalized',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined for all |V| >= 0 over discrete 2-clique complex',
        limitations: 'Discrete 2-clique complex invariant; does not imply continuous manifold smoothness.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'cb_dir',
        label: 'Directed Brandes Betweenness Centrality',
        formula: 'C_B^dir(v) = sum_{s!=v!=t} (sigma_st(v)/sigma_st) / ((|V|-1)(|V|-2))',
        units: 'normalized shortest-path share [0,1]',
        denominator: '(|V|-1)(|V|-2) for |V| >= 3',
        normalization: '0..1 directed pair count',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined for |V| >= 3; 0 when |V| < 3 due to zero pair normalization denominator',
        limitations: 'Unweighted shortest paths highlight structural choke points, not defect rates.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'cb_undir',
        label: 'Undirected Brandes Betweenness Centrality',
        formula: 'C_B^undir(v) = sum_{s<t, s!=v!=t} (sigma_st(v)/sigma_st) / ((|V|-1)(|V|-2)/2)',
        units: 'normalized shortest-path share [0,1]',
        denominator: '(|V|-1)(|V|-2)/2 for |V| >= 3',
        normalization: '0..1 unordered pair count',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined for |V| >= 3; inspect code_graph separately from full_graph',
        limitations: 'Inspect code_graph separately from full_graph so spec_ref hubs do not dominate.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'instability',
        label: 'Martin Instability Index (I)',
        formula: 'I(m) = Ce(m) / (Ca(m) + Ce(m))',
        units: 'ratio [0,1]',
        denominator: 'Ca(m) + Ce(m) > 0 (null when 0)',
        normalization: '0 (maximally stable) to 1 (maximally instable)',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined per module when Ca(m) + Ce(m) > 0; null for isolated modules',
        limitations: 'Null for isolated modules with zero incident edges; never coerced to 0.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'sdp_violations',
        label: 'Stable Dependencies Principle Violations',
        formula: 'directed edge u -> v where I(u) < I(v); delta_i = I(v) - I(u)',
        units: 'violation edges and delta_i [0,1]',
        denominator: 'directed edges with defined I(u) and I(v)',
        normalization: 'unnormalized edge list',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined over directed edges u -> v where both I(u) and I(v) are defined',
        limitations: 'Structural indicator of stability inversion; deliberate extension points may require inspection.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'h_deg',
        label: 'Degree Distribution Shannon Entropy',
        formula: 'H_deg = -sum_{deg(v)>0} p_v log2(p_v), p_v = deg(v) / (2|E_undir|)',
        units: 'bits',
        denominator: '2|E_undir| > 0 (null when |E_undir| == 0)',
        normalization: 'H_deg_norm = H_deg / log2(|V_connected|) when |V_connected| > 1',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined when |E_undir| > 0 (null when |E_undir| == 0)',
        limitations: 'Null when no undirected edges are recorded.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'h_struct',
        label: 'Structural Degree-Sequence Entropy',
        formula: 'H_struct = -sum_k P(k) log2(P(k)), P(k) = count(deg==k)/|V|',
        units: 'bits',
        denominator: '|V| > 0 (null when |V| == 0)',
        normalization: 'H_struct_norm = H_struct / log2(|V|) when |V| > 1',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined when |V| > 0 (null when |V| == 0)',
        limitations: 'Null on empty graphs; depends on module decomposition granularity.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'q_layer',
        label: 'Declared Layer Modularity (Q_layer)',
        formula: 'sum_c [ (e_c / m) - (a_c / (2m))^2 ] over declared component layers',
        units: 'modularity [-0.5, 1.0]',
        denominator: 'm = |E_undir| > 0 (null when m == 0)',
        normalization: 'standard Newman-Girvan modularity',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined when |E_undir| > 0 over declared component layers',
        limitations: 'Null when |E_undir| == 0; compares declared layer boundaries against null model.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'q_opt',
        label: 'Deterministic CNM Greedy Modularity (Q_opt)',
        formula: 'Clauset-Newman-Moore deterministic greedy merge with lexicographic tie-breaking',
        units: 'modularity [-0.5, 1.0]',
        denominator: 'm = |E_undir| > 0 (null when m == 0)',
        normalization: 'standard Newman-Girvan modularity',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined when |E_undir| > 0',
        limitations: 'Greedy optimum; 100% deterministic via lexicographic tie-break.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'conductance_by_layer',
        label: 'Layer Cut Conductance',
        formula: 'phi(L) = cut(L) / min(vol(L), 2m - vol(L))',
        units: 'ratio [0,1]',
        denominator: 'min(vol(L), 2m - vol(L)) > 0 (null when 0)',
        normalization: '0 (isolated layer) to 1 (all edges cross boundary)',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined per layer L when min(vol(L), 2m - vol(L)) > 0; null otherwise',
        limitations: 'Null when a layer contains zero incident edges or all incident edges.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'hhi_in',
        label: 'In-Degree Dependency Concentration (HHI_in & N_eff)',
        formula: 'HHI_in = sum_v (Ca(v)/sum_u Ca(u))^2; N_eff = 1 / HHI_in',
        units: 'concentration [0,1] and effective hub count',
        denominator: 'sum Ca(v) > 0 (null when 0)',
        normalization: '1/N (uniform) to 1.0 (single hub monopoly)',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined when sum_v Ca(v) > 0; null when no directed edges exist',
        limitations: 'Null when no directed edges exist; unweighted edge count concentration.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'hhi_weighted',
        label: 'Weighted In-Degree Dependency Concentration',
        formula: 'HHI_w = sum_v (W_in(v)/sum_u W_in(u))^2 using positive edge weights',
        units: 'concentration [0,1]',
        denominator: 'sum W_in(v) > 0 (null when 0)',
        normalization: '1/N (uniform) to 1.0 (single hub monopoly)',
        stratum: 'dual (code_graph, full_graph)',
        input_edge_types: dualEdges,
        input_entity_types: codeEntity,
        provenance: cloudProv,
        applicability: 'defined when sum_v W_in(v) > 0; null when total incoming edge weight is 0',
        limitations: 'Null when total incoming edge weight is 0.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
      {
        id: 'four_reality_tensor',
        label: '6-State 4-Reality Discrepancy Tensor',
        formula: 'deterministic set algebra over published projection, Cloud governance bindings, revision touches, and coverage boundaries',
        units: 'exact entity counts and canonical ID sets',
        denominator: 'none (exact set partition / disclosures)',
        normalization: 'unnormalized (zero fabricated probabilities or 0-100 scores)',
        stratum: 'repository_epistemic',
        input_edge_types: ['import', 'contract', 'schema'],
        input_entity_types: ['codebase_component', 'governance_binding', 'coverage_boundary'],
        provenance: 'authorized_cloud_structural_projection_and_snapshot',
        applicability: 'defined for any authorized revision; absent proof bindings yield observed_unproven',
        limitations: 'Never substitutes current HEAD proofs onto historical commits or equates approval with verified completion.',
        missing_semantics: MISSING_SEMANTICS_NULL_NEVER_ZERO,
      },
    ];
  }

  function stripSourceComponentPrefix(value) {
    return String(value || '').trim().replace(/^source_component::/i, '');
  }

  function normalizeComponents(manifold) {
    const raw = manifold && Array.isArray(manifold.components) ? manifold.components : [];
    const seen = new Set();
    const out = [];
    for (const c of raw) {
      if (!c) continue;
      const id = stripSourceComponentPrefix(c.id || c.canonical_id || c.slug || '');
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push({
        id: id,
        canonical_id: String(c.canonical_id || ('source_component::' + id)),
        name: String(c.name || c.slug || id),
        slug: String(c.slug || c.name || id),
        layer: String(c.layer || 'domain').trim().toLowerCase() || 'domain',
        language: String(c.language || 'unknown').trim().toLowerCase() || 'unknown',
        bytes: Number(c.committed_bytes || c.source_bytes || c.bytes || (Number(c.approx_lines || 0) * 40) || 0),
        file_count: Number(c.file_count || 0),
        change_kind: String(c.change_kind || '').trim().toLowerCase(),
        partial_coverage: Boolean(c.partial_coverage || c.source_unavailable),
      });
    }
    out.sort(function (a, b) { return a.id.localeCompare(b.id); });
    return out;
  }

  function normalizeEdges(manifold, compSet, includeSpec) {
    const raw = manifold && Array.isArray(manifold.edges) ? manifold.edges : [];
    const dirMap = new Map();
    for (const e of raw) {
      if (!e) continue;
      if (String(e.change_kind || '').toLowerCase() === 'removed') continue;
      const from = stripSourceComponentPrefix(e.from || e.from_canonical_id || e.source_id || '');
      const to = stripSourceComponentPrefix(e.to || e.to_canonical_id || e.target_id || '');
      if (!from || !to || from === to) continue;
      if (!compSet.has(from) || !compSet.has(to)) continue;
      const kind = String(e.kind || e.edge_kind || 'import').trim().toLowerCase() || 'import';
      if (!includeSpec && kind === 'spec_ref') continue;
      const weight = Number(e.weight) > 0 ? Number(e.weight) : 1;
      const key = from + '\0' + to;
      if (!dirMap.has(key)) {
        dirMap.set(key, { from: from, to: to, kind: kind, weight: weight });
      } else {
        const cur = dirMap.get(key);
        cur.weight += weight;
      }
    }
    return Array.from(dirMap.values()).sort(function (a, b) {
      return a.from.localeCompare(b.from) || a.to.localeCompare(b.to);
    });
  }

  function computeTarjanSCCs(ids, outAdj) {
    let index = 0;
    const indices = new Map();
    const lowlink = new Map();
    const onStack = new Set();
    const stack = [];
    const sccs = [];

    function strongConnect(v) {
      indices.set(v, index);
      lowlink.set(v, index);
      index += 1;
      stack.push(v);
      onStack.add(v);

      const neighbors = outAdj.get(v) || [];
      for (const w of neighbors) {
        if (!indices.has(w)) {
          strongConnect(w);
          lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
        } else if (onStack.has(w)) {
          lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
        }
      }

      if (lowlink.get(v) === indices.get(v)) {
        const comp = [];
        while (stack.length > 0) {
          const w = stack.pop();
          onStack.delete(w);
          comp.push(w);
          if (w === v) break;
        }
        if (comp.length >= 2) {
          comp.sort();
          sccs.push(comp);
        }
      }
    }

    for (const v of ids) {
      if (!indices.has(v)) strongConnect(v);
    }
    sccs.sort(function (a, b) { return a[0].localeCompare(b[0]) || (a.length - b.length); });
    return sccs;
  }

  function computeBrandes(ids, adjMap, directed) {
    const n = ids.length;
    const cb = new Map();
    for (const v of ids) cb.set(v, 0);
    if (n < 3) return cb;

    for (const s of ids) {
      const stack = [];
      const pred = new Map();
      const sigma = new Map();
      const dist = new Map();
      for (const v of ids) {
        pred.set(v, []);
        sigma.set(v, 0);
        dist.set(v, -1);
      }
      sigma.set(s, 1);
      dist.set(s, 0);
      const queue = [s];
      let head = 0;
      while (head < queue.length) {
        const v = queue[head++];
        stack.push(v);
        const dv = dist.get(v);
        const neighbors = adjMap.get(v) || [];
        for (const w of neighbors) {
          if (dist.get(w) < 0) {
            queue.push(w);
            dist.set(w, dv + 1);
          }
          if (dist.get(w) === dv + 1) {
            sigma.set(w, sigma.get(w) + sigma.get(v));
            pred.get(w).push(v);
          }
        }
      }
      const delta = new Map();
      for (const v of ids) delta.set(v, 0);
      while (stack.length > 0) {
        const w = stack.pop();
        const sw = sigma.get(w);
        const dw = delta.get(w);
        if (sw > 0) {
          for (const v of pred.get(w)) {
            delta.set(v, delta.get(v) + (sigma.get(v) / sw) * (1 + dw));
          }
        }
        if (w !== s) cb.set(w, cb.get(w) + dw);
      }
    }

    const denom = directed ? ((n - 1) * (n - 2)) : ((n - 1) * (n - 2));
    for (const v of ids) {
      // Undirected Brandes double-counts each pair (s,t) and (t,s), dividing by 2 cancels the /2 in (n-1)(n-2)/2.
      cb.set(v, round6(cb.get(v) / denom));
    }
    return cb;
  }

  function computeModularity(communities, undirEdges, degMap) {
    const m = undirEdges.length;
    if (m === 0) return null;
    const commOf = new Map();
    for (let i = 0; i < communities.length; i++) {
      for (const v of communities[i]) commOf.set(v, i);
    }
    const eInternal = new Array(communities.length).fill(0);
    const aDeg = new Array(communities.length).fill(0);
    for (let i = 0; i < communities.length; i++) {
      let sumD = 0;
      for (const v of communities[i]) sumD += (degMap.get(v) || 0);
      aDeg[i] = sumD;
    }
    for (const pair of undirEdges) {
      const cu = commOf.get(pair[0]);
      const cv = commOf.get(pair[1]);
      if (cu !== undefined && cu === cv) eInternal[cu] += 1;
    }
    let q = 0;
    const twoM = 2 * m;
    for (let i = 0; i < communities.length; i++) {
      const term = aDeg[i] / twoM;
      q += (eInternal[i] / m) - (term * term);
    }
    return round6(q);
  }

  function computeGreedyModularity(ids, undirEdges, degMap) {
    const m = undirEdges.length;
    if (m === 0) return { qOpt: null, communities: [] };

    let communities = ids.map(function (v) { return [v]; });
    let bestQ = computeModularity(communities, undirEdges, degMap);
    const twoM = 2 * m;

    // Deterministic greedy merge with lexicographic tie-breaking.
    while (communities.length > 1) {
      const commOf = new Map();
      const vol = new Array(communities.length).fill(0);
      for (let i = 0; i < communities.length; i++) {
        for (const v of communities[i]) {
          commOf.set(v, i);
          vol[i] += (degMap.get(v) || 0);
        }
      }
      const crossCount = new Map();
      for (const pair of undirEdges) {
        const ci = commOf.get(pair[0]);
        const cj = commOf.get(pair[1]);
        if (ci === cj || ci === undefined || cj === undefined) continue;
        const a = ci < cj ? ci : cj;
        const b = ci < cj ? cj : ci;
        const key = a + ':' + b;
        crossCount.set(key, (crossCount.get(key) || 0) + 1);
      }
      let bestDelta = 0;
      let bestPair = null;
      for (const [key, eij] of crossCount.entries()) {
        const parts = key.split(':');
        const i = Number(parts[0]);
        const j = Number(parts[1]);
        const deltaQ = (eij / m) - (2 * vol[i] * vol[j]) / (twoM * twoM);
        if (deltaQ > bestDelta + 1e-12) {
          bestDelta = deltaQ;
          bestPair = [i, j];
        } else if (bestPair && Math.abs(deltaQ - bestDelta) <= 1e-12 && deltaQ > 1e-12) {
          const candKey = communities[i][0] + '\0' + communities[j][0];
          const curKey = communities[bestPair[0]][0] + '\0' + communities[bestPair[1]][0];
          if (candKey < curKey) bestPair = [i, j];
        }
      }
      if (!bestPair) break;
      const merged = communities[bestPair[0]].concat(communities[bestPair[1]]).sort();
      const next = [];
      for (let k = 0; k < communities.length; k++) {
        if (k === bestPair[0]) next.push(merged);
        else if (k !== bestPair[1]) next.push(communities[k]);
      }
      communities = next;
      bestQ = computeModularity(communities, undirEdges, degMap);
    }

    communities.sort(function (a, b) { return a[0].localeCompare(b[0]); });
    return { qOpt: bestQ, communities: communities };
  }

  function computeStratumMetrics(stratumName, components, dirEdges) {
    const ids = components.map(function (c) { return c.id; });
    const vCount = ids.length;
    const outAdj = new Map();
    const inAdj = new Map();
    const undirAdj = new Map();
    const dirEdgeSet = new Set();
    const undirEdgeSet = new Set();
    const undirEdges = [];
    const wIn = new Map();

    for (const id of ids) {
      outAdj.set(id, []);
      inAdj.set(id, []);
      undirAdj.set(id, new Set());
      wIn.set(id, 0);
    }

    for (const e of dirEdges) {
      outAdj.get(e.from).push(e.to);
      inAdj.get(e.to).push(e.from);
      dirEdgeSet.add(e.from + '\0' + e.to);
      wIn.set(e.to, (wIn.get(e.to) || 0) + (e.weight || 1));

      const a = e.from < e.to ? e.from : e.to;
      const b = e.from < e.to ? e.to : e.from;
      const uKey = a + '\0' + b;
      if (!undirEdgeSet.has(uKey)) {
        undirEdgeSet.add(uKey);
        undirEdges.push([a, b]);
        undirAdj.get(a).add(b);
        undirAdj.get(b).add(a);
      }
    }

    const undirAdjLists = new Map();
    const degMap = new Map();
    for (const id of ids) {
      outAdj.get(id).sort();
      inAdj.get(id).sort();
      const arr = Array.from(undirAdj.get(id)).sort();
      undirAdjLists.set(id, arr);
      degMap.set(id, arr.length);
    }

    // Connected components (Beta-0), isolated count, giant component size
    const visited = new Set();
    let beta0 = 0;
    let isolatedCount = 0;
    let giantSize = 0;
    for (const id of ids) {
      if (visited.has(id)) continue;
      beta0 += 1;
      let size = 0;
      const q = [id];
      visited.add(id);
      while (q.length > 0) {
        const cur = q.shift();
        size += 1;
        for (const nb of undirAdjLists.get(cur)) {
          if (!visited.has(nb)) {
            visited.add(nb);
            q.push(nb);
          }
        }
      }
      if (size === 1 && degMap.get(id) === 0) isolatedCount += 1;
      if (size > giantSize) giantSize = size;
    }

    const eDir = dirEdges.length;
    const eUndir = undirEdges.length;
    const beta1 = Math.max(0, eUndir - vCount + beta0);

    // Triangle motif decomposition (transitive vs cyclic)
    let trianglesTotal = 0;
    let trianglesCyclic = 0;
    let trianglesTransitive = 0;
    for (let i = 0; i < vCount; i++) {
      const u = ids[i];
      const nu = undirAdj.get(u);
      for (let j = i + 1; j < vCount; j++) {
        const v = ids[j];
        if (!nu.has(v)) continue;
        const nv = undirAdj.get(v);
        for (let k = j + 1; k < vCount; k++) {
          const w = ids[k];
          if (nu.has(w) && nv.has(w)) {
            trianglesTotal += 1;
            const fwd = dirEdgeSet.has(u + '\0' + v) && dirEdgeSet.has(v + '\0' + w) && dirEdgeSet.has(w + '\0' + u);
            const rev = dirEdgeSet.has(u + '\0' + w) && dirEdgeSet.has(w + '\0' + v) && dirEdgeSet.has(v + '\0' + u);
            if (fwd || rev) trianglesCyclic += 1;
            else trianglesTransitive += 1;
          }
        }
      }
    }
    const eulerChi = vCount - eUndir + trianglesTotal;

    // Tarjan SCCs & Mutual 2-cycles
    const sccs = computeTarjanSCCs(ids, outAdj);
    const inSccSet = new Set();
    for (const comp of sccs) {
      for (const id of comp) inSccSet.add(id);
    }

    const mutualTwoCycles = [];
    for (const pair of undirEdges) {
      if (dirEdgeSet.has(pair[0] + '\0' + pair[1]) && dirEdgeSet.has(pair[1] + '\0' + pair[0])) {
        mutualTwoCycles.push([pair[0], pair[1]]);
      }
    }

    // Exact Brandes Betweenness Centrality (directed and undirected)
    const cbDirMap = computeBrandes(ids, outAdj, true);
    const cbUndirMap = computeBrandes(ids, undirAdjLists, false);

    // Per-module metrics & Martin Instability (null when Ca + Ce === 0)
    const instabMap = new Map();
    const modules = components.map(function (c) {
      const ca = inAdj.get(c.id).length;
      const ce = outAdj.get(c.id).length;
      const denom = ca + ce;
      const instab = denom > 0 ? round6(ce / denom) : null;
      instabMap.set(c.id, instab);
      return {
        id: c.id,
        canonical_id: c.canonical_id,
        layer: c.layer,
        ca: ca,
        ce: ce,
        instability: instab,
        cb_dir: cbDirMap.get(c.id) || 0,
        cb_undir: cbUndirMap.get(c.id) || 0,
        in_scc: inSccSet.has(c.id),
      };
    });

    // SDP violations: directed edge u -> v where I(u) < I(v)
    const sdpViolations = [];
    for (const e of dirEdges) {
      const iFrom = instabMap.get(e.from);
      const iTo = instabMap.get(e.to);
      if (iFrom !== null && iFrom !== undefined && iTo !== null && iTo !== undefined && iFrom < iTo - 1e-12) {
        sdpViolations.push({
          from: e.from,
          to: e.to,
          edge_kind: e.kind,
          i_from: iFrom,
          i_to: iTo,
          delta_i: round6(iTo - iFrom),
        });
      }
    }

    // Shannon Degree Entropy H_deg (null when |E_undir| === 0)
    let hDeg = null;
    let hDegNorm = null;
    if (eUndir > 0) {
      const twoM = 2 * eUndir;
      let sumH = 0;
      let connCount = 0;
      for (const id of ids) {
        const d = degMap.get(id);
        if (d > 0) {
          connCount += 1;
          const p = d / twoM;
          sumH -= p * Math.log2(p);
        }
      }
      hDeg = round6(sumH);
      hDegNorm = connCount > 1 ? round6(sumH / Math.log2(connCount)) : null;
    }

    // Structural Degree-Sequence Entropy H_struct (null when |V| === 0)
    let hStruct = null;
    let hStructNorm = null;
    if (vCount > 0) {
      const freq = new Map();
      for (const id of ids) {
        const d = degMap.get(id);
        freq.set(d, (freq.get(d) || 0) + 1);
      }
      let sumS = 0;
      for (const count of freq.values()) {
        const p = count / vCount;
        sumS -= p * Math.log2(p);
      }
      hStruct = round6(sumS);
      hStructNorm = vCount > 1 ? round6(sumS / Math.log2(vCount)) : null;
    }

    // Declared layer modularity Q_layer & Layer Cut Conductance
    const layerBuckets = new Map();
    for (const c of components) {
      if (!layerBuckets.has(c.layer)) layerBuckets.set(c.layer, []);
      layerBuckets.get(c.layer).push(c.id);
    }
    const layerList = Array.from(layerBuckets.entries())
      .sort(function (a, b) { return a[0].localeCompare(b[0]); });
    const qLayer = computeModularity(layerList.map(function (x) { return x[1]; }), undirEdges, degMap);

    const conductanceByLayer = {};
    const twoMTotal = 2 * eUndir;
    for (const [layer, members] of layerList) {
      const mSet = new Set(members);
      let vol = 0;
      for (const id of members) vol += (degMap.get(id) || 0);
      let cut = 0;
      for (const pair of undirEdges) {
        const inA = mSet.has(pair[0]);
        const inB = mSet.has(pair[1]);
        if (inA !== inB) cut += 1;
      }
      const denom = Math.min(vol, twoMTotal - vol);
      conductanceByLayer[layer] = denom > 0 ? round6(cut / denom) : null;
    }

    // Greedy Modularity Q_opt & communities
    const greedy = computeGreedyModularity(ids, undirEdges, degMap);

    // HHI_in, N_eff_in, HHI_weighted (null when total in-degree === 0)
    let totalCa = 0;
    let totalWIn = 0;
    for (const id of ids) {
      totalCa += inAdj.get(id).length;
      totalWIn += (wIn.get(id) || 0);
    }
    let hhiIn = null;
    let nEffIn = null;
    if (totalCa > 0) {
      let sumSq = 0;
      for (const id of ids) {
        const share = inAdj.get(id).length / totalCa;
        sumSq += share * share;
      }
      hhiIn = round6(sumSq);
      nEffIn = sumSq > 0 ? round6(1 / sumSq) : null;
    }
    let hhiWeighted = null;
    if (totalWIn > 0) {
      let sumSqW = 0;
      for (const id of ids) {
        const share = (wIn.get(id) || 0) / totalWIn;
        sumSqW += share * share;
      }
      hhiWeighted = round6(sumSqW);
    }

    return {
      stratum: stratumName,
      edge_filter_rule: stratumName === 'code_graph'
        ? 'code_edges_only_excluding_spec_ref'
        : 'all_recorded_structural_edges',
      v: vCount,
      e_dir: eDir,
      e_undir: eUndir,
      beta_0: beta0,
      isolated_count: isolatedCount,
      giant_component_size: giantSize,
      beta_1: beta1,
      triangles_total: trianglesTotal,
      triangles_transitive: trianglesTransitive,
      triangles_cyclic: trianglesCyclic,
      euler_chi: eulerChi,
      sccs: sccs,
      mutual_two_cycles: mutualTwoCycles,
      modules: modules,
      sdp_violations: sdpViolations,
      h_deg: hDeg,
      h_deg_norm: hDegNorm,
      h_struct: hStruct,
      h_struct_norm: hStructNorm,
      q_layer: qLayer,
      q_opt: greedy.qOpt,
      opt_communities: greedy.communities,
      conductance_by_layer: conductanceByLayer,
      hhi_in: hhiIn,
      n_eff_in: nEffIn,
      hhi_weighted: hhiWeighted,
    };
  }

  function computeStructuralDiff(targetStratum, baseStratum, baseRevSha, targetRevSha) {
    if (!targetStratum || !baseStratum) return null;
    const sccKey = function (arr) { return arr.slice().sort().join(','); };
    const baseSccKeys = new Set((baseStratum.sccs || []).map(sccKey));
    const targetSccKeys = new Set((targetStratum.sccs || []).map(sccKey));
    const addedSccs = (targetStratum.sccs || []).filter(function (c) { return !baseSccKeys.has(sccKey(c)); });
    const removedSccs = (baseStratum.sccs || []).filter(function (c) { return !targetSccKeys.has(sccKey(c)); });

    const sdpKey = function (s) { return s.from + '->' + s.to + ':' + s.edge_kind; };
    const baseSdpKeys = new Set((baseStratum.sdp_violations || []).map(sdpKey));
    const targetSdpKeys = new Set((targetStratum.sdp_violations || []).map(sdpKey));
    const addedSdp = (targetStratum.sdp_violations || []).filter(function (s) { return !baseSdpKeys.has(sdpKey(s)); });
    const removedSdp = (baseStratum.sdp_violations || []).filter(function (s) { return !targetSdpKeys.has(sdpKey(s)); });

    return {
      stratum: targetStratum.stratum,
      base_rev_sha: String(baseRevSha || ''),
      target_rev_sha: String(targetRevSha || ''),
      delta_v: targetStratum.v - baseStratum.v,
      delta_e_undir: targetStratum.e_undir - baseStratum.e_undir,
      delta_beta_0: targetStratum.beta_0 - baseStratum.beta_0,
      delta_beta_1: targetStratum.beta_1 - baseStratum.beta_1,
      delta_triangles: targetStratum.triangles_total - baseStratum.triangles_total,
      delta_euler_chi: targetStratum.euler_chi - baseStratum.euler_chi,
      delta_q_layer: diffNullable(targetStratum.q_layer, baseStratum.q_layer),
      delta_q_opt: diffNullable(targetStratum.q_opt, baseStratum.q_opt),
      delta_h_struct: diffNullable(targetStratum.h_struct, baseStratum.h_struct),
      delta_hhi_in: diffNullable(targetStratum.hhi_in, baseStratum.hhi_in),
      delta_sdp: (targetStratum.sdp_violations || []).length - (baseStratum.sdp_violations || []).length,
      added_sccs: addedSccs,
      removed_sccs: removedSccs,
      added_sdp_edges: addedSdp,
      removed_sdp_edges: removedSdp,
    };
  }

  const FULL_GIT_SHA = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

  // Canonical proof applicability check (#712): NEVER accepts prefix agreement,
  // NEVER promotes an unpinned or abbreviated target to verified_current,
  // NEVER equates approval, revoked/superseded/failed/withheld receipts, or claimed
  // completion with verified completion.
  function failedOutcome(value) {
    return value === false || ['failed', 'error', 'denied', 'false'].includes(String(value).trim().toLowerCase());
  }

  function classifyProofApplicability(proof, targetCommitSha, treeSha) {
    if (!proof || typeof proof !== 'object') return 'unlinked';
    if (proof.withheld === true || proof.redacted === true) return 'unresolved';
    if (failedOutcome(proof.outcome)) return 'observed_unproven';
    const state = String(proof.state || '').trim().toLowerCase();
    const candCommit = String(proof.candidate_commit || proof.candidate_sha || '').trim().toLowerCase();
    const target = String(targetCommitSha || '').trim().toLowerCase();

    if (state === 'revoked' || state === 'superseded' || STALE_PROOF_STATES.has(state)) return 'proven_stale';
    if (VERIFIED_PROOF_STATES.has(state)) {
      // Exact full 40-hex SHA-1 or 64-hex SHA-256 Git object identity is mandatory.
      if (!FULL_GIT_SHA.test(target) || !FULL_GIT_SHA.test(candCommit)) {
        return 'observed_unproven';
      }
      if (candCommit !== target) return 'proven_stale';
      const normTree = String(treeSha || '').trim().toLowerCase();
      const candTree = String(proof.candidate_tree || '').trim().toLowerCase();
      if (normTree && (!FULL_GIT_SHA.test(normTree) || candTree !== normTree)) return 'unresolved';
      return 'verified_current';
    }
    return 'observed_unproven';
  }

  function matchComponentForScope(scopeText, components) {
    const s = String(scopeText || '').trim().toLowerCase();
    if (!s) return [];
    const hits = [];
    for (const c of components) {
      const idLow = c.id.toLowerCase();
      const slugLow = c.slug.toLowerCase();
      if (s === idLow || s === slugLow || s.includes(idLow) || s.includes(slugLow) || slugLow.includes(s)) {
        hits.push(c.id);
      }
    }
    return hits;
  }

  function computeFourRealityTensor(components, codeEdges, manifold, snapshot, targetCommitSha) {
    const compIds = new Set(components.map(function (c) { return c.id; }));
    const compById = new Map(components.map(function (c) { return [c.id, c]; }));
    const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
    const proofs = snapshot && Array.isArray(snapshot.proofs) ? snapshot.proofs : [];
    const correspondences = manifold && Array.isArray(manifold.correspondences) ? manifold.correspondences : [];

    // Build task -> component links strictly from explicit correspondences or exact scope matches.
    const taskToComps = new Map();
    const compToTasks = new Map();
    const intendedUnobserved = new Set();

    for (const corr of correspondences) {
      if (!corr) continue;
      const cid = String(corr.component_id || corr.component || '').trim();
      const tid = String(corr.task_id || corr.subject_id || corr.governance_id || '').trim();
      if (cid && tid) {
        if (!taskToComps.has(tid)) taskToComps.set(tid, new Set());
        taskToComps.get(tid).add(cid);
        if (compIds.has(cid)) {
          if (!compToTasks.has(cid)) compToTasks.set(cid, new Set());
          compToTasks.get(cid).add(tid);
        } else {
          intendedUnobserved.add('component_ref::' + cid);
        }
      }
    }

    // Freeze explicit links before adding navigational scope hints.
    const recordedComponents = new Map();
    for (const [task, ids] of taskToComps) recordedComponents.set(task, new Set(ids));

    for (const t of tasks) {
      if (!t || !t.id) continue;
      const scopeHints = [t.scope, t.dir_path, t.component].filter(Boolean);
      let matchedAny = taskToComps.has(t.id) && taskToComps.get(t.id).size > 0;
      for (const hint of scopeHints) {
        const hits = matchComponentForScope(hint, components);
        for (const cid of hits) {
          matchedAny = true;
          if (!taskToComps.has(t.id)) taskToComps.set(t.id, new Set());
          taskToComps.get(t.id).add(cid);
          if (!compToTasks.has(cid)) compToTasks.set(cid, new Set());
          compToTasks.get(cid).add(t.id);
        }
      }
      if (!matchedAny && (t.status === 'open' || t.status === 'in_progress' || t.status === 'blocked' || t.status === 'pending')) {
        intendedUnobserved.add('task::' + t.id);
      }
    }

    // Evaluate proofs per component with strict canonical current proof applicability.
    const compVerified = new Set();
    const compStale = new Set();
    for (const p of proofs) {
      if (!p) continue;
      const app = classifyProofApplicability(p, targetCommitSha, manifold?.tree_sha);
      const boundComps = new Set();
      if (p.component_id) {
        if (compIds.has(String(p.component_id))) boundComps.add(String(p.component_id));
      } else if (p.task_id) {
        const linked = recordedComponents.get(String(p.task_id));
        if (linked?.size === 1) {
          const [cid] = linked;
          if (compIds.has(cid)) boundComps.add(cid);
        }
      }
      for (const cid of boundComps) {
        if (app === 'verified_current') compVerified.add(cid);
        else if (app === 'proven_stale') compStale.add(cid);
      }
    }

    // Active / modified components and their untouched downstream static dependents
    const activeSet = new Set();
    for (const c of components) {
      if (c.change_kind === 'added' || c.change_kind === 'modified' || compToTasks.has(c.id)) {
        activeSet.add(c.id);
      }
    }
    const potentialUntouched = new Set();
    for (const e of codeEdges) {
      if (activeSet.has(e.to) && !activeSet.has(e.from) && !compVerified.has(e.from) && !compStale.has(e.from)) {
        potentialUntouched.add(e.from);
      }
    }

    const verifiedCurrent = [];
    const provenStale = [];
    const observedUnproven = [];
    const unobservedKnowledgeBoundary = [];

    const compCompleteness = manifold && manifold.completeness ? manifold.completeness : null;
    const repoSourceUnavailable = !manifold || components.length === 0 || Boolean(compCompleteness && compCompleteness.source_unavailable);
    if (repoSourceUnavailable) {
      unobservedKnowledgeBoundary.push('coverage::cloud_source_projection_unavailable');
    }
    if (snapshot && snapshot.window && snapshot.window.bounded) {
      unobservedKnowledgeBoundary.push('coverage::cloud_event_window_bounded');
    }

    for (const c of components) {
      if (c.partial_coverage) {
        unobservedKnowledgeBoundary.push(c.canonical_id);
      }
      if (compVerified.has(c.id)) {
        verifiedCurrent.push(c.canonical_id);
      } else if (compStale.has(c.id)) {
        provenStale.push(c.canonical_id);
      } else if (!potentialUntouched.has(c.id)) {
        observedUnproven.push(c.canonical_id);
      }
    }

    const potentialList = Array.from(potentialUntouched)
      .map(function (id) { return compById.get(id) ? compById.get(id).canonical_id : ('source_component::' + id); })
      .sort();
    const intendedList = Array.from(intendedUnobserved).sort();
    verifiedCurrent.sort();
    provenStale.sort();
    observedUnproven.sort();
    unobservedKnowledgeBoundary.sort();

    return {
      intended_unobserved: {
        state: 'intended_unobserved',
        count: intendedList.length,
        entity_ids: intendedList,
        basis: 'Active Cloud governance intents or tasks without a matching component in the published structural projection.',
      },
      observed_unproven: {
        state: 'observed_unproven',
        count: observedUnproven.length,
        entity_ids: observedUnproven,
        basis: 'Observed structural components lacking a current revision-bound verified proof attestation (claimed completion and approval are never equated with verified proof).',
      },
      proven_stale: {
        state: 'proven_stale',
        count: provenStale.length,
        entity_ids: provenStale,
        basis: 'Components whose recorded proof attestation is stale, superseded, revoked, or bound to a different commit SHA than the pinned revision.',
      },
      potential_untouched: {
        state: 'potential_untouched',
        count: potentialList.length,
        entity_ids: potentialList,
        basis: 'Static structural dependents of active/modified components that remain untouched and unbound in the current projection.',
      },
      verified_current: {
        state: 'verified_current',
        count: verifiedCurrent.length,
        entity_ids: verifiedCurrent,
        basis: 'Components backed by an independently verified proof attestation bound strictly to the exact current pinned commit SHA.',
      },
      unobserved_knowledge_boundary: {
        state: 'unobserved_knowledge_boundary',
        count: unobservedKnowledgeBoundary.length,
        entity_ids: unobservedKnowledgeBoundary,
        basis: 'Explicit Cloud observation limits: unpublished source projection, partial structural coverage, or bounded Cloud event window.',
      },
    };
  }

  function computeCloudQuantitativeMetrics(opts) {
    const o = opts || {};
    const manifold = o.manifold || null;
    const compareManifold = o.compareManifold || null;
    const snapshot = o.snapshot || null;
    const generatedAt = String(o.generatedAt || (manifold && manifold.generated_at) || (snapshot && snapshot.generated_at) || new Date().toISOString());
    const repository = String(o.repository || (manifold && manifold.repository) || (snapshot && snapshot.source && snapshot.source.repository) || '');
    const repoScope = String(o.repoScope || repository || 'default');
    const selectedRev = String((manifold && (manifold.selected_rev || manifold.commit_sha)) || '');
    const treeSha = String((manifold && manifold.tree_sha) || '');

    const components = normalizeComponents(manifold);
    const compSet = new Set(components.map(function (c) { return c.id; }));
    const codeEdges = normalizeEdges(manifold, compSet, false);
    const fullEdges = normalizeEdges(manifold, compSet, true);

    const codeGraph = computeStratumMetrics('code_graph', components, codeEdges);
    const fullGraph = computeStratumMetrics('full_graph', components, fullEdges);

    let structuralDiff = null;
    let fullStructuralDiff = null;
    let compareRevision = null;
    if (compareManifold && Array.isArray(compareManifold.components)) {
      const cmpComponents = normalizeComponents(compareManifold);
      const cmpSet = new Set(cmpComponents.map(function (c) { return c.id; }));
      const cmpCodeEdges = normalizeEdges(compareManifold, cmpSet, false);
      const cmpFullEdges = normalizeEdges(compareManifold, cmpSet, true);
      const cmpCodeGraph = computeStratumMetrics('code_graph', cmpComponents, cmpCodeEdges);
      const cmpFullGraph = computeStratumMetrics('full_graph', cmpComponents, cmpFullEdges);
      const cmpRev = String(compareManifold.selected_rev || compareManifold.commit_sha || '');
      const cmpTree = String(compareManifold.tree_sha || '');
      structuralDiff = computeStructuralDiff(codeGraph, cmpCodeGraph, cmpRev, selectedRev);
      fullStructuralDiff = computeStructuralDiff(fullGraph, cmpFullGraph, cmpRev, selectedRev);
      compareRevision = {
        sha: cmpRev,
        short_sha: cmpRev.slice(0, 7),
        tree_sha: cmpTree,
      };
    }

    const fourReality = computeFourRealityTensor(components, codeEdges, manifold, snapshot, selectedRev);
    const sourceUnavailable = !manifold || components.length === 0 || Boolean(manifold.completeness && manifold.completeness.source_unavailable);

    const resp = {
      schema_version: QUANTITATIVE_METRICS_SCHEMA_VERSION,
      generated_at: generatedAt,
      read_only: true,
      surface: 'cloud_hosted',
      repository: repository,
      repo_scope: repoScope,
      revision: {
        sha: selectedRev,
        short_sha: selectedRev.slice(0, 7),
        tree_sha: treeSha,
        is_head: true,
      },
      metric_registry: defaultMetricRegistry(),
      code_graph: codeGraph,
      full_graph: fullGraph,
      four_reality: fourReality,
      coverage: {
        source_unavailable: sourceUnavailable,
        partial_coverage: sourceUnavailable || Boolean(manifold && manifold.completeness && manifold.completeness.partial_coverage) || Boolean(snapshot && snapshot.window && snapshot.window.bounded),
        source_free_cloud: true,
        published_revisions_count: manifold && Array.isArray(manifold.available_revisions)
          ? manifold.available_revisions.length
          : (manifold && Array.isArray(manifold.revisions) ? manifold.revisions.length : 0),
        disclosure: sourceUnavailable
          ? 'No authorized structural projection is published for this repository; undefined ratio/entropy/modularity metrics remain null (never coerced to 0).'
          : 'Computed deterministically from authorized source-free Cloud structural projection and governance snapshot.',
      },
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
    if (compareRevision) resp.compare_revision = compareRevision;
    if (structuralDiff) resp.structural_diff = structuralDiff;
    if (fullStructuralDiff) resp.full_structural_diff = fullStructuralDiff;
    return resp;
  }

  // =========================================================================
  // 2. Composable Spatial Reasoning Algebra (darkmatter.reasoning_result.v1)
  // =========================================================================

  function normalizeReasoningExpr(expr) {
    if (!expr || typeof expr !== 'object' || Array.isArray(expr)) return null;
    let op = String(expr.op || '').trim().toLowerCase();
    let cmp = String(expr.cmp || expr.comparator || expr.metric_op || '').trim();
    if (expr.type) {
      const t = String(expr.type).trim().toLowerCase();
      if (t === 'metric_filter' && !cmp && VALID_CMP.has(op)) {
        cmp = op;
        op = 'metric_filter';
      } else if (!op) {
        op = t;
      }
    }
    const out = { op: op };
    if (Array.isArray(expr.ids) && expr.ids.length > 0) out.ids = dedupSorted(expr.ids, false);
    if (expr.region_id) out.region_id = String(expr.region_id).trim();
    if (expr.layer) out.layer = String(expr.layer).trim().toLowerCase();
    if (expr.path_prefix) out.path_prefix = String(expr.path_prefix).trim();
    if (Array.isArray(expr.seed_ids) && expr.seed_ids.length > 0) out.seed_ids = dedupSorted(expr.seed_ids, false);
    if (expr.direction) out.direction = String(expr.direction).trim().toLowerCase();
    if (Number.isFinite(Number(expr.hops)) && Number(expr.hops) > 0) out.hops = Math.trunc(Number(expr.hops));
    if (expr.stratum) out.stratum = String(expr.stratum).trim().toLowerCase();
    if (expr.governance_ref) out.governance_ref = String(expr.governance_ref).trim();
    if (expr.state) out.state = String(expr.state).trim().toLowerCase();
    if (expr.compare_rev) out.compare_rev = String(expr.compare_rev).trim().toLowerCase();
    if (Array.isArray(expr.change_kinds) && expr.change_kinds.length > 0) out.change_kinds = dedupSorted(expr.change_kinds, true);
    if (expr.metric) out.metric = String(expr.metric).trim().toLowerCase();
    if (cmp) out.cmp = cmp;
    if (expr.value !== undefined && expr.value !== null) {
      const numVal = Number(expr.value);
      out.value = Number.isFinite(numVal) ? round6(numVal) : numVal;
    }
    if (expr.target) out.target = String(expr.target).trim().toLowerCase();
    if (expr.axis) out.axis = String(expr.axis).trim().toLowerCase();

    let rawKids = null;
    if (Array.isArray(expr.children) && expr.children.length > 0) rawKids = expr.children;
    else if (expr.left && expr.right) rawKids = [expr.left, expr.right];
    else if (expr.child) rawKids = [expr.child];
    else if (expr.left) rawKids = [expr.left];
    if (rawKids) {
      out.children = rawKids.map(normalizeReasoningExpr);
    }
    return out;
  }

  function validateReasoningExpr(expr) {
    const norm = normalizeReasoningExpr(expr);
    if (!norm || !norm.op) return { ok: false, nodes: 0, depth: 0, error: 'Missing reasoning expression.' };

    let totalNodes = 0;
    let maxDepth = 0;

    function walk(node, depth) {
      if (!node || typeof node !== 'object') return 'Malformed reasoning AST node.';
      totalNodes += 1;
      if (depth > maxDepth) maxDepth = depth;
      if (depth > REASONING_MAX_DEPTH) {
        return 'Reasoning expression exceeds maximum depth (' + REASONING_MAX_DEPTH + ').';
      }
      if (totalNodes > REASONING_MAX_NODES) {
        return 'Reasoning expression exceeds maximum node count (' + REASONING_MAX_NODES + ').';
      }
      const op = node.op;
      const kids = Array.isArray(node.children) ? node.children : [];

      if (op === 'entity') {
        if (kids.length > 0) return 'entity atom cannot have children.';
        if (!Array.isArray(node.ids) || node.ids.length === 0) return 'entity atom requires at least one id.';
        return null;
      }
      if (op === 'region') {
        if (kids.length > 0) return 'region atom cannot have children.';
        if (!node.region_id && !node.layer && !node.path_prefix) return 'region atom requires region_id, layer, or path_prefix.';
        return null;
      }
      if (op === 'neighborhood') {
        if (kids.length > 0) return 'neighborhood atom cannot have children.';
        if (!Array.isArray(node.seed_ids) || node.seed_ids.length === 0) return 'neighborhood atom requires seed_ids.';
        if (node.direction && !['upstream', 'downstream', 'both'].includes(node.direction)) {
          return 'neighborhood direction must be upstream, downstream, or both.';
        }
        if (node.hops !== undefined && (node.hops < 1 || node.hops > REASONING_MAX_HOPS)) {
          return 'neighborhood hops must be between 1 and ' + REASONING_MAX_HOPS + '.';
        }
        if (node.stratum && !VALID_STRATA.has(node.stratum)) return 'invalid stratum on neighborhood atom.';
        return null;
      }
      if (op === 'governed_by') {
        if (kids.length > 0) return 'governed_by atom cannot have children.';
        if (!node.governance_ref) return 'governed_by atom requires governance_ref.';
        return null;
      }
      if (op === 'four_reality') {
        if (kids.length > 0) return 'four_reality atom cannot have children.';
        if (!VALID_FOUR_REALITY.has(node.state)) return 'invalid four_reality state.';
        return null;
      }
      if (op === 'revision_delta') {
        if (kids.length > 0) return 'revision_delta atom cannot have children.';
        if (node.change_kinds && node.change_kinds.some(function (k) { return !VALID_CHANGE_KINDS.has(k); })) {
          return 'invalid change_kind in revision_delta.';
        }
        return null;
      }
      if (op === 'metric_filter') {
        if (kids.length > 0) return 'metric_filter atom cannot have children.';
        if (!VALID_METRICS.has(node.metric)) return 'invalid metric_filter metric.';
        if (!VALID_CMP.has(node.cmp)) return 'invalid metric_filter comparator.';
        if (node.value === undefined || !Number.isFinite(Number(node.value))) return 'metric_filter requires finite numeric value.';
        if (node.stratum && !VALID_STRATA.has(node.stratum)) return 'invalid stratum on metric_filter.';
        return null;
      }
      if (op === 'union' || op === 'intersect' || op === 'difference' || op === 'compare') {
        if (kids.length !== 2) return op + ' operator requires exactly 2 children.';
        for (const k of kids) {
          const err = walk(k, depth + 1);
          if (err) return err;
        }
        return null;
      }
      if (op === 'project') {
        if (kids.length !== 1) return 'project operator requires exactly 1 child.';
        if (!VALID_PROJECT_TARGETS.has(node.target)) return 'project target must be governance, code, or spacetime.';
        return walk(kids[0], depth + 1);
      }
      if (op === 'decompose') {
        if (kids.length !== 1) return 'decompose operator requires exactly 1 child.';
        if (!VALID_DECOMPOSE_AXES.has(node.axis)) return 'invalid decompose axis.';
        return walk(kids[0], depth + 1);
      }
      return 'Unknown reasoning operator: ' + op;
    }

    const err = walk(norm, 1);
    if (err) return { ok: false, nodes: totalNodes, depth: maxDepth, error: err, expr: norm };
    return { ok: true, nodes: totalNodes, depth: maxDepth, error: null, expr: norm };
  }

  function computeReasoningExprDigest(expr) {
    const norm = normalizeReasoningExpr(expr);
    return sha256Hex(canonicalStringify(norm));
  }

  function compareNumeric(lhs, cmp, rhs) {
    if (lhs === null || lhs === undefined || !Number.isFinite(Number(lhs))) return false;
    const a = Number(lhs);
    const b = Number(rhs);
    switch (cmp) {
      case '>=': return a >= b - 1e-12;
      case '<=': return a <= b + 1e-12;
      case '>': return a > b + 1e-12;
      case '<': return a < b - 1e-12;
      case '==': return Math.abs(a - b) <= 1e-9;
      default: return false;
    }
  }

  function computeInducedMetricsSubset(subsetIds, componentsById, dirEdges) {
    const subComps = [];
    const subSet = new Set();
    for (const id of subsetIds) {
      const c = componentsById.get(id);
      if (c && !subSet.has(c.id)) {
        subSet.add(c.id);
        subComps.push(c);
      }
    }
    subComps.sort(function (a, b) { return a.id.localeCompare(b.id); });
    const subEdges = dirEdges.filter(function (e) { return subSet.has(e.from) && subSet.has(e.to); });
    const sm = computeStratumMetrics('code_graph', subComps, subEdges);

    let instSum = 0;
    let instCount = 0;
    for (const m of sm.modules) {
      if (m.instability !== null && m.instability !== undefined) {
        instSum += m.instability;
        instCount += 1;
      }
    }
    const meanInstability = instCount > 0 ? round6(instSum / instCount) : null;
    const inducedEdges = subEdges.map(function (e, idx) {
      return {
        edge_id: 'edge:' + e.from + '->' + e.to + ':' + idx,
        from_canonical_id: componentsById.get(e.from).canonical_id,
        to_canonical_id: componentsById.get(e.to).canonical_id,
        from: e.from,
        to: e.to,
        edge_kind: e.kind,
        weight: e.weight || 1,
      };
    });
    return {
      inducedEdges: inducedEdges,
      inducedMetrics: {
        v: sm.v,
        e_dir: sm.e_dir,
        e_undir: sm.e_undir,
        beta_0: sm.beta_0,
        beta_1: sm.beta_1,
        triangles_total: sm.triangles_total,
        triangles_cyclic: sm.triangles_cyclic,
        sccs_count: sm.sccs.length,
        sdp_violations_count: sm.sdp_violations.length,
        mean_instability: meanInstability,
        hhi_in: sm.hhi_in,
      },
    };
  }

  function evaluateCloudReasoning(opts) {
    const o = opts || {};
    const check = validateReasoningExpr(o.expr);
    if (!check.ok) {
      const err = new Error(check.error || 'invalid_reasoning_expression');
      err.code = 'invalid_reasoning_expression';
      throw err;
    }
    const expr = check.expr;
    const stratum = VALID_STRATA.has(String(o.stratum || '').toLowerCase())
      ? String(o.stratum).toLowerCase()
      : 'code_graph';
    const manifold = o.manifold || null;
    const snapshot = o.snapshot || null;
    const compareManifold = o.compareManifold || null;
    const metrics = o.metrics || computeCloudQuantitativeMetrics({
      manifold: manifold,
      compareManifold: compareManifold,
      snapshot: snapshot,
      repository: o.repository,
      repoScope: o.repoScope,
    });

    const components = normalizeComponents(manifold);
    const compById = new Map();
    const compByCanonical = new Map();
    for (const c of components) {
      compById.set(c.id, c);
      compByCanonical.set(c.canonical_id, c);
    }
    const compSet = new Set(components.map(function (c) { return c.id; }));
    const includeSpec = stratum === 'full_graph';
    const activeEdges = normalizeEdges(manifold, compSet, includeSpec);
    const activeStratum = stratum === 'full_graph' ? metrics.full_graph : metrics.code_graph;
    const moduleMetricsById = new Map((activeStratum.modules || []).map(function (m) { return [m.id, m]; }));
    const sdpViolatingSet = new Set();
    for (const sdp of (activeStratum.sdp_violations || [])) {
      sdpViolatingSet.add(sdp.from);
      sdpViolatingSet.add(sdp.to);
    }

    const resolveCompId = function (ref) {
      const s = String(ref || '').trim();
      if (compById.has(s)) return s;
      if (compByCanonical.has(s)) return compByCanonical.get(s).id;
      const idx = s.lastIndexOf('::');
      if (idx >= 0 && compById.has(s.slice(idx + 2))) return s.slice(idx + 2);
      return '';
    };

    const fourRealityByComp = new Map();
    const frTensor = metrics.four_reality || {};
    for (const stName of VALID_FOUR_REALITY) {
      const bucket = frTensor[stName];
      const ids = bucket && Array.isArray(bucket.entity_ids) ? bucket.entity_ids : [];
      for (const cid of ids) {
        const compId = resolveCompId(cid);
        if (compId && !fourRealityByComp.has(compId)) {
          fourRealityByComp.set(compId, stName);
        }
      }
    }

    const outAdj = new Map();
    const inAdj = new Map();
    for (const c of components) {
      outAdj.set(c.id, []);
      inAdj.set(c.id, []);
    }
    for (const e of activeEdges) {
      outAdj.get(e.from).push(e.to);
      inAdj.get(e.to).push(e.from);
    }

    const correspondences = manifold && Array.isArray(manifold.correspondences) ? manifold.correspondences : [];
    const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : [];

    let venn = null;
    let projection = null;
    let partitions = null;

    function evalNode(node) {
      const op = node.op;
      if (op === 'entity') {
        const out = new Set();
        for (const id of node.ids || []) {
          const cid = resolveCompId(id);
          if (cid) out.add(cid);
        }
        return out;
      }
      if (op === 'region') {
        const out = new Set();
        for (const c of components) {
          if (node.layer && c.layer !== node.layer) continue;
          if (node.path_prefix && !c.slug.startsWith(node.path_prefix) && !c.id.startsWith(node.path_prefix)) continue;
          if (node.region_id && c.layer !== node.region_id.toLowerCase() && c.id !== node.region_id && !c.slug.startsWith(node.region_id)) continue;
          out.add(c.id);
        }
        return out;
      }
      if (op === 'neighborhood') {
        const dir = node.direction || 'both';
        const hops = Math.max(1, Math.min(REASONING_MAX_HOPS, node.hops || 1));
        const out = new Set();
        let frontier = new Set();
        for (const s of node.seed_ids || []) {
          const cid = resolveCompId(s);
          if (cid) {
            out.add(cid);
            frontier.add(cid);
          }
        }
        for (let h = 0; h < hops; h++) {
          const next = new Set();
          for (const cur of frontier) {
            if (dir === 'downstream' || dir === 'both') {
              for (const nb of outAdj.get(cur) || []) {
                if (!out.has(nb)) { out.add(nb); next.add(nb); }
              }
            }
            if (dir === 'upstream' || dir === 'both') {
              for (const nb of inAdj.get(cur) || []) {
                if (!out.has(nb)) { out.add(nb); next.add(nb); }
              }
            }
          }
          frontier = next;
        }
        return out;
      }
      if (op === 'governed_by') {
        const ref = String(node.governance_ref || 'any_bound').trim();
        const out = new Set();
        for (const corr of correspondences) {
          const cid = resolveCompId(corr.component_id || corr.component);
          const tid = String(corr.task_id || corr.subject_id || corr.governance_id || '').trim();
          if (cid && (ref === 'any_bound' || tid === ref)) out.add(cid);
        }
        for (const t of tasks) {
          if (ref !== 'any_bound' && t.id !== ref && t.intent_anchor !== ref) continue;
          for (const hint of [t.scope, t.dir_path, t.component].filter(Boolean)) {
            for (const cid of matchComponentForScope(hint, components)) out.add(cid);
          }
        }
        return out;
      }
      if (op === 'four_reality') {
        const out = new Set();
        const bucket = frTensor[node.state];
        const ids = bucket && Array.isArray(bucket.entity_ids) ? bucket.entity_ids : [];
        for (const rawId of ids) {
          const cid = resolveCompId(rawId);
          if (cid) out.add(cid);
        }
        return out;
      }
      if (op === 'revision_delta') {
        const kinds = new Set(node.change_kinds || ['added', 'modified', 'removed']);
        const out = new Set();
        const cmpSet = compareManifold
          ? new Set(normalizeComponents(compareManifold).map(function (c) { return c.id; }))
          : null;
        for (const c of components) {
          if (c.change_kind && kinds.has(c.change_kind)) {
            out.add(c.id);
          } else if (cmpSet && !cmpSet.has(c.id) && kinds.has('added')) {
            out.add(c.id);
          }
        }
        return out;
      }
      if (op === 'metric_filter') {
        const out = new Set();
        for (const c of components) {
          const m = moduleMetricsById.get(c.id);
          if (!m) continue;
          let val = null;
          if (node.metric === 'cb_dir') val = m.cb_dir;
          else if (node.metric === 'cb_undir') val = m.cb_undir;
          else if (node.metric === 'instability') val = m.instability;
          else if (node.metric === 'ca') val = m.ca;
          else if (node.metric === 'ce') val = m.ce;
          else if (node.metric === 'in_scc') val = m.in_scc ? 1 : 0;
          else if (node.metric === 'sdp_violating') val = sdpViolatingSet.has(c.id) ? 1 : 0;
          else if (node.metric === 'bytes') val = c.bytes;
          if (compareNumeric(val, node.cmp, node.value)) out.add(c.id);
        }
        return out;
      }
      if (op === 'union') {
        const left = evalNode(node.children[0]);
        const right = evalNode(node.children[1]);
        const out = new Set(left);
        for (const x of right) out.add(x);
        return out;
      }
      if (op === 'intersect') {
        const left = evalNode(node.children[0]);
        const right = evalNode(node.children[1]);
        const out = new Set();
        for (const x of left) if (right.has(x)) out.add(x);
        return out;
      }
      if (op === 'difference') {
        const left = evalNode(node.children[0]);
        const right = evalNode(node.children[1]);
        const out = new Set();
        for (const x of left) if (!right.has(x)) out.add(x);
        return out;
      }
      if (op === 'compare') {
        const left = evalNode(node.children[0]);
        const right = evalNode(node.children[1]);
        const onlyLeft = [];
        const both = [];
        const onlyRight = [];
        for (const x of left) {
          if (right.has(x)) both.push(x);
          else onlyLeft.push(x);
        }
        for (const x of right) {
          if (!left.has(x)) onlyRight.push(x);
        }
        onlyLeft.sort(); both.sort(); onlyRight.sort();
        const leftSorted = Array.from(left).sort();
        const rightSorted = Array.from(right).sort();
        const unionCount = onlyLeft.length + both.length + onlyRight.length;
        const leftInd = computeInducedMetricsSubset(leftSorted, compById, activeEdges).inducedMetrics;
        const rightInd = computeInducedMetricsSubset(rightSorted, compById, activeEdges).inducedMetrics;
        venn = {
          left_ids: leftSorted.map(function (id) { return compById.get(id).canonical_id; }),
          right_ids: rightSorted.map(function (id) { return compById.get(id).canonical_id; }),
          only_left: onlyLeft.map(function (id) { return compById.get(id).canonical_id; }),
          both: both.map(function (id) { return compById.get(id).canonical_id; }),
          only_right: onlyRight.map(function (id) { return compById.get(id).canonical_id; }),
          left_count: leftSorted.length,
          right_count: rightSorted.length,
          only_left_count: onlyLeft.length,
          both_count: both.length,
          only_right_count: onlyRight.length,
          jaccard: unionCount > 0 ? round6(both.length / unionCount) : null,
          left_metrics: leftInd,
          right_metrics: rightInd,
          diff: {
            delta_v: rightInd.v - leftInd.v,
            delta_e: rightInd.e_undir - leftInd.e_undir,
            delta_e_dir: rightInd.e_dir - leftInd.e_dir,
            delta_beta_1: rightInd.beta_1 - leftInd.beta_1,
            delta_triangles: rightInd.triangles_total - leftInd.triangles_total,
            delta_scc: rightInd.sccs_count - leftInd.sccs_count,
            delta_sdp: rightInd.sdp_violations_count - leftInd.sdp_violations_count,
          },
        };
        const out = new Set(left);
        for (const x of right) out.add(x);
        return out;
      }
      if (op === 'project') {
        const source = Array.from(evalNode(node.children[0])).sort();
        const projected = new Set();
        const unprojected = [];
        const projEdges = [];
        for (const id of source) {
          const c = compById.get(id);
          let bound = false;
          if (node.target === 'governance') {
            for (const corr of correspondences) {
              if (resolveCompId(corr.component_id || corr.component) === id) {
                const tid = String(corr.task_id || corr.subject_id || corr.governance_id || '').trim();
                if (tid) {
                  bound = true;
                  projected.add('task::' + tid);
                  projEdges.push({ from: c.canonical_id, to: 'task::' + tid, relation: 'governed_by', basis: 'explicit_correspondence', status: 'verified' });
                }
              }
            }
            for (const t of tasks) {
              const hints = [t.scope, t.dir_path, t.component].filter(Boolean);
              if (hints.some(function (h) { return matchComponentForScope(h, [c]).length > 0; })) {
                bound = true;
                projected.add('task::' + t.id);
                projEdges.push({ from: c.canonical_id, to: 'task::' + t.id, relation: 'scoped_to', basis: 'cloud_snapshot_scope', status: t.verification_state || 'unverified' });
              }
            }
          } else if (node.target === 'spacetime') {
            const revs = manifold && Array.isArray(manifold.revisions) ? manifold.revisions : [];
            for (const r of revs) {
              const touched = Array.isArray(r.touched_components) ? r.touched_components : [];
              if (touched.includes(id) || touched.includes(c.canonical_id)) {
                bound = true;
                const revKey = 'commit::' + String(r.sha || r.short_sha || '');
                projected.add(revKey);
                projEdges.push({ from: c.canonical_id, to: revKey, relation: 'touched_in_revision', basis: 'published_structural_projection', status: 'observed', revision_sha: String(r.sha || '') });
              }
            }
          } else if (node.target === 'code') {
            bound = true;
            projected.add(c.canonical_id);
          }
          if (!bound) unprojected.push(c.canonical_id);
        }
        projection = {
          target: node.target,
          source_ids: source.map(function (id) { return compById.get(id).canonical_id; }),
          projected_ids: Array.from(projected).sort(),
          projection_edges: projEdges,
          unprojected_ids: unprojected.sort(),
        };
        return new Set(source);
      }
      if (op === 'decompose') {
        const source = Array.from(evalNode(node.children[0])).sort();
        const buckets = new Map();
        for (const id of source) {
          const c = compById.get(id);
          const m = moduleMetricsById.get(id);
          let key = 'other';
          let label = 'Other';
          if (node.axis === 'layer') {
            key = c.layer;
            label = c.layer.toUpperCase();
          } else if (node.axis === 'scc_vs_acyclic') {
            key = (m && m.in_scc) ? 'in_scc' : 'acyclic';
            label = key === 'in_scc' ? 'In Directed Cycle (SCC)' : 'Acyclic';
          } else if (node.axis === 'four_reality') {
            key = fourRealityByComp.get(id) || 'observed_unproven';
            label = key.replace(/_/g, ' ');
          } else if (node.axis === 'instability_band') {
            if (!m || m.instability === null) { key = 'isolated_null'; label = 'Isolated (I = null)'; }
            else if (m.instability < 0.33) { key = 'stable'; label = 'Stable (I < 0.33)'; }
            else if (m.instability <= 0.67) { key = 'balanced'; label = 'Balanced (0.33 <= I <= 0.67)'; }
            else { key = 'volatile'; label = 'Volatile (I > 0.67)'; }
          } else if (node.axis === 'language') {
            key = c.language || 'unknown';
            label = key.toUpperCase();
          }
          if (!buckets.has(key)) buckets.set(key, { key: key, label: label, ids: [] });
          buckets.get(key).ids.push(id);
        }
        partitions = Array.from(buckets.values())
          .sort(function (a, b) { return a.key.localeCompare(b.key); })
          .map(function (b) {
            const sub = computeInducedMetricsSubset(b.ids, compById, activeEdges);
            return {
              key: b.key,
              label: b.label,
              ids: b.ids.map(function (id) { return compById.get(id).canonical_id; }),
              count: b.ids.length,
              induced_metrics: sub.inducedMetrics,
            };
          });
        return new Set(source);
      }
      return new Set();
    }

    const matchedCompIds = Array.from(evalNode(expr)).sort();
    const resultCanonicalIds = matchedCompIds.map(function (id) { return compById.get(id).canonical_id; });
    const induced = computeInducedMetricsSubset(matchedCompIds, compById, activeEdges);

    const fourRealityBreakdown = {
      intended_unobserved: 0,
      observed_unproven: 0,
      proven_stale: 0,
      potential_untouched: 0,
      verified_current: 0,
      unobserved_knowledge_boundary: 0,
    };
    for (const id of matchedCompIds) {
      const st = fourRealityByComp.get(id) || 'observed_unproven';
      if (Object.prototype.hasOwnProperty.call(fourRealityBreakdown, st)) {
        fourRealityBreakdown[st] += 1;
      }
    }

    const exprDigest = computeReasoningExprDigest(expr);
    const revSha = String((manifold && (manifold.selected_rev || manifold.commit_sha)) || '');
    const treeSha = String((manifold && manifold.tree_sha) || '');

    const proofGaps = fourRealityBreakdown.observed_unproven + fourRealityBreakdown.proven_stale;
    const discrepancies = [];
    if (metrics.coverage && metrics.coverage.source_unavailable) {
      discrepancies.push({
        kind: 'source_unavailable',
        scope: metrics.repository || 'repository',
        detail: 'No published structural projection exists for this Cloud repository.',
      });
    }
    if (projection && projection.unprojected_ids.length > 0) {
      discrepancies.push({
        kind: 'unprojected_components',
        scope: projection.target,
        detail: projection.unprojected_ids.length + ' component(s) have no verified binding in ' + projection.target + '.',
        highlight_ids: projection.unprojected_ids.slice(0, 16),
      });
    }
    if (proofGaps > 0) {
      discrepancies.push({
        kind: 'proof_gap',
        scope: 'four_reality',
        detail: proofGaps + ' matched component(s) lack a current revision-bound verified proof attestation.',
        highlight_ids: resultCanonicalIds.slice(0, 16),
      });
    }

    const question = 'Spatial query (' + expr.op + ') on ' + stratum + ' (' + matchedCompIds.length + '/' + components.length + ' components)';
    const summary = 'Matched ' + matchedCompIds.length + ' of ' + components.length + ' published components on ' + stratum
      + ' (beta_0=' + induced.inducedMetrics.beta_0
      + ', beta_1=' + induced.inducedMetrics.beta_1
      + ', SCCs=' + induced.inducedMetrics.sccs_count
      + ', SDP=' + induced.inducedMetrics.sdp_violations_count
      + ', verified_current=' + fourRealityBreakdown.verified_current
      + ', observed_unproven=' + fourRealityBreakdown.observed_unproven
      + '). ' + HOSTED_CAPABILITY_BOUNDARY;

    const amnion = {
      deterministic: true,
      llm_used: false,
      question: question,
      summary: summary,
      measured_facts: [
        { id: 'matched_v', label: 'Matched Components', value: matchedCompIds.length, unit: 'components', basis: 'exact_ast_evaluation', highlight_ids: resultCanonicalIds.slice(0, 16) },
        { id: 'induced_beta_1', label: 'Induced Beta-1', value: induced.inducedMetrics.beta_1, unit: 'cycles', basis: 'induced_subgraph', highlight_ids: resultCanonicalIds.slice(0, 16) },
        { id: 'induced_sccs', label: 'Directed SCCs', value: induced.inducedMetrics.sccs_count, unit: 'sccs', basis: 'tarjan_scc', highlight_ids: resultCanonicalIds.slice(0, 16) },
        { id: 'induced_sdp', label: 'SDP Violations', value: induced.inducedMetrics.sdp_violations_count, unit: 'edges', basis: 'martin_instability', highlight_ids: resultCanonicalIds.slice(0, 16) },
      ],
      discrepancies: discrepancies,
      suggested_intent: {
        title: 'Inspect ' + matchedCompIds.length + ' matched component(s) (' + expr.op + ')',
        scope_ids: resultCanonicalIds,
        expr_digest: exprDigest,
        rev: revSha,
        proof_gaps_count: proofGaps,
        summary_text: summary,
        adjudicator_boundary: ADJUDICATOR_BOUNDARY,
      },
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };

    const result = {
      schema_version: REASONING_RESULT_SCHEMA_VERSION,
      read_only: true,
      surface: 'cloud_hosted',
      repository: metrics.repository || '',
      rev: revSha,
      tree_sha: treeSha,
      stratum: stratum,
      expr: expr,
      expr_digest: exprDigest,
      ast_nodes: check.nodes,
      ast_depth: check.depth,
      total_universe_count: components.length,
      result_ids: resultCanonicalIds,
      result_count: resultCanonicalIds.length,
      induced_edges: induced.inducedEdges,
      induced_metrics: induced.inducedMetrics,
      four_reality_breakdown: fourRealityBreakdown,
      amnion: amnion,
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
    if (venn) result.venn = venn;
    if (projection) result.projection = projection;
    if (partitions) result.partitions = partitions;
    return result;
  }

  // =========================================================================
  // 3. Local-First Investigations (darkmatter.investigation.v1)
  //    Strictly session-memory + JSON export/import, zero Cloud note upload, mandatory live seat re-verify
  // =========================================================================

  function computeInvestigationResultDigest(res) {
    const r = res || {};
    const ids = Array.isArray(r.result_ids) ? r.result_ids.slice().sort() : [];
    const ind = r.induced_metrics || {};
    // Match exact Go json.Marshal field order of canonicalResultDigestPayload!
    const raw = JSON.stringify({
      tree_sha: String(r.tree_sha || '').trim(),
      stratum: String(r.stratum || 'code_graph').trim().toLowerCase(),
      expr_digest: String(r.expr_digest || '').trim().toLowerCase(),
      result_ids: ids,
      induced_edges_count: Array.isArray(r.induced_edges) ? r.induced_edges.length : 0,
      beta0: Number(ind.beta_0 || 0),
      beta1: Number(ind.beta_1 || 0),
      scc_count: Number(ind.sccs_count || 0),
    });
    return sha256Hex(raw);
  }

  function validateInvestigationId(id) {
    const s = String(id || '');
    if (!s || s.length > INVESTIGATION_MAX_ID_LEN) return 'Investigation id length must be between 1 and ' + INVESTIGATION_MAX_ID_LEN + '.';
    if (s === '.' || s.startsWith('.') || s.includes('..') || s.includes('/') || s.includes('\\') || s.startsWith('-')) {
      return 'Investigation id contains forbidden path or flag characters.';
    }
    if (/[\u0000-\u001f\u007f]/.test(s) || !SAFE_ID_RE.test(s)) {
      return 'Investigation id must match ^[a-zA-Z0-9._-]{1,96}$.';
    }
    return null;
  }

  function scanForForbiddenImportContent(value, depth) {
    if (depth > 16 || value === null || value === undefined) return null;
    if (typeof value === 'string') {
      for (const rx of FORBIDDEN_IMPORT_VALUE_PATTERNS) {
        if (rx.test(value)) return 'Import payload contains forbidden secret, raw diff, or local filesystem path.';
      }
      return null;
    }
    if (typeof value !== 'object') return null;
    if (Array.isArray(value)) {
      for (const item of value) {
        const err = scanForForbiddenImportContent(item, depth + 1);
        if (err) return err;
      }
      return null;
    }
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_IMPORT_KEYS.has(k.toLowerCase())) {
        return 'Import payload contains forbidden key: ' + k;
      }
      const err = scanForForbiddenImportContent(v, depth + 1);
      if (err) return err;
    }
    return null;
  }

  function validateCloudInvestigation(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('invalid_investigation: payload must be an object');
    }
    for (const k of Object.keys(raw)) {
      if (!ALLOWED_INVESTIGATION_KEYS.has(k)) {
        throw new Error('invalid_investigation: disallowed field ' + k);
      }
    }
    const contentErr = scanForForbiddenImportContent(raw, 0);
    if (contentErr) throw new Error('invalid_investigation: ' + contentErr);

    const idErr = validateInvestigationId(raw.investigation_id);
    if (idErr) throw new Error('invalid_investigation: ' + idErr);

    const title = String(raw.title || '').trim();
    if (!title || title.length > INVESTIGATION_MAX_TITLE_CHARS || /[\u0000-\u001f\u007f]/.test(title)) {
      throw new Error('invalid_investigation: invalid title');
    }
    const notes = String(raw.notes || '').trim();
    if (notes.length > INVESTIGATION_MAX_NOTES_CHARS || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(notes)) {
      throw new Error('invalid_investigation: invalid notes');
    }
    const repository = String(raw.repository || '').trim();
    const projectId = String(raw.project_id || repository).trim();
    if (!repository || repository.length > 512 || !projectId || projectId.length > 512) {
      throw new Error('invalid_investigation: invalid repository binding');
    }
    const rev = String(raw.rev || '').trim().toLowerCase();
    if (rev && !SHORT_HEX_SHA_RE.test(rev)) {
      throw new Error('invalid_investigation: invalid rev');
    }
    const treeSha = String(raw.tree_sha || '').trim().toLowerCase();
    if (treeSha && !FULL_HEX_SHA_RE.test(treeSha)) {
      throw new Error('invalid_investigation: invalid tree_sha');
    }
    const perspective = String(raw.perspective || 'codebase').trim().toLowerCase();
    if (!VALID_PERSPECTIVES.has(perspective)) {
      throw new Error('invalid_investigation: invalid perspective');
    }
    const stratum = String(raw.stratum || 'code_graph').trim().toLowerCase();
    if (!VALID_STRATA.has(stratum)) {
      throw new Error('invalid_investigation: invalid stratum');
    }
    const scaleLevel = String(raw.scale_level || 'repository').trim().toLowerCase();
    if (!VALID_SCALE_LEVELS.has(scaleLevel)) {
      throw new Error('invalid_investigation: invalid scale_level');
    }
    const exprCheck = validateReasoningExpr(raw.expr);
    if (!exprCheck.ok) {
      throw new Error('invalid_investigation: ' + exprCheck.error);
    }
    const computedExprDigest = computeReasoningExprDigest(exprCheck.expr);
    if (raw.expr_digest && String(raw.expr_digest).toLowerCase() !== computedExprDigest) {
      throw new Error('invalid_investigation: expr_digest mismatch');
    }
    if (raw.recorded_result_digest && !SHA256_HEX_RE.test(String(raw.recorded_result_digest))) {
      throw new Error('invalid_investigation: invalid recorded_result_digest');
    }
    const dims = Array.isArray(raw.active_dimensions)
      ? raw.active_dimensions.slice(0, INVESTIGATION_MAX_DIMENSIONS).map(function (d) { return String(d || '').trim().slice(0, 64); }).filter(Boolean)
      : [];

    const normalized = {
      schema_version: INVESTIGATION_SCHEMA_VERSION,
      investigation_id: String(raw.investigation_id),
      title: title,
      notes: notes,
      created_at: String(raw.created_at || new Date().toISOString()),
      updated_at: String(raw.updated_at || raw.created_at || new Date().toISOString()),
      repository: repository,
      project_id: projectId,
      organization_id: String(raw.organization_id || '').trim(),
      rev: rev,
      tree_sha: treeSha,
      watermark: String(raw.watermark || '').trim(),
      compare_rev: String(raw.compare_rev || '').trim().toLowerCase(),
      perspective: perspective,
      stratum: stratum,
      scale_level: scaleLevel,
      active_dimensions: dims,
      active_lens: String(raw.active_lens || 'morphogenesis').trim().slice(0, 64),
      camera_pose: raw.camera_pose && typeof raw.camera_pose === 'object' ? {
        yaw: Number(raw.camera_pose.yaw) || 0,
        pitch: Number(raw.camera_pose.pitch) || 0,
        dist: Number(raw.camera_pose.dist) || 0,
        tx: Number(raw.camera_pose.tx) || 0,
        ty: Number(raw.camera_pose.ty) || 0,
        tz: Number(raw.camera_pose.tz) || 0,
      } : undefined,
      expr: exprCheck.expr,
      expr_digest: computedExprDigest,
      recorded_result_digest: String(raw.recorded_result_digest || '').toLowerCase(),
      recorded_result_count: Math.max(0, Math.trunc(Number(raw.recorded_result_count || 0))),
      recorded_total_universe_count: Math.max(0, Math.trunc(Number(raw.recorded_total_universe_count || 0))),
      recorded_amnion_question: String(raw.recorded_amnion_question || '').slice(0, 500),
      recorded_amnion_summary: String(raw.recorded_amnion_summary || '').slice(0, 1000),
      authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
      surface: 'cloud_hosted',
    };
    const encodedBytes = utf8Bytes(JSON.stringify(normalized)).length;
    if (encodedBytes > INVESTIGATION_MAX_BYTES) {
      throw new Error('invalid_investigation: exceeds 64 KiB limit');
    }
    return normalized;
  }

  function generateInvestigationId(title) {
    const slug = String(title || 'inv').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'inv';
    const suffix = sha256Hex(slug + ':' + Date.now() + ':' + Math.random()).slice(0, 12);
    return slug + '-' + suffix;
  }

  function createCloudInvestigation(opts) {
    const o = opts || {};
    const reasoningResult = o.reasoningResult || null;
    const snapshot = o.snapshot || null;
    const manifold = o.manifold || null;
    const nowIso = String(o.now || new Date().toISOString());
    const invId = o.investigation_id || generateInvestigationId(o.title || 'cloud-investigation');
    const expr = o.expr || (reasoningResult && reasoningResult.expr);
    const resultDigest = reasoningResult ? computeInvestigationResultDigest(reasoningResult) : String(o.recorded_result_digest || '');
    const raw = {
      schema_version: INVESTIGATION_SCHEMA_VERSION,
      investigation_id: invId,
      title: String(o.title || (reasoningResult && reasoningResult.amnion && reasoningResult.amnion.question) || 'Cloud Investigation').slice(0, INVESTIGATION_MAX_TITLE_CHARS),
      notes: String(o.notes || ''),
      created_at: nowIso,
      updated_at: nowIso,
      repository: String(o.repository || (manifold && manifold.repository) || (snapshot && snapshot.source && snapshot.source.repository) || ''),
      project_id: String(o.project_id || o.repository || ''),
      organization_id: String(o.organization_id || ''),
      rev: String(o.rev || (reasoningResult && reasoningResult.rev) || (manifold && (manifold.selected_rev || manifold.commit_sha)) || ''),
      tree_sha: String(o.tree_sha || (reasoningResult && reasoningResult.tree_sha) || (manifold && manifold.tree_sha) || ''),
      watermark: String(o.watermark || (snapshot && snapshot.source && snapshot.source.watermark) || ''),
      compare_rev: String(o.compare_rev || (manifold && manifold.compare_rev) || ''),
      perspective: String(o.perspective || 'codebase'),
      stratum: String(o.stratum || (reasoningResult && reasoningResult.stratum) || 'code_graph'),
      scale_level: String(o.scale_level || 'repository'),
      active_dimensions: Array.isArray(o.active_dimensions) ? o.active_dimensions : [],
      active_lens: String(o.active_lens || 'morphogenesis'),
      camera_pose: o.camera_pose,
      expr: expr,
      expr_digest: computeReasoningExprDigest(expr),
      recorded_result_digest: resultDigest,
      recorded_result_count: reasoningResult ? reasoningResult.result_count : Number(o.recorded_result_count || 0),
      recorded_total_universe_count: reasoningResult ? reasoningResult.total_universe_count : Number(o.recorded_total_universe_count || 0),
      recorded_amnion_question: reasoningResult && reasoningResult.amnion ? reasoningResult.amnion.question : '',
      recorded_amnion_summary: reasoningResult && reasoningResult.amnion ? reasoningResult.amnion.summary : '',
      authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
      surface: 'cloud_hosted',
    };
    return validateCloudInvestigation(raw);
  }

  function exportCloudInvestigationJSON(inv) {
    const validated = validateCloudInvestigation(inv);
    return JSON.stringify(validated, null, 2) + '\n';
  }

  function parseCloudInvestigationImport(jsonText) {
    if (typeof jsonText !== 'string' || utf8Bytes(jsonText).length > INVESTIGATION_MAX_BYTES) {
      throw new Error('invalid_investigation: import payload exceeds 64 KiB limit');
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_) {
      throw new Error('invalid_investigation: malformed JSON');
    }
    return validateCloudInvestigation(parsed);
  }

  // Reopen MUST ALWAYS re-verify live current repository membership & active contributor seat
  // via verifyAndFetchLive(inv) - NEVER trusting cached authorization or client-side flags!
  async function reopenCloudInvestigation(rawInvestigation, verifyAndFetchLive) {
    const inv = validateCloudInvestigation(rawInvestigation);
    if (typeof verifyAndFetchLive !== 'function') {
      return {
        schema_version: INVESTIGATION_REOPEN_SCHEMA_VERSION,
        read_only: true,
        status: 'authorization_refused',
        reproduction_status: 'authorization_refused',
        authorized: false,
        error_code: 'live_authorization_reverification_required',
        reason: 'Live Cloud repository membership and contributor seat re-verification is required on every investigation reopen.',
        investigation: inv,
        authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
        capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      };
    }

    let live;
    try {
      live = await verifyAndFetchLive(inv);
    } catch (err) {
      const code = (err && err.code) ? String(err.code) : 'authorization_denied';
      return {
        schema_version: INVESTIGATION_REOPEN_SCHEMA_VERSION,
        read_only: true,
        status: 'authorization_refused',
        reproduction_status: 'authorization_refused',
        authorized: false,
        error_code: code,
        reason: code === 'contributor_seat_required'
          ? 'Active repository contributor seat required; zero-seat organization administrators cannot replay repository investigations.'
          : 'Current Cloud repository authorization check refused investigation replay.',
        investigation: inv,
        authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
        capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      };
    }

    if (!live || live.authorized !== true || !live.snapshot) {
      return {
        schema_version: INVESTIGATION_REOPEN_SCHEMA_VERSION,
        read_only: true,
        status: 'authorization_refused',
        reproduction_status: 'authorization_refused',
        authorized: false,
        error_code: (live && live.error_code) || 'authorization_denied',
        reason: 'Live Cloud authorization did not confirm active repository seat access for this investigation.',
        investigation: inv,
        authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
        capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      };
    }

    const manifold = live.manifold || null;
    if (!manifold || !Array.isArray(manifold.components) || manifold.components.length === 0) {
      return {
        schema_version: INVESTIGATION_REOPEN_SCHEMA_VERSION,
        read_only: true,
        status: 'source_unavailable',
        reproduction_status: 'source_unavailable',
        authorized: true,
        reason: 'Authorized repository currently has no published Cloud structural projection to replay this investigation.',
        investigation: inv,
        live_watermark: String((live.snapshot && live.snapshot.source && live.snapshot.source.watermark) || ''),
        authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
        capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      };
    }

    const liveRev = String(manifold.selected_rev || manifold.commit_sha || '').toLowerCase();
    const liveTree = String(manifold.tree_sha || '').toLowerCase();
    if (inv.rev && liveRev && liveRev !== inv.rev && !liveRev.startsWith(inv.rev)) {
      return {
        schema_version: INVESTIGATION_REOPEN_SCHEMA_VERSION,
        read_only: true,
        status: 'revision_unavailable',
        reproduction_status: 'revision_unavailable',
        authorized: true,
        reason: 'Pinned revision ' + inv.rev + ' is not available in the authorized Cloud structural projection (current latest is ' + liveRev + ').',
        investigation: inv,
        live_rev: liveRev,
        live_tree_sha: liveTree,
        live_watermark: String((live.snapshot && live.snapshot.source && live.snapshot.source.watermark) || ''),
        authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
        capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      };
    }

    const replayed = evaluateCloudReasoning({
      expr: inv.expr,
      manifold: manifold,
      compareManifold: live.compareManifold || null,
      snapshot: live.snapshot,
      stratum: inv.stratum,
      repository: inv.repository,
    });
    const replayedDigest = computeInvestigationResultDigest(replayed);
    const exactMatch = Boolean(inv.recorded_result_digest && replayedDigest === inv.recorded_result_digest);

    return {
      schema_version: INVESTIGATION_REOPEN_SCHEMA_VERSION,
      read_only: true,
      status: 'ok',
      reproduction_status: exactMatch ? 'exact_match' : 'drifted',
      authorized: true,
      live_seat_verified: true,
      live_rev: liveRev,
      live_tree_sha: liveTree,
      live_watermark: String((live.snapshot && live.snapshot.source && live.snapshot.source.watermark) || ''),
      watermark_changed: Boolean(inv.watermark && live.snapshot && live.snapshot.source && live.snapshot.source.watermark && inv.watermark !== live.snapshot.source.watermark),
      recorded_result_digest: inv.recorded_result_digest,
      replayed_result_digest: replayedDigest,
      investigation: inv,
      reasoning_result: replayed,
      authority_boundary: INVESTIGATION_AUTHORITY_BOUNDARY,
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
  }

  function createSessionInvestigationStore() {
    // Strictly in-memory per browser session: zero persistent browser storage, zero Cloud note upload.
    const items = new Map();
    return {
      list: function () {
        return Array.from(items.values()).sort(function (a, b) {
          return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
        });
      },
      get: function (id) {
        return items.get(String(id || '')) || null;
      },
      save: function (opts) {
        const inv = (opts && opts.schema_version === INVESTIGATION_SCHEMA_VERSION)
          ? validateCloudInvestigation(opts)
          : createCloudInvestigation(opts);
        if (!items.has(inv.investigation_id) && items.size >= INVESTIGATION_MAX_COUNT) {
          throw new Error('saved_investigation_limit_reached');
        }
        items.set(inv.investigation_id, inv);
        return inv;
      },
      remove: function (id) {
        return items.delete(String(id || ''));
      },
      exportJSON: function (id) {
        const inv = items.get(String(id || ''));
        if (!inv) throw new Error('investigation_not_found');
        return exportCloudInvestigationJSON(inv);
      },
      importJSON: function (jsonText) {
        const inv = parseCloudInvestigationImport(jsonText);
        if (!items.has(inv.investigation_id) && items.size >= INVESTIGATION_MAX_COUNT) {
          throw new Error('saved_investigation_limit_reached');
        }
        items.set(inv.investigation_id, inv);
        return inv;
      },
      clear: function () {
        items.clear();
      },
    };
  }

  // =========================================================================
  // 4. Architectural & Governance Spacetime Trajectories
  //    Independent axes + canonical proof applicability + unavailable history disclosure
  // =========================================================================

  function buildCloudComponentTrajectory(opts) {
    const o = opts || {};
    const componentId = String(o.componentId || '').trim();
    const manifold = o.manifold || null;
    const lineage = o.lineage || null;
    const snapshot = o.snapshot || null;
    const repository = String(o.repository || (manifold && manifold.repository) || (snapshot && snapshot.source && snapshot.source.repository) || '');
    const headSha = String((manifold && (manifold.selected_rev || manifold.commit_sha)) || '');
    const proofs = snapshot && Array.isArray(snapshot.proofs) ? snapshot.proofs : [];

    const hasProjection = Boolean(manifold && Array.isArray(manifold.components) && manifold.components.length > 0);
    const rawRevs = (lineage && Array.isArray(lineage.revisions) && lineage.revisions.length > 0)
      ? lineage.revisions
      : (manifold && Array.isArray(manifold.revisions) ? manifold.revisions : []);

    if (!hasProjection || rawRevs.length === 0) {
      return {
        schema_version: COMPONENT_TRAJECTORY_SCHEMA_VERSION,
        extractor_version: 'cloud.structural_projection.v1',
        axis: 'source_commit',
        read_only: true,
        surface: 'cloud_hosted',
        repository: repository,
        repo_scope: repository || 'default',
        default_branch: String((manifold && manifold.default_branch) || 'main'),
        component_id: componentId,
        target_kind: 'component',
        resolved_paths: [],
        pinned_head_sha: headSha,
        total_governed_commits: 0,
        coverage: 'unavailable',
        coverage_disclosure: 'Source commit history is unavailable in Cloud: no authorized post-merge structural projection revisions have been published for this repository. Cloud is source-free and does not access shallow or deep git checkouts.',
        observed_event_commits: 0,
        total_matching_commits: 0,
        neighborhood_depth: 0,
        unchanged_span_commits: 0,
        slices: [],
        co_evolution_tracks: [],
        untouched_static_tracks: [],
        capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      };
    }

    const slices = rawRevs.map(function (r, idx) {
      const sha = String(r.sha || r.commit_sha || '').toLowerCase();
      const treeSha = String(r.tree_sha || (FULL_GIT_SHA.test(sha) && sha === headSha.toLowerCase() ? (manifold.tree_sha || '') : '')).toLowerCase();
      // Strict canonical proof applicability (#712): ONLY bind proofs whose exact full 40-char candidate_commit matches this slice's commit SHA!
      const matchingProofs = proofs.filter(function (p) {
        if (!p || typeof p !== 'object') return false;
        const cand = String((p.candidate_commit || p.candidate_sha) || '').trim().toLowerCase();
        return FULL_GIT_SHA.test(sha) && FULL_GIT_SHA.test(cand) && cand === sha;
      });
      let govBinding;
      if (matchingProofs.length === 0) {
        govBinding = {
          status: 'unlinked',
          proof_verdict: 'unlinked',
          passed_checks: 0,
          failed_checks: 0,
          unavailable_checks: 0,
          refs: [],
          disclosure: 'No revision-bound Cloud proof attestation recorded for this commit; current HEAD proofs are never projected onto unbound historical commits.',
        };
      } else {
        const usableProofs = matchingProofs.filter(function (p) {
          const candTree = String(p.candidate_tree || '').trim().toLowerCase();
          return !p.withheld && !p.redacted && (!treeSha || candTree === treeSha) &&
            (!p.component_id || p.component_id === componentId);
        });
        const unavailableCount = matchingProofs.length - usableProofs.length;
        const failedProofs = usableProofs.filter(p => failedOutcome(p.outcome));
        const verifiedProofs = usableProofs.filter(p =>
          p.component_id === componentId && classifyProofApplicability(p, sha, treeSha) === 'verified_current');
        const anyStale = usableProofs.some(function (p) {
          const st = String(p.state || '').trim().toLowerCase();
          return st === 'revoked' || st === 'superseded' || STALE_PROOF_STATES.has(st);
        });
        const anyVerified = verifiedProofs.length > 0 && verifiedProofs.length === matchingProofs.length;
        const isHeadSlice = Boolean(FULL_GIT_SHA.test(headSha.toLowerCase()) && FULL_GIT_SHA.test(sha) && sha === headSha.toLowerCase());
        govBinding = {
          status: anyStale && !anyVerified ? 'stale' : (isHeadSlice ? 'current' : 'historical'),
          proof_verdict: anyVerified && failedProofs.length === 0 ? 'recorded_verified' : (anyStale ? 'stale' : 'recorded_unverified'),
          passed_checks: verifiedProofs.length,
          failed_checks: failedProofs.length,
          unavailable_checks: unavailableCount,
          refs: usableProofs.map(function (p) { return String(p.attestation_id || p.fingerprint || ''); }).filter(Boolean),
          disclosure: anyVerified && failedProofs.length === 0
            ? 'Revision-bound verified Cloud proof attestation matched exact full commit SHA.'
            : (failedProofs.length > 0
              ? 'Revision-bound Cloud attestation recorded a failed outcome at this exact commit SHA.'
              : 'Revision-bound Cloud attestation recorded without independent verification completion.'),
        };
      }
      return {
        commit_sha: sha,
        short_sha: String(r.short_sha || sha.slice(0, 7)),
        tree_sha: treeSha,
        commit_date: String(r.timestamp || r.commit_date || r.published_at || ''),
        ordinal_index: idx,
        author: String(r.author || ''),
        subject: String(r.subject || ''),
        is_genesis: idx === 0,
        is_head: Boolean(headSha && sha && (sha === headSha.toLowerCase() || headSha.toLowerCase().startsWith(sha))),
        active_paths: Array.isArray(r.active_paths) ? r.active_paths : [],
        event_kind: idx === 0 ? 'genesis_baseline' : String(r.event_kind || 'structural_change'),
        continuity_from_prev: idx === 0 ? 'verified_exact' : 'cloud_published_revision',
        metrics: {
          committed_bytes: Number(r.committed_bytes || 0),
          file_count: Number(r.file_count || 0),
          symbol_count: 0,
          interface_count: Number(r.interface_count || 0),
          incoming_edge_count: Number(r.incoming_edge_count || 0),
          outgoing_edge_count: Number(r.outgoing_edge_count || 0),
          delta_bytes: Number(r.delta_bytes || 0),
          delta_files: Number(r.delta_files || 0),
          delta_symbols: 0,
        },
        changed_symbols: [],
        observed_dependents: [],
        potential_dependents: [],
        governance_binding: govBinding,
      };
    });

    return {
      schema_version: COMPONENT_TRAJECTORY_SCHEMA_VERSION,
      extractor_version: 'cloud.structural_projection.v1',
      axis: 'source_commit',
      read_only: true,
      surface: 'cloud_hosted',
      repository: repository,
      repo_scope: repository || 'default',
      default_branch: String((manifold && manifold.default_branch) || 'main'),
      component_id: componentId,
      target_kind: 'component',
      resolved_paths: (lineage && Array.isArray(lineage.sub_modules)) ? lineage.sub_modules : [],
      pinned_head_sha: headSha,
      total_governed_commits: slices.length,
      coverage: 'bounded_sampled',
      coverage_disclosure: 'Cloud Architectural Spacetime observes authorized post-merge published structural projections only (shallow/deep local git history, raw diffs, and symbol-level AST extraction are unavailable in Darkmatter on the web).',
      observed_event_commits: slices.length,
      total_matching_commits: slices.length,
      neighborhood_depth: 0,
      unchanged_span_commits: 0,
      slices: slices,
      co_evolution_tracks: [],
      untouched_static_tracks: [],
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
  }

  function buildCloudGovernanceTrajectory(opts) {
    const o = opts || {};
    const subjectId = String(o.subjectId || o.subjectCanonicalId || '').trim();
    const snapshot = o.snapshot || null;
    const manifold = o.manifold || null;
    const generatedAt = String(o.generatedAt || (snapshot && snapshot.generated_at) || new Date().toISOString());
    const repository = String(o.repository || (snapshot && snapshot.source && snapshot.source.repository) || (manifold && manifold.repository) || '');
    const headSha = String((manifold && (manifold.selected_rev || manifold.commit_sha)) || '').trim().toLowerCase();
    const treeSha = String((manifold && manifold.tree_sha) || '').trim().toLowerCase();
    const watermark = String((snapshot && snapshot.source && snapshot.source.watermark) || '');

    const hasPrefix = subjectId.includes('::');
    const explicitKind = hasPrefix ? subjectId.slice(0, subjectId.indexOf('::')).trim().toLowerCase() : '';
    const rawId = hasPrefix ? subjectId.slice(subjectId.lastIndexOf('::') + 2) : subjectId;
    const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
    const events = snapshot && Array.isArray(snapshot.events) ? snapshot.events : [];
    const workspaces = snapshot && Array.isArray(snapshot.workspaces) ? snapshot.workspaces : [];
    const proofs = snapshot && Array.isArray(snapshot.proofs) ? snapshot.proofs : [];
    const relations = snapshot && Array.isArray(snapshot.relations) ? snapshot.relations : [];
    const knowledge = snapshot && Array.isArray(snapshot.knowledge) ? snapshot.knowledge : [];

    // Preserve distinct subject namespaces (#712): decision::T must never collide with task::T.
    const task = (!explicitKind || explicitKind === 'task')
      ? (tasks.find(function (t) { return t && (String(t.id || '') === rawId || ('task::' + t.id) === subjectId); }) || null)
      : null;
    const kn = (!task && explicitKind !== 'task')
      ? (knowledge.find(function (k) {
        if (!k) return false;
        const kKind = String(k.kind || 'knowledge').toLowerCase();
        const kSource = String(k.source || '').toLowerCase();
        const isKnowledgeNodeMatch = explicitKind === 'knowledge_node' && (kSource === 'nodes' || kKind === 'knowledge_node' || kKind === 'observation' || kKind === 'commitment' || kKind === 'decision');
        if (explicitKind && explicitKind !== kKind && explicitKind !== 'knowledge' && !isKnowledgeNodeMatch) return false;
        return String(k.id || '') === rawId || (kKind + '::' + k.id) === subjectId || ('knowledge_node::' + k.id) === subjectId;
      }) || null)
      : null;

    const subjectKind = explicitKind || (task ? 'task' : (kn ? String(kn.kind || 'knowledge') : 'governance_entity'));
    const subjectCanonicalId = task
      ? ('task::' + task.id)
      : (kn ? ((explicitKind === 'knowledge_node' ? 'knowledge_node' : String(kn.kind || 'knowledge')) + '::' + kn.id) : subjectId);
    const subjectLabel = task ? String(task.title || task.id) : (kn ? String(kn.title || kn.id) : rawId);

    // #712: Index authorized attestations ONCE by canonical typed identifiers and detect conflicts.
    const proofsByAttestationId = new Map();
    const proofsByCaptureEventId = new Map();
    const indexProofKey = function (map, key, proof) {
      if (!key) return;
      const pTaskId = String(proof.task_id || '').trim();
      const existing = map.get(key);
      if (!existing) {
        const taskIds = new Set();
        if (pTaskId) taskIds.add(pTaskId);
        map.set(key, { proof: proof, conflict: false, taskIds: taskIds });
        return;
      }
      if (pTaskId) existing.taskIds.add(pTaskId);
      const p0 = existing.proof;
      const same = ['task_id', 'task_revision', 'fencing_generation', 'attestation_id', 'capture_event_id',
        'state', 'outcome', 'candidate_commit', 'candidate_sha', 'candidate_tree', 'attempt_id',
        'producer_principal', 'verifier_principal', 'withheld', 'redacted', 'run_id',
        'input_scope', 'input_digest', 'output_hash'].every(function (field) {
          if (field === 'candidate_commit' || field === 'candidate_sha' || field === 'candidate_tree') {
            return String(p0[field] || '').trim().toLowerCase() === String(proof[field] || '').trim().toLowerCase();
          }
          return p0[field] === proof[field];
        });
      if (!same) {
        existing.conflict = true;
      }
    };
    for (const p of proofs) {
      if (!p || typeof p !== 'object') continue;
      indexProofKey(proofsByAttestationId, String(p.attestation_id || '').trim(), p);
      indexProofKey(proofsByCaptureEventId, String(p.capture_event_id || '').trim(), p);
    }

    // Independent governance stream axis: ordered by stream_seq ascending!
    // NEVER treat equality with ev.event_id as an alternative to ev.subject_id, and preserve subject_kind namespace.
    const subjectEvents = events
      .filter(function (ev) {
        if (!ev || typeof ev !== 'object') return false;
        const evKind = String(ev.subject_kind || '').trim().toLowerCase();
        const evType = String(ev.event_type || '').trim();
        const evId = String(ev.event_id || '').trim();
        if (subjectKind === 'task' && evType === 'proof.capture.v1' && evKind === 'proof_capture' && evId) {
          const capEntry = proofsByCaptureEventId.get(evId);
          if (capEntry && capEntry.taskIds && capEntry.taskIds.has(rawId)) {
            return true;
          }
        }
        if (String(ev.subject_id || '') !== rawId) return false;
        let effectiveEvKind = evKind;
        if (!effectiveEvKind) {
          if (evType.startsWith('proof.') || evType.startsWith('validate.') || evType.startsWith('todo.') || evType.startsWith('task.') || evType.startsWith('workspace.')) {
            effectiveEvKind = 'task';
          } else if (evType.startsWith('decision.')) {
            effectiveEvKind = 'decision';
          } else if (evType.startsWith('knowledge.')) {
            effectiveEvKind = 'knowledge';
          } else if (evType.startsWith('spec.') || evType.startsWith('intent.')) {
            effectiveEvKind = 'spec';
          }
        }
        if (effectiveEvKind && effectiveEvKind !== subjectKind && !(subjectKind === 'task' && effectiveEvKind === 'todo')) {
          return false;
        }
        if (explicitKind && !effectiveEvKind) {
          return false;
        }
        return true;
      })
      .slice()
      .sort(function (a, b) { return (Number(a.seq || 0) - Number(b.seq || 0)); });

    const milestones = subjectEvents.map(function (ev, idx) {
      const evType = String(ev.event_type || '');
      let stage = 'growth';
      if (evType.startsWith('proof.') || evType.startsWith('validate.')) stage = 'canopy';
      else if (evType.startsWith('decision.') || evType.startsWith('knowledge.')) stage = 'root';
      else if (evType.startsWith('intent.') || evType.startsWith('spec.')) stage = 'seed';

      const isProofEvent = evType.startsWith('proof.');
      let proofApplicability = 'not_a_proof_event';
      let boundAttestationId = null;
      let bound = null;
      let recordedOutcome = null;
      let attestationValidity = 'not_applicable';
      let supersessionState = 'none';
      let targetApplicability = 'not_applicable';
      let coverageStatus = 'not_applicable';

      if (isProofEvent) {
        const declaredAttId = String(ev.attestation_id || '').trim();
        const declaredCapId = String(ev.capture_event_id || (evType === 'proof.capture.v1' ? (ev.event_id || '') : '')).trim();
        let lookup = null;
        if (declaredAttId) {
          lookup = proofsByAttestationId.get(declaredAttId) || null;
        } else if (declaredCapId) {
          lookup = proofsByCaptureEventId.get(declaredCapId) || null;
        }

        if (!lookup) {
          proofApplicability = 'unresolved';
          attestationValidity = 'unlinked';
          targetApplicability = 'unlinked';
          coverageStatus = 'unresolved';
        } else if (lookup.conflict) {
          proofApplicability = 'unresolved';
          attestationValidity = 'conflicting';
          targetApplicability = 'unlinked';
          coverageStatus = 'unresolved';
        } else {
          const p = lookup.proof;
          const pTask = String(p.task_id || '');
          const pAttempt = String(p.attempt_id || '').trim();
          const evAttempt = String(ev.attempt_id || '').trim();
          const pCommit = String(p.candidate_commit || p.candidate_sha || '').trim().toLowerCase();
          const evCommit = String(ev.candidate_commit || ev.candidate_sha || '').trim().toLowerCase();
          const pTree = String(p.candidate_tree || '').trim().toLowerCase();
          const evTree = String(ev.candidate_tree || '').trim().toLowerCase();

          const subjectMismatch = subjectKind === 'task' && pTask !== rawId;
          const attemptMismatch = Boolean(evAttempt && pAttempt !== evAttempt);
          const commitMismatch = Boolean(evCommit && pCommit !== evCommit);
          const treeMismatch = Boolean((evTree && pTree !== evTree) ||
            (headSha === pCommit && treeSha && treeSha !== pTree));
          const captureMismatch = declaredCapId && (declaredCapId !== p.capture_event_id ||
            proofsByCaptureEventId.get(declaredCapId)?.conflict);

          if (ev.withheld || ev.redacted || p.withheld || p.redacted) {
            proofApplicability = 'unresolved';
            attestationValidity = 'withheld';
            targetApplicability = 'unknown_target';
            coverageStatus = 'unresolved';
          } else if (subjectMismatch || attemptMismatch || commitMismatch || treeMismatch || captureMismatch) {
            proofApplicability = 'unresolved';
            attestationValidity = 'mismatched_binding';
            targetApplicability = 'known_mismatch';
            coverageStatus = 'unresolved';
          } else {
            boundAttestationId = String(p.attestation_id || '') || null;
            const pState = String(p.state || '').trim().toLowerCase();
            bound = p;
            if (failedOutcome(p.outcome)) {
              recordedOutcome = 'failed';
            } else if (VERIFIED_PROOF_STATES.has(pState) || STALE_PROOF_STATES.has(pState)) {
              recordedOutcome = 'passed';
            } else {
              recordedOutcome = 'unknown';
            }

            if (pState === 'revoked') {
              attestationValidity = 'revoked';
              supersessionState = 'revoked';
            } else if (pState === 'superseded') {
              attestationValidity = 'superseded';
              supersessionState = 'superseded';
            } else if (VERIFIED_PROOF_STATES.has(pState) || STALE_PROOF_STATES.has(pState)) {
              attestationValidity = 'valid';
              supersessionState = 'active';
            } else {
              attestationValidity = 'unverified';
              supersessionState = 'active';
            }

            if (!FULL_GIT_SHA.test(headSha) || !FULL_GIT_SHA.test(pCommit)) {
              targetApplicability = 'unknown_target';
            } else {
              targetApplicability = pCommit === headSha ? 'exact_match' : 'known_mismatch';
            }

            proofApplicability = classifyProofApplicability(p, headSha, treeSha);
            coverageStatus = proofApplicability === 'verified_current' ? 'single_check_only' : 'unproven';
          }
        }
      }

      return {
        stream_seq: Number(ev.seq || 0),
        event_id: String(ev.event_id || ''),
        event_ts: String(ev.ts || ''),
        ordinal_index: idx,
        stage: stage,
        event_type: evType,
        actor: String(ev.actor || ''),
        attestation_id: boundAttestationId,
        // A check may represent an input set. Never synthesize a run from
        // a task or attach payloads to withheld or conflicting milestones.
        proof_candidate: bound?.candidate_commit ?? null,
        proof_attempt: bound?.attempt_id ?? null,
        proof_state: bound?.state ?? null,
        proof_outcome: bound?.outcome ?? null,
        proof_run_id: bound?.run_id ?? null,
        proof_input_scope: bound?.input_scope ?? 'unknown',
        proof_input_digest: bound?.input_digest ?? null,
        proof_output_hash: bound?.output_hash ?? null,
        proof_applicability: proofApplicability,
        recorded_outcome: recordedOutcome,
        attestation_validity: attestationValidity,
        supersession_state: supersessionState,
        target_applicability: targetApplicability,
        coverage_status: coverageStatus,
        continuity: 'stream_ordered',
        linked_code_components: [],
        summary: evType + (ev.actor ? (' by ' + ev.actor) : ''),
        source_carrier: 'cloud_event_stream',
      };
    });

    // These are milestone counts, not an inventory of expected checks.
    // A verified check cannot establish task-wide acceptance.
    const checkSummary = {observed:0, verified_current:0, failed:0, stale:0, unresolved:0};
    for (const m of milestones) {
      if (m.proof_applicability === 'not_a_proof_event') continue;
      checkSummary.observed++;
      if (m.recorded_outcome === 'failed') checkSummary.failed++;
      else if (m.proof_applicability === 'verified_current') checkSummary.verified_current++;
      else if (m.proof_applicability === 'proven_stale') checkSummary.stale++;
      else checkSummary.unresolved++;
    }
    let epistemicState = 'unresolved';
    if (task && (task.status === 'done' || task.status === 'completed')) epistemicState = 'claimed_unverified';
    else if (task && task.status === 'blocked') epistemicState = 'blocked';
    else if (task && task.status === 'in_progress') epistemicState = 'in_progress';

    const custodyBindings = workspaces
      .filter(function (w) { return subjectKind === 'task' && w && String(w.task_id || '') === rawId; })
      .map(function (w) {
        return {
          binding_canonical_id: 'workspace::' + String(w.workspace_id || w.custody_id || ''),
          workspace_id: String(w.workspace_id || ''),
          branch: String(w.branch || 'main'),
          agent_id: String(w.holder_principal || ''),
          role: 'custody_holder',
          status: String(w.state || (w.active ? 'active' : 'expired')),
          lease_generation: Number.isFinite(Number(w.fencing_generation)) ? Number(w.fencing_generation) : null,
          updated_at: String(w.updated_at || ''),
        };
      });

    // #725: Strictly separate authoritative blocking dependencies (tasks.depends_on)
    // from structural containment (tasks.parent_task_id / parent_of) and advisory / untyped links.
    const taskById = new Map();
    for (const t of tasks) {
      if (t && typeof t === 'object' && t.id) taskById.set(String(t.id), t);
    }
    const knowledgeById = new Map();
    for (const k of knowledge) {
      if (k && typeof k === 'object' && k.id) knowledgeById.set(String(k.id), k);
    }
    const VALID_ENDPOINT_KINDS = new Set(['task', 'knowledge_node', 'unknown']);
    const resolveEndpointKind = function (declaredKind, origin) {
      const k = typeof declaredKind === 'string' ? declaredKind.trim() : '';
      if (VALID_ENDPOINT_KINDS.has(k)) return k;
      if (origin === 'tasks.depends_on' || origin === 'tasks.parent_task_id') return 'task';
      if (origin === 'node_edges') return 'knowledge_node';
      return 'unknown';
    };
    const endpointMatchesSubject = function (endpointKind, endpointId) {
      if (endpointId !== rawId) return false;
      if (subjectKind === 'task') {
        return endpointKind === 'task' || endpointKind === 'unknown';
      }
      return endpointKind === 'knowledge_node' || endpointKind === 'unknown';
    };

    const blockingChain = [];
    const structuralLinks = [];
    const advisoryLinks = [];
    const seenBlocking = new Set();
    const seenStructural = new Set();
    const seenAdvisory = new Set();

    for (const rel of relations) {
      if (!rel || typeof rel !== 'object') continue;
      const srcId = String(rel.source_id || '').trim();
      const tgtId = String(rel.target_id || '').trim();
      if (!srcId || !tgtId) continue;
      const origin = typeof rel.relation_origin === 'string' ? rel.relation_origin.trim() : '';
      const rawEdgeType = typeof rel.edge_type === 'string' ? rel.edge_type.trim() : '';
      const declaredAuth = typeof rel.authority_class === 'string' ? rel.authority_class.trim() : '';
      const srcKind = resolveEndpointKind(rel.source_kind, origin);
      const tgtKind = resolveEndpointKind(rel.target_kind, origin);

      const srcMatches = endpointMatchesSubject(srcKind, srcId);
      const tgtMatches = endpointMatchesSubject(tgtKind, tgtId);
      if (!srcMatches && !tgtMatches) continue;

      const isAuthoritativeTaskDep =
        subjectKind === 'task' &&
        origin === 'tasks.depends_on' &&
        rawEdgeType === 'depends_on' &&
        srcKind === 'task' &&
        tgtKind === 'task' &&
        declaredAuth !== 'advisory' &&
        declaredAuth !== 'structural_containment';

      const isStructuralTaskParent =
        subjectKind === 'task' &&
        origin !== 'node_edges' &&
        ((origin === 'tasks.parent_task_id' && rawEdgeType === 'parent_of') ||
          (!origin && rawEdgeType === 'parent_of')) &&
        (srcKind === 'task' || srcKind === 'unknown') &&
        (tgtKind === 'task' || tgtKind === 'unknown');

      if (isAuthoritativeTaskDep) {
        const directions = [];
        if (srcMatches) directions.push({ dir: 'upstream_blocker', peerId: tgtId });
        if (tgtMatches && srcId !== tgtId) directions.push({ dir: 'downstream_blocked', peerId: srcId });
        for (const item of directions) {
          const dedupKey = item.dir + '|task::' + item.peerId + '|depends_on|tasks.depends_on';
          if (seenBlocking.has(dedupKey)) continue;
          seenBlocking.add(dedupKey);
          const peerTask = taskById.get(item.peerId) || null;
          const resolved = Boolean(peerTask);
          const peerStatus = peerTask ? String(peerTask.status || 'open').toLowerCase() : 'unresolved';
          const peerVerified = peerTask ? String(peerTask.verification_state || '').toLowerCase() === 'verified' : false;
          const outstandingBlocker = !resolved
            ? null
            : !((peerStatus === 'done' || peerStatus === 'completed') && peerVerified);
          const dependencyStatus = !resolved
            ? 'unresolved_endpoint'
            : (outstandingBlocker ? 'outstanding_blocker' : 'satisfied_verified');
          blockingChain.push({
            direction: item.dir,
            canonical_id: 'task::' + item.peerId,
            entity_kind: 'task',
            label: peerTask ? String(peerTask.title || item.peerId) : item.peerId,
            epistemic_state: !resolved
              ? 'unresolved'
              : (peerVerified ? 'verified' : ((peerStatus === 'done' || peerStatus === 'completed') ? 'claimed_unverified' : peerStatus)),
            edge_kind: 'depends_on',
            relation_origin: 'tasks.depends_on',
            authority_class: 'authoritative',
            basis: typeof rel.relation_basis === 'string' && rel.relation_basis.trim() ? rel.relation_basis.trim() : 'explicit_task_dependency',
            resolved: resolved,
            outstanding_blocker: outstandingBlocker,
            dependency_status: dependencyStatus,
          });
        }
        continue;
      }

      if (isStructuralTaskParent) {
        const directions = [];
        if (srcMatches) directions.push({ dir: 'child_task', peerId: tgtId, peerKind: tgtKind });
        if (tgtMatches && srcId !== tgtId) directions.push({ dir: 'parent_task', peerId: srcId, peerKind: srcKind });
        for (const item of directions) {
          const effectiveOrigin = origin || 'unknown';
          const dedupKey = item.dir + '|' + item.peerKind + '::' + item.peerId + '|parent_of|' + effectiveOrigin;
          if (seenStructural.has(dedupKey)) continue;
          seenStructural.add(dedupKey);
          const peerTask = item.peerKind === 'task' ? (taskById.get(item.peerId) || null) : null;
          structuralLinks.push({
            direction: item.dir,
            canonical_id: item.peerKind + '::' + item.peerId,
            entity_kind: item.peerKind,
            label: peerTask ? String(peerTask.title || item.peerId) : item.peerId,
            edge_kind: 'parent_of',
            relation_origin: effectiveOrigin,
            authority_class: origin === 'tasks.parent_task_id' ? 'structural_containment' : 'unknown',
            basis: typeof rel.relation_basis === 'string' && rel.relation_basis.trim()
              ? rel.relation_basis.trim()
              : (origin === 'tasks.parent_task_id' ? 'explicit_task_parent' : 'untyped_structural_link'),
            resolved: Boolean(peerTask),
            blocking: false,
          });
        }
        continue;
      }

      const directions = [];
      if (srcMatches) directions.push({ dir: 'outgoing', peerId: tgtId, peerKind: tgtKind });
      if (tgtMatches && srcId !== tgtId) directions.push({ dir: 'incoming', peerId: srcId, peerKind: srcKind });
      for (const item of directions) {
        const effectiveOrigin = origin || 'unknown';
        const effectiveEdgeKind = rawEdgeType || 'unknown';
        const dedupKey = item.dir + '|' + item.peerKind + '::' + item.peerId + '|' + effectiveEdgeKind + '|' + effectiveOrigin;
        if (seenAdvisory.has(dedupKey)) continue;
        seenAdvisory.add(dedupKey);
        const peerKnown = item.peerKind === 'knowledge_node'
          ? (knowledgeById.get(item.peerId) || null)
          : (item.peerKind === 'task' ? (taskById.get(item.peerId) || null) : null);
        advisoryLinks.push({
          direction: item.dir,
          canonical_id: item.peerKind + '::' + item.peerId,
          entity_kind: item.peerKind,
          label: peerKnown ? String(peerKnown.title || item.peerId) : item.peerId,
          edge_kind: effectiveEdgeKind,
          relation_origin: effectiveOrigin,
          authority_class: origin === 'node_edges' ? 'advisory' : 'unknown',
          basis: typeof rel.relation_basis === 'string' && rel.relation_basis.trim()
            ? rel.relation_basis.trim()
            : (origin === 'node_edges' ? 'advisory_node_edge' : 'untyped_relation'),
          resolved: Boolean(peerKnown),
          blocking: false,
        });
      }
    }

    const sortLinks = function (a, b) {
      const ka = [a.direction, a.canonical_id, a.edge_kind, a.relation_origin].join('|');
      const kb = [b.direction, b.canonical_id, b.edge_kind, b.relation_origin].join('|');
      return ka < kb ? -1 : (ka > kb ? 1 : 0);
    };
    blockingChain.sort(sortLinks);
    structuralLinks.sort(sortLinks);
    advisoryLinks.sort(sortLinks);

    // #712: Scope hints suggest navigation only. Never promote a task scope match to component proof coverage.
    const codeIntersections = [];
    const components = normalizeComponents(manifold);
    if (task) {
      const seenCompIds = new Set();
      for (const hint of [task.scope, task.dir_path, task.component].filter(Boolean)) {
        for (const cid of matchComponentForScope(hint, components)) {
          if (seenCompIds.has(cid)) continue;
          seenCompIds.add(cid);
          codeIntersections.push({
            component_id: cid,
            component_canonical_id: 'source_component::' + cid,
            candidate_sha: FULL_GIT_SHA.test(headSha) ? headSha : '',
            relation_kind: 'task_scope_hint',
            basis: 'cloud_snapshot_scope_hint',
            applicability: 'scope_hint_only',
            evidence_refs: [],
          });
        }
      }
    }

    const bounded = Boolean(snapshot && snapshot.window && snapshot.window.bounded);
    const relationsTruncated = Boolean(
      (snapshot && snapshot.pagination && snapshot.pagination.relations && (snapshot.pagination.relations.truncated || snapshot.pagination.relations.has_more)) ||
      (snapshot && snapshot.watermark_drift === true) ||
      (snapshot && Array.isArray(snapshot.unavailable_surfaces) && snapshot.unavailable_surfaces.includes('node_edges'))
    );
    const tasksTruncated = Boolean(
      (snapshot && snapshot.pagination && snapshot.pagination.tasks && (snapshot.pagination.tasks.truncated || snapshot.pagination.tasks.has_more)) ||
      (snapshot && snapshot.watermark_drift === true)
    );
    return {
      schema_version: GOVERNANCE_TRAJECTORY_SCHEMA_VERSION,
      axis: 'governance_stream',
      read_only: true,
      surface: 'cloud_hosted',
      generated_at: generatedAt,
      observation: {
        organization_id: (snapshot && snapshot.source && snapshot.source.organization_id) || null,
        repo_id: (snapshot && snapshot.source && snapshot.source.repo_id) || null,
        selected_rev: FULL_GIT_SHA.test(headSha) ? headSha : null,
        tree_sha: FULL_GIT_SHA.test(treeSha) ? treeSha : null,
        watermark: watermark || null,
      },
      subject_canonical_id: subjectCanonicalId,
      subject_kind: subjectKind,
      subject_label: subjectLabel,
      repo_scope: repository || 'default',
      authority: task ? 'authoritative_operational' : 'advisory_knowledge',
      epistemic_state: epistemicState,
      check_summary: checkSummary,
      milestones: milestones,
      custody_bindings: custodyBindings,
      blocking_chain: blockingChain,
      structural_links: structuralLinks,
      advisory_links: advisoryLinks,
      code_intersections: codeIntersections,
      coverage: {
        total_events_observed: milestones.length,
        stream_name: 'cloud_decapod_events',
        truncated: bounded,
        relations_truncated: relationsTruncated,
        tasks_truncated: tasksTruncated,
        watermark_drift: Boolean(snapshot && snapshot.watermark_drift === true),
        unavailable_reason: !snapshot
          ? 'No authorized Cloud snapshot loaded.'
          : (bounded ? 'Cloud event stream window is bounded; older governance milestones may lie outside the observed sequence window.' : ''),
      },
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
  }

  // =========================================================================
  // 5. Spatial Context Envelope (darkmatter.spatial_context.v1) & Spatial Amnion Q1-Q8
  // =========================================================================

  function createEpochGuard() {
    let epoch = 0;
    let discarded = 0;
    return {
      next: function () { epoch += 1; return epoch; },
      isCurrent: function (token) {
        const ok = token === epoch && epoch > 0;
        if (!ok) discarded += 1;
        return ok;
      },
      invalidate: function () { epoch += 1; return epoch; },
      current: function () { return epoch; },
      discardedCount: function () { return discarded; },
    };
  }

  function buildCloudSpatialContextEnvelope(state) {
    const s = state || {};
    const cam = s.camera || {};
    return {
      schema_version: SPATIAL_CONTEXT_SCHEMA_VERSION,
      read_only: true,
      surface: 'cloud_hosted',
      repo_scope: String(s.repoScope || s.repoId || 'default'),
      perspective: VALID_PERSPECTIVES.has(String(s.perspective || '').toLowerCase()) ? String(s.perspective).toLowerCase() : 'codebase',
      rev: String(s.rev || ''),
      compare_rev: String(s.compareRev || ''),
      stratum: s.stratum === 'full_graph' ? 'full_graph' : 'code_graph',
      analytical_field: ANALYTICAL_FIELD_MAP[s.analyticalField] ? ANALYTICAL_FIELD_MAP[s.analyticalField].id : 'committed_bytes',
      selected_canonical_id: s.selectedCanonicalId || null,
      selected_region_id: s.selectedRegionId || null,
      slice_plane: {
        axis: String(s.sliceAxis || 'off'),
        offset: Number.isFinite(Number(s.slicePos)) ? Number(s.slicePos) : 0,
      },
      camera: {
        yaw: Number.isFinite(Number(cam.yaw)) ? Number(cam.yaw) : 0,
        pitch: Number.isFinite(Number(cam.pitch)) ? Number(cam.pitch) : 0,
        distance: Number.isFinite(Number(cam.distance)) ? Number(cam.distance) : 0,
        target: Array.isArray(cam.target) ? cam.target.slice(0, 3) : [0, 0, 0],
        presentation_context_only: true,
        authority: false,
      },
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
    };
  }

  function answerCloudSpatialQuestion(opts) {
    const o = opts || {};
    const qId = String(o.questionId || 'Q1').trim().toUpperCase();
    const qMeta = SPATIAL_QUESTIONS.find(function (q) { return q.id === qId || q.key === String(o.questionId || '').toLowerCase(); }) || SPATIAL_QUESTIONS[0];
    const envelope = buildCloudSpatialContextEnvelope(o.spatialState || o);
    const manifold = o.manifold || null;
    const compareManifold = o.compareManifold || null;
    const snapshot = o.snapshot || null;
    const metrics = o.metrics || computeCloudQuantitativeMetrics({
      manifold: manifold,
      compareManifold: compareManifold,
      snapshot: snapshot,
      repository: o.repository,
      repoScope: envelope.repo_scope,
    });
    const stratum = envelope.stratum;
    const activeStratum = stratum === 'full_graph' ? metrics.full_graph : metrics.code_graph;
    const targetId = String(o.canonicalId || envelope.selected_canonical_id || '').trim();
    const shortTarget = targetId.includes('::') ? targetId.slice(targetId.lastIndexOf('::') + 2) : targetId;
    const components = normalizeComponents(manifold);
    const compSet = new Set(components.map(function (c) { return c.id; }));
    const activeEdges = normalizeEdges(manifold, compSet, stratum === 'full_graph');
    const tasks = snapshot && Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
    const proofs = snapshot && Array.isArray(snapshot.proofs) ? snapshot.proofs : [];

    let answer = '';
    const evidence = [];
    const highlightIds = [];

    if (qMeta.id === 'Q1') {
      const traj = buildCloudComponentTrajectory({ componentId: shortTarget, manifold: manifold, snapshot: snapshot, repository: metrics.repository });
      if (traj.coverage === 'unavailable') {
        answer = traj.coverage_disclosure;
      } else {
        const first = traj.slices[0];
        answer = 'Earliest published Cloud structural revision is ' + (first ? first.short_sha : 'unknown') + ' across ' + traj.slices.length + ' published revision(s). ' + traj.coverage_disclosure;
        evidence.push({ kind: 'component_trajectory', coverage: traj.coverage, slices: traj.slices.length });
      }
    } else if (qMeta.id === 'Q2') {
      const directDep = activeEdges.filter(function (e) { return e.to === shortTarget; }).map(function (e) { return e.from; });
      const visited = new Set(directDep);
      const queue = directDep.slice();
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const e of activeEdges) {
          if (e.to === cur && !visited.has(e.from) && e.from !== shortTarget) {
            visited.add(e.from);
            queue.push(e.from);
          }
        }
      }
      const transList = Array.from(visited).sort();
      for (const id of transList) highlightIds.push('source_component::' + id);
      answer = shortTarget
        ? (shortTarget + ' has ' + directDep.length + ' direct and ' + transList.length + ' transitive dependent(s) on ' + stratum + '.')
        : ('Select a component to inspect direct and transitive dependents on ' + stratum + '.');
      evidence.push({ kind: 'dependents', direct: directDep.length, transitive: transList.length, stratum: stratum });
    } else if (qMeta.id === 'Q3') {
      const boundTasks = shortTarget
        ? tasks.filter(function (t) {
            const hints = [t.scope, t.dir_path, t.component].filter(Boolean);
            return hints.some(function (h) { return String(h).toLowerCase().includes(shortTarget.toLowerCase()); });
          })
        : tasks;
      answer = boundTasks.length + ' Cloud governance task(s) bind to ' + (shortTarget || 'this repository') + '.';
      for (const t of boundTasks.slice(0, 16)) highlightIds.push('task::' + t.id);
      evidence.push({ kind: 'governing_tasks', count: boundTasks.length });
    } else if (qMeta.id === 'Q4') {
      const openOrBlocked = tasks.filter(function (t) { return t && (t.status === 'blocked' || t.lease_state === 'stale' || t.verification_state === 'claimed_unverified'); });
      const staleCount = metrics.four_reality.proven_stale.count;
      answer = openOrBlocked.length + ' task obligation(s) (blocked, stale lease, or claimed-unverified) and ' + staleCount + ' stale proof binding(s) remain open.';
      for (const t of openOrBlocked.slice(0, 16)) highlightIds.push('task::' + t.id);
      evidence.push({ kind: 'obligations', task_gaps: openOrBlocked.length, proven_stale: staleCount });
    } else if (qMeta.id === 'Q5') {
      const diff = stratum === 'full_graph' ? metrics.full_structural_diff : metrics.structural_diff;
      if (!diff) {
        answer = 'No compare revision is currently selected; select two published Cloud structural revisions to inspect exact A/B structural deltas.';
      } else {
        answer = 'Across ' + diff.base_rev_sha.slice(0, 7) + '..' + diff.target_rev_sha.slice(0, 7)
          + ' on ' + stratum + ': delta_v=' + diff.delta_v
          + ', delta_e_undir=' + diff.delta_e_undir
          + ', delta_beta_1=' + diff.delta_beta_1
          + ', delta_sdp=' + diff.delta_sdp
          + ', added_sccs=' + diff.added_sccs.length + '.';
        evidence.push({ kind: 'structural_diff', diff: diff });
      }
    } else if (qMeta.id === 'Q6') {
      const targetRev = metrics.revision.sha;
      const verified = proofs.filter(function (p) { return classifyProofApplicability(p, targetRev, manifold?.tree_sha) === 'verified_current'; });
      const stale = proofs.filter(function (p) { return classifyProofApplicability(p, targetRev, manifold?.tree_sha) === 'proven_stale'; });
      answer = verified.length + ' current revision-bound verified proof attestation(s) and ' + stale.length + ' stale/unbound historical attestation(s) observed in Cloud.';
      evidence.push({ kind: 'proof_support', verified_current: verified.length, proven_stale: stale.length, total_proofs: proofs.length });
    } else if (qMeta.id === 'Q7') {
      const kb = metrics.four_reality.unobserved_knowledge_boundary;
      answer = kb.count + ' explicit knowledge boundary item(s). ' + metrics.coverage.disclosure;
      for (const id of kb.entity_ids.slice(0, 16)) highlightIds.push(id);
      evidence.push({ kind: 'knowledge_boundary', count: kb.count, source_unavailable: metrics.coverage.source_unavailable });
    } else {
      const gaps = metrics.four_reality.observed_unproven.count + metrics.four_reality.proven_stale.count;
      answer = 'Before acceptance: review ' + gaps + ' unproven/stale component(s), ' + activeStratum.sccs.length + ' directed SCC(s), and ' + activeStratum.sdp_violations.length + ' SDP violation(s). ' + ADJUDICATOR_BOUNDARY;
      evidence.push({ kind: 'acceptance_review', proof_gaps: gaps, sccs: activeStratum.sccs.length, sdp_violations: activeStratum.sdp_violations.length });
    }

    return {
      schema_version: 'darkmatter.spatial_amnion_answer.v1',
      read_only: true,
      deterministic: true,
      llm_used: false,
      surface: 'cloud_hosted',
      question_id: qMeta.id,
      question_key: qMeta.key,
      question_title: qMeta.title,
      spatial_context: envelope,
      answer: answer,
      evidence: evidence,
      highlight_ids: highlightIds,
      capability_boundary: HOSTED_CAPABILITY_BOUNDARY,
      adjudicator_boundary: ADJUDICATOR_BOUNDARY,
    };
  }

  function buildHostedCapabilityBoundary() {
    return Object.freeze({
      surface: 'cloud_hosted',
      read_only: true,
      source_free: true,
      local_execution_available: false,
      human_cli_instructions: false,
      disclosure: HOSTED_CAPABILITY_BOUNDARY,
      adjudicator_boundary: ADJUDICATOR_BOUNDARY,
    });
  }

  const api = Object.freeze({
    VERSION: VERSION,
    QUANTITATIVE_METRICS_SCHEMA_VERSION: QUANTITATIVE_METRICS_SCHEMA_VERSION,
    REASONING_RESULT_SCHEMA_VERSION: REASONING_RESULT_SCHEMA_VERSION,
    INVESTIGATION_SCHEMA_VERSION: INVESTIGATION_SCHEMA_VERSION,
    INVESTIGATION_REOPEN_SCHEMA_VERSION: INVESTIGATION_REOPEN_SCHEMA_VERSION,
    COMPONENT_TRAJECTORY_SCHEMA_VERSION: COMPONENT_TRAJECTORY_SCHEMA_VERSION,
    GOVERNANCE_TRAJECTORY_SCHEMA_VERSION: GOVERNANCE_TRAJECTORY_SCHEMA_VERSION,
    SPATIAL_CONTEXT_SCHEMA_VERSION: SPATIAL_CONTEXT_SCHEMA_VERSION,
    MISSING_SEMANTICS_NULL_NEVER_ZERO: MISSING_SEMANTICS_NULL_NEVER_ZERO,
    HOSTED_CAPABILITY_BOUNDARY: HOSTED_CAPABILITY_BOUNDARY,
    INVESTIGATION_AUTHORITY_BOUNDARY: INVESTIGATION_AUTHORITY_BOUNDARY,
    ADJUDICATOR_BOUNDARY: ADJUDICATOR_BOUNDARY,
    REASONING_MAX_DEPTH: REASONING_MAX_DEPTH,
    REASONING_MAX_NODES: REASONING_MAX_NODES,
    REASONING_MAX_HOPS: REASONING_MAX_HOPS,
    REASONING_OPERATORS: REASONING_OPERATORS,
    REASONING_ATOMS: REASONING_ATOMS,
    ANALYTICAL_FIELDS: ANALYTICAL_FIELDS,
    SPATIAL_QUESTIONS: SPATIAL_QUESTIONS,
    sha256Hex: sha256Hex,
    defaultMetricRegistry: defaultMetricRegistry,
    classifyProofApplicability: classifyProofApplicability,
    computeCloudQuantitativeMetrics: computeCloudQuantitativeMetrics,
    normalizeReasoningExpr: normalizeReasoningExpr,
    validateReasoningExpr: validateReasoningExpr,
    computeReasoningExprDigest: computeReasoningExprDigest,
    evaluateCloudReasoning: evaluateCloudReasoning,
    computeInvestigationResultDigest: computeInvestigationResultDigest,
    validateCloudInvestigation: validateCloudInvestigation,
    createCloudInvestigation: createCloudInvestigation,
    exportCloudInvestigationJSON: exportCloudInvestigationJSON,
    parseCloudInvestigationImport: parseCloudInvestigationImport,
    reopenCloudInvestigation: reopenCloudInvestigation,
    createSessionInvestigationStore: createSessionInvestigationStore,
    buildCloudComponentTrajectory: buildCloudComponentTrajectory,
    buildCloudGovernanceTrajectory: buildCloudGovernanceTrajectory,
    createEpochGuard: createEpochGuard,
    buildCloudSpatialContextEnvelope: buildCloudSpatialContextEnvelope,
    answerCloudSpatialQuestion: answerCloudSpatialQuestion,
    buildHostedCapabilityBoundary: buildHostedCapabilityBoundary,
  });

  root.DarkmatterCloudParity = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
