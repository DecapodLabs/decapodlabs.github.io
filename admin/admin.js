(function (root) {
  "use strict";

  // Local Darkmatter sign-in handoff (Migration 129 identity contract).
  // The local desktop client starts GitHub OAuth with a redirect back to this
  // hosted page carrying dm_local=<loopback port>.<state token>. When GitHub
  // sign-in returns here with that marker, forward the one-time code (or the
  // OAuth error) to the Darkmatter process on this machine and stop: no hosted
  // PKCE exchange, no storage, no other boot work. A malformed marker is
  // ignored and the hosted page continues normally.
  var LOCAL_AUTH_HANDOFF_MARKER = /^(\d{2,5})\.([A-Za-z0-9_-]{32,128})$/;
  var LOCAL_AUTH_HANDOFF_CODE = /^[A-Za-z0-9_-]{8,256}$/;

  function stripControlChars(value) {
    var out = "";
    for (var i = 0; i < value.length; i++) {
      var c = value.charCodeAt(i);
      out += (c < 32 || c === 127) ? " " : value.charAt(i);
    }
    return out;
  }

  function computeLocalAuthHandoff(search) {
    if (typeof search !== "string" || search.length > 8192) return null;
    var params;
    try {
      params = new URLSearchParams(search.charAt(0) === "?" ? search.slice(1) : search);
    } catch (_) {
      return null;
    }
    var markers = params.getAll("dm_local");
    if (markers.length !== 1) return null;
    var match = LOCAL_AUTH_HANDOFF_MARKER.exec(markers[0]);
    if (!match) return null;
    var port = Number(match[1]);
    if (!Number.isSafeInteger(port) || port < 1024 || port > 65535 || String(port) !== match[1]) return null;
    var codes = params.getAll("code");
    var errors = params.getAll("error");
    var out = new URLSearchParams();
    if (codes.length === 1 && errors.length === 0) {
      if (!LOCAL_AUTH_HANDOFF_CODE.test(codes[0])) return null;
      out.set("code", codes[0]);
    } else if (errors.length === 1 && codes.length === 0) {
      var descriptions = params.getAll("error_description");
      if (descriptions.length > 1) return null;
      var err = stripControlChars(errors[0]).trim().slice(0, 100);
      if (!err) return null;
      out.set("error", err);
      if (descriptions.length === 1) {
        out.set("error_description", stripControlChars(descriptions[0]).slice(0, 300));
      }
    } else {
      return null;
    }
    out.set("state", match[2]);
    return "http://127.0.0.1:" + port + "/api/v1/cloud/auth/callback?" + out.toString();
  }

  function renderLocalAuthHandoffNotice(doc) {
    try {
      if (!doc || typeof doc.createElement !== "function") return;
      var host = (typeof doc.getElementById === "function" && doc.getElementById("admin-app")) || doc.body;
      if (!host) return;
      var notice = doc.createElement("p");
      notice.setAttribute("role", "status");
      notice.className = "local-auth-handoff";
      notice.textContent = "Returning to Darkmatter on this Mac...";
      host.textContent = "";
      host.appendChild(notice);
    } catch (_) { /* navigation proceeds regardless */ }
  }

  function runLocalAuthHandoff(loc, doc) {
    if (!loc || typeof loc.replace !== "function") return false;
    var target = null;
    try {
      target = computeLocalAuthHandoff(String(loc.search || ""));
    } catch (_) {
      target = null;
    }
    if (!target) return false;
    renderLocalAuthHandoffNotice(doc);
    loc.replace(target);
    return true;
  }

  if (typeof document !== "undefined" && typeof location !== "undefined" && root.location === location &&
      runLocalAuthHandoff(location, document)) {
    root.DecapodAdminApp = Object.freeze({ computeLocalAuthHandoff: computeLocalAuthHandoff, localAuthHandoff: true });
    return;
  }

  // Hosted Darkmatter GitHub profile sync (best effort, Migration 129).
  var HOSTED_PROFILE_SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;
  var HOSTED_PROFILE_SYNC_MAX_IMPORTED = 500;
  var HOSTED_PROFILE_SYNC_SLUG = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/;

  function hostedProfileSyncSlug(value) {
    if (typeof value !== "string") return null;
    var slug = value.trim().replace(/^github\.com\//i, "").replace(/^github:/i, "");
    if (!HOSTED_PROFILE_SYNC_SLUG.test(slug)) return null;
    var parts = slug.split("/");
    if (parts[0] === "." || parts[0] === ".." || parts[1] === "." || parts[1] === "..") return null;
    return slug;
  }

  function collectHostedImportedRepositories(projectDetails) {
    var list = Array.isArray(projectDetails) ? projectDetails : [];
    var seen = new Set();
    var out = [];
    for (var i = 0; i < list.length && out.length < HOSTED_PROFILE_SYNC_MAX_IMPORTED; i++) {
      var p = list[i];
      if (!p || typeof p !== "object") continue;
      var slug = hostedProfileSyncSlug(p.github_slug) || hostedProfileSyncSlug(p.scm_slug) ||
        hostedProfileSyncSlug(p.repository) || hostedProfileSyncSlug(p.project_id);
      if (!slug || seen.has(slug.toLowerCase())) continue;
      seen.add(slug.toLowerCase());
      out.push(slug);
    }
    return out;
  }

  // Canonical customer-facing seat role glossary (#972).
  // Persisted API/wire identifiers remain "contributor" and "overseer" for 100% backend compatibility.
  var SEAT_ROLE_GLOSSARY = Object.freeze({
    contributor: Object.freeze({
      id: "contributor",
      label: "Contributor",
      plural: "Contributors",
      seatLabel: "Contributor seat",
      seatsLabel: "Contributor seats",
      badgeLabel: "Contributor",
      accessLabel: "Contributor access",
      summary: "Contributor: agent and team write and execution access in Darkmatter and Decapod. Each seat adds shared organization capacity."
    }),
    overseer: Object.freeze({
      id: "overseer",
      label: "Observer",
      plural: "Observers",
      seatLabel: "Observer seat",
      seatsLabel: "Observer seats",
      badgeLabel: "Observer",
      accessLabel: "Observer access",
      summary: "Observer: read-only shared inspection in Darkmatter. Explore architecture, trace history, and investigate governance without agent execution or repository writes."
    })
  });

  function normalizeSeatRoleKey(rawRole) {
    var val = String(rawRole || "").trim().toLowerCase();
    if (val === "overseer" || val === "observer" || val.indexOf("overseer") !== -1 || val.indexOf("observer") !== -1) {
      return "overseer";
    }
    return "contributor";
  }

  function formatSeatRoleLabel(rawRole, variant) {
    var entry = SEAT_ROLE_GLOSSARY[normalizeSeatRoleKey(rawRole)];
    if (variant === "plural") return entry.plural;
    if (variant === "seat") return entry.seatLabel;
    if (variant === "seats") return entry.seatsLabel;
    if (variant === "badge") return entry.badgeLabel;
    if (variant === "access") return entry.accessLabel;
    if (variant === "summary") return entry.summary;
    return entry.label;
  }

  // Pre-quote purchase matrix resolver aligned 1:1 with backend billing policy (#974).
  function resolveSupportedPurchaseMatrix(options) {
    var opts = options && typeof options === "object" ? options : {};
    var billingState = opts.billingState && typeof opts.billingState === "object" ? opts.billingState : null;
    var capacities = Array.isArray(opts.capacities) ? opts.capacities : [];
    var repos = Array.isArray(opts.repos) ? opts.repos : [];
    var requestedCadence = opts.cadence === "2_year" ? "24_month" : String(opts.cadence || "month");
    var isAdmin = opts.isAdmin !== false;
    var actionKind = String(opts.actionKind || "purchase");

    var rawStatus = billingState && typeof billingState.status === "string" ? billingState.status.trim().toLowerCase() : "";
    var activeCadence = null;
    if (billingState && !["canceled", "expired", "incomplete_expired", "unconfigured", "none", ""].includes(rawStatus)) {
      var cRaw = billingState.cadence;
      if (cRaw === "month" || cRaw === "year" || cRaw === "24_month" || cRaw === "2_year") {
        activeCadence = cRaw === "2_year" ? "24_month" : cRaw;
      }
    }
    var hasActiveSub = Boolean(activeCadence && (Number(billingState.quantity || 0) > 0 || Number(billingState.overseer_quantity || 0) > 0));
    var segment = (billingState && typeof billingState.segment === "string" && billingState.segment) ? billingState.segment : "standard";
    var volumePoints = billingState && Number.isSafeInteger(billingState.volume_points) ? billingState.volume_points : 0;
    var prepaid24mFlag = billingState && typeof billingState.prepaid_24m_enabled === "boolean"
      ? billingState.prepaid_24m_enabled
      : Boolean(opts.prepaid24mEnabled === true);
    var prepaid24mSupported = Boolean(prepaid24mFlag && segment === "standard" && volumePoints === 0);
    var monthlyUpgradeSupported = Boolean(
      hasActiveSub &&
      activeCadence === "month" &&
      ((billingState && billingState.monthly_seat_upgrade_available === true) ||
        (billingState && billingState.monthly_seat_upgrade_available !== false && opts.monthlyUpgradeEnabled === true))
    );

    var supportedCadences = ["month", "year"];
    if (prepaid24mSupported) supportedCadences.push("24_month");

    if (actionKind === "monthly_upgrade") {
      if (!hasActiveSub || activeCadence !== "month" || !monthlyUpgradeSupported) {
        return {
          valid: false,
          code: "seat_upgrade_unavailable",
          kind: "monthly_upgrade",
          legs: [],
          adminOnlyAllowed: isAdmin,
          supportedCadences: supportedCadences,
          prepaid24mSupported: prepaid24mSupported,
          monthlyUpgradeSupported: monthlyUpgradeSupported,
          reason: !hasActiveSub || activeCadence !== "month"
            ? "The $30 mid-cycle Observer-to-Contributor upgrade is only available on active Monthly subscriptions. Add a Contributor seat or reassign an open Contributor seat instead."
            : "The $30 mid-cycle Observer-to-Contributor upgrade is not enabled for this organization."
        };
      }
      return {
        valid: true,
        code: "ok",
        kind: "monthly_upgrade",
        legs: ["monthly_upgrade"],
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: true,
        reason: null
      };
    }

    if (actionKind === "admin_only") {
      return {
        valid: true,
        code: "admin_only_no_seats_required",
        kind: "admin_only",
        legs: [],
        adminOnlyAllowed: true,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: "Organization administrators require 0 paid seats for console administration."
      };
    }

    if (requestedCadence === "24_month") {
      if (!prepaid24mFlag) {
        return {
          valid: false,
          code: "prepaid_24m_unavailable",
          kind: hasActiveSub ? "expansion" : "initial",
          legs: [],
          adminOnlyAllowed: isAdmin,
          supportedCadences: supportedCadences,
          prepaid24mSupported: false,
          monthlyUpgradeSupported: monthlyUpgradeSupported,
          reason: "24-Month Prepaid is not enabled for this organization. Select Monthly or Annual billing."
        };
      }
      if (segment !== "standard" || volumePoints !== 0) {
        return {
          valid: false,
          code: "prepaid_24m_discount_ineligible",
          kind: hasActiveSub ? "expansion" : "initial",
          legs: [],
          adminOnlyAllowed: isAdmin,
          supportedCadences: supportedCadences,
          prepaid24mSupported: false,
          monthlyUpgradeSupported: monthlyUpgradeSupported,
          reason: "24-Month Prepaid is only available on base standard pricing without volume discounts."
        };
      }
    } else if (requestedCadence !== "month" && requestedCadence !== "year") {
      return {
        valid: false,
        code: "unsupported_cadence",
        kind: hasActiveSub ? "expansion" : "initial",
        legs: [],
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: "Unsupported billing cadence. Choose Monthly or Annual."
      };
    }

    var capByProject = new Map();
    for (var ci = 0; ci < capacities.length; ci++) {
      var capItem = capacities[ci];
      if (capItem && capItem.project_id) capByProject.set(capItem.project_id, capItem);
    }

    var totalContrib = 0;
    var totalObserver = 0;
    var contribIncreased = false;
    var contribDecreased = false;
    var observerIncreased = false;
    var observerDecreased = false;
    var assignedViolation = null;

    for (var ri = 0; ri < repos.length; ri++) {
      var r = repos[ri];
      if (!r) continue;
      var reqContrib = Number.isSafeInteger(r.capacity) ? r.capacity : 0;
      var reqObs = Number.isSafeInteger(r.overseer_capacity) ? r.overseer_capacity : 0;
      if (reqContrib < 0 || reqObs < 0 || reqContrib > 1000 || reqObs > 1000) {
        return {
          valid: false,
          code: "invalid_seat_count",
          kind: hasActiveSub ? "expansion" : "initial",
          legs: [],
          adminOnlyAllowed: isAdmin,
          supportedCadences: supportedCadences,
          prepaid24mSupported: prepaid24mSupported,
          monthlyUpgradeSupported: monthlyUpgradeSupported,
          reason: "Seat counts must be whole numbers between 0 and 1000."
        };
      }
      totalContrib += reqContrib;
      totalObserver += reqObs;
      var existingCap = r.project_id ? capByProject.get(r.project_id) : null;
      var currContrib = Number.isSafeInteger(r.currentCapacity) ? r.currentCapacity : Number(existingCap && existingCap.capacity || 0);
      var currObs = Number.isSafeInteger(r.currentOverseerCapacity) ? r.currentOverseerCapacity : Number(existingCap && existingCap.overseer_capacity || 0);
      var assignedContrib = Number.isSafeInteger(r.assigned) ? r.assigned : Number(existingCap && existingCap.assigned || 0);
      var assignedObs = Number.isSafeInteger(r.overseer_assigned) ? r.overseer_assigned : Number(existingCap && existingCap.overseer_assigned || 0);
      if (reqContrib > currContrib) contribIncreased = true;
      if (reqContrib < currContrib) contribDecreased = true;
      if (reqObs > currObs) observerIncreased = true;
      if (reqObs < currObs) observerDecreased = true;
      if (hasActiveSub && reqContrib < assignedContrib) {
        assignedViolation = "Unassign excess Contributor users on " + (r.slug || r.project_id) + " before reducing capacity below " + assignedContrib + ".";
      }
      if (hasActiveSub && reqObs < assignedObs) {
        assignedViolation = "Unassign excess Observer users on " + (r.slug || r.project_id) + " before reducing capacity below " + assignedObs + ".";
      }
    }

    if (totalContrib + totalObserver === 0) {
      return {
        valid: false,
        code: "zero_seats_selected",
        kind: hasActiveSub ? "expansion" : "initial",
        legs: [],
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: "Select at least 1 Contributor or Observer seat before starting checkout. Organization administrators require 0 seats for admin-only access."
      };
    }

    if (!hasActiveSub) {
      var initLegs = [];
      if (totalContrib > 0) initLegs.push("contributor");
      if (totalObserver > 0) initLegs.push("overseer");
      return {
        valid: true,
        code: "ok",
        kind: "initial",
        purchaseShape: totalContrib > 0 && totalObserver > 0 ? "mixed" : (totalContrib > 0 ? "contributor_only" : "observer_only"),
        legs: initLegs,
        effectiveCadence: requestedCadence,
        totalContributorSeats: totalContrib,
        totalObserverSeats: totalObserver,
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: null
      };
    }

    var cadenceChanged = requestedCadence !== activeCadence;
    if (assignedViolation) {
      return {
        valid: false,
        code: "active_assignments_exceed_capacity",
        kind: "renewal",
        legs: [],
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: assignedViolation
      };
    }

    if (cadenceChanged || contribDecreased || observerDecreased) {
      var renewLegs = [];
      if (contribIncreased || contribDecreased || (cadenceChanged && totalContrib > 0)) renewLegs.push("contributor");
      if (observerIncreased || observerDecreased || (cadenceChanged && totalObserver > 0)) renewLegs.push("overseer");
      return {
        valid: true,
        code: "scheduled_on_renewal",
        kind: "renewal",
        purchaseShape: renewLegs.length > 1 ? "mixed" : (renewLegs[0] === "overseer" ? "observer_only" : "contributor_only"),
        legs: renewLegs,
        effectiveCadence: requestedCadence,
        totalContributorSeats: totalContrib,
        totalObserverSeats: totalObserver,
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: "Cadence changes or seat reductions schedule at next renewal with no mid-cycle charge."
      };
    }

    var expLegs = [];
    if (contribIncreased) expLegs.push("contributor");
    if (observerIncreased) expLegs.push("overseer");
    if (expLegs.length === 0) {
      return {
        valid: false,
        code: "no_seat_change",
        kind: "expansion",
        legs: [],
        adminOnlyAllowed: isAdmin,
        supportedCadences: supportedCadences,
        prepaid24mSupported: prepaid24mSupported,
        monthlyUpgradeSupported: monthlyUpgradeSupported,
        reason: "Increase Contributor or Observer seats on at least one repository to quote an expansion."
      };
    }

    return {
      valid: true,
      code: "ok",
      kind: "increase",
      purchaseShape: expLegs.length > 1 ? "mixed" : (expLegs[0] === "overseer" ? "observer_only" : "contributor_only"),
      legs: expLegs,
      effectiveCadence: activeCadence,
      totalContributorSeats: totalContrib,
      totalObserverSeats: totalObserver,
      adminOnlyAllowed: isAdmin,
      supportedCadences: supportedCadences,
      prepaid24mSupported: prepaid24mSupported,
      monthlyUpgradeSupported: monthlyUpgradeSupported,
      reason: null
    };
  }

  // Cancellation, post-expiry retention, undo, and resubscription view helper (#978).
  function deriveBillingLifecycleView(state, nowMsInput) {
    var nowMs = typeof nowMsInput === "number" && Number.isFinite(nowMsInput) ? nowMsInput : Date.now();
    var s = state && typeof state === "object" ? state : null;
    if (!s) {
      return {
        visible: false,
        state: "unconfigured",
        badge: "No plan",
        heading: "No active subscription",
        summary: "",
        nextInvoiceNote: "",
        retentionNote: "Local Git checkouts and local .decapod/ SQLite data always stay on your machine.",
        effectiveEndDate: null,
        canUndoCancellation: false,
        canResubscribe: false,
        resubscribeReusesOrg: true
      };
    }
    var rawStatus = String(s.status || "").trim().toLowerCase();
    var paidUntilMs = typeof s.paid_until === "string" ? Date.parse(s.paid_until) : NaN;
    var endDate = Number.isFinite(paidUntilMs) ? new Date(paidUntilMs).toISOString().slice(0, 10) + " (UTC)" : null;
    var hasSeats = Number(s.quantity || 0) > 0 || Number(s.overseer_quantity || 0) > 0;
    var inv = s.renewal_inventory && typeof s.renewal_inventory === "object" ? s.renewal_inventory : null;
    var invItems = inv && Array.isArray(inv.items) ? inv.items : [];
    var invAutoRenewOff = invItems.length > 0 && invItems.every(function (it) { return it && (it.state === "auto_renew_off" || it.state === "canceled"); });
    var cancelAtPeriodEnd = Boolean(s.cancel_at_period_end === true || invAutoRenewOff);
    var cancelPending = Boolean(
      s.cancel_pending === true ||
      s.cancellation_pending === true ||
      (s.pending_order && String(s.pending_order.kind || "").toLowerCase() === "cancel") ||
      (cancelAtPeriodEnd && inv && (inv.status === "stale" || inv.status === "unavailable"))
    );
    var isExpired = rawStatus === "canceled" || rawStatus === "expired" || rawStatus === "incomplete_expired" ||
      (Number.isFinite(paidUntilMs) && paidUntilMs <= nowMs && hasSeats);

    var retentionBase = "What survives: your local Git checkout and local .decapod/ SQLite store stay on your machine and remain readable offline. Hosted cloud paid reads stop when the current paid period expires; export or pull any needed records beforehand.";

    if (isExpired) {
      return {
        visible: true,
        state: "expired",
        badge: "Subscription ended",
        heading: "Hosted subscription expired",
        summary: "Hosted cloud paid reads stopped" + (endDate ? (" on " + endDate) : " at period expiry") + ". Existing organization membership and enrolled repository records remain intact.",
        nextInvoiceNote: "Next invoice: $0 (no renewal scheduled).",
        retentionNote: retentionBase + " Resubscribing reuses this same organization with zero duplicate workspace creation and honors your current membership.",
        effectiveEndDate: endDate,
        canUndoCancellation: false,
        canResubscribe: true,
        resubscribeReusesOrg: true
      };
    }

    if (cancelPending) {
      return {
        visible: true,
        state: "cancellation_pending",
        badge: "Cancellation syncing",
        heading: "Cancellation update awaiting provider confirmation",
        summary: "A subscription cancellation or renewal update is still reconciling with billing. Refresh status before making another change" + (endDate ? (" (current paid period ends " + endDate + ")") : "") + ".",
        nextInvoiceNote: "Next invoice: pending reconciliation.",
        retentionNote: retentionBase,
        effectiveEndDate: endDate,
        canUndoCancellation: false,
        canResubscribe: false,
        resubscribeReusesOrg: true
      };
    }

    if (cancelAtPeriodEnd) {
      return {
        visible: true,
        state: "scheduled_cancellation",
        badge: "Cancels at period end",
        heading: "Cancellation scheduled",
        summary: "Hosted team access continues through " + (endDate || "the end of your current paid period") + ", then paid cloud reads stop automatically.",
        nextInvoiceNote: "Next invoice: $0 (no renewal scheduled).",
        retentionNote: retentionBase + " You can undo cancellation anytime before " + (endDate || "period end") + ".",
        effectiveEndDate: endDate,
        canUndoCancellation: true,
        canResubscribe: false,
        resubscribeReusesOrg: true
      };
    }

    if (hasSeats && rawStatus === "active") {
      var nextInv = inv && inv.next_invoice && typeof inv.next_invoice === "object" ? inv.next_invoice : null;
      var nextInvText = "Next invoice: active renewal scheduled" + (endDate ? (" on " + endDate) : "") + ".";
      if (nextInv && Number.isSafeInteger(nextInv.amount_cents) && nextInv.amount_cents >= 0) {
        var amtStr = "$" + (nextInv.amount_cents / 100).toFixed(2);
        nextInvText = "Next invoice: " + amtStr + (nextInv.amount_basis === "estimate_before_tax" ? " before applicable tax" : "") + (endDate ? (" on " + endDate) : "") + ".";
      }
      return {
        visible: true,
        state: "active_renewing",
        badge: "Active - auto-renew on",
        heading: "Subscription active and renewing",
        summary: "Hosted team access renews automatically" + (endDate ? (" after " + endDate) : "") + ".",
        nextInvoiceNote: nextInvText,
        retentionNote: retentionBase,
        effectiveEndDate: endDate,
        canUndoCancellation: false,
        canResubscribe: false,
        resubscribeReusesOrg: true
      };
    }

    return {
      visible: false,
      state: rawStatus || "unconfigured",
      badge: "No plan",
      heading: "No active subscription",
      summary: "",
      nextInvoiceNote: "",
      retentionNote: retentionBase,
      effectiveEndDate: endDate,
      canUndoCancellation: false,
      canResubscribe: false,
      resubscribeReusesOrg: true
    };
  }

  // Strictly redacted support diagnostic receipt builder (#979).
  // Allowlist-only fields: never emits URLs, query params, emails, tokens, handles, repo slugs, code, or Stripe/payment IDs.
  var SUPPORT_REF_RX = /^dm_ref_[a-f0-9]{16}$/;
  var ASSET_RELEASE_SAFE_RX = /^[0-9]{8}-[A-Za-z0-9._-]{1,64}$/;
  var SUPPORT_CATEGORIES = new Set(["payment_pending", "capacity_unassigned", "identity_mismatch", "sync_failure", "healthy"]);
  var SUPPORT_STAGES = new Set(["pending_activation", "checkout_return", "seat_assignment", "account_settings", "billing_settings", "workspace_sync", "identity_check"]);
  var SUPPORT_STATUSES = new Set([
    "active", "admin_approval_required", "canceled", "capacity_blocked", "checkout",
    "checkout_canceled", "checkout_expired", "code_host_link_required", "confirmed",
    "entitlement_required", "error", "healthy", "incomplete", "incomplete_expired",
    "not_found", "ok", "order_closed", "overseer_read_only", "paid", "past_due",
    "paused", "payment_pending", "pending", "prepared", "provider_link_stepup_required",
    "quoted", "ready", "registered", "registration_required", "review_required",
    "scheduled", "unavailable", "unconfigured", "unknown", "unpaid", "unpaid_subscription"
  ]);
  var SUPPORT_RECOVERY_ACTIONS = Object.freeze({
    payment_pending: "Wait for payment settlement and select Refresh status. Do not start a duplicate checkout.",
    capacity_unassigned: "Open Settings -> Seats & Access and assign an available paid seat to your account on the repository.",
    identity_mismatch: "Sign out and sign in with the verified GitHub account linked to your invitation or organization.",
    sync_failure: "Select Refresh status to recheck synchronization. If access remains blocked, share this redacted receipt with support.",
    healthy: "Account and billing state look healthy. Select Refresh if a recent update is still propagating."
  });

  function buildClientSupportReceipt(input) {
    var inp = input && typeof input === "object" ? input : {};
    var srv = inp.serverReceipt && typeof inp.serverReceipt === "object" && !Array.isArray(inp.serverReceipt) ? inp.serverReceipt : null;
    var rawRef = (srv && typeof srv.reference_id === "string" && srv.reference_id.trim()) ||
      (typeof inp.serverReference === "string" && inp.serverReference.trim()) ||
      "";
    var referenceId = SUPPORT_REF_RX.test(rawRef) ? rawRef : "dm_ref_unavailable";

    var rawCategory = String((srv && srv.category) || inp.category || "").trim().toLowerCase();
    var category = SUPPORT_CATEGORIES.has(rawCategory) ? rawCategory : "sync_failure";

    var rawStatus = String((srv && srv.status) || inp.status || "unknown").trim().toLowerCase();
    var status = SUPPORT_STATUSES.has(rawStatus) ? rawStatus : "unknown";

    var rawStage = String(inp.stage || "billing_settings").trim().toLowerCase();
    var stage = SUPPORT_STAGES.has(rawStage) ? rawStage : "billing_settings";

    var rawRelease = String(inp.assetRelease || (root.DecapodCloudFlow && root.DecapodCloudFlow.ASSET_RELEASE) || "").trim();
    var assetRelease = ASSET_RELEASE_SAFE_RX.test(rawRelease) ? rawRelease : "unknown";

    var rawTs = typeof inp.timestamp === "string" ? inp.timestamp.trim() : "";
    var tsMs = rawTs ? Date.parse(rawTs) : Date.now();
    var timestamp = Number.isFinite(tsMs) ? new Date(tsMs).toISOString() : new Date().toISOString();

    var recoveryAction = SUPPORT_RECOVERY_ACTIONS[category] || SUPPORT_RECOVERY_ACTIONS.sync_failure;

    var lines = [
      "Decapod Darkmatter Support Receipt (Redacted)",
      "support_reference: " + referenceId,
      "category: " + category,
      "stage: " + stage,
      "status: " + status,
      "asset_release: " + assetRelease,
      "timestamp: " + timestamp,
      "recovery_action: " + recoveryAction
    ];
    var copyableText = lines.join("\n");

    return {
      version: 1,
      redacted: true,
      reference_id: referenceId,
      category: category,
      stage: stage,
      status: status,
      asset_release: assetRelease,
      timestamp: timestamp,
      recovery_action: recoveryAction,
      copyable_text: copyableText
    };
  }

  // Full field-by-field verification for the published Signal fixture evidence JSON (#298).
  function validateInvestigationEvidenceRecord(data) {
    var mismatches = [];
    var missing = [];
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { valid: false, schemaMatch: false, mismatches: ["root"], missing: ["root"] };
    }
    if (data.schema !== "decapod.two-agents-film.evidence.v1") {
      return { valid: false, schemaMatch: false, mismatches: ["schema"], missing: data.schema ? [] : ["schema"] };
    }
    function checkField(path, actual, predicate) {
      if (actual === undefined || actual === null) {
        missing.push(path);
        return;
      }
      if (!predicate(actual)) {
        mismatches.push(path);
      }
    }
    checkField("provenance", data.provenance, function (v) { return typeof v === "string" && v.indexOf("Signal fixture") !== -1; });
    var know = data.remember && data.remember.knowledge;
    checkField("remember.knowledge.provenance", know && know.provenance, function (v) { return v === "file:app/health.cjs"; });
    checkField("remember.knowledge.id", know && know.id, function (v) { return v === "signal-health-cache"; });
    checkField("remember.knowledge.status", know && know.status, function (v) { return v === "active"; });
    checkField("remember.knowledge.content", know && know.content, function (v) { return typeof v === "string" && v.indexOf("Cache-Control: no-store") !== -1; });

    var testRec = data.remember && data.remember.test;
    checkField("remember.test.file", testRec && testRec.file, function (v) { return v === "test/health-contract.test.cjs"; });
    checkField("remember.test.sha256", testRec && testRec.sha256, function (v) { return v === "2557175728e5234e9b76537a6530059d92de184e4cc99e248729e39633cfa0bb"; });
    checkField("remember.test.assertion", testRec && testRec.assertion, function (v) {
      return typeof v === "string" && v.toLowerCase().indexOf("cache-control") !== -1 && v.indexOf("no-store") !== -1;
    });

    var red = data.prove && data.prove.red;
    checkField("prove.red.commit", red && red.commit, function (v) { return v === "4b74e39282f05eab17871f33211137a158d3fefb"; });
    checkField("prove.red.status", red && red.status, function (v) { return v === "fail"; });
    checkField("prove.red.publication_ready", red && red.publication_ready, function (v) { return v === false; });
    checkField("prove.red.test_excerpt", red && red.test_excerpt, function (v) {
      var joined = Array.isArray(v) ? v.join("\n") : (typeof v === "string" ? v : "");
      return joined.indexOf("no-store") !== -1;
    });

    var green = data.prove && data.prove.green;
    checkField("prove.green.commit", green && green.commit, function (v) { return v === "cf8a1c575227deb1d4fb721e9695c63045bf66fa"; });
    checkField("prove.green.status", green && green.status, function (v) { return v === "ok"; });
    checkField("prove.green.publication_ready", green && green.publication_ready, function (v) { return v === true; });
    checkField("prove.green.checks", green && green.checks, function (v) { return v === 196; });

    var ship = data.ship;
    checkField("ship.verified_head", ship && ship.verified_head, function (v) { return v === "cf8a1c575227deb1d4fb721e9695c63045bf66fa"; });
    checkField("ship.merge_commit", ship && ship.merge_commit, function (v) { return v === "0183b1e8cf1615a8785455470d60f2e045cebe6c"; });
    if (ship && ship.merge_commit && ship.verified_head && ship.merge_commit === ship.verified_head) {
      mismatches.push("ship.merge_commit_distinct_from_verified_head");
    }
    checkField("ship.merged_state", ship && ship.merged_state, function (v) { return v === "MERGED"; });
    var comp = ship && ship.completion;
    checkField("ship.completion.status", comp && comp.status, function (v) { return v === "ok"; });
    checkField("ship.completion.basis", comp && comp.basis, function (v) { return v === "historical_validation"; });
    checkField("ship.completion.candidate", comp && comp.candidate, function (v) { return ship && v === ship.verified_head; });
    if (data.deployment !== undefined && data.deployment !== null) {
      mismatches.push("deployment");
    }
    if (ship && ship.deployment !== undefined && ship.deployment !== null) {
      mismatches.push("ship.deployment");
    }

    return {
      valid: mismatches.length === 0 && missing.length === 0,
      schemaMatch: true,
      mismatches: mismatches,
      missing: missing
    };
  }

  function hostedProfileSyncDue(record, accountId, nowMs) {
    if (typeof accountId !== "string" || !accountId) return false;
    if (!record || typeof record !== "object" || record.account_id !== accountId) return true;
    var at = Number(record.at);
    if (!Number.isFinite(at)) return true;
    return nowMs - at >= HOSTED_PROFILE_SYNC_INTERVAL_MS || nowMs < at;
  }

  var CATEGORY_LABELS = {
    network_transfer: "Network transfer",
    compute_operations: "Compute & operations",
    retained_data: "Retained data",
    request_pressure: "Request traffic"
  };

  var TAB_NAMES = ["darkmatter", "preferences", "control-plane", "overview", "repositories", "seats", "people", "billing", "usage", "settings", "audit"];
  var USAGE_STALE_SECONDS = 900;

  var LIFECYCLE_STATES = Object.freeze([
    "unresolved_identity",
    "unauthenticated",
    "resolving_context",
    "enrollment_needed",
    "ready",
    "denied_or_revoked",
    "recoverable_unavailable"
  ]);

  function mapBootStateToLifecycleState(bootState) {
    if (bootState === "unauthenticated_preview" || bootState === "unauthenticated") return "unauthenticated";
    if (bootState === "resolving_repo_context" || bootState === "resolving_context") return "resolving_context";
    if (bootState === "enrollment_needed") return "enrollment_needed";
    if (bootState === "ready") return "ready";
    if (bootState === "denied_revoked" || bootState === "denied_or_revoked" || bootState === "identity_stepup") return "denied_or_revoked";
    if (bootState === "recoverable_unavailable") return "recoverable_unavailable";
    return "unresolved_identity";
  }

  function createObservationPipeline() {
    var scopeEpoch = 0;
    var requestSeq = 0;
    var frozen = false;
    var inFlight = new Map();
    var cacheStore = new Map();
    var latestDigestByKey = new Map();
    var latestSeqByKey = new Map();
    var stats = {
      coalescedReadCount: 0,
      deduplicatedObservationCount: 0,
      staleFencedCount: 0,
      duplicateReadCount: 0
    };
    var connection = {
      status: "live",
      consecutiveFailures: 0,
      retryAfterMs: 0,
      lastVerifiedAt: null,
      lastErrorCode: null
    };

    function computeDigest(val) {
      if (!val || typeof val !== "object") return String(val || "");
      var src = val.source && typeof val.source === "object" ? val.source : {};
      var sum = val.summary && typeof val.summary === "object" ? val.summary : {};
      var tasksLen = Array.isArray(val.tasks) ? val.tasks.length : 0;
      var eventsLen = Array.isArray(val.events) ? val.events.length : 0;
      var compsLen = Array.isArray(val.components) ? val.components.length : 0;
      var edgesLen = Array.isArray(val.edges) ? val.edges.length : 0;
      var revsLen = Array.isArray(val.revisions) ? val.revisions.length : 0;
      return [
        String(src.repository || val.repository || ""),
        String(src.watermark || ""),
        String(val.commit_sha || val.selected_rev || ""),
        String(val.tree_sha || ""),
        String(tasksLen),
        String(eventsLen),
        String(Number(sum.tasks_done || 0)),
        sum.tasks_verified_done == null ? "null" : String(Number(sum.tasks_verified_done)),
        String(Number(sum.active_agents || 0)),
        String(compsLen),
        String(edgesLen),
        String(revsLen)
      ].join("|");
    }

    function makeKey(orgId, repoId, kind, rev) {
      return [String(orgId || ""), String(repoId || ""), String(kind || "snapshot"), String(rev || "latest")].join(":");
    }

    function execute(params, fetcher) {
      var p = params || {};
      var key = makeKey(p.orgId, p.repoId, p.kind, p.rev);
      var myEpoch = scopeEpoch;
      if (frozen && p.forceRefresh !== true && cacheStore.has(key)) {
        stats.deduplicatedObservationCount += 1;
        return Promise.resolve({
          data: cacheStore.get(key),
          deduplicated: true,
          frozen: true,
          stale: false
        });
      }
      if (p.bypassCoalesce !== true && inFlight.has(key)) {
        stats.coalescedReadCount += 1;
        return inFlight.get(key);
      }
      var mySeq = ++requestSeq;
      latestSeqByKey.set(key, mySeq);
      var rawPromise;
      try {
        rawPromise = Promise.resolve(fetcher());
      } catch (syncErr) {
        rawPromise = Promise.reject(syncErr);
      }
      var promise = rawPromise
        .then(function (data) {
          if (myEpoch !== scopeEpoch) {
            stats.staleFencedCount += 1;
            return { data: null, stale: true, deduplicated: false, fencedReason: "scope_epoch_changed" };
          }
          if ((latestSeqByKey.get(key) || 0) > mySeq) {
            stats.staleFencedCount += 1;
            return {
              data: cacheStore.has(key) ? cacheStore.get(key) : null,
              stale: true,
              deduplicated: false,
              fencedReason: "superseded_by_newer_request"
            };
          }
          connection.status = "live";
          connection.consecutiveFailures = 0;
          connection.retryAfterMs = 0;
          connection.lastErrorCode = null;
          connection.lastVerifiedAt = new Date().toISOString();
          var digest = computeDigest(data);
          var prevDigest = latestDigestByKey.get(key);
          if (prevDigest && prevDigest === digest && cacheStore.has(key)) {
            stats.deduplicatedObservationCount += 1;
            return { data: cacheStore.get(key), stale: false, deduplicated: true, digest: digest };
          }
          latestDigestByKey.set(key, digest);
          cacheStore.set(key, data);
          return { data: data, stale: false, deduplicated: false, digest: digest };
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") throw err;
          var status = err && typeof err.status === "number" ? err.status : 0;
          if (status === 401 || status === 403) {
            purgeAll("auth_revoked");
          } else if (myEpoch === scopeEpoch) {
            connection.consecutiveFailures += 1;
            var retrySec = err && Number.isFinite(err.retryAfterSec) ? Number(err.retryAfterSec) : 0;
            var backoffMs = Math.min(30000, 1000 * Math.pow(2, Math.min(5, connection.consecutiveFailures - 1)));
            connection.retryAfterMs = Math.max(backoffMs, retrySec * 1000);
            connection.status = "reconnecting";
            connection.lastErrorCode = String((err && (err.code || err.message)) || "transient_unavailable");
          }
          throw err;
        })
        .finally(function () {
          if (inFlight.get(key) === promise) {
            inFlight.delete(key);
          }
        });
      if (p.bypassCoalesce !== true) {
        inFlight.set(key, promise);
      }
      return promise;
    }

    function purgeRepo(repoId) {
      var target = ":" + String(repoId || "") + ":";
      var removed = 0;
      cacheStore.forEach(function (_v, k) {
        if (k.indexOf(target) !== -1) {
          cacheStore.delete(k);
          removed += 1;
        }
      });
      latestDigestByKey.forEach(function (_v, k) {
        if (k.indexOf(target) !== -1) latestDigestByKey.delete(k);
      });
      latestSeqByKey.forEach(function (_v, k) {
        if (k.indexOf(target) !== -1) latestSeqByKey.set(k, ++requestSeq);
      });
      inFlight.forEach(function (_v, k) {
        if (k.indexOf(target) !== -1) inFlight.delete(k);
      });
      return removed;
    }

    function purgeAll() {
      scopeEpoch += 1;
      requestSeq += 1;
      frozen = false;
      inFlight.clear();
      cacheStore.clear();
      latestDigestByKey.clear();
      latestSeqByKey.clear();
      connection.status = "live";
      connection.consecutiveFailures = 0;
      connection.retryAfterMs = 0;
      connection.lastErrorCode = null;
      connection.lastVerifiedAt = null;
      return scopeEpoch;
    }

    return {
      execute: execute,
      getCached: function (params) {
        var p = params || {};
        return cacheStore.get(makeKey(p.orgId, p.repoId, p.kind, p.rev)) || null;
      },
      setFrozen: function (next) { frozen = Boolean(next); return frozen; },
      isFrozen: function () { return frozen; },
      purgeRepo: purgeRepo,
      purgeAll: purgeAll,
      getConnectionState: function () { return Object.assign({}, connection); },
      getStats: function () {
        return {
          scopeEpoch: scopeEpoch,
          requestSeq: requestSeq,
          frozen: frozen,
          inFlightSize: inFlight.size,
          cacheSize: cacheStore.size,
          coalescedReadCount: stats.coalescedReadCount,
          deduplicatedObservationCount: stats.deduplicatedObservationCount,
          staleFencedCount: stats.staleFencedCount,
          duplicateReadCount: stats.duplicateReadCount
        };
      }
    };
  }

  function createLoadingUsageObservation(ctx) {
    return {
      state: "loading",
      reason: "loading",
      orgId: ctx && ctx.cloudOrgId ? ctx.cloudOrgId : null,
      sessionEpoch: ctx && typeof ctx.sessionEpoch === "number" ? ctx.sessionEpoch : 0,
      generation: ctx && typeof ctx.generation === "number" ? ctx.generation : 0,
      measuredCount: 0,
      breachedCount: 0,
      activeAlertsCount: 0,
      observedAt: null,
      correlationId: null
    };
  }

  function isValidUsageMetric(metric) {
    if (!metric || typeof metric !== "object" || Array.isArray(metric)) return false;
    var name = typeof metric.key === "string" && metric.key.trim()
      ? metric.key.trim()
      : (typeof metric.metric === "string" ? metric.metric.trim() : "");
    if (!name) return false;
    return isMeasuredUsageCount(metric.used) && isMeasuredUsageCount(metric.effective_limit);
  }

  function isMeasuredUsageCount(value) {
    if (typeof value === "string") {
      var amount = Number(value);
      if (String(amount) !== value) return false;
      value = amount;
    }
    return Number.isSafeInteger(value) && value >= 0;
  }

  function isMetricBreached(metric) {
    if (!metric || typeof metric !== "object") return false;
    if (metric.breached === true) return true;
    var state = typeof metric.alert_state === "string" ? metric.alert_state.toLowerCase() : "";
    if (state === "warning" || state === "critical" || state === "blocked" || state === "breached") return true;
    var used = Number(metric.used);
    var limit = Number(metric.effective_limit);
    if (limit === 0) return used > 0;
    if (Number.isFinite(used) && Number.isFinite(limit) && limit > 0) {
      if (used >= limit) return true;
      var warnPct = Number(metric.warning_pct);
      if (Number.isFinite(warnPct) && warnPct > 0 && ((used * 100) / limit) >= warnPct) return true;
    }
    return false;
  }

  function formatMeasurementAge(ageSeconds) {
    var sec = Number(ageSeconds);
    if (!Number.isFinite(sec) || sec < 0) return "recently";
    if (sec < 60) return "<1m ago";
    if (sec < 3600) return Math.floor(sec / 60) + "m ago";
    if (sec < 86400) return Math.floor(sec / 3600) + "h ago";
    return Math.floor(sec / 86400) + "d ago";
  }

  function isUsageSnapshotIncomplete(snap) {
    if (!snap || typeof snap !== "object") return false;
    if (typeof snap.freshness === "string" && snap.freshness.toLowerCase() === "unmeasured") return true;
    var cov = snap.measurement_coverage;
    if (cov && typeof cov === "object" && !Array.isArray(cov)) {
      var funded = Number(cov.repositories_funded);
      var reconciled = Number(cov.repositories_reconciled);
      if (Number.isFinite(funded) && funded > 0 && Number.isFinite(reconciled) && reconciled < funded) {
        return true;
      }
    }
    return false;
  }

  function isUsageSnapshotStale(snap, currentNowSec) {
    if (!snap || typeof snap !== "object") return false;
    if (snap.stale === true || snap.is_stale === true) return true;
    if (typeof snap.freshness === "string" && snap.freshness.toLowerCase() === "stale") return true;
    if (Number.isFinite(Number(snap.measurement_age_seconds)) && Number(snap.measurement_age_seconds) > USAGE_STALE_SECONDS) return true;
    if (Number.isFinite(Number(snap.age_seconds)) && Number(snap.age_seconds) > USAGE_STALE_SECONDS) return true;
    var rawTs = typeof snap.reconciled_at === "string"
      ? snap.reconciled_at
      : (typeof snap.observed_at === "string" ? snap.observed_at : (typeof snap.updated_at === "string" ? snap.updated_at : null));
    if (rawTs) {
      var parsedMs = Date.parse(rawTs);
      if (Number.isFinite(parsedMs) && ((currentNowSec * 1000) - parsedMs) > (USAGE_STALE_SECONDS * 1000)) {
        return true;
      }
    }
    return false;
  }

  function deriveUsageObservation(ctx, snap, error, currentNowSec) {
    var nowUnix = typeof currentNowSec === "number" ? currentNowSec : Math.floor(Date.now() / 1000);
    var reconciledAt = snap && typeof snap.reconciled_at === "string" && snap.reconciled_at ? snap.reconciled_at : null;
    var ageSeconds = null;
    if (snap && Number.isFinite(Number(snap.measurement_age_seconds))) {
      ageSeconds = Number(snap.measurement_age_seconds);
    } else if (reconciledAt) {
      var recMs = Date.parse(reconciledAt);
      if (Number.isFinite(recMs)) ageSeconds = Math.max(0, Math.floor(((nowUnix * 1000) - recMs) / 1000));
    }
    var base = {
      orgId: ctx && ctx.cloudOrgId ? ctx.cloudOrgId : null,
      sessionEpoch: ctx && typeof ctx.sessionEpoch === "number" ? ctx.sessionEpoch : 0,
      generation: ctx && typeof ctx.generation === "number" ? ctx.generation : 0,
      measuredCount: 0,
      breachedCount: 0,
      activeAlertsCount: 0,
      observedAt: snap && (snap.observed_at || snap.updated_at) ? (snap.observed_at || snap.updated_at) : null,
      reconciledAt: reconciledAt,
      measurementAgeSeconds: ageSeconds,
      freshness: snap && typeof snap.freshness === "string" ? snap.freshness.toLowerCase() : null,
      measurementCoverage: snap && snap.measurement_coverage && typeof snap.measurement_coverage === "object" && !Array.isArray(snap.measurement_coverage)
        ? snap.measurement_coverage
        : null,
      correlationId: error && typeof error.correlationId === "string" ? error.correlationId : null
    };
    if (error) {
      var reason = "fetch_failed";
      if (error.message === "invalid_response") reason = "invalid_payload";
      if (error.status === 409 && (error.message === "placement_not_ready" || error.message === "placement_generation_stale")) {
        reason = "organization_unavailable";
      }
      return Object.assign(base, { state: "unavailable", reason: reason });
    }
    if (!snap || typeof snap !== "object" || Array.isArray(snap) || !Array.isArray(snap.metrics)) {
      return Object.assign(base, { state: "unavailable", reason: "invalid_payload" });
    }
    var validMetrics = snap.metrics.filter(isValidUsageMetric);
    if (snap.metrics.length > 0 && validMetrics.length !== snap.metrics.length) {
      return Object.assign(base, { state: "unavailable", reason: "invalid_payload" });
    }
    if (validMetrics.length === 0) {
      return Object.assign(base, { state: "unavailable", reason: "empty_metrics" });
    }
    var alerts = Array.isArray(snap.alerts) ? snap.alerts : [];
    var activeAlerts = alerts.filter(function (a) { return a && (a.state === "pending" || a.state === "dispatched"); });
    var breachedMetrics = validMetrics.filter(isMetricBreached);
    base.measuredCount = validMetrics.length;
    base.breachedCount = breachedMetrics.length;
    base.activeAlertsCount = activeAlerts.length;

    if (isUsageSnapshotIncomplete(snap)) {
      var incReason = (typeof snap.freshness === "string" && snap.freshness.toLowerCase() === "unmeasured")
        ? "unmeasured"
        : "partial_coverage";
      return Object.assign(base, { state: "incomplete", reason: incReason });
    }
    if (isUsageSnapshotStale(snap, nowUnix)) {
      return Object.assign(base, { state: "stale", reason: "stale" });
    }
    if (activeAlerts.length > 0 || breachedMetrics.length > 0) {
      return Object.assign(base, {
        state: "action_needed",
        reason: activeAlerts.length > 0 ? "active_alerts" : "breached_metrics"
      });
    }
    return Object.assign(base, { state: "measured_healthy", reason: null });
  }

  function hasCompatibleFlow(candidate) {
    return Boolean(
      candidate &&
      candidate.CONTRACT_VERSION === 1 &&
      typeof candidate.isAllowedSiteOrigin === "function" &&
      typeof candidate.isTrustedApiOrigin === "function" &&
      typeof candidate.isTrustedAuthUrl === "function" &&
      typeof candidate.isAllowedCheckoutUrl === "function" &&
      typeof candidate.isSupportedApiContractVersion === "function" &&
      typeof candidate.checkPageCoherence === "function" &&
      typeof candidate.scrubSensitiveLocation === "function" &&
      typeof candidate.createCoherenceChannel === "function" &&
      typeof candidate.parseOrgSlug === "function" &&
      typeof candidate.parseAdminRoute === "function" &&
      typeof candidate.buildAdminBrowserPath === "function" &&
      typeof candidate.listAdminOrganizations === "function" &&
      typeof candidate.resolveAdminOrganization === "function" &&
      typeof candidate.parseSafeAdminReturnParam === "function" &&
      typeof candidate.buildAdminAuthAuthorizeUrl === "function" &&
      typeof candidate.parseRepoSlug === "function" &&
      typeof candidate.buildSignupHandoffUrl === "function" &&
      typeof candidate.validateSessionRecord === "function" &&
      typeof candidate.hasHostileFragmentTokens === "function" &&
      typeof candidate.listVerifiedProviders === "function" &&
      typeof candidate.hasVerifiedProvider === "function" &&
      typeof candidate.discoverRuntimeConfig === "function" &&
      typeof candidate.randomSecret === "function" &&
      typeof candidate.sha256Base64Url === "function"
    );
  }

  function isValidProfile(p, flowApi) {
    if (!p || typeof p !== "object" || Array.isArray(p) || !hasCompatibleFlow(flowApi)) return false;
    if (p.contractVersion !== undefined && p.contractVersion !== flowApi.CONTRACT_VERSION) return false;
    if (!flowApi.isTrustedApiOrigin(p.projectOrigin) || !flowApi.isTrustedApiOrigin(p.apiOrigin)) return false;
    if (!flowApi.isTrustedAuthUrl(p.authBaseUrl)) return false;
    return typeof p.publishableKey === "string" && p.publishableKey.length > 0;
  }

  function createAdminController(deps) {
    var d = deps || {};
    var flow = Object.prototype.hasOwnProperty.call(d, "flow") ? d.flow : root.DecapodCloudFlow;
    var darkmatterApi = Object.prototype.hasOwnProperty.call(d, "darkmatter") ? d.darkmatter : root.Darkmatter;
    var darkmatterPollIntervalMs = typeof d.darkmatterPollIntervalMs === "number"
      ? d.darkmatterPollIntervalMs
      : (d.document ? 0 : 15000);
    var doc = d.document || root.document;
    var win = d.window || (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
    var winLocation = d.location || root.location;
    var winHistory = d.history || (typeof history !== "undefined" ? history : null);
    var storage = d.sessionStorage || (typeof sessionStorage !== "undefined" ? sessionStorage : null);
    var fetchFn = d.fetch || (typeof fetch !== "undefined" ? fetch.bind(root) : null);
    var rawNavigateFn = d.navigateFn || function (url) { winLocation.assign(url); };
    var nowSec = d.nowSec || function () { return Math.floor(Date.now() / 1000); };
    var sleepFn = typeof d.sleepFn === "function" ? d.sleepFn : null;
    var confirmActionFn = typeof d.confirmAction === "function" ? d.confirmAction : null;
    var setTimeoutFn = typeof d.setTimeoutFn === "function"
      ? d.setTimeoutFn
      : (typeof d.setTimeout === "function"
        ? d.setTimeout
        : function (fn, ms) { return setTimeout(fn, ms); });
    var clearTimeoutFn = typeof d.clearTimeoutFn === "function"
      ? d.clearTimeoutFn
      : (typeof d.clearTimeout === "function"
        ? d.clearTimeout
        : function (id) { return clearTimeout(id); });

    var flowOk = hasCompatibleFlow(flow);
    var profile = d.initialProfile ? (isValidProfile(d.initialProfile, flow) ? d.initialProfile : null) : null;
    var invalidInitialProfile = Boolean(d.initialProfile && !profile);
    var skewBlocked = !flowOk || invalidInitialProfile;
    var skewReason = !flowOk ? "incompatible_cloud_flow" : (invalidInitialProfile ? "untrusted_profile" : null);
    var session = null;
    var currentUser = null;
    var accountSnapshot = null;
    var accountSnapshotBootEpoch = 0;
    var requestedTeamOptions = false;
    var sharingActor = null;
    var sharingEligibility = "unknown";
    var sharingRefresh = null;
    var sharingPrompt = null;
    var teamSharingDisclosureOpen = false;
    var sharingSessionInvalidated = false;
    var inMemoryProviderToken = null;
    var inMemoryProviderTokenHasRepoScope = false;
    var pendingStepupProvider = null;
    // GitHub provider token from the latest hosted PKCE exchange, held in
    // memory only for one best-effort profile sync, then dropped.
    var pendingProfileSyncProviderToken = null;
    var profileSyncAfterSignIn = false;

    var githubAccountId = null;
    var githubProviderSubject = null;
    var githubTokenExpires = 0;
    function setProviderToken(token, expiresAt, user) {
      var accountId = user.id;
      githubProviderSubject = githubSubject(user);
      if (!githubProviderSubject) return;
      githubAccountId = accountId;
      githubTokenExpires = expiresAt;
      if (typeof token !== "string" || !token) return;
      inMemoryProviderToken = token;
      inMemoryProviderTokenHasRepoScope = true;
      governanceConsentRenewal = null;
      if (profile && profile.projectOrigin) {
        storeSet("gh_source_session", {
          version: 1,
          origin: profile.projectOrigin,
          token: token,
          github_account_id: accountId,
          github_subject: githubProviderSubject,
          has_repo_scope: inMemoryProviderTokenHasRepoScope,
          expires_at: Number.isSafeInteger(expiresAt) ? expiresAt : ((session && session.expires_at) || (nowSec() + 3600))
        });
      }
    }

    function clearProviderToken() {
      githubAccountId = null;
      githubProviderSubject = null;
      githubTokenExpires = 0;
      inMemoryProviderToken = null;
      inMemoryProviderTokenHasRepoScope = false;
      storeRemove("gh_source_session");
      if (gitView) gitView.sync();
      if (cloudAdapter && typeof cloudAdapter.resetGitAccess === "function") {
        try { cloudAdapter.resetGitAccess("provider_token_cleared"); } catch (_) {}
      }
      var st = darkmatterHandle && darkmatterHandle.workspace && darkmatterHandle.workspace.store;
      if (st && typeof st.clearGitObservation === "function") {
        try { st.clearGitObservation("provider_token_cleared"); } catch (_) {}
      }
    }

    function restoreProviderToken(user) {
      if (!session || !profile || !profile.projectOrigin) {
        clearProviderToken();
        return;
      }
      var saved = storeGet("gh_source_session", 4096);
      if (!saved || saved.version !== 1 || saved.origin !== profile.projectOrigin || saved.has_repo_scope !== true ||
          saved.github_account_id !== user.id || !saved.github_subject || saved.github_subject !== githubSubject(user) ||
          typeof saved.token !== "string" || !saved.token ||
          !Number.isSafeInteger(saved.expires_at) || saved.expires_at <= nowSec() + 15) {
        storeRemove("gh_source_session");
        return;
      }
      githubAccountId = saved.github_account_id;
      githubProviderSubject = saved.github_subject;
      githubTokenExpires = saved.expires_at;
      inMemoryProviderToken = saved.token;
      inMemoryProviderTokenHasRepoScope = Boolean(saved.has_repo_scope);
    }

    var routeMode = "query";
    var requestedOrgLocator = null;
    var activeOrg = null;
    var adminOrgs = [];
    var orgProjects = [];
    var projectStates = new Map();
    var lastCapacities = [];
    var billingStateSnapshot = null;
    var billingStateOrgId = null;
    var billingReady = false;
    var billingSectionLoaded = false;
    var pendingBillingOrder = null;
    var billingGenerationByOrg = new Map();
    var billingCommittedGenerationByOrg = new Map();
    var billingSnapshotVersionByOrg = new Map();
    var billingGlobalGeneration = 0;
    var cloudAdapterCapabilityKey = null;
    var orgProjectsLoading = false;
    var overagePolicyState = { status: "unknown", orgId: null, policy: null };
    var observerRequestInFlight = false;
    var observerRequestGen = 0;
    var observerRequestStatusByTarget = new Map();
    var inFlightSeatUpgrades = new Set();
    var confirmedUpgradeOrders = new Set();
    var settledOverseerOrders = new Set();
    var overseerCheckoutReqIdByOrder = new Map();
    var activeMixedOrderSummary = null;
    var activePendingBatchState = null;
    var lastSupportReceipt = null;
    var lastSupportReference = null;
    var repoSnapshotCacheByProject = new Map();
    var orgMembersCache = [];
    var orgAdminsCache = [];

    var initialHasDarkmatterDom = Boolean(
      doc && typeof doc.getElementById === "function" &&
      (doc.getElementById("dm-stage-host") || doc.getElementById("admin-darkmatter-mount"))
    );
    var activeTab = initialHasDarkmatterDom ? "darkmatter" : "repositories";
    var settingsDrawerOpen = false;
    var onboardingDrawerOpen = false;
    var pickerPreviousInput = null;
    var userSelectedTab = false;
    var selectedRepoProjectId = null;
    var contributorOnlyMode = false;
    var darkmatterHandle = null;
    var darkmatterContextKey = null;
    var darkmatterMountedMode = null;
    var cloudAdapter = null;
    var previewAdapter = null;
    var previewAdapterEstate = "";
    var activePreviewEstate = "decapodlabs";
    var activePreviewRepoId = "";
    var previewEstateGeneration = 0;
    var superstructureReadyListenerBound = false;
    var loadedAdminPanels = new Set();
    var activeOrgContext = null;
    var bootPillTimer = null;
    var bootPillDelayMs = typeof d.bootPillDelayMs === "number" ? d.bootPillDelayMs : 180;
    var embeddedSettingsSubview = null;
    var filmHoverOpenTimer = null;
    var filmHoverCloseTimer = null;
    var filmPinnedByClick = false;
    var filmPointerInside = false;
    var demoHoverOpenTimer = null;
    var demoHoverCloseTimer = null;
    var demoPinnedByClick = false;
    var demoPointerInside = false;
    var copyInviteResetTimer = null;
    var managedListeners = [];
    var windowManagedListeners = [];
    var repoSidebarFilterQuery = "";
    var constellationPollTimer = null;
    var constellationLandingDoneEpoch = -1;
    var verificationReturnAccount = null;
    var constellationPollIntervalMs = typeof d.constellationPollIntervalMs === "number" ? d.constellationPollIntervalMs : 25000;
    var incomingOnboardingIntent = null;
    var incomingCheckoutReturn = null;
    var onboardingState = {
      step: "verify",
      organizationId: null,
      verifiedRepos: [],
      quote: null,
      quoteRequestId: null,
      quoteKey: null,
      quoteGen: 0,
      quoteBillingGen: 0,
      overseerQuote: null,
      overseerQuoteRequestId: null,
      overseerBusy: false,
      expiryTimer: null,
      busy: false,
      pollCancelled: false,
      pollGeneration: 0,
      continuation: null,
      checkCanceledSession: false,
      verifiedReturnTarget: null,
      reconcileState: null,
      reconcileCheckoutHint: null,
      mixedOrderStep: null,
      source: null,
      purchasePlan: null,
      purchaseQuote: null,
      purchaseQuoteKey: null,
      purchaseQuoteRequestId: null,
      purchaseQuoteGen: 0,
      purchasePendingOrder: null,
      purchaseFallbackToVerify: false,
      purchasePanelDismissed: false,
      unboundBannerDismissed: false,
      guidedEntitlement: null,
      guidedReservations: [],
      guidedTargetRepo: ""
    };
    var lifecycle = {
      bootState: "unresolved_session",
      lifecycleState: "unresolved_identity",
      bootStateHistory: ["unresolved_session"],
      lifecycleHistory: ["unresolved_identity"],
      navigationCount: 0,
      canvasMountCount: 0,
      mountCount: 0,
      canvasUnmountCount: 0,
      unmountCount: 0,
      glContextCount: 0,
      authFlashDetected: false,
      adminFlashDetected: false,
      wrongScreenFlashCount: 0,
      stateLossCount: 0,
      duplicateReadCount: 0,
      coalescedRequestCount: 0,
      deferredAdminRpcCount: 0,
      activePollCount: 0,
      protectedStateClears: 0,
      engineContract: null
    };
    var observationPipeline = createObservationPipeline();
    function publishLifecycleTelemetry() {
      lifecycle.mountCount = lifecycle.canvasMountCount;
      lifecycle.unmountCount = lifecycle.canvasUnmountCount;
      if (!d.document && typeof root !== "undefined") {
        root.__DECAPOD_PORTAL_LIFECYCLE__ = lifecycle;
      } else if (d.exposeLifecycleGlobal === true && typeof root !== "undefined") {
        root.__DECAPOD_PORTAL_LIFECYCLE__ = lifecycle;
      }
    }
    publishLifecycleTelemetry();

    function navigateFn(url) {
      lifecycle.navigationCount++;
      publishLifecycleTelemetry();
      return rawNavigateFn(url);
    }

    function getSuperstructureRuntime() {
      if (Object.prototype.hasOwnProperty.call(d, "superstructure")) return d.superstructure;
      return root.DarkmatterSuperstructure || null;
    }

    function hasUnifiedDarkmatterStage() {
      return Boolean(byId("dm-stage-host"));
    }

    function isSharedSuperstructureActive() {
      var runtime = getSuperstructureRuntime();
      return Boolean(
        (runtime && typeof runtime.mountSuperstructure === "function") ||
        (darkmatterHandle && typeof darkmatterHandle.setOptions === "function")
      );
    }

    function shouldHideLegacyTopbar() {
      return Boolean(hasUnifiedDarkmatterStage() && isSharedSuperstructureActive());
    }

    function syncLegacyTopbarVisibility() {
      var brand = byId("btn-brand");
      if (brand && hasUnifiedDarkmatterStage()) brand.title = "Explore repositories";
      var topbar = byId("admin-topbar");
      if (!topbar) return;
      if (shouldHideLegacyTopbar()) {
        topbar.hidden = true;
      } else if (currentUser && session && !skewBlocked) {
        topbar.hidden = false;
      } else if (hasUnifiedDarkmatterStage()) {
        topbar.hidden = true;
      }
      renderAccountAvatarDock();
    }

    function clearPendingRepoConsentDrafts() {
      storeRemove("pending_repo_consent_draft");
      storeRemove("pending_onboarding");
      storeRemove("pending_add_repos");
      storeRemove("onboarding_draft_selection");
    }

    function performSignOut() {
      requestedOrgLocator = null;
      storeRemove("flow");
      storeRemove("session");
      storeRemove("onboarding_checkout_target");
      storeRemove("onboarding_checkout_targets");
      storeRemove("pending_pro_overseer_step");
      storeRemove("deferred_pro_overseer_step");
      clearPendingRepoConsentDrafts();
      storeRemove("pending_user_approvals");
      lastSupportReceipt = null;
      lastSupportReference = null;
      repoSnapshotCacheByProject.clear();
      session = null;
      clearAllSessionState(true, "user_sign_out");
      transitionBootState("unauthenticated_preview");
      syncAuthGateUi();
      if (flowOk && profile) {
        coherenceChannel.broadcastAuthInvalidated(profile.projectOrigin);
      }
      setStatus("Signed out.", false);
    }

    function clearBootPillTimer() {
      if (bootPillTimer !== null) {
        clearTimeoutFn(bootPillTimer);
        bootPillTimer = null;
      }
      var pill = byId("dm-boot-pill");
      if (pill) pill.hidden = true;
    }

    function recordFlashSignals() {
      var gate = byId("admin-auth-gate");
      if (gate && gate.hidden === false &&
          (lifecycle.bootState === "unresolved_session" ||
           lifecycle.bootState === "resolving_session" ||
           lifecycle.bootState === "resolving_repo_context" ||
           lifecycle.bootState === "ready")) {
        lifecycle.authFlashDetected = true;
        lifecycle.wrongScreenFlashCount++;
      }
      if (hasUnifiedDarkmatterStage() && !settingsDrawerOpen) {
        var drawer = byId("admin-settings-drawer");
        var settingsView = byId("admin-settings-view");
        if ((drawer && drawer.hidden === false) || (settingsView && settingsView.hidden === false)) {
          lifecycle.adminFlashDetected = true;
          lifecycle.wrongScreenFlashCount++;
        }
      }
      if (lifecycle.lifecycleState === "unresolved_identity" || lifecycle.lifecycleState === "resolving_context") {
        var deniedEl = byId("admin-denied-panel");
        if (deniedEl && deniedEl.hidden === false) {
          lifecycle.wrongScreenFlashCount++;
        }
      }
    }

    function transitionBootState(nextState) {
      if (!nextState) return;
      var canonical = mapBootStateToLifecycleState(nextState);
      if (lifecycle.bootState !== nextState) {
        lifecycle.bootState = nextState;
        lifecycle.bootStateHistory.push(nextState);
      }
      if (lifecycle.lifecycleState !== canonical) {
        lifecycle.lifecycleState = canonical;
        lifecycle.lifecycleHistory.push(canonical);
      }
      var shellEl = byId("admin-app");
      if (shellEl && typeof shellEl.setAttribute === "function") {
        shellEl.setAttribute("data-lifecycle-state", canonical);
      }
      if (doc && doc.body && typeof doc.body.setAttribute === "function") {
        doc.body.setAttribute("data-lifecycle-state", canonical);
      }
      if (nextState === "resolving_session" || nextState === "resolving_repo_context") {
        clearBootPillTimer();
        var pill = byId("dm-boot-pill");
        if (pill && bootPillDelayMs > 0) {
          bootPillTimer = setTimeoutFn(function () {
            bootPillTimer = null;
            if ((lifecycle.bootState === "resolving_session" || lifecycle.bootState === "resolving_repo_context") && pill) {
              pill.hidden = false;
            }
          }, bootPillDelayMs);
        }
      } else {
        clearBootPillTimer();
      }
      recordFlashSignals();
      publishLifecycleTelemetry();
    }
    var currentTheme = (d.initialTheme === "light" || d.initialTheme === "dark") ? d.initialTheme : "dark";
    var themePreference = currentTheme;
    var accessibleGitHubReposCache = [];
    var accessibleGitHubReposLoadedEpoch = -1;
    function resolveSystemTheme() {
      try {
        if (win && typeof win.matchMedia === "function" && win.matchMedia("(prefers-color-scheme: light)").matches) {
          return "light";
        }
      } catch (_) {}
      return "dark";
    }
    var quoteDebounceMs = typeof d.quoteDebounceMs === "number" ? d.quoteDebounceMs : 220;
    var repoApprovalsMeta = new Map();
    var repoApprovalsByAccountId = new Map();
    var expQuoteTimer = null;
    var expState = {
      open: false,
      mode: null,
      seatRole: "contributor",
      projectId: null,
      repoLabel: "",
      handles: [],
      neededSeats: 0,
      verifiedRepos: [],
      quote: null,
      quoteRequestId: null,
      quoteKey: null,
      quoteGen: 0,
      quoteBillingGen: 0,
      quoteBusy: false,
      verifyBusy: false,
      submitBusy: false,
      reconcileRequired: false,
      partialBatch: null
    };
    var lastTransitionState = null;
    var limitsCooldownUntilSec = 0;
    var lastUsageVersion = null;
    var sessionEpoch = 0;
    var workspaceScopeEpoch = 0;
    var renderGeneration = 0;
    var devicesGeneration = 0;
    var sessionAbortController = null;
    var orgAbortController = null;
    var busy = false;
    var pendingActions = new Map();

    var memberCursor = null;
    var billingMemberCursor = null;
    var invitationCursor = null;
    var contributorCursor = null;
    var revokedApprovalsByProject = new Map();
    var pendingContributorApproval = null;
    var createdInvitation = null;
    var limitsSnapshot = null;
    var usageObservation = createLoadingUsageObservation(null);
    var enrollRequestId = null;
    var enrollRepoSlug = null;
    var adminRevision = 0;
    var exportedTemplate = null;
    var recoveryRevision = 0;
    var recoveryContact = null;
    var pendingModalResolve = null;
    var pendingGovernanceDeepLink = null;
    var pendingGovernanceRequests = [];
    var governanceListIncomplete = false;
    var governanceDecisionReceipts = new Map();
    var governanceDecisionBusy = new Set();
    var governanceDecisionAttempts = new Map();
    var governanceDiscovery = null;
    var governanceConsentRenewal = null;
    var governanceMfaRequired = false;
    var governanceMfaBusy = false;
    var governanceMfaEnrollment = null;

    var coherenceChannel = flowOk
      ? flow.createCoherenceChannel({
          BroadcastChannel: d.broadcastChannel,
          onSkew: function () {
            skewBlocked = true;
            skewReason = "multi_tab_release_skew";
            if (teamSharingDisclosureOpen) return;
            handleExpiredOrRevokedSession("A newer release of Darkmatter is active in another tab. Reload to continue safely.", false);
          },
          onAuthInvalidated: function (msg) {
            if (msg && msg.projectOrigin && profile && msg.projectOrigin !== profile.projectOrigin) return;
            if (teamSharingDisclosureOpen) {
              sharingSessionInvalidated = true;
              return;
            }
            handleExpiredOrRevokedSession("Signed out in another tab. Authenticate again to continue.", false);
          },
          onCheckoutEvent: function (msg) {
            if (!msg || !profile || msg.projectOrigin !== profile.projectOrigin ||
                (msg.type !== "account_history_invalidated" && !(msg.type === "fulfillment_status" && msg.state === "ready"))) return;
            refreshSharingEligibility();
          }
        })
      : { announceReady: function () {}, broadcastAuthInvalidated: function () {}, close: function () {} };

    function byId(id) {
      return doc.getElementById(id);
    }

    function siteOrigin() {
      if (flowOk && winLocation && flow.isAllowedSiteOrigin(winLocation.origin)) {
        return winLocation.origin;
      }
      return flowOk ? flow.CANONICAL_SITE_ORIGIN : "https://decapodlabs.ai";
    }

    function namespace() {
      var proj = profile ? profile.projectOrigin : (flowOk ? flow.CONTROL_PLANE_ORIGIN : "");
      return "decapod-portal:" + proj + ":";
    }

    function classifyErr(err, opts) {
      if (flowOk && typeof flow.classifyCustomerTransition === "function") {
        return flow.classifyCustomerTransition(err, opts);
      }
      return {
        kind: "action_failed",
        code: (err && err.message) || "unknown",
        title: "Action could not be completed",
        message: "Action could not be completed right now.",
        retryable: true,
        retryAfterSec: (err && Number.isSafeInteger(err.retryAfterSec)) ? err.retryAfterSec : null,
        allowDuplicateSubmit: true,
        preserveUsageView: false,
        preserveCheckoutContinuation: false,
        requiresRefreshReconcile: false
      };
    }

    function storeGet(key, limit) {
      if (!storage) return null;
      var raw = storage.getItem(namespace() + key);
      if (raw === null || raw.length > (limit || 24576)) return null;
      try {
        return JSON.parse(raw);
      } catch (_) {
        return null;
      }
    }

    function storeSet(key, value) {
      if (!storage) return;
      storage.setItem(namespace() + key, JSON.stringify(value));
    }

    function storeRemove(key) {
      if (!storage) return;
      storage.removeItem(namespace() + key);
    }

    function setStatus(text, isError) {
      var el = byId("admin-status");
      if (!el) return;
      if (!text) {
        el.textContent = "";
        el.hidden = true;
        el.classList.remove("is-error");
        return;
      }
      el.textContent = text;
      el.classList.toggle("is-error", Boolean(isError));
      el.hidden = false;
    }

    function setBanner(kind, title, note) {
      var banner = byId("admin-route-banner");
      var titleEl = byId("admin-route-banner-title");
      var noteEl = byId("admin-route-banner-note");
      if (!banner || !titleEl || !noteEl) return;
      if (!kind) {
        banner.hidden = true;
        titleEl.textContent = "";
        noteEl.textContent = "";
        return;
      }
      banner.classList.toggle("is-invalid", kind === "invalid");
      titleEl.textContent = title;
      noteEl.textContent = note || "";
      banner.hidden = false;
    }

    function makeRequestId() {
      return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : flow.randomSecret();
    }

    function formatSupportRef(err, fallbackId) {
      var ref = (err && typeof err.correlationId === "string" && err.correlationId) ||
        (typeof fallbackId === "string" && fallbackId ? fallbackId : null);
      return ref ? "Ref: " + ref : "";
    }

    function createAbortError() {
      var err = new Error("aborted");
      err.name = "AbortError";
      return err;
    }

    function resetSessionAbortController() {
      if (sessionAbortController) {
        try { sessionAbortController.abort(); } catch (_) {}
      }
      sessionAbortController = typeof AbortController === "function" ? new AbortController() : null;
      return sessionAbortController;
    }

    function resetOrgAbortController() {
      if (orgAbortController) {
        try { orgAbortController.abort(); } catch (_) {}
      }
      orgAbortController = typeof AbortController === "function" ? new AbortController() : null;
      return orgAbortController;
    }

    function abortAllInFlight() {
      if (orgAbortController) {
        try { orgAbortController.abort(); } catch (_) {}
        orgAbortController = null;
      }
      if (sessionAbortController) {
        try { sessionAbortController.abort(); } catch (_) {}
        sessionAbortController = null;
      }
    }

    function createLinkedSignal(timeoutMs, parentSignal) {
      var timeoutSig = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : null;
      if (!parentSignal) return { signal: timeoutSig, cleanup: function () {} };
      if (!timeoutSig) return { signal: parentSignal, cleanup: function () {} };
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.any === "function") {
        return { signal: AbortSignal.any([timeoutSig, parentSignal]), cleanup: function () {} };
      }
      if (typeof AbortController !== "function") return { signal: parentSignal, cleanup: function () {} };
      var ctrl = new AbortController();
      function onAbort() {
        try { ctrl.abort(); } catch (_) {}
      }
      if (parentSignal.aborted || timeoutSig.aborted) {
        onAbort();
        return { signal: ctrl.signal, cleanup: function () {} };
      }
      parentSignal.addEventListener("abort", onAbort, { once: true });
      timeoutSig.addEventListener("abort", onAbort, { once: true });
      return {
        signal: ctrl.signal,
        cleanup: function () {
          try { parentSignal.removeEventListener("abort", onAbort); } catch (_) {}
          try { timeoutSig.removeEventListener("abort", onAbort); } catch (_) {}
        }
      };
    }

    function isAdminRevocationError(error) {
      return Boolean(error && (
        error.status === 403 ||
        error.message === "admin_required" ||
        error.message === "organization_access_denied" ||
        error.message === "admin_revoked" ||
        error.message === "forbidden"
      ));
    }

    function isRevisionConflictError(error) {
      return Boolean(error && (
        error.status === 409 ||
        error.message === "revision_conflict" ||
        error.message === "conflict" ||
        error.message === "stale_revision"
      ));
    }

    function isActiveContext(ctx) {
      return Boolean(
        ctx &&
        !skewBlocked &&
        ctx.sessionEpoch === sessionEpoch &&
        ctx.generation === renderGeneration &&
        (!ctx.signal || !ctx.signal.aborted) &&
        activeOrg &&
        ctx.cloudOrgId === activeOrg.cloud_org_id &&
        currentUser &&
        ctx.actor === currentUser.id &&
        session &&
        ctx.bearer === session.access_token &&
        profile &&
        flow.validateSessionRecord(session, profile.projectOrigin, nowSec())
      );
    }

    function resolveConfirmModal(accepted) {
      var modal = byId("admin-confirm-modal");
      if (modal) modal.hidden = true;
      var resolver = pendingModalResolve;
      pendingModalResolve = null;
      if (typeof resolver === "function") resolver(Boolean(accepted));
    }

    function requestConfirm(title, message, actionLabel) {
      if (confirmActionFn) {
        return Promise.resolve(confirmActionFn(title, message));
      }
      var modal = byId("admin-confirm-modal");
      var titleEl = byId("admin-confirm-title");
      var msgEl = byId("admin-confirm-message");
      var proceed = byId("admin-confirm-proceed-btn");
      if (!modal || !titleEl || !msgEl || !proceed) return Promise.resolve(false);
      proceed.textContent = actionLabel || "Confirm";
      proceed.className = "ds-btn " + (actionLabel ? "ds-btn-primary" : "ds-btn-danger-solid");
      if (pendingModalResolve) resolveConfirmModal(false);
      titleEl.textContent = title;
      msgEl.textContent = message;
      modal.hidden = false;
      return new Promise(function (resolve) {
        pendingModalResolve = resolve;
      });
    }

    function applyTheme(nextTheme, persist) {
      var pref = (nextTheme === "light" || nextTheme === "dark" || nextTheme === "system") ? nextTheme : "dark";
      themePreference = pref;
      var normalized = pref === "system" ? resolveSystemTheme() : pref;
      currentTheme = normalized;
      if (doc && doc.body && typeof doc.body.setAttribute === "function") {
        doc.body.setAttribute("data-theme", normalized);
      }
      if (doc && doc.documentElement && typeof doc.documentElement.setAttribute === "function") {
        doc.documentElement.setAttribute("data-theme", normalized);
      }
      var toggleLabel = byId("admin-theme-toggle-label");
      if (toggleLabel) toggleLabel.textContent = normalized === "dark" ? "Light" : "Dark";
      var toggleBtn = byId("admin-theme-toggle-btn");
      if (toggleBtn && typeof toggleBtn.setAttribute === "function") {
        toggleBtn.setAttribute("aria-label", normalized === "dark" ? "Switch to light appearance" : "Switch to dark appearance");
      }
      var darkBtn = byId("admin-theme-dark-btn");
      var lightBtn = byId("admin-theme-light-btn");
      var systemBtn = byId("admin-theme-system-btn");
      if (darkBtn) {
        var darkActive = systemBtn ? (pref === "dark") : (normalized === "dark");
        if (darkBtn.classList) darkBtn.classList.toggle("is-active", darkActive);
        if (typeof darkBtn.setAttribute === "function") darkBtn.setAttribute("aria-pressed", darkActive ? "true" : "false");
      }
      if (lightBtn) {
        var lightActive = systemBtn ? (pref === "light") : (normalized === "light");
        if (lightBtn.classList) lightBtn.classList.toggle("is-active", lightActive);
        if (typeof lightBtn.setAttribute === "function") lightBtn.setAttribute("aria-pressed", lightActive ? "true" : "false");
      }
      if (systemBtn) {
        var systemActive = pref === "system";
        if (systemBtn.classList) systemBtn.classList.toggle("is-active", systemActive);
        if (typeof systemBtn.setAttribute === "function") systemBtn.setAttribute("aria-pressed", systemActive ? "true" : "false");
      }
      var prefBtns = [
        { el: byId("dm-pref-theme-dark"), val: "dark" },
        { el: byId("dm-pref-theme-light"), val: "light" },
        { el: byId("dm-pref-theme-system"), val: "system" }
      ];
      for (var pi = 0; pi < prefBtns.length; pi++) {
        var pb = prefBtns[pi];
        if (!pb.el) continue;
        var active = pref === pb.val;
        if (pb.el.classList) pb.el.classList.toggle("is-active", active);
        if (typeof pb.el.setAttribute === "function") pb.el.setAttribute("aria-pressed", active ? "true" : "false");
      }
      if (darkmatterHandle && typeof darkmatterHandle.setTheme === "function") {
        darkmatterHandle.setTheme(normalized);
      }
      if (persist !== false) {
        try { storeSet("ui_theme", pref); } catch (_) {}
      }
    }

    var gitView = null;
    var gitViewEpoch = 0;

    function disposeGitView() {
      gitViewEpoch++;
      if (gitView) gitView.dispose();
      gitView = null;
    }

    function selectedGitScope(repoId) {
      if (skewBlocked || !session || !currentUser || !repoId || darkmatterMountedMode !== "cloud") return null;
      var st = projectStates.get(repoId);
      if (!st && accountSnapshot && Array.isArray(accountSnapshot.project_details)) {
        st = accountSnapshot.project_details.find(function (r) { return r.project_id === repoId; });
      }
      if (!st || !(st.darkmatter_authorized === true || (!contributorOnlyMode && st.backend_authorized === true))) return null;
      var role = String(st.seat_role || (st.backend_authorized === true ? "contributor" : "")).toLowerCase();
      if (role !== "contributor" || (st.scm_provider && st.scm_provider !== "github")) return null;
      var canonical = /^(?:github|gh):([\w.-]+\/[\w.-]+)$/i.exec(repoId);
      var slug = st.github_slug || st.scm_slug || st.repository || (canonical && canonical[1]);
      if (!slug && projectStates.has(repoId)) {
        var project = orgProjects.find(function (p) { return p.project_id === repoId; });
        if (project && activeOrg && activeOrg.scm_provider === "github") {
          slug = project.github_slug || project.scm_slug || project.repository || project.name;
          if (slug && slug.indexOf("/") < 0 && activeOrg.scm_owner_slug) slug = activeOrg.scm_owner_slug + "/" + slug;
        }
      }
      if (!slug || (canonical && canonical[1].toLowerCase() !== String(slug).toLowerCase())) return null;
      var org = st.cloud_org_id || st.organization_id || (projectStates.has(repoId) && activeOrg && (activeOrg.cloud_org_id || activeOrg.id));
      if (!org) return null;
      var until = Math.min(session.expires_at, githubTokenExpires) * 1000;
      var allowed = githubAccountId === currentUser.id && inMemoryProviderTokenHasRepoScope && Date.now() < until;
      return { repoId: repoId, organizationId: org, role: role, slug: slug, account: currentUser.id,
        session: sessionEpoch, until: until, token: allowed ? inMemoryProviderToken : null };
    }

    function syncGitView() {
      // Superseded GitHub modal retired now that Darkmatter #17/#18 unified
      // #estate-rev, Source Git controls, and tracked .decapod context into
      // workspace_shell.js / workspace_planar.js backed by cloudAdapter.
      disposeGitView();
    }

    function unmountDarkmatter() {
      disposeGitView();
      observationPipeline.purgeAll();
      if (cloudAdapter && typeof cloudAdapter.resetProtectedState === "function") {
        try { cloudAdapter.resetProtectedState("unmount"); } catch (_) {}
      }
      if (darkmatterHandle && typeof darkmatterHandle.unmount === "function") {
        try { darkmatterHandle.unmount(); } catch (_) {}
        lifecycle.canvasUnmountCount++;
        publishLifecycleTelemetry();
      }
      darkmatterHandle = null;
      darkmatterContextKey = null;
      darkmatterMountedMode = null;
    }

    var browserWorkspace = null;
    var browserAdapter = null;
    var browserPicker = null;
    var refreshPickerOptions = null;

    function browserWorkspaceEnabled() {
      return Boolean(hasUnifiedDarkmatterStage() && session && currentUser && accountSnapshot &&
        accountSnapshot.account_id === currentUser.id && accountSnapshot.free_explorer === true);
    }

    function hasPaidCommercialEntitlement(snapshot, orgList) {
      if (snapshot && (snapshot.has_verified_paid_purchase === true || snapshot.marketing_eligibility === "paid")) {
        return true;
      }
      var list = Array.isArray(orgList) ? orgList : (snapshot && Array.isArray(snapshot.organizations) ? snapshot.organizations : []);
      for (var i = 0; i < list.length; i++) {
        var org = list[i];
        if (!org || typeof org !== "object") continue;
        if (Number(org.purchased_contributor_capacity || 0) > 0 ||
            Number(org.purchased_overseer_capacity || 0) > 0 ||
            Number(org.available_repository_slots || 0) > 0 ||
            String(org.billing_status || "").toLowerCase() === "active") {
          return true;
        }
      }
      return false;
    }

    // This decision controls presentation only. Access and setup use the normal repository gates.
    function applySharingHistory(snapshot) {
      if (!currentUser || !snapshot || snapshot.account_id !== currentUser.id) return;
      if (sharingActor !== currentUser.id) {
        sharingActor = currentUser.id;
        sharingEligibility = "unknown";
        sharingRefresh = null;
      }
      if (sharingEligibility === "paid") return;
      var next = hasPaidCommercialEntitlement(snapshot, adminOrgs)
        ? "paid"
        : (snapshot.status === "registered" && snapshot.identity_state === "verified" &&
          snapshot.free_explorer === true ? snapshot.marketing_eligibility : "unknown");
      if (next !== "paid" && next !== "eligible") next = "unknown";
      if (next === "eligible" && sharingRefresh) return;
      if (sharingEligibility === next) {
        if (refreshPickerOptions) refreshPickerOptions();
        return;
      }
      sharingEligibility = next;
      if (refreshPickerOptions) refreshPickerOptions();
      if (sharingPrompt && sharingPrompt === pendingModalResolve) resolveConfirmModal(false);
      if (browserWorkspaceEnabled()) syncHostMenuActions();
    }

    function refreshSharingEligibility() {
      if (skewBlocked || !browserWorkspaceEnabled() || sharingEligibility !== "eligible" || sharingRefresh) return;
      var actor = currentUser.id;
      var epoch = sessionEpoch;
      // A sibling tab can invalidate a pitch. It cannot establish payment or permission.
      applySharingHistory({ account_id: actor });
      var request = edgePost("account-register", { operation: "account" }, {
        sessionEpoch: epoch, signal: sessionAbortController ? sessionAbortController.signal : null
      });
      sharingRefresh = request;
      request.then(function (fresh) {
        if (request !== sharingRefresh || epoch !== sessionEpoch || !currentUser || actor !== currentUser.id) return;
        sharingRefresh = null;
        applySharingHistory(fresh);
      }).catch(function () {
        if (request === sharingRefresh) sharingRefresh = null;
      });
    }

    function canOfferTeamSharing() {
      if (hasPaidCommercialEntitlement(accountSnapshot, adminOrgs)) return false;
      return browserWorkspaceEnabled() && doc.body.getAttribute("data-team-offers") === "enabled" &&
        sharingActor === currentUser.id &&
        sharingEligibility === "eligible" && !buildAuthorizedDarkmatterRepositories().length &&
        !(Array.isArray(accountSnapshot.project_details) && accountSnapshot.project_details.some(function (entry) {
          return entry && (entry.darkmatter_authorized === true || entry.backend_authorized === true);
        }));
    }

    async function reviewTeamSharing() {
      if (!browserWorkspaceEnabled() || onboardingDrawerOpen) return;
      var epoch = sessionEpoch;
      var actor = currentUser.id;
      var trigger = doc.activeElement;
      var offer = canOfferTeamSharing();
      var review = requestConfirm("Share with team",
        (offer ? "Personal work is free. Darkmatter Pro covers access to your team’s hosted workspace. " : "") +
        "Teammates and their agents can review the same tasks, decisions, and verification history. " +
        "In the sample project, the UTC check failed on revision A and passed on revision B. A check that never ran has no result. " +
        "Review repository access before connecting. Opening setup shares no work.",
        "Review access");
      var prompt = pendingModalResolve;
      sharingPrompt = prompt;
      var cancel = byId("admin-confirm-cancel-btn");
      if (prompt && cancel && typeof cancel.focus === "function") cancel.focus();
      var proceed = await review;
      if (sharingPrompt === prompt) sharingPrompt = null;
      if (epoch !== sessionEpoch || !browserWorkspaceEnabled() || currentUser.id !== actor ||
          pendingModalResolve || onboardingDrawerOpen) return;
      if (!proceed || offer !== canOfferTeamSharing()) {
        var back = trigger && trigger !== doc.body && trigger.isConnected ? trigger :
          (byId("dm-open-browser-repositories") || byId("btn-brand") || byId("dm-open-onboarding-btn"));
        if (back && typeof back.focus === "function") back.focus();
        return;
      }
      reviewRepositoryAccess();
    }

    function reviewRepositoryAccess(slug) {
      if (openOnboardingDrawer({ step: "verify", repo: slug, embedInSettings: settingsDrawerOpen })) {
        var input = byId("dm-onboard-repo-input");
        if (input && typeof input.focus === "function") input.focus();
      }
    }

    function browserRepositoryId(id) {
      return typeof id === "string" && /^github:[1-9][0-9]*$/.test(id);
    }

    function browserRepositories() {
      if (!browserWorkspaceEnabled() || !browserWorkspace) return [];
      return browserWorkspace.entries().filter(function (repo) { return repo.state === "ready"; }).map(function (repo) {
        var owner = repo.slug.split("/")[0];
        return {
          id: repo.id, repo_id: repo.id, project_id: repo.id, label: repo.label, name: repo.label,
          github_slug: repo.slug, organization_id: "github:" + owner.toLowerCase(),
          organization_name: owner, organization_slug: owner, browser_only: true
        };
      });
    }

    function browserWorkspaceCatalog() {
      var catalog = buildAllAccessibleConstellationCatalog();
      var repos = browserRepositories();
      var owners = new Map();
      for (var i = 0; i < repos.length; i++) {
        var repo = repos[i];
        if (!owners.has(repo.organization_id)) {
          owners.set(repo.organization_id, {
            id: repo.organization_id, slug: repo.organization_slug, name: repo.organization_name, repo_count: 0
          });
        }
        owners.get(repo.organization_id).repo_count++;
      }
      return {
        organizations: catalog.organizations.concat(Array.from(owners.values())),
        repositories: catalog.repositories.concat(repos)
      };
    }

    function ensureBrowserWorkspace(runtime) {
      if (!browserWorkspace && runtime && typeof runtime.createBrowserGitHubWorkspace === "function" &&
          typeof runtime.createBrowserGitHubAdapter === "function") {
        browserWorkspace = runtime.createBrowserGitHubWorkspace(function () {
          return browserWorkspaceEnabled() && inMemoryProviderTokenHasRepoScope && githubAccountId === currentUser.id &&
            Date.now() < Math.min(session.expires_at, githubTokenExpires) * 1000
            ? { id: currentUser.id, token: inMemoryProviderToken }
            : null;
        }, fetchFn);
        browserAdapter = runtime.createBrowserGitHubAdapter(browserWorkspace, browserWorkspaceCatalog, buildHostMenuActions);
      }
    }

    function clearBrowserWorkspace() {
      if (browserPicker) {
        browserPicker.close();
        browserPicker.remove();
        browserPicker = null;
      }
      if (browserWorkspace) browserWorkspace.clear();
      if (browserRepositoryId(selectedRepoProjectId)) selectedRepoProjectId = null;
    }

    function syncBrowserPickerButton(mountEl) {
      var trigger = byId("dm-open-browser-repositories");
      if (!browserWorkspaceEnabled()) {
        if (trigger) trigger.remove();
        return;
      }
      if (trigger || !mountEl || typeof mountEl.querySelector !== "function") return;
      var hostMenu = mountEl.querySelector("#btn-host-menu");
      if (!hostMenu || typeof hostMenu.after !== "function") return;
      trigger = doc.createElement("button");
      trigger.id = "dm-open-browser-repositories";
      trigger.type = "button";
      trigger.className = "crumb-btn";
      trigger.textContent = "Open GitHub repositories";
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.onclick = openBrowserRepositoryPicker;
      hostMenu.after(trigger);
    }

    function openBrowserRepositoryPicker() {
      if (!browserWorkspaceEnabled()) return;
      ensureBrowserWorkspace(getSuperstructureRuntime());
      if (!browserWorkspace || browserPicker) return;
      var dialog = doc.createElement("dialog");
      browserPicker = dialog;
      dialog.id = "dm-browser-repository-picker";
      dialog.className = "git-browser";
      dialog.setAttribute("aria-label", "Open GitHub repositories");
      var heading = doc.createElement("h2");
      heading.textContent = "Open GitHub repositories";
      var status = doc.createElement("p");
      status.setAttribute("role", "status");
      var opened = doc.createElement("ul");
      var available = doc.createElement("ul");
      opened.className = "picker-opened";
      opened.setAttribute("aria-label", "Open repositories");
      var catalogTitle = doc.createElement("h3");
      catalogTitle.textContent = "Your GitHub repositories";
      available.className = "picker-catalog";
      available.setAttribute("aria-label", catalogTitle.textContent);
      var options = doc.createElement("div");
      options.className = "picker-options";
      var sharingRepo = null;
      var learn = null;
      var sample = null;
      var actions = doc.createElement("div");
      actions.className = "picker-actions";
      var controller = new AbortController();
      var unsubscribe;

      function action(label, apply) {
        var button = doc.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.onclick = apply;
        return button;
      }

      function clearOptions() {
        sharingRepo = learn = sample = null;
        showOptions();
      }

      function showOptions() {
        if (browserPicker !== dialog) return;
        var focused = options.contains(doc.activeElement);
        options.replaceChildren();
        learn = sample = null;
        var local = doc.createElement("a");
        local.href = "https://decapodlabs.ai/products.html#darkmatter";
        local.target = "_blank";
        local.rel = "noopener noreferrer";
        local.textContent = "Install Darkmatter locally (free, unlimited)";
        options.appendChild(local);
        if (sharingRepo && canOfferTeamSharing()) {
          var selected = sharingRepo;
          var tools = doc.createElement("div");
          tools.className = "git-tools";
          sample = doc.createElement("p");
          sample.hidden = true;
          sample.id = "dm-sharing-example";
          sample.textContent = "In a sample project, a teammate and their agent can see why the team chose UTC and how the check failed on revision A and passed on B. " +
            "Personal work is free. Darkmatter Pro covers access to your team’s hosted workspace.";
          learn = action("Paid team sharing · Learn more", function () {
            sample.hidden = !sample.hidden;
            learn.setAttribute("aria-expanded", String(!sample.hidden));
          });
          learn.setAttribute("aria-controls", sample.id);
          learn.setAttribute("aria-expanded", "false");
          tools.append(learn, action("Review upgrade", function () {
            if (browserPicker !== dialog || !dialog.open || sharingRepo !== selected || !canOfferTeamSharing()) return;
            var input = byId("dm-onboard-repo-input");
            if (!input || onboardingDrawerOpen) return;
            pickerPreviousInput = input.value;
            dialog.close();
            reviewRepositoryAccess(selected.slug);
          }));
          options.append(tools, sample);
        }
        if (focused) local.focus();
      }
      function refreshSharing() {
        if (!canOfferTeamSharing()) sharingRepo = null;
        refresh();
        showOptions();
      }
      refreshPickerOptions = refreshSharing;
      dialog.addEventListener("cancel", function (event) {
        if (sample && !sample.hidden) {
          event.preventDefault();
          learn.click();
          learn.focus();
        }
      });

      var contextPanel = doc.createElement("section");
      contextPanel.hidden = true;
      var reading = null;

      function clearContext() {
        if (reading) reading.abort();
        reading = null;
        contextPanel.replaceChildren();
        contextPanel.hidden = true;
      }

      async function inspectContext(entry, resource) {
        clearContext();
        reading = new AbortController();
        var signal = reading.signal;
        var result = doc.createElement("p");
        result.setAttribute("role", "status");
        result.textContent = "Reading recorded checks…";
        var revisions = doc.createElement("select");
        revisions.setAttribute("aria-label", "Git revision for " + entry.label);
        var title = doc.createElement("h3");
        title.textContent = entry.label + " · Tracked context";
        title.tabIndex = -1;
        contextPanel.append(title, revisions, result);
        contextPanel.hidden = false;
        title.focus();
        var request = 0;
        function current() {
          return !signal.aborted && browserPicker === dialog && dialog.open &&
            browserWorkspace.resource(entry.id)?.reader === resource.reader;
        }
        async function show(row) {
          var sequence = ++request;
          result.textContent = "Reading recorded checks…";
          try {
            var reply = await browserAdapter.fetchTrackedContext({
              repoId: entry.id, sha: row.sha, treeSha: row.tree, signal: signal
            });
            if (!current() || sequence !== request) return;
            var context = reply && reply.context;
            if (!context || context.status !== "observed") {
              result.textContent = "No verified record available for this revision.";
              return;
            }
            var checks = context.trajectory.checks.map(function (check) {
              return check.name + " (" + check.status + ")";
            });
            result.textContent = "Recorded in Git at " + row.sha + ". " +
              [context.trajectory.task_id, context.plan.state, checks.join(", ") || "No checks recorded"]
                .filter(Boolean).join(" · ") + ". Current readiness is unknown.";
          } catch (_) {
            if (current() && sequence === request) result.textContent = "Could not verify this revision.";
          }
        }
        try {
          var history = await resource.reader.history(resource.head.sha, 1, signal);
          if (!current()) return;
          history.rows.forEach(function (row) {
            var option = doc.createElement("option");
            option.textContent = row.sha.slice(0, 12) + " · " + row.title;
            revisions.appendChild(option);
          });
          revisions.onchange = function () { show(history.rows[revisions.selectedIndex]); };
        } catch (_) {
          if (!current()) return;
          revisions.hidden = true;
        }
        await show(resource.head);
      }

      function refresh() {
        var entries = browserWorkspace.entries();
        if (sharingRepo && !entries.some(function (entry) { return entry.id === sharingRepo.id; })) clearOptions();
        clearContext();
        opened.replaceChildren();
        for (var repo of entries) {
          (function (entry) {
            var line = doc.createElement("li");
            line.append(entry.label + (entry.state === "pending" ? " (loading) " : " "));
            var remove = action("Close", async function () {
              browserWorkspace.remove(entry.id);
              if (selectedRepoProjectId === entry.id) {
                selectedRepoProjectId = null;
                if (darkmatterHandle && typeof darkmatterHandle.clearProtectedState === "function") {
                  await darkmatterHandle.clearProtectedState({ reason: "browser_repository_closed" });
                }
              }
              syncDarkmatterMount();
            });
            remove.setAttribute("aria-label", "Close " + entry.label);
            line.appendChild(remove);
            var resource = browserWorkspace.resource?.(entry.id);
            if (resource?.head?.tracked) {
              var inspect = action("Tracked context", function () { inspectContext(entry, resource); });
              inspect.setAttribute("aria-label", "Tracked context for " + entry.label);
              line.appendChild(inspect);
            }
            if (entry.state === "ready" && canOfferTeamSharing()) {
              var share = action("Share with team", function () {
                if (!canOfferTeamSharing() || !browserWorkspace.entries().some(function (item) { return item.id === entry.id; })) return;
                sharingRepo = entry;
                showOptions();
                if (learn) learn.focus();
              });
              share.setAttribute("aria-label", "Share " + entry.label + " with team");
              line.appendChild(share);
            }
            opened.appendChild(line);
          })(repo);
        }
        heading.textContent = "Open GitHub repositories (" + entries.length + ")";
      }

      function describe(error) {
        var text = {
          governed: "GitHub returned an invalid Decapod directory.",
          session: "Authorize GitHub repository access to choose a repository. You can continue for free.",
          rate: "GitHub’s rate limit was reached. Try again later.",
          access: "GitHub denied access to this repository.",
          not_found: "GitHub could not find this repository.",
          size: "This repository exceeds the browser read limit."
        };
        return text[error && error.code] || "GitHub could not load the repository. Try again.";
      }

      async function load(page) {
        clearOptions();
        status.textContent = "Loading repositories from GitHub…";
        var more;
        try {
          var result = await browserWorkspace.list({ page: page, signal: controller.signal });
          if (controller.signal.aborted) return;
          status.textContent = result.repositories.length ? "" : "No repositories available.";
          var moreOld = actions.querySelector("[data-more-repositories]");
          if (moreOld) moreOld.remove();
          for (var item of result.repositories) {
            (function (repo) {
              var line = doc.createElement("li");
              line.appendChild(action(repo.label, async function () {
                clearOptions();
                status.textContent = "";
                try {
                  var openedRepo = await browserWorkspace.open(repo);
                  if (!browserWorkspaceEnabled() || !browserWorkspace.entries().some(function (entry) { return entry.id === openedRepo.id; })) return;
                  selectedRepoProjectId = openedRepo.id;
                  syncDarkmatterMount();
                  var shellStore = darkmatterHandle && darkmatterHandle.workspace && darkmatterHandle.workspace.store;
                  if (shellStore && typeof shellStore.loadRepo === "function" && shellStore.repoKey !== openedRepo.id) {
                    await shellStore.loadRepo(openedRepo.id);
                  } else if (!shellStore && darkmatterHandle && typeof darkmatterHandle.setRepository === "function") {
                    await darkmatterHandle.setRepository(openedRepo.id);
                  }
                } catch (error) {
                  if (controller.signal.aborted || error.name === "AbortError") return;
                  status.textContent = describe(error);
                  clearOptions();
                }
              }));
              available.appendChild(line);
            })(item);
          }
          if (result.next) {
            more = action("More repositories", function () {
              more.disabled = true;
              load(result.next);
            });
            more.dataset.moreRepositories = "true";
            actions.appendChild(more);
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            status.textContent = describe(error);
            status.dataset.needsGitHub = error && error.code === "session" ? "true" : "false";
            retry.textContent = status.dataset.needsGitHub === "true" ? "Authorize GitHub repositories" : "Retry";
          }
        }
      }

      var retry = action("Retry", function () {
        if (status.dataset.needsGitHub === "true") {
          beginAuth("github", "sign_in", true).catch(function () {});
          return;
        }
        available.replaceChildren();
        load(1);
      });
      actions.appendChild(retry);
      actions.appendChild(action("Close", function () { dialog.close(); }));
      dialog.addEventListener("close", function () {
        clearContext();
        controller.abort();
        if (unsubscribe) unsubscribe();
        if (refreshPickerOptions === refreshSharing) refreshPickerOptions = null;
        if (browserPicker === dialog) browserPicker = null;
        dialog.remove();
        if (!onboardingDrawerOpen && browserWorkspaceEnabled() && !browserPicker) {
          var trigger = byId("dm-open-browser-repositories") || byId("btn-host-menu");
          if (trigger) trigger.focus();
        }
      }, { once: true });
      dialog.append(heading, status, opened, contextPanel, options, catalogTitle, available, actions);
      doc.body.appendChild(dialog);
      unsubscribe = browserWorkspace.subscribe(refresh);
      refresh();
      dialog.showModal();
      load(1);
    }

    function buildHostMenuActions() {
      var isSignedIn = Boolean(!skewBlocked && flowOk && profile && session);
      var actions = [];
      if (isSignedIn) {
        if (adminOrgs.length > 1) {
          for (var oi = 0; oi < adminOrgs.length; oi++) {
            (function (orgItem) {
              var isActive = Boolean(activeOrg && orgItem.cloud_org_id === activeOrg.cloud_org_id);
              actions.push({
                id: "switch_org:" + orgItem.cloud_org_id,
                label: orgDisplayName(orgItem),
                detail: isActive ? "Active" : "Switch org",
                disabled: isActive,
                onSelect: function () {
                  if (isActive) return;
                  requestedOrgLocator = orgItem.scm_owner_slug || orgItem.cloud_org_id;
                  activateOrganization(orgItem, sessionEpoch, { forceOrgVerify: true }).catch(function () {
                    setStatus("Could not switch organization.", true);
                  });
                }
              });
            })(adminOrgs[oi]);
          }
        }
        if (browserWorkspaceEnabled()) {
          actions.push({
            id: "open_browser_repositories",
            label: "Open GitHub repositories",
            onSelect: openBrowserRepositoryPicker
          });
          actions.push({
            id: "team_sharing",
            label: "Share with team",
            detail: canOfferTeamSharing() ? "Paid feature · Learn more" : "Review access",
            onSelect: reviewTeamSharing
          });
        }
        actions.push({
          id: "connect_repositories",
          label: "Connect repositories",
          detail: "Add a GitHub org or repository",
          onSelect: function () { openOnboardingDrawer({ step: "verify" }); }
        });
        actions.push({
          id: "open_control_plane",
          label: "Control Plane",
          detail: activeOrg ? orgDisplayName(activeOrg) + " · Role-scoped config & posture" : "Role-scoped control plane",
          onSelect: function () { openSettingsDrawer("control-plane"); }
        });
        actions.push({
          id: "open_settings",
          label: contributorOnlyMode ? "Settings" : "Organization Admin",
          detail: contributorOnlyMode ? "Preferences" : (activeOrg ? orgDisplayName(activeOrg) + " · Repos, users & billing" : "Settings"),
          onSelect: function () { openSettingsDrawer(contributorOnlyMode ? "preferences" : "repositories"); }
        });
        if (pendingGovernanceRequests.length > 0) {
          actions.push({
            id: "governance_decisions",
            label: "Governance Decisions",
            detail: String(pendingGovernanceRequests.length),
            onSelect: function () {
              var workspace = byId("admin-workspace");
              if (workspace) workspace.hidden = false;
              renderGovernanceDecisionsPanel();
              var panel = byId("admin-governance-decisions-panel");
              if (panel) {
                panel.hidden = false;
                if (typeof panel.scrollIntoView === "function") {
                  panel.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }
            }
          });
        }
        actions.push({
          id: "sign_out",
          label: "Sign out",
          detail: currentUser ? extractGitHubHandle(currentUser) : "",
          tone: "danger",
          onSelect: function () { performSignOut(); }
        });
      } else {
        actions.push({
          id: "sign_in",
          label: "Continue with GitHub",
          onSelect: function () { beginAuth("github", "sign_in", false).catch(function () {}); }
        });
      }
      return actions;
    }

    function syncHostMenuActions() {
      var actions = buildHostMenuActions();
      var sharing = byId("admin-drawer-team-sharing");
      if (sharing) {
        var action = actions.find(function (entry) { return entry.id === "team_sharing"; });
        sharing.hidden = !action;
        sharing.textContent = action ? action.label : "";
        sharing.title = action ? action.detail : "";
        sharing.onclick = action ? action.onSelect : null;
      }
      var proUpsellSettings = byId("dm-pro-upsell-settings");
      if (proUpsellSettings) {
        proUpsellSettings.hidden = !canOfferTeamSharing();
      }
      if (darkmatterHandle && typeof darkmatterHandle.updateAdapterData === "function") {
        darkmatterHandle.updateAdapterData({ hostMenuActions: actions });
      }
      if (darkmatterHandle && typeof darkmatterHandle.setOptions === "function") {
        darkmatterHandle.setOptions({ hostMenuActions: actions });
      }
    }

    function clearFilmHoverOpenTimer() {
      if (filmHoverOpenTimer !== null) {
        clearTimeoutFn(filmHoverOpenTimer);
        filmHoverOpenTimer = null;
      }
    }

    function clearFilmHoverCloseTimer() {
      if (filmHoverCloseTimer !== null) {
        clearTimeoutFn(filmHoverCloseTimer);
        filmHoverCloseTimer = null;
      }
    }

    function clearDemoHoverOpenTimer() {
      if (demoHoverOpenTimer !== null) {
        clearTimeoutFn(demoHoverOpenTimer);
        demoHoverOpenTimer = null;
      }
    }

    function clearDemoHoverCloseTimer() {
      if (demoHoverCloseTimer !== null) {
        clearTimeoutFn(demoHoverCloseTimer);
        demoHoverCloseTimer = null;
      }
    }

    function clearAllHoverTimers() {
      clearFilmHoverOpenTimer();
      clearFilmHoverCloseTimer();
      clearDemoHoverOpenTimer();
      clearDemoHoverCloseTimer();
    }

    function resetPreviewHoverState() {
      filmPinnedByClick = false;
      filmPointerInside = false;
      demoPinnedByClick = false;
      demoPointerInside = false;
    }

    function clearExpQuoteTimer() {
      if (expQuoteTimer !== null) {
        clearTimeoutFn(expQuoteTimer);
        expQuoteTimer = null;
      }
    }

    function clearCopyInviteResetTimer() {
      if (copyInviteResetTimer !== null) {
        clearTimeoutFn(copyInviteResetTimer);
        copyInviteResetTimer = null;
      }
    }

    function stopConstellationLivePoller() {
      if (constellationPollTimer !== null) {
        clearInterval(constellationPollTimer);
        constellationPollTimer = null;
      }
    }

    function clearAllTimers() {
      clearBootPillTimer();
      clearAllHoverTimers();
      clearExpQuoteTimer();
      clearCopyInviteResetTimer();
      stopConstellationLivePoller();
    }

    function isPopoverOpen(el) {
      if (!el) return false;
      if (typeof el.getAttribute === "function" && el.getAttribute("data-fallback-open") === "true") {
        return true;
      }
      if (typeof el.matches === "function") {
        try {
          if (el.matches(":popover-open")) return true;
        } catch (_) {}
      }
      return false;
    }

    function openPreviewPopover(el, onFallbackOpen) {
      if (!el) return false;
      if (typeof el.showPopover === "function") {
        try {
          el.showPopover();
          return true;
        } catch (_) {}
      }
      if (typeof el.setAttribute === "function") {
        el.setAttribute("data-fallback-open", "true");
      }
      el.hidden = false;
      if (typeof onFallbackOpen === "function") onFallbackOpen(el);
      return true;
    }

    function closePreviewPopover(el, onFallbackClose) {
      if (!el) return false;
      var wasFallback = typeof el.getAttribute === "function" && el.getAttribute("data-fallback-open") === "true";
      if (typeof el.hidePopover === "function" && isPopoverOpen(el) && !wasFallback) {
        try { el.hidePopover(); } catch (_) {}
      }
      if (wasFallback && typeof el.removeAttribute === "function") {
        el.removeAttribute("data-fallback-open");
      }
      if (wasFallback && typeof onFallbackClose === "function") onFallbackClose(el);
      return true;
    }

    function hidePopoverIfOpen(el) {
      if (el && isPopoverOpen(el)) {
        closePreviewPopover(el);
      }
    }

    function trackManagedListener(list, target, type, listener, options) {
      list.push({ target: target, type: type, listener: listener, options: options });
    }

    function addManagedListener(target, type, listener, options) {
      if (!target || typeof target.addEventListener !== "function") return;
      if (options !== undefined) {
        target.addEventListener(type, listener, options);
      } else {
        target.addEventListener(type, listener);
      }
      trackManagedListener(managedListeners, target, type, listener, options);
    }

    function addManagedWindowListener(target, type, listener, options) {
      if (!target || typeof target.addEventListener !== "function") return;
      if (options !== undefined) {
        target.addEventListener(type, listener, options);
      } else {
        target.addEventListener(type, listener);
      }
      trackManagedListener(windowManagedListeners, target, type, listener, options);
    }

    function clearManagedListenerList(list) {
      while (list.length > 0) {
        var entry = list.pop();
        if (entry && entry.target && typeof entry.target.removeEventListener === "function") {
          try {
            if (entry.options !== undefined) {
              entry.target.removeEventListener(entry.type, entry.listener, entry.options);
            } else {
              entry.target.removeEventListener(entry.type, entry.listener);
            }
          } catch (_) {}
        }
      }
    }

    function unbindEvents() {
      clearManagedListenerList(managedListeners);
    }

    function unbindWindowEvents() {
      clearManagedListenerList(windowManagedListeners);
      superstructureReadyListenerBound = false;
    }

    function bindWindowEvents() {
      unbindWindowEvents();
      if (win && typeof win.addEventListener === "function") {
        addManagedWindowListener(win, "popstate", function () {
          var currentlySignedIn = Boolean(
            !skewBlocked &&
            flowOk &&
            profile &&
            flow.validateSessionRecord(session, profile.projectOrigin, nowSec())
          );
          if (currentlySignedIn || !hasUnifiedDarkmatterStage()) return;
          try {
            var popUrl = new URL(winLocation.href);
            var resolved = resolvePreviewDeepLinkFromUrl(popUrl);
            var nextEstate = resolved.estateId || resolvePreviewDefaultEstate();
            var nextRepo = resolved.repoId || "";
            if (nextEstate !== activePreviewEstate || nextRepo !== activePreviewRepoId) {
              selectPreviewEstate(nextEstate, { repoId: nextRepo, skipHistory: true });
            }
          } catch (_) {}
        });
        addManagedWindowListener(win, "pagehide", function (ev) {
          clearBrowserWorkspace();
          clearAllTimers();
          resetPreviewHoverState();
          onboardingState.pollCancelled = true;
          unbindEvents();
          unmountDarkmatter();
          abortAllInFlight();
          coherenceChannel.close();
          if (!(ev && ev.persisted)) {
            unbindWindowEvents();
          }
        });
        addManagedWindowListener(win, "pageshow", function (ev) {
          if (ev && ev.persisted) {
            busy = false;
            bindEvents();
            syncAuthGateUi();
            if (browserWorkspaceEnabled() && profile &&
                flow.validateSessionRecord(session, profile.projectOrigin, nowSec())) {
              syncDarkmatterMount();
            }
          }
        });
      }
    }

    function clearProtectedCanvasState(reason) {
      clearBrowserWorkspace();
      disposeGitView();
      var safeReason = reason || "session_cleared";
      stopConstellationLivePoller();
      constellationLandingDoneEpoch = -1;
      verificationReturnAccount = null;
      observationPipeline.purgeAll();
      if (cloudAdapter && typeof cloudAdapter.resetProtectedState === "function") {
        try { cloudAdapter.resetProtectedState(safeReason); } catch (_) {}
      }
      if (darkmatterHandle && typeof darkmatterHandle.clearProtectedState === "function") {
        try {
          darkmatterHandle.clearProtectedState({
            nextAdapter: previewAdapter || null,
            reason: safeReason
          });
          darkmatterMountedMode = previewAdapter ? "preview" : null;
          lifecycle.protectedStateClears++;
          publishLifecycleTelemetry();
        } catch (_) {}
      } else if (!hasUnifiedDarkmatterStage()) {
        unmountDarkmatter();
        lifecycle.protectedStateClears++;
        publishLifecycleTelemetry();
      }
    }

    function persistLastAuthorizedContext() {
      if (browserRepositoryId(selectedRepoProjectId)) return;
      if (!currentUser || !currentUser.id) return;
      if (!activeOrg || !activeOrg.cloud_org_id) {
        if (!selectedRepoProjectId) return;
        storeSet("last_authorized_context", {
          user_id: currentUser.id,
          cloud_org_id: null,
          org_slug: null,
          project_id: selectedRepoProjectId,
          saved_at: nowSec()
        });
        return;
      }
      storeSet("last_authorized_context", {
        user_id: currentUser.id,
        cloud_org_id: activeOrg.cloud_org_id,
        org_slug: activeOrg.scm_owner_slug || activeOrg.cloud_org_id,
        project_id: selectedRepoProjectId || null,
        saved_at: nowSec()
      });
    }

    function buildAuthorizedDarkmatterRepositories() {
      var list = [];
      for (var i = 0; i < orgProjects.length; i++) {
        var p = orgProjects[i];
        if (!p || !p.project_id) continue;
        var st = projectStates.get(p.project_id);
        var dmAllowed = st && (contributorOnlyMode
          ? st.darkmatter_authorized === true
          : (st.darkmatter_authorized === true || st.backend_authorized === true));
        if (!dmAllowed) continue;
        var rawSlug = p.github_slug || p.scm_slug || p.repository || (st && (st.github_slug || st.scm_slug || st.repository)) || p.slug || p.name || "";
        var slugStr = String(rawSlug).replace(/^github:/i, "").trim();
        var ownerSlug = (activeOrg && activeOrg.scm_owner_slug) || p.scm_owner_slug || (st && st.scm_owner_slug) || "";
        if (slugStr.indexOf("/") === -1 && ownerSlug && slugStr) {
          slugStr = String(ownerSlug).trim() + "/" + slugStr;
        }
        var githubSlug = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(slugStr) ? slugStr : "";
        var resolvedOrgId = (st && st.organization_id) || p.organization_id || (activeOrg ? activeOrg.id : "");
        var resolvedCloudOrgId = (st && st.cloud_org_id) || p.cloud_org_id || (activeOrg ? activeOrg.cloud_org_id : "") || resolvedOrgId;
        list.push({
          id: p.project_id,
          project_id: p.project_id,
          label: p.name || p.project_id,
          name: p.name || p.project_id,
          github_slug: githubSlug,
          organization_id: resolvedOrgId,
          cloud_org_id: resolvedCloudOrgId,
          backend_authorized: Boolean(st && st.backend_authorized === true),
          darkmatter_authorized: Boolean(st && (st.darkmatter_authorized === true || st.backend_authorized === true)),
          seat_role: (st && st.seat_role) || (st && st.backend_authorized === true ? "contributor" : "overseer")
        });
      }
      return list;
    }

    function resolveSelectedRepositoryCapabilities(repoIdOverride) {
      var targetId = repoIdOverride !== undefined ? repoIdOverride : selectedRepoProjectId;
      var hasResolvedStateForTarget = Boolean(
        targetId && (
          projectStates.has(targetId) ||
          (accountSnapshot && Array.isArray(accountSnapshot.project_details) &&
            accountSnapshot.project_details.some(function (entry) { return entry && entry.project_id === targetId; }))
        )
      );
      var isBootPending = Boolean(
        orgProjectsLoading ||
        (!hasResolvedStateForTarget && (
          !accountSnapshot ||
          lifecycle.bootState === "unresolved_session" ||
          lifecycle.bootState === "resolving_session" ||
          lifecycle.bootState === "resolving_repo_context"
        ))
      );
      if (isBootPending) {
        return {
          state: "pending",
          repoId: targetId || null,
          role: "unknown",
          viewerRole: "pending",
          enableBrowserGitHubSource: false,
          canWrite: false,
          canRequestContributor: false,
          canBrowseFreeGitHub: false,
          source: "none"
        };
      }
      if (targetId && browserRepositoryId(targetId) && browserWorkspaceEnabled()) {
        return {
          state: "free_github",
          repoId: targetId,
          role: "free",
          viewerRole: "free",
          enableBrowserGitHubSource: true,
          canWrite: false,
          canRequestContributor: false,
          canBrowseFreeGitHub: true,
          source: "browser_github"
        };
      }
      var authRepos = buildAuthorizedDarkmatterRepositories();
      if (!targetId) {
        return {
          state: "unauthorized",
          repoId: null,
          role: "none",
          viewerRole: "none",
          enableBrowserGitHubSource: false,
          canWrite: false,
          canRequestContributor: false,
          canBrowseFreeGitHub: false,
          source: "none"
        };
      }
      var st = projectStates.get(targetId) || null;
      if (!st && accountSnapshot && Array.isArray(accountSnapshot.project_details)) {
        st = accountSnapshot.project_details.find(function (entry) {
          return entry && entry.project_id === targetId;
        }) || null;
      }
      var authMatch = authRepos.find(function (r) { return r && (r.id === targetId || r.project_id === targetId); }) || null;
      var isBackendAuth = Boolean((st && st.backend_authorized === true) || (authMatch && authMatch.backend_authorized === true));
      var isDmAuth = Boolean(
        (st && (st.darkmatter_authorized === true || st.backend_authorized === true)) ||
        (authMatch && (authMatch.darkmatter_authorized === true || authMatch.backend_authorized === true))
      );
      if (!isDmAuth) {
        return {
          state: "unauthorized",
          repoId: targetId,
          role: "none",
          viewerRole: "none",
          enableBrowserGitHubSource: false,
          canWrite: false,
          canRequestContributor: false,
          canBrowseFreeGitHub: false,
          source: "none"
        };
      }
      var roleRaw = String((st && st.seat_role) || (authMatch && authMatch.seat_role) || (isBackendAuth ? "contributor" : "overseer")).toLowerCase();
      if (isBackendAuth && roleRaw === "contributor") {
        return {
          state: "contributor",
          repoId: targetId,
          role: "contributor",
          viewerRole: "contributor",
          enableBrowserGitHubSource: true,
          canWrite: true,
          canRequestContributor: false,
          canBrowseFreeGitHub: false,
          source: "cloud"
        };
      }
      return {
        state: "observer",
        repoId: targetId,
        role: "observer",
        viewerRole: "overseer",
        enableBrowserGitHubSource: false,
        canWrite: false,
        canRequestContributor: true,
        canBrowseFreeGitHub: false,
        source: "cloud"
      };
    }

    function resolveSelectedObserverRequestTarget() {
      if (!selectedRepoProjectId || typeof selectedRepoProjectId !== "string") {
        return { ok: false, reason: "none_selected", message: "Select a repository where you hold an Observer seat before requesting Contributor access." };
      }
      if (browserRepositoryId(selectedRepoProjectId)) {
        return { ok: false, reason: "not_eligible", message: "Free GitHub repositories do not use organization Contributor approval requests." };
      }
      var targetId = selectedRepoProjectId;
      var candidates = [];
      var detailList = Array.isArray(accountSnapshot && accountSnapshot.project_details)
        ? accountSnapshot.project_details
        : [];
      for (var dIdx = 0; dIdx < detailList.length; dIdx++) {
        var det = detailList[dIdx];
        if (det && det.project_id === targetId) candidates.push(det);
      }
      var st = projectStates.get(targetId) || null;
      var orgProj = orgProjects.find(function (p) { return p && p.project_id === targetId; }) || null;
      if (st) {
        var alreadyCovered = candidates.some(function (c) {
          return c && c.project_id === targetId &&
            (c.organization_id || "") === (st.organization_id || "") &&
            (c.cloud_org_id || "") === (st.cloud_org_id || "");
        });
        if (!alreadyCovered) {
          candidates.push(Object.assign({}, orgProj || {}, st, { project_id: targetId }));
        }
      }
      if (!candidates.length) {
        return { ok: false, reason: "stale_target", message: "The selected repository could not be verified in your current session. Select an authorized Observer repository and try again." };
      }
      var distinctOrgs = new Set();
      for (var cIdx = 0; cIdx < candidates.length; cIdx++) {
        var cand = candidates[cIdx];
        var candOrgKey = String(cand.organization_id || cand.cloud_org_id || "").trim();
        if (candOrgKey) distinctOrgs.add(candOrgKey);
      }
      if (distinctOrgs.size > 1) {
        return { ok: false, reason: "ambiguous_target", message: "Multiple organizations match this repository target. Switch to the target organization before requesting Contributor access." };
      }
      var matched = candidates[0];
      var resolvedOrgId = String(matched.organization_id || (orgProj && orgProj.organization_id) || "").trim();
      var resolvedCloudOrgId = String(matched.cloud_org_id || (activeOrg && activeOrg.cloud_org_id) || resolvedOrgId).trim();
      if (!resolvedOrgId) {
        return { ok: false, reason: "ambiguous_target", message: "The selected repository is missing an authoritative organization binding." };
      }
      if (!contributorOnlyMode && activeOrg) {
        var orgMatchesActive = resolvedOrgId === activeOrg.id ||
          resolvedOrgId === activeOrg.cloud_org_id ||
          resolvedCloudOrgId === activeOrg.cloud_org_id;
        if (!orgMatchesActive) {
          return { ok: false, reason: "stale_target", message: "Selected repository belongs to a different organization. Switch organizations or select a repository in " + orgDisplayName(activeOrg) + "." };
        }
      }
      var isBackendAuth = matched.backend_authorized === true || (st && st.backend_authorized === true);
      var isDmAuth = matched.darkmatter_authorized === true || isBackendAuth || (st && st.darkmatter_authorized === true);
      var roleRaw = String(matched.seat_role || (st && st.seat_role) || (isBackendAuth ? "contributor" : "")).toLowerCase();
      if (!isDmAuth) {
        return { ok: false, reason: "not_eligible", message: "You do not hold an active Observer seat on the selected repository." };
      }
      if (isBackendAuth || roleRaw === "contributor") {
        return { ok: false, reason: "already_contributor", message: "You already hold Contributor access on " + resolveProjectLabel(targetId) + "." };
      }
      if (roleRaw !== "overseer") {
        return { ok: false, reason: "not_eligible", message: "Contributor requests are only available for repositories where you hold an Observer seat." };
      }
      var rawSlug = matched.github_slug || matched.scm_slug || matched.repository ||
        (orgProj && (orgProj.github_slug || orgProj.scm_slug || orgProj.name)) || matched.name || targetId;
      var repoSlug = String(rawSlug || targetId).replace(/^github:/i, "").trim() || targetId;
      return {
        ok: true,
        projectId: targetId,
        organizationId: resolvedOrgId,
        cloudOrgId: resolvedCloudOrgId,
        repoSlug: repoSlug,
        role: "overseer"
      };
    }

    function syncObserverRequestUi() {
      var btn = byId("admin-observer-request-btn");
      var summaryEl = byId("admin-observer-role-summary");
      var statusEl = byId("admin-observer-request-status");
      var target = resolveSelectedObserverRequestTarget();
      if (target.ok) {
        if (summaryEl) {
          summaryEl.textContent = "Selected repository: " + target.repoSlug + " · Current role: Observer. Request Contributor access from your organization administrators.";
        }
        if (btn) {
          btn.hidden = false;
          btn.disabled = observerRequestInFlight;
          btn.textContent = "Request Contributor access for " + target.repoSlug;
          if (typeof btn.setAttribute === "function") {
            btn.setAttribute("data-target-project-id", target.projectId);
            btn.setAttribute("data-target-org-id", target.organizationId);
            btn.setAttribute("data-target-repo-slug", target.repoSlug);
            btn.setAttribute("aria-label", "Request Contributor access for " + target.repoSlug + " (currently Observer)");
          }
        }
        if (statusEl && !observerRequestInFlight) {
          var targetKey = target.organizationId + "::" + target.projectId;
          statusEl.textContent = observerRequestStatusByTarget.get(targetKey) || "";
        }
      } else {
        if (summaryEl) {
          if (selectedRepoProjectId) {
            var selCap = resolveSelectedRepositoryCapabilities(selectedRepoProjectId);
            var selLabel = resolveProjectLabel(selectedRepoProjectId);
            if (selCap.state === "contributor") {
              summaryEl.textContent = "Selected repository: " + selLabel + " · Current role: Contributor.";
            } else if (selCap.state === "free_github") {
              summaryEl.textContent = "Selected repository: " + selLabel + " · Current role: Free GitHub explorer.";
            } else {
              summaryEl.textContent = "Inspect Contributor and Observer seat assignments or select an Observer repository to request Contributor access.";
            }
          } else {
            summaryEl.textContent = "Inspect Contributor and Observer seat assignments or select an Observer repository to request Contributor access.";
          }
        }
        if (btn) {
          btn.hidden = true;
          btn.disabled = false;
          btn.textContent = "Request Contributor access";
          if (typeof btn.removeAttribute === "function") {
            btn.removeAttribute("data-target-project-id");
            btn.removeAttribute("data-target-org-id");
            btn.removeAttribute("data-target-repo-slug");
          }
        }
        if (statusEl && !observerRequestInFlight) {
          statusEl.textContent = "";
        }
      }
    }

    function buildAllAccessibleConstellationCatalog() {
      var orgById = new Map();
      var orgsList = [];
      function registerOrg(org) {
        if (!org || typeof org !== "object") return;
        var primaryId = String(org.cloud_org_id || org.id || "").trim();
        var altId = String(org.id || org.cloud_org_id || "").trim();
        if (!primaryId && !altId) return;
        var key = primaryId || altId;
        var slug = String(org.scm_owner_slug || org.slug || org.name || key).trim();
        var name = String(org.name || org.scm_owner_slug || org.slug || key).trim();
        var entry = orgById.get(key) || (altId ? orgById.get(altId) : null);
        if (!entry) {
          entry = {
            id: primaryId || altId,
            cloud_org_id: primaryId || altId,
            scm_org_id: altId || primaryId,
            slug: slug,
            name: name,
            admin: org.admin === true
          };
          orgsList.push(entry);
        } else {
          if (slug && (!entry.slug || entry.slug === entry.id)) entry.slug = slug;
          if (name && (!entry.name || entry.name === entry.id)) entry.name = name;
          if (org.admin === true) entry.admin = true;
        }
        if (primaryId) orgById.set(primaryId, entry);
        if (altId) orgById.set(altId, entry);
      }

      if (accountSnapshot && Array.isArray(accountSnapshot.organizations)) {
        for (var oi = 0; oi < accountSnapshot.organizations.length; oi++) registerOrg(accountSnapshot.organizations[oi]);
      }
      for (var ai = 0; ai < adminOrgs.length; ai++) registerOrg(adminOrgs[ai]);
      if (activeOrg) registerOrg(activeOrg);

      var repoMap = new Map();
      function upsertRepo(raw, st, fallbackOrg) {
        if (!raw || typeof raw !== "object") return;
        var pid = String(raw.project_id || raw.id || raw.repo_id || "").trim();
        if (!pid) return;
        var explicitAuth = st && (st.darkmatter_authorized === true || st.backend_authorized === true);
        var rawAuth = raw.darkmatter_authorized === true || raw.backend_authorized === true || raw.seat_assigned === true;
        var isDenied = (st && st.darkmatter_authorized === false && st.backend_authorized === false) ||
          (raw.darkmatter_authorized === false && raw.backend_authorized === false && raw.seat_assigned !== true);
        if (isDenied) return;
        if (st && !explicitAuth && !rawAuth) return;

        var rawOrgKey = String(
          raw.cloud_org_id || raw.organization_id ||
          (st && (st.cloud_org_id || st.organization_id)) ||
          (fallbackOrg && (fallbackOrg.cloud_org_id || fallbackOrg.id)) || ""
        ).trim();
        var orgMeta = (rawOrgKey && orgById.get(rawOrgKey)) || (fallbackOrg && orgById.get(fallbackOrg.cloud_org_id || fallbackOrg.id)) || null;
        var rawSlug = raw.github_slug || raw.scm_slug || raw.repository ||
          (st && (st.github_slug || st.scm_slug || st.repository)) || raw.slug || raw.name || pid;
        var slugStr = String(rawSlug || "").replace(/^github:/i, "").trim();
        var ownerSlug = (orgMeta && orgMeta.slug) || raw.scm_owner_slug || (st && st.scm_owner_slug) || "";
        if (slugStr.indexOf("/") === -1 && ownerSlug && slugStr && slugStr !== pid) {
          slugStr = String(ownerSlug).trim() + "/" + slugStr;
        }
        var githubSlug = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(slugStr) ? slugStr : "";
        if (!orgMeta && githubSlug) {
          var inferredOwner = githubSlug.split("/")[0];
          orgMeta = orgsList.find(function (o) { return o.slug.toLowerCase() === inferredOwner.toLowerCase(); }) || null;
        }
        var orgId = (orgMeta && orgMeta.id) || rawOrgKey || "workspace";
        var orgSlug = (orgMeta && orgMeta.slug) || ownerSlug || (githubSlug ? githubSlug.split("/")[0] : "workspace");
        var orgName = (orgMeta && orgMeta.name) || orgSlug;
        var existing = repoMap.get(pid) || {};
        var resolvedSeatRole = (st && st.seat_role) || raw.seat_role || existing.seat_role || ((st && st.backend_authorized === true) || raw.backend_authorized === true ? "contributor" : "overseer");
        var isOrgAdmin = Boolean((orgMeta && orgMeta.admin === true) || (!contributorOnlyMode && activeOrg && orgId === (activeOrg.cloud_org_id || activeOrg.id)));
        var resolvedAccessTier = isOrgAdmin
          ? "admin"
          : (String(resolvedSeatRole).toLowerCase() === "contributor" || (st && st.backend_authorized === true) || raw.backend_authorized === true
            ? "contributor"
            : ((st && st.darkmatter_authorized === true) || raw.darkmatter_authorized === true || raw.seat_assigned === true
              ? "observer"
              : "free"));
        repoMap.set(pid, {
          id: pid,
          repo_id: pid,
          label: raw.name || existing.label || githubSlug || pid,
          name: raw.name || existing.name || githubSlug || pid,
          github_slug: githubSlug || existing.github_slug || "",
          organization_id: orgId,
          cloud_org_id: (orgMeta && orgMeta.cloud_org_id) || raw.cloud_org_id || existing.cloud_org_id || orgId,
          organization_slug: orgSlug,
          organization_name: orgName,
          seat_role: resolvedSeatRole,
          access_tier: resolvedAccessTier,
          branch: raw.default_branch || raw.branch || existing.branch || "main",
          head_sha: String(raw.head_sha || raw.commit_sha || existing.head_sha || ""),
          module_count: Number(raw.module_count || existing.module_count || 0),
          edge_count: Number(raw.edge_count || existing.edge_count || 0),
          tasks_open: Number(raw.tasks_open || existing.tasks_open || 0),
          active_agent_count: Number(raw.active_agent_count || raw.active_agents || existing.active_agent_count || 0),
          event_count: Number(raw.event_count || existing.event_count || 0),
          updated_at: String(raw.updated_at || raw.last_synced_at || raw.last_event_at || existing.updated_at || ""),
          governance_posture: String(raw.governance_posture || raw.posture || existing.governance_posture || "quiet_verified")
        });
      }

      if (accountSnapshot && Array.isArray(accountSnapshot.projects)) {
        for (var pi = 0; pi < accountSnapshot.projects.length; pi++) {
          upsertRepo(accountSnapshot.projects[pi], null, null);
        }
      }
      if (accountSnapshot && Array.isArray(accountSnapshot.project_details)) {
        for (var di = 0; di < accountSnapshot.project_details.length; di++) {
          upsertRepo(accountSnapshot.project_details[di], accountSnapshot.project_details[di], null);
        }
      }
      for (var li = 0; li < orgProjects.length; li++) {
        var op = orgProjects[li];
        if (!op || !op.project_id) continue;
        upsertRepo(op, projectStates.get(op.project_id) || null, activeOrg);
      }

      return {
        generated_at: new Date().toISOString(),
        organizations: orgsList,
        repositories: Array.from(repoMap.values())
      };
    }

    function startConstellationLivePoller() {
      stopConstellationLivePoller();
      if (!hasUnifiedDarkmatterStage() || !session || !currentUser || skewBlocked) return;
      if (constellationPollIntervalMs <= 0 || typeof setInterval !== "function") return;
      var isRealBrowser = typeof window !== "undefined" && typeof window.document !== "undefined" && doc === window.document;
      if (!isRealBrowser && d.enableLiveConstellationPoll !== true) return;
      var myEpoch = sessionEpoch;
      constellationPollTimer = setInterval(function () {
        if (myEpoch !== sessionEpoch || !session || !currentUser || skewBlocked) {
          stopConstellationLivePoller();
          return;
        }
        if (doc && doc.visibilityState === "hidden") return;
        edgePost("account-register", { operation: "account" }, {
          sessionEpoch: myEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        }).then(function (fresh) {
          if (myEpoch !== sessionEpoch || !session || !fresh || fresh.account_id !== currentUser.id) return;
          accountSnapshot = fresh;
          applySharingHistory(fresh);
          adminOrgs = flow.listAdminOrganizations(fresh.organizations);
          var constellation = buildAllAccessibleConstellationCatalog();
          if (darkmatterHandle && typeof darkmatterHandle.updateAdapterData === "function") {
            darkmatterHandle.updateAdapterData({ constellation: constellation });
          }
        }).catch(function () {});
      }, constellationPollIntervalMs);
    }

    async function resolveDarkmatterOrganizationId(repoId, requestOptions) {
      // A browser repository never participates in hosted organization discovery.
      if (browserRepositoryId(repoId)) return "";
      var project = orgProjects.find(function (entry) {
        return entry && entry.project_id === repoId;
      });
      if (project && (project.cloud_org_id || project.organization_id)) {
        return project.cloud_org_id || project.organization_id;
      }
      if (accountSnapshot && Array.isArray(accountSnapshot.project_details)) {
        var detailMatch = accountSnapshot.project_details.find(function (entry) {
          return entry && entry.project_id === repoId;
        });
        if (detailMatch && (detailMatch.cloud_org_id || detailMatch.organization_id)) {
          return detailMatch.cloud_org_id || detailMatch.organization_id;
        }
      }
      if (accountSnapshot && Array.isArray(accountSnapshot.projects)) {
        var projMatch = accountSnapshot.projects.find(function (entry) {
          return entry && entry.project_id === repoId;
        });
        if (projMatch) {
          if (projMatch.cloud_org_id) return projMatch.cloud_org_id;
          if (projMatch.organization_id && Array.isArray(accountSnapshot.organizations)) {
            var orgRec = accountSnapshot.organizations.find(function (o) {
              return o && (o.id === projMatch.organization_id || o.cloud_org_id === projMatch.organization_id);
            });
            if (orgRec && (orgRec.cloud_org_id || orgRec.id)) return orgRec.cloud_org_id || orgRec.id;
          }
        }
      }
      if (!project && !accountSnapshot) return "";
      var access = await edgePost("account-status", {
        project_id: repoId,
        operation: "access_details"
      }, requestOptions);
      if (!access || (access.backend_authorized !== true && access.darkmatter_authorized !== true)) return "";
      var resolvedOrgId = access.cloud_org_id || access.organization_id || null;
      if (project) project.organization_id = resolvedOrgId;
      return resolvedOrgId || "";
    }

    function hasActiveAdminSeat() {
      return buildAuthorizedDarkmatterRepositories().length > 0;
    }

    function deriveHorizonEntryFromSnapshot(repo, rawSnap, opts) {
      if (darkmatterApi && typeof darkmatterApi.deriveHorizonEntry === "function") {
        return darkmatterApi.deriveHorizonEntry(repo, rawSnap, opts);
      }
      var snap = (darkmatterApi && typeof darkmatterApi.normalizeSnapshot === "function")
        ? darkmatterApi.normalizeSnapshot(rawSnap)
        : (rawSnap || {});
      var sum = snap.summary || {};
      var src = snap.source || {};
      var freshness = typeof src.freshness === "string" && src.freshness.trim() ? src.freshness.trim() : "unavailable";
      var tStatus = snap.telemetry_status || (freshness === "live" ? "live" : "unavailable");
      var isUnavail = tStatus === "unavailable";
      var wells = Array.isArray(snap.gravity_wells) ? snap.gravity_wells : [];
      var attention = Array.isArray(snap.attention) ? snap.attention : [];
      var entry = {
        id: repo.id,
        label: repo.label || repo.name || repo.id,
        name: repo.name || repo.label || repo.id,
        mode: src.mode || "cloud",
        freshness: freshness,
        telemetry_status: tStatus,
        telemetry_label: (darkmatterApi && typeof darkmatterApi.formatTelemetryLabel === "function")
          ? darkmatterApi.formatTelemetryLabel(tStatus, freshness)
          : (isUnavail ? "Telemetry unavailable" : "Live"),
        last_verified_at: snap.last_verified_at || (opts && opts.lastVerifiedAt) || null,
        refresh_available: true,
        unavailable_surfaces: Array.isArray(snap.unavailable_surfaces) ? snap.unavailable_surfaces.slice() : [],
        degraded_reads: Array.isArray(snap.degraded_reads) ? snap.degraded_reads.slice() : [],
        active_agents: sum.active_agents ?? null,
        tasks_open: sum.tasks_open ?? null,
        tasks_in_progress: sum.tasks_in_progress ?? null,
        tasks_blocked: sum.tasks_blocked ?? null,
        tasks_done: sum.tasks_done ?? null,
        tasks_verified_done: sum.tasks_verified_done ?? null,
        tasks_claimed_done: sum.tasks_claimed_done ?? null,
        tasks_active_leased: sum.tasks_active_leased ?? (sum.tasks_active_lease ?? null),
        tasks_stale_leased: sum.tasks_stale_leased ?? (sum.tasks_stale_lease ?? null),
        gravity_mass: isUnavail ? null : wells.length,
        attention_count: isUnavail ? null : attention.length,
        human_attention_count: isUnavail
          ? null
          : attention.filter(function (a) {
              return a && a.requires_human_action && a.category !== "claimed_unverified_gap";
            }).length,
        event_count: sum.event_count ?? null,
        watermark: src.watermark ?? null
      };
      entry.posture = (darkmatterApi && typeof darkmatterApi.classifyRepoPosture === "function")
        ? darkmatterApi.classifyRepoPosture(entry)
        : (isUnavail ? "telemetry_unavailable" : "quiet_verified");
      return entry;
    }

    function computeHorizonTotals(entries) {
      if (darkmatterApi && typeof darkmatterApi.computeHorizonTotals === "function") {
        return darkmatterApi.computeHorizonTotals(entries);
      }
      var list = Array.isArray(entries) ? entries.filter(Boolean) : [];
      function sumOrNull(field) {
        if (list.length === 0) return 0;
        if (list.some(function (r) { return r[field] == null; })) return null;
        return list.reduce(function (acc, r) { return acc + Number(r[field] || 0); }, 0);
      }
      return {
        repositories_total: list.length,
        telemetry_live_count: list.filter(function (r) { return r.telemetry_status === "live"; }).length,
        telemetry_partial_count: list.filter(function (r) { return r.telemetry_status === "partial"; }).length,
        telemetry_stale_count: list.filter(function (r) { return r.telemetry_status === "stale"; }).length,
        telemetry_unavailable_count: list.filter(function (r) { return r.telemetry_status === "unavailable"; }).length,
        has_unknown_telemetry: list.some(function (r) { return r.telemetry_status && r.telemetry_status !== "live"; }),
        last_verified_at: null,
        refresh_available: true,
        quiet_verified_count: list.filter(function (r) { return r.posture === "quiet_verified"; }).length,
        active_verified_count: list.filter(function (r) { return r.posture === "active_verified"; }).length,
        busy_unproven_count: list.filter(function (r) { return r.posture === "busy_unproven"; }).length,
        attention_required_count: list.filter(function (r) { return r.posture === "attention_required"; }).length,
        total_active_agents: sumOrNull("active_agents"),
        total_tasks_open: sumOrNull("tasks_open"),
        total_tasks_in_progress: sumOrNull("tasks_in_progress"),
        total_tasks_blocked: sumOrNull("tasks_blocked"),
        total_tasks_done: sumOrNull("tasks_done"),
        total_verified_done: sumOrNull("tasks_verified_done"),
        total_claimed_unverified: sumOrNull("tasks_claimed_done"),
        total_active_leases: sumOrNull("tasks_active_leased"),
        total_stale_leases: sumOrNull("tasks_stale_leased"),
        total_human_attention: sumOrNull("human_attention_count")
      };
    }

    function createCombinedAbortSignal(sigA, sigB) {
      if (!sigA) return { signal: sigB || null, cleanup: function () {} };
      if (!sigB) return { signal: sigA, cleanup: function () {} };
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.any === "function") {
        return { signal: AbortSignal.any([sigA, sigB]), cleanup: function () {} };
      }
      if (typeof AbortController !== "function") return { signal: sigB, cleanup: function () {} };
      var ctrl = new AbortController();
      function onAbort() {
        try { ctrl.abort(); } catch (_) {}
      }
      if (sigA.aborted || sigB.aborted) {
        onAbort();
        return { signal: ctrl.signal, cleanup: function () {} };
      }
      sigA.addEventListener("abort", onAbort, { once: true });
      sigB.addEventListener("abort", onAbort, { once: true });
      return {
        signal: ctrl.signal,
        cleanup: function () {
          try { sigA.removeEventListener("abort", onAbort); } catch (_) {}
          try { sigB.removeEventListener("abort", onAbort); } catch (_) {}
        }
      };
    }

    function updateDarkmatterSeatHelperBar() {
      var helperBar = byId("admin-darkmatter-seat-bar");
      if (!helperBar) return;
      var showHelper = activeTab === "darkmatter" &&
        !contributorOnlyMode &&
        orgProjects.length > 0 &&
        buildAuthorizedDarkmatterRepositories().length === 0;
      helperBar.hidden = !showHelper;
    }

    var PREVIEW_DECAPODLABS_REPOS = Object.freeze([
      "DecapodLabs/darkmatter",
      "DecapodLabs/decapod",
      "DecapodLabs/memoria",
      "DecapodLabs/pincher",
      "DecapodLabs/amnion",
      "DecapodLabs/dactyl",
      "DecapodLabs/decapodlabs.github.io",
      "DecapodLabs/homebrew-tap",
      "DecapodLabs/accountable-agentic-execution"
    ]);
    var PREVIEW_PUBLIC_REPOS = Object.freeze([
      "uber-go/ratelimit",
      "uber-go/zap",
      "uber-go/fx",
      "julienschmidt/httprouter",
      "expressjs/express",
      "hashicorp/raft",
      "hashicorp/hcl",
      "hashicorp/terraform",
      "fastapi/fastapi",
      "tokio-rs/axum",
      "redis/redis",
      "prometheus/prometheus",
      "golang/go",
      "kubernetes/kubernetes",
      "kubernetes/apimachinery",
      "kubernetes/client-go"
    ]);

    function normalizePreviewEstateId(rawValue, fallback) {
      var s = typeof rawValue === "string" ? rawValue.trim().toLowerCase() : "";
      if (s === "decapodlabs" || s === "decapod-labs" || s === "decapod_labs" || s === "decapod") {
        return "decapodlabs";
      }
      if (s === "public" || s === "oss" || s === "other" || s === "showcase" || s === "third-party" || s === "ratelimit") {
        return "public";
      }
      return fallback === "public" ? "public" : "decapodlabs";
    }

    function resolvePreviewDefaultEstate() {
      var meta = doc && typeof doc.querySelector === "function"
        ? doc.querySelector('meta[name="darkmatter-public-preview"]')
        : null;
      var content = meta && typeof meta.getAttribute === "function"
        ? (meta.getAttribute("content") || meta.content || "")
        : (meta && meta.content ? meta.content : "");
      if (String(content).trim() === "ratelimit-v0.3.1") return "public";
      return "decapodlabs";
    }

    function findAllowlistedPreviewRepo(rawRepo, preferredEstate) {
      var clean = typeof rawRepo === "string" ? rawRepo.trim() : "";
      if (!clean) return null;
      var runtime = getSuperstructureRuntime();
      if (runtime && typeof runtime.findPublicPreviewEntry === "function") {
        var matched = runtime.findPublicPreviewEntry(clean, preferredEstate || "");
        if (matched && matched.entry) {
          return { estateId: matched.estateId, repoId: matched.entry.repository };
        }
        if (matched && matched.unavailable) {
          return { estateId: matched.estateId, repoId: matched.unavailable.repository };
        }
        if (preferredEstate) {
          var anyMatched = runtime.findPublicPreviewEntry(clean, "");
          if (anyMatched && anyMatched.entry) {
            return { estateId: anyMatched.estateId, repoId: anyMatched.entry.repository };
          }
          if (anyMatched && anyMatched.unavailable) {
            return { estateId: anyMatched.estateId, repoId: anyMatched.unavailable.repository };
          }
        }
      }
      var lower = clean.toLowerCase();
      for (var i = 0; i < PREVIEW_DECAPODLABS_REPOS.length; i++) {
        if (PREVIEW_DECAPODLABS_REPOS[i].toLowerCase() === lower) {
          return { estateId: "decapodlabs", repoId: PREVIEW_DECAPODLABS_REPOS[i] };
        }
      }
      if (lower === "decapodlabs/chela") {
        return { estateId: "decapodlabs", repoId: "DecapodLabs/chela" };
      }
      for (var j = 0; j < PREVIEW_PUBLIC_REPOS.length; j++) {
        if (PREVIEW_PUBLIC_REPOS[j].toLowerCase() === lower) {
          return { estateId: "public", repoId: PREVIEW_PUBLIC_REPOS[j] };
        }
      }
      return null;
    }

    function resolvePreviewDeepLinkFromUrl(urlObj) {
      var defaultEstate = resolvePreviewDefaultEstate();
      if (!urlObj || !urlObj.searchParams) {
        return { hasExplicitEstate: false, estateId: defaultEstate, repoId: "" };
      }
      var rawEstate = urlObj.searchParams.get("estate");
      var hasExplicitEstate = Boolean(rawEstate && rawEstate.trim());
      var estateId = hasExplicitEstate ? normalizePreviewEstateId(rawEstate, defaultEstate) : defaultEstate;
      var rawRepo = urlObj.searchParams.get("repo") || "";
      var matchedRepo = findAllowlistedPreviewRepo(rawRepo, hasExplicitEstate ? estateId : "");
      if (matchedRepo) {
        return {
          hasExplicitEstate: hasExplicitEstate || matchedRepo.estateId !== defaultEstate,
          estateId: matchedRepo.estateId,
          repoId: matchedRepo.repoId
        };
      }
      return {
        hasExplicitEstate: hasExplicitEstate,
        estateId: estateId,
        repoId: ""
      };
    }

    function buildPreviewUrlPath(estateId, repoId) {
      var normalized = normalizePreviewEstateId(estateId, resolvePreviewDefaultEstate());
      var params = new URLSearchParams();
      params.set("estate", normalized);
      if (repoId) params.set("repo", repoId);
      return "/darkmatter/?" + params.toString();
    }

    function syncPreviewUrlState(estateId, repoId, historyMode) {
      if (!winHistory || !hasUnifiedDarkmatterStage()) return;
      var signedInNow = Boolean(
        !skewBlocked &&
        flowOk &&
        profile &&
        flow.validateSessionRecord(session, profile.projectOrigin, nowSec())
      );
      if (signedInNow) return;
      var nextUrl = buildPreviewUrlPath(estateId, repoId);
      try {
        var cur = new URL(winLocation.href);
        if (cur.pathname + cur.search === nextUrl) return;
      } catch (_) {}
      try {
        if (historyMode === "push" && typeof winHistory.pushState === "function") {
          winHistory.pushState({ previewEstate: estateId, previewRepo: repoId || "" }, "", nextUrl);
        } else if (typeof winHistory.replaceState === "function") {
          winHistory.replaceState({ previewEstate: estateId, previewRepo: repoId || "" }, "", nextUrl);
        }
      } catch (_) {}
    }

    function updatePreviewEstateChrome() {
      var isPublicOther = activePreviewEstate === "public";
      var decapodTab = byId("dm-preview-estate-decapodlabs");
      var publicTab = byId("dm-preview-estate-public");
      if (decapodTab) {
        if (decapodTab.classList && typeof decapodTab.classList.toggle === "function") {
          decapodTab.classList.toggle("is-active", !isPublicOther);
        }
        if (typeof decapodTab.setAttribute === "function") {
          decapodTab.setAttribute("aria-selected", isPublicOther ? "false" : "true");
          decapodTab.setAttribute("tabindex", isPublicOther ? "-1" : "0");
        }
      }
      if (publicTab) {
        if (publicTab.classList && typeof publicTab.classList.toggle === "function") {
          publicTab.classList.toggle("is-active", isPublicOther);
        }
        if (typeof publicTab.setAttribute === "function") {
          publicTab.setAttribute("aria-selected", isPublicOther ? "true" : "false");
          publicTab.setAttribute("tabindex", isPublicOther ? "0" : "-1");
        }
      }
      var orientBadge = byId("dm-preview-orientation-badge");
      var orientCopy = byId("dm-preview-orientation-copy");
      if (orientBadge) {
        orientBadge.textContent = isPublicOther ? "Other Public Estates" : "Decapod Labs Estate";
      }
      if (orientCopy) {
        orientCopy.textContent = isPublicOther
          ? "Explore 18 real public repos across 11 orgs (uber-go, hashicorp, kubernetes, DecapodLabs). Your own workspace starts with a single repository."
          : "Pinned public projections of 9 Decapod Labs repos + live Custody proofs on decapod & dactyl.";
      }
      var demoEyebrow = byId("dm-preview-demo-eyebrow");
      var demoLead = byId("dm-preview-demo-lead");
      var demoCoverage = byId("dm-preview-demo-coverage");
      var demoSwitchBtn = byId("dm-preview-demo-switch-estate-btn");
      if (demoEyebrow) {
        demoEyebrow.textContent = isPublicOther
          ? "Other Public Estates · 18 Public Repos"
          : "Decapod Labs Public Estate · 9 Repos";
      }
      if (demoLead) {
        demoLead.textContent = isPublicOther
          ? "Explore an established engineering estate of 18 real open-source repositories across 11 organizations, including uber-go, hashicorp, kubernetes, and live governed DecapodLabs snapshots. Your own workspace begins with a single repository."
          : "Explore the actual public Decapod Labs engineering estate (Darkmatter, Decapod, Memoria, Pincher, Amnion, Dactyl, site, tap, and benchmarks, including live Custody proofs on decapod and dactyl) exported by darkmatter/5.2.10. Switch anytime to 18 public repos across uber-go, hashicorp, and kubernetes.";
      }
      if (demoCoverage) {
        demoCoverage.textContent = isPublicOther
          ? "Coverage: 18 pinned public repositories across 11 organizations with static module graphs, live Custody proofs on DecapodLabs/decapod & dactyl, and SHA-256 verified source snapshots."
          : "Coverage: 9 verified public Decapod Labs repositories with pinned darkmatter/5.2.10 source projections and recent commit windows (plus live Custody proofs on decapod & dactyl). DecapodLabs/chela (1a5542ff) contains only LICENSE (0 source modules) and is omitted rather than fabricated.";
      }
      if (demoSwitchBtn) {
        demoSwitchBtn.textContent = isPublicOther
          ? "Return to Decapod Labs estate \u2192"
          : "Explore other public estates \u2192";
      }
      var upstreamLink = byId("dm-preview-upstream-link");
      if (upstreamLink) {
        if (isPublicOther) {
          upstreamLink.href = "https://github.com/uber-go/ratelimit/tree/61eed72d6bdef7c5f51be1c7ae7c824750f53efe";
          if (typeof upstreamLink.setAttribute === "function") {
            upstreamLink.setAttribute("aria-label", "Open uber-go/ratelimit v0.3.1 on GitHub");
          }
        } else {
          upstreamLink.href = "https://github.com/DecapodLabs/darkmatter/tree/03065f23aa04fda358c802d15f75c8f092920ba8";
          if (typeof upstreamLink.setAttribute === "function") {
            upstreamLink.setAttribute("aria-label", "Open DecapodLabs/darkmatter main@03065f23 on GitHub");
          }
        }
      }
    }

    function selectPreviewEstate(nextEstateId, opts) {
      var options = opts || {};
      var normalized = normalizePreviewEstateId(nextEstateId, resolvePreviewDefaultEstate());
      var nextRepo = "";
      if (typeof options.repoId === "string" && options.repoId.trim()) {
        var matched = findAllowlistedPreviewRepo(options.repoId, normalized);
        if (matched && matched.estateId === normalized) {
          nextRepo = matched.repoId;
        }
      }
      var estateChanged = activePreviewEstate !== normalized;
      var repoChanged = activePreviewRepoId !== nextRepo;
      activePreviewEstate = normalized;
      activePreviewRepoId = nextRepo;
      // Clear any stale cross-estate selection atomically.
      selectedRepoProjectId = nextRepo || null;
      if (estateChanged || repoChanged) {
        previewEstateGeneration++;
      }
      clearAllHoverTimers();
      resetPreviewHoverState();
      hidePopoverIfOpen(byId("dm-preview-demo-popover"));
      hidePopoverIfOpen(byId("dm-preview-access-popover"));
      hidePopoverIfOpen(byId("dm-preview-film-popover"));
      hidePopoverIfOpen(byId("dm-preview-investigation-popover"));
      updatePreviewEstateChrome();
      if (!options.skipHistory) {
        syncPreviewUrlState(activePreviewEstate, activePreviewRepoId, options.replaceHistory ? "replace" : "push");
      }
      var currentlySignedIn = Boolean(
        !skewBlocked &&
        flowOk &&
        profile &&
        flow.validateSessionRecord(session, profile.projectOrigin, nowSec())
      );
      if (!currentlySignedIn && !skewBlocked && hasUnifiedDarkmatterStage()) {
        syncDarkmatterMount("preview");
      }
      return { estateId: activePreviewEstate, repoId: activePreviewRepoId };
    }

    function syncDarkmatterMount(forceMode) {
      var mountEl = byId("admin-darkmatter-mount") || byId("dm-stage-host");
      if (!mountEl || skewBlocked) return;

      var runtime = getSuperstructureRuntime();
      var wantPreview = forceMode === "preview" || !session || lifecycle.bootState === "unauthenticated_preview";
      var workspace = byId("admin-workspace");

      // Legacy non-unified test harness fallback (when runtime is not present and darkmatterApi is mocked).
      if (!runtime || typeof runtime.mountSuperstructure !== "function") {
        if (win && typeof win.addEventListener === "function" && !superstructureReadyListenerBound && hasUnifiedDarkmatterStage()) {
          superstructureReadyListenerBound = true;
          addManagedWindowListener(win, "decapod:superstructure-ready", function () {
            superstructureReadyListenerBound = false;
            syncDarkmatterMount();
          }, { once: true });
        }
        if (hasUnifiedDarkmatterStage() || wantPreview) return;
        if (
          activeTab !== "darkmatter" ||
          (workspace && workspace.hidden) ||
          !darkmatterApi ||
          typeof darkmatterApi.mount !== "function" ||
          !session
        ) {
          if (!hasUnifiedDarkmatterStage()) unmountDarkmatter();
          return;
        }
      }

      updateDarkmatterSeatHelperBar();

      if (!wantPreview && browserWorkspaceEnabled()) ensureBrowserWorkspace(runtime);
      var repos = wantPreview ? [] : buildAuthorizedDarkmatterRepositories().concat(browserRepositories());
      var constellationCatalog = wantPreview ? { organizations: [], repositories: [] } : browserWorkspaceCatalog();
      var chosenRepoId = selectedRepoProjectId && repos.some(function (r) { return r.id === selectedRepoProjectId; })
        ? selectedRepoProjectId
        : (repos[0] ? repos[0].id : (constellationCatalog.repositories[0] ? constellationCatalog.repositories[0].id : ""));
      var explicitRepoDeepLink = false;
      var previewDeepRepo = "";
      try {
        var locSearch = new URL(winLocation.href).searchParams;
        if (wantPreview) {
          if (activePreviewRepoId) {
            previewDeepRepo = activePreviewRepoId;
            explicitRepoDeepLink = true;
          } else {
            var urlResolved = resolvePreviewDeepLinkFromUrl(new URL(winLocation.href));
            if (urlResolved.repoId && urlResolved.estateId === activePreviewEstate) {
              previewDeepRepo = urlResolved.repoId;
              explicitRepoDeepLink = true;
            }
          }
        } else {
          explicitRepoDeepLink = Boolean(locSearch.get("repo") || locSearch.get("project"));
        }
      } catch (_) {}
      if (wantPreview && previewDeepRepo) {
        chosenRepoId = previewDeepRepo;
      }
      var savedAuthCtx = !wantPreview ? storeGet("last_authorized_context", 4096) : null;
      var returningToSource = Boolean(verificationReturnAccount && savedAuthCtx &&
        savedAuthCtx.user_id === verificationReturnAccount && savedAuthCtx.project_id === chosenRepoId);
      var isInitialCloudMount = !darkmatterHandle || darkmatterMountedMode === "preview";
      var previewNextCtxKey = "preview:" + activePreviewEstate + ":" + previewEstateGeneration + ":" + (activePreviewRepoId || "");
      var isInitialPreviewMount = !darkmatterHandle || darkmatterMountedMode === "cloud" || previewAdapterEstate !== activePreviewEstate || darkmatterContextKey !== previewNextCtxKey;
      var shouldLandInPreviewConstellation = Boolean(
        wantPreview &&
        isInitialPreviewMount &&
        hasUnifiedDarkmatterStage() &&
        !explicitRepoDeepLink
      );
      var shouldLandInConstellation = Boolean(
        shouldLandInPreviewConstellation ||
        (!wantPreview && browserWorkspaceEnabled() && !chosenRepoId && !explicitRepoDeepLink) ||
        (
          !wantPreview &&
          isInitialCloudMount &&
          hasUnifiedDarkmatterStage() &&
          !explicitRepoDeepLink &&
          !returningToSource &&
          !pendingGovernanceDeepLink &&
          constellationLandingDoneEpoch !== sessionEpoch
        )
      );
      var cloudParityApi = Object.prototype.hasOwnProperty.call(d, "cloudParity") ? d.cloudParity : root.DarkmatterCloudParity;

      if (runtime && typeof runtime.mountSuperstructure === "function") {
        if (typeof runtime.validateSuperstructureEngineContract === "function") {
          runtime.validateSuperstructureEngineContract(runtime.SUPERSTRUCTURE_ENGINE_CONTRACT);
        }
        if ((!previewAdapter || previewAdapterEstate !== activePreviewEstate) && typeof runtime.createPreviewAdapter === "function") {
          previewAdapterEstate = activePreviewEstate;
          previewAdapter = runtime.createPreviewAdapter({
            estate: activePreviewEstate,
            hostMenuActions: buildHostMenuActions()
          });
        }
        var selectedCap = wantPreview ? null : resolveSelectedRepositoryCapabilities(chosenRepoId);
        var nextAdapterCapKey = wantPreview
          ? "preview"
          : [
              chosenRepoId || "",
              selectedCap ? selectedCap.state : "none",
              selectedCap ? selectedCap.viewerRole : "none",
              selectedCap && selectedCap.enableBrowserGitHubSource ? "1" : "0",
              activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : ""
            ].join("|");
        if (cloudAdapter && cloudAdapterCapabilityKey !== nextAdapterCapKey) {
          if (typeof cloudAdapter.resetProtectedState === "function") {
            try { cloudAdapter.resetProtectedState("capability_changed"); } catch (_) {}
          }
          cloudAdapter = null;
        }
        if (!cloudAdapter && typeof runtime.createCloudSourceFreeAdapter === "function") {
          cloudAdapterCapabilityKey = nextAdapterCapKey;
          cloudAdapter = runtime.createCloudSourceFreeAdapter({
            getAuthContext: function () {
              var fullCatalog = buildAllAccessibleConstellationCatalog();
              return {
                authenticated: Boolean(!skewBlocked && session && currentUser),
                sessionEpoch: sessionEpoch,
                organizationId: activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : "",
                organizationLabel: activeOrg ? (activeOrg.scm_owner_slug || "Organization") : "Darkmatter",
                repositories: buildAuthorizedDarkmatterRepositories(),
                allOrganizations: fullCatalog.organizations,
                allRepositories: fullCatalog.repositories,
                getGovernanceDecisions: function (repoId) {
                  if (!Array.isArray(pendingGovernanceRequests)) return [];
                  if (!repoId || repoId === "__horizon__") return pendingGovernanceRequests.slice();
                  var scoped = pendingGovernanceRequests.filter(function (item) {
                    return item && (!item.project_id || item.project_id === repoId);
                  });
                  return scoped.length > 0 ? scoped : pendingGovernanceRequests.slice();
                },
                submitGovernanceDecision: function (item, decisionAction, rawReason) {
                  return submitGovernanceDecision(item, decisionAction, rawReason, null);
                },
                isAdmin: Boolean(!contributorOnlyMode && activeOrg),
                priorPurchaser: sharingEligibility === "paid",
                promotionalSuppressed: sharingEligibility === "paid",
                fetchSharedAccessStatus: async function (opts) {
                  var targetRepo = String((opts && (opts.repository || opts.repoId)) || "").trim();
                  var targetOrgId = activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : "";
                  var details = Array.isArray(accountSnapshot && accountSnapshot.project_details)
                    ? accountSnapshot.project_details
                    : [];
                  var matched = details.find(function (p) {
                    return p && (p.project_id === targetRepo || p.scm_slug === targetRepo || p.repository === targetRepo || p.name === targetRepo);
                  }) || null;
                  var isContributor = Boolean(matched && matched.seat_role === "contributor" && matched.backend_authorized === true);
                  var isObserver = Boolean(matched && matched.seat_role === "overseer");
                  var reqState = { status: isContributor ? "active" : "idle", request_id: "" };
                  if (isObserver && targetRepo && !isContributor) {
                    try {
                      var st = await edgePost("contributor-approvals", {
                        operation: "request_status",
                        organization_id: (matched && matched.organization_id) || targetOrgId || undefined,
                        project_id: (matched && matched.project_id) || targetRepo
                      }, { sessionEpoch: sessionEpoch, signal: opts && opts.signal ? opts.signal : null });
                      if (st && typeof st.status === "string") reqState = st;
                    } catch (_) {}
                  }
                  return {
                    ok: true,
                    repository: (matched && (matched.scm_slug || matched.repository || matched.name || matched.project_id)) || targetRepo,
                    organization: (matched && matched.organization_id) || targetOrgId,
                    account: currentUser ? currentUser.id : "",
                    role: isContributor ? "contributor" : (isObserver ? "observer" : "free"),
                    roleVerified: Boolean(matched && (isContributor || isObserver)),
                    source: "cloud",
                    isAdmin: Boolean(!contributorOnlyMode && activeOrg),
                    orgFunded: isObserver,
                    priorPurchaser: sharingEligibility === "paid",
                    promotionalSuppressed: sharingEligibility === "paid",
                    requestStatus: reqState.status || "idle",
                    requestId: reqState.request_id || "",
                    requestAvailable: isObserver && !isContributor,
                    requestDestination: "organization admin approval queue"
                  };
                },
                requestContributorAccess: async function (opts) {
                  var targetRepo = String((opts && (opts.repository || opts.repoId)) || "").trim();
                  var targetOrgId = String((opts && opts.organization) || (activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : "")).trim();
                  if (!targetRepo) {
                    return { ok: false, status: "error", message: "Repository could not be resolved." };
                  }
                  var details = Array.isArray(accountSnapshot && accountSnapshot.project_details)
                    ? accountSnapshot.project_details
                    : [];
                  var matches = details.filter(function (p) {
                    return p && (p.project_id === targetRepo || p.scm_slug === targetRepo || p.repository === targetRepo || p.name === targetRepo);
                  });
                  if (matches.length > 1) {
                    var distinctMatchOrgs = new Set(matches.map(function (m) { return String(m.organization_id || m.cloud_org_id || ""); }).filter(Boolean));
                    if (distinctMatchOrgs.size > 1 && !targetOrgId) {
                      return { ok: false, status: "error", message: "Ambiguous repository target across multiple organizations." };
                    }
                    matches = matches.filter(function (m) {
                      return m.organization_id === targetOrgId || m.cloud_org_id === targetOrgId;
                    });
                  }
                  var matched = matches.length === 1 ? matches[0] : null;
                  if (!matched || matched.seat_role !== "overseer" || matched.backend_authorized === true) {
                    return { ok: false, status: "error", message: "Contributor request is only available for an eligible Observer repository." };
                  }
                  var projectId = matched.project_id;
                  var orgId = matched.organization_id || targetOrgId;
                  if (!projectId || !orgId) {
                    return { ok: false, status: "error", message: "Repository organization could not be resolved." };
                  }
                  if (targetOrgId && matched.organization_id && targetOrgId !== matched.organization_id && targetOrgId !== matched.cloud_org_id) {
                    return { ok: false, status: "error", message: "Repository does not belong to the targeted organization." };
                  }
                  var payload = {
                    operation: "request",
                    project_id: projectId,
                    organization_id: orgId,
                    requested_role: "contributor"
                  };
                  return edgePost("contributor-approvals", payload, {
                    sessionEpoch: sessionEpoch,
                    signal: opts && opts.signal ? opts.signal : null
                  });
                },
                openSeatManagement: function () {
                  if (typeof openAdminDrawer === "function") {
                    openAdminDrawer("billing");
                  }
                  return { ok: true };
                }
              };
            },
            edgePost: edgePost,
            edgeGet: edgeGet,
            onAuthRevoked: function (ev) {
              if (ev && ev.status === 401) {
                handleExpiredOrRevokedSession("Your session expired. Sign in again to continue.", true);
              } else {
                var actorId = currentUser && currentUser.id;
                var pendingConsentRestore = Boolean(onboardingDrawerOpen || (actorId && readRepoConsentDraft(actorId)));
                clearProtectedCanvasState((ev && ev.code) || "authorization_denied");
                if (pendingConsentRestore) {
                  return;
                }
                transitionBootState("denied_revoked");
                showDeniedPanel(
                  "Access restricted",
                  "Repository seat authorization required",
                  "Your active contributor seat for this repository could not be verified.",
                  "Switch organizations or connect a repository with an active seat.",
                  adminOrgs.length > 0
                );
              }
            },
            getHostMenuActions: buildHostMenuActions,
            parityApi: cloudParityApi,
            normalizeManifold: normalizeCloudManifoldPayloadPure,
            resolveOrganizationId: resolveDarkmatterOrganizationId,
            viewerRole: selectedCap ? selectedCap.viewerRole : "none",
            enableBrowserGitHubSource: Boolean(selectedCap && selectedCap.enableBrowserGitHubSource === true),
            getProviderToken: function () { return inMemoryProviderToken; },
            hasRepoScope: function () { return inMemoryProviderTokenHasRepoScope; },
            getGitScope: selectedGitScope,
            requestSourceAuthorization: function (ctx) {
              if (ctx && typeof ctx.repoId === "string" && ctx.repoId) {
                selectedRepoProjectId = ctx.repoId;
              }
              persistLastAuthorizedContext();
              var authKind = (currentUser && flow.hasVerifiedProvider(currentUser, "github")) ? "sign_in" : "link";
              return beginAuth("github", authKind, true);
            }
          });
        }

        var wantBrowser = !wantPreview && browserAdapter && browserWorkspaceEnabled() &&
          (!chosenRepoId || browserRepositoryId(chosenRepoId));
        var nextAdapter = wantPreview ? previewAdapter : (wantBrowser ? browserAdapter : cloudAdapter);
        var nextMode = wantPreview ? "preview" : (wantBrowser ? "browser_github" : "cloud");
        if (!wantPreview && !browserWorkspaceEnabled()) {
          startConstellationLivePoller();
        } else {
          stopConstellationLivePoller();
        }

        // SINGLE PERSISTENT MOUNT: NEVER unmount/recreate WebGL2 canvas on org switch, settings drawer, theme, or poll!
        if (darkmatterHandle) {
          var nextContextKey = wantPreview
            ? previewNextCtxKey
            : (sessionEpoch + ":" + (activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : nextMode));
          var modeOrContextChanged = darkmatterMountedMode !== nextMode || darkmatterContextKey !== nextContextKey;
          var hostMenuActions = buildHostMenuActions();
          if (typeof darkmatterHandle.updateAdapterData === "function") {
            darkmatterHandle.updateAdapterData({
              adapter: nextAdapter,
              hostMenuActions: hostMenuActions,
              onAddRepositories: function () { openOnboardingDrawer({ step: "verify" }); },
              mode: nextMode,
              viewerRole: selectedCap ? selectedCap.viewerRole : "none",
              enableBrowserGitHubSource: Boolean(selectedCap && selectedCap.enableBrowserGitHubSource === true),
              capabilities: selectedCap,
              repositories: repos,
              constellation: wantPreview ? undefined : constellationCatalog,
              initialView: shouldLandInConstellation ? "galaxy" : undefined,
              selectedRepoId: shouldLandInConstellation ? null : chosenRepoId,
              organizationId: activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : ""
            });
          }
          if (typeof darkmatterHandle.setOptions === "function") {
            darkmatterHandle.setOptions({
              adapter: nextAdapter,
              mode: nextMode,
              viewerRole: selectedCap ? selectedCap.viewerRole : "none",
              enableBrowserGitHubSource: Boolean(selectedCap && selectedCap.enableBrowserGitHubSource === true),
              capabilities: selectedCap,
              theme: currentTheme,
              repositories: repos,
              selectedRepoId: shouldLandInConstellation ? null : chosenRepoId,
              hostMenuActions: hostMenuActions,
              onAddRepositories: function () { openOnboardingDrawer({ step: "verify" }); }
            });
          }
          if (typeof darkmatterHandle.setTheme === "function") {
            darkmatterHandle.setTheme(currentTheme);
          }
          if (shouldLandInConstellation) {
            if (!wantPreview) constellationLandingDoneEpoch = sessionEpoch;
            if (darkmatterHandle.workspace && typeof darkmatterHandle.workspace.enterGalaxyView === "function") {
              try { darkmatterHandle.workspace.enterGalaxyView(); } catch (_) {}
            }
          } else if (chosenRepoId && modeOrContextChanged && typeof darkmatterHandle.setRepository === "function") {
            darkmatterHandle.setRepository(chosenRepoId);
          }
          darkmatterMountedMode = nextMode;
          darkmatterContextKey = nextContextKey;
          syncGitView(mountEl);
          syncBrowserPickerButton(mountEl);
          syncLegacyTopbarVisibility();
          publishLifecycleTelemetry();
          return;
        }

        if (shouldLandInConstellation && !wantPreview) {
          constellationLandingDoneEpoch = sessionEpoch;
        }
        darkmatterHandle = runtime.mountSuperstructure({
          rootEl: mountEl,
          adapter: nextAdapter,
          initialOptions: {
            workspace: hasUnifiedDarkmatterStage() ? true : undefined,
            initialView: shouldLandInConstellation ? "galaxy" : undefined,
            mode: nextMode,
            title: "Darkmatter",
            theme: currentTheme,
            repositories: repos,
            selectedRepoId: shouldLandInConstellation ? null : chosenRepoId,
            pollIntervalMs: darkmatterPollIntervalMs,
            hostMenuActions: buildHostMenuActions(),
            onAddRepositories: function () { openOnboardingDrawer({ step: "verify" }); },
            onThemeChange: function (nextTheme) {
              if ((nextTheme === "light" || nextTheme === "dark") && nextTheme !== currentTheme) {
                applyTheme(nextTheme, true);
              }
            },
            onSelectRepo: function (repoId, repoMeta) {
              if (darkmatterMountedMode === "preview") {
                var matchedPreview = findAllowlistedPreviewRepo(repoId, activePreviewEstate);
                if (matchedPreview && matchedPreview.estateId === activePreviewEstate) {
                  activePreviewRepoId = matchedPreview.repoId;
                  selectedRepoProjectId = matchedPreview.repoId;
                  syncPreviewUrlState(activePreviewEstate, activePreviewRepoId, "push");
                } else if (!repoId) {
                  activePreviewRepoId = "";
                  selectedRepoProjectId = null;
                  syncPreviewUrlState(activePreviewEstate, "", "push");
                }
                return false;
              }
              var previous = selectedRepoProjectId;
              selectedRepoProjectId = repoId || null;
              var switchedBrowserBoundary = previous !== selectedRepoProjectId &&
                browserRepositoryId(previous) !== browserRepositoryId(selectedRepoProjectId);
              if (switchedBrowserBoundary) {
                syncObserverRequestUi();
                renderAccountAvatarDock();
                syncDarkmatterMount();
                return true;
              }
              var targetOrgId = (repoMeta && (repoMeta.cloud_org_id || repoMeta.organization_id)) || "";
              if (!targetOrgId && repoId && constellationCatalog && Array.isArray(constellationCatalog.repositories)) {
                var catMatch = constellationCatalog.repositories.find(function (r) {
                  return r && (r.id === repoId || r.project_id === repoId || r.repo_id === repoId || r.repo_key === repoId);
                });
                if (catMatch) targetOrgId = catMatch.cloud_org_id || catMatch.organization_id || "";
              }
              if (targetOrgId) {
                var matchedOrg = adminOrgs.find(function (o) {
                  return o && (o.cloud_org_id === targetOrgId || o.id === targetOrgId);
                });
                if (matchedOrg && (!activeOrg || activeOrg.cloud_org_id !== matchedOrg.cloud_org_id)) {
                  invalidateOrgBillingState(activeOrg ? activeOrg.id : null, "org_switch");
                  activeOrg = matchedOrg;
                  loadedAdminPanels.clear();
                  billingSectionLoaded = false;
                  orgProjects = [];
                  if (activeOrgContext && currentUser && session) {
                    activeOrgContext = {
                      sessionEpoch: sessionEpoch,
                      generation: ++renderGeneration,
                      signal: orgAbortController ? orgAbortController.signal : null,
                      cloudOrgId: matchedOrg.cloud_org_id,
                      orgId: matchedOrg.id,
                      actor: currentUser.id,
                      bearer: session.access_token
                    };
                  }
                  renderAccountBar();
                  if (darkmatterHandle && typeof darkmatterHandle.setOptions === "function") {
                    darkmatterHandle.setOptions({ hostMenuActions: buildHostMenuActions() });
                  }
                  if (settingsDrawerOpen && activeTab !== "darkmatter") {
                    activateOrganization(matchedOrg, sessionEpoch).catch(function () {});
                  }
                }
              }
              persistLastAuthorizedContext();
              syncObserverRequestUi();
              renderAccountAvatarDock();
              if (previous !== selectedRepoProjectId) {
                syncDarkmatterMount();
              }
            }
          }
        });
        if (!wantPreview && darkmatterHandle && typeof darkmatterHandle.updateAdapterData === "function" && constellationCatalog.repositories.length > 0) {
          darkmatterHandle.updateAdapterData({ constellation: constellationCatalog });
        }
        darkmatterMountedMode = nextMode;
        darkmatterContextKey = sessionEpoch + ":" + (activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : nextMode);
        syncGitView(mountEl);
        syncBrowserPickerButton(mountEl);
        lifecycle.canvasMountCount++;
        lifecycle.glContextCount = (darkmatterHandle && darkmatterHandle.diagnostics && typeof darkmatterHandle.diagnostics.glContextCount === "number")
          ? darkmatterHandle.diagnostics.glContextCount
          : Math.max(1, lifecycle.glContextCount);
        lifecycle.engineContract = runtime.SUPERSTRUCTURE_ENGINE_CONTRACT || null;
        syncLegacyTopbarVisibility();
        publishLifecycleTelemetry();
        return;
      }

      // Compatibility path for unit tests injecting a mock darkmatter.mount directly without superstructure runtime.
      if (!darkmatterApi || typeof darkmatterApi.mount !== "function") return;
      var ctxKey = sessionEpoch + ":" + workspaceScopeEpoch + ":" + (activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : "contributor");
      if (darkmatterHandle && darkmatterContextKey === ctxKey) {
        if (typeof darkmatterHandle.setRepositories === "function") {
          darkmatterHandle.setRepositories(repos);
        }
        if (typeof darkmatterHandle.setTheme === "function") {
          darkmatterHandle.setTheme(currentTheme);
        }
        publishLifecycleTelemetry();
        return;
      }
      if (darkmatterHandle && darkmatterContextKey !== ctxKey) {
        unmountDarkmatter();
      }

      var mountSessionEpoch = sessionEpoch;
      var mountScopeEpoch = workspaceScopeEpoch;
      var mountOrgSignal = orgAbortController ? orgAbortController.signal : null;
      var mountActiveOrgId = activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : null;
      var mountOrgLabel = activeOrg ? (activeOrg.scm_owner_slug || "Organization") : "Darkmatter";

      async function requestRepositorySnapshot(repoId, signal) {
        var options = { sessionEpoch: mountSessionEpoch, signal: signal };
        var orgId = mountActiveOrgId || await resolveDarkmatterOrganizationId(repoId, options);
        if (mountSessionEpoch !== sessionEpoch || mountScopeEpoch !== workspaceScopeEpoch || (signal && signal.aborted)) {
          throw createAbortError();
        }
        if (!orgId) throw new Error("repository_not_found");
        var obsRes = await observationPipeline.execute({
          orgId: orgId,
          repoId: repoId,
          kind: "snapshot"
        }, function () {
          return edgePost("repo-snapshot", {
            version: 1,
            organization_id: orgId,
            project_id: repoId
          }, options);
        });
        if (mountSessionEpoch !== sessionEpoch || mountScopeEpoch !== workspaceScopeEpoch || (signal && signal.aborted)) {
          throw createAbortError();
        }
        if (obsRes && obsRes.stale && !obsRes.data) {
          throw createAbortError();
        }
        return obsRes ? obsRes.data : null;
      }

      var structuralProjectionMeta = new Map();
      var investigationStore = (cloudParityApi && typeof cloudParityApi.createSessionInvestigationStore === "function")
        ? cloudParityApi.createSessionInvestigationStore()
        : null;

      function normalizeCloudManifoldPayload(repoId, latestResp, overviewPayload, deltaPayload, opts) {
        return normalizeCloudManifoldPayloadPure(repoId, latestResp, overviewPayload, deltaPayload, opts, repos);
      }

      async function fetchAuthorizedManifoldForRepo(repoId, fetchOpts) {
        if (
          skewBlocked ||
          mountSessionEpoch !== sessionEpoch ||
          mountScopeEpoch !== workspaceScopeEpoch ||
          (mountOrgSignal && mountOrgSignal.aborted)
        ) {
          throw createAbortError();
        }
        if (!repoId || repoId === "__horizon__") {
          return null;
        }
        var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
        try {
          var reqOpts = { sessionEpoch: mountSessionEpoch, signal: combined.signal };
          var orgId = (fetchOpts && fetchOpts.organizationId) || mountActiveOrgId || await resolveDarkmatterOrganizationId(repoId, reqOpts);
          if (mountSessionEpoch !== sessionEpoch || mountScopeEpoch !== workspaceScopeEpoch || combined.signal.aborted) {
            throw createAbortError();
          }
          if (!orgId) return null;
          var latestResp;
          try {
            latestResp = await edgePost("repo-structural-projection", {
              version: 1,
              organization_id: orgId,
              project_id: repoId,
              action: "latest"
            }, reqOpts);
          } catch (err) {
            if (err && err.name === "AbortError") throw err;
            var errCode = err && err.code ? String(err.code) : "";
            if (errCode === "contributor_seat_required" || errCode === "authorization_denied") throw err;
            return null;
          }
          if (mountSessionEpoch !== sessionEpoch || mountScopeEpoch !== workspaceScopeEpoch || combined.signal.aborted) {
            throw createAbortError();
          }
          if (!latestResp || latestResp.status !== "ok" || !latestResp.overview) {
            structuralProjectionMeta.delete(repoId);
            return null;
          }
          var activeCommit = String(latestResp.commit_sha || "");
          var activeTree = String(latestResp.tree_sha || "");
          var overviewPayload = latestResp.overview;
          var availableUnits = Array.isArray(latestResp.available_units) ? latestResp.available_units : [];
          var availableRevs = Array.isArray(latestResp.available_revisions) ? latestResp.available_revisions : [];
          var requestedRev = fetchOpts && typeof fetchOpts.rev === "string" ? fetchOpts.rev.trim().toLowerCase() : "";
          var deltaPayload = null;

          var activeCommitLower = activeCommit.toLowerCase();
          if (requestedRev && /^[0-9a-f]{7,40}$/.test(requestedRev) && requestedRev !== activeCommitLower && !activeCommitLower.startsWith(requestedRev)) {
            var histRev = availableRevs.find(function (r) {
              var cand = r && String(r.commit_sha || "").toLowerCase();
              return Boolean(cand && (cand === requestedRev || cand.startsWith(requestedRev)));
            });
            if (histRev && histRev.commit_sha) {
              try {
                var histOv = await edgePost("repo-structural-projection", {
                  version: 1,
                  organization_id: orgId,
                  project_id: repoId,
                  action: "unit",
                  unit_kind: "overview",
                  commit_sha: histRev.commit_sha,
                  unit_key: "overview",
                  expected_tree_sha: histRev.tree_sha || undefined
                }, reqOpts);
                if (histOv && histOv.status === "ok" && histOv.payload) {
                  activeCommit = String(histOv.commit_sha || histRev.commit_sha);
                  activeTree = String(histOv.tree_sha || histRev.tree_sha || "");
                  overviewPayload = histOv.payload;
                }
              } catch (histErr) {
                if (histErr && histErr.name === "AbortError") throw histErr;
                var hCode = histErr && histErr.code ? String(histErr.code) : "";
                if (hCode === "contributor_seat_required" || hCode === "authorization_denied") throw histErr;
              }
            }
          }

          if (activeCommit && activeTree) {
            structuralProjectionMeta.set(repoId, {
              orgId: orgId,
              commit_sha: activeCommit,
              tree_sha: activeTree,
              available_units: availableUnits,
              available_revisions: availableRevs
            });
            var deltaMeta = availableUnits.find(function (u) {
              return u && u.unit_kind === "delta" && String(u.commit_sha || "").toLowerCase() === activeCommit.toLowerCase();
            });
            if (deltaMeta && deltaMeta.unit_key) {
              try {
                var deltaResp = await edgePost("repo-structural-projection", {
                  version: 1,
                  organization_id: orgId,
                  project_id: repoId,
                  action: "unit",
                  unit_kind: "delta",
                  commit_sha: activeCommit,
                  unit_key: deltaMeta.unit_key,
                  expected_tree_sha: activeTree
                }, reqOpts);
                if (deltaResp && deltaResp.status === "ok" && deltaResp.payload) {
                  deltaPayload = deltaResp.payload;
                }
              } catch (deltaErr) {
                if (deltaErr && deltaErr.name === "AbortError") throw deltaErr;
              }
            }
          }

          var effectiveLatest = Object.assign({}, latestResp, {
            commit_sha: activeCommit,
            tree_sha: activeTree
          });
          return normalizeCloudManifoldPayload(repoId, effectiveLatest, overviewPayload, deltaPayload, fetchOpts);
        } finally {
          combined.cleanup();
        }
      }

      async function fetchAuthorizedManifoldLineage(repoId, fetchOpts) {
        if (
          skewBlocked ||
          mountSessionEpoch !== sessionEpoch ||
          mountScopeEpoch !== workspaceScopeEpoch ||
          (mountOrgSignal && mountOrgSignal.aborted)
        ) {
          throw createAbortError();
        }
        var compId = fetchOpts && typeof fetchOpts.component === "string" ? fetchOpts.component.trim() : "";
        var meta = structuralProjectionMeta.get(repoId);
        if (!repoId || !compId || !meta || !meta.commit_sha || !meta.tree_sha) {
          return null;
        }
        var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
        try {
          var compResp = await edgePost("repo-structural-projection", {
            version: 1,
            organization_id: meta.orgId,
            project_id: repoId,
            action: "unit",
            unit_kind: "component",
            commit_sha: meta.commit_sha,
            unit_key: compId,
            expected_tree_sha: meta.tree_sha
          }, { sessionEpoch: mountSessionEpoch, signal: combined.signal });
          if (!compResp || compResp.status !== "ok" || !compResp.payload) {
            return null;
          }
          var p = compResp.payload;
          var lineagePage = Array.isArray(p.lineage_page) ? p.lineage_page.map(function (r, idx) {
            var rSha = String((r && (r.sha || r.short_sha)) || "");
            return Object.assign({}, r, {
              sha: rSha,
              short_sha: String((r && r.short_sha) || rSha.slice(0, 7)),
              index: typeof (r && r.index) === "number" ? r.index : idx
            });
          }) : [];
          return {
            component_id: compId,
            component: p.component || null,
            architectural_role: p.architectural_role || "",
            spec_citations: Array.isArray(p.spec_citations) ? p.spec_citations : [],
            sub_modules: Array.isArray(p.sub_modules) ? p.sub_modules : [],
            exported_contracts: Array.isArray(p.exported_contracts) ? p.exported_contracts : [],
            upstream_edges: Array.isArray(p.upstream_edges) ? p.upstream_edges : [],
            downstream_edges: Array.isArray(p.downstream_edges) ? p.downstream_edges : [],
            total_transforms: Number(p.total_transforms) || 0,
            revisions: lineagePage,
            next_cursor: p.next_cursor || "",
            originated_waves: Array.isArray(p.originated_waves) ? p.originated_waves : [],
            absorbed_waves: Array.isArray(p.absorbed_waves) ? p.absorbed_waves : []
          };
        } catch (err) {
          if (err && err.name === "AbortError") throw err;
          return null;
        } finally {
          combined.cleanup();
        }
      }

      darkmatterContextKey = ctxKey;
      try {
        darkmatterHandle = darkmatterApi.mount(mountEl, {
          mode: "cloud",
          title: "Darkmatter",
          theme: currentTheme,
          cloudParity: cloudParityApi,
          onThemeChange: function (nextTheme) {
            if ((nextTheme === "light" || nextTheme === "dark") && nextTheme !== currentTheme) {
              applyTheme(nextTheme, true);
            }
          },
          hideRepoRail: true,
          rosterOpen: false,
          repositories: repos,
          selectedRepoId: chosenRepoId,
          pollIntervalMs: darkmatterPollIntervalMs,
          onSelectRepo: function (repoId) {
            if (mountSessionEpoch === sessionEpoch && mountScopeEpoch === workspaceScopeEpoch) {
              selectedRepoProjectId = repoId || null;
            }
          },
          fetchManifold: fetchAuthorizedManifoldForRepo,
          fetchManifoldLineage: fetchAuthorizedManifoldLineage,
          fetchQuantitativeMetrics: async function (repoId, fetchOpts) {
            if (!cloudParityApi || typeof cloudParityApi.computeCloudQuantitativeMetrics !== "function") {
              return null;
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
            try {
              var snap = (fetchOpts && fetchOpts.snapshot) || await requestRepositorySnapshot(repoId, combined.signal);
              var mf = (fetchOpts && fetchOpts.manifold) || await fetchAuthorizedManifoldForRepo(repoId, {
                rev: fetchOpts && fetchOpts.rev,
                signal: combined.signal
              });
              var cmpMf = null;
              if (fetchOpts && fetchOpts.compareRev) {
                cmpMf = await fetchAuthorizedManifoldForRepo(repoId, {
                  rev: fetchOpts.compareRev,
                  signal: combined.signal
                });
              }
              return cloudParityApi.computeCloudQuantitativeMetrics({
                manifold: mf,
                compareManifold: cmpMf,
                snapshot: snap,
                repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId
              });
            } finally {
              combined.cleanup();
            }
          },
          evaluateReasoning: async function (repoId, req) {
            if (!cloudParityApi || typeof cloudParityApi.evaluateCloudReasoning !== "function") {
              return null;
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, req && req.signal ? req.signal : null);
            try {
              var snap = (req && req.snapshot) || await requestRepositorySnapshot(repoId, combined.signal);
              var mf = (req && req.manifold) || await fetchAuthorizedManifoldForRepo(repoId, {
                rev: req && req.rev,
                signal: combined.signal
              });
              var cmpMf = null;
              if (req && req.compareRev) {
                cmpMf = await fetchAuthorizedManifoldForRepo(repoId, {
                  rev: req.compareRev,
                  signal: combined.signal
                });
              }
              return cloudParityApi.evaluateCloudReasoning({
                expr: req && req.expr,
                stratum: req && req.stratum,
                manifold: mf,
                compareManifold: cmpMf,
                snapshot: snap,
                metrics: req && req.metrics,
                repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId
              });
            } finally {
              combined.cleanup();
            }
          },
          fetchComponentTrajectory: async function (repoId, fetchOpts) {
            if (!cloudParityApi || typeof cloudParityApi.buildCloudComponentTrajectory !== "function") {
              return null;
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
            try {
              var snap = (fetchOpts && fetchOpts.snapshot) || await requestRepositorySnapshot(repoId, combined.signal);
              var mf = (fetchOpts && fetchOpts.manifold) || await fetchAuthorizedManifoldForRepo(repoId, { signal: combined.signal });
              var compId = fetchOpts && fetchOpts.component ? String(fetchOpts.component).trim() : "";
              var lin = compId ? await fetchAuthorizedManifoldLineage(repoId, { component: compId, signal: combined.signal }) : null;
              return cloudParityApi.buildCloudComponentTrajectory({
                componentId: compId,
                manifold: mf,
                lineage: lin,
                snapshot: snap,
                repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId
              });
            } finally {
              combined.cleanup();
            }
          },
          fetchGovernanceTrajectory: async function (repoId, fetchOpts) {
            if (!cloudParityApi || typeof cloudParityApi.buildCloudGovernanceTrajectory !== "function") {
              return null;
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
            try {
              var snap = (fetchOpts && fetchOpts.snapshot) || await requestRepositorySnapshot(repoId, combined.signal);
              var mf = (fetchOpts && fetchOpts.manifold) || await fetchAuthorizedManifoldForRepo(repoId, { signal: combined.signal });
              return cloudParityApi.buildCloudGovernanceTrajectory({
                subjectId: fetchOpts && (fetchOpts.subjectCanonicalId || fetchOpts.subjectId),
                snapshot: snap,
                manifold: mf,
                repository: (snap && snap.source && snap.source.repository) || repoId
              });
            } finally {
              combined.cleanup();
            }
          },
          answerSpatialQuestion: async function (repoId, req) {
            if (!cloudParityApi || typeof cloudParityApi.answerCloudSpatialQuestion !== "function") {
              return null;
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, req && req.signal ? req.signal : null);
            try {
              var snap = (req && req.snapshot) || await requestRepositorySnapshot(repoId, combined.signal);
              var mf = (req && req.manifold) || await fetchAuthorizedManifoldForRepo(repoId, { signal: combined.signal });
              var cmpMf = null;
              if (req && req.compareRev) {
                cmpMf = await fetchAuthorizedManifoldForRepo(repoId, { rev: req.compareRev, signal: combined.signal });
              }
              return cloudParityApi.answerCloudSpatialQuestion({
                questionId: req && req.questionId,
                canonicalId: req && req.canonicalId,
                spatialState: req && req.spatialState,
                manifold: mf,
                compareManifold: cmpMf,
                snapshot: snap,
                metrics: req && req.metrics,
                repository: (mf && mf.repository) || (snap && snap.source && snap.source.repository) || repoId
              });
            } finally {
              combined.cleanup();
            }
          },
          investigations: investigationStore ? {
            list: function () { return investigationStore.list(); },
            save: function (opts) {
              return investigationStore.save(Object.assign({}, opts, {
                organization_id: (opts && opts.organization_id) || mountActiveOrgId || ""
              }));
            },
            remove: function (id) { return investigationStore.remove(id); },
            exportJSON: function (id) { return investigationStore.exportJSON(id); },
            importJSON: function (jsonText) { return investigationStore.importJSON(jsonText); },
            reopen: async function (idOrInvestigation, reopenOpts) {
              var rawInv = typeof idOrInvestigation === "string" ? investigationStore.get(idOrInvestigation) : idOrInvestigation;
              return await cloudParityApi.reopenCloudInvestigation(rawInv, async function (inv) {
                var combined = createCombinedAbortSignal(mountOrgSignal, reopenOpts && reopenOpts.signal ? reopenOpts.signal : null);
                try {
                  var targetRepoId = inv.project_id || inv.repository;
                  var targetOrgId = inv.organization_id || mountActiveOrgId || await resolveDarkmatterOrganizationId(targetRepoId, {
                    sessionEpoch: mountSessionEpoch,
                    signal: combined.signal
                  });
                  if (!targetOrgId) {
                    var noOrgErr = new Error("authorization_denied");
                    noOrgErr.code = "authorization_denied";
                    throw noOrgErr;
                  }
                  var liveSnap = await edgePost("repo-snapshot", {
                    version: 1,
                    organization_id: targetOrgId,
                    project_id: targetRepoId
                  }, { sessionEpoch: mountSessionEpoch, signal: combined.signal });
                  var liveMf = await fetchAuthorizedManifoldForRepo(targetRepoId, {
                    organizationId: targetOrgId,
                    rev: inv.rev || undefined,
                    signal: combined.signal
                  });
                  var liveCmp = inv.compare_rev
                    ? await fetchAuthorizedManifoldForRepo(targetRepoId, {
                        organizationId: targetOrgId,
                        rev: inv.compare_rev,
                        signal: combined.signal
                      })
                    : null;
                  return {
                    authorized: true,
                    snapshot: liveSnap,
                    manifold: liveMf,
                    compareManifold: liveCmp
                  };
                } finally {
                  combined.cleanup();
                }
              });
            }
          } : null,
          fetchHorizon: async function (fetchOpts) {
            if (
              skewBlocked ||
              mountSessionEpoch !== sessionEpoch ||
              mountScopeEpoch !== workspaceScopeEpoch ||
              (mountOrgSignal && mountOrgSignal.aborted)
            ) {
              throw createAbortError();
            }
            var authRepos = buildAuthorizedDarkmatterRepositories();
            if (authRepos.length === 0) {
              return { repositories: [], totals: computeHorizonTotals([]) };
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
            try {
              var results = new Array(authRepos.length);
              var nextIdx = 0;
              var concurrency = Math.min(4, authRepos.length);
              async function worker() {
                while (nextIdx < authRepos.length) {
                  var idx = nextIdx++;
                  var repo = authRepos[idx];
                  try {
                    var snap = await requestRepositorySnapshot(repo.id, combined.signal);
                    repoSnapshotCacheByProject.set(repo.id, snap);
                    results[idx] = deriveHorizonEntryFromSnapshot(repo, snap);
                  } catch (err) {
                    if (err && err.name === "AbortError") throw err;
                    var priorCached = repoSnapshotCacheByProject.get(repo.id);
                    var priorTs = priorCached && (priorCached.last_verified_at || priorCached.generated_at) ? (priorCached.last_verified_at || priorCached.generated_at) : null;
                    results[idx] = deriveHorizonEntryFromSnapshot(repo, {
                      unavailable: true,
                      source: { mode: "cloud", repository: repo.label, freshness: "unavailable", read_only: true }
                    }, { lastVerifiedAt: priorTs });
                  }
                }
              }
              var workers = [];
              for (var w = 0; w < concurrency; w++) workers.push(worker());
              await Promise.all(workers);
              if (mountSessionEpoch !== sessionEpoch || mountScopeEpoch !== workspaceScopeEpoch) {
                throw createAbortError();
              }
              var entries = results.filter(Boolean);
              return {
                repositories: entries,
                totals: computeHorizonTotals(entries)
              };
            } finally {
              combined.cleanup();
            }
          },
          fetchSnapshot: async function (repoId, fetchOpts) {
            if (
              skewBlocked ||
              mountSessionEpoch !== sessionEpoch ||
              mountScopeEpoch !== workspaceScopeEpoch ||
              (mountOrgSignal && mountOrgSignal.aborted)
            ) {
              throw createAbortError();
            }
            var effectiveRepoId = repoId;
            if (!effectiveRepoId) {
              if (orgProjects.length > 0 && buildAuthorizedDarkmatterRepositories().length === 0) {
                effectiveRepoId = orgProjects[0].project_id;
              } else {
                return {
                  schema_version: "darkmatter.snapshot.v1",
                  generated_at: new Date().toISOString(),
                  source: {
                    mode: "cloud",
                    repository: mountOrgLabel,
                    freshness: "live",
                    read_only: true,
                    notice: "Connect a repository to observe live agent activity."
                  },
                  summary: {},
                  tasks: [],
                  events: [],
                  agents: [],
                  workspaces: [],
                  proofs: [],
                  knowledge: [],
                  relations: []
                };
              }
            }
            var combined = createCombinedAbortSignal(mountOrgSignal, fetchOpts && fetchOpts.signal ? fetchOpts.signal : null);
            try {
              return await requestRepositorySnapshot(effectiveRepoId, combined.signal);
            } finally {
              combined.cleanup();
            }
          },
          // Zero unrouted repo-reentry network calls (#614).
          fetchReentry: async function () {
            return {
              schema_version: "decapod.observe-supervisory.v1",
              status: "unavailable",
              observation_status: "incomplete_observation",
              unavailable: true,
              reason: "Supervisory re-entry observation is unavailable in Darkmatter on the web."
            };
          },
          getGovernanceDecisions: function (repoId) {
            if (!Array.isArray(pendingGovernanceRequests)) return [];
            if (!repoId || repoId === "__horizon__") return pendingGovernanceRequests.slice();
            var scoped = pendingGovernanceRequests.filter(function (item) {
              return item && (!item.project_id || item.project_id === repoId);
            });
            return scoped.length > 0 ? scoped : pendingGovernanceRequests.slice();
          },
          submitGovernanceDecision: function (item, decisionAction, rawReason) {
            return submitGovernanceDecision(item, decisionAction, rawReason, null);
          }
        });
        darkmatterContextKey = ctxKey;
        darkmatterMountedMode = "cloud";
        lifecycle.canvasMountCount++;
        publishLifecycleTelemetry();
      } catch (_) {
        darkmatterHandle = null;
      }
    }

    async function ensureAdminPanelsLoaded(tabName) {
      var ctx = activeOrgContext;
      if (!ctx || !isActiveContext(ctx) || contributorOnlyMode) return;
      var target = tabName || activeTab || "repositories";
      var tasks = [];
      function scheduleOnce(key, fn) {
        if (loadedAdminPanels.has(key)) return;
        loadedAdminPanels.add(key);
        tasks.push(fn(ctx));
      }
      if (target === "repositories" || target === "overview") {
        scheduleOnce("billing", loadBillingSection);
        scheduleOnce("members", loadMembers);
        scheduleOnce("contributors", loadContributorApprovals);
      }
      if (target === "billing" || target === "usage" || target === "overview") {
        scheduleOnce("billing", loadBillingSection);
        scheduleOnce("limits", loadResourceLimits);
      }
      if (target === "people") {
        scheduleOnce("members", loadMembers);
        scheduleOnce("invitations", loadInvitations);
        scheduleOnce("delegation", loadAdminDelegation);
      }
      if (target === "settings") {
        scheduleOnce("members", loadMembers);
        scheduleOnce("invitations", loadInvitations);
        scheduleOnce("delegation", loadAdminDelegation);
        scheduleOnce("templates", loadPolicyTemplates);
        scheduleOnce("recovery", loadRecoverySection);
        scheduleOnce("limits", loadResourceLimits);
        scheduleOnce("devices", loadDevices);
      }
      if (target === "audit") {
        scheduleOnce("members", loadMembers);
        scheduleOnce("delegation", loadAdminDelegation);
        scheduleOnce("audit", loadAuditSection);
      }
      if (tasks.length > 0) {
        await Promise.all(tasks);
        if (isActiveContext(ctx)) renderOverviewSection();
      }
    }

    function restoreEmbeddedSettingsSubview() {
      if (!embeddedSettingsSubview) return;
      var sub = embeddedSettingsSubview;
      embeddedSettingsSubview = null;
      if (sub.el) {
        if (typeof sub.el.removeAttribute === "function") {
          sub.el.removeAttribute("data-embedded");
        }
        if (sub.parent && typeof sub.parent.insertBefore === "function") {
          try {
            sub.parent.insertBefore(sub.el, sub.nextSibling && sub.nextSibling.parentNode === sub.parent ? sub.nextSibling : null);
          } catch (_) {
            if (typeof sub.parent.appendChild === "function") {
              try { sub.parent.appendChild(sub.el); } catch (_) {}
            }
          }
        }
      }
      var host = byId("admin-settings-subview-host");
      if (host) host.hidden = true;
      var returnTab = sub.returnTab && sub.returnTab !== "darkmatter" ? sub.returnTab : activeTab;
      if (settingsDrawerOpen && returnTab && returnTab !== "darkmatter") {
        var panel = byId("tab-panel-" + returnTab);
        if (panel) panel.hidden = false;
      }
    }

    function embedInSettingsSubview(kind, panelEl, crumbText) {
      if (!settingsDrawerOpen || !panelEl) return false;
      var host = byId("admin-settings-subview-host");
      var slot = byId("admin-settings-subview-slot");
      var crumb = byId("admin-settings-subview-crumb");
      if (!host || !slot || typeof slot.appendChild !== "function" || !panelEl.parentNode) return false;
      if (embeddedSettingsSubview && embeddedSettingsSubview.el !== panelEl) {
        if (embeddedSettingsSubview.kind === "onboarding") closeOnboardingDrawer();
        else if (embeddedSettingsSubview.kind === "expansion") closeExpansionModal();
        else restoreEmbeddedSettingsSubview();
      }
      if (!embeddedSettingsSubview) {
        embeddedSettingsSubview = {
          kind: kind,
          el: panelEl,
          parent: panelEl.parentNode,
          nextSibling: panelEl.nextSibling || null,
          returnTab: activeTab
        };
      } else {
        embeddedSettingsSubview.kind = kind;
      }
      function settingsControlPlanePanel() {
        var settingsDrawer = byId("admin-settings-drawer");
        if (settingsDrawer && typeof settingsDrawer.querySelector === "function") {
          var scoped = settingsDrawer.querySelector("#drawer-control-plane");
          if (scoped) return scoped;
        }
        return byId("drawer-control-plane");
      }
      for (var i = 0; i < TAB_NAMES.length; i++) {
        var t = TAB_NAMES[i];
        if (t === "darkmatter") continue;
        var p = t === "control-plane" ? settingsControlPlanePanel() : byId("tab-panel-" + t);
        if (p) p.hidden = true;
      }
      if (typeof panelEl.setAttribute === "function") {
        panelEl.setAttribute("data-embedded", "settings");
      }
      slot.appendChild(panelEl);
      if (crumb) crumb.textContent = crumbText || "";
      host.hidden = false;
      return true;
    }

    function openSettingsDrawer(tabName) {
      var target = tabName || (contributorOnlyMode ? "preferences" : "repositories");
      settingsDrawerOpen = true;
      var drawer = byId("admin-settings-drawer");
      if (drawer) drawer.hidden = false;
      selectTab(target, true);
    }

    function closeSettingsDrawer() {
      if (embeddedSettingsSubview) {
        if (embeddedSettingsSubview.kind === "onboarding") closeOnboardingDrawer();
        else if (embeddedSettingsSubview.kind === "expansion") closeExpansionModal();
        else restoreEmbeddedSettingsSubview();
      }
      settingsDrawerOpen = false;
      var drawer = byId("admin-settings-drawer");
      if (drawer) drawer.hidden = true;
      selectTab("darkmatter", true);
    }

    function selectTab(name, isUserClick) {
      if (!TAB_NAMES.includes(name)) return;
      if (embeddedSettingsSubview && name !== "darkmatter") {
        if (embeddedSettingsSubview.kind === "onboarding") closeOnboardingDrawer();
        else if (embeddedSettingsSubview.kind === "expansion") closeExpansionModal();
        else restoreEmbeddedSettingsSubview();
      }
      if (contributorOnlyMode && name !== "darkmatter" && name !== "preferences" && name !== "control-plane" && name !== "seats" && (byId("dm-stage-host") || byId("admin-darkmatter-mount"))) {
        name = "darkmatter";
      }
      if (isUserClick === true) {
        userSelectedTab = true;
      }
      activeTab = name;
      var isDarkmatter = name === "darkmatter";
      settingsDrawerOpen = !isDarkmatter;
      var settingsDrawerForPanel = byId("admin-settings-drawer");
      for (var i = 0; i < TAB_NAMES.length; i++) {
        var tab = TAB_NAMES[i];
        var isCurrent = tab === name;
        var btn = byId("tab-btn-" + tab);
        var panel = tab === "control-plane"
          ? ((settingsDrawerForPanel && typeof settingsDrawerForPanel.querySelector === "function" && settingsDrawerForPanel.querySelector("#drawer-control-plane")) || byId("drawer-control-plane"))
          : byId("tab-panel-" + tab);
        if (btn) {
          btn.classList.toggle("is-active", isCurrent);
          if (typeof btn.setAttribute === "function") {
            btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
          }
        }
        if (panel) panel.hidden = !isCurrent;
      }
      var settingsDrawer = byId("admin-settings-drawer");
      if (settingsDrawer) settingsDrawer.hidden = isDarkmatter;
      var settingsView = byId("admin-settings-view");
      if (settingsView) settingsView.hidden = isDarkmatter;
      var openSettingsBtn = byId("admin-open-settings-btn");
      if (openSettingsBtn) {
        if (openSettingsBtn.classList) openSettingsBtn.classList.toggle("is-active", !isDarkmatter);
        if (typeof openSettingsBtn.setAttribute === "function") {
          openSettingsBtn.setAttribute("aria-expanded", isDarkmatter ? "false" : "true");
        }
      }
      var unified = hasUnifiedDarkmatterStage();
      var appShell = byId("admin-app");
      if (appShell && appShell.classList) {
        appShell.classList.toggle("is-darkmatter-active", unified ? true : isDarkmatter);
      }
      if (doc && doc.body && doc.body.classList) {
        doc.body.classList.toggle("is-darkmatter-active", unified ? true : isDarkmatter);
      }
      updateDarkmatterSeatHelperBar();
      // NEVER unmount or needlessly resync the persistent WebGL2 Superstructure canvas when toggling Settings drawer (#614)!
      if (isDarkmatter) {
        var expectedMode = (!session || lifecycle.bootState === "unauthenticated_preview") ? "preview" : "cloud";
        var expectedKey = sessionEpoch + ":" + (activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : expectedMode);
        if (!unified || !darkmatterHandle || darkmatterMountedMode !== expectedMode || darkmatterContextKey !== expectedKey) {
          syncDarkmatterMount();
        }
      } else if (name === "control-plane") {
        var cpCtx = activeOrgContext || (activeOrg ? {
          sessionEpoch: sessionEpoch,
          gen: renderGeneration,
          actor: currentUser ? currentUser.id : "",
          orgId: activeOrg.id || activeOrg.cloud_org_id,
          cloudOrgId: activeOrg.cloud_org_id || activeOrg.id
        } : null);
        if (cpCtx && cpCtx.orgId) {
          loadControlPlaneDrawer(cpCtx).catch(function () {});
        }
      } else if (!contributorOnlyMode && activeOrgContext) {
        ensureAdminPanelsLoaded(name).catch(function () {});
      }
      recordFlashSignals();
      publishLifecycleTelemetry();
    }

    function clearWorkspaceUi() {
      loadedAdminPanels.clear();
      accessibleGitHubReposCache = [];
      accessibleGitHubReposLoadedEpoch = -1;
      activeOrgContext = null;
      orgProjects = [];
      repoSidebarFilterQuery = "";
      var repoFilterInput = byId("admin-repo-filter-input");
      if (repoFilterInput) repoFilterInput.value = "";
      projectStates = new Map();
      lastCapacities = [];
      billingStateSnapshot = null;
      billingStateOrgId = null;
      billingReady = false;
      billingSectionLoaded = false;
      pendingBillingOrder = null;
      cloudAdapterCapabilityKey = null;
      activeMixedOrderSummary = null;
      activePendingBatchState = null;
      observerRequestGen++;
      observerRequestInFlight = false;
      orgMembersCache = [];
      orgAdminsCache = [];
      memberCursor = null;
      billingMemberCursor = null;
      invitationCursor = null;
      contributorCursor = null;
      pendingContributorApproval = null;
      createdInvitation = null;
      limitsSnapshot = null;
      lastTransitionState = null;
      limitsCooldownUntilSec = 0;
      lastUsageVersion = null;
      usageObservation = createLoadingUsageObservation({
        cloudOrgId: activeOrg ? activeOrg.cloud_org_id : null,
        sessionEpoch: sessionEpoch,
        generation: renderGeneration
      });
      pendingGovernanceRequests = [];
      governanceListIncomplete = false;
      governanceDecisionReceipts.clear();
      governanceDecisionBusy.clear();
      governanceDecisionAttempts.clear();
      governanceDiscovery = null;
      governanceConsentRenewal = null;
      governanceMfaRequired = false;
      governanceMfaBusy = false;
      governanceMfaEnrollment = null;
      renderGovernanceDecisionsPanel();
      enrollRequestId = null;
      enrollRepoSlug = null;
      adminRevision = 0;
      exportedTemplate = null;
      recoveryRevision = 0;
      recoveryContact = null;
      repoApprovalsMeta = new Map();
      repoApprovalsByAccountId = new Map();
      revokedApprovalsByProject = new Map();
      closeExpansionModal();
      resolveConfirmModal(false);

      var clearTextIds = [
        "admin-active-org-slug", "admin-active-org-provider", "admin-orthogonality-summary",
        "admin-pref-account-summary", "admin-repo-detail-title",
        "admin-enroll-status", "admin-project-settings-status", "admin-seat-assign-status",
        "admin-contributor-status", "admin-contributor-capacity",
        "admin-members-status", "admin-invitations-status", "admin-delegation-meta",
        "admin-delegation-status", "admin-template-status", "admin-overage-receipt",
        "admin-overage-save-status", "admin-limit-save-status", "admin-billing-detail",
        "admin-devices-status", "admin-recovery-status", "admin-observer-request-status"
      ];
      for (var i = 0; i < clearTextIds.length; i++) {
        var el = byId(clearTextIds[i]);
        if (el) el.textContent = "";
      }
      var clearValueIds = [
        "admin-enroll-repo-input", "admin-invite-github-input", "admin-invite-recipient", "admin-contributor-login",
        "admin-delegate-member-select", "admin-recovery-contact-select", "admin-assign-member-select",
        "admin-settings-project-name", "admin-limit-cap"
      ];
      for (var v = 0; v < clearValueIds.length; v++) {
        var valEl = byId(clearValueIds[v]);
        if (valEl) valEl.value = "";
      }

      var listIds = [
        "admin-repos-list", "admin-repo-sidebar-list", "admin-repo-assigned-list",
        "admin-overview-alerts", "admin-members-list",
        "admin-contributor-list", "admin-contributor-project",
        "admin-invitations-list", "admin-delegation-list", "admin-delegation-invites-list",
        "admin-audit-revoked-approvals-list", "admin-audit-revoked-admins-list",
        "admin-template-audit-list", "admin-resource-cards", "admin-resource-alerts",
        "admin-devices-list", "admin-assign-project-select", "admin-assign-member-select",
        "admin-delegate-member-select", "admin-recovery-contact-select",
        "admin-settings-project-select", "admin-template-source-project",
        "admin-template-target-org", "admin-limit-metric",
        "admin-policy-project-select", "admin-billing-capacities",
        "admin-billing-reservations", "admin-bind-project-select", "admin-bind-reservation-select"
      ];
      selectedRepoProjectId = null;
      for (var j = 0; j < listIds.length; j++) {
        var listEl = byId(listIds[j]);
        if (listEl && typeof listEl.replaceChildren === "function") {
          listEl.replaceChildren();
        }
      }

      var resetIds = [
        "admin-enroll-repo-input", "admin-settings-project-name", "admin-invite-github-input",
        "admin-invite-recipient", "admin-template-target-project", "admin-invitation-link",
        "admin-limit-cap"
      ];
      for (var k = 0; k < resetIds.length; k++) {
        var inp = byId(resetIds[k]);
        if (inp) inp.value = "";
      }

      var copyBox = byId("admin-invitation-copy-box");
      if (copyBox) copyBox.hidden = true;
      var pendingOrderBox = byId("admin-pending-order-box");
      if (pendingOrderBox) pendingOrderBox.hidden = true;
      var revokeWrap = byId("admin-overage-revoke-wrap");
      if (revokeWrap) revokeWrap.hidden = true;
      var overageResumeCard = byId("admin-billing-overseer-resume-card");
      if (overageResumeCard) overageResumeCard.hidden = true;
      var batchBanner = byId("admin-pending-batch-banner");
      if (batchBanner) batchBanner.hidden = true;
      resetOveragePolicyToUnknown("loading");
      var billingMeta = byId("admin-billing-meta-list");
      if (billingMeta) billingMeta.hidden = true;
      renderRenewalInventory(null);
      syncObserverRequestUi();
    }

    function hideAllProtectedPanels() {
      settingsDrawerOpen = false;
      var appShell = byId("admin-app");
      if (appShell && appShell.classList) appShell.classList.remove("is-darkmatter-active");
      if (doc && doc.body && doc.body.classList) doc.body.classList.remove("is-darkmatter-active");
      var dmBrandBtn = byId("tab-btn-darkmatter");
      if (dmBrandBtn) dmBrandBtn.hidden = true;
      var seatBar = byId("admin-darkmatter-seat-bar");
      if (seatBar) seatBar.hidden = true;
      var topbar = byId("admin-topbar");
      if (topbar && hasUnifiedDarkmatterStage()) topbar.hidden = true;
      var settingsDrawer = byId("admin-settings-drawer");
      if (settingsDrawer) settingsDrawer.hidden = true;
      var settingsView = byId("admin-settings-view");
      if (settingsView) settingsView.hidden = true;
      var onboardDrawer = byId("dm-onboarding-drawer");
      if (onboardDrawer) onboardDrawer.hidden = true;
      onboardingDrawerOpen = false;
      pickerPreviousInput = null;
      var identityModal = byId("admin-identity-modal");
      if (identityModal) identityModal.hidden = true;
      var ids = ["admin-account-bar", "admin-identity-panel", "admin-denied-panel", "admin-workspace"];
      for (var i = 0; i < ids.length; i++) {
        var el = byId(ids[i]);
        if (el) el.hidden = true;
      }
      closeExpansionModal();
      resolveConfirmModal(false);
    }

    function clearAllSessionState(keepBanner, clearReason) {
      pendingProfileSyncProviderToken = null;
      profileSyncAfterSignIn = false;
      invalidateOnboardingQuote();
      sessionEpoch++;
      workspaceScopeEpoch++;
      renderGeneration++;
      devicesGeneration++;
      requestedTeamOptions = false;
      accountSnapshotBootEpoch = 0;
      onboardingState.pollCancelled = true;
      abortAllInFlight();
      storeRemove("last_authorized_context");
      busy = false;
      billingGlobalGeneration++;
      billingGenerationByOrg.clear();
      billingCommittedGenerationByOrg.clear();
      billingSnapshotVersionByOrg.clear();
      observerRequestGen++;
      observerRequestInFlight = false;
      observerRequestStatusByTarget.clear();
      inFlightSeatUpgrades.clear();
      confirmedUpgradeOrders.clear();
      settledOverseerOrders.clear();
      overseerCheckoutReqIdByOrder.clear();
      pendingActions.clear();
      clearProviderToken();
      pendingStepupProvider = null;
      currentUser = null;
      sharingRefresh = null;
      sharingActor = null;
      sharingEligibility = "unknown";
      sharingPrompt = null;
      accountSnapshot = null;
      activeOrg = null;
      adminOrgs = [];
      clearProtectedCanvasState(clearReason || "session_cleared");
      clearWorkspaceUi();
      hideAllProtectedPanels();
      var summary = byId("admin-account-summary");
      if (summary) summary.textContent = "";
      var prefSummary = byId("admin-pref-account-summary");
      if (prefSummary) prefSummary.textContent = "";
      var prefRole = byId("admin-pref-role-summary");
      if (prefRole) prefRole.textContent = "";
      var heading = byId("admin-heading");
      if (heading) heading.textContent = "";
      var orgSelect = byId("admin-org-select");
      if (orgSelect && typeof orgSelect.replaceChildren === "function") orgSelect.replaceChildren();
      var drawerOrgSelect = byId("admin-drawer-org-select");
      if (drawerOrgSelect && typeof drawerOrgSelect.replaceChildren === "function") drawerOrgSelect.replaceChildren();
      var drawerOrgWrap = byId("admin-drawer-org-switcher");
      if (drawerOrgWrap) drawerOrgWrap.hidden = true;
      var onboardAllocList = byId("dm-onboard-allocations-list");
      if (onboardAllocList && typeof onboardAllocList.replaceChildren === "function") onboardAllocList.replaceChildren();
      var onboardReady = byId("dm-onboard-ready-summary");
      if (onboardReady) onboardReady.textContent = "";
      var onboardStatus = byId("dm-onboard-status");
      if (onboardStatus) onboardStatus.textContent = "";
      var policyStatus = byId("admin-policy-status");
      if (policyStatus) policyStatus.textContent = "";
      var bindResStatus = byId("admin-bind-reservation-status");
      if (bindResStatus) bindResStatus.textContent = "";
      var onboardInput = byId("dm-onboard-repo-input");
      if (onboardInput) onboardInput.value = "";
      onboardingState.verifiedRepos = [];
      var switcherWrap = byId("admin-org-switcher-wrap");
      if (switcherWrap) switcherWrap.hidden = true;
      if (!keepBanner) setBanner(null);
    }

    function handleExpiredOrRevokedSession(message, broadcast) {
      storeRemove("flow");
      storeRemove("session");
      session = null;
      clearAllSessionState(false, "session_expired_or_revoked");
      transitionBootState("unauthenticated_preview");
      syncAuthGateUi();
      if (broadcast && flowOk && profile) {
        coherenceChannel.broadcastAuthInvalidated(profile.projectOrigin);
      }
      setStatus(message || "Your session expired. Sign in again to continue.", true);
    }

    var PENDING_PURCHASE_STORAGE_KEY = "decapod:pending-purchase-intent";

    function readPendingPurchaseIntentStorage() {
      if (!storage || typeof storage.getItem !== "function") return null;
      try {
        var raw = storage.getItem(PENDING_PURCHASE_STORAGE_KEY);
        if (!raw || raw.length > 32768) return null;
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
        if (!Number.isSafeInteger(parsed.savedAt) || (nowSec() - parsed.savedAt) < 0 || (nowSec() - parsed.savedAt) >= 1800) {
          return null;
        }
        return parsed.intent && typeof parsed.intent === "object" ? parsed.intent : null;
      } catch (_) {
        return null;
      }
    }

    function writePendingPurchaseIntentStorage(intentObj) {
      if (!storage || typeof storage.setItem !== "function" || !intentObj || typeof intentObj !== "object") return;
      try {
        storage.setItem(PENDING_PURCHASE_STORAGE_KEY, JSON.stringify({
          savedAt: nowSec(),
          intent: intentObj
        }));
      } catch (_) {}
    }

    function clearPendingPurchaseIntentStorage() {
      if (!storage || typeof storage.removeItem !== "function") return;
      try { storage.removeItem(PENDING_PURCHASE_STORAGE_KEY); } catch (_) {}
    }

    function buildNormalizedPurchaseAllocations(reposCount, totalContrib, totalObs, savedAllocations, singleRepoSlug) {
      var rCount = Math.max(1, Math.min(100, Math.floor(Number(reposCount) || 1)));
      var contribTotal = Math.max(rCount, Math.min(1000 * rCount, Math.floor(Number(totalContrib) || rCount)));
      var obsTotal = Math.max(0, Math.min(1000 * rCount, Math.floor(Number(totalObs) || 0)));
      if (Array.isArray(savedAllocations) && savedAllocations.length === rCount) {
        var sumC = 0;
        var sumO = 0;
        var validSaved = true;
        var cleaned = [];
        for (var si = 0; si < savedAllocations.length; si++) {
          var row = savedAllocations[si];
          var c = Math.floor(Number(row && row.contributors));
          var o = Math.floor(Number(row && row.observers || 0));
          if (!Number.isSafeInteger(c) || c < 1 || c > 1000 || !Number.isSafeInteger(o) || o < 0 || o > 1000) {
            validSaved = false;
            break;
          }
          sumC += c;
          sumO += o;
          var label = (row && typeof row.name === "string" && row.name.trim())
            ? row.name.trim().slice(0, 80)
            : ("repo-" + String(si + 1));
          cleaned.push({ name: label, contributors: c, observers: o });
        }
        if (validSaved && sumC === contribTotal && sumO === obsTotal) {
          return cleaned;
        }
      }
      var baseC = Math.max(1, Math.floor(contribTotal / rCount));
      var remC = Math.max(0, contribTotal - (baseC * rCount));
      var baseO = Math.floor(obsTotal / rCount);
      var remO = Math.max(0, obsTotal - (baseO * rCount));
      var out = [];
      for (var i = 0; i < rCount; i++) {
        out.push({
          name: (i === 0 && singleRepoSlug) ? singleRepoSlug : ("repo-" + String(i + 1)),
          contributors: baseC + (i < remC ? 1 : 0),
          observers: baseO + (i < remO ? 1 : 0)
        });
      }
      return out;
    }

    function normalizePurchasePlanFromIntent(intent) {
      var src = intent && typeof intent === "object" ? intent : {};
      var stored = readPendingPurchaseIntentStorage();
      var savedAllocs = Array.isArray(src.allocations) && src.allocations.length
        ? src.allocations
        : (stored && Array.isArray(stored.allocations) ? stored.allocations : null);
      var repos = Number.isSafeInteger(src.repos) && src.repos >= 1
        ? src.repos
        : (savedAllocs && savedAllocs.length ? savedAllocs.length : 1);
      var seats = Number.isSafeInteger(src.seats) && src.seats >= 1 ? src.seats : repos;
      if (seats < repos) seats = repos;
      var overseerSeats = Number.isSafeInteger(src.overseerSeats) && src.overseerSeats >= 0 ? src.overseerSeats : 0;
      var billing = (src.billing === "year" || src.billing === "annual") ? "year" : "month";
      var singleRepo = typeof src.repo === "string" && src.repo.trim() ? src.repo.trim() : "";
      var allocations = buildNormalizedPurchaseAllocations(repos, seats, overseerSeats, savedAllocs, singleRepo);
      return {
        repos: allocations.length,
        seats: allocations.reduce(function (n, r) { return n + r.contributors; }, 0),
        overseerSeats: allocations.reduce(function (n, r) { return n + r.observers; }, 0),
        billing: billing,
        repo: singleRepo,
        source: src.source || (stored && stored.source) || "pricing",
        purchaseContract: src.purchaseContract || "darkmatter_pro",
        workspaceLabel: typeof src.workspaceLabel === "string" ? src.workspaceLabel.trim() : "",
        allocations: allocations
      };
    }

    function computePurchasePlanEstimate(plan) {
      var ps = (profile && profile.pricingSummary) || {
        contributorMonthlyCents: 5000,
        contributorAnnualCents: 55200,
        overseerMonthlyCents: 2000,
        overseerAnnualCents: 22080,
        overseerEnabled: true
      };
      var isYear = plan.billing === "year";
      var cRate = isYear ? ps.contributorAnnualCents : ps.contributorMonthlyCents;
      var oRate = isYear ? ps.overseerAnnualCents : ps.overseerMonthlyCents;
      var totalCents = (plan.seats * cRate) + (plan.overseerSeats * oRate);
      return {
        totalCents: totalCents,
        cRate: cRate,
        oRate: oRate,
        suffix: isYear ? " / yr" : " / mo",
        isYear: isYear
      };
    }

    function formatExactDollars(cents) {
      var safe = Number.isFinite(cents) ? Math.round(cents) : 0;
      var dollars = Math.floor(Math.abs(safe) / 100);
      var rem = Math.abs(safe) % 100;
      return (safe < 0 ? "-$" : "$") + dollars.toLocaleString("en-US") + "." + (rem < 10 ? "0" + rem : String(rem));
    }

    function renderSignedOutPurchasePanel() {
      var panel = byId("dm-purchase-panel");
      if (!panel) return;
      if (!onboardingState.purchasePlan) {
        onboardingState.purchasePlan = normalizePurchasePlanFromIntent(incomingOnboardingIntent || {});
      }
      var plan = onboardingState.purchasePlan;
      var est = computePurchasePlanEstimate(plan);
      var cadenceBadge = byId("dm-purchase-cadence-badge");
      if (cadenceBadge) cadenceBadge.textContent = est.isYear ? "Annual (Save 8%)" : "Monthly";
      var mBtn = byId("dm-purchase-cadence-month");
      var yBtn = byId("dm-purchase-cadence-year");
      if (mBtn && yBtn) {
        if (mBtn.classList) mBtn.classList.toggle("is-active", !est.isYear);
        if (yBtn.classList) yBtn.classList.toggle("is-active", est.isYear);
        if (typeof mBtn.setAttribute === "function") mBtn.setAttribute("aria-pressed", String(!est.isYear));
        if (typeof yBtn.setAttribute === "function") yBtn.setAttribute("aria-pressed", String(est.isYear));
      }
      var repoPill = byId("dm-purchase-repo-pill");
      if (repoPill) {
        if (plan.repo) {
          repoPill.textContent = "Target repository: " + plan.repo + " (connect after payment)";
          repoPill.hidden = false;
        } else {
          repoPill.hidden = true;
          repoPill.textContent = "";
        }
      }
      var reposIn = byId("dm-purchase-repos");
      var contribIn = byId("dm-purchase-contributors");
      var obsIn = byId("dm-purchase-observers");
      if (reposIn && doc.activeElement !== reposIn) reposIn.value = String(plan.repos);
      if (contribIn && doc.activeElement !== contribIn) contribIn.value = String(plan.seats);
      if (obsIn && doc.activeElement !== obsIn) obsIn.value = String(plan.overseerSeats);

      var breakList = byId("dm-purchase-breakdown-list");
      if (breakList) {
        var hasMultiOrUneven = plan.allocations.length > 1 || plan.overseerSeats > 0;
        breakList.hidden = !hasMultiOrUneven;
        breakList.replaceChildren();
        if (hasMultiOrUneven) {
          for (var i = 0; i < plan.allocations.length; i++) {
            var r = plan.allocations[i];
            var li = doc.createElement("li");
            var left = doc.createElement("span");
            left.className = "ds-mono";
            left.textContent = r.name;
            var right = doc.createElement("strong");
            right.className = "ds-tabular";
            right.textContent = r.contributors + " Contributor" + (r.contributors === 1 ? "" : "s") +
              (r.observers > 0 ? (" + " + r.observers + " Observer" + (r.observers === 1 ? "" : "s")) : "");
            li.appendChild(left);
            li.appendChild(right);
            breakList.appendChild(li);
          }
        }
      }

      var totalEl = byId("dm-purchase-estimate-total");
      var subEl = byId("dm-purchase-estimate-sub");
      if (totalEl) totalEl.textContent = formatExactDollars(est.totalCents) + est.suffix;
      if (subEl) {
        subEl.textContent = plan.repos + (plan.repos === 1 ? " repository · " : " repositories · ") +
          plan.seats + (plan.seats === 1 ? " Contributor" : " Contributors") +
          (plan.overseerSeats > 0 ? (" + " + plan.overseerSeats + (plan.overseerSeats === 1 ? " Observer" : " Observers")) : "") +
          (est.isYear ? " · billed annually before tax" : " · billed monthly before tax");
      }
      var signBtn = byId("dm-purchase-signin-btn");
      var signLabel = byId("dm-purchase-signin-label");
      if (signBtn) signBtn.disabled = skewBlocked || busy;
      if (signLabel) signLabel.textContent = busy ? "Opening GitHub…" : "Continue with GitHub to Checkout →";
    }

    function syncUnboundPaidSeatsBanner() {
      var banner = byId("dm-unbound-seats-banner");
      if (!banner) return;
      var signedIn = Boolean(!skewBlocked && flowOk && profile && session && currentUser &&
        flow.validateSessionRecord(session, profile.projectOrigin, nowSec()));
      if (!signedIn || onboardingDrawerOpen || onboardingState.unboundBannerDismissed) {
        banner.hidden = true;
        return;
      }
      var orgWithSlots = adminOrgs.find(function (o) {
        return o && Number(o.available_repository_slots || 0) > 0;
      }) || null;
      if (!orgWithSlots) {
        banner.hidden = true;
        return;
      }
      var seatsTotal = Number(orgWithSlots.available_reserved_seats || 0) + Number(orgWithSlots.available_reserved_overseer_seats || 0);
      var slotsTotal = Number(orgWithSlots.available_repository_slots || 0);
      var titleEl = byId("dm-unbound-seats-title");
      var detailEl = byId("dm-unbound-seats-detail");
      if (titleEl) {
        titleEl.textContent = "Finish activating your " + Math.max(1, seatsTotal) + " paid " + (seatsTotal === 1 ? "seat" : "seats");
      }
      if (detailEl) {
        detailEl.textContent = slotsTotal + " pre-paid repository " + (slotsTotal === 1 ? "slot is" : "slots are") +
          " ready on " + orgDisplayName(orgWithSlots) + ". Connect a repository now without re-purchasing.";
      }
      banner.hidden = false;
    }

    function syncAuthGateUi() {
      var signedIn = Boolean(
        !skewBlocked &&
        flowOk &&
        profile &&
        flow.validateSessionRecord(session, profile.projectOrigin, nowSec())
      );
      if (signedIn) {
        clearAllHoverTimers();
        resetPreviewHoverState();
      }
      var purchasePanel = byId("dm-purchase-panel");
      var showPurchasePanel = Boolean(
        !signedIn &&
        !skewBlocked &&
        purchasePanel &&
        incomingOnboardingIntent &&
        incomingOnboardingIntent.isPurchaseFirst === true &&
        !onboardingState.purchasePanelDismissed
      );
      if (purchasePanel) {
        purchasePanel.hidden = !showPurchasePanel;
        if (showPurchasePanel) renderSignedOutPurchasePanel();
      }
      var gate = byId("admin-auth-gate");
      var accessPanel = byId("dm-preview-access-popover");
      if (signedIn || showPurchasePanel) hidePopoverIfOpen(accessPanel);
      var filmDock = byId("dm-preview-film-dock");
      var filmPanel = byId("dm-preview-film-popover");
      if (filmDock) filmDock.hidden = signedIn || showPurchasePanel;
      if (signedIn || showPurchasePanel) hidePopoverIfOpen(filmPanel);
      var demoDock = byId("dm-preview-demo-dock");
      var demoPanel = byId("dm-preview-demo-popover");
      if (demoDock) demoDock.hidden = signedIn || showPurchasePanel;
      if (signedIn || showPurchasePanel) hidePopoverIfOpen(demoPanel);
      var estateDock = byId("dm-preview-estate-dock");
      if (estateDock) estateDock.hidden = signedIn || showPurchasePanel;
      if (!signedIn && !showPurchasePanel) updatePreviewEstateChrome();
      var orientationBar = byId("dm-preview-orientation-bar");
      var investigationPanel = byId("dm-preview-investigation-popover");
      if (orientationBar) {
        orientationBar.hidden = signedIn || showPurchasePanel || orientationBar.getAttribute("data-dismissed") === "true";
      }
      if (signedIn || showPurchasePanel) hidePopoverIfOpen(investigationPanel);
      if (gate) gate.hidden = signedIn || showPurchasePanel;
      var cancelBtn = byId("admin-cancel-auth-btn");
      if (cancelBtn) cancelBtn.hidden = skewBlocked || !storeGet("flow", 8192);
      if (!signedIn) {
        hideAllProtectedPanels();
        if (!skewBlocked && hasUnifiedDarkmatterStage()) {
          syncDarkmatterMount("preview");
        }
      }
      syncUnboundPaidSeatsBanner();
      renderAccountAvatarDock();
      var providers = profile ? profile.authProviders : { github: true, google: false };
      var ghBtn = byId("admin-auth-github");
      var googleBtn = byId("admin-auth-google");
      if (ghBtn) {
        ghBtn.hidden = providers.github !== true;
        ghBtn.disabled = skewBlocked || busy || providers.github !== true;
      }
      var githubLabel = byId("dm-preview-github-label");
      if (githubLabel) githubLabel.textContent = busy ? "Opening GitHub…" : "Continue with GitHub";
      if (googleBtn) {
        googleBtn.hidden = providers.google !== true;
        googleBtn.disabled = skewBlocked || busy || providers.google !== true;
      }
      var noteEl = byId("admin-auth-provider-note");
      if (noteEl) {
        noteEl.textContent = skewBlocked
          ? "A newer version is available. Reload this page before signing in."
          : "";
      }
      recordFlashSignals();
      publishLifecycleTelemetry();
    }

    function orgReqOpts(ctx) {
      return {
        sessionEpoch: ctx ? ctx.sessionEpoch : sessionEpoch,
        signal: ctx && ctx.signal ? ctx.signal : (orgAbortController ? orgAbortController.signal : null)
      };
    }

    async function apiRequest(url, body, bearer, method, reqOptions) {
      var opts = reqOptions || {};
      var mySessionEpoch = typeof opts.sessionEpoch === "number" ? opts.sessionEpoch : sessionEpoch;
      var linked = createLinkedSignal(12000, opts.signal || null);
      var headers = { apikey: profile.publishableKey };
      if (bearer) headers.Authorization = "Bearer " + bearer;
      if (body !== undefined) headers["Content-Type"] = "application/json";
      var res;
      try {
        res = await fetchFn(url, {
          method: method || (body !== undefined ? "POST" : "GET"),
          headers: headers,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
          signal: linked.signal
        });
      } catch (fetchErr) {
        linked.cleanup();
        if (fetchErr && fetchErr.name === "AbortError") throw createAbortError();
        var netErr = new Error("service_unavailable");
        netErr.status = 503;
        netErr.isNetworkDrop = true;
        throw netErr;
      }
      linked.cleanup();
      if (mySessionEpoch !== sessionEpoch || (opts.signal && opts.signal.aborted)) {
        throw createAbortError();
      }
      var supportRefHeader = res.headers && typeof res.headers.get === "function"
        ? res.headers.get("decapod-support-reference")
        : null;
      if (!res.ok) {
        var errBody = await res.json().catch(function () { return {}; });
        var code = (errBody.error && errBody.error.code) || errBody.error_code || errBody.msg || ("http_" + res.status);
        var e = new Error(code);
        e.status = res.status;
        e.recovery = (errBody.error && errBody.error.recovery && typeof errBody.error.recovery === "object")
          ? errBody.error.recovery
          : null;
        e.correlationId = flow.extractCorrelationRef(res, errBody, body && body.request_id ? body.request_id : null);
        var errSupportRef = (errBody.support_reference) || (errBody.error && errBody.error.support_reference) || supportRefHeader || null;
        var errSupportReceipt = (errBody.support_receipt) || (errBody.error && errBody.error.support_receipt) || null;
        if (errSupportRef && SUPPORT_REF_RX.test(String(errSupportRef).trim())) {
          e.supportReference = String(errSupportRef).trim();
          lastSupportReference = e.supportReference;
        }
        if (errSupportReceipt && typeof errSupportReceipt === "object") {
          e.supportReceipt = errSupportReceipt;
          lastSupportReceipt = errSupportReceipt;
        }
        if (res.status === 429 || res.status === 503 || res.status === 409) {
          var retrySec = flow.parseRetryAfterSeconds(res.headers && res.headers.get ? res.headers.get("retry-after") : null);
          if (!retrySec && e.recovery && Number.isSafeInteger(e.recovery.retry_after_seconds) && e.recovery.retry_after_seconds > 0) {
            retrySec = Math.min(e.recovery.retry_after_seconds, 3600);
          }
          if (retrySec) {
            e.retryAfterSec = retrySec;
            e.retryAfterMs = retrySec * 1000;
          }
        }
        throw e;
      }
      var resVersion = res.headers && typeof res.headers.get === "function"
        ? res.headers.get("decapod-cloud-contract-version")
        : null;
      if (!flow.isSupportedApiContractVersion(resVersion)) {
        skewBlocked = true;
        skewReason = "api_contract_mismatch";
        throw new Error("contract_version_mismatch");
      }
      var parsed = await res.json();
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) &&
          !flow.isSupportedApiContractVersion(parsed.contract_version)) {
        skewBlocked = true;
        skewReason = "api_contract_payload_mismatch";
        throw new Error("contract_version_mismatch");
      }
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        var okRef = parsed.support_reference || supportRefHeader || null;
        if (okRef && SUPPORT_REF_RX.test(String(okRef).trim())) {
          lastSupportReference = String(okRef).trim();
        }
        if (parsed.support_receipt && typeof parsed.support_receipt === "object" && !Array.isArray(parsed.support_receipt)) {
          lastSupportReceipt = parsed.support_receipt;
        }
      }
      return parsed;
    }

    function handleOrgAccessRevoked(ctx, errorCode) {
      if (!ctx || ctx.sessionEpoch !== sessionEpoch || !activeOrg || ctx.cloudOrgId !== activeOrg.cloud_org_id) {
        return;
      }
      pendingActions.delete(ctx.cloudOrgId);
      if (orgAbortController) {
        try { orgAbortController.abort(); } catch (_) {}
      }
      adminOrgs = adminOrgs.filter(function (o) {
        return o.cloud_org_id !== ctx.cloudOrgId;
      });
      activeOrg = null;
      workspaceScopeEpoch++;
      storeRemove("last_authorized_context");
      devicesGeneration++;
      clearProtectedCanvasState(errorCode || "admin_revoked");
      clearWorkspaceUi();
      renderAccountBar();
      transitionBootState("denied_revoked");
      showDeniedPanel(
        "Access restricted",
        "Administrator authorization required",
        "You do not hold an active administrator role for this organization.",
        "Contact an existing administrator or switch to another organization you manage.",
        adminOrgs.length > 0
      );
      setStatus("Administrator permission required for this organization.", true);
    }

    var refreshSessionPromise = null;

    async function tryRefreshSessionRecord(candidateSession, mySessionEpoch) {
      if (!profile || !candidateSession || typeof candidateSession !== "object") return null;
      if (candidateSession.origin !== profile.projectOrigin) return null;
      var rt = candidateSession.refresh_token;
      if (typeof rt !== "string" || !rt || rt.length > 4096 || /\s/.test(rt)) return null;
      if (refreshSessionPromise) return await refreshSessionPromise;
      refreshSessionPromise = (async function () {
        try {
          var refreshed = await apiRequest(
            profile.projectOrigin + "/auth/v1/token?grant_type=refresh_token",
            { refresh_token: rt },
            undefined,
            "POST",
            { sessionEpoch: mySessionEpoch }
          );
          if (mySessionEpoch !== sessionEpoch) return null;
          if (!refreshed || typeof refreshed.access_token !== "string" || !refreshed.access_token ||
              refreshed.access_token.length > 16384 || /\s/.test(refreshed.access_token) ||
              !Number.isSafeInteger(refreshed.expires_in) || refreshed.expires_in <= 15) {
            return null;
          }
          var nextRefresh = (typeof refreshed.refresh_token === "string" && refreshed.refresh_token &&
            refreshed.refresh_token.length <= 4096 && !/\s/.test(refreshed.refresh_token))
            ? refreshed.refresh_token
            : rt;
          var updated = {
            access_token: refreshed.access_token,
            refresh_token: nextRefresh,
            expires_at: nowSec() + refreshed.expires_in,
            origin: profile.projectOrigin,
            contract_version: flow.CONTRACT_VERSION
          };
          session = updated;
          storeSet("session", updated);
          return updated;
        } catch (_) {
          return null;
        } finally {
          refreshSessionPromise = null;
        }
      })();
      return await refreshSessionPromise;
    }

    function requireToken() {
      if (skewBlocked || !flowOk || !profile || !flow.validateSessionRecord(session, profile.projectOrigin, nowSec())) {
        throw new Error("sign_in_required");
      }
      return session.access_token;
    }

    async function edgePost(action, body, reqOptions) {
      var opts = reqOptions || {};
      var mySessionEpoch = typeof opts.sessionEpoch === "number" ? opts.sessionEpoch : sessionEpoch;
      var bearer = requireToken();
      try {
        return await apiRequest(
          profile.apiOrigin + flow.CANONICAL_ONBOARDING_PREFIX + "/" + action,
          Object.assign({ version: 1 }, body || {}),
          bearer,
          "POST",
          opts
        );
      } catch (err) {
        if (err && err.status === 401 && mySessionEpoch === sessionEpoch && session) {
          if (opts._refreshedOnce !== true && session.refresh_token) {
            var renewed = await tryRefreshSessionRecord(session, mySessionEpoch);
            if (renewed && mySessionEpoch === sessionEpoch) {
              return await edgePost(action, body, Object.assign({}, opts, { _refreshedOnce: true }));
            }
          }
          handleExpiredOrRevokedSession("Your session expired. Sign in again to continue.", true);
        }
        throw err;
      }
    }

    // Runs once after a fresh hosted GitHub sign-in (PKCE exchange). Best
    // effort: never blocks boot, never surfaces raw errors, never logs or
    // stores the provider token. At most once per browser session per 24h.
    function syncHostedDarkmatterProfile(user, accountData) {
      if (!profileSyncAfterSignIn) return null;
      profileSyncAfterSignIn = false;
      var providerToken = pendingProfileSyncProviderToken || inMemoryProviderToken || null;
      pendingProfileSyncProviderToken = null;
      try {
        if (skewBlocked || !flowOk || !profile || !session || !fetchFn || !user ||
            !flow.hasVerifiedProvider(user, "github")) return null;
        var nowMs = nowSec() * 1000;
        if (!hostedProfileSyncDue(storeGet("dm_profile_sync", 512), user.id, nowMs)) return null;
        storeSet("dm_profile_sync", { account_id: user.id, at: nowMs });
        var bearer = session.access_token;
        var body = {
          version: 1,
          surface: "hosted_web",
          imported_repositories: collectHostedImportedRepositories(accountData && accountData.project_details)
        };
        if (typeof providerToken === "string" && providerToken && providerToken.length <= 512 && !/\s/.test(providerToken)) {
          body.github_token = providerToken;
        }
        return apiRequest(
          profile.apiOrigin + flow.CANONICAL_ONBOARDING_PREFIX + "/darkmatter-profile-sync",
          body,
          bearer,
          "POST",
          { sessionEpoch: sessionEpoch }
        ).catch(function () { return null; });
      } catch (_) {
        return null;
      }
    }

    async function edgeGet(action, queryParams, reqOptions) {
      var opts = reqOptions || {};
      var mySessionEpoch = typeof opts.sessionEpoch === "number" ? opts.sessionEpoch : sessionEpoch;
      var bearer = requireToken();
      var qs = new URLSearchParams();
      if (queryParams && typeof queryParams === "object") {
        var keys = Object.keys(queryParams);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var v = queryParams[k];
          if (v !== undefined && v !== null && String(v) !== "") {
            qs.set(k, String(v));
          }
        }
      }
      var queryStr = qs.toString();
      var url = profile.apiOrigin + flow.CANONICAL_ONBOARDING_PREFIX + "/" + action + (queryStr ? ("?" + queryStr) : "");
      try {
        return await apiRequest(url, undefined, bearer, "GET", opts);
      } catch (err) {
        if (err && err.status === 401 && mySessionEpoch === sessionEpoch && session) {
          handleExpiredOrRevokedSession("Your session expired. Sign in again to continue.", true);
        }
        throw err;
      }
    }

    async function fetchUser(bearer, reqOptions) {
      var opts = reqOptions || {};
      var mySessionEpoch = typeof opts.sessionEpoch === "number" ? opts.sessionEpoch : sessionEpoch;
      try {
        var u = await apiRequest(profile.projectOrigin + "/auth/v1/user", undefined, bearer, "GET", opts);
        if (!u || !flow.UUID_PATTERN.test(u.id || "") || !Array.isArray(u.identities) || u.identities.length > 100) {
          throw new Error("invalid_response");
        }
        return u;
      } catch (err) {
        if (err && err.status === 401 && mySessionEpoch === sessionEpoch && session) {
          handleExpiredOrRevokedSession("Your session expired. Sign in again to continue.", true);
        }
        throw err;
      }
    }

    function githubSubject(user) {
      var identities = user.identities.filter(function (item) { return item && item.provider === "github"; });
      if (identities.length !== 1 || identities[0].user_id !== user.id) return null;
      var identity = identities[0];
      var subject = identity.id ?? identity.provider_id ?? identity.identity_data?.sub;
      if (typeof subject !== "string" || !/^[1-9][0-9]{0,19}$/.test(subject)) return null;
      return subject;
    }

    async function ensureAuthProfile(mySessionEpoch) {
      if (!profile) {
        var discovery = typeof flow.discoverRuntimeStatus === "function"
          ? await flow.discoverRuntimeStatus(fetchFn, { storage: storage, useCache: true })
          : { status: "ok", profile: await flow.discoverRuntimeConfig(fetchFn), correlationId: null, retryAfterSec: null };
        if (mySessionEpoch !== sessionEpoch) return false;
        if (discovery && discovery.coalesced === true) {
          lifecycle.coalescedRequestCount++;
          publishLifecycleTelemetry();
        }
        profile = discovery && discovery.profile ? discovery.profile : null;
        if (!profile) {
          var dStatus = discovery && discovery.status ? discovery.status : "unavailable";
          if (dStatus === "incompatible") {
            skewBlocked = true;
            skewReason = discovery.reason || "api_contract_mismatch";
          }
          transitionBootState("recoverable_unavailable");
          syncAuthGateUi();
          var dRef = discovery && discovery.correlationId ? (" Ref: " + discovery.correlationId) : "";
          setStatus(
            dStatus === "incompatible"
              ? "Please reload this page to continue with the latest release." + (dRef ? " " + dRef : "")
              : "Darkmatter is currently unavailable. Please reload shortly." + (dRef ? " " + dRef : ""),
            true
          );
          return false;
        }
      }
      return true;
    }

    async function beginAuth(provider, kind, repoVerification, consentPreparation) {
      if (skewBlocked || !flowOk) throw new Error("client_version_skew");
      if (busy) throw new Error("auth_pending");
      if (!["github", "google"].includes(provider)) throw new Error("invalid_provider");
      busy = true;
      syncAuthGateUi();
      try {
        var authEpoch = sessionEpoch;
        if (!await ensureAuthProfile(authEpoch)) {
          if (authEpoch !== sessionEpoch) return;
          throw new Error("service_unavailable");
        }
        if (kind === "sign_in" && profile.authProviders && profile.authProviders[provider] === false) {
          throw new Error("provider_disabled");
        }
        var verifier = flow.randomSecret();
        var nonce = flow.randomSecret();
        var challenge = await flow.sha256Base64Url(verifier);
        var origin = siteOrigin();
        var canonicalCallbackPath = "/darkmatter/";
        var returnTarget = new URL(origin + canonicalCallbackPath);
        returnTarget.searchParams.set("login_nonce", nonce);

        var flowRecord = {
          version: 1,
          contract_version: flow.CONTRACT_VERSION,
          kind: kind,
          provider: provider,
          verifier: verifier,
          nonce: nonce,
          expires: nowSec() + 900,
          phase: "pending",
          project: profile.projectOrigin,
          returnURL: origin + canonicalCallbackPath,
          post_auth_path: canonicalCallbackPath,
          requested_org: requestedOrgLocator,
          route_mode: routeMode,
          requested_repo_scope: provider === "github" && Boolean(repoVerification || kind === "link"),
          onboarding_intent: incomingOnboardingIntent ? Object.assign({}, incomingOnboardingIntent) : null
        };
        if (requestedTeamOptions && kind === "sign_in" && !repoVerification) {
          flowRecord.feature = "team-sharing";
        }

        if (kind === "link") {
          var linkBearer = requireToken();
          var userInfo = await fetchUser(linkBearer);
          flowRecord.account_id = userInfo.id;
          flowRecord.session_binding = await flow.sha256Base64Url(linkBearer);
          flowRecord.before_providers = flow.listVerifiedProviders(userInfo);
          var prep = await edgePost("account-register", {
            operation: "prepare_provider_link",
            target_provider: provider
          });
          if (prep && prep.link_intent_id && prep.stepup_secret) {
            flowRecord.link_intent_id = prep.link_intent_id;
            flowRecord.stepup_secret = prep.stepup_secret;
          }
          storeSet("flow", flowRecord);
          syncAuthGateUi();
          var linkAuthUrl = new URL("/auth/v1/user/identities/authorize", profile.projectOrigin);
          linkAuthUrl.search = new URLSearchParams({
            provider: provider,
            code_challenge: challenge,
            code_challenge_method: "s256",
            redirect_to: returnTarget.href,
            scopes: "repo",
            skip_http_redirect: "true"
          }).toString();
          var linkResp = await apiRequest(linkAuthUrl.href, undefined, linkBearer, "GET");
          var linkTarget = new URL(linkResp.url);
          if (linkTarget.origin + linkTarget.pathname !== "https://github.com/login/oauth/authorize" ||
              linkTarget.username || linkTarget.password || linkTarget.hash) {
            storeRemove("flow");
            throw new Error("invalid_response");
          }
          navigateFn(linkTarget.href);
          return;
        }

        if (repoVerification) {
          var activeBearer = requireToken();
          var current = await fetchUser(activeBearer);
          if (currentUser && (currentUser.id !== current.id || githubSubject(currentUser) !== githubSubject(current))) {
            throw new Error("auth_account_changed");
          }
          flowRecord.verification_account_id = current.id;
          flowRecord.verification_github_subject = githubSubject(current);
          if (!flowRecord.verification_github_subject) throw new Error("auth_account_changed");
          if (consentPreparation) {
            flowRecord.governance_preparation = {
              requestId: consentPreparation.requestId,
              projectId: consentPreparation.projectId,
              operationId: consentPreparation.operationId
            };
          }
          storeSet("flow", flowRecord);
          syncAuthGateUi();
          var verifyUrl = new URL("/auth/v1/authorize", profile.projectOrigin);
          verifyUrl.search = new URLSearchParams({
            provider: provider,
            code_challenge: challenge,
            code_challenge_method: "s256",
            redirect_to: returnTarget.href,
            scopes: "repo"
          }).toString();
          navigateFn(verifyUrl.href);
          return;
        }

        storeSet("flow", flowRecord);
        syncAuthGateUi();
        var authUrl = flow.buildAdminAuthAuthorizeUrl({
          authBaseUrl: profile.authBaseUrl,
          provider: provider,
          returnTo: returnTarget.href,
          codeChallenge: challenge,
          expectedOrigin: origin
        });
        navigateFn(authUrl);
      } finally {
        busy = false;
        syncAuthGateUi();
      }
    }

    function extractGitHubHandle(user) {
      if (!user || typeof user !== "object") return "GitHub verified";
      if (user.user_metadata && typeof user.user_metadata.user_name === "string" && user.user_metadata.user_name.trim()) {
        return "@" + user.user_metadata.user_name.trim();
      }
      if (Array.isArray(user.identities)) {
        for (var i = 0; i < user.identities.length; i++) {
          var ident = user.identities[i];
          if (ident && ident.provider === "github" && ident.identity_data) {
            var uname = ident.identity_data.user_name || ident.identity_data.preferred_username;
            if (typeof uname === "string" && uname.trim()) return "@" + uname.trim();
          }
        }
      }
      return flow.hasVerifiedProvider(user, "github") ? "GitHub verified" : "Signed in";
    }

    function memberDisplayName(entry) {
      if (!entry) return "Member";
      if (currentUser && entry.account_id === currentUser.id) {
        return extractGitHubHandle(currentUser) + " (You · " + (entry.role || "member") + ")";
      }
      var roleLabel = entry.role ? (" · " + entry.role) : "";
      var ghLogin = (typeof entry.github_login === "string" && entry.github_login.trim())
        ? entry.github_login.trim().replace(/^@/, "")
        : (entry.account_id ? (repoApprovalsByAccountId.get(entry.account_id) || "") : "");
      if (ghLogin) {
        return "@" + ghLogin + roleLabel;
      }
      var hosts = Array.isArray(entry.providers) && entry.providers.length
        ? entry.providers.map(function (p) { return p === "github" ? "GitHub" : p; }).join(", ")
        : "unlinked";
      var slotNum = Number.isSafeInteger(entry.slot) ? entry.slot : "?";
      return "Member #" + slotNum + roleLabel + " · " + hosts;
    }

    function resolveAccountDisplayLabel(accountId) {
      var matchedMem = orgMembersCache.find(function (m) { return m.account_id === accountId; });
      if (matchedMem) return memberDisplayName(matchedMem);
      var knownLogin = accountId ? repoApprovalsByAccountId.get(accountId) : "";
      if (knownLogin) return "@" + knownLogin;
      return String(accountId || "").slice(0, 8);
    }

    function populateMemberSelectors() {
      var delegateSel = byId("admin-delegate-member-select");
      var recoverySel = byId("admin-recovery-contact-select");
      var list = orgMembersCache.slice();
      if (delegateSel) {
        var prevDel = delegateSel.value;
        delegateSel.replaceChildren();
        if (!list.length) {
          var dEmpty = doc.createElement("option");
          dEmpty.value = "";
          dEmpty.textContent = "No eligible members yet";
          delegateSel.appendChild(dEmpty);
        } else {
          for (var i = 0; i < list.length; i++) {
            var dOpt = doc.createElement("option");
            dOpt.value = list[i].account_id;
            dOpt.textContent = memberDisplayName(list[i]);
            delegateSel.appendChild(dOpt);
          }
          if (list.some(function (m) { return m.account_id === prevDel; })) delegateSel.value = prevDel;
        }
      }
      if (recoverySel) {
        var prevRec = recoverySel.value;
        recoverySel.replaceChildren();
        if (!list.length) {
          var rEmpty = doc.createElement("option");
          rEmpty.value = "";
          rEmpty.textContent = "No members available";
          recoverySel.appendChild(rEmpty);
        } else {
          for (var j = 0; j < list.length; j++) {
            var rOpt = doc.createElement("option");
            rOpt.value = list[j].account_id;
            rOpt.textContent = memberDisplayName(list[j]);
            recoverySel.appendChild(rOpt);
          }
          if (recoveryContact && list.some(function (m) { return m.account_id === recoveryContact; })) {
            recoverySel.value = recoveryContact;
          } else if (list.some(function (m) { return m.account_id === prevRec; })) {
            recoverySel.value = prevRec;
          }
        }
      }
    }

    function orgDisplayName(org) {
      if (!org || typeof flow.formatOrganizationDisplayName !== "function") return "Organization";
      return flow.formatOrganizationDisplayName(org) || "Organization";
    }

    function resolveActiveAccessTier() {
      if (!contributorOnlyMode && (adminOrgs.length > 0 || (activeOrg && activeOrg.admin === true))) {
        return { key: "admin", label: "Admin" };
      }
      if (selectedRepoProjectId) {
        var cap = resolveSelectedRepositoryCapabilities(selectedRepoProjectId);
        if (cap.state === "contributor") return { key: "contributor", label: "Contributor" };
        if (cap.state === "observer") return { key: "observer", label: "Observer" };
        if (cap.state === "free_github") return { key: "free", label: "Free" };
        if (cap.state === "pending") return { key: "pending", label: "Checking…" };
        return { key: "free", label: "Free" };
      }
      var authRepos = buildAuthorizedDarkmatterRepositories();
      if (authRepos.length === 1) {
        var only = authRepos[0];
        if (only && (String(only.seat_role || "").toLowerCase() === "contributor" || only.backend_authorized === true)) {
          return { key: "contributor", label: "Contributor" };
        }
        return { key: "observer", label: "Observer" };
      }
      if (authRepos.length > 1) {
        var allContrib = authRepos.every(function (r) { return r && (String(r.seat_role || "").toLowerCase() === "contributor" || r.backend_authorized === true); });
        if (allContrib) return { key: "contributor", label: "Contributor" };
        var allObserver = authRepos.every(function (r) { return r && String(r.seat_role || "").toLowerCase() === "overseer" && r.backend_authorized !== true; });
        if (allObserver) return { key: "observer", label: "Observer" };
      }
      return { key: "free", label: "Free" };
    }

    function renderAccountAvatarDock() {
      var dock = byId("dm-account-dock");
      if (!dock) return;
      var signedIn = Boolean(
        !skewBlocked &&
        flowOk &&
        profile &&
        session &&
        currentUser &&
        flow.validateSessionRecord(session, profile.projectOrigin, nowSec())
      );
      dock.hidden = !signedIn;
      if (doc && doc.body && doc.body.classList) {
        doc.body.classList.toggle("dm-has-account-dock", signedIn);
      }
      if (!signedIn) {
        hidePopoverIfOpen(byId("dm-account-popover"));
        return;
      }
      var handle = extractGitHubHandle(currentUser);
      var handleEl = byId("dm-account-handle");
      if (handleEl) handleEl.textContent = handle;
      var avatarImg = byId("dm-account-avatar-img");
      var avatarFallback = byId("dm-account-avatar-fallback");
      var popAvatarImg = byId("dm-account-pop-avatar-img");
      var popAvatarFallback = byId("dm-account-pop-avatar-fallback");
      var prefAvatarImg = byId("admin-pref-avatar-img");
      var prefAvatarFallback = byId("admin-pref-avatar-fallback");
      var rawAvatar = (currentUser && currentUser.user_metadata && typeof currentUser.user_metadata.avatar_url === "string")
        ? currentUser.user_metadata.avatar_url.trim()
        : "";
      var safeAvatar = /^https:\/\/avatars\.githubusercontent\.com\/[A-Za-z0-9._/?=&%-]+$/.test(rawAvatar) ? rawAvatar : "";
      var fallbackInitial = String(handle || "U").replace(/^@/, "").charAt(0).toUpperCase() || "U";
      function applyAvatarSlot(imgEl, fbEl) {
        if (!imgEl || !fbEl) return;
        if (safeAvatar) {
          imgEl.src = safeAvatar;
          imgEl.alt = handle;
          imgEl.hidden = false;
          fbEl.hidden = true;
        } else {
          imgEl.hidden = true;
          fbEl.hidden = false;
          fbEl.textContent = fallbackInitial;
        }
      }
      applyAvatarSlot(avatarImg, avatarFallback);
      applyAvatarSlot(popAvatarImg, popAvatarFallback);
      applyAvatarSlot(prefAvatarImg, prefAvatarFallback);
      var tier = resolveActiveAccessTier();
      var tierPill = byId("dm-account-tier-pill");
      if (tierPill) {
        tierPill.textContent = tier.label;
        if (typeof tierPill.setAttribute === "function") tierPill.setAttribute("data-access-tier", tier.key);
      }
      var prefTierPill = byId("admin-pref-tier-pill");
      if (prefTierPill) {
        prefTierPill.textContent = tier.label;
        if (typeof prefTierPill.setAttribute === "function") prefTierPill.setAttribute("data-access-tier", tier.key);
      }
      var seatsTierEl = byId("admin-seats-your-tier");
      if (seatsTierEl) seatsTierEl.textContent = tier.label;
      syncObserverRequestUi();
      var tierDot = byId("dm-account-tier-dot");
      if (tierDot && typeof tierDot.setAttribute === "function") {
        tierDot.setAttribute("data-access-tier", tier.key);
      }
    }

    function renderAccountBar() {
      renderAccountAvatarDock();
      var bar = byId("admin-account-bar");
      var heading = byId("admin-heading");
      var summary = byId("admin-account-summary");
      var switcherWrap = byId("admin-org-switcher-wrap");
      var orgSelect = byId("admin-org-select");
      if (!bar || !summary || !currentUser) return;
      summary.textContent = extractGitHubHandle(currentUser);
      var prefSummary = byId("admin-pref-account-summary");
      if (prefSummary) prefSummary.textContent = summary.textContent;
      var prefRole = byId("admin-pref-role-summary");
      if (prefRole) prefRole.textContent = contributorOnlyMode ? "Repository viewer" : "Organization administrator";
      if (heading) {
        heading.textContent = activeOrg
          ? orgDisplayName(activeOrg)
          : "Organizations";
      }
      if (orgSelect) {
        orgSelect.replaceChildren();
        for (var i = 0; i < adminOrgs.length; i++) {
          var orgItem = adminOrgs[i];
          var opt = doc.createElement("option");
          opt.value = orgItem.cloud_org_id;
          opt.textContent = orgDisplayName(orgItem);
          orgSelect.appendChild(opt);
        }
        if (activeOrg && adminOrgs.some(function (o) { return o.cloud_org_id === activeOrg.cloud_org_id; })) {
          orgSelect.value = activeOrg.cloud_org_id;
        }
      }
      if (switcherWrap) {
        switcherWrap.hidden = adminOrgs.length <= 1;
      }
      var drawerOrgWrap = byId("admin-drawer-org-switcher");
      var drawerOrgSelect = byId("admin-drawer-org-select");
      if (drawerOrgSelect) {
        drawerOrgSelect.replaceChildren();
        for (var di = 0; di < adminOrgs.length; di++) {
          var dOrg = adminOrgs[di];
          var dOpt = doc.createElement("option");
          dOpt.value = dOrg.cloud_org_id;
          dOpt.textContent = orgDisplayName(dOrg);
          drawerOrgSelect.appendChild(dOpt);
        }
        if (activeOrg && adminOrgs.some(function (o) { return o.cloud_org_id === activeOrg.cloud_org_id; })) {
          drawerOrgSelect.value = activeOrg.cloud_org_id;
        }
      }
      if (drawerOrgWrap) {
        drawerOrgWrap.hidden = adminOrgs.length <= 1;
      }
      var drawerConnectBtn = byId("admin-drawer-connect-org-btn");
      if (drawerConnectBtn) {
        drawerConnectBtn.hidden = Boolean(contributorOnlyMode && !browserWorkspaceEnabled());
        if (browserWorkspaceEnabled()) drawerConnectBtn.textContent = "Open GitHub repositories";
      }
      var browserOpen = byId("dm-open-onboarding-btn");
      if (browserOpen) {
        var browserOpenLabel = browserWorkspaceEnabled() ? "Open GitHub repositories" : "Connect repositories";
        browserOpen.textContent = browserOpenLabel;
        browserOpen.setAttribute("aria-label", browserOpenLabel);
      }
      var topbar = byId("admin-topbar");
      if (topbar) topbar.hidden = shouldHideLegacyTopbar();
      bar.hidden = false;
      syncHostMenuActions();
    }

    function showIdentityPanel(mode, pendingProvider) {
      hideAllProtectedPanels();
      renderAccountBar();
      transitionBootState("identity_stepup");
      var modal = byId("admin-identity-modal");
      var panel = byId("admin-identity-panel");
      var heading = byId("admin-identity-heading");
      var msg = byId("admin-identity-message");
      var linkActions = byId("admin-identity-link-actions");
      var qActions = byId("admin-identity-quarantine-actions");
      if (!panel) return;
      if (mode === "quarantine") {
        pendingStepupProvider = pendingProvider || null;
        heading.textContent = "Confirm your sign-in method";
        msg.textContent = "An additional sign-in method (" + (pendingStepupProvider || "provider") +
          ") requires confirmation or removal before organization settings open.";
        if (linkActions) linkActions.hidden = true;
        if (qActions) qActions.hidden = false;
      } else {
        pendingStepupProvider = null;
        heading.textContent = "Link your GitHub account";
        msg.textContent = "Connect a verified GitHub account to administer your Darkmatter organization.";
        if (linkActions) linkActions.hidden = false;
        if (qActions) qActions.hidden = true;
      }
      if (modal) modal.hidden = false;
      panel.hidden = false;
    }

    function showDeniedPanel(kicker, heading, message, detail, allowSwitchToAdminOrg, options) {
      var opts = options || {};
      renderGeneration++;
      activeOrg = null;
      hideAllProtectedPanels();
      if (currentUser) renderAccountBar();
      if (opts.recoverable === true) {
        transitionBootState("recoverable_unavailable");
      } else if (lifecycle.bootState !== "denied_revoked") {
        transitionBootState("denied_revoked");
      }
      var panel = byId("admin-denied-panel");
      if (!panel) return;
      byId("admin-denied-kicker").textContent = kicker;
      byId("admin-denied-heading").textContent = heading;
      byId("admin-denied-message").textContent = message;
      byId("admin-denied-detail").textContent = detail || "";
      var switchBtn = byId("admin-open-authorized-org-btn");
      if (switchBtn) {
        switchBtn.hidden = !(allowSwitchToAdminOrg && adminOrgs.length > 0);
      }
      var retryBtn = byId("admin-denied-retry-btn");
      if (retryBtn) {
        retryBtn.hidden = opts.recoverable !== true;
      }
      panel.hidden = false;
    }

    function syncUrlForOrg(orgObj) {
      if (!winHistory || typeof winHistory.replaceState !== "function") return;
      var slug = orgObj ? (orgObj.scm_owner_slug || orgObj.cloud_org_id) : null;
      if (hasUnifiedDarkmatterStage()) {
        var canonicalDm = typeof flow.buildCanonicalDarkmatterPath === "function"
          ? flow.buildCanonicalDarkmatterPath(slug)
          : (slug ? "/darkmatter/?org=" + encodeURIComponent(slug) : "/darkmatter/");
        winHistory.replaceState(null, "", canonicalDm);
        return;
      }
      var curPath = (winLocation && typeof winLocation.pathname === "string") ? winLocation.pathname : "/admin/";
      var basePrefix = curPath.indexOf("/darkmatter") === 0
        ? "/darkmatter/"
        : (curPath.indexOf("/cloud/admin") === 0 ? "/cloud/admin/" : "/admin/");
      var nextPath = flow.buildAdminBrowserPath(
        routeMode === "path" && slug ? basePrefix + slug : basePrefix,
        slug
      );
      winHistory.replaceState(null, "", nextPath);
    }

    function formatCents(cents) {
      return "$" + (Number(cents || 0) / 100).toFixed(2);
    }

    function resolveProjectLabel(projectId) {
      var target = typeof projectId === "string" ? projectId.trim() : "";
      if (!target) return "";
      var lower = target.toLowerCase();
      for (var i = 0; i < orgProjects.length; i++) {
        var proj = orgProjects[i];
        if (!proj) continue;
        if ((typeof proj.project_id === "string" && proj.project_id.toLowerCase() === lower) ||
            (typeof proj.name === "string" && proj.name.toLowerCase() === lower)) {
          return (typeof proj.name === "string" && proj.name.trim()) ? proj.name.trim() : target;
        }
      }
      return target;
    }

    function formatMetricValue(val, unit) {
      if (val === null || val === undefined) return "Included limit";
      if (unit === "bytes") {
        if (val >= 1099511627776) return (val / 1099511627776).toFixed(2) + " TiB";
        if (val >= 1073741824) return (val / 1073741824).toFixed(2) + " GiB";
        if (val >= 1048576) return (val / 1048576).toFixed(2) + " MiB";
        if (val >= 1024) return (val / 1024).toFixed(2) + " KiB";
        return val + " B";
      }
      var numStr = Number.isFinite(Number(val)) ? Number(val).toLocaleString("en-US") : String(val);
      if (unit === "requests_per_minute") return numStr + " req/min";
      if (unit === "concurrent_requests") return numStr + " concurrent";
      if (unit === "operations") return numStr + " ops";
      return numStr + (unit ? " " + unit : "");
    }

    function formatDeviceDate(value) {
      if (typeof value !== "string" || value.length > 64 || !Number.isFinite(Date.parse(value))) {
        throw new Error("invalid_response");
      }
      return new Date(value).toISOString().slice(0, 10);
    }

    function formatProviderName(provider) {
      var raw = typeof provider === "string" ? provider.trim().toLowerCase() : "";
      if (!raw || raw === "github") return "GitHub";
      if (raw === "gitlab") return "GitLab";
      if (raw === "bitbucket") return "Bitbucket";
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }

    function renderOverviewSection() {
      if (!activeOrg) return;
      var slugEl = byId("admin-active-org-slug");
      var provEl = byId("admin-active-org-provider");
      var orthoEl = byId("admin-orthogonality-summary");
      if (slugEl) slugEl.textContent = orgDisplayName(activeOrg);
      if (provEl) provEl.textContent = formatProviderName(activeOrg.scm_provider);

      var assignedCount = 0;
      for (var i = 0; i < orgProjects.length; i++) {
        var st = projectStates.get(orgProjects[i].project_id);
        if (st && (st.repo_assigned === true || st.backend_authorized === true)) assignedCount++;
      }
      if (orthoEl) {
        orthoEl.textContent = assignedCount === 0
          ? "Organization administrator (no contributor repo seats held)"
          : "Organization administrator · " + assignedCount + " of " + orgProjects.length + " repositories accessible";
      }

      var reposValEl = byId("overview-repos-value");
      var reposMetaEl = byId("overview-repos-meta");
      var purchasedRepoSlots = billingStateSnapshot && Number.isSafeInteger(billingStateSnapshot.purchased_repository_slots)
        ? billingStateSnapshot.purchased_repository_slots
        : orgProjects.length;
      var activatedRepos = billingStateSnapshot && Number.isSafeInteger(billingStateSnapshot.activated_repositories)
        ? billingStateSnapshot.activated_repositories
        : lastCapacities.length;
      var availRepoSlots = billingStateSnapshot && Number.isSafeInteger(billingStateSnapshot.available_repository_slots)
        ? billingStateSnapshot.available_repository_slots
        : 0;
      if (reposValEl) reposValEl.textContent = String(billingStateSnapshot ? purchasedRepoSlots : orgProjects.length);
      if (reposMetaEl) {
        reposMetaEl.textContent = billingStateSnapshot
          ? (activatedRepos + " activated · " + availRepoSlots + " reserved slots")
          : (orgProjects.length === 1 ? "1 repository enrolled" : orgProjects.length + " repositories enrolled");
      }

      var subValEl = byId("overview-sub-status");
      var subMetaEl = byId("overview-sub-meta");
      var seatsValEl = byId("overview-seats-value");
      var seatsMetaEl = byId("overview-seats-meta");
      if (billingStateSnapshot) {
        var b = billingStateSnapshot;
        var totalCap = Number.isSafeInteger(b.purchased_contributor_capacity) ? b.purchased_contributor_capacity : Number(b.quantity || 0);
        var totalAssigned = Number.isSafeInteger(b.assigned_contributor_capacity)
          ? b.assigned_contributor_capacity
          : lastCapacities.reduce(function (acc, c) { return acc + Number(c.assigned || 0); }, 0);
        var availSeats = Number.isSafeInteger(b.available_contributor_capacity)
          ? b.available_contributor_capacity
          : Math.max(0, totalCap - totalAssigned);
        totalCap += Number(b.overseer_quantity || 0);
        totalAssigned += Number(b.assigned_overseer_capacity || 0);
        availSeats += Number(b.available_overseer_capacity || 0);
        if (subValEl) {
          subValEl.textContent = b.risk_hold
            ? "Action needed"
            : (b.paid_until && Date.parse(b.paid_until) <= nowSec() * 1000 ? "Expired" : (totalCap > 0 ? "Active" : "No plan"));
        }
        if (subMetaEl) {
          var cadLabel = b.cadence === "year" ? "Annual plan" : (b.cadence === "month" ? "Monthly plan" : "Activate from Signup");
          var until = typeof b.paid_until === "string" && Number.isFinite(Date.parse(b.paid_until))
            ? " · through " + new Date(b.paid_until).toISOString().slice(0, 10)
            : "";
          subMetaEl.textContent = b.risk_hold ? "Billing hold active. Open Billing to resolve." : (cadLabel + until);
        }
        if (seatsValEl) seatsValEl.textContent = totalCap > 0 ? (totalAssigned + " / " + totalCap) : "0";
        if (seatsMetaEl) seatsMetaEl.textContent = totalCap > 0 ? (availSeats + " unassigned seats available") : "Purchase seats to enable repo access";
      } else if (!billingSectionLoaded) {
        if (subValEl) subValEl.textContent = "Loading…";
        if (subMetaEl) subMetaEl.textContent = "Checking subscription status…";
        if (seatsValEl) seatsValEl.textContent = "-";
      } else {
        if (subValEl) subValEl.textContent = billingReady ? "No plan" : "Unavailable";
        if (subMetaEl) subMetaEl.textContent = billingReady ? "No active subscription" : "Billing disabled on this environment";
        if (seatsValEl) seatsValEl.textContent = "0";
      }

      var usageValEl = byId("overview-usage-value");
      var usageMetaEl = byId("overview-usage-meta");
      var overviewAlerts = byId("admin-overview-alerts");
      var alertsEmpty = byId("overview-alerts-empty");
      var alerts = limitsSnapshot && Array.isArray(limitsSnapshot.alerts) ? limitsSnapshot.alerts : [];
      var activeAlerts = alerts.filter(function (a) { return a && (a.state === "pending" || a.state === "dispatched"); });
      var obs = usageObservation && (!activeOrg || !obsMatchesActiveOrg(usageObservation, activeOrg))
        ? createLoadingUsageObservation({
            cloudOrgId: activeOrg.cloud_org_id,
            sessionEpoch: sessionEpoch,
            generation: renderGeneration
          })
        : (usageObservation || createLoadingUsageObservation(null));

      function applyKpiTone(el, tone) {
        if (!el || !el.classList || typeof el.classList.remove !== "function") return;
        el.classList.remove("is-healthy", "is-warning", "is-danger", "is-muted");
        if (tone) el.classList.add(tone);
      }

      if (obs.state === "measured_healthy") {
        if (usageValEl) usageValEl.textContent = "Healthy";
        applyKpiTone(usageValEl, "is-healthy");
        if (usageMetaEl) {
          usageMetaEl.textContent = obs.reconciledAt
            ? ("All " + obs.measuredCount + " measured metrics within included limits · Reconciled " + formatMeasurementAge(obs.measurementAgeSeconds))
            : ("All " + obs.measuredCount + " measured metrics within included limits");
        }
      } else if (obs.state === "incomplete") {
        if (usageValEl) usageValEl.textContent = "Incomplete";
        applyKpiTone(usageValEl, "is-warning");
        if (usageMetaEl) {
          usageMetaEl.textContent = "Usage accounting has not yet reconciled all funded repositories. Refresh in Usage.";
        }
      } else if (obs.state === "action_needed") {
        if (activeAlerts.length > 0) {
          if (usageValEl) usageValEl.textContent = activeAlerts.length + " alert" + (activeAlerts.length > 1 ? "s" : "");
          if (usageMetaEl) usageMetaEl.textContent = "Thresholds triggered in Usage";
        } else {
          if (usageValEl) usageValEl.textContent = obs.breachedCount + " limit reached";
          if (usageMetaEl) usageMetaEl.textContent = "Threshold exceeded (alert dismissed). Check Usage.";
        }
        applyKpiTone(usageValEl, "is-warning");
      } else if (obs.state === "stale") {
        if (usageValEl) usageValEl.textContent = "Stale";
        applyKpiTone(usageValEl, "is-warning");
        if (usageMetaEl) usageMetaEl.textContent = "Usage snapshot out of date. Refresh in Usage.";
      } else if (obs.state === "unavailable") {
        if (usageValEl) usageValEl.textContent = "Unavailable";
        applyKpiTone(usageValEl, obs.reason === "empty_metrics" ? "is-muted" : "is-danger");
        if (usageMetaEl) {
          if (obs.reason === "empty_metrics") usageMetaEl.textContent = "No measured usage metrics reported yet";
          else if (obs.reason === "invalid_payload") usageMetaEl.textContent = "Usage payload invalid. Refresh in Usage.";
          else if (obs.reason === "organization_unavailable") usageMetaEl.textContent = "Usage is temporarily unavailable for this organization.";
          else usageMetaEl.textContent = "Usage telemetry unavailable. Check Usage.";
        }
      } else {
        if (usageValEl) usageValEl.textContent = "Checking…";
        applyKpiTone(usageValEl, "is-muted");
        if (usageMetaEl) usageMetaEl.textContent = "Verifying included capacity metrics";
      }

      renderOverviewGuidanceBanner();

      if (overviewAlerts && alertsEmpty) {
        overviewAlerts.replaceChildren();
        var items = [];
        if (billingStateSnapshot && billingStateSnapshot.risk_hold) {
          items.push("Billing payment issue. Resolve in the Billing portal.");
        }
        if (pendingBillingOrder && pendingBillingOrder.order_id) {
          items.push("Pending subscription update (" + (pendingBillingOrder.status || "in progress") + ").");
        }
        if (obs.state === "unavailable" && obs.reason !== "empty_metrics") {
          items.push("Usage telemetry unavailable: metrics could not be verified. Open Usage to retry.");
        } else if (obs.state === "stale") {
          items.push("Usage observation is stale. Refresh metrics in Usage before relying on capacity status.");
        } else if (obs.state === "action_needed" && activeAlerts.length === 0 && obs.breachedCount > 0) {
          items.push("Usage threshold exceeded on " + obs.breachedCount + " metric" + (obs.breachedCount === 1 ? "" : "s") + " (alert dismissed).");
        }
        for (var j = 0; j < activeAlerts.length; j++) {
          items.push(String(activeAlerts[j].level || "Alert").toUpperCase() + ": " + activeAlerts[j].key + " near limit.");
        }
        var showAllClear = items.length === 0 && obs.state === "measured_healthy";
        if (items.length > 0) {
          alertsEmpty.hidden = true;
        } else if (showAllClear) {
          alertsEmpty.hidden = false;
          alertsEmpty.textContent = "All clear. No active alerts.";
          if (alertsEmpty.classList) alertsEmpty.classList.add("admin-all-clear");
        } else if (obs.state === "loading") {
          alertsEmpty.hidden = false;
          alertsEmpty.textContent = "Checking usage metrics and alerts…";
          if (alertsEmpty.classList) alertsEmpty.classList.remove("admin-all-clear");
        } else {
          alertsEmpty.hidden = false;
          alertsEmpty.textContent = "No active billing alerts; usage metrics have not reported yet.";
          if (alertsEmpty.classList) alertsEmpty.classList.remove("admin-all-clear");
        }
        for (var k = 0; k < items.length; k++) {
          var li = doc.createElement("li");
          li.textContent = items[k];
          overviewAlerts.appendChild(li);
        }
      }
    }

    function obsMatchesActiveOrg(obs, orgObj) {
      return Boolean(obs && orgObj && (!obs.orgId || obs.orgId === orgObj.cloud_org_id));
    }

    function renderOverviewGuidanceBanner() {
      var banner = byId("overview-empty-guidance");
      var titleEl = byId("overview-empty-guidance-title");
      var noteEl = byId("overview-empty-guidance-note");
      var linkEl = byId("overview-empty-guidance-link");
      if (!banner || !titleEl || !noteEl) return;
      if (!activeOrg || !billingSectionLoaded) {
        banner.hidden = true;
        return;
      }
      var b = billingStateSnapshot;
      var totalCap = b && Number.isSafeInteger(b.purchased_contributor_capacity)
        ? b.purchased_contributor_capacity
        : (b ? Number(b.quantity || 0) : 0);
      var totalAssigned = b && Number.isSafeInteger(b.assigned_contributor_capacity)
        ? b.assigned_contributor_capacity
        : lastCapacities.reduce(function (acc, c) { return acc + Number(c.assigned || 0); }, 0);
      var availSeats = b && Number.isSafeInteger(b.available_contributor_capacity)
        ? b.available_contributor_capacity
        : Math.max(0, totalCap - totalAssigned);
      var availRepoSlots = b && Number.isSafeInteger(b.available_repository_slots) ? b.available_repository_slots : 0;
      var adminAssignedCount = 0;
      for (var i = 0; i < orgProjects.length; i++) {
        var st = projectStates.get(orgProjects[i].project_id);
        if (st && (st.repo_assigned === true || st.backend_authorized === true)) adminAssignedCount++;
      }

      banner.classList.remove("is-warning");
      if (!b || totalCap === 0) {
        titleEl.textContent = "Organization ready for setup";
        noteEl.textContent = orgProjects.length === 0
          ? "Enroll a repository in Repositories or add seats when your team is ready."
          : "Repositories are enrolled with 0 purchased seats. Add contributor capacity from Signup when ready.";
        if (linkEl) {
          var buildBuyLink = typeof flow.buildPurchaseHandoffUrl === "function" ? flow.buildPurchaseHandoffUrl : flow.buildSignupHandoffUrl;
          linkEl.href = buildBuyLink({
            origin: siteOrigin(),
            repo: orgProjects[0] ? (orgProjects[0].name || orgProjects[0].project_id) : "",
            source: "admin"
          });
          linkEl.hidden = false;
        }
        banner.hidden = false;
        return;
      }
      if (availRepoSlots > 0) {
        titleEl.textContent = availRepoSlots + " reserved repository " + (availRepoSlots === 1 ? "slot" : "slots") + " available";
        noteEl.textContent = "Bind a reserved slot to an enrolled repository in Repositories without creating a second subscription.";
        if (linkEl) linkEl.hidden = true;
        banner.hidden = false;
        return;
      }
      if (totalCap > 0 && availSeats === 0) {
        banner.classList.add("is-warning");
        titleEl.textContent = "Purchased seat capacity full (" + totalAssigned + " / " + totalCap + ")";
        noteEl.textContent = "Revoke an unused assignment in Repositories or add capacity if another collaborator needs access.";
        if (linkEl) {
          var buildMoreLink = typeof flow.buildPurchaseHandoffUrl === "function" ? flow.buildPurchaseHandoffUrl : flow.buildSignupHandoffUrl;
          linkEl.href = buildMoreLink({
            origin: siteOrigin(),
            repo: orgProjects[0] ? (orgProjects[0].name || orgProjects[0].project_id) : "",
            source: "admin"
          });
          linkEl.hidden = false;
        }
        banner.hidden = false;
        return;
      }
      if (adminAssignedCount === 0 && availSeats > 0) {
        titleEl.textContent = "Zero-seat administrator view";
        noteEl.textContent = "You manage billing, policies, and " + availSeats + " available seat" + (availSeats === 1 ? "" : "s") + " without holding repository data access.";
        if (linkEl) linkEl.hidden = true;
        banner.hidden = false;
        return;
      }
      banner.hidden = true;
    }

    function renderRepositoryDetailPane() {
      var detailEmpty = byId("admin-repo-detail-empty");
      var detailBody = byId("admin-repo-detail-body");
      var countPill = byId("admin-repo-count-pill");
      var sidebarList = byId("admin-repo-sidebar-list");
      var enrolledMetaList = billingStateSnapshot && Array.isArray(billingStateSnapshot.enrolled_repositories)
        ? billingStateSnapshot.enrolled_repositories
        : [];

      var searchWrap = byId("admin-repo-search-wrap");
      var filterInput = byId("admin-repo-filter-input");
      if (searchWrap) searchWrap.hidden = orgProjects.length <= 6;
      if (filterInput && !filterInput._boundRepoFilter) {
        filterInput._boundRepoFilter = true;
        filterInput.oninput = function () {
          repoSidebarFilterQuery = String(filterInput.value || "").trim().toLowerCase();
          renderRepositoryDetailPane();
        };
      }
      var filteredProjects = repoSidebarFilterQuery
        ? orgProjects.filter(function (p) {
            var hay = String((p.name || "") + " " + (p.github_slug || "") + " " + (p.project_id || "")).toLowerCase();
            return hay.indexOf(repoSidebarFilterQuery) !== -1;
          })
        : orgProjects;

      if (countPill) {
        countPill.textContent = repoSidebarFilterQuery
          ? (filteredProjects.length + " / " + orgProjects.length)
          : String(orgProjects.length);
      }
      if (!selectedRepoProjectId || !orgProjects.some(function (p) { return p.project_id === selectedRepoProjectId; })) {
        selectedRepoProjectId = orgProjects.length > 0 ? orgProjects[0].project_id : null;
      }

      if (sidebarList && typeof sidebarList.replaceChildren === "function") {
        sidebarList.replaceChildren();
        var visibleProjects = filteredProjects.slice(0, 120);
        for (var idx = 0; idx < visibleProjects.length; idx++) {
          (function (projItem) {
            var capItem = lastCapacities.find(function (c) { return c.project_id === projItem.project_id; });
            var stItem = projectStates.get(projItem.project_id) || {};
            var capNum = Number(capItem && capItem.capacity || 0);
            var assignedNum = Number(capItem && capItem.assigned || 0);
            capNum += Number(capItem && capItem.overseer_capacity || 0);
            assignedNum += Number(capItem && capItem.overseer_assigned || 0);
            var itemActive = capNum >= 1 || stItem.backend_authorized === true || stItem.darkmatter_authorized === true;
            var isSelected = projItem.project_id === selectedRepoProjectId;

            var li = doc.createElement("li");
            var btn = doc.createElement("button");
            btn.type = "button";
            btn.className = "repo-sidebar-btn" + (isSelected ? " is-selected" : "");
            btn.setAttribute("role", "option");
            btn.setAttribute("aria-selected", isSelected ? "true" : "false");
            btn.onclick = function () {
              selectRepository(projItem.project_id, true);
            };

            var mainSpan = doc.createElement("span");
            mainSpan.className = "repo-sidebar-main";
            var dot = doc.createElement("span");
            dot.className = "repo-status-dot " + (itemActive ? "is-active" : "is-pending");
            dot.setAttribute("aria-hidden", "true");
            var nameSpan = doc.createElement("span");
            nameSpan.className = "repo-sidebar-name ds-mono";
            nameSpan.textContent = projItem.name || projItem.project_id;
            mainSpan.appendChild(dot);
            mainSpan.appendChild(nameSpan);

            var seatBadge = doc.createElement("span");
            seatBadge.className = "repo-sidebar-seats ds-tabular";
            seatBadge.textContent = contributorOnlyMode
              ? (stItem.backend_authorized === true ? formatSeatRoleLabel("contributor") : (itemActive ? formatSeatRoleLabel("overseer") : "Pending"))
              : (capNum >= 1 ? (assignedNum + " / " + capNum) : "No seats");

            btn.appendChild(mainSpan);
            btn.appendChild(seatBadge);
            li.appendChild(btn);
            sidebarList.appendChild(li);
          })(visibleProjects[idx]);
        }
        if (filteredProjects.length > visibleProjects.length) {
          var moreLi = doc.createElement("li");
          moreLi.className = "repo-sidebar-overflow";
          moreLi.textContent = "Showing " + visibleProjects.length + " of " + filteredProjects.length + ". Type above to narrow.";
          sidebarList.appendChild(moreLi);
        } else if (repoSidebarFilterQuery && visibleProjects.length === 0) {
          var noneLi = doc.createElement("li");
          noneLi.className = "repo-sidebar-overflow";
          noneLi.textContent = "No repositories match \"" + repoSidebarFilterQuery + "\".";
          sidebarList.appendChild(noneLi);
        }
      }

      if (!detailBody || !detailEmpty) return;
      var selectedProj = orgProjects.find(function (p) { return p.project_id === selectedRepoProjectId; }) || null;
      if (!selectedProj) {
        detailEmpty.hidden = false;
        detailBody.hidden = true;
        return;
      }
      detailEmpty.hidden = true;
      detailBody.hidden = false;

      var st = projectStates.get(selectedProj.project_id) || {};
      var capEntry = lastCapacities.find(function (c) { return c.project_id === selectedProj.project_id; });
      var enrolledEntry = enrolledMetaList.find(function (e) { return e.project_id === selectedProj.project_id; });
      var capacity = Number(capEntry && capEntry.capacity || 0);
      var assigned = Number(capEntry && capEntry.assigned || 0);
      var overseerCap = Number(capEntry && capEntry.overseer_capacity || 0);
      var overseerAssigned = Number(capEntry && capEntry.overseer_assigned || 0);
      var granted = st.backend_authorized === true;
      var isOverseerViewer = !granted && st.darkmatter_authorized === true;
      var isActive = capacity >= 1 || (contributorOnlyMode && granted);
      var mode = (capEntry && capEntry.assignment_mode) || (enrolledEntry && enrolledEntry.assignment_mode) || st.assignment_mode || "manual_admin_only";

      var titleEl = byId("admin-repo-detail-title");
      if (titleEl) titleEl.textContent = selectedProj.name || selectedProj.project_id;

      var statusBadge = byId("admin-repo-detail-status");
      if (statusBadge) {
        statusBadge.className = "ds-badge " + ((isActive || isOverseerViewer || overseerCap >= 1) ? "ds-badge-success" : "ds-badge-warning");
        statusBadge.textContent = isOverseerViewer ? "Observer · Read-only" : (isActive ? "Active" : (overseerCap >= 1 ? "Observer only" : "No seats"));
      }

      var seatsEl = byId("admin-repo-detail-seats");
      if (seatsEl) {
        if (contributorOnlyMode) {
          seatsEl.textContent = granted ? "Contributor seat active" : (isOverseerViewer ? "Observer seat active" : "Seat pending");
        } else if (billingReady && capEntry) {
          var unusedSeats = Math.max(0, capacity - assigned);
          seatsEl.textContent = overseerCap > 0
            ? (assigned + " / " + capacity + " Contributor · " + overseerAssigned + " / " + overseerCap + " Observer")
            : (unusedSeats > 0
              ? (assigned + " / " + capacity + " seats (" + unusedSeats + " unused)")
              : (assigned + " / " + capacity + " seats"));
        } else {
          seatsEl.textContent = billingReady ? "0 / 0 seats" : "No plan";
        }
      }

      var accessEl = byId("admin-repo-detail-your-access");
      if (accessEl) {
        if (granted) {
          accessEl.className = "access-pill is-granted";
          accessEl.textContent = "Contributor access";
        } else if (isOverseerViewer) {
          accessEl.className = "access-pill is-overseer";
          accessEl.textContent = "Observer access";
        } else {
          accessEl.className = "access-pill is-admin-only";
          accessEl.textContent = "Admin only (no seat)";
        }
      }

      renderRepositoryTelemetryAndFirstSync(selectedProj, st, capEntry);

      var capacityStrip = byId("admin-repo-detail-capacity");
      if (capacityStrip) {
        if (capacity >= 1) {
          capacityStrip.textContent = "Included shared capacity (" + capacity + (capacity === 1 ? " seat" : " seats") + "): " +
            (capacity * 400).toLocaleString("en-US") + " MiB storage · " +
            (capacity * 4).toLocaleString("en-US") + " GiB transfer · " +
            (capacity * 400000).toLocaleString("en-US") + " writes · " +
            (capacity * 800).toLocaleString("en-US") + " MiB write volume";
        } else {
          capacityStrip.textContent = "Included per contributor seat: 400 MiB storage · 4 GiB transfer · 400,000 writes · 800 MiB write volume";
        }
      }

      var initCard = byId("admin-repo-init-card");
      if (initCard) initCard.hidden = !isActive || !granted;

      var needsCapCard = byId("admin-repo-needs-capacity-card");
      if (needsCapCard) needsCapCard.hidden = isActive || contributorOnlyMode;

      var addUserBtn = byId("admin-open-add-user-btn");
      if (addUserBtn) addUserBtn.hidden = contributorOnlyMode;
      var addOverseerBtn = byId("admin-open-add-overseer-btn");
      if (addOverseerBtn) addOverseerBtn.hidden = contributorOnlyMode;
      var sidebarFooter = byId("admin-repo-sidebar-footer");
      if (sidebarFooter) sidebarFooter.hidden = contributorOnlyMode;

      var contribSection = byId("admin-repo-contributors-section");
      if (contribSection) contribSection.hidden = contributorOnlyMode;
      var policySection = byId("admin-repo-policy-section");
      if (policySection) policySection.hidden = contributorOnlyMode;
      var dropSection = byId("admin-repo-drop-section");
      if (dropSection) dropSection.hidden = contributorOnlyMode;
      if (contributorOnlyMode) {
        var dropPanelHide = byId("admin-drop-repo-confirm-panel");
        if (dropPanelHide) dropPanelHide.hidden = true;
      }
      var enrollDisc = byId("admin-enroll-disclosure");
      if (enrollDisc) enrollDisc.hidden = contributorOnlyMode;
      var secondaryGroup = byId("admin-repos-secondary-group");
      if (secondaryGroup) secondaryGroup.hidden = contributorOnlyMode;

      var assignedList = byId("admin-repo-assigned-list");
      if (assignedList && typeof assignedList.replaceChildren === "function") {
        assignedList.replaceChildren();
        var roster = capEntry && Array.isArray(capEntry.assignments) ? capEntry.assignments : [];
        for (var rIdx = 0; rIdx < roster.length; rIdx++) {
          (function (assignment) {
            var li = doc.createElement("li");
            var matchedMem = orgMembersCache.find(function (m) { return m.account_id === assignment.account_id; });
            var whoLabel = resolveAccountDisplayLabel(assignment.account_id);
            var label = doc.createElement("span");
            label.className = "ds-mono";
            label.textContent = whoLabel;
            var isOverseerSeat = assignment.seat_role === "overseer";
            var pill = doc.createElement("span");
            pill.className = "access-pill " + (isOverseerSeat ? "is-overseer" : "is-granted");
            pill.textContent = formatSeatRoleLabel(isOverseerSeat ? "overseer" : "contributor", "seat");
            li.appendChild(label);
            li.appendChild(pill);
            if (!contributorOnlyMode && activeOrg) {
              var actionsWrap = doc.createElement("div");
              actionsWrap.className = "list-item-actions";
              var hasPooledConversion = Boolean(
                billingStateSnapshot && (
                  billingStateSnapshot.operator_seat_conversion_available === true ||
                  billingStateSnapshot.pooled_seat_conversion_available === true
                )
              );
              var hasMonthlyUpgrade = Boolean(billingStateSnapshot && billingStateSnapshot.monthly_seat_upgrade_available === true);
              var activeCadence = billingStateSnapshot ? resolveActiveBillingCadence(billingStateSnapshot) : null;
              if (isOverseerSeat && (hasPooledConversion || hasMonthlyUpgrade)) {
                var upgradeBtn = doc.createElement("button");
                upgradeBtn.type = "button";
                upgradeBtn.className = "admin-btn-sm ds-btn-primary";
                var upgMode = hasPooledConversion ? "pooled" : "paid";
                upgradeBtn.textContent = hasPooledConversion ? "Reassign Contributor seat ($0)" : "Upgrade to Contributor";
                upgradeBtn.setAttribute("data-upgrade-account-id", assignment.account_id);
                upgradeBtn.setAttribute("data-upgrade-mode", upgMode);
                upgradeBtn.setAttribute("aria-label", hasPooledConversion
                  ? ("Reassign unused Contributor seat to " + whoLabel + " on " + (selectedProj.name || selectedProj.project_id) + " at $0 charge")
                  : ("Upgrade " + whoLabel + " to Contributor on " + (selectedProj.name || selectedProj.project_id) + " (chargeable monthly upgrade)"));
                upgradeBtn.onclick = withOrgLock(async function (ctx) {
                  await upgradeOverseerSeat(ctx, selectedProj.project_id, assignment.account_id, whoLabel, { expectedMode: upgMode });
                });
                actionsWrap.appendChild(upgradeBtn);
              } else if (isOverseerSeat && (activeCadence === "year" || activeCadence === "24_month")) {
                var cadenceInfoBtn = doc.createElement("button");
                cadenceInfoBtn.type = "button";
                cadenceInfoBtn.className = "admin-btn-sm ds-btn-ghost";
                cadenceInfoBtn.textContent = "Upgrade options";
                cadenceInfoBtn.setAttribute("data-upgrade-unavailable-account-id", assignment.account_id);
                cadenceInfoBtn.onclick = withOrgLock(async function (ctx) {
                  await upgradeOverseerSeat(ctx, selectedProj.project_id, assignment.account_id, whoLabel, { expectedMode: "unsupported" });
                });
                actionsWrap.appendChild(cadenceInfoBtn);
              }
              var revokeBtn = doc.createElement("button");
              revokeBtn.type = "button";
              revokeBtn.className = "admin-btn-sm admin-btn-danger";
              revokeBtn.textContent = "Remove user";
              revokeBtn.onclick = withOrgLock(async function (ctx) {
                var ok = await requestConfirm(
                  "Remove user from repository",
                  "Remove " + formatSeatRoleLabel(isOverseerSeat ? "overseer" : "contributor") + " access for " + whoLabel + " on " + (selectedProj.name || selectedProj.project_id) + "? Active-month billing continues through the end of your current period with no mid-cycle refund."
                );
                if (!ok) return;
                await edgePost("billing-manage", {
                  action: "revoke",
                  organization_id: ctx.orgId,
                  project_id: selectedProj.project_id,
                  account_id: assignment.account_id
                }, orgReqOpts(ctx));
                if (!isActiveContext(ctx)) return;
                invalidateOrgBillingState(ctx.orgId, "revoke");
                await loadBillingSection(ctx);
                await loadOrganizationProjects(ctx);
              });
              actionsWrap.appendChild(revokeBtn);
              if (matchedMem && matchedMem.role !== "owner" && matchedMem.slot !== 1) {
                var dropUserBtn = doc.createElement("button");
                dropUserBtn.type = "button";
                dropUserBtn.className = "admin-btn-sm admin-btn-danger";
                dropUserBtn.textContent = "Drop user";
                dropUserBtn.onclick = withOrgLock(async function (ctx) {
                  var ok = await requestConfirm(
                    "Drop user from organization",
                    "Dropping " + whoLabel + " immediately revokes Darkmatter access across the organization. Active-month billing continues through the end of your current period with no mid-cycle refund."
                  );
                  if (!ok) return;
                  await edgePost("billing-manage", {
                    action: "drop_user",
                    organization_id: ctx.orgId,
                    account_id: assignment.account_id
                  }, orgReqOpts(ctx));
                  if (!isActiveContext(ctx)) return;
                  invalidateOrgBillingState(ctx.orgId, "drop_user");
                  await loadBillingSection(ctx);
                  await loadOrganizationProjects(ctx);
                  await loadMembers(ctx);
                });
                actionsWrap.appendChild(dropUserBtn);
              }
              li.appendChild(actionsWrap);
            }
            assignedList.appendChild(li);
          })(roster[rIdx]);
        }
      }

      var contributorSelect = byId("admin-contributor-project");
      if (contributorSelect && contributorSelect.value !== selectedProj.project_id) {
        contributorSelect.value = selectedProj.project_id;
      }
      var policyProjSelect = byId("admin-policy-project-select");
      if (policyProjSelect && policyProjSelect.value !== selectedProj.project_id) {
        policyProjSelect.value = selectedProj.project_id;
      }
      var policyModeSelect = byId("admin-policy-mode-select");
      if (policyModeSelect) {
        policyModeSelect.value = mode;
      }
      var assignSelect = byId("admin-assign-project-select");
      if (assignSelect && assignSelect.value !== selectedProj.project_id) {
        assignSelect.value = selectedProj.project_id;
      }
      var bindProjSelect = byId("admin-bind-project-select");
      if (bindProjSelect && bindProjSelect.value !== selectedProj.project_id) {
        bindProjSelect.value = selectedProj.project_id;
      }
    }

    function selectRepository(projectId, triggerReload) {
      if (!projectId) return;
      selectedRepoProjectId = projectId;
      var dropPanel = byId("admin-drop-repo-confirm-panel");
      if (dropPanel) dropPanel.hidden = true;
      var dropStatus = byId("admin-drop-repo-status");
      if (dropStatus) dropStatus.textContent = "";
      renderRepositoryDetailPane();
      syncObserverRequestUi();
      renderAccountAvatarDock();
      if (activeTab === "darkmatter") {
        syncDarkmatterMount();
      }
      if (triggerReload && activeOrg && !contributorOnlyMode && currentUser && session) {
        var ctx = {
          sessionEpoch: sessionEpoch,
          generation: renderGeneration,
          signal: orgAbortController ? orgAbortController.signal : null,
          cloudOrgId: activeOrg.cloud_org_id,
          orgId: activeOrg.id,
          actor: currentUser.id,
          bearer: session.access_token
        };
        loadContributorApprovals(ctx).catch(function () {});
      }
    }

    function renderRepositoriesSection() {
      var tbody = byId("admin-repos-list");
      var emptyNote = byId("admin-repos-empty");
      var settingsSelect = byId("admin-settings-project-select");
      var settingsName = byId("admin-settings-project-name");
      var assignSelect = byId("admin-assign-project-select");
      var contributorSelect = byId("admin-contributor-project");
      var contributorProject = contributorSelect ? contributorSelect.value : "";
      var bindProjSelect = byId("admin-bind-project-select");
      var bindResSelect = byId("admin-bind-reservation-select");
      var policyProjSelect = byId("admin-policy-project-select");
      var availCountEl = byId("admin-avail-res-count");
      if (!tbody) return;

      tbody.replaceChildren();
      if (settingsSelect) settingsSelect.replaceChildren();
      if (assignSelect) assignSelect.replaceChildren();
      if (contributorSelect) contributorSelect.replaceChildren();
      if (bindProjSelect) bindProjSelect.replaceChildren();
      if (policyProjSelect) policyProjSelect.replaceChildren();
      if (emptyNote) emptyNote.hidden = orgProjects.length > 0;

      var reservations = billingStateSnapshot && Array.isArray(billingStateSnapshot.reservations) ? billingStateSnapshot.reservations : [];
      var availReservations = reservations.filter(function (r) { return r && r.status === "available"; });
      if (availCountEl) availCountEl.textContent = String(availReservations.length);
      if (bindResSelect) {
        bindResSelect.replaceChildren();
        if (availReservations.length === 0) {
          var emptyOpt = doc.createElement("option");
          emptyOpt.value = "";
          emptyOpt.textContent = "No available reservations";
          bindResSelect.appendChild(emptyOpt);
        } else {
          for (var rIdx = 0; rIdx < availReservations.length; rIdx++) {
            var rItem = availReservations[rIdx];
            var rOpt = doc.createElement("option");
            rOpt.value = rItem.reservation_id;
            rOpt.textContent = rItem.capacity + (rItem.capacity === 1 ? " seat slot" : " seats slot");
            bindResSelect.appendChild(rOpt);
          }
        }
      }

      var enrolledMetaList = billingStateSnapshot && Array.isArray(billingStateSnapshot.enrolled_repositories)
        ? billingStateSnapshot.enrolled_repositories
        : [];
      for (var i = 0; i < orgProjects.length; i++) {
        var proj = orgProjects[i];
        var st = projectStates.get(proj.project_id) || {};
        var capEntry = lastCapacities.find(function (c) { return c.project_id === proj.project_id; });
        var enrolledEntry = enrolledMetaList.find(function (e) { return e.project_id === proj.project_id; });
        var capLabel = billingReady && capEntry
          ? (String(capEntry.assigned || 0) + " / " + String(capEntry.capacity || 0) + " seats")
          : (billingReady ? "0 seats" : "No plan");
        var granted = st.backend_authorized === true;
        var mode = (capEntry && capEntry.assignment_mode) || (enrolledEntry && enrolledEntry.assignment_mode) || st.assignment_mode || "manual_admin_only";

        var tr = doc.createElement("tr");
        var tdName = doc.createElement("td");
        tdName.className = "ds-mono";
        tdName.textContent = proj.name || proj.project_id;
        var tdCap = doc.createElement("td");
        tdCap.className = "ds-tabular";
        tdCap.textContent = capLabel;
        var tdPolicy = doc.createElement("td");
        tdPolicy.textContent = mode === "approved_members_auto_claim" ? "Auto-claim (org members)" : "Manual admin approval";
        var tdContributors = doc.createElement("td");
        tdContributors.className = "ds-tabular";
        var roster = capEntry && Array.isArray(capEntry.assignments) ? capEntry.assignments : [];
        if (roster.length > 0) {
          var names = roster.map(function (a) {
            return resolveAccountDisplayLabel(a.account_id);
          });
          tdContributors.textContent = names.join(", ");
        } else {
          tdContributors.textContent = capEntry && capEntry.capacity > 0 ? "Unassigned (" + capEntry.capacity + " free)" : "None";
        }
        var tdAccess = doc.createElement("td");
        var pill = doc.createElement("span");
        var exploring = st.darkmatter_authorized === true;
        pill.className = "access-pill " + (granted ? "is-granted" : (exploring ? "is-overseer" : "is-admin-only"));
        pill.textContent = granted ? "Contributor access" : (exploring ? "Observer access" : "Admin only (no seat)");
        tdAccess.appendChild(pill);
        tr.appendChild(tdName);
        tr.appendChild(tdCap);
        tr.appendChild(tdPolicy);
        tr.appendChild(tdContributors);
        tr.appendChild(tdAccess);
        tbody.appendChild(tr);

        if (settingsSelect) {
          var sOpt = doc.createElement("option");
          sOpt.value = proj.project_id;
          sOpt.textContent = proj.name || proj.project_id;
          settingsSelect.appendChild(sOpt);
        }
        if (assignSelect) {
          var aOpt = doc.createElement("option");
          aOpt.value = proj.project_id;
          aOpt.textContent = proj.name || proj.project_id;
          assignSelect.appendChild(aOpt);
        }
        if (contributorSelect) {
          var contributorOption = doc.createElement("option");
          contributorOption.value = proj.project_id;
          contributorOption.textContent = proj.name || proj.project_id;
          contributorSelect.appendChild(contributorOption);
        }
        if (bindProjSelect) {
          var bpOpt = doc.createElement("option");
          bpOpt.value = proj.project_id;
          bpOpt.textContent = proj.name || proj.project_id;
          bindProjSelect.appendChild(bpOpt);
        }
        if (policyProjSelect) {
          var ppOpt = doc.createElement("option");
          ppOpt.value = proj.project_id;
          ppOpt.textContent = proj.name || proj.project_id;
          policyProjSelect.appendChild(ppOpt);
        }
      }
      if (contributorSelect && orgProjects.some(function (p) { return p.project_id === contributorProject; })) {
        contributorSelect.value = contributorProject;
      }
      if (settingsName) {
        var selectedProj = orgProjects.find(function (p) {
          return settingsSelect && p.project_id === settingsSelect.value;
        }) || orgProjects[0];
        settingsName.value = selectedProj ? (selectedProj.name || "") : "";
      }
      renderRepositoryDetailPane();
      renderOverviewSection();
    }

    function syncActionStates() {
      var isBusy = Boolean(activeOrg && pendingActions.has(activeOrg.cloud_org_id));
      var allowed = Boolean(activeOrg && profile && flow.validateSessionRecord(session, profile.projectOrigin, nowSec()));
      var hasRepos = orgProjects.length > 0;

      var alwaysAdminIds = [
        "admin-enroll-repo-btn", "admin-invite-btn", "admin-grant-admin-btn",
        "admin-invite-admin-btn", "admin-revoke-admin-btn", "admin-transfer-owner-btn",
        "admin-save-limit-btn", "admin-reset-limit-btn",
        "admin-set-recovery-contact-btn", "admin-clear-recovery-contact-btn"
      ];
      for (var i = 0; i < alwaysAdminIds.length; i++) {
        var el = byId(alwaysAdminIds[i]);
        if (el) el.disabled = !allowed || isBusy;
      }
      var overagePolicyVerified = Boolean(
        allowed &&
        !isBusy &&
        overagePolicyState.status === "verified" &&
        activeOrg &&
        overagePolicyState.orgId === activeOrg.cloud_org_id
      );
      setOverageControlsEnabled(overagePolicyVerified);

      ["admin-contributor-project", "admin-contributor-login", "admin-approve-contributor", "admin-more-contributors"].forEach(function (id) {
        var control = byId(id);
        if (control) control.disabled = !allowed || isBusy || !hasRepos;
      });

      var hasDestOrgs = adminOrgs.some(function (o) { return activeOrg && o.cloud_org_id !== activeOrg.cloud_org_id; });
      var exportBtn = byId("admin-export-template-btn");
      var previewBtn = byId("admin-preview-template-btn");
      var importBtn = byId("admin-import-template-btn");
      if (exportBtn) exportBtn.disabled = !allowed || isBusy || !hasRepos || !hasDestOrgs;
      if (previewBtn) previewBtn.disabled = !allowed || isBusy || !exportedTemplate;
      if (importBtn) importBtn.disabled = !allowed || isBusy || !exportedTemplate;

      var repoControlIds = [
        "admin-settings-project-select", "admin-settings-project-name", "admin-save-project-btn",
        "admin-drop-repo-btn", "admin-drop-repo-confirm-btn"
      ];
      for (var j = 0; j < repoControlIds.length; j++) {
        var rEl = byId(repoControlIds[j]);
        if (rEl) rEl.disabled = !allowed || isBusy || !hasRepos;
      }

      var portalUnavailable = Boolean(billingStateSnapshot && billingStateSnapshot.billing_portal_available === false);
      var portalBtnEl = byId("admin-billing-portal-btn");
      if (portalBtnEl) portalBtnEl.hidden = portalUnavailable;

      var billingIds = [
        "admin-assign-seat-btn", "admin-revoke-seat-btn", "admin-more-billing-members-btn",
        "admin-billing-portal-btn", "admin-cancel-order-btn", "admin-bind-reservation-btn",
        "admin-save-policy-btn", "admin-open-add-user-btn", "admin-open-add-overseer-btn", "admin-open-add-repo-btn",
        "admin-open-relinquish-seats-btn", "admin-billing-relinquish-seats-btn", "admin-repo-relinquish-seats-btn",
        "admin-empty-add-repo-btn", "admin-billing-add-repo-btn", "admin-repo-add-capacity-btn"
      ];
      for (var k = 0; k < billingIds.length; k++) {
        var bEl = byId(billingIds[k]);
        if (bEl) bEl.disabled = !allowed || isBusy || (billingIds[k] === "admin-billing-portal-btn" && (!billingReady || portalUnavailable));
      }
      var bindBtn = byId("admin-bind-reservation-btn");
      var availResList = billingStateSnapshot && Array.isArray(billingStateSnapshot.reservations)
        ? billingStateSnapshot.reservations.filter(function (r) { return r && r.status === "available"; })
        : [];
      if (bindBtn) {
        bindBtn.disabled = !allowed || !billingReady || isBusy || !hasRepos || availResList.length === 0;
      }
      var buySlotLink = byId("admin-buy-slot-link");
      if (buySlotLink && activeOrg) {
        var buildSlotLink = typeof flow.buildPurchaseHandoffUrl === "function" ? flow.buildPurchaseHandoffUrl : flow.buildSignupHandoffUrl;
        buySlotLink.href = buildSlotLink({
          origin: siteOrigin(),
          repo: orgProjects[0] ? (orgProjects[0].name || orgProjects[0].project_id) : "",
          billing: (billingStateSnapshot && billingStateSnapshot.cadence) || "month",
          source: "admin"
        });
      }
    }

    function withOrgLock(fn) {
      return async function () {
        if (!activeOrg || !currentUser || !session) throw new Error("admin_required");
        var ctx = {
          sessionEpoch: sessionEpoch,
          generation: renderGeneration,
          signal: orgAbortController ? orgAbortController.signal : null,
          cloudOrgId: activeOrg.cloud_org_id,
          orgId: activeOrg.id,
          actor: currentUser.id,
          bearer: session.access_token
        };
        if (pendingActions.has(ctx.cloudOrgId)) return;
        pendingActions.set(ctx.cloudOrgId, ctx);
        syncActionStates();
        try {
          await fn(ctx);
        } catch (error) {
          if (error && error.name === "AbortError") return;
          if (error && (error.status === 401 || error.message === "invalid_token" || error.message === "sign_in_required")) {
            if (ctx.sessionEpoch === sessionEpoch && session) {
              handleExpiredOrRevokedSession(null, true);
            }
            return;
          }
          if (ctx.sessionEpoch !== sessionEpoch || !activeOrg || ctx.cloudOrgId !== activeOrg.cloud_org_id || ctx.generation !== renderGeneration) {
            return;
          }
          if (isAdminRevocationError(error)) {
            handleOrgAccessRevoked(ctx, error.message);
            return;
          }
          if (error && error.message === "seat_upgrade_unavailable") {
            setStatus("Seat upgrades are currently unavailable. Your seat assignment is unchanged.", true);
            return;
          }
          var actionRef = formatSupportRef(error, ctx.cloudOrgId);
          var transition = classifyErr(error, { afterSubmit: true });
          lastTransitionState = transition;
          if (transition.kind !== "action_failed") {
            setStatus(transition.message + (actionRef ? " " + actionRef : ""), transition.kind !== "service_maintenance");
          } else {
            var actionWait = error && Number.isSafeInteger(error.retryAfterSec) && error.retryAfterSec > 0
              ? " Wait " + error.retryAfterSec + " seconds before retrying."
              : "";
            setStatus("Action could not be completed." + actionWait + (actionRef ? " " + actionRef : ""), true);
          }
        } finally {
          if (pendingActions.get(ctx.cloudOrgId) === ctx) {
            pendingActions.delete(ctx.cloudOrgId);
          }
          syncActionStates();
        }
      };
    }

    function renderUsageStateIndicators(obs) {
      var badge = byId("admin-usage-state-badge");
      var emptyNote = byId("admin-usage-empty-note");
      var alertsEmpty = byId("admin-alerts-empty");
      if (badge) {
        badge.className = "ds-badge";
        if (obs.state === "measured_healthy") {
          badge.classList.add("ds-badge-success");
          badge.textContent = obs.reconciledAt
            ? ("Healthy · Reconciled " + formatMeasurementAge(obs.measurementAgeSeconds))
            : ("Healthy · " + obs.measuredCount + " measured");
        } else if (obs.state === "incomplete") {
          badge.classList.add("ds-badge-warning");
          badge.textContent = "Incomplete telemetry";
        } else if (obs.state === "action_needed") {
          badge.classList.add("ds-badge-warning");
          badge.textContent = obs.activeAlertsCount > 0
            ? (obs.activeAlertsCount + " active alert" + (obs.activeAlertsCount === 1 ? "" : "s"))
            : (obs.breachedCount + " limit reached");
        } else if (obs.state === "stale") {
          badge.classList.add("ds-badge-warning");
          badge.textContent = "Stale snapshot";
        } else if (obs.state === "unavailable") {
          badge.classList.add(obs.reason === "empty_metrics" ? "ds-badge" : "ds-badge-danger");
          if (obs.reason === "empty_metrics") badge.textContent = "No metrics yet";
          else if (obs.reason === "organization_unavailable") badge.textContent = "Temporarily unavailable";
          else badge.textContent = "Unavailable";
        } else {
          badge.textContent = "Checking metrics…";
        }
      }
      if (emptyNote) {
        if (obs.state === "incomplete") {
          emptyNote.hidden = false;
          if (obs.reason === "partial_coverage" && obs.measurementCoverage) {
            emptyNote.textContent = "Usage accounting is partial (" +
              obs.measurementCoverage.repositories_reconciled + " of " +
              obs.measurementCoverage.repositories_funded + " funded repositories reconciled). Select Refresh usage to check again.";
          } else {
            emptyNote.textContent = "Usage accounting has not yet been reconciled for this organization. Select Refresh usage to check again.";
          }
        } else if (obs.state === "unavailable") {
          emptyNote.hidden = false;
          if (obs.reason === "empty_metrics") {
            emptyNote.textContent = "No measured usage metrics have been reported for this organization yet.";
          } else if (obs.reason === "invalid_payload") {
            emptyNote.textContent = "Usage response could not be verified. Select Refresh usage to try again.";
          } else if (obs.reason === "organization_unavailable") {
            emptyNote.textContent = "Usage is temporarily unavailable for this organization. Select Refresh usage to retry.";
          } else {
            emptyNote.textContent = "Usage telemetry unavailable right now. Select Refresh usage to retry." +
              (obs.correlationId ? " Ref: " + obs.correlationId : "");
          }
        } else if (obs.state === "loading") {
          emptyNote.hidden = false;
          emptyNote.textContent = "Checking usage metrics…";
        } else {
          emptyNote.hidden = true;
        }
      }
      if (alertsEmpty) {
        if (obs.state === "unavailable" && obs.reason !== "empty_metrics") {
          alertsEmpty.textContent = "Usage alerts cannot be verified while telemetry is unavailable.";
        } else if (obs.state === "incomplete") {
          alertsEmpty.textContent = "Usage accounting is incomplete. Refresh usage once all funded repositories are reconciled.";
        } else if (obs.state === "stale") {
          alertsEmpty.textContent = "Usage metrics are stale. Refresh usage to verify alert status.";
        } else if (obs.state === "action_needed" && obs.activeAlertsCount === 0 && obs.breachedCount > 0) {
          alertsEmpty.textContent = "Alert dismissed, but " + obs.breachedCount + " metric" + (obs.breachedCount === 1 ? " remains" : "s remain") + " above threshold.";
        } else if (obs.state === "measured_healthy") {
          alertsEmpty.textContent = "All clear. No active resource alerts.";
        } else if (obs.state === "loading") {
          alertsEmpty.textContent = "Checking usage alerts…";
        } else {
          alertsEmpty.textContent = "No usage metrics reported yet.";
        }
      }
    }

    function renderCapacityPlanBox(state) {
      var summaryEl = byId("admin-capacity-pool-summary");
      if (!summaryEl) return;
      var s = state || billingStateSnapshot;
      var contribSeats = s && Number.isSafeInteger(s.purchased_contributor_capacity)
        ? s.purchased_contributor_capacity
        : (s && Number.isFinite(Number(s.quantity)) ? Math.max(0, Number(s.quantity)) : 0);
      var overseerSeats = s && Number.isFinite(Number(s.overseer_quantity)) ? Math.max(0, Number(s.overseer_quantity)) : 0;
      var orgName = activeOrg ? orgDisplayName(activeOrg) : "your organization";
      if (contribSeats > 0) {
        var storageMiB = contribSeats * 400;
        var storageLabel = storageMiB >= 1024 ? (storageMiB / 1024).toFixed(1) + " GiB" : storageMiB + " MiB";
        var transferGiB = contribSeats * 4;
        var writesK = contribSeats * 400;
        var writesLabel = writesK >= 1000 ? (writesK / 1000).toFixed(1) + "M" : writesK + "k";
        var writeVolMiB = contribSeats * 800;
        var writeVolLabel = writeVolMiB >= 1024 ? (writeVolMiB / 1024).toFixed(1) + " GiB" : writeVolMiB + " MiB";
        summaryEl.textContent =
          contribSeats + " Contributor " + (contribSeats === 1 ? "seat" : "seats") +
          (overseerSeats > 0 ? (" + " + overseerSeats + " Observer " + (overseerSeats === 1 ? "seat" : "seats")) : "") +
          " active · " + storageLabel + " storage · " + transferGiB + " GiB/mo transfer · " +
          writesLabel + " writes/mo · " + writeVolLabel + "/mo write volume pooled across " + orgName + ".";
      } else {
        summaryEl.textContent =
          "Each Contributor seat ($50/mo) adds 400 MiB storage · 4 GiB/mo transfer · 400k writes/mo · 800 MiB/mo write volume pooled across " +
          orgName + ". Observer seats ($20/mo) share your pool.";
      }
    }

    function setOverageControlsEnabled(enabled) {
      var controlIds = [
        "admin-overage-cap-usd",
        "admin-overage-terms-accept",
        "admin-overages-enable-btn",
        "admin-overages-update-cap-btn",
        "admin-overages-revoke-btn"
      ];
      for (var i = 0; i < controlIds.length; i++) {
        var ctrl = byId(controlIds[i]);
        if (!ctrl) continue;
        ctrl.disabled = !enabled;
        if (typeof ctrl.setAttribute === "function") {
          ctrl.setAttribute("aria-disabled", enabled ? "false" : "true");
        }
      }
    }

    function syncOverageBadgeAndMeta(stateKind, active, capCents) {
      var badge = byId("admin-billing-overage-badge");
      var metaEl = byId("admin-billing-overages-meta");
      if (stateKind === "verified") {
        if (badge) {
          if (badge.classList) badge.classList.toggle("ds-badge-success", !active);
          badge.textContent = active
            ? ("Paid overages · " + formatCents(capCents) + " cap")
            : "$0 paid overages (verified)";
          if (typeof badge.setAttribute === "function") {
            badge.setAttribute("aria-label", active
              ? ("Spend protection verified: paid overages active with " + formatCents(capCents) + " monthly cap")
              : "Spend protection verified: paid overages disabled, $0 exposure");
          }
        }
        if (metaEl) {
          metaEl.textContent = active
            ? ("Active · " + formatCents(capCents) + " monthly cap")
            : "Disabled ($0 exposure)";
        }
        return;
      }
      if (badge) {
        if (badge.classList) badge.classList.remove("ds-badge-success");
        badge.textContent = stateKind === "error" ? "Spend protection unknown" : "Checking spend protection…";
        if (typeof badge.setAttribute === "function") {
          badge.setAttribute("aria-label", stateKind === "error"
            ? "Spend protection status: unknown (organization policy failed to load)"
            : "Spend protection status: unknown while checking organization policy");
        }
      }
      if (metaEl) {
        metaEl.textContent = stateKind === "error" ? "Unknown (policy unavailable)" : "Checking organization policy…";
      }
    }

    function resetOveragePolicyToUnknown(stateKind, customMessage) {
      var kind = stateKind || "unknown";
      overagePolicyState = {
        status: kind,
        orgId: activeOrg ? activeOrg.cloud_org_id : null,
        policy: null
      };
      var statusEl = byId("admin-overage-status");
      var msg = customMessage || (kind === "error"
        ? "Spend protection status unknown · Organization overage policy could not be verified."
        : "Spend protection status unknown · Checking organization policy…");
      if (statusEl) {
        statusEl.textContent = msg;
        if (typeof statusEl.setAttribute === "function") {
          statusEl.setAttribute("data-overage-state", kind);
          statusEl.setAttribute("aria-label", "Spend protection status: " + kind + ". " + msg);
        }
      }
      var revokeWrap = byId("admin-overage-revoke-wrap");
      if (revokeWrap) revokeWrap.hidden = true;
      var enableBtn = byId("admin-overages-enable-btn");
      if (enableBtn) enableBtn.hidden = false;
      var updateBtn = byId("admin-overages-update-cap-btn");
      if (updateBtn) updateBtn.hidden = true;
      var receiptEl = byId("admin-overage-receipt");
      if (receiptEl) receiptEl.textContent = "";
      if (kind === "loading") {
        var capEl = byId("admin-overage-cap-usd");
        if (capEl) capEl.value = "";
        var termsEl = byId("admin-overage-terms-accept");
        if (termsEl) termsEl.checked = false;
      }
      syncOverageBadgeAndMeta(kind, false, 0);
      setOverageControlsEnabled(false);
    }

    function renderResourceLimits(ctx, snap, obsOverride) {
      if (!isActiveContext(ctx)) return;
      var obs = obsOverride || deriveUsageObservation(ctx, snap, null, nowSec());
      if (obs.reason === "invalid_payload") {
        limitsSnapshot = null;
        usageObservation = obs;
        var cardsInvalid = byId("admin-resource-cards");
        if (cardsInvalid) cardsInvalid.replaceChildren();
        var alertsInvalid = byId("admin-resource-alerts");
        if (alertsInvalid) alertsInvalid.replaceChildren();
        resetOveragePolicyToUnknown("error", "Spend protection status unknown · Usage observation invalid: metrics could not be verified.");
        renderUsageStateIndicators(obs);
        renderOverviewSection();
        return;
      }
      limitsSnapshot = snap;
      usageObservation = obs;
      renderUsageStateIndicators(obs);

      var ovg = snap && snap.paid_overages && typeof snap.paid_overages === "object" && !Array.isArray(snap.paid_overages)
        ? snap.paid_overages
        : null;
      var policyVerified = Boolean(ovg && (typeof ovg.opted_in === "boolean" || typeof ovg.enabled === "boolean"));
      var statusEl = byId("admin-overage-status");
      var revokeWrap = byId("admin-overage-revoke-wrap");
      var receiptEl = byId("admin-overage-receipt");
      var enableOverageBtn = byId("admin-overages-enable-btn");
      var updateOverageBtn = byId("admin-overages-update-cap-btn");
      var overageCapInput = byId("admin-overage-cap-usd");

      if (!policyVerified) {
        resetOveragePolicyToUnknown("unknown", "Spend protection status unknown · Active organization overage policy was not returned.");
      } else {
        var active = ovg.opted_in === true || ovg.enabled === true;
        var capCents = ovg.monthly_spend_cap_cents !== undefined ? ovg.monthly_spend_cap_cents : ovg.spending_ceiling_cents;
        var spentCents = Number(ovg.spent_cents || 0);
        var capStatus = ovg.spend_cap_status || (active ? "within_cap" : "disabled");
        overagePolicyState = {
          status: "verified",
          orgId: ctx.cloudOrgId,
          policy: ovg
        };
        if (statusEl) {
          var statusText;
          var ariaText;
          if (!active) {
            statusText = "Included capacity protection active · Paid overages disabled ($0 exposure)";
            ariaText = "Spend protection verified: paid overages disabled, $0 exposure.";
          } else if (capStatus === "overage_cap_exhausted") {
            statusText = "Paid overages active: monthly cap reached (" + formatCents(spentCents) + " / " + formatCents(capCents) + ")";
            ariaText = "Spend protection verified: " + statusText;
          } else if (capStatus === "warning") {
            statusText = "Paid overages active: 80%+ cap warning (" + formatCents(spentCents) + " / " + formatCents(capCents) + ")";
            ariaText = "Spend protection verified: " + statusText;
          } else {
            statusText = "Paid overages active · Monthly cap " + formatCents(capCents) + " (" + formatCents(spentCents) + " used)";
            ariaText = "Spend protection verified: " + statusText;
          }
          statusEl.textContent = statusText;
          if (typeof statusEl.setAttribute === "function") {
            statusEl.setAttribute("data-overage-state", active ? "enabled" : "disabled");
            statusEl.setAttribute("aria-label", ariaText);
          }
        }
        if (revokeWrap) revokeWrap.hidden = !active;
        if (enableOverageBtn) enableOverageBtn.hidden = active;
        if (updateOverageBtn) updateOverageBtn.hidden = !active;
        if (overageCapInput && active && Number.isSafeInteger(capCents) && capCents > 0 && !overageCapInput.value) {
          overageCapInput.value = String(Math.round(capCents / 100));
        }
        if (receiptEl) {
          receiptEl.textContent = active && ovg.consent_receipt_id
            ? "Consent receipt: " + ovg.consent_receipt_id
            : "";
        }
        syncOverageBadgeAndMeta("verified", active, capCents);
        syncActionStates();
      }

      var METRIC_LABELS = {
        retained_logical_bytes: "Retained storage",
        retained_bytes: "Retained storage",
        monthly_write_ops: "Monthly writes",
        write_ops: "Monthly writes",
        monthly_write_bytes: "Write volume",
        write_bytes: "Write volume",
        monthly_read_egress_bytes: "Read egress",
        read_egress_bytes: "Read egress",
        egress_bytes: "Read egress",
        api_requests_per_min: "API requests",
        api_requests: "API requests",
        requests: "API requests"
      };
      function formatMetricLabel(key) {
        var clean = String(key || "").trim();
        return METRIC_LABELS[clean] || clean.replaceAll("_", " ");
      }
      var cardsEl = byId("admin-resource-cards");
      var metricSelect = byId("admin-limit-metric");
      var list = Array.isArray(snap.metrics) ? snap.metrics : [];
      if (cardsEl) {
        cardsEl.replaceChildren();
        var cats = ["network_transfer", "compute_operations", "retained_data", "request_pressure"];
        for (var c = 0; c < cats.length; c++) {
          var cat = cats[c];
          var items = list.filter(function (x) { return x.category === cat; });
          if (!items.length) continue;
          var card = doc.createElement("section");
          card.className = "admin-resource-card";
          var heading = doc.createElement("h3");
          heading.textContent = CATEGORY_LABELS[cat] || cat;
          card.appendChild(heading);

          for (var m = 0; m < items.length; m++) {
            var metric = items[m];
            var row = doc.createElement("div");
            row.className = "usage-metric-row";
            var head = doc.createElement("div");
            head.className = "usage-metric-head";
            var pct = (Number.isFinite(Number(metric.effective_limit)) && Number(metric.effective_limit) > 0)
              ? Math.max(0, Math.min(100, Math.round((Number(metric.used || 0) * 100) / Number(metric.effective_limit))))
              : 0;
            var labelSpan = doc.createElement("span");
            labelSpan.textContent = formatMetricLabel(metric.key);
            var valSpan = doc.createElement("span");
            valSpan.className = "ds-tabular";
            valSpan.textContent = formatMetricValue(metric.used, metric.unit) + " / " + formatMetricValue(metric.effective_limit, metric.unit) + " (" + pct + "%)";
            head.appendChild(labelSpan);
            head.appendChild(valSpan);

            var track = doc.createElement("div");
            track.className = "usage-meter-track";
            var fill = doc.createElement("div");
            fill.className = "usage-meter-fill" +
              (metric.alert_state === "critical" || metric.alert_state === "blocked" ? " is-crit" : (metric.alert_state === "warning" ? " is-warn" : ""));
            if (fill.style && typeof fill.style.setProperty === "function") {
              fill.style.setProperty("width", pct + "%");
            }
            track.appendChild(fill);
            row.appendChild(head);
            row.appendChild(track);
            card.appendChild(row);
          }
          cardsEl.appendChild(card);
        }
        var repoMeters = Array.isArray(snap.repositories) ? snap.repositories : [];
        if (repoMeters.length > 0) {
          var repoCard = doc.createElement("section");
          repoCard.className = "admin-resource-card";
          repoCard.setAttribute("data-testid", "admin-repo-usage-breakdown");
          var repoHeading = doc.createElement("h3");
          repoHeading.textContent = "Per-repository usage (" + repoMeters.length + ")";
          repoCard.appendChild(repoHeading);
          for (var r = 0; r < repoMeters.length; r++) {
            var rm = repoMeters[r];
            if (!rm || typeof rm !== "object") continue;
            var repoRow = doc.createElement("div");
            repoRow.className = "usage-metric-row";
            var repoHead = doc.createElement("div");
            repoHead.className = "usage-metric-head";
            var repoName = doc.createElement("span");
            repoName.textContent = rm.project_id ? resolveProjectLabel(String(rm.project_id)) : "repository";
            var repoStats = doc.createElement("span");
            repoStats.className = "ds-tabular";
            repoStats.textContent =
              formatMetricValue(Number(rm.retained_bytes || 0), "bytes") + " retained · " +
              String(Number(rm.write_ops || 0)) + " writes · " +
              formatMetricValue(Number(rm.read_egress_bytes || 0), "bytes") + " egress" +
              (rm.reconciled_at ? "" : " · pending reconciliation");
            repoHead.appendChild(repoName);
            repoHead.appendChild(repoStats);
            repoRow.appendChild(repoHead);
            repoCard.appendChild(repoRow);
          }
          cardsEl.appendChild(repoCard);
        }
      }

      if (metricSelect) {
        var prev = metricSelect.value;
        metricSelect.replaceChildren();
        for (var k = 0; k < list.length; k++) {
          var opt = doc.createElement("option");
          opt.value = String(list[k].metric);
          opt.textContent = formatMetricLabel(list[k].key) + " (" + list[k].window + ")";
          metricSelect.appendChild(opt);
        }
        if (list.length) {
          metricSelect.value = list.some(function (x) { return String(x.metric) === prev; })
            ? prev
            : String(list[0].metric);
        }
        syncLimitInputs();
      }

      var alertsEl = byId("admin-resource-alerts");
      var alertsEmpty = byId("admin-alerts-empty");
      if (alertsEl) {
        alertsEl.replaceChildren();
        var alerts = Array.isArray(snap.alerts) ? snap.alerts : [];
        if (alertsEmpty) alertsEmpty.hidden = alerts.length > 0;
        for (var a = 0; a < alerts.length; a++) {
          (function (alertItem) {
            var aLi = doc.createElement("li");
            var span = doc.createElement("span");
            span.textContent = String(alertItem.level || "info").toUpperCase() + " · " +
              alertItem.key.replaceAll("_", " ") + " (" + alertItem.window_key + "): " +
              alertItem.observed_value + " / " + alertItem.effective_limit;
            aLi.appendChild(span);
            if (alertItem.state === "pending" || alertItem.state === "dispatched") {
              var btn = doc.createElement("button");
              btn.type = "button";
              btn.className = "ds-btn ds-btn-ghost ds-btn-sm";
              btn.textContent = "Dismiss";
              btn.onclick = withOrgLock(async function (activeCtx) {
                var statusSaveEl = byId("admin-limit-save-status");
                try {
                  var updated = await edgePost("resource-limits", {
                    action: "dismiss_alert",
                    organization_id: activeCtx.orgId,
                    alert_id: alertItem.id
                  }, orgReqOpts(activeCtx));
                  if (!isActiveContext(activeCtx)) return;
                  renderResourceLimits(activeCtx, updated);
                } catch (err) {
                  if (!isActiveContext(activeCtx) || isAdminRevocationError(err) || (err && (err.name === "AbortError" || err.status === 401))) throw err;
                  if (isRevisionConflictError(err)) {
                    if (statusSaveEl) statusSaveEl.textContent = "Limits updated elsewhere; refreshing…";
                    await loadResourceLimits(activeCtx);
                    return;
                  }
                  throw err;
                }
              });
              aLi.appendChild(btn);
            }
            alertsEl.appendChild(aLi);
          })(alerts[a]);
        }
      }
      renderOverviewSection();
    }

    function syncLimitInputs() {
      var list = limitsSnapshot && Array.isArray(limitsSnapshot.metrics) ? limitsSnapshot.metrics : [];
      var metricSelect = byId("admin-limit-metric");
      var selected = list.find(function (x) { return metricSelect && String(x.metric) === metricSelect.value; }) || list[0];
      var capEl = byId("admin-limit-cap");
      var warnEl = byId("admin-limit-warn");
      var critEl = byId("admin-limit-crit");
      var nWarn = byId("admin-notify-warn");
      var nCrit = byId("admin-notify-crit");
      var nLim = byId("admin-notify-limit");
      if (!selected) {
        if (capEl) capEl.value = "";
        if (warnEl) warnEl.value = "";
        if (critEl) critEl.value = "";
        if (nWarn) nWarn.checked = true;
        if (nCrit) nCrit.checked = false;
        if (nLim) nLim.checked = false;
        return;
      }
      if (capEl) capEl.value = selected.operating_limit === null || selected.operating_limit === undefined ? "" : String(selected.operating_limit);
      if (warnEl) warnEl.value = String(selected.warning_pct !== undefined ? selected.warning_pct : 80);
      if (critEl) critEl.value = String(selected.critical_pct !== undefined ? selected.critical_pct : 95);
      var flags = Number.isSafeInteger(selected.notify_flags) ? selected.notify_flags : 1;
      if (nWarn) nWarn.checked = Boolean(flags & 1);
      if (nCrit) nCrit.checked = Boolean(flags & 2);
      if (nLim) nLim.checked = Boolean(flags & 4);
    }

    function extractUsageSnapshotVersion(snap) {
      if (!snap || typeof snap !== "object" || Array.isArray(snap)) return null;
      var rev = Number.isSafeInteger(snap.snapshot_version)
        ? snap.snapshot_version
        : (Number.isSafeInteger(snap.revision) ? snap.revision : null);
      var tsRaw = snap.observed_at || snap.updated_at || null;
      var tsMs = typeof tsRaw === "string" && Number.isFinite(Date.parse(tsRaw)) ? Date.parse(tsRaw) : null;
      if (rev === null && tsMs === null) return null;
      return { rev: rev, tsMs: tsMs };
    }

    function isOlderUsageSnapshot(incoming, current) {
      if (!incoming || !current) return false;
      if (incoming.rev !== null && current.rev !== null) {
        return incoming.rev < current.rev;
      }
      if (incoming.tsMs !== null && current.tsMs !== null) {
        return incoming.tsMs < current.tsMs;
      }
      return false;
    }

    async function loadResourceLimits(ctx) {
      if (!isActiveContext(ctx)) return;
      var now = nowSec();
      if (limitsCooldownUntilSec > now && limitsSnapshot && usageObservation && usageObservation.orgId === ctx.cloudOrgId) {
        var remaining = limitsCooldownUntilSec - now;
        var waitStatusEl = byId("admin-overage-status");
        if (waitStatusEl) {
          waitStatusEl.textContent = "Temporarily busy. Wait " + remaining + (remaining === 1 ? " second" : " seconds") + " before refreshing usage.";
        }
        return;
      }
      var priorSnapshot = (limitsSnapshot && usageObservation && usageObservation.orgId === ctx.cloudOrgId && usageObservation.measuredCount > 0)
        ? { snap: limitsSnapshot, obs: usageObservation }
        : null;
      if (!priorSnapshot) {
        resetOveragePolicyToUnknown("loading");
        usageObservation = createLoadingUsageObservation(ctx);
        renderUsageStateIndicators(usageObservation);
        renderOverviewSection();
      }
      try {
        var snap = await edgePost("resource-limits", {
          action: "status",
          organization_id: ctx.orgId
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        var obs = deriveUsageObservation(ctx, snap, null, nowSec());
        var incomingVer = obs.state !== "unavailable" ? extractUsageSnapshotVersion(snap) : null;
        if (priorSnapshot && incomingVer && lastUsageVersion && isOlderUsageSnapshot(incomingVer, lastUsageVersion)) {
          return;
        }
        if (incomingVer) lastUsageVersion = incomingVer;
        limitsCooldownUntilSec = 0;
        lastTransitionState = null;
        renderResourceLimits(ctx, snap, obs);
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        var transition = classifyErr(error, { afterSubmit: false });
        lastTransitionState = transition;
        if (error && Number.isSafeInteger(error.retryAfterSec) && error.retryAfterSec > 0) {
          limitsCooldownUntilSec = nowSec() + Math.min(error.retryAfterSec, 3600);
        }
        var preserveForMaintenance = Boolean(
          priorSnapshot &&
          error &&
          error.status === 409 &&
          (error.message === "placement_not_ready" || error.message === "placement_generation_stale")
        );
        if (preserveForMaintenance) {
          limitsSnapshot = priorSnapshot.snap;
          usageObservation = Object.assign(deriveUsageObservation(ctx, null, error, nowSec()), {
            preservedSnapshot: true,
            measuredCount: priorSnapshot.obs.measuredCount
          });
          var maintStatusEl = byId("admin-overage-status");
          var maintMsg = "Service maintenance in progress. Showing last verified usage while your workspace transition completes." +
            (usageObservation.correlationId ? " Ref: " + usageObservation.correlationId : "");
          if (maintStatusEl) {
            maintStatusEl.textContent = maintMsg;
            if (typeof maintStatusEl.setAttribute === "function") {
              maintStatusEl.setAttribute("data-overage-state", "unknown");
              maintStatusEl.setAttribute("aria-label", "Spend protection status: unknown during maintenance. " + maintMsg);
            }
          }
          overagePolicyState = { status: "unknown", orgId: ctx.cloudOrgId, policy: null };
          setOverageControlsEnabled(false);
          renderUsageStateIndicators(usageObservation);
          renderOverviewSection();
          return;
        }
        limitsSnapshot = null;
        lastUsageVersion = null;
        usageObservation = deriveUsageObservation(ctx, null, error, nowSec());
        var cardsEl = byId("admin-resource-cards");
        if (cardsEl) cardsEl.replaceChildren();
        var alertsEl = byId("admin-resource-alerts");
        if (alertsEl) alertsEl.replaceChildren();
        var alertsEmptyEl = byId("admin-alerts-empty");
        if (alertsEmptyEl) alertsEmptyEl.hidden = false;
        var unavailableMessage = usageObservation.reason === "organization_unavailable"
          ? "Spend protection status unknown · Usage is temporarily unavailable for this organization."
          : (transition.kind === "temporarily_unavailable"
            ? ("Spend protection status unknown · " + transition.message)
            : "Spend protection status unknown · Usage telemetry unavailable right now.");
        resetOveragePolicyToUnknown("error", unavailableMessage +
          (usageObservation.correlationId ? " Ref: " + usageObservation.correlationId : ""));
        renderUsageStateIndicators(usageObservation);
        renderOverviewSection();
      }
    }

    async function loadMembers(ctx, after) {
      if (!isActiveContext(ctx)) return;
      var statusEl = byId("admin-members-status");
      var listEl = byId("admin-members-list");
      var nextBtn = byId("admin-next-members-btn");
      try {
        var res = await edgePost("account-register", Object.assign({
          operation: "members",
          organization_id: ctx.orgId
        }, after !== undefined ? { after: after } : {}), orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        var entries = Array.isArray(res.members) ? res.members : [];
        if (after === undefined) orgMembersCache = entries.slice();
        else orgMembersCache = orgMembersCache.concat(entries);
        populateMemberSelectors();

        memberCursor = res.next !== undefined ? res.next : null;
        if (nextBtn) nextBtn.hidden = memberCursor === null;
        if (listEl) {
          if (after === undefined) listEl.replaceChildren();
          for (var i = 0; i < entries.length; i++) {
            (function (entry) {
              var li = doc.createElement("li");
              var span = doc.createElement("span");
              var assigned = Array.isArray(entry.assigned_projects) && entry.assigned_projects.length
                ? "Repos: " + entry.assigned_projects.map(resolveProjectLabel).join(", ")
                : "No repo seats assigned";
              span.textContent = memberDisplayName(entry) + " · " + assigned;
              li.appendChild(span);

              if (entry.role !== "owner" && entry.slot !== 1) {
                var actionsWrap = doc.createElement("div");
                actionsWrap.className = "list-item-actions";
                var revokeSeatBtn = doc.createElement("button");
                revokeSeatBtn.type = "button";
                revokeSeatBtn.className = "ds-btn ds-btn-ghost ds-btn-sm";
                revokeSeatBtn.textContent = "Remove seat";
                revokeSeatBtn.onclick = withOrgLock(async function (activeCtx) {
                  var ok = await requestConfirm("Remove organization seat", "Remove seat assignment for " + memberDisplayName(entry) + "?");
                  if (!ok) return;
                  await edgePost("account-register", {
                    operation: "revoke_seat",
                    organization_id: activeCtx.orgId,
                    slot: entry.slot,
                    member_account_id: entry.account_id
                  }, orgReqOpts(activeCtx));
                  if (!isActiveContext(activeCtx)) return;
                  await refreshActiveOrganization();
                });
                actionsWrap.appendChild(revokeSeatBtn);

                var revokeMemBtn = doc.createElement("button");
                revokeMemBtn.type = "button";
                revokeMemBtn.className = "ds-btn ds-btn-danger ds-btn-sm";
                revokeMemBtn.textContent = "Drop user";
                revokeMemBtn.onclick = withOrgLock(async function (activeCtx) {
                  var ok = await requestConfirm(
                    "Drop user from organization",
                    "Dropping " + memberDisplayName(entry) + " immediately revokes Darkmatter access across the organization. Active-month billing continues through the end of your current period with no mid-cycle refund."
                  );
                  if (!ok) return;
                  await edgePost("billing-manage", {
                    action: "drop_user",
                    organization_id: activeCtx.orgId,
                    account_id: entry.account_id
                  }, orgReqOpts(activeCtx));
                  if (!isActiveContext(activeCtx)) return;
                  invalidateOrgBillingState(activeCtx.orgId, "drop_user");
                  await refreshActiveOrganization();
                });
                actionsWrap.appendChild(revokeMemBtn);
                li.appendChild(actionsWrap);
              }
              listEl.appendChild(li);
            })(entries[i]);
          }
        }
        if (statusEl) {
          var totalLoaded = orgMembersCache.length;
          statusEl.textContent = totalLoaded
            ? totalLoaded + (totalLoaded === 1 ? " member" : " members")
            : "No members in this organization yet.";
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (statusEl) statusEl.textContent = "Members could not be loaded right now.";
      }
    }

    function renderAuditSection() {
      var approvalsList = byId("admin-audit-revoked-approvals-list");
      var approvalsStatus = byId("admin-audit-revoked-approvals-status");
      if (approvalsList && typeof approvalsList.replaceChildren === "function") {
        approvalsList.replaceChildren();
        var allRevoked = [];
        revokedApprovalsByProject.forEach(function (entries, projId) {
          var projLabel = resolveProjectLabel(projId);
          for (var i = 0; i < entries.length; i++) {
            allRevoked.push({ projectLabel: projLabel, entry: entries[i] });
          }
        });
        for (var r = 0; r < allRevoked.length; r++) {
          var item = allRevoked[r];
          var li = doc.createElement("li");
          var span = doc.createElement("span");
          var roleText = formatSeatRoleLabel(item.entry.seat_role);
          span.textContent = "@" + item.entry.github_login + " · " + item.projectLabel + " · " + roleText + " · Revoked";
          li.appendChild(span);
          approvalsList.appendChild(li);
        }
        if (approvalsStatus) {
          approvalsStatus.textContent = allRevoked.length > 0
            ? (allRevoked.length + (allRevoked.length === 1 ? " revoked access entry across your repositories." : " revoked access entries across your repositories."))
            : "No revoked repository access recorded.";
        }
      }

      var adminsList = byId("admin-audit-revoked-admins-list");
      var adminsStatus = byId("admin-audit-revoked-admins-status");
      if (adminsList && typeof adminsList.replaceChildren === "function") {
        adminsList.replaceChildren();
        var revokedAdmins = orgAdminsCache.filter(function (a) { return Boolean(a && a.revoked_at); });
        for (var j = 0; j < revokedAdmins.length; j++) {
          var adm = revokedAdmins[j];
          var matchedMember = orgMembersCache.find(function (m) { return m.account_id === adm.account_id; });
          var who = (currentUser && adm.account_id === currentUser.id)
            ? (extractGitHubHandle(currentUser) + " (You)")
            : (matchedMember ? memberDisplayName(matchedMember) : "Administrator");
          var aLi = doc.createElement("li");
          var aSpan = doc.createElement("span");
          aSpan.textContent = who + " · " + (adm.role || "admin") + " · Revoked";
          aLi.appendChild(aSpan);
          adminsList.appendChild(aLi);
        }
        if (adminsStatus) {
          adminsStatus.textContent = revokedAdmins.length > 0
            ? (revokedAdmins.length + (revokedAdmins.length === 1 ? " revoked administrator record." : " revoked administrator records."))
            : "No revoked administrators recorded.";
        }
      }
    }

    async function loadAuditSection(ctx) {
      if (!isActiveContext(ctx) || contributorOnlyMode) return;
      var targets = orgProjects.slice(0, 24);
      await Promise.all(targets.map(async function (proj) {
        try {
          var body = await edgePost("contributor-approvals", {
            operation: "list",
            organization_id: ctx.orgId,
            project_id: proj.project_id
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx) || !body || !Array.isArray(body.approvals)) return;
          var revoked = body.approvals.filter(function (entry) {
            return entry && entry.status === "revoked" && typeof entry.github_login === "string";
          });
          revokedApprovalsByProject.set(proj.project_id, revoked);
        } catch (_) {}
      }));
      if (isActiveContext(ctx)) renderAuditSection();
    }

    async function loadContributorApprovals(ctx, after) {
      var select = byId("admin-contributor-project");
      var list = byId("admin-contributor-list");
      var capacity = byId("admin-contributor-capacity");
      var more = byId("admin-more-contributors");
      if (!select || !list || !select.value || !isActiveContext(ctx)) return;
      var projectId = select.value;
      if (!after) {
        contributorCursor = null;
        list.replaceChildren();
        if (capacity) capacity.textContent = "Loading approvals…";
        if (more) more.hidden = true;
      }
      try {
        var request = { operation: "list", organization_id: ctx.orgId, project_id: projectId };
        if (after) request.after = after;
        var body = await edgePost("contributor-approvals", request, orgReqOpts(ctx));
        if (!isActiveContext(ctx) || select.value !== projectId) return;
        if (body.project_id !== projectId || !Array.isArray(body.approvals)) throw new Error("invalid_response");
        var labels = { pending: "Reserved · waiting for GitHub sign-in", assigned: "Assigned", revoked: "Revoked", capacity_blocked: "Capacity unavailable" };
        var learnedNewLogins = false;
        var capMatch = lastCapacities.find(function (c) { return c.project_id === projectId; });
        var assignedRoster = capMatch && Array.isArray(capMatch.assignments) ? capMatch.assignments : [];
        var assignedAccountIds = new Set();
        var assignedHandles = new Set();
        for (var rI = 0; rI < assignedRoster.length; rI++) {
          var ar = assignedRoster[rI];
          if (ar && ar.account_id) {
            assignedAccountIds.add(ar.account_id);
            var resolvedLbl = resolveAccountDisplayLabel(ar.account_id);
            if (typeof resolvedLbl === "string" && resolvedLbl.startsWith("@")) {
              assignedHandles.add(resolvedLbl.slice(1).toLowerCase());
            }
          }
        }
        var revokedRows = after ? (revokedApprovalsByProject.get(projectId) || []).slice() : [];
        body.approvals.forEach(function (entry) {
          if (!flow.UUID_PATTERN.test(entry.approval_id || "") || typeof entry.github_login !== "string" ||
              !Object.prototype.hasOwnProperty.call(labels, entry.status)) return;
          var cleanLogin = entry.github_login.trim().replace(/^@/, "");
          if (entry.account_id && cleanLogin) {
            if (repoApprovalsByAccountId.get(entry.account_id) !== cleanLogin) {
              repoApprovalsByAccountId.set(entry.account_id, cleanLogin);
              learnedNewLogins = true;
            }
          }
          if (entry.status === "revoked") {
            revokedRows.push(entry);
            return;
          }
          if (entry.status === "assigned" &&
              ((entry.account_id && assignedAccountIds.has(entry.account_id)) ||
               (cleanLogin && assignedHandles.has(cleanLogin.toLowerCase())))) {
            return;
          }
          var row = doc.createElement("li");
          var label = doc.createElement("span");
          label.textContent = entry.seat_role === "overseer"
            ? ("@" + entry.github_login + " · Observer · " + labels[entry.status])
            : ("@" + entry.github_login + " · " + labels[entry.status]);
          row.appendChild(label);
          var hasPooledApprovalUpgrade = Boolean(
            billingStateSnapshot && (
              billingStateSnapshot.operator_seat_conversion_available === true ||
              billingStateSnapshot.pooled_seat_conversion_available === true
            )
          );
          if (entry.seat_role === "overseer" && (entry.status === "pending" || billingStateSnapshot?.monthly_seat_upgrade_available || hasPooledApprovalUpgrade)) {
            var upgApprovalBtn = doc.createElement("button");
            upgApprovalBtn.type = "button";
            upgApprovalBtn.className = "ds-btn ds-btn-primary ds-btn-sm";
            var apprMode = hasPooledApprovalUpgrade ? "pooled" : "paid";
            upgApprovalBtn.textContent = entry.status === "pending"
              ? "Reserve Contributor seat"
              : (hasPooledApprovalUpgrade ? "Reassign Contributor seat ($0)" : "Upgrade to Contributor");
            upgApprovalBtn.setAttribute("data-upgrade-approval-id", entry.approval_id);
            upgApprovalBtn.setAttribute("data-upgrade-mode", entry.status === "pending" ? "reserve" : apprMode);
            upgApprovalBtn.onclick = withOrgLock(async function (activeCtx) {
              if (select.value !== projectId) return;
              if (entry.status === "assigned" && entry.account_id) {
                return upgradeOverseerSeat(activeCtx, projectId, entry.account_id, "@" + entry.github_login, { expectedMode: apprMode });
              }
              var confirmed = await requestConfirm(
                "Reserve a Contributor seat",
                "Use an open Contributor seat for @" + entry.github_login + " on " + resolveProjectLabel(projectId) + "? This enables collaboration and agent execution after sign-in. No new purchase.",
                "Use open seat"
              );
              if (!confirmed || !isActiveContext(activeCtx) || select.value !== projectId) return;
              var upgRes = await edgePost("contributor-approvals", {
                operation: "reserve_contributor",
                organization_id: activeCtx.orgId,
                project_id: projectId,
                approval_id: entry.approval_id
              }, orgReqOpts(activeCtx));
              if (!isActiveContext(activeCtx) || select.value !== projectId) return;
              var status = byId("admin-contributor-status");
              if (upgRes && upgRes.status === "capacity_blocked") {
                if (status) status.textContent = "No open Contributor seat available. Add a Contributor seat to complete the upgrade.";
              } else {
                invalidateOrgBillingState(activeCtx.orgId, "reserve_contributor");
                if (status) status.textContent = "Upgraded @" + entry.github_login + " to Contributor.";
                await Promise.all([loadBillingSection(activeCtx), loadContributorApprovals(activeCtx)]);
              }
            });
            row.appendChild(upgApprovalBtn);
          }
          var revoke = doc.createElement("button");
          revoke.type = "button";
          revoke.className = "ds-btn ds-btn-danger ds-btn-sm";
          revoke.textContent = "Revoke";
          revoke.onclick = withOrgLock(async function (activeCtx) {
            if (select.value !== projectId) return;
            var confirmed = await requestConfirm("Revoke repository access",
              "Remove access for @" + entry.github_login + " on " + resolveProjectLabel(projectId) + "?");
            if (!confirmed || !isActiveContext(activeCtx) || select.value !== projectId) return;
            await edgePost("contributor-approvals", {
              operation: "revoke", organization_id: activeCtx.orgId, project_id: projectId, approval_id: entry.approval_id
            }, orgReqOpts(activeCtx));
            if (!isActiveContext(activeCtx) || select.value !== projectId) return;
            var status = byId("admin-contributor-status");
            if (status) status.textContent = "Repository approval revoked.";
            await Promise.all([loadBillingSection(activeCtx), loadContributorApprovals(activeCtx)]);
          });
          row.appendChild(revoke);
          list.appendChild(row);
        });
        var accessRequests = Array.isArray(body.access_requests) ? body.access_requests : [];
        accessRequests.forEach(function (reqEntry) {
          if (!reqEntry || !flow.UUID_PATTERN.test(reqEntry.request_id || "") || typeof reqEntry.requester_github_login !== "string") return;
          var reqRow = doc.createElement("li");
          reqRow.setAttribute("data-access-request-id", reqEntry.request_id);
          reqRow.setAttribute("data-access-request-status", String(reqEntry.status || "pending"));
          var reqLabel = doc.createElement("span");
          var availSeats = Number.isFinite(Number(reqEntry.available_contributor_seats))
            ? Number(reqEntry.available_contributor_seats)
            : Math.max(0, Number(body.capacity || 0) - Number(body.assigned || 0) - Number(body.reserved || 0));
          var deltaLabel = availSeats > 0
            ? (availSeats + " open Contributor seat" + (availSeats === 1 ? "" : "s") + " ($0.00/mo)")
            : "0 open Contributor seats (+$30.00/mo upgrade quote required)";
          var reqTime = reqEntry.requested_at ? (" · " + String(reqEntry.requested_at).slice(0, 16).replace("T", " ")) : "";
          reqLabel.textContent = "@" + reqEntry.requester_github_login +
            " · " + resolveProjectLabel(reqEntry.project_id || projectId) +
            " · Observer -> Contributor · " + String(reqEntry.status || "pending") +
            reqTime + " · " + deltaLabel;
          reqRow.appendChild(reqLabel);
          if (reqEntry.status === "pending" || reqEntry.status === "provisioning") {
            var approveReqBtn = doc.createElement("button");
            approveReqBtn.type = "button";
            approveReqBtn.className = "ds-btn ds-btn-primary ds-btn-sm";
            approveReqBtn.textContent = reqEntry.status === "provisioning" ? "Retry" : "Approve";
            approveReqBtn.setAttribute("data-approve-request-id", reqEntry.request_id);
            approveReqBtn.onclick = withOrgLock(async function (activeCtx) {
              if (select.value !== projectId) return;
              var approvePayload = {
                operation: "approve_request",
                organization_id: activeCtx.orgId,
                project_id: projectId,
                request_id: reqEntry.request_id
              };
              if (Number.isSafeInteger(reqEntry.entitlement_revision)) {
                approvePayload.expected_revision = reqEntry.entitlement_revision;
              }
              var res = await edgePost("contributor-approvals", approvePayload, orgReqOpts(activeCtx));
              if (!isActiveContext(activeCtx) || select.value !== projectId) return;
              var statusEl = byId("admin-contributor-status");
              if (res && res.status === "capacity_blocked") {
                if (statusEl) {
                  statusEl.textContent = "No open Contributor seat available (+$30.00/mo upgrade). Review an authoritative billing quote and add a Contributor seat, then select Retry.";
                }
              } else {
                if (statusEl) statusEl.textContent = "Assigned Contributor seat to @" + reqEntry.requester_github_login + ".";
              }
              await Promise.all([loadBillingSection(activeCtx), loadContributorApprovals(activeCtx)]);
            });
            reqRow.appendChild(approveReqBtn);

            var declineReqBtn = doc.createElement("button");
            declineReqBtn.type = "button";
            declineReqBtn.className = "ds-btn ds-btn-danger ds-btn-sm";
            declineReqBtn.textContent = "Decline";
            declineReqBtn.setAttribute("data-decline-request-id", reqEntry.request_id);
            declineReqBtn.onclick = withOrgLock(async function (activeCtx) {
              if (select.value !== projectId) return;
              var confirmed = await requestConfirm(
                "Decline Contributor request",
                "Decline Contributor access request for @" + reqEntry.requester_github_login + " on " + resolveProjectLabel(projectId) + "? Their read-only Observer access remains unchanged."
              );
              if (!confirmed || !isActiveContext(activeCtx) || select.value !== projectId) return;
              await edgePost("contributor-approvals", {
                operation: "decline",
                organization_id: activeCtx.orgId,
                project_id: projectId,
                request_id: reqEntry.request_id
              }, orgReqOpts(activeCtx));
              if (!isActiveContext(activeCtx) || select.value !== projectId) return;
              var statusEl = byId("admin-contributor-status");
              if (statusEl) statusEl.textContent = "Contributor access request declined.";
              await loadContributorApprovals(activeCtx);
            });
            reqRow.appendChild(declineReqBtn);
          }
          list.appendChild(reqRow);
        });
        var seatsPendingCountEl = byId("admin-seats-pending-count");
        if (seatsPendingCountEl) seatsPendingCountEl.textContent = String(accessRequests.length);
        var seatsCapEl = byId("admin-seats-capacity-summary");
        if (seatsCapEl) seatsCapEl.textContent = String(Number(body.capacity || 0));
        var seatsReqList = byId("admin-seats-requests-list");
        if (seatsReqList) {
          seatsReqList.replaceChildren();
          if (accessRequests.length === 0) {
            var emptyReqLi = doc.createElement("li");
            emptyReqLi.textContent = "No pending Contributor access requests for this repository.";
            seatsReqList.appendChild(emptyReqLi);
          } else {
            accessRequests.forEach(function (reqEntry) {
              if (!reqEntry || !flow.UUID_PATTERN.test(reqEntry.request_id || "") || typeof reqEntry.requester_github_login !== "string") return;
              var mirrorLi = doc.createElement("li");
              mirrorLi.setAttribute("data-seats-request-id", reqEntry.request_id);
              var mirrorLbl = doc.createElement("span");
              mirrorLbl.textContent = "@" + reqEntry.requester_github_login + " · Requested Contributor · " + String(reqEntry.status || "pending");
              mirrorLi.appendChild(mirrorLbl);
              var openRepoBtn = doc.createElement("button");
              openRepoBtn.type = "button";
              openRepoBtn.className = "ds-btn ds-btn-secondary ds-btn-sm";
              openRepoBtn.textContent = "Review in Repositories";
              openRepoBtn.onclick = function () { selectTab("repositories", true); };
              mirrorLi.appendChild(openRepoBtn);
              seatsReqList.appendChild(mirrorLi);
            });
          }
        }
        revokedApprovalsByProject.set(projectId, revokedRows);
        renderAuditSection();
        if (learnedNewLogins) {
          renderRepositoriesSection();
        }
        var capNum = Number(body.capacity || 0);
        var assignedNum = Number(body.assigned || 0);
        var reservedNum = Number(body.reserved || 0);
        var ovCapNum = Number(body.overseer_capacity || 0);
        var ovAssignedNum = Number(body.overseer_assigned || 0);
        var ovReservedNum = Number(body.overseer_reserved || 0);
        if (capacity) {
          if (capNum > 0 || ovCapNum > 0) {
            var openNum = Math.max(0, capNum - assignedNum - reservedNum);
            var capText = assignedNum + " assigned · " + reservedNum + " reserved · " + openNum + " available" +
              (capNum > 0 ? (" (of " + capNum + " paid)") : "");
            if (ovCapNum > 0) {
              capText += " | Observer: " + ovAssignedNum + " assigned · " + ovReservedNum + " reserved · " + Math.max(0, ovCapNum - ovAssignedNum - ovReservedNum) + " available";
            }
            capacity.textContent = capText;
          } else {
            capacity.textContent = "No purchased capacity is available for this repository.";
          }
        }
        repoApprovalsMeta.set(projectId, {
          capacity: capNum,
          assigned: assignedNum,
          reserved: reservedNum,
          overseer_capacity: ovCapNum,
          overseer_assigned: ovAssignedNum,
          overseer_reserved: ovReservedNum
        });
        contributorCursor = flow.UUID_PATTERN.test(body.next || "") ? body.next : null;
        if (more) more.hidden = !contributorCursor;
      } catch (error) {
        if (!isActiveContext(ctx) || select.value !== projectId || (error && error.name === "AbortError")) return;
        if (capacity) capacity.textContent = "Repository approvals could not be loaded.";
      }
    }

    function validateInvitationUrl(rawUrl) {
      if (typeof rawUrl !== "string" || rawUrl.length > 8192) throw new Error("invalid_response");
      var url = new URL(rawUrl);
      var fragment = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : url.hash);
      var invId = url.searchParams.get("invitation_id");
      var invSecret = fragment.get("invitation_secret");
      if (url.protocol !== "https:" || url.username || url.password ||
          !flow.UUID_PATTERN.test(invId || "") || !flow.PKCE_HASH_PATTERN.test(invSecret || "")) {
        throw new Error("invalid_response");
      }
      return url.href;
    }

    async function loadInvitations(ctx, after) {
      if (!isActiveContext(ctx)) return;
      var statusEl = byId("admin-invitations-status");
      var listEl = byId("admin-invitations-list");
      var moreBtn = byId("admin-more-invitations-btn");
      try {
        var res = await edgePost("account-register", Object.assign({
          operation: "invitations",
          organization_id: ctx.orgId
        }, after !== undefined ? { after: after } : {}), orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        var entries = Array.isArray(res.invitations) ? res.invitations : [];
        invitationCursor = res.next !== undefined ? res.next : null;
        if (moreBtn) moreBtn.hidden = invitationCursor === null;
        if (listEl) {
          if (after === undefined) listEl.replaceChildren();
          for (var i = 0; i < entries.length; i++) {
            (function (entry) {
              var li = doc.createElement("li");
              var span = doc.createElement("span");
              var expired = Date.parse(entry.expires_at) <= Date.now();
              span.textContent = "Invite slot #" + entry.slot + " · " +
                (expired ? "Expired" : "Expires " + formatDeviceDate(entry.expires_at));
              var btn = doc.createElement("button");
              btn.type = "button";
              btn.className = "ds-btn ds-btn-ghost ds-btn-sm";
              btn.textContent = "Cancel invitation";
              btn.onclick = withOrgLock(async function (activeCtx) {
                var ok = await requestConfirm("Cancel invitation", "Revoke this pending invitation?");
                if (!ok) return;
                try {
                  await edgePost("account-register", {
                    operation: "revoke_invitation",
                    organization_id: activeCtx.orgId,
                    invitation_id: entry.invitation_id
                  }, orgReqOpts(activeCtx));
                } catch (err) {
                  if (!err || !["invitation_already_accepted", "invitation_not_found"].includes(err.message)) throw err;
                }
                if (!isActiveContext(activeCtx)) return;
                await loadInvitations(activeCtx);
              });
              li.appendChild(span);
              li.appendChild(btn);
              listEl.appendChild(li);
            })(entries[i]);
          }
        }
        if (statusEl) {
          statusEl.textContent = entries.length ? "" : "No pending invitations.";
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (statusEl) statusEl.textContent = "Invitations unavailable right now.";
      }
    }

    async function loadAdminDelegation(ctx) {
      if (!isActiveContext(ctx)) return;
      var listEl = byId("admin-delegation-list");
      var invitesEl = byId("admin-delegation-invites-list");
      var metaEl = byId("admin-delegation-meta");
      var statusEl = byId("admin-delegation-status");
      if (!listEl) return;
      listEl.replaceChildren();
      if (invitesEl) invitesEl.replaceChildren();
      try {
        var res = await edgePost("org-admins", {
          operation: "list",
          organization_id: ctx.orgId
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        adminRevision = Number.isSafeInteger(res.admin_revision) ? res.admin_revision : 0;
        var admins = Array.isArray(res.admins) ? res.admins : [];
        orgAdminsCache = admins.slice();
        if (metaEl) {
          metaEl.textContent = res.actor_role
            ? ("Your organization role: " + res.actor_role)
            : "";
        }
        for (var i = 0; i < admins.length; i++) {
          (function (a) {
            if (a.revoked_at) return;
            var li = doc.createElement("li");
            var span = doc.createElement("span");
            var matchedMember = orgMembersCache.find(function (m) { return m.account_id === a.account_id; });
            var who = (currentUser && a.account_id === currentUser.id)
              ? (extractGitHubHandle(currentUser) + " (You)")
              : (matchedMember ? memberDisplayName(matchedMember) : "Administrator");
            span.textContent = who + " · " + (a.role || "admin");
            li.appendChild(span);
            if (a.role !== "owner") {
              var revBtn = doc.createElement("button");
              revBtn.type = "button";
              revBtn.className = "ds-btn ds-btn-danger ds-btn-sm";
              revBtn.textContent = "Revoke admin";
              revBtn.onclick = withOrgLock(async function (activeCtx) {
                var ok = await requestConfirm("Revoke admin role", "Remove administrator permissions for " + who + "?");
                if (!ok) return;
                try {
                  await edgePost("org-admins", {
                    operation: "revoke",
                    organization_id: activeCtx.orgId,
                    member_account_id: a.account_id,
                    expected_revision: adminRevision
                  }, orgReqOpts(activeCtx));
                  if (!isActiveContext(activeCtx)) return;
                  await loadAdminDelegation(activeCtx);
                } catch (err) {
                  if (!isActiveContext(activeCtx) || isAdminRevocationError(err) || (err && (err.name === "AbortError" || err.status === 401))) throw err;
                  if (isRevisionConflictError(err)) {
                    if (statusEl) statusEl.textContent = "Admin list updated elsewhere; refreshing…";
                    await loadAdminDelegation(activeCtx);
                    return;
                  }
                  if (statusEl) statusEl.textContent = "Could not revoke admin role (" + (err && err.message ? err.message : "error") + ").";
                }
              });
              li.appendChild(revBtn);
            }
            listEl.appendChild(li);
          })(admins[i]);
        }
        renderAuditSection();
        var pendingInvites = Array.isArray(res.pending_invitations) ? res.pending_invitations : [];
        if (invitesEl) {
          for (var j = 0; j < pendingInvites.length; j++) {
            (function (inv) {
              var iLi = doc.createElement("li");
              var iSpan = doc.createElement("span");
              iSpan.textContent = "Pending admin invite";
              var cBtn = doc.createElement("button");
              cBtn.type = "button";
              cBtn.className = "ds-btn ds-btn-ghost ds-btn-sm";
              cBtn.textContent = "Cancel admin invite";
              cBtn.onclick = withOrgLock(async function (activeCtx) {
                var ok = await requestConfirm("Cancel admin invitation", "Revoke this pending administrator invitation?");
                if (!ok) return;
                try {
                  await edgePost("org-admins", {
                    operation: "revoke_invite",
                    organization_id: activeCtx.orgId,
                    invitation_id: inv.invitation_id,
                    expected_revision: adminRevision
                  }, orgReqOpts(activeCtx));
                  if (!isActiveContext(activeCtx)) return;
                  await loadAdminDelegation(activeCtx);
                } catch (err) {
                  if (!isActiveContext(activeCtx) || isAdminRevocationError(err) || (err && (err.name === "AbortError" || err.status === 401))) throw err;
                  if (isRevisionConflictError(err)) {
                    await loadAdminDelegation(activeCtx);
                    return;
                  }
                  if (statusEl) statusEl.textContent = "Could not cancel admin invite.";
                }
              });
              iLi.appendChild(iSpan);
              iLi.appendChild(cBtn);
              invitesEl.appendChild(iLi);
            })(pendingInvites[j]);
          }
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (statusEl) {
          statusEl.textContent = (error && (error.message === "not_found" || error.message === "invalid_request"))
            ? ""
            : "Administrator directory unavailable right now.";
        }
      }
    }

    async function loadPolicyTemplates(ctx) {
      if (!isActiveContext(ctx)) return;
      var srcSelect = byId("admin-template-source-project");
      var dstOrgSelect = byId("admin-template-target-org");
      var auditList = byId("admin-template-audit-list");
      var statusEl = byId("admin-template-status");
      if (srcSelect) {
        srcSelect.replaceChildren();
        for (var i = 0; i < orgProjects.length; i++) {
          var sOpt = doc.createElement("option");
          sOpt.value = orgProjects[i].project_id;
          sOpt.textContent = orgProjects[i].name || orgProjects[i].project_id;
          srcSelect.appendChild(sOpt);
        }
      }
      if (dstOrgSelect) {
        dstOrgSelect.replaceChildren();
        for (var j = 0; j < adminOrgs.length; j++) {
          if (adminOrgs[j].cloud_org_id === ctx.cloudOrgId) continue;
          var dOpt = doc.createElement("option");
          dOpt.value = adminOrgs[j].cloud_org_id;
          dOpt.textContent = orgDisplayName(adminOrgs[j]);
          dstOrgSelect.appendChild(dOpt);
        }
      }
      syncActionStates();
      if (!auditList) return;
      auditList.replaceChildren();
      try {
        var res = await edgePost("policy-templates", {
          operation: "audit_list",
          organization_id: ctx.orgId
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        var entries = Array.isArray(res.audit_entries) ? res.audit_entries : (Array.isArray(res.events) ? res.events : []);
        for (var k = 0; k < entries.length; k++) {
          var li = doc.createElement("li");
          li.textContent = (entries[k].operation || "Policy update") + " · " + (entries[k].target_project_id || entries[k].source_project_id || "");
          auditList.appendChild(li);
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (statusEl && error && error.message !== "not_found") {
          statusEl.textContent = "Policy history unavailable right now.";
        }
      }
    }

    async function loadRecoverySection(ctx) {
      if (!isActiveContext(ctx)) return;
      var summaryEl = byId("admin-recovery-contact-summary");
      var statusEl = byId("admin-recovery-status");
      var selEl = byId("admin-recovery-contact-select");
      try {
        var contactRes = await edgePost("org-recovery", {
          operation: "get_recovery_contact",
          organization_id: ctx.orgId
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        recoveryContact = contactRes.contact_account_id || null;
        recoveryRevision = Number.isSafeInteger(contactRes.revision) ? contactRes.revision : 0;
        populateMemberSelectors();
        if (selEl && recoveryContact && Array.from(selEl.options || []).some(function (o) { return o.value === recoveryContact; })) {
          selEl.value = recoveryContact;
        }
        if (summaryEl) {
          var matched = recoveryContact ? orgMembersCache.find(function (m) { return m.account_id === recoveryContact; }) : null;
          summaryEl.textContent = recoveryContact
            ? ("Current backup recovery contact: " + (matched ? memberDisplayName(matched) : "Designated member"))
            : "No backup recovery contact designated yet.";
        }
        var recStatus = await edgePost("org-recovery", {
          operation: "status",
          organization_id: ctx.orgId
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx)) return;
        if (statusEl && recStatus && recStatus.recovery_request_id) {
          statusEl.textContent = "Recovery verification in progress (" + (recStatus.proof_count || 0) + "/" + (recStatus.required_proofs || 2) + " proofs verified).";
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (summaryEl) {
          summaryEl.textContent = "Backup recovery settings unavailable right now.";
        }
      }
    }

    function renewalTime(value) {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value)) return null;
      var time = Date.parse(value);
      if (!Number.isFinite(time)) return null;
      var date = new Date(time).toISOString();
      return date.slice(0, 19) === value.slice(0, 19) ? date : null;
    }

    function renderRenewalInventory(inventory) {
      var panel = byId("admin-renewal-inventory");
      var statusEl = byId("admin-renewal-status");
      var itemsEl = byId("admin-renewal-items");
      if (!panel || !statusEl || !itemsEl) return;
      itemsEl.replaceChildren();
      itemsEl.hidden = true;
      statusEl.textContent = "";
      panel.hidden = !inventory || inventory.version !== 1;
      if (panel.hidden) return;

      var observedAt = renewalTime(inventory.observed_at);
      if (inventory.status !== "current" || !observedAt || !Array.isArray(inventory.items)
          || inventory.items.length === 0 || inventory.items.length > 4) {
        statusEl.textContent = "Renewal information unavailable.";
        return;
      }

      for (var item of inventory.items) {
        var role = item?.role === "contributor" ? formatSeatRoleLabel("contributor") : item?.role === "overseer" ? formatSeatRoleLabel("overseer") : null;
        var cadence = item?.cadence === "month" ? "Monthly"
          : item?.cadence === "year" ? "Annual"
          : (item?.cadence === "24_month" || item?.cadence === "2_year") ? "24-Month Prepaid" : null;
        if (!role || !cadence || !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
          itemsEl.replaceChildren();
          statusEl.textContent = "Renewal information unavailable.";
          return;
        }

        var lifecycle;
        switch (item.state) {
        case "scheduled":
          var renewsAt = renewalTime(item.renewal_at);
          lifecycle = renewsAt && renewsAt > observedAt
            ? "Renews " + renewsAt.slice(0, 10) + " (UTC)" : "Renewal date unavailable";
          break;
        case "renewal_due":
          var dueAt = renewalTime(item.renewal_at);
          lifecycle = dueAt && dueAt > observedAt
            ? "Renewal due " + dueAt.slice(0, 10) + " (UTC)" : "Renewal due (date unavailable)";
          break;
        case "upcoming_invoice_estimate":
          var estAt = renewalTime(item.renewal_at);
          lifecycle = estAt && estAt > observedAt
            ? "Upcoming invoice estimate " + estAt.slice(0, 10) + " (UTC)" : "Upcoming invoice estimate";
          break;
        case "paid": lifecycle = "Paid"; break;
        case "auto_renew_off": lifecycle = "Auto-renew off"; break;
        case "past_due": lifecycle = "Payment past due"; break;
        case "paused": lifecycle = "Renewal paused"; break;
        case "canceled": lifecycle = "Canceled"; break;
        case "changed": lifecycle = "Upcoming change"; break;
        case "unknown": lifecycle = "Renewal status unknown"; break;
        default: lifecycle = "Renewal date unavailable";
        }
        var row = doc.createElement("li");
        row.textContent = role + " · " + item.quantity + (item.quantity === 1 ? " seat" : " seats")
          + " · " + cadence + " · " + lifecycle;
        itemsEl.appendChild(row);
      }

      var pendingUpgrades = inventory.pending_upgrade_amendments;
      var hasPendingUpgrades = false;
      if (pendingUpgrades !== undefined && pendingUpgrades !== null) {
        if (!Array.isArray(pendingUpgrades) || pendingUpgrades.length > 10) {
          itemsEl.replaceChildren();
          statusEl.textContent = "Renewal information unavailable.";
          return;
        }
        for (var amend of pendingUpgrades) {
          var amendStateLabel = amend?.state === "payment_pending" ? "Payment pending"
            : amend?.state === "payment_verified" ? "Payment verified"
            : amend?.state === "recurring_pending" ? "Recurring update pending"
            : amend?.state === "review_required" ? "Review required" : null;
          if (!amendStateLabel || amend?.from_role !== "overseer" || amend?.to_role !== "contributor"
              || !Number.isSafeInteger(amend.quantity) || amend.quantity < 1
              || amend.one_time_amount_cents !== 3000 || amend.currency !== "usd") {
            itemsEl.replaceChildren();
            statusEl.textContent = "Renewal information unavailable.";
            return;
          }
          var amendRow = doc.createElement("li");
          var amendDate = renewalTime(amend.effective_renewal_at);
          var amendSuffix = amendDate && amendDate > observedAt
            ? " · Effective renewal " + amendDate.slice(0, 10) + " (UTC)" : "";
          amendRow.textContent = "Pending upgrade · Observer to Contributor (" + amend.quantity
            + (amend.quantity === 1 ? " seat" : " seats") + ") · " + formatCents(amend.one_time_amount_cents)
            + " one-time · " + amendStateLabel + amendSuffix;
          itemsEl.appendChild(amendRow);
          hasPendingUpgrades = true;
        }
      }
      itemsEl.hidden = false;

      var invoice = inventory.next_invoice;
      var invoiceLabel = hasPendingUpgrades
        ? "Next invoice estimate pending upgrade completion."
        : "Next invoice amount unavailable.";
      if (!hasPendingUpgrades && invoice?.currency === "usd" && Number.isSafeInteger(invoice.amount_cents) && invoice.amount_cents >= 0) {
        if (invoice.amount_basis === "estimate_before_tax") {
          invoiceLabel = "Estimated next invoice " + formatCents(invoice.amount_cents) + " before applicable tax.";
        } else if (invoice.amount_basis === "verified_total") {
          invoiceLabel = "Verified next invoice total " + formatCents(invoice.amount_cents) + ".";
        }
      }
      statusEl.textContent = invoiceLabel + " Last checked "
        + observedAt.slice(0, 16).replace("T", " ") + " UTC.";
    }

    function renderRepositoryTelemetryAndFirstSync(selectedProj, st, capEntry) {
      var teleBar = byId("admin-repo-telemetry-bar");
      var teleBadge = byId("admin-repo-telemetry-badge");
      var teleVerified = byId("admin-repo-telemetry-verified");
      var syncPanel = byId("admin-repo-first-sync-panel");
      var syncBadge = byId("dm-first-sync-badge");
      var syncHeading = byId("dm-first-sync-heading");
      var syncMsg = byId("dm-first-sync-message");
      var syncCli = byId("dm-first-sync-cli-cmd");
      var syncEvidence = byId("dm-first-sync-evidence");
      var syncRefreshBtn = byId("dm-first-sync-refresh-btn");
      if (!selectedProj) {
        if (teleBar) teleBar.hidden = true;
        if (syncPanel) syncPanel.hidden = true;
        return;
      }
      var rawSnap = repoSnapshotCacheByProject.get(selectedProj.project_id) || null;
      var hzEntry = deriveHorizonEntryFromSnapshot({
        id: selectedProj.project_id,
        name: selectedProj.name || selectedProj.project_id,
        label: selectedProj.name || selectedProj.project_id
      }, rawSnap);
      if (teleBar) {
        teleBar.hidden = false;
        if (typeof teleBar.setAttribute === "function") {
          teleBar.setAttribute("data-telemetry-status", hzEntry.telemetry_status);
        }
      }
      if (teleBadge) {
        teleBadge.className = "ds-badge " + (hzEntry.telemetry_status === "live" ? "ds-badge-success" : "ds-badge-warning");
        teleBadge.textContent = hzEntry.telemetry_label || "Telemetry unavailable";
      }
      if (teleVerified) {
        teleVerified.textContent = hzEntry.last_verified_at
          ? ("Last verified: " + hzEntry.last_verified_at)
          : "Last verified: unavailable";
      }
      var granted = Boolean(st && st.backend_authorized === true);
      var observerAuth = Boolean(st && st.darkmatter_authorized === true);
      var paidCap = Number(capEntry && capEntry.capacity || 0) + Number(capEntry && capEntry.overseer_capacity || 0);
      var paidAssigned = granted || observerAuth;
      if (paidAssigned || paidCap > 0) {
        var upsellCard = byId("dm-pro-upsell-settings");
        if (upsellCard) upsellCard.hidden = true;
      }
      if (!syncPanel || !darkmatterApi || typeof darkmatterApi.classifyWorkspaceEmptyState !== "function") return;
      var wsState = darkmatterApi.classifyWorkspaceEmptyState({
        snapshot: rawSnap,
        repositorySlug: selectedProj.name || selectedProj.project_id,
        paidAssigned: paidAssigned,
        backendAuthorized: granted,
        darkmatterAuthorized: observerAuth,
        enrolled: true,
        hasGitHistory: Boolean(selectedProj.head_sha || selectedProj.default_branch || selectedProj.name),
        gitHeadSha: selectedProj.head_sha || "",
        defaultBranch: selectedProj.default_branch || "",
        errorCode: (st && st.error_code) || (rawSnap && rawSnap.error_code) || "",
        identityState: accountSnapshot && accountSnapshot.identity_state ? accountSnapshot.identity_state : "",
        authorizationState: st && st.authorization_state ? st.authorization_state : "",
        wrongAccount: Boolean(st && st.wrong_account === true),
        permissionDenied: Boolean((st && st.permission_denied === true) || (!paidAssigned && contributorOnlyMode)),
        firstSyncCompleted: Boolean(st && st.first_sync_completed === true),
        lastSyncedAt: (st && st.last_synced_at) || ""
      });
      syncPanel.hidden = false;
      if (typeof syncPanel.setAttribute === "function") {
        syncPanel.setAttribute("data-workspace-sync-state", wsState.state);
      }
      if (syncBadge) {
        syncBadge.className = "ds-badge " + (wsState.state === "synced_active" ? "ds-badge-success" : "ds-badge-warning");
        syncBadge.textContent = wsState.badge;
      }
      if (syncHeading) syncHeading.textContent = wsState.heading;
      if (syncMsg) {
        syncMsg.textContent = wsState.nextAction
          ? (wsState.summary + " " + wsState.nextAction)
          : wsState.summary;
      }
      if (syncCli) {
        syncCli.hidden = !wsState.cliCommand;
        syncCli.textContent = wsState.cliCommand || "";
      }
      if (syncRefreshBtn) syncRefreshBtn.textContent = wsState.verifyActionLabel || "Verify / Refresh";
      if (syncEvidence) {
        if (wsState.hasRevisionEvidence && wsState.latestRevision) {
          syncEvidence.hidden = false;
          syncEvidence.textContent = "Latest synced revision: " +
            (wsState.latestRevision.revision || "recorded") +
            " · " + wsState.latestRevision.eventCount + " " + (wsState.latestRevision.eventCount === 1 ? "event" : "events") +
            " · " + wsState.latestRevision.summary;
        } else {
          syncEvidence.hidden = true;
          syncEvidence.textContent = "";
        }
      }
    }

    async function refreshWorkspaceSyncState(projectId) {
      var targetId = projectId || selectedRepoProjectId || (orgProjects[0] && orgProjects[0].project_id);
      if (!targetId || !session) return null;
      var orgId = activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : await resolveDarkmatterOrganizationId(targetId, {
        sessionEpoch: sessionEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      });
      if (!orgId) return null;
      try {
        var snap = await edgePost("repo-snapshot", {
          version: 1,
          organization_id: orgId,
          project_id: targetId
        }, {
          sessionEpoch: sessionEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        });
        repoSnapshotCacheByProject.set(targetId, snap);
        renderRepositoryDetailPane();
        return snap;
      } catch (err) {
        if (err && err.name === "AbortError") throw err;
        var errSnap = {
          unavailable: true,
          error_code: (err && (err.code || err.message)) || "sync_failure",
          source: { mode: "cloud", repository: resolveProjectLabel(targetId), freshness: "unavailable", read_only: true }
        };
        repoSnapshotCacheByProject.set(targetId, errSnap);
        renderRepositoryDetailPane();
        renderSupportReceiptPanels({ stage: "workspace_sync", category: err && err.supportReceipt ? err.supportReceipt.category : "sync_failure", status: "unavailable" });
        return errSnap;
      }
    }

    function renderBillingLifecycleCard(state) {
      var card = byId("admin-billing-lifecycle-card");
      if (!card) return null;
      var view = deriveBillingLifecycleView(state, d.nowSec ? nowSec() * 1000 : Date.now());
      card.hidden = !view.visible;
      if (typeof card.setAttribute === "function") {
        card.setAttribute("data-lifecycle-state", view.state);
      }
      var badge = byId("admin-billing-lifecycle-badge");
      if (badge) {
        badge.className = "ds-badge " + (view.state === "active_renewing" ? "ds-badge-success" : "ds-badge-warning");
        badge.textContent = view.badge;
      }
      var heading = byId("admin-billing-lifecycle-heading");
      if (heading) heading.textContent = view.heading;
      var summary = byId("admin-billing-lifecycle-summary");
      if (summary) summary.textContent = view.summary;
      var nextInv = byId("admin-billing-next-invoice-note");
      if (nextInv) nextInv.textContent = view.nextInvoiceNote;
      var retention = byId("admin-billing-retention-note");
      if (retention) retention.textContent = view.retentionNote;
      var undoBtn = byId("admin-billing-undo-cancel-btn");
      if (undoBtn) undoBtn.hidden = !view.canUndoCancellation;
      var resubBtn = byId("admin-billing-resubscribe-btn");
      if (resubBtn) resubBtn.hidden = !view.canResubscribe;
      return view;
    }

    function computeCurrentSupportReceipt(overrides) {
      var ov = overrides && typeof overrides === "object" ? overrides : {};
      var inferredCategory = ov.category || (lastSupportReceipt && lastSupportReceipt.category) || null;
      var inferredStatus = ov.status || (lastSupportReceipt && lastSupportReceipt.status) ||
        (billingStateSnapshot && billingStateSnapshot.status) ||
        (accountSnapshot && accountSnapshot.status) || "unknown";
      if (!inferredCategory) {
        if (accountSnapshot && accountSnapshot.identity_state === "stepup_required") {
          inferredCategory = "identity_mismatch";
        } else if (pendingBillingOrder || onboardingState.reconcileState === "pending") {
          inferredCategory = "payment_pending";
        } else if (billingStateSnapshot && (
          (Number(billingStateSnapshot.available_contributor_capacity || 0) > 0 && Number(billingStateSnapshot.assigned_contributor_capacity || 0) === 0) ||
          (Number(billingStateSnapshot.available_overseer_capacity || 0) > 0 && Number(billingStateSnapshot.assigned_overseer_capacity || 0) === 0)
        )) {
          inferredCategory = "capacity_unassigned";
        } else if (onboardingState.reconcileState === "failed" || onboardingState.reconcileState === "unknown") {
          inferredCategory = "sync_failure";
        } else {
          inferredCategory = "healthy";
        }
      }
      return buildClientSupportReceipt({
        serverReceipt: ov.serverReceipt || lastSupportReceipt,
        serverReference: ov.serverReference || lastSupportReference,
        stage: ov.stage || "billing_settings",
        category: inferredCategory,
        status: inferredStatus,
        assetRelease: flow && flow.ASSET_RELEASE ? flow.ASSET_RELEASE : "unknown",
        timestamp: new Date(d.nowSec ? nowSec() * 1000 : Date.now()).toISOString()
      });
    }

    function renderSupportReceiptPanels(overrides) {
      var billReceipt = computeCurrentSupportReceipt(Object.assign({ stage: "billing_settings" }, overrides || {}));
      var acctReceipt = computeCurrentSupportReceipt(Object.assign({ stage: "account_settings" }, overrides || {}));

      var billSummary = byId("admin-support-receipt-summary");
      var billAction = byId("admin-support-receipt-action");
      var billText = byId("admin-support-receipt-text");
      if (billSummary) billSummary.textContent = "Category: " + billReceipt.category + " · Ref: " + billReceipt.reference_id;
      if (billAction) billAction.textContent = billReceipt.recovery_action;
      if (billText) billText.textContent = billReceipt.copyable_text;

      var acctSummary = byId("admin-account-support-receipt-summary");
      var acctAction = byId("admin-account-support-receipt-action");
      var acctText = byId("admin-account-support-receipt-text");
      if (acctSummary) acctSummary.textContent = "Category: " + acctReceipt.category + " · Ref: " + acctReceipt.reference_id;
      if (acctAction) acctAction.textContent = acctReceipt.recovery_action;
      if (acctText) acctText.textContent = acctReceipt.copyable_text;
      return billReceipt;
    }

    function renderPollingSupportReceipt(overrides) {
      var box = byId("dm-onboard-poll-support-box");
      if (!box) return null;
      var receipt = computeCurrentSupportReceipt(Object.assign({ stage: "pending_activation" }, overrides || {}));
      box.hidden = false;
      var catEl = byId("dm-onboard-poll-support-category");
      var refEl = byId("dm-onboard-poll-support-ref");
      var actEl = byId("dm-onboard-poll-support-action");
      var txtEl = byId("dm-onboard-poll-support-text");
      if (catEl) catEl.textContent = "Diagnostic stage: " + receipt.category;
      if (refEl) refEl.textContent = "Support reference: " + receipt.reference_id;
      if (actEl) actEl.textContent = receipt.recovery_action;
      if (txtEl) txtEl.textContent = receipt.copyable_text;
      renderSupportReceiptPanels({ stage: "billing_settings", serverReceipt: overrides && overrides.serverReceipt, serverReference: overrides && overrides.serverReference, category: receipt.category, status: receipt.status });
      return receipt;
    }

    async function loadBillingSection(ctx) {
      if (!isActiveContext(ctx)) return;
      var statusEl = byId("admin-billing-status");
      var detailEl = byId("admin-billing-detail");
      var metaList = byId("admin-billing-meta-list");
      var cadenceEl = byId("admin-billing-cadence");
      var seatsEl = byId("admin-billing-seats");
      var renewalEl = byId("admin-billing-renewal");
      var pendingBox = byId("admin-pending-order-box");
      var pendingSummary = byId("admin-pending-order-summary");
      var memberSelect = byId("admin-assign-member-select");
      var moreMembersBtn = byId("admin-more-billing-members-btn");
      var fetchToken = beginBillingFetch(ctx.orgId);

      try {
        var state = await edgePost("billing-manage", {
          action: "status",
          organization_id: ctx.orgId
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx) || !commitBillingSnapshot(fetchToken, state)) return;

        var cadenceLabel = (state.cadence === "24_month" || state.cadence === "2_year") ? "24-Month Prepaid"
          : state.cadence === "year" ? "Annual" : state.cadence === "month" ? "Monthly" : "None";
        var untilLabel = typeof state.paid_until === "string" && Number.isFinite(Date.parse(state.paid_until))
          ? new Date(state.paid_until).toISOString().slice(0, 10)
          : "Not set";
        var hasSeats = Boolean(state.quantity || state.overseer_quantity);
        var expired = state.status === "expired" || state.status === "canceled" ||
          (state.paid_until && Date.parse(state.paid_until) <= nowSec() * 1000);
        if (statusEl) {
          if (state.risk_hold) statusEl.textContent = "Review your payment method in Manage Subscription.";
          else if (expired) statusEl.textContent = "This subscription has ended. Renew to restore hosted access.";
          else if (pendingBillingOrder) statusEl.textContent = "A subscription change is pending.";
          else statusEl.textContent = hasSeats ? "Your Darkmatter subscription is active." : "No active repository subscription yet.";
        }
        if (metaList) metaList.hidden = !hasSeats;
        if (cadenceEl) cadenceEl.textContent = cadenceLabel;
        if (seatsEl) seatsEl.textContent = (state.quantity || 0) + " Contributor · " + (state.overseer_quantity || 0) + " Observer";
        if (renewalEl) renewalEl.textContent = untilLabel;
        renderCapacityPlanBox(state);
        renderRenewalInventory(state.renewal_inventory);
        renderBillingLifecycleCard(state);
        renderSupportReceiptPanels({
          stage: "billing_settings",
          serverReceipt: state.support_receipt || null,
          serverReference: state.support_reference || null,
          status: state.status || "unknown"
        });

        var capWrap = byId("admin-billing-capacities-wrap");
        var capTbody = byId("admin-billing-capacities");
        if (capWrap && capTbody) {
          capTbody.replaceChildren();
          if (lastCapacities.length > 0) {
            for (var cIdx = 0; cIdx < lastCapacities.length; cIdx++) {
              var capItem = lastCapacities[cIdx];
              var cTr = doc.createElement("tr");
              var cTdRepo = doc.createElement("td");
              cTdRepo.className = "ds-mono";
              cTdRepo.textContent = resolveProjectLabel(capItem.project_id);
              var cTdAssigned = doc.createElement("td");
              cTdAssigned.className = "ds-tabular";
              cTdAssigned.textContent = String(capItem.assigned || 0);
              var cTdCap = doc.createElement("td");
              cTdCap.className = "ds-tabular";
              cTdCap.textContent = String(capItem.capacity || 0) + (capItem.capacity === 1 ? " seat" : " seats");
              if (capItem.overseer_capacity) {
                cTdAssigned.textContent += " Contributor · " + (capItem.overseer_assigned || 0) + " Observer";
                cTdCap.textContent = (capItem.capacity || 0) + " Contributor · " + capItem.overseer_capacity + " Observer";
              }
              cTr.appendChild(cTdRepo);
              cTr.appendChild(cTdAssigned);
              cTr.appendChild(cTdCap);
              capTbody.appendChild(cTr);
            }
            capWrap.hidden = false;
          } else {
            capWrap.hidden = true;
          }
        }

        if (pendingBox && pendingSummary) {
          if (state.monthly_seat_upgrade && ["payment_pending", "payment_verified", "recurring_verified", "review_required", "applied"].includes(state.monthly_seat_upgrade.status)) {
            pendingSummary.textContent = monthlyUpgradeStatus(state.monthly_seat_upgrade);
            pendingBox.hidden = false;
          } else if (pendingBillingOrder && pendingBillingOrder.order_id) {
            pendingSummary.textContent = "Pending subscription change (" + (pendingBillingOrder.status || "pending") + ").";
            pendingBox.hidden = false;
          } else {
            pendingBox.hidden = true;
          }
        }
        var resWrap = byId("admin-billing-reservations-wrap");
        var resTbody = byId("admin-billing-reservations");
        if (resWrap && resTbody) {
          resTbody.replaceChildren();
          var resList = Array.isArray(state.reservations) ? state.reservations : [];
          if (resList.length > 0) {
            for (var rIdx = 0; rIdx < resList.length; rIdx++) {
              var rEntry = resList[rIdx];
              var rTr = doc.createElement("tr");
              var rTdStatus = doc.createElement("td");
              rTdStatus.textContent = String(rEntry.status || "available");
              var rTdBound = doc.createElement("td");
              rTdBound.className = "ds-mono";
              rTdBound.textContent = rEntry.bound_repository || (rEntry.bound_repo_id ? resolveProjectLabel(rEntry.bound_repo_id) : "Unbound (available)");
              var rTdSeats = doc.createElement("td");
              rTdSeats.className = "ds-tabular";
              rTdSeats.textContent = String(rEntry.capacity || 0) + (rEntry.capacity === 1 ? " seat" : " seats");
              var rTdValid = doc.createElement("td");
              rTdValid.className = "ds-tabular";
              rTdValid.textContent = typeof rEntry.valid_until === "string" && Number.isFinite(Date.parse(rEntry.valid_until))
                ? new Date(rEntry.valid_until).toISOString().slice(0, 10)
                : "Not set";
              rTr.appendChild(rTdStatus);
              rTr.appendChild(rTdBound);
              rTr.appendChild(rTdSeats);
              rTr.appendChild(rTdValid);
              resTbody.appendChild(rTr);
            }
            resWrap.hidden = false;
          } else {
            resWrap.hidden = true;
          }
        }
        if (detailEl) detailEl.textContent = "";
        syncBillingOverseerResumeCard(state);

        if (memberSelect) {
          memberSelect.replaceChildren();
          var mRes = await edgePost("billing-manage", {
            action: "members",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          var mList = Array.isArray(mRes.members) ? mRes.members : [];
          for (var i = 0; i < mList.length; i++) {
            var opt = doc.createElement("option");
            opt.value = mList[i].account_id;
            opt.textContent = memberDisplayName(mList[i]);
            memberSelect.appendChild(opt);
          }
          billingMemberCursor = mRes.next || null;
          if (moreMembersBtn) moreMembersBtn.hidden = !billingMemberCursor;
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (fetchToken.requestGeneration < (billingGenerationByOrg.get(ctx.orgId) || 0) ||
            (billingCommittedGenerationByOrg.get(ctx.orgId) || 0) >= fetchToken.requestGeneration) {
          return;
        }
        billingStateSnapshot = null;
        billingStateOrgId = null;
        billingReady = false;
        lastCapacities = [];
        pendingBillingOrder = null;
        if (pendingBox) pendingBox.hidden = true;
        if (metaList) metaList.hidden = true;
        renderRenewalInventory(null);
        var code = error && error.message ? error.message : "billing_not_configured";
        if (statusEl) {
          statusEl.textContent = (code === "billing_not_configured" || code === "live_sale_disabled")
            ? "Billing checkout is currently restricted on this environment."
            : "Subscription status unavailable right now.";
        }
        var capWrapErr = byId("admin-billing-capacities-wrap");
        if (capWrapErr) capWrapErr.hidden = true;
      }
      if (!isActiveContext(ctx)) return;
      billingSectionLoaded = true;
      renderOverviewSection();
      renderRepositoriesSection();
      syncActionStates();
    }

    async function loadDevices(ctx) {
      if (!isActiveContext(ctx)) return;
      var myDevGen = ++devicesGeneration;
      var statusEl = byId("admin-devices-status");
      var listEl = byId("admin-devices-list");
      if (statusEl) statusEl.textContent = "Loading enrolled devices…";
      if (listEl) listEl.replaceChildren();
      try {
        var adminMode = true;
        var res;
        try {
          res = await edgePost("device-keys", {
            action: "admin_list",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx));
        } catch (adminErr) {
          if ((adminErr && adminErr.name === "AbortError") || !isActiveContext(ctx) || myDevGen !== devicesGeneration) return;
          if (adminErr && adminErr.message === "invalid_request") {
            adminMode = false;
            res = await edgePost("device-keys", {}, orgReqOpts(ctx));
          } else {
            throw adminErr;
          }
        }
        if (!isActiveContext(ctx) || myDevGen !== devicesGeneration) return;
        if (!res || res.version !== 1 || (res.status !== "keys" && res.status !== "org_devices") ||
            (!adminMode && res.account_id !== ctx.actor) ||
            !Array.isArray(res.device_keys) || res.device_keys.length > 500) {
          throw new Error("invalid_response");
        }
        var seen = new Set();
        var rows = [];
        var relayRows = [];
        for (var i = 0; i < res.device_keys.length; i++) {
          (function (key) {
            if (!key || typeof key !== "object" || !flow.UUID_PATTERN.test(key.device_key_id || "") ||
                seen.has(key.device_key_id) || !flow.PKCE_HASH_PATTERN.test(key.jkt || "") ||
                typeof key.label !== "string" || key.label.length > 128) {
              throw new Error("invalid_response");
            }
            seen.add(key.device_key_id);
            var isRelay = key.key_purpose === "sdlc_relay";
            var li = doc.createElement("li");
            var span = doc.createElement("span");
            var label = key.label || (isRelay ? "SDLC relay key" : "CLI device");
            var text = label + (isRelay ? " [sdlc_relay · sdlc:ingest]" : "") +
              " · Enrolled " + formatDeviceDate(key.enrolled_at) +
              " · Last active " + (key.last_seen_at == null ? "never" : formatDeviceDate(key.last_seen_at)) +
              (key.enrolled_aal === "aal2" ? " · MFA verified" : "");
            if (isRelay && key.bound_repo_id) {
              text += " · Repo " + String(key.bound_repo_id);
            }
            if (isRelay && key.bound_connector_id) {
              text += " · Connector " + String(key.bound_connector_id);
            }
            if (key.revoked_at !== null && key.revoked_at !== undefined) {
              text += " · Revoked " + formatDeviceDate(key.revoked_at);
            }
            span.textContent = text;
            li.appendChild(span);

            if ((key.revoked_at === null || key.revoked_at === undefined) && key.status !== "revoked") {
              var btn = doc.createElement("button");
              btn.type = "button";
              btn.className = "ds-btn ds-btn-danger ds-btn-sm";
              btn.textContent = isRelay ? "Revoke relay key" : "Revoke device";
              btn.onclick = async function () {
                if (!isActiveContext(ctx) || myDevGen !== devicesGeneration) return;
                var ok = await requestConfirm(
                  isRelay ? "Revoke SDLC relay key" : "Revoke CLI device",
                  "Revoke \"" + label + "\"? It will immediately lose Darkmatter access."
                );
                if (!ok) return;
                if (!isActiveContext(ctx) || myDevGen !== devicesGeneration) return;
                devicesGeneration++;
                if (statusEl) statusEl.textContent = "Revoking device…";
                try {
                  var revRes = await edgePost("device-revoke", adminMode ? {
                    action: "admin_revoke",
                    organization_id: ctx.orgId,
                    device_key_id: key.device_key_id
                  } : {
                    action: "revoke_key",
                    device_key_id: key.device_key_id
                  }, orgReqOpts(ctx));
                  if (!isActiveContext(ctx)) return;
                  if (revRes.status !== "device_revoked") throw new Error("invalid_response");
                  if (statusEl) statusEl.textContent = isRelay ? "Relay key revoked." : "Device revoked.";
                  await loadDevices(ctx);
                } catch (err) {
                  if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
                  if (isAdminRevocationError(err)) {
                    handleOrgAccessRevoked(ctx, err.message);
                    return;
                  }
                  if (statusEl) statusEl.textContent = "Could not revoke device.";
                }
              };
              li.appendChild(btn);
            }
            if (isRelay) {
              relayRows.push(li);
            } else {
              rows.push(li);
            }
          })(res.device_keys[i]);
        }
        if (!isActiveContext(ctx) || myDevGen !== devicesGeneration) return;
        if (listEl) listEl.replaceChildren.apply(listEl, rows);
        var relayListEl = byId("admin-sdlc-relays-list");
        if (relayListEl) relayListEl.replaceChildren.apply(relayListEl, relayRows);
        if (statusEl) {
          statusEl.textContent = rows.length ? "" : "No CLI devices enrolled yet.";
        }
      } catch (error) {
        if ((error && error.name === "AbortError") || !isActiveContext(ctx) || myDevGen !== devicesGeneration) return;
        if (isAdminRevocationError(error)) {
          handleOrgAccessRevoked(ctx, error.message);
          return;
        }
        if (statusEl) statusEl.textContent = "CLI device list unavailable right now.";
      }
    }

    async function loadSdlcConnectors(ctx) {
      if (!isActiveContext(ctx)) return;
      var repoSelect = byId("admin-sdlc-repo-select");
      var statusEl = byId("admin-sdlc-status");
      var extListEl = byId("admin-sdlc-extensions-list");
      var webhookListEl = byId("admin-sdlc-webhooks-list");
      var registerBtn = byId("admin-sdlc-register-btn");
      var refreshBtn = byId("admin-sdlc-refresh-btn");
      if (!repoSelect || !extListEl) return;

      var repos = Array.isArray(orgProjects) ? orgProjects : [];
      var prevSel = repoSelect.value;
      repoSelect.replaceChildren();
      for (var rIdx = 0; rIdx < repos.length; rIdx++) {
        var rItem = repos[rIdx];
        var pid = typeof rItem === "string" ? rItem : String((rItem && (rItem.project_id || rItem.id || rItem.repo_id)) || "");
        if (!pid) continue;
        var opt = doc.createElement("option");
        opt.value = pid;
        opt.textContent = pid;
        repoSelect.appendChild(opt);
      }
      if (prevSel && Array.from(repoSelect.options).some(function (o) { return o.value === prevSel; })) {
        repoSelect.value = prevSel;
      }
      var chosenRepo = repoSelect.value || "";
      if (!chosenRepo) {
        if (statusEl) statusEl.textContent = "Connect a repository to manage SDLC connectors.";
        extListEl.replaceChildren();
        if (webhookListEl) webhookListEl.replaceChildren();
        return;
      }

      async function refreshSelected() {
        if (!isActiveContext(ctx)) return;
        var repoId = repoSelect.value || "";
        if (!repoId) return;
        if (statusEl) statusEl.textContent = "Loading SDLC connectors...";
        try {
          var extRes = await edgePost("sdlc-connectors", {
            version: 1,
            action: "list_extensions",
            organization_id: ctx.orgId,
            project_id: repoId
          }, orgReqOpts(ctx));
          var whRes = await edgePost("sdlc-connectors", {
            version: 1,
            action: "list_webhook_endpoints",
            organization_id: ctx.orgId,
            project_id: repoId
          }, orgReqOpts(ctx)).catch(function () { return { endpoints: [] }; });
          var syncRes = await edgePost("sdlc-connectors", {
            version: 1,
            action: "list_sync_states",
            organization_id: ctx.orgId,
            project_id: repoId
          }, orgReqOpts(ctx)).catch(function () { return { sync_states: [] }; });
          if (!isActiveContext(ctx)) return;

          var syncByExt = new Map();
          var syncItems = Array.isArray(syncRes && syncRes.sync_states) ? syncRes.sync_states : [];
          for (var sIdx = 0; sIdx < syncItems.length; sIdx++) {
            var st = syncItems[sIdx];
            if (st && st.extension_id) syncByExt.set(st.extension_id, st);
          }

          var exts = Array.isArray(extRes && extRes.items) ? extRes.items : [];
          var extNodes = [];
          for (var eIdx = 0; eIdx < exts.length; eIdx++) {
            var ext = exts[eIdx];
            if (!ext || typeof ext !== "object") continue;
            var li = doc.createElement("li");
            var sp = doc.createElement("span");
            var syncInfo = syncByExt.get(ext.extension_id);
            var syncTag = syncInfo
              ? (" · sync: " + String(syncInfo.sync_status || "idle") + (Number(syncInfo.quarantined_errors || 0) > 0 ? " (quarantined: " + Number(syncInfo.quarantined_errors) + ")" : ""))
              : "";
            sp.textContent = String(ext.extension_id || "") + " (" + String(ext.extension_kind || "") + " · " + String(ext.ingest_mode || "") + ")" + (ext.enabled === false ? " · disabled" : " · enabled") + syncTag;
            li.appendChild(sp);
            extNodes.push(li);
          }
          extListEl.replaceChildren.apply(extListEl, extNodes);

          if (webhookListEl) {
            var eps = Array.isArray(whRes && whRes.endpoints) ? whRes.endpoints : [];
            var epNodes = [];
            for (var wIdx = 0; wIdx < eps.length; wIdx++) {
              var ep = eps[wIdx];
              if (!ep || typeof ep !== "object") continue;
              var wli = doc.createElement("li");
              var wsp = doc.createElement("span");
              wsp.textContent = "Webhook · " + String(ep.extension_id || "") + " (" + String(ep.provider || "") + ")" + (ep.has_previous_secret ? " · dual-secret rotation active" : "");
              wli.appendChild(wsp);
              epNodes.push(wli);
            }
            webhookListEl.replaceChildren.apply(webhookListEl, epNodes);
          }
          if (statusEl) {
            statusEl.textContent = extNodes.length ? (extNodes.length + " connector(s) registered. Observations never grant readiness.") : "No SDLC connectors registered for this repository yet.";
          }
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
          if (statusEl) statusEl.textContent = "SDLC connector list unavailable right now.";
        }
      }

      repoSelect.onchange = function () { refreshSelected(); };
      if (refreshBtn) refreshBtn.onclick = function () { refreshSelected(); };
      if (registerBtn) {
        registerBtn.onclick = async function () {
          if (!isActiveContext(ctx)) return;
          var extIdEl = byId("admin-sdlc-ext-id");
          var kindEl = byId("admin-sdlc-ext-kind");
          var modeEl = byId("admin-sdlc-ingest-mode");
          var extId = extIdEl ? String(extIdEl.value || "").trim().toLowerCase() : "";
          var extKind = kindEl ? String(kindEl.value || "ci") : "ci";
          var ingestMode = modeEl ? String(modeEl.value || "signed_push_relay") : "signed_push_relay";
          var repoId = repoSelect.value || "";
          if (!/^[a-z0-9][a-z0-9._-]{1,63}$/.test(extId) || !repoId) {
            if (statusEl) statusEl.textContent = "Enter a valid lowercase extension ID (2 to 64 characters).";
            return;
          }
          if (statusEl) statusEl.textContent = "Registering connector with two-factor step-up verification...";
          try {
            await edgePost("sdlc-connectors", {
              version: 1,
              action: "register",
              organization_id: ctx.orgId,
              project_id: repoId,
              extension_id: extId,
              extension_kind: extKind,
              ingest_mode: ingestMode,
              enabled: true
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            if (extIdEl) extIdEl.value = "";
            if (statusEl) statusEl.textContent = "Connector registered.";
            await refreshSelected();
          } catch (err) {
            if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
            var code = String((err && err.message) || "");
            if (code === "mfa_step_up_required" || code === "aal2_step_up_required") {
              if (statusEl) statusEl.textContent = "Two-factor step-up verification is required to register SDLC connectors.";
              return;
            }
            if (statusEl) statusEl.textContent = "Could not register SDLC connector.";
          }
        };
      }
      await refreshSelected();
    }

    async function loadFleetDeliveryBridge(ctx) {
      if (!isActiveContext(ctx)) return;
      var repoSelect = byId("admin-fleet-delivery-repo-select");
      var statusEl = byId("admin-fleet-delivery-status");
      var groupsListEl = byId("admin-fleet-groups-list");
      var routesListEl = byId("admin-notification-routes-list");
      var refreshBtn = byId("admin-fleet-delivery-refresh-btn");
      var estopBtn = byId("admin-delivery-estop-btn");
      if (!repoSelect || !statusEl) return;

      var repos = Array.isArray(orgProjects) ? orgProjects : [];
      var prevSel = repoSelect.value;
      repoSelect.replaceChildren();
      for (var rIdx = 0; rIdx < repos.length; rIdx++) {
        var rItem = repos[rIdx];
        var pid = typeof rItem === "string" ? rItem : String((rItem && (rItem.project_id || rItem.id || rItem.repo_id)) || "");
        if (!pid) continue;
        var opt = doc.createElement("option");
        opt.value = pid;
        opt.textContent = pid;
        repoSelect.appendChild(opt);
      }
      if (prevSel && Array.from(repoSelect.options).some(function (o) { return o.value === prevSel; })) {
        repoSelect.value = prevSel;
      }

      async function refreshPanel() {
        if (!isActiveContext(ctx)) return;
        var repoId = repoSelect.value || "";
        statusEl.textContent = "Loading fleet, delivery policy, and notification routes...";
        try {
          var groupsRes = await edgePost("fleet-overview", {
            version: 1,
            action: "list_groups",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { groups: [] }; });
          var routesRes = await edgePost("notifications-bridge", {
            version: 1,
            action: "list_notification_routes",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { routes: [] }; });
          var policyRes = repoId
            ? await edgePost("delivery-control", {
                version: 1,
                action: "get_policy",
                organization_id: ctx.orgId,
                project_id: repoId,
                environment: "production"
              }, orgReqOpts(ctx)).catch(function () { return { delivery_mode: "observe_only", emergency_stop: false }; })
            : { delivery_mode: "observe_only", emergency_stop: false };
          if (!isActiveContext(ctx)) return;

          if (groupsListEl) {
            var groups = Array.isArray(groupsRes && groupsRes.groups) ? groupsRes.groups : [];
            var gNodes = [];
            for (var gIdx = 0; gIdx < groups.length; gIdx++) {
              var g = groups[gIdx];
              if (!g || typeof g !== "object") continue;
              var gli = doc.createElement("li");
              var gsp = doc.createElement("span");
              gsp.textContent = "Group · " + String(g.display_name || g.group_id || "") + " (" + String(g.stack_kind || "product_stack") + ")";
              gli.appendChild(gsp);
              gNodes.push(gli);
            }
            groupsListEl.replaceChildren.apply(groupsListEl, gNodes);
          }
          if (routesListEl) {
            var routes = Array.isArray(routesRes && routesRes.routes) ? routesRes.routes : [];
            var rNodes = [];
            for (var nIdx = 0; nIdx < routes.length; nIdx++) {
              var rt = routes[nIdx];
              if (!rt || typeof rt !== "object") continue;
              var rli = doc.createElement("li");
              var rsp = doc.createElement("span");
              rsp.textContent = "Route · " + String(rt.display_name || rt.route_id || "") + " (" + String(rt.channel_kind || "") + " · " + String(rt.target_host || "") + ")";
              rli.appendChild(rsp);
              rNodes.push(rli);
            }
            routesListEl.replaceChildren.apply(routesListEl, rNodes);
          }
          var modeLabel = String((policyRes && policyRes.delivery_mode) || "observe_only");
          var stopLabel = policyRes && policyRes.emergency_stop ? " · EMERGENCY STOP ACTIVE" : "";
          statusEl.textContent = "Delivery mode: " + modeLabel + stopLabel + ". Hosted observations never grant readiness.";
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
          statusEl.textContent = "Fleet and delivery summary unavailable right now.";
        }
      }

      repoSelect.onchange = function () { refreshPanel(); };
      if (refreshBtn) refreshBtn.onclick = function () { refreshPanel(); };
      if (estopBtn) {
        estopBtn.onclick = async function () {
          if (!isActiveContext(ctx)) return;
          var repoId = repoSelect.value || "";
          if (!repoId) return;
          statusEl.textContent = "Engaging delivery emergency stop with two-factor verification...";
          try {
            await edgePost("delivery-control", {
              version: 1,
              action: "set_emergency_stop",
              organization_id: ctx.orgId,
              project_id: repoId,
              environment: "production",
              emergency_stop: true,
              reason: "operator_console_kill_switch"
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            await refreshPanel();
          } catch (err) {
            if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
            var code = String((err && err.message) || "");
            if (code === "mfa_step_up_required" || code === "aal2_step_up_required") {
              statusEl.textContent = "Two-factor step-up verification is required to engage emergency stop.";
              return;
            }
            statusEl.textContent = "Could not update emergency stop state.";
          }
        };
      }
      await refreshPanel();
    }

    async function loadFinOpsIAMBroker(ctx) {
      if (!isActiveContext(ctx)) return;
      var statusEl = byId("admin-finops-iam-status");
      var packsListEl = byId("admin-compliance-packs-list");
      var idpsListEl = byId("admin-enterprise-idps-list");
      var issuersListEl = byId("admin-identity-issuers-list");
      var refreshBtn = byId("admin-finops-iam-refresh-btn");
      if (!statusEl) return;

      async function refreshPanel() {
        if (!isActiveContext(ctx)) return;
        statusEl.textContent = "Loading FinOps ledger, compliance vault, enterprise IAM, and identity broker...";
        try {
          var ledgerRes = await edgePost("finops-compliance", {
            version: 1,
            action: "query_finops_ledger",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { total_org_spend_microusd: 0, suppressed_cohort_count: 0 }; });
          var vaultRes = await edgePost("finops-compliance", {
            version: 1,
            action: "read_compliance_vault",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { packs: [] }; });
          var idpsRes = await edgePost("enterprise-iam", {
            version: 1,
            action: "list_idp_configs",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { idps: [] }; });
          var issuersRes = await edgePost("identity-broker", {
            version: 1,
            action: "list_outbound_issuers",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { issuers: [] }; });
          if (!isActiveContext(ctx)) return;

          if (packsListEl) {
            var packs = Array.isArray(vaultRes && vaultRes.packs) ? vaultRes.packs : [];
            var pNodes = [];
            for (var pIdx = 0; pIdx < packs.length; pIdx++) {
              var pk = packs[pIdx];
              if (!pk || typeof pk !== "object") continue;
              var pli = doc.createElement("li");
              var psp = doc.createElement("span");
              psp.textContent = "Pack · " + String(pk.pack_id || "") + " (" + String(pk.framework_id || "") + " · " + String(pk.overall_verdict || "unobserved") + ")";
              pli.appendChild(psp);
              pNodes.push(pli);
            }
            packsListEl.replaceChildren.apply(packsListEl, pNodes);
          }
          if (idpsListEl) {
            var idps = Array.isArray(idpsRes && idpsRes.idps) ? idpsRes.idps : [];
            var iNodes = [];
            for (var iIdx = 0; iIdx < idps.length; iIdx++) {
              var idp = idps[iIdx];
              if (!idp || typeof idp !== "object") continue;
              var ili = doc.createElement("li");
              var isp = doc.createElement("span");
              isp.textContent = "IdP · " + String(idp.display_name || idp.idp_id || "") + " (" + String(idp.protocol || "") + " · " + String(idp.verified_email_domain || "") + ")";
              ili.appendChild(isp);
              iNodes.push(ili);
            }
            idpsListEl.replaceChildren.apply(idpsListEl, iNodes);
          }
          if (issuersListEl) {
            var issuers = Array.isArray(issuersRes && issuersRes.issuers) ? issuersRes.issuers : [];
            var bNodes = [];
            for (var bIdx = 0; bIdx < issuers.length; bIdx++) {
              var iss = issuers[bIdx];
              if (!iss || typeof iss !== "object") continue;
              var bli = doc.createElement("li");
              var bsp = doc.createElement("span");
              bsp.textContent = "Issuer · " + String(iss.issuer_id || "") + " (" + String(iss.issuer_kind || "") + " · " + String(iss.pq_sig_alg || "Ed25519+ML-DSA-65") + ")";
              bli.appendChild(bsp);
              bNodes.push(bli);
            }
            issuersListEl.replaceChildren.apply(issuersListEl, bNodes);
          }
          var totalMicro = Number((ledgerRes && ledgerRes.total_org_spend_microusd) || 0);
          var suppressed = Number((ledgerRes && ledgerRes.suppressed_cohort_count) || 0);
          statusEl.textContent = "Conserved FinOps total: " + String(totalMicro) + " micro-USD (privacy cohort suppressed: " + String(suppressed) + "). Zero static keys; hosted observations never grant readiness.";
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
          statusEl.textContent = "FinOps, IAM, and identity broker summary unavailable right now.";
        }
      }

      if (refreshBtn) {
        refreshBtn.onclick = function () { refreshPanel(); };
      }
      await refreshPanel();
    }

    async function loadWarRoomScorecardsMarketplace(ctx) {
      if (!isActiveContext(ctx)) return;
      var statusEl = byId("admin-warroom-status");
      var roomsListEl = byId("admin-warroom-sessions-list");
      var catalogListEl = byId("admin-marketplace-catalog-list");
      var refreshBtn = byId("admin-warroom-refresh-btn");
      var briefingBtn = byId("admin-warroom-briefing-btn");
      var killSwitchBtn = byId("admin-marketplace-killswitch-btn");
      if (!statusEl) return;

      async function refreshWarRoom() {
        if (!isActiveContext(ctx)) return;
        statusEl.textContent = "Loading War-Room sessions, maturity scorecards, and marketplace entitlements...";
        try {
          var roomsRes = await edgePost("warroom-control", {
            version: 1,
            action: "list_sessions",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { sessions: [] }; });
          var scoreRes = await edgePost("scorecards-control", {
            version: 1,
            action: "get_overview",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { fleet_ceiling_tier: "unobserved", repos: [] }; });
          var mktRes = await edgePost("marketplace-control", {
            version: 1,
            action: "list_catalog",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { extensions: [] }; });
          var entRes = await edgePost("marketplace-control", {
            version: 1,
            action: "get_entitlements",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx)).catch(function () { return { commercial_tier: "free", active_extensions_count: 0, max_active_extensions: 8, global_kill_switch_active: false }; });
          if (!isActiveContext(ctx)) return;

          if (roomsListEl) {
            var rooms = Array.isArray(roomsRes && roomsRes.sessions) ? roomsRes.sessions : [];
            var roomNodes = [];
            for (var i = 0; i < rooms.length; i++) {
              var s = rooms[i];
              if (!s || typeof s !== "object") continue;
              var li = doc.createElement("li");
              var sp = doc.createElement("span");
              sp.textContent = "War-Room · " + String(s.title || s.session_id || "") + " (" + String(s.severity || "P1") + " · " + String(s.status || "active") + ")";
              li.appendChild(sp);
              roomNodes.push(li);
            }
            roomsListEl.replaceChildren.apply(roomsListEl, roomNodes);
          }

          if (catalogListEl) {
            var exts = Array.isArray(mktRes && mktRes.extensions) ? mktRes.extensions : [];
            var extNodes = [];
            for (var j = 0; j < exts.length; j++) {
              var ext = exts[j];
              if (!ext || typeof ext !== "object") continue;
              var eli = doc.createElement("li");
              var esp = doc.createElement("span");
              var trust = ext.trust && ext.trust.trust_status ? String(ext.trust.trust_status) : "unverified";
              esp.textContent = "Extension · " + String(ext.name || ext.id || "") + " (" + trust + " · " + String(ext.execution_posture || "observe_only") + ")";
              eli.appendChild(esp);
              extNodes.push(eli);
            }
            catalogListEl.replaceChildren.apply(catalogListEl, extNodes);
          }

          var ceiling = String((scoreRes && scoreRes.fleet_ceiling_tier) || "unobserved");
          var tier = String((entRes && entRes.commercial_tier) || "free");
          var activeExt = Number((entRes && entRes.active_extensions_count) || 0);
          var maxExt = Number((entRes && entRes.max_active_extensions) || 8);
          var ks = entRes && entRes.global_kill_switch_active ? " · KILL-SWITCH ACTIVE" : "";
          statusEl.textContent = "Maturity ceiling: " + ceiling + " · Marketplace tier: " + tier + " (" + activeExt + "/" + maxExt + " active)" + ks + ". Zero employee surveillance; hosted projections are informational only.";
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
          statusEl.textContent = "War-Room, scorecards, and marketplace summary unavailable right now.";
        }
      }

      if (refreshBtn) refreshBtn.onclick = function () { refreshWarRoom(); };
      if (briefingBtn) {
        briefingBtn.onclick = async function () {
          if (!isActiveContext(ctx)) return;
          statusEl.textContent = "Compiling secret-free boardroom technical briefing...";
          try {
            var brief = await edgePost("scorecards-control", {
              version: 1,
              action: "compile_briefing",
              organization_id: ctx.orgId,
              audience: "boardroom",
              title: "Executive Technical & Maturity Briefing"
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            var digest = String((brief && brief.briefing_digest_sha256) || "").slice(0, 12);
            statusEl.textContent = "Boardroom briefing compiled (ceiling: " + String((brief && brief.fleet_ceiling_tier) || "unobserved") + ", digest: " + digest + ").";
          } catch (err) {
            if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
            statusEl.textContent = "Could not compile boardroom briefing.";
          }
        };
      }
      if (killSwitchBtn) {
        killSwitchBtn.onclick = async function () {
          if (!isActiveContext(ctx)) return;
          statusEl.textContent = "Engaging marketplace kill-switch with two-factor verification...";
          try {
            await edgePost("marketplace-control", {
              version: 1,
              action: "upsert_entitlements",
              organization_id: ctx.orgId,
              global_kill_switch_active: true,
              kill_switch_reason: "operator_console_kill_switch"
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            await refreshWarRoom();
          } catch (err) {
            if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
            var code = String((err && err.message) || "");
            if (code === "mfa_step_up_required" || code === "aal2_step_up_required") {
              statusEl.textContent = "Two-factor step-up verification is required to engage the marketplace kill-switch.";
              return;
            }
            statusEl.textContent = "Could not engage marketplace kill-switch.";
          }
        };
      }
      await refreshWarRoom();
    }

    async function loadPinnacleGovernance(ctx) {
      if (!isActiveContext(ctx)) return;
      var statusEl = byId("admin-pinnacle-status");
      var topListEl = byId("admin-pinnacle-topologies-list");
      var dilListEl = byId("admin-pinnacle-diligence-list");
      var pqListEl = byId("admin-pinnacle-pq-list");
      var refreshBtn = byId("admin-pinnacle-refresh-btn");
      if (!statusEl) return;

      async function refreshPinnacle() {
        if (!isActiveContext(ctx)) return;
        statusEl.textContent = "Loading sovereign topology, residency SLA, diligence, and PQ custody status...";
        try {
          var results = await Promise.all([
            edgePost("deployment-topology", { version: 1, action: "list_topologies", organization_id: ctx.orgId }, orgReqOpts(ctx)).catch(function () { return { topologies: [] }; }),
            edgePost("residency-sla", { version: 1, action: "list_sla_attestations", organization_id: ctx.orgId }, orgReqOpts(ctx)).catch(function () { return { observation_state: "unobserved", attestations: [] }; }),
            edgePost("diligence-partner", { version: 1, action: "list_diligence_rooms", organization_id: ctx.orgId }, orgReqOpts(ctx)).catch(function () { return { rooms: [] }; }),
            edgePost("formal-pq-programs", { version: 1, action: "list_pq_attestations", organization_id: ctx.orgId }, orgReqOpts(ctx)).catch(function () { return { attestations: [] }; })
          ]);
          if (!isActiveContext(ctx)) return;
          var topRes = results[0] || {};
          var slaRes = results[1] || {};
          var dilRes = results[2] || {};
          var pqRes = results[3] || {};

          if (topListEl) {
            var tops = Array.isArray(topRes.topologies) ? topRes.topologies : [];
            var tNodes = [];
            for (var ti = 0; ti < tops.length; ti++) {
              var tp = tops[ti];
              if (!tp || typeof tp !== "object") continue;
              var tli = doc.createElement("li");
              var tsp = doc.createElement("span");
              tsp.textContent = "Topology · " + String(tp.topology_id || "primary") + " (" + String(tp.topology_mode || "saas_managed") + " · " + String(tp.egress_policy || "allowlisted_https") + ")";
              tli.appendChild(tsp);
              tNodes.push(tli);
            }
            topListEl.replaceChildren.apply(topListEl, tNodes);
          }
          if (dilListEl) {
            var rooms = Array.isArray(dilRes.rooms) ? dilRes.rooms : [];
            var dNodes = [];
            for (var di = 0; di < rooms.length; di++) {
              var rm = rooms[di];
              if (!rm || typeof rm !== "object") continue;
              var dli = doc.createElement("li");
              var dsp = doc.createElement("span");
              dsp.textContent = "Diligence Room · " + String(rm.room_id || "") + " (" + String(rm.room_status || "active") + ")";
              dli.appendChild(dsp);
              dNodes.push(dli);
            }
            dilListEl.replaceChildren.apply(dilListEl, dNodes);
          }
          if (pqListEl) {
            var atts = Array.isArray(pqRes.attestations) ? pqRes.attestations : [];
            var pNodes = [];
            for (var pi = 0; pi < atts.length; pi++) {
              var at = atts[pi];
              if (!at || typeof at !== "object") continue;
              var pli = doc.createElement("li");
              var psp = doc.createElement("span");
              psp.textContent = "PQ Attestation · " + String(at.attestation_id || "") + " (" + String(at.pq_standard || "") + " " + String(at.pq_algorithm || "") + " · seq " + String(at.renewal_seq || 1) + ")";
              pli.appendChild(psp);
              pNodes.push(pli);
            }
            pqListEl.replaceChildren.apply(pqListEl, pNodes);
          }
          var slaState = String(slaRes.observation_state || "unobserved");
          statusEl.textContent = "SLA observation: " + slaState + ". Zero source code, zero secrets, zero employee surveillance; hosted summaries never grant readiness.";
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
          statusEl.textContent = "Sovereign topology and PQ posture are currently unavailable.";
        }
      }

      if (refreshBtn) {
        refreshBtn.onclick = function () { refreshPinnacle(); };
      }
      await refreshPinnacle();
    }

    async function loadControlPlaneDrawer(ctx) {
      if (!isActiveContext(ctx)) return;
      var settingsDrawer = byId("admin-settings-drawer");
      var drawerEl = (settingsDrawer && typeof settingsDrawer.querySelector === "function" && settingsDrawer.querySelector("#drawer-control-plane")) || byId("drawer-control-plane");
      var statusEl = byId("control-plane-status");
      var roleBadge = byId("control-plane-role-badge");
      var aalBadge = byId("control-plane-aal-badge");
      var revEl = byId("control-plane-revocation-epoch");
      var domainsListEl = byId("control-plane-domains-list");
      var niSummaryEl = byId("control-plane-noninteractive-summary");
      var niGrantsListEl = byId("control-plane-noninteractive-grants-list");
      var niSshKeysListEl = byId("control-plane-ssh-keys-list");
      var collabSummaryEl = byId("control-plane-collaboration-summary");
      var collabStatusEl = byId("control-plane-collaboration-status");
      var collabSpacesListEl = byId("control-plane-collaboration-spaces-list");
      var collabGrantsListEl = byId("control-plane-collaboration-grants-list");
      var collabInvitesListEl = byId("control-plane-collaboration-invites-list");
      var collabAdvisoriesEl = byId("control-plane-collaboration-advisories-status");
      var auditSectionEl = byId("control-plane-audit-section");
      var auditListEl = byId("control-plane-audit-list");
      var refreshBtn = byId("control-plane-refresh-btn");
      if (!drawerEl || !statusEl) return;

      async function refreshDrawer() {
        if (!isActiveContext(ctx)) return;
        statusEl.textContent = "Loading role-scoped control-plane manifest...";
        try {
          var manifest = await edgeGet("org-control-plane", {
            organization_id: ctx.orgId,
            action: "manifest"
          }, orgReqOpts(ctx)).catch(function () {
            return edgePost("org-control-plane", {
              version: 1,
              action: "manifest",
              organization_id: ctx.orgId
            }, orgReqOpts(ctx));
          });
          if (!isActiveContext(ctx)) return;
          var caller = (manifest && manifest.caller && typeof manifest.caller === "object") ? manifest.caller : {};
          var role = String(caller.role || "overseer");
          var aal = String(caller.aal || "aal1");
          var revEpoch = Number(caller.revocation_generation || 0);
          var isAdmin = role === "org_admin";
          if (roleBadge) {
            roleBadge.textContent = isAdmin ? "Org Admin" : (role === "contributor" ? "Contributor" : "Observer (Read-Only)");
          }
          if (aalBadge) aalBadge.textContent = aal.toUpperCase();
          if (revEl) revEl.textContent = "Revocation epoch: " + String(revEpoch);

          var domains = (manifest && manifest.domains && typeof manifest.domains === "object") ? manifest.domains : {};
          var domainKeys = Object.keys(domains);
          if (domainsListEl) {
            var dNodes = [];
            for (var di = 0; di < domainKeys.length; di++) {
              var dKey = domainKeys[di];
              var dVal = domains[dKey];
              if (!dVal || typeof dVal !== "object") continue;
              var dli = doc.createElement("li");
              var dst = doc.createElement("strong");
              dst.textContent = dKey;
              var dsp = doc.createElement("span");
              dsp.textContent = " · access: " + String(dVal.access || "read_only") + (dVal.aal2_required_for_mutations === true ? " (two-factor step-up required for mutations)" : "");
              dli.appendChild(dst);
              dli.appendChild(dsp);
              dNodes.push(dli);
            }
            domainsListEl.replaceChildren.apply(domainsListEl, dNodes);
          }

          var iamDom = (domains && domains.inbound_workforce_iam && typeof domains.inbound_workforce_iam === "object") ? domains.inbound_workforce_iam : {};
          var brokerDom = (domains && domains.outbound_identity_broker && typeof domains.outbound_identity_broker === "object") ? domains.outbound_identity_broker : {};
          if (niSummaryEl) {
            if (isAdmin) {
              var activeGrants = Number(iamDom.active_noninteractive_grants || 0);
              var activeKeys = Number(iamDom.active_ssh_public_keys || 0);
              var activeSessions = Number(brokerDom.active_noninteractive_sessions || 0);
              niSummaryEl.textContent = "Organization administrator posture: " + String(activeGrants) + " active per-user grant(s), " + String(activeKeys) + " verified SSH public key(s), " + String(activeSessions) + " active non-interactive session(s). Zero plaintext secrets exposed.";
            } else {
              var ownGrantsCount = Array.isArray(iamDom.own_noninteractive_grants) ? iamDom.own_noninteractive_grants.length : 0;
              var ownKeysCount = Array.isArray(iamDom.own_ssh_public_keys) ? iamDom.own_ssh_public_keys.length : 0;
              var ownSessCount = Number(brokerDom.own_active_noninteractive_sessions || 0);
              niSummaryEl.textContent = "Seat-scoped self posture: " + String(ownGrantsCount) + " grant(s), " + String(ownKeysCount) + " enrolled SSH public key(s), " + String(ownSessCount) + " active session(s).";
            }
          }
          if (niGrantsListEl || niSshKeysListEl) {
            var niGrantsRes = await edgePost("noninteractive-auth", {
              version: 1,
              action: "list_grants",
              organization_id: ctx.orgId
            }, orgReqOpts(ctx)).catch(function () { return { items: Array.isArray(iamDom.own_noninteractive_grants) ? iamDom.own_noninteractive_grants : [] }; });
            var niKeysRes = await edgePost("noninteractive-auth", {
              version: 1,
              action: "list_ssh_keys",
              organization_id: ctx.orgId
            }, orgReqOpts(ctx)).catch(function () { return { items: Array.isArray(iamDom.own_ssh_public_keys) ? iamDom.own_ssh_public_keys : [] }; });
            if (!isActiveContext(ctx)) return;
            if (niGrantsListEl) {
              var gItems = Array.isArray(niGrantsRes && niGrantsRes.items) ? niGrantsRes.items : [];
              var gNodes = [];
              for (var gi = 0; gi < gItems.length; gi++) {
                var gItem = gItems[gi];
                if (!gItem || typeof gItem !== "object") continue;
                var gli = doc.createElement("li");
                var gst = doc.createElement("strong");
                gst.textContent = String(gItem.user_id || gItem.grant_id || "grant");
                var gsp = doc.createElement("span");
                var gScopes = Array.isArray(gItem.allowed_scopes) ? gItem.allowed_scopes.join(",") : "read";
                gsp.textContent = " · ceiling: " + String(gItem.seat_role_ceiling || "overseer") + " · scopes: " + gScopes + " · " + (gItem.active ? "active" : "revoked");
                gli.appendChild(gst);
                gli.appendChild(gsp);
                gNodes.push(gli);
              }
              niGrantsListEl.replaceChildren.apply(niGrantsListEl, gNodes);
            }
            if (niSshKeysListEl) {
              var kItems = Array.isArray(niKeysRes && niKeysRes.items) ? niKeysRes.items : [];
              var kNodes = [];
              for (var ki = 0; ki < kItems.length; ki++) {
                var kItem = kItems[ki];
                if (!kItem || typeof kItem !== "object") continue;
                var kli = doc.createElement("li");
                var kst = doc.createElement("strong");
                kst.textContent = String(kItem.key_algorithm || "ssh-ed25519");
                var ksp = doc.createElement("span");
                ksp.textContent = " · " + String(kItem.fingerprint_sha256 || "") + " · " + String(kItem.status || "active");
                kli.appendChild(kst);
                kli.appendChild(ksp);
                kNodes.push(kli);
              }
              niSshKeysListEl.replaceChildren.apply(niSshKeysListEl, kNodes);
            }
          }

          if (collabSpacesListEl || collabGrantsListEl || collabInvitesListEl || collabAdvisoriesEl) {
            var collabPosture = (manifest && manifest.collaboration && typeof manifest.collaboration === "object")
              ? manifest.collaboration
              : { spaces: [], grants: [], pending_invitations: [], advisories: {} };
            renderCollaborationSpacesPanel(doc, {
              summaryEl: collabSummaryEl,
              statusEl: collabStatusEl,
              spacesListEl: collabSpacesListEl,
              grantsListEl: collabGrantsListEl,
              invitesListEl: collabInvitesListEl,
              advisoriesEl: collabAdvisoriesEl
            }, collabPosture, {
              onRevokeGrant: async function (grantId) {
                if (!isActiveContext(ctx) || !grantId) return;
                if (collabStatusEl) collabStatusEl.textContent = "Revoking collaboration plane grant...";
                try {
                  await edgePost("collaboration-spaces", {
                    version: 1,
                    action: "revoke_grant",
                    organization_id: ctx.orgId,
                    grant_id: grantId
                  }, orgReqOpts(ctx));
                  if (collabStatusEl) collabStatusEl.textContent = "Collaboration grant revoked. Refreshing posture...";
                  await refreshDrawer();
                } catch (_err) {
                  if (collabStatusEl) collabStatusEl.textContent = "Grant revocation refused by server policy.";
                }
              },
              onRevokeInvitation: async function (invitationId) {
                if (!isActiveContext(ctx) || !invitationId) return;
                if (collabStatusEl) collabStatusEl.textContent = "Revoking pending invitation...";
                try {
                  await edgePost("collaboration-spaces", {
                    version: 1,
                    action: "revoke_invitation",
                    organization_id: ctx.orgId,
                    invitation_id: invitationId
                  }, orgReqOpts(ctx));
                  if (collabStatusEl) collabStatusEl.textContent = "Pending invitation revoked. Refreshing posture...";
                  await refreshDrawer();
                } catch (_err) {
                  if (collabStatusEl) collabStatusEl.textContent = "Invitation revocation refused by server policy.";
                }
              }
            });
          }

          if (auditSectionEl) auditSectionEl.hidden = !isAdmin;
          if (isAdmin && auditListEl) {
            var auditRes = await edgeGet("org-control-plane", {
              organization_id: ctx.orgId,
              action: "audit_list",
              limit: 20
            }, orgReqOpts(ctx)).catch(function () { return { items: [] }; });
            if (!isActiveContext(ctx)) return;
            var aItems = Array.isArray(auditRes && auditRes.items) ? auditRes.items : [];
            var aNodes = [];
            for (var ai = 0; ai < aItems.length; ai++) {
              var aItem = aItems[ai];
              if (!aItem || typeof aItem !== "object") continue;
              var ali = doc.createElement("li");
              var asp = doc.createElement("span");
              asp.textContent = String(aItem.domain || "") + ":" + String(aItem.action_name || "") + " (" + String(aItem.outcome || "applied") + " · " + String(aItem.aal_level || "aal2") + ")";
              ali.appendChild(asp);
              aNodes.push(ali);
            }
            auditListEl.replaceChildren.apply(auditListEl, aNodes);
          } else if (auditListEl) {
            auditListEl.replaceChildren();
          }

          statusEl.textContent = "Role-scoped control-plane manifest ready (" + String(domainKeys.length) + " domains). Zero secrets exposed; hosted state never grants readiness.";
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
          var code = String((err && err.message) || "");
          if (code === "AUTH_REVOKED") {
            statusEl.textContent = "Session revoked by organization identity policy. Sign in again to refresh.";
            return;
          }
          statusEl.textContent = "Control-plane manifest unavailable right now.";
        }
      }

      if (refreshBtn) {
        refreshBtn.onclick = function () { refreshDrawer(); };
      }
      await refreshDrawer();
    }

    async function loadOrganizationProjects(ctx) {
      if (!isActiveContext(ctx)) return;
      orgProjectsLoading = true;
      try {
      var allProjects = Array.isArray(accountSnapshot && accountSnapshot.projects)
        ? accountSnapshot.projects
        : [];
      var detailList = Array.isArray(accountSnapshot && accountSnapshot.project_details)
        ? accountSnapshot.project_details
        : [];
      var detailById = new Map();
      for (var dIdx = 0; dIdx < detailList.length; dIdx++) {
        var det = detailList[dIdx];
        if (det && typeof det.project_id === "string") {
          detailById.set(det.project_id, det);
        }
      }

      var filtered = [];
      var needsLookup = [];
      for (var i = 0; i < allProjects.length; i++) {
        var proj = allProjects[i];
        if (!proj || typeof proj.project_id !== "string") continue;
        var cachedDet = detailById.get(proj.project_id);
        if (cachedDet && typeof cachedDet.backend_authorized === "boolean" &&
            (cachedDet.organization_id || cachedDet.cloud_org_id)) {
          var detMatchesOrg = cachedDet.organization_id === ctx.orgId ||
            (typeof cachedDet.cloud_org_id === "string" && cachedDet.cloud_org_id.toLowerCase() === ctx.cloudOrgId) ||
            (typeof cachedDet.organization_id === "string" && cachedDet.organization_id.toLowerCase() === ctx.cloudOrgId);
          if (detMatchesOrg && cachedDet.admin !== false) {
            filtered.push(proj);
            projectStates.set(proj.project_id, Object.assign({
              organization_id: cachedDet.organization_id || ctx.orgId,
              cloud_org_id: cachedDet.cloud_org_id || ctx.cloudOrgId,
              admin: true
            }, cachedDet));
            lifecycle.coalescedRequestCount++;
          }
          continue;
        }
        needsLookup.push(proj);
      }

      // Bounded-concurrency fallback (concurrency 4, never sequential for...await!).
      if (needsLookup.length > 0) {
        var lookupResults = new Array(needsLookup.length);
        var nextIdx = 0;
        var revokedErr = null;
        var concurrency = Math.min(4, needsLookup.length);
        async function projectWorker() {
          while (nextIdx < needsLookup.length && !revokedErr && isActiveContext(ctx)) {
            var idx = nextIdx++;
            var item = needsLookup[idx];
            try {
              var st = await edgePost("account-status", {
                project_id: item.project_id,
                operation: "access_details"
              }, orgReqOpts(ctx));
              if (!isActiveContext(ctx)) return;
              var matchesOrg = st.organization_id === ctx.orgId ||
                (typeof st.cloud_org_id === "string" && st.cloud_org_id.toLowerCase() === ctx.cloudOrgId);
              if (matchesOrg && st.admin === true) {
                lookupResults[idx] = { proj: item, st: st };
              }
            } catch (err) {
              if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
              if (isAdminRevocationError(err)) {
                revokedErr = err;
                return;
              }
            }
          }
        }
        var workers = [];
        for (var w = 0; w < concurrency; w++) workers.push(projectWorker());
        await Promise.all(workers);
        if (!isActiveContext(ctx)) return;
        if (revokedErr) {
          handleOrgAccessRevoked(ctx, revokedErr && revokedErr.message ? revokedErr.message : "admin_required");
          return;
        }
        for (var r = 0; r < lookupResults.length; r++) {
          if (lookupResults[r]) {
            filtered.push(lookupResults[r].proj);
            projectStates.set(lookupResults[r].proj.project_id, lookupResults[r].st);
          }
        }
      }

      if (!isActiveContext(ctx)) return;
      orgProjectsLoading = false;
      orgProjects = filtered;
      renderRepositoriesSection();
      syncObserverRequestUi();
      renderAccountAvatarDock();
      updateDarkmatterSeatHelperBar();
      if (activeTab === "darkmatter") {
        syncDarkmatterMount();
      }
      publishLifecycleTelemetry();
      } finally {
        orgProjectsLoading = false;
      }
    }

    function setConsoleRoleVisibility(isContributorOnly) {
      var hasDarkmatterSurface = Boolean((byId("dm-stage-host") || byId("admin-darkmatter-mount")) && (getSuperstructureRuntime() || darkmatterApi));
      var adminOnlyTabIds = [
        "tab-btn-overview", "tab-btn-people", "tab-btn-billing", "tab-btn-usage", "tab-btn-settings"
      ];
      if (hasDarkmatterSurface) {
        adminOnlyTabIds.push("tab-btn-repositories");
      }
      for (var i = 0; i < adminOnlyTabIds.length; i++) {
        var tabBtn = byId(adminOnlyTabIds[i]);
        if (tabBtn) tabBtn.hidden = isContributorOnly;
      }
      var orgNav = byId("admin-settings-org-nav");
      if (orgNav) orgNav.hidden = isContributorOnly;
      var seatsApprovalsCard = byId("admin-seats-approvals-card");
      if (seatsApprovalsCard) seatsApprovalsCard.hidden = isContributorOnly;
      var seatsOpenReposBtn = byId("admin-seats-open-repos-btn");
      if (seatsOpenReposBtn) seatsOpenReposBtn.hidden = isContributorOnly;
      var dmBrandBtn = byId("tab-btn-darkmatter");
      if (dmBrandBtn) dmBrandBtn.hidden = !hasDarkmatterSurface;
      var addRepoLink = byId("add-repo-link");
      if (addRepoLink) addRepoLink.hidden = isContributorOnly;
      var ovAddLink = byId("overview-add-repo-link");
      if (ovAddLink) ovAddLink.hidden = isContributorOnly;
      var orgSwitcher = byId("admin-org-switcher-wrap");
      if (orgSwitcher && isContributorOnly) orgSwitcher.hidden = true;
    }

    function generateDecisionUuid() {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
      }
      var bytes = new Uint8Array(16);
      if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        crypto.getRandomValues(bytes);
      } else {
        for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      var hex = [];
      for (var j = 0; j < 16; j++) hex.push(bytes[j].toString(16).padStart(2, "0"));
      return hex.slice(0, 4).join("") + "-" + hex.slice(4, 6).join("") + "-" + hex.slice(6, 8).join("") + "-" + hex.slice(8, 10).join("") + "-" + hex.slice(10, 16).join("");
    }

    function ensureGovernancePanel() {
      var panel = byId("admin-governance-decisions-panel");
      if (panel) return panel;
      var workspace = byId("admin-workspace");
      if (!workspace || typeof doc.createElement !== "function") return null;
      panel = doc.createElement("section");
      panel.id = "admin-governance-decisions-panel";
      panel.className = "admin-gov-panel";
      panel.setAttribute("aria-label", "Pending governance decisions");
      panel.setAttribute("aria-live", "polite");
      panel.hidden = true;
      if (typeof workspace.insertBefore === "function" && workspace.firstChild) {
        workspace.insertBefore(panel, workspace.firstChild);
      } else if (typeof workspace.appendChild === "function") {
        workspace.appendChild(panel);
      }
      return panel;
    }

    function formatAuthorityBasisLabel(basis) {
      if (basis === "verified_repo_admin") return "Verified repo admin";
      if (basis === "delegated_repo_lead") return "Delegated repo lead";
      if (basis === "cloud_session") return "Scoped Darkmatter session";
      return "GitHub admin verification on submit";
    }

    var CANONICAL_GOV_INBOX_STATES = {
      autonomous_remediation: {
        label: "Autonomous remediation",
        summary: "Completed autonomously under scoped Darkmatter session with no mandatory human approval."
      },
      authoritative_pending_proof: {
        label: "Pending authoritative proof",
        summary: "Admitted under scoped Darkmatter session and awaiting independent accepted-reference proof."
      },
      denied_or_invalid: {
        label: "Denied or invalid",
        summary: "Rejected fail-closed for this scope without self-authorization."
      },
      external_blocker: {
        label: "External blocker",
        summary: "Blocked by an external prerequisite or unavailable verifier."
      },
      verified_delivery: {
        label: "Verified delivery",
        summary: "Verified against independent accepted-reference proof with full canonical provenance."
      }
    };

    function classifyGovernanceInboxItem(req) {
      if (req && typeof req.inbox_state === "string" && CANONICAL_GOV_INBOX_STATES[req.inbox_state]) {
        return req.inbox_state;
      }
      var status = req && typeof req.status === "string" ? req.status : "";
      if (status === "external_blocker" || (req && (req.org_suspended === true || req.installation_active === false))) {
        return "external_blocker";
      }
      if (status === "autonomous_remediation" || (req && req.transition_kind === "in_scope_recovery")) {
        return "autonomous_remediation";
      }
      if (status === "verified_delivery" || status === "authorized" || status === "already_authorized") {
        return "verified_delivery";
      }
      if (status === "authoritative_pending_proof" || status === "pending_proof" || status === "pending") {
        return "authoritative_pending_proof";
      }
      return "denied_or_invalid";
    }

    function formatGovernanceInboxStateLabel(state) {
      var meta = CANONICAL_GOV_INBOX_STATES[state];
      return meta ? meta.label : "Denied or invalid";
    }

    function formatGovernanceInboxStateSummary(state) {
      var meta = CANONICAL_GOV_INBOX_STATES[state];
      return meta ? meta.summary : "Rejected fail-closed for this scope.";
    }

    function createGovMetaEntry(label, value, useCode) {
      var wrap = doc.createElement("div");
      var dt = doc.createElement("dt");
      dt.textContent = label;
      var dd = doc.createElement("dd");
      if (useCode) {
        var codeEl = doc.createElement("code");
        codeEl.textContent = String(value || "");
        dd.appendChild(codeEl);
      } else {
        dd.textContent = String(value || "");
      }
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      return wrap;
    }

    function renderGovernanceDecisionsPanel() {
      syncHostMenuActions();
      var panel = ensureGovernancePanel();
      if (!panel) return;
      var receipts = Array.from(governanceDecisionReceipts.values());
      if (pendingGovernanceRequests.length === 0 && receipts.length === 0 && !governanceDiscovery &&
          !governanceConsentRenewal && !governanceMfaRequired && !governanceListIncomplete) {
        panel.hidden = true;
        if (typeof panel.replaceChildren === "function") panel.replaceChildren();
        return;
      }
      panel.hidden = false;
      if (typeof panel.replaceChildren === "function") panel.replaceChildren();

      var header = doc.createElement("div");
      header.className = "admin-gov-header";
      var titleRow = doc.createElement("div");
      titleRow.className = "admin-gov-title-row";
      var title = doc.createElement("h2");
      title.className = "admin-gov-title";
      title.textContent = "Pending governance decisions";
      titleRow.appendChild(title);
      if (!governanceListIncomplete) {
        var countBadge = doc.createElement("span");
        countBadge.className = "ds-badge ds-badge-accent";
        countBadge.textContent = String(pendingGovernanceRequests.length);
        titleRow.appendChild(countBadge);
      }
      header.appendChild(titleRow);

      var refreshBtn = doc.createElement("button");
      refreshBtn.type = "button";
      refreshBtn.className = "ds-btn ds-btn-ghost";
      refreshBtn.textContent = "Refresh";
      refreshBtn.onclick = function () {
        loadPendingGovernanceDecisions({
          sessionEpoch: sessionEpoch,
          generation: renderGeneration,
          signal: orgAbortController ? orgAbortController.signal : null
        }).catch(function () {});
      };
      header.appendChild(refreshBtn);
      panel.appendChild(header);

      if (governanceListIncomplete) {
        var availability = doc.createElement("p");
        availability.setAttribute("role", "status");
        availability.textContent = pendingGovernanceRequests.length > 0
          ? "Some governance decisions are temporarily unavailable."
          : "Governance decisions are temporarily unavailable.";
        panel.appendChild(availability);
      }

      if (governanceMfaRequired) {
        if (governanceMfaEnrollment) {
          var setup = doc.createElement("p");
          setup.textContent = "Enter this setup key in your authenticator app.";
          panel.appendChild(setup);
          var setupKey = doc.createElement("code");
          setupKey.setAttribute("aria-label", "Authenticator setup key");
          setupKey.textContent = governanceMfaEnrollment.secret;
          panel.appendChild(setupKey);
        } else {
          var startMfa = doc.createElement("button");
          startMfa.type = "button";
          startMfa.className = "ds-btn ds-btn-ghost";
          startMfa.textContent = "Set up authenticator";
          startMfa.disabled = governanceMfaBusy;
          startMfa.onclick = function () { enrollGovernanceMfa().catch(function () {}); };
          panel.appendChild(startMfa);
        }
        var mfaForm = doc.createElement("form");
        mfaForm.className = "admin-gov-controls";
        var codeInput = doc.createElement("input");
        codeInput.type = "text";
        codeInput.inputMode = "numeric";
        codeInput.autocomplete = "one-time-code";
        codeInput.maxLength = 6;
        codeInput.className = "ds-input admin-gov-reason-input";
        codeInput.placeholder = "Authenticator code";
        codeInput.setAttribute("aria-label", "Authenticator code");
        mfaForm.appendChild(codeInput);
        var mfaButton = doc.createElement("button");
        mfaButton.type = "submit";
        mfaButton.className = "ds-btn ds-btn-primary";
        mfaButton.textContent = "Verify authenticator code";
        mfaButton.disabled = governanceMfaBusy;
        var submitCode = function (event) {
          if (event && event.preventDefault) event.preventDefault();
          var code = codeInput.value;
          codeInput.value = "";
          verifyGovernanceMfa(code).catch(function () {});
        };
        mfaForm.onsubmit = submitCode;
        mfaButton.onclick = submitCode;
        mfaForm.appendChild(mfaButton);
        panel.appendChild(mfaForm);
      } else if (governanceDiscovery) {
        var verifyButton = doc.createElement("button");
        verifyButton.type = "button";
        verifyButton.className = "ds-btn ds-btn-primary";
        verifyButton.textContent = "Verify repository authority";
        verifyButton.disabled = governanceDiscovery.busy;
        verifyButton.onclick = function () { prepareGovernanceDiscovery().catch(function () {}); };
        panel.appendChild(verifyButton);
      }

      if (!governanceMfaRequired && governanceConsentRenewal) {
        var renewBox = doc.createElement("div");
        renewBox.className = "admin-gov-consent-renewal";
        renewBox.setAttribute("data-governance-consent-renewal", "true");
        var renewCopy = doc.createElement("p");
        renewCopy.className = "ds-hint";
        renewCopy.setAttribute("role", "status");
        renewCopy.textContent = "GitHub repository verification needs renewal. Authorize GitHub repository access to continue.";
        renewBox.appendChild(renewCopy);
        var renewBtn = doc.createElement("button");
        renewBtn.type = "button";
        renewBtn.id = "admin-gov-authorize-github-btn";
        renewBtn.className = "ds-btn ds-btn-primary";
        renewBtn.setAttribute("data-gov-action", "renew-github-consent");
        renewBtn.textContent = "Authorize GitHub repository access";
        renewBtn.onclick = function () {
          var prepTarget = governanceConsentRenewal && governanceConsentRenewal.preparation
            ? governanceConsentRenewal.preparation
            : governanceDiscovery;
          beginAuth("github", "sign_in", true, prepTarget || undefined).catch(function () {
            setStatus("Could not open GitHub authorization.", true);
          });
        };
        renewBox.appendChild(renewBtn);
        panel.appendChild(renewBox);
      }

      var list = doc.createElement("div");
      list.className = "admin-gov-list";

      for (var rIdx = 0; rIdx < receipts.length; rIdx++) {
        (function (rec) {
          var recEl = doc.createElement("div");
          recEl.className = "admin-gov-receipt";
          recEl.setAttribute("data-governance-receipt-id", rec.request_id || "");
          var summary = doc.createElement("span");
          summary.textContent = (rec.status === "authorized" || rec.status === "already_authorized" ? "Authorized" : "Denied") +
            " " + rec.project_id + " (" + rec.obligation_id + ") - Decision ID: " + (rec.decision_id || "") +
            (rec.expires_at ? (" | Expires: " + rec.expires_at) : "");
          recEl.appendChild(summary);
          var dismissBtn = doc.createElement("button");
          dismissBtn.type = "button";
          dismissBtn.className = "ds-btn ds-btn-ghost";
          dismissBtn.textContent = "Dismiss";
          dismissBtn.onclick = function () {
            governanceDecisionReceipts.delete(rec.request_id);
            renderGovernanceDecisionsPanel();
          };
          recEl.appendChild(dismissBtn);
          list.appendChild(recEl);
        })(receipts[rIdx]);
      }

      for (var i = 0; i < pendingGovernanceRequests.length; i++) {
        (function (item) {
          var card = doc.createElement("article");
          var isHighlighted = Boolean(pendingGovernanceDeepLink && pendingGovernanceDeepLink.requestId === item.request_id);
          card.className = "admin-gov-card" + (isHighlighted ? " is-highlighted" : "");
          card.setAttribute("data-governance-request-id", item.request_id);
          card.setAttribute("data-governance-inbox-state", item.inbox_state || "authoritative_pending_proof");

          var head = doc.createElement("div");
          head.className = "admin-gov-card-head";
          var repoTitle = doc.createElement("div");
          repoTitle.className = "admin-gov-repo";
          repoTitle.textContent = item.project_id;
          head.appendChild(repoTitle);

          var badges = doc.createElement("div");
          badges.className = "admin-gov-badges";
          var stateBadge = doc.createElement("span");
          stateBadge.className = "ds-badge";
          stateBadge.setAttribute("data-governance-state-badge", item.inbox_state || "authoritative_pending_proof");
          stateBadge.textContent = formatGovernanceInboxStateLabel(item.inbox_state);
          badges.appendChild(stateBadge);
          if (item.obligation_id) {
            var obBadge = doc.createElement("span");
            obBadge.className = "ds-badge";
            obBadge.textContent = item.obligation_id;
            badges.appendChild(obBadge);
          }
          var authBadge = doc.createElement("span");
          authBadge.className = "ds-badge";
          authBadge.textContent = formatAuthorityBasisLabel(item.authority_basis);
          badges.appendChild(authBadge);
          if (isHighlighted) {
            var dlBadge = doc.createElement("span");
            dlBadge.className = "ds-badge ds-badge-accent";
            dlBadge.textContent = "Requested link";
            badges.appendChild(dlBadge);
          }
          head.appendChild(badges);
          card.appendChild(head);

          var meta = doc.createElement("dl");
          meta.className = "admin-gov-meta";
          meta.appendChild(createGovMetaEntry("Base commit", item.base_commit, true));
          meta.appendChild(createGovMetaEntry("Candidate commit", item.candidate_commit, true));
          meta.appendChild(createGovMetaEntry("Affected commit", item.affected_commit, true));
          meta.appendChild(createGovMetaEntry("Tree OID", item.tree_oid, true));
          if (typeof item.policy_generation === "number" && item.policy_generation > 0) {
            meta.appendChild(createGovMetaEntry("Policy generation", String(item.policy_generation), true));
          }
          if (item.proof_digest) {
            meta.appendChild(createGovMetaEntry("Proof digest", item.proof_digest, true));
          }
          meta.appendChild(createGovMetaEntry("Expires", item.expires_at, false));
          card.appendChild(meta);

          if (item.rationale) {
            var ratP = doc.createElement("p");
            ratP.className = "admin-gov-text-block";
            var ratLbl = doc.createElement("span");
            ratLbl.className = "admin-gov-text-label";
            ratLbl.textContent = "Rationale:";
            ratP.appendChild(ratLbl);
            ratP.appendChild(doc.createTextNode(String(item.rationale || "")));
            card.appendChild(ratP);
          }

          if (item.consequences) {
            var consP = doc.createElement("p");
            consP.className = "admin-gov-text-block";
            var consLbl = doc.createElement("span");
            consLbl.className = "admin-gov-text-label";
            consLbl.textContent = "Consequences:";
            consP.appendChild(consLbl);
            consP.appendChild(doc.createTextNode(String(item.consequences || "")));
            card.appendChild(consP);
          }

          var cardStatus = doc.createElement("p");
          cardStatus.className = "ds-hint admin-gov-card-status";
          cardStatus.setAttribute("role", "status");

          if (item.requires_human_decision === false) {
            cardStatus.textContent = item.summary || formatGovernanceInboxStateSummary(item.inbox_state);
            card.appendChild(cardStatus);
          } else {
            var controls = doc.createElement("div");
            controls.className = "admin-gov-controls";
            var attempt = governanceDecisionAttempts.get(item.request_id);
            var sending = governanceDecisionBusy.has(item.request_id);
            var reasonInput = doc.createElement("input");
            reasonInput.type = "text";
            reasonInput.className = "ds-input admin-gov-reason-input";
            reasonInput.placeholder = "Decision rationale (optional)";
            reasonInput.setAttribute("aria-label", "Decision rationale for " + item.obligation_id);
            if (attempt) {
              reasonInput.value = attempt.reason;
              reasonInput.readOnly = true;
            }
            controls.appendChild(reasonInput);

            var authBtn = doc.createElement("button");
            authBtn.type = "button";
            authBtn.className = "ds-btn ds-btn-primary";
            authBtn.setAttribute("data-gov-action", "authorize");
            authBtn.textContent = "Authorize";
            authBtn.disabled = sending || Boolean(attempt && attempt.action !== "authorize");
            authBtn.onclick = function () {
              submitGovernanceDecision(item, "authorize", reasonInput.value, cardStatus).catch(function () {});
            };
            controls.appendChild(authBtn);

            var denyBtn = doc.createElement("button");
            denyBtn.type = "button";
            denyBtn.className = "ds-btn ds-btn-danger";
            denyBtn.setAttribute("data-gov-action", "deny");
            denyBtn.textContent = "Deny";
            denyBtn.disabled = sending || Boolean(attempt && attempt.action !== "deny");
            denyBtn.onclick = function () {
              submitGovernanceDecision(item, "deny", reasonInput.value, cardStatus).catch(function () {});
            };
            controls.appendChild(denyBtn);

            card.appendChild(controls);
            card.appendChild(cardStatus);
          }
          list.appendChild(card);
        })(pendingGovernanceRequests[i]);
      }

      panel.appendChild(list);
    }

    async function loadPendingGovernanceDecisions(ctx) {
      if (!session || skewBlocked) return [];
      var mySessionEpoch = ctx && typeof ctx.sessionEpoch === "number" ? ctx.sessionEpoch : sessionEpoch;
      var myGen = ctx && typeof ctx.generation === "number" ? ctx.generation : renderGeneration;
      var reqOpts = {
        sessionEpoch: mySessionEpoch,
        signal: (ctx && ctx.signal) || (orgAbortController ? orgAbortController.signal : null)
      };

      var targets = [];
      var seen = new Set();
      if (pendingGovernanceDeepLink && pendingGovernanceDeepLink.projectId) {
        targets.push(pendingGovernanceDeepLink.projectId);
        seen.add(pendingGovernanceDeepLink.projectId);
      }
      for (var i = 0; i < orgProjects.length && targets.length < 12; i++) {
        var pid = orgProjects[i] && orgProjects[i].project_id;
        if (typeof pid === "string" && pid && !seen.has(pid)) {
          seen.add(pid);
          targets.push(pid);
        }
      }
      if (targets.length === 0) {
        governanceDiscovery = null;
        pendingGovernanceRequests = [];
        governanceListIncomplete = false;
        renderGovernanceDecisionsPanel();
        return [];
      }

      var collected = [];
      var settled = await Promise.allSettled(targets.map(function (projectId) {
        var isDeepLinked = Boolean(pendingGovernanceDeepLink && pendingGovernanceDeepLink.projectId === projectId);
        var payload = { version: 1, action: "list", project_id: projectId };
        if (isDeepLinked && pendingGovernanceDeepLink.requestId) {
          payload.request_id = pendingGovernanceDeepLink.requestId;
        }
        return edgePost("governance-decisions", payload, reqOpts);
      }));
      if (mySessionEpoch !== sessionEpoch || myGen !== renderGeneration) return [];

      var discoveryRequired = false;
      var mfaRequired = false;
      var incomplete = false;
      for (var s = 0; s < settled.length; s++) {
        if (settled[s].status !== "fulfilled") {
          var failure = settled[s].reason;
          if (failure && failure.message === "mfa_step_up_required") {
            mfaRequired = true;
          } else if (failure && failure.message === "governance_authority_denied") {
            if (pendingGovernanceDeepLink && pendingGovernanceDeepLink.requestId &&
                pendingGovernanceDeepLink.projectId === targets[s]) discoveryRequired = true;
          } else if (!failure || failure.name !== "AbortError") {
            incomplete = true;
          }
          continue;
        }
        var res = settled[s].value;
        if (!res || !Array.isArray(res.requests)) {
          incomplete = true;
          continue;
        }
        for (var k = 0; k < res.requests.length; k++) {
          var req = res.requests[k];
          if (!req || typeof req.request_id !== "string") continue;
          var inboxState = classifyGovernanceInboxItem(req);
          var isSessionNative = req.mandatory_human_approval_required === false ||
            (typeof req.inbox_state === "string" && Boolean(CANONICAL_GOV_INBOX_STATES[req.inbox_state]) && req.status !== "pending");
          if (!isSessionNative && req.status !== "pending") continue;
          collected.push({
            request_id: req.request_id,
            project_id: req.project_id || targets[s],
            obligation_id: req.obligation_id || "",
            base_commit: req.base_commit || "",
            candidate_commit: req.candidate_commit || "",
            affected_commit: req.affected_commit || "",
            tree_oid: req.tree_oid || "",
            policy_generation: typeof req.policy_generation === "number" ? req.policy_generation : (typeof req.authority_generation === "number" ? req.authority_generation : 0),
            proof_digest: typeof req.proof_digest === "string" ? req.proof_digest : "",
            rationale: req.rationale || "",
            consequences: req.consequences || "",
            summary: typeof req.summary === "string" ? req.summary : "",
            expires_at: req.expires_at || "",
            inbox_state: inboxState,
            requires_human_decision: !isSessionNative,
            eligible: res.eligible === true,
            authority_basis: typeof req.authority_basis === "string"
              ? req.authority_basis
              : (typeof res.authority_basis === "string" ? res.authority_basis : "none")
          });
        }
      }

      if (pendingGovernanceDeepLink && pendingGovernanceDeepLink.requestId) {
        var targetReqId = pendingGovernanceDeepLink.requestId;
        collected.sort(function (a, b) {
          if (a.request_id === targetReqId && b.request_id !== targetReqId) return -1;
          if (b.request_id === targetReqId && a.request_id !== targetReqId) return 1;
          return 0;
        });
      }

      governanceMfaRequired = mfaRequired;
      if (!mfaRequired && !governanceMfaBusy) governanceMfaEnrollment = null;
      if (!discoveryRequired) {
        governanceDiscovery = null;
      } else if (!governanceDiscovery || governanceDiscovery.requestId !== pendingGovernanceDeepLink.requestId ||
                 governanceDiscovery.projectId !== pendingGovernanceDeepLink.projectId) {
        governanceDiscovery = {
          requestId: pendingGovernanceDeepLink.requestId,
          projectId: pendingGovernanceDeepLink.projectId,
          operationId: generateDecisionUuid(),
          busy: false
        };
      }
      pendingGovernanceRequests = collected;
      governanceListIncomplete = incomplete;
      renderGovernanceDecisionsPanel();
      return collected;
    }

    function verifiedGovernanceFactor(user) {
      var factors = Array.isArray(user.factors) ? user.factors : [];
      return factors.find(function (item) {
        return item && item.factor_type === "totp" && item.status === "verified" && flow.UUID_PATTERN.test(item.id || "");
      });
    }

    async function enrollGovernanceMfa() {
      if (!governanceMfaRequired || governanceMfaBusy || governanceMfaEnrollment) return;
      var epoch = sessionEpoch;
      var generation = renderGeneration;
      var opts = { sessionEpoch: epoch };
      governanceMfaBusy = true;
      renderGovernanceDecisionsPanel();
      try {
        var bearer = requireToken();
        var current = await fetchUser(bearer, opts);
        if (verifiedGovernanceFactor(current)) {
          setStatus("Enter the code from your existing authenticator app.", false);
          return;
        }
        var enrolled = await apiRequest(profile.projectOrigin + "/auth/v1/factors", { factor_type: "totp" }, bearer, "POST", opts);
        if (epoch !== sessionEpoch || generation !== renderGeneration || bearer !== requireToken()) return;
        if (!enrolled || !flow.UUID_PATTERN.test(enrolled.id || "") || !enrolled.totp ||
            typeof enrolled.totp.secret !== "string" || !/^[A-Z2-7]{16,128}$/i.test(enrolled.totp.secret)) {
          throw new Error("invalid_response");
        }
        governanceMfaEnrollment = { id: enrolled.id, account: current.id, secret: enrolled.totp.secret };
      } catch (_) {
        if (epoch === sessionEpoch && generation === renderGeneration) {
          setStatus("Authenticator setup could not be started.", true);
        }
      } finally {
        if (epoch === sessionEpoch && generation === renderGeneration) {
          governanceMfaBusy = false;
          renderGovernanceDecisionsPanel();
        }
      }
    }

    async function verifyGovernanceMfa(rawCode) {
      if (!governanceMfaRequired || governanceMfaBusy) return;
      var code = typeof rawCode === "string" ? rawCode.trim() : "";
      if (!/^[0-9]{6}$/.test(code)) {
        setStatus("Enter the six-digit code from your authenticator app.", true);
        return;
      }
      var epoch = sessionEpoch;
      var generation = renderGeneration;
      var opts = { sessionEpoch: epoch };
      governanceMfaBusy = true;
      renderGovernanceDecisionsPanel();
      try {
        var bearer = requireToken();
        var current = await fetchUser(bearer, opts);
        var factor = verifiedGovernanceFactor(current);
        if (!factor && governanceMfaEnrollment && governanceMfaEnrollment.account === current.id) {
          factor = governanceMfaEnrollment;
        }
        if (!factor) {
          setStatus("Set up an authenticator app to continue.", true);
          return;
        }
        var base = profile.projectOrigin + "/auth/v1/factors/" + factor.id;
        var challenge = await apiRequest(base + "/challenge", {}, bearer, "POST", opts);
        if (!challenge || !flow.UUID_PATTERN.test(challenge.id || "")) throw new Error("invalid_response");
        var verified = await apiRequest(base + "/verify", { challenge_id: challenge.id, code: code }, bearer, "POST", opts);
        if (!verified || typeof verified.access_token !== "string" || !verified.access_token ||
            verified.access_token.length > 16384 || /\s/.test(verified.access_token) ||
            !Number.isSafeInteger(verified.expires_in) || verified.expires_in <= 15) {
          throw new Error("invalid_response");
        }
        var confirmed = await fetchUser(verified.access_token, opts);
        if (epoch !== sessionEpoch || generation !== renderGeneration || bearer !== requireToken()) return;
        if (confirmed.id !== current.id) throw new Error("auth_account_changed");
        session = {
          access_token: verified.access_token,
          expires_at: nowSec() + verified.expires_in,
          origin: profile.projectOrigin,
          contract_version: flow.CONTRACT_VERSION
        };
        storeSet("session", session);
        sessionEpoch++;
        governanceMfaRequired = false;
        governanceMfaBusy = false;
        governanceMfaEnrollment = null;
        await loadPendingGovernanceDecisions({ sessionEpoch: sessionEpoch, generation: generation });
      } catch (_) {
        if (epoch === sessionEpoch && generation === renderGeneration) {
          setStatus("The authenticator code could not be verified. Enter a current code to retry.", true);
        }
      } finally {
        if (epoch === sessionEpoch && generation === renderGeneration) {
          governanceMfaBusy = false;
          renderGovernanceDecisionsPanel();
        }
      }
    }

    async function reconcileGovernanceDiscovery(preparation, reqOpts) {
      var payload = {
        action: "prepare",
        project_id: preparation.projectId,
        request_id: preparation.requestId,
        reconcile_request_id: preparation.operationId
      };
      if (inMemoryProviderToken) payload.provider_token = inMemoryProviderToken;
      var result = await edgePost("governance-decisions", payload, reqOpts);
      if (!result || result.version !== 1 || result.project_id !== preparation.projectId ||
          result.request_id !== preparation.requestId ||
          (result.status !== "reconciled" && result.status !== "already_eligible")) {
        throw new Error("governance_preparation_unconfirmed");
      }
    }

    async function prepareGovernanceDiscovery() {
      var preparation = governanceDiscovery;
      if (!preparation || preparation.busy) return;
      var epoch = sessionEpoch;
      var generation = renderGeneration;
      preparation.busy = true;
      renderGovernanceDecisionsPanel();
      try {
        await reconcileGovernanceDiscovery(preparation, { sessionEpoch: epoch });
        governanceConsentRenewal = null;
        if (epoch === sessionEpoch && generation === renderGeneration) {
          await loadPendingGovernanceDecisions({ sessionEpoch: epoch, generation: generation });
        }
      } catch (err) {
        if (epoch !== sessionEpoch || generation !== renderGeneration) return;
        if (repositoryConsentIsStale(err)) {
          clearProviderToken();
          governanceConsentRenewal = {
            requestId: preparation.requestId,
            projectId: preparation.projectId,
            preparation: preparation
          };
          setStatus("Authorize GitHub repository access to continue.", false);
        } else if (err && err.message === "github_reconciliation_required") {
          await beginAuth("github", "sign_in", true, preparation);
        } else if (err && err.message === "mfa_step_up_required") {
          governanceMfaRequired = true;
        } else if (err && (err.status === 429 || err.status >= 500 || err.message === "service_unavailable")) {
          governanceConsentRenewal = null;
          setStatus("Repository verification is temporarily unavailable. Try again shortly.", true);
        } else {
          governanceConsentRenewal = null;
          setStatus("Repository authority could not be verified for this request.", true);
        }
      } finally {
        if (governanceDiscovery === preparation) {
          preparation.busy = false;
          renderGovernanceDecisionsPanel();
        }
      }
    }

    function matchesGovernanceReceipt(result, attempt, outcome) {
      return result && result.version === 1 && result.project_id === attempt.project_id &&
        result.request_id === attempt.request_id && result.decision_id === attempt.decision_id &&
        (result.status === outcome || result.status === "already_" + outcome);
    }

    async function submitGovernanceDecision(item, decisionAction, rawReason, cardStatusEl) {
      if (!item || !item.request_id || governanceDecisionBusy.has(item.request_id)) return null;
      var trimmed = typeof rawReason === "string" ? rawReason.trim() : "";
      var authorized = decisionAction === "authorize";
      var reason = trimmed || (authorized
        ? "Authorized via Darkmatter governance consent"
        : "Denied via Darkmatter governance consent");
      var mySessionEpoch = sessionEpoch;
      var attempt = governanceDecisionAttempts.get(item.request_id);
      if (attempt && (attempt.action !== decisionAction || attempt.reason !== reason || attempt.project_id !== item.project_id)) {
        setStatus("The previous decision is unconfirmed. Retry the same action and reason to confirm its outcome.", true);
        return null;
      }
      if (!attempt) {
        attempt = {
          version: 1,
          action: decisionAction,
          project_id: item.project_id,
          request_id: item.request_id,
          decision_id: generateDecisionUuid(),
          reconcile_request_id: generateDecisionUuid(),
          obligation_id: item.obligation_id,
          base_commit: item.base_commit,
          candidate_commit: item.candidate_commit,
          affected_commit: item.affected_commit,
          tree_oid: item.tree_oid,
          reason: reason
        };
        governanceDecisionAttempts.set(item.request_id, attempt);
      }
      governanceDecisionBusy.add(item.request_id);
      renderGovernanceDecisionsPanel();
      try {
        var payload = Object.assign({}, attempt);
        if (inMemoryProviderToken) {
          payload.provider_token = inMemoryProviderToken;
        }
        var outcome = authorized ? "authorized" : "denied";
        var opts = { sessionEpoch: mySessionEpoch };
        var res;
        try {
          res = await edgePost("governance-decisions", payload, opts);
        } catch (sendError) {
          if (mySessionEpoch !== sessionEpoch) return null;
          if (sendError && sendError.status >= 400 && sendError.status < 500 &&
              sendError.message !== "outcome_unknown") {
            throw sendError;
          }
          if (sendError && (sendError.status === 429 || sendError.status >= 500) &&
              sendError.recovery && sendError.recovery.dispatch_phase === "pre_dispatch") {
            throw sendError;
          }
        }
        if (mySessionEpoch !== sessionEpoch) return null;
        if (!matchesGovernanceReceipt(res, attempt, outcome)) {
          try {
            res = await edgePost("governance-decisions", {
              action: "read",
              project_id: attempt.project_id,
              request_id: attempt.request_id
            }, opts);
          } catch (_) {
            throw new Error("governance_decision_unconfirmed");
          }
          if (mySessionEpoch !== sessionEpoch) return null;
        }
        if (!matchesGovernanceReceipt(res, attempt, outcome)) {
          throw new Error("governance_decision_unconfirmed");
        }
        governanceConsentRenewal = null;
        governanceDecisionAttempts.delete(item.request_id);
        if (pendingGovernanceDeepLink && pendingGovernanceDeepLink.requestId === item.request_id) {
          pendingGovernanceDeepLink = null;
          storeRemove("pending_governance_request");
        }
        governanceDecisionReceipts.set(item.request_id, {
          request_id: item.request_id,
          decision_id: res.decision_id,
          status: outcome,
          project_id: item.project_id,
          obligation_id: item.obligation_id,
          expires_at: res.expires_at || ""
        });
        pendingGovernanceRequests = pendingGovernanceRequests.filter(function (x) { return x.request_id !== item.request_id; });
        setStatus(
          (decisionAction === "authorize" ? "Governance decision authorized for " : "Governance decision denied for ") +
          item.project_id + ".",
          false
        );
        return res;
      } catch (err) {
        if (mySessionEpoch !== sessionEpoch) return null;
        var errCode = err && err.message ? err.message : "authorization_denied";
        if (errCode === "governance_authority_denied" || errCode === "request_expired") {
          governanceDecisionAttempts.delete(item.request_id);
        }
        if (errCode === "mfa_step_up_required") {
          governanceMfaRequired = true;
          return null;
        }
        if (repositoryConsentIsStale(err)) {
          clearProviderToken();
          governanceConsentRenewal = {
            requestId: item.request_id,
            projectId: item.project_id,
            preparation: null
          };
          pendingGovernanceDeepLink = { requestId: item.request_id, projectId: item.project_id };
          storeSet("pending_governance_request", {
            requestId: item.request_id,
            projectId: item.project_id,
            savedAt: nowSec()
          });
          var staleMsg = "Authorize GitHub repository access to continue.";
          if (cardStatusEl) cardStatusEl.textContent = staleMsg;
          setStatus(staleMsg, false);
          return null;
        }
        if (err && (err.status === 429 || err.status >= 500 || errCode === "service_unavailable") &&
            err.recovery && err.recovery.dispatch_phase === "pre_dispatch") {
          governanceConsentRenewal = null;
          var tempMsg = "Repository verification is temporarily unavailable. Try again shortly.";
          if (cardStatusEl) cardStatusEl.textContent = tempMsg;
          setStatus(tempMsg, true);
          return null;
        }
        if (errCode === "repository_verification_required") {
          governanceConsentRenewal = null;
          var denyMsg = repositoryVerificationMessage(err);
          if (cardStatusEl) cardStatusEl.textContent = denyMsg;
          setStatus(denyMsg, true);
          return null;
        }
        if (errCode === "github_reconciliation_required") {
          pendingGovernanceDeepLink = { requestId: item.request_id, projectId: item.project_id };
          storeSet("pending_governance_request", {
            requestId: item.request_id,
            projectId: item.project_id,
            savedAt: nowSec()
          });
          if (cardStatusEl) {
            cardStatusEl.textContent = "GitHub repository admin verification is required. Opening GitHub step-up authorization...";
          }
          setStatus("GitHub repository admin verification is required before completing this decision.", false);
          await beginAuth("github", "sign_in", true);
          return null;
        }
        var msg = errCode === "governance_authority_denied"
          ? "You must be a verified GitHub repository admin or delegated repo lead to decide this request."
          : errCode === "request_expired"
            ? "This governance request has expired."
            : "The governance decision is unconfirmed. Retry the same action and reason to confirm its outcome.";
        if (cardStatusEl) cardStatusEl.textContent = msg;
        setStatus(msg, true);
        return null;
      } finally {
        if (mySessionEpoch === sessionEpoch) {
          governanceDecisionBusy.delete(item.request_id);
          renderGovernanceDecisionsPanel();
        }
      }
    }

    function activateContributorView(accountData, preferredProjectId) {
      var previousSelectedRepo = selectedRepoProjectId;
      resetOrgAbortController();
      renderGeneration++;
      userSelectedTab = false;
      clearWorkspaceUi();
      activeOrg = null;
      contributorOnlyMode = true;
      renderAccountBar();
      setConsoleRoleVisibility(true);

      var hasDarkmatterSurface = Boolean((byId("dm-stage-host") || byId("admin-darkmatter-mount")) && (getSuperstructureRuntime() || darkmatterApi));
      var heading = byId("admin-heading");
      if (heading) heading.textContent = hasDarkmatterSurface ? "Darkmatter" : "Your repositories";
      var rawProjects = Array.isArray(accountData.project_details) && accountData.project_details.length
        ? accountData.project_details
        : (Array.isArray(accountData.projects) ? accountData.projects : []);
      orgProjects = rawProjects.map(function (p) {
        return {
          project_id: p.project_id,
          name: p.name || p.project_name || p.project_id,
          github_slug: p.github_slug || null,
          scm_slug: p.scm_slug || null,
          repository: p.repository || null,
          scm_owner_slug: p.scm_owner_slug || null,
          organization_id: p.organization_id || null,
          cloud_org_id: p.cloud_org_id || null
        };
      });
      var savedContributorCtx = storeGet("last_authorized_context", 2048);
      if (preferredProjectId) {
        selectedRepoProjectId = preferredProjectId;
      } else if (previousSelectedRepo && (browserRepositoryId(previousSelectedRepo) ||
          orgProjects.some(function (p) { return p && p.project_id === previousSelectedRepo; }))) {
        selectedRepoProjectId = previousSelectedRepo;
      } else if (savedContributorCtx && currentUser && savedContributorCtx.user_id === currentUser.id &&
          typeof savedContributorCtx.project_id === "string" &&
          orgProjects.some(function (p) { return p && p.project_id === savedContributorCtx.project_id; })) {
        selectedRepoProjectId = savedContributorCtx.project_id;
      }
      projectStates.clear();
      for (var i = 0; i < rawProjects.length; i++) {
        var rp = rawProjects[i];
        var isDmOk = rp.darkmatter_authorized === true || rp.backend_authorized === true;
        projectStates.set(rp.project_id, {
          cloud_org_id: rp.cloud_org_id,
          organization_id: rp.organization_id,
          scm_provider: rp.scm_provider,
          github_slug: rp.github_slug || rp.scm_slug || rp.repository,
          backend_authorized: rp.backend_authorized === true,
          darkmatter_authorized: isDmOk,
          seat_role: rp.seat_role || (rp.backend_authorized === true ? "contributor" : (isDmOk ? "overseer" : null)),
          seat_assigned: Boolean(rp.seat_assigned)
        });
      }

      var deniedPanel = byId("admin-denied-panel");
      if (deniedPanel) deniedPanel.hidden = true;
      var workspace = byId("admin-workspace");
      if (workspace) workspace.hidden = false;
      transitionBootState("ready");
      renderRepositoriesSection();
      renderAccountAvatarDock();
      syncObserverRequestUi();
      selectTab(hasDarkmatterSurface ? "darkmatter" : "repositories");
      if (hasDarkmatterSurface) {
        syncDarkmatterMount();
      }
      setStatus("", false);
      if (pendingGovernanceDeepLink) {
        loadPendingGovernanceDecisions({
          sessionEpoch: sessionEpoch,
          generation: renderGeneration,
          signal: orgAbortController ? orgAbortController.signal : null
        }).catch(function () {});
      }
    }

    function closeExpansionModal() {
      clearExpQuoteTimer();
      expState.open = false;
      expState.mode = null;
      expState.seatRole = "contributor";
      expState.projectId = null;
      expState.repoLabel = "";
      expState.handles = [];
      expState.neededSeats = 0;
      expState.currentSeats = 0;
      expState.targetSeats = 0;
      expState.renewalDateText = "";
      expState.verifiedRepos = [];
      expState.quote = null;
      expState.quoteRequestId = null;
      expState.quoteKey = null;
      expState.quoteGen++;
      expState.quoteBillingGen = 0;
      expState.quoteBusy = false;
      expState.verifyBusy = false;
      expState.submitBusy = false;
      expState.reconcileRequired = false;
      expState.partialBatch = null;
      var batchResultsEl = byId("admin-exp-batch-results");
      if (batchResultsEl) {
        batchResultsEl.replaceChildren();
        batchResultsEl.hidden = true;
      }
      var batchRetryWrap = byId("admin-exp-batch-retry-wrap");
      if (batchRetryWrap) batchRetryWrap.hidden = true;
      var modal = byId("admin-expansion-modal");
      if (modal) modal.hidden = true;
      if (embeddedSettingsSubview && embeddedSettingsSubview.kind === "expansion") {
        restoreEmbeddedSettingsSubview();
      }
      var seatRoleSel = byId("admin-exp-seat-role");
      if (seatRoleSel) seatRoleSel.value = "contributor";
      var usersInput = byId("admin-exp-users-input");
      if (usersInput) usersInput.value = "";
      var reposInput = byId("admin-exp-repos-input");
      if (reposInput) reposInput.value = "";
      var verifiedList = byId("admin-exp-verified-list");
      if (verifiedList) {
        verifiedList.replaceChildren();
        verifiedList.hidden = true;
      }
      var quoteBox = byId("admin-exp-quote-box");
      if (quoteBox) quoteBox.hidden = true;
      var relinquishPane = byId("admin-exp-relinquish-pane");
      if (relinquishPane) relinquishPane.hidden = true;
      var relinquishMath = byId("admin-exp-relinquish-math");
      if (relinquishMath) {
        relinquishMath.textContent = "";
        if (relinquishMath.classList) {
          relinquishMath.classList.remove("is-covered");
          relinquishMath.classList.remove("is-warning");
        }
      }
      var relinquishPolicy = byId("admin-exp-relinquish-policy");
      if (relinquishPolicy) relinquishPolicy.textContent = "";
      resetPrepaid24mConsentUI("admin-exp");
      var ghAuthBtn = byId("admin-exp-gh-auth-btn");
      if (ghAuthBtn) ghAuthBtn.hidden = true;
      var statusEl = byId("admin-exp-status");
      if (statusEl) {
        statusEl.textContent = "";
        if (statusEl.classList) statusEl.classList.remove("is-error");
      }
    }

    function parseGitHubUsernames(raw) {
      var parts = String(raw || "").split(/[\n,\s]+/).map(function (s) {
        return s.trim().replace(/^@/, "");
      }).filter(Boolean);
      var seen = new Set();
      var handles = [];
      var invalid = null;
      for (var i = 0; i < parts.length; i++) {
        if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(parts[i])) {
          invalid = parts[i];
          break;
        }
        var lower = parts[i].toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          handles.push(parts[i]);
        }
      }
      return { handles: handles, invalid: invalid };
    }

    function parseModalRepoSlugs(raw) {
      var parts = String(raw || "").split(/[\n,\s]+/).map(function (s) {
        return s.trim();
      }).filter(Boolean);
      var seen = new Set();
      var slugs = [];
      var invalid = null;
      for (var i = 0; i < parts.length; i++) {
        var parsed = flow.parseRepoSlug(parts[i]);
        if (!parsed) {
          invalid = parts[i];
          break;
        }
        var key = parsed.slug.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          slugs.push(parsed);
        }
      }
      return { slugs: slugs, invalid: invalid };
    }

    function formatModalMoney(cents) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: Number(cents) % 100 === 0 ? 0 : 2,
        maximumFractionDigits: 2
      }).format(Number(cents || 0) / 100);
    }

    function resolveActiveBillingCadence(state) {
      if (!state || typeof state !== "object") return null;
      var rawCadence = state.cadence === "2_year" ? "24_month" : state.cadence;
      if (rawCadence !== "month" && rawCadence !== "year" && rawCadence !== "24_month") return null;
      var hasSeats = Number(state.quantity || 0) > 0 || Number(state.overseer_quantity || 0) > 0;
      if (!hasSeats) return null;
      if (state.status === "unpaid" || state.status === "canceled" || state.status === "expired") return null;
      return rawCadence;
    }

    function invalidateOrgBillingState(orgId, _reason) {
      billingGlobalGeneration++;
      if (orgId) {
        billingGenerationByOrg.set(orgId, (billingGenerationByOrg.get(orgId) || 0) + 1);
      }
      if (!orgId || billingStateOrgId === orgId) {
        billingReady = false;
      }
    }

    function beginBillingFetch(orgId) {
      var nextGen = (billingGenerationByOrg.get(orgId) || 0) + 1;
      billingGenerationByOrg.set(orgId, nextGen);
      return {
        sessionEpoch: sessionEpoch,
        renderGeneration: renderGeneration,
        orgId: orgId,
        requestGeneration: nextGen,
        globalGeneration: ++billingGlobalGeneration
      };
    }

    function extractBillingSnapshotVersion(state) {
      if (!state || typeof state !== "object" || Array.isArray(state)) return null;
      var rev = Number.isSafeInteger(state.snapshot_version)
        ? state.snapshot_version
        : (Number.isSafeInteger(state.revision) ? state.revision : null);
      var rawTs = state.observed_at || state.updated_at || null;
      var tsMs = typeof rawTs === "string" && Number.isFinite(Date.parse(rawTs)) ? Date.parse(rawTs) : null;
      if (rev === null && tsMs === null) return null;
      return { rev: rev, tsMs: tsMs };
    }

    function isOlderBillingVersion(incoming, current) {
      if (!incoming || !current) return false;
      if (incoming.rev !== null && current.rev !== null) return incoming.rev < current.rev;
      if (incoming.tsMs !== null && current.tsMs !== null) return incoming.tsMs < current.tsMs;
      return false;
    }

    function canCommitBillingSnapshot(token, state) {
      if (!token || !token.orgId) return false;
      if (token.sessionEpoch !== sessionEpoch) return false;
      if (token.renderGeneration !== renderGeneration) return false;
      if (!activeOrg || activeOrg.id !== token.orgId) return false;
      var latestReqGen = billingGenerationByOrg.get(token.orgId) || 0;
      var committedGen = billingCommittedGenerationByOrg.get(token.orgId) || 0;
      if (token.requestGeneration < latestReqGen) return false;
      if (token.requestGeneration <= committedGen) return false;
      var incomingVer = extractBillingSnapshotVersion(state);
      var prevVer = billingSnapshotVersionByOrg.get(token.orgId) || null;
      if (incomingVer && prevVer && isOlderBillingVersion(incomingVer, prevVer)) return false;
      return true;
    }

    function commitBillingSnapshot(token, state) {
      if (!canCommitBillingSnapshot(token, state)) return false;
      var caps = state && Array.isArray(state.capacities) ? state.capacities : [];
      billingCommittedGenerationByOrg.set(token.orgId, token.requestGeneration);
      var incomingVer = extractBillingSnapshotVersion(state);
      if (incomingVer) billingSnapshotVersionByOrg.set(token.orgId, incomingVer);
      billingStateSnapshot = state;
      billingStateOrgId = token.orgId;
      billingReady = true;
      lastCapacities = caps;
      pendingBillingOrder = (state && state.pending_order) || null;
      return true;
    }

    async function ensureOrgBillingState(orgId, reqOpts, forceRefresh) {
      if (!orgId) return { state: null, capacities: [] };
      if (!forceRefresh && billingReady && billingStateSnapshot && billingStateOrgId === orgId) {
        return { state: billingStateSnapshot, capacities: lastCapacities };
      }
      var token = beginBillingFetch(orgId);
      var state = await edgePost("billing-manage", {
        action: "status",
        organization_id: orgId
      }, reqOpts || {
        sessionEpoch: sessionEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      });
      var caps = state && Array.isArray(state.capacities) ? state.capacities : [];
      if (activeOrg && activeOrg.id === orgId) {
        if (!commitBillingSnapshot(token, state)) {
          if (billingReady && billingStateSnapshot && billingStateOrgId === orgId) {
            return { state: billingStateSnapshot, capacities: lastCapacities, staleDiscarded: true };
          }
          return { state: null, capacities: [], staleDiscarded: true };
        }
      } else if (token.sessionEpoch !== sessionEpoch || token.requestGeneration < (billingGenerationByOrg.get(orgId) || 0)) {
        return { state: null, capacities: [], staleDiscarded: true };
      }
      return { state: state, capacities: caps };
    }

    function buildOrgAllocationsWithOverrides(overridesMap, billingSnap, capacitiesList) {
      var caps = Array.isArray(capacitiesList) ? capacitiesList : lastCapacities;
      var snap = billingSnap !== undefined ? billingSnap : billingStateSnapshot;
      var merged = new Map();
      for (var i = 0; i < caps.length; i++) {
        var cap = caps[i];
        if (!cap || !cap.project_id || !Number.isSafeInteger(cap.capacity) || cap.capacity <= 0) continue;
        merged.set(cap.project_id.toLowerCase(), {
          project_id: cap.project_id,
          capacity: cap.capacity
        });
      }
      overridesMap.forEach(function (targetCap, pid) {
        var key = String(pid).toLowerCase();
        var prev = merged.get(key);
        var nextCap = Math.max(prev ? prev.capacity : 1, Math.floor(Number(targetCap)) || 1);
        merged.set(key, {
          project_id: prev ? prev.project_id : pid,
          capacity: Math.min(1000, nextCap)
        });
      });
      var reservations = snap && Array.isArray(snap.reservations)
        ? snap.reservations
            .filter(function (r) { return r && r.status === "available" && r.reservation_id && Number.isSafeInteger(r.capacity) && r.capacity > 0; })
            .map(function (r) { return { reservation_id: r.reservation_id, capacity: r.capacity }; })
        : [];
      return {
        allocations: Array.from(merged.values()),
        reservations: reservations
      };
    }

    function setExpStatus(msg, isError) {
      var el = byId("admin-exp-status");
      if (!el) return;
      el.textContent = msg || "";
      if (el.classList) el.classList.toggle("is-error", Boolean(isError && msg));
    }

    function buildOrgOverseerAllocationsWithOverrides(overridesMap, capacitiesList) {
      var caps = Array.isArray(capacitiesList) ? capacitiesList : lastCapacities;
      var merged = new Map();
      for (var i = 0; i < caps.length; i++) {
        var c = caps[i];
        if (c && c.project_id && Number(c.overseer_capacity) >= 1) {
          merged.set(c.project_id, { project_id: c.project_id, capacity: Number(c.overseer_capacity) });
        }
      }
      overridesMap.forEach(function (cap, projId) {
        if (projId && Number.isSafeInteger(cap) && cap >= 1) {
          var prev = merged.get(projId);
          merged.set(projId, { project_id: projId, capacity: Math.max(prev ? prev.capacity : 1, cap) });
        }
      });
      return Array.from(merged.values());
    }

    function buildOrgAllocationsForReduction(projectId, targetCap, billingSnap, capacitiesList) {
      var caps = Array.isArray(capacitiesList) ? capacitiesList : lastCapacities;
      var snap = billingSnap !== undefined ? billingSnap : billingStateSnapshot;
      var merged = new Map();
      for (var i = 0; i < caps.length; i++) {
        var cap = caps[i];
        if (!cap || !cap.project_id || !Number.isSafeInteger(cap.capacity) || cap.capacity <= 0) continue;
        merged.set(cap.project_id.toLowerCase(), {
          project_id: cap.project_id,
          capacity: cap.capacity
        });
      }
      var key = String(projectId || "").toLowerCase();
      var prev = merged.get(key);
      if (Number.isSafeInteger(targetCap) && targetCap >= 1) {
        merged.set(key, {
          project_id: prev ? prev.project_id : projectId,
          capacity: Math.min(1000, targetCap)
        });
      }
      var reservations = snap && Array.isArray(snap.reservations)
        ? snap.reservations
            .filter(function (r) { return r && r.status === "available" && r.reservation_id && Number.isSafeInteger(r.capacity) && r.capacity > 0; })
            .map(function (r) { return { reservation_id: r.reservation_id, capacity: r.capacity }; })
        : [];
      return {
        allocations: Array.from(merged.values()),
        reservations: reservations
      };
    }

    function buildOrgOverseerAllocationsForReduction(projectId, targetCap, capacitiesList) {
      var caps = Array.isArray(capacitiesList) ? capacitiesList : lastCapacities;
      var merged = new Map();
      for (var i = 0; i < caps.length; i++) {
        var c = caps[i];
        if (c && c.project_id && Number(c.overseer_capacity) >= 1) {
          merged.set(c.project_id.toLowerCase(), { project_id: c.project_id, capacity: Number(c.overseer_capacity) });
        }
      }
      var key = String(projectId || "").toLowerCase();
      var prev = merged.get(key);
      if (Number.isSafeInteger(targetCap) && targetCap <= 0) {
        merged.delete(key);
      } else if (Number.isSafeInteger(targetCap) && targetCap >= 1) {
        merged.set(key, {
          project_id: prev ? prev.project_id : projectId,
          capacity: Math.min(1000, targetCap)
        });
      }
      return Array.from(merged.values());
    }

    function formatRelinquishRenewalDate(state) {
      var raw = state && state.paid_until ? String(state.paid_until) : "";
      if (raw) {
        var parsed = Date.parse(raw);
        if (!Number.isNaN(parsed)) {
          return new Date(parsed).toISOString().slice(0, 10) + " (UTC)";
        }
      }
      return "the end of your current billing period";
    }

    function quotedRoleQuantity(q, role) {
      if (!q || typeof q !== "object") return 0;
      if (role === "overseer" || q.seat_role === "overseer") {
        return Number(q.overseer_quantity > 0 ? q.overseer_quantity : (q.quantity || 0));
      }
      return Number(q.quantity || 0);
    }

    function validateSeatQuote(quote, cadence, role) {
      if (!quote || !quote.order_id || !quote.quote_id || quote.cadence !== cadence ||
          (quote.seat_role || "contributor") !== role || (quote.currency && quote.currency !== "usd") ||
          !Number.isSafeInteger(quote.amount) || quote.amount < 0 ||
          !Number.isSafeInteger(quote.unit_cents) || quote.unit_cents < 0) throw new Error("invalid_response");
      if (quote.quote_expires_at && !(Date.parse(quote.quote_expires_at) > nowSec() * 1000)) throw new Error("quote_stale");
    }

    var PREPAID_24M_BASE_TERMS = Object.freeze({
      contributor: Object.freeze({ unitCents: 99360, monthlyEquivalentCents: 4140, savingsPct: "17.2%" }),
      overseer: Object.freeze({ unitCents: 39744, monthlyEquivalentCents: 1656, savingsPct: "17.2%" })
    });

    function isPrepaid24mEnabled(billingStateOverride) {
      var st = billingStateOverride || billingStateSnapshot || onboardingState.billingState || null;
      if (st && st.prepaid_24m_enabled === false) return false;
      var enabled = Boolean((st && st.prepaid_24m_enabled === true) || (profile && profile.prepaid24mEnabled === true));
      if (!enabled) return false;
      if (st && st.segment && st.segment !== "standard") return false;
      if (st && Number.isSafeInteger(st.volume_points) && st.volume_points > 0) return false;
      return true;
    }

    function syncPrepaid24mSelectOption(selectEl) {
      if (!selectEl || !selectEl.children) return;
      var enabled = isPrepaid24mEnabled();
      var existing = null;
      for (var i = 0; i < selectEl.children.length; i++) {
        var child = selectEl.children[i];
        if (child && (child.value === "24_month" || (child.getAttribute && child.getAttribute("data-prepaid-24m-option") === "true"))) {
          existing = child;
          break;
        }
      }
      if (enabled) {
        if (!existing && doc && typeof doc.createElement === "function") {
          var opt = doc.createElement("option");
          opt.value = "24_month";
          opt.textContent = "24-Month Prepaid (Save 17.2%)";
          if (typeof opt.setAttribute === "function") opt.setAttribute("data-prepaid-24m-option", "true");
          selectEl.appendChild(opt);
        }
      } else {
        if (existing && typeof selectEl.removeChild === "function") {
          selectEl.removeChild(existing);
        }
        if (selectEl.value === "24_month") {
          selectEl.value = "month";
        }
      }
    }

    function resetPrepaid24mConsentUI(prefix) {
      var summary = byId(prefix + "-prepaid24m-summary");
      var terms = byId(prefix + "-prepaid24m-terms");
      var consent = byId(prefix + "-prepaid24m-consent");
      if (summary) summary.hidden = true;
      if (terms) terms.textContent = "";
      if (consent) consent.checked = false;
    }

    function syncPrepaid24mSelectors() {
      syncPrepaid24mSelectOption(byId("dm-onboard-cadence"));
      syncPrepaid24mSelectOption(byId("admin-exp-cadence"));
      if (!isPrepaid24mEnabled()) {
        resetPrepaid24mConsentUI("dm-onboard");
        resetPrepaid24mConsentUI("admin-exp");
      }
    }

    function selectedPurchaseCadence(selectEl) {
      var val = selectEl ? selectEl.value : "month";
      if (val === "24_month" && isPrepaid24mEnabled()) return "24_month";
      if (val === "year") return "year";
      return "month";
    }

    function formatPrepaid24mDisclosure(seatRole, quantity) {
      var roleKey = seatRole === "overseer" ? "overseer" : "contributor";
      var roleLabel = formatSeatRoleLabel(roleKey);
      var base = PREPAID_24M_BASE_TERMS[roleKey];
      var qty = Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 1;
      var totalUpfront = formatModalMoney(base.unitCents * qty);
      var unitUpfront = formatModalMoney(base.unitCents);
      var monthlyEq = formatModalMoney(base.monthlyEquivalentCents);
      var qtyNote = qty > 1
        ? (qty + " seats (" + totalUpfront + " upfront total, " + unitUpfront + "/seat) · ")
        : ("Upfront " + unitUpfront + " · ");
      return "24-Month Prepaid (" + roleLabel + ") · " + qtyNote
        + monthlyEq + "/month equivalent · Save " + base.savingsPct + " vs 24 monthly payments. "
        + "Single upfront 24-Month Prepaid charge before applicable tax (renews every 24 months unless canceled), not monthly installments.";
    }

    function syncPrepaid24mConsentUI(prefix, cadence, seatRole, quantity, submitBtn, canSubmitWithoutConsent) {
      var summary = byId(prefix + "-prepaid24m-summary");
      var terms = byId(prefix + "-prepaid24m-terms");
      var consent = byId(prefix + "-prepaid24m-consent");
      var show = isPrepaid24mEnabled() && cadence === "24_month";
      if (summary) summary.hidden = !show;
      if (terms) terms.textContent = show ? formatPrepaid24mDisclosure(seatRole, quantity) : "";
      if (!show && consent) consent.checked = false;
      if (submitBtn) {
        var consented = !show || !consent || consent.checked === true;
        submitBtn.disabled = !canSubmitWithoutConsent || !consented;
      }
    }

    function hasPrepaid24mConsent(prefix, cadence) {
      if (cadence !== "24_month") return true;
      if (!isPrepaid24mEnabled()) return false;
      var consent = byId(prefix + "-prepaid24m-consent");
      return !consent || consent.checked === true;
    }

    function renewalPrice(quote) {
      if (quote.cadence === "24_month" || quote.cadence === "2_year") {
        return formatModalMoney(quote.unit_cents) + " / 24 months";
      }
      return formatModalMoney(quote.unit_cents) + (quote.cadence === "year" ? " / year" : " / month");
    }

    function validateUpgradeQuote(quoted, ctx, projectId, accountId) {
      if (!quoted || typeof quoted !== "object") return { ok: false, reason: "malformed" };
      if (quoted.status !== "quoted" || quoted.currency !== "usd") return { ok: false, reason: "status_or_currency" };
      if (!flow.UUID_PATTERN.test(quoted.order_id || "") || !flow.UUID_PATTERN.test(quoted.quote_id || "")) {
        return { ok: false, reason: "missing_ids" };
      }
      if (!Number.isSafeInteger(quoted.upgrade_amount_cents) || quoted.upgrade_amount_cents <= 0) {
        return { ok: false, reason: "invalid_amount" };
      }
      if (!Number.isSafeInteger(quoted.renewal_at) || quoted.renewal_at <= 0 ||
          !Number.isSafeInteger(quoted.next_amount_cents) || quoted.next_amount_cents < 0 ||
          !Number.isSafeInteger(quoted.next_contributor_unit_cents) || quoted.next_contributor_unit_cents <= 0) {
        return { ok: false, reason: "invalid_renewal_fields" };
      }
      if (quoted.next_amount_cents < quoted.next_contributor_unit_cents) {
        return { ok: false, reason: "inconsistent_next_total" };
      }
      if (quoted.project_id !== undefined && quoted.project_id !== projectId) {
        return { ok: false, reason: "project_mismatch" };
      }
      if (quoted.account_id !== undefined && quoted.account_id !== accountId) {
        return { ok: false, reason: "account_mismatch" };
      }
      if (quoted.organization_id !== undefined &&
          quoted.organization_id !== ctx.orgId &&
          quoted.organization_id !== ctx.cloudOrgId) {
        return { ok: false, reason: "org_mismatch" };
      }
      if (quoted.cadence !== undefined && quoted.cadence !== "month") {
        return { ok: false, reason: "cadence_mismatch" };
      }
      if (quoted.renewal_delta_cents !== undefined &&
          (!Number.isSafeInteger(quoted.renewal_delta_cents) || quoted.renewal_delta_cents < 0)) {
        return { ok: false, reason: "invalid_renewal_delta" };
      }
      if (quoted.quote_expires_at && !(Date.parse(quoted.quote_expires_at) > nowSec() * 1000)) {
        return { ok: false, reason: "expired" };
      }
      return { ok: true };
    }

    async function upgradeOverseerSeat(ctx, projectId, accountId, whoLabel, upgradeOpts) {
      var opts = upgradeOpts || {};
      var repoLabel = resolveProjectLabel(projectId);
      var upgradeKey = [ctx.orgId, projectId, accountId].join("::");
      if (inFlightSeatUpgrades.has(upgradeKey)) {
        return;
      }
      inFlightSeatUpgrades.add(upgradeKey);
      var upgradeReqId = makeRequestId();
      try {
        var freshBilling = await ensureOrgBillingState(ctx.orgId, orgReqOpts(ctx), true);
        if (!isActiveContext(ctx)) return;
        var snap = (freshBilling && freshBilling.state) || billingStateSnapshot || {};
        var caps = (freshBilling && Array.isArray(freshBilling.capacities)) ? freshBilling.capacities : lastCapacities;
        var capEntry = caps.find(function (c) { return c && c.project_id === projectId; }) || null;
        var hasExplicitAvailable = Boolean(capEntry && Number.isFinite(Number(capEntry.available)));
        var openContribSeats = hasExplicitAvailable ? Math.max(0, Number(capEntry.available)) : null;
        var pooledFlagEnabled = snap.operator_seat_conversion_available === true || snap.pooled_seat_conversion_available === true;
        var hasPooledCapacity = pooledFlagEnabled && (openContribSeats === null || openContribSeats > 0);
        var cadence = resolveActiveBillingCadence(snap) || snap.cadence || null;

        if (opts.expectedMode === "pooled" && !hasPooledCapacity) {
          setStatus("Pooled Contributor capacity changed for " + repoLabel + " (no unused Contributor seat is available). Refresh billing to review current upgrade options for " + whoLabel + ".", true);
          await loadBillingSection(ctx);
          return;
        }

        if (hasPooledCapacity && opts.expectedMode !== "paid") {
          var allowed = await requestConfirm(
            "Reassign Contributor seat ($0 today)",
            "Reassign an existing unused Contributor seat on " + repoLabel + " to " + whoLabel + "?"
            + "\n\n$0 immediate charge today · consumes 1 existing unused Contributor seat from this repository's capacity pool with no change to your recurring subscription."
            + "\nThis enables CLI access and agent execution.",
            "Assign Contributor access ($0)"
          );
          if (!isActiveContext(ctx)) return;
          if (!allowed) {
            setStatus("Contributor seat reassignment canceled for " + whoLabel + " on " + repoLabel + ". No change was made.", false);
            return;
          }
          try {
            await edgePost("billing-manage", {
              action: "upgrade_seat",
              organization_id: ctx.orgId,
              project_id: projectId,
              account_id: accountId,
              request_id: upgradeReqId
            }, orgReqOpts(ctx));
          } catch (seatErr) {
            if (!isActiveContext(ctx) || (seatErr && seatErr.name === "AbortError") || isAdminRevocationError(seatErr)) throw seatErr;
            if (seatErr && (seatErr.status === 409 || seatErr.message === "capacity_blocked" || seatErr.message === "no_available_capacity")) {
              setStatus("Pooled Contributor capacity changed on " + repoLabel + ". Refresh billing before retrying reassignment for " + whoLabel + ".", true);
              await loadBillingSection(ctx);
              return;
            }
            throw seatErr;
          }
          invalidateOrgBillingState(ctx.orgId, "upgrade_seat");
          if (isActiveContext(ctx)) {
            await Promise.all([loadBillingSection(ctx), loadOrganizationProjects(ctx), loadContributorApprovals(ctx)]);
            if (isActiveContext(ctx)) {
              setStatus("Assigned an existing unused Contributor seat to " + whoLabel + " on " + repoLabel + " ($0 charge).", false);
            }
          }
          return;
        }

        if (snap.monthly_seat_upgrade_available === true) {
          var billingGenAtQuote = billingGenerationByOrg.get(ctx.orgId) || 0;
          var quoted = await edgePost("billing-manage", {
            action: "upgrade_quote",
            organization_id: ctx.orgId,
            project_id: projectId,
            account_id: accountId,
            request_id: upgradeReqId
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          var quoteCheck = validateUpgradeQuote(quoted, ctx, projectId, accountId);
          if (!quoteCheck.ok) {
            setStatus("The upgrade quote for " + whoLabel + " on " + repoLabel + " was inconsistent or expired. Refresh billing and request a fresh quote before paying.", true);
            return;
          }
          var todayText = formatModalMoney(quoted.upgrade_amount_cents);
          var unitText = formatModalMoney(quoted.next_contributor_unit_cents);
          var nextTotalText = formatModalMoney(quoted.next_amount_cents);
          var deltaLine = Number.isSafeInteger(quoted.renewal_delta_cents)
            ? ("Renewal delta: +" + formatModalMoney(quoted.renewal_delta_cents) + " per month. ")
            : "";
          var accepted = await requestConfirm(
            "Upgrade to Contributor (chargeable monthly upgrade)",
            whoLabel + " on " + repoLabel + " gets Contributor access for the rest of this monthly billing period after payment clears."
            + "\n\n" + todayText + " today before applicable tax (chargeable monthly role upgrade, not pooled seat reassignment)."
            + "\nBilling cadence: Monthly. " + deltaLine + "Next renewal on " + new Date(quoted.renewal_at * 1000).toLocaleDateString()
            + ": " + unitText + " per month before tax for this seat."
            + "\nNext subscription charge: " + nextTotalText + " including estimated tax.",
            "Continue to payment"
          );
          if (!isActiveContext(ctx)) return;
          if (!accepted) {
            await edgePost("billing-manage", {
              action: "upgrade_cancel",
              organization_id: ctx.orgId,
              order_id: quoted.order_id
            }, orgReqOpts(ctx));
            if (isActiveContext(ctx)) {
              setStatus("Upgrade canceled for " + whoLabel + " on " + repoLabel + ". No charge was submitted.", false);
            }
            return;
          }
          if ((billingGenerationByOrg.get(ctx.orgId) || 0) !== billingGenAtQuote ||
              (quoted.quote_expires_at && !(Date.parse(quoted.quote_expires_at) > nowSec() * 1000))) {
            setStatus("Billing state changed while reviewing the upgrade for " + whoLabel + ". Refresh billing and request a fresh quote before paying.", true);
            return;
          }
          if (confirmedUpgradeOrders.has(quoted.order_id)) {
            setStatus("This upgrade order was already submitted. Refresh billing to verify status without paying again.", false);
            return;
          }
          confirmedUpgradeOrders.add(quoted.order_id);
          var result = await edgePost("billing-manage", {
            action: "upgrade_confirm",
            organization_id: ctx.orgId,
            order_id: quoted.order_id,
            quote_id: quoted.quote_id,
            request_id: upgradeReqId
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          invalidateOrgBillingState(ctx.orgId, "upgrade_confirm");
          if (result && result.checkout_url) {
            if (!flow.isAllowedCheckoutUrl(result.checkout_url)) throw new Error("invalid_response");
            navigateFn(result.checkout_url);
            return;
          }
          await loadBillingSection(ctx);
          if (isActiveContext(ctx)) setStatus(monthlyUpgradeStatus(result || {}), Boolean(result && result.status === "review_required"));
          return;
        }

        if (cadence === "year" || cadence === "24_month" || cadence === "2_year") {
          var cadenceText = cadence === "year" ? "annual" : "24-month prepaid";
          setStatus("Immediate mid-cycle role upgrades are not available on " + cadenceText + " plans when no unused Contributor seat is available on " + repoLabel + ". Add a Contributor seat or wait until renewal to upgrade " + whoLabel + ".", true);
          return;
        }

        setStatus("Contributor upgrade is currently unavailable for " + whoLabel + " on " + repoLabel + ". Refresh billing status to check current seat capacity and plan options.", true);
      } finally {
        inFlightSeatUpgrades.delete(upgradeKey);
      }
    }

    function monthlyUpgradeStatus(result) {
      if (result.status === "applied") return "Contributor access is active.";
      if (result.status === "review_required") return "The upgrade needs billing review. Contact support before paying again.";
      if (result.status === "closed") return "The upgrade was closed.";
      return "The upgrade is awaiting payment verification. Observer access remains available.";
    }

    async function cancelStaleUnconfirmedOrderOnConflict(orgId, alreadyCanceledId, reqOpts) {
      if (!orgId) return null;
      try {
        var fresh = await edgePost("billing-manage", {
          version: 1,
          action: "status",
          organization_id: orgId
        }, reqOpts);
        var po = fresh && fresh.pending_order;
        if (po && po.order_id && (po.status === "quoted" || po.status === "prepared") && po.order_id !== alreadyCanceledId) {
          await edgePost("billing-manage", {
            version: 1,
            action: "order_cancel",
            organization_id: orgId,
            order_id: po.order_id
          }, reqOpts);
          return po.order_id;
        }
      } catch (_) {}
      return null;
    }

    async function requestExpansionQuote(overridesMap, deltaSeats, deltaSummary, quoteOpts) {
      if (!activeOrg || !expState.open) return null;
      var seatRole = (quoteOpts && quoteOpts.seatRole === "overseer") ? "overseer" : "contributor";
      var myQuoteGen = ++expState.quoteGen;
      var mySessionEpoch = sessionEpoch;
      var myRenderGen = renderGeneration;
      var prevExpQuoteOrderId = (expState.quote && expState.quote.order_id &&
        (expState.quote.status === "quoted" || expState.quote.status === "prepared"))
        ? expState.quote.order_id
        : (expState.lastQuotedOrderId || null);
      expState.quoteBusy = true;
      expState.quote = null;

      var quoteBox = byId("admin-exp-quote-box");
      var deltaEl = byId("admin-exp-quote-delta");
      var totalEl = byId("admin-exp-quote-total");
      var capEl = byId("admin-exp-quote-capacity");
      var submitBtn = byId("admin-exp-submit-btn");
      if (quoteBox) quoteBox.hidden = false;
      if (deltaEl) deltaEl.textContent = deltaSummary;
      if (totalEl) totalEl.textContent = "Calculating…";
      var renewalEl = byId("admin-exp-renewal");
      if (renewalEl) renewalEl.textContent = "";
      if (capEl && seatRole === "overseer") {
        capEl.textContent = "Full exploration in Darkmatter · No additional shared capacity.";
      } else if (capEl && deltaSeats > 0) {
        capEl.textContent = "Includes +" + (deltaSeats * 400).toLocaleString("en-US") + " MiB storage · +" +
          (deltaSeats * 4).toLocaleString("en-US") + " GiB transfer · +" +
          (deltaSeats * 400000).toLocaleString("en-US") + " writes · +" +
          (deltaSeats * 800).toLocaleString("en-US") + " MiB write volume";
      } else if (capEl) {
        capEl.textContent = "";
      }
      if (submitBtn) submitBtn.disabled = true;
      setExpStatus("", false);

      try {
        var reqOpts = {
          sessionEpoch: mySessionEpoch,
          signal: orgAbortController ? orgAbortController.signal : null
        };
        var orgBilling = await ensureOrgBillingState(activeOrg.id, reqOpts);
        if (!expState.open || myQuoteGen !== expState.quoteGen || mySessionEpoch !== sessionEpoch || myRenderGen !== renderGeneration) {
          return null;
        }
        var built = seatRole === "overseer"
          ? { allocations: [], reservations: [], overseer_allocations: buildOrgOverseerAllocationsWithOverrides(overridesMap, orgBilling.capacities) }
          : buildOrgAllocationsWithOverrides(overridesMap, orgBilling.state, orgBilling.capacities);
        if (seatRole === "overseer" ? !built.overseer_allocations.length : !built.allocations.length) return null;
        var cadenceEl = byId("admin-exp-cadence");
        syncPrepaid24mSelectOption(cadenceEl);
        var existingCadence = resolveActiveBillingCadence(orgBilling.state);
        var hasActiveSub = Boolean(existingCadence);
        var cadenceWrap = byId("admin-exp-cadence-wrap");
        if (cadenceWrap) cadenceWrap.hidden = hasActiveSub;
        if (existingCadence && cadenceEl) {
          cadenceEl.value = existingCadence;
        }
        var cadence = hasActiveSub
          ? existingCadence
          : selectedPurchaseCadence(cadenceEl);
        syncPrepaid24mConsentUI("admin-exp", cadence, seatRole, deltaSeats || 1, submitBtn, false);

        var payload = seatRole === "overseer"
          ? {
              organization_id: activeOrg.id,
              cadence: cadence,
              seat_role: "overseer",
              overseer_allocations: built.overseer_allocations
            }
          : Object.assign({
              organization_id: activeOrg.id,
              cadence: cadence,
              allocations: built.allocations
            }, built.reservations.length ? { reservations: built.reservations } : {});
        var key = JSON.stringify(payload);
        if (expState.quoteKey !== key || !expState.quoteRequestId) {
          expState.quoteKey = key;
          expState.quoteRequestId = makeRequestId();
        }
        var expCanceledId = null;
        if (prevExpQuoteOrderId) {
          try {
            await edgePost("billing-manage", {
              version: 1,
              action: "order_cancel",
              organization_id: activeOrg.id,
              order_id: prevExpQuoteOrderId
            }, reqOpts);
            expCanceledId = prevExpQuoteOrderId;
            expState.lastQuotedOrderId = null;
            expState.quoteRequestId = makeRequestId();
          } catch (_) {}
          if (!expState.open || myQuoteGen !== expState.quoteGen || mySessionEpoch !== sessionEpoch || myRenderGen !== renderGeneration) {
            return null;
          }
        }
        var quoted;
        try {
          quoted = await edgePost("billing-quote", Object.assign({ request_id: expState.quoteRequestId }, payload), reqOpts);
        } catch (err) {
          if (err && (err.message === "order_pending" || err.message === "order_conflict")) {
            var cancelableOrder = (pendingBillingOrder && pendingBillingOrder.order_id &&
              (pendingBillingOrder.status === "quoted" || pendingBillingOrder.status === "prepared") &&
              pendingBillingOrder.order_id !== expCanceledId)
              ? pendingBillingOrder
              : null;
            var cancelledId = null;
            if (cancelableOrder) {
              await edgePost("billing-manage", {
                version: 1,
                action: "order_cancel",
                organization_id: activeOrg.id,
                order_id: cancelableOrder.order_id
              }, reqOpts);
              cancelledId = cancelableOrder.order_id;
            } else {
              cancelledId = await cancelStaleUnconfirmedOrderOnConflict(activeOrg.id, expCanceledId, reqOpts);
            }
            if (cancelledId) {
              expState.quoteRequestId = makeRequestId();
              quoted = await edgePost("billing-quote", Object.assign({ request_id: expState.quoteRequestId }, payload), reqOpts);
            } else {
              throw err;
            }
          } else {
            throw err;
          }
        }
        if (!expState.open || myQuoteGen !== expState.quoteGen || mySessionEpoch !== sessionEpoch || myRenderGen !== renderGeneration) {
          return null;
        }
        validateSeatQuote(quoted, cadence, seatRole);
        expState.quote = quoted;
        if (quoted && quoted.order_id && (quoted.status === "quoted" || quoted.status === "prepared")) {
          expState.lastQuotedOrderId = quoted.order_id;
        }
        expState.quoteBillingGen = billingGenerationByOrg.get(activeOrg.id) || 0;
        if (totalEl) totalEl.textContent = formatModalMoney(quoted.amount) + " due now";
        var renewal = byId("admin-exp-renewal");
        if (renewal) renewal.textContent = formatSeatRoleLabel(seatRole) +
          " at renewal · " + renewalPrice(quoted) + " per seat, before applicable tax.";
        if (submitBtn) {
          var isZero = Number.isSafeInteger(quoted.amount) && quoted.amount === 0;
          submitBtn.textContent = expState.mode === "add_user"
            ? (isZero ? "Confirm & add users" : "Confirm & pay")
            : (isZero ? "Activate repositories" : "Confirm & pay");
          syncPrepaid24mConsentUI("admin-exp", cadence, seatRole, quotedRoleQuantity(quoted, seatRole) || deltaSeats || 1, submitBtn, Boolean(quoted.quote_id && !expState.submitBusy));
        } else {
          syncPrepaid24mConsentUI("admin-exp", cadence, seatRole, quoted.quantity || deltaSeats || 1, null, false);
        }
        return quoted;
      } catch (error) {
        if ((error && error.name === "AbortError") || !expState.open || myQuoteGen !== expState.quoteGen) return null;
        var errCode = (error && (error.code || error.message)) || "";
        var quoteTransition = classifyErr(error, { afterSubmit: false });
        lastTransitionState = quoteTransition;
        if (totalEl) totalEl.textContent = "Unavailable";
        if (errCode === "overseer_price_not_configured") {
          setExpStatus("Observer purchases are currently unavailable. No payment was taken.", true);
        } else {
          setExpStatus(
            quoteTransition.kind !== "action_failed"
              ? quoteTransition.message
              : "Could not calculate quote right now. Check your selection and try again.",
            true
          );
        }
        return null;
      } finally {
        if (myQuoteGen === expState.quoteGen) expState.quoteBusy = false;
      }
    }

    function recomputeAddUserPlan(immediate) {
      if (!expState.open || expState.mode !== "add_user" || !expState.projectId) return Promise.resolve();
      var input = byId("admin-exp-users-input");
      var roleSel = byId("admin-exp-seat-role");
      var roleHint = byId("admin-exp-role-hint");
      var mathEl = byId("admin-exp-seat-math");
      var quoteBox = byId("admin-exp-quote-box");
      var submitBtn = byId("admin-exp-submit-btn");
      var seatRole = (roleSel && roleSel.value === "overseer") ? "overseer" : "contributor";
      expState.seatRole = seatRole;
      var title = byId("admin-exp-title");
      if (title) title.textContent = seatRole === "overseer" ? "Add Observer" : "Add Contributor";
      if (roleHint) {
        roleHint.textContent = formatSeatRoleLabel(seatRole, "summary");
      }
      // A response for the previous role or handle list cannot enable payment.
      expState.quoteGen++;
      expState.quoteBusy = false;
      setExpStatus("", false);
      var parsed = parseGitHubUsernames(input ? input.value : "");
      expState.handles = parsed.handles;
      expState.quote = null;
      clearExpQuoteTimer();
      if (parsed.invalid) {
        if (mathEl) {
          mathEl.textContent = "Invalid GitHub username: " + parsed.invalid;
          if (mathEl.classList) mathEl.classList.remove("is-covered");
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) submitBtn.disabled = true;
        return Promise.resolve();
      }
      if (!parsed.handles.length) {
        if (mathEl) {
          mathEl.textContent = "Enter one or more GitHub usernames to calculate seats.";
          if (mathEl.classList) mathEl.classList.remove("is-covered");
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = "Add users";
          submitBtn.disabled = true;
        }
        return Promise.resolve();
      }

      var capEntry = lastCapacities.find(function (c) { return c.project_id === expState.projectId; });
      var meta = repoApprovalsMeta.get(expState.projectId) || { capacity: 0, assigned: 0, reserved: 0, overseer_capacity: 0, overseer_assigned: 0, overseer_reserved: 0 };
      var isOverseer = seatRole === "overseer";
      var currentCap = isOverseer
        ? Math.max(Number(capEntry && capEntry.overseer_capacity || 0), Number(meta.overseer_capacity || 0))
        : Math.max(Number(capEntry && capEntry.capacity || 0), Number(meta.capacity || 0));
      var assigned = isOverseer
        ? Math.max(Number(capEntry && capEntry.overseer_assigned || 0), Number(meta.overseer_assigned || 0))
        : Math.max(Number(capEntry && capEntry.assigned || 0), Number(meta.assigned || 0));
      var reserved = isOverseer ? Number(meta.overseer_reserved || 0) : Number(meta.reserved || 0);
      var freeSeats = Math.max(0, currentCap - (assigned + reserved));
      var needed = Math.max(0, parsed.handles.length - freeSeats);
      expState.neededSeats = needed;
      var roleWord = isOverseer ? "Observer seat" : "Contributor seat";
      var rolePlural = isOverseer ? "Observer seats" : "Contributor seats";

      if (needed === 0) {
        if (mathEl) {
          mathEl.textContent = "Covered by your existing seats (" + freeSeats + " open " + (freeSeats === 1 ? roleWord : rolePlural) + " on " + expState.repoLabel + ").";
          if (mathEl.classList) mathEl.classList.add("is-covered");
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = parsed.handles.length === 1 ? "Add user" : ("Add " + parsed.handles.length + " users");
          submitBtn.disabled = expState.submitBusy;
        }
        return Promise.resolve();
      }

      var targetCap = currentCap + needed;
      if (mathEl) {
        mathEl.textContent = "+" + needed + " additional " + (needed === 1 ? roleWord : rolePlural) + " needed" +
          " (" + currentCap + " -> " + targetCap + " " + rolePlural + " on " + expState.repoLabel + ").";
        if (mathEl.classList) mathEl.classList.remove("is-covered");
      }
      var overrides = new Map();
      overrides.set(expState.projectId, targetCap);
      var deltaSummary = "+" + needed + " " + (needed === 1 ? roleWord : rolePlural) + " on " + expState.repoLabel;
      var quoteOpts = { seatRole: seatRole };
      if (immediate || quoteDebounceMs <= 0) {
        return requestExpansionQuote(overrides, needed, deltaSummary, quoteOpts);
      }
      if (quoteBox) quoteBox.hidden = false;
      var totalEl = byId("admin-exp-quote-total");
      if (totalEl) totalEl.textContent = "Calculating…";
      if (submitBtn) submitBtn.disabled = true;
      return new Promise(function (resolve) {
        expQuoteTimer = setTimeoutFn(function () {
          expQuoteTimer = null;
          requestExpansionQuote(overrides, needed, deltaSummary, quoteOpts).then(resolve, function () { resolve(null); });
        }, quoteDebounceMs);
      });
    }

    function renderModalVerifiedRepos() {
      var listEl = byId("admin-exp-verified-list");
      if (!listEl) return;
      listEl.replaceChildren();
      if (!expState.verifiedRepos.length) {
        listEl.hidden = true;
        return;
      }
      listEl.hidden = false;
      for (var i = 0; i < expState.verifiedRepos.length; i++) {
        (function (row) {
          var li = doc.createElement("li");
          li.className = "exp-verified-row";
          var nameSpan = doc.createElement("span");
          nameSpan.className = "ds-mono";
          nameSpan.textContent = row.slug;

          var stepper = doc.createElement("div");
          stepper.className = "exp-stepper";
          var minus = doc.createElement("button");
          minus.type = "button";
          minus.textContent = "−";
          minus.disabled = row.capacity <= Math.max(1, row.currentCapacity);
          minus.onclick = function () {
            row.capacity = Math.max(Math.max(1, row.currentCapacity), row.capacity - 1);
            renderModalVerifiedRepos();
            quoteModalVerifiedRepos().catch(function () {});
          };
          var count = doc.createElement("span");
          count.className = "ds-tabular";
          count.textContent = String(row.capacity);
          var plus = doc.createElement("button");
          plus.type = "button";
          plus.textContent = "+";
          plus.onclick = function () {
            row.capacity = Math.min(1000, row.capacity + 1);
            renderModalVerifiedRepos();
            quoteModalVerifiedRepos().catch(function () {});
          };
          stepper.appendChild(minus);
          stepper.appendChild(count);
          stepper.appendChild(plus);
          li.appendChild(nameSpan);
          li.appendChild(stepper);
          listEl.appendChild(li);
        })(expState.verifiedRepos[i]);
      }
    }

    function quoteModalVerifiedRepos() {
      if (!expState.open || expState.mode !== "add_repo" || !expState.verifiedRepos.length) return Promise.resolve(null);
      var overrides = new Map();
      var deltaSeats = 0;
      for (var i = 0; i < expState.verifiedRepos.length; i++) {
        var r = expState.verifiedRepos[i];
        overrides.set(r.project_id, r.capacity);
        deltaSeats += Math.max(0, r.capacity - r.currentCapacity);
      }
      var label = expState.verifiedRepos.length === 1
        ? ("+" + deltaSeats + (deltaSeats === 1 ? " seat" : " seats") + " for " + expState.verifiedRepos[0].slug)
        : ("+" + deltaSeats + (deltaSeats === 1 ? " seat" : " seats") + " across " + expState.verifiedRepos.length + " repositories");
      return requestExpansionQuote(overrides, deltaSeats, label);
    }

    function repositoryConsentIsStale(err) {
      return Boolean(err && err.status === 403 && err.message === "repository_verification_required" &&
        err.recovery && err.recovery.authority_freshness === "stale");
    }

    function repositoryAccessRevokedError(err) {
      if (!err || repositoryConsentIsStale(err)) return false;
      var code = String((err.code || err.message || "")).toLowerCase();
      return err.status === 403 || err.status === 404 ||
        code === "repository_not_found" ||
        code === "repository_access_denied" ||
        code === "repository_verification_required" ||
        code === "permission_denied" ||
        code === "authorization_denied" ||
        code === "access_denied" ||
        code === "forbidden" ||
        code === "not_found";
    }

    function saveRepoConsentDraft(intentKind, opts) {
      var actor = currentUser && currentUser.id;
      if (!actor) return null;
      var o = opts || {};
      var rawRepos = Array.isArray(o.repos) ? o.repos : [];
      var normalizedRepos = [];
      var seen = new Set();
      for (var i = 0; i < rawRepos.length; i++) {
        var r = rawRepos[i];
        if (!r || typeof r.slug !== "string" || !r.slug.trim()) continue;
        var key = r.slug.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        normalizedRepos.push({
          project_id: typeof r.project_id === "string" ? r.project_id : null,
          slug: r.slug.trim(),
          capacity: Number.isSafeInteger(r.capacity) && r.capacity >= 0 ? Math.min(1000, r.capacity) : 0,
          overseer_capacity: Number.isSafeInteger(r.overseer_capacity) && r.overseer_capacity >= 0 ? Math.min(1000, r.overseer_capacity) : 0
        });
      }
      var cadence = (o.cadence === "year" || o.cadence === "24_month" || o.cadence === "month") ? o.cadence : "month";
      var rawSlugs = typeof o.rawSlugs === "string" && o.rawSlugs.trim()
        ? o.rawSlugs.trim()
        : normalizedRepos.map(function (r) { return r.slug; }).join("\n");
      var draft = {
        version: 1,
        actor: actor,
        githubSubject: githubSubject(currentUser) || null,
        intentKind: intentKind === "add_repo" ? "add_repo" : "onboarding",
        organizationId: o.organizationId || (activeOrg ? activeOrg.id : null),
        cloudOrgId: o.cloudOrgId || (activeOrg ? activeOrg.cloud_org_id : null),
        cadence: cadence,
        rawSlugs: rawSlugs,
        source: o.source || null,
        repos: normalizedRepos,
        savedAt: nowSec()
      };
      storeSet("pending_repo_consent_draft", draft);
      return draft;
    }

    function readRepoConsentDraft(actor) {
      var draft = storeGet("pending_repo_consent_draft", 16384);
      if (!draft || typeof draft !== "object") return null;
      var expired = !Number.isSafeInteger(draft.savedAt) || (nowSec() - draft.savedAt) < 0 || (nowSec() - draft.savedAt) >= 1800;
      if (expired || !draft.actor) {
        clearPendingRepoConsentDrafts();
        return null;
      }
      if (!actor || draft.actor !== actor) {
        clearPendingRepoConsentDrafts();
        return null;
      }
      return draft;
    }

    function mergeDraftReposWithSlugs(parsedSlugs, existingVerified, savedDraft, fallbackContrib, fallbackObs) {
      var bySlug = new Map();
      if (savedDraft && Array.isArray(savedDraft.repos)) {
        for (var i = 0; i < savedDraft.repos.length; i++) {
          var dr = savedDraft.repos[i];
          if (dr && typeof dr.slug === "string" && dr.slug) bySlug.set(dr.slug.toLowerCase(), dr);
        }
      }
      if (Array.isArray(existingVerified)) {
        for (var j = 0; j < existingVerified.length; j++) {
          var ev = existingVerified[j];
          if (ev && typeof ev.slug === "string" && ev.slug) bySlug.set(ev.slug.toLowerCase(), ev);
        }
      }
      return parsedSlugs.map(function (item) {
        var prev = bySlug.get(item.slug.toLowerCase()) || null;
        return {
          project_id: prev && prev.project_id ? prev.project_id : null,
          slug: item.slug,
          capacity: prev && Number.isSafeInteger(prev.capacity) && prev.capacity >= 0 ? prev.capacity : fallbackContrib,
          overseer_capacity: prev && Number.isSafeInteger(prev.overseer_capacity) && prev.overseer_capacity >= 0 ? prev.overseer_capacity : fallbackObs
        };
      });
    }

    function renderReauthRemovedReposNotice(elementId, removedSlugs) {
      var el = byId(elementId);
      if (!el) return;
      if (!Array.isArray(removedSlugs) || !removedSlugs.length) {
        el.hidden = true;
        el.textContent = "";
        return;
      }
      el.hidden = false;
      el.textContent = "Removed or inaccessible repositories omitted after GitHub reauthorization: " +
        removedSlugs.join(", ") +
        ". Review your remaining per-repository seat counts and fresh server quote before confirming.";
    }

    function repositoryVerificationMessage(err) {
      if (err && (err.status === 429 || err.status >= 500)) {
        return "Repository verification is temporarily unavailable. Try again shortly.";
      }
      return "Could not verify GitHub repository access. Check repository administration and organization access.";
    }

    async function verifyModalRepos() {
      if (!activeOrg || !expState.open || expState.mode !== "add_repo" || expState.verifyBusy) return;
      var input = byId("admin-exp-repos-input");
      var verifyBtn = byId("admin-exp-verify-btn");
      var ghAuthBtn = byId("admin-exp-gh-auth-btn");
      var cadenceEl = byId("admin-exp-cadence");
      var parsed = parseModalRepoSlugs(input ? input.value : "");
      if (parsed.invalid || !parsed.slugs.length) {
        setExpStatus("Enter one or more valid GitHub repositories as owner/repo.", true);
        return;
      }
      var needsToken = parsed.slugs.some(function (s) {
        return !orgProjects.some(function (p) {
          return String(p.name || p.project_id || "").toLowerCase() === s.slug.toLowerCase();
        });
      });
      var actorId = currentUser && currentUser.id;
      var activeConsentDraft = readRepoConsentDraft(actorId);
      function requestRepoConsent() {
        var draftRepos = mergeDraftReposWithSlugs(parsed.slugs, expState.verifiedRepos, activeConsentDraft, 1, 0);
        var chosenCadence = selectedPurchaseCadence(cadenceEl);
        saveRepoConsentDraft("add_repo", {
          organizationId: activeOrg.id,
          cloudOrgId: activeOrg.cloud_org_id,
          cadence: chosenCadence,
          rawSlugs: input ? input.value : "",
          repos: draftRepos
        });
        storeSet("pending_add_repos", {
          actor: actorId,
          cloudOrgId: activeOrg.cloud_org_id,
          rawSlugs: input ? input.value : "",
          cadence: chosenCadence,
          repos: draftRepos,
          savedAt: nowSec()
        });
        if (ghAuthBtn) ghAuthBtn.hidden = false;
        setExpStatus("Authorize GitHub repository access to continue. Your per-repository seat choices and cadence were preserved for this account.", false);
      }
      if (needsToken && !inMemoryProviderToken) {
        requestRepoConsent();
        return;
      }

      expState.verifyBusy = true;
      if (verifyBtn) verifyBtn.disabled = true;
      if (ghAuthBtn) ghAuthBtn.hidden = true;
      renderReauthRemovedReposNotice("admin-exp-reauth-notice", []);
      setExpStatus("Verifying repositories…", false);
      var reqOpts = {
        sessionEpoch: sessionEpoch,
        signal: orgAbortController ? orgAbortController.signal : null
      };
      try {
        var verified = [];
        var removedSlugs = [];
        var preservedBySlug = new Map();
        var mergedBeforeVerify = mergeDraftReposWithSlugs(parsed.slugs, expState.verifiedRepos, activeConsentDraft, 1, 0);
        for (var mIdx = 0; mIdx < mergedBeforeVerify.length; mIdx++) {
          preservedBySlug.set(mergedBeforeVerify[mIdx].slug.toLowerCase(), mergedBeforeVerify[mIdx]);
        }
        for (var i = 0; i < parsed.slugs.length; i++) {
          var item = parsed.slugs[i];
          var existingProj = orgProjects.find(function (p) {
            return String(p.name || p.project_id || "").toLowerCase() === item.slug.toLowerCase();
          });
          var projId;
          if (existingProj) {
            projId = existingProj.project_id;
          } else {
            var enrolled;
            try {
              enrolled = await edgePost("repository-enroll", {
                request_id: makeRequestId(),
                provider: "github",
                repository: item.slug,
                organization_id: activeOrg.id,
                provider_token: inMemoryProviderToken
              }, reqOpts);
            } catch (enrollErr) {
              if (!expState.open || !activeOrg || (enrollErr && enrollErr.name === "AbortError")) return;
              if (repositoryConsentIsStale(enrollErr)) {
                clearProviderToken();
                requestRepoConsent();
                return;
              }
              if (repositoryAccessRevokedError(enrollErr) && parsed.slugs.length > 1) {
                removedSlugs.push(item.slug);
                continue;
              }
              throw enrollErr;
            }
            if (!expState.open) return;
            projId = (enrolled && enrolled.project_id) || item.slug;
          }
          var orgBilling = await ensureOrgBillingState(activeOrg.id, reqOpts);
          if (!expState.open) return;
          var existingCapEntry = orgBilling.capacities.find(function (c) { return c.project_id === projId; });
          var currCap = Number(existingCapEntry && existingCapEntry.capacity || 0);
          var currObsCap = Number(existingCapEntry && existingCapEntry.overseer_capacity || 0);
          var prevDraftRow = preservedBySlug.get(item.slug.toLowerCase()) || null;
          var targetContrib = prevDraftRow && Number.isSafeInteger(prevDraftRow.capacity) && prevDraftRow.capacity >= currCap
            ? prevDraftRow.capacity
            : (currCap > 0 ? currCap + 1 : 1);
          var targetObs = prevDraftRow && Number.isSafeInteger(prevDraftRow.overseer_capacity) && prevDraftRow.overseer_capacity >= currObsCap
            ? prevDraftRow.overseer_capacity
            : currObsCap;
          verified.push({
            project_id: projId,
            slug: item.slug,
            capacity: targetContrib,
            overseer_capacity: targetObs,
            currentCapacity: currCap,
            currentOverseerCapacity: currObsCap
          });
        }
        if (!verified.length) {
          if (removedSlugs.length) {
            renderReauthRemovedReposNotice("admin-exp-reauth-notice", removedSlugs);
            setExpStatus("None of the requested repositories could be verified after reauthorization.", true);
          }
          return;
        }
        expState.verifiedRepos = verified;
        if (activeConsentDraft && activeConsentDraft.intentKind === "add_repo") {
          if (cadenceEl && (activeConsentDraft.cadence === "month" || activeConsentDraft.cadence === "year" || activeConsentDraft.cadence === "24_month")) {
            cadenceEl.value = activeConsentDraft.cadence;
          }
          storeRemove("pending_repo_consent_draft");
        }
        renderReauthRemovedReposNotice("admin-exp-reauth-notice", removedSlugs);
        setExpStatus(
          removedSlugs.length
            ? ("Verified " + verified.length + (verified.length === 1 ? " repository" : " repositories") + ". Omitted unavailable: " + removedSlugs.join(", ") + ". Review fresh quote before confirming.")
            : ("Verified " + verified.length + (verified.length === 1 ? " repository." : " repositories.")),
          false
        );
        renderModalVerifiedRepos();
        await quoteModalVerifiedRepos();
      } catch (err) {
        if (!expState.open || !activeOrg || (err && err.name === "AbortError")) return;
        if (repositoryConsentIsStale(err)) {
          clearProviderToken();
          requestRepoConsent();
          return;
        }
        setExpStatus(repositoryVerificationMessage(err), true);
      } finally {
        expState.verifyBusy = false;
        if (verifyBtn) verifyBtn.disabled = false;
      }
    }

    function openAddUserModal(projectId, seatRole) {
      if (!activeOrg || contributorOnlyMode) return;
      var targetId = projectId || selectedRepoProjectId || (orgProjects[0] && orgProjects[0].project_id);
      if (!targetId) {
        openAddRepoModal();
        return;
      }
      closeExpansionModal();
      expState.open = true;
      expState.mode = "add_user";
      expState.projectId = targetId;
      expState.repoLabel = resolveProjectLabel(targetId);

      var modal = byId("admin-expansion-modal");
      var eyebrow = byId("admin-exp-eyebrow");
      var usersPane = byId("admin-exp-users-pane");
      var reposPane = byId("admin-exp-repos-pane");
      var relinquishPane = byId("admin-exp-relinquish-pane");
      var usersSub = byId("admin-exp-users-sub");
      var role = byId("admin-exp-seat-role");
      if (role) role.value = seatRole === "overseer" ? "overseer" : "contributor";
      if (eyebrow) eyebrow.textContent = expState.repoLabel;
      if (usersSub) usersSub.textContent = "One seat per person on this repository. We’ll use open seats first.";
      if (usersPane) usersPane.hidden = false;
      if (reposPane) reposPane.hidden = true;
      if (relinquishPane) relinquishPane.hidden = true;
      if (modal) {
        if (settingsDrawerOpen) {
          var roleTitle = seatRole === "overseer" ? "Add Observer" : "Add Contributor";
          embedInSettingsSubview("expansion", modal, (expState.repoLabel ? expState.repoLabel + " / " : "") + roleTitle);
        }
        modal.hidden = false;
      }
      syncPrepaid24mSelectors();
      recomputeAddUserPlan(true);
    }

    function openAddRepoModal(prefillSlugs) {
      if (!activeOrg || contributorOnlyMode) return;
      closeExpansionModal();
      expState.open = true;
      expState.mode = "add_repo";

      var modal = byId("admin-expansion-modal");
      var eyebrow = byId("admin-exp-eyebrow");
      var title = byId("admin-exp-title");
      var usersPane = byId("admin-exp-users-pane");
      var reposPane = byId("admin-exp-repos-pane");
      var relinquishPane = byId("admin-exp-relinquish-pane");
      var reposInput = byId("admin-exp-repos-input");
      var submitBtn = byId("admin-exp-submit-btn");
      if (eyebrow) eyebrow.textContent = orgDisplayName(activeOrg);
      if (title) title.textContent = "Add repositories";
      if (usersPane) usersPane.hidden = true;
      if (reposPane) reposPane.hidden = false;
      if (relinquishPane) relinquishPane.hidden = true;
      if (reposInput && typeof prefillSlugs === "string") reposInput.value = prefillSlugs;
      if (submitBtn) {
        submitBtn.textContent = "Confirm & pay";
        submitBtn.disabled = true;
      }
      if (modal) {
        if (settingsDrawerOpen) {
          embedInSettingsSubview("expansion", modal, orgDisplayName(activeOrg) + " / Add repositories");
        }
        modal.hidden = false;
      }
      syncPrepaid24mSelectors();
    }

    function relinquishRepoMetrics(projectId, seatRole) {
      var capEntry = lastCapacities.find(function (c) { return c && c.project_id === projectId; });
      var meta = repoApprovalsMeta.get(projectId) || { capacity: 0, assigned: 0, reserved: 0, overseer_capacity: 0, overseer_assigned: 0, overseer_reserved: 0 };
      var isOverseer = seatRole === "overseer";
      var currentCap = isOverseer
        ? Math.max(Number(capEntry && capEntry.overseer_capacity || 0), Number(meta.overseer_capacity || 0))
        : Math.max(Number(capEntry && capEntry.capacity || 0), Number(meta.capacity || 0));
      var assigned = isOverseer
        ? Math.max(Number(capEntry && capEntry.overseer_assigned || 0), Number(meta.overseer_assigned || 0))
        : Math.max(Number(capEntry && capEntry.assigned || 0), Number(meta.assigned || 0));
      var reserved = isOverseer ? Number(meta.overseer_reserved || 0) : Number(meta.reserved || 0);
      var minRoleFloor = isOverseer ? 0 : 1;
      var effectiveFloor = Math.max(minRoleFloor, assigned + reserved);
      return {
        isOverseer: isOverseer,
        currentCap: currentCap,
        assigned: assigned + reserved,
        minRoleFloor: minRoleFloor,
        effectiveFloor: effectiveFloor
      };
    }

    function syncRelinquishSeatsTargetDefault() {
      var repoSel = byId("admin-exp-relinquish-repo");
      var roleSel = byId("admin-exp-relinquish-role");
      var targetInput = byId("admin-exp-relinquish-target");
      if (!repoSel || !roleSel || !targetInput) return;
      var projId = repoSel.value;
      var seatRole = roleSel.value === "overseer" ? "overseer" : "contributor";
      var m = relinquishRepoMetrics(projId, seatRole);
      var maxTarget = Math.max(0, m.currentCap - 1);
      var suggested = m.currentCap > m.effectiveFloor ? Math.max(m.effectiveFloor, m.currentCap - 1) : Math.max(m.minRoleFloor, maxTarget);
      targetInput.min = String(m.minRoleFloor);
      targetInput.max = String(Math.max(m.minRoleFloor, m.currentCap));
      targetInput.value = String(suggested);
    }

    async function requestRelinquishQuote(projectId, seatRole, currentCap, targetCap, renewalDateText) {
      if (!activeOrg || !expState.open || expState.mode !== "relinquish_seats") return null;
      var myQuoteGen = ++expState.quoteGen;
      var mySessionEpoch = sessionEpoch;
      var myRenderGen = renderGeneration;
      expState.quoteBusy = true;
      expState.quote = null;

      var roleLabel = formatSeatRoleLabel(seatRole);
      var repoLabel = resolveProjectLabel(projectId);
      var seatWord = targetCap === 1 ? "seat" : "seats";
      var deltaSummary = currentCap + " -> " + targetCap + " " + roleLabel + " " + seatWord + " on " + repoLabel;

      var quoteBox = byId("admin-exp-quote-box");
      var deltaEl = byId("admin-exp-quote-delta");
      var totalEl = byId("admin-exp-quote-total");
      var renewalEl = byId("admin-exp-renewal");
      var capEl = byId("admin-exp-quote-capacity");
      var cadenceWrap = byId("admin-exp-cadence-wrap");
      var submitBtn = byId("admin-exp-submit-btn");
      if (quoteBox) quoteBox.hidden = false;
      if (cadenceWrap) cadenceWrap.hidden = true;
      resetPrepaid24mConsentUI("admin-exp");
      if (deltaEl) deltaEl.textContent = deltaSummary;
      if (totalEl) totalEl.textContent = "Calculating…";
      if (renewalEl) renewalEl.textContent = "";
      if (capEl) {
        capEl.textContent = "Dropping a seat keeps current access through " + renewalDateText +
          " with no mid-cycle charge and reduces that seat's price from the next full billing period.";
      }
      if (submitBtn) {
        submitBtn.textContent = "Confirm seat reduction";
        submitBtn.disabled = true;
      }
      setExpStatus("", false);

      try {
        var reqOpts = {
          sessionEpoch: mySessionEpoch,
          signal: orgAbortController ? orgAbortController.signal : null
        };
        var orgBilling = await ensureOrgBillingState(activeOrg.id, reqOpts);
        if (!expState.open || expState.mode !== "relinquish_seats" || myQuoteGen !== expState.quoteGen || mySessionEpoch !== sessionEpoch || myRenderGen !== renderGeneration) {
          return null;
        }
        var activeRenewalDate = formatRelinquishRenewalDate(orgBilling.state);
        expState.renewalDateText = activeRenewalDate;
        var cadence = resolveActiveBillingCadence(orgBilling.state) || "month";
        var payload;
        if (seatRole === "overseer") {
          var ovAllocs = buildOrgOverseerAllocationsForReduction(projectId, targetCap, orgBilling.capacities);
          payload = {
            organization_id: activeOrg.id,
            cadence: cadence,
            seat_role: "overseer",
            overseer_allocations: ovAllocs
          };
        } else {
          var built = buildOrgAllocationsForReduction(projectId, targetCap, orgBilling.state, orgBilling.capacities);
          payload = Object.assign({
            organization_id: activeOrg.id,
            cadence: cadence,
            seat_role: "contributor",
            allocations: built.allocations
          }, built.reservations.length ? { reservations: built.reservations } : {});
        }
        var key = "relinquish:" + JSON.stringify(payload);
        if (expState.quoteKey !== key || !expState.quoteRequestId) {
          expState.quoteKey = key;
          expState.quoteRequestId = makeRequestId();
        }
        var quoted;
        try {
          quoted = await edgePost("billing-quote", Object.assign({ request_id: expState.quoteRequestId }, payload), reqOpts);
        } catch (err) {
          if (err && (err.message === "order_pending" || err.message === "order_conflict") &&
              pendingBillingOrder && pendingBillingOrder.order_id &&
              (pendingBillingOrder.status === "quoted" || pendingBillingOrder.status === "prepared")) {
            await edgePost("billing-manage", {
              action: "order_cancel",
              organization_id: activeOrg.id,
              order_id: pendingBillingOrder.order_id
            }, reqOpts);
            expState.quoteRequestId = makeRequestId();
            quoted = await edgePost("billing-quote", Object.assign({ request_id: expState.quoteRequestId }, payload), reqOpts);
          } else {
            throw err;
          }
        }
        if (!expState.open || expState.mode !== "relinquish_seats" || myQuoteGen !== expState.quoteGen || mySessionEpoch !== sessionEpoch || myRenderGen !== renderGeneration) {
          return null;
        }
        validateSeatQuote(quoted, cadence, seatRole);
        expState.quote = quoted;
        expState.quoteBillingGen = billingGenerationByOrg.get(activeOrg.id) || 0;
        var droppedCount = Math.max(1, currentCap - targetCap);
        var savingsCents = droppedCount * Number(quoted.unit_cents || 0);
        if (totalEl) totalEl.textContent = "$0 due today";
        if (renewalEl) {
          renewalEl.textContent = "$0 due today · Next full billing period: " + formatModalMoney(quoted.amount) +
            ", saving " + formatModalMoney(savingsCents) + ".";
        }
        if (capEl) {
          capEl.textContent = "Dropping a seat keeps current access through " + activeRenewalDate +
            " with no mid-cycle charge and reduces that seat's price from the next full billing period.";
        }
        if (submitBtn) {
          submitBtn.textContent = "Confirm seat reduction";
          submitBtn.disabled = !quoted.quote_id || expState.submitBusy;
        }
        return quoted;
      } catch (error) {
        if ((error && error.name === "AbortError") || !expState.open || myQuoteGen !== expState.quoteGen) return null;
        var quoteTransition = classifyErr(error, { afterSubmit: false });
        lastTransitionState = quoteTransition;
        if (totalEl) totalEl.textContent = "Unavailable";
        setExpStatus(
          quoteTransition.kind !== "action_failed"
            ? quoteTransition.message
            : "Could not calculate seat reduction quote right now. Check your selection and try again.",
          true
        );
        return null;
      } finally {
        if (myQuoteGen === expState.quoteGen) expState.quoteBusy = false;
      }
    }

    function recomputeRelinquishSeatsPlan(immediate) {
      if (!expState.open || expState.mode !== "relinquish_seats") return Promise.resolve();
      var repoSel = byId("admin-exp-relinquish-repo");
      var roleSel = byId("admin-exp-relinquish-role");
      var targetInput = byId("admin-exp-relinquish-target");
      var mathEl = byId("admin-exp-relinquish-math");
      var policyEl = byId("admin-exp-relinquish-policy");
      var quoteBox = byId("admin-exp-quote-box");
      var submitBtn = byId("admin-exp-submit-btn");

      var projectId = repoSel ? repoSel.value : "";
      var seatRole = (roleSel && roleSel.value === "overseer") ? "overseer" : "contributor";
      expState.projectId = projectId;
      expState.repoLabel = resolveProjectLabel(projectId);
      expState.seatRole = seatRole;
      expState.quoteGen++;
      expState.quoteBusy = false;
      expState.quote = null;
      clearExpQuoteTimer();
      setExpStatus("", false);

      var renewalDateText = formatRelinquishRenewalDate(billingStateSnapshot);
      expState.renewalDateText = renewalDateText;
      if (policyEl) {
        policyEl.textContent = "Dropping a seat keeps current access through " + renewalDateText +
          " with no mid-cycle charge and reduces that seat's price from the next full billing period.";
      }

      if (!projectId) {
        if (mathEl) mathEl.textContent = "Select a repository to reduce paid seats.";
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = "Confirm seat reduction";
          submitBtn.disabled = true;
        }
        return Promise.resolve();
      }

      var m = relinquishRepoMetrics(projectId, seatRole);
      var roleLabel = formatSeatRoleLabel(m.isOverseer ? "overseer" : "contributor");
      var rawTarget = targetInput ? String(targetInput.value || "").trim() : "";
      var parsedTarget = rawTarget === "" ? NaN : Number(rawTarget);
      expState.currentSeats = m.currentCap;
      expState.targetSeats = Number.isSafeInteger(parsedTarget) ? parsedTarget : 0;

      if (m.currentCap <= m.minRoleFloor) {
        if (mathEl) {
          mathEl.textContent = m.isOverseer
            ? ("No paid Observer seats to relinquish on " + expState.repoLabel + ".")
            : ("This repository has " + m.currentCap + " paid Contributor seat. Keep at least 1 Contributor seat on an active repository, or drop the repository from Repositories.");
          if (mathEl.classList) {
            mathEl.classList.remove("is-covered");
            mathEl.classList.add("is-warning");
          }
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = "Confirm seat reduction";
          submitBtn.disabled = true;
        }
        return Promise.resolve();
      }

      if (!Number.isSafeInteger(parsedTarget) || parsedTarget < 0 || parsedTarget >= m.currentCap) {
        if (mathEl) {
          mathEl.textContent = "Choose a target lower than your current " + m.currentCap + " paid " + roleLabel +
            (m.currentCap === 1 ? " seat." : " seats.");
          if (mathEl.classList) {
            mathEl.classList.remove("is-covered");
            mathEl.classList.add("is-warning");
          }
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = "Confirm seat reduction";
          submitBtn.disabled = true;
        }
        return Promise.resolve();
      }

      if (!m.isOverseer && parsedTarget < 1) {
        if (mathEl) {
          mathEl.textContent = "Keep at least 1 Contributor seat on an active repository, or drop the repository instead.";
          if (mathEl.classList) {
            mathEl.classList.remove("is-covered");
            mathEl.classList.add("is-warning");
          }
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = "Confirm seat reduction";
          submitBtn.disabled = true;
        }
        return Promise.resolve();
      }

      if (parsedTarget < m.assigned) {
        var excess = m.assigned - parsedTarget;
        if (mathEl) {
          mathEl.textContent = "Revoke or unassign " + excess + " excess " + roleLabel +
            (excess === 1 ? " user" : " users") + " first (" + m.assigned + " currently assigned on " + expState.repoLabel + ").";
          if (mathEl.classList) {
            mathEl.classList.remove("is-covered");
            mathEl.classList.add("is-warning");
          }
        }
        if (quoteBox) quoteBox.hidden = true;
        if (submitBtn) {
          submitBtn.textContent = "Confirm seat reduction";
          submitBtn.disabled = true;
        }
        return Promise.resolve();
      }

      if (mathEl) {
        mathEl.textContent = m.currentCap + " -> " + parsedTarget + " " + roleLabel +
          (parsedTarget === 1 ? " seat" : " seats") + " on " + expState.repoLabel +
          " (" + m.assigned + " currently assigned).";
        if (mathEl.classList) {
          mathEl.classList.remove("is-warning");
          mathEl.classList.add("is-covered");
        }
      }

      if (immediate || quoteDebounceMs <= 0) {
        return requestRelinquishQuote(projectId, seatRole, m.currentCap, parsedTarget, renewalDateText);
      }
      if (quoteBox) quoteBox.hidden = false;
      var totalEl = byId("admin-exp-quote-total");
      if (totalEl) totalEl.textContent = "Calculating…";
      if (submitBtn) submitBtn.disabled = true;
      return new Promise(function (resolve) {
        expQuoteTimer = setTimeoutFn(function () {
          expQuoteTimer = null;
          requestRelinquishQuote(projectId, seatRole, m.currentCap, parsedTarget, renewalDateText).then(resolve, function () { resolve(null); });
        }, quoteDebounceMs);
      });
    }

    function openRelinquishSeatsModal(projectId, seatRole) {
      if (!activeOrg || contributorOnlyMode) return;
      closeExpansionModal();
      expState.open = true;
      expState.mode = "relinquish_seats";

      var modal = byId("admin-expansion-modal");
      var eyebrow = byId("admin-exp-eyebrow");
      var title = byId("admin-exp-title");
      var usersPane = byId("admin-exp-users-pane");
      var reposPane = byId("admin-exp-repos-pane");
      var relinquishPane = byId("admin-exp-relinquish-pane");
      var repoSel = byId("admin-exp-relinquish-repo");
      var roleSel = byId("admin-exp-relinquish-role");
      var submitBtn = byId("admin-exp-submit-btn");

      var repoIds = [];
      var seenRepos = new Set();
      for (var i = 0; i < lastCapacities.length; i++) {
        var cap = lastCapacities[i];
        if (cap && cap.project_id && !seenRepos.has(cap.project_id)) {
          seenRepos.add(cap.project_id);
          repoIds.push(cap.project_id);
        }
      }
      for (var j = 0; j < orgProjects.length; j++) {
        var proj = orgProjects[j];
        if (proj && proj.project_id && !seenRepos.has(proj.project_id)) {
          seenRepos.add(proj.project_id);
          repoIds.push(proj.project_id);
        }
      }
      if (repoSel) {
        repoSel.replaceChildren();
        for (var k = 0; k < repoIds.length; k++) {
          var opt = doc.createElement("option");
          opt.value = repoIds[k];
          opt.textContent = resolveProjectLabel(repoIds[k]);
          repoSel.appendChild(opt);
        }
        var chosenRepo = (projectId && seenRepos.has(projectId))
          ? projectId
          : (selectedRepoProjectId && seenRepos.has(selectedRepoProjectId) ? selectedRepoProjectId : (repoIds[0] || ""));
        repoSel.value = chosenRepo;
      }

      if (roleSel) {
        if (seatRole === "overseer" || seatRole === "contributor") {
          roleSel.value = seatRole;
        } else {
          var activeRepoId = repoSel ? repoSel.value : "";
          var contribMetrics = relinquishRepoMetrics(activeRepoId, "contributor");
          var overseerMetrics = relinquishRepoMetrics(activeRepoId, "overseer");
          roleSel.value = (contribMetrics.currentCap <= 1 && overseerMetrics.currentCap > 0) ? "overseer" : "contributor";
        }
      }

      if (eyebrow) eyebrow.textContent = orgDisplayName(activeOrg);
      if (title) title.textContent = "Relinquish seats";
      if (usersPane) usersPane.hidden = true;
      if (reposPane) reposPane.hidden = true;
      if (relinquishPane) relinquishPane.hidden = false;
      if (submitBtn) {
        submitBtn.textContent = "Confirm seat reduction";
        submitBtn.disabled = true;
      }
      if (modal) {
        if (settingsDrawerOpen) {
          embedInSettingsSubview("expansion", modal, orgDisplayName(activeOrg) + " / Relinquish seats");
        }
        modal.hidden = false;
      }
      syncRelinquishSeatsTargetDefault();
      if (!billingReady || !lastCapacities.length) {
        var myEpoch = sessionEpoch;
        var myGen = renderGeneration;
        var myOrgId = activeOrg.id;
        ensureOrgBillingState(myOrgId, {
          sessionEpoch: myEpoch,
          signal: orgAbortController ? orgAbortController.signal : null
        }, true).then(function () {
          if (!expState.open || expState.mode !== "relinquish_seats" || myEpoch !== sessionEpoch || myGen !== renderGeneration) return;
          if (repoSel && lastCapacities.length) {
            var existingVals = new Set();
            for (var c = 0; c < repoSel.children.length; c++) {
              if (repoSel.children[c]) existingVals.add(repoSel.children[c].value);
            }
            for (var n = 0; n < lastCapacities.length; n++) {
              var capItem = lastCapacities[n];
              if (capItem && capItem.project_id && !existingVals.has(capItem.project_id)) {
                var newOpt = doc.createElement("option");
                newOpt.value = capItem.project_id;
                newOpt.textContent = resolveProjectLabel(capItem.project_id);
                repoSel.appendChild(newOpt);
                existingVals.add(capItem.project_id);
              }
            }
            if (!repoSel.value && lastCapacities[0] && lastCapacities[0].project_id) {
              repoSel.value = lastCapacities[0].project_id;
            }
          }
          if (roleSel && seatRole !== "overseer" && seatRole !== "contributor") {
            var activeId = repoSel ? repoSel.value : "";
            var cMet = relinquishRepoMetrics(activeId, "contributor");
            var oMet = relinquishRepoMetrics(activeId, "overseer");
            roleSel.value = (cMet.currentCap <= 1 && oMet.currentCap > 0) ? "overseer" : "contributor";
          }
          syncRelinquishSeatsTargetDefault();
          recomputeRelinquishSeatsPlan(true).catch(function () {});
        }).catch(function () {});
      } else {
        recomputeRelinquishSeatsPlan(true);
      }
    }

    function normalizeBatchItems(handles, existingItems) {
      var byKey = new Map();
      if (Array.isArray(existingItems)) {
        for (var eIdx = 0; eIdx < existingItems.length; eIdx++) {
          var ex = existingItems[eIdx];
          if (!ex || typeof ex.login !== "string" || !ex.login.trim()) continue;
          var cleanEx = ex.login.trim().replace(/^@/, "");
          byKey.set(cleanEx.toLowerCase(), {
            login: cleanEx,
            requestId: (typeof ex.requestId === "string" && ex.requestId) ? ex.requestId : makeRequestId(),
            status: (ex.status === "assigned" || ex.status === "already_assigned" || ex.status === "failed" || ex.status === "timeout_unknown") ? ex.status : "pending",
            detail: typeof ex.detail === "string" ? ex.detail : ""
          });
        }
      }
      var ordered = [];
      var seen = new Set();
      var src = Array.isArray(handles) ? handles : [];
      for (var i = 0; i < src.length; i++) {
        var raw = typeof src[i] === "string" ? src[i] : (src[i] && src[i].login ? src[i].login : "");
        var clean = String(raw || "").trim().replace(/^@/, "");
        if (!clean) continue;
        var key = clean.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        if (byKey.has(key)) {
          ordered.push(byKey.get(key));
        } else {
          ordered.push({
            login: clean,
            requestId: (src[i] && typeof src[i].requestId === "string" && src[i].requestId) ? src[i].requestId : makeRequestId(),
            status: (src[i] && (src[i].status === "assigned" || src[i].status === "already_assigned" || src[i].status === "failed" || src[i].status === "timeout_unknown")) ? src[i].status : "pending",
            detail: (src[i] && typeof src[i].detail === "string") ? src[i].detail : ""
          });
        }
      }
      return ordered;
    }

    function isBatchTimeoutError(err) {
      if (!err) return false;
      if (err.status === 408 || err.status === 504) return true;
      var code = String(err.code || err.message || "").toLowerCase();
      return err.name === "TimeoutError" || code.indexOf("timeout") !== -1 || code.indexOf("timed_out") !== -1 || code.indexOf("network") !== -1;
    }

    async function reconcileBatchMembership(ctx, projectId, items, seatRole) {
      var confirmedHandles = new Set();
      try {
        var after = undefined;
        for (var page = 0; page < 5; page++) {
          var req = { operation: "list", organization_id: ctx.orgId, project_id: projectId };
          if (after) req.after = after;
          var body = await edgePost("contributor-approvals", req, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return { ok: false, confirmedHandles: confirmedHandles };
          var rows = body && Array.isArray(body.approvals) ? body.approvals : [];
          for (var r = 0; r < rows.length; r++) {
            var entry = rows[r];
            if (!entry || typeof entry.github_login !== "string") continue;
            if (entry.status === "revoked") continue;
            var entryRole = entry.seat_role === "overseer" ? "overseer" : "contributor";
            var targetRole = seatRole === "overseer" ? "overseer" : "contributor";
            if (entryRole !== targetRole && entry.seat_role !== undefined) continue;
            if (entry.status === "assigned" || entry.status === "pending") {
              confirmedHandles.add(entry.github_login.trim().replace(/^@/, "").toLowerCase());
            }
          }
          if (!body || !body.next) break;
          after = body.next;
        }
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          if (it.status === "assigned" || it.status === "already_assigned") continue;
          if (confirmedHandles.has(it.login.toLowerCase())) {
            it.status = "already_assigned";
            it.detail = "Confirmed on server";
          }
        }
        return { ok: true, confirmedHandles: confirmedHandles };
      } catch (_) {
        return { ok: false, confirmedHandles: confirmedHandles };
      }
    }

    function renderBatchResultsList(listEl, items) {
      if (!listEl) return;
      listEl.replaceChildren();
      var labels = {
        assigned: "Assigned",
        already_assigned: "Already assigned (verified on server)",
        failed: "Failed",
        timeout_unknown: "Timed out (status unconfirmed)",
        pending: "Pending"
      };
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var li = doc.createElement("li");
        li.setAttribute("data-handle", item.login);
        li.setAttribute("data-batch-status", item.status);
        var txt = "@" + item.login + " · " + (labels[item.status] || item.status) + (item.detail ? (" (" + item.detail + ")") : "");
        li.textContent = txt;
        listEl.appendChild(li);
      }
      listEl.hidden = items.length === 0;
    }

    function formatBatchOutcomeSummary(items, repoLabel) {
      var assigned = items.filter(function (x) { return x.status === "assigned"; });
      var already = items.filter(function (x) { return x.status === "already_assigned"; });
      var unresolved = items.filter(function (x) { return x.status === "failed" || x.status === "timeout_unknown" || x.status === "pending"; });
      if (!unresolved.length) {
        return "Assigned " + items.map(function (x) { return "@" + x.login; }).join(", ") + " on " + repoLabel + ".";
      }
      return "Partial assignment on " + repoLabel + ": " +
        (assigned.length + already.length) + " confirmed (" + assigned.length + " assigned, " + already.length + " already assigned), " +
        unresolved.length + " unresolved (" + unresolved.map(function (x) { return "@" + x.login; }).join(", ") + "). Retry unresolved handles without changing seat capacity or payment.";
    }

    async function approveHandlesBatch(ctx, projectId, handlesOrItems, seatRole, batchOpts) {
      var opts = batchOpts || {};
      var items = normalizeBatchItems(handlesOrItems, opts.existingItems);
      if (opts.reconcileFirst === true) {
        await reconcileBatchMembership(ctx, projectId, items, seatRole);
        if (!isActiveContext(ctx)) return { items: items, allResolved: false, unresolvedCount: items.length };
      }
      var hadFailureOrTimeout = false;
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (item.status === "assigned" || item.status === "already_assigned") continue;
        var req = {
          operation: "approve",
          organization_id: ctx.orgId,
          project_id: projectId,
          github_login: item.login,
          request_id: item.requestId
        };
        if (seatRole === "overseer") req.seat_role = "overseer";
        if (inMemoryProviderToken) req.provider_token = inMemoryProviderToken;
        try {
          var res = await edgePost("contributor-approvals", req, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return { items: items, allResolved: false, unresolvedCount: items.length };
          if (res && (res.status === "already_assigned" || res.status === "already_approved")) {
            item.status = "already_assigned";
            item.detail = "Already assigned";
          } else if (res && res.status === "capacity_blocked") {
            item.status = "failed";
            item.detail = "capacity_blocked";
            hadFailureOrTimeout = true;
          } else {
            item.status = "assigned";
            item.detail = res && res.status ? String(res.status) : "assigned";
          }
        } catch (err) {
          if ((err && err.name === "AbortError") || !isActiveContext(ctx) || isAdminRevocationError(err) || (err && err.status === 401)) {
            throw err;
          }
          hadFailureOrTimeout = true;
          if (isBatchTimeoutError(err)) {
            item.status = "timeout_unknown";
            item.detail = "timeout";
          } else {
            item.status = "failed";
            item.detail = (err && err.message) ? String(err.message) : "request_failed";
          }
        }
      }
      if (hadFailureOrTimeout && isActiveContext(ctx)) {
        await reconcileBatchMembership(ctx, projectId, items, seatRole);
      }
      var unresolvedCount = items.filter(function (x) {
        return x.status !== "assigned" && x.status !== "already_assigned";
      }).length;
      return {
        items: items,
        allResolved: unresolvedCount === 0,
        unresolvedCount: unresolvedCount
      };
    }

    async function retryExpansionBatchUnresolved() {
      if (!expState.open || !expState.partialBatch || !activeOrg || expState.submitBusy) return;
      var ctx = {
        sessionEpoch: sessionEpoch,
        generation: renderGeneration,
        signal: orgAbortController ? orgAbortController.signal : null,
        cloudOrgId: activeOrg.cloud_org_id,
        orgId: activeOrg.id,
        actor: currentUser ? currentUser.id : "",
        bearer: session ? session.access_token : ""
      };
      var batch = expState.partialBatch;
      var retryBtn = byId("admin-exp-retry-unresolved-btn");
      expState.submitBusy = true;
      if (retryBtn) retryBtn.disabled = true;
      setExpStatus("Reconciling server membership and retrying unresolved handles…", false);
      try {
        var res = await approveHandlesBatch(ctx, batch.projectId, batch.items, batch.seatRole, {
          existingItems: batch.items,
          reconcileFirst: true
        });
        if (!isActiveContext(ctx)) return;
        batch.items = res.items;
        renderBatchResultsList(byId("admin-exp-batch-results"), res.items);
        if (res.allResolved) {
          var summaryDone = formatBatchOutcomeSummary(res.items, batch.repoLabel);
          closeExpansionModal();
          await Promise.all([loadBillingSection(ctx), loadOrganizationProjects(ctx), loadContributorApprovals(ctx)]);
          if (isActiveContext(ctx)) setStatus(summaryDone, false);
        } else {
          setExpStatus(formatBatchOutcomeSummary(res.items, batch.repoLabel), true);
        }
      } catch (err) {
        if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(err)) {
          handleOrgAccessRevoked(ctx, err.message);
          return;
        }
        setExpStatus("Could not finish retrying unresolved handles. Refresh repository access before trying again.", true);
      } finally {
        expState.submitBusy = false;
        if (retryBtn) retryBtn.disabled = false;
      }
    }

    function renderPendingPostCheckoutBatchBanner(pendingRecord) {
      var banner = byId("admin-pending-batch-banner");
      var summaryEl = byId("admin-pending-batch-summary");
      var resultsEl = byId("admin-pending-batch-results");
      if (!banner) return;
      if (!pendingRecord || !Array.isArray(pendingRecord.handleItems) || !pendingRecord.handleItems.length) {
        banner.hidden = true;
        activePendingBatchState = null;
        return;
      }
      activePendingBatchState = pendingRecord;
      banner.hidden = false;
      if (summaryEl) {
        summaryEl.textContent = formatBatchOutcomeSummary(pendingRecord.handleItems, resolveProjectLabel(pendingRecord.projectId));
      }
      renderBatchResultsList(resultsEl, pendingRecord.handleItems);
    }

    async function retryPendingPostCheckoutBatch() {
      if (!activePendingBatchState || !activeOrg || !currentUser || !session) return;
      var ctx = {
        sessionEpoch: sessionEpoch,
        generation: renderGeneration,
        signal: orgAbortController ? orgAbortController.signal : null,
        cloudOrgId: activeOrg.cloud_org_id,
        orgId: activeOrg.id,
        actor: currentUser.id,
        bearer: session.access_token
      };
      var retryBtn = byId("admin-pending-batch-retry-btn");
      if (retryBtn) retryBtn.disabled = true;
      try {
        var rec = activePendingBatchState;
        var res = await approveHandlesBatch(ctx, rec.projectId, rec.handleItems, rec.seatRole, {
          existingItems: rec.handleItems,
          reconcileFirst: true
        });
        if (!isActiveContext(ctx)) return;
        rec.handleItems = res.items;
        if (res.allResolved) {
          storeRemove("pending_user_approvals");
          renderPendingPostCheckoutBatchBanner(null);
          await Promise.all([loadBillingSection(ctx), loadContributorApprovals(ctx)]);
          if (isActiveContext(ctx)) setStatus(formatBatchOutcomeSummary(res.items, resolveProjectLabel(rec.projectId)), false);
        } else {
          storeSet("pending_user_approvals", Object.assign({}, rec, {
            handleItems: res.items,
            handles: res.items.map(function (x) { return x.login; }),
            paidConfirmed: true,
            savedAt: nowSec()
          }));
          renderPendingPostCheckoutBatchBanner(rec);
          setStatus(formatBatchOutcomeSummary(res.items, resolveProjectLabel(rec.projectId)), true);
        }
      } finally {
        if (retryBtn) retryBtn.disabled = false;
      }
    }

    async function submitExpansionModal() {
      if (!expState.open || !activeOrg || expState.submitBusy || expState.quoteBusy || expState.reconcileRequired) return;
      var ctx = {
        sessionEpoch: sessionEpoch,
        generation: renderGeneration,
        signal: orgAbortController ? orgAbortController.signal : null,
        cloudOrgId: activeOrg.cloud_org_id,
        orgId: activeOrg.id,
        actor: currentUser ? currentUser.id : "",
        bearer: session ? session.access_token : ""
      };
      var submitBtn = byId("admin-exp-submit-btn");
      expState.submitBusy = true;
      if (submitBtn) submitBtn.disabled = true;
      setExpStatus("", false);

      try {
        if (expState.mode === "add_user" && expState.neededSeats === 0) {
          if (!expState.handles.length) return;
          setExpStatus("Adding " + expState.handles.length + (expState.handles.length === 1 ? " user…" : " users…"), false);
          var handlesCopy = expState.handles.slice();
          var targetProj = expState.projectId;
          var targetLabel = expState.repoLabel;
          var targetRole = expState.seatRole === "overseer" ? "overseer" : "contributor";
          var existingBatchRes = await approveHandlesBatch(ctx, targetProj, handlesCopy, targetRole, { reconcileFirst: false });
          if (!isActiveContext(ctx)) return;
          if (!existingBatchRes.allResolved) {
            expState.partialBatch = {
              projectId: targetProj,
              repoLabel: targetLabel,
              seatRole: targetRole,
              items: existingBatchRes.items,
              paymentSettled: false
            };
            expState.reconcileRequired = true;
            renderBatchResultsList(byId("admin-exp-batch-results"), existingBatchRes.items);
            var retryWrap = byId("admin-exp-batch-retry-wrap");
            if (retryWrap) retryWrap.hidden = false;
            setExpStatus(formatBatchOutcomeSummary(existingBatchRes.items, targetLabel), true);
            await Promise.all([loadBillingSection(ctx), loadContributorApprovals(ctx)]);
            return;
          }
          closeExpansionModal();
          await Promise.all([loadBillingSection(ctx), loadContributorApprovals(ctx)]);
          setStatus("Added " + handlesCopy.map(function (h) { return "@" + h; }).join(", ") + " to " + targetLabel + ".", false);
          return;
        }

        if (!expState.quote || !expState.quote.quote_id || !expState.quote.order_id) {
          setExpStatus("Waiting for price confirmation.", true);
          return;
        }
        var currentBillingGen = billingGenerationByOrg.get(ctx.orgId) || 0;
        var quoteExpired = Boolean(expState.quote.quote_expires_at && !(Date.parse(expState.quote.quote_expires_at) > nowSec() * 1000));
        if (quoteExpired || expState.quoteBillingGen !== currentBillingGen) {
          expState.quote = null;
          expState.quoteRequestId = null;
          var staleMsg = "Billing state changed or this quote expired. Refreshing quote: review the updated total before confirming.";
          setExpStatus(staleMsg, true);
          var refreshP = expState.mode === "add_user"
            ? recomputeAddUserPlan(true)
            : (expState.mode === "add_repo" ? quoteModalVerifiedRepos() : Promise.resolve());
          await refreshP.catch(function () {});
          if (expState.open && isActiveContext(ctx)) {
            setExpStatus("Billing state changed since your previous quote. Quote refreshed: review the updated total before confirming.", true);
          }
          return;
        }
        if (!hasPrepaid24mConsent("admin-exp", expState.quote.cadence)) {
          setExpStatus("Confirm the 24-Month Prepaid non-installment terms before continuing.", true);
          return;
        }

        setExpStatus("Confirming…", false);
        var submittedQuote = expState.quote;
        var checkoutRes = await edgePost("billing-checkout", {
          request_id: makeRequestId(),
          organization_id: ctx.orgId,
          order_id: submittedQuote.order_id,
          quote_id: submittedQuote.quote_id
        }, orgReqOpts(ctx));
        if (!isActiveContext(ctx) || !expState.open || expState.quote !== submittedQuote) return;

        if (checkoutRes && checkoutRes.checkout_url && !flow.isAllowedCheckoutUrl(checkoutRes.checkout_url)) {
          throw new Error("invalid_response");
        }
        if (checkoutRes && checkoutRes.status !== "paid" && checkoutRes.continuation) {
          if (expState.mode === "add_user" && expState.handles.length) {
            var pendingItems = normalizeBatchItems(expState.handles, null);
            storeSet("pending_user_approvals", {
              continuation: checkoutRes.continuation,
              orderId: expState.quote.order_id,
              actor: ctx.actor,
              orgId: ctx.orgId,
              cloudOrgId: ctx.cloudOrgId,
              projectId: expState.projectId,
              handles: expState.handles.slice(),
              handleItems: pendingItems,
              seatRole: expState.seatRole === "overseer" ? "overseer" : "contributor",
              paidConfirmed: false,
              savedAt: nowSec()
            });
          } else if (expState.mode === "add_repo" && expState.verifiedRepos.length) {
            storeSet("pending_select_repo", {
              cloudOrgId: ctx.cloudOrgId,
              projectId: expState.verifiedRepos[0].project_id,
              savedAt: nowSec()
            });
          }
        }
        if (checkoutRes && checkoutRes.checkout_url) {
          if (checkoutRes.status !== "paid" && checkoutRes.continuation && submittedQuote.seat_role === "overseer" &&
              expState.mode === "add_user" && expState.seatRole === "overseer" && expState.projectId) {
            saveCheckoutTarget({
              actor: ctx.actor, orderId: submittedQuote.order_id, projectId: expState.projectId,
              organizationId: ctx.cloudOrgId, seatRole: "overseer",
              continuation: checkoutRes.continuation, savedAt: nowSec()
            });
          }
          navigateFn(checkoutRes.checkout_url);
          return;
        }

        if (expState.mode === "relinquish_seats" && checkoutRes && (checkoutRes.status === "scheduled" || checkoutRes.status === "paid" || checkoutRes.status === "bound") && !checkoutRes.checkout_url) {
          invalidateOrgBillingState(ctx.orgId, "relinquish_seats");
          var relRoleLabel = formatSeatRoleLabel(expState.seatRole);
          var relCurrent = expState.currentSeats;
          var relTarget = expState.targetSeats;
          var relRepoLabel = expState.repoLabel;
          var relRenewalDate = expState.renewalDateText || formatRelinquishRenewalDate(billingStateSnapshot);
          closeExpansionModal();
          await Promise.all([
            loadBillingSection(ctx),
            loadOrganizationProjects(ctx),
            loadContributorApprovals(ctx)
          ]);
          if (isActiveContext(ctx)) {
            setStatus("Scheduled seat reduction (" + relCurrent + " -> " + relTarget + " " + relRoleLabel +
              (relTarget === 1 ? " seat" : " seats") + " on " + relRepoLabel +
              ") for your next full billing period. Current access continues through " + relRenewalDate + " with no mid-cycle charge.", false);
          }
          return;
        }

        if (!checkoutRes || checkoutRes.status !== "paid") {
          expState.reconcileRequired = true;
          setExpStatus("Waiting for payment confirmation. Refresh to check access before adding anyone. No need to pay again.", false);
          return;
        }

        invalidateOrgBillingState(ctx.orgId, "checkout_paid");

        // Only a settled order can be followed by an assignment.
        if (expState.mode === "add_user") {
          var usersToAdd = expState.handles.slice();
          var userProjId = expState.projectId;
          var userRepoLabel = expState.repoLabel;
          var userSeatRole = expState.seatRole === "overseer" ? "overseer" : "contributor";
          var paidBatchRes = await approveHandlesBatch(ctx, userProjId, usersToAdd, userSeatRole, { reconcileFirst: false });
          if (!isActiveContext(ctx)) return;
          if (!paidBatchRes.allResolved) {
            expState.partialBatch = {
              projectId: userProjId,
              repoLabel: userRepoLabel,
              seatRole: userSeatRole,
              items: paidBatchRes.items,
              paymentSettled: true
            };
            expState.reconcileRequired = true;
            renderBatchResultsList(byId("admin-exp-batch-results"), paidBatchRes.items);
            var paidRetryWrap = byId("admin-exp-batch-retry-wrap");
            if (paidRetryWrap) paidRetryWrap.hidden = false;
            setExpStatus(formatBatchOutcomeSummary(paidBatchRes.items, userRepoLabel), true);
            await Promise.all([
              loadBillingSection(ctx),
              loadOrganizationProjects(ctx),
              loadContributorApprovals(ctx)
            ]);
            return;
          }
          closeExpansionModal();
          await Promise.all([
            loadBillingSection(ctx),
            loadOrganizationProjects(ctx),
            loadContributorApprovals(ctx)
          ]);
          setStatus("Seats updated and added " + usersToAdd.map(function (h) { return "@" + h; }).join(", ") + " to " + userRepoLabel + ".", false);
          return;
        }

        if (expState.mode === "add_repo") {
          var firstNew = expState.verifiedRepos[0];
          var addedCount = expState.verifiedRepos.length;
          var firstSlug = firstNew ? firstNew.slug : "";
          closeExpansionModal();
          var refreshedAcct = await edgePost("account-register", { operation: "account" }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          accountSnapshot = refreshedAcct;
          applySharingHistory(refreshedAcct);
          if (firstNew && firstNew.project_id) {
            selectedRepoProjectId = firstNew.project_id;
          }
          await loadOrganizationProjects(ctx);
          if (!isActiveContext(ctx)) return;
          if (firstNew && firstNew.project_id) {
            selectedRepoProjectId = firstNew.project_id;
          }
          await Promise.all([loadBillingSection(ctx), loadContributorApprovals(ctx)]);
          if (!isActiveContext(ctx)) return;
          selectTab("repositories");
          renderRepositoryDetailPane();
          setStatus(addedCount === 1
            ? ("Added " + firstSlug + ". Your agent initialization prompt is ready.")
            : ("Added " + addedCount + " repositories. Your workspace is ready."), false);
        }
      } catch (err) {
        if ((err && err.name === "AbortError") || !isActiveContext(ctx)) return;
        if (isAdminRevocationError(err)) {
          handleOrgAccessRevoked(ctx, err.message);
          return;
        }
        var expTransition = classifyErr(err, { afterSubmit: true });
        lastTransitionState = expTransition;
        if (expTransition.requiresRefreshReconcile && !expTransition.allowDuplicateSubmit) {
          expState.reconcileRequired = true;
        }
        var expRef = formatSupportRef(err, ctx.cloudOrgId);
        setExpStatus(
          (expTransition.kind !== "action_failed"
            ? expTransition.message
            : "Could not complete this update right now. Please try again.") +
          (expRef ? " " + expRef : ""),
          true
        );
      } finally {
        expState.submitBusy = false;
        if (submitBtn && expState.open) submitBtn.disabled = Boolean(expState.reconcileRequired);
      }
    }

    async function processPendingPostCheckoutActions(ctx) {
      if (requestedTeamOptions || !isActiveContext(ctx)) return;
      var pendingUsers = storeGet("pending_user_approvals", 8192);
      if (pendingUsers && pendingUsers.cloudOrgId === ctx.cloudOrgId && pendingUsers.actor === ctx.actor &&
          pendingUsers.orderId && pendingUsers.continuation && Number.isSafeInteger(pendingUsers.savedAt) && (nowSec() - pendingUsers.savedAt) < 1800 &&
          Array.isArray(pendingUsers.handles) && pendingUsers.handles.length && pendingUsers.projectId) {
        try {
          var alreadyPaid = pendingUsers.paidConfirmed === true;
          if (!alreadyPaid) {
            var receipt = await edgePost("billing-manage", {
              action: "continuation", continuation: pendingUsers.continuation,
              organization_id: ctx.orgId, project_id: pendingUsers.projectId
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx) || receipt.order_id !== pendingUsers.orderId ||
                receipt.seat_role !== pendingUsers.seatRole || receipt.project_id !== pendingUsers.projectId) return;
            if (receipt.order_state !== "paid") {
              if (receipt.order_state === "closed") storeRemove("pending_user_approvals");
              else setStatus("Waiting for payment confirmation. Refresh to check your seats.", false);
              return;
            }
          }
          if (pendingUsers.seatRole !== "overseer") selectedRepoProjectId = pendingUsers.projectId;
          var initialItems = normalizeBatchItems(pendingUsers.handles, pendingUsers.handleItems);
          var batchResult = await approveHandlesBatch(ctx, pendingUsers.projectId, initialItems, pendingUsers.seatRole, {
            existingItems: initialItems,
            reconcileFirst: true
          });
          if (!isActiveContext(ctx)) return;
          if (batchResult.allResolved) {
            storeRemove("pending_user_approvals");
            renderPendingPostCheckoutBatchBanner(null);
            await Promise.all([loadBillingSection(ctx), loadContributorApprovals(ctx)]);
            if (isActiveContext(ctx)) {
              setStatus("Added " + pendingUsers.handles.map(function (h) { return "@" + h; }).join(", ") + " to " + resolveProjectLabel(pendingUsers.projectId) + ".", false);
            }
          } else {
            var updatedPending = Object.assign({}, pendingUsers, {
              handleItems: batchResult.items,
              handles: batchResult.items.map(function (x) { return x.login; }),
              paidConfirmed: true,
              savedAt: nowSec()
            });
            storeSet("pending_user_approvals", updatedPending);
            renderPendingPostCheckoutBatchBanner(updatedPending);
            await Promise.all([loadBillingSection(ctx), loadContributorApprovals(ctx)]);
            if (isActiveContext(ctx)) {
              setStatus(formatBatchOutcomeSummary(batchResult.items, resolveProjectLabel(pendingUsers.projectId)), true);
            }
          }
        } catch (_) {
          if (isActiveContext(ctx)) setStatus("We couldn’t confirm these assignments. Check repository access before trying again.", true);
        }
      }
      var pendingSelect = storeGet("pending_select_repo", 1024);
      if (pendingSelect && pendingSelect.cloudOrgId === ctx.cloudOrgId &&
          Number.isSafeInteger(pendingSelect.savedAt) && (nowSec() - pendingSelect.savedAt) < 1800 &&
          pendingSelect.projectId) {
        storeRemove("pending_select_repo");
        selectedRepoProjectId = pendingSelect.projectId;
        selectTab("repositories");
        renderRepositoryDetailPane();
      }
      var pendingAddRepos = storeGet("pending_add_repos", 8192);
      var consentDraftForOrg = readRepoConsentDraft(ctx.actor);
      if (pendingAddRepos) {
        if (pendingAddRepos.actor && pendingAddRepos.actor !== ctx.actor) {
          storeRemove("pending_add_repos");
        } else if (pendingAddRepos.cloudOrgId === ctx.cloudOrgId &&
            Number.isSafeInteger(pendingAddRepos.savedAt) && (nowSec() - pendingAddRepos.savedAt) < 1800 &&
            inMemoryProviderToken) {
          storeRemove("pending_add_repos");
          openAddRepoModal(pendingAddRepos.rawSlugs || "");
          if (Array.isArray(pendingAddRepos.repos) && pendingAddRepos.repos.length) {
            expState.verifiedRepos = pendingAddRepos.repos.slice();
          }
          var expCadenceEl = byId("admin-exp-cadence");
          if (expCadenceEl && (pendingAddRepos.cadence === "month" || pendingAddRepos.cadence === "year" || pendingAddRepos.cadence === "24_month")) {
            expCadenceEl.value = pendingAddRepos.cadence;
          }
          verifyModalRepos().catch(function () {});
        }
      } else if (consentDraftForOrg && consentDraftForOrg.intentKind === "add_repo" &&
          consentDraftForOrg.cloudOrgId === ctx.cloudOrgId && inMemoryProviderToken) {
        openAddRepoModal(consentDraftForOrg.rawSlugs || "");
        if (Array.isArray(consentDraftForOrg.repos) && consentDraftForOrg.repos.length) {
          expState.verifiedRepos = consentDraftForOrg.repos.slice();
        }
        verifyModalRepos().catch(function () {});
      }
    }

    function setOnboardingStep(stepName) {
      if (stepName !== "quote") invalidateOnboardingQuote();
      onboardingState.step = stepName;
      var steps = ["purchase", "verify", "quote", "polling", "ready"];
      for (var i = 0; i < steps.length; i++) {
        var el = byId("dm-onboard-step-" + steps[i]);
        if (el) el.hidden = steps[i] !== stepName;
      }
      var headingEl = byId("dm-onboard-heading");
      if (headingEl) {
        if (stepName === "purchase") headingEl.textContent = "Darkmatter Pro checkout";
        else if (stepName === "ready") headingEl.textContent = "Workspace setup";
        else headingEl.textContent = "Connect repositories";
      }
      var badge = byId("dm-onboard-state-badge");
      if (badge) {
        if (stepName === "ready") {
          badge.textContent = "Pro Active";
          if (badge.classList) badge.classList.add("ds-badge-success");
        } else if (stepName === "purchase") {
          badge.textContent = "Review & Confirm";
          if (badge.classList) badge.classList.remove("ds-badge-success");
        } else if (stepName === "quote" || stepName === "polling") {
          badge.textContent = "Pending Verification";
          if (badge.classList) badge.classList.remove("ds-badge-success");
        } else {
          badge.textContent = "Local Only";
          if (badge.classList) badge.classList.remove("ds-badge-success");
        }
      }
    }

    function saveOnboardingDraft() {
      var actor = currentUser && currentUser.id;
      if (!actor) return;
      var input = byId("dm-onboard-repo-input");
      var cadenceEl = byId("dm-onboard-cadence");
      var rawSlugs = input && typeof input.value === "string" && input.value.trim()
        ? input.value.trim()
        : onboardingState.verifiedRepos.map(function (r) { return r.slug; }).join("\n");
      if (!rawSlugs && !onboardingState.verifiedRepos.length) return;
      storeSet("onboarding_draft_selection", {
        actor: actor,
        organizationId: onboardingState.organizationId || null,
        rawSlugs: rawSlugs,
        cadence: selectedPurchaseCadence(cadenceEl),
        repos: onboardingState.verifiedRepos.map(function (r) {
          return {
            project_id: r.project_id,
            slug: r.slug,
            capacity: Number.isSafeInteger(r.capacity) ? r.capacity : 1,
            overseer_capacity: Number.isSafeInteger(r.overseer_capacity) && r.overseer_capacity >= 0 ? r.overseer_capacity : 0
          };
        }),
        savedAt: nowSec()
      });
    }

    function readOnboardingDraft(actor) {
      if (!actor) return null;
      var draft = storeGet("onboarding_draft_selection", 8192);
      if (!draft || draft.actor !== actor || !Number.isSafeInteger(draft.savedAt) ||
          nowSec() - draft.savedAt < 0 || nowSec() - draft.savedAt >= 1800) return null;
      return draft;
    }

    function restoreOnboardingDraft() {
      var actor = currentUser && currentUser.id;
      var draft = readOnboardingDraft(actor);
      if (!draft) return false;
      var input = byId("dm-onboard-repo-input");
      if (input && typeof draft.rawSlugs === "string" && draft.rawSlugs) {
        input.value = draft.rawSlugs;
      }
      var cadenceEl = byId("dm-onboard-cadence");
      if (cadenceEl && (draft.cadence === "month" || draft.cadence === "year" || draft.cadence === "24_month")) {
        cadenceEl.value = draft.cadence;
      }
      if (Array.isArray(draft.repos) && draft.repos.length) {
        onboardingState.verifiedRepos = draft.repos.map(function (r) {
          return {
            project_id: r.project_id,
            slug: r.slug,
            capacity: Number.isSafeInteger(r.capacity) && r.capacity >= 0 ? Math.min(1000, r.capacity) : 1,
            overseer_capacity: Number.isSafeInteger(r.overseer_capacity) && r.overseer_capacity >= 0 ? Math.min(1000, r.overseer_capacity) : 0
          };
        });
        if (draft.organizationId) onboardingState.organizationId = draft.organizationId;
      }
      return true;
    }

    function readPendingOverseerStep(actor, orgId, projectId) {
      if (!actor) return null;
      var pending = storeGet("pending_pro_overseer_step", 4096);
      if (!pending || pending.actor !== actor || !Number.isSafeInteger(pending.savedAt) ||
          nowSec() - pending.savedAt < 0 || nowSec() - pending.savedAt >= 1800 ||
          typeof pending.organizationId !== "string" || !pending.organizationId ||
          !Array.isArray(pending.overseerAllocations) || !pending.overseerAllocations.length) return null;
      if (orgId && pending.organizationId !== orgId) return null;
      if (projectId && pending.projectId && pending.projectId !== projectId) return null;
      return pending;
    }

    function readDeferredOverseerStep(actor, orgId) {
      if (!actor) return null;
      var deferred = storeGet("deferred_pro_overseer_step", 4096);
      if (!deferred || deferred.actor !== actor ||
          typeof deferred.organizationId !== "string" || !deferred.organizationId ||
          !Array.isArray(deferred.overseerAllocations) || !deferred.overseerAllocations.length) return null;
      if (orgId && deferred.organizationId !== orgId &&
          (!activeOrg || (activeOrg.id !== deferred.organizationId && activeOrg.cloud_org_id !== deferred.organizationId))) return null;
      return deferred;
    }

    function extractServerPendingOverseerStep(billingState, orgId) {
      if (!billingState || typeof billingState !== "object") return null;
      var raw = billingState.pending_overseer_step || billingState.mixed_order_overseer_step || null;
      var allocs = null;
      var cadence = resolveActiveBillingCadence(billingState) || billingState.cadence || "month";
      var targetOrgId = orgId || (activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : null);
      var projectId = null;
      var contribOrderId = null;
      var contribAmountCents = null;
      if (raw && typeof raw === "object") {
        allocs = Array.isArray(raw.overseer_allocations) ? raw.overseer_allocations
          : (Array.isArray(raw.outstanding_overseer_allocations) ? raw.outstanding_overseer_allocations : null);
        if (raw.cadence === "month" || raw.cadence === "year" || raw.cadence === "24_month") cadence = raw.cadence;
        if (typeof raw.organization_id === "string" && raw.organization_id) targetOrgId = raw.organization_id;
        if (typeof raw.project_id === "string" && raw.project_id) projectId = raw.project_id;
        if (typeof raw.contributor_order_id === "string") contribOrderId = raw.contributor_order_id;
        if (Number.isSafeInteger(raw.contributor_amount_cents)) contribAmountCents = raw.contributor_amount_cents;
      } else if (Array.isArray(billingState.outstanding_overseer_allocations) && billingState.outstanding_overseer_allocations.length) {
        allocs = billingState.outstanding_overseer_allocations;
      }
      if (!Array.isArray(allocs) || !allocs.length || !targetOrgId) return null;
      var normalized = [];
      for (var i = 0; i < allocs.length; i++) {
        var row = allocs[i];
        if (!row || typeof row.project_id !== "string" || !row.project_id || !Number.isSafeInteger(row.capacity) || row.capacity <= 0) continue;
        normalized.push({ project_id: row.project_id, capacity: row.capacity });
      }
      if (!normalized.length) return null;
      return {
        actor: currentUser ? currentUser.id : "",
        organizationId: targetOrgId,
        projectId: projectId || normalized[0].project_id,
        cadence: cadence,
        contributorSettled: true,
        contributorOrderId: contribOrderId,
        contributorAmountCents: contribAmountCents,
        overseerAllocations: normalized,
        fromServer: true
      };
    }

    function computeOutstandingOverseerPlan(pending, billingState) {
      var caps = billingState && Array.isArray(billingState.capacities) ? billingState.capacities : [];
      var hasServerCaps = Boolean(billingState && Array.isArray(billingState.capacities));
      var rows = [];
      var outstandingAllocations = [];
      var totalPurchasedContributors = 0;
      var totalPurchasedObservers = 0;
      var totalOutstandingObservers = 0;
      var allocs = pending && Array.isArray(pending.overseerAllocations) ? pending.overseerAllocations : [];
      for (var i = 0; i < allocs.length; i++) {
        var reqRow = allocs[i];
        if (!reqRow || !reqRow.project_id || !Number.isSafeInteger(reqRow.capacity) || reqRow.capacity <= 0) continue;
        var capMatch = caps.find(function (c) { return c && c.project_id === reqRow.project_id; }) || null;
        var purchasedContrib = capMatch && Number.isFinite(Number(capMatch.capacity)) ? Math.max(0, Number(capMatch.capacity)) : 0;
        var purchasedObs = capMatch && Number.isFinite(Number(capMatch.overseer_capacity)) ? Math.max(0, Number(capMatch.overseer_capacity)) : 0;
        var desiredObs = reqRow.capacity;
        var outstandingObs = hasServerCaps ? Math.max(0, desiredObs - purchasedObs) : desiredObs;
        totalPurchasedContributors += purchasedContrib;
        totalPurchasedObservers += purchasedObs;
        totalOutstandingObservers += outstandingObs;
        var repoLabel = (capMatch && (capMatch.repository || capMatch.name)) || resolveProjectLabel(reqRow.project_id);
        rows.push({
          project_id: reqRow.project_id,
          repoLabel: repoLabel,
          purchasedContributors: purchasedContrib,
          purchasedObservers: purchasedObs,
          desiredObservers: desiredObs,
          outstandingObservers: outstandingObs
        });
        if (outstandingObs > 0) {
          outstandingAllocations.push({ project_id: reqRow.project_id, capacity: outstandingObs });
        }
      }
      return {
        rows: rows,
        outstandingAllocations: outstandingAllocations,
        allSettled: rows.length > 0 && totalOutstandingObservers === 0,
        hasServerCaps: hasServerCaps,
        totalPurchasedContributors: totalPurchasedContributors,
        totalPurchasedObservers: totalPurchasedObservers,
        totalOutstandingObservers: totalOutstandingObservers
      };
    }

    function resolveActiveMixedOrderStep(orgId, billingState) {
      var actor = currentUser && currentUser.id;
      var fromServer = extractServerPendingOverseerStep(billingState, orgId);
      if (fromServer) return fromServer;
      var localPending = readPendingOverseerStep(actor, orgId, null);
      if (localPending) return localPending;
      var localDeferred = readDeferredOverseerStep(actor, orgId);
      if (localDeferred) return localDeferred;
      return null;
    }

    function syncBillingOverseerResumeCard(billingStateOverride) {
      var card = byId("admin-billing-overseer-resume-card");
      if (!card) return;
      var state = billingStateOverride || billingStateSnapshot;
      var orgKey = activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : null;
      var step = resolveActiveMixedOrderStep(orgKey, state);
      if (!step) {
        card.hidden = true;
        activeMixedOrderSummary = null;
        return;
      }
      var plan = computeOutstandingOverseerPlan(step, state);
      if (plan.allSettled || !plan.outstandingAllocations.length) {
        storeRemove("pending_pro_overseer_step");
        storeRemove("deferred_pro_overseer_step");
        card.hidden = true;
        activeMixedOrderSummary = null;
        return;
      }
      activeMixedOrderSummary = { step: step, plan: plan };
      card.hidden = false;
      var summaryEl = byId("admin-billing-overseer-resume-summary");
      if (summaryEl) {
        summaryEl.textContent = "Contributor seats are settled (" + plan.totalPurchasedContributors + " active) and will not be charged again. " +
          plan.totalOutstandingObservers + " Observer " + (plan.totalOutstandingObservers === 1 ? "seat remains" : "seats remain") + " to finish checkout.";
      }
      var listEl = byId("admin-billing-overseer-resume-list");
      if (listEl) {
        listEl.replaceChildren();
        for (var i = 0; i < plan.rows.length; i++) {
          var r = plan.rows[i];
          var li = doc.createElement("li");
          li.textContent = r.repoLabel + " · Purchased: " + r.purchasedContributors + " Contributor, " + r.purchasedObservers +
            " Observer · Outstanding: " + r.outstandingObservers + " Observer";
          listEl.appendChild(li);
        }
      }
      var resumeBtn = byId("admin-billing-resume-overseer-btn");
      if (resumeBtn) {
        resumeBtn.disabled = false;
      }
    }

    function totalOnboardingOverseerSeats() {
      return onboardingState.verifiedRepos.reduce(function (sum, r) {
        var n = Number.isSafeInteger(r.overseer_capacity) && r.overseer_capacity > 0 ? r.overseer_capacity : 0;
        return sum + n;
      }, 0);
    }

    function totalOnboardingContributorSeats() {
      return onboardingState.verifiedRepos.reduce(function (sum, r) {
        var n = Number.isSafeInteger(r.capacity) && r.capacity > 0 ? r.capacity : 0;
        return sum + n;
      }, 0);
    }

    function hasInvalidContributorSeats() {
      return totalOnboardingContributorSeats() === 0 && totalOnboardingOverseerSeats() === 0;
    }

    function setOnboardingStatus(msg, isError) {
      var el = byId("dm-onboard-status");
      if (!el) return;
      el.textContent = msg || "";
      if (el.classList) el.classList.toggle("is-error", Boolean(isError && msg));
    }

    function invalidateOnboardingQuote() {
      if (onboardingState.expiryTimer !== null) clearTimeoutFn(onboardingState.expiryTimer);
      onboardingState.expiryTimer = null;
      onboardingState.quoteGen++;
      onboardingState.quote = null;
      var button = byId("dm-onboard-checkout-btn");
      if (button) button.disabled = true;
      resetPrepaid24mConsentUI("dm-onboard");
    }

    function closeOnboardingDrawer() {
      invalidateOnboardingQuote();
      onboardingState.pollCancelled = true;
      onboardingState.verifiedReturnTarget = null;
      onboardingDrawerOpen = false;
      var drawer = byId("dm-onboarding-drawer");
      if (drawer) drawer.hidden = true;
      if (embeddedSettingsSubview && embeddedSettingsSubview.kind === "onboarding") {
        restoreEmbeddedSettingsSubview();
      }
      if (pickerPreviousInput !== null) {
        var input = byId("dm-onboard-repo-input");
        if (input) input.value = pickerPreviousInput;
        pickerPreviousInput = null;
        var trigger = byId("dm-open-browser-repositories") || byId("btn-host-menu");
        if (trigger && browserWorkspaceEnabled()) trigger.focus();
      }
      setOnboardingStatus("", false);
      syncUnboundPaidSeatsBanner();
      publishLifecycleTelemetry();
    }

    function renderOnboardingAllocations() {
      var listEl = byId("dm-onboard-allocations-list");
      var capSummary = byId("dm-onboard-capacity-summary");
      if (!listEl) return;
      listEl.replaceChildren();
      var totalSeats = 0;
      for (var i = 0; i < onboardingState.verifiedRepos.length; i++) {
        (function (row) {
          if (!Number.isSafeInteger(row.overseer_capacity) || row.overseer_capacity < 0) {
            row.overseer_capacity = 0;
          }
          totalSeats += Math.max(0, row.capacity);
          var li = doc.createElement("li");
          li.className = "exp-verified-row dm-onboard-repo-row";
          var nameSpan = doc.createElement("span");
          nameSpan.className = "ds-mono";
          nameSpan.textContent = row.slug;

          var controls = doc.createElement("div");
          controls.className = "dm-onboard-seat-controls";

          var contribGroup = doc.createElement("div");
          contribGroup.className = "dm-onboard-seat-group";
          var contribLabel = doc.createElement("span");
          contribLabel.className = "ds-hint dm-onboard-seat-label";
          contribLabel.textContent = "Contributors";
          var stepper = doc.createElement("div");
          stepper.className = "exp-stepper";
          if (typeof stepper.setAttribute === "function") stepper.setAttribute("data-seat-role", "contributor");
          var minus = doc.createElement("button");
          minus.type = "button";
          minus.textContent = "−";
          var minCap = Number(row.currentCapacity || 0) > 0 ? Number(row.currentCapacity) : 0;
          minus.disabled = row.capacity <= minCap;
          if (typeof minus.setAttribute === "function") minus.setAttribute("aria-label", "Decrease contributor seats for " + row.slug);
          minus.onclick = function () {
            row.capacity = Math.max(minCap, row.capacity - 1);
            saveOnboardingDraft();
            renderOnboardingAllocations();
            quoteOnboardingRepos().catch(function () {});
          };
          var count = doc.createElement("span");
          count.className = "ds-tabular";
          count.textContent = String(row.capacity);
          var plus = doc.createElement("button");
          plus.type = "button";
          plus.textContent = "+";
          if (typeof plus.setAttribute === "function") plus.setAttribute("aria-label", "Increase contributor seats for " + row.slug);
          plus.onclick = function () {
            row.capacity = Math.min(1000, row.capacity + 1);
            saveOnboardingDraft();
            renderOnboardingAllocations();
            quoteOnboardingRepos().catch(function () {});
          };
          stepper.appendChild(minus);
          stepper.appendChild(count);
          stepper.appendChild(plus);
          contribGroup.appendChild(contribLabel);
          contribGroup.appendChild(stepper);

          var obsGroup = doc.createElement("div");
          obsGroup.className = "dm-onboard-seat-group";
          var obsLabel = doc.createElement("span");
          obsLabel.className = "ds-hint dm-onboard-seat-label";
          obsLabel.textContent = "Observers";
          var obsStepper = doc.createElement("div");
          obsStepper.className = "exp-stepper";
          if (typeof obsStepper.setAttribute === "function") obsStepper.setAttribute("data-seat-role", "overseer");
          var obsMinus = doc.createElement("button");
          obsMinus.type = "button";
          obsMinus.textContent = "−";
          obsMinus.disabled = row.overseer_capacity <= 0;
          if (typeof obsMinus.setAttribute === "function") obsMinus.setAttribute("aria-label", "Decrease observer seats for " + row.slug);
          obsMinus.onclick = function () {
            row.overseer_capacity = Math.max(0, row.overseer_capacity - 1);
            saveOnboardingDraft();
            renderOnboardingAllocations();
            quoteOnboardingRepos().catch(function () {});
          };
          var obsCount = doc.createElement("span");
          obsCount.className = "ds-tabular";
          obsCount.textContent = String(row.overseer_capacity);
          var obsPlus = doc.createElement("button");
          obsPlus.type = "button";
          obsPlus.textContent = "+";
          if (typeof obsPlus.setAttribute === "function") obsPlus.setAttribute("aria-label", "Increase observer seats for " + row.slug);
          obsPlus.onclick = function () {
            row.overseer_capacity = Math.min(1000, row.overseer_capacity + 1);
            saveOnboardingDraft();
            renderOnboardingAllocations();
            quoteOnboardingRepos().catch(function () {});
          };
          obsStepper.appendChild(obsMinus);
          obsStepper.appendChild(obsCount);
          obsStepper.appendChild(obsPlus);
          obsGroup.appendChild(obsLabel);
          obsGroup.appendChild(obsStepper);

          controls.appendChild(contribGroup);
          controls.appendChild(obsGroup);
          li.appendChild(nameSpan);
          li.appendChild(controls);
          listEl.appendChild(li);
        })(onboardingState.verifiedRepos[i]);
      }
      if (capSummary) {
        var seatsCount = Math.max(1, totalSeats);
        capSummary.textContent = (seatsCount * 400).toLocaleString("en-US") + " MiB storage · " +
          (seatsCount * 4).toLocaleString("en-US") + " GiB transfer · " +
          (seatsCount * 400000).toLocaleString("en-US") + " writes · " +
          (seatsCount * 800).toLocaleString("en-US") + " MiB write volume. Plan default: paid overages off until enabled in Billing.";
      }
    }

    function onboardingBillingSnapshot() {
      if (onboardingState.billingState && onboardingState.billingOrgId === onboardingState.organizationId) {
        return {
          state: onboardingState.billingState,
          capacities: Array.isArray(onboardingState.capacities) ? onboardingState.capacities : []
        };
      }
      if (billingReady && billingStateSnapshot && billingStateOrgId === onboardingState.organizationId) {
        return { state: billingStateSnapshot, capacities: lastCapacities };
      }
      return { state: null, capacities: [] };
    }

    function onboardingPayload(cadence, seatRoleOverride) {
      var snap = onboardingBillingSnapshot();
      var role = seatRoleOverride || (totalOnboardingContributorSeats() > 0 ? "contributor" : "overseer");
      if (role === "overseer") {
        var obsOverrides = new Map();
        for (var obsIdx = 0; obsIdx < onboardingState.verifiedRepos.length; obsIdx++) {
          var ovr = onboardingState.verifiedRepos[obsIdx];
          if (Number.isSafeInteger(ovr.overseer_capacity) && ovr.overseer_capacity > 0) {
            obsOverrides.set(ovr.project_id, ovr.overseer_capacity);
          }
        }
        var builtObs = buildOrgOverseerAllocationsWithOverrides(obsOverrides, snap.capacities);
        return {
          organization_id: onboardingState.organizationId,
          cadence: cadence,
          seat_role: "overseer",
          overseer_allocations: builtObs
        };
      }
      var onboardOverrides = new Map();
      for (var ovIdx = 0; ovIdx < onboardingState.verifiedRepos.length; ovIdx++) {
        var vr = onboardingState.verifiedRepos[ovIdx];
        if (Number.isSafeInteger(vr.capacity) && vr.capacity > 0) {
          onboardOverrides.set(vr.project_id, vr.capacity);
        }
      }
      var builtOnboard = buildOrgAllocationsWithOverrides(onboardOverrides, snap.state, snap.capacities);
      return Object.assign({
        organization_id: onboardingState.organizationId,
        cadence: cadence,
        allocations: builtOnboard.allocations
      }, builtOnboard.reservations.length ? { reservations: builtOnboard.reservations } : {});
    }

    function onboardingKey(payload) {
      return JSON.stringify([sessionEpoch, currentUser && currentUser.id, activeOrg && activeOrg.id, payload]);
    }

    function quoteRows(rows, id, expectedRole) {
      if (!Array.isArray(rows)) throw new Error("invalid_response");
      var roleCheck = expectedRole || "contributor";
      var seen = new Set();
      return JSON.stringify(rows.map(function (row) {
        if (!row || typeof row[id] !== "string" || !row[id] || seen.has(row[id]) ||
            !Number.isSafeInteger(row.capacity) || row.capacity < 1 ||
            (row.seat_role !== undefined && row.seat_role !== roleCheck)) throw new Error("invalid_response");
        seen.add(row[id]);
        return JSON.stringify([row[id], row.capacity]);
      }).sort());
    }

    function quoteRemainingMs(q) {
      var expiration = Date.parse(q.quote_expires_at === undefined ? q.expires_at : q.quote_expires_at);
      if (q.expires_at !== undefined) expiration = Math.min(expiration, Date.parse(q.expires_at));
      return expiration - (d.nowSec ? nowSec() * 1000 : Date.now());
    }

    function validateOnboardingQuote(q, payload) {
      var role = payload && payload.seat_role === "overseer" ? "overseer" : "contributor";
      validateSeatQuote(q, payload.cadence, role);
      if (role === "overseer") {
        if (q.status !== "quoted" || q.currency !== "usd" || q.seat_role !== "overseer" ||
            q.cancel_requested || q.upgrade_target_account_id || q.upgrade_target_project_id ||
            (q.request_id !== undefined && q.request_id !== onboardingState.quoteRequestId) ||
            (q.organization_id !== undefined && q.organization_id !== payload.organization_id) ||
            (!q.request_id && !q.organization_id) ||
            !(quoteRemainingMs(q) > 0) ||
            (q.pricing_version !== undefined && q.pricing_version !== "2026_11_18_v6") ||
            quoteRows(q.overseer_allocations, "project_id", "overseer") !== quoteRows(payload.overseer_allocations, "project_id", "overseer")) {
          throw new Error("quote_stale");
        }
        var obsQty = payload.overseer_allocations.reduce(function (n, r) { return n + r.capacity; }, 0);
        var obsPrepaid = q.cadence === "24_month";
        var obsUnit = obsPrepaid
          ? PREPAID_24M_BASE_TERMS.overseer.unitCents
          : (q.cadence === "year" ? 22080 : 2000);
        var orgSnapObs = onboardingBillingSnapshot().state;
        if (!Number.isSafeInteger(obsQty) || quotedRoleQuantity(q, "overseer") !== obsQty || q.unit_cents !== obsUnit ||
            (q.kind !== undefined && !["initial", "renewal", "increase"].includes(q.kind)) ||
            (q.kind === "increase" ? !orgSnapObs || !(Number(orgSnapObs.overseer_quantity || 0) < obsQty) : q.amount !== obsQty * obsUnit)) {
          throw new Error("quote_stale");
        }
        return obsPrepaid ? "17.2" : (q.cadence === "year" ? "8" : "0");
      }
      // billing_order_view echoes the org-scoped request ID. Some responses also identify the payer.
      if (q.status !== "quoted" || q.currency !== "usd" || q.seat_role !== "contributor" ||
          q.cancel_requested || q.upgrade_target_account_id || q.upgrade_target_project_id ||
          (q.request_id !== undefined && q.request_id !== onboardingState.quoteRequestId) ||
          (q.organization_id !== undefined && q.organization_id !== payload.organization_id) ||
          (!q.request_id && !q.organization_id) ||
          !(quoteRemainingMs(q) > 0) ||
          (q.overseer_quantity !== undefined && q.overseer_quantity !== 0) ||
          (q.pricing_version !== undefined && q.pricing_version !== "2026_11_18_v6") ||
          quoteRows(q.allocations, "project_id", "contributor") !== quoteRows(payload.allocations, "project_id", "contributor") ||
          quoteRows(q.reservations || [], "reservation_id", "contributor") !== quoteRows(payload.reservations || [], "reservation_id", "contributor") ||
          (q.overseer_allocations && q.overseer_allocations.length)) throw new Error("quote_stale");
      var quantity = payload.allocations.concat(payload.reservations || []).reduce(function (n, r) { return n + r.capacity; }, 0);
      var orgSnap = onboardingBillingSnapshot().state;
      var isOperatorManaged = Boolean(orgSnap && orgSnap.operator_seat_conversion_available === true);
      var isZeroRateQuote = isOperatorManaged && q.amount === 0 && q.unit_cents === 0 &&
        (q.list_unit_cents === undefined || q.list_unit_cents === 0) &&
        (q.total_discount_pct === undefined || q.total_discount_pct === 0);
      if (isZeroRateQuote) {
        if (!Number.isSafeInteger(quantity) || q.quantity !== quantity ||
            (q.kind !== undefined && !["initial", "renewal", "increase"].includes(q.kind))) throw new Error("quote_stale");
        return "0";
      }
      var prepaid = q.cadence === "24_month";
      if (prepaid && (q.prepaid_24m_commitment !== true || q.term_months !== 24 ||
          q.monthly_equivalent_unit_cents !== PREPAID_24M_BASE_TERMS.contributor.monthlyEquivalentCents ||
          q.savings_basis_points !== 1720)) throw new Error("quote_stale");
      var list = q.cadence === "year" ? 60000 : 5000;
      var points = q.volume_points === undefined ? 0 : q.volume_points;
      var discount = points + (q.segment === "strategic" ? 10 : 0) + (q.cadence === "year" ? 8 : 0);
      var unit = prepaid ? PREPAID_24M_BASE_TERMS.contributor.unitCents : list * (100 - discount) / 100;
      if (!Number.isSafeInteger(quantity) || q.quantity !== quantity || q.unit_cents !== unit ||
          !Number.isSafeInteger(quantity * unit) ||
          (!prepaid && (!Number.isSafeInteger(points) || points < 0 || points > 12 || points % 2 ||
            (q.segment !== undefined && !["standard", "strategic"].includes(q.segment)) ||
            (q.list_unit_cents !== undefined && q.list_unit_cents !== list) ||
            (q.total_discount_pct !== undefined && q.total_discount_pct !== discount))) ||
          (q.kind !== undefined && !["initial", "renewal", "increase"].includes(q.kind)) ||
          (q.kind === "increase" ? !orgSnap || !(orgSnap.quantity > 0 && orgSnap.quantity < quantity) :
            q.amount !== quantity * unit)) throw new Error("quote_stale");
      return prepaid ? "17.2" : String(discount);
    }

    function onboardingQuoteCurrent() {
      if (!onboardingDrawerOpen || onboardingState.step !== "quote" || !onboardingState.quote) return false;
      var activeCadence = resolveActiveBillingCadence(onboardingBillingSnapshot().state);
      var cadence = activeCadence || selectedPurchaseCadence(byId("dm-onboard-cadence"));
      var quoteRole = onboardingState.quote.seat_role === "overseer" ? "overseer" : "contributor";
      var payload = onboardingPayload(cadence, quoteRole);
      try {
        if (onboardingKey(payload) !== onboardingState.quoteKey) return false;
        validateOnboardingQuote(onboardingState.quote, payload);
        return true;
      } catch (_) { return false; }
    }

    async function quoteOnboardingRepos() {
      if (!onboardingDrawerOpen || !onboardingState.organizationId || !onboardingState.verifiedRepos.length) return null;
      var cadenceEl = byId("dm-onboard-cadence");
      syncPrepaid24mSelectOption(cadenceEl);
      var totalEl = byId("dm-onboard-quote-total");
      var breakdownEl = byId("dm-onboard-quote-breakdown");
      var detailsEl = byId("dm-onboard-quote-details");
      var overseerNoteEl = byId("dm-onboard-overseer-note");
      var checkoutBtn = byId("dm-onboard-checkout-btn");
      var selfServeWrap = byId("dm-onboard-selfserve-wrap");
      if (onboardingState.step !== "quote") return null;
      var prevQuoteOrderId = onboardingState.quote &&
        (onboardingState.quote.status === "quoted" || onboardingState.quote.status === "prepared") &&
        onboardingState.quote.order_id
        ? onboardingState.quote.order_id
        : (onboardingState.lastQuotedOrderId || null);
      invalidateOnboardingQuote();
      if (breakdownEl) breakdownEl.textContent = "";
      if (detailsEl) detailsEl.textContent = "";
      if (overseerNoteEl) { overseerNoteEl.hidden = true; overseerNoteEl.textContent = ""; }

      var snapPre = onboardingBillingSnapshot();
      var rawCadencePre = cadenceEl ? cadenceEl.value : "month";
      var preMatrix = resolveSupportedPurchaseMatrix({
        billingState: snapPre.state,
        capacities: snapPre.capacities,
        repos: onboardingState.verifiedRepos,
        cadence: rawCadencePre,
        isAdmin: !contributorOnlyMode,
        prepaid24mEnabled: isPrepaid24mEnabled(snapPre.state)
      });
      if (!preMatrix.valid) {
        if (totalEl) totalEl.textContent = "Invalid";
        if (detailsEl) detailsEl.textContent = preMatrix.reason || "Unsupported seat or billing combination.";
        if (checkoutBtn) checkoutBtn.disabled = true;
        setOnboardingStatus(preMatrix.reason || "Select at least 1 Contributor or Observer seat before checkout.", true);
        return null;
      }

      var myGen = onboardingState.quoteGen;
      if (totalEl) totalEl.textContent = "Calculating…";
      if (checkoutBtn) checkoutBtn.disabled = true;
      if (selfServeWrap) selfServeWrap.hidden = true;

      if (profile && profile.selfServeActivationEnabled === true && profile.liveSaleEnabled !== true) {
        if (totalEl) totalEl.textContent = "$0";
        if (detailsEl) detailsEl.textContent = "Self-serve repository activation ready.";
        if (selfServeWrap) selfServeWrap.hidden = false;
        if (checkoutBtn) checkoutBtn.hidden = true;
        return null;
      }
      if (checkoutBtn) checkoutBtn.hidden = false;

      try {
        var onboardReqOpts = {
          sessionEpoch: sessionEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        };
        if (onboardingState.billingOrgId !== onboardingState.organizationId || !onboardingState.billingState) {
          var fetchedBilling = await ensureOrgBillingState(onboardingState.organizationId, onboardReqOpts);
          if (!onboardingDrawerOpen || myGen !== onboardingState.quoteGen) return null;
          onboardingState.billingOrgId = onboardingState.organizationId;
          onboardingState.billingState = fetchedBilling.state;
          onboardingState.capacities = fetchedBilling.capacities;
        }
        syncPrepaid24mSelectOption(cadenceEl);
        var activeCadence = resolveActiveBillingCadence(onboardingState.billingState);
        if (cadenceEl) {
          if (activeCadence) cadenceEl.value = activeCadence;
          cadenceEl.disabled = Boolean(activeCadence);
        }
        var cadence = activeCadence || (cadenceEl ? cadenceEl.value : "month");
        var matrix = resolveSupportedPurchaseMatrix({
          billingState: onboardingState.billingState,
          capacities: onboardingState.capacities,
          repos: onboardingState.verifiedRepos,
          cadence: cadence,
          isAdmin: !contributorOnlyMode,
          prepaid24mEnabled: isPrepaid24mEnabled(onboardingState.billingState)
        });
        if (!matrix.valid) {
          if (totalEl) totalEl.textContent = "Invalid";
          if (detailsEl) detailsEl.textContent = matrix.reason || "Unsupported seat or billing combination.";
          if (checkoutBtn) checkoutBtn.disabled = true;
          setOnboardingStatus(matrix.reason || "Unsupported seat or billing combination.", true);
          return null;
        }
        var primaryRole = matrix.legs[0] === "overseer" ? "overseer" : "contributor";
        var payload = onboardingPayload(matrix.effectiveCadence || cadence, primaryRole);
        var totalRequestedSeats = primaryRole === "overseer"
          ? payload.overseer_allocations.reduce(function (n, r) { return n + r.capacity; }, 0)
          : payload.allocations.concat(payload.reservations || []).reduce(function (n, r) { return n + r.capacity; }, 0);
        syncPrepaid24mConsentUI("dm-onboard", matrix.effectiveCadence || cadence, primaryRole, totalRequestedSeats, checkoutBtn, false);
        var key = onboardingKey(payload);
        if (onboardingState.quoteKey !== key || !onboardingState.quoteRequestId) {
          onboardingState.quoteKey = key;
          onboardingState.quoteRequestId = makeRequestId();
        }
        var canceledOrderId = null;
        if (prevQuoteOrderId) {
          try {
            await edgePost("billing-manage", {
              version: 1,
              action: "order_cancel",
              organization_id: onboardingState.organizationId,
              order_id: prevQuoteOrderId
            }, onboardReqOpts);
            canceledOrderId = prevQuoteOrderId;
            onboardingState.lastQuotedOrderId = null;
            onboardingState.quoteRequestId = makeRequestId();
          } catch (_) {}
          if (!onboardingDrawerOpen || myGen !== onboardingState.quoteGen) return null;
        }
        var quoted;
        try {
          quoted = await edgePost("billing-quote", Object.assign({ request_id: onboardingState.quoteRequestId }, payload), onboardReqOpts);
        } catch (quoteErr) {
          if (quoteErr && (quoteErr.message === "order_pending" || quoteErr.message === "order_conflict")) {
            var pendingOrd = (onboardingState.billingState && onboardingState.billingState.pending_order) ||
              (pendingBillingOrder && (!pendingBillingOrder.organization_id || pendingBillingOrder.organization_id === onboardingState.organizationId) ? pendingBillingOrder : null);
            var fallbackCancelId = (pendingOrd && pendingOrd.order_id &&
              (pendingOrd.status === "quoted" || pendingOrd.status === "prepared") &&
              pendingOrd.order_id !== canceledOrderId)
              ? pendingOrd.order_id
              : (prevQuoteOrderId && prevQuoteOrderId !== canceledOrderId ? prevQuoteOrderId : null);
            if (fallbackCancelId) {
              await edgePost("billing-manage", {
                version: 1,
                action: "order_cancel",
                organization_id: onboardingState.organizationId,
                order_id: fallbackCancelId
              }, onboardReqOpts);
              if (!onboardingDrawerOpen || myGen !== onboardingState.quoteGen) return null;
              onboardingState.lastQuotedOrderId = null;
              onboardingState.quoteRequestId = makeRequestId();
              quoted = await edgePost("billing-quote", Object.assign({ request_id: onboardingState.quoteRequestId }, payload), onboardReqOpts);
            } else {
              var discoveredId = await cancelStaleUnconfirmedOrderOnConflict(onboardingState.organizationId, canceledOrderId, onboardReqOpts);
              if (!onboardingDrawerOpen || myGen !== onboardingState.quoteGen) return null;
              if (discoveredId) {
                onboardingState.lastQuotedOrderId = null;
                onboardingState.quoteRequestId = makeRequestId();
                quoted = await edgePost("billing-quote", Object.assign({ request_id: onboardingState.quoteRequestId }, payload), onboardReqOpts);
              } else {
                throw quoteErr;
              }
            }
          } else {
            throw quoteErr;
          }
        }
        if (!onboardingDrawerOpen || myGen !== onboardingState.quoteGen) return null;
        var postCadence = resolveActiveBillingCadence(onboardingBillingSnapshot().state) || selectedPurchaseCadence(cadenceEl);
        if (onboardingKey(onboardingPayload(postCadence, primaryRole)) !== key) throw new Error("quote_stale");
        var discount = validateOnboardingQuote(quoted, payload);
        onboardingState.quote = quoted;
        if (quoted && quoted.order_id && (quoted.status === "quoted" || quoted.status === "prepared")) {
          onboardingState.lastQuotedOrderId = quoted.order_id;
        }
        onboardingState.quoteBillingGen = billingGenerationByOrg.get(onboardingState.organizationId) || 0;
        setOnboardingStatus("Review the payer, repositories and total before confirming.", false);
        onboardingState.expiryTimer = setTimeoutFn(function () {
          if (myGen !== onboardingState.quoteGen || onboardingState.quote !== quoted) return;
          invalidateOnboardingQuote();
          onboardingState.quoteRequestId = null;
          if (totalEl) totalEl.textContent = "Expired";
          if (detailsEl) detailsEl.textContent = "Review your selection for a fresh quote.";
        }, quoteRemainingMs(quoted));
        var qCadence = quoted.cadence;
        var isZero = quoted.amount === 0;
        var displayQty = quotedRoleQuantity(quoted, primaryRole);
        var roleLabel = formatSeatRoleLabel(primaryRole);
        var suffix = qCadence === "24_month" ? " / 24 months" : (qCadence === "year" ? " / year" : " / month");
        var renewalLabel = qCadence === "24_month"
          ? "Single upfront 24-Month Prepaid charge; renews every 24 months unless canceled"
          : (qCadence === "year" ? "Renews annually until canceled" : "Renews monthly until canceled");
        if (totalEl) totalEl.textContent = formatModalMoney(quoted.amount) + (quoted.kind === "increase" ? " today" : suffix);
        if (breakdownEl) {
          breakdownEl.textContent = formatModalMoney(quoted.unit_cents) + " x " + displayQty + " " + roleLabel + " " +
            (displayQty === 1 ? "seat" : "seats") + " = " + formatModalMoney(quoted.amount) + suffix +
            " · " + renewalLabel + " · Applicable taxes calculated at Stripe Checkout.";
        }
        if (detailsEl) {
          var recurring = displayQty * quoted.unit_cents;
          var months = qCadence === "year" ? 12 : (qCadence === "24_month" ? 24 : 1);
          var payerOrg = adminOrgs.find(function (o) {
            return o && (o.id === payload.organization_id || o.cloud_org_id === payload.organization_id);
          }) || activeOrg;
          var payerLabel = payerOrg ? orgDisplayName(payerOrg) : "Darkmatter Pro Workspace";
          detailsEl.textContent = displayQty + " " + roleLabel.toLowerCase() + " " + (displayQty === 1 ? "seat" : "seats") +
            " · One seat per person per repository · Workspace: " + payerLabel +
            " · USD " + formatModalMoney(quoted.unit_cents) + " per seat for the term" +
            (discount !== "0" ? " (" + discount + "% off)" : "") +
            (quoted.kind === "increase" ? " · Prorated today. New recurring total " + formatModalMoney(recurring) + suffix : "") +
            (months > 1 ? " · " + formatModalMoney(recurring / months) + " monthly equivalent" : "") +
            " · Applicable taxes calculated at checkout.";
        }
        var queuedObservers = primaryRole === "contributor" ? totalOnboardingOverseerSeats() : 0;
        if (overseerNoteEl) {
          if (queuedObservers > 0) {
            overseerNoteEl.textContent = "Step 2 queued: +" + queuedObservers + " Observer " +
              (queuedObservers === 1 ? "seat" : "seats") +
              " will be quoted from the server and offered for 1-click Checkout immediately after Contributor settlement.";
            overseerNoteEl.hidden = false;
          } else {
            overseerNoteEl.hidden = true;
            overseerNoteEl.textContent = "";
          }
        }
        if (checkoutBtn) {
          checkoutBtn.textContent = isZero ? "Activate workspace" : "Confirm & pay";
        }
        syncPrepaid24mConsentUI("dm-onboard", qCadence, primaryRole, displayQty, checkoutBtn, true);
        return quoted;
      } catch (err) {
        if (myGen !== onboardingState.quoteGen || !onboardingDrawerOpen || (err && err.name === "AbortError")) return null;
        invalidateOnboardingQuote();
        if (totalEl) totalEl.textContent = "Unavailable";
        var qTransition = classifyErr(err, { afterSubmit: false });
        setOnboardingStatus(
          qTransition.kind !== "action_failed"
            ? qTransition.message
            : "The quote could not be verified. Review your selection and try again.",
          true
        );
        return null;
      }
    }

    async function verifyOnboardingRepos() {
      if (!onboardingDrawerOpen || onboardingState.busy) return;
      var input = byId("dm-onboard-repo-input");
      var verifyBtn = byId("dm-onboard-verify-btn");
      var ghAuthBtn = byId("dm-onboard-gh-auth-btn");
      var cadenceEl = byId("dm-onboard-cadence");
      var parsed = parseModalRepoSlugs(input ? input.value : "");
      if (parsed.invalid || !parsed.slugs.length) {
        setOnboardingStatus("Enter one or more valid GitHub repositories as owner/repo.", true);
        return;
      }
      var actorId = currentUser && currentUser.id;
      var savedConsentDraft = readRepoConsentDraft(actorId);
      var savedOnboardingDraft = readOnboardingDraft(actorId);
      var effectivePriorDraft = savedConsentDraft || savedOnboardingDraft;
      var defaultContribSeats = onboardingState.initialSeats || (incomingOnboardingIntent && incomingOnboardingIntent.seats) || 1;
      var defaultObsSeats = Number.isSafeInteger(onboardingState.initialOverseerSeats) && onboardingState.initialOverseerSeats >= 0
        ? onboardingState.initialOverseerSeats
        : ((incomingOnboardingIntent && Number.isSafeInteger(incomingOnboardingIntent.overseerSeats) && incomingOnboardingIntent.overseerSeats >= 0)
          ? incomingOnboardingIntent.overseerSeats : 0);

      function requestRepoConsent() {
        var draftRepos = mergeDraftReposWithSlugs(parsed.slugs, onboardingState.verifiedRepos, effectivePriorDraft, defaultContribSeats, defaultObsSeats);
        var chosenCadence = (cadenceEl && (cadenceEl.value === "year" || cadenceEl.value === "24_month" || cadenceEl.value === "month"))
          ? cadenceEl.value
          : ((onboardingState.initialBilling || (incomingOnboardingIntent && incomingOnboardingIntent.billing)) || "month");
        saveRepoConsentDraft("onboarding", {
          organizationId: onboardingState.organizationId || (activeOrg ? activeOrg.id : null),
          cloudOrgId: activeOrg ? activeOrg.cloud_org_id : null,
          cadence: chosenCadence,
          rawSlugs: input ? input.value : "",
          source: onboardingState.source || null,
          repos: draftRepos
        });
        saveOnboardingDraft();
        storeSet("pending_onboarding", {
          actor: actorId,
          rawSlugs: input ? input.value : "",
          seats: defaultContribSeats,
          overseerSeats: defaultObsSeats,
          billing: chosenCadence,
          cadence: chosenCadence,
          source: onboardingState.source || null,
          repos: draftRepos,
          savedAt: nowSec()
        });
        if (ghAuthBtn) ghAuthBtn.hidden = false;
        setOnboardingStatus("Authorize GitHub repository access to continue. Your per-repository seat counts and billing cycle were preserved for this account.", false);
      }
      if (!inMemoryProviderToken) {
        requestRepoConsent();
        return;
      }

      var ownerSet = new Set();
      for (var oi = 0; oi < parsed.slugs.length; oi++) {
        ownerSet.add(String(parsed.slugs[oi].owner || "").toLowerCase());
      }
      if (ownerSet.size > 1) {
        setOnboardingStatus("Enter repositories from one GitHub organization or account at a time.", true);
        return;
      }
      var targetOwnerLower = parsed.slugs[0] ? String(parsed.slugs[0].owner || "").toLowerCase() : "";
      var matchedExistingOrg = adminOrgs.find(function (o) {
        return o && typeof o.scm_owner_slug === "string" && o.scm_owner_slug.toLowerCase() === targetOwnerLower;
      }) || null;

      onboardingState.busy = true;
      if (verifyBtn) verifyBtn.disabled = true;
      if (ghAuthBtn) ghAuthBtn.hidden = true;
      renderReauthRemovedReposNotice("dm-onboard-reauth-notice", []);
      setOnboardingStatus("Verifying repositories…", false);
      try {
        var verified = [];
        var removedSlugs = [];
        var resolvedOrgId = matchedExistingOrg
          ? matchedExistingOrg.id
          : (activeOrg && activeOrg.scm_owner_slug && activeOrg.scm_owner_slug.toLowerCase() === targetOwnerLower
            ? activeOrg.id
            : (activeOrg && !activeOrg.scm_owner_slug ? activeOrg.id : null));
        var mergedDraftRows = mergeDraftReposWithSlugs(parsed.slugs, onboardingState.verifiedRepos, effectivePriorDraft, defaultContribSeats, defaultObsSeats);
        var draftRowBySlug = new Map();
        for (var dIdx = 0; dIdx < mergedDraftRows.length; dIdx++) {
          draftRowBySlug.set(mergedDraftRows[dIdx].slug.toLowerCase(), mergedDraftRows[dIdx]);
        }
        var hasFreshGitHubList = accessibleGitHubReposLoadedEpoch === sessionEpoch && accessibleGitHubReposCache.length > 0;
        var freshGitHubSlugs = hasFreshGitHubList
          ? new Set(accessibleGitHubReposCache.map(function (item) { return String(item.full_name || "").toLowerCase(); }))
          : null;

        for (var i = 0; i < parsed.slugs.length; i++) {
          var slugItem = parsed.slugs[i];
          if (freshGitHubSlugs && !freshGitHubSlugs.has(slugItem.slug.toLowerCase())) {
            removedSlugs.push(slugItem.slug);
            continue;
          }
          var enrolled;
          try {
            enrolled = await edgePost("repository-enroll", Object.assign({
              request_id: makeRequestId(),
              provider: "github",
              repository: slugItem.slug,
              provider_token: inMemoryProviderToken
            }, resolvedOrgId ? { organization_id: resolvedOrgId } : {}), {
              sessionEpoch: sessionEpoch,
              signal: sessionAbortController ? sessionAbortController.signal : null
            });
          } catch (enrollErr) {
            if (!onboardingDrawerOpen || (enrollErr && enrollErr.name === "AbortError")) return;
            if (repositoryConsentIsStale(enrollErr)) {
              clearProviderToken();
              requestRepoConsent();
              return;
            }
            if (repositoryAccessRevokedError(enrollErr) && parsed.slugs.length > 1) {
              removedSlugs.push(slugItem.slug);
              continue;
            }
            throw enrollErr;
          }
          if (!onboardingDrawerOpen) return;
          if (!enrolled || !enrolled.organization_id || !enrolled.project_id ||
              (resolvedOrgId && enrolled.organization_id !== resolvedOrgId) ||
              verified.some(function (repo) { return repo.project_id === enrolled.project_id; })) throw new Error("invalid_response");
          resolvedOrgId = enrolled.organization_id;
          var matchedDraftRepo = draftRowBySlug.get(slugItem.slug.toLowerCase()) || null;
          var hasPreservedDraftRow = Boolean(effectivePriorDraft && Array.isArray(effectivePriorDraft.repos) && effectivePriorDraft.repos.some(function (dr) {
            return dr && dr.slug && dr.slug.toLowerCase() === slugItem.slug.toLowerCase();
          }));
          verified.push({
            project_id: enrolled.project_id,
            slug: slugItem.slug,
            capacity: matchedDraftRepo && Number.isSafeInteger(matchedDraftRepo.capacity) && matchedDraftRepo.capacity >= 0 ? matchedDraftRepo.capacity : defaultContribSeats,
            overseer_capacity: matchedDraftRepo && Number.isSafeInteger(matchedDraftRepo.overseer_capacity) && matchedDraftRepo.overseer_capacity >= 0 ? matchedDraftRepo.overseer_capacity : defaultObsSeats,
            _fromSavedDraft: hasPreservedDraftRow
          });
        }
        if (!verified.length) {
          if (removedSlugs.length) {
            renderReauthRemovedReposNotice("dm-onboard-reauth-notice", removedSlugs);
            setOnboardingStatus("None of the selected repositories remain accessible after GitHub reauthorization: " + removedSlugs.join(", ") + ".", true);
          }
          return;
        }
        var orgBilling = await ensureOrgBillingState(resolvedOrgId, {
          sessionEpoch: sessionEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        });
        if (!onboardingDrawerOpen) return;
        onboardingState.organizationId = resolvedOrgId;
        onboardingState.billingOrgId = resolvedOrgId;
        onboardingState.billingState = orgBilling.state;
        onboardingState.capacities = orgBilling.capacities;
        for (var vi = 0; vi < verified.length; vi++) {
          var vRepo = verified[vi];
          var capMatch = orgBilling.capacities.find(function (c) { return c && c.project_id === vRepo.project_id; });
          var currCap = Number(capMatch && capMatch.capacity || 0);
          var currObsCap = Number(capMatch && capMatch.overseer_capacity || 0);
          vRepo.currentCapacity = currCap;
          vRepo.currentOverseerCapacity = currObsCap;
          if (vRepo._fromSavedDraft) {
            vRepo.capacity = Math.max(currCap, Math.min(1000, vRepo.capacity));
            vRepo.overseer_capacity = Math.max(currObsCap, Math.min(1000, vRepo.overseer_capacity));
          } else {
            vRepo.capacity = currCap > 0 ? Math.min(1000, currCap + defaultContribSeats) : defaultContribSeats;
            vRepo.overseer_capacity = currObsCap > 0 ? Math.max(currObsCap, vRepo.overseer_capacity) : vRepo.overseer_capacity;
          }
          delete vRepo._fromSavedDraft;
        }
        onboardingState.verifiedRepos = verified;
        storeRemove("pending_repo_consent_draft");
        saveOnboardingDraft();
        renderReauthRemovedReposNotice("dm-onboard-reauth-notice", removedSlugs);
        setOnboardingStatus(
          removedSlugs.length
            ? ("Verified " + verified.length + (verified.length === 1 ? " repository" : " repositories") + ". Omitted removed/inaccessible: " + removedSlugs.join(", ") + ". Review your fresh quote and confirm before checkout.")
            : ("Verified " + verified.length + (verified.length === 1 ? " repository." : " repositories.")),
          false
        );
        var activeCadence = resolveActiveBillingCadence(orgBilling.state);
        var preferredCadence = (savedConsentDraft && savedConsentDraft.cadence) ||
          (savedOnboardingDraft && savedOnboardingDraft.cadence) ||
          onboardingState.initialBilling ||
          (incomingOnboardingIntent && incomingOnboardingIntent.billing) ||
          null;
        if (cadenceEl) {
          syncPrepaid24mSelectOption(cadenceEl);
          if (activeCadence) {
            cadenceEl.value = activeCadence;
            cadenceEl.disabled = true;
          } else {
            cadenceEl.disabled = false;
            if (preferredCadence === "year" || preferredCadence === "month" || (preferredCadence === "24_month" && isPrepaid24mEnabled(orgBilling.state))) {
              cadenceEl.value = preferredCadence;
            }
          }
        }
        renderOnboardingAllocations();
        setOnboardingStep("quote");
        await quoteOnboardingRepos();
      } catch (err) {
        if (!onboardingDrawerOpen || (err && err.name === "AbortError")) return;
        if (repositoryConsentIsStale(err)) {
          clearProviderToken();
          requestRepoConsent();
          return;
        }
        setOnboardingStatus(repositoryVerificationMessage(err), true);
      } finally {
        onboardingState.busy = false;
        if (verifyBtn) verifyBtn.disabled = false;
      }
    }

    async function loadPendingOverseerQuote(pending) {
      var card = byId("dm-onboard-overseer-followup");
      var breakdownEl = byId("dm-onboard-overseer-breakdown");
      var totalEl = byId("dm-onboard-overseer-quote-total");
      var detailsEl = byId("dm-onboard-overseer-quote-details");
      var statusEl = byId("dm-onboard-overseer-status");
      var btn = byId("dm-onboard-overseer-checkout-btn");
      if (!card || !pending) return null;
      card.hidden = false;
      onboardingState.mixedOrderStep = pending;
      onboardingState.overseerQuote = null;
      onboardingState.overseerQuoteRequestId = makeRequestId();
      if (totalEl) totalEl.textContent = "Calculating…";
      if (detailsEl) detailsEl.textContent = "";
      if (btn) btn.disabled = true;
      var myEpoch = sessionEpoch;
      var billingSnapForPlan = null;
      try {
        var orgLookupId = (activeOrg && (activeOrg.cloud_org_id === pending.organizationId || activeOrg.id === pending.organizationId))
          ? activeOrg.id
          : pending.organizationId;
        var fetchedStatus = await ensureOrgBillingState(orgLookupId, {
          sessionEpoch: myEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        }, true);
        if (!onboardingDrawerOpen || myEpoch !== sessionEpoch) return null;
        if (fetchedStatus && fetchedStatus.state && Array.isArray(fetchedStatus.state.capacities)) {
          billingSnapForPlan = fetchedStatus.state;
        }
      } catch (_) {}
      if (!billingSnapForPlan && billingReady && billingStateSnapshot && Array.isArray(billingStateSnapshot.capacities)) {
        billingSnapForPlan = billingStateSnapshot;
      }
      var plan = computeOutstandingOverseerPlan(pending, billingSnapForPlan);
      if (breakdownEl) {
        breakdownEl.textContent = plan.rows.map(function (r) {
          return r.repoLabel + ": " + r.purchasedContributors + " Contributor settled" +
            (r.purchasedObservers > 0 ? (", " + r.purchasedObservers + " Observer settled") : "") +
            " · " + r.outstandingObservers + " Observer outstanding (Contributor seats will not be charged again)";
        }).join(" | ");
      }
      if (plan.allSettled || !plan.outstandingAllocations.length) {
        storeRemove("pending_pro_overseer_step");
        storeRemove("deferred_pro_overseer_step");
        if (totalEl) totalEl.textContent = "$0 (Settled)";
        if (statusEl) statusEl.textContent = "All Observer seats in this order are already active. No additional payment is needed.";
        if (btn) btn.disabled = true;
        syncBillingOverseerResumeCard(billingSnapForPlan);
        return null;
      }
      var expectedQty = plan.outstandingAllocations.reduce(function (sum, row) { return sum + row.capacity; }, 0);
      var obsReqOpts = {
        sessionEpoch: myEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      };
      try {
        var quoted;
        try {
          quoted = await edgePost("billing-quote", {
            request_id: onboardingState.overseerQuoteRequestId,
            organization_id: pending.organizationId,
            cadence: pending.cadence,
            seat_role: "overseer",
            overseer_allocations: plan.outstandingAllocations
          }, obsReqOpts);
        } catch (obsQuoteErr) {
          if (obsQuoteErr && (obsQuoteErr.message === "order_pending" || obsQuoteErr.message === "order_conflict")) {
            var obsCancelled = await cancelStaleUnconfirmedOrderOnConflict(pending.organizationId, null, obsReqOpts);
            if (!onboardingDrawerOpen || myEpoch !== sessionEpoch) return null;
            if (obsCancelled) {
              onboardingState.overseerQuoteRequestId = makeRequestId();
              quoted = await edgePost("billing-quote", {
                request_id: onboardingState.overseerQuoteRequestId,
                organization_id: pending.organizationId,
                cadence: pending.cadence,
                seat_role: "overseer",
                overseer_allocations: plan.outstandingAllocations
              }, obsReqOpts);
            } else {
              throw obsQuoteErr;
            }
          } else {
            throw obsQuoteErr;
          }
        }
        if (!onboardingDrawerOpen || myEpoch !== sessionEpoch) return null;
        validateSeatQuote(quoted, pending.cadence, "overseer");
        var obsQuotedQty = quotedRoleQuantity(quoted, "overseer");
        if ((quoted.pricing_version !== undefined && quoted.pricing_version !== "2026_11_18_v6") ||
            (quoted.organization_id !== undefined && quoted.organization_id !== pending.organizationId) ||
            obsQuotedQty !== expectedQty ||
            (quoted.kind === "increase" ? !(quoted.amount > 0) : quoted.amount !== expectedQty * quoted.unit_cents)) {
          throw new Error("quote_stale");
        }
        onboardingState.overseerQuote = Object.assign({}, quoted, {
          organization_id: pending.organizationId,
          project_id: pending.projectId,
          outstandingAllocations: plan.outstandingAllocations
        });
        var suffix = quoted.cadence === "24_month" ? " / 24 months" : (quoted.cadence === "year" ? " / year" : " / month");
        var renewalLabel = quoted.cadence === "year" ? "Renews annually until canceled" : "Renews monthly until canceled";
        if (totalEl) totalEl.textContent = formatModalMoney(quoted.amount) + suffix;
        if (detailsEl) {
          detailsEl.textContent = formatModalMoney(quoted.unit_cents) + " x " + obsQuotedQty + " outstanding Observer " +
            (obsQuotedQty === 1 ? "seat" : "seats") + " = " + formatModalMoney(quoted.amount) + suffix +
            " · " + renewalLabel + " · Applicable taxes calculated at Stripe Checkout.";
        }
        if (btn) btn.disabled = settledOverseerOrders.has(quoted.order_id);
        return quoted;
      } catch (err) {
        if (!onboardingDrawerOpen || (err && err.name === "AbortError")) return null;
        onboardingState.overseerQuote = null;
        if (totalEl) totalEl.textContent = "Unavailable";
        if (statusEl) statusEl.textContent = "Could not load the server-confirmed Observer quote. You can resume or add Observer seats later in Settings -> Billing.";
        if (btn) btn.disabled = true;
        return null;
      }
    }

    async function submitPendingOverseerCheckout() {
      var q = onboardingState.overseerQuote;
      var statusEl = byId("dm-onboard-overseer-status");
      if (!onboardingDrawerOpen || onboardingState.overseerBusy || !q || !q.quote_id || !q.order_id) return;
      if (settledOverseerOrders.has(q.order_id)) {
        if (statusEl) statusEl.textContent = "Observer seats for this order are already active. No duplicate payment was submitted.";
        return;
      }
      var actor = currentUser && currentUser.id;
      var myEpoch = sessionEpoch;
      var btn = byId("dm-onboard-overseer-checkout-btn");
      onboardingState.overseerBusy = true;
      if (btn) btn.disabled = true;
      if (statusEl) statusEl.textContent = "Opening Observer checkout…";
      var reqKey = q.organization_id + "::" + q.order_id + "::" + q.quote_id;
      var stableReqId = overseerCheckoutReqIdByOrder.get(reqKey);
      if (!stableReqId) {
        stableReqId = makeRequestId();
        overseerCheckoutReqIdByOrder.set(reqKey, stableReqId);
      }
      try {
        var res = await edgePost("billing-checkout", {
          request_id: stableReqId,
          organization_id: q.organization_id,
          order_id: q.order_id,
          quote_id: q.quote_id
        }, {
          sessionEpoch: myEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        });
        if (!onboardingDrawerOpen || myEpoch !== sessionEpoch || !currentUser || currentUser.id !== actor) return;
        if (res && res.checkout_url && !flow.isAllowedCheckoutUrl(res.checkout_url)) {
          throw new Error("invalid_response");
        }
        if (res && flow.CONTINUATION_PATTERN.test(res.continuation || "")) {
          saveCheckoutTarget({
            actor: actor,
            orderId: q.order_id,
            projectId: q.project_id,
            organizationId: q.organization_id,
            seatRole: "overseer",
            continuation: res.continuation,
            savedAt: nowSec()
          });
        }
        if (res && res.checkout_url) {
          navigateFn(res.checkout_url);
          return;
        }
        if (res && res.status === "paid") {
          settledOverseerOrders.add(q.order_id);
          onboardingState.overseerQuote = null;
          onboardingState.mixedOrderStep = null;
          storeRemove("pending_pro_overseer_step");
          storeRemove("deferred_pro_overseer_step");
          invalidateOrgBillingState(activeOrg ? activeOrg.id : q.organization_id, "overseer_settled");
          var card = byId("dm-onboard-overseer-followup");
          if (card) card.hidden = true;
          var resumeCard = byId("admin-billing-overseer-resume-card");
          if (resumeCard) resumeCard.hidden = true;
          setOnboardingStatus("Observer seats activated.", false);
          return;
        }
        if (res && res.continuation) {
          return await pollOnboardingContinuation(res.continuation, false);
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
        if (statusEl) statusEl.textContent = "Could not start Observer checkout right now. Please try again.";
      } finally {
        onboardingState.overseerBusy = false;
        if (btn) btn.disabled = !onboardingState.overseerQuote || settledOverseerOrders.has(q.order_id);
      }
    }

    function validatePurchaseFirstQuote(q, plan) {
      if (!q || !q.order_id || !q.quote_id || q.status !== "quoted" || q.currency !== "usd" ||
          q.cadence !== plan.billing || !Number.isSafeInteger(q.amount) || q.amount < 0 ||
          !Number.isSafeInteger(q.unit_cents) || q.unit_cents < 0) {
        throw new Error("quote_stale");
      }
      if (q.quote_expires_at && !(quoteRemainingMs(q) > 0)) {
        throw new Error("quote_stale");
      }
      var expectedContrib = plan.seats;
      var expectedObs = Number(q.overseer_quantity || 0);
      if (Number(q.quantity || 0) !== expectedContrib) throw new Error("quote_stale");
      var listContrib = q.cadence === "year" ? 55200 : 5000;
      var listObs = q.cadence === "year" ? 22080 : 2000;
      if (expectedObs > 0) {
        var obsUnit = Number.isSafeInteger(q.overseer_unit_cents) && q.overseer_unit_cents > 0 ? q.overseer_unit_cents : listObs;
        var expectedCombined = (expectedContrib * q.unit_cents) + (expectedObs * obsUnit);
        if (q.kind === "initial" && q.amount !== expectedCombined) throw new Error("quote_stale");
      } else if (q.kind === "initial" && q.unit_cents > 0 && q.amount !== expectedContrib * q.unit_cents) {
        throw new Error("quote_stale");
      }
      return { contribUnit: q.unit_cents || listContrib, obsUnit: q.overseer_unit_cents || listObs, expectedObs: expectedObs };
    }

    function syncPurchaseFirstCheckoutButton() {
      var btn = byId("dm-onboard-purchase-checkout-btn");
      var consentEl = byId("dm-onboard-purchase-consent");
      if (!btn) return;
      var hasQuote = Boolean(onboardingState.purchaseQuote && onboardingState.purchaseQuote.quote_id && onboardingState.purchaseQuote.order_id);
      var consented = consentEl ? Boolean(consentEl.checked) : true;
      btn.disabled = onboardingState.busy || !hasQuote || !consented;
    }

    function renderPurchaseFirstControls() {
      var plan = onboardingState.purchasePlan;
      if (!plan) return;
      var labelIn = byId("dm-onboard-purchase-workspace-label");
      var reposIn = byId("dm-onboard-purchase-repos");
      var contribIn = byId("dm-onboard-purchase-contributors");
      var obsIn = byId("dm-onboard-purchase-observers");
      var cadSel = byId("dm-onboard-purchase-cadence");
      if (labelIn && doc.activeElement !== labelIn && plan.workspaceLabel) labelIn.value = plan.workspaceLabel;
      if (reposIn && doc.activeElement !== reposIn) reposIn.value = String(plan.repos);
      if (contribIn && doc.activeElement !== contribIn) contribIn.value = String(plan.seats);
      if (obsIn && doc.activeElement !== obsIn) obsIn.value = String(plan.overseerSeats);
      if (cadSel && doc.activeElement !== cadSel) cadSel.value = plan.billing === "year" ? "year" : "month";
      var breakList = byId("dm-onboard-purchase-breakdown");
      if (breakList) {
        var showBreak = plan.allocations.length > 1 || plan.overseerSeats > 0;
        breakList.hidden = !showBreak;
        breakList.replaceChildren();
        if (showBreak) {
          for (var i = 0; i < plan.allocations.length; i++) {
            var r = plan.allocations[i];
            var li = doc.createElement("li");
            var left = doc.createElement("span");
            left.className = "ds-mono";
            left.textContent = r.name;
            var right = doc.createElement("strong");
            right.className = "ds-tabular";
            right.textContent = r.contributors + " Contributor" + (r.contributors === 1 ? "" : "s") +
              (r.observers > 0 ? (" + " + r.observers + " Observer" + (r.observers === 1 ? "" : "s")) : "");
            li.appendChild(left);
            li.appendChild(right);
            breakList.appendChild(li);
          }
        }
      }
    }

    async function ensurePurchaseFirstWorkspace(workspaceLabel, reqOpts) {
      var res = await edgePost("billing-workspace", workspaceLabel ? { workspace_label: workspaceLabel } : {}, reqOpts);
      if (!res || typeof res.organization_id !== "string" || !res.organization_id) {
        throw new Error("invalid_response");
      }
      var orgId = res.organization_id;
      var cloudOrgId = typeof res.cloud_org_id === "string" && res.cloud_org_id ? res.cloud_org_id.toLowerCase() : orgId.toLowerCase();
      var normalizedOrg = {
        id: orgId,
        cloud_org_id: cloudOrgId,
        scm_provider: res.scm_provider || null,
        scm_owner_id: null,
        scm_owner_slug: res.workspace_label || "Darkmatter Pro Workspace",
        scm_bound: res.scm_bound === true,
        billing_workspace: true,
        workspace_label: res.workspace_label || "Darkmatter Pro Workspace",
        billing_status: res.billing_status || "unconfigured",
        purchased_contributor_capacity: Number(res.purchased_contributor_capacity || 0),
        purchased_overseer_capacity: Number(res.purchased_overseer_capacity || 0),
        available_repository_slots: Number(res.available_repository_slots || 0),
        available_reserved_seats: Number(res.available_reserved_seats || 0),
        available_reserved_overseer_seats: Number(res.available_reserved_overseer_seats || 0),
        admin: true
      };
      if (!adminOrgs.some(function (o) { return o && o.id === normalizedOrg.id; })) {
        adminOrgs.push(normalizedOrg);
      }
      if (!activeOrg) activeOrg = normalizedOrg;
      return normalizedOrg;
    }

    async function quotePurchaseFirstPlan() {
      if (!onboardingDrawerOpen || onboardingState.step !== "purchase") return null;
      var plan = onboardingState.purchasePlan;
      if (!plan) return null;
      var myGen = ++onboardingState.purchaseQuoteGen;
      onboardingState.purchaseQuote = null;
      onboardingState.purchasePendingOrder = null;
      var totalEl = byId("dm-onboard-purchase-quote-total");
      var breakEl = byId("dm-onboard-purchase-quote-breakdown");
      var detailsEl = byId("dm-onboard-purchase-quote-details");
      var obsNoteEl = byId("dm-onboard-purchase-overseer-note");
      var pendingCard = byId("dm-onboard-pending-order-recovery");
      if (pendingCard) pendingCard.hidden = true;
      if (obsNoteEl) { obsNoteEl.hidden = true; obsNoteEl.textContent = ""; }
      if (totalEl) totalEl.textContent = "Calculating…";
      if (breakEl) breakEl.textContent = "";
      if (detailsEl) detailsEl.textContent = "";
      syncPurchaseFirstCheckoutButton();

      var reqOpts = {
        sessionEpoch: sessionEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      };
      try {
        if (!onboardingState.organizationId) {
          var ensured;
          try {
            ensured = await ensurePurchaseFirstWorkspace(plan.workspaceLabel || "", reqOpts);
          } catch (wsErr) {
            if (wsErr && (wsErr.status === 404 || wsErr.message === "not_found")) {
              onboardingState.purchaseFallbackToVerify = true;
              setOnboardingStep("verify");
              setOnboardingStatus("Connect a GitHub repository below to continue checkout.", false);
              return null;
            }
            throw wsErr;
          }
          if (!onboardingDrawerOpen || myGen !== onboardingState.purchaseQuoteGen) return null;
          onboardingState.organizationId = ensured.id;
        }

        var reservationsPayload = plan.allocations.map(function (row) {
          var entry = { capacity: row.contributors };
          if (row.observers > 0) entry.overseer_capacity = row.observers;
          return entry;
        });

        async function requestQuoteWithReservations(resList) {
          var payload = {
            request_id: makeRequestId(),
            organization_id: onboardingState.organizationId,
            cadence: plan.billing === "year" ? "year" : "month",
            reservations: resList
          };
          onboardingState.purchaseQuoteRequestId = payload.request_id;
          return await edgePost("billing-quote", payload, reqOpts);
        }

        var quoted = null;
        var observerDeferred = false;
        try {
          quoted = await requestQuoteWithReservations(reservationsPayload);
        } catch (qErr) {
          if (!onboardingDrawerOpen || myGen !== onboardingState.purchaseQuoteGen) return null;
          if (qErr && (qErr.status === 503 || qErr.message === "overseer_price_not_configured" || qErr.message === "overseer_billing_disabled") &&
              plan.overseerSeats > 0) {
            observerDeferred = true;
            var contribOnlyList = plan.allocations.map(function (row) { return { capacity: row.contributors }; });
            quoted = await requestQuoteWithReservations(contribOnlyList);
          } else if (qErr && (qErr.message === "order_pending" || qErr.message === "order_conflict" || qErr.status === 409)) {
            var bStatus = await edgePost("billing-manage", {
              action: "status",
              organization_id: onboardingState.organizationId
            }, reqOpts).catch(function () { return null; });
            if (!onboardingDrawerOpen || myGen !== onboardingState.purchaseQuoteGen) return null;
            var pend = bStatus && bStatus.pending_order ? bStatus.pending_order : null;
            if (pend && (pend.status === "quoted" || pend.status === "prepared") && pend.order_id) {
              await edgePost("billing-manage", {
                action: "order_cancel",
                organization_id: onboardingState.organizationId,
                order_id: pend.order_id
              }, reqOpts).catch(function () {});
              quoted = await requestQuoteWithReservations(reservationsPayload);
            } else {
              onboardingState.purchasePendingOrder = pend || { organization_id: onboardingState.organizationId, status: "checkout" };
              if (pendingCard) pendingCard.hidden = false;
              if (totalEl) totalEl.textContent = "Open checkout";
              if (detailsEl) detailsEl.textContent = "An open checkout session already exists for this workspace.";
              setOnboardingStatus("Resume your open checkout or cancel it to start fresh with updated seats.", false);
              syncPurchaseFirstCheckoutButton();
              return null;
            }
          } else {
            throw qErr;
          }
        }
        if (!onboardingDrawerOpen || myGen !== onboardingState.purchaseQuoteGen) return null;
        var validated = validatePurchaseFirstQuote(quoted, plan);
        onboardingState.purchaseQuote = quoted;
        var suffix = quoted.cadence === "year" ? " / year" : " / month";
        var renewalText = quoted.cadence === "year" ? "Renews annually until canceled" : "Renews monthly until canceled";
        var qContrib = Number(quoted.quantity || 0);
        var qObs = Number(quoted.overseer_quantity || 0);
        if (totalEl) totalEl.textContent = formatExactDollars(quoted.amount) + suffix;
        if (breakEl) {
          var parts = [formatExactDollars(validated.contribUnit) + " x " + qContrib + " Contributor " + (qContrib === 1 ? "seat" : "seats")];
          if (qObs > 0) {
            parts.push(formatExactDollars(validated.obsUnit) + " x " + qObs + " Observer " + (qObs === 1 ? "seat" : "seats"));
          }
          breakEl.textContent = parts.join(" + ") + " = " + formatExactDollars(quoted.amount) + suffix;
        }
        if (detailsEl) {
          var wsObj = adminOrgs.find(function (o) { return o && o.id === onboardingState.organizationId; }) || activeOrg;
          var wsName = (plan.workspaceLabel && plan.workspaceLabel.trim()) || (wsObj ? orgDisplayName(wsObj) : "Darkmatter Pro Workspace");
          detailsEl.textContent = plan.repos + (plan.repos === 1 ? " repository slot · " : " repository slots · ") +
            "Workspace: " + wsName + " · " + renewalText + " · Applicable tax calculated at Stripe Checkout.";
        }
        if (obsNoteEl && observerDeferred && plan.overseerSeats > 0) {
          obsNoteEl.textContent = "Observer seat checkout is staged for this environment. Proceeding now activates your " +
            qContrib + " Contributor " + (qContrib === 1 ? "seat" : "seats") + "; Observer seats can be added anytime in Settings -> Billing.";
          obsNoteEl.hidden = false;
        }
        setOnboardingStatus("Server quote verified. Check the authorization box below to continue to Stripe Checkout.", false);
        syncPurchaseFirstCheckoutButton();
        return quoted;
      } catch (err) {
        if (!onboardingDrawerOpen || myGen !== onboardingState.purchaseQuoteGen || (err && err.name === "AbortError")) return null;
        onboardingState.purchaseQuote = null;
        if (totalEl) totalEl.textContent = "Unavailable";
        var qTrans = classifyErr(err, { afterSubmit: false });
        setOnboardingStatus(
          qTrans.kind !== "action_failed" ? qTrans.message : "Could not verify your server quote right now. Adjust seats or retry.",
          true
        );
        syncPurchaseFirstCheckoutButton();
        return null;
      }
    }

    async function submitPurchaseFirstCheckout() {
      var q = onboardingState.purchaseQuote;
      var consentEl = byId("dm-onboard-purchase-consent");
      if (!onboardingDrawerOpen || onboardingState.busy || !q || !q.quote_id || !q.order_id) return;
      if (consentEl && !consentEl.checked) {
        setOnboardingStatus("Confirm the recurring billing authorization checkbox before continuing to Stripe Checkout.", true);
        return;
      }
      var checkoutActor = currentUser && currentUser.id;
      var checkoutEpoch = sessionEpoch;
      onboardingState.busy = true;
      syncPurchaseFirstCheckoutButton();
      setOnboardingStatus("Opening Stripe Checkout…", false);
      try {
        var res = await edgePost("billing-checkout", {
          request_id: makeRequestId(),
          organization_id: onboardingState.organizationId,
          order_id: q.order_id,
          quote_id: q.quote_id
        }, {
          sessionEpoch: checkoutEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        });
        if (!onboardingDrawerOpen || checkoutEpoch !== sessionEpoch || !currentUser || currentUser.id !== checkoutActor) return;
        if (res && res.checkout_url && !flow.isAllowedCheckoutUrl(res.checkout_url)) {
          throw new Error("invalid_response");
        }
        if (onboardingState.purchasePlan) {
          writePendingPurchaseIntentStorage(Object.assign({}, onboardingState.purchasePlan, {
            step: "purchase",
            organizationId: onboardingState.organizationId
          }));
        }
        if (res && flow.CONTINUATION_PATTERN.test(res.continuation || "")) {
          saveCheckoutTarget({
            actor: checkoutActor,
            orderId: q.order_id,
            projectId: null,
            organizationId: onboardingState.organizationId,
            seatRole: "contributor",
            purchaseFirst: true,
            targetRepo: (onboardingState.purchasePlan && onboardingState.purchasePlan.repo) || "",
            continuation: res.continuation,
            savedAt: nowSec()
          });
        }
        if (res && res.checkout_url) {
          navigateFn(res.checkout_url);
          return;
        }
        if (res && res.status === "paid") {
          clearPendingPurchaseIntentStorage();
          invalidateOrgBillingState(onboardingState.organizationId, "purchase_first_paid");
          showOnboardingReady("Your Darkmatter Pro seats are active and ready.", false, {
            organizationId: onboardingState.organizationId,
            reservations: Array.isArray(res.reservations) ? res.reservations : [],
            availableRepositorySlots: Number(res.available_repository_slots || (onboardingState.purchasePlan ? onboardingState.purchasePlan.repos : 1)),
            availableReservedSeats: Number(res.available_reserved_seats || q.quantity || 0),
            availableReservedOverseerSeats: Number(res.available_reserved_overseer_seats || q.overseer_quantity || 0),
            targetRepo: (onboardingState.purchasePlan && onboardingState.purchasePlan.repo) || ""
          });
          return;
        }
        if (res && res.continuation) {
          return await pollOnboardingContinuation(res.continuation, false);
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
        var ckTrans = classifyErr(err, { afterSubmit: true });
        setOnboardingStatus(
          ckTrans.kind !== "action_failed" ? ckTrans.message : "Could not start Stripe Checkout right now. Please try again.",
          true
        );
      } finally {
        onboardingState.busy = false;
        syncPurchaseFirstCheckoutButton();
      }
    }

    async function startPurchaseFirstOnboarding(intentOpts) {
      onboardingState.purchasePlan = normalizePurchasePlanFromIntent(intentOpts || incomingOnboardingIntent || {});
      onboardingState.guidedTargetRepo = onboardingState.purchasePlan.repo || "";
      renderPurchaseFirstControls();
      var consentEl = byId("dm-onboard-purchase-consent");
      if (consentEl) consentEl.checked = false;
      setOnboardingStep("purchase");
      await quotePurchaseFirstPlan();
    }

    function updatePollingStepsUi(phase) {
      var s1 = byId("dm-onboard-poll-step-verify");
      var s2 = byId("dm-onboard-poll-step-activate");
      if (s1 && s1.classList) {
        s1.classList.toggle("is-active", phase === "verifying");
        s1.classList.toggle("is-done", phase === "activating" || phase === "done");
      }
      if (s2 && s2.classList) {
        s2.classList.toggle("is-active", phase === "activating");
        s2.classList.toggle("is-done", phase === "done");
      }
    }

    function renderGuidedPostPaymentSetup(meta) {
      var entCard = byId("dm-onboard-guided-entitlement");
      var entSeatsEl = byId("dm-onboard-guided-entitlement-seats");
      var entRenewalEl = byId("dm-onboard-guided-entitlement-renewal");
      var connectCard = byId("dm-onboard-guided-connect");
      var connectInput = byId("dm-onboard-guided-repo-input");
      var connectStatus = byId("dm-onboard-guided-connect-status");
      var info = meta || {};
      var contribSeats = Number(info.availableReservedSeats || info.quantity || 0);
      var obsSeats = Number(info.availableReservedOverseerSeats || info.overseerQuantity || 0);
      var slots = Number(info.availableRepositorySlots || 0);
      var reservations = Array.isArray(info.reservations) ? info.reservations : [];
      if (!slots && reservations.length) {
        slots = reservations.filter(function (r) { return r && r.status === "available"; }).length;
      }
      onboardingState.guidedEntitlement = {
        organizationId: info.organizationId || onboardingState.organizationId || (activeOrg ? activeOrg.id : null),
        contribSeats: contribSeats,
        obsSeats: obsSeats,
        slots: slots,
        paidUntil: info.paidUntil || null
      };
      onboardingState.guidedReservations = reservations;
      if (info.targetRepo) onboardingState.guidedTargetRepo = info.targetRepo;

      if (entCard) {
        var showEnt = Boolean(contribSeats > 0 || obsSeats > 0 || slots > 0 || info.paidUntil);
        entCard.hidden = !showEnt;
        if (showEnt) {
          if (entSeatsEl) {
            var seatParts = [];
            if (contribSeats > 0) seatParts.push(contribSeats + " Contributor " + (contribSeats === 1 ? "seat" : "seats"));
            if (obsSeats > 0) seatParts.push(obsSeats + " Observer " + (obsSeats === 1 ? "seat" : "seats"));
            if (slots > 0) seatParts.push(slots + " repository " + (slots === 1 ? "slot" : "slots"));
            entSeatsEl.textContent = seatParts.length ? ("Verified paid capacity: " + seatParts.join(" · ")) : "Verified paid Darkmatter Pro entitlement active.";
          }
          if (entRenewalEl) {
            var renewalStr = typeof info.paidUntil === "string" && info.paidUntil.length >= 10
              ? ("Current paid period through " + info.paidUntil.slice(0, 10) + " (UTC)")
              : "Manage invoices, payment methods, or cancellation anytime in Stripe Billing Portal.";
            entRenewalEl.textContent = renewalStr;
          }
        }
      }
      if (connectCard) {
        var needsRepo = Boolean(slots > 0 || info.nextStep === "enroll_repository");
        connectCard.hidden = !needsRepo;
        if (needsRepo) {
          if (connectInput && !connectInput.value && onboardingState.guidedTargetRepo) {
            connectInput.value = onboardingState.guidedTargetRepo;
          }
          if (connectStatus) connectStatus.textContent = "";
        }
      }
    }

    async function connectGuidedRepository() {
      var inputEl = byId("dm-onboard-guided-repo-input");
      var statusEl = byId("dm-onboard-guided-connect-status");
      var btn = byId("dm-onboard-guided-enroll-btn");
      var rawSlug = inputEl ? String(inputEl.value || "").trim() : "";
      var parsed = flow.parseRepoSlug(rawSlug);
      if (!parsed) {
        if (statusEl) statusEl.textContent = "Enter a valid GitHub repository as owner/repo.";
        return;
      }
      var orgId = (onboardingState.guidedEntitlement && onboardingState.guidedEntitlement.organizationId) ||
        onboardingState.organizationId || (activeOrg ? activeOrg.id : null);
      if (!inMemoryProviderToken) {
        storeSet("pending_guided_repo_connect", {
          actor: currentUser ? currentUser.id : "",
          organizationId: orgId,
          repo: parsed.slug,
          savedAt: nowSec()
        });
        if (statusEl) statusEl.textContent = "Requesting GitHub repository access to connect " + parsed.slug + "…";
        await beginAuth("github", "sign_in", true);
        return;
      }
      if (btn) btn.disabled = true;
      if (statusEl) statusEl.textContent = "Connecting " + parsed.slug + " and activating paid seats…";
      var reqOpts = {
        sessionEpoch: sessionEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      };
      try {
        var enrolled = await edgePost("repository-enroll", Object.assign({
          request_id: makeRequestId(),
          provider: "github",
          repository: parsed.slug,
          provider_token: inMemoryProviderToken
        }, orgId ? { organization_id: orgId } : {}), reqOpts);
        var boundOrgId = (enrolled && enrolled.organization_id) || orgId;
        var projectId = enrolled && enrolled.project_id;
        if (!boundOrgId || !projectId) throw new Error("invalid_response");

        var availableRes = (onboardingState.guidedReservations || []).find(function (r) {
          return r && r.status === "available" && r.reservation_id;
        });
        if (!availableRes) {
          var freshStatus = await edgePost("billing-manage", {
            action: "status",
            organization_id: boundOrgId
          }, reqOpts).catch(function () { return null; });
          if (freshStatus && Array.isArray(freshStatus.reservations)) {
            onboardingState.guidedReservations = freshStatus.reservations;
            availableRes = freshStatus.reservations.find(function (r) {
              return r && r.status === "available" && r.reservation_id;
            });
          }
        }
        if (availableRes && availableRes.reservation_id) {
          await edgePost("billing-manage", {
            action: "bind_reservation",
            organization_id: boundOrgId,
            project_id: projectId,
            reservation_id: availableRes.reservation_id
          }, reqOpts);
        }
        storeRemove("pending_guided_repo_connect");
        invalidateOrgBillingState(boundOrgId, "guided_repo_bound");
        onboardingState.verifiedReturnTarget = {
          actor: currentUser ? currentUser.id : "",
          epoch: sessionEpoch,
          readOnly: false,
          orderId: "",
          projectId: projectId,
          organizationId: boundOrgId,
          continuation: ""
        };
        var connectCard = byId("dm-onboard-guided-connect");
        if (connectCard) connectCard.hidden = true;
        var sumEl = byId("dm-onboard-ready-summary");
        if (sumEl) sumEl.textContent = parsed.slug + " is connected and your paid seats are active.";
        if (statusEl) statusEl.textContent = parsed.slug + " activated.";
      } catch (err) {
        if (err && err.name === "AbortError") return;
        if (repositoryConsentIsStale(err)) {
          clearProviderToken();
          storeSet("pending_guided_repo_connect", {
            actor: currentUser ? currentUser.id : "",
            organizationId: orgId,
            repo: parsed.slug,
            savedAt: nowSec()
          });
          await beginAuth("github", "sign_in", true);
          return;
        }
        if (statusEl) statusEl.textContent = repositoryVerificationMessage(err);
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    function showOnboardingReady(summaryText, readOnly, readyMeta) {
      var setupCard = byId("dm-onboard-init-card");
      if (setupCard) setupCard.hidden = readOnly === true;
      var manageUsersBtn = byId("dm-onboard-manage-users-btn");
      if (manageUsersBtn) manageUsersBtn.hidden = readOnly === true;
      var sumEl = byId("dm-onboard-ready-summary");
      if (sumEl) {
        sumEl.textContent = summaryText || "Your repositories are authorized on Darkmatter.";
      }
      var badgeEl = byId("dm-onboard-ready-badge");
      if (badgeEl) {
        badgeEl.textContent = readOnly === true ? "Observer Active" : "Pro Active";
      }
      var followupCard = byId("dm-onboard-overseer-followup");
      if (followupCard) followupCard.hidden = true;
      renderGuidedPostPaymentSetup(readOnly === true ? {} : (readyMeta || {}));
      setOnboardingStatus("", false);
      setOnboardingStep("ready");
      if (readOnly !== true) {
        var meta = readyMeta || {};
        var actor = currentUser && currentUser.id;
        var orgId = meta.organizationId || onboardingState.organizationId || null;
        var projectId = meta.projectId || null;
        var pendingObs = meta.overseerStep || readPendingOverseerStep(actor, orgId, projectId) || readDeferredOverseerStep(actor, orgId);
        if (pendingObs) {
          var persistedObs = Object.assign({}, pendingObs, { contributorSettled: true, savedAt: nowSec() });
          if (!meta.overseerStep) storeSet("pending_pro_overseer_step", persistedObs);
          loadPendingOverseerQuote(persistedObs).catch(function () {});
        }
      }
    }

    function renderAccessibleGitHubRepoPicker(filterQuery) {
      var wrap = byId("dm-onboard-picker-wrap");
      var listEl = byId("dm-onboard-picker-list");
      if (!wrap || !listEl) return;
      var q = String(filterQuery || "").trim().toLowerCase();
      var items = accessibleGitHubReposCache.filter(function (item) {
        return !q || item.full_name.toLowerCase().indexOf(q) !== -1;
      }).slice(0, 24);
      listEl.replaceChildren();
      if (!accessibleGitHubReposCache.length) {
        wrap.hidden = true;
        return;
      }
      wrap.hidden = false;
      if (!items.length) {
        var emptyLi = doc.createElement("li");
        emptyLi.className = "muted";
        emptyLi.textContent = "No matching GitHub repositories.";
        listEl.appendChild(emptyLi);
        return;
      }
      for (var i = 0; i < items.length; i++) {
        (function (repoItem) {
          var li = doc.createElement("li");
          var btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "dm-onboard-picker-item";
          var slugSpan = doc.createElement("span");
          slugSpan.className = "dm-onboard-picker-slug";
          slugSpan.textContent = repoItem.full_name;
          var permSpan = doc.createElement("span");
          permSpan.className = "dm-onboard-picker-perm";
          permSpan.textContent = repoItem.canManage ? "Admin" : "Read";
          btn.appendChild(slugSpan);
          btn.appendChild(permSpan);
          btn.onclick = function () {
            var inputEl = byId("dm-onboard-repo-input");
            if (inputEl) inputEl.value = repoItem.full_name;
            verifyOnboardingRepos().catch(function () {});
          };
          li.appendChild(btn);
          listEl.appendChild(li);
        })(items[i]);
      }
    }

    async function loadAccessibleGitHubRepos() {
      var wrap = byId("dm-onboard-picker-wrap");
      if (!wrap) return;
      if (!inMemoryProviderToken || typeof fetchFn !== "function") {
        wrap.hidden = true;
        return;
      }
      if (accessibleGitHubReposLoadedEpoch === sessionEpoch && accessibleGitHubReposCache.length > 0) {
        var existingSearch = byId("dm-onboard-picker-search");
        renderAccessibleGitHubRepoPicker(existingSearch ? existingSearch.value : "");
        return;
      }
      var myEpoch = sessionEpoch;
      try {
        var resp = await fetchFn("https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member", {
          method: "GET",
          headers: {
            "Accept": "application/vnd.github+json",
            "Authorization": "Bearer " + inMemoryProviderToken
          },
          signal: sessionAbortController ? sessionAbortController.signal : undefined
        });
        if (!resp || !resp.ok || myEpoch !== sessionEpoch) return;
        var data = await resp.json();
        if (!Array.isArray(data) || myEpoch !== sessionEpoch) return;
        var parsed = [];
        for (var i = 0; i < data.length; i++) {
          var r = data[i];
          if (!r || typeof r.full_name !== "string") continue;
          var slug = r.full_name.trim();
          if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(slug)) continue;
          var perms = r.permissions && typeof r.permissions === "object" ? r.permissions : {};
          parsed.push({
            full_name: slug,
            canManage: Boolean(perms.admin === true || perms.maintain === true)
          });
        }
        accessibleGitHubReposCache = parsed;
        accessibleGitHubReposLoadedEpoch = myEpoch;
        var searchEl = byId("dm-onboard-picker-search");
        renderAccessibleGitHubRepoPicker(searchEl ? searchEl.value : "");
      } catch (_) {
        wrap.hidden = true;
      }
    }

    async function activateSelfServeOnboarding() {
      if (!onboardingDrawerOpen || onboardingState.busy || !onboardingState.verifiedRepos.length) return;
      onboardingState.busy = true;
      setOnboardingStatus("Activating workspace…", false);
      try {
        var res = null;
        for (var i = 0; i < onboardingState.verifiedRepos.length; i++) {
          res = await edgePost("account-activate", {
            request_id: makeRequestId(),
            organization_id: onboardingState.organizationId,
            project_id: onboardingState.verifiedRepos[i].project_id
          }, {
            sessionEpoch: sessionEpoch,
            signal: sessionAbortController ? sessionAbortController.signal : null
          });
        }
        var activated = Boolean(res && (res.backend_authorized === true || res.status === "paid" || res.status === "activated"));
        if (!activated) {
          if (res && res.continuation) return await pollOnboardingContinuation(res.continuation);
          setOnboardingStatus("Waiting for activation confirmation. Refresh to check access before trying again.", false);
          onboardingState.quote = null;
          return;
        }
        showOnboardingReady("Activated " + onboardingState.verifiedRepos.map(function (r) { return r.slug; }).join(", ") + ".");
      } catch (err) {
        if (err && err.name === "AbortError") return;
        setOnboardingStatus("Could not activate workspace right now.", true);
      } finally {
        onboardingState.busy = false;
      }
    }

    async function submitOnboardingCheckout() {
      if (!onboardingDrawerOpen || onboardingState.busy || !onboardingState.quote || !onboardingState.quote.quote_id) return;
      if (!onboardingQuoteCurrent() ||
          onboardingState.quoteBillingGen !== (billingGenerationByOrg.get(onboardingState.organizationId) || 0)) {
        invalidateOnboardingQuote();
        setOnboardingStatus("This quote has changed or expired. Review your selection again.", true);
        return;
      }
      if (!hasPrepaid24mConsent("dm-onboard", onboardingState.quote.cadence)) {
        setOnboardingStatus("Confirm the 24-Month Prepaid non-installment terms before continuing.", true);
        return;
      }
      onboardingState.busy = true;
      onboardingState.verifiedReturnTarget = null;
      var checkoutActor = currentUser && currentUser.id;
      var checkoutEpoch = sessionEpoch;
      var checkoutOrder = onboardingState.quote.order_id;
      var checkoutProject = onboardingState.verifiedRepos.find(function (repo) {
        return repo.project_id === selectedRepoProjectId;
      }) || (onboardingState.verifiedRepos.length === 1 ? onboardingState.verifiedRepos[0] : null);
      var btn = byId("dm-onboard-checkout-btn");
      if (btn) btn.disabled = true;
      setOnboardingStatus("Confirming…", false);
      try {
        var res = await edgePost("billing-checkout", {
          request_id: makeRequestId(),
          organization_id: onboardingState.organizationId,
          order_id: checkoutOrder,
          quote_id: onboardingState.quote.quote_id
        }, {
          sessionEpoch: sessionEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        });
        if (!onboardingDrawerOpen || checkoutEpoch !== sessionEpoch || !currentUser || checkoutActor !== currentUser.id) return;
        if (res && res.checkout_url && !flow.isAllowedCheckoutUrl(res.checkout_url)) {
          throw new Error("invalid_response");
        }
        var isObserverOnlyQuote = onboardingState.quote.seat_role === "overseer";
        if (checkoutProject && checkoutProject.project_id && res &&
            flow.CONTINUATION_PATTERN.test(res.continuation || "")) {
          saveCheckoutTarget({
            actor: checkoutActor,
            orderId: checkoutOrder,
            projectId: checkoutProject.project_id,
            organizationId: onboardingState.organizationId,
            seatRole: isObserverOnlyQuote ? "overseer" : "contributor",
            continuation: res.continuation,
            savedAt: nowSec(),
          });
        }
        saveOnboardingDraft();
        var queuedOverseerAllocs = isObserverOnlyQuote ? [] : onboardingState.verifiedRepos.filter(function (r) {
          return Number.isSafeInteger(r.overseer_capacity) && r.overseer_capacity > 0;
        }).map(function (r) {
          return { project_id: r.project_id, capacity: r.overseer_capacity };
        });
        if (queuedOverseerAllocs.length) {
          storeSet("pending_pro_overseer_step", {
            actor: checkoutActor,
            organizationId: onboardingState.organizationId,
            projectId: checkoutProject ? checkoutProject.project_id : queuedOverseerAllocs[0].project_id,
            cadence: onboardingState.quote.cadence,
            contributorOrderId: checkoutOrder,
            contributorSettled: Boolean(res && res.status === "paid"),
            overseerAllocations: queuedOverseerAllocs,
            savedAt: nowSec()
          });
        } else {
          storeRemove("pending_pro_overseer_step");
        }
        if (res && res.checkout_url) {
          navigateFn(res.checkout_url);
          return;
        }
        if (!res || res.status !== "paid") {
          if (res && res.continuation) return await pollOnboardingContinuation(res.continuation);
          setOnboardingStatus("Waiting for payment confirmation. Refresh to check access before trying again.", false);
          onboardingState.quote = null;
          return;
        }
        invalidateOrgBillingState(onboardingState.organizationId, "onboarding_paid");
        showOnboardingReady("Activated " + onboardingState.verifiedRepos.map(function (r) { return r.slug; }).join(", ") + ".", isObserverOnlyQuote);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        var ckTransition = classifyErr(err, { afterSubmit: true });
        setOnboardingStatus(
          ckTransition.kind !== "action_failed"
            ? ckTransition.message
            : "Could not complete checkout right now. Please try again.",
          true
        );
      } finally {
        onboardingState.busy = false;
        if (btn) btn.disabled = !onboardingQuoteCurrent();
      }
    }

    function isValidCheckoutTargetRecord(target, actor) {
      return Boolean(
        target &&
        typeof target === "object" &&
        target.actor === actor &&
        Number.isSafeInteger(target.savedAt) &&
        nowSec() - target.savedAt >= 0 &&
        nowSec() - target.savedAt < 1800 &&
        (target.purchaseFirst === true || (typeof target.projectId === "string" && target.projectId)) &&
        typeof target.orderId === "string" && target.orderId
      );
    }

    function saveCheckoutTarget(record) {
      if (!record || typeof record.continuation !== "string" || !record.continuation) return;
      var rawMap = storeGet("onboarding_checkout_targets", 16384);
      var map = (rawMap && typeof rawMap === "object" && !Array.isArray(rawMap)) ? Object.assign({}, rawMap) : {};
      var now = nowSec();
      var keys = Object.keys(map);
      for (var i = 0; i < keys.length; i++) {
        var entry = map[keys[i]];
        if (!entry || !Number.isSafeInteger(entry.savedAt) || (now - entry.savedAt) >= 1800 || (now - entry.savedAt) < 0) {
          delete map[keys[i]];
        }
      }
      var remainingKeys = Object.keys(map);
      if (remainingKeys.length >= 16) {
        remainingKeys.sort(function (a, b) { return (map[a].savedAt || 0) - (map[b].savedAt || 0); });
        while (remainingKeys.length >= 16) {
          delete map[remainingKeys.shift()];
        }
      }
      map[record.continuation] = record;
      storeSet("onboarding_checkout_targets", map);
      storeSet("onboarding_checkout_target", record);
    }

    function removeCheckoutTarget(continuationRef, expectedOrderId) {
      var rawMap = storeGet("onboarding_checkout_targets", 16384);
      if (rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) && continuationRef && rawMap[continuationRef]) {
        if (!expectedOrderId || rawMap[continuationRef].orderId === expectedOrderId) {
          delete rawMap[continuationRef];
          if (Object.keys(rawMap).length) storeSet("onboarding_checkout_targets", rawMap);
          else storeRemove("onboarding_checkout_targets");
        }
      }
      var legacy = storeGet("onboarding_checkout_target", 1024);
      if (legacy && (!continuationRef || legacy.continuation === continuationRef) &&
          (!expectedOrderId || legacy.orderId === expectedOrderId)) {
        storeRemove("onboarding_checkout_target");
      }
    }

    function readCheckoutTarget(actor, continuationRef) {
      var legacy = storeGet("onboarding_checkout_target", 1024);
      var rawMap = storeGet("onboarding_checkout_targets", 16384);
      if (continuationRef) {
        if (legacy && legacy.continuation === continuationRef) {
          return isValidCheckoutTargetRecord(legacy, actor) ? legacy : null;
        }
        if (rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) && rawMap[continuationRef]) {
          return isValidCheckoutTargetRecord(rawMap[continuationRef], actor) ? rawMap[continuationRef] : null;
        }
        return null;
      }
      if (isValidCheckoutTargetRecord(legacy, actor)) return legacy;
      return null;
    }

    function setCheckoutReconcileState(stateName) {
      onboardingState.reconcileState = stateName || null;
      var pollStep = byId("dm-onboard-step-polling");
      var readyStep = byId("dm-onboard-step-ready");
      if (pollStep && typeof pollStep.setAttribute === "function") {
        if (stateName && stateName !== "active") pollStep.setAttribute("data-checkout-reconcile-state", stateName);
        else if (typeof pollStep.removeAttribute === "function") pollStep.removeAttribute("data-checkout-reconcile-state");
      }
      if (readyStep && typeof readyStep.setAttribute === "function") {
        if (stateName === "active") readyStep.setAttribute("data-checkout-reconcile-state", "active");
        else if (typeof readyStep.removeAttribute === "function") readyStep.removeAttribute("data-checkout-reconcile-state");
      }
    }

    async function reconcileCheckoutWithoutContinuation(checkoutHint) {
      var myPollGeneration = ++onboardingState.pollGeneration;
      var mySessionEpoch = sessionEpoch;
      var actor = currentUser && currentUser.id;
      onboardingState.continuation = null;
      onboardingState.reconcileCheckoutHint = checkoutHint || "returned";
      onboardingState.verifiedReturnTarget = null;
      setOnboardingStep("polling");
      setCheckoutReconcileState("pending");
      var headingEl = byId("dm-onboard-poll-heading");
      var msgEl = byId("dm-onboard-poll-message");
      var detailEl = byId("dm-onboard-poll-detail");
      var retryBtn = byId("dm-onboard-poll-retry-btn");
      var backBtn = byId("dm-onboard-poll-back-btn");
      if (headingEl) headingEl.textContent = "Checking order status…";
      if (msgEl) msgEl.textContent = "Verifying billing status directly with the server (browser checkout target was missing or expired).";
      if (detailEl) detailEl.textContent = "Redirect parameters alone never grant access.";
      if (retryBtn) {
        retryBtn.textContent = "Refresh status";
        retryBtn.hidden = false;
        retryBtn.disabled = true;
      }
      if (backBtn) backBtn.hidden = false;

      try {
        var reqOpts = {
          sessionEpoch: mySessionEpoch,
          signal: sessionAbortController ? sessionAbortController.signal : null
        };
        var orgToCheck = activeOrg ? activeOrg.id : (adminOrgs[0] ? adminOrgs[0].id : null);
        if (!orgToCheck) {
          var acct = await edgePost("account-register", { operation: "account" }, reqOpts);
          if (mySessionEpoch !== sessionEpoch || myPollGeneration !== onboardingState.pollGeneration || !onboardingDrawerOpen || !currentUser || currentUser.id !== actor) return;
          if (acct && acct.account_id === actor) {
            accountSnapshot = acct;
            adminOrgs = flow.listAdminOrganizations(acct.organizations);
            orgToCheck = adminOrgs[0] ? adminOrgs[0].id : null;
          }
        }
        if (!orgToCheck) {
          setCheckoutReconcileState("unknown");
          if (headingEl) headingEl.textContent = "Order status unknown";
          if (msgEl) msgEl.textContent = "No verified billing organization was found for this return. Refresh status or return to setup without paying again.";
          if (detailEl) detailEl.textContent = "Status: unknown.";
          return;
        }
        var billingStatus = await edgePost("billing-manage", {
          action: "status",
          organization_id: orgToCheck
        }, reqOpts);
        if (mySessionEpoch !== sessionEpoch || myPollGeneration !== onboardingState.pollGeneration || !onboardingDrawerOpen || !currentUser || currentUser.id !== actor) return;

        var pendingOrder = billingStatus && billingStatus.pending_order ? billingStatus.pending_order : null;
        var pendingStatus = pendingOrder && typeof pendingOrder.status === "string" ? pendingOrder.status.toLowerCase() : "";
        var rawStatus = billingStatus && typeof billingStatus.status === "string" ? billingStatus.status.toLowerCase() : "";

        if (pendingStatus === "failed" || pendingStatus === "checkout_canceled" || pendingStatus === "checkout_expired" || pendingStatus === "closed" ||
            rawStatus === "failed" || rawStatus === "canceled" || rawStatus === "expired") {
          setCheckoutReconcileState("failed");
          if (headingEl) headingEl.textContent = "Payment did not complete";
          if (msgEl) msgEl.textContent = "Server billing status shows the order did not settle. No access was granted from the redirect.";
          if (detailEl) detailEl.textContent = "Status: failed. Use Refresh status to recheck or return to setup.";
          renderPollingSupportReceipt({
            stage: "pending_activation",
            serverReceipt: billingStatus && billingStatus.support_receipt,
            serverReference: billingStatus && billingStatus.support_reference,
            category: (billingStatus && billingStatus.support_receipt && billingStatus.support_receipt.category) || "sync_failure",
            status: rawStatus || "checkout_canceled"
          });
          return;
        }
        if (pendingOrder || rawStatus === "pending" || rawStatus === "payment_pending" || rawStatus === "checkout") {
          setCheckoutReconcileState("pending");
          if (headingEl) headingEl.textContent = "Payment confirmation pending";
          if (msgEl) msgEl.textContent = "Your order is awaiting server payment confirmation. Do not start a duplicate checkout.";
          if (detailEl) detailEl.textContent = "Status: pending. Select Refresh status to recheck.";
          renderPollingSupportReceipt({
            stage: "pending_activation",
            serverReceipt: billingStatus && billingStatus.support_receipt,
            serverReference: billingStatus && billingStatus.support_reference,
            category: (billingStatus && billingStatus.support_receipt && billingStatus.support_receipt.category) || "payment_pending",
            status: "payment_pending"
          });
          return;
        }
        var availSlots = Number(billingStatus && billingStatus.available_repository_slots || 0);
        if (rawStatus === "active" && availSlots > 0) {
          setCheckoutReconcileState("active");
          updatePollingStepsUi("done");
          clearPendingPurchaseIntentStorage();
          showOnboardingReady("Your Darkmatter Pro seats are active and verified on the server.", false, {
            organizationId: (activeOrg && activeOrg.cloud_org_id) || orgToCheck,
            reservations: Array.isArray(billingStatus.reservations) ? billingStatus.reservations : [],
            availableRepositorySlots: availSlots,
            availableReservedSeats: Number(billingStatus.available_reserved_seats || billingStatus.quantity || 0),
            availableReservedOverseerSeats: Number(billingStatus.available_reserved_overseer_seats || billingStatus.overseer_quantity || 0),
            paidUntil: billingStatus.paid_until || null,
            nextStep: "enroll_repository"
          });
          return;
        }
        var caps = billingStatus && Array.isArray(billingStatus.capacities) ? billingStatus.capacities : [];
        var fundedCaps = caps.filter(function (c) { return c && c.project_id && Number(c.capacity) > 0; });
        var detailList = Array.isArray(accountSnapshot && accountSnapshot.project_details) ? accountSnapshot.project_details : [];
        if (rawStatus === "active" && fundedCaps.length === 1) {
          var singleProjId = fundedCaps[0].project_id;
          var authDet = detailList.find(function (d) { return d && d.project_id === singleProjId && d.backend_authorized === true; });
          if (authDet) {
            setCheckoutReconcileState("active");
            updatePollingStepsUi("done");
            onboardingState.verifiedReturnTarget = {
              actor: actor,
              epoch: mySessionEpoch,
              readOnly: false,
              orderId: (pendingOrder && pendingOrder.order_id) || "",
              projectId: singleProjId,
              organizationId: (activeOrg && activeOrg.cloud_org_id) || orgToCheck,
              continuation: ""
            };
            showOnboardingReady("Repository " + resolveProjectLabel(singleProjId) + " is active and verified on the server.", false, {
              organizationId: (activeOrg && activeOrg.cloud_org_id) || orgToCheck,
              projectId: singleProjId
            });
            return;
          }
        }
        setCheckoutReconcileState("unknown");
        if (headingEl) headingEl.textContent = "Order status unknown";
        if (msgEl) msgEl.textContent = "Could not unambiguously match a settled order from this redirect. Select Refresh status to recheck without starting a new checkout.";
        if (detailEl) detailEl.textContent = "Status: unknown.";
        renderPollingSupportReceipt({
          stage: "pending_activation",
          serverReceipt: billingStatus && billingStatus.support_receipt,
          serverReference: billingStatus && billingStatus.support_reference,
          category: (billingStatus && billingStatus.support_receipt && billingStatus.support_receipt.category) || "capacity_unassigned",
          status: rawStatus || "unknown"
        });
      } catch (err) {
        if ((err && err.name === "AbortError") || mySessionEpoch !== sessionEpoch || myPollGeneration !== onboardingState.pollGeneration || !onboardingDrawerOpen) return;
        setCheckoutReconcileState("unknown");
        if (headingEl) headingEl.textContent = "Order status unknown";
        if (msgEl) msgEl.textContent = "Could not verify billing status with the server right now. Select Refresh status to retry safely without paying again.";
        if (detailEl) detailEl.textContent = "Status: unknown.";
        renderPollingSupportReceipt({
          stage: "pending_activation",
          serverReceipt: err && err.supportReceipt,
          serverReference: err && err.supportReference,
          category: (err && err.supportReceipt && err.supportReceipt.category) || "sync_failure",
          status: "unavailable"
        });
      } finally {
        if (retryBtn) retryBtn.disabled = false;
      }
    }

    async function pollOnboardingContinuation(continuationRef, checkCanceledSession, forceReconcileNow) {
      if (!continuationRef) return;
      onboardingState.continuation = continuationRef;
      onboardingState.reconcileCheckoutHint = null;
      onboardingState.pollCancelled = false;
      onboardingState.checkCanceledSession = checkCanceledSession === true;
      onboardingState.verifiedReturnTarget = null;
      var myPollGeneration = ++onboardingState.pollGeneration;
      var mySessionEpoch = sessionEpoch;
      var actor = currentUser && currentUser.id;
      var expectedTarget = readCheckoutTarget(actor, continuationRef);
      if (expectedTarget && expectedTarget.continuation !== continuationRef) expectedTarget = null;
      var expectsOverseer = expectedTarget && expectedTarget.seatRole === "overseer";
      var expectsPurchaseFirst = Boolean(expectedTarget && expectedTarget.purchaseFirst === true);
      function hasPairedOverseerTarget() {
        var currentTarget = expectsOverseer && readCheckoutTarget(actor, continuationRef);
        return currentTarget && currentTarget.seatRole === "overseer" &&
          currentTarget.continuation === continuationRef && currentTarget.orderId === expectedTarget.orderId &&
          currentTarget.projectId === expectedTarget.projectId && currentTarget.organizationId === expectedTarget.organizationId;
      }
      function readOnlyReceipt(receipt) {
        return Boolean(expectsOverseer && receipt && receipt.order_state === "paid" &&
          receipt.continuation === continuationRef && receipt.order_id === expectedTarget.orderId &&
          receipt.project_id === expectedTarget.projectId &&
          receipt.organization_id && receipt.organization_id === expectedTarget.organizationId &&
          receipt.seat_role === "overseer" && receipt.darkmatter_read_only_ready === true &&
          receipt.backend_authorized === false);
      }
      function reservationSettledReceipt(receipt) {
        return Boolean(receipt &&
          receipt.status === "ready" &&
          (receipt.settlement_state === "active" || receipt.order_state === "paid") &&
          (receipt.next_step === "enroll_repository" || Number(receipt.available_repository_slots || 0) > 0));
      }
      var notifiedPayment = false;
      var reconcileOrderAttempted = false;
      function observeCheckoutPayment(receipt) {
        if (notifiedPayment || !receipt) return;
        var observed = receipt.payment_verified === true && receipt.status === "payment_pending" &&
          (receipt.order_state === "checkout" || receipt.order_state === "confirmed");
        if ((!observed && receipt.order_state !== "paid") ||
            !Number.isSafeInteger(receipt.amount) || receipt.amount <= 0 ||
            receipt.continuation !== continuationRef || !receipt.organization_id ||
            !receipt.order_id || !expectedTarget) return;
        if (!expectsPurchaseFirst && !receipt.project_id) return;
        var target = readCheckoutTarget(actor, continuationRef);
        if (!target || target.continuation !== continuationRef || target.orderId !== receipt.order_id ||
            (!expectsPurchaseFirst && target.projectId !== receipt.project_id) ||
            (target.organizationId && target.organizationId !== receipt.organization_id) ||
            (target.seatRole || "contributor") !== receipt.seat_role) return;
        notifiedPayment = true;
        updatePollingStepsUi("activating");
        refreshSharingEligibility();
        if (typeof coherenceChannel.broadcastCheckoutEvent === "function") {
          coherenceChannel.broadcastCheckoutEvent("account_history_invalidated", {
            projectOrigin: profile.projectOrigin
          });
        }
      }
      var endedWithoutConfirmation = false;
      var targetMismatch = false;
      var lastReceipt = null;
      function continuationIsCurrent() {
        return mySessionEpoch === sessionEpoch && !onboardingState.pollCancelled &&
          currentUser && currentUser.id === actor && onboardingDrawerOpen &&
          onboardingState.pollGeneration === myPollGeneration && onboardingState.continuation === continuationRef;
      }
      setOnboardingStep("polling");
      setCheckoutReconcileState("pending");
      updatePollingStepsUi("verifying");
      var headingEl = byId("dm-onboard-poll-heading");
      var msgEl = byId("dm-onboard-poll-message");
      var detailEl = byId("dm-onboard-poll-detail");
      var retryBtn = byId("dm-onboard-poll-retry-btn");
      var retryCheckoutBtn = byId("dm-onboard-poll-retry-checkout-btn");
      var backBtn = byId("dm-onboard-poll-back-btn");
      if (headingEl) headingEl.textContent = "Verifying payment with Stripe…";
      if (msgEl) msgEl.textContent = "Waiting for independent payment confirmation from Stripe before activating seats.";
      if (detailEl) detailEl.textContent = "";
      if (retryBtn) {
        retryBtn.textContent = "Check status";
        retryBtn.hidden = true;
      }
      if (retryCheckoutBtn) retryCheckoutBtn.hidden = true;
      if (backBtn) backBtn.hidden = true;

      lifecycle.activePollCount++;
      publishLifecycleTelemetry();
      try {
        var outcome = await flow.createBoundedPoller({
          maxAttempts: 12,
          intervalMs: sleepFn ? 0 : 2500,
          sleepFn: sleepFn || undefined,
          isCancelled: function () { return endedWithoutConfirmation || !continuationIsCurrent(); },
          isReady: function (receipt, state) {
            if (expectsOverseer || (receipt && receipt.seat_role === "overseer")) {
              return readOnlyReceipt(receipt);
            }
            if (reservationSettledReceipt(receipt)) return true;
            return Boolean(state === "ready" && receipt && receipt.backend_authorized === true);
          },
          checkFn: async function (attempt) {
            if (expectsOverseer && !hasPairedOverseerTarget()) {
              targetMismatch = true;
              endedWithoutConfirmation = true;
              return null;
            }
            var reqOpts = {
              sessionEpoch: mySessionEpoch,
              signal: sessionAbortController ? sessionAbortController.signal : null
            };
            // After 2 pending polls (or on manual Check status), actively trigger reconcile_order
            // so delayed or dropped Stripe webhooks settle immediately against Stripe's API.
            if (!reconcileOrderAttempted && !onboardingState.checkCanceledSession && (forceReconcileNow === true || attempt >= 3)) {
              var recOrgId = (lastReceipt && lastReceipt.organization_id) || (expectedTarget && expectedTarget.organizationId) || onboardingState.organizationId;
              var recOrderId = (lastReceipt && lastReceipt.order_id) || (expectedTarget && expectedTarget.orderId) || null;
              if (recOrgId && recOrderId) {
                reconcileOrderAttempted = true;
                try {
                  await edgePost("billing-manage", {
                    action: "reconcile_order",
                    organization_id: recOrgId,
                    order_id: recOrderId
                  }, reqOpts);
                } catch (_) {
                  // Best effort; continuation poll remains authoritative.
                }
                if (!continuationIsCurrent()) return lastReceipt;
              }
            }
            var payload = {
              action: "continuation",
              continuation: continuationRef
            };
            if (expectedTarget && expectedTarget.projectId) payload.project_id = expectedTarget.projectId;
            if (expectsOverseer) payload.organization_id = expectedTarget.organizationId;
            if (onboardingState.checkCanceledSession) payload.check_session = true;
            var receipt = await edgePost("billing-manage", payload, reqOpts);
            lastReceipt = receipt;
            if (!continuationIsCurrent()) return receipt;
            var unpairedOverseer = receipt && receipt.seat_role === "overseer" && !hasPairedOverseerTarget();
            var mismatchProject = Boolean(expectedTarget && expectedTarget.projectId && receipt && receipt.project_id !== expectedTarget.projectId);
            if (unpairedOverseer || (expectedTarget && receipt && (receipt.order_id !== expectedTarget.orderId ||
                mismatchProject ||
                (expectsOverseer && (receipt.seat_role !== "overseer" ||
                  receipt.organization_id !== expectedTarget.organizationId))))) {
              targetMismatch = true;
              endedWithoutConfirmation = true;
              return receipt;
            }
            observeCheckoutPayment(receipt);
            if (receipt && ["checkout_canceled", "checkout_expired", "order_closed", "payment_failed"].includes(receipt.status)) {
              onboardingState.checkCanceledSession = false;
              endedWithoutConfirmation = true;
            } else if (payload.check_session) {
              onboardingState.checkCanceledSession = false;
            }
            return receipt;
          },
          onUpdate: function (u) {
            if (detailEl && u && u.phase === "waiting") {
              detailEl.textContent = expectsOverseer
                ? "Waiting for confirmed payment and a current repository assignment."
                : "Payment confirmation is still completing with Stripe. Your seats will activate automatically.";
            }
          }
        });
        if (!continuationIsCurrent()) return;
        if (endedWithoutConfirmation) {
          var canceledOrgId = (lastReceipt && lastReceipt.organization_id) || (expectedTarget && expectedTarget.organizationId) || onboardingState.organizationId;
          var canceledProjId = (lastReceipt && lastReceipt.project_id) || (expectedTarget && expectedTarget.projectId) || null;
          if (hasPairedOverseerTarget()) {
            removeCheckoutTarget(continuationRef, expectedTarget.orderId);
          }
          var pendingMixedStep = !targetMismatch && (expectsOverseer || (lastReceipt && lastReceipt.seat_role === "overseer"))
            ? readPendingOverseerStep(actor, canceledOrgId, null)
            : null;
          if (pendingMixedStep && pendingMixedStep.contributorSettled === true) {
            setCheckoutReconcileState("failed");
            showOnboardingReady(
              "Your Contributor seats are active and will not be charged again. Observer checkout was canceled before settlement.",
              false,
              { organizationId: pendingMixedStep.organizationId, projectId: canceledProjId || pendingMixedStep.projectId, overseerStep: pendingMixedStep }
            );
            var obsCancelStatus = byId("dm-onboard-overseer-status");
            if (obsCancelStatus) {
              obsCancelStatus.textContent = "Observer checkout was canceled. Your Contributor seats remain active. Review the fresh Observer quote below or skip for now and resume anytime in Settings -> Billing.";
            }
            return;
          }
          setCheckoutReconcileState(targetMismatch ? "unknown" : "failed");
          var lastSt = lastReceipt && typeof lastReceipt.status === "string" ? lastReceipt.status : "";
          var isCanceled = lastSt === "checkout_canceled" || lastSt === "checkout_expired" || lastSt === "order_closed";
          if (expectsPurchaseFirst || onboardingState.purchasePlan || readPendingPurchaseIntentStorage()) {
            if (headingEl) headingEl.textContent = isCanceled ? "Checkout canceled" : "Payment did not complete";
            if (msgEl) {
              msgEl.textContent = isCanceled
                ? "Checkout canceled. No charge was made. Your seat selection was preserved."
                : "Payment did not complete with Stripe. No seats were activated.";
            }
            if (detailEl) detailEl.textContent = "Select Retry checkout to review a fresh quote or adjust seats.";
            if (retryCheckoutBtn) retryCheckoutBtn.hidden = false;
            if (backBtn) backBtn.hidden = false;
            return;
          }
          restoreOnboardingDraft();
          setOnboardingStep("verify");
          setOnboardingStatus(targetMismatch
            ? "Checkout could not confirm the selected repository. Review the order before continuing."
            : "Checkout did not confirm payment. Your repository and seat selection were preserved; review the order before trying again.", targetMismatch);
          return;
        }
        if (outcome && outcome.outcome === "ready") {
          var res = outcome.result || {};
          var readOnly = readOnlyReceipt(res);
          updatePollingStepsUi("done");
          clearPendingPurchaseIntentStorage();
          if (readOnly) {
            storeRemove("pending_pro_overseer_step");
            storeRemove("deferred_pro_overseer_step");
          }
          if (res.order_state === "paid" && (readOnly || res.backend_authorized === true) && res.organization_id && res.project_id) {
            if (expectedTarget || !readOnly) {
              onboardingState.verifiedReturnTarget = {
                actor: actor, epoch: mySessionEpoch, readOnly: readOnly, orderId: res.order_id,
                projectId: res.project_id, organizationId: res.organization_id, continuation: continuationRef
              };
            }
          }
          setCheckoutReconcileState("active");
          var settledOrgId = res.organization_id || (expectedTarget && expectedTarget.organizationId) || onboardingState.organizationId;
          var readySummary = readOnly
            ? "Read-only repository access is ready."
            : (res.project_id
                ? (resolveProjectLabel(res.project_id) + " is active and ready.")
                : "Payment verified with Stripe. Your Darkmatter Pro seats are active.");
          showOnboardingReady(readySummary, readOnly, {
            organizationId: settledOrgId,
            projectId: res.project_id || (expectedTarget && expectedTarget.projectId) || null,
            reservations: Array.isArray(res.reservations) ? res.reservations : [],
            availableRepositorySlots: Number(res.available_repository_slots || 0),
            availableReservedSeats: Number(res.available_reserved_seats || res.quantity || 0),
            availableReservedOverseerSeats: Number(res.available_reserved_overseer_seats || res.overseer_quantity || 0),
            paidUntil: res.paid_until || null,
            nextStep: res.next_step || null,
            targetRepo: (expectedTarget && expectedTarget.targetRepo) || onboardingState.guidedTargetRepo || ""
          });
          return;
        }
        setCheckoutReconcileState("pending");
        if (headingEl) headingEl.textContent = "Confirmation still in progress";
        if (msgEl) msgEl.textContent = "Payment settlement is taking longer than usual. Select Check status to verify directly with Stripe.";
        if (retryBtn) retryBtn.hidden = false;
        if (backBtn) backBtn.hidden = false;
        renderPollingSupportReceipt({
          stage: "pending_activation",
          serverReceipt: lastReceipt && lastReceipt.support_receipt,
          serverReference: lastReceipt && lastReceipt.support_reference,
          category: (lastReceipt && lastReceipt.support_receipt && lastReceipt.support_receipt.category) ||
            (lastReceipt && lastReceipt.order_state === "paid" && !lastReceipt.backend_authorized ? "capacity_unassigned" : "payment_pending"),
          status: (lastReceipt && lastReceipt.status) || "payment_pending"
        });
      } catch (err) {
        if ((err && err.name === "AbortError") || !continuationIsCurrent()) return;
        setCheckoutReconcileState("unknown");
        if (headingEl) headingEl.textContent = "Could not confirm workspace";
        if (msgEl) msgEl.textContent = "Status unknown: check status again or return to setup without paying again.";
        if (retryBtn) retryBtn.hidden = false;
        if (backBtn) backBtn.hidden = false;
        renderPollingSupportReceipt({
          stage: "pending_activation",
          serverReceipt: err && err.supportReceipt,
          serverReference: err && err.supportReference,
          category: (err && err.supportReceipt && err.supportReceipt.category) || "sync_failure",
          status: "unavailable"
        });
      } finally {
        lifecycle.activePollCount = Math.max(0, lifecycle.activePollCount - 1);
        publishLifecycleTelemetry();
      }
    }

    function openOnboardingDrawer(options) {
      var opts = options || {};
      var drawer = byId("dm-onboarding-drawer");
      if (!drawer) return false;
      onboardingDrawerOpen = true;
      onboardingState.pollCancelled = false;
      onboardingState.organizationId = activeOrg ? activeOrg.id : null;
      onboardingState.source = opts.source || (incomingOnboardingIntent && incomingOnboardingIntent.source) || null;
      onboardingState.initialSeats = Number.isSafeInteger(opts.seats) && opts.seats >= 1
        ? opts.seats
        : ((incomingOnboardingIntent && Number.isSafeInteger(incomingOnboardingIntent.seats) && incomingOnboardingIntent.seats >= 1) ? incomingOnboardingIntent.seats : 1);
      onboardingState.initialOverseerSeats = Number.isSafeInteger(opts.overseerSeats) && opts.overseerSeats >= 0
        ? opts.overseerSeats
        : ((incomingOnboardingIntent && Number.isSafeInteger(incomingOnboardingIntent.overseerSeats) && incomingOnboardingIntent.overseerSeats >= 0) ? incomingOnboardingIntent.overseerSeats : 0);
      onboardingState.initialBilling = (opts.billing === "year" || opts.billing === "month")
        ? opts.billing
        : ((incomingOnboardingIntent && (incomingOnboardingIntent.billing === "year" || incomingOnboardingIntent.billing === "month")) ? incomingOnboardingIntent.billing : null);
      var cliBanner = byId("dm-onboard-cli-banner");
      var cliNote = byId("dm-onboard-cli-note");
      if (cliBanner && cliNote) {
        if (onboardingState.source === "cli" || (opts.repo && opts.source === "cli")) {
          cliNote.textContent = opts.repo
            ? ("Verify " + opts.repo + " to resume your local decapod CLI session.")
            : "Verify your repository to resume your local decapod CLI session.";
          cliBanner.hidden = false;
        } else {
          cliBanner.hidden = true;
        }
      }
      var repoInput = byId("dm-onboard-repo-input");
      if (repoInput && typeof opts.repo === "string" && opts.repo) {
        repoInput.value = opts.repo;
      }
      var deniedPanel = byId("admin-denied-panel");
      if (deniedPanel) deniedPanel.hidden = true;
      var unboundBanner = byId("dm-unbound-seats-banner");
      if (unboundBanner) unboundBanner.hidden = true;
      syncPrepaid24mSelectors();
      if (settingsDrawerOpen || opts.embedInSettings === true) {
        embedInSettingsSubview("onboarding", drawer, "Connect organization / repository");
      }
      drawer.hidden = false;
      if ((opts.checkout === "returned" || opts.checkout === "canceled" || opts.checkout === "success" || opts.checkout === "paid") && opts.continuation) {
        pollOnboardingContinuation(opts.continuation, opts.checkout === "canceled", false).catch(function () {});
      } else if (opts.checkout === "returned" || opts.checkout === "success" || opts.checkout === "paid") {
        reconcileCheckoutWithoutContinuation(opts.checkout).catch(function () {});
      } else if (opts.checkout === "canceled") {
        var preservedPlan = onboardingState.purchasePlan || readPendingPurchaseIntentStorage();
        if (preservedPlan && byId("dm-onboard-step-purchase")) {
          startPurchaseFirstOnboarding(preservedPlan).then(function () {
            setOnboardingStatus("Checkout confirmation is unavailable. Your seats were preserved; review the order before trying again.", false);
          }).catch(function () {});
        } else {
          restoreOnboardingDraft();
          setOnboardingStep("verify");
          setOnboardingStatus("Checkout confirmation is unavailable. Review the order before trying again.", false);
        }
      } else if (opts.step === "ready" && opts.guidedMeta) {
        showOnboardingReady(opts.guidedMeta.summaryText || "Your Darkmatter Pro seats are active.", false, opts.guidedMeta);
      } else if (opts.step === "ready" && opts.overseerStep) {
        showOnboardingReady(
          "Contributor seats are active and will not be charged again. Complete your remaining Observer seats below.",
          false,
          { organizationId: opts.overseerStep.organizationId, projectId: opts.overseerStep.projectId, overseerStep: opts.overseerStep }
        );
      } else if ((opts.step === "purchase" || opts.isPurchaseFirst === true) && byId("dm-onboard-step-purchase") && !onboardingState.purchaseFallbackToVerify) {
        startPurchaseFirstOnboarding(opts).catch(function () {});
      } else {
        setOnboardingStep(opts.step || "verify");
        setOnboardingStatus("", false);
        if (!opts.step || opts.step === "verify") {
          loadAccessibleGitHubRepos().catch(function () {});
        }
      }
      publishLifecycleTelemetry();
      return true;
    }

    async function activateOrganization(orgObj, expectedSessionEpoch, activateOpts) {
      var opts = activateOpts || {};
      var mySessionEpoch = typeof expectedSessionEpoch === "number" ? expectedSessionEpoch : sessionEpoch;
      if (mySessionEpoch !== sessionEpoch || !currentUser || !session) return;
      var previousOrgId = activeOrg ? activeOrg.cloud_org_id : null;
      var isSameActiveOrg = Boolean(
        previousOrgId &&
        orgObj &&
        previousOrgId === orgObj.cloud_org_id &&
        !contributorOnlyMode &&
        activeOrgContext &&
        activeOrgContext.actor === currentUser.id
      );
      var preservedRepoId = isSameActiveOrg ? selectedRepoProjectId : null;
      var preservedAdminPanels = isSameActiveOrg ? new Set(loadedAdminPanels) : null;
      var previousAuthorizedIds = isSameActiveOrg
        ? new Set(buildAuthorizedDarkmatterRepositories().map(function (r) { return r.id; }))
        : null;

      resetOrgAbortController();
      var myGen = ++renderGeneration;
      if (!isSameActiveOrg) {
        workspaceScopeEpoch++;
        userSelectedTab = false;
        clearWorkspaceUi();
        if (cloudAdapter && typeof cloudAdapter.resetProtectedState === "function") {
          try { cloudAdapter.resetProtectedState("org_switch"); } catch (_) {}
        }
        cloudAdapter = null;
        if (darkmatterHandle && !hasUnifiedDarkmatterStage()) {
          unmountDarkmatter();
        }
      }
      contributorOnlyMode = false;
      setConsoleRoleVisibility(false);
      activeOrg = orgObj;
      renderAccountBar();

      var ctx = {
        sessionEpoch: mySessionEpoch,
        generation: myGen,
        signal: orgAbortController ? orgAbortController.signal : null,
        cloudOrgId: orgObj.cloud_org_id,
        orgId: orgObj.id,
        actor: currentUser.id,
        bearer: session.access_token
      };
      activeOrgContext = ctx;

      var reuseBootAccount = Boolean(
        hasUnifiedDarkmatterStage() &&
        !opts.forceOrgVerify &&
        accountSnapshotBootEpoch === mySessionEpoch &&
        accountSnapshot &&
        accountSnapshot.account_id === currentUser.id
      );

      if (reuseBootAccount) {
        lifecycle.coalescedRequestCount++;
        publishLifecycleTelemetry();
      } else {
        try {
          var orgVerified = await edgePost("account-register", {
            operation: "account",
            organization_id: orgObj.cloud_org_id
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (!orgVerified || orgVerified.account_id !== currentUser.id) {
            throw new Error("auth_account_changed");
          }
        } catch (error) {
          if ((error && error.name === "AbortError") || mySessionEpoch !== sessionEpoch || myGen !== renderGeneration) return;
          var code = error && error.message ? error.message : "authorization_denied";
          var orgErrRef = formatSupportRef(error, orgObj.cloud_org_id);
          if (isAdminRevocationError(error)) {
            handleOrgAccessRevoked(ctx, code);
          } else {
            var isRecoverable = Boolean(error && (error.status === 429 || error.status >= 500 || code === "rate_limited" || code === "service_unavailable"));
            showDeniedPanel(
              error && (error.status === 429 || code === "rate_limited") ? "Rate limited" : (error && error.status >= 500 ? "Connection issue" : "Access restricted"),
              "Organization unavailable",
              error && error.status >= 500
                ? "Could not reach Darkmatter to verify your organization access."
                : "You do not hold an administrator role for this organization.",
              orgErrRef || "",
              adminOrgs.length > 0,
              { recoverable: isRecoverable }
            );
            var waitNote = error && error.retryAfterSec ? (" Wait " + error.retryAfterSec + "s before retrying.") : "";
            setStatus("Could not open organization." + waitNote + (orgErrRef ? " " + orgErrRef : ""), true);
          }
          return;
        }
      }

      syncUrlForOrg(orgObj);
      var deniedPanel = byId("admin-denied-panel");
      if (deniedPanel) deniedPanel.hidden = true;
      var workspace = byId("admin-workspace");

      if (preservedRepoId) {
        selectedRepoProjectId = preservedRepoId;
      } else if (opts.preferredProjectId) {
        selectedRepoProjectId = opts.preferredProjectId;
      }

      await loadOrganizationProjects(ctx);
      if (!isActiveContext(ctx)) return;

      if (preservedRepoId && orgProjects.some(function (p) { return p && p.project_id === preservedRepoId; })) {
        selectedRepoProjectId = preservedRepoId;
      } else if (opts.preferredProjectId && orgProjects.some(function (p) { return p && p.project_id === opts.preferredProjectId; })) {
        selectedRepoProjectId = opts.preferredProjectId;
      }

      if (previousAuthorizedIds) {
        var nextAuthorizedIds = new Set(buildAuthorizedDarkmatterRepositories().map(function (r) { return r.id; }));
        var authorizedSetChanged = previousAuthorizedIds.size !== nextAuthorizedIds.size;
        previousAuthorizedIds.forEach(function (oldRepoId) {
          if (!nextAuthorizedIds.has(oldRepoId)) {
            authorizedSetChanged = true;
            observationPipeline.purgeRepo(oldRepoId);
            if (cloudAdapter && typeof cloudAdapter.purgeRepo === "function") {
              try { cloudAdapter.purgeRepo(oldRepoId, "authorization_revoked"); } catch (_) {}
            }
          }
        });
        if (!authorizedSetChanged) {
          nextAuthorizedIds.forEach(function (newRepoId) {
            if (!previousAuthorizedIds.has(newRepoId)) authorizedSetChanged = true;
          });
        }
        if (authorizedSetChanged && cloudAdapter) {
          if (typeof cloudAdapter.resetProtectedState === "function") {
            try { cloudAdapter.resetProtectedState("repository_set_changed"); } catch (_) {}
          }
          cloudAdapter = null;
        }
      }

      var unifiedStage = hasUnifiedDarkmatterStage();
      var hasDmMount = Boolean((byId("dm-stage-host") || byId("admin-darkmatter-mount")) && (getSuperstructureRuntime() || darkmatterApi));

      // Transition lifecycle state BEFORE revealing workspace so workspace is never visible during resolving_context!
      if (unifiedStage) {
        transitionBootState(
          (incomingOnboardingIntent || incomingCheckoutReturn || (orgProjects.length === 0 && buildAuthorizedDarkmatterRepositories().length === 0))
            ? "enrollment_needed"
            : "ready"
        );
        if (workspace) workspace.hidden = false;
        if (!userSelectedTab) {
          selectTab("darkmatter");
        }
        syncDarkmatterMount("cloud");
      } else if (!userSelectedTab && hasDmMount) {
        transitionBootState("ready");
        if (workspace) workspace.hidden = false;
        selectTab(hasActiveAdminSeat() ? "darkmatter" : "repositories");
      } else {
        transitionBootState("ready");
        if (workspace) workspace.hidden = false;
        if (activeTab === "darkmatter") {
          syncDarkmatterMount("cloud");
        } else {
          selectTab(activeTab);
        }
      }

      renderOverviewSection();
      syncActionStates();
      setStatus("", false);
      persistLastAuthorizedContext();

      var firstRepo = orgProjects[0] ? orgProjects[0].name || orgProjects[0].project_id : null;
      var buildProAddUrl = typeof flow.buildPurchaseHandoffUrl === "function" ? flow.buildPurchaseHandoffUrl : flow.buildSignupHandoffUrl;
      var addUrl = buildProAddUrl({ origin: siteOrigin(), repo: firstRepo, source: "admin" });
      var signupLink = byId("admin-add-capacity-link");
      if (signupLink) signupLink.href = addUrl;
      var ovLink = byId("overview-add-repo-link");
      if (ovLink) ovLink.href = addUrl;
      var qaSignupLink = byId("overview-qa-signup");
      if (qaSignupLink) qaSignupLink.href = addUrl;
      syncUnboundPaidSeatsBanner();

      // DEFER ALL 9 ADMIN PANEL RPCS when unified Darkmatter stage is active and Settings drawer is closed (#614)!
      if (unifiedStage && !settingsDrawerOpen) {
        lifecycle.deferredAdminRpcCount += 9;
        publishLifecycleTelemetry();
        if (isActiveContext(ctx)) {
          await processPendingPostCheckoutActions(ctx);
          if (pendingGovernanceDeepLink) {
            await loadPendingGovernanceDecisions(ctx).catch(function () {});
          }
          if (incomingCheckoutReturn) {
            var ckRet = incomingCheckoutReturn;
            incomingCheckoutReturn = null;
            openOnboardingDrawer(ckRet);
          } else if (incomingOnboardingIntent) {
            var obIntent = incomingOnboardingIntent;
            incomingOnboardingIntent = null;
            openOnboardingDrawer(obIntent);
          } else if (orgProjects.length === 0 && buildAuthorizedDarkmatterRepositories().length === 0 &&
              !(activeOrg && Number(activeOrg.available_repository_slots || 0) > 0)) {
            openOnboardingDrawer({ step: "verify" });
          }
        }
        return;
      }

      if (isSameActiveOrg && preservedAdminPanels && preservedAdminPanels.size === 0 && activeTab === "darkmatter") {
        if (isActiveContext(ctx)) {
          await processPendingPostCheckoutActions(ctx);
        }
        return;
      }

      // Non-unified legacy console-only harness or open Settings drawer: load admin panels.
      loadedAdminPanels.add("billing");
      loadedAdminPanels.add("members");
      loadedAdminPanels.add("invitations");
      loadedAdminPanels.add("contributors");
      loadedAdminPanels.add("delegation");
      loadedAdminPanels.add("templates");
      loadedAdminPanels.add("recovery");
      loadedAdminPanels.add("limits");
      loadedAdminPanels.add("devices");
      await Promise.all([
        loadBillingSection(ctx),
        loadMembers(ctx),
        loadInvitations(ctx),
        loadContributorApprovals(ctx),
        loadAdminDelegation(ctx),
        loadPolicyTemplates(ctx),
        loadRecoverySection(ctx),
        loadResourceLimits(ctx),
        loadDevices(ctx),
        loadSdlcConnectors(ctx),
        loadFleetDeliveryBridge(ctx),
        loadFinOpsIAMBroker(ctx),
        loadWarRoomScorecardsMarketplace(ctx),
        loadPinnacleGovernance(ctx),
        loadControlPlaneDrawer(ctx)
      ]);
      if (isActiveContext(ctx)) {
        renderOverviewSection();
        await processPendingPostCheckoutActions(ctx);
        if (pendingGovernanceDeepLink || orgProjects.length > 0) {
          await loadPendingGovernanceDecisions(ctx).catch(function () {});
        }
      }
    }

    async function refreshActiveOrganization() {
      if (!activeOrg) {
        await loadAuthenticatedAccount(sessionEpoch);
        return;
      }
      requestedOrgLocator = activeOrg.cloud_org_id;
      await loadAuthenticatedAccount(sessionEpoch, { forceOrgVerify: true });
    }

    async function loadAuthenticatedAccount(expectedSessionEpoch, loadOpts) {
      var opts = loadOpts || {};
      var mySessionEpoch = typeof expectedSessionEpoch === "number" ? expectedSessionEpoch : sessionEpoch;
      var reqOpts = {
        sessionEpoch: mySessionEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      };
      if (!opts.readOnlyCheckoutTarget) transitionBootState("resolving_repo_context");
      var bearer = requireToken();
      var fetchedUser;
      if (opts.prefetchedUser && flow.UUID_PATTERN.test(opts.prefetchedUser.id || "") && Array.isArray(opts.prefetchedUser.identities)) {
        fetchedUser = opts.prefetchedUser;
        lifecycle.coalescedRequestCount++;
        publishLifecycleTelemetry();
      } else {
        fetchedUser = await fetchUser(bearer, reqOpts);
      }
      if (mySessionEpoch !== sessionEpoch || !session) return;
      var previousUserId = currentUser ? currentUser.id : null;
      if (previousUserId && fetchedUser && fetchedUser.id && previousUserId !== fetchedUser.id) {
        workspaceScopeEpoch++;
        storeRemove("last_authorized_context");
        storeRemove("onboarding_checkout_target");
        clearProtectedCanvasState("account_switched");
        if (!hasUnifiedDarkmatterStage()) unmountDarkmatter();
        clearWorkspaceUi();
        activeOrg = null;
      }
      currentUser = fetchedUser;
      if (githubAccountId && (githubAccountId !== currentUser.id || githubProviderSubject !== githubSubject(currentUser))) {
        clearProviderToken();
        clearBrowserWorkspace();
      }
      if (!inMemoryProviderToken) restoreProviderToken(currentUser);
      var result = await edgePost("account-register", { operation: "account" }, reqOpts);
      if (mySessionEpoch !== sessionEpoch || !session) return;
      if (result.account_id !== currentUser.id) {
        throw new Error("auth_account_changed");
      }
      accountSnapshot = result;
      syncHostedDarkmatterProfile(currentUser, result);
      adminOrgs = flow.listAdminOrganizations(result.organizations);
      applySharingHistory(result);
      accountSnapshotBootEpoch = mySessionEpoch;
      syncUnboundPaidSeatsBanner();

      var currentProviders = flow.listVerifiedProviders(currentUser);
      var unconfirmedLocal = Array.isArray(result.confirmed_providers)
        ? currentProviders.filter(function (p) { return !result.confirmed_providers.includes(p); })
        : [];
      if (result.status === "provider_link_stepup_required" || result.identity_state === "stepup_required" || unconfirmedLocal.length > 0) {
        var pendingList = (Array.isArray(result.pending_providers) ? result.pending_providers : []).concat(unconfirmedLocal);
        showIdentityPanel("quarantine", pendingList[0] || null);
        return;
      }
      if (result.status === "code_host_link_required" || !flow.hasVerifiedProvider(currentUser, "github")) {
        showIdentityPanel("link_github");
        return;
      }

      if (opts.readOnlyCheckoutTarget) {
        var target = opts.readOnlyCheckoutTarget;
        if (target !== onboardingState.verifiedReturnTarget || !onboardingDrawerOpen ||
            target.actor !== currentUser.id || target.epoch !== sessionEpoch) return;
        var targetOrg = (Array.isArray(result.organizations) ? result.organizations : []).find(function (org) {
          return org && org.cloud_org_id === target.organizationId;
        });
        var details = Array.isArray(result.project_details) ? result.project_details : [];
        var scopedOrder = readCheckoutTarget(target.actor, target.continuation);
        var stillAuthorized = scopedOrder && scopedOrder.continuation === target.continuation &&
          scopedOrder.orderId === target.orderId && scopedOrder.seatRole === "overseer" &&
          scopedOrder.projectId === target.projectId && scopedOrder.organizationId === target.organizationId &&
          targetOrg && result.identity_state === "verified" && details.some(function (repo) {
          return repo && repo.project_id === target.projectId && repo.organization_id === targetOrg.id &&
            repo.seat_role === "overseer" && repo.seat_assigned === true &&
            repo.darkmatter_authorized === true && repo.backend_authorized === false;
        });
        if (!stillAuthorized) {
          onboardingState.verifiedReturnTarget = null;
          setOnboardingStep("polling");
          setOnboardingStatus("Read-only repository access could not be confirmed.", false);
          var retry = byId("dm-onboard-poll-retry-btn");
          if (retry) retry.hidden = false;
          return;
        }
        // This checkout opens the existing read-only workspace only after the
        // fresh account snapshot confirms the same repository and assignment.
        closeOnboardingDrawer();
        activateContributorView(result, target.projectId);
        syncDarkmatterMount();
        if (darkmatterHandle && typeof darkmatterHandle.setRepository === "function") {
          Promise.resolve(darkmatterHandle.setRepository(target.projectId)).catch(function () {});
        }
        removeCheckoutTarget(target.continuation, target.orderId);
        return;
      }

      var savedReturn = requestedTeamOptions ? null : readCheckoutTarget(currentUser.id);
      if (!incomingCheckoutReturn && !incomingOnboardingIntent && !requestedOrgLocator && !onboardingDrawerOpen &&
          savedReturn && savedReturn.seatRole === "overseer" && typeof savedReturn.continuation === "string") {
        // Hosted invoices can return to this tab without checkout query parameters.
        incomingCheckoutReturn = { checkout: "returned", continuation: savedReturn.continuation };
      }

      var invite = requestedTeamOptions ? null : storeGet("invitation", 4096);
      if (invite && flow.UUID_PATTERN.test(invite.id || "") && typeof invite.secret === "string") {
        try {
          var invOp = invite.isAdmin === true ? "accept_admin_invite" : "accept_invite";
          var accepted = await edgePost("account-register", {
            operation: invOp,
            invitation_id: invite.id,
            invitation_secret: invite.secret
          }, reqOpts);
          if (mySessionEpoch !== sessionEpoch || !session) return;
          if (accepted.status === "invitation_accepted" || accepted.status === "admin_invitation_accepted") {
            storeRemove("invitation");
            result = await edgePost("account-register", { operation: "account" }, reqOpts);
            if (mySessionEpoch !== sessionEpoch || !session) return;
            accountSnapshot = result;
            applySharingHistory(result);
            accountSnapshotBootEpoch = mySessionEpoch;
            adminOrgs = flow.listAdminOrganizations(result.organizations);
          }
        } catch (invErr) {
          if ((invErr && invErr.name === "AbortError") || mySessionEpoch !== sessionEpoch || !session) return;
        }
      }

      if (requestedOrgLocator) {
        var resolved = flow.resolveAdminOrganization(result.organizations, requestedOrgLocator);
        if (resolved.status !== "authorized") {
          var isObsolete = resolved.reason === "obsolete_bootstrap_workspace";
          showDeniedPanel(
            isObsolete ? "Obsolete workspace" : "Access restricted",
            isObsolete ? "This bootstrap workspace is no longer active" : "Organization access denied",
            isObsolete
              ? "Legacy personal bootstrap links have been retired. Open one of your verified organizations or connect a repository directly in Darkmatter."
              : "You do not hold an administrator grant for the requested organization.",
            adminOrgs.length ? "Switch to one of your administered organizations below." : "Connect a repository you administer to activate Darkmatter.",
            adminOrgs.length > 0
          );
          setStatus(isObsolete ? "Obsolete bootstrap workspace is unavailable." : "Access denied for requested organization.", true);
          return;
        }
        var savedRequestedCtx = storeGet("last_authorized_context", 2048);
        var requestedPreferredProjectId = (
          savedRequestedCtx &&
          savedRequestedCtx.user_id === currentUser.id &&
          savedRequestedCtx.cloud_org_id === resolved.org.cloud_org_id &&
          typeof savedRequestedCtx.project_id === "string"
        ) ? savedRequestedCtx.project_id : null;
        await activateOrganization(resolved.org, mySessionEpoch, requestedPreferredProjectId
          ? Object.assign({}, opts, { preferredProjectId: requestedPreferredProjectId })
          : opts);
        return;
      }

      if (!adminOrgs.length) {
        var verifiedMemberOrgs = Array.isArray(result.organizations)
          ? result.organizations.filter(function (o) {
              return o && typeof o === "object" && o.id && !(flow.isObsoleteBootstrapOrgId && flow.isObsoleteBootstrapOrgId(o.id)) && o.scm_provider;
            })
          : [];
        var accessibleProjects = Array.isArray(result.projects) ? result.projects : [];
        if (verifiedMemberOrgs.length > 0 && accessibleProjects.length > 0) {
          activateContributorView(result);
          if (incomingCheckoutReturn && savedReturn && savedReturn.seatRole === "overseer" &&
              incomingCheckoutReturn.continuation === savedReturn.continuation) {
            var readOnlyReturn = incomingCheckoutReturn;
            incomingCheckoutReturn = null;
            openOnboardingDrawer(readOnlyReturn);
          }
          return;
        }
        if (browserWorkspaceEnabled() && !incomingCheckoutReturn && !incomingOnboardingIntent) {
          activeOrg = null;
          contributorOnlyMode = true;
          setConsoleRoleVisibility(true);
          var workspace = byId("admin-workspace");
          if (workspace) workspace.hidden = false;
          var deniedPanel = byId("admin-denied-panel");
          if (deniedPanel) deniedPanel.hidden = true;
          renderAccountBar();
          transitionBootState("ready");
          selectTab("darkmatter");
          setStatus("", false);
          return;
        }
        if (hasUnifiedDarkmatterStage() && byId("dm-onboarding-drawer")) {
          renderAccountBar();
          transitionBootState("enrollment_needed");
          syncDarkmatterMount("preview");
          var drawerOpts = incomingCheckoutReturn || incomingOnboardingIntent || { step: "verify" };
          incomingCheckoutReturn = null;
          incomingOnboardingIntent = null;
          openOnboardingDrawer(drawerOpts);
          return;
        }
        showDeniedPanel(
          "No organizations yet",
          "No organizations yet",
          "You are signed in, and no verified organizations are connected yet. Connect a GitHub repository or accept an organization invitation.",
          "",
          false
        );
        return;
      }

      var savedContext = storeGet("last_authorized_context", 2048);
      if (savedContext && savedContext.user_id === currentUser.id && typeof savedContext.cloud_org_id === "string") {
        var resumedOrg = adminOrgs.find(function (o) {
          return o && o.cloud_org_id === savedContext.cloud_org_id;
        });
        if (resumedOrg) {
          await activateOrganization(resumedOrg, mySessionEpoch, Object.assign({}, opts, {
            preferredProjectId: typeof savedContext.project_id === "string" ? savedContext.project_id : null
          }));
          return;
        }
      }

      await activateOrganization(adminOrgs[0], mySessionEpoch, opts);
    }

    function teamSeatExample() {
      var details = doc.createElement("details");
      details.className = "dm-team-example";
      var summary = doc.createElement("summary");
      summary.textContent = "Estimate team seats";
      var note = doc.createElement("p");
      note.textContent = "Each seat covers one person on one shared repository. This estimate assumes the same team on each repository. Contributors can read and write. Observers can read.";
      details.append(summary, note);

      function countField(title, initial, minimum) {
        var label = doc.createElement("label");
        label.textContent = title;
        var input = doc.createElement("input");
        input.type = "number";
        input.inputMode = "numeric";
        input.autocomplete = "off";
        input.className = "ds-input";
        input.min = String(minimum);
        input.step = "1";
        input.value = String(initial);
        input.oninput = calculate;
        label.append(input);
        details.append(label);
        return input;
      }

      var repos = countField("Repositories", 1, 1);
      var contributors = countField("Contributors per repository", 1, 1);
      var observers = countField("Observers per repository", 2, 0);
      var output = doc.createElement("output");
      output.setAttribute("aria-live", "polite");
      var limit = doc.createElement("p");
      limit.textContent = "This estimate creates no order. Review monthly or annual pricing before you pay. Personal work stays free.";
      details.append(output, limit);

      function calculate() {
        var values = [repos, contributors, observers].map(function (field) {
          return /^\d+$/.test(field.value) ? Number(field.value) : NaN;
        });
        var authorSeats = values[0] * values[1];
        var readerSeats = values[0] * values[2];
        var total = authorSeats + readerSeats;
        if (!values.every(Number.isSafeInteger) || !values[0] || !values[1] || !Number.isSafeInteger(total)) {
          output.textContent = "Enter whole numbers within range. Include at least one repository and one Contributor.";
          return;
        }
        output.textContent = total + (total === 1 ? " seat" : " seats") + " total · " +
          authorSeats + (authorSeats === 1 ? " Contributor seat · " : " Contributor seats · ") +
          readerSeats + (readerSeats === 1 ? " read-only seat" : " read-only seats");
      }
      calculate();
      return details;
    }

    async function processIncomingUrlAndSession(expectedSessionEpoch) {
      var mySessionEpoch = typeof expectedSessionEpoch === "number" ? expectedSessionEpoch : sessionEpoch;
      var reqOpts = {
        sessionEpoch: mySessionEpoch,
        signal: sessionAbortController ? sessionAbortController.signal : null
      };
      var currentUrl = new URL(winLocation.href);
      var query = new URLSearchParams(currentUrl.search || "");
      var rawHash = currentUrl.hash || "";
      var fragment = new URLSearchParams(rawHash.startsWith("#") ? rawHash.slice(1) : rawHash);

      var routeCheck = flow.parseAdminRoute(currentUrl.pathname, currentUrl.search);
      routeMode = routeCheck.source === "path" ? "path" : "query";

      var returnCheck = flow.parseSafeAdminReturnParam(query, siteOrigin());
      if (returnCheck.status === "rejected") {
        setStatus("Invalid return URL ignored.", true);
      }

      var code = query.get("code");
      var loginNonce = query.get("login_nonce");
      var codeList = query.getAll("code");
      var nonceList = query.getAll("login_nonce");
      var oauthError = query.get("error") || fragment.get("error");
      var invId = query.get("invitation_id");
      var adminInvId = query.get("admin_invitation_id");
      var invSecret = fragment.get("invitation_secret");
      var govReqParam = query.get("governance_request");
      var govProjParam = query.get("project_id");

      // Parse inline onboarding, purchase-first intent & checkout return parameters.
      var parsedRepoParam = typeof flow.parseRepoSearch === "function" ? flow.parseRepoSearch(query) : { valid: false };
      var parsedSourceParam = typeof flow.parseSourceParam === "function" ? flow.parseSourceParam(query) : { valid: false };
      var parsedSeatParam = typeof flow.parseSeatParam === "function" ? flow.parseSeatParam(query) : { valid: false };
      var parsedBillingParam = typeof flow.parseBillingParam === "function" ? flow.parseBillingParam(query) : { valid: false };
      var parsedContParam = typeof flow.parseContinuationParam === "function" ? flow.parseContinuationParam(query) : { valid: false };
      var parsedPurchase = typeof flow.parsePurchaseIntent === "function" ? flow.parsePurchaseIntent(query) : null;
      var checkoutParam = query.get("checkout");
      var intentParam = query.get("intent");
      var contractParam = String(query.get("purchase_contract") || "").trim().toLowerCase();
      var hasExplicitPurchaseContract = contractParam === "darkmatter_pro" || contractParam === "v1";

      if (checkoutParam === "returned" && parsedContParam.valid) {
        incomingCheckoutReturn = { checkout: "returned", continuation: parsedContParam.continuation };
      } else if (checkoutParam === "returned" || checkoutParam === "success" || checkoutParam === "paid") {
        incomingCheckoutReturn = { checkout: checkoutParam, continuation: parsedContParam.valid ? parsedContParam.continuation : null };
      } else if (checkoutParam === "canceled") {
        incomingCheckoutReturn = { checkout: "canceled", continuation: parsedContParam.continuation };
      } else if (intentParam === "onboard" || hasExplicitPurchaseContract || parsedRepoParam.valid || parsedSourceParam.source === "cli") {
        var rawOverseerParam = query.get("overseer_seats") || query.get("observers") || "";
        var parsedOverseerSeats = /^[0-9]{1,4}$/.test(rawOverseerParam.trim())
          ? Math.min(1000, Math.max(0, Number(rawOverseerParam.trim())))
          : 0;
        var resolvedReposCount = parsedPurchase && parsedPurchase.repos ? parsedPurchase.repos : null;
        var resolvedSeatsCount = (parsedPurchase && parsedPurchase.seats) || (parsedSeatParam.valid ? parsedSeatParam.seats : 1);
        var resolvedBilling = (parsedPurchase && parsedPurchase.billing) || (parsedBillingParam.valid ? parsedBillingParam.billing : "month");
        var resolvedRepoSlug = (parsedPurchase && parsedPurchase.repo) || (parsedRepoParam.valid ? parsedRepoParam.slug : "");
        var resolvedSource = (parsedPurchase && parsedPurchase.source) || (parsedSourceParam.valid ? parsedSourceParam.source : null);
        var storedPurchase = readPendingPurchaseIntentStorage();
        var isPurchaseFirst = Boolean(
          (intentParam === "onboard" || hasExplicitPurchaseContract) &&
          resolvedSource !== "cli" &&
          !(resolvedRepoSlug && !hasExplicitPurchaseContract && !resolvedReposCount && resolvedSource === "cli")
        );
        var mergedPlan = isPurchaseFirst
          ? normalizePurchasePlanFromIntent({
              repos: resolvedReposCount || (storedPurchase && storedPurchase.repos) || 1,
              seats: resolvedSeatsCount,
              overseerSeats: parsedOverseerSeats,
              billing: resolvedBilling,
              repo: resolvedRepoSlug,
              source: resolvedSource || "pricing",
              purchaseContract: hasExplicitPurchaseContract ? contractParam : "darkmatter_pro",
              allocations: storedPurchase && Array.isArray(storedPurchase.allocations) ? storedPurchase.allocations : null
            })
          : null;
        incomingOnboardingIntent = {
          step: isPurchaseFirst ? "purchase" : "verify",
          isPurchaseFirst: isPurchaseFirst,
          purchaseContract: hasExplicitPurchaseContract ? contractParam : (isPurchaseFirst ? "darkmatter_pro" : null),
          repo: resolvedRepoSlug,
          repos: mergedPlan ? mergedPlan.repos : (resolvedReposCount || 1),
          source: resolvedSource,
          seats: mergedPlan ? mergedPlan.seats : resolvedSeatsCount,
          overseerSeats: mergedPlan ? mergedPlan.overseerSeats : parsedOverseerSeats,
          billing: mergedPlan ? mergedPlan.billing : resolvedBilling,
          allocations: mergedPlan ? mergedPlan.allocations : null
        };
        if (mergedPlan) {
          onboardingState.purchasePlan = mergedPlan;
        }
      }

      if (govReqParam && govProjParam && flow.UUID_PATTERN.test(govReqParam) && govProjParam.length <= 1024) {
        pendingGovernanceDeepLink = { requestId: govReqParam, projectId: govProjParam };
        storeSet("pending_governance_request", {
          requestId: govReqParam,
          projectId: govProjParam,
          savedAt: nowSec()
        });
      } else if (!requestedTeamOptions) {
        var savedGovReq = storeGet("pending_governance_request", 2048);
        if (savedGovReq && flow.UUID_PATTERN.test(savedGovReq.requestId || "") &&
            typeof savedGovReq.projectId === "string" && savedGovReq.projectId.length > 0 && savedGovReq.projectId.length <= 1024 &&
            Number.isSafeInteger(savedGovReq.savedAt) && (nowSec() - savedGovReq.savedAt) < 1800) {
          pendingGovernanceDeepLink = { requestId: savedGovReq.requestId, projectId: savedGovReq.projectId };
        }
      }
      var hostileFragment = flow.hasHostileFragmentTokens(rawHash);

      var rawRequestedOrg = query.get("org") || "";
      if (!rawRequestedOrg && currentUrl.pathname.indexOf("/darkmatter/") === 0) {
        rawRequestedOrg = currentUrl.pathname.slice("/darkmatter/".length).split("/")[0] || "";
        try { rawRequestedOrg = decodeURIComponent(rawRequestedOrg); } catch (_) {}
      } else if (!rawRequestedOrg && currentUrl.pathname.indexOf("/cloud/admin/") === 0) {
        rawRequestedOrg = currentUrl.pathname.slice("/cloud/admin/".length).split("/")[0] || "";
        try { rawRequestedOrg = decodeURIComponent(rawRequestedOrg); } catch (_) {}
      } else if (!rawRequestedOrg && currentUrl.pathname.indexOf("/admin/") === 0) {
        rawRequestedOrg = currentUrl.pathname.slice("/admin/".length).split("/")[0] || "";
        try { rawRequestedOrg = decodeURIComponent(rawRequestedOrg); } catch (_) {}
      }
      var requestedObsoleteBootstrap = typeof flow.isObsoleteBootstrapOrgId === "function" &&
        flow.isObsoleteBootstrapOrgId(rawRequestedOrg);

      var pendingFlowBeforeScrub = storeGet("flow", 8192);
      if (routeCheck.status === "valid") {
        requestedOrgLocator = routeCheck.org;
        setBanner(null);
      } else if (routeCheck.status === "invalid") {
        requestedOrgLocator = null;
        setBanner(
          "invalid",
          requestedObsoleteBootstrap ? "Obsolete bootstrap workspace" : "Invalid organization link",
          adminOrgs.length ? "Select one of your verified organizations below." : "Connect a verified repository in Darkmatter."
        );
      } else if ((query.has("code") || query.has("error")) && pendingFlowBeforeScrub &&
                 typeof pendingFlowBeforeScrub.requested_org === "string" &&
                 flow.parseOrgSlug(pendingFlowBeforeScrub.requested_org)) {
        requestedOrgLocator = pendingFlowBeforeScrub.requested_org;
        if (pendingFlowBeforeScrub.route_mode === "path") routeMode = "path";
      } else {
        requestedOrgLocator = null;
        setBanner(null);
      }

      if (!requestedTeamOptions && !incomingOnboardingIntent && pendingFlowBeforeScrub && pendingFlowBeforeScrub.onboarding_intent) {
        incomingOnboardingIntent = pendingFlowBeforeScrub.onboarding_intent;
      }

      var previewDeepLink = resolvePreviewDeepLinkFromUrl(currentUrl);
      activePreviewEstate = previewDeepLink.estateId;
      activePreviewRepoId = previewDeepLink.repoId;
      updatePreviewEstateChrome();

      // Anonymous previews must not probe the hosted control plane. Only an existing
      // session (or refreshable session returning from Checkout), OAuth return or explicit team setup needs a profile at this point.
      var hasCallback = pendingFlowBeforeScrub && (query.has("code") || query.has("error") || fragment.has("error"));
      var rawStoredBeforeAuth = storeGet("session");
      var canResume = flow.validateSessionRecord(rawStoredBeforeAuth, null, nowSec());
      var canRefreshStored = Boolean(
        !canResume &&
        rawStoredBeforeAuth &&
        typeof rawStoredBeforeAuth === "object" &&
        typeof rawStoredBeforeAuth.refresh_token === "string" &&
        rawStoredBeforeAuth.refresh_token.length > 0 &&
        rawStoredBeforeAuth.refresh_token.length <= 4096 &&
        !/\s/.test(rawStoredBeforeAuth.refresh_token)
      );
      var hasSensitiveQuery = Boolean(
        query.has("code") || query.has("state") || query.has("login_nonce") ||
        query.has("error") || query.has("error_description") ||
        query.has("checkout") || query.has("continuation") || query.has("session_id") ||
        query.has("invitation_id") || query.has("admin_invitation_id") ||
        query.has("seats") || query.has("billing") || query.has("source") ||
        query.has("governance_request") || query.has("decision_id") || query.has("request_id") ||
        query.has("org") || query.has("organization_id") ||
        (query.has("repo") && !previewDeepLink.repoId)
      );
      var preservePublicPreviewUrl = Boolean(
        hasUnifiedDarkmatterStage() &&
        !canResume &&
        !canRefreshStored &&
        !hasCallback &&
        !hostileFragment &&
        !requestedTeamOptions &&
        !hasSensitiveQuery &&
        routeCheck.status !== "invalid" &&
        currentUrl.pathname.indexOf("/darkmatter") === 0 &&
        (previewDeepLink.hasExplicitEstate || previewDeepLink.repoId)
      );

      // Normalize /admin/ or /cloud/admin/ URLs IN-PLACE to /darkmatter/ via history.replaceState (zero full-page reload!).
      var needsUrlNormalization = Boolean(
        (currentUrl.search && !preservePublicPreviewUrl) ||
        currentUrl.hash ||
        routeCheck.status === "invalid" ||
        (hasUnifiedDarkmatterStage() && (currentUrl.pathname.indexOf("/admin") === 0 || currentUrl.pathname.indexOf("/cloud/admin") === 0))
      );
      if (needsUrlNormalization && winHistory && typeof winHistory.replaceState === "function") {
        var cleanOrg = routeCheck.status === "valid" ? routeCheck.org : null;
        var cleanPath = preservePublicPreviewUrl
          ? buildPreviewUrlPath(activePreviewEstate, activePreviewRepoId)
          : (hasUnifiedDarkmatterStage()
              ? (typeof flow.buildCanonicalDarkmatterPath === "function"
                  ? flow.buildCanonicalDarkmatterPath(cleanOrg)
                  : (cleanOrg ? "/darkmatter/?org=" + encodeURIComponent(cleanOrg) : "/darkmatter/"))
              : flow.buildAdminBrowserPath(currentUrl.pathname, cleanOrg));
        winHistory.replaceState(null, "", cleanPath);
      }

      if (!hostileFragment && (canResume || canRefreshStored || hasCallback) && !await ensureAuthProfile(mySessionEpoch)) return;
      syncPrepaid24mSelectors();

      if (invId && invSecret && flow.UUID_PATTERN.test(invId) && flow.PKCE_HASH_PATTERN.test(invSecret)) {
        storeSet("invitation", { id: invId, secret: invSecret, isAdmin: false });
      } else if (adminInvId && invSecret && flow.UUID_PATTERN.test(adminInvId) && flow.PKCE_HASH_PATTERN.test(invSecret)) {
        storeSet("invitation", { id: adminInvId, secret: invSecret, isAdmin: true });
      }

      if (sharingSessionInvalidated) {
        sharingSessionInvalidated = false;
        storeRemove("flow");
        storeRemove("session");
        storeRemove("last_authorized_context");
      }
      var storedSession = storeGet("session");
      if (profile && storedSession && !flow.validateSessionRecord(storedSession, profile.projectOrigin, nowSec()) &&
          typeof storedSession.refresh_token === "string" && storedSession.refresh_token) {
        var refreshedOnBoot = await tryRefreshSessionRecord(storedSession, mySessionEpoch);
        if (mySessionEpoch !== sessionEpoch) return;
        if (refreshedOnBoot) storedSession = refreshedOnBoot;
      }
      session = profile && flow.validateSessionRecord(storedSession, profile.projectOrigin, nowSec()) ? storedSession : null;
      if (!session && storedSession) storeRemove("session");


      if (hostileFragment) {
        session = null;
        storeRemove("session");
        clearProviderToken();
        transitionBootState("unauthenticated_preview");
        syncAuthGateUi();
        setStatus("Please sign in using the GitHub button below.", true);
        return;
      }

      if (routeCheck.status === "invalid" && !query.has("code")) {
        if (session) {
          var invalidRouteUser = await fetchUser(requireToken(), reqOpts);
          if (mySessionEpoch !== sessionEpoch || !session) return;
          currentUser = invalidRouteUser;
          var acct = await edgePost("account-register", { operation: "account" }, reqOpts);
          if (mySessionEpoch !== sessionEpoch || !session) return;
          accountSnapshot = acct;
          applySharingHistory(acct);
          adminOrgs = flow.listAdminOrganizations(acct.organizations);
          showDeniedPanel(
            requestedObsoleteBootstrap ? "Obsolete workspace" : "Invalid organization link",
            requestedObsoleteBootstrap ? "This bootstrap workspace is no longer active" : "Organization could not be found",
            requestedObsoleteBootstrap
              ? "Legacy personal bootstrap links have been retired. Open one of your verified organizations or connect a repository in Darkmatter."
              : "The requested organization link is malformed.",
            adminOrgs.length ? "Choose one of your administered organizations below." : "Connect a verified repository in Darkmatter.",
            adminOrgs.length > 0
          );
        } else {
          transitionBootState("unauthenticated_preview");
          syncAuthGateUi();
        }
        setStatus(requestedObsoleteBootstrap ? "Obsolete bootstrap workspace is unavailable." : "Invalid organization link.", true);
        return;
      }

      var prefetchedUser = null;
      if (query.has("code") || query.has("error") || fragment.has("error")) {
        var pendingFlow = storeGet("flow", 8192);
        var validFlow = profile && pendingFlow &&
          pendingFlow.version === 1 &&
          (pendingFlow.contract_version === undefined || pendingFlow.contract_version === flow.CONTRACT_VERSION) &&
          pendingFlow.project === profile.projectOrigin &&
          pendingFlow.phase === "pending" &&
          Number.isSafeInteger(pendingFlow.expires) &&
          pendingFlow.expires > nowSec() &&
          flow.PKCE_HASH_PATTERN.test(pendingFlow.verifier || "") &&
          flow.PKCE_HASH_PATTERN.test(pendingFlow.nonce || "") &&
          nonceList.length === 1 &&
          pendingFlow.nonce === loginNonce;

        if (validFlow && pendingFlow.kind === "link") {
          var linkBinding = session ? await flow.sha256Base64Url(session.access_token) : null;
          if (mySessionEpoch !== sessionEpoch) return;
          if (!session || !flow.UUID_PATTERN.test(pendingFlow.account_id || "") || pendingFlow.session_binding !== linkBinding) {
            validFlow = false;
          }
        }

        if (!validFlow) {
          storeRemove("flow");
          transitionBootState("unauthenticated_preview");
          syncAuthGateUi();
          setStatus("Your sign-in session expired. Please sign in with GitHub again.", true);
          return;
        }

        if (oauthError) {
          storeRemove("flow");
          if (session) {
            setStatus("Sign-in canceled.", false);
            await loadAuthenticatedAccount(mySessionEpoch);
          } else {
            transitionBootState("unauthenticated_preview");
            syncAuthGateUi();
            setStatus("Sign-in canceled.", false);
          }
          return;
        }

        if (codeList.length !== 1 || typeof code !== "string" || !code || code.length > 2048) {
          storeRemove("flow");
          transitionBootState("unauthenticated_preview");
          syncAuthGateUi();
          setStatus("Invalid sign-in response. Please try again.", true);
          return;
        }

        pendingFlow.phase = "exchanging";
        storeSet("flow", pendingFlow);
        var exchanged = await apiRequest(
          profile.projectOrigin + "/auth/v1/token?grant_type=pkce",
          { auth_code: code, code_verifier: pendingFlow.verifier },
          undefined,
          "POST",
          reqOpts
        );
        if (mySessionEpoch !== sessionEpoch) return;
        if (typeof exchanged.access_token !== "string" || !exchanged.access_token ||
            exchanged.access_token.length > 16384 || /\s/.test(exchanged.access_token) ||
            !Number.isSafeInteger(exchanged.expires_in) || exchanged.expires_in <= 15) {
          storeRemove("flow");
          throw new Error("invalid_response");
        }
        var confirmed = await fetchUser(exchanged.access_token, reqOpts);
        if (mySessionEpoch !== sessionEpoch) return;
        if ((pendingFlow.kind === "link" && confirmed.id !== pendingFlow.account_id) ||
            (pendingFlow.verification_account_id && (confirmed.id !== pendingFlow.verification_account_id || !pendingFlow.verification_github_subject ||
              githubSubject(confirmed) !== pendingFlow.verification_github_subject))) {
          storeRemove("flow");
          throw new Error("auth_account_changed");
        }
        if (pendingFlow.kind === "link" && Array.isArray(pendingFlow.before_providers)) {
          var afterProviders = flow.listVerifiedProviders(confirmed);
          if (afterProviders.some(function (p) {
            return p !== pendingFlow.provider && !pendingFlow.before_providers.includes(p);
          })) {
            storeRemove("flow");
            throw new Error("unexpected_provider_attach");
          }
        }
        requestedTeamOptions = pendingFlow.kind === "sign_in" &&
          pendingFlow.feature === "team-sharing" && !pendingFlow.verification_account_id &&
          currentUrl.pathname === "/darkmatter/" && !rawHash && Array.from(query.keys()).length === 2;
        if (requestedTeamOptions) {
          incomingOnboardingIntent = null;
          pendingGovernanceDeepLink = null;
        }
        session = {
          access_token: exchanged.access_token,
          expires_at: nowSec() + exchanged.expires_in,
          origin: profile.projectOrigin,
          contract_version: flow.CONTRACT_VERSION
        };
        if (typeof exchanged.refresh_token === "string" && exchanged.refresh_token &&
            exchanged.refresh_token.length <= 4096 && !/\s/.test(exchanged.refresh_token)) {
          session.refresh_token = exchanged.refresh_token;
        }
        storeSet("session", session);
        storeRemove("flow");
        verificationReturnAccount = pendingFlow.verification_account_id || null;
        prefetchedUser = confirmed;
        clearProviderToken();
        pendingProfileSyncProviderToken = pendingFlow.provider === "github" &&
          typeof exchanged.provider_token === "string" && exchanged.provider_token
          ? exchanged.provider_token
          : null;
        profileSyncAfterSignIn = pendingFlow.provider === "github";
        if (pendingFlow.provider === "github" && pendingFlow.requested_repo_scope === true &&
            (pendingFlow.verification_account_id || pendingFlow.kind === "link") &&
            typeof exchanged.provider_token === "string" && exchanged.provider_token) {
          setProviderToken(exchanged.provider_token, session.expires_at, confirmed);
        }
        var preparation = pendingFlow.governance_preparation;
        if (pendingFlow.verification_account_id && preparation && pendingGovernanceDeepLink &&
            preparation.projectId === pendingGovernanceDeepLink.projectId &&
            preparation.requestId === pendingGovernanceDeepLink.requestId &&
            flow.UUID_PATTERN.test(preparation.operationId || "")) {
          try {
            await reconcileGovernanceDiscovery(preparation, reqOpts);
            governanceConsentRenewal = null;
          } catch (err) {
            if (repositoryConsentIsStale(err)) {
              clearProviderToken();
              governanceConsentRenewal = {
                requestId: preparation.requestId,
                projectId: preparation.projectId,
                preparation: preparation
              };
              setStatus("Authorize GitHub repository access to continue.", false);
            } else if (err && (err.status === 429 || err.status >= 500 || err.message === "service_unavailable")) {
              setStatus("Repository verification is temporarily unavailable. Try again shortly.", true);
            } else {
              var needsStepUp = Boolean(err && err.message === "mfa_step_up_required");
              if (!needsStepUp) setStatus("Repository authority could not be verified for this request.", true);
            }
          }
          if (mySessionEpoch !== sessionEpoch) return;
        }
        if (pendingFlow.kind === "link" && pendingFlow.link_intent_id && pendingFlow.stepup_secret) {
          await edgePost("account-register", {
            operation: "confirm_provider_link",
            link_intent_id: pendingFlow.link_intent_id,
            stepup_secret: pendingFlow.stepup_secret
          }, reqOpts);
          if (mySessionEpoch !== sessionEpoch) return;
        }
        // ZERO full-page reload on PKCE completion (#614): continue directly in-place and ensure canonical /darkmatter/ URL!
        if (winHistory && typeof winHistory.replaceState === "function") {
          var postAuthCanonical = typeof flow.buildCanonicalDarkmatterPath === "function"
            ? flow.buildCanonicalDarkmatterPath(requestedOrgLocator)
            : (requestedOrgLocator ? "/darkmatter/?org=" + encodeURIComponent(requestedOrgLocator) : "/darkmatter/");
          winHistory.replaceState(null, "", postAuthCanonical);
        }
      }

      if (mySessionEpoch !== sessionEpoch) return;
      if (!session) {
        transitionBootState("unauthenticated_preview");
        syncAuthGateUi();
        var signInTrigger = requestedTeamOptions && doc.querySelector && doc.querySelector(".dm-preview-access-trigger");
        if (signInTrigger) signInTrigger.focus();
        return;
      }
      syncAuthGateUi();
      var gateEl = byId("admin-auth-gate");
      if (gateEl) gateEl.hidden = true;
      var resolvedPreActor = prefetchedUser && prefetchedUser.id ? prefetchedUser.id : null;
      var savedConsentDraft = requestedTeamOptions ? null : storeGet("pending_repo_consent_draft", 16384);
      var savedPendingOnboarding = requestedTeamOptions ? null : storeGet("pending_onboarding", 4096);
      if (resolvedPreActor) {
        if (savedConsentDraft && savedConsentDraft.actor && savedConsentDraft.actor !== resolvedPreActor) {
          clearPendingRepoConsentDrafts();
          savedConsentDraft = null;
          savedPendingOnboarding = null;
        } else if (savedPendingOnboarding && savedPendingOnboarding.actor && savedPendingOnboarding.actor !== resolvedPreActor) {
          clearPendingRepoConsentDrafts();
          savedConsentDraft = null;
          savedPendingOnboarding = null;
        }
      }
      var restoreConsentDraftAfterAccountLoad = null;
      if (savedConsentDraft && savedConsentDraft.intentKind === "onboarding" &&
          Number.isSafeInteger(savedConsentDraft.savedAt) && (nowSec() - savedConsentDraft.savedAt) < 1800) {
        restoreConsentDraftAfterAccountLoad = savedConsentDraft;
        // Only pre-populate incomingOnboardingIntent BEFORE loadAuthenticatedAccount when actor is ALREADY verified!
        if (!incomingOnboardingIntent && resolvedPreActor && savedConsentDraft.actor === resolvedPreActor) {
          incomingOnboardingIntent = {
            step: "verify",
            repo: savedConsentDraft.rawSlugs || "",
            seats: (savedConsentDraft.repos && savedConsentDraft.repos[0] && savedConsentDraft.repos[0].capacity) || 1,
            overseerSeats: (savedConsentDraft.repos && savedConsentDraft.repos[0] && savedConsentDraft.repos[0].overseer_capacity) || 0,
            billing: savedConsentDraft.cadence || "month",
            source: savedConsentDraft.source || null,
            fromConsentDraft: true,
            draftActor: savedConsentDraft.actor
          };
        }
      } else if (savedPendingOnboarding && Number.isSafeInteger(savedPendingOnboarding.savedAt) && (nowSec() - savedPendingOnboarding.savedAt) < 1800) {
        if (!savedPendingOnboarding.actor || (resolvedPreActor && savedPendingOnboarding.actor === resolvedPreActor)) {
          storeRemove("pending_onboarding");
          if (!incomingOnboardingIntent) {
            incomingOnboardingIntent = {
              step: "verify",
              repo: savedPendingOnboarding.rawSlugs || "",
              seats: savedPendingOnboarding.seats || 1,
              overseerSeats: savedPendingOnboarding.overseerSeats || 0,
              billing: savedPendingOnboarding.billing || "month",
              source: savedPendingOnboarding.source || null,
              draftActor: savedPendingOnboarding.actor || null
            };
          }
        }
      }
      await loadAuthenticatedAccount(mySessionEpoch, { prefetchedUser: prefetchedUser });
      if (mySessionEpoch !== sessionEpoch) return;
      var authenticatedActorId = currentUser && currentUser.id;
      var pendingGuidedConnect = storeGet("pending_guided_repo_connect", 2048);
      if (pendingGuidedConnect && authenticatedActorId) {
        if (pendingGuidedConnect.actor && pendingGuidedConnect.actor !== authenticatedActorId) {
          storeRemove("pending_guided_repo_connect");
        } else if (inMemoryProviderToken && Number.isSafeInteger(pendingGuidedConnect.savedAt) &&
            (nowSec() - pendingGuidedConnect.savedAt) < 1800 && pendingGuidedConnect.repo) {
          storeRemove("pending_guided_repo_connect");
          openOnboardingDrawer({
            step: "ready",
            guidedMeta: {
              organizationId: pendingGuidedConnect.organizationId || (activeOrg ? activeOrg.id : null),
              availableRepositorySlots: 1,
              nextStep: "enroll_repository",
              targetRepo: pendingGuidedConnect.repo,
              summaryText: "Connecting " + pendingGuidedConnect.repo + " to your paid workspace…"
            }
          });
          var guidedIn = byId("dm-onboard-guided-repo-input");
          if (guidedIn) guidedIn.value = pendingGuidedConnect.repo;
          await connectGuidedRepository();
        }
      }
      if (restoreConsentDraftAfterAccountLoad && authenticatedActorId) {
        if (restoreConsentDraftAfterAccountLoad.actor && restoreConsentDraftAfterAccountLoad.actor !== authenticatedActorId) {
          clearPendingRepoConsentDrafts();
          var staleInput = byId("dm-onboard-repo-input");
          if (staleInput) staleInput.value = "";
          if (onboardingDrawerOpen) closeOnboardingDrawer();
        } else if (inMemoryProviderToken && restoreConsentDraftAfterAccountLoad.intentKind === "onboarding") {
          storeRemove("pending_onboarding");
          if (!onboardingDrawerOpen) {
            openOnboardingDrawer({
              step: "verify",
              repo: restoreConsentDraftAfterAccountLoad.rawSlugs || "",
              billing: restoreConsentDraftAfterAccountLoad.cadence || "month",
              source: restoreConsentDraftAfterAccountLoad.source || null
            });
          } else {
            var obIn = byId("dm-onboard-repo-input");
            if (obIn && restoreConsentDraftAfterAccountLoad.rawSlugs) obIn.value = restoreConsentDraftAfterAccountLoad.rawSlugs;
          }
          var obCadEl = byId("dm-onboard-cadence");
          if (obCadEl && (restoreConsentDraftAfterAccountLoad.cadence === "month" || restoreConsentDraftAfterAccountLoad.cadence === "year" || restoreConsentDraftAfterAccountLoad.cadence === "24_month")) {
            obCadEl.value = restoreConsentDraftAfterAccountLoad.cadence;
          }
          await loadAccessibleGitHubRepos();
          if (mySessionEpoch === sessionEpoch && onboardingDrawerOpen) {
            await verifyOnboardingRepos();
          }
        }
      } else if (authenticatedActorId && !requestedTeamOptions) {
        var leftoverDraft = storeGet("pending_repo_consent_draft", 16384);
        if (leftoverDraft && leftoverDraft.actor && leftoverDraft.actor !== authenticatedActorId) {
          clearPendingRepoConsentDrafts();
        }
        var leftoverPending = storeGet("pending_onboarding", 4096);
        if (leftoverPending) {
          if (leftoverPending.actor && leftoverPending.actor !== authenticatedActorId) {
            clearPendingRepoConsentDrafts();
          } else if (inMemoryProviderToken && (!leftoverPending.actor || leftoverPending.actor === authenticatedActorId)) {
            storeRemove("pending_onboarding");
            openOnboardingDrawer({
              step: "verify",
              repo: leftoverPending.rawSlugs || "",
              seats: leftoverPending.seats || 1,
              overseerSeats: leftoverPending.overseerSeats || 0,
              billing: leftoverPending.billing || "month",
              source: leftoverPending.source || null
            });
          }
        }
      }
      renderSupportReceiptPanels({ stage: "account_settings" });
      if (requestedTeamOptions && mySessionEpoch === sessionEpoch) {
        requestedTeamOptions = false;
        if (!incomingCheckoutReturn && accountSnapshotBootEpoch === mySessionEpoch &&
            accountSnapshot && accountSnapshot.identity_state === "verified" &&
            flow.hasVerifiedProvider(currentUser, "github")) {
          if (lifecycle.bootState === "ready" && !onboardingDrawerOpen && hasUnifiedDarkmatterStage()) {
            openOnboardingDrawer({ step: "verify" });
          }
          if (onboardingDrawerOpen && onboardingState.step === "verify") {
            var repoInput = byId("dm-onboard-repo-input");
            if (repoInput) repoInput.focus();
          }
        }
      }
    }

    function bindEvents() {
      unbindEvents();
      var stageHost = byId("dm-stage-host");
      if (stageHost && typeof stageHost.addEventListener === "function") {
        addManagedListener(stageHost, "click", function (event) {
          if (!event || !event.target || !event.target.closest || !event.target.closest("#btn-brand")) return;
          event.stopPropagation();
          var estate = byId("btn-estate");
          if (estate) estate.click();
        }, true);
      }

      var accessPanel = byId("dm-preview-access-popover");
      var filmDock = byId("dm-preview-film-dock");
      var filmPlayer = byId("dm-preview-film-popover");
      var filmFrame = byId("dm-preview-film-frame");
      var demoDock = byId("dm-preview-demo-dock");
      var demoPopover = byId("dm-preview-demo-popover");
      var orientationBar = byId("dm-preview-orientation-bar");
      var orientationDismissBtn = byId("dm-preview-orientation-dismiss");
      var investigationTrigger = byId("dm-preview-investigation-trigger");
      var investigationPopover = byId("dm-preview-investigation-popover");
      var investigationStatus = byId("dm-preview-investigation-status");
      var investigationReturnBtn = byId("dm-preview-investigation-return-btn");
      var investigationOwnBtn = byId("dm-preview-investigation-own-btn");
      var demoInvestigateBtn = byId("dm-preview-demo-investigate-btn");
      var demoSwitchEstateBtn = byId("dm-preview-demo-switch-estate-btn");
      var estateDecapodTab = byId("dm-preview-estate-decapodlabs");
      var estatePublicTab = byId("dm-preview-estate-public");
      var estateSwitcherEl = byId("dm-preview-estate-switcher");
      var accessReturnDemoBtn = byId("dm-preview-access-return-demo-btn");
      var investigationEvidenceLoaded = false;

      function focusElementSafely(el) {
        if (el && typeof el.focus === "function") {
          try { el.focus(); } catch (_) {}
        }
      }

      function verifyInvestigationEvidenceOnce() {
        if (investigationEvidenceLoaded || !investigationStatus || typeof fetchFn !== "function") return Promise.resolve();
        investigationEvidenceLoaded = true;
        investigationStatus.textContent = "Verifying published evidence record...";
        return fetchFn("/assets/decapod-two-agents-studio-v2-evidence.json", {
          method: "GET",
          credentials: "omit",
          cache: "no-store"
        }).then(function (res) {
          if (!res || !res.ok) throw new Error("http_" + (res ? res.status : "error"));
          return res.json();
        }).then(function (data) {
          var check = validateInvestigationEvidenceRecord(data);
          if (check.valid) {
            investigationStatus.textContent = "Verified against published evidence JSON (decapod.two-agents-film.evidence.v1).";
          } else if (!check.schemaMatch) {
            investigationStatus.textContent = "Published evidence JSON schema differed from expected record; showing static summary only.";
          } else if (check.missing.length && !check.mismatches.length) {
            investigationStatus.textContent = "Published evidence JSON is incomplete (missing: " + check.missing.slice(0, 3).join(", ") + "); showing static summary only.";
          } else {
            var issues = check.mismatches.concat(check.missing).slice(0, 3).join(", ");
            investigationStatus.textContent = "Published evidence JSON claims did not match summary (" + issues + "); showing static summary only.";
          }
        }).catch(function () {
          investigationEvidenceLoaded = false;
          investigationStatus.textContent = "Published evidence JSON unavailable offline; showing static summary only.";
        });
      }

      function onInvestigationOpened() {
        clearAllHoverTimers();
        resetPreviewHoverState();
        hidePopoverIfOpen(filmPlayer);
        hidePopoverIfOpen(demoPopover);
        hidePopoverIfOpen(accessPanel);
        verifyInvestigationEvidenceOnce();
      }

      function onAccessPanelOpened() {
        clearAllHoverTimers();
        resetPreviewHoverState();
        hidePopoverIfOpen(filmPlayer);
        hidePopoverIfOpen(demoPopover);
        hidePopoverIfOpen(investigationPopover);
      }

      function onAccessPanelClosed() {
        var localPop = byId("dm-local-install-popover");
        var localTrig = byId("dm-local-install-trigger");
        if (localPop) localPop.hidden = true;
        if (localTrig && typeof localTrig.setAttribute === "function") {
          localTrig.setAttribute("aria-expanded", "false");
        }
      }

      function openAccessPanelDirectlyWithFocus() {
        onAccessPanelOpened();
        openPreviewPopover(accessPanel, onAccessPanelOpened);
        var ghBtnFocus = byId("admin-auth-github");
        if (ghBtnFocus && !ghBtnFocus.hidden && !ghBtnFocus.disabled) {
          focusElementSafely(ghBtnFocus);
        } else {
          focusElementSafely(accessPanel);
        }
      }

      function bindFallbackPopoverTriggers() {
        var triggerMap = [
          [investigationTrigger, investigationPopover, onInvestigationOpened],
          [byId("dm-preview-demo-trigger"), demoPopover, null],
          [doc && doc.querySelector ? doc.querySelector(".dm-preview-film-trigger") : null, filmPlayer, null],
          [doc && doc.querySelector ? doc.querySelector(".dm-preview-access-trigger") : null, accessPanel, onAccessPanelOpened]
        ];
        for (var ti = 0; ti < triggerMap.length; ti++) {
          (function (trig, target, onOpen) {
            if (!trig || !target || typeof trig.addEventListener !== "function") return;
            addManagedListener(trig, "click", function () {
              if (typeof target.showPopover === "function") return;
              if (isPopoverOpen(target)) {
                closePreviewPopover(target, target === accessPanel ? onAccessPanelClosed : null);
              } else {
                openPreviewPopover(target, onOpen);
              }
            });
          })(triggerMap[ti][0], triggerMap[ti][1], triggerMap[ti][2]);
        }
        var closePanels = [
          [investigationPopover, null],
          [demoPopover, null],
          [filmPlayer, null],
          [accessPanel, onAccessPanelClosed]
        ];
        for (var ci = 0; ci < closePanels.length; ci++) {
          (function (panel, onClose) {
            if (!panel || typeof panel.querySelectorAll !== "function") return;
            var hideBtns = panel.querySelectorAll('[popovertargetaction="hide"]');
            for (var hi = 0; hi < hideBtns.length; hi++) {
              addManagedListener(hideBtns[hi], "click", function () {
                if (typeof panel.hidePopover === "function" && panel.getAttribute && panel.getAttribute("data-fallback-open") !== "true") return;
                closePreviewPopover(panel, onClose);
              });
            }
          })(closePanels[ci][0], closePanels[ci][1]);
        }
      }
      bindFallbackPopoverTriggers();

      if (estateDecapodTab) {
        estateDecapodTab.onclick = function () {
          selectPreviewEstate("decapodlabs", { repoId: "" });
        };
      }
      if (estatePublicTab) {
        estatePublicTab.onclick = function () {
          selectPreviewEstate("public", { repoId: "" });
        };
      }
      if (estateSwitcherEl && typeof estateSwitcherEl.addEventListener === "function") {
        addManagedListener(estateSwitcherEl, "keydown", function (event) {
          if (!event) return;
          var key = event.key;
          if (key === "ArrowLeft" || key === "ArrowRight" || key === "Home" || key === "End") {
            if (typeof event.preventDefault === "function") event.preventDefault();
            var targetEstate = key === "Home"
              ? "decapodlabs"
              : (key === "End" ? "public" : (activePreviewEstate === "decapodlabs" ? "public" : "decapodlabs"));
            selectPreviewEstate(targetEstate, { repoId: "" });
            var nextTab = byId(targetEstate === "public" ? "dm-preview-estate-public" : "dm-preview-estate-decapodlabs");
            focusElementSafely(nextTab);
          }
        });
      }
      if (demoSwitchEstateBtn) {
        demoSwitchEstateBtn.onclick = function () {
          var targetEstate = activePreviewEstate === "decapodlabs" ? "public" : "decapodlabs";
          selectPreviewEstate(targetEstate, { repoId: "" });
        };
      }

      if (orientationDismissBtn && orientationBar) {
        orientationDismissBtn.onclick = function () {
          orientationBar.setAttribute("data-dismissed", "true");
          orientationBar.hidden = true;
        };
      }

      if (investigationPopover) {
        addManagedListener(investigationPopover, "toggle", function (event) {
          if (event && event.newState === "open") {
            onInvestigationOpened();
          }
        });
        if (investigationReturnBtn) {
          investigationReturnBtn.onclick = function () {
            closePreviewPopover(investigationPopover);
            if (investigationTrigger && (!orientationBar || !orientationBar.hidden)) {
              focusElementSafely(investigationTrigger);
            }
          };
        }
        if (investigationOwnBtn) {
          investigationOwnBtn.onclick = function () {
            closePreviewPopover(investigationPopover);
            openAccessPanelDirectlyWithFocus();
          };
        }
      }

      if (accessReturnDemoBtn) {
        accessReturnDemoBtn.onclick = function () {
          closePreviewPopover(accessPanel, onAccessPanelClosed);
          var demoTrig = byId("dm-preview-demo-trigger");
          if (demoTrig && (!demoDock || !demoDock.hidden)) {
            focusElementSafely(demoTrig);
          } else if (investigationTrigger && (!orientationBar || !orientationBar.hidden)) {
            focusElementSafely(investigationTrigger);
          }
        };
      }

      if (filmPlayer && filmFrame) {
        function scheduleFilmHoverClose() {
          clearFilmHoverCloseTimer();
          if (filmPinnedByClick || !isPopoverOpen(filmPlayer)) return;
          filmHoverCloseTimer = setTimeoutFn(function () {
            filmHoverCloseTimer = null;
            if (filmPointerInside || filmPinnedByClick) return;
            // Keep open once the user clicks into the YouTube player to watch.
            if (doc && doc.activeElement && filmFrame.contains && filmFrame.contains(doc.activeElement)) return;
            hidePopoverIfOpen(filmPlayer);
          }, 320);
        }
        addManagedListener(filmPlayer, "toggle", function (event) {
          if (event && event.newState === "closed") {
            filmPinnedByClick = false;
            filmPointerInside = false;
            clearFilmHoverOpenTimer();
            clearFilmHoverCloseTimer();
            filmFrame.replaceChildren();
          } else {
            clearDemoHoverOpenTimer();
            clearDemoHoverCloseTimer();
            demoPinnedByClick = false;
            demoPointerInside = false;
            hidePopoverIfOpen(demoPopover);
            hidePopoverIfOpen(accessPanel);
            hidePopoverIfOpen(investigationPopover);
            var player = doc.createElement("iframe");
            player.title = "Darkmatter film";
            player.referrerPolicy = "strict-origin";
            player.allow = "encrypted-media; picture-in-picture";
            player.allowFullscreen = true;
            // Load thumbnail ready-to-play (no autoplay) so hovering reveals the video pane cleanly and the user presses play in the player.
            player.src = "https://www.youtube-nocookie.com/embed/W18x8oClXEk?playsinline=1&rel=0";
            filmFrame.replaceChildren(player);
          }
        });
        if (filmDock && typeof filmDock.addEventListener === "function") {
          var onFilmDockPointerEnter = function (ev) {
            if (ev && ev.pointerType === "touch") return;
            if (filmDock.hidden) return;
            filmPointerInside = true;
            clearDemoHoverOpenTimer();
            clearFilmHoverCloseTimer();
            clearFilmHoverOpenTimer();
            if (isPopoverOpen(filmPlayer)) return;
            filmHoverOpenTimer = setTimeoutFn(function () {
              filmHoverOpenTimer = null;
              if (!filmPointerInside || filmDock.hidden) return;
              if (typeof filmPlayer.showPopover === "function" && !isPopoverOpen(filmPlayer)) {
                try { filmPlayer.showPopover(); } catch (_) {}
              }
            }, 160);
          };
          filmDock.addEventListener("pointerenter", onFilmDockPointerEnter);
          trackManagedListener(managedListeners, filmDock, "pointerenter", onFilmDockPointerEnter);
          addManagedListener(filmDock, "pointerleave", function (ev) {
            if (ev && ev.pointerType === "touch") return;
            filmPointerInside = false;
            clearFilmHoverOpenTimer();
            scheduleFilmHoverClose();
          });
          addManagedListener(filmDock, "click", function (ev) {
            clearFilmHoverOpenTimer();
            clearFilmHoverCloseTimer();
            if (isPopoverOpen(filmPlayer)) {
              if (!filmPinnedByClick) {
                if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
                filmPinnedByClick = true;
                return;
              }
              filmPinnedByClick = false;
              return;
            }
            filmPinnedByClick = true;
          });
        }
        addManagedListener(filmPlayer, "pointerenter", function (ev) {
          if (ev && ev.pointerType === "touch") return;
          filmPointerInside = true;
          clearFilmHoverCloseTimer();
        });
        addManagedListener(filmPlayer, "pointerleave", function (ev) {
          if (ev && ev.pointerType === "touch") return;
          filmPointerInside = false;
          scheduleFilmHoverClose();
        });
      }

      if (demoPopover) {
        function scheduleDemoHoverClose() {
          clearDemoHoverCloseTimer();
          if (demoPinnedByClick || !isPopoverOpen(demoPopover)) return;
          demoHoverCloseTimer = setTimeoutFn(function () {
            demoHoverCloseTimer = null;
            if (demoPointerInside || demoPinnedByClick) return;
            hidePopoverIfOpen(demoPopover);
          }, 240);
        }
        addManagedListener(demoPopover, "toggle", function (event) {
          if (event && event.newState === "closed") {
            demoPinnedByClick = false;
            demoPointerInside = false;
            clearDemoHoverCloseTimer();
            clearDemoHoverOpenTimer();
          } else {
            clearFilmHoverOpenTimer();
            clearFilmHoverCloseTimer();
            filmPinnedByClick = false;
            filmPointerInside = false;
            hidePopoverIfOpen(filmPlayer);
            hidePopoverIfOpen(accessPanel);
            hidePopoverIfOpen(investigationPopover);
          }
        });
        if (demoDock && typeof demoDock.addEventListener === "function") {
          addManagedListener(demoDock, "pointerenter", function (ev) {
            if (ev && ev.pointerType === "touch") return;
            if (demoDock.hidden) return;
            demoPointerInside = true;
            clearFilmHoverOpenTimer();
            clearDemoHoverCloseTimer();
            clearDemoHoverOpenTimer();
            if (isPopoverOpen(demoPopover)) return;
            demoHoverOpenTimer = setTimeoutFn(function () {
              demoHoverOpenTimer = null;
              if (!demoPointerInside || demoDock.hidden) return;
              if (typeof demoPopover.showPopover === "function" && !isPopoverOpen(demoPopover)) {
                try { demoPopover.showPopover(); } catch (_) {}
              }
            }, 140);
          });
          addManagedListener(demoDock, "pointerleave", function (ev) {
            if (ev && ev.pointerType === "touch") return;
            demoPointerInside = false;
            clearDemoHoverOpenTimer();
            scheduleDemoHoverClose();
          });
          addManagedListener(demoDock, "click", function (ev) {
            clearDemoHoverOpenTimer();
            clearDemoHoverCloseTimer();
            if (isPopoverOpen(demoPopover)) {
              if (!demoPinnedByClick) {
                if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
                demoPinnedByClick = true;
                return;
              }
              demoPinnedByClick = false;
              return;
            }
            demoPinnedByClick = true;
          });
        }
        addManagedListener(demoPopover, "pointerenter", function (ev) {
          if (ev && ev.pointerType === "touch") return;
          demoPointerInside = true;
          clearDemoHoverCloseTimer();
        });
        addManagedListener(demoPopover, "pointerleave", function (ev) {
          if (ev && ev.pointerType === "touch") return;
          demoPointerInside = false;
          scheduleDemoHoverClose();
        });
        var demoSignInBtn = byId("dm-preview-demo-signin-btn");
        if (demoSignInBtn) {
          demoSignInBtn.onclick = function () {
            clearAllHoverTimers();
            demoPinnedByClick = false;
            demoPointerInside = false;
            hidePopoverIfOpen(demoPopover);
            var ghBtn = byId("admin-auth-github");
            if (ghBtn && !ghBtn.hidden && !ghBtn.disabled) {
              ghBtn.click();
              return;
            }
            if (accessPanel && typeof accessPanel.showPopover === "function") {
              try { accessPanel.showPopover(); } catch (_) {}
            }
          };
        }
        var demoInstallBtn = byId("dm-preview-demo-install-btn");
        if (demoInstallBtn) {
          demoInstallBtn.onclick = function () {
            clearAllHoverTimers();
            demoPinnedByClick = false;
            demoPointerInside = false;
            hidePopoverIfOpen(demoPopover);
            openPreviewPopover(accessPanel, onAccessPanelOpened);
            var localPop = byId("dm-local-install-popover");
            var localTrig = byId("dm-local-install-trigger");
            if (localPop && localPop.hidden && localTrig) {
              localTrig.click();
            }
          };
        }
        if (demoInvestigateBtn && investigationPopover) {
          demoInvestigateBtn.onclick = function () {
            clearAllHoverTimers();
            demoPinnedByClick = false;
            demoPointerInside = false;
            hidePopoverIfOpen(demoPopover);
            openPreviewPopover(investigationPopover, onInvestigationOpened);
          };
        }
      }

      if (accessPanel) {
        addManagedListener(accessPanel, "toggle", function (event) {
          if (event && event.newState === "closed") {
            onAccessPanelClosed();
          } else {
            onAccessPanelOpened();
          }
        });
      }

      if (stageHost && doc && typeof doc.addEventListener === "function") {
        addManagedListener(doc, "keydown", function (event) {
          if (!event) return;
          var control = event.target && event.target.closest && event.target.closest(
            "#btn-brand, #btn-estate, #btn-role-perspective, #btn-cockpits-menu, .dm-preview-film, #dm-preview-film-popover, #dm-preview-demo-dock, #dm-preview-demo-popover, #dm-preview-estate-dock, #dm-preview-orientation-bar, #dm-preview-investigation-popover, #admin-auth-gate"
          );
          if (event.key === " " && control) event.stopPropagation();
          if (event.key === "Escape" && (
              isPopoverOpen(accessPanel) ||
              isPopoverOpen(filmPlayer) ||
              isPopoverOpen(demoPopover) ||
              isPopoverOpen(investigationPopover)
          )) {
            if (accessPanel && accessPanel.getAttribute && accessPanel.getAttribute("data-fallback-open") === "true") {
              closePreviewPopover(accessPanel, onAccessPanelClosed);
            }
            if (filmPlayer && filmPlayer.getAttribute && filmPlayer.getAttribute("data-fallback-open") === "true") {
              closePreviewPopover(filmPlayer);
            }
            if (demoPopover && demoPopover.getAttribute && demoPopover.getAttribute("data-fallback-open") === "true") {
              closePreviewPopover(demoPopover);
            }
            if (investigationPopover && investigationPopover.getAttribute && investigationPopover.getAttribute("data-fallback-open") === "true") {
              closePreviewPopover(investigationPopover);
            }
            event.stopPropagation();
          }
        }, true);
      }

      for (var t = 0; t < TAB_NAMES.length; t++) {
        (function (tabName) {
          var btn = byId("tab-btn-" + tabName);
          if (btn) btn.onclick = function () { selectTab(tabName, true); };
        })(TAB_NAMES[t]);
      }

      var openSettingsBtn = byId("admin-open-settings-btn");
      if (openSettingsBtn) {
        openSettingsBtn.onclick = function () {
          if (activeTab === "darkmatter") {
            openSettingsDrawer(contributorOnlyMode ? "preferences" : "repositories");
          } else {
            closeSettingsDrawer();
          }
        };
      }
      var backToDmBtn = byId("admin-back-to-darkmatter-btn");
      if (backToDmBtn) {
        backToDmBtn.onclick = function () { closeSettingsDrawer(); };
      }
      var dmManageBtn = byId("admin-darkmatter-manage-btn");
      if (dmManageBtn) {
        dmManageBtn.onclick = function () { openSettingsDrawer("repositories"); };
      }
      var openOnboardingBtn = byId("dm-open-onboarding-btn");
      if (openOnboardingBtn) {
        openOnboardingBtn.onclick = function () {
          if (browserWorkspaceEnabled()) {
            openBrowserRepositoryPicker();
          } else {
            openOnboardingDrawer({ step: "verify" });
          }
        };
      }
      var deniedConnectBtn = byId("admin-denied-connect-btn");
      if (deniedConnectBtn) {
        deniedConnectBtn.onclick = function () { openOnboardingDrawer({ step: "verify" }); };
      }
      var deniedRetryBtn = byId("admin-denied-retry-btn");
      if (deniedRetryBtn) {
        deniedRetryBtn.onclick = function () {
          init().catch(function () {});
        };
      }
      var localInstallTrigger = byId("dm-local-install-trigger");
      var localInstallPopover = byId("dm-local-install-popover");
      if (localInstallTrigger && localInstallPopover) {
        localInstallTrigger.onclick = function () {
          var nextHidden = !localInstallPopover.hidden;
          localInstallPopover.hidden = nextHidden;
          if (typeof localInstallTrigger.setAttribute === "function") {
            localInstallTrigger.setAttribute("aria-expanded", nextHidden ? "false" : "true");
          }
        };
      }
      var onboardCloseBtn = byId("dm-onboard-close-btn");
      if (onboardCloseBtn) onboardCloseBtn.onclick = function () { closeOnboardingDrawer(); };
      var onboardVerifyBtn = byId("dm-onboard-verify-btn");
      if (onboardVerifyBtn) onboardVerifyBtn.onclick = function () { verifyOnboardingRepos().catch(function () {}); };
      var onboardPickerSearch = byId("dm-onboard-picker-search");
      if (onboardPickerSearch) {
        onboardPickerSearch.oninput = function () {
          renderAccessibleGitHubRepoPicker(onboardPickerSearch.value);
        };
      }
      var onboardManageUsersBtn = byId("dm-onboard-manage-users-btn");
      if (onboardManageUsersBtn) {
        onboardManageUsersBtn.onclick = function () {
          var verified = onboardingState.verifiedReturnTarget;
          if (verified && (!currentUser || verified.actor !== currentUser.id || verified.epoch !== sessionEpoch)) verified = null;
          var targetProjectId = (verified && verified.projectId) ||
            (onboardingState.verifiedRepos && onboardingState.verifiedRepos[0] && onboardingState.verifiedRepos[0].project_id) ||
            selectedRepoProjectId || null;
          if (verified && verified.organizationId) {
            requestedOrgLocator = verified.organizationId;
          } else if (onboardingState.organizationId) {
            requestedOrgLocator = onboardingState.organizationId;
          }
          closeOnboardingDrawer();
          loadAuthenticatedAccount(sessionEpoch, { forceOrgVerify: true }).then(function () {
            if (targetProjectId) {
              openSettingsDrawer("repositories");
              openAddUserModal(targetProjectId, "contributor");
            } else {
              openSettingsDrawer("people");
            }
          }).catch(function () {
            openSettingsDrawer("people");
          });
        };
      }
      var onboardGhBtn = byId("dm-onboard-gh-auth-btn");
      if (onboardGhBtn) onboardGhBtn.onclick = function () { beginAuth("github", "sign_in", true).catch(function () { setOnboardingStatus("Could not open GitHub authorization.", true); }); };
      var onboardBackBtn = byId("dm-onboard-back-btn");
      if (onboardBackBtn) onboardBackBtn.onclick = function () { setOnboardingStep("verify"); };
      var onboardCadence = byId("dm-onboard-cadence");
      if (onboardCadence) onboardCadence.onchange = function () { quoteOnboardingRepos().catch(function () {}); };
      var onboardPrepaidConsent = byId("dm-onboard-prepaid24m-consent");
      if (onboardPrepaidConsent) {
        onboardPrepaidConsent.onchange = function () {
          var q = onboardingState.quote;
          var cadence = selectedPurchaseCadence(byId("dm-onboard-cadence"));
          var qty = q && q.quantity ? q.quantity : Math.max(1, onboardingState.verifiedRepos.length);
          syncPrepaid24mConsentUI("dm-onboard", cadence, "contributor", qty, byId("dm-onboard-checkout-btn"), onboardingQuoteCurrent() && !onboardingState.busy);
        };
      }
      var onboardCheckoutBtn = byId("dm-onboard-checkout-btn");
      if (onboardCheckoutBtn) onboardCheckoutBtn.onclick = function () { submitOnboardingCheckout().catch(function () {}); };
      var onboardOverseerBtn = byId("dm-onboard-overseer-checkout-btn");
      if (onboardOverseerBtn) onboardOverseerBtn.onclick = function () { submitPendingOverseerCheckout().catch(function () {}); };
      var onboardOverseerSkipBtn = byId("dm-onboard-overseer-skip-btn");
      if (onboardOverseerSkipBtn) {
        onboardOverseerSkipBtn.onclick = function () {
          var actor = currentUser && currentUser.id;
          var currentStep = onboardingState.mixedOrderStep || readPendingOverseerStep(actor, onboardingState.organizationId, null);
          var openOverseerQuote = onboardingState.overseerQuote;
          var skipOrgId = (openOverseerQuote && openOverseerQuote.organization_id) ||
            (currentStep && currentStep.organizationId) ||
            onboardingState.organizationId;
          if (openOverseerQuote && openOverseerQuote.order_id &&
              (openOverseerQuote.status === "quoted" || openOverseerQuote.status === "prepared") &&
              skipOrgId) {
            edgePost("billing-manage", {
              version: 1,
              action: "order_cancel",
              organization_id: skipOrgId,
              order_id: openOverseerQuote.order_id
            }, {
              sessionEpoch: sessionEpoch,
              signal: sessionAbortController ? sessionAbortController.signal : null
            }).catch(function () {});
          }
          if (currentStep && actor) {
            storeSet("deferred_pro_overseer_step", Object.assign({}, currentStep, {
              actor: actor,
              skipped: true,
              contributorSettled: true,
              savedAt: nowSec()
            }));
          }
          storeRemove("pending_pro_overseer_step");
          onboardingState.overseerQuote = null;
          var card = byId("dm-onboard-overseer-followup");
          if (card) card.hidden = true;
          setOnboardingStatus("Observer seats skipped for now. Your Contributor seats are active. You can resume Observer seats anytime in Settings -> Billing.", false);
          syncBillingOverseerResumeCard();
        };
      }
      var billingResumeOverseerBtn = byId("admin-billing-resume-overseer-btn");
      if (billingResumeOverseerBtn) {
        billingResumeOverseerBtn.onclick = function () {
          var orgKey = activeOrg ? (activeOrg.cloud_org_id || activeOrg.id) : null;
          var step = (activeMixedOrderSummary && activeMixedOrderSummary.step) || resolveActiveMixedOrderStep(orgKey, billingStateSnapshot);
          if (!step) return;
          openOnboardingDrawer({ step: "ready", overseerStep: step, embedInSettings: settingsDrawerOpen });
        };
      }
      var proUpsellSettingsBtn = byId("dm-pro-upsell-settings-btn");
      if (proUpsellSettingsBtn) {
        proUpsellSettingsBtn.onclick = function () {
          if (!canOfferTeamSharing()) return;
          openOnboardingDrawer({ step: "verify", source: "web_upsell", embedInSettings: settingsDrawerOpen });
        };
      }
      var onboardSelfServeBtn = byId("dm-onboard-selfserve-btn");
      if (onboardSelfServeBtn) onboardSelfServeBtn.onclick = function () { activateSelfServeOnboarding().catch(function () {}); };
      var onboardPollRetry = byId("dm-onboard-poll-retry-btn");
      if (onboardPollRetry) onboardPollRetry.onclick = function () {
        if (onboardingState.continuation) {
          pollOnboardingContinuation(onboardingState.continuation, onboardingState.checkCanceledSession, true).catch(function () {});
        } else {
          reconcileCheckoutWithoutContinuation(onboardingState.reconcileCheckoutHint || "returned").catch(function () {});
        }
      };
      var onboardPollRetryCheckout = byId("dm-onboard-poll-retry-checkout-btn");
      if (onboardPollRetryCheckout) onboardPollRetryCheckout.onclick = function () {
        var planToRetry = onboardingState.purchasePlan || readPendingPurchaseIntentStorage();
        if (planToRetry && byId("dm-onboard-step-purchase")) {
          startPurchaseFirstOnboarding(planToRetry).catch(function () {});
        } else {
          restoreOnboardingDraft();
          setOnboardingStep("verify");
        }
      };
      var onboardPollBack = byId("dm-onboard-poll-back-btn");
      if (onboardPollBack) onboardPollBack.onclick = function () {
        var planToEdit = onboardingState.purchasePlan || readPendingPurchaseIntentStorage();
        if (planToEdit && byId("dm-onboard-step-purchase")) {
          startPurchaseFirstOnboarding(planToEdit).catch(function () {});
        } else {
          restoreOnboardingDraft();
          setOnboardingStep("verify");
        }
      };

      // Signed-Out Purchase-First Panel bindings
      function updateSignedOutPurchasePlan(mutator) {
        if (!onboardingState.purchasePlan) {
          onboardingState.purchasePlan = normalizePurchasePlanFromIntent(incomingOnboardingIntent || {});
        }
        mutator(onboardingState.purchasePlan);
        onboardingState.purchasePlan = normalizePurchasePlanFromIntent(onboardingState.purchasePlan);
        if (incomingOnboardingIntent) {
          incomingOnboardingIntent.repos = onboardingState.purchasePlan.repos;
          incomingOnboardingIntent.seats = onboardingState.purchasePlan.seats;
          incomingOnboardingIntent.overseerSeats = onboardingState.purchasePlan.overseerSeats;
          incomingOnboardingIntent.billing = onboardingState.purchasePlan.billing;
          incomingOnboardingIntent.allocations = onboardingState.purchasePlan.allocations;
        }
        writePendingPurchaseIntentStorage(onboardingState.purchasePlan);
        renderSignedOutPurchasePanel();
      }
      var pCadMonth = byId("dm-purchase-cadence-month");
      var pCadYear = byId("dm-purchase-cadence-year");
      if (pCadMonth) pCadMonth.onclick = function () { updateSignedOutPurchasePlan(function (p) { p.billing = "month"; }); };
      if (pCadYear) pCadYear.onclick = function () { updateSignedOutPurchasePlan(function (p) { p.billing = "year"; }); };
      var pReposIn = byId("dm-purchase-repos");
      var pContribIn = byId("dm-purchase-contributors");
      var pObsIn = byId("dm-purchase-observers");
      if (pReposIn) pReposIn.oninput = function () {
        var nextRepos = Math.max(1, Math.min(100, Math.floor(Number(pReposIn.value) || 1)));
        updateSignedOutPurchasePlan(function (p) {
          p.repos = nextRepos;
          if (p.seats < nextRepos) p.seats = nextRepos;
          p.allocations = null;
        });
      };
      if (pContribIn) pContribIn.oninput = function () {
        var nextSeats = Math.max(1, Math.min(1000, Math.floor(Number(pContribIn.value) || 1)));
        updateSignedOutPurchasePlan(function (p) {
          p.seats = Math.max(p.repos, nextSeats);
          p.allocations = null;
        });
      };
      if (pObsIn) pObsIn.oninput = function () {
        var nextObs = Math.max(0, Math.min(1000, Math.floor(Number(pObsIn.value) || 0)));
        updateSignedOutPurchasePlan(function (p) {
          p.overseerSeats = nextObs;
          p.allocations = null;
        });
      };
      var pSignInBtn = byId("dm-purchase-signin-btn");
      if (pSignInBtn) pSignInBtn.onclick = function () {
        var pStatus = byId("dm-purchase-status");
        if (onboardingState.purchasePlan) {
          writePendingPurchaseIntentStorage(onboardingState.purchasePlan);
          incomingOnboardingIntent = Object.assign({}, incomingOnboardingIntent || {}, {
            step: "purchase",
            isPurchaseFirst: true,
            purchaseContract: "darkmatter_pro",
            repos: onboardingState.purchasePlan.repos,
            seats: onboardingState.purchasePlan.seats,
            overseerSeats: onboardingState.purchasePlan.overseerSeats,
            billing: onboardingState.purchasePlan.billing,
            repo: onboardingState.purchasePlan.repo || "",
            source: onboardingState.purchasePlan.source || "pricing",
            allocations: onboardingState.purchasePlan.allocations
          });
        }
        if (pStatus) pStatus.textContent = "Redirecting to GitHub for identity sign-in…";
        beginAuth("github", "sign_in", false).catch(function () {
          if (pStatus) pStatus.textContent = "Could not start GitHub sign-in. Please try again.";
        });
      };
      var pExploreBtn = byId("dm-purchase-explore-btn");
      if (pExploreBtn) pExploreBtn.onclick = function () {
        onboardingState.purchasePanelDismissed = true;
        syncAuthGateUi();
      };

      // Signed-In Purchase-First Controls inside Onboarding Drawer
      var obPurchaseTimer = null;
      function schedulePurchaseFirstRequote(mutator) {
        if (!onboardingState.purchasePlan) {
          onboardingState.purchasePlan = normalizePurchasePlanFromIntent({});
        }
        mutator(onboardingState.purchasePlan);
        onboardingState.purchasePlan = normalizePurchasePlanFromIntent(onboardingState.purchasePlan);
        writePendingPurchaseIntentStorage(onboardingState.purchasePlan);
        renderPurchaseFirstControls();
        if (obPurchaseTimer !== null) clearTimeoutFn(obPurchaseTimer);
        obPurchaseTimer = setTimeoutFn(function () {
          obPurchaseTimer = null;
          quotePurchaseFirstPlan().catch(function () {});
        }, 180);
      }
      var obPWsLabel = byId("dm-onboard-purchase-workspace-label");
      var obPRepos = byId("dm-onboard-purchase-repos");
      var obPContrib = byId("dm-onboard-purchase-contributors");
      var obPObs = byId("dm-onboard-purchase-observers");
      var obPCad = byId("dm-onboard-purchase-cadence");
      if (obPWsLabel) obPWsLabel.onchange = function () {
        if (onboardingState.purchasePlan) onboardingState.purchasePlan.workspaceLabel = String(obPWsLabel.value || "").trim().slice(0, 100);
      };
      if (obPRepos) obPRepos.onchange = function () {
        var rVal = Math.max(1, Math.min(100, Math.floor(Number(obPRepos.value) || 1)));
        schedulePurchaseFirstRequote(function (p) {
          p.repos = rVal;
          if (p.seats < rVal) p.seats = rVal;
          p.allocations = null;
        });
      };
      if (obPContrib) obPContrib.onchange = function () {
        var cVal = Math.max(1, Math.min(1000, Math.floor(Number(obPContrib.value) || 1)));
        schedulePurchaseFirstRequote(function (p) {
          p.seats = Math.max(p.repos, cVal);
          p.allocations = null;
        });
      };
      if (obPObs) obPObs.onchange = function () {
        var oVal = Math.max(0, Math.min(1000, Math.floor(Number(obPObs.value) || 0)));
        schedulePurchaseFirstRequote(function (p) {
          p.overseerSeats = oVal;
          p.allocations = null;
        });
      };
      if (obPCad) obPCad.onchange = function () {
        var cadVal = obPCad.value === "year" ? "year" : "month";
        schedulePurchaseFirstRequote(function (p) { p.billing = cadVal; });
      };
      var obPConsent = byId("dm-onboard-purchase-consent");
      if (obPConsent) obPConsent.onchange = function () { syncPurchaseFirstCheckoutButton(); };
      var obPCheckoutBtn = byId("dm-onboard-purchase-checkout-btn");
      if (obPCheckoutBtn) obPCheckoutBtn.onclick = function () { submitPurchaseFirstCheckout().catch(function () {}); };
      var obSwitchVerifyBtn = byId("dm-onboard-switch-to-verify-btn");
      if (obSwitchVerifyBtn) obSwitchVerifyBtn.onclick = function () {
        setOnboardingStep("verify");
        loadAccessibleGitHubRepos().catch(function () {});
      };
      var obResumePendingBtn = byId("dm-onboard-resume-pending-btn");
      if (obResumePendingBtn) obResumePendingBtn.onclick = function () {
        var pend = onboardingState.purchasePendingOrder;
        if (pend && pend.checkout_url && flow.isAllowedCheckoutUrl(pend.checkout_url)) {
          navigateFn(pend.checkout_url);
          return;
        }
        if (pend && flow.CONTINUATION_PATTERN.test(pend.continuation || "")) {
          pollOnboardingContinuation(pend.continuation, false, true).catch(function () {});
          return;
        }
        reconcileCheckoutWithoutContinuation("returned").catch(function () {});
      };
      var obCancelPendingBtn = byId("dm-onboard-cancel-pending-btn");
      if (obCancelPendingBtn) obCancelPendingBtn.onclick = async function () {
        var pend = onboardingState.purchasePendingOrder;
        var orgId = (pend && pend.organization_id) || onboardingState.organizationId;
        if (!orgId) return;
        obCancelPendingBtn.disabled = true;
        setOnboardingStatus("Canceling earlier checkout session…", false);
        try {
          if (pend && pend.order_id) {
            await edgePost("billing-manage", {
              action: "order_cancel",
              organization_id: orgId,
              order_id: pend.order_id
            }, {
              sessionEpoch: sessionEpoch,
              signal: sessionAbortController ? sessionAbortController.signal : null
            });
          }
          onboardingState.purchasePendingOrder = null;
          await quotePurchaseFirstPlan();
        } catch (_) {
          setOnboardingStatus("Could not cancel the open checkout right now. Select Resume open checkout or try again.", true);
        } finally {
          obCancelPendingBtn.disabled = false;
        }
      };

      // Guided Post-Payment Provisioning & Unbound Paid Seats Resume Banner bindings
      var guidedEnrollBtn = byId("dm-onboard-guided-enroll-btn");
      if (guidedEnrollBtn) guidedEnrollBtn.onclick = function () { connectGuidedRepository().catch(function () {}); };
      var guidedDeferBtn = byId("dm-onboard-guided-defer-btn");
      if (guidedDeferBtn) guidedDeferBtn.onclick = function () {
        var connectCard = byId("dm-onboard-guided-connect");
        if (connectCard) connectCard.hidden = true;
        setOnboardingStatus("Your paid seats remain safely reserved. Connect repositories anytime or invite an engineering administrator in Settings -> Organization.", false);
      };
      var guidedPortalBtn = byId("dm-onboard-guided-portal-btn");
      if (guidedPortalBtn) guidedPortalBtn.onclick = async function () {
        var orgId = (onboardingState.guidedEntitlement && onboardingState.guidedEntitlement.organizationId) ||
          onboardingState.organizationId || (activeOrg ? activeOrg.id : null);
        if (!orgId) return;
        guidedPortalBtn.disabled = true;
        try {
          var res = await edgePost("billing-portal", { organization_id: orgId }, {
            sessionEpoch: sessionEpoch,
            signal: sessionAbortController ? sessionAbortController.signal : null
          });
          if (res && res.portal_url && flow.isAllowedCheckoutUrl(res.portal_url)) {
            navigateFn(res.portal_url);
          }
        } catch (_) {
          setOnboardingStatus("Billing portal is currently unavailable. Open Settings -> Billing to manage your subscription.", true);
        } finally {
          guidedPortalBtn.disabled = false;
        }
      };
      var unboundResumeBtn = byId("dm-unbound-seats-resume-btn");
      if (unboundResumeBtn) unboundResumeBtn.onclick = function () {
        var orgWithSlots = adminOrgs.find(function (o) {
          return o && Number(o.available_repository_slots || 0) > 0;
        }) || activeOrg;
        if (!orgWithSlots) return;
        openOnboardingDrawer({
          step: "ready",
          guidedMeta: {
            organizationId: orgWithSlots.id,
            availableRepositorySlots: Number(orgWithSlots.available_repository_slots || 0),
            availableReservedSeats: Number(orgWithSlots.available_reserved_seats || orgWithSlots.purchased_contributor_capacity || 0),
            availableReservedOverseerSeats: Number(orgWithSlots.available_reserved_overseer_seats || orgWithSlots.purchased_overseer_capacity || 0),
            nextStep: "enroll_repository",
            summaryText: "Your Darkmatter Pro seats are active on " + orgDisplayName(orgWithSlots) + ". Connect a repository below to activate your paid slot."
          }
        });
      };
      var unboundDismissBtn = byId("dm-unbound-seats-dismiss-btn");
      if (unboundDismissBtn) unboundDismissBtn.onclick = function () {
        onboardingState.unboundBannerDismissed = true;
        var b = byId("dm-unbound-seats-banner");
        if (b) b.hidden = true;
      };
      var onboardEnterBtn = byId("dm-onboard-enter-btn");
      if (onboardEnterBtn) {
        onboardEnterBtn.onclick = function () {
          var verified = onboardingState.verifiedReturnTarget;
          if (verified && (!currentUser || verified.actor !== currentUser.id || verified.epoch !== sessionEpoch)) verified = null;
          if (verified && verified.readOnly) {
            onboardEnterBtn.disabled = true;
            loadAuthenticatedAccount(sessionEpoch, { readOnlyCheckoutTarget: verified }).catch(function () {
              if (onboardingState.verifiedReturnTarget === verified) {
                setOnboardingStatus("Read-only repository access could not be confirmed. Try again.", false);
              }
            }).finally(function () { onboardEnterBtn.disabled = false; });
            return;
          }
          if (verified) {
            requestedOrgLocator = verified.organizationId;
          } else if (onboardingState.organizationId) {
            requestedOrgLocator = onboardingState.organizationId;
          }
          closeOnboardingDrawer();
          loadAuthenticatedAccount(sessionEpoch, { forceOrgVerify: true }).then(function () {
            if (verified && currentUser && verified.actor === currentUser.id && verified.epoch === sessionEpoch &&
                buildAuthorizedDarkmatterRepositories().some(function (repo) { return repo.id === verified.projectId; })) {
              selectRepository(verified.projectId, false);
              syncDarkmatterMount();
              removeCheckoutTarget(verified.continuation, verified.orderId);
            }
          }).catch(function () {});
        };
      }
      var settingsDrawerBackdrop = byId("admin-settings-drawer");
      if (settingsDrawerBackdrop && typeof settingsDrawerBackdrop.addEventListener === "function") {
        addManagedListener(settingsDrawerBackdrop, "click", function (event) {
          if (event && event.target === settingsDrawerBackdrop) closeSettingsDrawer();
        });
      }
      var onboardDrawerBackdrop = byId("dm-onboarding-drawer");
      if (onboardDrawerBackdrop && typeof onboardDrawerBackdrop.addEventListener === "function") {
        addManagedListener(onboardDrawerBackdrop, "click", function (event) {
          if (onboardDrawerBackdrop.hasAttribute && onboardDrawerBackdrop.hasAttribute("data-embedded")) return;
          if (event && event.target === onboardDrawerBackdrop) closeOnboardingDrawer();
        });
      }
      var expModalBackdrop = byId("admin-expansion-modal");
      if (expModalBackdrop && typeof expModalBackdrop.addEventListener === "function") {
        addManagedListener(expModalBackdrop, "click", function (event) {
          if (expModalBackdrop.hasAttribute && expModalBackdrop.hasAttribute("data-embedded")) return;
          if (event && event.target === expModalBackdrop) closeExpansionModal();
        });
      }
      var confirmModalBackdrop = byId("admin-confirm-modal");
      if (confirmModalBackdrop && typeof confirmModalBackdrop.addEventListener === "function") {
        addManagedListener(confirmModalBackdrop, "click", function (event) {
          if (event && event.target === confirmModalBackdrop) resolveConfirmModal(false);
        });
      }
      if (doc && typeof doc.addEventListener === "function") {
        addManagedListener(doc, "keydown", function (event) {
          if (event && event.key === "Tab" && sharingPrompt && sharingPrompt === pendingModalResolve) {
            var other = doc.activeElement === byId("admin-confirm-cancel-btn")
              ? byId("admin-confirm-proceed-btn") : byId("admin-confirm-cancel-btn");
            if (other && typeof other.focus === "function") {
              event.preventDefault();
              other.focus();
            }
            return;
          }
          if (!event || event.key !== "Escape") return;
          var cModal = byId("admin-confirm-modal");
          if (cModal && !cModal.hidden) {
            if (typeof event.preventDefault === "function") event.preventDefault();
            if (typeof event.stopPropagation === "function") event.stopPropagation();
            resolveConfirmModal(false);
            return;
          }
          var eModal = byId("admin-expansion-modal");
          if (eModal && !eModal.hidden) {
            if (typeof event.preventDefault === "function") event.preventDefault();
            if (typeof event.stopPropagation === "function") event.stopPropagation();
            closeExpansionModal();
            return;
          }
          var oDrawer = byId("dm-onboarding-drawer");
          if (oDrawer && !oDrawer.hidden) {
            if (typeof event.preventDefault === "function") event.preventDefault();
            if (typeof event.stopPropagation === "function") event.stopPropagation();
            closeOnboardingDrawer();
            return;
          }
          var sDrawer = byId("admin-settings-drawer");
          if (sDrawer && !sDrawer.hidden) {
            if (typeof event.preventDefault === "function") event.preventDefault();
            if (typeof event.stopPropagation === "function") event.stopPropagation();
            closeSettingsDrawer();
          }
        }, true);
      }
      var themeToggleBtn = byId("admin-theme-toggle-btn");
      if (themeToggleBtn) {
        themeToggleBtn.onclick = function () {
          applyTheme(currentTheme === "dark" ? "light" : "dark", true);
        };
      }
      var themeDarkBtn = byId("admin-theme-dark-btn");
      if (themeDarkBtn) {
        themeDarkBtn.onclick = function () { applyTheme("dark", true); };
      }
      var themeLightBtn = byId("admin-theme-light-btn");
      if (themeLightBtn) {
        themeLightBtn.onclick = function () { applyTheme("light", true); };
      }
      var themeSystemBtn = byId("admin-theme-system-btn");
      if (themeSystemBtn) {
        themeSystemBtn.onclick = function () { applyTheme("system", true); };
      }
      var prefSignOutSettingsBtn = byId("admin-pref-signout-btn");
      if (prefSignOutSettingsBtn) {
        prefSignOutSettingsBtn.onclick = function () { performSignOut(); };
      }
      var prefThemeDark = byId("dm-pref-theme-dark");
      if (prefThemeDark) prefThemeDark.onclick = function () { applyTheme("dark", true); };
      var prefThemeLight = byId("dm-pref-theme-light");
      if (prefThemeLight) prefThemeLight.onclick = function () { applyTheme("light", true); };
      var prefThemeSystem = byId("dm-pref-theme-system");
      if (prefThemeSystem) prefThemeSystem.onclick = function () { applyTheme("system", true); };
      var prefOpenSettings = byId("dm-pref-open-settings");
      if (prefOpenSettings) {
        prefOpenSettings.onclick = function () {
          hidePopoverIfOpen(byId("dm-account-popover"));
          openSettingsDrawer(contributorOnlyMode ? "preferences" : "repositories");
        };
      }
      var prefOpenShortcuts = byId("dm-pref-open-shortcuts");
      if (prefOpenShortcuts) {
        prefOpenShortcuts.onclick = function () {
          hidePopoverIfOpen(byId("dm-account-popover"));
          openSettingsDrawer("preferences");
          var shortcutsCard = byId("admin-shortcuts-card");
          if (shortcutsCard && typeof shortcutsCard.scrollIntoView === "function") {
            try { shortcutsCard.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_) {}
          }
          if (shortcutsCard && typeof shortcutsCard.focus === "function") {
            try { shortcutsCard.focus(); } catch (_) {}
          }
        };
      }
      var prefSignOut = byId("dm-pref-signout");
      if (prefSignOut) {
        prefSignOut.onclick = function () {
          hidePopoverIfOpen(byId("dm-account-popover"));
          performSignOut();
        };
      }
      var seatsOpenReposBtn = byId("admin-seats-open-repos-btn");
      if (seatsOpenReposBtn) {
        seatsOpenReposBtn.onclick = function () { selectTab("repositories", true); };
      }
      var seatsAddContribBtn = byId("admin-seats-add-contributor-btn");
      if (seatsAddContribBtn) {
        seatsAddContribBtn.onclick = function () {
          var addUserBtn = byId("admin-open-add-user-btn");
          if (addUserBtn && typeof addUserBtn.click === "function") addUserBtn.click();
        };
      }
      var seatsAddObsBtn = byId("admin-seats-add-observer-btn");
      if (seatsAddObsBtn) {
        seatsAddObsBtn.onclick = function () {
          var addObsBtn = byId("admin-open-add-overseer-btn");
          if (addObsBtn && typeof addObsBtn.click === "function") addObsBtn.click();
        };
      }
      var openRelinquishBtn = byId("admin-open-relinquish-seats-btn");
      if (openRelinquishBtn) {
        openRelinquishBtn.onclick = function () { openRelinquishSeatsModal(selectedRepoProjectId); };
      }
      var observerReqBtn = byId("admin-observer-request-btn");
      if (observerReqBtn) {
        observerReqBtn.onclick = async function () {
          var statusEl = byId("admin-observer-request-status");
          if (observerRequestInFlight) return;
          var target = resolveSelectedObserverRequestTarget();
          if (!target.ok) {
            if (statusEl) statusEl.textContent = target.message;
            return;
          }
          var reqSessionEpoch = sessionEpoch;
          var reqRenderGen = renderGeneration;
          var reqOrgKey = activeOrg ? activeOrg.cloud_org_id : "";
          var reqGen = ++observerRequestGen;
          var targetKey = target.organizationId + "::" + target.projectId;
          observerRequestInFlight = true;
          observerReqBtn.disabled = true;
          if (statusEl) {
            statusEl.textContent = "Submitting Contributor access request for " + target.repoSlug + " (Observer -> Contributor)…";
          }
          try {
            var res = await edgePost("contributor-approvals", {
              operation: "request",
              organization_id: target.organizationId,
              project_id: target.projectId,
              requested_role: "contributor"
            }, {
              sessionEpoch: reqSessionEpoch,
              signal: orgAbortController ? orgAbortController.signal : (sessionAbortController ? sessionAbortController.signal : null)
            });
            var outcomeMsg = (res && res.status === "pending")
              ? ("Contributor access request for " + target.repoSlug + " submitted for organization admin review.")
              : ("Request status for " + target.repoSlug + ": " + String((res && res.status) || "submitted"));
            observerRequestStatusByTarget.set(targetKey, outcomeMsg);
            var stillOnExactTarget = reqSessionEpoch === sessionEpoch &&
              reqRenderGen === renderGeneration &&
              (activeOrg ? activeOrg.cloud_org_id : "") === reqOrgKey &&
              selectedRepoProjectId === target.projectId &&
              observerRequestGen === reqGen;
            if (stillOnExactTarget && statusEl) {
              statusEl.textContent = outcomeMsg;
            }
          } catch (err) {
            if (err && err.name === "AbortError") return;
            var stillOnExactTargetErr = reqSessionEpoch === sessionEpoch &&
              reqRenderGen === renderGeneration &&
              (activeOrg ? activeOrg.cloud_org_id : "") === reqOrgKey &&
              selectedRepoProjectId === target.projectId &&
              observerRequestGen === reqGen;
            if (stillOnExactTargetErr && statusEl) {
              statusEl.textContent = "Unable to submit Contributor access request for " + target.repoSlug + " right now.";
            }
          } finally {
            if (observerRequestGen === reqGen) {
              observerRequestInFlight = false;
              syncObserverRequestUi();
            }
          }
        };
      }

      var qaReposBtn = byId("overview-qa-repositories");
      if (qaReposBtn) qaReposBtn.onclick = function () { selectTab("repositories"); };
      var qaPeopleBtn = byId("overview-qa-people");
      if (qaPeopleBtn) qaPeopleBtn.onclick = function () { selectTab("people"); };
      var qaBillingBtn = byId("overview-qa-billing");
      if (qaBillingBtn) qaBillingBtn.onclick = function () { selectTab("billing"); };

      var proceedModalBtn = byId("admin-confirm-proceed-btn");
      if (proceedModalBtn) proceedModalBtn.onclick = function () { resolveConfirmModal(true); };
      var cancelModalBtn = byId("admin-confirm-cancel-btn");
      if (cancelModalBtn) cancelModalBtn.onclick = function () { resolveConfirmModal(false); };

      var showAuthProviderError = function (msg) {
        setStatus(msg, true);
        var noteEl = byId("admin-auth-provider-note");
        if (noteEl) noteEl.textContent = msg;
      };
      var ghBtn = byId("admin-auth-github");
      if (ghBtn) ghBtn.onclick = function () { beginAuth("github", "sign_in", false).catch(function () { showAuthProviderError("Could not start GitHub sign-in."); }); };
      var googleBtn = byId("admin-auth-google");
      if (googleBtn) googleBtn.onclick = function () { beginAuth("google", "sign_in", false).catch(function () { showAuthProviderError("Could not start Google sign-in."); }); };
      var cancelBtn = byId("admin-cancel-auth-btn");
      if (cancelBtn) cancelBtn.onclick = function () {
        requestedTeamOptions = false;
        storeRemove("flow");
        clearPendingRepoConsentDrafts();
        syncAuthGateUi();
        setStatus("Sign-in canceled. Draft selections were discarded.", false);
      };

      var signOutBtn = byId("admin-sign-out-btn");
      if (signOutBtn) {
        signOutBtn.onclick = function () {
          performSignOut();
        };
      }

      var orgSelect = byId("admin-org-select");
      if (orgSelect) {
        orgSelect.onchange = function () {
          var chosen = adminOrgs.find(function (o) { return o.cloud_org_id === orgSelect.value; });
          if (!chosen) return;
          requestedOrgLocator = chosen.scm_owner_slug || chosen.cloud_org_id;
          activateOrganization(chosen, sessionEpoch, { forceOrgVerify: true }).catch(function () { setStatus("Could not switch organization.", true); });
        };
      }
      var drawerOrgSelect = byId("admin-drawer-org-select");
      if (drawerOrgSelect) {
        drawerOrgSelect.onchange = function () {
          var chosen = adminOrgs.find(function (o) { return o.cloud_org_id === drawerOrgSelect.value; });
          if (!chosen) return;
          requestedOrgLocator = chosen.scm_owner_slug || chosen.cloud_org_id;
          activateOrganization(chosen, sessionEpoch, { forceOrgVerify: true }).catch(function () { setStatus("Could not switch organization.", true); });
        };
      }
      var subviewBackBtn = byId("admin-settings-subview-back-btn");
      if (subviewBackBtn) {
        subviewBackBtn.onclick = function () {
          if (embeddedSettingsSubview && embeddedSettingsSubview.kind === "onboarding") {
            closeOnboardingDrawer();
          } else if (embeddedSettingsSubview && embeddedSettingsSubview.kind === "expansion") {
            closeExpansionModal();
          } else {
            restoreEmbeddedSettingsSubview();
          }
        };
      }
      var drawerConnectBtn = byId("admin-drawer-connect-org-btn");
      if (drawerConnectBtn) {
        drawerConnectBtn.onclick = function () {
          if (browserWorkspaceEnabled()) {
            closeSettingsDrawer();
            openBrowserRepositoryPicker();
          } else {
            openOnboardingDrawer({ step: "verify", embedInSettings: true });
          }
        };
      }
      var drawerSignOutBtn = byId("admin-drawer-signout-btn");
      if (drawerSignOutBtn) {
        drawerSignOutBtn.onclick = function () {
          performSignOut();
        };
      }
      var capScaleBtn = byId("admin-capacity-scale-btn");
      if (capScaleBtn) {
        capScaleBtn.onclick = function () {
          openAddRepoModal();
        };
      }
      var openThresholdsBtn = byId("admin-open-thresholds-btn");
      if (openThresholdsBtn) {
        openThresholdsBtn.onclick = function () {
          if (activeTab !== "billing") selectTab("billing", true);
          var limDisc = byId("admin-limits-disclosure");
          if (limDisc) {
            limDisc.open = true;
            if (typeof limDisc.scrollIntoView === "function") {
              try { limDisc.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
            }
          }
        };
      }

      var openAuthorizedBtn = byId("admin-open-authorized-org-btn");
      if (openAuthorizedBtn) {
        openAuthorizedBtn.onclick = function () {
          if (!adminOrgs.length) return;
          requestedOrgLocator = adminOrgs[0].scm_owner_slug || adminOrgs[0].cloud_org_id;
          activateOrganization(adminOrgs[0], sessionEpoch, { forceOrgVerify: true }).catch(function () { setStatus("Could not open organization.", true); });
        };
      }

      var linkGhBtn = byId("admin-link-github-btn");
      if (linkGhBtn) linkGhBtn.onclick = function () { beginAuth("github", "link", true).catch(function () { setStatus("Could not link GitHub.", true); }); };

      var confirmProvBtn = byId("admin-confirm-provider-btn");
      if (confirmProvBtn) {
        confirmProvBtn.onclick = function () {
          if (!pendingStepupProvider) return;
          var myEpoch = sessionEpoch;
          edgePost("account-register", {
            operation: "resolve_provider_quarantine",
            provider: pendingStepupProvider,
            decision: "confirm"
          }, { sessionEpoch: myEpoch, signal: sessionAbortController ? sessionAbortController.signal : null })
            .then(function () { if (myEpoch === sessionEpoch) return loadAuthenticatedAccount(myEpoch); })
            .catch(function () { if (myEpoch === sessionEpoch) setStatus("Could not confirm sign-in method.", true); });
        };
      }

      var revokeProvBtn = byId("admin-revoke-provider-btn");
      if (revokeProvBtn) {
        revokeProvBtn.onclick = function () {
          if (!pendingStepupProvider) return;
          var myEpoch = sessionEpoch;
          edgePost("account-register", {
            operation: "resolve_provider_quarantine",
            provider: pendingStepupProvider,
            decision: "revoke"
          }, { sessionEpoch: myEpoch, signal: sessionAbortController ? sessionAbortController.signal : null })
            .then(function () { if (myEpoch === sessionEpoch) return loadAuthenticatedAccount(myEpoch); })
            .catch(function () { if (myEpoch === sessionEpoch) setStatus("Could not remove sign-in method.", true); });
        };
      }

      var enrollRepoBtn = byId("admin-enroll-repo-btn");
      if (enrollRepoBtn) {
        enrollRepoBtn.onclick = withOrgLock(async function (ctx) {
          var input = byId("admin-enroll-repo-input");
          var statusEl = byId("admin-enroll-status");
          var parsed = flow.parseRepoSlug(input ? input.value : "");
          if (!parsed) {
            if (statusEl) statusEl.textContent = "Enter a valid repository as owner/repo.";
            return;
          }
          function requestRepoConsent() {
            var authBtn = byId("admin-authorize-github-btn");
            if (authBtn) authBtn.hidden = false;
            if (statusEl) statusEl.textContent = "Authorize GitHub repository access to continue.";
          }
          if (!inMemoryProviderToken) {
            requestRepoConsent();
            return;
          }
          if (enrollRepoSlug !== parsed.slug || !enrollRequestId) {
            enrollRepoSlug = parsed.slug;
            enrollRequestId = makeRequestId();
          }
          var enrolled;
          try {
            enrolled = await edgePost("repository-enroll", {
              request_id: enrollRequestId,
              provider: "github",
              repository: parsed.slug,
              organization_id: ctx.orgId,
              provider_token: inMemoryProviderToken
            }, orgReqOpts(ctx));
          } catch (err) {
            if (!repositoryConsentIsStale(err)) throw err;
            if (isActiveContext(ctx)) {
              clearProviderToken();
              requestRepoConsent();
            }
            return;
          }
          if (!isActiveContext(ctx)) return;
          if (enrolled.status !== "repository_enrolled") {
            if (statusEl) statusEl.textContent = "Status: " + enrolled.status;
            return;
          }
          enrollRepoSlug = null;
          enrollRequestId = null;
          if (input) input.value = "";
          if (statusEl) statusEl.textContent = "Added " + parsed.slug + ".";
          await refreshActiveOrganization();
        });
      }

      var authGhRepoBtn = byId("admin-authorize-github-btn");
      if (authGhRepoBtn) {
        authGhRepoBtn.onclick = function () { beginAuth("github", "sign_in", true).catch(function () { setStatus("Could not open GitHub authorization.", true); }); };
      }

      var saveProjBtn = byId("admin-save-project-btn");
      if (saveProjBtn) {
        saveProjBtn.onclick = withOrgLock(async function (ctx) {
          var sel = byId("admin-settings-project-select");
          var nameInput = byId("admin-settings-project-name");
          var statusEl = byId("admin-project-settings-status");
          var projId = sel ? sel.value : "";
          var newName = nameInput ? nameInput.value.trim() : "";
          if (!projId || !newName || newName.length > 200) {
            if (statusEl) statusEl.textContent = "Select a repository and enter a display name (1 to 200 characters).";
            return;
          }
          var updated = await edgePost("account-register", {
            operation: "project_settings",
            organization_id: ctx.orgId,
            project_id: projId,
            project_name: newName
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (statusEl) statusEl.textContent = "Updated display name for " + updated.project_id + ".";
          await refreshActiveOrganization();
        });
      }

      var contributorSelect = byId("admin-contributor-project");
      var contributorStatus = byId("admin-contributor-status");
      var approveContributor = byId("admin-approve-contributor");
      var moreContributors = byId("admin-more-contributors");
      if (contributorSelect) contributorSelect.onchange = withOrgLock(function (ctx) {
        if (contributorStatus) contributorStatus.textContent = "";
        return loadContributorApprovals(ctx);
      });
      if (moreContributors) moreContributors.onclick = withOrgLock(function (ctx) {
        if (contributorCursor) return loadContributorApprovals(ctx, contributorCursor);
      });
      if (approveContributor) approveContributor.onclick = withOrgLock(async function (ctx) {
        var input = byId("admin-contributor-login");
        var login = input ? input.value.trim().replace(/^@/, "") : "";
        var projectId = contributorSelect ? contributorSelect.value : "";
        if (!projectId || !/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(login)) {
          if (contributorStatus) contributorStatus.textContent = "Select a repository and enter a valid GitHub username.";
          return;
        }
        var confirmed = await requestConfirm("Approve repository access",
          "Reserve one purchased seat for @" + login + " on " + resolveProjectLabel(projectId) + "?");
        if (!confirmed || !isActiveContext(ctx) || contributorSelect.value !== projectId) return;
        if (!pendingContributorApproval || pendingContributorApproval.projectId !== projectId || pendingContributorApproval.login !== login) {
          pendingContributorApproval = { projectId: projectId, login: login, requestId: makeRequestId() };
        }
        var request = {
          operation: "approve", organization_id: ctx.orgId, project_id: projectId, github_login: login,
          request_id: pendingContributorApproval.requestId
        };
        if (inMemoryProviderToken) request.provider_token = inMemoryProviderToken;
        var body = await edgePost("contributor-approvals", request, orgReqOpts(ctx));
        if (!isActiveContext(ctx) || contributorSelect.value !== projectId) return;
        pendingContributorApproval = null;
        if (contributorStatus) contributorStatus.textContent = {
          pending: "Approval reserved. Access activates when the contributor signs in with GitHub.",
          assigned: "Repository access is assigned.",
          capacity_blocked: "No purchased seat is available to reserve.",
          revoked: "This approval was revoked. Submit a new approval to restore access."
        }[body.status] || "Approval could not be confirmed.";
        if (input && ["pending", "assigned"].includes(body.status)) input.value = "";
        await loadContributorApprovals(ctx);
      });

      var assignBtn = byId("admin-assign-seat-btn");
      if (assignBtn) {
        assignBtn.onclick = withOrgLock(async function (ctx) {
          var projSel = byId("admin-assign-project-select");
          var memSel = byId("admin-assign-member-select");
          var roleSel = byId("admin-assign-seat-role");
          var statusEl = byId("admin-seat-assign-status");
          var assignPayload = {
            action: "assign",
            organization_id: ctx.orgId,
            project_id: projSel ? projSel.value : "",
            account_id: memSel ? memSel.value : ""
          };
          if (roleSel && roleSel.value === "overseer") assignPayload.seat_role = "overseer";
          await edgePost("billing-manage", assignPayload, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (statusEl) statusEl.textContent = "Seat assigned.";
          await refreshActiveOrganization();
        });
      }

      var revokeSeatAssignBtn = byId("admin-revoke-seat-btn");
      if (revokeSeatAssignBtn) {
        revokeSeatAssignBtn.onclick = withOrgLock(async function (ctx) {
          var projSel = byId("admin-assign-project-select");
          var memSel = byId("admin-assign-member-select");
          var statusEl = byId("admin-seat-assign-status");
          var ok = await requestConfirm("Remove repository seat", "Revoke this member's contributor seat for " + (projSel ? projSel.value : "this repository") + "?");
          if (!ok) return;
          await edgePost("billing-manage", {
            action: "revoke",
            organization_id: ctx.orgId,
            project_id: projSel ? projSel.value : "",
            account_id: memSel ? memSel.value : ""
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (statusEl) statusEl.textContent = "Repository seat removed.";
          await refreshActiveOrganization();
        });
      }

      var bindResBtn = byId("admin-bind-reservation-btn");
      if (bindResBtn) {
        bindResBtn.onclick = withOrgLock(async function (ctx) {
          var projSel = byId("admin-bind-project-select");
          var resSel = byId("admin-bind-reservation-select");
          var statusEl = byId("admin-bind-reservation-status");
          var projId = projSel ? projSel.value : "";
          var resId = resSel ? resSel.value : "";
          if (!projId || !resId) {
            if (statusEl) statusEl.textContent = "Select an enrolled repository and an available reservation.";
            return;
          }
          var bound = await edgePost("billing-manage", {
            action: "bind_reservation",
            organization_id: ctx.orgId,
            project_id: projId,
            reservation_id: resId,
            request_id: makeRequestId()
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (statusEl) {
            statusEl.textContent = "Bound " + (bound.capacity_added || 1) + " reserved seats to " + resolveProjectLabel(projId) + ".";
          }
          await refreshActiveOrganization();
        });
      }

      var savePolBtn = byId("admin-save-policy-btn");
      if (savePolBtn) {
        savePolBtn.onclick = withOrgLock(async function (ctx) {
          var projSel = byId("admin-policy-project-select");
          var modeSel = byId("admin-policy-mode-select");
          var statusEl = byId("admin-policy-status");
          var projId = projSel ? projSel.value : "";
          var mode = modeSel ? modeSel.value : "manual_admin_only";
          if (!projId) {
            if (statusEl) statusEl.textContent = "Select a repository first.";
            return;
          }
          var updated = await edgePost("billing-manage", {
            action: "set_access_policy",
            organization_id: ctx.orgId,
            project_id: projId,
            assignment_mode: mode
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (statusEl) {
            statusEl.textContent = "Policy updated to " + (updated.assignment_mode === "approved_members_auto_claim" ? "approved members auto-claim" : "manual admin approval") + ".";
          }
          await refreshActiveOrganization();
        });
      }

      var nextMembersBtn = byId("admin-next-members-btn");
      if (nextMembersBtn) nextMembersBtn.onclick = withOrgLock(function (ctx) { return memberCursor === null ? undefined : loadMembers(ctx, memberCursor); });

      var inviteBtn = byId("admin-invite-btn");
      if (inviteBtn) {
        inviteBtn.onclick = withOrgLock(async function (ctx) {
          var ghInput = byId("admin-invite-github-input");
          var recipientInput = byId("admin-invite-recipient");
          var statusEl = byId("admin-invitations-status");
          var ghLogin = ghInput ? ghInput.value.trim().replace(/^@/, "") : "";
          var recipientUuid = recipientInput ? recipientInput.value.trim() : "";

          var reqBody;
          if (ghLogin) {
            if (ghLogin.length > 100 || /[\s\u0000-\u001f\u007f/]/.test(ghLogin) || ghLogin === "." || ghLogin === "..") {
              if (statusEl) statusEl.textContent = "Enter a valid GitHub username.";
              return;
            }
            reqBody = {
              operation: "invite",
              organization_id: ctx.orgId,
              recipient_provider: "github",
              recipient_provider_login: ghLogin
            };
            if (inMemoryProviderToken) reqBody.provider_token = inMemoryProviderToken;
          } else if (recipientUuid) {
            if (!flow.UUID_PATTERN.test(recipientUuid)) {
              if (statusEl) statusEl.textContent = "Enter a valid Darkmatter Account ID or GitHub username.";
              return;
            }
            reqBody = {
              operation: "invite",
              organization_id: ctx.orgId,
              recipient_account_id: recipientUuid
            };
          } else {
            if (statusEl) statusEl.textContent = "Enter a teammate's GitHub username.";
            return;
          }

          var res = await edgePost("account-register", reqBody, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (ghInput) ghInput.value = "";
          if (recipientInput) recipientInput.value = "";
          var safeUrl = validateInvitationUrl(res.invitation_url);
          createdInvitation = { url: safeUrl, id: res.invitation_id };
          var copyBox = byId("admin-invitation-copy-box");
          var linkInput = byId("admin-invitation-link");
          if (linkInput) linkInput.value = safeUrl;
          if (copyBox) copyBox.hidden = false;
          if (statusEl) statusEl.textContent = "Invitation ready. Share this single-use link with your teammate.";
          await loadInvitations(ctx);
        });
      }

      var copyInvBtn = byId("admin-copy-invitation-btn");
      if (copyInvBtn) {
        copyInvBtn.onclick = function () {
          if (!createdInvitation || typeof navigator === "undefined" || !navigator.clipboard) return;
          navigator.clipboard.writeText(createdInvitation.url).then(function () {
            var invStatus = byId("admin-invitations-status");
            if (invStatus) invStatus.textContent = "Invitation link copied.";
            copyInvBtn.textContent = "Copied";
            clearCopyInviteResetTimer();
            copyInviteResetTimer = setTimeoutFn(function () {
              copyInviteResetTimer = null;
              if (copyInvBtn.textContent === "Copied") copyInvBtn.textContent = "Copy";
            }, 1800);
          }).catch(function () {});
        };
      }

      var moreInvBtn = byId("admin-more-invitations-btn");
      if (moreInvBtn) moreInvBtn.onclick = withOrgLock(function (ctx) { return invitationCursor === null ? undefined : loadInvitations(ctx, invitationCursor); });

      function selectedDelegateMemberId() {
        var sel = byId("admin-delegate-member-select");
        return sel ? String(sel.value || "").trim() : "";
      }

      var grantAdminBtn = byId("admin-grant-admin-btn");
      if (grantAdminBtn) {
        grantAdminBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-delegation-status");
          var targetUuid = selectedDelegateMemberId();
          if (!flow.UUID_PATTERN.test(targetUuid)) {
            if (statusEl) statusEl.textContent = "Select an organization member first.";
            return;
          }
          try {
            await edgePost("org-admins", {
              operation: "grant",
              organization_id: ctx.orgId,
              member_account_id: targetUuid,
              role: "admin",
              expected_revision: adminRevision
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            if (statusEl) statusEl.textContent = "Administrator role granted.";
            await loadAdminDelegation(ctx);
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              if (statusEl) statusEl.textContent = "Admin list updated elsewhere; refreshing…";
              await loadAdminDelegation(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not grant admin role (" + (error && error.message ? error.message : "error") + ").";
          }
        });
      }

      var inviteAdminBtn = byId("admin-invite-admin-btn");
      if (inviteAdminBtn) {
        inviteAdminBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-delegation-status");
          var targetUuid = selectedDelegateMemberId();
          if (!flow.UUID_PATTERN.test(targetUuid)) {
            if (statusEl) statusEl.textContent = "Select a member first.";
            return;
          }
          try {
            await edgePost("org-admins", {
              operation: "invite",
              organization_id: ctx.orgId,
              recipient_account_id: targetUuid,
              expected_revision: adminRevision
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            if (statusEl) statusEl.textContent = "Admin invitation sent.";
            await loadAdminDelegation(ctx);
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadAdminDelegation(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not send admin invite.";
          }
        });
      }

      var revokeAdminBtn = byId("admin-revoke-admin-btn");
      if (revokeAdminBtn) {
        revokeAdminBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-delegation-status");
          var targetUuid = selectedDelegateMemberId();
          if (!flow.UUID_PATTERN.test(targetUuid)) {
            if (statusEl) statusEl.textContent = "Select an administrator first.";
            return;
          }
          var ok = await requestConfirm("Revoke administrator role", "Remove organization administrator permissions for this member?");
          if (!ok) return;
          try {
            await edgePost("org-admins", {
              operation: "revoke",
              organization_id: ctx.orgId,
              member_account_id: targetUuid,
              expected_revision: adminRevision
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            if (statusEl) statusEl.textContent = "Administrator role revoked.";
            await loadAdminDelegation(ctx);
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadAdminDelegation(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not revoke admin role.";
          }
        });
      }

      var transferOwnerBtn = byId("admin-transfer-owner-btn");
      if (transferOwnerBtn) {
        transferOwnerBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-delegation-status");
          var targetUuid = selectedDelegateMemberId();
          if (!flow.UUID_PATTERN.test(targetUuid)) {
            if (statusEl) statusEl.textContent = "Select a member to receive primary ownership.";
            return;
          }
          var ok = await requestConfirm("Transfer primary ownership", "Transfer primary organization ownership to the selected member? This change takes effect immediately.");
          if (!ok) return;
          try {
            await edgePost("org-admins", {
              operation: "transfer_ownership",
              organization_id: ctx.orgId,
              member_account_id: targetUuid,
              expected_revision: adminRevision
            }, orgReqOpts(ctx));
          } catch (err) {
            if ((err && (err.name === "AbortError" || err.status === 401)) || isAdminRevocationError(err) || !isActiveContext(ctx)) throw err;
            if (isRevisionConflictError(err)) {
              await loadAdminDelegation(ctx);
              return;
            }
            if (err && (err.message === "not_found" || err.message === "invalid_request")) {
              await edgePost("account-register", {
                operation: "transfer_ownership",
                organization_id: ctx.orgId,
                member_account_id: targetUuid
              }, orgReqOpts(ctx));
            } else {
              throw err;
            }
          }
          if (!isActiveContext(ctx)) return;
          if (statusEl) statusEl.textContent = "Primary ownership transferred.";
          await refreshActiveOrganization();
        });
      }

      var exportTplBtn = byId("admin-export-template-btn");
      if (exportTplBtn) {
        exportTplBtn.onclick = withOrgLock(async function (ctx) {
          var srcSel = byId("admin-template-source-project");
          var dstSel = byId("admin-template-target-org");
          var statusEl = byId("admin-template-status");
          var srcProj = srcSel ? srcSel.value : "";
          var dstOrgId = dstSel ? dstSel.value : "";
          if (!srcProj || !dstOrgId || dstOrgId === ctx.cloudOrgId) {
            if (statusEl) statusEl.textContent = "Choose a source repository and a different destination organization.";
            return;
          }
          var res = await edgePost("policy-templates", {
            operation: "export",
            source_organization_id: ctx.orgId,
            source_project_id: srcProj,
            target_organization_id: dstOrgId
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          exportedTemplate = res.template || res;
          if (statusEl) statusEl.textContent = "Exported policy settings from " + srcProj + ".";
          syncActionStates();
        });
      }

      var previewTplBtn = byId("admin-preview-template-btn");
      if (previewTplBtn) {
        previewTplBtn.onclick = withOrgLock(async function (ctx) {
          var dstProjInput = byId("admin-template-target-project");
          var statusEl = byId("admin-template-status");
          var targetProj = dstProjInput ? dstProjInput.value.trim() : "";
          if (!exportedTemplate || !targetProj) {
            if (statusEl) statusEl.textContent = "Export a policy first and enter a destination repository.";
            return;
          }
          var res = await edgePost("policy-templates", {
            operation: "preview",
            template: exportedTemplate,
            target_project_id: targetProj
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          if (statusEl) statusEl.textContent = "Preview ready (" + (res.status || "valid") + ").";
        });
      }

      var importTplBtn = byId("admin-import-template-btn");
      if (importTplBtn) {
        importTplBtn.onclick = withOrgLock(async function (ctx) {
          var dstProjInput = byId("admin-template-target-project");
          var statusEl = byId("admin-template-status");
          var targetProj = dstProjInput ? dstProjInput.value.trim() : "";
          if (!exportedTemplate || !targetProj) {
            if (statusEl) statusEl.textContent = "Export a policy first and enter a destination repository.";
            return;
          }
          await edgePost("policy-templates", {
            operation: "import",
            template: exportedTemplate,
            target_project_id: targetProj
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          exportedTemplate = null;
          if (statusEl) statusEl.textContent = "Applied policy template to " + targetProj + ".";
          await loadPolicyTemplates(ctx);
        });
      }

      var setRecBtn = byId("admin-set-recovery-contact-btn");
      if (setRecBtn) {
        setRecBtn.onclick = withOrgLock(async function (ctx) {
          var selEl = byId("admin-recovery-contact-select");
          var statusEl = byId("admin-recovery-status");
          var contactUuid = selEl ? selEl.value.trim() : "";
          if (!flow.UUID_PATTERN.test(contactUuid)) {
            if (statusEl) statusEl.textContent = "Select a member to serve as backup recovery contact.";
            return;
          }
          try {
            await edgePost("org-recovery", {
              operation: "set_recovery_contact",
              organization_id: ctx.orgId,
              contact_account_id: contactUuid,
              expected_revision: recoveryRevision
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            if (statusEl) statusEl.textContent = "Backup recovery contact saved.";
            await loadRecoverySection(ctx);
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              if (statusEl) statusEl.textContent = "Recovery settings updated elsewhere; refreshing…";
              await loadRecoverySection(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not save recovery contact.";
          }
        });
      }

      var clearRecBtn = byId("admin-clear-recovery-contact-btn");
      if (clearRecBtn) {
        clearRecBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-recovery-status");
          var ok = await requestConfirm("Clear recovery contact", "Remove the designated backup recovery contact?");
          if (!ok) return;
          try {
            await edgePost("org-recovery", {
              operation: "clear_recovery_contact",
              organization_id: ctx.orgId,
              expected_revision: recoveryRevision
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            if (statusEl) statusEl.textContent = "Cleared backup recovery contact.";
            await loadRecoverySection(ctx);
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadRecoverySection(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not clear recovery contact.";
          }
        });
      }

      var metricSel = byId("admin-limit-metric");
      if (metricSel) metricSel.onchange = syncLimitInputs;

      var saveLimitBtn = byId("admin-save-limit-btn");
      if (saveLimitBtn) {
        saveLimitBtn.onclick = withOrgLock(async function (ctx) {
          var list = limitsSnapshot && Array.isArray(limitsSnapshot.metrics) ? limitsSnapshot.metrics : [];
          var sel = byId("admin-limit-metric");
          var selected = list.find(function (x) { return sel && String(x.metric) === sel.value; }) || list[0];
          var statusEl = byId("admin-limit-save-status");
          if (!selected) return;
          var rawCap = (byId("admin-limit-cap") ? byId("admin-limit-cap").value : "").trim();
          var opLimit = rawCap === "" ? null : Number(rawCap);
          var warnPct = Number(byId("admin-limit-warn") ? byId("admin-limit-warn").value : 80);
          var critPct = Number(byId("admin-limit-crit") ? byId("admin-limit-crit").value : 95);
          var notifyFlags = (byId("admin-notify-warn") && byId("admin-notify-warn").checked ? 1 : 0) |
            (byId("admin-notify-crit") && byId("admin-notify-crit").checked ? 2 : 0) |
            (byId("admin-notify-limit") && byId("admin-notify-limit").checked ? 4 : 0);
          if ((opLimit !== null && (!Number.isSafeInteger(opLimit) || opLimit < 1)) ||
              !Number.isSafeInteger(warnPct) || warnPct < 1 || warnPct > 99 ||
              !Number.isSafeInteger(critPct) || critPct < 2 || critPct > 100 ||
              warnPct >= critPct) {
            if (statusEl) statusEl.textContent = "Enter valid threshold percentages (warning < critical) and optional positive limit.";
            return;
          }
          try {
            var updated = await edgePost("resource-limits", {
              action: "set_limit",
              organization_id: ctx.orgId,
              metric: selected.metric,
              expected_revision: selected.revision || 0,
              operating_limit: opLimit,
              warning_pct: warnPct,
              critical_pct: critPct,
              notify_flags: notifyFlags
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            renderResourceLimits(ctx, updated);
            if (statusEl) statusEl.textContent = "Limit settings saved.";
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              if (statusEl) statusEl.textContent = "Limits updated elsewhere; refreshing…";
              await loadResourceLimits(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not save limit settings.";
          }
        });
      }

      var resetLimitBtn = byId("admin-reset-limit-btn");
      if (resetLimitBtn) {
        resetLimitBtn.onclick = withOrgLock(async function (ctx) {
          var list = limitsSnapshot && Array.isArray(limitsSnapshot.metrics) ? limitsSnapshot.metrics : [];
          var sel = byId("admin-limit-metric");
          var selected = list.find(function (x) { return sel && String(x.metric) === sel.value; }) || list[0];
          var statusEl = byId("admin-limit-save-status");
          if (!selected) return;
          try {
            var updated = await edgePost("resource-limits", {
              action: "reset_limit",
              organization_id: ctx.orgId,
              metric: selected.metric,
              expected_revision: selected.revision || 0
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            renderResourceLimits(ctx, updated);
            if (statusEl) statusEl.textContent = "Reset to included default limit.";
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadResourceLimits(ctx);
              return;
            }
            if (statusEl) statusEl.textContent = "Could not reset limit.";
          }
        });
      }

      function parseAdminOverageCapCents() {
        var capEl = byId("admin-overage-cap-usd");
        var raw = capEl && typeof capEl.value === "string" ? capEl.value.trim() : "";
        if (!/^[1-9][0-9]{0,5}$/.test(raw)) return null;
        var usd = Number(raw);
        if (!Number.isSafeInteger(usd) || usd < 1 || usd > 100000) return null;
        return usd * 100;
      }

      function setOverageSaveFeedback(statusEl, msg, isError) {
        if (!statusEl) return;
        statusEl.textContent = msg || "";
        if (statusEl.classList) statusEl.classList.toggle("is-error", Boolean(isError && msg));
        if (typeof statusEl.setAttribute === "function") {
          statusEl.setAttribute("role", isError ? "alert" : "status");
        }
      }

      async function rereadAndVerifyOveragePolicy(ctx, expected, statusEl, successMessage) {
        try {
          var fresh = await edgePost("resource-limits", {
            action: "status",
            organization_id: ctx.orgId
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return false;
          renderResourceLimits(ctx, fresh);
          var ovg = fresh && fresh.paid_overages && typeof fresh.paid_overages === "object" ? fresh.paid_overages : null;
          if (!ovg || (typeof ovg.opted_in !== "boolean" && typeof ovg.enabled !== "boolean")) {
            setOverageSaveFeedback(statusEl, "Spend protection policy could not be confirmed after save (server policy missing). Refresh usage to recheck.", true);
            setStatus("Spend protection policy could not be confirmed after save. Refresh usage to recheck.", true);
            return false;
          }
          var actualActive = ovg.opted_in === true || ovg.enabled === true;
          var actualCap = ovg.monthly_spend_cap_cents !== undefined ? ovg.monthly_spend_cap_cents : ovg.spending_ceiling_cents;
          var activeMismatch = actualActive !== expected.active;
          var capMismatch = Boolean(expected.active && Number.isSafeInteger(expected.capCents) && actualCap !== expected.capCents);
          if (activeMismatch || capMismatch) {
            var expectedDesc = expected.active ? ("active with " + formatCents(expected.capCents) + " cap") : "disabled ($0 exposure)";
            var actualDesc = actualActive ? ("active with " + formatCents(actualCap) + " cap") : "disabled ($0 exposure)";
            var mismatchMsg = "Spend protection policy mismatch: could not be confirmed after save (server reported " + actualDesc + " instead of " + expectedDesc + "). Refresh usage before retrying.";
            setOverageSaveFeedback(statusEl, mismatchMsg, true);
            setStatus(mismatchMsg, true);
            return false;
          }
          setOverageSaveFeedback(statusEl, successMessage, false);
          return true;
        } catch (rereadErr) {
          if ((rereadErr && (rereadErr.name === "AbortError" || rereadErr.status === 401)) || isAdminRevocationError(rereadErr) || !isActiveContext(ctx)) {
            throw rereadErr;
          }
          var failMsg = "Spend protection policy could not be confirmed after save because reloading policy failed. Refresh usage to verify before retrying.";
          setOverageSaveFeedback(statusEl, failMsg, true);
          setStatus(failMsg, true);
          return false;
        }
      }

      var overagesEnableBtn = byId("admin-overages-enable-btn");
      if (overagesEnableBtn) {
        overagesEnableBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-overage-save-status");
          if (overagePolicyState.status !== "verified" || overagePolicyState.orgId !== ctx.cloudOrgId) {
            setOverageSaveFeedback(statusEl, "Spend protection policy must load cleanly before changing overage settings.", true);
            return;
          }
          var termsEl = byId("admin-overage-terms-accept");
          var capCents = parseAdminOverageCapCents();
          if (capCents === null) {
            setOverageSaveFeedback(statusEl, "Enter a valid monthly spend cap in whole USD ($1 to $100,000).", true);
            return;
          }
          if (!termsEl || termsEl.checked !== true) {
            setOverageSaveFeedback(statusEl, "Accept the V7 paid compute and storage overage terms before enabling.", true);
            return;
          }
          var rev = limitsSnapshot && limitsSnapshot.paid_overages ? limitsSnapshot.paid_overages.revision : undefined;
          try {
            var updated = await edgePost("billing-overage-policy", Object.assign({
              action: "enable",
              organization_id: ctx.orgId,
              monthly_spend_cap_cents: capCents,
              accepted_terms: true,
              terms_version: "v7_2026_11_18"
            }, Number.isSafeInteger(rev) ? { expected_revision: rev } : {}), orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            renderResourceLimits(ctx, updated);
            await rereadAndVerifyOveragePolicy(ctx, { active: true, capCents: capCents }, statusEl,
              "Enabled paid overages with " + formatCents(capCents) + " monthly spend cap.");
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadResourceLimits(ctx);
              return;
            }
            setOverageSaveFeedback(statusEl, "Could not enable paid overages.", true);
          }
        });
      }

      var overagesUpdateCapBtn = byId("admin-overages-update-cap-btn");
      if (overagesUpdateCapBtn) {
        overagesUpdateCapBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-overage-save-status");
          if (overagePolicyState.status !== "verified" || overagePolicyState.orgId !== ctx.cloudOrgId) {
            setOverageSaveFeedback(statusEl, "Spend protection policy must load cleanly before changing overage settings.", true);
            return;
          }
          var capCents = parseAdminOverageCapCents();
          if (capCents === null) {
            setOverageSaveFeedback(statusEl, "Enter a valid monthly spend cap in whole USD ($1 to $100,000).", true);
            return;
          }
          var rev = limitsSnapshot && limitsSnapshot.paid_overages ? limitsSnapshot.paid_overages.revision : undefined;
          try {
            var updated = await edgePost("billing-overage-policy", Object.assign({
              action: "update_cap",
              organization_id: ctx.orgId,
              monthly_spend_cap_cents: capCents
            }, Number.isSafeInteger(rev) ? { expected_revision: rev } : {}), orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            renderResourceLimits(ctx, updated);
            await rereadAndVerifyOveragePolicy(ctx, { active: true, capCents: capCents }, statusEl,
              "Updated monthly spend cap to " + formatCents(capCents) + ".");
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadResourceLimits(ctx);
              return;
            }
            setOverageSaveFeedback(statusEl, "Could not update monthly spend cap.", true);
          }
        });
      }

      var overagesRevokeBtn = byId("admin-overages-revoke-btn");
      if (overagesRevokeBtn) {
        overagesRevokeBtn.onclick = withOrgLock(async function (ctx) {
          var statusEl = byId("admin-overage-save-status");
          if (overagePolicyState.status !== "verified" || overagePolicyState.orgId !== ctx.cloudOrgId) {
            setOverageSaveFeedback(statusEl, "Spend protection policy must load cleanly before changing overage settings.", true);
            return;
          }
          var ok = await requestConfirm("Disable paid overages", "Restore $0 paid-overage protection immediately?");
          if (!ok) return;
          var rev = limitsSnapshot && limitsSnapshot.paid_overages ? limitsSnapshot.paid_overages.revision : undefined;
          try {
            var updated = await edgePost("billing-overage-policy", Object.assign({
              action: "revoke",
              organization_id: ctx.orgId
            }, Number.isSafeInteger(rev) ? { expected_revision: rev } : {}), orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            renderResourceLimits(ctx, updated);
            await rereadAndVerifyOveragePolicy(ctx, { active: false }, statusEl,
              "Paid overages disabled ($0 exposure restored).");
          } catch (error) {
            if ((error && (error.name === "AbortError" || error.status === 401)) || isAdminRevocationError(error) || !isActiveContext(ctx)) throw error;
            if (isRevisionConflictError(error)) {
              await loadResourceLimits(ctx);
              return;
            }
            setOverageSaveFeedback(statusEl, "Could not disable paid overages.", true);
          }
        });
      }

      var portalBtn = byId("admin-billing-portal-btn");
      if (portalBtn) {
        portalBtn.onclick = withOrgLock(async function (ctx) {
          var detailEl = byId("admin-billing-detail");
          var res;
          try {
            res = await edgePost("billing-portal", { organization_id: ctx.orgId }, orgReqOpts(ctx));
          } catch (error) {
            var errCode = error && typeof error.message === "string" ? error.message : "";
            if (errCode === "billing_not_configured" || errCode === "billing_portal_conflict") {
              var unavailableMsg = "External payment portal is not available for this organization.";
              if (detailEl) detailEl.textContent = unavailableMsg;
              setStatus(unavailableMsg, false);
              return;
            }
            throw error;
          }
          if (!isActiveContext(ctx)) return;
          if (!res || !flow.isAllowedCheckoutUrl(res.portal_url)) {
            if (detailEl) detailEl.textContent = "Rejected untrusted billing portal redirect.";
            throw new Error("invalid_response");
          }
          navigateFn(res.portal_url);
        });
      }

      var cancelOrderBtn = byId("admin-cancel-order-btn");
      if (cancelOrderBtn) {
        cancelOrderBtn.onclick = withOrgLock(async function (ctx) {
          if (!pendingBillingOrder || !pendingBillingOrder.order_id) return;
          var ok = await requestConfirm("Cancel pending billing change", "Cancel the pending subscription update?");
          if (!ok) return;
          await edgePost("billing-manage", {
            action: "order_cancel",
            organization_id: ctx.orgId,
            order_id: pendingBillingOrder.order_id
          }, orgReqOpts(ctx));
          if (!isActiveContext(ctx)) return;
          invalidateOrgBillingState(ctx.orgId, "order_cancel");
          await loadBillingSection(ctx);
        });
      }

      var usageRefreshBtn = byId("admin-usage-refresh-btn");
      if (usageRefreshBtn) {
        usageRefreshBtn.onclick = withOrgLock(async function (ctx) {
          await loadResourceLimits(ctx);
        });
      }

      var undoCancelBtn = byId("admin-billing-undo-cancel-btn");
      if (undoCancelBtn) {
        undoCancelBtn.onclick = withOrgLock(async function (ctx) {
          var detailEl = byId("admin-billing-detail");
          var res;
          try {
            res = await edgePost("billing-portal", { organization_id: ctx.orgId }, orgReqOpts(ctx));
          } catch (error) {
            var msg = "Could not open Manage Subscription to undo cancellation right now.";
            if (detailEl) detailEl.textContent = msg;
            setStatus(msg, true);
            return;
          }
          if (!isActiveContext(ctx)) return;
          if (!res || !flow.isAllowedCheckoutUrl(res.portal_url)) {
            if (detailEl) detailEl.textContent = "Rejected untrusted billing portal redirect.";
            throw new Error("invalid_response");
          }
          navigateFn(res.portal_url);
        });
      }

      var resubscribeBtn = byId("admin-billing-resubscribe-btn");
      if (resubscribeBtn) {
        resubscribeBtn.onclick = function () {
          if (!activeOrg) return;
          var activeOrgId = activeOrg.id || null;
          var activeCloudOrgId = typeof activeOrg.cloud_org_id === "string"
            ? activeOrg.cloud_org_id.toLowerCase()
            : (typeof activeOrgId === "string" ? activeOrgId.toLowerCase() : null);
          var seenSlugs = new Set();
          var existingSlugs = [];
          function addCandidateProject(p, requireOrgMatch) {
            if (!p || typeof p !== "object") return;
            if (requireOrgMatch && activeOrgId) {
              var pOrg = p.organization_id || null;
              var pCloud = typeof p.cloud_org_id === "string" ? p.cloud_org_id.toLowerCase() : null;
              var matches = (pOrg && pOrg === activeOrgId) ||
                (pCloud && activeCloudOrgId && pCloud === activeCloudOrgId) ||
                (typeof pOrg === "string" && activeCloudOrgId && pOrg.toLowerCase() === activeCloudOrgId);
              if (!matches) return;
            }
            var raw = p.github_slug || p.scm_slug || p.repository || p.name || p.project_id || "";
            if (typeof raw !== "string") return;
            var cleaned = raw.trim().replace(/^(?:github|gitlab|bitbucket):/i, "");
            if (cleaned.indexOf("/") === -1) return;
            var key = cleaned.toLowerCase();
            if (seenSlugs.has(key)) return;
            seenSlugs.add(key);
            existingSlugs.push(cleaned);
          }
          for (var rp = 0; rp < orgProjects.length; rp++) addCandidateProject(orgProjects[rp], false);
          if (accountSnapshot && Array.isArray(accountSnapshot.project_details)) {
            for (var pd = 0; pd < accountSnapshot.project_details.length; pd++) addCandidateProject(accountSnapshot.project_details[pd], true);
          }
          if (accountSnapshot && Array.isArray(accountSnapshot.projects)) {
            for (var ap = 0; ap < accountSnapshot.projects.length; ap++) addCandidateProject(accountSnapshot.projects[ap], true);
          }
          openOnboardingDrawer({
            step: "verify",
            repo: existingSlugs.join("\n"),
            embedInSettings: settingsDrawerOpen,
            source: "admin"
          });
          onboardingState.organizationId = activeOrg.id;
          setOnboardingStatus("Resubscribing organization " + orgDisplayName(activeOrg) + ". Your existing organization and membership are reused with zero duplicate workspace creation.", false);
        };
      }

      var repoTeleRefreshBtn = byId("admin-repo-telemetry-refresh-btn");
      if (repoTeleRefreshBtn) {
        repoTeleRefreshBtn.onclick = function () {
          refreshWorkspaceSyncState(selectedRepoProjectId).catch(function () {});
        };
      }
      var firstSyncRefreshBtn = byId("dm-first-sync-refresh-btn");
      if (firstSyncRefreshBtn) {
        firstSyncRefreshBtn.onclick = function () {
          refreshWorkspaceSyncState(selectedRepoProjectId).catch(function () {});
        };
      }

      function bindReceiptCopyButton(btnId, textId, statusId) {
        var btn = byId(btnId);
        var txtEl = byId(textId);
        var stEl = byId(statusId);
        if (!btn || !txtEl) return;
        if (flowOk && typeof flow.bindPromptCopy === "function") {
          flow.bindPromptCopy(btn, txtEl, stEl, "Redacted diagnostic receipt copied.");
        } else {
          btn.onclick = function () {
            var val = txtEl.textContent || "";
            if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              navigator.clipboard.writeText(val).then(function () {
                if (stEl) stEl.textContent = "Redacted diagnostic receipt copied.";
              }).catch(function () {
                if (stEl) stEl.textContent = "Select and copy the receipt text above.";
              });
            } else if (stEl) {
              stEl.textContent = "Redacted diagnostic receipt ready.";
            }
          };
        }
      }
      bindReceiptCopyButton("dm-onboard-poll-support-copy-btn", "dm-onboard-poll-support-text", "dm-onboard-poll-support-copy-status");
      bindReceiptCopyButton("admin-support-receipt-copy-btn", "admin-support-receipt-text", "admin-support-receipt-copy-status");
      bindReceiptCopyButton("admin-account-support-copy-btn", "admin-account-support-receipt-text", "admin-account-support-copy-status");

      if (flowOk && typeof flow.bindPromptCopy === "function") {
        flow.bindPromptCopy(
          byId("admin-repo-init-copy-btn"), byId("admin-repo-init-code"), byId("admin-repo-init-copy-status"), "Command copied."
        );
        flow.bindPromptCopy(
          byId("admin-auth-agent-prompt-copy"), byId("admin-auth-agent-prompt"), byId("admin-auth-agent-prompt-status")
        );
        flow.bindPromptCopy(
          byId("admin-auth-install-copy"), byId("admin-auth-install-code"), byId("admin-auth-install-status"), "Command copied."
        );
        flow.bindPromptCopy(
          byId("dm-onboard-init-copy-btn"), byId("dm-onboard-init-code"), byId("dm-onboard-init-copy-status"), "Command copied."
        );
        flow.bindPromptCopy(
          byId("dm-onboard-cli-copy-btn"), byId("dm-onboard-cli-code"), byId("dm-onboard-cli-copy-status"), "Commands copied."
        );
      }

      var openAddUserBtn = byId("admin-open-add-user-btn");
      if (openAddUserBtn) openAddUserBtn.onclick = function () { openAddUserModal(selectedRepoProjectId); };
      var openOverseerBtn = byId("admin-open-add-overseer-btn");
      if (openOverseerBtn) openOverseerBtn.onclick = function () { openAddUserModal(selectedRepoProjectId, "overseer"); };
      var repoAddCapBtn = byId("admin-repo-add-capacity-btn");
      if (repoAddCapBtn) repoAddCapBtn.onclick = function () { openAddUserModal(selectedRepoProjectId); };
      var openAddRepoBtn = byId("admin-open-add-repo-btn");
      if (openAddRepoBtn) openAddRepoBtn.onclick = function () { openAddRepoModal(); };
      var emptyAddRepoBtn = byId("admin-empty-add-repo-btn");
      if (emptyAddRepoBtn) emptyAddRepoBtn.onclick = function () { openAddRepoModal(); };
      var billingAddRepoBtn = byId("admin-billing-add-repo-btn");
      if (billingAddRepoBtn) billingAddRepoBtn.onclick = function () { openAddRepoModal(); };
      var billingRelinquishBtn = byId("admin-billing-relinquish-seats-btn");
      if (billingRelinquishBtn) billingRelinquishBtn.onclick = function () { openRelinquishSeatsModal(selectedRepoProjectId); };
      var repoRelinquishBtn = byId("admin-repo-relinquish-seats-btn");
      if (repoRelinquishBtn) repoRelinquishBtn.onclick = function () { openRelinquishSeatsModal(selectedRepoProjectId); };
      var expRelinquishRepoSel = byId("admin-exp-relinquish-repo");
      if (expRelinquishRepoSel) {
        expRelinquishRepoSel.onchange = function () {
          if (expState.mode === "relinquish_seats") {
            syncRelinquishSeatsTargetDefault();
            recomputeRelinquishSeatsPlan(true).catch(function () {});
          }
        };
      }
      var expRelinquishRoleSel = byId("admin-exp-relinquish-role");
      if (expRelinquishRoleSel) {
        expRelinquishRoleSel.onchange = function () {
          if (expState.mode === "relinquish_seats") {
            syncRelinquishSeatsTargetDefault();
            recomputeRelinquishSeatsPlan(true).catch(function () {});
          }
        };
      }
      var expRelinquishTargetInput = byId("admin-exp-relinquish-target");
      if (expRelinquishTargetInput) {
        expRelinquishTargetInput.oninput = function () {
          if (expState.mode === "relinquish_seats") recomputeRelinquishSeatsPlan(false).catch(function () {});
        };
        expRelinquishTargetInput.onchange = function () {
          if (expState.mode === "relinquish_seats") recomputeRelinquishSeatsPlan(true).catch(function () {});
        };
      }
      var expCloseBtn = byId("admin-exp-close-btn");
      if (expCloseBtn) expCloseBtn.onclick = function () { closeExpansionModal(); };
      var expCancelBtn = byId("admin-exp-cancel-btn");
      if (expCancelBtn) expCancelBtn.onclick = function () {
        clearPendingRepoConsentDrafts();
        closeExpansionModal();
      };
      var expUsersInput = byId("admin-exp-users-input");
      if (expUsersInput) {
        expUsersInput.oninput = function () { recomputeAddUserPlan(false).catch(function () {}); };
        expUsersInput.onchange = function () { recomputeAddUserPlan(true).catch(function () {}); };
      }
      var expSeatRoleSel = byId("admin-exp-seat-role");
      if (expSeatRoleSel) {
        expSeatRoleSel.onchange = function () {
          if (expState.mode === "add_user") recomputeAddUserPlan(true).catch(function () {});
        };
      }
      var expCadenceSel = byId("admin-exp-cadence");
      if (expCadenceSel) {
        expCadenceSel.onchange = function () {
          if (expState.mode === "add_user") recomputeAddUserPlan(true).catch(function () {});
          else if (expState.mode === "add_repo") quoteModalVerifiedRepos().catch(function () {});
        };
      }
      var expPrepaidConsent = byId("admin-exp-prepaid24m-consent");
      if (expPrepaidConsent) {
        expPrepaidConsent.onchange = function () {
          var q = expState.quote;
          var cadence = selectedPurchaseCadence(byId("admin-exp-cadence"));
          var role = expState.seatRole === "overseer" ? "overseer" : "contributor";
          var qty = q && q.quantity ? q.quantity : Math.max(1, expState.neededSeats || 1);
          syncPrepaid24mConsentUI("admin-exp", cadence, role, qty, byId("admin-exp-submit-btn"), Boolean(q && q.quote_id && !expState.submitBusy));
        };
      }
      var expVerifyBtn = byId("admin-exp-verify-btn");
      if (expVerifyBtn) expVerifyBtn.onclick = function () { verifyModalRepos().catch(function () {}); };
      var expGhAuthBtn = byId("admin-exp-gh-auth-btn");
      if (expGhAuthBtn) expGhAuthBtn.onclick = function () { beginAuth("github", "sign_in", true).catch(function () { setExpStatus("Could not open GitHub authorization.", true); }); };
      var expSubmitBtn = byId("admin-exp-submit-btn");
      if (expSubmitBtn) expSubmitBtn.onclick = function () { submitExpansionModal().catch(function () {}); };
      var expRetryUnresolvedBtn = byId("admin-exp-retry-unresolved-btn");
      if (expRetryUnresolvedBtn) expRetryUnresolvedBtn.onclick = function () { return retryExpansionBatchUnresolved(); };
      var pendingBatchRetryBtn = byId("admin-pending-batch-retry-btn");
      if (pendingBatchRetryBtn) pendingBatchRetryBtn.onclick = function () { return retryPendingPostCheckoutBatch(); };

      var dropRepoBtn = byId("admin-drop-repo-btn");
      if (dropRepoBtn) {
        dropRepoBtn.onclick = function () {
          var panel = byId("admin-drop-repo-confirm-panel");
          var noticeEl = byId("admin-drop-repo-notice");
          var statusEl = byId("admin-drop-repo-status");
          var proj = orgProjects.find(function (p) { return p.project_id === selectedRepoProjectId; });
          var label = proj ? (proj.name || proj.project_id) : "this repository";
          if (noticeEl) {
            noticeEl.textContent = "Dropping " + label + " immediately revokes Darkmatter access for all assigned users. Active-month billing continues through the end of your current period with no mid-cycle refund, and your seat count will automatically drop at next renewal.";
          }
          if (statusEl) statusEl.textContent = "";
          if (panel) panel.hidden = false;
        };
      }
      var dropRepoCancelBtn = byId("admin-drop-repo-cancel-btn");
      if (dropRepoCancelBtn) {
        dropRepoCancelBtn.onclick = function () {
          var panel = byId("admin-drop-repo-confirm-panel");
          var statusEl = byId("admin-drop-repo-status");
          if (panel) panel.hidden = true;
          if (statusEl) statusEl.textContent = "";
        };
      }
      var dropRepoConfirmBtn = byId("admin-drop-repo-confirm-btn");
      if (dropRepoConfirmBtn) {
        dropRepoConfirmBtn.onclick = withOrgLock(async function (ctx) {
          var targetId = selectedRepoProjectId;
          if (!targetId) return;
          var panel = byId("admin-drop-repo-confirm-panel");
          var statusEl = byId("admin-drop-repo-status");
          try {
            await edgePost("billing-manage", {
              action: "drop_repository",
              organization_id: ctx.orgId,
              project_id: targetId
            }, orgReqOpts(ctx));
            if (!isActiveContext(ctx)) return;
            invalidateOrgBillingState(ctx.orgId, "drop_repository");
            if (panel) panel.hidden = true;
            selectedRepoProjectId = "";
            if (accountSnapshot && Array.isArray(accountSnapshot.projects)) {
              accountSnapshot.projects = accountSnapshot.projects.filter(function (p) { return p && p.project_id !== targetId; });
            }
            var msg = "Repository dropped. Active-month billing continues through the end of your current period with no mid-cycle refund; seat count updates at next renewal.";
            if (statusEl) statusEl.textContent = msg;
            setStatus(msg, false);
            await refreshActiveOrganization();
          } catch (error) {
            if (!isActiveContext(ctx)) return;
            var ref = formatSupportRef(error, null);
            if (statusEl) statusEl.textContent = "Could not drop repository." + (ref ? " " + ref : "");
          }
        });
      }
    }

    function renderTeamSharingDisclosure(host, launchUrl) {
      var panel = doc.createElement("section");
      panel.className = "ds-card dm-glass-card admin-narrow-card dm-centered-overlay";
      panel.setAttribute("aria-labelledby", "team-sharing-title");

      var title = doc.createElement("h1");
      title.id = "team-sharing-title";
      title.className = "ds-title";
      title.tabIndex = -1;
      title.textContent = "Share with your team";

      var description = doc.createElement("p");
      description.className = "ds-copy";
      description.textContent = "Personal work is free. With Darkmatter Pro, you pay for access to your team’s hosted workspace. Teammates and their agents can see the same tasks, decisions, and verification history.";

      var sampleTitle = doc.createElement("h2");
      sampleTitle.className = "ds-section-title";
      sampleTitle.textContent = "Sample project";

      var example = doc.createElement("p");
      example.className = "ds-copy";
      example.textContent = "A teammate finds the decision to use UTC for imported timestamps and sees that the timezone test passed on Revision B.";

      var next = doc.createElement("button");
      next.id = "team-sharing-options";
      next.type = "button";
      next.className = "ds-btn ds-btn-primary";
      next.style.minHeight = "44px";
      next.textContent = "View team options";
      var workspace = Array.from(host.childNodes);
      next.onclick = function () {
        if (winLocation.href !== launchUrl && winLocation.href !== siteOrigin() + "/darkmatter/") return;
        next.onclick = null;
        host.replaceChildren.apply(host, workspace);
        teamSharingDisclosureOpen = false;
        requestedTeamOptions = true;
        return init();
      };

      [title, description, sampleTitle, example, teamSeatExample(), next].forEach(function (child) { panel.appendChild(child); });
      teamSharingDisclosureOpen = true;
      host.replaceChildren(panel);
      title.focus();
    }

    async function init() {
      if (flowOk) {
        var coherence = flow.checkPageCoherence({
          document: doc,
          requiredIds: ["admin-auth-gate", "admin-denied-panel", "admin-workspace", "admin-status"]
        });
        if (!coherence.ok) {
          skewBlocked = true;
          skewReason = coherence.reason || "html_js_skew";
        }
      }
      if (skewBlocked) {
        if (flowOk) {
          flow.scrubSensitiveLocation(winLocation, winHistory, { stripAllHash: true });
        } else if (winLocation && winHistory && typeof winHistory.replaceState === "function") {
          try { winHistory.replaceState(null, "", "/admin/"); } catch (_) {}
        }
        hideAllProtectedPanels();
        var ghBtn = byId("admin-auth-github");
        var googleBtn = byId("admin-auth-google");
        if (ghBtn) ghBtn.disabled = true;
        if (googleBtn) googleBtn.disabled = true;
        setStatus("A newer version of this page is required (" + (skewReason || "mismatch") + "). Reload to continue.", true);
        return;
      }

      var teamSharingUrl = siteOrigin() + "/darkmatter/#feature=team-sharing";
      if (!requestedTeamOptions && winLocation.href === teamSharingUrl) {
        if (winHistory && typeof winHistory.replaceState === "function") {
          winHistory.replaceState(null, "", "/darkmatter/");
        }
        renderTeamSharingDisclosure(byId("admin-app"), teamSharingUrl);
        return;
      }

      coherenceChannel.announceReady();
      bindWindowEvents();

      var savedTheme = storeGet("ui_theme", 32);
      if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
        applyTheme(savedTheme, false);
      } else {
        applyTheme(currentTheme, false);
      }
      try {
        if (win && typeof win.matchMedia === "function") {
          var colorSchemeMql = win.matchMedia("(prefers-color-scheme: light)");
          if (colorSchemeMql && typeof colorSchemeMql.addEventListener === "function") {
            colorSchemeMql.addEventListener("change", function () {
              if (themePreference === "system") {
                applyTheme("system", false);
              }
            });
          }
        }
      } catch (_) {}
      bindEvents();
      // ZERO-FLASH BOOT (#614): Keep auth-gate and settings drawers hidden until async session resolution completes!
      var bootGate = byId("admin-auth-gate");
      if (bootGate) bootGate.hidden = true;
      var bootSettingsDrawer = byId("admin-settings-drawer");
      if (bootSettingsDrawer) bootSettingsDrawer.hidden = true;
      var bootSettingsView = byId("admin-settings-view");
      if (bootSettingsView) bootSettingsView.hidden = true;
      transitionBootState("resolving_session");
      var mySessionEpoch = ++sessionEpoch;
      resetSessionAbortController();
      try {
        await processIncomingUrlAndSession(mySessionEpoch);
      } catch (error) {
        if (error && error.name === "AbortError") return;
        if (mySessionEpoch !== sessionEpoch) return;
        requestedTeamOptions = false;
        transitionBootState("recoverable_unavailable");
        try { syncAuthGateUi(); } catch (_) {}
        var initRef = formatSupportRef(error, null);
        setStatus("Could not load Darkmatter." + (initRef ? " " + initRef : ""), true);
      } finally {
        clearBootPillTimer();
      }
    }

    return {
      init: init,
      beginAuth: beginAuth,
      selectTab: selectTab,
      openSettingsDrawer: openSettingsDrawer,
      closeSettingsDrawer: closeSettingsDrawer,
      openOnboardingDrawer: openOnboardingDrawer,
      closeOnboardingDrawer: closeOnboardingDrawer,
      verifyOnboardingRepos: verifyOnboardingRepos,
      quoteOnboardingRepos: quoteOnboardingRepos,
      submitOnboardingCheckout: submitOnboardingCheckout,
      openAddUserModal: openAddUserModal,
      openAddRepoModal: openAddRepoModal,
      recomputeAddUserPlan: recomputeAddUserPlan,
      openRelinquishSeatsModal: openRelinquishSeatsModal,
      recomputeRelinquishSeatsPlan: recomputeRelinquishSeatsPlan,
      verifyModalRepos: verifyModalRepos,
      submitExpansionModal: submitExpansionModal,
      closeExpansionModal: closeExpansionModal,
      upgradeOverseerSeat: function (projectId, accountId, whoLabel, opts) {
        if (!activeOrg || !currentUser || !session) return Promise.resolve();
        var ctx = {
          sessionEpoch: sessionEpoch,
          generation: renderGeneration,
          signal: orgAbortController ? orgAbortController.signal : null,
          cloudOrgId: activeOrg.cloud_org_id,
          orgId: activeOrg.id,
          actor: currentUser.id,
          bearer: session.access_token
        };
        return upgradeOverseerSeat(ctx, projectId, accountId, whoLabel, opts);
      },
      invalidateBillingForTest: function (orgId) {
        invalidateOrgBillingState(orgId || (activeOrg && activeOrg.id), "invalidation");
      },
      loadPendingGovernanceDecisions: loadPendingGovernanceDecisions,
      refreshActiveOrganization: refreshActiveOrganization,
      refreshWorkspaceSyncState: refreshWorkspaceSyncState,
      getSupportReceipt: function (overrides) { return computeCurrentSupportReceipt(overrides); },
      getBillingLifecycleView: function () {
        return deriveBillingLifecycleView(billingStateSnapshot, d.nowSec ? nowSec() * 1000 : Date.now());
      },
      getOnboardingDraft: function () {
        return readRepoConsentDraft(currentUser && currentUser.id) || readOnboardingDraft(currentUser && currentUser.id);
      },
      getDarkmatterHandle: function () { return darkmatterHandle; },
      classifyTransition: classifyErr,
      getLifecycleTelemetry: function () {
        var adapterDiag = (cloudAdapter && typeof cloudAdapter.getDiagnostics === "function")
          ? cloudAdapter.getDiagnostics()
          : null;
        var pipeStats = observationPipeline.getStats();
        return Object.assign({}, lifecycle, {
          mountCount: lifecycle.canvasMountCount,
          unmountCount: lifecycle.canvasUnmountCount,
          coalescedReadCount: pipeStats.coalescedReadCount + (adapterDiag ? adapterDiag.coalescedReadCount : 0) + lifecycle.coalescedRequestCount,
          deduplicatedObservationCount: pipeStats.deduplicatedObservationCount + (adapterDiag ? adapterDiag.deduplicatedObservationCount : 0),
          staleFencedCount: pipeStats.staleFencedCount + (adapterDiag ? adapterDiag.staleFencedCount : 0),
          observationCacheSize: pipeStats.cacheSize + (adapterDiag ? (adapterDiag.cachedSnapshots + adapterDiag.cachedManifolds) : 0),
          bootStateHistory: lifecycle.bootStateHistory.slice(),
          lifecycleHistory: lifecycle.lifecycleHistory.slice()
        });
      },
      switchOrganization: async function (cloudOrgId) {
        var target = adminOrgs.find(function (o) { return o.cloud_org_id === cloudOrgId; });
        if (!target) throw new Error("organization_access_denied");
        constellationLandingDoneEpoch = sessionEpoch;
        requestedOrgLocator = target.scm_owner_slug || target.cloud_org_id;
        await activateOrganization(target, sessionEpoch, { forceOrgVerify: true });
      },
      signOut: function () {
        var btn = byId("admin-sign-out-btn");
        if (btn && typeof btn.onclick === "function") btn.onclick();
      },
      close: function () { invalidateOnboardingQuote(); clearBrowserWorkspace(); clearAllTimers(); resetPreviewHoverState(); onboardingState.pollCancelled = true; unbindEvents(); unbindWindowEvents(); unmountDarkmatter(); abortAllInFlight(); coherenceChannel.close(); },
      setTheme: function (nextTheme) { applyTheme(nextTheme, true); },
      selectPreviewEstate: function (estateId, opts) { return selectPreviewEstate(estateId, opts); },
      getState: function () {
        return {
          authenticated: Boolean(!skewBlocked && flowOk && profile && flow.validateSessionRecord(session, profile.projectOrigin, nowSec())),
          activePreviewEstate: activePreviewEstate,
          activePreviewRepoId: activePreviewRepoId,
          skewBlocked: skewBlocked,
          skewReason: skewReason,
          bootState: lifecycle.bootState,
          lifecycleState: lifecycle.lifecycleState,
          mountCount: lifecycle.canvasMountCount,
          navigationCount: lifecycle.navigationCount,
          workspaceScopeEpoch: workspaceScopeEpoch,
          lifecycle: Object.assign({}, lifecycle, {
            mountCount: lifecycle.canvasMountCount,
            unmountCount: lifecycle.canvasUnmountCount,
            bootStateHistory: lifecycle.bootStateHistory.slice(),
            lifecycleHistory: lifecycle.lifecycleHistory.slice()
          }),
          settingsDrawerOpen: settingsDrawerOpen,
          onboardingDrawerOpen: onboardingDrawerOpen,
          activeTab: activeTab,
          contributorOnlyMode: contributorOnlyMode,
          darkmatterMounted: Boolean(darkmatterHandle),
          authorizedRepoCount: buildAuthorizedDarkmatterRepositories().length,
          selectedRepoCapabilities: resolveSelectedRepositoryCapabilities(),
          overagePolicyState: Object.assign({}, overagePolicyState),
          theme: currentTheme,
          requestedOrgLocator: requestedOrgLocator,
          activeOrg: activeOrg ? Object.assign({}, activeOrg) : null,
          adminOrgIds: adminOrgs.map(function (o) { return o.cloud_org_id; }),
          orgProjectCount: orgProjects.length,
          pendingGovernanceCount: pendingGovernanceRequests.length,
          pendingGovernanceDeepLink: pendingGovernanceDeepLink ? Object.assign({}, pendingGovernanceDeepLink) : null,
          billingReady: billingReady,
          routeMode: routeMode,
          adminRevision: adminRevision,
          recoveryRevision: recoveryRevision,
          sessionEpoch: sessionEpoch,
          renderGeneration: renderGeneration,
          usageState: usageObservation ? usageObservation.state : "loading",
          usageReason: usageObservation ? usageObservation.reason : null,
          usageMeasuredCount: usageObservation ? usageObservation.measuredCount : 0,
          usageBreachedCount: usageObservation ? usageObservation.breachedCount : 0,
          usageActiveAlertsCount: usageObservation ? usageObservation.activeAlertsCount : 0,
          usageOrgId: usageObservation ? usageObservation.orgId : null,
          usagePreserved: Boolean(usageObservation && usageObservation.preservedSnapshot),
          transitionState: lastTransitionState ? lastTransitionState.kind : null,
          limitsCooldownUntilSec: limitsCooldownUntilSec
        };
      }
    };
  }

  function normalizeCloudManifoldPayloadPure(repoId, latestResp, overviewPayload, deltaPayload, opts, reposList) {
    var ov = overviewPayload && typeof overviewPayload === "object" ? overviewPayload : null;
    if (!ov) return null;

    var fullShaCandidates = [];
    var fullShaSeen = new Set();
    function addShaCandidate(raw) {
      if (typeof raw !== "string") return;
      var s = raw.trim().toLowerCase();
      if (/^[0-9a-f]{40}$/.test(s) && !fullShaSeen.has(s)) {
        fullShaSeen.add(s);
        fullShaCandidates.push(s);
      }
    }
    addShaCandidate(latestResp && latestResp.commit_sha);
    addShaCandidate(deltaPayload && deltaPayload.selected_rev);
    addShaCandidate(deltaPayload && deltaPayload.compare_rev);
    addShaCandidate(deltaPayload && deltaPayload.revision && deltaPayload.revision.sha);
    addShaCandidate(ov.selected_rev);
    addShaCandidate(ov.head_sha);
    addShaCandidate(ov.compare_rev);
    addShaCandidate(ov.window && ov.window.oldest_sha);
    addShaCandidate(ov.window && ov.window.newest_sha);
    if (latestResp && Array.isArray(latestResp.available_revisions)) {
      for (var ar = 0; ar < latestResp.available_revisions.length; ar++) {
        addShaCandidate(latestResp.available_revisions[ar] && latestResp.available_revisions[ar].commit_sha);
      }
    }
    if (latestResp && Array.isArray(latestResp.available_units)) {
      for (var au = 0; au < latestResp.available_units.length; au++) {
        addShaCandidate(latestResp.available_units[au] && latestResp.available_units[au].commit_sha);
      }
    }
    var rawRevs = Array.isArray(ov.revisions) ? ov.revisions : [];
    for (var rr = 0; rr < rawRevs.length; rr++) {
      addShaCandidate(rawRevs[rr] && rawRevs[rr].sha);
    }

    function resolveFullSha(raw) {
      if (typeof raw !== "string") return "";
      var needle = raw.trim().toLowerCase();
      if (!needle) return "";
      if (/^[0-9a-f]{40}$/.test(needle)) return needle;
      if (/^[0-9a-f]{4,39}$/.test(needle)) {
        var hits = fullShaCandidates.filter(function (candidate) { return candidate.startsWith(needle); });
        if (hits.length === 1 && !latestResp?.revisions_truncated) return hits[0];
      }
      return needle;
    }

    var addedSet = new Set();
    var reshapedSet = new Set();
    var removedSet = new Set();
    function collectIds(arr, targetSet) {
      if (!Array.isArray(arr)) return;
      for (var i = 0; i < arr.length; i++) {
        var val = typeof arr[i] === "string" ? arr[i] : (arr[i] && arr[i].component_id ? arr[i].component_id : "");
        if (val) targetSet.add(String(val));
      }
    }
    var deltaCompare = (deltaPayload && deltaPayload.compare && typeof deltaPayload.compare === "object")
      ? deltaPayload.compare
      : (ov.compare && typeof ov.compare === "object" ? ov.compare : null);
    if (deltaCompare) {
      collectIds(deltaCompare.added_components || deltaCompare.added, addedSet);
      collectIds(deltaCompare.reshaped_components || deltaCompare.reshaped || deltaCompare.modified_components, reshapedSet);
      collectIds(deltaCompare.removed_components || deltaCompare.removed, removedSet);
    }
    var deltaRev = (deltaPayload && deltaPayload.revision && typeof deltaPayload.revision === "object")
      ? deltaPayload.revision
      : null;
    if (deltaRev) {
      collectIds(deltaRev.touched_components, reshapedSet);
    }
    var deltaCollision = (deltaPayload && deltaPayload.collision && typeof deltaPayload.collision === "object")
      ? deltaPayload.collision
      : (ov.collision && typeof ov.collision === "object" ? ov.collision : null);
    if (deltaCollision && Array.isArray(deltaCollision.observed_changes)) {
      collectIds(deltaCollision.observed_changes, reshapedSet);
    }

    var stripCompPrefix = function (val) {
      return String(val || "").trim().replace(/^source_component::/i, "");
    };
    var rawComps = Array.isArray(ov.components) ? ov.components : [];
    var components = rawComps.map(function (c) {
      var id = stripCompPrefix((c && (c.id || c.canonical_id || c.slug)) || "");
      var x = Number(c && c.x) || 0;
      var y = Number(c && c.y) || 0;
      var w = Number(c && c.w) || 180;
      var h = Number(c && c.h) || 96;
      var displayName = String((c && (c.name || id || c.slug)) || "");
      var presentAtRev = typeof (c && c.present_at_rev) === "boolean" ? c.present_at_rev : true;
      var derivedStatus = addedSet.has(id)
        ? "added"
        : (reshapedSet.has(id) ? "modified" : (removedSet.has(id) ? "removed" : "unchanged"));
      var statusAtRev = String((c && c.status_at_rev) || derivedStatus);
      return Object.assign({}, c, {
        id: id,
        name: displayName,
        label: String((c && (c.label || c.name || id || c.slug)) || ""),
        slug: String((c && (c.slug || c.name || id)) || ""),
        layer: String((c && c.layer) || "domain"),
        approx_lines: Number(c && c.approx_lines) || 0,
        present_at_rev: presentAtRev,
        status_at_rev: statusAtRev,
        x: x,
        y: y,
        w: w,
        h: h,
        centroid_x: typeof (c && c.centroid_x) === "number" ? c.centroid_x : (x + w / 2),
        centroid_y: typeof (c && c.centroid_y) === "number" ? c.centroid_y : (y + h / 2)
      });
    });

    var rawEdges = Array.isArray(ov.edges) ? ov.edges : [];
    var edges = rawEdges.map(function (e, idx) {
      return Object.assign({}, e, {
        id: String((e && e.id) || ("edge-" + idx)),
        from: stripCompPrefix((e && (e.from || e.from_canonical_id || e.source_id)) || ""),
        to: stripCompPrefix((e && (e.to || e.to_canonical_id || e.target_id)) || ""),
        kind: String((e && (e.kind || e.edge_kind)) || "unknown"),
        recorded: !(e && e.recorded === false)
      });
    });

    var deltaRevSha = resolveFullSha(
      (deltaRev && (deltaRev.sha || deltaRev.short_sha)) ||
      (deltaPayload && deltaPayload.selected_rev) ||
      ""
    );

    var revisions = rawRevs.map(function (r, idx) {
      var rawRevId = String((r && (r.sha || r.short_sha)) || "");
      var resolvedSha = resolveFullSha(rawRevId);
      var shortSha = String((r && r.short_sha) || resolvedSha.slice(0, 7));
      var base = Object.assign({}, r, {
        sha: resolvedSha,
        short_sha: shortSha,
        index: typeof (r && r.index) === "number" ? r.index : idx,
        touched_components: Array.isArray(r && r.touched_components) ? r.touched_components : []
      });
      var matchesDelta = Boolean(deltaRev && /^[0-9a-f]{40}$/.test(resolvedSha) && resolvedSha === deltaRevSha);
      if (matchesDelta) {
        if (deltaRevSha) base.sha = deltaRevSha;
        if (deltaRev.short_sha) base.short_sha = String(deltaRev.short_sha);
        if (deltaRev.subject) base.subject = String(deltaRev.subject);
        if (typeof deltaRev.pr_number === "number" && deltaRev.pr_number > 0) base.pr_number = deltaRev.pr_number;
        if (deltaRev.author) base.author = String(deltaRev.author);
        if (typeof deltaRev.files_changed === "number") base.files_changed = deltaRev.files_changed;
        if (typeof deltaRev.insertions === "number") base.insertions = deltaRev.insertions;
        if (typeof deltaRev.deletions === "number") base.deletions = deltaRev.deletions;
        if (Array.isArray(deltaRev.touched_components) && deltaRev.touched_components.length > 0) {
          base.touched_components = deltaRev.touched_components.slice();
        }
        if (Array.isArray(deltaRev.specs_touched) && deltaRev.specs_touched.length > 0) {
          base.specs_touched = deltaRev.specs_touched.slice();
        }
        if (deltaRev.governance_summary && typeof deltaRev.governance_summary === "object") {
          base.governance_summary = deltaRev.governance_summary;
        }
        if (deltaRev.timestamp && !base.timestamp) {
          base.timestamp = String(deltaRev.timestamp);
        }
      }
      return base;
    });

    var selectedRev = resolveFullSha(
      (opts && opts.rev) ||
      (deltaPayload && deltaPayload.selected_rev) ||
      ov.selected_rev ||
      ov.head_sha ||
      (latestResp && latestResp.commit_sha) ||
      ""
    );
    var compareRev = resolveFullSha(
      (opts && opts.compare) ||
      (deltaPayload && deltaPayload.compare_rev) ||
      ov.compare_rev ||
      ""
    );
    var safeRepos = Array.isArray(reposList) ? reposList : [];
    var repoMeta = safeRepos.find(function (r) { return r && r.id === repoId; });
    var windowObj = (ov.window && typeof ov.window === "object")
      ? Object.assign({}, ov.window, {
          oldest_sha: resolveFullSha(ov.window.oldest_sha || (revisions[0] ? revisions[0].sha : selectedRev)),
          newest_sha: resolveFullSha(ov.window.newest_sha || (revisions.length ? revisions[revisions.length - 1].sha : selectedRev))
        })
      : {
          observed_revisions: revisions.length,
          total_revisions: revisions.length,
          oldest_sha: revisions[0] ? revisions[0].sha : selectedRev,
          newest_sha: revisions.length ? revisions[revisions.length - 1].sha : selectedRev,
          bounded: false
        };
    return {
      schema_version: "darkmatter.manifold.v1",
      generated_at: String(ov.generated_at || (latestResp && latestResp.published_at) || new Date().toISOString()),
      read_only: true,
      repository: String(ov.repository || (repoMeta && repoMeta.label) || repoId),
      default_branch: String(ov.default_branch || "main"),
      commit_sha: selectedRev,
      tree_sha: String((latestResp && latestResp.tree_sha) || ov.tree_sha || ""),
      selected_rev: selectedRev,
      compare_rev: compareRev,
      isolated_component: opts && opts.isolate ? String(opts.isolate) : "",
      window: windowObj,
      revisions: revisions,
      available_revisions: Array.isArray(latestResp && latestResp.available_revisions) ? latestResp.available_revisions : [],
      components: components,
      edges: edges,
      collision: deltaCollision,
      compare: deltaCompare,
      correspondences: Array.isArray(ov.correspondences) ? ov.correspondences : [],
      completeness: (latestResp && latestResp.completeness) || null,
      trust_class: (latestResp && latestResp.trust_class) || "producer_asserted"
    };
  }

  var COLLABORATION_PLANES = Object.freeze({
    shared_knowledge: Object.freeze({
      plane: "shared_knowledge",
      label: "Plane 1: Shared Knowledge",
      boundary: "Deliberate shared notes only; never grants repo, governance, custody, or proof authority."
    }),
    governance_observe: Object.freeze({
      plane: "governance_observe",
      label: "Plane 2: Governance Observe",
      boundary: "Read-only repository governance observation; never grants shared knowledge or writes."
    }),
    delegated_contribute: Object.freeze({
      plane: "delegated_contribute",
      label: "Plane 3: Delegated Contribute",
      boundary: "Scoped delegated contribution; never grants proof acceptance or ungranted shared spaces."
    }),
    review_accept: Object.freeze({
      plane: "review_accept",
      label: "Plane 4: Review & Accept",
      boundary: "Independent review and acceptance where permitted; never implies shared knowledge or billing admin."
    })
  });

  function renderCollaborationSpacesPanel(docObj, containers, posture, handlers) {
    if (!docObj || !containers || typeof containers !== "object") return { spacesCount: 0, grantsCount: 0, invitesCount: 0 };
    var data = (posture && typeof posture === "object") ? posture : {};
    var spaces = Array.isArray(data.spaces) ? data.spaces : [];
    var grants = Array.isArray(data.grants) ? data.grants : [];
    var invites = Array.isArray(data.pending_invitations) ? data.pending_invitations : [];
    var advisories = (data.advisories && typeof data.advisories === "object") ? data.advisories : {};
    var onRevokeGrant = handlers && typeof handlers.onRevokeGrant === "function" ? handlers.onRevokeGrant : null;
    var onRevokeInvitation = handlers && typeof handlers.onRevokeInvitation === "function" ? handlers.onRevokeInvitation : null;

    var activeGrantCount = 0;
    for (var agi = 0; agi < grants.length; agi++) {
      if (grants[agi] && String(grants[agi].status || "") === "active") activeGrantCount++;
    }
    if (containers.summaryEl) {
      containers.summaryEl.textContent =
        String(spaces.length) + " accepted space(s) · " +
        String(activeGrantCount) + " active plane grant(s) · " +
        String(invites.length) + " pending recipient-bound invite(s). Personal stores remain isolated; hosted collaboration never grants repository readiness.";
    }

    if (containers.spacesListEl) {
      var sNodes = [];
      for (var si = 0; si < spaces.length; si++) {
        var sp = spaces[si];
        if (!sp || typeof sp !== "object") continue;
        var sli = docObj.createElement("li");
        var sst = docObj.createElement("strong");
        sst.textContent = String(sp.display_name || sp.space_id || "space");
        var ssp = docObj.createElement("span");
        var scopeText = sp.repo_id ? ("repo: " + String(sp.repo_id)) : "shared-knowledge-only (no repo bound)";
        ssp.textContent = " · " + scopeText + " · policy v" + String(sp.policy_version || 1) + " · epoch " + String(sp.revocation_epoch || 1) + " · " + String(sp.status || "active");
        sli.appendChild(sst);
        sli.appendChild(ssp);
        sNodes.push(sli);
      }
      if (sNodes.length === 0) {
        var emptyS = docObj.createElement("li");
        emptyS.textContent = "No accepted collaboration spaces in this organization.";
        sNodes.push(emptyS);
      }
      containers.spacesListEl.replaceChildren.apply(containers.spacesListEl, sNodes);
    }

    if (containers.grantsListEl) {
      var gNodes = [];
      for (var gi = 0; gi < grants.length; gi++) {
        var gr = grants[gi];
        if (!gr || typeof gr !== "object") continue;
        var gli = docObj.createElement("li");
        var planeKey = String(gr.grant_plane || "");
        var planeMeta = Object.prototype.hasOwnProperty.call(COLLABORATION_PLANES, planeKey)
          ? COLLABORATION_PLANES[planeKey]
          : { label: planeKey || "unknown_plane" };
        var gst = docObj.createElement("strong");
        gst.textContent = String(planeMeta.label);
        var gsp = docObj.createElement("span");
        var actions = Array.isArray(gr.allowed_actions) ? gr.allowed_actions.join(", ") : "";
        var statusStr = String(gr.status || "active");
        var expStr = gr.expires_at ? (" · expires " + String(gr.expires_at)) : "";
        var scopeStr = gr.repo_id ? (" · repo " + String(gr.repo_id)) : " · space-only";
        gsp.textContent = " · " + String(gr.principal || "member") + scopeStr + (actions ? (" · actions: " + actions) : "") + expStr + " · " + statusStr;
        gli.appendChild(gst);
        gli.appendChild(gsp);
        if (statusStr === "active" && gr.grant_id && onRevokeGrant) {
          var revBtn = docObj.createElement("button");
          revBtn.type = "button";
          revBtn.className = "ds-btn ds-btn-ghost ds-btn-sm";
          revBtn.textContent = "Revoke grant";
          (function (gid) {
            revBtn.addEventListener("click", function () { onRevokeGrant(gid); });
          })(String(gr.grant_id));
          gli.appendChild(revBtn);
        }
        gNodes.push(gli);
      }
      if (gNodes.length === 0) {
        var emptyG = docObj.createElement("li");
        emptyG.textContent = "No separate plane grants active for this scope.";
        gNodes.push(emptyG);
      }
      containers.grantsListEl.replaceChildren.apply(containers.grantsListEl, gNodes);
    }

    if (containers.invitesListEl) {
      var iNodes = [];
      for (var ii = 0; ii < invites.length; ii++) {
        var inv = invites[ii];
        if (!inv || typeof inv !== "object") continue;
        var ili = docObj.createElement("li");
        var iPlaneKey = String(inv.requested_grant_plane || "");
        var iPlaneMeta = Object.prototype.hasOwnProperty.call(COLLABORATION_PLANES, iPlaneKey)
          ? COLLABORATION_PLANES[iPlaneKey]
          : { label: iPlaneKey || "plane" };
        var ist = docObj.createElement("strong");
        ist.textContent = String(iPlaneMeta.label);
        var isp = docObj.createElement("span");
        var recipientLabel = inv.recipient_provider
          ? (String(inv.recipient_provider) + " recipient")
          : "verified account recipient";
        // Strictly never render secret_hash or invitation_secret.
        isp.textContent = " · " + recipientLabel + " · non-bearer · expires " + String(inv.expires_at || "unknown") + " · " + String(inv.status || "pending");
        ili.appendChild(ist);
        ili.appendChild(isp);
        if (String(inv.status || "pending") === "pending" && inv.invitation_id && onRevokeInvitation) {
          var revInvBtn = docObj.createElement("button");
          revInvBtn.type = "button";
          revInvBtn.className = "ds-btn ds-btn-ghost ds-btn-sm";
          revInvBtn.textContent = "Revoke invite";
          (function (iid) {
            revInvBtn.addEventListener("click", function () { onRevokeInvitation(iid); });
          })(String(inv.invitation_id));
          ili.appendChild(revInvBtn);
        }
        iNodes.push(ili);
      }
      if (iNodes.length === 0) {
        var emptyI = docObj.createElement("li");
        emptyI.textContent = "No pending recipient-bound invitations.";
        iNodes.push(emptyI);
      }
      containers.invitesListEl.replaceChildren.apply(containers.invitesListEl, iNodes);
    }

    if (containers.advisoriesEl) {
      var totalAdv = Number(advisories.total_for_viewer || 0);
      var ackedAdv = Number(advisories.acked_for_viewer || 0);
      var pendingAdv = Number(advisories.pending_for_viewer || 0);
      containers.advisoriesEl.textContent =
        "Advisories: " + String(totalAdv) + " total · " +
        String(ackedAdv) + " acked · " +
        String(pendingAdv) + " pending. Informational pointers only; they do not grant execution, policy promotion, or attest reviewer understanding.";
    }

    return {
      spacesCount: spaces.length,
      grantsCount: grants.length,
      activeGrantCount: activeGrantCount,
      invitesCount: invites.length
    };
  }

  root.DecapodAdminApp = Object.freeze({
    LIFECYCLE_STATES: LIFECYCLE_STATES,
    SEAT_ROLE_GLOSSARY: SEAT_ROLE_GLOSSARY,
    COLLABORATION_PLANES: COLLABORATION_PLANES,
    formatSeatRoleLabel: formatSeatRoleLabel,
    renderCollaborationSpacesPanel: renderCollaborationSpacesPanel,
    resolveSupportedPurchaseMatrix: resolveSupportedPurchaseMatrix,
    deriveBillingLifecycleView: deriveBillingLifecycleView,
    buildClientSupportReceipt: buildClientSupportReceipt,
    validateInvestigationEvidenceRecord: validateInvestigationEvidenceRecord,
    computeLocalAuthHandoff: computeLocalAuthHandoff,
    runLocalAuthHandoff: runLocalAuthHandoff,
    collectHostedImportedRepositories: collectHostedImportedRepositories,
    hostedProfileSyncDue: hostedProfileSyncDue,
    createObservationPipeline: createObservationPipeline,
    createAdminController: createAdminController,
    normalizeCloudManifoldPayload: normalizeCloudManifoldPayloadPure
  });

  if (typeof document !== "undefined" && typeof document.getElementById === "function" && document.getElementById("admin-app")) {
    var app = createAdminController({});
    app.init().catch(function () {});
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
