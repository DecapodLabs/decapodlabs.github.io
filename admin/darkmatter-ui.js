/*
 * Darkmatter v5.0.0 Spatial Workspace Cloud Facade (#483).
 *
 * Completely retires the legacy v4.3 Mineral Manifold renderer.
 * Delegates rendering exclusively to the shared WebGL2 Cook-Torrance GGX PBR
 * Superstructure controller loaded via darkmatter-superstructure-adapter.js.
 */
(function (root) {
  "use strict";

  var VERSION = "5.0.0";
  var PRESENTATION_CONTRACT_VERSION = "darkmatter.presentation.v1";
  var SUPERSTRUCTURE_ENGINE_CONTRACT = Object.freeze({
    engine_id: "darkmatter.superstructure.webgl2.pbr.v1",
    renderer_family: "cook_torrance_ggx_pbr_superstructure",
    shader_model: "pbr_cook_torrance_ggx",
    version: VERSION
  });

  var MORPHOGENESIS_MODES = Object.freeze([
    "mesh",
    "structure",
    "schematic",
    "decompose",
    "voxel"
  ]);

  var MORPHOGENESIS_PERSPECTIVES = Object.freeze([
    "codebase",
    "governance"
  ]);

  var FORBIDDEN_LEGACY_RENDERER_RX = /mineral[_ -]?manifold|legacy[_ -]?v4\.?3|flat[_ -]?hexagon/i;

  function assertSharedSuperstructureEngine(contract) {
    if (!contract || typeof contract !== "object" || Array.isArray(contract)) {
      throw new Error("superstructure_engine_nonconformant:missing_contract");
    }
    var serialized = JSON.stringify(contract);
    if (FORBIDDEN_LEGACY_RENDERER_RX.test(serialized)) {
      throw new Error("superstructure_engine_nonconformant:legacy_renderer_rejected");
    }
    if (contract.engine_id !== SUPERSTRUCTURE_ENGINE_CONTRACT.engine_id) {
      throw new Error("superstructure_engine_nonconformant:engine_id_mismatch");
    }
    if (contract.renderer_family !== SUPERSTRUCTURE_ENGINE_CONTRACT.renderer_family) {
      throw new Error("superstructure_engine_nonconformant:renderer_family_mismatch");
    }
    return true;
  }

  function buildRuntimeCapabilities(opts) {
    var o = opts || {};
    var mode = o.mode === "local" ? "local" : "cloud";
    var webglActive = o.webglActive !== false;
    var parity = root.DarkmatterCloudParity;
    var boundary = (parity && parity.HOSTED_CAPABILITY_BOUNDARY) ||
      "Darkmatter on the web provides source-free structural and governance inspection only; local execution, filesystem access, and provider model runs remain in local Darkmatter.";
    return {
      contract_version: PRESENTATION_CONTRACT_VERSION,
      version: VERSION,
      surface: mode === "cloud" ? "cloud_hosted" : "local_desktop",
      source_free: mode === "cloud",
      local_execution_available: mode !== "cloud",
      engine_contract: SUPERSTRUCTURE_ENGINE_CONTRACT,
      capability_boundary: boundary,
      capabilities: {
        gpu_3d_specimen: {
          status: webglActive ? "available" : "degraded_no_webgl2",
          engine_id: SUPERSTRUCTURE_ENGINE_CONTRACT.engine_id,
          renderer_family: SUPERSTRUCTURE_ENGINE_CONTRACT.renderer_family
        },
        amnion_contextual_inspection: { status: "available" },
        amnion_local_execution: {
          status: mode === "cloud" ? "unavailable_in_hosted_cloud" : "available"
        },
        local_filesystem_access: {
          status: mode === "cloud" ? "unavailable_in_hosted_cloud" : "available"
        },
        provider_model_execution: {
          status: mode === "cloud" ? "unavailable_in_hosted_cloud" : "available"
        },
        quantitative_metrics: { status: "available" },
        spatial_reasoning_algebra: { status: "available" },
        analytical_program_dag: { status: "available" },
        design_space_pareto_prism: { status: "available" },
        counterfactual_sandbox: { status: "available" },
        cross_repo_fusion: { status: "available" },
        dual_scissor_split_comparator: { status: "available" },
        spatial_workspace: { status: webglActive ? "available" : "degraded_no_webgl2" },
        workspace_epochs: {
          status: mode === "cloud" ? "bounded_published_projections" : "available"
        },
        workspace_source_reader: {
          status: mode === "cloud" ? "source_unavailable_in_hosted_cloud" : "available"
        },
        workspace_commit_diff: {
          status: mode === "cloud" ? "source_unavailable_in_hosted_cloud" : "available"
        },
        workspace_symbol_index: {
          status: mode === "cloud" ? "source_unavailable_in_hosted_cloud" : "available"
        },
        temporal_pareto_drift: {
          status: mode === "cloud" ? "bounded_recorded_snapshots" : "available"
        },
        local_first_investigations: { status: "available" },
        governance_consent_decisions: {
          status: o.governanceConsentAvailable === false ? "unavailable" : "available"
        },
        supervisory_reentry: {
          status: o.reentryStatus === "ok" ? "available" : "unavailable"
        }
      }
    };
  }

  function createSubjectRef(kind, id, label) {
    var k = String(kind || "entity").trim();
    var rawId = String(id || "").trim();
    return {
      kind: k,
      id: rawId,
      canonical_id: rawId.indexOf("::") >= 0 ? rawId : (k + "::" + rawId),
      label: String(label || rawId || k)
    };
  }

  function normalizeSnapshot(raw) {
    var snap = raw && typeof raw === "object" ? raw : {};
    var tasks = Array.isArray(snap.tasks) ? snap.tasks : [];
    var events = Array.isArray(snap.events) ? snap.events : [];
    var workspaces = Array.isArray(snap.workspaces) ? snap.workspaces : [];
    var proofs = Array.isArray(snap.proofs) ? snap.proofs : [];
    var agents = Array.isArray(snap.agents) ? snap.agents : [];
    var knowledge = Array.isArray(snap.knowledge) ? snap.knowledge : [];
    var relations = Array.isArray(snap.relations) ? snap.relations : [];
    var attention = Array.isArray(snap.attention) ? snap.attention : [];
    var gravityWells = Array.isArray(snap.gravity_wells) ? snap.gravity_wells : [];

    var tasksOpen = 0;
    var tasksInProgress = 0;
    var tasksBlocked = 0;
    var tasksDone = 0;
    var tasksVerifiedDone = 0;
    var tasksClaimedDone = 0;
    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      if (!t || typeof t !== "object") continue;
      var st = String(t.status || "open").toLowerCase();
      var vs = String(t.verification_state || "").toLowerCase();
      if (st === "done" || st === "completed") {
        tasksDone++;
        if (vs === "verified" || vs === "independently_verified") tasksVerifiedDone++;
        else if (vs !== "unknown") tasksClaimedDone++;
      } else if (st === "blocked") {
        tasksBlocked++;
      } else if (st === "in_progress" || st === "active") {
        tasksInProgress++;
      } else {
        tasksOpen++;
      }
    }

    var activeLeased = 0;
    var staleLeased = 0;
    for (var w = 0; w < workspaces.length; w++) {
      var ws = workspaces[w];
      if (!ws || typeof ws !== "object") continue;
      if (ws.stale === true || ws.state === "stale") staleLeased++;
      else if (ws.active === true || ws.state === "active") activeLeased++;
    }

    var rawSummary = snap.summary && typeof snap.summary === "object" ? snap.summary : {};
    var summary = Object.assign({
      active_agents: agents.length || activeLeased,
      tasks_total: tasks.length,
      tasks_open: tasksOpen,
      tasks_in_progress: tasksInProgress,
      tasks_blocked: tasksBlocked,
      tasks_done: tasksDone,
      tasks_verified_done: tasksVerifiedDone,
      tasks_claimed_done: tasksClaimedDone,
      tasks_active_leased: activeLeased,
      tasks_stale_leased: staleLeased,
      event_count: events.length
    }, rawSummary);

    var normalized = {
      schema_version: String(snap.schema_version || "darkmatter.snapshot.v1"),
      generated_at: String(snap.generated_at || ""),
      observation_clocks: snap.observation_clocks && typeof snap.observation_clocks === "object" ? snap.observation_clocks : null,
      source: Object.assign({
        mode: "cloud",
        repository: "",
        freshness: "live",
        watermark: "0",
        read_only: true
      }, snap.source && typeof snap.source === "object" ? snap.source : {}),
      window: snap.window && typeof snap.window === "object" ? snap.window : null,
      pagination: snap.pagination && typeof snap.pagination === "object" ? snap.pagination : null,
      unavailable_surfaces: Array.isArray(snap.unavailable_surfaces) ? snap.unavailable_surfaces.slice() : [],
      degraded_reads: Array.isArray(snap.degraded_reads) ? snap.degraded_reads.slice() : [],
      summary: summary,
      tasks: tasks,
      events: events,
      agents: agents,
      workspaces: workspaces,
      proofs: proofs,
      knowledge: knowledge,
      relations: relations,
      attention: attention,
      gravity_wells: gravityWells,
      decision_evidence: snap.decision_evidence && typeof snap.decision_evidence === "object" ? snap.decision_evidence : null
    };
    if (snap.degraded === true) normalized.degraded = true;
    if (snap.watermark_drift === true) normalized.watermark_drift = true;
    if (snap.restart_required === true) normalized.restart_required = true;
    return normalized;
  }

  function classifyRepoPosture(entry) {
    if (!entry || typeof entry !== "object") return "quiet_verified";
    if (Number(entry.human_attention_count || 0) > 0 || Number(entry.tasks_blocked || 0) > 0 || Number(entry.tasks_stale_leased || 0) > 0) {
      return "attention_required";
    }
    if (Number(entry.tasks_claimed_done || 0) > 0) {
      return "busy_unproven";
    }
    if (Number(entry.active_agents || 0) > 0 || Number(entry.tasks_in_progress || 0) > 0 || Number(entry.tasks_active_leased || 0) > 0) {
      return "active_verified";
    }
    return "quiet_verified";
  }

  function cloudSnapshotToScene(rawSnapshot, rawManifold, opts) {
    var o = opts || {};
    var snap = normalizeSnapshot(rawSnapshot);
    var hasManifold = Boolean(
      rawManifold &&
      typeof rawManifold === "object" &&
      Array.isArray(rawManifold.components) &&
      rawManifold.components.length > 0
    );
    var requestedPerspective = o.perspective === "codebase" || o.perspective === "governance" ? o.perspective : "auto";
    var perspective = requestedPerspective === "auto"
      ? (hasManifold ? "codebase" : "governance")
      : (requestedPerspective === "codebase" && !hasManifold ? "governance" : requestedPerspective);
    var revCount = hasManifold
      ? (Array.isArray(rawManifold.available_revisions) && rawManifold.available_revisions.length
          ? rawManifold.available_revisions.length
          : (Array.isArray(rawManifold.revisions) ? rawManifold.revisions.length : 1))
      : 0;
    var historicalNote = hasManifold
      ? ("This projection covers " + revCount + " published accepted " + (revCount === 1 ? "revision" : "revisions") +
         "; full commit-by-commit tree history & symbol-level inspection run locally in Darkmatter Desktop.")
      : "Source-free structural projection not yet published for this repository; showing live governance topology.";
    var fallbackNotice = !hasManifold
      ? "Source-free structural projection not yet published for this repository. Switch to a published repository or run local Darkmatter to inspect source geometry."
      : "";
    return {
      schema_version: "darkmatter.scene.v1",
      version: VERSION,
      engine_contract: SUPERSTRUCTURE_ENGINE_CONTRACT,
      repo_id: String(o.repoId || (rawManifold && rawManifold.repository) || (snap.source && snap.source.repository) || ""),
      perspective: perspective,
      perspective_fallback_notice: fallbackNotice,
      source_free: true,
      manifold_available: hasManifold,
      published_revisions_count: revCount,
      coverage: {
        source_unavailable: !hasManifold,
        published_revisions_count: revCount,
        historical_coverage_note: historicalNote
      },
      snapshot: snap,
      manifold: hasManifold ? rawManifold : null
    };
  }

  function computeTopologyLayout(input) {
    var runtime = root.DarkmatterSuperstructure;
    if (runtime && typeof runtime.computeTopologyLayout === "function") {
      return runtime.computeTopologyLayout(input);
    }
    var inp = input || {};
    var entities = Array.isArray(inp.entities) ? inp.entities.slice() : [];
    var edges = Array.isArray(inp.edges) ? inp.edges.slice() : [];
    entities.sort(function (a, b) {
      var ka = String((a && (a.canonical_id || a.id)) || "");
      var kb = String((b && (b.canonical_id || b.id)) || "");
      return ka < kb ? -1 : (ka > kb ? 1 : 0);
    });
    var idSet = new Set();
    var adj = new Map();
    for (var i = 0; i < entities.length; i++) {
      var id = String((entities[i] && (entities[i].canonical_id || entities[i].id)) || "");
      if (!id) continue;
      idSet.add(id);
      adj.set(id, []);
    }
    for (var e = 0; e < edges.length; e++) {
      var ed = edges[e];
      if (!ed) continue;
      var u = String(ed.from_canonical_id || ed.from || "");
      var v = String(ed.to_canonical_id || ed.to || "");
      if (idSet.has(u) && idSet.has(v) && u !== v) {
        adj.get(u).push(v);
      }
    }
    adj.forEach(function (list) {
      list.sort();
    });

    // Deterministic Tarjan SCC detection for permutation-invariant topological layout.
    var indexCounter = 0;
    var indexMap = new Map();
    var lowlinkMap = new Map();
    var onStack = new Set();
    var stack = [];
    var sccs = [];
    function strongConnect(v) {
      indexMap.set(v, indexCounter);
      lowlinkMap.set(v, indexCounter);
      indexCounter++;
      stack.push(v);
      onStack.add(v);
      var neighbors = adj.get(v) || [];
      for (var k = 0; k < neighbors.length; k++) {
        var w = neighbors[k];
        if (!indexMap.has(w)) {
          strongConnect(w);
          lowlinkMap.set(v, Math.min(lowlinkMap.get(v), lowlinkMap.get(w)));
        } else if (onStack.has(w)) {
          lowlinkMap.set(v, Math.min(lowlinkMap.get(v), indexMap.get(w)));
        }
      }
      if (lowlinkMap.get(v) === indexMap.get(v)) {
        var comp = [];
        while (true) {
          var node = stack.pop();
          onStack.delete(node);
          comp.push(node);
          if (node === v) break;
        }
        comp.sort();
        if (comp.length > 1) {
          sccs.push({ id: "scc:" + comp[0], members: comp });
        }
      }
    }
    var sortedIds = Array.from(idSet).sort();
    for (var s = 0; s < sortedIds.length; s++) {
      if (!indexMap.has(sortedIds[s])) strongConnect(sortedIds[s]);
    }
    sccs.sort(function (a, b) { return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0); });

    var positions = new Map();
    var count = Math.max(1, sortedIds.length);
    var radius = Math.max(3.5, Math.sqrt(count) * 1.8);
    for (var p = 0; p < sortedIds.length; p++) {
      var angle = (2 * Math.PI * p) / count;
      var x = Math.round(Math.cos(angle) * radius * 1000) / 1000;
      var z = Math.round(Math.sin(angle) * radius * 1000) / 1000;
      var y = Math.round(((p % 3) - 1) * 0.65 * 1000) / 1000;
      positions.set(sortedIds[p], [x, y, z]);
    }
    return {
      positions: positions,
      sccs: sccs,
      orderedIds: sortedIds,
      engine_contract: SUPERSTRUCTURE_ENGINE_CONTRACT
    };
  }

  function mountDarkmatter(container, options) {
    var opts = options || {};
    var runtime = opts.superstructureRuntime || root.DarkmatterSuperstructure;
    if (!runtime || typeof runtime.mountSuperstructure !== "function") {
      throw new Error("superstructure_engine_unavailable");
    }
    assertSharedSuperstructureEngine(runtime.SUPERSTRUCTURE_ENGINE_CONTRACT);
    var adapter = opts.adapter || null;
    if (!adapter && typeof runtime.createAdapterFromLegacyMountOptions === "function") {
      adapter = runtime.createAdapterFromLegacyMountOptions(opts);
    }
    if (!adapter && typeof runtime.createPreviewAdapter === "function") {
      adapter = runtime.createPreviewAdapter({});
    }
    return runtime.mountSuperstructure({
      rootEl: container,
      adapter: adapter,
      initialOptions: Object.assign({
        theme: opts.theme === "light" ? "light" : "dark",
        mode: opts.mode || "cloud",
        title: opts.title || "Darkmatter",
        selectedRepoId: opts.selectedRepoId || "",
        repositories: Array.isArray(opts.repositories) ? opts.repositories : []
      }, opts.initialOptions || {})
    });
  }

  var api = Object.freeze({
    mount: mountDarkmatter,
    VERSION: VERSION,
    PRESENTATION_CONTRACT_VERSION: PRESENTATION_CONTRACT_VERSION,
    SUPERSTRUCTURE_ENGINE_CONTRACT: SUPERSTRUCTURE_ENGINE_CONTRACT,
    MORPHOGENESIS_MODES: MORPHOGENESIS_MODES,
    MORPHOGENESIS_PERSPECTIVES: MORPHOGENESIS_PERSPECTIVES,
    assertSharedSuperstructureEngine: assertSharedSuperstructureEngine,
    computeTopologyLayout: computeTopologyLayout,
    buildRuntimeCapabilities: buildRuntimeCapabilities,
    cloudSnapshotToScene: cloudSnapshotToScene,
    createSubjectRef: createSubjectRef,
    normalizeSnapshot: normalizeSnapshot,
    classifyRepoPosture: classifyRepoPosture
  });

  root.Darkmatter = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
