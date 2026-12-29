import {
  AVAILABILITY_METADATA,
  describeListingActionability,
  filterEligibleCatalogListings,
  partitionVerifiedListings,
  readCatalog,
  resolveReleaseAvailability,
} from './catalog.mjs';

const CATEGORY_LABELS = {
  all: 'all Official Decapod Plugins',
  'free-github': 'plugins working with a Free GitHub Account',
  'darkmatter-pro': 'plugins requiring Darkmatter Pro',
  architecture: 'Continuity & Architecture plugins',
  security: 'Security & Audit plugins',
  'fleet-memory': 'Memory & Fleet plugins',
};

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

export function filterListings(listings, query) {
  const clean = String(query || '').trim().toLowerCase();
  return (Array.isArray(listings) ? listings : []).filter(item =>
    !clean || [
      item.task,
      item.id,
      item.name,
      item.publisher,
      item.summary,
      item.source,
      item.availability,
      item.pricing_tier || '',
      ...item.targets,
      item.official ? 'Decapod Labs Official' : 'Independent',
    ].some(value => String(value).toLowerCase().includes(clean))
  );
}

/**
 * @param {Record<string, any>} item
 * @param {Record<string, any> | null} [authorityRecord]
 */
export function describeListingDetailModel(item, authorityRecord = null) {
  const actionability = describeListingActionability(item);
  const release = resolveReleaseAvailability(item, authorityRecord);
  return Object.freeze({
    id: item.id,
    name: item.name,
    version: item.version,
    publisher_label: item.official ? 'Decapod Labs · Official' : '@' + item.publisher + ' · Independent',
    availability: release.public_state,
    availability_label: (AVAILABILITY_METADATA[release.public_state] || AVAILABILITY_METADATA.unavailable).label,
    availability_summary: release.stale_offer_notice || actionability.summary,
    eligible_in_catalog: release.eligible_in_catalog,
    stale_offer_notice: release.stale_offer_notice,
    safe_prior_versions: release.safe_prior_versions,
    requires_explicit_version_choice: release.requires_explicit_version_choice,
    is_free_release: actionability.is_free_release,
    outside_paid_grid: actionability.outside_paid_grid,
    can_install: false,
    can_purchase: false,
    action_blocked_reason: release.action_blocked_reason,
    path: item.path,
  });
}

export { filterEligibleCatalogListings };

function buildListingCard(item) {
  const detail = describeListingDetailModel(item);
  const card = element('article', '', 'listing-state-card listing-state-' + detail.availability);
  card.dataset.availability = detail.availability;
  card.dataset.listingId = item.id;

  const header = element('div', '', 'listing-state-head');
  const titleLink = element('a', item.name, 'listing-title-link');
  titleLink.href = item.path;
  const badge = element('span', detail.availability_label + ' (' + detail.availability + ')', 'avail-badge avail-' + detail.availability);
  header.append(titleLink, badge);

  card.append(
    header,
    element('p', item.summary, 'listing-summary'),
    element('small', [detail.publisher_label, item.version, item.source + ' source', detail.is_free_release ? 'free release (outside paid grid)' : 'authoritative offer required'].join(' · ')),
    element('p', 'Task · ' + item.task),
    element('p', 'Decapod ' + item.decapod + ' · Targets: ' + item.targets.join(', ')),
    element('p', 'Permissions · ' + item.permissions),
    element('p', 'Data use · ' + item.data_use),
    element('p', 'Support · ' + item.support),
    element('p', 'Availability status: ' + detail.availability_summary + ' ' + detail.action_blocked_reason, 'listing-action-gate'),
  );
  return card;
}

function buildEmptyCatalogCard() {
  const card = element('article', '', 'empty-catalog-card');
  card.dataset.catalogState = 'empty';

  const badge = element('span', AVAILABILITY_METADATA.empty.label + ' (empty)', 'avail-badge avail-empty');
  const heading = element('h3', 'Verified downloadable releases: empty (0 published)');
  const copy = element(
    'p',
    AVAILABILITY_METADATA.empty.summary +
      ' The 7 Official Decapod Plugin cards above are informational capability previews, not downloadable releases or active checkout offers.',
  );
  const links = element('p', '', 'empty-catalog-links');
  const catalogLink = element('a', 'Inspect catalog.json');
  catalogLink.href = '/marketplace/catalog.json';
  const indexLink = element('a', 'Inspect machine-readable public index');
  indexLink.href = '/marketplace/index.json';
  const creatorLink = element('a', 'Preview a SKILL.md locally');
  creatorLink.href = '/marketplace/creator/';
  links.append(catalogLink, element('span', ' · '), indexLink, element('span', ' · '), creatorLink);

  card.append(badge, heading, copy, links);
  return card;
}

