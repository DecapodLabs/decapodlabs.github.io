// Browser-direct GitHub observations are independent of the published mesh and database.
import { createGitEvidenceReader } from './darkmatter-git-evidence.js?v=20261217-repository';

const SHA = /^[a-f0-9]{40}$/;
const PAGE = 30;
const failure = (code) => {
  throw new Error(code);
};
const abort = () => {
  throw new DOMException('Repository changed', 'AbortError');
};

async function boundedJson(response, signal) {
  const limit = 2 * 1024 * 1024;
  if (!response.ok) {
    if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0') failure('rate');
    if (response.status === 401) failure('session');
    if (response.status === 409) failure('empty');
    failure('access');
  }
  if (!response.body || Number(response.headers.get('content-length')) > limit) failure('size');
  const stream = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0, text = '';
  try {
    while (true) {
      const { value, done } = await stream.read();
      if (signal.aborted) abort();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) failure('size');
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    await stream.cancel().catch(() => {});
  }
}

export function openGitHubRepository(getScope, fetcher = globalThis.fetch) {
  const scope = { ...getScope() };
  const { slug, repoId, organizationId, role, token } = scope;
  if (
    !repoId || !organizationId || role !== 'contributor' ||
    !/^[\w.-]+\/[\w.-]+$/.test(slug) || slug.split('/').some((s) => /^\.+$/.test(s))
  ) failure('access');
  if (!token) failure('session');
  const root = 'https://api.github.com/repos/' + slug;
  const stop = new AbortController();
  function check() {
    const now = getScope();
    if (stop.signal.aborted || !now || Object.keys(scope).some((key) => now[key] !== scope[key])) abort();
  }
  async function read(route, signal, paginated = false) {
    check();
    const timeout = AbortSignal.timeout(15000);
    const combined = AbortSignal.any([stop.signal, timeout, ...(signal ? [signal] : [])]);
    if (combined.aborted) abort();
    const url = root + (route ? '/' + route : '');
    const response = await fetcher(url, {
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: combined,
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token },
    });
    check();
    if (response.url && response.url !== url) failure('identity');
    const data = await boundedJson(response, combined);
    check();
    // Never forward credentials to a URL supplied in a Link header.
    if (paginated) return { data, more: /\brel="next"/.test(response.headers.get('link') || '') };
    return data;
  }
  function parse(row, expected) {
    const sha = row?.sha, tree = row?.commit?.tree?.sha;
    if (
      !SHA.test(sha) || !SHA.test(tree) || (expected && sha !== expected) ||
      row.url?.toLowerCase() !== (root + '/commits/' + sha).toLowerCase()
    ) failure('identity');
    return {
      sha,
      tree,
      title: String(row.commit.message || '').split('\n')[0].slice(0, 160),
      date: String(row.commit.committer?.date || '').slice(0, 10),
    };
  }
  async function pageOf(resource, page, signal, sha) {
    if (!Number.isSafeInteger(page) || page < 1) failure('page');
    const query = (sha ? 'sha=' + sha + '&' : '') + 'per_page=' + PAGE + '&page=' + page;
    const { data, more } = await read(resource + '?' + query, signal, true);
    if (!Array.isArray(data) || data.length > PAGE) failure('identity');
    const rows = data.map((row, index) => {
      if (sha) return parse(row, page === 1 && index === 0 ? sha : null);
      if (typeof row?.name !== 'string' || !row.name || !SHA.test(row.commit?.sha)) failure('identity');
      return { name: row.name, sha: row.commit.sha };
    });
    if (sha && page === 1 && !rows.length) failure('identity');
    if (new Set(rows.map((r) => sha ? r.sha : r.name)).size !== rows.length) failure('identity');
    return { rows, next: more && rows.length ? page + 1 : null };
  }
  return {
    close: () => stop.abort(),
    async head(signal) {
      const info = await read('', signal);
      const branch = info?.default_branch;
      if (info?.full_name?.toLowerCase() !== slug.toLowerCase()) failure('identity');
      if (!branch || typeof branch !== 'string' || /^\.+$/.test(branch)) failure('empty');
      const ref = await read('branches/' + encodeURIComponent(branch), signal);
      if (ref?.name !== branch) failure('identity');
      return { ...parse(ref.commit), branch };
    },
    async history(sha, page, signal) {
      if (!SHA.test(sha)) failure('identity');
      return await pageOf('commits', page, signal, sha);
    },
    async refs(kind, page, signal) {
      if (kind !== 'tags' && kind !== 'branches') failure('identity');
      return await pageOf(kind, page, signal);
    },
    evidence(record, signal) {
      return createGitEvidenceReader({
        commitSha: record.sha,
        treeSha: record.tree,
        signal,
        read: (route) => {
          if (!/^git\/(commits|trees|blobs)\/[a-f0-9]{40}(\?recursive=1)?$/.test(route)) failure('identity');
          return read(route, signal);
        },
      });
    },
  };
}

