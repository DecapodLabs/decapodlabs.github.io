import { readCatalog } from './catalog.mjs';

const results = document.querySelector('#results');
const search = document.querySelector('#search');
const status = document.querySelector('#status');
const filterButtons = [...document.querySelectorAll('#categoryFilters [data-category]')];

const CATEGORY_KEYWORDS = {
  all: { label: 'all capabilities', terms: [] },
  architecture: { label: 'Code & Architecture', terms: ['architecture', 'graph', 'code', 'ast', 'dependency', 'refactor', 'spec'] },
  security: { label: 'Security & Confinement', terms: ['security', 'confinement', 'secret', 'egress', 'audit', 'cve', 'policy', 'sbom'] },
  infrastructure: { label: 'Infrastructure & CI', terms: ['infra', 'ci', 'cloud', 'kubernetes', 'terraform', 'docker', 'deploy', 'container'] },
  knowledge: { label: 'Knowledge & Recall', terms: ['knowledge', 'recall', 'search', 'docs', 'memoria', 'context', 'index'] },
};

let activeCategory = 'all';
let loadedListings = [];
let catalogReady = false;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function matchesCategory(item, category) {
  if (category === 'all') return true;
  const spec = CATEGORY_KEYWORDS[category];
  if (!spec) return true;
  const haystack = [item.task, item.id, item.name, item.summary].join(' ').toLowerCase();
  return spec.terms.some(term => haystack.includes(term));
}

function setActiveCategory(category) {
  activeCategory = Object.hasOwn(CATEGORY_KEYWORDS, category) ? category : 'all';
  for (const button of filterButtons) {
    const selected = button.dataset.category === activeCategory;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  if (catalogReady) {
    render(loadedListings);
  }
}

function render(listings) {
  const query = search ? search.value.trim().toLowerCase() : '';
  const categoryInfo = CATEGORY_KEYWORDS[activeCategory] || CATEGORY_KEYWORDS.all;
  if (!listings.length) {
    results.replaceChildren();
    status.textContent = activeCategory === 'all'
      ? 'No Official Decapod Plugins are published yet. The marketplace is in prelaunch; submissions and purchases are closed.'
      : 'No Official Decapod Plugins are published in ' + categoryInfo.label + ' yet. The marketplace is in prelaunch; submissions and purchases are closed.';
    return;
  }

  const matches = listings.filter(item =>
    matchesCategory(item, activeCategory) &&
    [item.task, item.id, item.name, item.publisher, item.summary, item.source, ...item.targets,
      item.official ? 'Decapod Labs Official' : 'Independent']
      .some(value => value.toLowerCase().includes(query))
  );
  const fragment = document.createDocumentFragment();
  for (const item of matches) {
    const link = document.createElement('a');
    link.href = item.path;
    const publisher = item.official ? 'Decapod Labs · Official' : '@' + item.publisher + ' · Independent';
    link.append(
      element('h3', item.name),
      element('p', item.summary),
      element('small', [publisher, item.version, item.source + ' source', item.availability].join(' · ')),
      element('p', 'Task • ' + item.task),
      element('p', 'Decapod ' + item.decapod + ' • ' + item.targets.join(', ')),
      element('p', 'Permissions • ' + item.permissions),
      element('p', 'Data use • ' + item.data_use),
      element('p', 'Support • ' + item.support)
    );
    fragment.append(link);
  }
  results.replaceChildren(fragment);
  status.textContent = matches.length
    ? 'Submissions and purchases are closed.'
    : 'No matching plugins in ' + categoryInfo.label + '. Try another capability filter or search query.';
}

for (const button of filterButtons) {
  button.addEventListener('click', () => setActiveCategory(button.dataset.category || 'all'));
}

async function load() {
  try {
    const response = await fetch('/marketplace/catalog.json', {
      credentials: 'omit', mode: 'same-origin', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(8000)
    });
    if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      throw new Error('catalog_unavailable');
    }
    loadedListings = readCatalog(await response.text());
    catalogReady = true;
    render(loadedListings);
    if (loadedListings.length && search) {
      search.hidden = false;
      search.addEventListener('input', () => render(loadedListings));
    }
  } catch (error) {
    catalogReady = false;
    if (search) search.hidden = true;
    results.replaceChildren();
    status.textContent = error.message === 'invalid_public_catalog'
      ? 'The catalog is invalid. Listings are unavailable.'
      : 'The catalog is unavailable. You can still inspect the Extension SDK guide while the marketplace is in prelaunch.';
  }
}

load();
