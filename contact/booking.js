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
        detail: 'Decapod Labs does not display synthetic or invented time slots. Until the founder-approved scheduling calendar is connected, use GitHub Discussions for guided setup or repository questions, or start free locally and self-serve Darkmatter Pro immediately.',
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
      headline: 'Select a time for a 30-minute Darkmatter walkthrough',
      detail: 'Times are shown in your detected timezone (' + tz + '). No Decapod account required; confirmation includes meeting link, cancellation, and rescheduling.',
    };
  }

  function initBrowserBookingSurface() {
    if (typeof document === 'undefined') return;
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
        var clackClip = document.createElement('div');
        clackClip.className = 'dl-cal-mask dl-cal-mask-clack';
        clackClip.setAttribute('aria-hidden', 'true');
        var clackImg = document.createElement('img');
        clackImg.src = '/assets/mascot-github-avatar.png';
        clackImg.alt = '';
        clackImg.width = 44;
        clackImg.height = 44;
        var clackCopy = document.createElement('span');
        clackCopy.className = 'dl-cal-mask-clack-copy';
        clackCopy.innerHTML = '<strong>Alex H. Raber</strong><span>Decapod Labs</span>';
        clackClip.appendChild(clackImg);
        clackClip.appendChild(clackCopy);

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

        embedHost.replaceChildren(frame, clackClip, brandClip, footerClip);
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
