(function (root) {
  "use strict";

  var ASSET_RELEASE = "20261225-darkmatter-153-pricing-polish";
  var SCHEMA_VERSION = "darkmatter.public_estimate.v1";
  function getCatalog() {
    var cat = root && root.DecapodPricingCatalog;
    if (!cat || !cat.contributor || !cat.observer) {
      throw new Error("missing_embedded_pricing_catalog");
    }
    return cat;
  }
  var CATALOG = getCatalog();
  var PRICING_VERSION = CATALOG.pricing_version;
  var CONTRIBUTOR_MONTHLY_CENTS = CATALOG.contributor.monthly_cents;
  var CONTRIBUTOR_ANNUAL_CENTS = CATALOG.contributor.annual_cents;
  var OBSERVER_MONTHLY_CENTS = CATALOG.observer.monthly_cents;
  var OBSERVER_ANNUAL_CENTS = CATALOG.observer.annual_cents;
  var ANNUAL_DISCOUNT_RATE = CATALOG.annual_discount_rate;
  var MAX_REPOS = 100;
  var MAX_SEATS_PER_REPO = 1000;

  var PRESETS = Object.freeze({
    golden_team: Object.freeze({
      id: "golden_team",
      label: "Team (5 repos x 6 Contributors = 30 seats)",
      billing: "month",
      repos: [
        { name: "repo-1", contributors: 6, observers: 0 },
        { name: "repo-2", contributors: 6, observers: 0 },
        { name: "repo-3", contributors: 6, observers: 0 },
        { name: "repo-4", contributors: 6, observers: 0 },
        { name: "repo-5", contributors: 6, observers: 0 }
      ]
    }),
    single_repo: Object.freeze({
      id: "single_repo",
      label: "Single repo (3 Contributors + 1 Observer)",
      billing: "month",
      repos: [
        { name: "core-service", contributors: 3, observers: 1 }
      ]
    }),
    uneven_fleet: Object.freeze({
      id: "uneven_fleet",
      label: "Uneven fleet (3 repos, mixed roles, annual)",
      billing: "year",
      repos: [
        { name: "platform-api", contributors: 8, observers: 2 },
        { name: "web-client", contributors: 4, observers: 2 },
        { name: "infra-ops", contributors: 2, observers: 3 }
      ]
    })
  });

  function clampInt(val, min, max, fallback) {
    var n = Math.floor(Number(val));
    if (!Number.isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function sanitizeRepoLabel(raw, index) {
    var fallback = "repo-" + String(index + 1);
    if (typeof raw !== "string") return fallback;
    var trimmed = raw.trim().replace(/[\u0000-\u001f\u007f<>]/g, "").slice(0, 80);
    return trimmed || fallback;
  }

  function normalizeCadence(raw) {
    var val = String(raw || "").trim().toLowerCase();
    if (val === "year" || val === "annual" || val === "yearly") return "year";
    return "month";
  }

  function formatUsdCents(cents) {
    var safe = Number.isFinite(cents) ? Math.round(cents) : 0;
    var negative = safe < 0;
    var abs = Math.abs(safe);
    var dollars = Math.floor(abs / 100);
    var rem = abs % 100;
    var formattedDollars = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    var remStr = rem < 10 ? "0" + String(rem) : String(rem);
    return (negative ? "-$" : "$") + formattedDollars + "." + remStr;
  }

  function normalizeRepos(rawRepos) {
    var list = Array.isArray(rawRepos) && rawRepos.length > 0
      ? rawRepos.slice(0, MAX_REPOS)
      : [{ name: "repo-1", contributors: 1, observers: 0 }];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i] && typeof list[i] === "object" ? list[i] : {};
      out.push({
        name: sanitizeRepoLabel(item.name, i),
        contributors: clampInt(item.contributors, 1, MAX_SEATS_PER_REPO, 1),
        observers: clampInt(item.observers, 0, MAX_SEATS_PER_REPO, 0)
      });
    }
    return out;
  }

  function calculateEstimate(input) {
    var cfg = input && typeof input === "object" ? input : {};
    var billing = normalizeCadence(cfg.billing !== undefined ? cfg.billing : cfg.cadence);
    var repos = normalizeRepos(cfg.repos);
    var cat = getCatalog();
    var volOpts = {};
    if (Number.isSafeInteger(cfg.volumePoints)) volOpts.volumePoints = cfg.volumePoints;
    else if (Number.isSafeInteger(cfg.paidRepos) || Number.isSafeInteger(cfg.distinctHumans)) {
      volOpts.paidRepos = cfg.paidRepos || 0;
      volOpts.distinctHumans = cfg.distinctHumans || 0;
    }
    var monthTier = cat.resolveContributorPricing("month", volOpts);
    var yearTier = cat.resolveContributorPricing("year", volOpts);
    var contribMonthUnit = monthTier ? monthTier.unit_cents : CONTRIBUTOR_MONTHLY_CENTS;
    var contribYearUnit = yearTier ? yearTier.unit_cents : CONTRIBUTOR_ANNUAL_CENTS;
    var volumePoints = monthTier ? monthTier.volume_points : 0;

    var totalContributors = 0;
    var totalObservers = 0;
    var grossMonthlyListCents = 0;
    var annualBilledCents = 0;
    var breakdown = [];

    for (var i = 0; i < repos.length; i++) {
      var r = repos[i];
      var repoMonthlyList = (r.contributors * contribMonthUnit) + (r.observers * OBSERVER_MONTHLY_CENTS);
      var repoAnnualBilled = (r.contributors * contribYearUnit) + (r.observers * OBSERVER_ANNUAL_CENTS);
      var repoAnnualList = ((r.contributors * CONTRIBUTOR_MONTHLY_CENTS) + (r.observers * OBSERVER_MONTHLY_CENTS)) * 12;
      var repoAnnualSavings = repoAnnualList - repoAnnualBilled;
      var repoEffectiveMonthly = billing === "year" ? Math.round(repoAnnualBilled / 12) : repoMonthlyList;

      totalContributors += r.contributors;
      totalObservers += r.observers;
      grossMonthlyListCents += repoMonthlyList;
      annualBilledCents += repoAnnualBilled;

      breakdown.push({
        index: i + 1,
        name: r.name,
        contributors: r.contributors,
        observers: r.observers,
        totalSeats: r.contributors + r.observers,
        monthlyListCents: repoMonthlyList,
        annualBilledCents: repoAnnualBilled,
        annualSavingsCents: repoAnnualSavings,
        effectiveMonthlyCents: repoEffectiveMonthly
      });
    }

    var baseMonthlyListCents = (totalContributors * CONTRIBUTOR_MONTHLY_CENTS) + (totalObservers * OBSERVER_MONTHLY_CENTS);
    var annualListCents = baseMonthlyListCents * 12;
    var annualSavingsCents = annualListCents - annualBilledCents;
    var effectiveMonthlyCents = billing === "year" ? Math.round(annualBilledCents / 12) : grossMonthlyListCents;
    var billedTotalCents = billing === "year" ? annualBilledCents : grossMonthlyListCents;
    var discountAppliedCents = billing === "year" ? annualSavingsCents : (baseMonthlyListCents - grossMonthlyListCents);

    return {
      schemaVersion: SCHEMA_VERSION,
      pricingVersion: PRICING_VERSION,
      currency: "USD",
      billing: billing,
      volumePoints: volumePoints,
      cadenceLabel: billing === "year" ? "Annual (8% savings)" : "Monthly",
      repoCount: breakdown.length,
      totalContributors: totalContributors,
      totalObservers: totalObservers,
      totalSeats: totalContributors + totalObservers,
      unitPricing: {
        contributorMonthlyCents: contribMonthUnit,
        contributorAnnualCents: contribYearUnit,
        observerMonthlyCents: OBSERVER_MONTHLY_CENTS,
        observerAnnualCents: OBSERVER_ANNUAL_CENTS,
        annualDiscountRate: ANNUAL_DISCOUNT_RATE,
        volumePoints: volumePoints
      },
      grossMonthlyListCents: grossMonthlyListCents,
      annualListCents: annualListCents,
      annualBilledCents: annualBilledCents,
      annualSavingsCents: annualSavingsCents,
      discountAppliedCents: discountAppliedCents,
      effectiveMonthlyCents: effectiveMonthlyCents,
      billedTotalCents: billedTotalCents,
      repos: breakdown,
      prepaidAvailable: false,
      disclaimer: "Estimate in USD before tax. Final total and tax confirmed by the server quote at Stripe Checkout."
    };
  }

  function formatEstimateMarkdown(est) {
    var lines = [
      "# Darkmatter Pro Purchasing Estimate",
      "",
      "- **Product:** Darkmatter Pro (shared team custody)",
      "- **Billing Cadence:** " + est.cadenceLabel,
      "- **Repositories:** " + String(est.repoCount),
      "- **Total Contributor Seats:** " + String(est.totalContributors) + " ($50/mo or $552/yr per seat per repo)",
      "- **Total Observer Seats:** " + String(est.totalObservers) + " ($20/mo or $220.80/yr per seat per repo)",
      "- **Gross Monthly List (before discounts/tax):** " + formatUsdCents(est.grossMonthlyListCents) + "/mo",
      est.billing === "year"
        ? "- **Annual Discount (8%):** -" + formatUsdCents(est.annualSavingsCents) + "/yr"
        : "- **Annual Discount (8%):** $0.00 (monthly billing selected; switch to annual to save " + formatUsdCents(est.annualSavingsCents) + "/yr)",
      est.billing === "year"
        ? "- **Estimated Annual Total (before tax):** " + formatUsdCents(est.annualBilledCents) + "/yr (" + formatUsdCents(est.effectiveMonthlyCents) + "/mo equivalent)"
        : "- **Estimated Monthly Total (before tax):** " + formatUsdCents(est.grossMonthlyListCents) + "/mo",
      "",
      "## Per-Repository Allocation",
      "",
      "| # | Repository | Contributors | Observers | Monthly List | Selected Cadence |",
      "| --- | --- | ---: | ---: | ---: | ---: |"
    ];
    for (var i = 0; i < est.repos.length; i++) {
      var r = est.repos[i];
      var selectedCell = est.billing === "year"
        ? formatUsdCents(r.annualBilledCents) + "/yr"
        : formatUsdCents(r.monthlyListCents) + "/mo";
      lines.push(
        "| " + String(r.index) + " | " + r.name.replace(/\|/g, "/") + " | " +
        String(r.contributors) + " | " + String(r.observers) + " | " +
        formatUsdCents(r.monthlyListCents) + "/mo | " + selectedCell + " |"
      );
    }
    lines.push("");
    lines.push("> " + est.disclaimer);
    lines.push("");
    lines.push("Procurement & Trust Brief: https://decapodlabs.ai/trust/#procurement");
    lines.push("Public Estimator: https://decapodlabs.ai/pricing/");
    return lines.join("\n");
  }

  function formatEstimatePlainText(est) {
    var lines = [
      "DARKMATTER PRO PURCHASING ESTIMATE",
      "==================================",
      "Billing Cadence: " + est.cadenceLabel,
      "Repositories: " + String(est.repoCount),
      "Contributors: " + String(est.totalContributors) + " ($50/mo or $552/yr per seat per repo)",
      "Observers: " + String(est.totalObservers) + " ($20/mo or $220.80/yr per seat per repo)",
      "Gross Monthly List: " + formatUsdCents(est.grossMonthlyListCents) + "/mo",
      est.billing === "year"
        ? "Annual Discount (8%): -" + formatUsdCents(est.annualSavingsCents) + "/yr"
        : "Annual Discount (8%): $0.00 (monthly selected)",
      est.billing === "year"
        ? "Estimated Total (before tax): " + formatUsdCents(est.annualBilledCents) + "/yr (" + formatUsdCents(est.effectiveMonthlyCents) + "/mo eq.)"
        : "Estimated Total (before tax): " + formatUsdCents(est.grossMonthlyListCents) + "/mo",
      "",
      "Per-Repository Breakdown:"
    ];
    for (var i = 0; i < est.repos.length; i++) {
      var r = est.repos[i];
      var amt = est.billing === "year"
        ? formatUsdCents(r.annualBilledCents) + "/yr"
        : formatUsdCents(r.monthlyListCents) + "/mo";
      lines.push(
        "  " + String(r.index) + ". " + r.name +
        " | Contributors: " + String(r.contributors) +
        " | Observers: " + String(r.observers) +
        " | " + amt
      );
    }
    lines.push("");
    lines.push("Note: " + est.disclaimer);
    lines.push("Procurement & Trust: https://decapodlabs.ai/trust/#procurement");
    return lines.join("\n");
  }

  function buildCheckoutHandoffUrl(est, options) {
    var opts = options || {};
    var flow = opts.flow || (typeof root.DecapodCloudFlow !== "undefined" ? root.DecapodCloudFlow : null);
    var origin = opts.origin || "https://decapodlabs.ai";
    var singleRepoSlug = null;
    if (est.repoCount === 1 && est.repos[0] && flow && typeof flow.parseRepoSlug === "function") {
      var parsed = flow.parseRepoSlug(est.repos[0].name);
      if (parsed) singleRepoSlug = parsed.slug;
    }
    var payload = {
      origin: origin,
      source: opts.source || "pricing",
      repo: singleRepoSlug,
      repos: est.repoCount,
      seats: Math.max(1, est.totalContributors),
      observers: Math.max(0, est.totalObservers),
      billing: est.billing
    };
    if (flow && typeof flow.buildPurchaseHandoffUrl === "function") {
      return flow.buildPurchaseHandoffUrl(payload);
    }
    var url = new URL("/darkmatter/", origin);
    url.searchParams.set("intent", "onboard");
    url.searchParams.set("purchase_contract", "darkmatter_pro");
    if (payload.repo) url.searchParams.set("repo", payload.repo);
    url.searchParams.set("repos", String(payload.repos));
    url.searchParams.set("seats", String(payload.seats));
    url.searchParams.set("observers", String(payload.observers));
    url.searchParams.set("billing", payload.billing);
    url.searchParams.set("source", payload.source);
    return url.href;
  }

  function hydrateStateFromSearch(search, flow) {
    var defaultState = {
      billing: "month",
      source: "pricing",
      repos: PRESETS.golden_team.repos.map(function (r) {
        return { name: r.name, contributors: r.contributors, observers: r.observers };
      })
    };
    if (!search || !flow || typeof flow.parsePurchaseIntent !== "function") {
      return defaultState;
    }
    var intent = flow.parsePurchaseIntent(search);
    if (!intent || !intent.present) {
      return defaultState;
    }
    var repoCount = intent.repos ? clampInt(intent.repos, 1, MAX_REPOS, 1) : 1;
    var totalSeats = intent.seats ? clampInt(intent.seats, repoCount, MAX_SEATS_PER_REPO * repoCount, repoCount) : repoCount;
    var totalObservers = intent.observers ? clampInt(intent.observers, 0, MAX_SEATS_PER_REPO * repoCount, 0) : 0;
    var baseContrib = Math.max(1, Math.floor(totalSeats / repoCount));
    var remContrib = Math.max(0, totalSeats - (baseContrib * repoCount));
    var baseObs = Math.floor(totalObservers / repoCount);
    var remObs = Math.max(0, totalObservers - (baseObs * repoCount));
    var repos = [];
    for (var i = 0; i < repoCount; i++) {
      repos.push({
        name: (i === 0 && intent.repo) ? intent.repo : ("repo-" + String(i + 1)),
        contributors: baseContrib + (i < remContrib ? 1 : 0),
        observers: baseObs + (i < remObs ? 1 : 0)
      });
    }
    return {
      billing: intent.billing || "month",
      source: intent.source || "pricing",
      repos: repos
    };
  }

  var api = Object.freeze({
    ASSET_RELEASE: ASSET_RELEASE,
    SCHEMA_VERSION: SCHEMA_VERSION,
    PRICING_VERSION: PRICING_VERSION,
    CONTRIBUTOR_MONTHLY_CENTS: CONTRIBUTOR_MONTHLY_CENTS,
    CONTRIBUTOR_ANNUAL_CENTS: CONTRIBUTOR_ANNUAL_CENTS,
    OBSERVER_MONTHLY_CENTS: OBSERVER_MONTHLY_CENTS,
    OBSERVER_ANNUAL_CENTS: OBSERVER_ANNUAL_CENTS,
    ANNUAL_DISCOUNT_RATE: ANNUAL_DISCOUNT_RATE,
    PRESETS: PRESETS,
    formatUsdCents: formatUsdCents,
    calculateEstimate: calculateEstimate,
    formatEstimateMarkdown: formatEstimateMarkdown,
    formatEstimatePlainText: formatEstimatePlainText,
    buildCheckoutHandoffUrl: buildCheckoutHandoffUrl,
    hydrateStateFromSearch: hydrateStateFromSearch
  });

  root.DecapodPurchasingEstimator = api;

  function initBrowserEstimator() {
    if (typeof document === "undefined") return;
    var navToggle = document.getElementById("pricing-nav-toggle");
    var navDrawer = document.getElementById("pricing-nav-drawer");
    if (navToggle && navDrawer) {
      navToggle.addEventListener("click", function () {
        var nextHidden = !navDrawer.hidden;
        navDrawer.hidden = nextHidden;
        navToggle.setAttribute("aria-expanded", nextHidden ? "false" : "true");
      });
    }

    var rootEl = document.getElementById("dm-estimator-app");
    if (!rootEl) return;

    var flow = typeof root.DecapodCloudFlow !== "undefined" ? root.DecapodCloudFlow : null;
    var repoCountInput = document.getElementById("est-repo-count");
    var uniformContribInput = document.getElementById("est-uniform-contributors");
    var uniformObsInput = document.getElementById("est-uniform-observers");
    var applyUniformBtn = document.getElementById("est-apply-uniform-btn");
    var addRepoBtn = document.getElementById("est-add-repo-btn");
    var cadenceMonthBtn = document.getElementById("est-cadence-month");
    var cadenceYearBtn = document.getElementById("est-cadence-year");
    var rowsHost = document.getElementById("est-repo-rows");
    var summaryTotalEl = document.getElementById("est-summary-total");
    var summarySubEl = document.getElementById("est-summary-sub");
    var summaryGrossEl = document.getElementById("est-summary-gross");
    var summaryDiscountEl = document.getElementById("est-summary-discount");
    var summarySeatsEl = document.getElementById("est-summary-seats");
    var checkoutCta = document.getElementById("est-checkout-cta");
    var githubSignInCta = document.getElementById("est-github-signin-cta");
    var copyMdBtn = document.getElementById("est-copy-md-btn");
    var copyTxtBtn = document.getElementById("est-copy-txt-btn");
    var downloadJsonBtn = document.getElementById("est-download-json-btn");
    var printBtn = document.getElementById("est-print-btn");
    var exportStatusEl = document.getElementById("est-export-status");
    var incomingNoticeEl = document.getElementById("est-incoming-notice");

    var state = hydrateStateFromSearch(
      typeof location !== "undefined" ? location.search : "",
      flow
    );

    if (typeof location !== "undefined" && location.search && flow && typeof flow.parsePurchaseIntent === "function") {
      var incomingIntent = flow.parsePurchaseIntent(location.search);
      if (incomingIntent && incomingIntent.present && incomingNoticeEl) {
        incomingNoticeEl.textContent = incomingIntent.source === "desktop"
          ? "Pre-filled from Darkmatter Desktop. Review or adjust seats below before continuing to checkout."
          : "Pre-filled from your link parameters. Adjust repositories or seats below before checkout.";
        incomingNoticeEl.hidden = false;
      }
    }

    function siteOrigin() {
      if (typeof location !== "undefined" && location.origin) {
        if (flow && typeof flow.isAllowedSiteOrigin === "function" && flow.isAllowedSiteOrigin(location.origin)) {
          return location.origin;
        }
        if (/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(location.origin)) {
          return location.origin;
        }
      }
      return "https://decapodlabs.ai";
    }

    function setRepoCount(nextCount) {
      var target = clampInt(nextCount, 1, MAX_REPOS, 1);
      var lastContrib = state.repos.length ? state.repos[state.repos.length - 1].contributors : 1;
      var lastObs = state.repos.length ? state.repos[state.repos.length - 1].observers : 0;
      while (state.repos.length < target) {
        state.repos.push({
          name: "repo-" + String(state.repos.length + 1),
          contributors: lastContrib,
          observers: lastObs
        });
      }
      if (state.repos.length > target) {
        state.repos = state.repos.slice(0, target);
      }
    }

    function renderRows(est) {
      if (!rowsHost) return;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < state.repos.length; i++) {
        (function (idx) {
          var rowData = state.repos[idx];
          var calcRow = est.repos[idx];
          var tr = document.createElement("tr");

          var tdIdx = document.createElement("td");
          tdIdx.className = "est-col-idx";
          tdIdx.textContent = String(idx + 1);
          tr.appendChild(tdIdx);

          var tdName = document.createElement("td");
          tdName.className = "est-col-repo";
          tdName.setAttribute("data-col-label", "Repository #" + String(idx + 1));
          var nameInput = document.createElement("input");
          nameInput.type = "text";
          nameInput.className = "est-input est-input-name";
          nameInput.value = rowData.name;
          nameInput.maxLength = 80;
          nameInput.setAttribute("aria-label", "Repository " + String(idx + 1) + " name");
          nameInput.addEventListener("input", function () {
            state.repos[idx].name = sanitizeRepoLabel(nameInput.value, idx);
            updateSummaryOnly();
          });
          tdName.appendChild(nameInput);
          tr.appendChild(tdName);

          var tdContrib = document.createElement("td");
          tdContrib.setAttribute("data-col-label", "Contributors ($50/mo)");
          var contribInput = document.createElement("input");
          contribInput.type = "number";
          contribInput.min = "1";
          contribInput.max = String(MAX_SEATS_PER_REPO);
          contribInput.className = "est-input est-input-num";
          contribInput.value = String(rowData.contributors);
          contribInput.setAttribute("aria-label", "Contributors for " + rowData.name);
          contribInput.addEventListener("input", function () {
            state.repos[idx].contributors = clampInt(contribInput.value, 1, MAX_SEATS_PER_REPO, 1);
            updateSummaryOnly();
          });
          tdContrib.appendChild(contribInput);
          tr.appendChild(tdContrib);

          var tdObs = document.createElement("td");
          tdObs.setAttribute("data-col-label", "Observers ($20/mo)");
          var obsInput = document.createElement("input");
          obsInput.type = "number";
          obsInput.min = "0";
          obsInput.max = String(MAX_SEATS_PER_REPO);
          obsInput.className = "est-input est-input-num";
          obsInput.value = String(rowData.observers);
          obsInput.setAttribute("aria-label", "Observers for " + rowData.name);
          obsInput.addEventListener("input", function () {
            state.repos[idx].observers = clampInt(obsInput.value, 0, MAX_SEATS_PER_REPO, 0);
            updateSummaryOnly();
          });
          tdObs.appendChild(obsInput);
          tr.appendChild(tdObs);

          var tdSubtotal = document.createElement("td");
          tdSubtotal.className = "est-col-amt";
          tdSubtotal.setAttribute("data-col-label", "Subtotal");
          tdSubtotal.dataset.estRowSubtotal = String(idx);
          tdSubtotal.textContent = est.billing === "year"
            ? formatUsdCents(calcRow.annualBilledCents) + "/yr"
            : formatUsdCents(calcRow.monthlyListCents) + "/mo";
          tr.appendChild(tdSubtotal);

          var tdAction = document.createElement("td");
          tdAction.className = "est-col-act";
          var removeBtn = document.createElement("button");
          removeBtn.type = "button";
          removeBtn.className = "est-row-remove";
          removeBtn.textContent = "Remove";
          removeBtn.disabled = state.repos.length <= 1;
          removeBtn.setAttribute("aria-label", "Remove " + rowData.name);
          removeBtn.addEventListener("click", function () {
            if (state.repos.length <= 1) return;
            state.repos.splice(idx, 1);
            renderAll();
          });
          tdAction.appendChild(removeBtn);
          tr.appendChild(tdAction);

          frag.appendChild(tr);
        })(i);
      }
      rowsHost.replaceChildren(frag);
    }

    function updateSummaryOnly() {
      var est = calculateEstimate(state);
      if (repoCountInput && document.activeElement !== repoCountInput) {
        repoCountInput.value = String(est.repoCount);
      }
      if (cadenceMonthBtn && cadenceYearBtn) {
        var isYear = est.billing === "year";
        cadenceMonthBtn.classList.toggle("is-active", !isYear);
        cadenceMonthBtn.setAttribute("aria-pressed", String(!isYear));
        cadenceYearBtn.classList.toggle("is-active", isYear);
        cadenceYearBtn.setAttribute("aria-pressed", String(isYear));
      }
      if (summaryTotalEl) {
        summaryTotalEl.textContent = est.billing === "year"
          ? formatUsdCents(est.annualBilledCents) + " / yr"
          : formatUsdCents(est.grossMonthlyListCents) + " / mo";
      }
      if (summarySubEl) {
        summarySubEl.textContent = est.billing === "year"
          ? formatUsdCents(est.effectiveMonthlyCents) + "/mo effective (billed annually, before tax)"
          : "Billed monthly in USD before tax";
      }
      if (summaryGrossEl) {
        summaryGrossEl.textContent = formatUsdCents(est.grossMonthlyListCents) + " / mo";
      }
      if (summaryDiscountEl) {
        summaryDiscountEl.textContent = est.billing === "year"
          ? "-" + formatUsdCents(est.annualSavingsCents) + " / yr (8% annual)"
          : "$0.00 (save " + formatUsdCents(est.annualSavingsCents) + "/yr on annual)";
      }
      if (summarySeatsEl) {
        summarySeatsEl.textContent =
          String(est.repoCount) + (est.repoCount === 1 ? " repo · " : " repos · ") +
          String(est.totalContributors) + (est.totalContributors === 1 ? " Contributor" : " Contributors") +
          (est.totalObservers > 0
            ? (" + " + String(est.totalObservers) + (est.totalObservers === 1 ? " Observer" : " Observers"))
            : "");
      }
      if (rowsHost) {
        var cells = rowsHost.querySelectorAll("[data-est-row-subtotal]");
        for (var i = 0; i < cells.length; i++) {
          var rowIdx = Number(cells[i].dataset.estRowSubtotal);
          var r = est.repos[rowIdx];
          if (r) {
            cells[i].textContent = est.billing === "year"
              ? formatUsdCents(r.annualBilledCents) + "/yr"
              : formatUsdCents(r.monthlyListCents) + "/mo";
          }
        }
      }
      if (checkoutCta || githubSignInCta) {
        var handoffOrigin = siteOrigin();
        var isLoopbackOrigin = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(handoffOrigin);
        var handoffHref = buildCheckoutHandoffUrl(est, {
          flow: flow,
          origin: isLoopbackOrigin ? "https://decapodlabs.ai" : handoffOrigin,
          source: state.source || "pricing"
        });
        if (isLoopbackOrigin) {
          var parsedHref = new URL(handoffHref);
          handoffHref = handoffOrigin + parsedHref.pathname + parsedHref.search;
        }
        if (checkoutCta) checkoutCta.href = handoffHref;
        if (githubSignInCta) githubSignInCta.href = handoffHref;
      }
      return est;
    }

    function renderAll() {
      var est = updateSummaryOnly();
      renderRows(est);
    }

    function setExportStatus(msg) {
      if (exportStatusEl) exportStatusEl.textContent = msg;
    }

    async function copyText(text, okMsg) {
      var clip = root.navigator && root.navigator.clipboard;
      try {
        if (clip && typeof clip.writeText === "function") {
          await clip.writeText(text);
          setExportStatus(okMsg);
          return;
        }
      } catch (_) {}
      setExportStatus("Clipboard access unavailable in this browser. Use Download JSON or Print brief.");
    }

    if (repoCountInput) {
      repoCountInput.addEventListener("change", function () {
        setRepoCount(repoCountInput.value);
        renderAll();
      });
    }
    if (applyUniformBtn) {
      applyUniformBtn.addEventListener("click", function () {
        var c = clampInt(uniformContribInput ? uniformContribInput.value : 1, 1, MAX_SEATS_PER_REPO, 1);
        var o = clampInt(uniformObsInput ? uniformObsInput.value : 0, 0, MAX_SEATS_PER_REPO, 0);
        for (var i = 0; i < state.repos.length; i++) {
          state.repos[i].contributors = c;
          state.repos[i].observers = o;
        }
        renderAll();
      });
    }
    if (addRepoBtn) {
      addRepoBtn.addEventListener("click", function () {
        if (state.repos.length >= MAX_REPOS) return;
        setRepoCount(state.repos.length + 1);
        renderAll();
      });
    }
    if (cadenceMonthBtn) {
      cadenceMonthBtn.addEventListener("click", function () {
        state.billing = "month";
        updateSummaryOnly();
      });
    }
    if (cadenceYearBtn) {
      cadenceYearBtn.addEventListener("click", function () {
        state.billing = "year";
        updateSummaryOnly();
      });
    }

    var presetBtns = rootEl.querySelectorAll("[data-est-preset]");
    for (var p = 0; p < presetBtns.length; p++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-est-preset");
          var preset = PRESETS[key];
          if (!preset) return;
          state.billing = preset.billing;
          state.repos = preset.repos.map(function (r) {
            return { name: r.name, contributors: r.contributors, observers: r.observers };
          });
          renderAll();
        });
      })(presetBtns[p]);
    }

    function persistPendingPurchaseIntent() {
      try {
        if (typeof sessionStorage !== "undefined") {
          var est = calculateEstimate(state);
          sessionStorage.setItem("decapod:pending-purchase-intent", JSON.stringify({
            savedAt: Math.floor(Date.now() / 1000),
            intent: {
              step: "purchase",
              repo: est.repoCount === 1 && flow && flow.parseRepoSlug(est.repos[0].name) ? flow.parseRepoSlug(est.repos[0].name).slug : "",
              repos: est.repoCount,
              source: state.source || "pricing",
              purchaseContract: "darkmatter_pro",
              seats: Math.max(1, est.totalContributors),
              overseerSeats: Math.max(0, est.totalObservers),
              billing: est.billing,
              allocations: est.repos.map(function (r) {
                return { name: r.name, contributors: r.contributors, observers: r.observers };
              })
            }
          }));
        }
      } catch (_) {}
    }

    if (checkoutCta) checkoutCta.addEventListener("click", persistPendingPurchaseIntent);
    if (githubSignInCta) githubSignInCta.addEventListener("click", persistPendingPurchaseIntent);

    if (copyMdBtn) {
      copyMdBtn.addEventListener("click", function () {
        var est = calculateEstimate(state);
        copyText(formatEstimateMarkdown(est), "Markdown estimate copied to clipboard.").catch(function () {});
      });
    }
    if (copyTxtBtn) {
      copyTxtBtn.addEventListener("click", function () {
        var est = calculateEstimate(state);
        copyText(formatEstimatePlainText(est), "Plain-text summary copied to clipboard.").catch(function () {});
      });
    }
    if (downloadJsonBtn) {
      downloadJsonBtn.addEventListener("click", function () {
        var est = calculateEstimate(state);
        var payload = JSON.stringify(Object.assign({ generatedAt: new Date().toISOString() }, est), null, 2);
        try {
          var blob = new Blob([payload], { type: "application/json" });
          var href = URL.createObjectURL(blob);
          var link = document.createElement("a");
          link.href = href;
          link.download = "darkmatter-pro-estimate.json";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(function () { URL.revokeObjectURL(href); }, 1000);
          setExportStatus("Downloaded darkmatter-pro-estimate.json.");
        } catch (_) {
          setExportStatus("Download unavailable in this browser.");
        }
      });
    }
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        if (typeof root.print === "function") {
          root.print();
          setExportStatus("Opened print / PDF dialog.");
        }
      });
    }

    renderAll();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initBrowserEstimator);
    } else {
      initBrowserEstimator();
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
