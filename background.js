// background.js — MV3 service worker managing dynamic document_start registrations, CORS CSS fetching, tab syncing, badge state, and element picker messages.
importScripts("site-matcher.js");

const matcher = globalThis.DarkInverterMatcher;

const PRELOAD_SCRIPT_ID = "dark-inverter-preload";
const CONDITIONAL_SCRIPT_ID = "dark-inverter-conditional";
// MAIN-world notifier for CSSOM / adopted-stylesheet / shadow-root changes (see page-hook.js)
const PAGE_HOOK_SCRIPT_ID = "dark-inverter-page-hook";
const PAGE_HOOK_FILE = "page-hook.js";
const BADGE_COLOR = "#4a90d9";
const CONTENT_JS_FILES = [
  "site-matcher.js",
  "site-fixes.js",
  "color-engine.js",
  "dom-processor.js",
  "dynamic-engine.js",
  "icon-classifier.js",
  "content.js",
];

const MAX_CSS_CACHE_ENTRIES = 40;
const MAX_CSS_BYTES = 1_500_000;
const CSS_FETCH_TIMEOUT_MS = 5000;

const cssCache = new Map();

// Smart icon inversion: small images are fetched (no cookies) only so the content script can sample
// their pixels; bytes are never injected into the page.
const MAX_IMAGE_BYTES = 512_000;
const IMAGE_FETCH_TIMEOUT_MS = 5000;
const IMAGE_TYPES = new Set([
  "image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp",
  "image/x-icon", "image/vnd.microsoft.icon", "image/svg+xml",
]);
let registrationQueue = Promise.resolve();
// Signature of the registration plan currently installed. Only patterns, excludes and mode decide
// which script set a site lands in; per-site contrast/detect/tag edits rewrite `darkSites` too and must
// not unregister/re-register every content script (that would also drop them from open tabs).
let installedPlanKey = null;

async function unregisterExistingIds(ids) {
  let existingIds = ids;
  if (typeof chrome.scripting.getRegisteredContentScripts === "function") {
    try {
      const existing = await chrome.scripting.getRegisteredContentScripts({ ids });
      existingIds = existing.map((s) => s.id);
    } catch {
      existingIds = ids;
    }
  }
  if (!existingIds.length) return;
  try {
    await chrome.scripting.unregisterContentScripts({ ids: existingIds });
  } catch {
    for (const id of existingIds) {
      try {
        await chrome.scripting.unregisterContentScripts({ ids: [id] });
      } catch {
        // Already unregistered
      }
    }
  }
}

async function registerScriptResilient(scriptSpec) {
  try {
    await chrome.scripting.registerContentScripts([scriptSpec]);
    return true;
  } catch (batchErr) {
    const validMatches = [];
    for (const pattern of scriptSpec.matches) {
      const probeId = `${scriptSpec.id}-probe`;
      try {
        await chrome.scripting.registerContentScripts([
          { ...scriptSpec, id: probeId, matches: [pattern], persistAcrossSessions: false },
        ]);
        validMatches.push(pattern);
      } catch {
        console.warn("[Dark Inverter] Skipping un-registrable match pattern:", pattern);
      } finally {
        try {
          await chrome.scripting.unregisterContentScripts({ ids: [probeId] });
        } catch {
          // Already unregistered or registration failed
        }
      }
    }
    if (validMatches.length > 0) {
      await chrome.scripting.registerContentScripts([
        { ...scriptSpec, matches: validMatches },
      ]);
      return true;
    } else {
      console.warn("[Dark Inverter] Failed to register content script:", batchErr);
      return false;
    }
  }
}

