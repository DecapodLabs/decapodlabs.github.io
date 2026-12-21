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

  function finiteCountOrNull(value) {
    if (value === null || value === undefined || value === "") return null;
    var n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  function extractLastVerifiedTimestamp(snap, fallbackIso) {
    if (snap && typeof snap === "object") {
      var candidates = [
        snap.last_verified_at,
        snap.source && snap.source.last_verified_at,
        snap.observation_clocks && snap.observation_clocks.shard_generated_at,
        snap.observation_clocks && snap.observation_clocks.central_generated_at,
        snap.generated_at,
        snap.source && snap.source.generated_at
      ];
      for (var i = 0; i < candidates.length; i++) {
        if (typeof candidates[i] === "string" && candidates[i].trim() && Number.isFinite(Date.parse(candidates[i]))) {
          return candidates[i].trim();
        }
      }
    }
    if (typeof fallbackIso === "string" && fallbackIso.trim() && Number.isFinite(Date.parse(fallbackIso))) {
      return fallbackIso.trim();
    }
    return null;
  }

  function normalizeSnapshot(raw) {
    var hasRawObject = Boolean(raw && typeof raw === "object" && !Array.isArray(raw));
    var snap = hasRawObject ? raw : {};
    var hasSource = Boolean(snap.source && typeof snap.source === "object" && !Array.isArray(snap.source));
    var rawSrc = hasSource ? snap.source : {};
    var hasSummary = Boolean(snap.summary && typeof snap.summary === "object" && !Array.isArray(snap.summary));
    var rawSummary = hasSummary ? snap.summary : {};

    var hasTasksArray = Array.isArray(snap.tasks);
    var hasEventsArray = Array.isArray(snap.events);
    var hasWorkspacesArray = Array.isArray(snap.workspaces);
    var hasAgentsArray = Array.isArray(snap.agents);
    var hasAttentionArray = Array.isArray(snap.attention);
    var hasWellsArray = Array.isArray(snap.gravity_wells);

    var tasks = hasTasksArray ? snap.tasks : [];
    var events = hasEventsArray ? snap.events : [];
    var workspaces = hasWorkspacesArray ? snap.workspaces : [];
    var proofs = Array.isArray(snap.proofs) ? snap.proofs : [];
    var agents = hasAgentsArray ? snap.agents : [];
    var knowledge = Array.isArray(snap.knowledge) ? snap.knowledge : [];
    var relations = Array.isArray(snap.relations) ? snap.relations : [];
    var attention = hasAttentionArray ? snap.attention : [];
    var gravityWells = hasWellsArray ? snap.gravity_wells : [];

    var unavailableSurfaces = Array.isArray(snap.unavailable_surfaces) ? snap.unavailable_surfaces.slice() : [];
    var degradedReads = Array.isArray(snap.degraded_reads) ? snap.degraded_reads.slice() : [];
    var unavailSet = new Set(unavailableSurfaces.map(function (s) { return String(s || "").toLowerCase(); }));

    var rawFreshness = hasSource && typeof rawSrc.freshness === "string" ? rawSrc.freshness.trim().toLowerCase() : "";
    var freshness;
    if (!hasRawObject || snap.unavailable === true || (!hasSource && !hasSummary && !hasTasksArray && !hasEventsArray)) {
      freshness = "unavailable";
    } else if (rawFreshness) {
      freshness = rawFreshness;
    } else if (!hasSource) {
      freshness = "unavailable";
    } else {
      freshness = "unknown";
    }

    var isUnavailable = snap.unavailable === true ||
      freshness === "unavailable" ||
      freshness === "disconnected" ||
      freshness === "unknown";
    var isStale = !isUnavailable && (freshness === "stale" || snap.watermark_drift === true);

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

    var tasksAvailable = hasTasksArray && !unavailSet.has("tasks") && snap.unavailable !== true;
    var eventsAvailable = hasEventsArray && !unavailSet.has("events") && snap.unavailable !== true;
    var workspacesAvailable = hasWorkspacesArray && !unavailSet.has("workspaces") && snap.unavailable !== true;
    var agentsAvailable = (hasAgentsArray || hasWorkspacesArray) && !unavailSet.has("agents") && snap.unavailable !== true;

    function pickMetric(key, derivedAvailable, derivedVal) {
      if (hasSummary && Object.prototype.hasOwnProperty.call(rawSummary, key)) {
        return finiteCountOrNull(rawSummary[key]);
      }
      if (derivedAvailable) return derivedVal;
      return null;
    }

    var summary = Object.assign({}, rawSummary, {
      active_agents: pickMetric("active_agents", agentsAvailable, agents.length || activeLeased),
      tasks_total: pickMetric("tasks_total", tasksAvailable, tasks.length),
      tasks_open: pickMetric("tasks_open", tasksAvailable, tasksOpen),
      tasks_in_progress: pickMetric("tasks_in_progress", tasksAvailable, tasksInProgress),
      tasks_blocked: pickMetric("tasks_blocked", tasksAvailable, tasksBlocked),
      tasks_done: pickMetric("tasks_done", tasksAvailable, tasksDone),
      tasks_verified_done: pickMetric("tasks_verified_done", tasksAvailable, tasksVerifiedDone),
      tasks_claimed_done: pickMetric("tasks_claimed_done", tasksAvailable, tasksClaimedDone),
      tasks_active_leased: Object.prototype.hasOwnProperty.call(rawSummary, "tasks_active_leased")
        ? finiteCountOrNull(rawSummary.tasks_active_leased)
        : (Object.prototype.hasOwnProperty.call(rawSummary, "tasks_active_lease")
          ? finiteCountOrNull(rawSummary.tasks_active_lease)
          : (workspacesAvailable ? activeLeased : null)),
      tasks_stale_leased: Object.prototype.hasOwnProperty.call(rawSummary, "tasks_stale_leased")
        ? finiteCountOrNull(rawSummary.tasks_stale_leased)
        : (Object.prototype.hasOwnProperty.call(rawSummary, "tasks_stale_lease")
          ? finiteCountOrNull(rawSummary.tasks_stale_lease)
          : (workspacesAvailable ? staleLeased : null)),
      event_count: pickMetric("event_count", eventsAvailable, events.length)
    });

    var hasPartialSummaryNulls = [
      summary.active_agents,
      summary.tasks_open,
      summary.tasks_in_progress,
      summary.tasks_blocked,
      summary.tasks_done
    ].some(function (v) { return v === null; });

    var isPartial = !isUnavailable && !isStale && (
      freshness === "partial" ||
      snap.degraded === true ||
      unavailableSurfaces.length > 0 ||
      degradedReads.length > 0 ||
      hasPartialSummaryNulls
    );

    var telemetryStatus = isUnavailable
      ? "unavailable"
      : (isStale ? "stale" : (isPartial ? "partial" : "live"));

    var lastVerifiedAt = extractLastVerifiedTimestamp(snap, null);

    var normalized = {
      schema_version: String(snap.schema_version || "darkmatter.snapshot.v1"),
      generated_at: String(snap.generated_at || ""),
      last_verified_at: lastVerifiedAt,
      telemetry_status: telemetryStatus,
      observation_clocks: snap.observation_clocks && typeof snap.observation_clocks === "object" ? snap.observation_clocks : null,
      source: Object.assign({
        mode: "cloud",
        repository: "",
        watermark: null,
        read_only: true
      }, rawSrc, {
        freshness: freshness
      }),
      window: snap.window && typeof snap.window === "object" ? snap.window : null,
      pagination: snap.pagination && typeof snap.pagination === "object" ? snap.pagination : null,
      unavailable_surfaces: unavailableSurfaces,
      degraded_reads: degradedReads,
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
      sync_states: Array.isArray(snap.sync_states) ? snap.sync_states.slice() : [],
      decision_evidence: snap.decision_evidence && typeof snap.decision_evidence === "object" ? snap.decision_evidence : null,
      _telemetry_meta: {
        has_source: hasSource,
        has_summary: hasSummary,
        has_tasks_array: hasTasksArray,
        has_events_array: hasEventsArray,
        has_attention_array: hasAttentionArray,
        has_wells_array: hasWellsArray
      }
    };
    if (snap.degraded === true) normalized.degraded = true;
    if (snap.unavailable === true || isUnavailable) normalized.unavailable = isUnavailable;
    if (snap.watermark_drift === true) normalized.watermark_drift = true;
    if (snap.restart_required === true) normalized.restart_required = true;
    return normalized;
  }

  function classifyRepoPosture(entry) {
    if (!entry || typeof entry !== "object") return "telemetry_unavailable";
    var freshness = typeof entry.freshness === "string" ? entry.freshness.trim().toLowerCase() : "";
    var tStatus = typeof entry.telemetry_status === "string" ? entry.telemetry_status.trim().toLowerCase() : "";
    if (tStatus === "unavailable" || freshness === "unavailable" || freshness === "disconnected" || freshness === "unknown") {
      return "telemetry_unavailable";
    }
    if (tStatus === "stale" || freshness === "stale") {
      return "telemetry_stale";
    }
    if (Number(entry.human_attention_count || 0) > 0 || Number(entry.tasks_blocked || 0) > 0 || Number(entry.tasks_stale_leased || 0) > 0) {
      return "attention_required";
    }
    if (Number(entry.tasks_claimed_done || 0) > 0) {
      return "busy_unproven";
    }
    if (tStatus === "partial" || freshness === "partial") {
      return "telemetry_partial";
    }
    var hasUnknownCore = entry.active_agents === null || entry.tasks_open === null ||
      entry.tasks_in_progress === null || entry.tasks_blocked === null || entry.tasks_done === null;
    if (hasUnknownCore) {
      return "telemetry_partial";
    }
    if (Number(entry.active_agents || 0) > 0 || Number(entry.tasks_in_progress || 0) > 0 || Number(entry.tasks_active_leased || 0) > 0) {
      return "active_verified";
    }
    return "quiet_verified";
  }

  function formatTelemetryLabel(telemetryStatus, freshness) {
    if (telemetryStatus === "unavailable" || freshness === "disconnected" || freshness === "unavailable" || freshness === "unknown") {
      return "Telemetry unavailable";
    }
    if (telemetryStatus === "stale" || freshness === "stale") {
      return "Stale telemetry";
    }
    if (telemetryStatus === "partial" || freshness === "partial") {
      return "Partial telemetry";
    }
    return "Live";
  }

  function deriveHorizonEntry(repo, rawSnap, opts) {
    var options = opts || {};
    var snap = normalizeSnapshot(rawSnap);
    var sum = snap.summary || {};
    var src = snap.source || {};
    var meta = snap._telemetry_meta || {};
    var tStatus = snap.telemetry_status || "unavailable";
    var isUnavailable = tStatus === "unavailable";
    var attention = Array.isArray(snap.attention) ? snap.attention : [];
    var wells = Array.isArray(snap.gravity_wells) ? snap.gravity_wells : [];
    var hasAttention = !isUnavailable && (meta.has_attention_array || meta.has_summary);
    var hasWells = !isUnavailable && (meta.has_wells_array || meta.has_summary);
    var lastVerifiedAt = snap.last_verified_at || extractLastVerifiedTimestamp(null, options.lastVerifiedAt || null);

    var entry = {
      id: repo && repo.id ? repo.id : "",
      label: (repo && (repo.label || repo.name || repo.id)) || "",
      name: (repo && (repo.name || repo.label || repo.id)) || "",
      mode: src.mode || "cloud",
      freshness: src.freshness || "unavailable",
      telemetry_status: tStatus,
      telemetry_label: formatTelemetryLabel(tStatus, src.freshness),
      last_verified_at: lastVerifiedAt,
      refresh_available: true,
      unavailable_surfaces: Array.isArray(snap.unavailable_surfaces) ? snap.unavailable_surfaces.slice() : [],
      degraded_reads: Array.isArray(snap.degraded_reads) ? snap.degraded_reads.slice() : [],
      active_agents: sum.active_agents !== undefined ? sum.active_agents : null,
      tasks_open: sum.tasks_open !== undefined ? sum.tasks_open : null,
      tasks_in_progress: sum.tasks_in_progress !== undefined ? sum.tasks_in_progress : null,
      tasks_blocked: sum.tasks_blocked !== undefined ? sum.tasks_blocked : null,
      tasks_done: sum.tasks_done !== undefined ? sum.tasks_done : null,
      tasks_verified_done: sum.tasks_verified_done !== undefined ? sum.tasks_verified_done : null,
      tasks_claimed_done: sum.tasks_claimed_done !== undefined ? sum.tasks_claimed_done : null,
      tasks_active_leased: sum.tasks_active_leased !== undefined ? sum.tasks_active_leased : null,
      tasks_stale_leased: sum.tasks_stale_leased !== undefined ? sum.tasks_stale_leased : null,
      gravity_mass: hasWells ? wells.length : null,
      attention_count: hasAttention ? attention.length : null,
      human_attention_count: hasAttention
        ? attention.filter(function (a) {
            return a && a.requires_human_action && a.category !== "claimed_unverified_gap";
          }).length
        : null,
      event_count: sum.event_count !== undefined ? sum.event_count : null,
      watermark: src.watermark !== undefined ? src.watermark : null
    };
    entry.posture = classifyRepoPosture(entry);
    return entry;
  }

  function computeHorizonTotals(entries) {
    var list = Array.isArray(entries) ? entries.filter(Boolean) : [];
    function sumOrNull(field) {
      if (list.length === 0) return 0;
      if (list.some(function (r) { return r[field] === null || r[field] === undefined; })) return null;
      return list.reduce(function (acc, r) { return acc + Number(r[field] || 0); }, 0);
    }
    function sumKnown(field) {
      return list.reduce(function (acc, r) {
        return (r[field] === null || r[field] === undefined) ? acc : (acc + Number(r[field] || 0));
      }, 0);
    }
    var latestVerifiedMs = -Infinity;
    var latestVerifiedIso = null;
    for (var i = 0; i < list.length; i++) {
      var ts = list[i].last_verified_at;
      if (typeof ts === "string" && ts) {
        var ms = Date.parse(ts);
        if (Number.isFinite(ms) && ms > latestVerifiedMs) {
          latestVerifiedMs = ms;
          latestVerifiedIso = ts;
        }
      }
    }
    var unavailableCount = list.filter(function (r) { return r.telemetry_status === "unavailable" || r.posture === "telemetry_unavailable"; }).length;
    var partialCount = list.filter(function (r) { return r.telemetry_status === "partial" || r.posture === "telemetry_partial"; }).length;
    var staleCount = list.filter(function (r) { return r.telemetry_status === "stale" || r.posture === "telemetry_stale"; }).length;
    var liveCount = list.filter(function (r) { return r.telemetry_status === "live"; }).length;

    return {
      repositories_total: list.length,
      telemetry_live_count: liveCount,
      telemetry_partial_count: partialCount,
      telemetry_stale_count: staleCount,
      telemetry_unavailable_count: unavailableCount,
      has_unknown_telemetry: unavailableCount > 0 || partialCount > 0 || staleCount > 0,
      last_verified_at: latestVerifiedIso,
      refresh_available: true,
      quiet_verified_count: list.filter(function (r) { return r.posture === "quiet_verified"; }).length,
      active_verified_count: list.filter(function (r) { return r.posture === "active_verified"; }).length,
      busy_unproven_count: list.filter(function (r) { return r.posture === "busy_unproven"; }).length,
      attention_required_count: list.filter(function (r) { return r.posture === "attention_required"; }).length,
      total_active_agents: sumOrNull("active_agents"),
      total_tasks_open: sumOrNull("tasks_open"),
      total_tasks_in_progress: sumOrNull("tasks_in_progress"),
      total_tasks_blocked: sumOrNull("tasks_blocked"),
      total_tasks_done: sumOrNull("tasks_done"),
      total_verified_done: sumOrNull("tasks_verified_done"),
      total_claimed_unverified: sumOrNull("tasks_claimed_done"),
      total_active_leases: sumOrNull("tasks_active_leased"),
      total_stale_leases: sumOrNull("tasks_stale_leased"),
      total_human_attention: sumOrNull("human_attention_count"),
      known_totals: {
        active_agents: sumKnown("active_agents"),
        tasks_open: sumKnown("tasks_open"),
        tasks_in_progress: sumKnown("tasks_in_progress"),
        tasks_blocked: sumKnown("tasks_blocked"),
        tasks_done: sumKnown("tasks_done"),
        tasks_verified_done: sumKnown("tasks_verified_done"),
        tasks_claimed_done: sumKnown("tasks_claimed_done"),
        tasks_active_leased: sumKnown("tasks_active_leased"),
        tasks_stale_leased: sumKnown("tasks_stale_leased"),
        human_attention_count: sumKnown("human_attention_count")
      }
    };
  }

  function classifyWorkspaceEmptyState(input) {
    var ctx = input && typeof input === "object" ? input : {};
    var errCode = String(ctx.errorCode || ctx.error_code || "").trim().toLowerCase();
    var authState = String(ctx.authorizationState || ctx.authorization_state || "").trim().toLowerCase();
    var identityState = String(ctx.identityState || ctx.identity_state || "").trim().toLowerCase();
    var snap = ctx.snapshot ? normalizeSnapshot(ctx.snapshot) : null;
    var repoSlug = String(ctx.repositorySlug || ctx.repository || (snap && snap.source && snap.source.repository) || "").trim();

    var isWrongAccount = Boolean(
      ctx.wrongAccount === true ||
      errCode === "identity_mismatch" ||
      errCode === "wrong_account" ||
      errCode === "wrong_account_refused" ||
      errCode === "org_binding_mismatch" ||
      errCode === "repo_binding_mismatch" ||
      errCode === "repository_identity_mismatch" ||
      errCode === "provider_link_stepup_required" ||
      identityState === "stepup_required" ||
      identityState === "mismatch"
    );
    if (isWrongAccount) {
      return {
        state: "wrong_account",
        badge: "Wrong account",
        heading: "Signed in with a different account",
        summary: "Your current sign-in does not match the GitHub account authorized for this repository. Switch to the authorized GitHub account to view this workspace.",
        nextAction: "Sign out and continue with the authorized GitHub account.",
        cliCommand: "",
        verifyActionLabel: "Switch account",
        showDemoFallback: false,
        showProUpsell: false,
        hasRevisionEvidence: false,
        latestRevision: null
      };
    }

    var isPermissionDenied = Boolean(
      ctx.permissionDenied === true ||
      errCode === "authorization_denied" ||
      errCode === "permission_denied" ||
      errCode === "forbidden" ||
      errCode === "seat_not_assigned" ||
      errCode === "contributor_seat_required" ||
      errCode === "entitlement_required" ||
      errCode === "repository_not_approved" ||
      authState === "denied" ||
      authState === "seat_required"
    );
    if (isPermissionDenied) {
      return {
        state: "permission_denied",
        badge: "Permission denied",
        heading: "Repository access is not granted",
        summary: "You are signed in, but your account does not hold an active seat or repository permission for this workspace.",
        nextAction: "Ask an organization administrator to assign a Contributor or Observer seat in Settings -> Seats & Access.",
        cliCommand: "",
        verifyActionLabel: "Recheck access",
        showDemoFallback: false,
        showProUpsell: false,
        hasRevisionEvidence: false,
        latestRevision: null
      };
    }

    var events = snap && Array.isArray(snap.events) ? snap.events : [];
    var tasks = snap && Array.isArray(snap.tasks) ? snap.tasks : [];
    var proofs = snap && Array.isArray(snap.proofs) ? snap.proofs : [];
    var syncStates = snap && Array.isArray(snap.sync_states) ? snap.sync_states : [];
    var eventCount = snap && snap.summary && typeof snap.summary.event_count === "number"
      ? snap.summary.event_count
      : events.length;
    var taskCount = snap && snap.summary && typeof snap.summary.tasks_total === "number"
      ? snap.summary.tasks_total
      : tasks.length;
    var generatedAt = snap && snap.generated_at !== null && snap.generated_at !== undefined
      ? String(snap.generated_at).trim()
      : "";
    var watermark = snap && snap.source && snap.source.watermark !== null && snap.source.watermark !== undefined
      ? String(snap.source.watermark).trim()
      : "";
    var hasNonZeroWatermark = Boolean(watermark && watermark !== "0" && (!generatedAt || watermark !== generatedAt));
    var hasSyncRecord = Boolean(
      ctx.firstSyncCompleted === true ||
      syncStates.length > 0 ||
      hasNonZeroWatermark ||
      (typeof ctx.lastSyncedAt === "string" && ctx.lastSyncedAt.trim())
    );

    if (eventCount > 0 || taskCount > 0 || proofs.length > 0) {
      var latestEv = events.length > 0 ? events[events.length - 1] : null;
      var latestProof = proofs.length > 0 ? proofs[proofs.length - 1] : null;
      var revSha = String(
        (latestEv && (latestEv.commit_sha || latestEv.revision || latestEv.sha)) ||
        (latestProof && (latestProof.commit_sha || latestProof.revision || latestProof.sha)) ||
        (snap && snap.source && (snap.source.commit_sha || snap.source.watermark)) ||
        ""
      ).trim();
      var evSummary = String(
        (latestEv && (latestEv.summary || latestEv.title || latestEv.kind || latestEv.event_type)) ||
        (latestProof && (latestProof.summary || latestProof.status)) ||
        "Synced repository evidence recorded."
      ).trim();
      return {
        state: "synced_active",
        badge: "Synced",
        heading: "Workspace synced",
        summary: "Shared Decapod events and verification evidence are active for this repository.",
        nextAction: "",
        cliCommand: "",
        verifyActionLabel: "Refresh",
        showDemoFallback: false,
        showProUpsell: false,
        hasRevisionEvidence: true,
        latestRevision: {
          revision: revSha || null,
          eventCount: eventCount,
          taskCount: taskCount,
          proofCount: proofs.length,
          summary: evSummary,
          recordedAt: (latestEv && (latestEv.created_at || latestEv.timestamp)) || (snap && snap.last_verified_at) || null
        }
      };
    }

    var isPaidAssigned = Boolean(
      ctx.paidAssigned === true ||
      ctx.backendAuthorized === true ||
      ctx.darkmatterAuthorized === true
    );
    var hasGitMetadata = Boolean(
      ctx.hasGitHistory === true ||
      ctx.gitHeadSha ||
      ctx.defaultBranch ||
      ctx.enrolled === true ||
      repoSlug
    );

    if (isPaidAssigned && !hasSyncRecord) {
      var gitNote = ctx.gitHeadSha
        ? ("GitHub repository metadata is connected (HEAD " + String(ctx.gitHeadSha).slice(0, 8) + "), ")
        : (hasGitMetadata ? "GitHub repository metadata is connected, " : "");
      return {
        state: "paid_awaiting_first_sync",
        badge: "Awaiting first sync",
        heading: "Paid workspace ready - waiting for first agent sync",
        summary: gitNote + "and your seat is active, but no agent has synced Decapod events to this workspace yet.",
        nextAction: "Run decapod init --backend darkmatter in your local checkout, complete a first sync or check, then select Verify / Refresh below.",
        cliCommand: "decapod init --backend darkmatter && decapod sync",
        verifyActionLabel: "Verify / Refresh",
        showDemoFallback: false,
        showProUpsell: false,
        hasRevisionEvidence: false,
        latestRevision: null
      };
    }

    return {
      state: "empty_synced_workspace",
      badge: "Empty workspace",
      heading: "Synced workspace - no active work yet",
      summary: "This repository has completed an initial Decapod sync and currently has 0 tasks and 0 open events.",
      nextAction: "Start a task with decapod todo add in your local checkout, or select Refresh to check for newly synced events.",
      cliCommand: "decapod todo add \"First task\"",
      verifyActionLabel: "Refresh",
      showDemoFallback: false,
      showProUpsell: false,
      hasRevisionEvidence: false,
      latestRevision: null
    };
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
    classifyRepoPosture: classifyRepoPosture,
    formatTelemetryLabel: formatTelemetryLabel,
    deriveHorizonEntry: deriveHorizonEntry,
    computeHorizonTotals: computeHorizonTotals,
    classifyWorkspaceEmptyState: classifyWorkspaceEmptyState
  });

  root.Darkmatter = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
