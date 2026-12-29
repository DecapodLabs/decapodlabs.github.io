#!/usr/bin/env node
/**
 * Read-only post-deploy live-origin synthetic smoke check for /marketplace/ and /marketplace/creator/.
 * Compatible with both Deno 2.9+ and Node.js 20+ with zero external dependencies, zero state mutations,
 * and zero unsafe DOM/code execution sinks.
 */

export const SITE_ORIGIN = 'https://decapodlabs.ai';
export const API_ORIGIN = 'https://api.decapodlabs.ai';
export const ONBOARDING_CONFIG_PATH = '/functions/v1/decapod-onboarding/config?include_auth_providers=true';
export const GITHUB_AUTH_START_PATH = '/auth?provider=github&return_to=https%3A%2F%2Fdecapodlabs.ai%2Fmarketplace%2F';

export const REQUIRED_SITE_PATHS = Object.freeze([
  '/marketplace/',
  '/marketplace/storefront.css',
  '/marketplace/storefront.mjs',
  '/marketplace/catalog.json',
  '/marketplace/index.json',
  '/marketplace/creator/',
  '/marketplace/creator/creator.css',
  '/marketplace/creator/creator.mjs',
]);

export const SRI_BINDINGS = Object.freeze([
  Object.freeze({ docPath: '/marketplace/', assetPath: '/marketplace/storefront.css', attrName: 'href' }),
  Object.freeze({ docPath: '/marketplace/', assetPath: '/marketplace/storefront.mjs', attrName: 'src' }),
  Object.freeze({ docPath: '/marketplace/creator/', assetPath: '/marketplace/creator/creator.css', attrName: 'href' }),
  Object.freeze({ docPath: '/marketplace/creator/', assetPath: '/marketplace/creator/creator.mjs', attrName: 'src' }),
]);

export const HYGIENE_TEXT_PATHS = Object.freeze([
  '/marketplace/',
  '/marketplace/storefront.css',
  '/marketplace/storefront.mjs',
  '/marketplace/creator/',
  '/marketplace/creator/creator.css',
  '/marketplace/creator/creator.mjs',
]);

export const FORBIDDEN_LEGACY_SCAFFOLDING = Object.freeze([
  '7 Informational Cards',
  '0 Published Releases',
  '/api/auth/github/start',
]);

/**
 * @param {Uint8Array | ArrayBuffer | string} input
 * @returns {Promise<string>}
 */
export async function computeSriSha384(input) {
  let bytes;
  if (typeof input === 'string') {
    bytes = new TextEncoder().encode(input);
  } else if (input instanceof Uint8Array) {
    bytes = input;
  } else {
    bytes = new Uint8Array(input);
  }
  const digest = await crypto.subtle.digest('SHA-384', bytes);
  const digestBytes = new Uint8Array(digest);
  let binary = '';
  for (let i = 0; i < digestBytes.length; i++) {
    binary += String.fromCharCode(digestBytes[i]);
  }
  return 'sha384-' + btoa(binary);
}

/**
 * Extracts the declared sha384 integrity attribute for an exact asset path in HTML markup.
 * @param {string} html
 * @param {string} assetPath
 * @returns {string | null}
 */
export function extractDeclaredSri(html, assetPath) {
  if (typeof html !== 'string' || typeof assetPath !== 'string' || !assetPath) return null;
  const escaped = assetPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagPattern = new RegExp('<(?:link|script)\\b[^>]*\\b(?:href|src)="' + escaped + '"[^>]*>', 'i');
  const match = html.match(tagPattern);
  if (!match) return null;
  const integrityMatch = match[0].match(/\bintegrity="(sha384-[A-Za-z0-9+/=]+)"/i);
  return integrityMatch ? integrityMatch[1] : null;
}

/**
 * Verifies exact SHA-384 SRI parity between declared HTML integrity attributes and fetched asset bytes.
 * @param {Record<string, string>} documentsByPath
 * @param {Record<string, Uint8Array | ArrayBuffer | string>} assetsByPath
 */
export async function validateSriParity(documentsByPath, assetsByPath) {
  const verified = [];
  const failures = [];

  for (const binding of SRI_BINDINGS) {
    const html = documentsByPath ? documentsByPath[binding.docPath] : null;
    const rawAsset = assetsByPath ? assetsByPath[binding.assetPath] : null;
    if (typeof html !== 'string' || !html) {
      failures.push('sri_missing_document:' + binding.docPath);
      continue;
    }
    if (rawAsset === undefined || rawAsset === null) {
      failures.push('sri_missing_asset:' + binding.assetPath);
      continue;
    }
    const declared = extractDeclaredSri(html, binding.assetPath);
    if (!declared) {
      failures.push('sri_missing_attribute:' + binding.docPath + '->' + binding.assetPath);
      continue;
    }
    const actual = await computeSriSha384(rawAsset);
    if (declared !== actual) {
      failures.push('sri_mismatch:' + binding.assetPath + ':declared=' + declared + ':actual=' + actual);
      continue;
    }
    verified.push({
      document: binding.docPath,
      asset: binding.assetPath,
      sri: actual,
    });
  }

  return Object.freeze({
    ok: failures.length === 0 && verified.length === SRI_BINDINGS.length,
    verified_count: verified.length,
    verified,
    failures,
  });
}

