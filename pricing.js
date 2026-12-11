(() => {
  "use strict";

  const byId = id => (typeof document !== "undefined" ? document.getElementById(id) : null);
  const cloudBtn = byId("cloud-pay-cta");
  const setupBtn = byId("cloud-setup-cta");
  const flow = typeof DecapodCloudFlow !== "undefined" ? DecapodCloudFlow : null;
  if (!cloudBtn) return;

  const PRICING_ASSET_RELEASE = "20261211-darkmatter-v450-superstructure";
  const PRICING_META_KEY = "decapod:pricing-meta";
  const ALLOWLISTED_RECOVERY_ERRORS = Object.freeze([
    "stale_quote",
    "quote_expired",
    "quote_mismatch",
    "pricing_mismatch",
    "pricing_version_changed",
    "checkout_expired"
  ]);

  function hasCompatibleFlow(candidate) {
    return Boolean(
      candidate &&
      candidate.CONTRACT_VERSION === 1 &&
      candidate.ASSET_RELEASE === PRICING_ASSET_RELEASE &&
      typeof candidate.isAllowedSiteOrigin === "function" &&
      typeof candidate.parseRepoSearch === "function" &&
      typeof candidate.parseRepoSlug === "function" &&
      typeof candidate.parseSafeReturnParam === "function" &&
      typeof candidate.hasHostileFragmentTokens === "function" &&
      typeof candidate.validateSessionRecord === "function" &&
      typeof candidate.buildSignupHandoffUrl === "function" &&
      typeof candidate.buildAuthAuthorizeUrl === "function" &&
      typeof candidate.isTrustedAuthUrl === "function" &&
      typeof candidate.discoverRuntimeConfig === "function" &&
      typeof candidate.checkPageCoherence === "function" &&
      typeof candidate.scrubSensitiveLocation === "function" &&
      typeof candidate.createCoherenceChannel === "function" &&
      typeof candidate.randomSecret === "function" &&
      typeof candidate.sha256Base64Url === "function"
    );
  }

  let activeProfile = null;
  let validatedRepoSlug = null;
  let repoBannerState = "none"; // "none" | "valid" | "invalid" | "hostile"
  let skewBlocked = false;
  let crossTabMismatch = null;
  let recoveryNotice = null;
  let discoveryUnavailable = false;
  let discoveryStatus = "pending";
  let discoveryCorrelationId = null;
  let discoveryRetryAfterSec = null;
  let discoveryEpoch = 0;
  let navInFlight = false;

  const openExistingConsole = typeof location !== "undefined" &&
    (location.pathname === "/cloud/" || location.pathname === "/cloud/index.html") &&
    !location.search && !location.hash;

  const coherence = hasCompatibleFlow(flow)
    ? flow.checkPageCoherence({
        document: typeof document !== "undefined" ? document : null,
        requiredIds: ["cloud-pay-cta"],
        strictRelease: true
      })
    : { ok: false, reason: "incompatible_cloud_flow" };
  if (!coherence.ok) {
    skewBlocked = true;
  }

  function siteOrigin() {
    if (hasCompatibleFlow(flow) && typeof location !== "undefined" && flow.isAllowedSiteOrigin(location.origin)) {
      return location.origin;
    }
    return flow && flow.CANONICAL_SITE_ORIGIN ? flow.CANONICAL_SITE_ORIGIN : "https://decapodlabs.ai";
  }

  function readExistingSession(projectOrigin) {
    if (!hasCompatibleFlow(flow) || typeof sessionStorage === "undefined" || !projectOrigin) return null;
    try {
      const raw = sessionStorage.getItem("decapod-portal:" + projectOrigin + ":session");
      if (!raw || raw.length > 24576) return null;
      const parsed = JSON.parse(raw);
      return flow.validateSessionRecord(parsed, projectOrigin) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function readPricingMeta() {
    if (typeof sessionStorage === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(PRICING_META_KEY);
      if (!raw || raw.length > 8192) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function clearStaleState(knownProjectOrigin) {
    if (typeof sessionStorage === "undefined") return;
    try {
      sessionStorage.removeItem(PRICING_META_KEY);
      if (knownProjectOrigin && hasCompatibleFlow(flow) && flow.isTrustedApiOrigin(knownProjectOrigin)) {
        sessionStorage.removeItem("decapod-portal:" + knownProjectOrigin + ":flow");
      }
      if (activeProfile && activeProfile.projectOrigin) {
        sessionStorage.removeItem("decapod-portal:" + activeProfile.projectOrigin + ":flow");
      }
    } catch (_) {}
  }

  function writePricingMeta(profile) {
    if (typeof sessionStorage === "undefined" || !profile) return;
    try {
      sessionStorage.setItem(PRICING_META_KEY, JSON.stringify({
        asset_release: PRICING_ASSET_RELEASE,
        contract_version: flow.CONTRACT_VERSION,
        pricing_version: profile.pricingVersion || null,
        project_origin: profile.projectOrigin,
        updated_at: Math.floor(Date.now() / 1000)
      }));
    } catch (_) {}
  }

  function persistRepoIntent() {
    if (typeof sessionStorage === "undefined" || !validatedRepoSlug) return;
    try {
      sessionStorage.setItem("decapod:pending-repo-intent", validatedRepoSlug);
      sessionStorage.setItem("decapod:pending-checkout-intent", JSON.stringify({
        repo: validatedRepoSlug,
        originRepo: validatedRepoSlug,
        reposCount: 1,
        seats: 1,
        billing: "month",
        source: "pricing"
      }));
    } catch (_) {}
  }

  function scrubLocation() {
    if (typeof location === "undefined" || typeof history === "undefined" || !history.replaceState) return;
    if (hasCompatibleFlow(flow)) {
      flow.scrubSensitiveLocation(location, history, { extraKeys: ["pricing_error"] });
      return;
    }
    const search = new URLSearchParams(location.search || "");
    const sensitive = [
      "repo", "repos", "seats", "billing", "source", "return_to", "redirect_to",
      "code", "login_nonce", "access_token", "refresh_token", "provider_token",
      "token", "invitation_id", "invitation_secret", "error", "error_description", "pricing_error"
    ];
    let changed = false;
    for (const k of sensitive) {
      if (search.has(k)) {
        search.delete(k);
        changed = true;
      }
    }
    const hash = location.hash || "";
    const hostileHash = /access_token|refresh_token|provider_token/i.test(hash);
    if (changed || hostileHash) {
      const nextSearch = search.toString();
      history.replaceState(null, "", (location.pathname || "/cloud/") + (nextSearch ? "?" + nextSearch : "") + (hostileHash ? "" : hash));
    }
  }

  function renderRepoBanner() {
    const banner = byId("pricing-repo-banner");
    const slugEl = byId("pricing-repo-slug");
    const noteEl = byId("pricing-repo-note");
    if (!banner || !slugEl || !noteEl) return;

    if (skewBlocked) {
      banner.classList.add("is-invalid");
      slugEl.textContent = "A newer release of Decapod Cloud is available";
      noteEl.textContent = "Reload this page before continuing.";
      banner.hidden = false;
      return;
    }
    if (repoBannerState === "hostile") {
      banner.classList.add("is-invalid");
      slugEl.textContent = "Unexpected URL token parameter ignored";
      noteEl.textContent = "Sign in cleanly with GitHub below.";
      banner.hidden = false;
      return;
    }
    if (crossTabMismatch) {
      banner.classList.add("is-invalid");
      slugEl.textContent = "Repository setup is active in another tab (" + crossTabMismatch.otherRepo + ")";
      noteEl.textContent = "Finish or reload in that tab before continuing.";
      banner.hidden = false;
      return;
    }
    if (repoBannerState === "invalid") {
      banner.classList.add("is-invalid");
      slugEl.textContent = "Repository parameter ignored";
      noteEl.textContent = "Use owner/repo formatting or enter your repositories after signing in.";
      banner.hidden = false;
      return;
    }
    if (recoveryNotice) {
      banner.classList.remove("is-invalid");
      slugEl.textContent = "Session notice";
      noteEl.textContent = recoveryNotice;
      banner.hidden = false;
      return;
    }
    if (discoveryUnavailable && !activeProfile) {
      banner.classList.remove("is-invalid");
      const refSuffix = discoveryCorrelationId ? " Ref: " + discoveryCorrelationId : "";
      if (discoveryStatus === "rate_limited") {
        slugEl.textContent = "Decapod Cloud status is temporarily rate-limited";
        noteEl.textContent = (discoveryRetryAfterSec ? "Wait " + discoveryRetryAfterSec + "s and reload." : "Reload shortly.") + refSuffix;
      } else {
        slugEl.textContent = "Could not connect to Decapod Cloud";
        noteEl.textContent = "Check your connection or reload to continue." + refSuffix;
      }
      banner.hidden = false;
      return;
    }
    if (repoBannerState === "valid" && validatedRepoSlug) {
      banner.classList.remove("is-invalid");
      slugEl.textContent = "Starting repository: " + validatedRepoSlug;
      noteEl.textContent = "Sign in with GitHub to verify ownership and review organization capacity.";
      banner.hidden = false;
      return;
    }
    banner.hidden = true;
  }

  function processIncomingUrl() {
    if (typeof location === "undefined") return;
    const rawSearch = location.search || "";
    const rawHash = location.hash || "";
    const priorMeta = readPricingMeta();
    if (priorMeta && ((priorMeta.asset_release && priorMeta.asset_release !== PRICING_ASSET_RELEASE) ||
        (flow && priorMeta.contract_version && priorMeta.contract_version !== flow.CONTRACT_VERSION))) {
      clearStaleState(priorMeta.project_origin);
    }

    if (!hasCompatibleFlow(flow)) {
      scrubLocation();
      renderRepoBanner();
      return;
    }

    const searchParams = new URLSearchParams(rawSearch);
    const errParam = String(searchParams.get("pricing_error") || "").trim().toLowerCase();
    if (errParam && ALLOWLISTED_RECOVERY_ERRORS.includes(errParam)) {
      recoveryNotice = "Your previous quote expired or changed. Verify your repositories again to review current capacity.";
    }

    if (flow.hasHostileFragmentTokens(rawHash) ||
        searchParams.has("access_token") ||
        searchParams.has("refresh_token") ||
        searchParams.has("provider_token")) {
      validatedRepoSlug = null;
      repoBannerState = "hostile";
      scrubLocation();
      renderRepoBanner();
      return;
    }

    const ret = flow.parseSafeReturnParam(rawSearch, siteOrigin());
    if (ret.status === "rejected") {
      repoBannerState = "invalid";
    }

    const parsed = flow.parseRepoSearch(rawSearch);
    if (parsed.status === "valid") {
      validatedRepoSlug = parsed.slug;
      repoBannerState = "valid";
      persistRepoIntent();
    } else if (parsed.status === "invalid") {
      validatedRepoSlug = null;
      repoBannerState = "invalid";
    }

    scrubLocation();
    renderRepoBanner();
  }

  function setButtonLabel(button, text, withArrow) {
    if (!button) return;
    if (!withArrow) {
      button.textContent = text;
      return;
    }
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    button.replaceChildren(document.createTextNode(text + " "), arrow);
  }

  function syncActionButtons() {
    const availabilityNote = byId("pricing-availability-note");
    const enabled = Boolean(
      !skewBlocked &&
      !navInFlight &&
      !crossTabMismatch &&
      hasCompatibleFlow(flow) &&
      activeProfile
    );
    const hasSession = Boolean(activeProfile && readExistingSession(activeProfile.projectOrigin));

    cloudBtn.disabled = !enabled;
    if (validatedRepoSlug) {
      setButtonLabel(cloudBtn, navInFlight ? "Continuing…" : (hasSession ? "Verify " + validatedRepoSlug : "Sign in with GitHub"), true);
    } else {
      setButtonLabel(cloudBtn, navInFlight ? "Continuing…" : (hasSession ? "Open Darkmatter" : "Sign in with GitHub"), true);
    }

    if (setupBtn) {
      setupBtn.disabled = !enabled;
      setButtonLabel(setupBtn, navInFlight ? "Continuing…" : "Connect repositories", false);
    }

    if (availabilityNote) {
      if (skewBlocked) {
        availabilityNote.textContent = "Reload this page to use the latest release.";
      } else if (!activeProfile) {
        availabilityNote.textContent = discoveryUnavailable
          ? "Could not reach Decapod Cloud. Reload shortly."
          : "Connecting to Decapod Cloud…";
      } else if (hasSession) {
        availabilityNote.textContent = "Signed in with GitHub. Open the console or connect additional repositories.";
      } else {
        availabilityNote.textContent = "Sign in with GitHub to verify repositories and open your workspace.";
      }
    }
  }

  async function refreshRuntimeDiscovery() {
    if (skewBlocked || !hasCompatibleFlow(flow) || typeof fetch !== "function") return null;
    const myEpoch = ++discoveryEpoch;
    try {
      const result = typeof flow.discoverRuntimeStatus === "function"
        ? await flow.discoverRuntimeStatus(fetch)
        : { status: "ok", profile: await flow.discoverRuntimeConfig(fetch), correlationId: null, retryAfterSec: null };
      if (myEpoch !== discoveryEpoch || skewBlocked) return null;
      const profile = result && result.profile ? result.profile : null;
      if (!profile) {
        activeProfile = null;
        discoveryStatus = result && result.status ? result.status : "unavailable";
        discoveryCorrelationId = result && result.correlationId ? result.correlationId : null;
        discoveryRetryAfterSec = result && result.retryAfterSec ? result.retryAfterSec : null;
        if (discoveryStatus === "incompatible") {
          skewBlocked = true;
          clearStaleState();
        } else {
          discoveryUnavailable = true;
        }
        syncActionButtons();
        renderRepoBanner();
        return null;
      }
      discoveryUnavailable = false;
      discoveryStatus = "ok";
      discoveryCorrelationId = result && result.correlationId ? result.correlationId : null;
      discoveryRetryAfterSec = null;
      activeProfile = profile;
      writePricingMeta(profile);
      if (openExistingConsole && !navInFlight && readExistingSession(profile.projectOrigin)) {
        location.replace("/darkmatter/");
        return profile;
      }
      syncActionButtons();
      renderRepoBanner();
      return profile;
    } catch (_) {
      if (myEpoch !== discoveryEpoch || skewBlocked) return null;
      activeProfile = null;
      discoveryUnavailable = true;
      discoveryStatus = "unavailable";
      discoveryCorrelationId = null;
      discoveryRetryAfterSec = null;
      syncActionButtons();
      renderRepoBanner();
      return null;
    }
  }

  async function startFlow(targetKind) {
    if (navInFlight || skewBlocked || crossTabMismatch || !hasCompatibleFlow(flow) || !activeProfile) return;
    navInFlight = true;
    syncActionButtons();
    try {
      const now = Math.floor(Date.now() / 1000);
      if (!activeProfile.discoveredAt || (now - activeProfile.discoveredAt) > 300) {
        const refreshed = await refreshRuntimeDiscovery();
        if (!refreshed || skewBlocked || crossTabMismatch) {
          if (!skewBlocked) {
            recoveryNotice = "Could not verify Decapod Cloud status. Reload and try again.";
            renderRepoBanner();
          }
          return;
        }
      }
      if (!flow.isTrustedAuthUrl(activeProfile.authBaseUrl)) return;

      const origin = siteOrigin();
      const useSignup = targetKind === "setup" || Boolean(validatedRepoSlug);
      const destination = useSignup
        ? flow.buildSignupHandoffUrl({
            origin: origin,
            repo: validatedRepoSlug,
            source: "pricing"
          })
        : (origin + "/darkmatter/");

      if (validatedRepoSlug) persistRepoIntent();

      const existing = readExistingSession(activeProfile.projectOrigin);
      if (existing) {
        location.assign(destination);
        return;
      }

      const verifier = flow.randomSecret();
      const nonce = flow.randomSecret();
      const challenge = await flow.sha256Base64Url(verifier);
      if (skewBlocked || crossTabMismatch) return;
      const oauthCallbackBase = useSignup ? destination : (origin + "/admin/");
      const returnUrl = new URL(oauthCallbackBase);
      returnUrl.searchParams.set("login_nonce", nonce);

      try {
        if (typeof sessionStorage !== "undefined") {
          const flowNamespace = "decapod-portal:" + activeProfile.projectOrigin + ":";
          sessionStorage.setItem(flowNamespace + "flow", JSON.stringify({
            version: 1,
            contract_version: flow.CONTRACT_VERSION,
            asset_release: PRICING_ASSET_RELEASE,
            kind: "sign_in",
            provider: "github",
            verifier: verifier,
            nonce: nonce,
            expires: Math.floor(Date.now() / 1000) + 900,
            phase: "pending",
            project: activeProfile.projectOrigin,
            returnURL: useSignup ? (origin + "/signup/") : (origin + "/admin/"),
            post_auth_path: useSignup ? "/signup/" : "/darkmatter/"
          }));
        }
      } catch (_) {}

      const authHref = useSignup
        ? flow.buildAuthAuthorizeUrl({
            authBaseUrl: activeProfile.authBaseUrl,
            provider: "github",
            scopes: "repo",
            returnTo: returnUrl.href,
            codeChallenge: challenge,
            expectedOrigin: origin
          })
        : (typeof flow.buildAdminAuthAuthorizeUrl === "function"
          ? flow.buildAdminAuthAuthorizeUrl({
              authBaseUrl: activeProfile.authBaseUrl,
              provider: "github",
              returnTo: returnUrl.href,
              codeChallenge: challenge,
              expectedOrigin: origin
            })
          : flow.buildAuthAuthorizeUrl({
              authBaseUrl: activeProfile.authBaseUrl,
              provider: "github",
              scopes: "repo",
              returnTo: returnUrl.href,
              codeChallenge: challenge,
              expectedOrigin: origin
            }));
      location.assign(authHref);
    } finally {
      navInFlight = false;
      syncActionButtons();
    }
  }

  cloudBtn.addEventListener("click", () => {
    startFlow(validatedRepoSlug ? "setup" : "console").catch(() => {});
  });
  if (setupBtn) {
    setupBtn.addEventListener("click", () => {
      startFlow("setup").catch(() => {});
    });
  }

  let coherenceChannel = null;
  if (!skewBlocked && hasCompatibleFlow(flow)) {
    coherenceChannel = flow.createCoherenceChannel({
      BroadcastChannel: typeof globalThis !== "undefined" && typeof globalThis.DecapodMockBroadcastChannel === "function"
        ? globalThis.DecapodMockBroadcastChannel
        : undefined,
      onSkew: () => {
        skewBlocked = true;
        activeProfile = null;
        navInFlight = false;
        clearStaleState();
        syncActionButtons();
        renderRepoBanner();
      },
      onAuthInvalidated: msg => {
        clearStaleState(msg && msg.projectOrigin);
        syncActionButtons();
      },
      onIntentSync: msg => {
        if (!msg || skewBlocked) return;
        if (msg.assetRelease && msg.assetRelease !== PRICING_ASSET_RELEASE) {
          skewBlocked = true;
          activeProfile = null;
          navInFlight = false;
          syncActionButtons();
          renderRepoBanner();
          return;
        }
        if (validatedRepoSlug && msg.repo && msg.repo.toLowerCase() !== validatedRepoSlug.toLowerCase()) {
          crossTabMismatch = { reason: "repo_mismatch", otherRepo: msg.repo };
          syncActionButtons();
          renderRepoBanner();
        }
      },
      onCheckoutEvent: msg => {
        if (!msg || skewBlocked || msg.type !== "checkout_started") return;
        if (validatedRepoSlug && msg.projectId && msg.projectId.toLowerCase() !== validatedRepoSlug.toLowerCase()) {
          crossTabMismatch = { reason: "checkout_in_progress", otherRepo: msg.projectId };
          syncActionButtons();
          renderRepoBanner();
        }
      }
    });
    coherenceChannel.announceReady();
  }

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("pagehide", () => {
      if (coherenceChannel) coherenceChannel.close();
    });
    window.addEventListener("pageshow", ev => {
      if (ev && ev.persisted) {
        navInFlight = false;
        syncActionButtons();
        refreshRuntimeDiscovery().catch(() => {});
      }
    });
  }

  processIncomingUrl();
  syncActionButtons();
  refreshRuntimeDiscovery().catch(() => {});
})();