async function syncContentScriptsNow() {
  try {
    const { darkSites = [] } = await chrome.storage.local.get("darkSites");
    const { preloadMatches, conditionalMatches } = matcher.buildRegistrationPlan(darkSites);
    const planKey = `${preloadMatches.join("\n")}||${conditionalMatches.join("\n")}`;
    // The plan also covers narrowing (excludes/port/query → conditional), so comparing is enough.
    if (planKey === installedPlanKey) return;

    await unregisterExistingIds([
      PRELOAD_SCRIPT_ID,
      CONDITIONAL_SCRIPT_ID,
      PAGE_HOOK_SCRIPT_ID,
      `${PRELOAD_SCRIPT_ID}-probe`,
      `${CONDITIONAL_SCRIPT_ID}-probe`,
      `${PAGE_HOOK_SCRIPT_ID}-probe`,
    ]);

    const toRegister = [];
    if (preloadMatches.length > 0) {
      toRegister.push({
        id: PRELOAD_SCRIPT_ID,
        matches: preloadMatches,
        css: ["dark-mode.css"],
        js: ["preload.js", ...CONTENT_JS_FILES],
        runAt: "document_start",
        allFrames: false,
        persistAcrossSessions: true,
      });
    }
    if (conditionalMatches.length > 0) {
      toRegister.push({
        id: CONDITIONAL_SCRIPT_ID,
        matches: conditionalMatches,
        css: ["dark-mode.css"],
        js: CONTENT_JS_FILES,
        runAt: "document_start",
        allFrames: false,
        persistAcrossSessions: true,
      });
    }
    const hookMatches = Array.from(new Set([...preloadMatches, ...conditionalMatches]));
    if (hookMatches.length > 0) {
      toRegister.push({
        id: PAGE_HOOK_SCRIPT_ID,
        matches: hookMatches,
        js: [PAGE_HOOK_FILE],
        world: "MAIN",
        runAt: "document_start",
        allFrames: false,
        persistAcrossSessions: true,
      });
    }

    let registrationComplete = true;
    if (toRegister.length > 0) {
      try {
        await chrome.scripting.registerContentScripts(toRegister);
      } catch {
        for (const spec of toRegister) {
          if (!(await registerScriptResilient(spec))) registrationComplete = false;
        }
      }
    }
    if (registrationComplete) installedPlanKey = planKey;
  } catch (err) {
    console.warn("[Dark Inverter] Failed to sync dynamic content scripts:", err);
  }
}

function queueSyncContentScripts() {
  registrationQueue = registrationQueue.then(syncContentScriptsNow, syncContentScriptsNow);
  return registrationQueue;
}

function isPrivateOrLoopbackHost(hostname) {
  if (!hostname) return true;
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (!h) return true;
  if (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    // Home-router / intranet suffixes that are not public TLDs (RFC 8375 home.arpa, common LAN defaults)
    /\.(?:lan|home\.arpa|localdomain|intranet|corp|home|private)$/.test(h) ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "::"
  ) {
    return true;
  }
  // IPv6 special-use / non-global ranges (loopback, unspecified, IPv4-mapped/compatible, link-local,
  // site-local, unique-local, multicast, NAT64 well-known, 6to4, discard)
  if (h.includes(":")) {
    if (/^(?:fe[89abcdef][0-9a-f]|f[cd][0-9a-f]{2}|ff[0-9a-f]{2}|::|64:ff9b:|2002:|100::)/i.test(h)) {
      return true;
    }
    return false;
  }
  // Single-label intranet/metadata hostnames (e.g. "metadata", "router", "intranet")
  if (!h.includes(".")) return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b, c] = [Number(ipv4[1]), Number(ipv4[2]), Number(ipv4[3])];
    if (a === 127 || a === 10 || a === 0 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0 && c === 0) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function cancelResponseBody(res) {
  try {
    if (res && res.body && typeof res.body.cancel === "function") {
      res.body.cancel().catch(() => {});
    }
  } catch {
    // Ignore
  }
}

/**
 * Fetches url and refuses every redirect. With redirect: "manual" the browser hands back an opaque
 * "opaqueredirect" response (status 0, no readable Location header), so the next hop can never be
 * checked against isFetchTargetAllowed before it is requested. "follow" would send that request
 * first and check afterwards (blind SSRF). A stylesheet or icon behind a redirect is therefore
 * left unthemed / unclassified rather than fetched.
 */
async function fetchWithoutRedirects(url, tabUrl, controller, label) {
  if (!isFetchTargetAllowed(url, tabUrl)) {
    return { ok: false, error: `Blocked ${label} URL.` };
  }
  const res = await fetch(url, {
    credentials: "omit",
    redirect: "manual",
    signal: controller ? controller.signal : undefined,
  });
  // A redirect is opaque in browsers; also catch a readable 3xx or a changed res.url (test stubs)
  if (
    res.type === "opaqueredirect" ||
    (res.status >= 300 && res.status < 400) ||
    (res.url && !isFetchTargetAllowed(res.url, tabUrl))
  ) {
    cancelResponseBody(res);
    return { ok: false, error: `Blocked redirected ${label} URL.` };
  }
  return { ok: true, res, finalUrl: res.url || url };
}

