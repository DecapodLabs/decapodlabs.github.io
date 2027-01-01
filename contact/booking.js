// Decapod Labs P0 Discovery-Call Booking Surface (#313)
// Strictly fail-closed: never invents availability, never renders a fake calendar,
// never loads unapproved scheduling origins, and never requests credentials or source.
(function (globalScope) {
  'use strict';

  var APPROVED_SCHEDULING_ORIGINS = [
    'https://cal.com',
    'https://app.cal.com',
    'https://calendar.app.google',
    'https://calendar.google.com',
    'https://calendly.com',
    'https://savvycal.com',
  ];

  var SENSITIVE_PATTERNS = [
    /\b(?:ghp_|gho_|github_pat_|sk_live_|rk_live_|rk_test_|whsec_|AKIA[0-9A-Z]{16})/i,
    /-----BEGIN [A-Z ]+ PRIVATE KEY-----/i,
    /\b(?:password|secret|api[_-]?key|access[_-]?token|private[_-]?key)\s*[:=]/i,
  ];

  function detectTimezone(intlObj) {
    try {
      var ref = intlObj || (typeof Intl !== 'undefined' ? Intl : null);
      var tz = ref && ref.DateTimeFormat ? ref.DateTimeFormat().resolvedOptions().timeZone : '';
      return typeof tz === 'string' && tz.length > 0 && tz.length <= 64 ? tz : 'UTC';
    } catch (_) {
      return 'UTC';
    }
  }

  function validateProviderUrl(rawUrl) {
    if (typeof rawUrl !== 'string') {
      return { valid: false, reason: 'unconfigured', url: null, origin: null };
    }
    var trimmed = rawUrl.trim();
    if (!trimmed) {
      return { valid: false, reason: 'unconfigured', url: null, origin: null };
    }
    var parsed;
    try {
      parsed = new URL(trimmed);
    } catch (_) {
      return { valid: false, reason: 'malformed_url', url: null, origin: null };
    }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return { valid: false, reason: 'unsafe_protocol', url: null, origin: null };
    }
    if (APPROVED_SCHEDULING_ORIGINS.indexOf(parsed.origin) === -1) {
      return { valid: false, reason: 'unapproved_provider_origin', url: null, origin: parsed.origin };
    }
    if (!parsed.pathname || parsed.pathname === '/') {
      return { valid: false, reason: 'missing_schedule_path', url: null, origin: parsed.origin };
    }
    return { valid: true, reason: 'approved', url: parsed.href, origin: parsed.origin };
  }

  function formatSlotInTimezone(isoStart, isoEnd, timeZone, locale) {
    var startDate = new Date(isoStart);
    var endDate = new Date(isoEnd);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate.getTime() <= startDate.getTime()) {
      return { valid: false, reason: 'invalid_slot_window' };
    }
    var tz = timeZone || 'UTC';
    var loc = locale || 'en-US';
    var dateFmt = new Intl.DateTimeFormat(loc, {
      timeZone: tz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    var timeFmt = new Intl.DateTimeFormat(loc, {
      timeZone: tz,
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    });
    var durationMinutes = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
    return {
      valid: true,
      timeZone: tz,
      dateLabel: dateFmt.format(startDate),
      startLabel: timeFmt.format(startDate),
      endLabel: timeFmt.format(endDate),
      durationMinutes: durationMinutes,
      utcStart: startDate.toISOString(),
      utcEnd: endDate.toISOString(),
    };
  }

  function validateBookingContextInput(fields) {
    var data = fields || {};
    var name = typeof data.name === 'string' ? data.name.trim() : '';
    var email = typeof data.email === 'string' ? data.email.trim() : '';
    var company = typeof data.company === 'string' ? data.company.trim() : '';
    var topic = typeof data.topic === 'string' ? data.topic.trim() : '';
    var errors = [];
    if (name.length < 1 || name.length > 120) errors.push('invalid_name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) errors.push('invalid_email');
    if (company.length > 120) errors.push('invalid_company');
    if (topic.length > 500) errors.push('invalid_topic');
    var combined = name + '\n' + company + '\n' + topic;
    for (var i = 0; i < SENSITIVE_PATTERNS.length; i++) {
      if (SENSITIVE_PATTERNS[i].test(combined)) {
        errors.push('sensitive_material_rejected');
        break;
      }
    }
    return {
      valid: errors.length === 0,
      errors: errors,
      sanitized: {
        name: name,
        email: email,
        company: company,
        topic: topic,
      },
    };
  }

  function createSubmissionGuard() {
    var inFlightKey = null;
    var completed = new Map();
    return {
      submit: async function (idempotencyKey, fn) {
        if (!idempotencyKey || typeof idempotencyKey !== 'string') {
          throw new Error('missing_idempotency_key');
        }
        if (completed.has(idempotencyKey)) {
          return { duplicate: true, result: completed.get(idempotencyKey) };
        }
        if (inFlightKey === idempotencyKey) {
          return { duplicate: true, inFlight: true };
        }
        inFlightKey = idempotencyKey;
        try {
          var res = await fn();
          completed.set(idempotencyKey, res);
          return { duplicate: false, result: res };
        } finally {
          if (inFlightKey === idempotencyKey) inFlightKey = null;
        }
      },
    };
  }

  function evaluateBookingSurfaceState(config) {
    var cfg = config || {};
    var check = validateProviderUrl(cfg.providerUrl || '');
    var tz = cfg.timeZone || detectTimezone();
    if (!check.valid) {
      return {
        mode: 'unconfigured_fallback',
        embedAllowed: false,
        fakeCalendarRendered: false,
        reason: check.reason,
        timeZone: tz,
        directUrl: null,
        headline: 'Direct calendar availability pending founder slot publication',
        detail: 'Decapod Labs does not display synthetic or invented time slots. Until the founder-approved scheduling calendar is connected, use GitHub Discussions for guided setup or repository questions, or start free locally and self-serve ABAXI Studio Pro immediately.',
      };
    }
    if (cfg.embedBlocked === true) {
      return {
        mode: 'direct_fallback',
        embedAllowed: false,
        fakeCalendarRendered: false,
        reason: 'embed_blocked',
        timeZone: tz,
        directUrl: check.url,
        headline: 'Open the scheduling calendar directly',
        detail: 'Embedded calendar loading was blocked or timed out in this browser. Open the approved booking page directly in a new tab.',
      };
    }
    if (cfg.slotsAvailable === 0) {
      return {
        mode: 'no_availability',
        embedAllowed: true,
        fakeCalendarRendered: false,
        reason: 'no_open_slots',
        timeZone: tz,
        directUrl: check.url,
        headline: 'No open discovery slots right now',
        detail: 'All currently published founder discovery windows are booked. Check back shortly or reach the engineering team via GitHub Discussions.',
      };
    }
    return {
      mode: 'provider_ready',
      embedAllowed: true,
      fakeCalendarRendered: false,
      reason: 'approved',
      timeZone: tz,
      directUrl: check.url,
      headline: 'Select a time for a 30-minute ABAXI Studio walkthrough',
      detail: 'Times are shown in your detected timezone (' + tz + '). No Decapod account required; confirmation includes meeting link, cancellation, and rescheduling.',
    };
  }

  var SERVICE_INQUIRY_CATALOG = {
    'ai-readiness-assessment': { name: 'AI Readiness Assessment', price: '$7,500', duration: '1 week', gate: 'Terms & capacity confirmation required' },
    'software-integrity-audit': { name: 'Software Integrity Audit', price: '$15,000', duration: '2 weeks', gate: 'Terms & capacity confirmation required' },
    'engineering-organization-assessment': { name: 'Engineering Organization Assessment', price: '$25,000', duration: '2-3 weeks', gate: 'Terms & capacity confirmation required' },
    'governed-ai-adoption': { name: 'Governed AI Adoption', price: '$35,000', duration: '30 days (4 weeks)', gate: 'Qualified pilot SOW required' },
    'custom-intelligence-engineering': { name: 'Custom Intelligence Engineering', price: 'From $50,000', duration: '4-8 weeks', gate: 'Scoped proposal & signed SOW' },
    'security-governance-integration': { name: 'Security & Governance Integration', price: 'From $75,000', duration: '6-10 weeks', gate: 'Scoped proposal & signed SOW' },
    'enterprise-ai-integration': { name: 'Enterprise AI Integration', price: 'From $125,000', duration: '8-16 weeks', gate: 'Scoped proposal & signed SOW' },
    'engineering-transformation': { name: 'Engineering Transformation', price: 'From $250,000', duration: '16-24 weeks', gate: 'Multi-phase proposal & signed SOW' },
    'fractional-cto': { name: 'Fractional CTO', price: 'From $20,000/mo', duration: 'Quarterly minimum (3 mo)', gate: 'Signed quarterly retainer agreement' },
    'embedded-ai-engineering': { name: 'Embedded AI Engineering', price: 'From $40,000/mo', duration: 'Quarterly minimum (3 mo)', gate: 'Signed quarterly retainer agreement' },
    'managed-engineering-capability': { name: 'Managed Engineering Capability', price: 'From $100,000/mo', duration: 'Annual minimum (12 mo)', gate: 'Signed annual managed agreement' },
  };

  function resolveServiceInquiryParam(search) {
    try {
      var params = new URLSearchParams(typeof search === 'string' ? search : '');
      var slug = (params.get('service') || '').trim().toLowerCase();
      if (!slug || !Object.prototype.hasOwnProperty.call(SERVICE_INQUIRY_CATALOG, slug)) {
        return null;
      }
      var item = SERVICE_INQUIRY_CATALOG[slug];
      var rawQuote = (params.get('quote') || '').trim();
      var quote = /^[A-Za-z0-9][A-Za-z0-9_-]{3,63}$/.test(rawQuote) ? rawQuote : '';
      return {
        slug: slug,
        name: item.name,
        price: item.price,
        duration: item.duration,
        gate: item.gate,
        path: '/services/' + slug + '/',
        quote: quote,
      };
    } catch (_) {
      return null;
    }
  }

  function renderServiceInquiryBanner() {
    if (typeof document === 'undefined' || typeof globalScope.location === 'undefined') return;
    var host = document.getElementById('serviceInquiryContext');
    if (!host) return;
    var selected = resolveServiceInquiryParam(globalScope.location.search || '');
    if (!selected) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    host.setAttribute('data-selected-service', selected.slug);
    var kicker = document.createElement('p');
    kicker.className = 'dl-kicker';
    kicker.textContent = 'SELECTED SERVICE INQUIRY';
    var heading = document.createElement('p');
    var strong = document.createElement('strong');
    strong.textContent = selected.name + ' (' + selected.price + ' · ' + selected.duration + ')';
    heading.appendChild(strong);
    var detail = document.createElement('p');
    detail.textContent =
      'Qualification gate: ' + selected.gate + '.' +
      (selected.quote ? ' Quote reference: ' + selected.quote + '.' : '') +
      ' Select a 30-minute discovery window below to confirm scope, capacity, and next steps.';
    var links = document.createElement('div');
    links.className = 'dl-action-row';
    var backLink = document.createElement('a');
    backLink.className = 'dl-btn dl-btn-ghost';
    backLink.href = selected.path;
    backLink.textContent = 'Review ' + selected.name + ' scope →';
    var allLink = document.createElement('a');
    allLink.className = 'dl-btn dl-btn-ghost';
    allLink.href = '/services/';
    allLink.textContent = 'Browse all 11 services';
    links.appendChild(backLink);
    links.appendChild(allLink);
    host.replaceChildren(kicker, heading, detail, links);
  }

  function initBrowserBookingSurface() {
    if (typeof document === 'undefined') return;
    renderServiceInquiryBanner();
    var root = document.getElementById('bookingSurface');
    if (!root) return;
    var tzEl = document.getElementById('bookingTimezone');
    var statusEl = document.getElementById('bookingStateNotice');
    var fallbackEl = document.getElementById('bookingFallbackPanel');
    var embedHost = document.getElementById('bookingEmbedHost');
    var directLink = document.getElementById('bookingDirectLink');

    var meta = document.querySelector('meta[name="decapod-booking-provider"]');
    var cfgObj = globalScope.__DECAPOD_BOOKING_CONFIG__ || {};
    var providerUrl = cfgObj.providerUrl || (meta ? meta.getAttribute('content') : '') || '';
    var tz = detectTimezone();
    if (tzEl) tzEl.textContent = tz;

    var state = evaluateBookingSurfaceState({
      providerUrl: providerUrl,
      timeZone: tz,
      embedBlocked: false,
    });

    root.setAttribute('data-booking-mode', state.mode);
    if (statusEl) statusEl.textContent = state.headline;

    if (state.mode === 'provider_ready' && embedHost && state.directUrl) {
      if (fallbackEl) fallbackEl.hidden = true;
      embedHost.hidden = false;
      var directHref = state.directUrl;
      var embedUrl = new URL(state.directUrl);
      var isGcal = embedUrl.origin === 'https://calendar.google.com';
      if (isGcal) {
        embedUrl.searchParams.set('gv', 'true');
        directHref = 'https://calendar.app.google/2L9E96tMC2EVGoQR8';
        embedHost.classList.add('is-gcal');
      } else {
        embedUrl.searchParams.set('embed', 'true');
        embedUrl.searchParams.set('timezone', tz);
      }
      function syncEmbedScale() {
        if (!isGcal || !embedHost || typeof embedHost.getBoundingClientRect !== 'function') return;
        if (typeof globalScope.innerWidth === 'number' && globalScope.innerWidth <= 720) {
          embedHost.style.removeProperty('--dl-cal-scale');
          return;
        }
        var rect = embedHost.getBoundingClientRect();
        if (rect && rect.height > 120) {
          var scale = Math.min(0.76, Math.max(0.46, rect.height / 1368));
          embedHost.style.setProperty('--dl-cal-scale', scale.toFixed(4));
        }
      }
      if (directLink) {
        directLink.href = directHref;
        directLink.hidden = false;
      }
      var frame = document.createElement('iframe');
      frame.className = 'booking-provider-frame';
      frame.title = 'Decapod Labs founder discovery call scheduling';
      frame.loading = 'lazy';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
      frame.src = embedUrl.href;
      var loaded = false;
      frame.addEventListener('load', function () {
        loaded = true;
        frame.classList.add('is-loaded');
        embedHost.classList.add('is-loaded');
        root.setAttribute('data-booking-loaded', 'true');
        syncEmbedScale();
      });
      frame.addEventListener('error', function () {
        var degraded = evaluateBookingSurfaceState({ providerUrl: providerUrl, timeZone: tz, embedBlocked: true });
        root.setAttribute('data-booking-mode', degraded.mode);
        if (statusEl) statusEl.textContent = degraded.headline;
        embedHost.hidden = true;
        if (fallbackEl) fallbackEl.hidden = false;
      });
      if (isGcal) {
        var hostClip = document.createElement('div');
        hostClip.className = 'dl-cal-mask dl-cal-mask-host';
        hostClip.setAttribute('aria-hidden', 'true');
        var hostImg = document.createElement('img');
        hostImg.src = '/assets/decapod-labs-mark.png';
        hostImg.alt = '';
        hostImg.width = 44;
        hostImg.height = 44;
        var hostCopy = document.createElement('span');
        hostCopy.className = 'dl-cal-mask-host-copy';
        hostCopy.innerHTML = '<strong>Alex H. Raber</strong><span>Decapod Labs</span>';
        hostClip.appendChild(hostImg);
        hostClip.appendChild(hostCopy);

        var brandClip = document.createElement('div');
        brandClip.className = 'dl-cal-mask dl-cal-mask-brand';
        brandClip.setAttribute('aria-hidden', 'true');
        var brandImg = document.createElement('img');
        brandImg.src = '/assets/logo-b.png?v=20261214-metacog';
        brandImg.alt = '';
        brandImg.width = 420;
        brandImg.height = 140;
        brandClip.appendChild(brandImg);

        var footerClip = document.createElement('div');
        footerClip.className = 'dl-cal-mask dl-cal-mask-footer';
        footerClip.innerHTML = '<span>30-min engineering discovery call · Direct video link sent on confirmation · No repository credentials requested</span>';

        embedHost.replaceChildren(frame, hostClip, brandClip, footerClip);
      } else {
        embedHost.replaceChildren(frame);
      }
      syncEmbedScale();
      if (isGcal && typeof globalScope.addEventListener === 'function') {
        globalScope.addEventListener('resize', syncEmbedScale, { passive: true });
      }
      globalScope.setTimeout(function () {
        if (!loaded && root.getAttribute('data-booking-mode') === 'provider_ready') {
          var degraded = evaluateBookingSurfaceState({ providerUrl: providerUrl, timeZone: tz, embedBlocked: true });
          root.setAttribute('data-booking-mode', degraded.mode);
          if (statusEl) statusEl.textContent = degraded.headline;
          if (fallbackEl) fallbackEl.hidden = false;
        }
      }, 9000);
    } else {
      if (embedHost) embedHost.hidden = true;
      if (fallbackEl) fallbackEl.hidden = false;
      if (directLink) directLink.hidden = true;
    }
  }

  var api = {
    APPROVED_SCHEDULING_ORIGINS: APPROVED_SCHEDULING_ORIGINS,
    detectTimezone: detectTimezone,
    validateProviderUrl: validateProviderUrl,
    formatSlotInTimezone: formatSlotInTimezone,
    validateBookingContextInput: validateBookingContextInput,
    createSubmissionGuard: createSubmissionGuard,
    evaluateBookingSurfaceState: evaluateBookingSurfaceState,
    resolveServiceInquiryParam: resolveServiceInquiryParam,
    initBrowserBookingSurface: initBrowserBookingSurface,
  };

  globalScope.DecapodBookingSurface = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserBookingSurface);
    } else {
      initBrowserBookingSurface();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
