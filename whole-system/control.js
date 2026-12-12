import { SliceEngine } from "/darkmatter/morphogenesis/189f781ac7700fffb5e61cac3027ca89e656cd37/workspace_substrate.js";
const graph = "domain/graph", metrics = "domain/metrics";
const waitFrame = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  );
export async function explore(mode) {
  const { store: s } = w;
  if (s.repoKey !== "ref-observatory-core") {
    throw Error("Return to Observatory Core first.");
  }
  if (s.panes[0].epochId) await s.setPaneEpoch(s.panes[0].paneId, null);
  s.selectRecord(null);
  for (const sl of [...s.slices]) if (sl.is_hypothetical) s.removeSlice(sl.id);
  s.reintegrate("mesh");
  if (mode === "mesh" || mode === "all") {
    await waitFrame();
    if (mode === "mesh") {
      const edge = s.registry.listByPane("pane_1").find((r) =>
        r.metadata?.from === metrics && r.metadata?.to === graph
      );
      if (!edge) throw Error("Preview dependency unavailable");
      s.selectRecord(edge);
    }
    await new Promise((r) => setTimeout(r, 340));
    if (innerWidth <= 1050) {
      w.setPaneCamera("pane_1", 1.24, .49, mode === "mesh" ? 43 : 55);
    } else w.setPaneCamera("pane_1", .74, .45, mode === "mesh" ? 23 : 31);
    w.snapCameras();
  } else {
    const sl = SliceEngine.createSccSlice(s.model);
    s.addSlice(sl, { openInActivePane: true, representation: "matrix" });
    if (mode === "reverse" || mode === "sever") {
      const [from, to] = mode === "sever" ? [graph, metrics] : [metrics, graph];
      const cf = await s.runCounterfactual("pane_1", [{ from, to }], {
        openInComparePane: true,
        representation: "matrix",
      });
      if (
        !cf.slice.is_hypothetical ||
        cf.slice.counterfactual.mutates_repository !== false
      ) throw Error("Expected a read-only copy");
      s.selectRecord(null);
    }
  }
  await waitFrame();
}