function isFetchTargetAllowed(targetUrl, tabUrl) {
  let targetParsed, tabParsed;
  try {
    targetParsed = new URL(targetUrl);
    tabParsed = new URL(tabUrl);
  } catch {
    return false;
  }
  if (targetParsed.protocol !== "http:" && targetParsed.protocol !== "https:") return false;
  // Block public pages from probing loopback/private/link-local addresses (prevents SSRF / PNA bypass)
  if (isPrivateOrLoopbackHost(targetParsed.hostname) && !isPrivateOrLoopbackHost(tabParsed.hostname)) {
    return false;
  }
  return true;
}

async function readBoundedText(res, maxBytes, controller) {
  if (res.body && typeof res.body.getReader === "function") {
    const reader = res.body.getReader();
    const decoder = typeof TextDecoder === "function" ? new TextDecoder("utf-8") : null;
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { reader.cancel(); } catch {}
        if (controller) controller.abort();
        return null;
      }
      chunks.push(decoder ? decoder.decode(value, { stream: true }) : String(value));
    }
    if (decoder) chunks.push(decoder.decode());
    return chunks.join("");
  }
  const text = await res.text();
  return text.length > maxBytes ? null : text;
}

async function readBoundedBytes(res, maxBytes, controller) {
  const reader = res.body && typeof res.body.getReader === "function" ? res.body.getReader() : null;
  if (!reader) {
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.byteLength > maxBytes ? null : buf;
  }
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try { reader.cancel(); } catch {}
      if (controller) controller.abort();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function bytesToBase64(bytes) {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

/** Same SSRF guards as fetchExternalStylesheet: http(s) only, no private/loopback targets, redirects
 *  refused, no cookies, image MIME allowlist, streamed size cap. */
async function fetchImageForClassification(url, tabUrl) {
  if (!isFetchTargetAllowed(url, tabUrl)) {
    return { ok: false, error: "Blocked image URL." };
  }
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS) : null;
  try {
    const fetched = await fetchWithoutRedirects(url, tabUrl, controller, "image");
    if (!fetched.ok) return fetched;
    const { res } = fetched;
    if (!res.ok) {
      cancelResponseBody(res);
      return { ok: false, error: "Image fetch failed." };
    }
    const contentType = res.headers && typeof res.headers.get === "function"
      ? (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase()
      : "";
    if (!IMAGE_TYPES.has(contentType)) {
      cancelResponseBody(res);
      return { ok: false, error: "Response is not a supported image." };
    }
    const contentLength = res.headers && typeof res.headers.get === "function"
      ? Number(res.headers.get("content-length") || "0")
      : 0;
    if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) {
      cancelResponseBody(res);
      return { ok: false, error: "Image exceeds size limit." };
    }
    const bytes = await readBoundedBytes(res, MAX_IMAGE_BYTES, controller);
    if (bytes === null) return { ok: false, error: "Image exceeds size limit." };
    return { ok: true, type: contentType, data: bytesToBase64(bytes) };
  } catch (err) {
    return { ok: false, error: err?.message || "Fetch failed." };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchExternalStylesheet(url, tabUrl) {
  if (!isFetchTargetAllowed(url, tabUrl)) {
    return { ok: false, error: "Blocked stylesheet URL." };
  }
  if (cssCache.has(url)) {
    const cached = cssCache.get(url);
    if (!isFetchTargetAllowed(cached.finalUrl, tabUrl)) {
      return { ok: false, error: "Blocked redirected stylesheet URL." };
    }
    cssCache.delete(url);
    cssCache.set(url, cached);
    return { ok: true, css: cached.css };
  }

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), CSS_FETCH_TIMEOUT_MS) : null;
  try {
    const fetched = await fetchWithoutRedirects(url, tabUrl, controller, "stylesheet");
    if (!fetched.ok) return fetched;
    const { res, finalUrl } = fetched;
    if (!res.ok) {
      cancelResponseBody(res);
      return { ok: false, error: "Stylesheet fetch failed." };
    }

    // Require text/css MIME type so HTML/JSON endpoints cannot be reflected into page DOM
    const contentType = res.headers && typeof res.headers.get === "function"
      ? (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase()
      : "";
    if (contentType !== "text/css") {
      cancelResponseBody(res);
      return { ok: false, error: "Response is not text/css." };
    }

    const contentLength = res.headers && typeof res.headers.get === "function"
      ? Number(res.headers.get("content-length") || "0")
      : 0;
    if (Number.isFinite(contentLength) && contentLength > MAX_CSS_BYTES) {
      cancelResponseBody(res);
      return { ok: false, error: "Stylesheet exceeds size limit." };
    }

    const text = await readBoundedText(res, MAX_CSS_BYTES, controller);
    if (text === null) {
      return { ok: false, error: "Stylesheet exceeds size limit." };
    }
    // Never cache private/loopback stylesheet bodies under a shared URL key
    let finalIsPrivate = true;
    try {
      finalIsPrivate = isPrivateOrLoopbackHost(new URL(finalUrl).hostname);
    } catch {
      finalIsPrivate = true;
    }
    if (!finalIsPrivate) {
      if (cssCache.size >= MAX_CSS_CACHE_ENTRIES) {
        const oldestKey = cssCache.keys().next().value;
        cssCache.delete(oldestKey);
      }
      cssCache.set(url, { css: text, finalUrl });
    }
    return { ok: true, css: text };
  } catch (err) {
    return { ok: false, error: err?.message || "Fetch failed." };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function updateBadgeForTab(tab, cachedSites) {
  if (!tab?.id) return;
  try {
    if (!matcher.isHttpUrl(tab.url)) {
      await chrome.action.setBadgeText({ tabId: tab.id, text: "" });
      return;
    }
    const sites =
      cachedSites !== undefined
        ? cachedSites
        : (await chrome.storage.local.get("darkSites")).darkSites || [];
    const active = matcher.isUrlMatched(sites, tab.url);
    await chrome.action.setBadgeText({ tabId: tab.id, text: active ? "ON" : "" });
    if (active) {
      await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: BADGE_COLOR });
    }
  } catch {
    // Tab closed
  }
}

async function syncTab(tab, cachedSites) {
  if (!tab?.id || !matcher.isHttpUrl(tab.url)) return false;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "sync" });
    return true;
  } catch {
    const sites =
      cachedSites !== undefined
        ? cachedSites
        : (await chrome.storage.local.get("darkSites")).darkSites || [];
    if (!matcher.isUrlMatched(sites, tab.url)) return true;
    try {
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ["dark-mode.css"],
      });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: CONTENT_JS_FILES,
      });
      await chrome.scripting
        .executeScript({ target: { tabId: tab.id }, files: [PAGE_HOOK_FILE], world: "MAIN" })
        .catch(() => {});
      return true;
    } catch {
      // Restricted page or tab closed
      return false;
    }
  }
  return false;
}

