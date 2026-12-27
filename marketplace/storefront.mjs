import { readCatalog } from './catalog.mjs';

const results = document.querySelector('#results');
const search = document.querySelector('#search');
const status = document.querySelector('#status');
const filterButtons = [...document.querySelectorAll('#categoryFilters [data-category]')];
const officialCards = [...document.querySelectorAll('#officialPlugins [data-plugin-id]')];

const CATEGORY_LABELS = {
  all: 'all Official Decapod Plugins',
  'free-github': 'plugins working with a Free GitHub Account',
  'darkmatter-pro': 'plugins requiring Darkmatter Pro',
  architecture: 'Continuity & Architecture plugins',
  security: 'Security & Audit plugins',
  'fleet-memory': 'Memory & Fleet plugins',
};

let activeCategory = 'all';
let loadedListings = [];

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function filterOfficialCards() {
  const query = search ? search.value.trim().toLowerCase() : '';
  let visibleCount = 0;

  for (const card of officialCards) {
    const categories = (card.dataset.categories || '').split(/\s+/).filter(Boolean);
    const haystack = (card.dataset.search || card.textContent || '').toLowerCase();
    const categoryMatch = activeCategory === 'all' || categories.includes(activeCategory);
    const queryMatch = !query || haystack.includes(query);
    const visible = categoryMatch && queryMatch;
    card.hidden = !visible;
    if (visible) visibleCount++;
  }

  if (status) {
    const label = CATEGORY_LABELS[activeCategory] || CATEGORY_LABELS.all;
    if (!visibleCount) {
      status.textContent = 'No Official Decapod Plugins match that filter. Clear the search or choose another category.';
    } else if (activeCategory === 'all' && !query) {
      status.textContent = 'Showing all ' + visibleCount + ' Official Decapod Plugins. Subscriptions require GitHub sign-in; direct self-serve checkout opens when release billing goes live.';
    } else {
      status.textContent = 'Showing ' + visibleCount + ' of ' + officialCards.length + ' ' + label + '.';
    }
  }
}

function renderCatalogListings(listings) {
  if (!results) return;
  if (!listings.length) {
    results.replaceChildren();
    return;
  }

  const query = search ? search.value.trim().toLowerCase() : '';
  const matches = listings.filter(item =>
    !query || [item.task, item.id, item.name, item.publisher, item.summary, item.source, ...item.targets,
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
      element('p', 'Task · ' + item.task),
      element('p', 'Decapod ' + item.decapod + ' · ' + item.targets.join(', ')),
      element('p', 'Permissions · ' + item.permissions),
      element('p', 'Data use · ' + item.data_use),
      element('p', 'Support · ' + item.support)
    );
    fragment.append(link);
  }
  results.replaceChildren(fragment);
}

function setActiveCategory(category) {
  activeCategory = Object.hasOwn(CATEGORY_LABELS, category) ? category : 'all';
  for (const button of filterButtons) {
    const selected = button.dataset.category === activeCategory;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  filterOfficialCards();
  renderCatalogListings(loadedListings);
}

for (const button of filterButtons) {
  button.addEventListener('click', () => setActiveCategory(button.dataset.category || 'all'));
}
if (search) {
  search.addEventListener('input', () => {
    filterOfficialCards();
    renderCatalogListings(loadedListings);
  });
}

async function load() {
  filterOfficialCards();
  try {
    const response = await fetch('/marketplace/catalog.json', {
      credentials: 'omit', mode: 'same-origin', redirect: 'error', cache: 'no-store',
      signal: AbortSignal.timeout(8000)
    });
    if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      throw new Error('catalog_unavailable');
    }
    loadedListings = readCatalog(await response.text());
    renderCatalogListings(loadedListings);
  } catch (error) {
    loadedListings = [];
    if (results) results.replaceChildren();
    if (error.message === 'invalid_public_catalog' && status) {
      status.textContent = 'The published release snapshot is invalid. Official plugin capabilities are listed below.';
    }
  }
}

load();
