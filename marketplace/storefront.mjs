import { readCatalog } from './catalog.mjs';

const results = document.querySelector('#results');
const search = document.querySelector('#search');
const status = document.querySelector('#status');

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function render(listings) {
  const query = search.value.trim().toLowerCase();
  const matches = listings.filter(item =>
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
  status.textContent = matches.length ? 'Submissions and purchases are closed.' :
    'No matching plugins. Try another task, plugin or publisher.';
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
    const listings = readCatalog(await response.text());
    if (!listings.length) {
      status.textContent = 'No plugins have been published yet. Submissions and purchases are closed.';
      return;
    }
    render(listings);
    search.hidden = false;
    search.addEventListener('input', () => render(listings));
  } catch (error) {
    search.hidden = true;
    results.replaceChildren();
    status.textContent = error.message === 'invalid_public_catalog' ?
      'The catalog is invalid. Listings are unavailable.' :
      'The catalog is unavailable. You can still read the SDK guide and prepare a release.';
  }
}

load();
