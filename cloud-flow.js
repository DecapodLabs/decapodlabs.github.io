(function (root, createFlow) {
  "use strict";

  var ASSET_RELEASE = "20270101-abaxi-studio-portal-2";
  // An outstanding desktop or cached web client can still hold the original
  // contract. Give each generation its own discovery cache and tab protocol.
  root.DecapodCloudFlow = createFlow(root, "20261225-darkmatter-153-pricing-polish", "/darkmatter/", "darkmatter_pro");
  root.AbaxiCloudFlow = createFlow(root, ASSET_RELEASE, "/admin/", "v1");

  var is404Page = typeof document !== "undefined" && document.body && (
    (typeof document.body.getAttribute === "function" && document.body.getAttribute("data-decapod-404") === "true") ||
    (document.body.dataset && (document.body.dataset["decapod-404"] === "true" || document.body.dataset.decapod404 === "true"))
  );
  if (is404Page && typeof location !== "undefined") {
    var deepParsed = root.AbaxiCloudFlow.parseAdminRoute(location.pathname || "/", "");
    if (deepParsed && deepParsed.status === "valid" && deepParsed.source === "path" && deepParsed.org) {
      var handoff404 = root.AbaxiCloudFlow.buildAccountHandoffTarget(location, { orgSlug: deepParsed.org });
      location.replace(handoff404.target);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function (root, ASSET_RELEASE, accountPath, purchaseContract) {
  "use strict";

  var CONTRACT_VERSION = 1;
  var RUNTIME_CONFIG_CACHE_TTL_SEC = 300;
  var LEGACY_HANDOFF_QUERY_PARAMS = Object.freeze([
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
  var inFlightDiscoveryByFetch = typeof WeakMap === "function" ? new WeakMap() : null;
  var SUPPORTED_API_CONTRACT_MAJORS = Object.freeze([1]);
  var CANONICAL_SITE_ORIGIN = "https://decapodlabs.ai";
  var SIGNED_API_ORIGIN = "https://api.decapodlabs.ai";
  var CONTROL_PLANE_ORIGIN = "https://goyxpcmxetztjlrrcwew.supabase.co";
  var CANONICAL_ONBOARDING_PREFIX = "/functions/v1/decapod-onboarding";
  var CONTROL_PLANE_AUTH_URL = CONTROL_PLANE_ORIGIN + CANONICAL_ONBOARDING_PREFIX + "/auth";
  var TRUSTED_API_ORIGINS = Object.freeze([
    SIGNED_API_ORIGIN,
    CONTROL_PLANE_ORIGIN
  ]);
  var TRUSTED_CHECKOUT_HOSTS = Object.freeze([
    "checkout.stripe.com",
    "invoice.stripe.com",
    "billing.stripe.com"
  ]);
  var OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,98}[A-Za-z0-9])?$/;
  var REPO_PATTERN = /^(?!\.{1,2}$)(?!.*\.\.)[A-Za-z0-9._-]{1,100}$/;
  var UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  var CONTINUATION_PATTERN = /^v1\.[a-f0-9]{32}\.[A-Za-z0-9_-]{22}$/;
  var PKCE_HASH_PATTERN = /^[A-Za-z0-9_-]{43}$/;
  var PROVIDERS = Object.freeze(["github", "google", "gitlab"]);
  var SENSITIVE_QUERY_PARAMS = Object.freeze([
    "repo",
    "repository",
    "repos",
    "billing",
    "cadence",
    "seats",
    "contributors",
    "observers",
    "overseer_seats",
    "purchase_contract",
    "source",
    "checkout",
    "continuation",
    "return_to",
    "redirect_to",
    "code",
    "login_nonce",
    "access_token",
    "refresh_token",
    "provider_token",
    "token",
    "invitation_id",
    "invitation_secret",
    "error",
    "error_description"
  ]);

  function nowSeconds() {
    return Math.floor(Date.now() / 1000);
  }

  function hasControlOrSpace(value) {
    return /[\s\u0000-\u001f\u007f]/.test(value);
  }

  function parseOrgSlug(raw) {
    if (typeof raw !== "string") return null;
    var trimmed = raw.trim();
    if (!trimmed || trimmed.length > 100 || hasControlOrSpace(trimmed)) return null;
    if (trimmed === "." || trimmed === "..") return null;
    if (trimmed.includes("%") || trimmed.includes("?") || trimmed.includes("#") ||
        trimmed.includes("\\") || trimmed.includes("/") || trimmed.includes("..") ||
        trimmed.includes("<") || trimmed.includes(">") || trimmed.includes("\"") ||
        trimmed.includes("'")) {
      return null;
    }
    if (trimmed.endsWith(".git")) return null;
    if (UUID_PATTERN.test(trimmed)) {
      return { slug: trimmed.toLowerCase(), isUuid: true };
    }
    if (!OWNER_PATTERN.test(trimmed)) return null;
    return { slug: trimmed, isUuid: false };
  }

  function parseAdminRoute(pathname, search) {
    if (typeof pathname !== "string" || !pathname || pathname.length > 512 || hasControlOrSpace(pathname)) {
      return { status: "invalid", reason: "invalid_route", org: null, isUuid: false, source: "none", valid: false };
    }
    if (pathname.includes("\\") || pathname.includes("?") || pathname.includes("#") ||
        pathname.includes("<") || pathname.includes(">") || pathname.includes("//")) {
      return { status: "invalid", reason: "malformed_route", org: null, isUuid: false, source: "none", valid: false };
    }
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");

    if (pathname === "/admin" || pathname === "/admin/" || pathname === "/admin/index.html" ||
        pathname === "/cloud/admin" || pathname === "/cloud/admin/" || pathname === "/cloud/admin/index.html" ||
        pathname === "/darkmatter" || pathname === "/darkmatter/" || pathname === "/darkmatter/index.html") {
      var orgValues = params.getAll("org");
      if (orgValues.length === 0) {
        return { status: "absent", reason: null, org: null, isUuid: false, source: "none", valid: false };
      }
      if (orgValues.length > 1) {
        return { status: "invalid", reason: "duplicate_org", org: null, isUuid: false, source: "query", valid: false };
      }
      var queryOrg = parseOrgSlug(orgValues[0]);
      if (!queryOrg) {
        return { status: "invalid", reason: "invalid_org", org: null, isUuid: false, source: "query", valid: false };
      }
      return { status: "valid", reason: null, org: queryOrg.slug, isUuid: queryOrg.isUuid, source: "query", valid: true };
    }

    var adminPrefix = pathname.startsWith("/darkmatter/")
      ? "/darkmatter/"
      : (pathname.startsWith("/cloud/admin/")
        ? "/cloud/admin/"
        : (pathname.startsWith("/admin/") ? "/admin/" : ""));
    if (!adminPrefix) {
      return { status: "invalid", reason: "invalid_route", org: null, isUuid: false, source: "none", valid: false };
    }

    var rest = pathname.slice(adminPrefix.length);
    if (rest.endsWith("/")) rest = rest.slice(0, -1);
    if (!rest || rest.includes("/")) {
      return { status: "invalid", reason: "malformed_route", org: null, isUuid: false, source: "path", valid: false };
    }
    if (/%2e|%2f|%5c|%00|%3c|%3e/i.test(rest)) {
      return { status: "invalid", reason: "invalid_org", org: null, isUuid: false, source: "path", valid: false };
    }
    var decoded;
    try {
      decoded = decodeURIComponent(rest);
    } catch (_) {
      return { status: "invalid", reason: "invalid_org", org: null, isUuid: false, source: "path", valid: false };
    }
    var pathOrg = parseOrgSlug(decoded);
    if (!pathOrg) {
      return { status: "invalid", reason: "invalid_org", org: null, isUuid: false, source: "path", valid: false };
    }
    if (params.has("org")) {
      var qVals = params.getAll("org");
      if (qVals.length !== 1) {
        return { status: "invalid", reason: "conflicting_org", org: null, isUuid: false, source: "path", valid: false };
      }
      var qMatch = parseOrgSlug(qVals[0]);
      if (!qMatch || qMatch.slug.toLowerCase() !== pathOrg.slug.toLowerCase()) {
        return { status: "invalid", reason: "conflicting_org", org: null, isUuid: false, source: "path", valid: false };
      }
    }
    return { status: "valid", reason: null, org: pathOrg.slug, isUuid: pathOrg.isUuid, source: "path", valid: true };
  }

  function isAllowedAdminPathname(pathname) {
    var parsed = parseAdminRoute(pathname, "");
    return parsed.status === "absent" || parsed.status === "valid";
  }

  function buildCanonicalDarkmatterPath(orgSlug) {
    var parsed = parseOrgSlug(orgSlug);
    if (!parsed) return accountPath;
    return accountPath + "?org=" + encodeURIComponent(parsed.slug);
  }

  function extractSafeHandoffFragment(rawHash) {
    var hashStr = typeof rawHash === "string" ? rawHash : "";
    if (!hashStr) return { fragment: "", hostile: false };
    if (hasHostileFragmentTokens(hashStr)) {
      return { fragment: "", hostile: true };
    }
    var params = new URLSearchParams(hashStr.startsWith("#") ? hashStr.slice(1) : hashStr);
    var secret = params.get("invitation_secret");
    if (typeof secret === "string" && secret && secret.length <= 256 && !hasControlOrSpace(secret)) {
      return { fragment: "#invitation_secret=" + encodeURIComponent(secret), hostile: false };
    }
    return { fragment: "", hostile: false };
  }

  function buildDarkmatterHandoffTarget(loc, options) {
    var opts = options || {};
    var pathname = (loc && typeof loc.pathname === "string" && loc.pathname) ? loc.pathname : "/";
    var searchStr = (loc && typeof loc.search === "string") ? loc.search : "";
    var hashStr = (loc && typeof loc.hash === "string") ? loc.hash : "";
    var incoming = new URLSearchParams(searchStr);
    var out = new URLSearchParams();

    for (var i = 0; i < LEGACY_HANDOFF_QUERY_PARAMS.length; i++) {
      var key = LEGACY_HANDOFF_QUERY_PARAMS[i];
      var values = incoming.getAll(key);
      if (values.length === 0) continue;
      if (key === "intent") {
        if (values[0] === "onboard") out.set("intent", "onboard");
        continue;
      }
      var val = values[0];
      var badChars = key === "error_description" ? /[\u0000-\u001f\u007f]/.test(val) : hasControlOrSpace(val);
      if (typeof val === "string" && val.length <= 2048 && !badChars) {
        if (key === "contributors") {
          if (!out.has("seats")) out.set("seats", val);
        } else if (key === "cadence") {
          if (!out.has("billing")) {
            var normCadence = val.trim().toLowerCase();
            if (normCadence === "monthly" || normCadence === "month") out.set("billing", "month");
            else if (normCadence === "annual" || normCadence === "yearly" || normCadence === "year") out.set("billing", "year");
            else out.set("billing", val);
          }
        } else if (key === "repository") {
          if (!out.has("repo")) out.set("repo", val);
        } else if (key === "overseer_seats") {
          if (!out.has("observers")) out.set("observers", val);
        } else {
          out.set(key, val);
        }
      }
    }

    if (opts.orgSlug) {
      var parsedOrg = parseOrgSlug(opts.orgSlug);
      if (parsedOrg) {
        out.set("org", parsedOrg.slug);
      }
    }

    var isSignupRoute = pathname === "/signup" || pathname === "/signup/" || pathname === "/signup/index.html";
    var hasExplicitPurchaseSignal = out.get("source") === "desktop" || out.has("purchase_contract");
    if ((isSignupRoute || hasExplicitPurchaseSignal) && !out.has("checkout") && !out.has("code") && !out.has("intent")) {
      out.set("intent", "onboard");
    }

    var fragCheck = extractSafeHandoffFragment(hashStr);
    var qs = out.toString();
    var target = accountPath + (qs ? ("?" + qs) : "") + fragCheck.fragment;
    return {
      target: target,
      rejectedHostileFragment: fragCheck.hostile,
      preservedParams: Array.from(out.keys()),
      preservedInvitationSecret: Boolean(fragCheck.fragment)
    };
  }

  function buildAdminBrowserPath(currentPathname, orgSlug) {
    var basePrefix = typeof currentPathname === "string" && currentPathname.startsWith("/cloud/admin/")
      ? "/cloud/admin/" : "/admin/";
    var parsed = parseOrgSlug(orgSlug);
    if (!parsed) return basePrefix;
    var isSubpathMode = typeof currentPathname === "string" &&
      currentPathname.startsWith(basePrefix) &&
      currentPathname !== basePrefix &&
      currentPathname !== basePrefix + "index.html";
    if (isSubpathMode) {
      return basePrefix + encodeURIComponent(parsed.slug);
    }
    return basePrefix + "?org=" + encodeURIComponent(parsed.slug);
  }

  function isObsoleteBootstrapOrgId(raw) {
    return typeof raw === "string" && raw.trim().toLowerCase().startsWith("account:");
  }

  function isPurchaseFirstBillingOrganization(org) {
    if (!org || typeof org !== "object" || Array.isArray(org)) return false;
    if (org.billing_workspace !== true) return false;
    if (typeof org.id !== "string" || !org.id || org.id.length > 512) return false;
    if (isObsoleteBootstrapOrgId(org.id)) return false;
    if (typeof org.cloud_org_id !== "string" || !UUID_PATTERN.test(org.cloud_org_id)) return false;
    if (isObsoleteBootstrapOrgId(org.cloud_org_id)) return false;
    return org.id.toLowerCase() === org.cloud_org_id.toLowerCase();
  }

  function formatOrganizationDisplayName(org) {
    if (!org || typeof org !== "object" || Array.isArray(org)) return "";
    // Translate only the former default label on a billing workspace.
    if (isPurchaseFirstBillingOrganization(org) &&
        (!org.scm_owner_slug || org.scm_owner_slug === "Darkmatter Pro Workspace") &&
        org.workspace_label === "Darkmatter Pro Workspace") return "ABAXI Studio Pro Workspace";
    if (typeof org.scm_owner_slug === "string") {
      var slug = org.scm_owner_slug.trim();
      if (slug && !isObsoleteBootstrapOrgId(slug) && !/^github-org:/i.test(slug) && !UUID_PATTERN.test(slug)) {
        return slug;
      }
    }
    if (isPurchaseFirstBillingOrganization(org)) {
      if (typeof org.workspace_label === "string") {
        var label = org.workspace_label.trim();
        if (label && !isObsoleteBootstrapOrgId(label) && !UUID_PATTERN.test(label)) {
          return label;
        }
      }
      return "ABAXI Studio Pro Workspace";
    }
    return "";
  }

  function isVerifiedCustomerOrganization(org) {
    if (!org || typeof org !== "object" || Array.isArray(org)) return false;
    if (typeof org.id !== "string" || !org.id || org.id.length > 512) return false;
    if (isObsoleteBootstrapOrgId(org.id)) return false;
    if (typeof org.cloud_org_id !== "string" || !UUID_PATTERN.test(org.cloud_org_id)) return false;
    if (isObsoleteBootstrapOrgId(org.cloud_org_id)) return false;
    if (isPurchaseFirstBillingOrganization(org)) {
      return Boolean(formatOrganizationDisplayName(org));
    }
    if (typeof org.scm_provider !== "string" || !org.scm_provider.trim()) return false;
    if (!formatOrganizationDisplayName(org)) return false;
    return true;
  }

  function normalizeAdminOrganizationRecord(item) {
    var scmProvider = typeof item.scm_provider === "string" && item.scm_provider.trim()
      ? item.scm_provider.trim()
      : null;
    var record = {
      id: item.id,
      cloud_org_id: item.cloud_org_id.toLowerCase(),
      scm_provider: scmProvider,
      scm_owner_id: typeof item.scm_owner_id === "string" ? item.scm_owner_id : null,
      scm_owner_slug: formatOrganizationDisplayName(item),
      scm_bound: item.scm_bound === true || Boolean(scmProvider),
      billing_workspace: item.billing_workspace === true,
      workspace_label: typeof item.workspace_label === "string" && item.workspace_label.trim() ? item.workspace_label.trim() : null,
      billing_status: typeof item.billing_status === "string" && item.billing_status.trim() ? item.billing_status.trim() : null,
      purchased_contributor_capacity: Number.isSafeInteger(item.purchased_contributor_capacity) ? item.purchased_contributor_capacity : 0,
      purchased_overseer_capacity: Number.isSafeInteger(item.purchased_overseer_capacity) ? item.purchased_overseer_capacity : 0,
      available_repository_slots: Number.isSafeInteger(item.available_repository_slots) ? item.available_repository_slots : 0,
      available_reserved_seats: Number.isSafeInteger(item.available_reserved_seats) ? item.available_reserved_seats : 0,
      available_reserved_overseer_seats: Number.isSafeInteger(item.available_reserved_overseer_seats) ? item.available_reserved_overseer_seats : 0,
      admin: true
    };
    return record;
  }

  function listAdminOrganizations(organizations) {
    if (!Array.isArray(organizations)) return [];
    var out = [];
    for (var i = 0; i < organizations.length; i++) {
      var item = organizations[i];
      if (!isVerifiedCustomerOrganization(item)) continue;
      if (item.admin !== true) continue;
      out.push(normalizeAdminOrganizationRecord(item));
    }
    return out;
  }

  function resolveAdminOrganization(organizations, requestedOrg) {
    if (!Array.isArray(organizations)) {
      return { status: "denied", reason: "organization_access_denied", org: null };
    }
    if (isObsoleteBootstrapOrgId(requestedOrg)) {
      return { status: "denied", reason: "obsolete_bootstrap_workspace", org: null };
    }
    var parsed = parseOrgSlug(requestedOrg);
    if (!parsed) {
      return { status: "denied", reason: "invalid_org", org: null };
    }
    var targetLower = parsed.slug.toLowerCase();
    var matches = [];
    for (var i = 0; i < organizations.length; i++) {
      var item = organizations[i];
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      var matchesUuid = typeof item.cloud_org_id === "string" && item.cloud_org_id.toLowerCase() === targetLower;
      var matchesId = typeof item.id === "string" && item.id === parsed.slug;
      var matchesSlug = typeof item.scm_owner_slug === "string" && item.scm_owner_slug.toLowerCase() === targetLower;
      if (matchesUuid || matchesId || matchesSlug) {
        matches.push(item);
      }
    }
    if (matches.length === 0) {
      return { status: "denied", reason: "organization_access_denied", org: null };
    }
    if (matches.length > 1) {
      return { status: "denied", reason: "ambiguous_organization", org: null };
    }
    var match = matches[0];
    if (isObsoleteBootstrapOrgId(match.id) ||
        (!isPurchaseFirstBillingOrganization(match) && (typeof match.scm_provider !== "string" || !match.scm_provider.trim()))) {
      return { status: "denied", reason: "obsolete_bootstrap_workspace", org: null };
    }
    if (!isVerifiedCustomerOrganization(match)) {
      return { status: "denied", reason: "organization_access_denied", org: null };
    }
    if (match.admin !== true) {
      return { status: "denied", reason: "admin_required", org: null };
    }
    return {
      status: "authorized",
      reason: null,
      org: normalizeAdminOrganizationRecord(match)
    };
  }

  function parseRepoSlug(raw) {
    if (typeof raw !== "string") return null;
    var trimmed = raw.trim();
    if (!trimmed || trimmed.length > 201 || hasControlOrSpace(trimmed)) return null;
    if (trimmed.includes("%") || trimmed.includes("?") || trimmed.includes("#") || trimmed.includes("\\")) {
      return null;
    }
    var parts = trimmed.split("/");
    if (parts.length !== 2) return null;
    var owner = parts[0];
    var repo = parts[1];
    if (!OWNER_PATTERN.test(owner) || owner.includes("..")) return null;
    if (!REPO_PATTERN.test(repo)) return null;
    if (repo.endsWith(".git")) return null;
    return {
      owner: owner,
      repo: repo,
      slug: owner + "/" + repo
    };
  }

  function parseRepoSearch(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var repoValues = params.getAll("repo");
    var repositoryValues = params.getAll("repository");
    var values = repoValues.length > 0 ? repoValues : repositoryValues;
    var alias = repoValues.length === 0 && repositoryValues.length > 0 ? "repository" : "repo";
    if (values.length === 0) {
      return { status: "absent", slug: null, valid: false };
    }
    if (values.length !== 1) {
      return { status: "invalid", slug: null, valid: false };
    }
    if (repoValues.length === 1 && repositoryValues.length === 1) {
      var p1 = parseRepoSlug(repoValues[0]);
      var p2 = parseRepoSlug(repositoryValues[0]);
      if (!p1 || !p2 || p1.slug.toLowerCase() !== p2.slug.toLowerCase()) {
        return { status: "invalid", slug: null, valid: false };
      }
    }
    var parsed = parseRepoSlug(values[0]);
    if (!parsed) {
      return { status: "invalid", slug: null, valid: false };
    }
    return { status: "valid", slug: parsed.slug, owner: parsed.owner, repo: parsed.repo, alias: alias, valid: true };
  }

  function isAllowedSiteOrigin(origin) {
    return typeof origin === "string" && (
      origin === CANONICAL_SITE_ORIGIN ||
      origin === "https://decapodlabs.github.io"
    );
  }

  function sanitizeReturnUrl(rawUrl, expectedOrigin, allowedPaths) {
    if (typeof rawUrl !== "string" || !rawUrl || rawUrl.length > 2048 || hasControlOrSpace(rawUrl)) {
      return null;
    }
    var target;
    try {
      target = new URL(rawUrl);
    } catch (_) {
      return null;
    }
    if (target.protocol !== "https:") return null;
    if (target.username || target.password || target.hash) return null;
    var originToMatch = typeof expectedOrigin === "string" && expectedOrigin
      ? expectedOrigin
      : CANONICAL_SITE_ORIGIN;
    if (target.origin !== originToMatch) return null;
    var paths = Array.isArray(allowedPaths) && allowedPaths.length
      ? allowedPaths
      : ["/signup", "/signup/", "/signup/index.html"];
    if (!paths.includes(target.pathname)) return null;
    return target.href;
  }

  function parseSafeReturnParam(search, expectedOrigin) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var rawValues = params.getAll("return_to").concat(params.getAll("redirect_to"));
    if (rawValues.length === 0) {
      return { status: "absent", url: null, valid: false };
    }
    if (rawValues.length !== 1) {
      return { status: "rejected", url: null, valid: false };
    }
    var safe = sanitizeReturnUrl(rawValues[0], expectedOrigin, [
      "/signup", "/signup/", "/signup/index.html",
      "/pricing", "/pricing/", "/pricing/index.html", "/pricing.html",
      "/cloud", "/cloud/", "/cloud/index.html",
      "/admin", "/admin/", "/admin/index.html",
      "/cloud/admin", "/cloud/admin/", "/cloud/admin/index.html",
      "/darkmatter", "/darkmatter/", "/darkmatter/index.html"
    ]);
    if (!safe) {
      return { status: "rejected", url: null, valid: false };
    }
    return { status: "valid", url: safe, valid: true };
  }

  function isTrustedApiOrigin(origin) {
    return typeof origin === "string" && TRUSTED_API_ORIGINS.includes(origin);
  }

  function isTrustedAuthUrl(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl || rawUrl.length > 2048 || hasControlOrSpace(rawUrl)) {
      return false;
    }
    var parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (_) {
      return false;
    }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.hash) {
      return false;
    }
    if (!isTrustedApiOrigin(parsed.origin)) return false;
    return parsed.pathname === "/auth" || parsed.pathname === CANONICAL_ONBOARDING_PREFIX + "/auth";
  }

  function isAllowedCheckoutUrl(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl || rawUrl.length > 4096 || hasControlOrSpace(rawUrl)) {
      return false;
    }
    var parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (_) {
      return false;
    }
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return false;
    return TRUSTED_CHECKOUT_HOSTS.includes(parsed.hostname);
  }

  function buildAuthAuthorizeUrl(options) {
    var opts = options || {};
    var authBaseUrl = opts.authBaseUrl || CONTROL_PLANE_AUTH_URL;
    if (!isTrustedAuthUrl(authBaseUrl)) {
      throw new Error("untrusted_auth_origin");
    }
    var provider = opts.provider || "github";
    if (!["github", "google", "gitlab"].includes(provider)) {
      throw new Error("invalid_provider");
    }
    var expectedOrigin = opts.expectedOrigin || CANONICAL_SITE_ORIGIN;
    var safeReturn = sanitizeReturnUrl(
      opts.returnTo || (expectedOrigin + "/signup/"),
      expectedOrigin,
      ["/signup", "/signup/", "/signup/index.html"]
    );
    if (!safeReturn) {
      throw new Error("hostile_return_url");
    }
    var url = new URL(authBaseUrl);
    var params = new URLSearchParams({
      provider: provider,
      return_to: safeReturn
    });
    if (opts.codeChallenge !== undefined && opts.codeChallenge !== null) {
      if (typeof opts.codeChallenge !== "string" || !PKCE_HASH_PATTERN.test(opts.codeChallenge)) {
        throw new Error("invalid_pkce_challenge");
      }
      params.set("code_challenge", opts.codeChallenge);
      params.set("code_challenge_method", "s256");
    }
    if (opts.scopes !== undefined && opts.scopes !== null && opts.scopes !== "") {
      if (provider !== "github" || opts.scopes !== "repo") {
        throw new Error("invalid_scopes");
      }
      params.set("scopes", "repo");
    }
    url.search = params.toString();
    return url.href;
  }

  function sanitizeAdminReturnUrl(rawUrl, expectedOrigin) {
    if (typeof rawUrl !== "string" || !rawUrl || rawUrl.length > 2048 || hasControlOrSpace(rawUrl)) {
      return null;
    }
    var target;
    try {
      target = new URL(rawUrl);
    } catch (_) {
      return null;
    }
    if (target.protocol !== "https:") return null;
    if (target.username || target.password || target.hash) return null;
    var originToMatch = typeof expectedOrigin === "string" && expectedOrigin
      ? expectedOrigin
      : CANONICAL_SITE_ORIGIN;
    if (target.origin !== originToMatch) return null;
    var parsedRoute = parseAdminRoute(target.pathname, target.search);
    if (parsedRoute.status === "invalid") return null;
    return target.href;
  }

  function parseSafeAdminReturnParam(search, expectedOrigin) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var rawValues = params.getAll("return_to").concat(params.getAll("redirect_to"));
    if (rawValues.length === 0) {
      return { status: "absent", url: null, valid: false };
    }
    if (rawValues.length !== 1) {
      return { status: "rejected", url: null, valid: false };
    }
    var safe = sanitizeAdminReturnUrl(rawValues[0], expectedOrigin);
    if (!safe) {
      return { status: "rejected", url: null, valid: false };
    }
    return { status: "valid", url: safe, valid: true };
  }

  function buildAdminAuthAuthorizeUrl(options) {
    var opts = options || {};
    var authBaseUrl = opts.authBaseUrl || CONTROL_PLANE_AUTH_URL;
    if (!isTrustedAuthUrl(authBaseUrl)) {
      throw new Error("untrusted_auth_origin");
    }
    var provider = opts.provider || "github";
    if (!["github", "google", "gitlab"].includes(provider)) {
      throw new Error("invalid_provider");
    }
    var expectedOrigin = opts.expectedOrigin || CANONICAL_SITE_ORIGIN;
    var safeReturn = sanitizeAdminReturnUrl(
      opts.returnTo || (expectedOrigin + "/darkmatter/"),
      expectedOrigin
    );
    if (!safeReturn) {
      throw new Error("hostile_return_url");
    }
    var url = new URL(authBaseUrl);
    var params = new URLSearchParams({
      provider: provider,
      return_to: safeReturn
    });
    if (opts.codeChallenge !== undefined && opts.codeChallenge !== null) {
      if (typeof opts.codeChallenge !== "string" || !PKCE_HASH_PATTERN.test(opts.codeChallenge)) {
        throw new Error("invalid_pkce_challenge");
      }
      params.set("code_challenge", opts.codeChallenge);
      params.set("code_challenge_method", "s256");
    }
    if (opts.scopes !== undefined && opts.scopes !== null && opts.scopes !== "") {
      if (provider !== "github" || opts.scopes !== "repo") {
        throw new Error("invalid_scopes");
      }
      params.set("scopes", "repo");
    }
    url.search = params.toString();
    return url.href;
  }

  function parseSeatParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var seatValues = params.getAll("seats");
    var contribValues = params.getAll("contributors");
    var values = seatValues.length > 0 ? seatValues : contribValues;
    var alias = seatValues.length === 0 && contribValues.length > 0 ? "contributors" : "seats";
    if (values.length === 0) return { status: "absent", seats: null, valid: false };
    if (values.length !== 1) return { status: "invalid", seats: null, valid: false };
    var raw = String(values[0] || "").trim();
    if (!/^[1-9][0-9]{0,3}$/.test(raw)) return { status: "invalid", seats: null, valid: false };
    var count = Number(raw);
    if (!Number.isSafeInteger(count) || count < 1 || count > 1000) {
      return { status: "invalid", seats: null, valid: false };
    }
    if (seatValues.length === 1 && contribValues.length === 1) {
      var altRaw = String(contribValues[0] || "").trim();
      if (!/^[1-9][0-9]{0,3}$/.test(altRaw) || Number(altRaw) !== count) {
        return { status: "invalid", seats: null, valid: false };
      }
    }
    return { status: "valid", seats: count, alias: alias, valid: true };
  }

  function parseObserverParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var obsValues = params.getAll("observers");
    var legacyValues = params.getAll("overseer_seats");
    var values = obsValues.length > 0 ? obsValues : legacyValues;
    var alias = obsValues.length === 0 && legacyValues.length > 0 ? "overseer_seats" : "observers";
    if (values.length === 0) return { status: "absent", observers: null, valid: false };
    if (values.length !== 1) return { status: "invalid", observers: null, valid: false };
    var raw = String(values[0] || "").trim();
    if (!/^(?:0|[1-9][0-9]{0,3})$/.test(raw)) return { status: "invalid", observers: null, valid: false };
    var count = Number(raw);
    if (!Number.isSafeInteger(count) || count < 0 || count > 1000) {
      return { status: "invalid", observers: null, valid: false };
    }
    if (obsValues.length === 1 && legacyValues.length === 1) {
      var altRaw = String(legacyValues[0] || "").trim();
      if (!/^(?:0|[1-9][0-9]{0,3})$/.test(altRaw) || Number(altRaw) !== count) {
        return { status: "invalid", observers: null, valid: false };
      }
    }
    return { status: "valid", observers: count, alias: alias, valid: true };
  }

  function normalizeBillingToken(raw) {
    var val = String(raw || "").trim().toLowerCase();
    if (val === "month" || val === "monthly") return "month";
    if (val === "year" || val === "annual" || val === "yearly") return "year";
    return null;
  }

  function parseBillingParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var billingValues = params.getAll("billing");
    var cadenceValues = params.getAll("cadence");
    var values = billingValues.length > 0 ? billingValues : cadenceValues;
    var alias = billingValues.length === 0 && cadenceValues.length > 0 ? "cadence" : "billing";
    if (values.length === 0) return { status: "absent", billing: null, valid: false };
    if (values.length !== 1) return { status: "invalid", billing: null, valid: false };
    var normalized = normalizeBillingToken(values[0]);
    if (!normalized) return { status: "invalid", billing: null, valid: false };
    if (billingValues.length === 1 && cadenceValues.length === 1) {
      if (normalizeBillingToken(cadenceValues[0]) !== normalized) {
        return { status: "invalid", billing: null, valid: false };
      }
    }
    return { status: "valid", billing: normalized, alias: alias, valid: true };
  }

  function parseContinuationParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var values = params.getAll("continuation");
    if (values.length === 0) return { status: "absent", continuation: null, valid: false };
    if (values.length !== 1) return { status: "invalid", continuation: null, valid: false };
    var val = String(values[0] || "").trim();
    if (!CONTINUATION_PATTERN.test(val)) return { status: "invalid", continuation: null, valid: false };
    return { status: "valid", continuation: val, valid: true };
  }

  function parseRepoCountParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var values = params.getAll("repos");
    if (values.length === 0) return { status: "absent", repos: null, valid: false };
    if (values.length !== 1) return { status: "invalid", repos: null, valid: false };
    var raw = String(values[0] || "").trim();
    if (!/^[1-9][0-9]{0,2}$/.test(raw)) return { status: "invalid", repos: null, valid: false };
    var count = Number(raw);
    if (!Number.isSafeInteger(count) || count < 1 || count > 100) {
      return { status: "invalid", repos: null, valid: false };
    }
    return { status: "valid", repos: count, valid: true };
  }

  var ALLOWED_SOURCES = Object.freeze(["desktop", "web", "pricing", "cli", "admin", "agent", "web_upsell"]);

  function parseSourceParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var values = params.getAll("source");
    if (values.length === 0) return { status: "absent", source: null, valid: false };
    if (values.length !== 1) return { status: "invalid", source: null, valid: false };
    var val = String(values[0] || "").trim().toLowerCase();
    if (!ALLOWED_SOURCES.includes(val)) {
      return { status: "invalid", source: null, valid: false };
    }
    return { status: "valid", source: val, valid: true };
  }

  function parsePurchaseContractParam(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var values = params.getAll("purchase_contract");
    if (values.length === 0) return { status: "absent", contract: null, valid: false };
    if (values.length !== 1) return { status: "invalid", contract: null, valid: false };
    var val = String(values[0] || "").trim().toLowerCase();
    if (val === "darkmatter_pro" || val === "darkmatter-pro" || val === "pro" || val === "v1") {
      return { status: "valid", contract: "darkmatter_pro", valid: true };
    }
    return { status: "invalid", contract: null, valid: false };
  }

  var ACTIVATION_STAGES = Object.freeze([
    Object.freeze({ id: "purchase", label: "Purchase" }),
    Object.freeze({ id: "settlement_verified", label: "Settlement verified" }),
    Object.freeze({ id: "organization_provisioned", label: "Organization provisioned" }),
    Object.freeze({ id: "repository_authorized", label: "Repository authorized" }),
    Object.freeze({ id: "seats_assigned", label: "Seats assigned" }),
    Object.freeze({ id: "workspace_connected", label: "Workspace connected" }),
    Object.freeze({ id: "first_shared_evidence_verified", label: "First shared evidence verified" })
  ]);

  function buildActivationProgression(input) {
    var s = input && typeof input === "object" ? input : {};
    var orderState = typeof s.orderState === "string" ? s.orderState.toLowerCase() : "";
    var paymentConfirmed = Boolean(
      s.paymentConfirmed === true ||
      s.paymentVerified === true ||
      orderState === "paid" ||
      s.backendAuthorized === true ||
      s.readOnlyReady === true
    );
    var purchaseDone = Boolean(s.purchaseSubmitted === true || paymentConfirmed);
    var settlementDone = Boolean(paymentConfirmed);
    var orgProvisioned = Boolean(settlementDone && (s.organizationProvisioned === true || (typeof s.organizationId === "string" && s.organizationId.length > 0)));
    var repoAuthorized = Boolean(orgProvisioned && (s.repositoryAuthorized === true || s.backendAuthorized === true || s.readOnlyReady === true));
    var seatsAssigned = Boolean(repoAuthorized && (s.seatsAssigned === true || s.backendAuthorized === true || s.readOnlyReady === true));
    var workspaceConnected = Boolean(seatsAssigned && (s.workspaceConnected === true || s.backendAuthorized === true || s.readOnlyReady === true));
    var evidenceVerified = Boolean(workspaceConnected && s.firstSharedEvidenceVerified === true);

    var flags = [
      purchaseDone,
      settlementDone,
      orgProvisioned,
      repoAuthorized,
      seatsAssigned,
      workspaceConnected,
      evidenceVerified
    ];
    var currentIdx = flags.indexOf(false);
    var activationComplete = currentIdx === -1;
    var stages = [];
    for (var i = 0; i < ACTIVATION_STAGES.length; i++) {
      var st = flags[i] ? "done" : (i === currentIdx ? "current" : "pending");
      stages.push({
        id: ACTIVATION_STAGES[i].id,
        label: ACTIVATION_STAGES[i].label,
        status: st
      });
    }
    var currentStage = activationComplete
      ? ACTIVATION_STAGES[ACTIVATION_STAGES.length - 1]
      : ACTIVATION_STAGES[currentIdx];
    var doneCount = flags.filter(Boolean).length;
    var summary = activationComplete
      ? "Stage 7/7: First shared evidence verified (activation complete)."
      : ("Stage " + (currentIdx + 1) + "/7: " + currentStage.label + (paymentConfirmed ? " (payment confirmed; do not pay again)." : "."));
    return {
      stages: stages,
      completedCount: doneCount,
      totalCount: ACTIVATION_STAGES.length,
      currentStageId: currentStage.id,
      currentStageLabel: currentStage.label,
      paymentConfirmed: paymentConfirmed,
      activationComplete: activationComplete,
      allowDuplicateCheckout: !paymentConfirmed,
      summary: summary
    };
  }

  function parsePurchaseIntent(search) {
    var params = search instanceof URLSearchParams
      ? search
      : new URLSearchParams(typeof search === "string" ? search : "");
    var repo = parseRepoSearch(params);
    var repos = parseRepoCountParam(params);
    var seats = parseSeatParam(params);
    var observers = parseObserverParam(params);
    var billing = parseBillingParam(params);
    var source = parseSourceParam(params);
    var contract = parsePurchaseContractParam(params);
    var intentRaw = String(params.get("intent") || "").trim().toLowerCase();
    var intent = intentRaw === "onboard" ? "onboard" : null;
    var present = Boolean(
      contract.valid ||
      intent === "onboard" ||
      repo.valid ||
      (source.valid && (source.source === "desktop" || source.source === "pricing" || source.source === "cli" || source.source === "web" || source.source === "agent" || source.source === "web_upsell")) ||
      seats.valid ||
      observers.valid ||
      repos.valid ||
      billing.valid
    );
    var legacyMapped = Boolean(
      (seats.valid && seats.alias === "contributors") ||
      (billing.valid && billing.alias === "cadence") ||
      (repo.valid && repo.alias === "repository") ||
      (observers.valid && observers.alias === "overseer_seats")
    );
    return {
      present: present,
      purchaseContract: contract.valid ? contract.contract : (present ? "darkmatter_pro" : null),
      source: source.valid ? source.source : null,
      repo: repo.valid ? repo.slug : null,
      repos: repos.valid ? repos.repos : (repo.valid ? 1 : null),
      seats: seats.valid ? seats.seats : null,
      observers: observers.valid ? observers.observers : null,
      billing: billing.valid ? billing.billing : null,
      intent: intent || (present ? "onboard" : null),
      legacyMapped: legacyMapped
    };
  }

  function buildPurchaseHandoffUrl(options) {
    var opts = options || {};
    var origin = opts.origin || CANONICAL_SITE_ORIGIN;
    var base = sanitizeReturnUrl(origin + accountPath, origin, [accountPath]);
    if (!base) {
      throw new Error("hostile_return_url");
    }
    var url = new URL(base);
    url.searchParams.set("intent", "onboard");
    url.searchParams.set("purchase_contract", purchaseContract);
    var repoVal = opts.repo || opts.repository;
    if (repoVal) {
      var parsed = parseRepoSlug(repoVal);
      if (parsed) {
        url.searchParams.set("repo", parsed.slug);
      }
    }
    if (opts.repos !== undefined && opts.repos !== null) {
      var repoNum = Math.floor(Number(opts.repos));
      if (Number.isSafeInteger(repoNum) && repoNum >= 1 && repoNum <= 100) {
        url.searchParams.set("repos", String(repoNum));
      }
    }
    var seatInput = opts.seats !== undefined && opts.seats !== null ? opts.seats : opts.contributors;
    if (seatInput !== undefined && seatInput !== null) {
      var seatNum = Math.floor(Number(seatInput));
      if (Number.isSafeInteger(seatNum) && seatNum >= 1 && seatNum <= 1000) {
        url.searchParams.set("seats", String(seatNum));
      }
    }
    var obsInput = opts.observers !== undefined && opts.observers !== null ? opts.observers : opts.overseerSeats;
    if (obsInput !== undefined && obsInput !== null) {
      var obsNum = Math.floor(Number(obsInput));
      if (Number.isSafeInteger(obsNum) && obsNum >= 0 && obsNum <= 1000) {
        url.searchParams.set("observers", String(obsNum));
      }
    }
    var billingNorm = normalizeBillingToken(opts.billing !== undefined && opts.billing !== null ? opts.billing : opts.cadence);
    if (billingNorm) {
      url.searchParams.set("billing", billingNorm);
    }
    if (typeof opts.source === "string") {
      var src = opts.source.trim().toLowerCase();
      if (ALLOWED_SOURCES.includes(src)) {
        url.searchParams.set("source", src);
      }
    }
    return url.href;
  }

  function buildSignupHandoffUrl(options) {
    var opts = options || {};
    var origin = opts.origin || CANONICAL_SITE_ORIGIN;
    var base = sanitizeReturnUrl(origin + "/signup/", origin, ["/signup/"]);
    if (!base) {
      throw new Error("hostile_return_url");
    }
    var url = new URL(base);
    if (opts.repo) {
      var parsed = parseRepoSlug(opts.repo);
      if (parsed) {
        url.searchParams.set("repo", parsed.slug);
      }
    }
    if (opts.repos !== undefined && opts.repos !== null) {
      var repoNum = Math.floor(Number(opts.repos));
      if (Number.isSafeInteger(repoNum) && repoNum >= 1 && repoNum <= 100) {
        url.searchParams.set("repos", String(repoNum));
      }
    }
    var normalizedBilling = opts.billing === "annual" ? "year" : opts.billing;
    if (normalizedBilling === "month" || normalizedBilling === "year") {
      url.searchParams.set("billing", normalizedBilling);
    }
    if (opts.seats !== undefined && opts.seats !== null) {
      var seatNum = Math.floor(Number(opts.seats));
      if (Number.isSafeInteger(seatNum) && seatNum >= 1 && seatNum <= 1000) {
        url.searchParams.set("seats", String(seatNum));
      }
    }
    if (typeof opts.source === "string" && ["pricing", "cli", "admin"].includes(opts.source.trim().toLowerCase())) {
      url.searchParams.set("source", opts.source.trim().toLowerCase());
    }
    return url.href;
  }

  function isSupportedApiContractVersion(raw) {
    if (raw === undefined || raw === null || raw === "") return true;
    if (typeof raw === "number") return Number.isSafeInteger(raw) && SUPPORTED_API_CONTRACT_MAJORS.includes(raw);
    if (typeof raw !== "string") return false;
    var trimmed = raw.trim();
    if (!trimmed || trimmed.length > 32) return false;
    var match = /^(\d+)(?:\.\d+)?$/.exec(trimmed);
    if (!match) return false;
    return SUPPORTED_API_CONTRACT_MAJORS.includes(Number(match[1]));
  }

  function readDocumentContractMeta(doc) {
    if (!doc || typeof doc.querySelector !== "function") {
      return { status: "compatible", contractVersion: CONTRACT_VERSION, assetRelease: null, legacy: true };
    }
    var contractMeta = doc.querySelector('meta[name="decapod-flow-contract"]');
    if (contractMeta) {
      var rawContract = typeof contractMeta.getAttribute === "function"
        ? contractMeta.getAttribute("content")
        : contractMeta.content;
      if (String(rawContract || "").trim() !== String(CONTRACT_VERSION)) {
        return {
          status: "incompatible",
          reason: "unsupported_html_contract",
          contractVersion: rawContract || null,
          assetRelease: null,
          legacy: false
        };
      }
    }
    var releaseMeta = doc.querySelector('meta[name="decapod-asset-release"]');
    var releaseVal = releaseMeta
      ? (typeof releaseMeta.getAttribute === "function" ? releaseMeta.getAttribute("content") : releaseMeta.content)
      : null;
    return {
      status: "compatible",
      contractVersion: CONTRACT_VERSION,
      assetRelease: typeof releaseVal === "string" && releaseVal ? releaseVal.trim() : null,
      legacy: !contractMeta
    };
  }

  function checkPageCoherence(options) {
    var opts = options || {};
    var doc = opts.document || root.document;
    var requiredIds = Array.isArray(opts.requiredIds) ? opts.requiredIds : [];
    var docMeta = readDocumentContractMeta(doc);
    if (docMeta.status !== "compatible") {
      return { ok: false, reason: docMeta.reason || "unsupported_html_contract", meta: docMeta };
    }
    if (opts.strictRelease === true && docMeta.assetRelease && docMeta.assetRelease !== ASSET_RELEASE) {
      return { ok: false, reason: "asset_release_skew", meta: docMeta };
    }
    if (!doc || typeof doc.getElementById !== "function") {
      return { ok: false, reason: "missing_document", meta: docMeta };
    }
    for (var i = 0; i < requiredIds.length; i++) {
      if (!doc.getElementById(requiredIds[i])) {
        return { ok: false, reason: "missing_required_dom_anchor:" + requiredIds[i], meta: docMeta };
      }
    }
    return { ok: true, reason: null, meta: docMeta };
  }

  function scrubSensitiveLocation(loc, hist, options) {
    if (!loc || !hist || typeof hist.replaceState !== "function") return false;
    var opts = options || {};
    var extraKeys = Array.isArray(opts.extraKeys) ? opts.extraKeys : [];
    var keys = SENSITIVE_QUERY_PARAMS.concat(extraKeys);
    var searchStr = typeof loc.search === "string" ? loc.search : "";
    var hashStr = typeof loc.hash === "string" ? loc.hash : "";
    var pathname = typeof loc.pathname === "string" && loc.pathname ? loc.pathname : "/";
    var params = new URLSearchParams(searchStr);
    var changed = false;

    for (var i = 0; i < keys.length; i++) {
      if (params.has(keys[i])) {
        params.delete(keys[i]);
        changed = true;
      }
    }
    var nextHash = hashStr;
    if (hashStr && (hasHostileFragmentTokens(hashStr) || opts.stripAllHash === true)) {
      nextHash = "";
      changed = true;
    }
    if (!changed) return false;
    var nextQuery = params.toString();
    var target = pathname + (nextQuery ? "?" + nextQuery : "") + nextHash;
    try {
      hist.replaceState(null, "", target);
      return true;
    } catch (_) {
      return false;
    }
  }

  function createCoherenceChannel(options) {
    var opts = options || {};
    var ChannelCtor = opts.BroadcastChannel ||
      (typeof window !== "undefined" && typeof BroadcastChannel === "function" ? BroadcastChannel : null);
    if (typeof ChannelCtor !== "function") {
      return {
        announceReady: function () {},
        broadcastAuthInvalidated: function () {},
        broadcastIntentSync: function () {},
        broadcastCheckoutEvent: function () {},
        close: function () {}
      };
    }
    var channel;
    try {
      channel = new ChannelCtor("decapod-cloud-coherence");
    } catch (_) {
      return {
        announceReady: function () {},
        broadcastAuthInvalidated: function () {},
        broadcastIntentSync: function () {},
        broadcastCheckoutEvent: function () {},
        close: function () {}
      };
    }
    var tabId = randomSecret();
    var onSkew = typeof opts.onSkew === "function" ? opts.onSkew : function () {};
    var onAuthInvalidated = typeof opts.onAuthInvalidated === "function" ? opts.onAuthInvalidated : function () {};
    var onIntentSync = typeof opts.onIntentSync === "function" ? opts.onIntentSync : function () {};
    var onCheckoutEvent = typeof opts.onCheckoutEvent === "function" ? opts.onCheckoutEvent : function () {};

    channel.onmessage = function (ev) {
      var msg = ev && ev.data;
      if (!msg || typeof msg !== "object" || msg.tabId === tabId) return;
      if (msg.type === "tab_hello" || msg.type === "release_skew") {
        if ((typeof msg.contractVersion === "number" && msg.contractVersion !== CONTRACT_VERSION) ||
            (typeof msg.assetRelease === "string" && msg.assetRelease && msg.assetRelease !== ASSET_RELEASE)) {
          onSkew(msg);
        }
        return;
      }
      if (msg.type === "auth_invalidated") {
        onAuthInvalidated(msg);
        return;
      }
      if (msg.type === "intent_sync") {
        onIntentSync(msg);
        return;
      }
      if (msg.type === "checkout_started" || msg.type === "checkout_returned" || msg.type === "fulfillment_status" ||
          msg.type === "account_history_invalidated") {
        onCheckoutEvent(msg);
      }
    };

    function safePost(payload) {
      try {
        channel.postMessage(Object.assign({ tabId: tabId }, payload));
      } catch (_) {}
    }

    return {
      announceReady: function () {
        safePost({
          type: "tab_hello",
          contractVersion: CONTRACT_VERSION,
          assetRelease: ASSET_RELEASE
        });
      },
      broadcastAuthInvalidated: function (projectOrigin) {
        safePost({
          type: "auth_invalidated",
          projectOrigin: typeof projectOrigin === "string" ? projectOrigin : null,
          contractVersion: CONTRACT_VERSION
        });
      },
      broadcastIntentSync: function (payload) {
        var p = payload && typeof payload === "object" ? payload : {};
        var repoParsed = typeof p.repo === "string" ? parseRepoSlug(p.repo) : null;
        safePost({
          type: "intent_sync",
          page: typeof p.page === "string" ? p.page : null,
          repo: repoParsed ? repoParsed.slug : null,
          billing: p.billing === "year" || p.billing === "month" ? p.billing : null,
          contractVersion: CONTRACT_VERSION,
          assetRelease: ASSET_RELEASE
        });
      },
      broadcastCheckoutEvent: function (eventType, payload) {
        // A history-only signal must never invoke legacy repository access recovery.
        if (eventType === "account_history_invalidated") {
          if (payload && typeof payload.projectOrigin === "string") {
            safePost({ type: eventType, projectOrigin: payload.projectOrigin });
          }
          return;
        }
        if (!["checkout_started", "checkout_returned", "fulfillment_status"].includes(eventType)) return;
        var p = payload && typeof payload === "object" ? payload : {};
        safePost({
          type: eventType,
          projectOrigin: typeof p.projectOrigin === "string" ? p.projectOrigin : null,
          organizationId: typeof p.organizationId === "string" ? p.organizationId : null,
          projectId: typeof p.projectId === "string" ? p.projectId : null,
          orderId: typeof p.orderId === "string" ? p.orderId : null,
          quoteId: typeof p.quoteId === "string" ? p.quoteId : null,
          requestId: typeof p.requestId === "string" ? p.requestId : null,
          state: typeof p.state === "string" ? p.state : null,
          contractVersion: CONTRACT_VERSION,
          assetRelease: ASSET_RELEASE
        });
      },
      close: function () {
        try {
          if (typeof channel.close === "function") channel.close();
        } catch (_) {}
      }
    };
  }

  function validateSessionRecord(value, expectedProjectOrigin, currentUnixSeconds) {
    var now = Number.isSafeInteger(currentUnixSeconds) ? currentUnixSeconds : nowSeconds();
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    if (value.contract_version !== undefined && value.contract_version !== CONTRACT_VERSION) return false;
    if (!isTrustedApiOrigin(value.origin)) return false;
    if (expectedProjectOrigin && value.origin !== expectedProjectOrigin) return false;
    if (typeof value.access_token !== "string" || value.access_token.length === 0 || value.access_token.length > 16384) {
      return false;
    }
    if (/\s/.test(value.access_token)) return false;
    if (!Number.isSafeInteger(value.expires_at) || value.expires_at <= now + 15) return false;
    return true;
  }

  function hasHostileFragmentTokens(fragmentString) {
    var fragment = new URLSearchParams(
      typeof fragmentString === "string" && fragmentString.startsWith("#")
        ? fragmentString.slice(1)
        : (typeof fragmentString === "string" ? fragmentString : "")
    );
    return fragment.has("access_token") || fragment.has("refresh_token") || fragment.has("provider_token");
  }

  function listVerifiedProviders(user) {
    if (!user || !Array.isArray(user.identities)) return [];
    var out = [];
    for (var i = 0; i < user.identities.length; i++) {
      var item = user.identities[i];
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      if (item.user_id && user.id && item.user_id !== user.id) continue;
      if (PROVIDERS.includes(item.provider) && !out.includes(item.provider)) {
        out.push(item.provider);
      }
    }
    return out;
  }

  function hasVerifiedProvider(user, provider) {
    return listVerifiedProviders(user).includes(provider);
  }

  function classifyAccessState(payload, errorCode) {
    if (errorCode) {
      if (errorCode === "organization_already_enrolled") return "organization_already_enrolled";
      if (errorCode === "repository_already_enrolled") return "repository_already_enrolled";
      if (errorCode === "admin_approval_required" || errorCode === "admin_required") {
        return "admin_approval_required";
      }
      if (errorCode === "code_host_link_required") return "code_host_link_required";
      if (errorCode === "provider_link_stepup_required") return "provider_link_stepup_required";
      if (errorCode === "pending_fulfillment" || errorCode === "payment_pending") {
        return "pending_fulfillment";
      }
      if (errorCode === "billing_not_configured" || errorCode === "live_sale_disabled") {
        return "billing_disabled";
      }
    }
    if (!payload || typeof payload !== "object") return "unauthenticated";
    if (payload.status === "provider_link_stepup_required" || payload.identity_state === "stepup_required") {
      return "provider_link_stepup_required";
    }
    if (payload.status === "code_host_link_required") return "code_host_link_required";
    if (payload.status === "organization_already_enrolled") return "organization_already_enrolled";
    if (payload.status === "admin_approval_required") return "admin_approval_required";
    if (payload.status === "pending_fulfillment" || payload.status === "payment_pending") return "pending_fulfillment";
    if (payload.backend_authorized === true && (payload.status === "active" || payload.status === "ready")) return "ready";
    if (payload.status === "entitlement_required") return "entitlement_required";
    if (payload.status === "registration_required") return "registration_required";
    return "pending_verification";
  }

  var CORRELATION_ID_PATTERN = /^[A-Za-z0-9_.:-]{4,128}$/;

  function sanitizeCorrelationId(raw) {
    if (typeof raw !== "string") return null;
    var trimmed = raw.trim();
    if (!CORRELATION_ID_PATTERN.test(trimmed)) return null;
    // Never accept JWT-shaped strings (three base64url segments) or secret prefixes as support refs.
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed)) return null;
    if (/^(?:gh[pousr]_|github_pat_|[sr]k_(?:live|test)_|sb_secret_)/i.test(trimmed)) return null;
    return trimmed;
  }

  function extractCorrelationRef(response, data, fallbackRequestId) {
    var headers = response && response.headers && typeof response.headers.get === "function"
      ? response.headers
      : null;
    var headerCandidates = headers
      ? [headers.get("x-request-id"), headers.get("x-correlation-id"), headers.get("cf-ray")]
      : [];
    for (var i = 0; i < headerCandidates.length; i++) {
      var cleanHeader = sanitizeCorrelationId(headerCandidates[i]);
      if (cleanHeader) return cleanHeader;
    }
    if (data && typeof data === "object" && !Array.isArray(data)) {
      var dataCandidates = [
        data.request_id,
        data.correlation_id,
        data.trace_id,
        data.error && typeof data.error === "object" ? data.error.request_id : null
      ];
      for (var j = 0; j < dataCandidates.length; j++) {
        var cleanData = sanitizeCorrelationId(dataCandidates[j]);
        if (cleanData) return cleanData;
      }
    }
    return sanitizeCorrelationId(fallbackRequestId);
  }

  function parseRetryAfterSeconds(rawHeader) {
    if (typeof rawHeader !== "string") return null;
    var trimmed = rawHeader.trim();
    if (!trimmed || trimmed.length > 64) return null;
    if (/^\d+$/.test(trimmed)) {
      var secs = Number(trimmed);
      if (Number.isSafeInteger(secs) && secs >= 1) return Math.min(secs, 3600);
      return null;
    }
    var parsedMs = Date.parse(trimmed);
    if (!Number.isFinite(parsedMs)) return null;
    var deltaSec = Math.ceil((parsedMs - Date.now()) / 1000);
    if (deltaSec < 1) return 1;
    return Math.min(deltaSec, 3600);
  }

  function extractRetryAfterSeconds(err) {
    if (!err || typeof err !== "object") return null;
    if (Number.isSafeInteger(err.retryAfterSec) && err.retryAfterSec > 0) {
      return Math.min(err.retryAfterSec, 3600);
    }
    if (Number.isSafeInteger(err.retryAfterMs) && err.retryAfterMs > 0) {
      return Math.min(Math.ceil(err.retryAfterMs / 1000), 3600);
    }
    var rec = err.recovery && typeof err.recovery === "object" ? err.recovery : null;
    if (rec && Number.isSafeInteger(rec.retry_after_seconds) && rec.retry_after_seconds > 0) {
      return Math.min(rec.retry_after_seconds, 3600);
    }
    return null;
  }

  function computeRetryDelayMs(err, baseMs, maxMs) {
    var floor = Number.isSafeInteger(baseMs) && baseMs >= 0 ? baseMs : 2500;
    var cap = Number.isSafeInteger(maxMs) && maxMs >= floor ? maxMs : 15000;
    var sec = extractRetryAfterSeconds(err);
    if (sec && sec > 0) {
      return Math.max(floor, Math.min(sec * 1000, cap));
    }
    return floor;
  }

  function classifyCustomerTransition(errorOrPayload, options) {
    var opts = options || {};
    var afterSubmit = opts.afterSubmit === true;
    var rawCode = "";
    var httpStatus = 0;
    var recovery = null;
    var isNetworkDrop = false;
    if (typeof errorOrPayload === "string") {
      rawCode = errorOrPayload.trim().toLowerCase();
    } else if (errorOrPayload && typeof errorOrPayload === "object") {
      rawCode = String(
        (errorOrPayload.error && errorOrPayload.error.code) ||
        errorOrPayload.code ||
        errorOrPayload.message ||
        errorOrPayload.status ||
        ""
      ).trim().toLowerCase();
      httpStatus = Number.isSafeInteger(errorOrPayload.status) ? errorOrPayload.status : 0;
      recovery = errorOrPayload.recovery || (errorOrPayload.error && errorOrPayload.error.recovery) || null;
      isNetworkDrop = errorOrPayload.isNetworkDrop === true;
    }
    var retryAfterSec = extractRetryAfterSeconds(errorOrPayload);
    var waitNote = retryAfterSec
      ? (" Wait " + retryAfterSec + (retryAfterSec === 1 ? " second" : " seconds") + " before retrying.")
      : " Wait a moment before retrying.";

    if (
      rawCode === "quota_exceeded" ||
      rawCode === "capacity_exceeded" ||
      rawCode === "repository_capacity_exhausted" ||
      rawCode === "seat_limit" ||
      rawCode === "seat_limit_reached" ||
      rawCode === "overage_cap_exhausted"
    ) {
      return {
        kind: "capacity_limit",
        code: rawCode,
        title: "Capacity limit reached",
        message: "Your organization reached its current capacity or seat limit. Review usage or add seats to continue.",
        retryable: false,
        retryAfterSec: null,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: false,
        requiresRefreshReconcile: false
      };
    }

    if (
      rawCode === "order_pending" ||
      rawCode === "quote_confirmation_required" ||
      rawCode === "pending_fulfillment" ||
      rawCode === "payment_pending" ||
      rawCode === "billing_amendment_pending"
    ) {
      return {
        kind: "payment_pending",
        code: rawCode,
        title: "Payment confirmation pending",
        message: "A subscription update is already awaiting payment confirmation. Refresh status instead of starting another checkout.",
        retryable: true,
        retryAfterSec: retryAfterSec,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: true,
        requiresRefreshReconcile: true
      };
    }

    if (
      rawCode === "placement_not_ready" ||
      rawCode === "placement_generation_stale" ||
      rawCode === "placement_quarantined" ||
      rawCode === "upgrade_state_conflict"
    ) {
      return {
        kind: "service_maintenance",
        code: rawCode,
        title: "Service maintenance in progress",
        message: "Your workspace is completing a routine service transition. Your usage history and any pending checkout are preserved." + (retryAfterSec ? waitNote : " Check back shortly."),
        retryable: true,
        retryAfterSec: retryAfterSec,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: true,
        requiresRefreshReconcile: true
      };
    }

    var recClass = recovery && typeof recovery.classification === "string" ? recovery.classification : "";
    var isTransientDrop = isNetworkDrop || httpStatus === 0 || httpStatus === 502 || httpStatus === 503 || httpStatus === 504 || rawCode === "service_unavailable";
    if (
      rawCode === "reconciliation_required" ||
      rawCode === "reconciliation_not_ready" ||
      rawCode === "remote_creation_recovery_required" ||
      rawCode === "effect_not_observed" ||
      rawCode === "timeout" ||
      rawCode === "uncertain" ||
      rawCode === "outcome_unknown" ||
      recClass === "outcome_unknown" ||
      (afterSubmit && isTransientDrop)
    ) {
      return {
        kind: "unknown_outcome",
        code: rawCode || "outcome_unknown",
        title: "Update status unconfirmed",
        message: "The connection was interrupted after submitting your request, so its outcome could not be confirmed yet. Refresh status to reconcile before trying again; do not submit a duplicate request.",
        retryable: false,
        retryAfterSec: retryAfterSec,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: true,
        requiresRefreshReconcile: true
      };
    }

    if (
      rawCode === "rate_limited" ||
      rawCode === "noisy_neighbor_throttled" ||
      rawCode === "service_busy" ||
      rawCode === "service_unavailable" ||
      rawCode === "storage_unavailable" ||
      httpStatus === 429 ||
      httpStatus === 502 ||
      httpStatus === 503 ||
      httpStatus === 504
    ) {
      var isBusy = rawCode === "rate_limited" || rawCode === "noisy_neighbor_throttled" || rawCode === "service_busy" || httpStatus === 429;
      return {
        kind: "temporarily_unavailable",
        code: rawCode || (isBusy ? "rate_limited" : "service_unavailable"),
        title: isBusy ? "Temporarily busy" : "Temporarily unavailable",
        message: (isBusy ? "Requests are temporarily rate limited." : "ABAXI Studio is temporarily unavailable.") + waitNote + " No duplicate action is needed.",
        retryable: true,
        retryAfterSec: retryAfterSec,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: true,
        requiresRefreshReconcile: false
      };
    }

    if (rawCode === "assignments_exceed_future_capacity") {
      return {
        kind: "capacity_conflict",
        code: rawCode,
        title: "Assigned seats exceed requested capacity",
        message: "This change would leave fewer seats than currently assigned members. Keep existing repository seats or revoke unused assignments before trying again.",
        retryable: false,
        retryAfterSec: null,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: false,
        requiresRefreshReconcile: true
      };
    }

    if (rawCode === "order_pending" || rawCode === "order_conflict") {
      return {
        kind: "order_pending",
        code: rawCode,
        title: "Pending billing order",
        message: "Another billing update is already in progress for this organization. Review or cancel the pending order in Billing before trying again.",
        retryable: false,
        retryAfterSec: null,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: true,
        requiresRefreshReconcile: true
      };
    }

    if (rawCode === "quote_expired" || rawCode === "quote_stale" || rawCode === "quote_mismatch") {
      return {
        kind: "quote_stale",
        code: rawCode,
        title: "Quote expired",
        message: "That quote expired or no longer matches your current selection. Refresh the quote and try again.",
        retryable: true,
        retryAfterSec: null,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: false,
        requiresRefreshReconcile: false
      };
    }

    if (rawCode === "billing_amendment_pending") {
      return {
        kind: "amendment_pending",
        code: rawCode,
        title: "Subscription update in progress",
        message: "A subscription change is currently settling. Refresh Billing status in a moment before making another change.",
        retryable: true,
        retryAfterSec: retryAfterSec,
        allowDuplicateSubmit: false,
        preserveUsageView: true,
        preserveCheckoutContinuation: true,
        requiresRefreshReconcile: true
      };
    }

    return {
      kind: "action_failed",
      code: rawCode || "unknown",
      title: "Action could not be completed",
      message: "Action could not be completed right now.",
      retryable: true,
      retryAfterSec: retryAfterSec,
      allowDuplicateSubmit: true,
      preserveUsageView: false,
      preserveCheckoutContinuation: false,
      requiresRefreshReconcile: false
    };
  }

  function defaultSleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function createBoundedPoller(options) {
    var opts = options || {};
    var maxAttempts = Number.isSafeInteger(opts.maxAttempts) && opts.maxAttempts > 0 ? opts.maxAttempts : 12;
    var intervalMs = Number.isSafeInteger(opts.intervalMs) && opts.intervalMs >= 0 ? opts.intervalMs : 2500;
    var checkFn = opts.checkFn;
    var onUpdate = typeof opts.onUpdate === "function" ? opts.onUpdate : function () {};
    var sleepFn = typeof opts.sleepFn === "function" ? opts.sleepFn : defaultSleep;
    var isCancelled = typeof opts.isCancelled === "function" ? opts.isCancelled : function () { return false; };
    var lastError = null;

    for (var attempt = 1; attempt <= maxAttempts; attempt++) {
      if (isCancelled()) return { outcome: "cancelled", attempts: attempt - 1 };
      onUpdate({ phase: "checking", attempt: attempt, maxAttempts: maxAttempts });
      var result = null;
      try {
        result = await checkFn(attempt);
      } catch (err) {
        if (err && (
          err.status === 401 ||
          err.status === 403 ||
          err.name === "AbortError" ||
          err.message === "invalid_token" ||
          err.message === "admin_required" ||
          err.message === "organization_access_denied" ||
          err.message === "forbidden" ||
          err.message === "contract_version_mismatch" ||
          err.message === "client_version_skew" ||
          err.message === "sign_in_required" ||
          err.message === "auth_account_changed"
        )) {
          throw err;
        }
        lastError = err;
        if (isCancelled()) return { outcome: "cancelled", attempts: attempt };
        if (attempt < maxAttempts) {
          var transition = classifyCustomerTransition(err);
          var retryWaitMs = intervalMs;
          if (transition.kind === "temporarily_unavailable" || transition.kind === "service_maintenance") {
            retryWaitMs = computeRetryDelayMs(err, intervalMs, 15000);
          }
          onUpdate({ phase: "waiting", attempt: attempt, maxAttempts: maxAttempts, error: err, transition: transition, retryWaitMs: retryWaitMs });
          await sleepFn(retryWaitMs);
        }
        continue;
      }
      if (isCancelled()) return { outcome: "cancelled", attempts: attempt };
      var state = classifyAccessState(result);
      if (typeof opts.isReady === "function" ? opts.isReady(result, state) === true : state === "ready") {
        return { outcome: "ready", attempts: attempt, result: result };
      }
      if (state === "organization_already_enrolled" || state === "admin_approval_required") {
        return { outcome: state, attempts: attempt, result: result };
      }
      if (attempt < maxAttempts) {
        onUpdate({ phase: "waiting", attempt: attempt, maxAttempts: maxAttempts, result: result });
        await sleepFn(intervalMs);
      }
    }
    return { outcome: "pending_timeout", attempts: maxAttempts, lastError: lastError };
  }

  async function readBoundedResponseJson(res, maxBytes) {
    var limit = maxBytes || 16384;
    if (!res.body || typeof res.body.getReader !== "function") {
      return await res.json();
    }
    var reader = res.body.getReader();
    var chunks = [];
    var total = 0;
    try {
      while (true) {
        var step = await reader.read();
        if (step.done) break;
        total += step.value.length;
        if (total > limit) throw new Error("payload_too_large");
        chunks.push(step.value);
      }
    } finally {
      if (typeof reader.cancel === "function") await reader.cancel().catch(function () {});
    }
    var buf = new Uint8Array(total);
    var offset = 0;
    for (var i = 0; i < chunks.length; i++) {
      buf.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    var text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    return JSON.parse(text);
  }

  function normalizeDiscoveryProfile(data, apiOrigin, authBaseUrl) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    if (!isTrustedApiOrigin(apiOrigin) || !isTrustedAuthUrl(authBaseUrl)) return null;
    if (data.version !== undefined && data.version !== CONTRACT_VERSION) return null;
    if (data.schema !== undefined && data.schema !== "dactyl_api") return null;
    if (typeof data.project_origin !== "string" || !isTrustedApiOrigin(data.project_origin)) return null;
    if (typeof data.publishable_key !== "string" || !data.publishable_key.startsWith("sb_publishable_") || /[^A-Za-z0-9_-]/.test(data.publishable_key)) {
      return null;
    }
    var rawProviders = data.auth_providers;
    var providers = {
      github: rawProviders ? Boolean(rawProviders.github) : true,
      google: rawProviders ? Boolean(rawProviders.google) : false,
      gitlab: rawProviders ? Boolean(rawProviders.gitlab) : false
    };
    var rawPricing = data.pricing_summary && typeof data.pricing_summary === "object" && !Array.isArray(data.pricing_summary)
      ? data.pricing_summary
      : null;
    var catalog = typeof root !== "undefined" && root && root.DecapodPricingCatalog ? root.DecapodPricingCatalog : null;
    var defaultContribMonth = catalog ? catalog.contributor.monthly_cents : 5000;
    var defaultContribYear = catalog ? catalog.contributor.annual_cents : 55200;
    var defaultObsMonth = catalog ? catalog.observer.monthly_cents : 2000;
    var defaultObsYear = catalog ? catalog.observer.annual_cents : 22080;
    var pricingSummary = {
      contributorMonthlyCents: rawPricing && Number.isSafeInteger(rawPricing.contributor_monthly_cents) ? rawPricing.contributor_monthly_cents : defaultContribMonth,
      contributorAnnualCents: rawPricing && Number.isSafeInteger(rawPricing.contributor_annual_cents) ? rawPricing.contributor_annual_cents : defaultContribYear,
      overseerMonthlyCents: rawPricing && Number.isSafeInteger(rawPricing.overseer_monthly_cents) ? rawPricing.overseer_monthly_cents : defaultObsMonth,
      overseerAnnualCents: rawPricing && Number.isSafeInteger(rawPricing.overseer_annual_cents) ? rawPricing.overseer_annual_cents : defaultObsYear,
      overseerEnabled: rawPricing ? Boolean(rawPricing.overseer_enabled) : false
    };
    return {
      contractVersion: CONTRACT_VERSION,
      discoveredAt: nowSeconds(),
      apiOrigin: apiOrigin,
      onboardingPrefix: apiOrigin + CANONICAL_ONBOARDING_PREFIX,
      authBaseUrl: authBaseUrl,
      projectOrigin: data.project_origin,
      publishableKey: data.publishable_key,
      authProviders: providers,
      liveSaleEnabled: data.live_sale_enabled === true && data.billing_enabled === true,
      prepaid24mEnabled: data.prepaid_24m_enabled === true,
      selfServeActivationEnabled: data.self_serve_activation_enabled === true && data.billing_enabled !== true,
      pricingVersion: typeof data.pricing_version === "string" && data.pricing_version ? data.pricing_version : null,
      pricingSummary: pricingSummary
    };
  }

  async function probeDiscoveryCandidate(fetchFn, candidate) {
    try {
      var res = await fetchFn(candidate.configUrl, {
        method: "GET",
        redirect: "error",
        credentials: "omit",
        cache: "no-store",
        signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined
      });
      var contractHeader = res.headers && typeof res.headers.get === "function"
        ? res.headers.get("decapod-cloud-contract-version")
        : null;
      var corrId = extractCorrelationRef(res, null, null);
      if (!isSupportedApiContractVersion(contractHeader)) {
        if (res.body && typeof res.body.cancel === "function") await res.body.cancel().catch(function () {});
        return { status: "incompatible", profile: null, httpStatus: res.status, correlationId: corrId, retryAfterSec: null };
      }
      if (!res.ok) {
        var retryAfterSec = res.status === 429 || res.status === 503
          ? parseRetryAfterSeconds(res.headers && typeof res.headers.get === "function" ? res.headers.get("retry-after") : null)
          : null;
        if (res.body && typeof res.body.cancel === "function") await res.body.cancel().catch(function () {});
        return {
          status: res.status === 429 ? "rate_limited" : "unavailable",
          profile: null,
          httpStatus: res.status,
          correlationId: corrId,
          retryAfterSec: retryAfterSec
        };
      }
      var data;
      try {
        data = await readBoundedResponseJson(res, 16384);
      } catch (_) {
        return { status: "invalid", profile: null, httpStatus: res.status, correlationId: corrId, retryAfterSec: null };
      }
      corrId = extractCorrelationRef(res, data, null) || corrId;
      if (data && typeof data === "object" && !Array.isArray(data) &&
          data.version !== undefined && data.version !== CONTRACT_VERSION) {
        return { status: "incompatible", profile: null, httpStatus: res.status, correlationId: corrId, retryAfterSec: null };
      }
      var normalized = normalizeDiscoveryProfile(data, candidate.apiOrigin, candidate.authBaseUrl);
      if (!normalized || normalized.projectOrigin !== CONTROL_PLANE_ORIGIN) {
        return { status: "invalid", profile: null, httpStatus: res.status, correlationId: corrId, retryAfterSec: null };
      }
      var hasAuthProviders = Boolean(data && typeof data.auth_providers === "object" && !Array.isArray(data.auth_providers));
      return { status: "ok", profile: normalized, hasAuthProviders: hasAuthProviders, httpStatus: res.status, correlationId: corrId, retryAfterSec: null };
    } catch (_) {
      return { status: "unavailable", profile: null, httpStatus: 0, correlationId: null, retryAfterSec: null };
    }
  }

  function runtimeConfigCacheKey() {
    return "decapod-portal:runtime-config:" + ASSET_RELEASE;
  }

  function readCachedRuntimeStatus(storageRef) {
    if (!storageRef || typeof storageRef.getItem !== "function") return null;
    try {
      var raw = storageRef.getItem(runtimeConfigCacheKey());
      if (!raw || raw.length > 8192) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      if (parsed.assetRelease !== ASSET_RELEASE || parsed.contractVersion !== CONTRACT_VERSION) return null;
      if (!Number.isSafeInteger(parsed.cachedAt) || (nowSeconds() - parsed.cachedAt) >= RUNTIME_CONFIG_CACHE_TTL_SEC) {
        return null;
      }
      var p = parsed.profile;
      if (!p || typeof p !== "object" || p.projectOrigin !== CONTROL_PLANE_ORIGIN || !isTrustedApiOrigin(p.apiOrigin) || !isTrustedAuthUrl(p.authBaseUrl)) {
        return null;
      }
      return {
        status: "ok",
        profile: Object.assign({}, p, { authProviders: Object.assign({}, p.authProviders) }),
        reason: null,
        correlationId: parsed.correlationId || null,
        retryAfterSec: null,
        coalesced: true,
        fromCache: true
      };
    } catch (_) {
      return null;
    }
  }

  function writeCachedRuntimeStatus(storageRef, result) {
    if (!storageRef || typeof storageRef.setItem !== "function") return;
    if (!result || result.status !== "ok" || !result.profile) return;
    try {
      storageRef.setItem(runtimeConfigCacheKey(), JSON.stringify({
        assetRelease: ASSET_RELEASE,
        contractVersion: CONTRACT_VERSION,
        cachedAt: nowSeconds(),
        correlationId: result.correlationId || null,
        profile: result.profile
      }));
    } catch (_) {}
  }

  async function discoverRuntimeStatusUncached(fetcher) {
    var probe = await probeDiscoveryCandidate(fetcher, {
      apiOrigin: CONTROL_PLANE_ORIGIN,
      configUrl: CONTROL_PLANE_ORIGIN + CANONICAL_ONBOARDING_PREFIX + "/config?include_auth_providers=true",
      authBaseUrl: CONTROL_PLANE_AUTH_URL
    });
    var profile = probe.profile;
    if (probe.status !== "ok") {
      var discoveryReason = {
        incompatible: "contract_version_mismatch",
        invalid: "malformed_runtime_config",
        rate_limited: "rate_limited",
        unavailable: "discovery_unavailable"
      };
      return {
        status: probe.status,
        profile: null,
        reason: discoveryReason[probe.status],
        correlationId: probe.correlationId,
        retryAfterSec: probe.retryAfterSec
      };
    }
    if (probe.hasAuthProviders) {
      return { status: "ok", profile: profile, reason: null, correlationId: probe.correlationId, retryAfterSec: null };
    }
    try {
      var response = await fetcher(CONTROL_PLANE_AUTH_URL + "/providers", {
        method: "GET",
        redirect: "error",
        credentials: "omit",
        cache: "no-store",
        signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined
      });
      var contract = response.headers && typeof response.headers.get === "function"
        ? response.headers.get("decapod-cloud-contract-version")
        : null;
      var supported = isSupportedApiContractVersion(contract);
      if (!response.ok || !supported) {
        if (response.body && typeof response.body.cancel === "function") {
          await response.body.cancel().catch(function () {});
        }
        if (!supported) {
          return {
            status: "incompatible",
            profile: null,
            reason: "auth_providers_contract_mismatch",
            correlationId: extractCorrelationRef(response, null, null),
            retryAfterSec: null
          };
        }
        profile.authProvidersDegraded = true;
      } else {
        var data = await readBoundedResponseJson(response, 16384);
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          profile.authProvidersDegraded = true;
        } else {
          if (data.version !== undefined && data.version !== CONTRACT_VERSION) {
            return {
              status: "incompatible",
              profile: null,
              reason: "auth_providers_payload_mismatch",
              correlationId: extractCorrelationRef(response, data, null),
              retryAfterSec: null
            };
          }
          if (data.auth_providers && typeof data.auth_providers === "object") {
            for (var i = 0; i < PROVIDERS.length; i++) {
              var provider = PROVIDERS[i];
              if (Object.prototype.hasOwnProperty.call(data.auth_providers, provider)) {
                profile.authProviders[provider] = profile.authProviders[provider] && Boolean(data.auth_providers[provider]);
              }
            }
          }
        }
      }
    } catch (_) {
      profile.authProvidersDegraded = true;
    }
    return { status: "ok", profile: profile, reason: null, correlationId: probe.correlationId, retryAfterSec: null };
  }

  async function discoverRuntimeStatus(fetchFn, options) {
    var opts = options || {};
    var fetcher = fetchFn || root.fetch;
    if (typeof fetcher !== "function") {
      return { status: "unavailable", profile: null, reason: "fetch_unavailable", correlationId: null, retryAfterSec: null };
    }
    var storageRef = opts.storage || (!fetchFn && typeof sessionStorage !== "undefined" ? sessionStorage : null);
    if (opts.bypassCache !== true && opts.useCache !== false && storageRef) {
      var cached = readCachedRuntimeStatus(storageRef);
      if (cached) return cached;
    }
    if (opts.bypassCache !== true && inFlightDiscoveryByFetch && inFlightDiscoveryByFetch.has(fetcher)) {
      var sharedRes = await inFlightDiscoveryByFetch.get(fetcher);
      return sharedRes ? Object.assign({}, sharedRes, { coalesced: true }) : sharedRes;
    }
    var promise = discoverRuntimeStatusUncached(fetcher).then(function (result) {
      if (result && result.status === "ok" && storageRef && opts.useCache !== false) {
        writeCachedRuntimeStatus(storageRef, result);
      }
      return result;
    });
    if (inFlightDiscoveryByFetch) {
      inFlightDiscoveryByFetch.set(fetcher, promise);
    }
    try {
      return await promise;
    } finally {
      if (inFlightDiscoveryByFetch && inFlightDiscoveryByFetch.get(fetcher) === promise) {
        inFlightDiscoveryByFetch.delete(fetcher);
      }
    }
  }

  async function discoverRuntimeConfig(fetchFn, options) {
    var result = await discoverRuntimeStatus(fetchFn, options);
    return result && result.status === "ok" ? result.profile : null;
  }

  function encodeBase64Url(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }

  function randomSecret() {
    var bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return encodeBase64Url(bytes);
  }

  async function sha256Base64Url(value) {
    var encoded = new TextEncoder().encode(value);
    var digest = await crypto.subtle.digest("SHA-256", encoded);
    return encodeBase64Url(new Uint8Array(digest));
  }

  function bindPromptCopy(button, prompt, status, copiedMessage) {
    if (!button || !prompt || !status) return;
    var reset;
    var successText = (typeof copiedMessage === "string" && copiedMessage) ? copiedMessage : "Prompt copied.";

    button.onclick = async function () {
      root.clearTimeout(reset);
      button.disabled = true;
      button.classList.remove("is-copied");
      status.textContent = "";

      var clipboard = root.navigator && root.navigator.clipboard;
      var copied = false;
      try {
        if (clipboard && typeof clipboard.writeText === "function") {
          await clipboard.writeText(prompt.textContent.trim());
          copied = true;
        }
      } catch (_) {
        // The prompt stays visible when clipboard access is denied.
      }

      button.disabled = false;
      if (!copied) {
        status.textContent = "Select the prompt and copy it manually.";
        return;
      }

      button.classList.add("is-copied");
      status.textContent = successText;
      reset = root.setTimeout(function () {
        button.classList.remove("is-copied");
        status.textContent = "";
      }, 2000);
    };
  }

  return Object.freeze({
    ASSET_RELEASE: ASSET_RELEASE,
    CONTRACT_VERSION: CONTRACT_VERSION,
    SUPPORTED_API_CONTRACT_MAJORS: SUPPORTED_API_CONTRACT_MAJORS,
    SENSITIVE_QUERY_PARAMS: SENSITIVE_QUERY_PARAMS,
    CANONICAL_SITE_ORIGIN: CANONICAL_SITE_ORIGIN,
    CONTROL_PLANE_ORIGIN: CONTROL_PLANE_ORIGIN,
    CANONICAL_ONBOARDING_PREFIX: CANONICAL_ONBOARDING_PREFIX,
    UUID_PATTERN: UUID_PATTERN,
    CONTINUATION_PATTERN: CONTINUATION_PATTERN,
    PKCE_HASH_PATTERN: PKCE_HASH_PATTERN,
    isSupportedApiContractVersion: isSupportedApiContractVersion,
    readDocumentContractMeta: readDocumentContractMeta,
    checkPageCoherence: checkPageCoherence,
    scrubSensitiveLocation: scrubSensitiveLocation,
    createCoherenceChannel: createCoherenceChannel,
    parseOrgSlug: parseOrgSlug,
    parseSeatParam: parseSeatParam,
    parseObserverParam: parseObserverParam,
    parseBillingParam: parseBillingParam,
    parseRepoCountParam: parseRepoCountParam,
    parseSourceParam: parseSourceParam,
    parsePurchaseContractParam: parsePurchaseContractParam,
    parsePurchaseIntent: parsePurchaseIntent,
    ACTIVATION_STAGES: ACTIVATION_STAGES,
    buildActivationProgression: buildActivationProgression,
    parseContinuationParam: parseContinuationParam,
    parseAdminRoute: parseAdminRoute,
    isAllowedAdminPathname: isAllowedAdminPathname,
    buildAdminBrowserPath: buildAdminBrowserPath,
    buildCanonicalDarkmatterPath: buildCanonicalDarkmatterPath,
    buildDarkmatterHandoffTarget: buildDarkmatterHandoffTarget,
    buildAccountHandoffTarget: buildDarkmatterHandoffTarget,
    LEGACY_HANDOFF_QUERY_PARAMS: LEGACY_HANDOFF_QUERY_PARAMS,
    RUNTIME_CONFIG_CACHE_TTL_SEC: RUNTIME_CONFIG_CACHE_TTL_SEC,
    isObsoleteBootstrapOrgId: isObsoleteBootstrapOrgId,
    isPurchaseFirstBillingOrganization: isPurchaseFirstBillingOrganization,
    isVerifiedCustomerOrganization: isVerifiedCustomerOrganization,
    formatOrganizationDisplayName: formatOrganizationDisplayName,
    listAdminOrganizations: listAdminOrganizations,
    resolveAdminOrganization: resolveAdminOrganization,
    sanitizeAdminReturnUrl: sanitizeAdminReturnUrl,
    parseSafeAdminReturnParam: parseSafeAdminReturnParam,
    buildAdminAuthAuthorizeUrl: buildAdminAuthAuthorizeUrl,
    parseRepoSlug: parseRepoSlug,
    parseRepoSearch: parseRepoSearch,
    isAllowedSiteOrigin: isAllowedSiteOrigin,
    sanitizeReturnUrl: sanitizeReturnUrl,
    parseSafeReturnParam: parseSafeReturnParam,
    isTrustedApiOrigin: isTrustedApiOrigin,
    isTrustedAuthUrl: isTrustedAuthUrl,
    isAllowedCheckoutUrl: isAllowedCheckoutUrl,
    buildAuthAuthorizeUrl: buildAuthAuthorizeUrl,
    buildPurchaseHandoffUrl: buildPurchaseHandoffUrl,
    buildSignupHandoffUrl: buildSignupHandoffUrl,
    validateSessionRecord: validateSessionRecord,
    hasHostileFragmentTokens: hasHostileFragmentTokens,
    listVerifiedProviders: listVerifiedProviders,
    hasVerifiedProvider: hasVerifiedProvider,
    classifyAccessState: classifyAccessState,
    classifyCustomerTransition: classifyCustomerTransition,
    computeRetryDelayMs: computeRetryDelayMs,
    extractCorrelationRef: extractCorrelationRef,
    parseRetryAfterSeconds: parseRetryAfterSeconds,
    createBoundedPoller: createBoundedPoller,
    normalizeDiscoveryProfile: normalizeDiscoveryProfile,
    discoverRuntimeStatus: discoverRuntimeStatus,
    discoverRuntimeConfig: discoverRuntimeConfig,
    bindPromptCopy: bindPromptCopy,
    randomSecret: randomSecret,
    sha256Base64Url: sha256Base64Url
  });
});