async function syncAllTabs() {
  const { darkSites = [] } = await chrome.storage.local.get("darkSites");
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(
    tabs.map(async (tab) => {
      await updateBadgeForTab(tab, darkSites);
      await syncTab(tab, darkSites);
    })
  );
}

async function syncTabsForSettingsChange(changes) {
  const { darkSites = [] } = await chrome.storage.local.get("darkSites");
  const sitesChanged = Boolean(changes.darkSites);
  const tabs = await chrome.tabs.query({});
  await Promise.allSettled(
    tabs.map(async (tab) => {
      if (!tab?.id || !matcher.isHttpUrl(tab.url)) return;
      if (sitesChanged) await updateBadgeForTab(tab, darkSites);
      if (!sitesChanged && !matcher.isUrlMatched(darkSites, tab.url)) return;
      await syncTab(tab, darkSites);
    })
  );
}

let pendingSettingsChanges = {};
let settingsSyncTimer = null;
let settingsSyncRunning = false;
let lastSettingsSyncAt = 0;
const syncedTabUrls = new Map();
function scheduleSettingsSync(changes) {
  Object.assign(pendingSettingsChanges, changes);
  if (settingsSyncTimer || settingsSyncRunning) return;
  const wait = Math.max(0, 200 - (Date.now() - lastSettingsSyncAt));
  settingsSyncTimer = setTimeout(() => {
    settingsSyncTimer = null;
    const pending = pendingSettingsChanges;
    pendingSettingsChanges = {};
    lastSettingsSyncAt = Date.now();
    settingsSyncRunning = true;
    syncTabsForSettingsChange(pending).catch((err) => {
      console.warn("[Dark Inverter] Failed to sync settings to tabs:", err);
    }).finally(() => {
      settingsSyncRunning = false;
      if (Object.keys(pendingSettingsChanges).length) scheduleSettingsSync({});
    });
  }, wait);
}

