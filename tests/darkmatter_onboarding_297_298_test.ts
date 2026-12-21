// Regression test suite for DecapodLabs/decapodlabs.github.io#297 and #298:
// - #297: Signed-out "Start with a single repository" transitions directly to
//   #dm-preview-access-popover (not #dm-preview-demo-popover), initiates zero
//   automatic OAuth/authorize redirects, offers explicit return to demo via
//   #dm-preview-access-return-demo-btn, works with keyboard Enter/Escape, and
//   degrades safely with data-fallback-open="true" when the Popover API is
//   unavailable (never throwing SyntaxError on :popover-open).
// - #298: Investigation evidence verification checks displayed claims (not the
//   schema string alone), rejects same-schema wrong values and absent fields,
//   labels offline/network failures honestly as static fallback and retries on
//   reopen, and darkmatter/index.html omits the unverified #L13-L17 line range.

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('darkmatter_onboarding_297_298_failed: ' + msg);
};

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polygon',
  'polyline',
  'source',
  'track',
  'wbr',
]);

interface ListenerEntry {
  listener: (ev: DomEvent) => unknown;
  capture: boolean;
  once: boolean;
}

interface DomEvent {
  type: string;
  target: DomNode | null;
  currentTarget: DomNode | null;
  key?: string;
  newState?: 'open' | 'closed';
  oldState?: 'open' | 'closed';
  defaultPrevented: boolean;
  propagationStopped: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
}

function makeEvent(
  type: string,
  init: Partial<Pick<DomEvent, 'target' | 'key' | 'newState' | 'oldState'>> = {},
): DomEvent {
  return {
    type,
    target: init.target ?? null,
    currentTarget: null,
    key: init.key,
    newState: init.newState,
    oldState: init.oldState,
    defaultPrevented: false,
    propagationStopped: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {
      this.propagationStopped = true;
    },
  };
}

function toKebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
}

class DomNode {
  tagName: string;
  id = '';
  hidden = false;
  disabled = false;
  value = '';
  href = '';
  src = '';
  title = '';
  referrerPolicy = '';
  allow = '';
  allowFullscreen = false;
  textContent = '';
  style: Record<string, string> = {};
  attributes: Record<string, string> = {};
  dataset: Record<string, string>;
  classes = new Set<string>();
  parentNode: DomNode | null = null;
  children: DomNode[] = [];
  onclick: ((ev: DomEvent) => unknown) | null = null;
  onchange: ((ev: DomEvent) => unknown) | null = null;
  oninput: ((ev: DomEvent) => unknown) | null = null;
  _popoverOpen = false;
  _listeners = new Map<string, ListenerEntry[]>();
  _doc: DomDocument;
  popover?: string;
  showPopover?: () => void;
  hidePopover?: () => void;

  classList: {
    add: (...cls: string[]) => void;
    remove: (...cls: string[]) => void;
    toggle: (cls: string, force?: boolean) => boolean;
    contains: (cls: string) => boolean;
  };

  constructor(tagName: string, doc: DomDocument) {
    this.tagName = tagName.toLowerCase();
    this._doc = doc;
    this.dataset = new Proxy<Record<string, string>>({}, {
      get: (_target, prop) => {
        if (typeof prop !== 'string') return undefined;
        const attr = 'data-' + toKebabCase(prop);
        return Object.prototype.hasOwnProperty.call(this.attributes, attr)
          ? this.attributes[attr]
          : undefined;
      },
      set: (_target, prop, value) => {
        if (typeof prop !== 'string') return false;
        this.attributes['data-' + toKebabCase(prop)] = String(value);
        return true;
      },
      deleteProperty: (_target, prop) => {
        if (typeof prop !== 'string') return false;
        delete this.attributes['data-' + toKebabCase(prop)];
        return true;
      },
      has: (_target, prop) => {
        if (typeof prop !== 'string') return false;
        return Object.prototype.hasOwnProperty.call(this.attributes, 'data-' + toKebabCase(prop));
      },
    });
    this.classList = {
      add: (...cls: string[]) => {
        for (const c of cls) if (c) this.classes.add(c);
      },
      remove: (...cls: string[]) => {
        for (const c of cls) this.classes.delete(c);
      },
      toggle: (cls: string, force?: boolean) => {
        const next = force === undefined ? !this.classes.has(cls) : Boolean(force);
        if (next) this.classes.add(cls);
        else this.classes.delete(cls);
        return next;
      },
      contains: (cls: string) => this.classes.has(cls),
    };
  }

  get content(): string {
    return this.attributes.content ?? '';
  }

  setAttribute(name: string, val: string) {
    const key = name.toLowerCase();
    this.attributes[key] = String(val);
    if (key === 'id') this.id = String(val);
    if (key === 'hidden') this.hidden = true;
    if (key === 'disabled') this.disabled = true;
    if (key === 'class') {
      this.classes = new Set(String(val).split(/\s+/).filter(Boolean));
    }
  }

  removeAttribute(name: string) {
    const key = name.toLowerCase();
    delete this.attributes[key];
    if (key === 'hidden') this.hidden = false;
    if (key === 'disabled') this.disabled = false;
  }