const problems = {
  session: 'Sign in with GitHub to read this repository.',
  access: 'GitHub cannot provide this repository with the current access.',
  rate: 'GitHub rate limit reached. Try again later.',
  empty: 'No default branch commit is available.',
  size: 'This GitHub response exceeds the browser read limit.',
  identity: 'GitHub returned a different or incomplete revision.',
};

export function mountGitRepository({ root, store, getScope }) {
  const estate = root.querySelector('#btn-estate');
  const app = estate?.closest('.workspace-app');
  if (!app) return;
  const el = (tag, text = '', name = '') => {
    const node = root.ownerDocument.createElement(tag);
    node.textContent = text;
    node.className = name;
    return node;
  };
  function button(text, action, name) {
    const node = el('button', text, name);
    node.type = 'button';
    node.onclick = action;
    return node;
  }
  const dialog = el('dialog', '', 'git-browser');
  dialog.setAttribute('aria-label', 'GitHub repository');
  const title = el('strong');
  const toolbar = el('div', '', 'git-tools');
  const published = el('div', '', 'git-published');
  const controls = el('div', '', 'git-tools');
  const content = el('section');
  content.setAttribute('aria-live', 'polite');
  const trigger = button('', () => {
    sync();
    if (!scope) return;
    dialog.showModal();
    showPublished();
    if (head) history(head.sha, head.branch);
  }, 'crumb-btn mono git-trigger');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.hidden = true;
  toolbar.append(title, button('Refresh', refresh), button('Close', () => dialog.close()));
  dialog.append(toolbar, published, controls, content);
  app.append(dialog);
  estate.after(trigger);
  // Do not let workspace shortcuts change the selected pane underneath the dialog.
  dialog.onkeydown = (event) => event.stopPropagation();
  dialog.onclose = () => {
    if (!dialog.open) {
      cancelPage();
      if (head) content.replaceChildren();
    }
  };

  let scope, repo, head, page, request, expires, checked = 0;
  const selection = () => store.scaleMode === 'repo' ? getScope(store.repoKey) : null;
  const same = (next) =>
    next === scope || (next && scope && Object.keys(scope).every((k) => scope[k] === next[k]));
  function cancelPage() {
    page?.abort();
    page = null;
  }
  function clear() {
    clearTimeout(expires);
    cancelPage();
    request?.abort();
    repo?.close();
    request = repo = head = null;
    title.textContent = '';
    trigger.title = '';
    controls.replaceChildren();
    content.replaceChildren();
    published.replaceChildren();
  }
  function sync() {
    const next = selection();
    if (same(next)) {
      if (scope && dialog.open) showPublished();
      return;
    }
    dialog.close();
    clear();
    scope = next;
    trigger.hidden = !scope;
    trigger.textContent = '';
    estate.classList.toggle('git-bound', !!scope);
    if (scope) refresh();
  }
  function showPublished() {
    const model = !store.loading && store.model?.repoKey === store.repoKey ? store.model : null;
    const sha = model?.raw?.mesh?.revision?.sha;
    const selected = store.getPaneSourceBasis?.(store.activePaneId)?.revision;
    published.replaceChildren(el('div', 'Published architecture · ' + (SHA.test(sha) ? sha : 'unavailable')));
    if (SHA.test(selected) && selected !== sha) {
      published.append(el('div', 'Selected revision · ' + selected));
    }
    if (head) {
      published.prepend(el('div', 'GitHub · ' + head.branch + ' · ' + head.sha));
      for (const rev of new Set([selected, sha])) {
        if (SHA.test(rev) && rev !== head.sha) {
          published.append(button('Inspect ' + rev.slice(0, 8), () => history(rev, rev.slice(0, 8))));
        }
      }
    }
  }
  function problem(error) {
    if (['session', 'access'].includes(error?.message)) {
      repo?.close();
      head = null;
      trigger.textContent = 'GitHub unavailable';
      trigger.title = '';
      controls.replaceChildren();
      showPublished();
    }
    const reason = problems[error?.message] || 'GitHub is unavailable. Retry the read.';
    content.replaceChildren(el('p', reason));
    if (['session', 'access'].includes(error?.message) && store.canAuthorizeSource?.()) {
      content.append(button('Authorize GitHub', () => store.requestSourceAuthorization()));
    }
  }
  async function refresh() {
    if (!same(selection())) return sync();
    clear();
    if (!scope) return;
    if (scope.token && scope.until) expires = setTimeout(sync, Math.max(1, scope.until - Date.now() + 1));
    title.textContent = scope.slug;
    trigger.textContent = 'GitHub …';
    showPublished();
    const job = request = new AbortController();
    checked = Date.now();
    try {
      repo = openGitHubRepository(selection);
      const result = await repo.head(job.signal);
      if (job.signal.aborted || !same(selection())) return;
      head = result;
      trigger.textContent = 'GitHub · ' + head.sha.slice(0, 8);
      trigger.title = scope.slug + ' · ' + head.branch + ' · ' + head.sha + ' · checked ' +
        new Date().toLocaleTimeString();
      showPublished();
      const form = el('form');
      const input = el('input');
      input.placeholder = 'Full commit SHA';
      input.setAttribute('aria-label', input.placeholder);
      input.required = true;
      input.pattern = '[a-fA-F0-9]{40}';
      form.onsubmit = (e) => {
        e.preventDefault();
        const sha = input.value.toLowerCase();
        history(sha, sha.slice(0, 8));
      };
      form.append(input, el('button', 'Go'));
      controls.append(
        button('Commits', () => history(head.sha, head.branch)),
        button('Branches', () => refs('branches')),
        button('Tags', () => refs('tags')),
        button('.decapod', () => files(head, () => history(head.sha, head.branch))),
        form,
      );
      if (dialog.open) history(head.sha, head.branch);
    } catch (error) {
      if (job.signal.aborted || !same(selection())) return;
      trigger.textContent = 'GitHub unavailable';
      problem(error);
    }
  }
  async function display(load, render) {
    cancelPage();
    const job = page = new AbortController();
    content.replaceChildren(el('p', 'Reading GitHub…'));
    try {
      const result = await load(job.signal);
      if (job.signal.aborted || !same(selection())) return;
      content.replaceChildren();
      content.scrollTop = 0;
      render(result);
    } catch (error) {
      if (!job.signal.aborted && same(selection())) problem(error);
    }
  }
  function pageLinks(index, next, navigate) {
    const nav = el('div', '', 'git-tools');
    if (index > 1) nav.append(button('Previous', () => navigate(index - 1)));
    nav.append(el('span', 'Page ' + index));
    if (next) nav.append(button('Next', () => navigate(next)));
    content.append(nav);
  }
  function refs(kind, index = 1) {
    display((signal) => repo.refs(kind, index, signal), ({ rows, next }) => {
      for (const r of rows) {
        content.append(button(r.name + ' · ' + r.sha.slice(0, 8), () => history(r.sha, r.name), 'git-row'));
      }
      if (!rows.length) content.append(el('p', 'No more ' + kind));
      pageLinks(index, next, (n) => refs(kind, n));
    });
  }
  function history(sha, name, index = 1) {
    display((signal) => repo.history(sha, index, signal), ({ rows, next }) => {
      content.append(
        el('p', name + ' · ' + sha.slice(0, 8) + ' · Select a commit to inspect tracked .decapod files.'),
      );
      for (const r of rows) {
        const row = button('', () => files(r, () => history(sha, name, index)), 'git-row');
        row.append(el('code', r.sha.slice(0, 8)), el('span', r.title), el('time', r.date));
        row.title = r.sha;
        content.append(row);
      }
      if (!rows.length) content.append(el('p', 'No more commits'));
      pageLinks(index, next, (n) => history(sha, name, n));
    });
  }
  function files(record, back) {
    display(async (signal) => {
      const reader = repo.evidence(record, signal);
      return { reader, inventory: await reader.list() };
    }, ({ reader, inventory }) => {
      const job = page;
      let read = 0;
      async function show(offset, result) {
        const current = ++read;
        try {
          result ??= await reader.list({ offset });
          if (current !== read || job.signal.aborted || !same(selection())) return;
          content.replaceChildren(
            button('Back to commits', back),
            el('p', 'Tracked .decapod · ' + record.sha),
            el('p', 'Git files only. Database evidence stays attached to its published revision.'),
          );
          content.append(el('p', result.status + (result.reason ? ' · ' + result.reason : '')));
          for (const item of result.entries) {
            const row = el('details');
            row.append(el('summary', item.path));
            row.ontoggle = async () => {
              if (!row.open || row.childElementCount > 1 || job.signal.aborted) return;
              const detail = el('div', 'Reading…');
              row.append(detail);
              try {
                const fact = await reader.inspect(item.path);
                if (job.signal.aborted || !same(selection())) return;
                detail.replaceChildren(
                  el('code', item.sha),
                  el('div', fact.status + (fact.reason ? ' · ' + fact.reason : '')),
                );
                for (const pair of fact.facts) detail.append(el('div', pair.label + ' · ' + pair.value));
              } catch {
                detail.textContent = 'Read unavailable';
              }
            };
            content.append(row);
          }
          pageLinks(
            offset / PAGE + 1,
            result.nextOffset == null ? null : result.nextOffset / PAGE + 1,
            (n) => show((n - 1) * PAGE),
          );
        } catch (error) {
          if (!job.signal.aborted && same(selection())) problem(error);
        }
      }
      show(0, inventory);
    });
  }
  function focus() {
    if (!same(selection())) sync();
    else if (scope && !dialog.open && Date.now() - checked >= 60000) refresh();
  }
  const unsubscribe = store.subscribe(sync);
  globalThis.addEventListener('focus', focus);
  sync();
  return {
    sync,
    dispose() {
      unsubscribe();
      globalThis.removeEventListener('focus', focus);
      dialog.close();
      clear();
      dialog.remove();
      trigger.remove();
      estate.classList.remove('git-bound');
    },
  };
}