/**
 * Verifies live marketplace and creator markup/assets are free of legacy scaffolding and U+2014 em-dashes,
 * preserve live GitHub OAuth links and Creator Studio zero-egress CSP, and serve valid JSON snapshots.
 * @param {Record<string, string>} textsByPath
 */
export function validateMarketplaceHygiene(textsByPath) {
  const failures = [];
  const safeTexts = textsByPath && typeof textsByPath === 'object' ? textsByPath : {};

  for (const pathKey of HYGIENE_TEXT_PATHS) {
    const text = safeTexts[pathKey];
    if (typeof text !== 'string' || !text.length) {
      failures.push('hygiene_missing_text:' + pathKey);
      continue;
    }
    if (text.includes('\u2014')) {
      failures.push('em_dash_detected:' + pathKey);
    }
  }

  const mpHtml = typeof safeTexts['/marketplace/'] === 'string' ? safeTexts['/marketplace/'] : '';
  const mpJs = typeof safeTexts['/marketplace/storefront.mjs'] === 'string' ? safeTexts['/marketplace/storefront.mjs'] : '';
  const creatorHtml = typeof safeTexts['/marketplace/creator/'] === 'string' ? safeTexts['/marketplace/creator/'] : '';

  for (const legacy of FORBIDDEN_LEGACY_SCAFFOLDING) {
    if (mpHtml.includes(legacy)) {
      failures.push('legacy_scaffolding_in_marketplace_html:' + legacy);
    }
  }
  if (mpJs.includes('/api/marketplace/session')) {
    failures.push('stale_session_endpoint_in_storefront_js');
  }
  if (!mpHtml.includes('https://api.decapodlabs.ai/auth?provider=github&amp;return_to=https%3A%2F%2Fdecapodlabs.ai%2Fmarketplace%2F')) {
    failures.push('missing_live_github_auth_link_in_marketplace_html');
  }
  if (!mpHtml.includes('Publish a Decapod plugin')) {
    failures.push('missing_publish_cta_in_marketplace_html');
  }
  if (!creatorHtml.includes("connect-src 'none'") || !creatorHtml.includes("form-action 'none'")) {
    failures.push('creator_zero_egress_csp_missing');
  }

  if (typeof safeTexts['/marketplace/catalog.json'] === 'string') {
    try {
      const parsed = JSON.parse(safeTexts['/marketplace/catalog.json']);
      if (!parsed || parsed.schema !== 'decapod.marketplace.public.v1' || !Array.isArray(parsed.listings)) {
        failures.push('invalid_catalog_json_schema');
      }
    } catch {
      failures.push('invalid_catalog_json_parse');
    }
  } else {
    failures.push('missing_catalog_json');
  }

  if (typeof safeTexts['/marketplace/index.json'] === 'string') {
    try {
      const parsed = JSON.parse(safeTexts['/marketplace/index.json']);
      if (!parsed || parsed.schema !== 'decapod.marketplace.public-index.v1' || !Number.isInteger(parsed.verified_release_count)) {
        failures.push('invalid_index_json_schema');
      }
    } catch {
      failures.push('invalid_index_json_parse');
    }
  } else {
    failures.push('missing_index_json');
  }

  return Object.freeze({
    ok: failures.length === 0,
    failures,
  });
}

/**
 * Verifies the live onboarding runtime config exposes GitHub sign-in and a valid publishable key.
 * @param {number} status
 * @param {any} payload
 * @param {string} [expectedApiOrigin]
 */
export function validateOnboardingConfigResponse(status, payload, expectedApiOrigin = API_ORIGIN) {
  const failures = [];
  if (status !== 200) {
    failures.push('config_unexpected_status:' + String(status));
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    failures.push('config_invalid_json_object');
  } else {
    if (payload.project_origin !== expectedApiOrigin) {
      failures.push('config_unexpected_project_origin:' + String(payload.project_origin));
    }
    if (typeof payload.publishable_key !== 'string' || !payload.publishable_key.trim()) {
      failures.push('config_missing_publishable_key');
    }
    if (!payload.auth_providers || payload.auth_providers.github !== true) {
      failures.push('config_github_provider_disabled_or_missing');
    }
  }

  return Object.freeze({
    ok: failures.length === 0,
    github_enabled: Boolean(payload && payload.auth_providers && payload.auth_providers.github === true),
    failures,
  });
}

