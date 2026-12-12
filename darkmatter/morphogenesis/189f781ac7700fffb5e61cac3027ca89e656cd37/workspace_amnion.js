// Copyright (c) DecapodLabs. All rights reserved. Proprietary and confidential.
// Darkmatter Spatial Computational Intelligence Workspace
// Amnion Bounded Directive Interpreter & Context-Sensitive Suggestion Engine.
// Maps natural-language engineering questions and spatial directives to
// executable Slice Algebra, Coordinated Multi-View actions, and host-adapter Amnion context grounding.
// Pure ES module. Zero external dependencies. Zero mutations to repository state.

import { SliceEngine, SCALAR_FIELD_BY_ID } from './workspace_substrate.js';

// ============================================================================
// Entity Matchers (Components, Communities, Edges, Epochs)
// ============================================================================

function findMentionedComponents(model, text) {
  if (!model || !text) return [];
  const lower = String(text).toLowerCase();
  const scored = [];

  for (const c of model.components) {
    const sid = c.shortId.toLowerCase();
    const name = String(c.name || '').toLowerCase();
    const lastSeg = sid.split('/').pop() || sid;
    let score = 0;
    let pos = -1;

    const exactIdx = lower.indexOf(sid);
    if (exactIdx >= 0) {
      score = 100 + sid.length;
      pos = exactIdx;
    } else if (name.length >= 4 && lower.includes(name)) {
      score = 70 + name.length;
      pos = lower.indexOf(name);
    } else if (lastSeg.length >= 4) {
      const re = new RegExp(`\\b${lastSeg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      const m = lower.match(re);
      if (m) {
        score = 45 + lastSeg.length;
        pos = m.index ?? 0;
      }
    }

    if (score > 0) {
      scored.push({ comp: c, score, pos });
    }
  }

  // Sort by mention position when distinct, breaking ties by match specificity
  scored.sort((a, b) => (b.score - a.score) || (a.pos - b.pos));
  return scored;
}

function findMentionedCommunity(model, text) {
  if (!model || !text) return null;
  const lower = String(text).toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const cm of model.communities) {
    const lbl = cm.label.toLowerCase();
    const id = cm.id.toLowerCase();
    if (lower.includes(lbl) && lbl.length > bestScore) {
      best = cm;
      bestScore = lbl.length + 20;
    } else if (lower.includes(id) && id.length > bestScore) {
      best = cm;
      bestScore = id.length + 10;
    }
  }
  return best;
}

function pickStrongestCounterfactualEdge(model, store, text) {
  const lower = String(text || '').toLowerCase();

  // 1. Explicit "A -> B" or two components mentioned in prompt
  const arrowM = lower.match(/([a-z0-9_./-]+)\s*(?:->|to|into)\s*([a-z0-9_./-]+)/i);
  if (arrowM) {
    const leftMatches = findMentionedComponents(model, arrowM[1]);
    const rightMatches = findMentionedComponents(model, arrowM[2]);
    if (leftMatches[0] && rightMatches[0]) {
      const exact = model.edges.find(
        (e) => e.from === leftMatches[0].comp.shortId && e.to === rightMatches[0].comp.shortId,
      );
      if (exact) return exact;
    }
  }
  const mentioned = findMentionedComponents(model, text);
  if (mentioned.length >= 2) {
    const a = mentioned[0].comp.shortId;
    const b = mentioned[1].comp.shortId;
    const direct = model.edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
    if (direct) return direct;
  }

  // 2. Currently selected edge / SCC / SDP / matrix cell
  const sel = store.selectedRecord;
  if (sel?.metadata?.from && sel?.metadata?.to) {
    const match = model.edges.find((e) => e.from === sel.metadata.from && e.to === sel.metadata.to);
    if (match) return match;
  }

  // 3. Strongest edge inside a Tarjan SCC (preferring SCC + SDP overlap, then highest weight)
  const sccEdges = model.edges.filter((e) => e.isSccEdge && e.isCodeEdge);
  if (sccEdges.length > 0) {
    sccEdges.sort(
      (a, b) =>
        (Number(b.isSdpViolation) - Number(a.isSdpViolation)) ||
        (b.weight - a.weight) ||
        (a.key < b.key ? -1 : 1),
    );
    return sccEdges[0];
  }

  // 4. Highest delta_I SDP violation edge
  const sdpEdges = model.edges.filter((e) => e.isSdpViolation && e.isCodeEdge);
  if (sdpEdges.length > 0) {
    sdpEdges.sort((a, b) => ((b.deltaI || 0) - (a.deltaI || 0)) || (b.weight - a.weight));
    return sdpEdges[0];
  }

  // 5. Fallback to highest-weight code edge
  const codeEdges = model.edges.filter((e) => e.isCodeEdge);
  if (codeEdges.length > 0) {
    codeEdges.sort((a, b) => b.weight - a.weight);
    return codeEdges[0];
  }
  return model.edges[0] || null;
}

function resolveAlgebraOperand(model, store, tokenText) {
  const lower = String(tokenText || '').toLowerCase();
  if (/\b(scc|cycle|cycles|circular|loop)\b/.test(lower)) {
    return SliceEngine.createSccSlice(model);
  }
  if (/\b(sdp|instability|violation)\b/.test(lower)) {
    return SliceEngine.createSdpSlice(model);
  }
  if (/\b(gov|governance|custody|bound|binding|spec)\b/.test(lower)) {
    return SliceEngine.createGovernanceSlice(model);
  }
  if (/\b(current|active|this slice)\b/.test(lower)) {
    return store.getActiveSlice() || SliceEngine.createRepositorySlice(model);
  }
  const comm = findMentionedCommunity(model, lower);
  if (comm) return SliceEngine.createCommunitySlice(model, comm.id);
  const comps = findMentionedComponents(model, lower);
  if (comps.length > 0) {
    return SliceEngine.createNeighborhoodSlice(model, comps[0].comp.shortId, 1, 'both');
  }
  return null;
}

function detectTargetEpoch(model, text) {
  const epochs = model.epochs || [];
  if (epochs.length === 0) return null;
  const lower = String(text || '').toLowerCase();
  const numM = lower.match(/\be0?(\d{1,2})\b/i) || lower.match(/\bepoch\s*#?0?(\d{1,2})\b/i);
  if (numM) {
    const idx = Math.max(0, Math.min(epochs.length - 1, Number(numM[1]) - 1));
    return epochs[idx];
  }
  if (/\b(latest|recent|head|last)\b/.test(lower) && !/\b(genesis|earliest|first)\b/.test(lower)) {
    return epochs[epochs.length - 1];
  }
  if (/\b(mid|middle|halfway)\b/.test(lower)) {
    return epochs[Math.floor(epochs.length / 2)];
  }
  // Default to Genesis E01
  return epochs[0];
}

// ============================================================================
// Context-Sensitive Quiet Suggestions
// ============================================================================

export function getSuggestedDirectives(store) {
  const model = store?.model;
  if (!model) {
    return [
      { label: 'Isolate SCC cycles', command: 'Isolate and compare SCC cycles in Mesh and Matrix' },
      { label: 'Compare Genesis E01', command: 'Compare Genesis E01 against HEAD' },
      { label: 'Inspect Proof Gaps', command: 'Inspect #180 proof posture and verification gaps' },
    ];
  }

  const suggestions = [];
  const activeSlice = store.getActiveSlice();
  const sel = store.selectedRecord;

  // 1. Contextual suggestion based on active selection
  if (sel?.primitive_kind === 'component_node' && sel.metadata?.shortId) {
    const sid = sel.metadata.shortId;
    suggestions.push({
      label: `Isolate ${sid} (1-hop)`,
      command: `Isolate 1-hop neighborhood of ${sid} and compare in Matrix`,
    });
    suggestions.push({
      label: `Open ${sid} source`,
      command: `Open source and symbols for ${sid}`,
    });
  } else if (
    (sel?.primitive_kind === 'scc_cycle' || sel?.primitive_kind === 'dependency_edge' || sel?.primitive_kind === 'sdp_violation') &&
    sel.metadata?.from &&
    sel.metadata?.to
  ) {
    suggestions.push({
      label: `Sever ${sel.metadata.from} -> ${sel.metadata.to}`,
      command: `Hypothetically sever ${sel.metadata.from} -> ${sel.metadata.to}`,
    });
  }

  // 2. Repo-grounded SCC / Counterfactual / Algebra / Genesis / Proof prompts
  if (model.sccs.length > 0) {
    suggestions.push({
      label: `Isolate ${model.sccs.length} SCC cycle${model.sccs.length > 1 ? 's' : ''}`,
      command: 'Isolate SCC cycles and compare in 3D Mesh + Dependency Matrix',
    });
    const bestEdge = pickStrongestCounterfactualEdge(model, store, '');
    if (bestEdge) {
      suggestions.push({
        label: `What if we sever ${bestEdge.from} -> ${bestEdge.to}?`,
        command: `What if we sever ${bestEdge.from} -> ${bestEdge.to}?`,
      });
    }
  } else {
    suggestions.push({
      label: 'Inspect SDP instability field',
      command: 'Open Scalar Field on SDP instability',
    });
  }

  suggestions.push({
    label: 'Compare Genesis E01 vs HEAD',
    command: 'Compare Genesis E01 evolution against HEAD in Spacetime',
  });

  suggestions.push({
    label: 'Intersect Governance & SDP',
    command: 'Intersect governance-bound scope with SDP frontier',
  });

  suggestions.push({
    label: 'Inspect #180 Verification Gaps',
    command: 'Show #180 proof posture, Anneal, and Anomaly Tear gaps',
  });

  if (store.panes.length > 1 || (activeSlice && activeSlice.id !== 'slice_repo')) {
    suggestions.push({
      label: 'Reintegrate Full Architecture',
      command: 'Reintegrate back to Full Architecture overview',
    });
  }

  return suggestions.slice(0, 6);
}

// ============================================================================
// Main Bounded Directive Executor
// ============================================================================

export async function executeAmnionDirective(store, inputText) {
  const rawInput = String(inputText || '').trim();
  const lower = rawInput.toLowerCase();
  const model = store?.model;

  if (!model) {
    return {
      ok: false,
      intent: 'no_repo',
      title: 'Workspace Not Loaded',
      summary: 'Load a repository before issuing spatial directives.',
      recipe: 'noop()',
      actions_taken: [],
      citations: [],
      epistemic_note: 'No repository corpus is currently bound.',
    };
  }

  const activePaneId = store.activePaneId || 'pane_1';
  const finish = (payload) => {
    store.recordAmnionExchange(rawInput, payload);
    return payload;
  };

  // --------------------------------------------------------------------------
  // 1. Reintegrate / Return to Full Architecture
  // --------------------------------------------------------------------------
  if (/\b(reintegrate|reset|full architecture|return home|single pane|collapse view|overview)\b/.test(lower)) {
    store.reintegrate('mesh');
    return finish({
      ok: true,
      intent: 'reintegrate',
      title: 'Reintegrated to Full Architecture',
      summary: `Collapsed multi-view back to a single 3D Sculpted Mesh pane showing all ${model.components.length} components and ${model.edges.length} edges of ${model.repository} @ ${model.headShort}. Saved slices remain intact in the Slice Shelf.`,
      recipe: `reintegrate(repo(${model.repoKey}))`,
      actions_taken: ['Collapsed to single primary pane (pane_1)', 'Bound slice_repo (Full Architecture) at HEAD', 'Activated Sculpted Mesh representation'],
      citations: [`repo:${model.repository}`, `rev:${model.headShort}`, 'slice:slice_repo'],
      epistemic_note: 'Observational view reset only; no saved slices or repository artifacts were modified.',
    });
  }

  // --------------------------------------------------------------------------
  // 2. Hypothetical Counterfactual Severing
  // --------------------------------------------------------------------------
  if (/\b(sever|counterfactual|what if|hypothetical|break cycle|cut edge|omit edge|remove edge)\b/.test(lower)) {
    const edge = pickStrongestCounterfactualEdge(model, store, rawInput);
    if (!edge) {
      return finish({
        ok: false,
        intent: 'counterfactual',
        title: 'No Candidate Edge Found',
        summary: `No static dependency edge is available to sever in ${model.repository}.`,
        recipe: `sever(repo(${model.repoKey}), [])`,
        actions_taken: [],
        citations: [`repo:${model.repository}`],
        epistemic_note: 'HYPOTHETICAL · DOES NOT MUTATE REPO.',
      });
    }

    const { slice, result } = await store.runCounterfactual(
      activePaneId,
      [{ from: edge.from, to: edge.to, edgeKey: edge.key }],
      { openInComparePane: true },
    );

    const summary =
      `Evaluated strictly subtractive hypothetical severing of ${edge.from} -> ${edge.to} (${edge.edgeKind}) via ${result.evaluator}. ` +
      `Measured delta: Δβ₁ = ${result.delta_beta1}, ΔSCC = ${result.delta_scc_count}, ΔSDP = ${result.delta_sdp_count}. ` +
      `Affected modules: ${result.affected_modules.length} (${result.affected_modules.slice(0, 6).join(', ') || 'none'}). ` +
      `Opened Observed (left) vs Hypothetical Copy (right) for side-by-side comparison.`;

    return finish({
      ok: true,
      intent: 'counterfactual',
      title: `Hypothetical Sever: ${edge.from} -> ${edge.to}`,
      summary,
      recipe: slice.expression,
      actions_taken: [
        `Evaluated counterfactual via ${result.evaluator} (mutates_repository=false)`,
        `Created hypothetical slice ${slice.id}`,
        'Opened side-by-side Observed vs Hypothetical comparison pane',
      ],
      citations: [
        `edge:${edge.key}`,
        `component:${edge.from}`,
        `component:${edge.to}`,
        `rev:${model.headShort}`,
        `slice:${slice.id}`,
      ],
      epistemic_note:
        'HYPOTHETICAL · DOES NOT MUTATE REPO. Evaluates static structural graph delta only; implies no runtime causality or Decapod approval.',
      data: { sliceId: slice.id, counterfactual: result },
    });
  }

  // --------------------------------------------------------------------------
  // 3. Set Algebra Composition (Union / Intersect / Subtract)
  // --------------------------------------------------------------------------
  const hasExplicitSetOp = /\b(intersect|intersection|union|subtract|minus|without|combine|difference)\b|[∩∪\\]/.test(lower);
  const mentionsGov = /\b(governance|gov|custody|bound)\b/.test(lower);
  const mentionsScc = /\b(scc|cycle|cycles|circular)\b/.test(lower);
  const mentionsSdp = /\b(sdp|instability|violation)\b/.test(lower);
  const implicitCombine = mentionsGov && (mentionsScc || mentionsSdp);

  if (hasExplicitSetOp || implicitCombine) {
    let op = 'intersect';
    if (/\b(union|combine|plus|merge)\b|∪/.test(lower)) op = 'union';
    else if (/\b(subtract|minus|without|except|difference)\b|\\/.test(lower)) op = 'subtract';

    const operands = [];
    // Try splitting around operator keywords first for ordered subtraction (A without B)
    const splitRe = /\b(?:intersect(?:ed)?(?:\s+with)?|union(?:\s+with)?|subtract(?:ing)?|minus|without|except|and|with)\b|[∩∪\\]/i;
    const parts = rawInput.split(splitRe).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      const resolved = resolveAlgebraOperand(model, store, part);
      if (resolved && !operands.some((o) => o.id === resolved.id)) {
        operands.push(resolved);
      }
    }

    // Fallback scan across the full sentence if fewer than 2 operands resolved
    if (operands.length < 2 && mentionsGov) {
      const s = SliceEngine.createGovernanceSlice(model);
      if (!operands.some((o) => o.id === s.id)) operands.push(s);
    }
    if (operands.length < 2 && mentionsScc) {
      const s = SliceEngine.createSccSlice(model);
      if (!operands.some((o) => o.id === s.id)) operands.push(s);
    }
    if (operands.length < 2 && mentionsSdp) {
      const s = SliceEngine.createSdpSlice(model);
      if (!operands.some((o) => o.id === s.id)) operands.push(s);
    }
    if (operands.length === 1) {
      const active = store.getActiveSlice() || SliceEngine.createRepositorySlice(model);
      if (active.id !== operands[0].id) operands.unshift(active);
      else operands.push(SliceEngine.createSccSlice(model));
    }

    if (operands.length >= 2) {
      const [sliceA, sliceB] = operands;
      const composed = SliceEngine.composeSlices(model, op, sliceA, sliceB);
      store.addSlice(composed, { openInActivePane: true });

      const emptyNote =
        composed.componentIds.length === 0
          ? ` The resulting set is mathematically empty (0 components): ${sliceA.name} (${sliceA.componentIds.length} comps) and ${sliceB.name} (${sliceB.componentIds.length} comps) share no members under "${op}".`
          : ` Yielded ${composed.componentIds.length} components and ${composed.edgeKeys.length} internal edges (SCCs=${composed.sccCount}, SDP=${composed.sdpCount}, governed=${composed.governedCount}).`;

      return finish({
        ok: true,
        intent: 'slice_algebra',
        title: `Slice Algebra: ${composed.name}`,
        summary: `Executed ${op} over ${sliceA.name} (${sliceA.componentIds.length}) and ${sliceB.name} (${sliceB.componentIds.length}).${emptyNote}`,
        recipe: composed.expression,
        actions_taken: [
          `Evaluated ${composed.expression}`,
          `Registered composed slice ${composed.id} (${composed.componentIds.length} components)`,
          `Opened slice in ${activePaneId}`,
        ],
        citations: [
          `slice:${composed.id}`,
          `rev:${model.headShort}`,
          ...composed.componentIds.slice(0, 6).map((c) => `component:${c}`),
        ],
        epistemic_note:
          'Exact deterministic set algebra over observed HEAD repository components. Empty results are reported honestly without synthetic padding.',
        data: { sliceId: composed.id, op, count: composed.componentIds.length },
      });
    }
  }

  // --------------------------------------------------------------------------
  // 4. Historical Evolution & Genesis Comparison
  // --------------------------------------------------------------------------
  if (/\b(genesis|history|evolve|evolution|epoch|timeline|spacetime|river|born)\b|\be0?\d{1,2}\b/i.test(lower)) {
    const epoch = detectTargetEpoch(model, rawInput);
    if (!epoch) {
      return finish({
        ok: false,
        intent: 'history_epoch',
        title: 'No Historical Epochs Indexed',
        summary: `No chronological epochs are indexed for ${model.repository}.`,
        recipe: `epoch(repo(${model.repoKey}), none)`,
        actions_taken: [],
        citations: [`repo:${model.repository}`],
        epistemic_note: 'Epoch index is empty for this repository.',
      });
    }

    const detail = await store.setPaneEpoch('pane_1', epoch.epoch_id);
    const compareWithHead = /\b(compare|vs|versus|against|head)\b/.test(lower);
    const actions = [`Resolved ${epoch.label} via host-adapter epoch resolution`];

    if (compareWithHead && !/\bspacetime\b/.test(lower)) {
      store.setPaneRepresentation('pane_1', 'mesh');
      store.splitCompare({ sliceId: 'slice_repo', representation: 'mesh', epochId: null });
      actions.push(`Set pane_1 to Sculpted Mesh @ ${epoch.label}`, 'Opened pane_2 as Sculpted Mesh @ HEAD for direct comparison');
    } else {
      store.setPaneRepresentation('pane_1', 'mesh');
      store.splitCompare({ sliceId: 'slice_repo', representation: 'spacetime', epochId: epoch.epoch_id });
      actions.push(`Set pane_1 to Sculpted Mesh @ ${epoch.label}`, `Opened pane_2 as Spacetime River @ ${epoch.label}`);
    }

    // Optionally also create the epoch-transformed slice if requested
    let deltaSlice = null;
    if (/\b(isolate|slice|born|transformed)\b/.test(lower)) {
      deltaSlice = SliceEngine.createEpochTransformedSlice(model, detail);
      store.addSlice(deltaSlice, { openInActivePane: false });
      actions.push(`Added slice ${deltaSlice.name} (${deltaSlice.componentIds.length} components) to Slice Shelf`);
    }

    const arch = detail?.architecture_transformation;
    const sum = arch?.summary || {};
    const summary =
      `Resolved ${detail.label} (${detail.from_short}..${detail.to_short}, ${detail.total_commits_in_epoch} indexed commits). ` +
      `Exact git ls-tree snapshot at ${arch?.revision_short || detail.to_short}: ` +
      `absent=${sum.absent_at_epoch ?? 0}, born=${sum.born_in_epoch ?? 0}, transformed=${sum.transformed_in_epoch ?? 0}, unchanged=${sum.preexisting_unchanged ?? 0} of ${sum.total_head_components ?? model.components.length} HEAD components. ` +
      `Traversal: first_parent=${arch?.first_parent_commits_in_epoch ?? detail.total_commits_in_epoch} vs full_dag=${arch?.full_dag_commits_in_epoch ?? detail.total_commits_in_epoch} (${arch?.coverage_mode || 'first_parent_mainline'}). ` +
      `Unmapped/removed historical files outside HEAD component paths: ${arch?.removed_or_unmapped_files_count ?? 0}.`;

    return finish({
      ok: true,
      intent: 'history_epoch',
      title: `Historical Transformation: ${detail.label}`,
      summary,
      recipe: `compare_epoch(repo(${model.repoKey}), ${epoch.label.split(' ')[0]}, ${compareWithHead ? 'HEAD' : 'spacetime'})`,
      actions_taken: actions,
      citations: [
        `epoch:${epoch.epoch_id}`,
        `commit:${detail.from_short}`,
        `commit:${detail.to_short}`,
        model.anchor?.anchor_short_sha ? `anchor:${model.anchor.anchor_short_sha}` : null,
      ].filter(Boolean),
      epistemic_note:
        arch?.epistemic_disclosure ||
        detail.coverage_disclosure ||
        'Exact git ls-tree architectural snapshot; unlinked commits remain unattributed.',
      data: { epochId: epoch.epoch_id, epochDetail: detail, sliceId: deltaSlice?.id || null },
    });
  }

  // --------------------------------------------------------------------------
  // 5. Isolate & Compare SCC Cycles
  // --------------------------------------------------------------------------
  if (/\b(scc|cycle|cycles|circular|loop|feedback|mutual)\b/.test(lower)) {
    const sccSlice = SliceEngine.createSccSlice(model);
    if (sccSlice.componentIds.length === 0) {
      store.setPaneRepresentation('pane_1', 'mesh');
      store.splitCompare({ sliceId: 'slice_repo', representation: 'matrix' });
      return finish({
        ok: true,
        intent: 'scc_cycles',
        title: 'Zero Tarjan SCC Cycles Observed',
        summary: `${model.repository} @ ${model.headShort} has 0 non-trivial Tarjan Strongly Connected Components across its ${model.components.length} components. Opened coordinated 3D Mesh + Planar Dependency Matrix on Full Architecture showing clean acyclic lower-triangular flow.`,
        recipe: `scc_closure() -> ∅ | compare(repo(${model.repoKey}), mesh, matrix)`,
        actions_taken: [
          'Verified 0 Tarjan SCC cycles on code_graph',
          'Opened coordinated Sculpted Mesh + Dependency Matrix on Full Architecture',
        ],
        citations: [`repo:${model.repository}`, `rev:${model.headShort}`],
        epistemic_note: 'Static import/contract graph is acyclic at HEAD; does not rule out runtime callbacks.',
      });
    }

    store.addSlice(sccSlice, { openInActivePane: true, representation: 'mesh' });
    store.splitCompare({ sliceId: sccSlice.id, representation: 'matrix' });
    const cycleDesc = model.sccs.map((s, i) => `SCC ${i + 1} (${s.size}): [${s.members.join(', ')}]`).join(' | ');

    return finish({
      ok: true,
      intent: 'scc_cycles',
      title: `Isolated ${model.sccs.length} Tarjan SCC Cycle${model.sccs.length > 1 ? 's' : ''}`,
      summary: `Created ${sccSlice.name} containing ${sccSlice.componentIds.length} cyclic components and ${sccSlice.edgeKeys.length} internal edges across ${model.sccs.length} Tarjan SCCs: ${cycleDesc}. Opened coordinated 3D Sculpted Mesh (left) + Tarjan-ordered Dependency Matrix (right) where feedback edges pop cleanly above the diagonal.`,
      recipe: 'scc_closure() -> compare(mesh, matrix)',
      actions_taken: [
        `Created slice ${sccSlice.id} (${sccSlice.componentIds.length} components)`,
        'Opened Sculpted Mesh in pane_1',
        'Opened Tarjan-ordered Dependency Matrix in pane_2',
      ],
      citations: [
        `slice:${sccSlice.id}`,
        `rev:${model.headShort}`,
        ...sccSlice.componentIds.slice(0, 8).map((c) => `component:${c}`),
      ],
      epistemic_note:
        'Exact Tarjan SCC decomposition over static code_graph. Use a counterfactual severing directive to test breaking any cycle edge read-only.',
      data: { sliceId: sccSlice.id, sccCount: model.sccs.length },
    });
  }

  // --------------------------------------------------------------------------
  // 6. Proof Posture & #180 Verification Gaps
  // --------------------------------------------------------------------------
  if (/\b(proof|verify|verification|anneal|anomaly|governance|custody|gap|four reality|binding|unproven)\b/.test(lower)) {
    const actions = [];
    let sliceId = store.getActivePane()?.sliceId || 'slice_repo';
    if (/\b(isolate|slice|scope)\b/.test(lower)) {
      const govSlice = SliceEngine.createGovernanceSlice(model);
      store.addSlice(govSlice, { openInActivePane: true, representation: 'governance' });
      sliceId = govSlice.id;
      actions.push(`Created Governance-Bound Scope slice (${govSlice.componentIds.length} components)`);
    } else {
      store.setPaneRepresentation(activePaneId, 'governance');
    }
    actions.push(`Activated Custody & Proof representation in ${activePaneId}`);

    const fr = model.fourReality;
    const vs = model.verificationStatus;
    const summary =
      `Four-Reality posture for ${model.repository} @ ${model.headShort}: ` +
      `verified_current=${fr.verified_current.count}, proven_stale=${fr.proven_stale.count}, ` +
      `observed_unproven=${fr.observed_unproven.count}, intended_unobserved=${fr.intended_unobserved.count} ` +
      `(${model.overlay.bindings.length} co-located governance bindings). ` +
      `#180 Independent Verification Channels: ` +
      `Validation=${vs.validation?.status || 'observed'} | ` +
      `Anneal (#2381)=${vs.formal_anneal?.status || 'provider_not_configured'} | ` +
      `Anomaly Tear (#2382)=${vs.bounded_anomaly_tear?.status || 'provider_not_configured'}.`;

    return finish({
      ok: true,
      intent: 'governance_proof',
      title: 'Custody & #180 Verification Posture',
      summary,
      recipe: `inspect_custody(slice=${sliceId}, channels=[validation, formal_anneal, bounded_anomaly_tear])`,
      actions_taken: actions,
      citations: [
        `repo:${model.repository}`,
        `rev:${model.headShort}`,
        'channel:validation',
        'channel:formal_anneal',
        'channel:bounded_anomaly_tear',
      ],
      epistemic_note:
        'Validation, Formal Anneal (#2381), and Bounded Anomaly Tear (#2382) are strictly separate channels. Absence of receipts is never rendered as clean or proven; Darkmatter observes and explains while Decapod adjudicates.',
      data: { fourReality: fr, verificationStatus: vs },
    });
  }

  // --------------------------------------------------------------------------
  // 7. Scalar Field / Centrality / Instability / Churn / SDP
  // --------------------------------------------------------------------------
  if (/\b(field|scalar|betweenness|instability|churn|centrality|sdp|contour|gradient|hotspot)\b/.test(lower)) {
    let fieldId = 'betweenness_cb';
    if (/\b(instability|sdp)\b/.test(lower)) fieldId = 'sdp_instability';
    else if (/\b(churn|hotspot|activity)\b/.test(lower)) fieldId = 'observed_churn';
    else if (/\b(proof|reality)\b/.test(lower)) fieldId = 'four_reality';

    const actions = [];
    if (/\bsdp\b/.test(lower) && /\b(isolate|slice|frontier|violation)\b/.test(lower)) {
      const sdpSlice = SliceEngine.createSdpSlice(model);
      store.addSlice(sdpSlice, { openInActivePane: true, representation: 'field' });
      actions.push(`Created SDP Instability Frontier slice (${sdpSlice.componentIds.length} components, ${sdpSlice.sdpCount} violations)`);
    } else {
      store.setPaneRepresentation(activePaneId, 'field');
    }
    store.setPaneField(activePaneId, fieldId);
    actions.push(`Set Scalar Field metric to ${fieldId} in ${activePaneId}`);

    const fieldMeta = SCALAR_FIELD_BY_ID[fieldId];
    const ranked = [...model.components]
      .filter((c) => (fieldId === 'sdp_instability' ? c.instability !== null : true))
      .sort((a, b) => {
        if (fieldId === 'betweenness_cb') return b.cb_dir - a.cb_dir;
        if (fieldId === 'sdp_instability') return (b.instability ?? -1) - (a.instability ?? -1);
        if (fieldId === 'observed_churn') return b.churnCount - a.churnCount;
        return b.totalDegree - a.totalDegree;
      })
      .slice(0, 4);

    const fmtVal = (c) => {
      if (fieldId === 'betweenness_cb') return c.cb_dir.toFixed(4);
      if (fieldId === 'sdp_instability') return c.instability === null ? 'n/a' : c.instability.toFixed(2);
      if (fieldId === 'observed_churn') return `${c.churnCount} units`;
      return c.fourRealityPosture;
    };

    const topSummary = ranked.map((c) => `${c.shortId} (${fmtVal(c)})`).join(', ');
    return finish({
      ok: true,
      intent: 'scalar_field',
      title: `Scalar Field: ${fieldMeta?.title || fieldId}`,
      summary: `Opened continuous Scalar Field iso-contour view on ${fieldMeta?.title || fieldId}. Top measured loci: ${topSummary}.`,
      recipe: `scalar_field(slice=${store.getActiveSlice()?.id || 'slice_repo'}, metric=${fieldId})`,
      actions_taken: actions,
      citations: [`rev:${model.headShort}`, ...ranked.map((c) => `component:${c.shortId}`)],
      epistemic_note:
        `${fieldMeta?.derivation || ''} Limits: ${fieldMeta?.limits || 'Continuous interpolated field is a computed representation over discrete modules.'}`,
      data: { fieldId, topComponents: ranked.map((c) => c.shortId) },
    });
  }

  // --------------------------------------------------------------------------
  // 8. Source & Symbols Chamber
  // --------------------------------------------------------------------------
  if (/\b(source|symbol|symbols|code|diff|file|inspect code|open file)\b/.test(lower)) {
    const mentioned = findMentionedComponents(model, rawInput);
    const activeSlice = store.getActiveSlice();
    let targetComp = mentioned[0]?.comp || null;
    if (!targetComp && store.selectedRecord?.metadata?.shortId) {
      targetComp = model.compById.get(store.selectedRecord.metadata.shortId) || null;
    }
    if (!targetComp && activeSlice?.componentIds.length > 0) {
      targetComp = model.compById.get(activeSlice.componentIds[0]) || null;
    }
    if (!targetComp) targetComp = model.components[0] || null;

    const actions = [];
    if (/\b(compare|beside|split|side)\b/.test(lower)) {
      store.splitCompare({ sliceId: activeSlice?.id || 'slice_repo', representation: 'source' });
      actions.push('Opened Source & Symbols chamber in split comparison pane (pane_2)');
    } else {
      store.setPaneRepresentation(activePaneId, 'source');
      actions.push(`Switched ${activePaneId} to Source & Symbols chamber`);
    }

    let leadFile = null;
    let symCount = 0;
    if (targetComp) {
      store.selectSubject('component_node', targetComp.shortId, activePaneId);
      leadFile = targetComp.files[0] || null;
      if (leadFile) {
        try {
          const [syms] = await Promise.all([
            store.fetchSymbols(leadFile),
            store.fetchSource(leadFile, '', 1),
          ]);
          symCount = Array.isArray(syms?.symbols) ? syms.symbols.length : 0;
          actions.push(`Fetched live symbols (${symCount}) and source for ${leadFile}`);
        } catch {}
      }
    }

    return finish({
      ok: true,
      intent: 'source_symbols',
      title: targetComp ? `Source & Symbols: ${targetComp.shortId}` : 'Source & Symbols Chamber',
      summary: targetComp
        ? `Bound ${targetComp.shortId} (${targetComp.fileCount} files, ${(targetComp.sourceBytes / 1024).toFixed(1)} KB) in Source & Symbols chamber.${leadFile ? ` Preloaded ${leadFile} (${symCount} extracted declarations).` : ''}`
        : 'Opened Source & Symbols chamber. Select any file or commit to inspect live source or diff.',
      recipe: `inspect_source(${targetComp?.shortId || 'repo'})`,
      actions_taken: actions,
      citations: [
        targetComp ? `component:${targetComp.shortId}` : null,
        leadFile ? `file:${leadFile}` : null,
        `rev:${model.headShort}`,
      ].filter(Boolean),
      epistemic_note: 'Direct read-only git show projection at HEAD; symbols are statically extracted without modifying repository files.',
      data: { componentId: targetComp?.shortId || null, filePath: leadFile },
    });
  }

  // --------------------------------------------------------------------------
  // 9. Isolate 1-hop / 2-hop Neighborhood or Formation Community
  // --------------------------------------------------------------------------
  const mentionedComps = findMentionedComponents(model, rawInput);
  const mentionedComm = findMentionedCommunity(model, rawInput);
  const wantsIsolate =
    /\b(isolate|neighborhood|neighbourhood|callers|dependents|dependencies|callees|around|hop|radius|focus|formation|community|zoom)\b/.test(lower) ||
    mentionedComps.length > 0 ||
    Boolean(mentionedComm);

  if (wantsIsolate) {
    // Prefer explicit component match over community match unless user said "formation"/"community"
    if (mentionedComm && (/\b(formation|community|cluster|domain)\b/.test(lower) || mentionedComps.length === 0)) {
      const commSlice = SliceEngine.createCommunitySlice(model, mentionedComm.id);
      const wantCompare = /\b(compare|matrix|split)\b/.test(lower);
      store.addSlice(commSlice, { openInActivePane: true, representation: 'mesh' });
      const actions = [`Isolated formation "${mentionedComm.label}" (${commSlice.componentIds.length} components)`];
      if (wantCompare) {
        store.splitCompare({ sliceId: commSlice.id, representation: 'matrix' });
        actions.push('Opened coordinated Dependency Matrix in pane_2');
      }
      return finish({
        ok: true,
        intent: 'isolate_community',
        title: `Isolated Formation: ${mentionedComm.label}`,
        summary: `Isolated ${mentionedComm.label} (${commSlice.componentIds.length} components, ${commSlice.fileCount} files, ${commSlice.edgeKeys.length} internal edges, SCCs=${commSlice.sccCount}, SDP=${commSlice.sdpCount}).`,
        recipe: commSlice.expression,
        actions_taken: actions,
        citations: [`formation:${mentionedComm.id}`, `slice:${commSlice.id}`, `rev:${model.headShort}`],
        epistemic_note: 'Slice recomputes a local Procrustes-aligned spectral/DAG layout with zero overlap.',
        data: { sliceId: commSlice.id, communityId: mentionedComm.id },
      });
    }

    const seedComp =
      mentionedComps[0]?.comp ||
      (store.selectedRecord?.metadata?.shortId ? model.compById.get(store.selectedRecord.metadata.shortId) : null) ||
      [...model.components].sort((a, b) => b.totalDegree - a.totalDegree)[0];

    if (seedComp) {
      const depthM = lower.match(/\b([123])\s*-?\s*hop\b/) || lower.match(/\bdepth\s*=?\s*([123])\b/);
      const depth = depthM ? Number(depthM[1]) : 1;
      let direction = 'both';
      if (/\b(callers|incoming|dependents|in-neighbors|afferent)\b/.test(lower)) direction = 'in';
      else if (/\b(callees|outgoing|dependencies|out-neighbors|efferent)\b/.test(lower)) direction = 'out';

      const nbSlice = SliceEngine.createNeighborhoodSlice(model, seedComp.shortId, depth, direction);
      const wantMatrix = /\b(matrix|compare|split)\b/.test(lower);
      const wantSource = /\b(source|symbols)\b/.test(lower);

      store.addSlice(nbSlice, { openInActivePane: true, representation: 'mesh' });
      store.selectSubject('component_node', seedComp.shortId, activePaneId);

      const actions = [`Created ${depth}-hop (${direction}) neighborhood slice around ${seedComp.shortId} (${nbSlice.componentIds.length} components)`];
      if (wantMatrix) {
        store.splitCompare({ sliceId: nbSlice.id, representation: 'matrix' });
        actions.push('Opened coordinated Dependency Matrix in pane_2');
      } else if (wantSource) {
        store.splitCompare({ sliceId: nbSlice.id, representation: 'source' });
        actions.push('Opened coordinated Source & Symbols chamber in pane_2');
      }

      return finish({
        ok: true,
        intent: 'isolate_neighborhood',
        title: `Isolated ${seedComp.shortId} (${depth}-hop${direction === 'both' ? '' : `, ${direction}`})`,
        summary: `Isolated ${depth}-hop ${direction} neighborhood around ${seedComp.shortId}: ${nbSlice.componentIds.length} components, ${nbSlice.edgeKeys.length} edges, ${nbSlice.fileCount} files (Ca=${seedComp.ca}, Ce=${seedComp.ce}, I=${seedComp.instability === null ? 'n/a' : seedComp.instability.toFixed(2)}, SCC=${seedComp.inScc ? 'yes' : 'no'}).`,
        recipe: nbSlice.expression,
        actions_taken: actions,
        citations: [
          `component:${seedComp.shortId}`,
          `slice:${nbSlice.id}`,
          `rev:${model.headShort}`,
        ],
        epistemic_note: 'Neighborhood computed strictly over recorded static mesh edges; slice layout is locally relaxed and Procrustes-aligned.',
        data: { sliceId: nbSlice.id, seedId: seedComp.shortId, depth, direction },
      });
    }
  }

  // --------------------------------------------------------------------------
  // 10. General Contextual Explanation via host adapter askAmnion (optional)
  // --------------------------------------------------------------------------
  const activePane = store.getActivePane();
  const activeSlice = store.getActiveSlice();
  const activeEpoch = activePane?.epochId ? store.getEpochDetail(activePane.epochId) : null;
  const inspectionRecord =
    store.selectedRecord ||
    (activeSlice?.componentIds[0]
      ? store.selectSubject('component_node', activeSlice.componentIds[0], activePaneId)
      : null);

  try {
    const data = await store.askAmnion({
        question: rawInput || 'Explain the active slice, selected primitive, and its evidence limits.',
        context: {
          prototype: 'darkmatter-workspace-v1',
          repository: model.repository,
          head_short: model.headShort,
          representation: activePane?.representation || 'mesh',
          slice: activeSlice
            ? {
                id: activeSlice.id,
                name: activeSlice.name,
                expression: activeSlice.expression,
                components: activeSlice.componentIds.length,
                edges: activeSlice.edgeKeys.length,
                is_hypothetical: activeSlice.is_hypothetical,
              }
            : null,
          activeEpoch: activeEpoch
            ? {
                label: activeEpoch.label,
                from_short: activeEpoch.from_short,
                to_short: activeEpoch.to_short,
                commit_count: activeEpoch.total_commits_in_epoch,
              }
            : null,
          inspectionRecord,
        },
    });

    if (data) {
      return finish({
        ok: true,
        intent: 'contextual_explanation',
        title: inspectionRecord ? `Amnion Context: ${inspectionRecord.title}` : `Amnion Context: ${model.repository}`,
        summary: data.answer || 'Contextual observation returned.',
        recipe: `explain(slice=${activeSlice?.expression || 'repo'}, repr=${activePane?.representation || 'mesh'})`,
        actions_taken: [`Queried host Amnion context (${data.runtime_status || 'local_context_packet'})`],
        citations: Array.isArray(data.evidence_citations) && data.evidence_citations.length > 0
          ? data.evidence_citations
          : [`repo:${model.repository}`, `rev:${model.headShort}`],
        epistemic_note:
          data.epistemic_note ||
          'Read-only contextual analysis grounded strictly in the bound inspection record; Darkmatter observes and explains, Decapod adjudicates.',
        data: { runtime_status: data.runtime_status },
      });
    }
  } catch {}

  return finish({
    ok: true,
    intent: 'contextual_explanation',
    title: `Observed State: ${model.repository} @ ${model.headShort}`,
    summary:
      `Observing ${activeSlice?.name || 'Full Architecture'} (${activeSlice?.componentIds.length || model.components.length} components, ${activeSlice?.edgeKeys.length || model.edges.length} edges) in ${activePane?.representation || 'mesh'} view. ` +
      `Tarjan SCCs=${model.sccs.length}, SDP violations=${model.sdpViolations.length}, Governance bindings=${model.overlay.bindings.length}.`,
    recipe: `observe(slice=${activeSlice?.expression || `repo(${model.repoKey})`}, repr=${activePane?.representation || 'mesh'})`,
    actions_taken: [store._adapterMethod('askAmnion') ? 'Synthesized local bounded state summary (host Amnion returned no packet)' : 'Synthesized local bounded state summary (host Amnion capability unavailable)'],
    citations: [`repo:${model.repository}`, `rev:${model.headShort}`],
    epistemic_note: 'Read-only observation grounded strictly in recorded corpus telemetry; Darkmatter observes and explains, Decapod adjudicates.',
  });
}