async function toggleDarkForTab(tab) {
  if (!tab?.url || !matcher.isHttpUrl(tab.url)) return;
  const { darkSites = [] } = await chrome.storage.local.get("darkSites");
  const updated = matcher.toggleSiteForUrl(darkSites, tab.url);
  await chrome.storage.local.set({ darkSites: updated });
}

let overrideWriteQueue = Promise.resolve();
function mutateStoredOverrides(operation, key, selector, itemOrPatch) {
  const task = overrideWriteQueue.then(async () => {
    const { overrides = {} } = await chrome.storage.local.get("overrides");
    let result;
    if (operation === "upsert" || operation === "add") {
      result = matcher.upsertSiteOverride(overrides, key, itemOrPatch, operation === "add");
    } else if (operation === "remove") {
      result = matcher.removeSiteOverride(overrides, key, selector);
    } else if (operation === "update") {
      result = matcher.updateSiteOverride(overrides, key, selector, itemOrPatch);
    } else if (operation === "merge") {
      const merged = matcher.mergeSettingsImport([], overrides, {
        darkSites: [],
        overrides: matcher.normalizeOverrides(itemOrPatch),
      });
      result = {
        ok: true,
        overrides: merged.overrides,
        added: merged.overridesAdded,
        existing: merged.overridesExisting,
      };
    } else if (operation === "clear") {
      if (!matcher.isValidOverrideKey(key)) return { ok: false, error: "Invalid override key." };
      const current = Array.isArray(overrides[key]) ? overrides[key].length : 0;
      const next = { ...overrides };
      delete next[key];
      result = { ok: true, overrides: next, removed: current };
    } else {
      return { ok: false, error: "Invalid override operation." };
    }
    if (!result.ok) return result;
    const changed =
      operation === "remove" ? result.removed :
      operation === "clear" ? result.removed > 0 :
      operation === "merge" ? result.added > 0 :
      true;
    if (changed) await chrome.storage.local.set({ overrides: result.overrides });
    const { overrides: _overrides, ...response } = result;
    return response;
  });
  overrideWriteQueue = task.then(() => undefined, () => undefined);
  return task;
}

// v2.2: boolean `autoContrast` became `contrastLevel` ("off" | "AA" | "AAA", default "AAA")
async function migrateSettings() {
  try {
    const stored = await chrome.storage.local.get(["contrastLevel", "autoContrast"]);
    if (stored.contrastLevel === undefined) {
      await chrome.storage.local.set({ contrastLevel: matcher.resolveContrastLevel(stored) });
    }
    if (stored.autoContrast !== undefined) {
      await chrome.storage.local.remove("autoContrast");
    }
  } catch (err) {
    console.warn("[Dark Inverter] Settings migration failed:", err);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await migrateSettings();
  await queueSyncContentScripts();
  await syncAllTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  await queueSyncContentScripts();
  await syncAllTabs();
});

chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo, tab) => {
  if (!changeInfo.url && changeInfo.status !== "loading" && changeInfo.status !== "complete") return;
  await updateBadgeForTab(tab);
  if (changeInfo.status === "loading") {
    syncedTabUrls.delete(_tabId);
    return;
  }
  if (!changeInfo.url && changeInfo.status === "complete" && syncedTabUrls.get(_tabId) === tab.url) return;
  if (changeInfo.url || changeInfo.status === "complete") {
    if (await syncTab(tab)) syncedTabUrls.set(_tabId, tab.url);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    await updateBadgeForTab(tab);
  } catch {
    // Tab closed
  }
});

