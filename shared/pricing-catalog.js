// GENERATED FILE - DO NOT EDIT MANUALLY.
// Authoritative source: supabase/functions/_shared/pricing-catalog.js
// Regenerate via: node scripts/generate-portal-pricing-catalog.mjs
(function (root) {
  "use strict";

  var DATA = {
  "pricing_version": "2026_11_18_v6",
  "currency": "usd",
  "billable_unit": "human_per_repository",
  "overseer_billable_unit": "overseer_per_repository",
  "annual_discount_pct": 8,
  "annual_discount_rate": 0.08,
  "contributor": {
    "monthly_cents": 5000,
    "annual_list_cents": 60000,
    "annual_cents": 55200,
    "volume_points_allowed": [
      0,
      2,
      4,
      6,
      8,
      10,
      12
    ],
    "standard_volume_tiers": {
      "month": {
        "0": 5000,
        "2": 4900,
        "4": 4800,
        "6": 4700,
        "8": 4600,
        "10": 4500,
        "12": 4400
      },
      "year": {
        "0": 55200,
        "2": 54000,
        "4": 52800,
        "6": 51600,
        "8": 50400,
        "10": 49200,
        "12": 48000
      }
    }
  },
  "observer": {
    "monthly_cents": 2000,
    "annual_cents": 22080
  },
  "volume_rules": {
    "repo_thresholds": [
      {
        "min_repos": 10,
        "points": 6
      },
      {
        "min_repos": 6,
        "points": 4
      },
      {
        "min_repos": 3,
        "points": 2
      }
    ],
    "human_thresholds": [
      {
        "min_humans": 20,
        "points": 6
      },
      {
        "min_humans": 10,
        "points": 4
      },
      {
        "min_humans": 5,
        "points": 2
      }
    ],
    "max_standard_annual_discount_pct": 20
  }
};

  function deepFreeze(obj) {
    if (!obj || typeof obj !== "object") return obj;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      deepFreeze(obj[keys[i]]);
    }
    return Object.freeze(obj);
  }
  deepFreeze(DATA);

  function normalizeCadence(raw) {
    var val = String(raw || "").trim().toLowerCase();
    if (val === "year" || val === "annual" || val === "yearly") return "year";
    if (val === "month" || val === "monthly") return "month";
    return null;
  }

  function resolveVolumePoints(paidRepos, distinctHumans) {
    var repos = Number.isSafeInteger(paidRepos) && paidRepos >= 0 ? paidRepos : 0;
    var humans = Number.isSafeInteger(distinctHumans) && distinctHumans >= 0 ? distinctHumans : 0;
    var repoPts = 0;
    for (var i = 0; i < DATA.volume_rules.repo_thresholds.length; i++) {
      if (repos >= DATA.volume_rules.repo_thresholds[i].min_repos) {
        repoPts = DATA.volume_rules.repo_thresholds[i].points;
        break;
      }
    }
    var humanPts = 0;
    for (var j = 0; j < DATA.volume_rules.human_thresholds.length; j++) {
      if (humans >= DATA.volume_rules.human_thresholds[j].min_humans) {
        humanPts = DATA.volume_rules.human_thresholds[j].points;
        break;
      }
    }
    return {
      repo_points: repoPts,
      human_points: humanPts,
      volume_points: repoPts + humanPts
    };
  }

  function contributorUnitCents(cadence, volumePoints) {
    var cad = normalizeCadence(cadence);
    if (!cad) return null;
    var vp = volumePoints === undefined || volumePoints === null ? 0 : Number(volumePoints);
    if (!Number.isSafeInteger(vp)) return null;
    var table = DATA.contributor.standard_volume_tiers[cad];
    if (!table || !Object.prototype.hasOwnProperty.call(table, String(vp))) return null;
    return table[String(vp)];
  }

  function observerUnitCents(cadence) {
    var cad = normalizeCadence(cadence);
    if (cad === "month") return DATA.observer.monthly_cents;
    if (cad === "year") return DATA.observer.annual_cents;
    return null;
  }

  function resolveContributorPricing(cadence, opts) {
    var cad = normalizeCadence(cadence);
    if (!cad) return null;
    var o = opts && typeof opts === "object" ? opts : {};
    var vp = 0;
    if (Number.isSafeInteger(o.volumePoints)) {
      vp = o.volumePoints;
    } else if (Number.isSafeInteger(o.paidRepos) || Number.isSafeInteger(o.distinctHumans)) {
      vp = resolveVolumePoints(o.paidRepos || 0, o.distinctHumans || 0).volume_points;
    }
    var unitCents = contributorUnitCents(cad, vp);
    if (unitCents === null) return null;
    var listUnitCents = cad === "year" ? DATA.contributor.annual_list_cents : DATA.contributor.monthly_cents;
    return {
      pricing_version: DATA.pricing_version,
      currency: DATA.currency,
      cadence: cad,
      volume_points: vp,
      unit_cents: unitCents,
      list_unit_cents: listUnitCents,
      total_discount_pct: Math.round(((listUnitCents - unitCents) * 1000) / listUnitCents) / 10
    };
  }

  function calculatePlanSubtotal(plan, opts) {
    var p = plan && typeof plan === "object" ? plan : {};
    var cad = normalizeCadence(p.billing !== undefined ? p.billing : p.cadence) || "month";
    var contribSeats = Number.isSafeInteger(p.seats) && p.seats >= 0 ? p.seats : 0;
    var obsSeats = Number.isSafeInteger(p.overseerSeats) && p.overseerSeats >= 0 ? p.overseerSeats : 0;
    var pricing = resolveContributorPricing(cad, opts);
    var cUnit = pricing ? pricing.unit_cents : DATA.contributor.monthly_cents;
    var oUnit = observerUnitCents(cad) || DATA.observer.monthly_cents;
    var contribSubtotal = contribSeats * cUnit;
    var obsSubtotal = obsSeats * oUnit;
    return {
      pricing_version: DATA.pricing_version,
      currency: DATA.currency,
      cadence: cad,
      volume_points: pricing ? pricing.volume_points : 0,
      contributor_unit_cents: cUnit,
      observer_unit_cents: oUnit,
      contributor_subtotal_cents: contribSubtotal,
      observer_subtotal_cents: obsSubtotal,
      subtotal_cents: contribSubtotal + obsSubtotal
    };
  }

  var api = Object.freeze({
    pricing_version: DATA.pricing_version,
    currency: DATA.currency,
    billable_unit: DATA.billable_unit,
    overseer_billable_unit: DATA.overseer_billable_unit,
    annual_discount_pct: DATA.annual_discount_pct,
    annual_discount_rate: DATA.annual_discount_rate,
    contributor: DATA.contributor,
    observer: DATA.observer,
    volume_rules: DATA.volume_rules,
    normalizeCadence: normalizeCadence,
    resolveVolumePoints: resolveVolumePoints,
    contributorUnitCents: contributorUnitCents,
    observerUnitCents: observerUnitCents,
    resolveContributorPricing: resolveContributorPricing,
    calculatePlanSubtotal: calculatePlanSubtotal
  });

  root.DecapodPricingCatalog = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
