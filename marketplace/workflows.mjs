// Reviewed subset of synthetic first_run examples from the official binaries.
// Service recommendations are editorial. They grant no license or access.
import examples from './first-runs.json' with { type: 'json' };

const serviceLinks = [
  ['ai-readiness-assessment', 'official.constitution', 'AI Readiness Assessment'],
  ['software-integrity-audit', 'official.audit-vault', 'Software Integrity Audit'],
  ['engineering-organization-assessment', 'official.handoff', 'Engineering Organization Assessment'],
  ['governed-ai-adoption', 'official.oh-my-sandbox', 'Governed AI Adoption'],
  ['custom-intelligence-engineering', 'official.arch-review', 'Custom Intelligence Engineering'],
  ['security-governance-integration', 'official.shattered-box', 'Security & Governance Integration'],
  ['enterprise-ai-integration', 'official.memory-pack', 'Enterprise AI Integration'],
  ['engineering-transformation', 'official.fleet-ops', 'Engineering Transformation'],
  ['fractional-cto', 'official.arch-review', 'Fractional CTO'],
  ['embedded-ai-engineering', 'official.handoff', 'Embedded AI Engineering'],
  ['managed-engineering-capability', 'official.fleet-ops', 'Managed Engineering Capability'],
];

export function relatedWorkflow(slug) {
  const match = serviceLinks.find(([service]) => service === slug);
  if (!match) return null;
  const [, id] = match;
  return { id, ...examples[id], href: '/marketplace/#' + id };
}

export function pluginGuide(id) {
  if (!Object.hasOwn(examples, id)) return null;
  const { title, description, method, operation, params } = examples[id];
  const [slug, , service] = serviceLinks.find(([, plugin]) => plugin === id);
  const payload = JSON.stringify(params).replaceAll("'", "'\\''");
  return {
    title, description, operation, service, servicePath: '/services/' + slug + '/',
    inspect: 'decapod marketplace inspect ' + id,
    discover: 'decapod marketplace run ' + id + ' capabilities',
    run: 'decapod marketplace run ' + id + ' ' + method + ' --operation ' + operation + " --params '" + payload + "'",
  };
}