/**
 * Verifies the two-hop GitHub OAuth 302 redirect chain:
 *   Hop 1: GET https://api.decapodlabs.ai/auth?provider=github&return_to=... -> 302 https://api.decapodlabs.ai/auth/v1/authorize?...
 *   Hop 2: GET <hop1.location> -> 302 https://github.com/login/oauth/authorize?...
 * @param {{ status: number, location: string | null }} hop1
 * @param {{ status: number, location: string | null } | null} hop2
 * @param {string} [expectedApiOrigin]
 */
export function validateAuthRedirectChain(hop1, hop2, expectedApiOrigin = API_ORIGIN) {
  const failures = [];
  let hop1Url = null;
  let hop2Url = null;

  if (!hop1 || hop1.status !== 302) {
    failures.push('auth_hop1_unexpected_status:' + String(hop1 ? hop1.status : 'missing'));
  } else if (typeof hop1.location !== 'string' || !hop1.location) {
    failures.push('auth_hop1_missing_location');
  } else {
    try {
      hop1Url = new URL(hop1.location, expectedApiOrigin);
      if (hop1Url.origin !== expectedApiOrigin || hop1Url.pathname !== '/auth/v1/authorize') {
        failures.push('auth_hop1_unexpected_target:' + hop1Url.origin + hop1Url.pathname);
      }
      if (hop1Url.searchParams.get('provider') !== 'github') {
        failures.push('auth_hop1_missing_github_provider');
      }
    } catch {
      failures.push('auth_hop1_invalid_location_url');
    }
  }

  if (!hop2) {
    if (failures.length === 0) failures.push('auth_hop2_missing');
  } else if (hop2.status !== 302) {
    failures.push('auth_hop2_unexpected_status:' + String(hop2.status));
  } else if (typeof hop2.location !== 'string' || !hop2.location) {
    failures.push('auth_hop2_missing_location');
  } else {
    try {
      hop2Url = new URL(hop2.location);
      if (hop2Url.origin !== 'https://github.com' || hop2Url.pathname !== '/login/oauth/authorize') {
        failures.push('auth_hop2_unexpected_target:' + hop2Url.origin + hop2Url.pathname);
      }
    } catch {
      failures.push('auth_hop2_invalid_location_url');
    }
  }

  return Object.freeze({
    ok: failures.length === 0,
    hop1_status: hop1 ? hop1.status : null,
    hop1_target: hop1Url ? hop1Url.origin + hop1Url.pathname : null,
    hop2_status: hop2 ? hop2.status : null,
    hop2_target: hop2Url ? hop2Url.origin + hop2Url.pathname : null,
    failures,
  });
}

/**
 * Executes the full read-only live-origin synthetic smoke check.
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   siteOrigin?: string,
 *   apiOrigin?: string,
 *   cacheBust?: string,
 *   timeoutMs?: number,
 * }} [options]
 */
