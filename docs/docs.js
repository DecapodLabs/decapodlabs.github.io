/* Decapod Labs Unified Documentation Interactive Behaviors
 * Pure vanilla JS, zero external requests beyond /docs/search-index.json.
 */
(() => {
  'use strict';

  // 1. Sleek Cloudflare/Vercel-grade copyable code blocks across all /docs/ pages
  const COPY_SVG =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="5.5" y="5.5" width="8" height="8" rx="1.6"/>' +
    '<path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/>' +
    '</svg>';
  const CHECK_SVG =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3.2 8.4 6.4 11.6 12.8 4.6"/>' +
    '</svg>';

  document.querySelectorAll('.docs-copy-btn').forEach((btn) => {
    if (!btn.querySelector('svg')) {
      btn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
    }
  });

  document.addEventListener('click', async (event) => {
    const btn = event.target instanceof Element ? event.target.closest('.docs-copy-btn') : null;
    if (!btn) return;
    const block = btn.closest('.docs-code-block');
    const code = block ? block.querySelector('pre code') : null;
    if (!code) return;
    const text = code.textContent || '';
    try {
      await navigator.clipboard.writeText(text);
      btn.innerHTML = `${CHECK_SVG}<span>Copied</span>`;
      btn.classList.add('is-copied');
      if (block) block.classList.add('is-copied');
      btn.setAttribute('aria-label', 'Copied to clipboard');
      setTimeout(() => {
        btn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
        btn.classList.remove('is-copied');
        if (block) block.classList.remove('is-copied');
        btn.setAttribute('aria-label', 'Copy code example');
      }, 1800);
    } catch {
      btn.innerHTML = `${COPY_SVG}<span>Select</span>`;
      setTimeout(() => {
        btn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
      }, 1800);
    }
  });

  // 2. Mobile navigation drawer
  const menuBtn = document.getElementById('docs-mobile-menu-btn');
  const sidebar = document.getElementById('docs-sidebar');
  if (menuBtn && sidebar) {
    const setOpen = (open) => {
      sidebar.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => {
      setOpen(!sidebar.classList.contains('is-open'));
    });
    sidebar.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a')) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
        setOpen(false);
        menuBtn.focus();
      }
    });
  }

  // 3. Scoped offline search modal
  const searchOpenBtns = document.querySelectorAll('[data-docs-search-open]');
  const modal = document.getElementById('docs-search-modal');
  const input = document.getElementById('docs-search-input');
  const resultsEl = document.getElementById('docs-search-results');
  const closeBtn = document.getElementById('docs-search-close');
  const scopePills = document.querySelectorAll('[data-docs-scope]');
  if (!modal || !input || !resultsEl) return;

  const defaultScope = document.body.getAttribute('data-docs-product') || 'all';
  let activeScope = defaultScope;
  let indexData = null;
  let lastFocused = null;

  const setScope = (scope) => {
    activeScope = scope;
    scopePills.forEach((pill) => {
      pill.setAttribute('aria-pressed', pill.getAttribute('data-docs-scope') === scope ? 'true' : 'false');
    });
    renderResults();
  };

  const loadIndex = async () => {
    if (indexData) return indexData;
    try {
      const res = await fetch('/docs/search-index.json', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('index_fetch_failed');
      indexData = await res.json();
    } catch {
      indexData = [];
    }
    return indexData;
  };

  const escapeHtml = (str) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const scoreDoc = (doc, terms) => {
    const title = (doc.title || '').toLowerCase();
    const desc = (doc.description || '').toLowerCase();
    const headings = (doc.headings || []).join(' ').toLowerCase();
    const body = (doc.text || '').toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 12;
      if (headings.includes(term)) score += 6;
      if (desc.includes(term)) score += 4;
      if (body.includes(term)) score += 2;
      else if (!title.includes(term) && !headings.includes(term) && !desc.includes(term)) return 0;
    }
    return score;
  };

  const renderResults = () => {
    if (!indexData) return;
    const raw = input.value.trim().toLowerCase();
    const scoped = activeScope === 'all'
      ? indexData
      : indexData.filter((d) => d.product === activeScope);

    if (!raw) {
      const preview = scoped.slice(0, 8);
      if (!preview.length) {
        resultsEl.innerHTML = '<p class="docs-search-empty">No indexed pages in this scope yet.</p>';
        return;
      }
      resultsEl.innerHTML = preview.map((d) => `
        <a class="docs-search-result" href="${escapeHtml(d.url)}">
          <div class="docs-search-result-top">
            <span class="docs-search-result-title">${escapeHtml(d.title)}</span>
            <span class="docs-badge">${escapeHtml(d.product_label)}</span>
          </div>
          <p class="docs-search-result-snippet">${escapeHtml(d.description || '')}</p>
        </a>
      `).join('');
      return;
    }

    const terms = raw.split(/\s+/).filter(Boolean);
    const matches = scoped
      .map((d) => ({ doc: d, score: scoreDoc(d, terms) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    if (!matches.length) {
      resultsEl.innerHTML = `<p class="docs-search-empty">No matches for &ldquo;${escapeHtml(raw)}&rdquo; in ${escapeHtml(activeScope === 'all' ? 'all products' : activeScope)}.</p>`;
      return;
    }

    resultsEl.innerHTML = matches.map(({ doc }) => `
      <a class="docs-search-result" href="${escapeHtml(doc.url)}">
        <div class="docs-search-result-top">
          <span class="docs-search-result-title">${escapeHtml(doc.title)}</span>
          <span class="docs-badge">${escapeHtml(doc.product_label)}</span>
        </div>
        <p class="docs-search-result-snippet">${escapeHtml(doc.description || doc.snippet || '')}</p>
      </a>
    `).join('');
  };

  const openModal = async () => {
    lastFocused = document.activeElement;
    modal.hidden = false;
    setScope(activeScope);
    await loadIndex();
    renderResults();
    input.focus();
    input.select();
  };

  const closeModal = () => {
    modal.hidden = true;
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  };

  searchOpenBtns.forEach((btn) => btn.addEventListener('click', openModal));
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  scopePills.forEach((pill) => {
    pill.addEventListener('click', () => setScope(pill.getAttribute('data-docs-scope') || 'all'));
  });
  input.addEventListener('input', renderResults);

  document.addEventListener('keydown', (event) => {
    if ((event.key === 'k' && (event.metaKey || event.ctrlKey)) ||
        (event.key === '/' && modal.hidden && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement))) {
      event.preventDefault();
      openModal();
    } else if (event.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });
})();