  getAttribute(name: string): string | null {
    const key = name.toLowerCase();
    if (key === 'hidden') return this.hidden ? '' : null;
    if (key === 'disabled') return this.disabled ? '' : null;
    return Object.prototype.hasOwnProperty.call(this.attributes, key) ? this.attributes[key] : null;
  }

  hasAttribute(name: string): boolean {
    return this.getAttribute(name) !== null;
  }

  appendChild(child: DomNode): DomNode {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  replaceChildren(...nodes: DomNode[]) {
    for (const c of this.children) c.parentNode = null;
    this.children = [];
    for (const n of nodes) this.appendChild(n);
  }

  contains(other: DomNode | null): boolean {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  focus() {
    this._doc.activeElement = this;
  }

  blur() {
    if (this._doc.activeElement === this) this._doc.activeElement = this._doc.body;
  }

  addEventListener(
    type: string,
    listener: (ev: DomEvent) => unknown,
    options?: boolean | { capture?: boolean; once?: boolean },
  ) {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const once = typeof options === 'object' && options !== null ? Boolean(options.once) : false;
    const list = this._listeners.get(type) ?? [];
    list.push({ listener, capture, once });
    this._listeners.set(type, list);
  }

  removeEventListener(
    type: string,
    listener: (ev: DomEvent) => unknown,
    options?: boolean | { capture?: boolean },
  ) {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = this._listeners.get(type);
    if (!list) return;
    this._listeners.set(
      type,
      list.filter((entry) => !(entry.listener === listener && entry.capture === capture)),
    );
  }

  dispatchEvent(ev: DomEvent): boolean {
    if (!ev.target) ev.target = this;
    const list = (this._listeners.get(ev.type) ?? []).slice();
    for (const entry of list) {
      if (entry.once) {
        this.removeEventListener(ev.type, entry.listener, entry.capture);
      }
      ev.currentTarget = this;
      entry.listener(ev);
    }
    return !ev.defaultPrevented;
  }

  matches(selectorList: string): boolean {
    if (selectorList.includes(':popover-open') && !this._doc.popoverSupported) {
      throw new SyntaxError("Failed to execute 'matches' on 'Element': ':popover-open' is not a valid selector.");
    }
    const selectors = selectorList.split(',').map((s) => s.trim()).filter(Boolean);
    for (const sel of selectors) {
      if (this._matchesChain(sel)) return true;
    }
    return false;
  }

  _matchesChain(selector: string): boolean {
    const parts = selector.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return false;
    if (!this._matchesCompound(parts[parts.length - 1])) return false;
    let cur = this.parentNode;
    for (let i = parts.length - 2; i >= 0; i--) {
      let matched = false;
      while (cur) {
        if (cur._matchesCompound(parts[i])) {
          matched = true;
          cur = cur.parentNode;
          break;
        }
        cur = cur.parentNode;
      }
      if (!matched) return false;
    }
    return true;
  }

  _matchesCompound(selector: string): boolean {
    let rest = selector.trim();
    if (!rest) return false;

    if (rest.includes(':popover-open')) {
      if (!this._popoverOpen) return false;
      rest = rest.replace(/:popover-open/g, '');
      if (!rest) return true;
    }

    const attrMatches = [...rest.matchAll(/\[([^\]=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g)];
    for (const m of attrMatches) {
      const attrName = m[1].trim();
      const expected = m[2] ?? m[3] ?? m[4];
      const actual = this.getAttribute(attrName);
      if (actual === null) return false;
      if (expected !== undefined && actual !== expected) return false;
    }
    rest = rest.replace(/\[[^\]]+\]/g, '');

    const idMatches = [...rest.matchAll(/#([A-Za-z0-9_-]+)/g)];
    for (const m of idMatches) {
      if (this.id !== m[1]) return false;
    }
    rest = rest.replace(/#[A-Za-z0-9_-]+/g, '');

    const classMatches = [...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)];
    for (const m of classMatches) {
      if (!this.classes.has(m[1])) return false;
    }
    rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');

    if (rest && rest !== '*') {
      if (this.tagName !== rest.toLowerCase()) return false;
    }
    return true;
  }

  closest(selectorList: string): DomNode | null {
    let cur: DomNode | null = this;
    while (cur) {
      if (cur.matches(selectorList)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  querySelector(selectorList: string): DomNode | null {
    for (const child of this.children) {
      if (child.matches(selectorList)) return child;
      const found = child.querySelector(selectorList);
      if (found) return found;
    }
    return null;
  }

  querySelectorAll(selectorList: string): DomNode[] {
    const out: DomNode[] = [];
    for (const child of this.children) {
      if (child.matches(selectorList)) out.push(child);
      out.push(...child.querySelectorAll(selectorList));
    }
    return out;
  }

  click() {
    if (this.disabled) return;
    const ev = makeEvent('click', { target: this });
    this._doc._dispatchWithPropagation(this, ev, () => {
      if (typeof this.onclick === 'function') {
        ev.currentTarget = this;
        this.onclick(ev);
      }
    });
    if (!ev.defaultPrevented && this._doc.popoverSupported) {
      const targetId = this.getAttribute('popovertarget');
      if (targetId) {
        const targetEl = this._doc.getElementById(targetId);
        if (targetEl && targetEl.hasAttribute('popover')) {
          const action = (this.getAttribute('popovertargetaction') || 'toggle').toLowerCase();
          if (action === 'hide') {
            targetEl.hidePopover?.();
          } else if (action === 'show') {
            targetEl.showPopover?.();
          } else if (targetEl._popoverOpen) {
            targetEl.hidePopover?.();
          } else {
            targetEl.showPopover?.();
          }
        }
      }
    }
  }
}

class DomDocument {
  popoverSupported: boolean;
  visibilityState = 'visible';
  activeElement: DomNode | null = null;
  documentElement: DomNode;
  body: DomNode;
  defaultView: DomWindow | null = null;
  _elementsById = new Map<string, DomNode>();
  _allElements: DomNode[] = [];
  _listeners = new Map<string, ListenerEntry[]>();

  constructor(popoverSupported: boolean) {
    this.popoverSupported = popoverSupported;
    this.documentElement = new DomNode('html', this);
    this.body = new DomNode('body', this);
    this.documentElement.appendChild(this.body);
  }

  _register(el: DomNode) {
    this._allElements.push(el);
    if (el.id) this._elementsById.set(el.id, el);
    if (this.popoverSupported && el.hasAttribute('popover')) {
      this._attachNativePopover(el);
    }
  }

  _attachNativePopover(el: DomNode) {
    el.popover = el.getAttribute('popover') || 'auto';
    el.showPopover = () => {
      if (el._popoverOpen) return;
      for (const other of this._allElements) {
        if (other !== el && other._popoverOpen && other.hasAttribute('popover')) {
          other.hidePopover?.();
        }
      }
      el._popoverOpen = true;
      el.dispatchEvent(makeEvent('toggle', { target: el, oldState: 'closed', newState: 'open' }));
    };
    el.hidePopover = () => {
      if (!el._popoverOpen) return;
      el._popoverOpen = false;
      el.dispatchEvent(makeEvent('toggle', { target: el, oldState: 'open', newState: 'closed' }));
    };
  }

  getElementById(id: string): DomNode | null {
    return this._elementsById.get(id) ?? null;
  }

  querySelector(selector: string): DomNode | null {
    for (const el of this._allElements) {
      if (el.matches(selector)) return el;
    }
    return null;
  }

  querySelectorAll(selector: string): DomNode[] {
    return this._allElements.filter((el) => el.matches(selector));
  }

  createElement(tag: string): DomNode {
    return new DomNode(tag, this);
  }

  createTextNode(text: string): { textContent: string } {
    return { textContent: String(text) };
  }

  addEventListener(
    type: string,
    listener: (ev: DomEvent) => unknown,
    options?: boolean | { capture?: boolean; once?: boolean },
  ) {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const once = typeof options === 'object' && options !== null ? Boolean(options.once) : false;
    const list = this._listeners.get(type) ?? [];
    list.push({ listener, capture, once });
    this._listeners.set(type, list);
  }

  removeEventListener(
    type: string,
    listener: (ev: DomEvent) => unknown,
    options?: boolean | { capture?: boolean },
  ) {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = this._listeners.get(type);
    if (!list) return;
    this._listeners.set(
      type,
      list.filter((entry) => !(entry.listener === listener && entry.capture === capture)),
    );
  }

  _runDocListeners(ev: DomEvent, capture: boolean) {
    const list = (this._listeners.get(ev.type) ?? []).slice();
    for (const entry of list) {
      if (entry.capture !== capture) continue;
      if (entry.once) this.removeEventListener(ev.type, entry.listener, entry.capture);
      entry.listener(ev);
    }
  }

  _dispatchWithPropagation(target: DomNode, ev: DomEvent, onTarget?: () => void) {
    const ancestors: DomNode[] = [];
    let cur = target.parentNode;
    while (cur) {
      ancestors.unshift(cur);
      cur = cur.parentNode;
    }

    // Capture phase: document -> ancestors
    this._runDocListeners(ev, true);
    for (const anc of ancestors) {
      if (ev.propagationStopped) return;
      for (const entry of (anc._listeners.get(ev.type) ?? []).slice()) {
        if (!entry.capture) continue;
        if (entry.once) anc.removeEventListener(ev.type, entry.listener, true);
        ev.currentTarget = anc;
        entry.listener(ev);
      }
    }
    if (ev.propagationStopped) return;

    // Target phase
    if (onTarget) onTarget();
    for (const entry of (target._listeners.get(ev.type) ?? []).slice()) {
      if (entry.once) target.removeEventListener(ev.type, entry.listener, entry.capture);
      ev.currentTarget = target;
      entry.listener(ev);
    }

    // Bubble phase: ancestors -> document
    for (let i = ancestors.length - 1; i >= 0; i--) {
      if (ev.propagationStopped) return;
      const anc = ancestors[i];
      for (const entry of (anc._listeners.get(ev.type) ?? []).slice()) {
        if (entry.capture) continue;
        if (entry.once) anc.removeEventListener(ev.type, entry.listener, false);
        ev.currentTarget = anc;
        entry.listener(ev);
      }
    }
    if (!ev.propagationStopped) {
      this._runDocListeners(ev, false);
    }
  }
}

interface DomWindow {
  addEventListener: (type: string, listener: (ev: unknown) => unknown, options?: unknown) => void;
  removeEventListener: (type: string, listener: (ev: unknown) => unknown, options?: unknown) => void;
  matchMedia: (q: string) => { matches: boolean; addEventListener: () => void; removeEventListener: () => void };
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseHtmlToDocument(html: string, popoverSupported: boolean): DomDocument {
  const doc = new DomDocument(popoverSupported);
  const stack: DomNode[] = [doc.documentElement];
  const tokenRx = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)((?:\s+[^<>]*?)?)(\/?)>|([^<]+)/g;

  for (const match of html.matchAll(tokenRx)) {
    const [, closeTag, openTag, rawAttrs, selfClose, textChunk] = match;
    if (closeTag) {
      const lower = closeTag.toLowerCase();
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tagName === lower) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    if (openTag) {
      const lower = openTag.toLowerCase();
      if (lower === 'html') continue;
      const el = lower === 'body' ? doc.body : new DomNode(lower, doc);
      if (rawAttrs) {
        const attrRx = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
        for (const am of rawAttrs.matchAll(attrRx)) {
          const name = am[1];
          const val = am[2] ?? am[3] ?? am[4] ?? '';
          el.setAttribute(name, decodeBasicEntities(val));
        }
      }
      if (lower !== 'body') {
        stack[stack.length - 1].appendChild(el);
      }
      doc._register(el);
      if (!selfClose && !VOID_TAGS.has(lower)) {
        stack.push(el);
      }
      continue;
    }
    if (textChunk) {
      const top = stack[stack.length - 1];
      if (top && top !== doc.documentElement) {
        top.textContent += decodeBasicEntities(textChunk);
      }
    }
  }
  return doc;
}

function isPopoverCurrentlyOpen(el: DomNode, popoverSupported: boolean): boolean {
  if (popoverSupported) {
    return el._popoverOpen === true && el.matches(':popover-open') === true;
  }
  return el.getAttribute('data-fallback-open') === 'true';
}

async function flushMicrotasks(ticks = 10): Promise<void> {
  for (let i = 0; i < ticks; i++) {
    await Promise.resolve();
  }
}

interface HarnessOptions {
  popoverSupported?: boolean;
  evidenceResponder?: (url: string, init?: RequestInit) => Promise<Response> | Response;
}

const [DARKMATTER_HTML, CLOUD_FLOW_JS, ADMIN_JS, LIVE_EVIDENCE_RAW] = await Promise.all([
  Deno.readTextFile('darkmatter/index.html'),
  Deno.readTextFile('cloud-flow.js'),
  Deno.readTextFile('admin/admin.js'),
  Deno.readTextFile('assets/decapod-two-agents-studio-v2-evidence.json'),
]);
const LIVE_EVIDENCE = JSON.parse(LIVE_EVIDENCE_RAW);

function loadAdminBundle() {
  const sandbox: Record<string, unknown> = {
    crypto,
    URL,
    URLSearchParams,
    AbortController,
    TextEncoder,
    Date,
    Promise,
    Set,
    Map,
    Error,
    SyntaxError,
    TypeError,
    Event,
    CustomEvent,
    setTimeout,
    clearTimeout,
  };
  new Function('globalThis', 'window', 'self', CLOUD_FLOW_JS)(sandbox, sandbox, sandbox);
  new Function('globalThis', 'window', 'self', ADMIN_JS)(sandbox, sandbox, sandbox);
  return {
    // deno-lint-ignore no-explicit-any
    flow: sandbox.DecapodCloudFlow as any,
    // deno-lint-ignore no-explicit-any
    adminApp: sandbox.DecapodAdminApp as any,
  };
}

async function bootSignedOutPreview(options: HarnessOptions = {}) {
  const popoverSupported = options.popoverSupported ?? true;
  const doc = parseHtmlToDocument(DARKMATTER_HTML, popoverSupported);
  const winListeners = new Map<string, Array<(ev: unknown) => unknown>>();
  const win: DomWindow = {
    addEventListener(type, listener) {
      const list = winListeners.get(type) ?? [];
      list.push(listener);
      winListeners.set(type, list);
    },
    removeEventListener(type, listener) {
      const list = winListeners.get(type);
      if (!list) return;
      winListeners.set(type, list.filter((fn) => fn !== listener));
    },
    matchMedia() {
      return { matches: false, addEventListener() {}, removeEventListener() {} };
    },
  };
  doc.defaultView = win;

  const store = new Map<string, string>();
  const sessionStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };

  const navigations: string[] = [];
  const fetches: Array<{ url: string; init?: RequestInit }> = [];
  const locationUrl = new URL('https://decapodlabs.ai/darkmatter/');
  const locationObj = {
    get href() {
      return locationUrl.href;
    },
    get origin() {
      return locationUrl.origin;
    },
    get pathname() {
      return locationUrl.pathname;
    },
    get search() {
      return locationUrl.search;
    },
    get hash() {
      return locationUrl.hash;
    },
    assign(url: string) {
      navigations.push(String(url));
    },
    replace(url: string) {
      navigations.push(String(url));
    },
  };

  const fetchSpy = async (input: string | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input.toString();
    fetches.push({ url, init });
    if (options.evidenceResponder && url.includes('decapod-two-agents-studio-v2-evidence.json')) {
      return await options.evidenceResponder(url, init);
    }
    return new Response(JSON.stringify({ error: 'unexpected_fetch', url }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    });
  };

  let nextTimerId = 1;
  const scheduledTimers = new Map<number, () => void>();
  const setTimeoutStub = (fn: () => void) => {
    const id = nextTimerId++;
    scheduledTimers.set(id, fn);
    return id;
  };
  const clearTimeoutStub = (id: number) => {
    scheduledTimers.delete(id);
  };

  const { flow, adminApp } = loadAdminBundle();
  const controller = adminApp.createAdminController({
    flow,
    document: doc,
    window: win,
    location: locationObj,
    history: { replaceState() {}, pushState() {} },
    sessionStorage,
    broadcastChannel: null,
    fetch: fetchSpy,
    navigateFn(url: string) {
      navigations.push(String(url));
    },
    setTimeoutFn: setTimeoutStub,
    clearTimeoutFn: clearTimeoutStub,
    darkmatterPollIntervalMs: 0,
  });

  await controller.init();
  await flushMicrotasks();

  function pressEnter(el: DomNode) {
    el.focus();
    const ev = makeEvent('keydown', { target: el, key: 'Enter' });
    doc._dispatchWithPropagation(el, ev);
    if (!ev.defaultPrevented && el.tagName === 'button') {
      el.click();
    }
  }

  function pressEscape(target?: DomNode) {
    const active = target ?? doc.activeElement ?? doc.body;
    const ev = makeEvent('keydown', { target: active, key: 'Escape' });
    doc._dispatchWithPropagation(active, ev);
    if (!ev.defaultPrevented && popoverSupported) {
      for (const el of doc._allElements) {
        if (el._popoverOpen && el.hasAttribute('popover')) {
          el.hidePopover?.();
        }
      }
    }
  }

  function assertZeroOAuthCalls(context: string) {
    const authNavs = navigations.filter((u) => /authorize|oauth|github\.com\/login|\/auth\b/i.test(u));
    assert(navigations.length === 0 && authNavs.length === 0, `${context}: unexpected navigation/OAuth redirect: ${navigations.join(', ')}`);
    const authFetches = fetches.filter((f) => /authorize|oauth|\/auth\b|runtime-config|account-register/i.test(f.url));
    assert(authFetches.length === 0, `${context}: unexpected OAuth/auth network call: ${authFetches.map((f) => f.url).join(', ')}`);
  }

  return {
    doc,
    controller,
    adminApp,
    fetches,
    navigations,
    popoverSupported,
    pressEnter,
    pressEscape,
    assertZeroOAuthCalls,
  };
}

function isStatusClaimingVerified(text: string): boolean {
  const trimmed = text.trim();
  if (/^verified\b/i.test(trimmed)) return true;
  if (/\bverified\s+against\b/i.test(trimmed)) return true;
  return false;
}

function isValidatorAccepted(result: unknown): boolean {
  if (typeof result === 'boolean') return result;
  if (result && typeof result === 'object' && 'valid' in result) {
    return Boolean((result as { valid?: unknown }).valid);
  }
  if (result && typeof result === 'object' && 'ok' in result) {
    return Boolean((result as { ok?: unknown }).ok);
  }
  return Boolean(result);
}

Deno.test('#297: Signed-out Start with a single repository opens #dm-preview-access-popover directly without OAuth redirect, supports explicit return to demo and Enter/Escape', async () => {
  const env = await bootSignedOutPreview({
    popoverSupported: true,
    evidenceResponder: () =>
      new Response(JSON.stringify(LIVE_EVIDENCE), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  });

  try {
    const state = env.controller.getState();
    assert(state.authenticated === false && state.bootState === 'unauthenticated_preview', 'signed-out preview boots into unauthenticated_preview');
    env.assertZeroOAuthCalls('signed-out preview boot');

    const investigationTrigger = env.doc.getElementById('dm-preview-investigation-trigger');
    const investigationPopover = env.doc.getElementById('dm-preview-investigation-popover');
    const investigationOwnBtn = env.doc.getElementById('dm-preview-investigation-own-btn');
    const demoPopover = env.doc.getElementById('dm-preview-demo-popover');
    const accessPopover = env.doc.getElementById('dm-preview-access-popover');

    assert(investigationTrigger && investigationPopover && investigationOwnBtn, 'investigation controls must exist in darkmatter/index.html');
    assert(demoPopover && accessPopover, 'both #dm-preview-demo-popover and #dm-preview-access-popover must exist in darkmatter/index.html');

    // Open investigation popover, then activate "Start with a single repository".
    investigationTrigger!.click();
    await flushMicrotasks();
    assert(isPopoverCurrentlyOpen(investigationPopover!, true), 'investigation popover opens when triggered');

    investigationOwnBtn!.click();
    await flushMicrotasks();

    assert(!isPopoverCurrentlyOpen(investigationPopover!, true), 'investigation popover closes on Start with a single repository');
    assert(isPopoverCurrentlyOpen(accessPopover!, true), '#dm-preview-access-popover must open directly (not #dm-preview-demo-popover)');
    assert(!isPopoverCurrentlyOpen(demoPopover!, true), '#dm-preview-demo-popover must NOT open when activating #dm-preview-investigation-own-btn');
    env.assertZeroOAuthCalls('activating #dm-preview-investigation-own-btn');

    // Explicit return-to-demo control closes access popover and returns focus to demo trigger / estate.
    const returnDemoBtn = env.doc.getElementById('dm-preview-access-return-demo-btn');
    const demoTrigger = env.doc.getElementById('dm-preview-demo-trigger');
    assert(returnDemoBtn, 'explicit #dm-preview-access-return-demo-btn must exist in darkmatter/index.html');
    returnDemoBtn!.click();
    await flushMicrotasks();
    assert(!isPopoverCurrentlyOpen(accessPopover!, true), 'access popover closes when returning to demo');
    assert(
      isPopoverCurrentlyOpen(demoPopover!, true) || env.doc.activeElement === demoTrigger || env.doc.activeElement === investigationTrigger,
      'return-to-demo closes access panel and returns focus/context to demo',
    );
    env.assertZeroOAuthCalls('clicking #dm-preview-access-return-demo-btn');

    // Keyboard Escape closes open popover cleanly if opened.
    if (isPopoverCurrentlyOpen(demoPopover!, true)) {
      env.pressEscape(demoPopover!);
      await flushMicrotasks();
      assert(!isPopoverCurrentlyOpen(demoPopover!, true), 'Escape closes #dm-preview-demo-popover');
    }

    // Keyboard Enter on #dm-preview-investigation-own-btn opens #dm-preview-access-popover directly.
    investigationTrigger!.click();
    await flushMicrotasks();
    assert(isPopoverCurrentlyOpen(investigationPopover!, true), 'investigation popover reopens');
    env.pressEnter(investigationOwnBtn!);
    await flushMicrotasks();
    assert(isPopoverCurrentlyOpen(accessPopover!, true), 'keyboard Enter on #dm-preview-investigation-own-btn opens #dm-preview-access-popover');
    assert(!isPopoverCurrentlyOpen(demoPopover!, true), 'keyboard Enter must not detour to #dm-preview-demo-popover');
    env.assertZeroOAuthCalls('keyboard Enter on #dm-preview-investigation-own-btn');

    // Keyboard Escape closes #dm-preview-access-popover cleanly.
    env.pressEscape(accessPopover!);
    await flushMicrotasks();
    assert(!isPopoverCurrentlyOpen(accessPopover!, true), 'Escape closes #dm-preview-access-popover');
  } finally {
    env.controller.close();
  }
});

Deno.test('#297: Missing Popover API fallback uses data-fallback-open="true" cleanly without throwing SyntaxError on :popover-open', async () => {
  const env = await bootSignedOutPreview({
    popoverSupported: false,
    evidenceResponder: () =>
      new Response(JSON.stringify(LIVE_EVIDENCE), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  });

  try {
    const investigationTrigger = env.doc.getElementById('dm-preview-investigation-trigger');
    const investigationPopover = env.doc.getElementById('dm-preview-investigation-popover');
    const investigationOwnBtn = env.doc.getElementById('dm-preview-investigation-own-btn');
    const demoPopover = env.doc.getElementById('dm-preview-demo-popover');
    const accessPopover = env.doc.getElementById('dm-preview-access-popover');

    assert(investigationTrigger && investigationPopover && investigationOwnBtn && demoPopover && accessPopover, 'preview popovers must exist');
    assert(typeof accessPopover!.showPopover === 'undefined', 'Popover API intentionally absent in fallback test');

    // Confirm selector probe really throws SyntaxError if called unguarded.
    let threwSyntaxError = false;
    try {
      accessPopover!.matches(':popover-open');
    } catch (err) {
      threwSyntaxError = err instanceof SyntaxError;
    }
    assert(threwSyntaxError, 'harness must throw SyntaxError on unguarded :popover-open probe');

    // Escape keydown when Popover API is unavailable must never throw SyntaxError on :popover-open.
    env.pressEscape(env.doc.body);
    await flushMicrotasks();

    // Opening investigation via fallback must not throw SyntaxError and sets data-fallback-open="true".
    investigationTrigger!.click();
    await flushMicrotasks();
    assert(isPopoverCurrentlyOpen(investigationPopover!, false), 'fallback trigger opens #dm-preview-investigation-popover with data-fallback-open="true"');

    // Activating "Start with a single repository" opens #dm-preview-access-popover directly via fallback.
    investigationOwnBtn!.click();
    await flushMicrotasks();
    assert(!isPopoverCurrentlyOpen(investigationPopover!, false), 'fallback closes #dm-preview-investigation-popover');
    assert(isPopoverCurrentlyOpen(accessPopover!, false), 'fallback opens #dm-preview-access-popover with data-fallback-open="true"');
    assert(!isPopoverCurrentlyOpen(demoPopover!, false), 'fallback must not open #dm-preview-demo-popover');
    env.assertZeroOAuthCalls('fallback #dm-preview-investigation-own-btn');

    // Explicit return-to-demo works in fallback mode and demo trigger opens fallback cleanly.
    const returnDemoBtn = env.doc.getElementById('dm-preview-access-return-demo-btn');
    const demoTrigger = env.doc.getElementById('dm-preview-demo-trigger');
    assert(returnDemoBtn && demoTrigger, 'explicit #dm-preview-access-return-demo-btn and #dm-preview-demo-trigger must exist for fallback path');
    returnDemoBtn!.click();
    await flushMicrotasks();
    assert(!isPopoverCurrentlyOpen(accessPopover!, false), 'fallback closes access popover on return to demo');
    assert(
      isPopoverCurrentlyOpen(demoPopover!, false) || env.doc.activeElement === demoTrigger || env.doc.activeElement === investigationTrigger,
      'fallback return-to-demo closes access panel and restores demo focus',
    );
    if (!isPopoverCurrentlyOpen(demoPopover!, false)) {
      demoTrigger!.click();
      await flushMicrotasks();
    }
    assert(isPopoverCurrentlyOpen(demoPopover!, false), 'fallback opens #dm-preview-demo-popover with data-fallback-open="true"');

    // Escape closes fallback-open demo popover without throwing SyntaxError.
    env.pressEscape(demoPopover!);
    await flushMicrotasks();
    assert(!isPopoverCurrentlyOpen(demoPopover!, false), 'Escape closes fallback-open #dm-preview-demo-popover');

    // Reopen access popover via fallback Enter and verify Escape closes it cleanly.
    investigationTrigger!.click();
    await flushMicrotasks();
    env.pressEnter(investigationOwnBtn!);
    await flushMicrotasks();
    assert(isPopoverCurrentlyOpen(accessPopover!, false), 'fallback Enter opens #dm-preview-access-popover');
    env.pressEscape(accessPopover!);
    await flushMicrotasks();
    assert(!isPopoverCurrentlyOpen(accessPopover!, false), 'Escape closes fallback-open #dm-preview-access-popover');
  } finally {
    env.controller.close();
  }
});

Deno.test('#298: verifyInvestigationEvidenceOnce accepts live evidence JSON and retries honestly after offline/network failure', async () => {
  // (1) Valid live assets/decapod-two-agents-studio-v2-evidence.json passes.
  {
    const env = await bootSignedOutPreview({
      popoverSupported: true,
      evidenceResponder: () =>
        new Response(JSON.stringify(LIVE_EVIDENCE), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    });
    try {
      const trigger = env.doc.getElementById('dm-preview-investigation-trigger')!;
      const statusEl = env.doc.getElementById('dm-preview-investigation-status')!;
      trigger.click();
      await flushMicrotasks();

      const evFetches = env.fetches.filter((f) => f.url === '/assets/decapod-two-agents-studio-v2-evidence.json');
      assert(evFetches.length === 1, 'valid evidence opens with one GET fetch');
      assert(evFetches[0].init?.credentials === 'omit' && evFetches[0].init?.cache === 'no-store', 'evidence fetch enforces credentials: omit and cache: no-store');
      assert(isStatusClaimingVerified(statusEl.textContent), `valid live evidence must report Verified, got: "${statusEl.textContent}"`);
    } finally {
      env.controller.close();
    }
  }

  // (4) Offline / network error labels static fallback honestly and retries on reopen.
  {
    let attempt = 0;
    const env = await bootSignedOutPreview({
      popoverSupported: true,
      evidenceResponder: () => {
        attempt++;
        if (attempt === 1) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        return new Response(JSON.stringify(LIVE_EVIDENCE), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      },
    });
    try {
      const trigger = env.doc.getElementById('dm-preview-investigation-trigger')!;
      const popover = env.doc.getElementById('dm-preview-investigation-popover')!;
      const statusEl = env.doc.getElementById('dm-preview-investigation-status')!;

      trigger.click();
      await flushMicrotasks();
      assert(attempt === 1, 'first open attempted evidence fetch once');
      assert(!isStatusClaimingVerified(statusEl.textContent), `offline failure must not claim Verified, got: "${statusEl.textContent}"`);
      assert(
        /(?:offline|unavailable)/i.test(statusEl.textContent) && /static summary/i.test(statusEl.textContent),
        `offline failure must label static fallback honestly, got: "${statusEl.textContent}"`,
      );

      popover.hidePopover?.();
      await flushMicrotasks();
      trigger.click();
      await flushMicrotasks();
      assert(attempt === 2, 'reopening investigation after offline error must retry evidence verification');
      assert(isStatusClaimingVerified(statusEl.textContent), `reopen after recovery must report Verified, got: "${statusEl.textContent}"`);
    } finally {
      env.controller.close();
    }
  }
});

Deno.test('#298: verifyInvestigationEvidenceOnce and validateInvestigationEvidenceRecord reject same-schema wrong values and absent fields', async () => {
  const wrongGreenCommit = structuredClone(LIVE_EVIDENCE);
  wrongGreenCommit.prove.green.commit = 'deadbeef'.repeat(5);
  wrongGreenCommit.ship.verified_head = 'deadbeef'.repeat(5);

  const wrongCheckCount = structuredClone(LIVE_EVIDENCE);
  wrongCheckCount.prove.green.checks = 999;

  const wrongMergeEqualsHead = structuredClone(LIVE_EVIDENCE);
  wrongMergeEqualsHead.ship.merge_commit = wrongMergeEqualsHead.ship.verified_head;

  const wrongRedCommit = structuredClone(LIVE_EVIDENCE);
  wrongRedCommit.prove.red.commit = '22222222'.repeat(5);

  const wrongHeaderClaim = structuredClone(LIVE_EVIDENCE);
  wrongHeaderClaim.remember.knowledge.content = 'Unrelated decision text';
  wrongHeaderClaim.remember.test.assertion = 'assert.ok(true);';

  const schemaOnlyAbsentFields = {
    schema: 'decapod.two-agents-film.evidence.v1',
  };

  const partialAbsentFields = {
    schema: 'decapod.two-agents-film.evidence.v1',
    prove: { green: { commit: LIVE_EVIDENCE.prove.green.commit } },
  };

  // Direct validator verification when exported on DecapodAdminApp.
  const { adminApp } = loadAdminBundle();
  if (typeof adminApp.validateInvestigationEvidenceRecord === 'function') {
    assert(isValidatorAccepted(adminApp.validateInvestigationEvidenceRecord(LIVE_EVIDENCE)), 'validateInvestigationEvidenceRecord accepts valid live evidence JSON');
    for (const [label, badPayload] of [
      ['wrongGreenCommit', wrongGreenCommit],
      ['wrongCheckCount', wrongCheckCount],
      ['wrongMergeEqualsHead', wrongMergeEqualsHead],
      ['wrongRedCommit', wrongRedCommit],
      ['wrongHeaderClaim', wrongHeaderClaim],
      ['schemaOnlyAbsentFields', schemaOnlyAbsentFields],
      ['partialAbsentFields', partialAbsentFields],
    ] as const) {
      assert(!isValidatorAccepted(adminApp.validateInvestigationEvidenceRecord(badPayload)), `validateInvestigationEvidenceRecord must reject ${label}`);
    }
  }

  // (2) Same-schema wrong values MUST NOT say Verified.
  for (const [label, payload] of [
    ['wrongGreenCommit', wrongGreenCommit],
    ['wrongCheckCount', wrongCheckCount],
    ['wrongMergeEqualsHead', wrongMergeEqualsHead],
    ['wrongRedCommit', wrongRedCommit],
    ['wrongHeaderClaim', wrongHeaderClaim],
  ] as const) {
    const env = await bootSignedOutPreview({
      popoverSupported: true,
      evidenceResponder: () =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    });
    try {
      const trigger = env.doc.getElementById('dm-preview-investigation-trigger')!;
      const statusEl = env.doc.getElementById('dm-preview-investigation-status')!;
      trigger.click();
      await flushMicrotasks();

      assert(
        !isStatusClaimingVerified(statusEl.textContent),
        `same-schema wrong values (${label}) MUST NOT report Verified, got: "${statusEl.textContent}"`,
      );
      assert(
        /(?:static summary|mismatch|differ|did not match|unverified|could not verify|failed)/i.test(statusEl.textContent),
        `same-schema wrong values (${label}) must honestly disclose non-verification, got: "${statusEl.textContent}"`,
      );
    } finally {
      env.controller.close();
    }
  }

  // (3) Same-schema absent fields MUST NOT say Verified.
  for (const [label, payload] of [
    ['schemaOnlyAbsentFields', schemaOnlyAbsentFields],
    ['partialAbsentFields', partialAbsentFields],
  ] as const) {
    const env = await bootSignedOutPreview({
      popoverSupported: true,
      evidenceResponder: () =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    });
    try {
      const trigger = env.doc.getElementById('dm-preview-investigation-trigger')!;
      const statusEl = env.doc.getElementById('dm-preview-investigation-status')!;
      trigger.click();
      await flushMicrotasks();

      assert(
        !isStatusClaimingVerified(statusEl.textContent),
        `same-schema absent fields (${label}) MUST NOT report Verified, got: "${statusEl.textContent}"`,
      );
      assert(
        /(?:static summary|mismatch|differ|did not match|incomplete|missing|unverified|could not verify|failed)/i.test(statusEl.textContent),
        `same-schema absent fields (${label}) must honestly disclose non-verification, got: "${statusEl.textContent}"`,
      );
    } finally {
      env.controller.close();
    }
  }
});

Deno.test('#298: darkmatter/index.html omits unverified #L13-L17 line range while preserving verified investigation claims', () => {
  assert(!DARKMATTER_HTML.includes('#L13-L17'), 'darkmatter/index.html must not display unverified #L13-L17 line range');
  assert(
    DARKMATTER_HTML.includes('test/health-contract.test.cjs') &&
      DARKMATTER_HTML.includes('cf8a1c57') &&
      DARKMATTER_HTML.includes('4b74e392') &&
      DARKMATTER_HTML.includes('0183b1e8') &&
      DARKMATTER_HTML.includes('196 checks') &&
      DARKMATTER_HTML.includes('Cache-Control: no-store'),
    'darkmatter/index.html retains verified file path, commit SHAs, check count, and header claims',
  );
});