export async function runLiveMarketplaceSmoke(options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const siteOrigin = (options.siteOrigin || SITE_ORIGIN).replace(/\/+$/, '');
  const apiOrigin = (options.apiOrigin || API_ORIGIN).replace(/\/+$/, '');
  const cacheBust = options.cacheBust !== undefined ? String(options.cacheBust) : String(Date.now());
  const timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : 15000;

  const failures = [];
  const checkedPaths = {};
  const documentsByPath = {};
  const assetsByPath = {};
  const textsByPath = {};
  const decoder = new TextDecoder('utf-8');

  const fetchWithTimeout = (url, init = {}) => {
    const reqInit = Object.assign({
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
    }, init);
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' && !reqInit.signal) {
      reqInit.signal = AbortSignal.timeout(timeoutMs);
    }
    return fetchImpl(url, reqInit);
  };

  // 1. Fetch all 8 live site assets and verify HTTP 200.
  for (const relPath of REQUIRED_SITE_PATHS) {
    const sep = relPath.includes('?') ? '&' : '?';
    const url = cacheBust ? (siteOrigin + relPath + sep + 'cb=' + encodeURIComponent(cacheBust)) : (siteOrigin + relPath);
    try {
      const resp = await fetchWithTimeout(url, { redirect: 'follow' });
      const buf = new Uint8Array(await resp.arrayBuffer());
      const text = decoder.decode(buf);
      checkedPaths[relPath] = {
        status: resp.status,
        bytes: buf.byteLength,
        last_modified: resp.headers && typeof resp.headers.get === 'function' ? (resp.headers.get('last-modified') || '') : '',
      };
      if (resp.status !== 200) {
        failures.push('site_http_status:' + relPath + ':' + String(resp.status));
      } else {
        assetsByPath[relPath] = buf;
        textsByPath[relPath] = text;
        if (relPath.endsWith('/')) {
          documentsByPath[relPath] = text;
        }
      }
    } catch (err) {
      checkedPaths[relPath] = { status: 0, error: err instanceof Error ? err.message : String(err) };
      failures.push('site_fetch_error:' + relPath);
    }
  }

  // 2. Verify SHA-384 SRI parity and storefront/creator hygiene.
  const sriResult = await validateSriParity(documentsByPath, assetsByPath);
  for (const f of sriResult.failures) failures.push(f);

  const hygieneResult = validateMarketplaceHygiene(textsByPath);
  for (const f of hygieneResult.failures) failures.push(f);

  // 3. Verify live onboarding config returns HTTP 200 with auth_providers.github === true.
  let configResult;
  try {
    const cfgResp = await fetchWithTimeout(apiOrigin + ONBOARDING_CONFIG_PATH, { redirect: 'error' });
    const cfgPayload = await cfgResp.json().catch(() => null);
    configResult = validateOnboardingConfigResponse(cfgResp.status, cfgPayload, apiOrigin);
  } catch (err) {
    configResult = Object.freeze({
      ok: false,
      github_enabled: false,
      failures: ['config_fetch_error:' + (err instanceof Error ? err.message : String(err))],
    });
  }
  for (const f of configResult.failures) failures.push(f);

  // 4. Verify two-hop GitHub OAuth 302 redirect chain (zero 404s).
  let authChainResult;
  try {
    const hop1Resp = await fetchWithTimeout(apiOrigin + GITHUB_AUTH_START_PATH, { redirect: 'manual' });
    const hop1 = {
      status: hop1Resp.status,
      location: hop1Resp.headers && typeof hop1Resp.headers.get === 'function' ? hop1Resp.headers.get('location') : null,
    };
    let hop2 = null;
    if (hop1.status === 302 && typeof hop1.location === 'string' && hop1.location) {
      let hop1Target = null;
      try {
        hop1Target = new URL(hop1.location, apiOrigin);
      } catch {
        hop1Target = null;
      }
      if (hop1Target && hop1Target.origin === apiOrigin && hop1Target.pathname === '/auth/v1/authorize') {
        const hop2Resp = await fetchWithTimeout(hop1Target.href, { redirect: 'manual' });
        hop2 = {
          status: hop2Resp.status,
          location: hop2Resp.headers && typeof hop2Resp.headers.get === 'function' ? hop2Resp.headers.get('location') : null,
        };
      }
    }
    authChainResult = validateAuthRedirectChain(hop1, hop2, apiOrigin);
  } catch (err) {
    authChainResult = Object.freeze({
      ok: false,
      hop1_status: null,
      hop1_target: null,
      hop2_status: null,
      hop2_target: null,
      failures: ['auth_fetch_error:' + (err instanceof Error ? err.message : String(err))],
    });
  }
  for (const f of authChainResult.failures) failures.push(f);

  return Object.freeze({
    scope: 'live_marketplace_smoke',
    ok: failures.length === 0,
    verified_at_utc: new Date().toISOString(),
    site_origin: siteOrigin,
    api_origin: apiOrigin,
    checked_paths: checkedPaths,
    sri_verified: sriResult.verified_count,
    sri_digests: sriResult.verified,
    hygiene_ok: hygieneResult.ok,
    config_ok: configResult.ok,
    github_auth_enabled: configResult.github_enabled,
    oauth_redirect_chain: {
      ok: authChainResult.ok,
      hop1_status: authChainResult.hop1_status,
      hop1_target: authChainResult.hop1_target,
      hop2_status: authChainResult.hop2_status,
      hop2_target: authChainResult.hop2_target,
    },
    failures,
  });
}

function isCliEntrypoint() {
  if (typeof Deno !== 'undefined') {
    return Boolean(import.meta.main);
  }
  if (typeof process !== 'undefined' && Array.isArray(process.argv) && typeof process.argv[1] === 'string') {
    return process.argv[1].endsWith('check-marketplace-live.mjs');
  }
  return false;
}

if (isCliEntrypoint()) {
  const report = await runLiveMarketplaceSmoke();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    if (typeof Deno !== 'undefined' && typeof Deno.exit === 'function') {
      Deno.exit(1);
    } else if (typeof process !== 'undefined') {
      process.exitCode = 1;
    }
  }
}
