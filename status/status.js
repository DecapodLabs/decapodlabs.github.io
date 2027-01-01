// Decapod Labs Truthful Public Status Surface (#314)
// Queries ONLY authoritative, sanitized public readiness endpoints on api.decapodlabs.ai.
// Never invents uptime percentages, never fabricates incident history, and strictly separates
// operational, degraded, outage, stale, and unavailable states.
(function (globalScope) {
  'use strict';

  var CANONICAL_BASE = 'https://api.decapodlabs.ai/functions/v1/decapod-onboarding';
  var STALE_AFTER_MS = 120000;

  var STATE_META = {
    operational: {
      code: 'operational',
      label: 'Operational',
      summary: 'Hosted onboarding and shared custody readiness endpoints responded healthy.',
    },
    degraded: {
      code: 'degraded',
      label: 'Degraded',
      summary: 'Edge liveness responded, but one or more readiness checks reported non-ready.',
    },
    outage: {
      code: 'outage',
      label: 'Service Disruption',
      summary: 'Authoritative hosted endpoints returned server error responses.',
    },
    stale: {
      code: 'stale',
      label: 'Observation Stale',
      summary: 'The most recent status observation exceeded the freshness window. Refresh to recheck.',
    },
    unavailable: {
      code: 'unavailable',
      label: 'Status Unavailable',
      summary: 'Live probe could not reach the status endpoint from this browser. This does not confirm an outage or healthy state.',
    },
  };

  function classifyProbeSet(probes, observedAtMs, nowMs) {
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var obs = typeof observedAtMs === 'number' ? observedAtMs : now;
    if (now - obs > STALE_AFTER_MS) {
      return {
        state: 'stale',
        meta: STATE_META.stale,
        observedAt: new Date(obs).toISOString(),
        ageSeconds: Math.max(0, Math.round((now - obs) / 1000)),
        components: [],
      };
    }

    var h = probes && probes.healthz ? probes.healthz : { kind: 'network_error' };
    var r = probes && probes.readyz ? probes.readyz : { kind: 'network_error' };
    var c = probes && probes.config ? probes.config : { kind: 'network_error' };

    var healthOk = h.kind === 'http' && h.status === 200 && h.body && h.body.status === 'alive' && h.body.version === 1;
    var readyOk = r.kind === 'http' && r.status === 200 && r.body && r.body.status === 'ready' && r.body.version === 1;
    var configOk = c.kind === 'http' && c.status === 200 && c.body && c.body.version === 1 && c.body.project_origin === 'https://api.decapodlabs.ai';

    var components = [
      {
        id: 'edge_liveness',
        name: 'Hosted Edge Liveness (/healthz)',
        state: healthOk ? 'operational' : (h.kind === 'http' && h.status >= 500 ? 'outage' : (h.kind === 'http' ? 'degraded' : 'unavailable')),
        detail: healthOk ? 'HTTP 200 · alive (v1)' : (h.kind === 'http' ? ('HTTP ' + h.status) : 'Probe unreachable'),
      },
      {
        id: 'hosted_readiness',
        name: 'Hosted Custody & Auth Readiness (/readyz)',
        state: readyOk ? 'operational' : (r.kind === 'http' && r.status >= 500 ? 'outage' : (r.kind === 'http' ? 'degraded' : 'unavailable')),
        detail: readyOk ? 'HTTP 200 · ready (v1)' : (r.kind === 'http' ? ('HTTP ' + r.status) : 'Probe unreachable'),
      },
      {
        id: 'client_bootstrap',
        name: 'Public Client Bootstrap Config (/config)',
        state: configOk ? 'operational' : (c.kind === 'http' && c.status >= 500 ? 'outage' : (c.kind === 'http' ? 'degraded' : 'unavailable')),
        detail: configOk ? 'HTTP 200 · contract v1' : (c.kind === 'http' ? ('HTTP ' + c.status) : 'Probe unreachable'),
      },
      {
        id: 'local_cli',
        name: 'Decapod & ABAXI Studio Local (Offline)',
        state: 'local_independent',
        detail: 'Runs locally on your machine; independent of hosted cloud availability.',
      },
    ];

    var netErrors = [h, r, c].filter(function (p) { return p.kind !== 'http'; }).length;
    var serverErrors = [h, r, c].filter(function (p) { return p.kind === 'http' && p.status >= 500; }).length;

    var overall = 'unavailable';
    if (healthOk && readyOk && configOk) {
      overall = 'operational';
    } else if (serverErrors >= 2 || (!healthOk && h.kind === 'http' && h.status >= 500 && !readyOk && r.kind === 'http' && r.status >= 500)) {
      overall = 'outage';
    } else if (netErrors === 3) {
      overall = 'unavailable';
    } else if (healthOk || readyOk || configOk || serverErrors === 1) {
      overall = 'degraded';
    }

    return {
      state: overall,
      meta: STATE_META[overall],
      observedAt: new Date(obs).toISOString(),
      ageSeconds: Math.max(0, Math.round((now - obs) / 1000)),
      components: components,
    };
  }

  async function probeEndpoint(url, fetchFn, timeoutMs) {
    var fetcher = fetchFn || globalScope.fetch;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? globalScope.setTimeout(function () { controller.abort(); }, timeoutMs || 6000) : null;
    var started = Date.now();
    try {
      var resp = await fetcher(url, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        signal: controller ? controller.signal : undefined,
      });
      var latencyMs = Date.now() - started;
      var body = null;
      try { body = await resp.json(); } catch (_) { body = null; }
      return { kind: 'http', status: resp.status, body: body, latencyMs: latencyMs };
    } catch (_) {
      return { kind: 'network_error', status: 0, body: null, latencyMs: Date.now() - started };
    } finally {
      if (timer) globalScope.clearTimeout(timer);
    }
  }

  async function runLiveStatusCheck(options) {
    var opts = options || {};
    var base = opts.baseUrl || CANONICAL_BASE;
    var fetchFn = opts.fetchFn || globalScope.fetch;
    var results = await Promise.all([
      probeEndpoint(base + '/healthz', fetchFn, opts.timeoutMs),
      probeEndpoint(base + '/readyz', fetchFn, opts.timeoutMs),
      probeEndpoint(base + '/config', fetchFn, opts.timeoutMs),
    ]);
    return classifyProbeSet(
      { healthz: results[0], readyz: results[1], config: results[2] },
      Date.now(),
      Date.now()
    );
  }

  function renderStatusReport(report) {
    if (typeof document === 'undefined') return;
    var banner = document.getElementById('statusBanner');
    var label = document.getElementById('statusLabel');
    var summary = document.getElementById('statusSummary');
    var timestamp = document.getElementById('statusObservedAt');
    var list = document.getElementById('statusComponentList');
    if (banner) banner.setAttribute('data-status-state', report.state);
    if (label) label.textContent = report.meta.label;
    if (summary) summary.textContent = report.meta.summary;
    if (timestamp) timestamp.textContent = report.observedAt;
    if (list && Array.isArray(report.components) && report.components.length) {
      list.replaceChildren();
      report.components.forEach(function (comp) {
        var row = document.createElement('li');
        row.className = 'dl-status-row';
        row.setAttribute('data-component-state', comp.state);

        var left = document.createElement('div');
        var nameEl = document.createElement('strong');
        nameEl.textContent = comp.name;
        var detailEl = document.createElement('span');
        detailEl.className = 'dl-status-detail';
        detailEl.textContent = comp.detail;
        left.appendChild(nameEl);
        left.appendChild(detailEl);

        var badge = document.createElement('span');
        badge.className = 'dl-status-badge is-' + comp.state;
        badge.textContent = comp.state === 'local_independent' ? 'Offline Ready' : (STATE_META[comp.state] ? STATE_META[comp.state].label : comp.state);

        row.appendChild(left);
        row.appendChild(badge);
        list.appendChild(row);
      });
    }
  }

  function initBrowserStatusSurface() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('statusBanner')) return;
    var refreshBtn = document.getElementById('statusRefreshBtn');
    var run = async function () {
      if (refreshBtn) refreshBtn.disabled = true;
      try {
        var report = await runLiveStatusCheck();
        renderStatusReport(report);
      } finally {
        if (refreshBtn) refreshBtn.disabled = false;
      }
    };
    if (refreshBtn) refreshBtn.addEventListener('click', run);
    run();
  }

  globalScope.DecapodStatusSurface = {
    CANONICAL_BASE: CANONICAL_BASE,
    STALE_AFTER_MS: STALE_AFTER_MS,
    STATE_META: STATE_META,
    classifyProbeSet: classifyProbeSet,
    runLiveStatusCheck: runLiveStatusCheck,
    renderStatusReport: renderStatusReport,
    initBrowserStatusSurface: initBrowserStatusSurface,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserStatusSurface);
    } else {
      initBrowserStatusSurface();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
