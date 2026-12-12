// Observatory Core compatibility. Match each canonical reference against this
// revision's component table. Never infer an edge from a name or layout.
import { createPreviewAdapter as make } from "/darkmatter/morphogenesis/189f781ac7700fffb5e61cac3027ca89e656cd37/preview_adapter.js";
export function createPreviewAdapter() {
  const adapter = make();
  return {
    ...adapter,
    async fetchCodebaseMesh(options) {
      const mesh = await adapter.fetchCodebaseMesh(options);
      const ids = new Map(mesh.components.map((c) => [c.canonical_id, c.id]));
      return {
        ...mesh,
        edges: mesh.edges.map((e) => ({
          ...e,
          from: e.from || ids.get(e.from_canonical_id),
          to: e.to || ids.get(e.to_canonical_id),
        })),
      };
    },
  };
}
