(function (root) {
  "use strict";

  var ALLOWED_QUERY_PARAMS = Object.freeze([
    "code",
    "login_nonce",
    "state",
    "error",
    "error_description",
    "checkout",
    "continuation",
    "session_id",
    "repo",
    "repository",
    "repos",
    "source",
    "seats",
    "contributors",
    "observers",
    "overseer_seats",
    "billing",
    "cadence",
    "org",
    "invitation_id",
    "admin_invitation_id",
    "organization_id",
    "governance_request",
    "project_id",
    "decision_id",
    "request_id",
    "intent",
    "purchase_contract",
    "plugin_id",
    "scope",
    "pro_discount"
  ]);

  var HOSTILE_FRAGMENT_KEYS = Object.freeze([
    "access_token",
    "refresh_token",
    "provider_token"
  ]);

  function hasControlOrSpace(value) {
    return /[\s\u0000-\u001f\u007f]/.test(value);
  }

  function hasHostileFragment(rawHash) {
    if (typeof rawHash !== "string" || !rawHash) return false;
    var trimmed = rawHash.startsWith("#") ? rawHash.slice(1) : rawHash;
    var frag = new URLSearchParams(trimmed);
    for (var i = 0; i < HOSTILE_FRAGMENT_KEYS.length; i++) {
      if (frag.has(HOSTILE_FRAGMENT_KEYS[i])) return true;
    }
    return false;
  }

  function extractSafeFragment(rawHash) {
    if (typeof rawHash !== "string" || !rawHash) {
      return { fragment: "", rejectedHostileFragment: false };
    }
    if (hasHostileFragment(rawHash)) {
      return { fragment: "", rejectedHostileFragment: true };
    }
    var frag = new URLSearchParams(rawHash.startsWith("#") ? rawHash.slice(1) : rawHash);
    var invSecret = frag.get("invitation_secret");
    if (typeof invSecret === "string" && invSecret && invSecret.length <= 256 && !hasControlOrSpace(invSecret)) {
      return {
        fragment: "#invitation_secret=" + encodeURIComponent(invSecret),
        rejectedHostileFragment: false
      };
    }
    return { fragment: "", rejectedHostileFragment: false };
  }

  function buildHandoffTarget(loc, accountPath) {
    var pathname = (loc && typeof loc.pathname === "string" && loc.pathname) ? loc.pathname : "/";
    var search = (loc && typeof loc.search === "string") ? loc.search : "";
    var hash = (loc && typeof loc.hash === "string") ? loc.hash : "";

    var incoming = new URLSearchParams(search);
    var out = new URLSearchParams();

    for (var i = 0; i < ALLOWED_QUERY_PARAMS.length; i++) {
      var key = ALLOWED_QUERY_PARAMS[i];
      var vals = incoming.getAll(key);
      if (vals.length === 0) continue;
      if (key === "intent") {
        if (vals[0] === "onboard") out.set("intent", "onboard");
        continue;
      }
      var value = vals[0];
      var badChars = key === "error_description" ? /[\u0000-\u001f\u007f]/.test(value) : hasControlOrSpace(value);
      if (typeof value === "string" && value.length <= 2048 && !badChars) {
        if (key === "contributors") {
          if (!out.has("seats")) out.set("seats", value);
        } else if (key === "cadence") {
          if (!out.has("billing")) {
            var normCadence = value.trim().toLowerCase();
            if (normCadence === "monthly" || normCadence === "month") out.set("billing", "month");
            else if (normCadence === "annual" || normCadence === "yearly" || normCadence === "year") out.set("billing", "year");
            else out.set("billing", value);
          }
        } else if (key === "repository") {
          if (!out.has("repo")) out.set("repo", value);
        } else if (key === "overseer_seats") {
          if (!out.has("observers")) out.set("observers", value);
        } else {
          out.set(key, value);
        }
      }
    }

    var isSignupRoute = pathname === "/signup" || pathname === "/signup/" || pathname === "/signup/index.html";
    var hasExplicitPurchaseSignal = out.get("source") === "desktop" || out.has("purchase_contract");
    if ((isSignupRoute || hasExplicitPurchaseSignal) && !out.has("checkout") && !out.has("code") && !out.has("intent")) {
      out.set("intent", "onboard");
    }

    var fragInfo = extractSafeFragment(hash);
    var qs = out.toString();
    var target = accountPath + (qs ? ("?" + qs) : "") + fragInfo.fragment;

    return {
      target: target,
      rejectedHostileFragment: fragInfo.rejectedHostileFragment,
      preservedParams: Array.from(out.keys()),
      preservedInvitationSecret: Boolean(fragInfo.fragment)
    };
  }

  function buildDarkmatterHandoffTarget(loc) {
    return buildHandoffTarget(loc, "/darkmatter/");
  }

  function buildAccountHandoffTarget(loc) {
    return buildHandoffTarget(loc, "/admin/");
  }

  function executeLegacyHandoff(loc) {
    var targetLoc = loc || (typeof location !== "undefined" ? location : null);
    if (!targetLoc || typeof targetLoc.replace !== "function") return null;
    var result = buildAccountHandoffTarget(targetLoc);
    if (typeof result.target !== "string" || !result.target.startsWith("/admin/")) {
      return null;
    }
    targetLoc.replace(result.target);
    return result;
  }

  root.DecapodLegacyHandoff = Object.freeze({
    ALLOWED_QUERY_PARAMS: ALLOWED_QUERY_PARAMS,
    HOSTILE_FRAGMENT_KEYS: HOSTILE_FRAGMENT_KEYS,
    buildDarkmatterHandoffTarget: buildDarkmatterHandoffTarget,
    buildAccountHandoffTarget: buildAccountHandoffTarget,
    executeLegacyHandoff: executeLegacyHandoff
  });

  var shouldAutoHandoff = typeof document !== "undefined" && document.body && (
    (typeof document.body.getAttribute === "function" && document.body.getAttribute("data-decapod-legacy-handoff") === "true") ||
    (document.body.dataset && document.body.dataset.decapodLegacyHandoff === "true")
  );
  if (shouldAutoHandoff && typeof location !== "undefined") {
    executeLegacyHandoff(location);
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