function mountStorefront() {
  const results = document.querySelector('#results');
  const freeSection = document.querySelector('#freeVerifiedSection');
  const freeResults = document.querySelector('#freeVerifiedResults');
  const search = document.querySelector('#search');
  const status = document.querySelector('#status');
  const catalogStateBadge = document.querySelector('#catalogStateBadge');
  const filterButtons = [...document.querySelectorAll('#categoryFilters [data-category]')];
  const officialCards = [...document.querySelectorAll('#officialPlugins [data-plugin-id]')];

  let activeCategory = 'all';
  let loadedListings = [];
  let catalogLoadError = null;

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
      const verifiedCount = partitionVerifiedListings(loadedListings).verified_release_count;
      const releaseSummary = catalogLoadError
        ? 'Verified release catalog unavailable (fail-closed).'
        : verifiedCount === 0
          ? 'Verified public release catalog is empty (0 downloadable releases).'
          : verifiedCount + ' verified public release listing(s) published.';

      if (!visibleCount) {
        status.textContent = 'No informational Official Decapod Plugin cards match that filter. ' + releaseSummary;
      } else if (activeCategory === 'all' && !query) {
        status.textContent =
          'Showing all ' + visibleCount + ' informational Official Decapod Plugin cards. ' +
          releaseSummary + ' Informational cards never enable download, install, or checkout.';
      } else {
        status.textContent =
          'Showing ' + visibleCount + ' of ' + officialCards.length + ' informational ' + label + '. ' + releaseSummary;
      }
    }
  }

  function renderCatalogListings(listings) {
    const query = search ? search.value.trim().toLowerCase() : '';
    const partitioned = partitionVerifiedListings(listings);

    if (catalogStateBadge) {
      catalogStateBadge.textContent = catalogLoadError
        ? 'Catalog unavailable (fail-closed)'
        : partitioned.catalog_state === 'empty'
          ? 'Public release catalog: empty (0 verified releases)'
          : 'Public release catalog: ' + partitioned.verified_release_count + ' verified release(s)';
    }

    if (freeSection && freeResults) {
      const freeMatches = filterListings(partitioned.verified_free, query);
      if (freeMatches.length > 0) {
        const frag = document.createDocumentFragment();
        for (const item of freeMatches) {
          frag.append(buildListingCard(item));
        }
        freeResults.replaceChildren(frag);
        freeSection.hidden = false;
      } else {
        freeResults.replaceChildren();
        freeSection.hidden = true;
      }
    }

    if (!results) return;

    if (catalogLoadError) {
      const errCard = element('article', '', 'empty-catalog-card');
      errCard.dataset.catalogState = 'unavailable';
      errCard.append(
        element('span', 'Unavailable (fail-closed)', 'avail-badge avail-unavailable'),
        element('h3', 'Verified release snapshot unavailable'),
        element('p', 'The published release snapshot could not be validated. No install or purchase actions are enabled.'),
      );
      results.replaceChildren(errCard);
      return;
    }

    if (!listings.length) {
      results.replaceChildren(buildEmptyCatalogCard());
      return;
    }

    const paidAndOther = listings.filter(item => !(item.availability === 'available' && item.pricing_tier === 'free'));
    const matches = filterListings(paidAndOther, query);
    if (!matches.length) {
      const noneCard = element('article', '', 'empty-catalog-card');
      noneCard.append(
        element('h3', 'No catalog listings match that query'),
        element('p', 'Clear the search filter to inspect all reviewed catalog states.'),
      );
      results.replaceChildren(noneCard);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const item of matches) {
      fragment.append(buildListingCard(item));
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
        credentials: 'omit',
        mode: 'same-origin',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (response.status !== 200 || response.headers.get('content-type')?.split(';')[0] !== 'application/json') {
        throw new Error('catalog_unavailable');
      }
      loadedListings = readCatalog(await response.text());
      catalogLoadError = null;
      filterOfficialCards();
      renderCatalogListings(loadedListings);
    } catch (error) {
      loadedListings = [];
      catalogLoadError = error instanceof Error ? error.message : 'catalog_unavailable';
      filterOfficialCards();
      renderCatalogListings(loadedListings);
    }
  }

  load();
}

if (typeof document !== 'undefined') {
  mountStorefront();
}