chrome.tabs.onRemoved.addListener((tabId) => syncedTabUrls.delete(tabId));

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;
  if (
    !changes.darkSites &&
    !changes.overrides &&
    !changes.contrastLevel &&
    !changes.smartIcons &&
    !changes.agentBridgeEnabled
  ) return;
  if (changes.darkSites) {
    await queueSyncContentScripts();
  }
  scheduleSettingsSync(changes);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-dark") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await toggleDarkForTab(tab);
});

function getValidatedTopFrameUrl(sender) {
  if (!sender || sender.frameId !== 0) return null;
  const tabUrl = sender.tab?.url;
  if (!matcher.isHttpUrl(tabUrl)) return null;
  if (sender.url) {
    if (!matcher.isHttpUrl(sender.url)) return null;
    try {
      if (new URL(sender.url).origin !== new URL(tabUrl).origin) return null;
    } catch {
      return null;
    }
    return sender.url;
  }
  return tabUrl;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "override-mutate") {
    let responded = false;
    const respond = (result) => {
      if (responded) return;
      responded = true;
      try {
        sendResponse(result);
      } catch (err) {
        console.warn("[Dark Inverter] Failed to return override mutation result:", err);
      }
    };
    if (sender.id !== chrome.runtime.id) {
      respond({ ok: false, error: "Invalid extension sender." });
      return false;
    }
    mutateStoredOverrides(msg.operation, msg.key, msg.selector, msg.itemOrPatch).then(
      (result) => respond(result),
      (err) => respond({ ok: false, error: err?.message || "Failed to save override." })
    );
    return true;
  }

  if (msg?.type === "fetch-css") {
    const pageUrl = getValidatedTopFrameUrl(sender);
    if (!pageUrl) {
      sendResponse({ ok: false, error: "CSS fetch is only allowed from the top frame." });
      return false;
    }
    if (!matcher.isHttpUrl(msg.url)) {
      sendResponse({ ok: false, error: "Invalid CSS fetch URL." });
      return false;
    }
    (async () => {
      try {
        const { darkSites = [] } = await chrome.storage.local.get("darkSites");
        const siteMode = matcher.resolveSiteMode(darkSites, pageUrl);
        if (siteMode !== "dynamic" && siteMode !== "light") {
          sendResponse({ ok: false, error: "Dynamic mode is not enabled for this tab." });
          return;
        }
        const res = await fetchExternalStylesheet(msg.url, pageUrl);
        sendResponse(res);
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || "CSS fetch failed." });
      }
    })();
    return true;
  }

  if (msg?.type === "fetch-image") {
    const pageUrl = getValidatedTopFrameUrl(sender);
    if (!pageUrl) {
      sendResponse({ ok: false, error: "Image fetch is only allowed from the top frame." });
      return false;
    }
    if (!matcher.isHttpUrl(msg.url)) {
      sendResponse({ ok: false, error: "Invalid image fetch URL." });
      return false;
    }
    (async () => {
      try {
        const { darkSites = [], smartIcons } = await chrome.storage.local.get(["darkSites", "smartIcons"]);
        const siteMode = matcher.resolveSiteMode(darkSites, pageUrl);
        if ((siteMode !== "dynamic" && siteMode !== "light") || smartIcons === false) {
          sendResponse({ ok: false, error: "Smart icons are not enabled for this tab." });
          return;
        }
        sendResponse(await fetchImageForClassification(msg.url, pageUrl));
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || "Image fetch failed." });
      }
    })();
    return true;
  }

  if (msg?.type === "picked") {
    const tabUrl = getValidatedTopFrameUrl(sender);
    if (!tabUrl) {
      sendResponse({ ok: false, error: "Element picker only runs in the top frame." });
      return false;
    }
    const selector = typeof msg.selector === "string" ? msg.selector.trim() : "";
    if (!matcher.isValidOverrideSelector(selector)) {
      sendResponse({ ok: false, error: "Invalid selector." });
      return false;
    }
    const tag = typeof msg.tag === "string" ? msg.tag.slice(0, 32).toLowerCase() : "";
    const action = msg.action === "keep" || msg.action === "contrast" ? msg.action : "invert";
    const origin = new URL(tabUrl).origin;

    mutateStoredOverrides("upsert", origin, null, { selector, tag, action }).then(
      (result) => sendResponse(result),
      (err) => sendResponse({ ok: false, error: err?.message || "Failed to save override." })
    );
    return true;
  }
});
