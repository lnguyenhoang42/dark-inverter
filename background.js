// background.js — MV3 service worker managing dynamic document_start registrations, CORS CSS fetching, tab syncing, badge state, and element picker messages.
importScripts("site-matcher.js", "color-engine.js");

const matcher = globalThis.DarkInverterMatcher;
const colorEngine = globalThis.DarkInverterColor;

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

const UPDATE_REPO = "lnguyenhoang42/dark-inverter";
const UPDATE_API_URL = `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`;
const UPDATE_PAGE_URL = `https://github.com/${UPDATE_REPO}/releases`;
const UPDATE_ALARM = "dark-inverter-update-check";
const UPDATE_CACHE_MS = 6 * 60 * 60 * 1000;
const UPDATE_BADGE_COLOR = "#b26a00";

const MAX_CSS_CACHE_ENTRIES = 40;
const MAX_CSS_BYTES = 1_500_000;
const CSS_FETCH_TIMEOUT_MS = 5000;
const MAX_UPDATE_RESPONSE_BYTES = 512_000;
const INSTALLED_PLAN_SESSION_KEY = "diInstalledPlanKey";

const cssCache = new Map();
// Opaque handles for extension-transformed cross-origin CSS injected into top frames (origin: "USER").
// Raw cross-origin CSS text never enters the content script, and content scripts can never inject arbitrary CSS.
const injectedExternalCss = new Map(); // tabId -> Map<handle, css>
const EXTERNAL_CSS_SESSION_PREFIX = "diExtCss:";
let externalCssHandleSeq = 0;

function externalCssSessionKey(tabId, handle) {
  return `${EXTERNAL_CSS_SESSION_PREFIX}${tabId}:${handle}`;
}

// Per-tab serialization keeps navigation cleanup ordered with fresh document_start handles.
const externalCssSessionQueues = new Map();
function queueExternalCssSessionOp(tabId, task) {
  const prev = externalCssSessionQueues.get(tabId) || Promise.resolve();
  const run = prev.then(task, task);
  const tail = run.then(() => undefined, () => undefined);
  externalCssSessionQueues.set(tabId, tail);
  tail.then(() => {
    if (externalCssSessionQueues.get(tabId) === tail) externalCssSessionQueues.delete(tabId);
  });
  return run;
}

// chrome.storage.session survives service-worker idle restarts within a browser session, while the
// injected USER CSS itself also persists in the tab until explicitly removed. Without this mirror a
// restarted worker loses the handle -> css map, so remove-external-css cannot call removeCSS with the
// matching text and the page keeps our dark CSS after detection/disable.
async function rememberInjectedExternalCss(tabId, handle, css) {
  let tabMap = injectedExternalCss.get(tabId);
  if (!tabMap) {
    tabMap = new Map();
    injectedExternalCss.set(tabId, tabMap);
  }
  tabMap.set(handle, css);
  if (!chrome.storage.session) return;
  await queueExternalCssSessionOp(tabId, async () => {
    const key = externalCssSessionKey(tabId, handle);
    try {
      await chrome.storage.session.set({ [key]: css });
      // A navigation/teardown may have forgotten this handle while the session write was in flight.
      const current = injectedExternalCss.get(tabId);
      if (!current || current.get(handle) !== css) {
        await chrome.storage.session.remove(key).catch(() => {});
      }
    } catch {
      // Quota/storage failure: the in-memory map still handles removal while this worker lives.
    }
  });
}

async function takeInjectedExternalCss(tabId, handle) {
  const tabMap = injectedExternalCss.get(tabId);
  let css = tabMap ? tabMap.get(handle) : null;
  if (tabMap && tabMap.has(handle)) {
    tabMap.delete(handle);
    if (tabMap.size === 0) injectedExternalCss.delete(tabId);
  }
  if (chrome.storage.session) {
    await queueExternalCssSessionOp(tabId, async () => {
      const key = externalCssSessionKey(tabId, handle);
      try {
        const stored = await chrome.storage.session.get(key);
        if (css == null && stored && typeof stored[key] === "string") css = stored[key];
        if (stored && Object.prototype.hasOwnProperty.call(stored, key)) {
          await chrome.storage.session.remove(key).catch(() => {});
        }
      } catch {
        // Fall back to the in-memory value.
      }
    });
  }
  return typeof css === "string" ? css : null;
}

function forgetTabInjectedExternalCss(tabId) {
  injectedExternalCss.delete(tabId);
  if (!chrome.storage.session) return;
  queueExternalCssSessionOp(tabId, async () => {
    try {
      const all = await chrome.storage.session.get(null);
      const prefix = `${EXTERNAL_CSS_SESSION_PREFIX}${tabId}:`;
      const keys = Object.keys(all || {}).filter((key) => key.startsWith(prefix));
      if (keys.length > 0) await chrome.storage.session.remove(keys);
    } catch {
      // Storage unavailable: nothing else to clean.
    }
  }).catch(() => {});
}

// Smart icon inversion: small images are fetched (no cookies) only so the content script can sample
// their pixels; bytes are never injected into the page.
const MAX_IMAGE_BYTES = 512_000;
const IMAGE_FETCH_TIMEOUT_MS = 5000;
const IMAGE_TYPES = new Set([
  "image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp",
  "image/x-icon", "image/vnd.microsoft.icon", "image/svg+xml",
]);
let registrationQueue = Promise.resolve();

// Single-writer queues for the shared rings/state, so concurrent tabs cannot clobber each other's
// read-modify-write updates.
let healthWriteQueue = Promise.resolve();
let overrideStatusQueue = Promise.resolve();
let updateLogQueue = Promise.resolve();

/**
 * Serializes every write to `updateLog` and re-reads the current ring inside the queue, so an
 * in-flight update check cannot re-add entries the user just cleared.
 */
function mutateStoredUpdateLog(mutator, extraSet) {
  const task = updateLogQueue.then(async () => {
    const { updateLog = [] } = await chrome.storage.local.get("updateLog");
    const next = mutator(updateLog);
    await chrome.storage.local.set({ ...(extraSet || {}), updateLog: next });
    return next;
  });
  updateLogQueue = task.then(() => undefined, () => undefined);
  return task;
}

function logHealth(record) {
  const now = Date.now();
  const task = healthWriteQueue.then(async () => {
    const { healthLog = [] } = await chrome.storage.local.get("healthLog");
    const next = matcher.appendHealthRecord(healthLog, { at: now, ...record }, now);
    await chrome.storage.local.set({ healthLog: next });
  });
  healthWriteQueue = task.then(() => undefined, () => undefined);
  return task.catch(() => {});
}

/** Logs a background error to healthLog and keeps the console line for developers. */
function warnHealth(prefix, err, record) {
  const detail = (err && (err.message || String(err))) || "";
  const message = record && record.message ? record.message : `${prefix}${detail ? `: ${detail}` : ""}`;
  logHealth({ ...(record || {}), level: (record && record.level) || "error", message });
  console.warn(`[Dark Inverter] ${prefix}`, ...(detail ? [err] : []));
}

function urlParts(urlStr) {
  try {
    const u = new URL(urlStr);
    return { origin: u.origin, path: u.pathname };
  } catch {
    return { origin: typeof urlStr === "string" ? urlStr.slice(0, 200) : "", path: "" };
  }
}

function recordOverrideStatus(raw) {
  const task = overrideStatusQueue.then(async () => {
    const senderKey = raw && typeof raw.key === "string" ? raw.key : "";
    if (!senderKey || !matcher.isValidOverrideKey(senderKey)) return { ok: false, error: "Invalid override key." };
    const matched = Array.isArray(raw.matched) ? raw.matched : [];
    const missing = Array.isArray(raw.missing) ? raw.missing : [];
    const stored = await chrome.storage.local.get(["overrideStatus", "overrides"]);
    const status = matcher.normalizeOverrideStatus(stored.overrideStatus);
    const normalizedIncoming = matcher.normalizeOverrideStatus({
      [senderKey]: { at: 0, checked: matched.length + missing.length, matched, missing },
    })[senderKey];
    if (!normalizedIncoming) return { ok: false, error: "Invalid override status." };
    const cleanMatched = normalizedIncoming.matched;
    const cleanMissing = normalizedIncoming.missing;
    const prev = status[senderKey];
    const same =
      prev &&
      prev.matched.length === cleanMatched.length &&
      prev.missing.length === cleanMissing.length &&
      prev.matched.every((s, i) => s === cleanMatched[i]) &&
      prev.missing.every((s, i) => s === cleanMissing[i]);
    const now = Date.now();
    // Collapse no-op snapshots (applyOverrides runs on every DOM mutation) to one write every 10 minutes.
    if (same && now - prev.at < 10 * 60 * 1000) return { ok: true };
    status[senderKey] = {
      at: now,
      checked: cleanMatched.length + cleanMissing.length,
      matched: cleanMatched,
      missing: cleanMissing,
    };
    await chrome.storage.local.set({ overrideStatus: status });
    const newMissing = cleanMissing.filter((sel) => !prev || !prev.missing.includes(sel));
    const parts = urlParts(typeof raw.href === "string" ? raw.href : senderKey);
    for (const selector of newMissing) {
      const label = parts.origin.replace(/^https?:\/\//, "") || senderKey;
      logHealth({
        level: "warn",
        area: "override",
        origin: parts.origin || senderKey,
        path: parts.path,
        selector,
        code: "override-not-found",
        message: `Nothing on ${label} matches this selector any more.`,
        hint: "The site probably renamed or removed it. Re-pick the element, or remove the override.",
      });
    }
    return { ok: true };
  });
  overrideStatusQueue = task.then(() => undefined, () => undefined);
  return task;
}

function pruneOverrideStatus(operation, key, selector, itemOrPatch) {
  const task = overrideStatusQueue.then(() => pruneOverrideStatusNow(operation, key, selector, itemOrPatch));
  overrideStatusQueue = task.then(() => undefined, () => undefined);
  return task;
}

async function pruneOverrideStatusNow(operation, key, selector, itemOrPatch) {
  try {
    const { overrideStatus = {} } = await chrome.storage.local.get("overrideStatus");
    const status = matcher.normalizeOverrideStatus(overrideStatus);
    let changed = false;
    const target = typeof selector === "string" ? selector.trim() : "";
    if (operation === "clear") {
      if (status[key]) {
        delete status[key];
        changed = true;
      }
    } else {
      const entry = status[key];
      const renamedTo =
        operation === "update" && itemOrPatch && typeof itemOrPatch.selector === "string"
          ? itemOrPatch.selector.trim()
          : "";
      // Status belongs to the override key it was reported for. Only touch that key, so editing
      // one site's override cannot drop or rename the same selector's status on another site.
      // A renamed selector has not been checked under its new name yet, so drop its old status
      // instead of copying a stale match/miss verdict onto the renamed selector.
      const shouldDrop =
        operation === "remove" ||
        operation === "scope" ||
        (operation === "update" && Boolean(renamedTo) && renamedTo !== target);
      if (entry && shouldDrop) {
        const matched = entry.matched.filter((s) => s !== target);
        const missing = entry.missing.filter((s) => s !== target);
        if (matched.length !== entry.matched.length || missing.length !== entry.missing.length) {
          entry.matched = matched;
          entry.missing = missing;
          changed = true;
        }
      }
      if (entry && (!entry.matched.length && !entry.missing.length)) {
        delete status[key];
        changed = true;
      }
    }
    if (operation === "scope") {
      for (const statusKey of Object.keys(status)) {
        if (!status[statusKey].matched.length && !status[statusKey].missing.length) {
          delete status[statusKey];
          changed = true;
        }
      }
    }
    if (changed) await chrome.storage.local.set({ overrideStatus: status });
  } catch {
    // Best effort.
  }
}

/**
 * Matches an override-status key against a stored health-record origin+path. Health records strip
 * query/hash (they can carry tokens), so an override scoped with ?query or #hash cannot be matched
 * literally; compare its base pattern instead.
 */
function matchesOverrideStatusKey(key, baseUrl) {
  if (matcher.matchesSitePattern(key, baseUrl)) return true;
  const parsed = matcher.parseSitePattern(key);
  if (!parsed || !parsed.ok || (!parsed.query && !parsed.hash)) return false;
  return matcher.matchesSitePattern({ ...parsed, query: "", hash: "" }, baseUrl);
}

function compareVersions(a, b) {
  const parse = (v) =>
    String(v || "")
      .replace(/^v/i, "")
      .split(/[.+-]/)
      .slice(0, 3)
      .map((n) => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
  }
  return 0;
}

function isAllowedReleaseUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.origin === "https://github.com" &&
      parsed.pathname.startsWith(`/${UPDATE_REPO}/`)
    );
  } catch {
    return false;
  }
}

let updateCheckInFlight = null;

async function checkForUpdates(force) {
  const stored = await chrome.storage.local.get("updateCache");
  const cached = stored.updateCache;
  const now = Date.now();
  if (!force && cached && typeof cached.checkedAt === "number" && now - cached.checkedAt < UPDATE_CACHE_MS) {
    return { ok: true, cached: true, ...cached };
  }
  if (updateCheckInFlight) return updateCheckInFlight;
  updateCheckInFlight = (async () => {
    const current = chrome.runtime.getManifest().version;
    let result;
    let logText;
    try {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
      let data;
      try {
        const res = await fetch(UPDATE_API_URL, {
          headers: { Accept: "application/vnd.github+json" },
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined,
        });
        if (!res.ok) {
          cancelResponseBody(res);
          throw new Error(res.status === 403 || res.status === 429 ? "GitHub rate limit reached" : `GitHub returned ${res.status}`);
        }
        const text = await readBoundedText(res, MAX_UPDATE_RESPONSE_BYTES, controller);
        if (text === null) throw new Error("The release response was too large.");
        data = JSON.parse(text);
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("GitHub returned an unexpected release payload.");
        }
      } finally {
        if (timer) clearTimeout(timer);
      }
      const tag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
      const version = tag.replace(/^v/i, "");
      if (!version) throw new Error("The release had no version tag.");
      const newer = compareVersions(version, current) > 0;
      const release = {
        version,
        tag: tag || `v${version}`,
        url: isAllowedReleaseUrl(data.html_url) ? data.html_url : UPDATE_PAGE_URL,
        notes: typeof data.body === "string" ? data.body.slice(0, 20000) : "",
        publishedAt: typeof data.published_at === "string" ? data.published_at : "",
        name: typeof data.name === "string" ? data.name.slice(0, 200) : "",
      };
      result = { checkedAt: now, ok: true, current, newer, latest: release, error: "" };
      logText = newer
        ? `Checked — ${release.tag} found, newer than v${current}`
        : `Checked — already on the newest version (v${current})`;
    } catch (err) {
      const detail = err && err.name === "AbortError" ? "Request timed out" : (err && err.message) || "could not reach GitHub";
      const latest = cached && cached.latest ? cached.latest : null;
      result = {
        checkedAt: now,
        ok: false,
        current,
        newer: Boolean(latest && compareVersions(latest.version, current) > 0),
        latest,
        error: detail,
      };
      logText = `Checked — could not reach GitHub, will retry${detail && detail !== "Failed to fetch" ? ` (${detail})` : ""}`;
    }
    // Keep the cached update badge through a failed check when the known latest release is still
    // newer than the installed version; only clear it once that is no longer true.
    const availableVersion = result.newer && result.latest ? result.latest.version : "";
    await mutateStoredUpdateLog(
      (updateLog) => matcher.appendUpdateLog(updateLog, { at: now, text: logText }, now),
      {
        updateCache: result,
        updateAvailableVersion: availableVersion,
      }
    );
    updateBadgeVersionCache = null;
    await refreshAllBadges();
    return { ok: true, cached: false, ...result };
  })();
  try {
    return await updateCheckInFlight;
  } finally {
    updateCheckInFlight = null;
  }
}

let updateBadgeVersionCache = null;
async function getUpdateBadgeVersion() {
  if (updateBadgeVersionCache !== null) return updateBadgeVersionCache;
  try {
    const stored = await chrome.storage.local.get("updateAvailableVersion");
    updateBadgeVersionCache = typeof stored.updateAvailableVersion === "string" ? stored.updateAvailableVersion : "";
    return updateBadgeVersionCache;
  } catch {
    // Do not cache a transient storage failure as "no update".
    return "";
  }
}

async function refreshAllBadges() {
  try {
    const { darkSites = [] } = await chrome.storage.local.get("darkSites");
    const tabs = await chrome.tabs.query({});
    await Promise.allSettled(tabs.map((tab) => updateBadgeForTab(tab, darkSites)));
  } catch {
    // Tabs unavailable
  }
}

async function scheduleUpdateAlarm() {
  try {
    const { updatePrefs } = await chrome.storage.local.get("updatePrefs");
    const auto = Boolean(updatePrefs && updatePrefs.auto);
    const hours = updatePrefs && Number(updatePrefs.intervalHours) === 168 ? 168 : 24;
    await chrome.alarms.clear(UPDATE_ALARM);
    if (auto) await chrome.alarms.create(UPDATE_ALARM, { delayInMinutes: 1, periodInMinutes: hours * 60 });
  } catch (err) {
    warnHealth("Could not schedule update check:", err, {
      level: "warn",
      area: "updates",
      code: "alarm-schedule-failed",
      message: "Could not schedule automatic update checks.",
      hint: "Use Check now in Options → Updates, or restart the browser.",
    });
  }
}
// Signature of the registration plan currently installed. Only patterns, excludes and mode decide
// which script set a site lands in; per-site contrast/detect/tag edits rewrite `darkSites` too and must
// not unregister/re-register every content script (that would also drop them from open tabs).
// The key is mirrored in storage.session so a service-worker restart does not force a full re-register
// on the next settings change. The extension version keeps an updated manifest plan fresh.
let installedPlanKey = null;
let installedPlanKeyLoaded = false;

async function getInstalledPlanKey() {
  if (installedPlanKeyLoaded) return installedPlanKey;
  installedPlanKeyLoaded = true;
  if (installedPlanKey === null && chrome.storage.session) {
    try {
      const stored = await chrome.storage.session.get(INSTALLED_PLAN_SESSION_KEY);
      const saved = stored && stored[INSTALLED_PLAN_SESSION_KEY];
      if (typeof saved === "string") installedPlanKey = saved;
    } catch {
      // Session storage unavailable; fall back to the in-memory key.
    }
  }
  return installedPlanKey;
}

async function setInstalledPlanKey(key) {
  installedPlanKey = key;
  installedPlanKeyLoaded = true;
  if (!chrome.storage.session) return;
  try {
    await chrome.storage.session.set({ [INSTALLED_PLAN_SESSION_KEY]: key });
  } catch {
    // Best effort: the in-memory key still prevents churn in this worker.
  }
}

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
        logHealth({
          level: "warn",
          area: "registration",
          origin: pattern,
          code: "pattern-unregistrable",
          message: "This site pattern cannot be registered with the browser.",
          hint: "Chrome rejected the address. Check the pattern syntax, or remove the site and add it again.",
        });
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
      logHealth({
        level: "error",
        area: "registration",
        code: "register-failed",
        message: "Dark Inverter could not register its content script for these sites.",
        hint: "Reload the extension from the extensions page. If it persists, export your settings and reinstall.",
      });
      console.warn("[Dark Inverter] Failed to register content script:", batchErr);
      return false;
    }
  }
}

async function syncContentScriptsNow() {
  try {
    const { darkSites = [] } = await chrome.storage.local.get("darkSites");
    const { preloadMatches, conditionalMatches } = matcher.buildRegistrationPlan(darkSites);
    const manifestVersion = chrome.runtime.getManifest().version;
    const planKey = `${manifestVersion}\n${preloadMatches.join("\n")}||${conditionalMatches.join("\n")}`;
    // The plan also covers narrowing (excludes/port/query → conditional), so comparing is enough.
    if (planKey === (await getInstalledPlanKey())) return;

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
    if (registrationComplete) await setInstalledPlanKey(planKey);
  } catch (err) {
    logHealth({
      level: "error",
      area: "registration",
      code: "registration-sync-failed",
      message: "Saved sites could not be registered with the browser.",
      hint: "Reload the extension from the extensions page, then reload your open tabs.",
    });
    console.warn("[Dark Inverter] Failed to sync dynamic content scripts:", err);
  }
}

function queueSyncContentScripts() {
  registrationQueue = registrationQueue.then(syncContentScriptsNow, syncContentScriptsNow);
  return registrationQueue;
}

// Public wildcard-DNS / loopback-mapping services. Their hostnames are not private literals,
// but they resolve to 127.0.0.1 (or an arbitrary embedded IPv4), bypassing the hostname check.
const PRIVATE_DNS_WILDCARD_SUFFIXES = [
  "nip.io",
  "sslip.io",
  "xip.io",
  "localtest.me",
  "lvh.me",
  "loca.lt",
  "vcap.me",
  "traefik.me",
  "local.gd",
  "1u.ms",
  "rbndr.us",
  "rebind.network",
  "rebind.it",
];

/** Parses a full or compressed IPv6 literal (with optional brackets/dotted IPv4 tail) into 8 hextets. */
function parseIpv6Hextets(host) {
  let s = String(host || "").toLowerCase();
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  if (!s.includes(":")) return null;
  if (s.includes(".")) {
    const lastColon = s.lastIndexOf(":");
    if (lastColon === -1) return null;
    const octets = s.slice(lastColon + 1).split(".");
    if (octets.length !== 4) return null;
    const nums = octets.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : NaN));
    if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    const hi = ((nums[0] << 8) | nums[1]).toString(16);
    const lo = ((nums[2] << 8) | nums[3]).toString(16);
    s = `${s.slice(0, lastColon + 1)}${hi}:${lo}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const parseGroups = (part) => {
    if (!part) return [];
    const pieces = part.split(":");
    if (pieces.length > 8) return null;
    const groups = [];
    for (const piece of pieces) {
      if (!/^[0-9a-f]{1,4}$/.test(piece)) return null;
      groups.push(parseInt(piece, 16));
    }
    return groups;
  };
  if (halves.length === 1) {
    const groups = parseGroups(halves[0]);
    return groups && groups.length === 8 ? groups : null;
  }
  const left = parseGroups(halves[0]);
  const right = parseGroups(halves[1]);
  if (!left || !right) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;
  return left.concat(new Array(missing).fill(0), right);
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
    PRIVATE_DNS_WILDCARD_SUFFIXES.some((suffix) => h === suffix || h.endsWith(`.${suffix}`)) ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "::"
  ) {
    return true;
  }
  // An IPv4 literal embedded as DNS labels under another domain (e.g. 127.0.0.1.example.com).
  const labels = h.split(".");
  if (labels.length > 4) {
    for (let i = 0; i <= labels.length - 4; i++) {
      const candidate = labels.slice(i, i + 4).join(".");
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(candidate) && isPrivateOrLoopbackHost(candidate)) {
        return true;
      }
    }
  }
  // IPv6 special-use / non-global ranges (reserved 0000::/8 incl. loopback, unspecified,
  // IPv4-mapped/compatible and NAT64; discard 0100::/64; IETF protocol assignments 2001::/23 incl.
  // Teredo/ORCHID/benchmarking; documentation 2001:db8::/32 and 3fff::/20; 6to4; SRv6 5f00::/16;
  // unique-local; link-local + deprecated site-local; multicast). Parse hextets instead of string
  // prefixes so non-canonical/expanded forms cannot slip past.
  if (h.includes(":")) {
    const g = parseIpv6Hextets(h);
    if (!g) return true;
    if (
      g[0] <= 0x00ff ||
      (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) ||
      (g[0] === 0x2001 && ((g[1] & 0xfe00) === 0 || g[1] === 0x0db8)) ||
      g[0] === 0x2002 ||
      (g[0] === 0x3fff && (g[1] & 0xf000) === 0) ||
      g[0] === 0x5f00 ||
      (g[0] & 0xfe00) === 0xfc00 ||
      (g[0] & 0xff80) === 0xfe80 ||
      (g[0] & 0xff00) === 0xff00
    ) {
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
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 192 && b === 88 && c === 99) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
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

function isMetadataHost(hostname) {
  if (!hostname) return false;
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (h === "fd00:ec2::254" || h === "metadata.google.internal") return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4 && Number(ipv4[1]) === 169 && Number(ipv4[2]) === 254) return true;
  return false;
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
  // Block cross-host fetches to link-local / cloud metadata endpoints even from private/loopback tabs.
  if (
    isMetadataHost(targetParsed.hostname) &&
    targetParsed.hostname.toLowerCase() !== tabParsed.hostname.toLowerCase()
  ) {
    return false;
  }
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

function getRegistrableSite(hostname) {
  return matcher.getRegistrableSite(hostname);
}

function getCorpDirective(res) {
  return res.headers && typeof res.headers.get === "function"
    ? (res.headers.get("cross-origin-resource-policy") || "").trim().toLowerCase()
    : "";
}

function isCorpDirectiveAllowed(corpValue, targetUrl, tabUrl) {
  const corp = typeof corpValue === "string" ? corpValue.trim().toLowerCase() : "";
  if (!corp || corp === "cross-origin") return true;
  let targetParsed, tabParsed;
  try {
    targetParsed = new URL(targetUrl);
    tabParsed = new URL(tabUrl);
  } catch {
    return false;
  }
  if (corp === "same-origin") {
    return targetParsed.origin === tabParsed.origin;
  }
  if (corp === "same-site") {
    return (
      targetParsed.protocol === tabParsed.protocol &&
      getRegistrableSite(targetParsed.hostname) === getRegistrableSite(tabParsed.hostname)
    );
  }
  return true;
}

function isCorpAllowed(res, targetUrl, tabUrl) {
  return isCorpDirectiveAllowed(getCorpDirective(res), targetUrl, tabUrl);
}

/** Same SSRF guards as fetchExternalStylesheet: http(s) only, no private/loopback targets, redirects
 *  refused, no cookies, CORP honored, image MIME allowlist, streamed size cap. */
async function fetchImageForClassification(url, tabUrl) {
  if (!isFetchTargetAllowed(url, tabUrl)) {
    return { ok: false, error: "Blocked image URL." };
  }
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS) : null;
  try {
    const fetched = await fetchWithoutRedirects(url, tabUrl, controller, "image");
    if (!fetched.ok) return fetched;
    const { res, finalUrl } = fetched;
    if (!res.ok) {
      cancelResponseBody(res);
      return { ok: false, error: "Image fetch failed." };
    }
    if (!isCorpAllowed(res, finalUrl, tabUrl)) {
      cancelResponseBody(res);
      return { ok: false, error: "Blocked by Cross-Origin-Resource-Policy." };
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
  let tabIsPrivate = true;
  try {
    tabIsPrivate = isPrivateOrLoopbackHost(new URL(tabUrl).hostname);
  } catch {
    tabIsPrivate = true;
  }
  // Never serve or populate the shared CSS cache on behalf of a private/loopback tab, so a
  // rebinding fetch from a local page cannot poison public tabs under the same URL key.
  if (!tabIsPrivate && cssCache.has(url)) {
    const cached = cssCache.get(url);
    if (!isFetchTargetAllowed(cached.finalUrl, tabUrl)) {
      return { ok: false, error: "Blocked redirected stylesheet URL." };
    }
    // CORP is a response policy evaluated against the requesting tab, not a property of the URL.
    // Keep the cached entry for allowed tabs, but never hand it to a cross-origin tab it forbids.
    if (!isCorpDirectiveAllowed(cached.corp, cached.finalUrl, tabUrl)) {
      return { ok: false, error: "Blocked by Cross-Origin-Resource-Policy." };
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
    const corp = getCorpDirective(res);
    if (!isCorpDirectiveAllowed(corp, finalUrl, tabUrl)) {
      cancelResponseBody(res);
      return { ok: false, error: "Blocked by Cross-Origin-Resource-Policy." };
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
    if (!tabIsPrivate && !finalIsPrivate) {
      if (cssCache.size >= MAX_CSS_CACHE_ENTRIES) {
        const oldestKey = cssCache.keys().next().value;
        cssCache.delete(oldestKey);
      }
      cssCache.set(url, { css: text, finalUrl, corp });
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
    const updateOn = Boolean(await getUpdateBadgeVersion());
    const text = active ? (updateOn ? "ON•" : "ON") : updateOn ? "•" : "";
    await chrome.action.setBadgeText({ tabId: tab.id, text });
    if (active) {
      await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: BADGE_COLOR });
    } else if (updateOn) {
      await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: UPDATE_BADGE_COLOR });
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
      logHealth({
        level: "warn",
        area: "apply",
        code: "tab-sync-failed",
        message: "Some open tabs could not be updated after a settings change.",
        hint: "Reload the affected tab to pick up the new settings.",
      });
      console.warn("[Dark Inverter] Failed to sync settings to tabs:", err);
    }).finally(() => {
      settingsSyncRunning = false;
      if (Object.keys(pendingSettingsChanges).length) scheduleSettingsSync({});
    });
  }, wait);
}

// Writes combined sites back into schema v3: engine rules in `darkSites`, UI metadata in `siteMeta`.
// `splitSiteStorage` drops changedAt, so restamp changed patterns and keep untouched timestamps.
async function saveCombinedSites(previousSites, nextSites) {
  const now = Date.now();
  const prevMap = new Map(previousSites.map((site) => [site.pattern, site]));
  const changed = new Set();
  for (const site of nextSites) {
    const prev = prevMap.get(site.pattern);
    if (
      !prev ||
      prev.mode !== site.mode ||
      prev.detect !== site.detect ||
      prev.contrast !== site.contrast ||
      JSON.stringify(prev.excludes) !== JSON.stringify(site.excludes) ||
      JSON.stringify(prev.includes) !== JSON.stringify(site.includes)
    ) {
      changed.add(site.pattern);
    }
  }
  const withMeta = nextSites.map((site) => {
    const prev = prevMap.get(site.pattern);
    const prevChangedAt = prev && Number.isFinite(prev.changedAt) ? prev.changedAt : null;
    const ownChangedAt = Number.isFinite(site.changedAt) ? site.changedAt : null;
    return {
      ...site,
      changedAt: changed.has(site.pattern) ? now : prevChangedAt ?? ownChangedAt,
    };
  });
  const split = matcher.splitSiteStorage(withMeta);
  const byPattern = new Map(withMeta.map((site) => [site.pattern, site]));
  const meta = {};
  for (const [pattern, m] of Object.entries(split.siteMeta)) {
    const src = byPattern.get(pattern);
    meta[pattern] = {
      tags: m.tags,
      folderId: m.folderId,
      changedAt: src && Number.isFinite(src.changedAt) ? Math.floor(src.changedAt) : null,
    };
  }
  await chrome.storage.local.set({
    darkSites: split.darkSites,
    siteMeta: meta,
    storageVersion: matcher.STORAGE_VERSION,
  });
}

async function toggleDarkForTab(tab) {
  if (!tab?.url || !matcher.isHttpUrl(tab.url)) return;
  const stored = await chrome.storage.local.get(["darkSites", "siteMeta"]);
  const previous = matcher.combineSiteStorage(stored.darkSites, stored.siteMeta);
  const updated = matcher.toggleSiteForUrl(previous, tab.url);
  await saveCombinedSites(previous, updated);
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
    } else if (operation === "scope") {
      result = matcher.updateOverrideItemScope(
        overrides,
        key,
        selector,
        itemOrPatch && typeof itemOrPatch === "object" ? itemOrPatch.key : "",
        itemOrPatch && typeof itemOrPatch === "object" ? itemOrPatch.excludes : []
      );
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
    if (changed && operation === "remove") await pruneOverrideStatus("remove", key, selector);
    else if (changed && operation === "update") await pruneOverrideStatus("update", key, selector, itemOrPatch);
    else if (changed && operation === "scope") await pruneOverrideStatus("scope", key, selector);
    else if (changed && operation === "clear") await pruneOverrideStatus("clear", key, selector);
    const { overrides: _overrides, ...response } = result;
    return response;
  });
  overrideWriteQueue = task.then(() => undefined, () => undefined);
  return task;
}

// v2.2: boolean `autoContrast` became `contrastLevel` ("off" | "AA" | "AAA", default "AAA")
// v2.3: storage schema v3 — darkSites holds engine rules only; tags/folderId/changedAt live in siteMeta.
async function migrateSettings() {
  try {
    const stored = await chrome.storage.local.get(null);
    const rebuilt = matcher.rebuildStorage(stored);
    if (rebuilt) await chrome.storage.local.set(rebuilt);
    if (stored.contrastLevel === undefined) {
      await chrome.storage.local.set({ contrastLevel: matcher.resolveContrastLevel(stored) });
    }
    if (stored.autoContrast !== undefined) {
      await chrome.storage.local.remove("autoContrast");
    }
    const manifest = chrome.runtime.getManifest();
    const { lastRunVersion } = await chrome.storage.local.get("lastRunVersion");
    if (lastRunVersion !== manifest.version) {
      const now = Date.now();
      await mutateStoredUpdateLog(
        (updateLog) =>
          matcher.appendUpdateLog(updateLog, { at: now, text: `Installed v${manifest.version}` }, now),
        { lastRunVersion: manifest.version }
      );
    }
  } catch (err) {
    logHealth({
      level: "error",
      area: "storage",
      code: "migration-failed",
      message: "Saved settings could not be upgraded to the new storage format.",
      hint: "Export your settings from Settings, reload the extension, then import the file again.",
    });
    console.warn("[Dark Inverter] Settings migration failed:", err);
  }
}

async function initUpdateState() {
  try {
    const stored = await chrome.storage.local.get("updateAvailableVersion");
    updateBadgeVersionCache = typeof stored.updateAvailableVersion === "string" ? stored.updateAvailableVersion : "";
    await scheduleUpdateAlarm();
  } catch {
    // Ignore: alarms unavailable.
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await migrateSettings();
  await initUpdateState();
  await queueSyncContentScripts();
  await syncAllTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  await migrateSettings();
  await initUpdateState();
  await queueSyncContentScripts();
  await syncAllTabs();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (!alarm || alarm.name !== UPDATE_ALARM) return;
  checkForUpdates(false).catch(() => {});
});

chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo, tab) => {
  if (!changeInfo.url && changeInfo.status !== "loading" && changeInfo.status !== "complete") return;
  // Clear navigation-scoped state BEFORE any await. A new page's document_start content script can
  // request theme-external-css while updateBadgeForTab is still pending; deleting the map afterwards
  // would drop the fresh handle while its USER CSS stays injected, so detection could never remove it
  // and sampled its own dark rewrite as the page theme (itch.io skip/flicker). Verified 2026-12.
  if (changeInfo.status === "loading") {
    syncedTabUrls.delete(_tabId);
    forgetTabInjectedExternalCss(_tabId);
  }
  await updateBadgeForTab(tab);
  if (changeInfo.status === "loading") return;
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

chrome.tabs.onRemoved.addListener((tabId) => {
  syncedTabUrls.delete(tabId);
  forgetTabInjectedExternalCss(tabId);
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;
  if (changes.updatePrefs) {
    scheduleUpdateAlarm();
  }
  if (changes.updateAvailableVersion) {
    updateBadgeVersionCache = typeof changes.updateAvailableVersion.newValue === "string"
      ? changes.updateAvailableVersion.newValue
      : "";
    refreshAllBadges();
  }
  if (
    !changes.darkSites &&
    !changes.overrides &&
    !changes.contrastLevel &&
    !changes.smartIcons
  ) return;
  if (changes.darkSites) {
    const prev = changes.darkSites.oldValue;
    const next = changes.darkSites.newValue;
    const normPrev = matcher.normalizeSites(prev);
    const normNext = matcher.normalizeSites(next);
    const rulesKey = (list) => JSON.stringify(list.map((s) => [
      s.pattern, s.mode, s.detect, s.contrast, s.excludes, s.includes,
    ]));
    const registrationKey = (list) => JSON.stringify(list.map((s) => [
      s.pattern, s.mode, s.excludes, s.includes,
    ]));
    // Folder/tag edits live in siteMeta now, but guard here too: a write that leaves the rules
    // identical must not re-register content scripts or broadcast a sync to content scripts.
    if (rulesKey(normPrev) === rulesKey(normNext)) {
      delete changes.darkSites;
    } else if (registrationKey(normPrev) !== registrationKey(normNext)) {
      // Contrast/detect edits still sync tabs below, but the registered script set is unchanged.
      await queueSyncContentScripts();
    }
  }
  if (
    changes.darkSites ||
    changes.overrides ||
    changes.contrastLevel ||
    changes.smartIcons
  ) {
    scheduleSettingsSync(changes);
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-dark") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await toggleDarkForTab(tab);
});

function isExtensionPageSender(sender) {
  if (!sender || sender.id !== chrome.runtime.id) return false;
  try {
    const senderOrigin = new URL(sender.url || "").origin;
    const receiverOrigin = new URL(chrome.runtime.getURL("")).origin;
    return Boolean(senderOrigin) && senderOrigin === receiverOrigin;
  } catch {
    return false;
  }
}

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

/** True while the tab still shows the document that originated an async request (hash ignored). */
async function isTabStillOnUrl(tabId, expectedUrl) {
  if (!Number.isInteger(tabId)) return false;
  if (typeof chrome.tabs?.get !== "function") return true;
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab || !matcher.isHttpUrl(tab.url)) return false;
    const normalize = (value) => {
      const u = new URL(value);
      u.hash = "";
      return u.href;
    };
    return normalize(tab.url) === normalize(expectedUrl);
  } catch {
    return false;
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!sender || sender.id !== chrome.runtime.id) {
    sendResponse({ ok: false, error: "Invalid extension sender." });
    return false;
  }

  if (msg?.type === "health-log") {
    const fromExtensionPage = isExtensionPageSender(sender);
    const pageUrl = fromExtensionPage ? null : getValidatedTopFrameUrl(sender);
    if (!fromExtensionPage && !pageUrl) {
      sendResponse({ ok: false, error: "Invalid extension sender." });
      return false;
    }
    const record = msg.record && typeof msg.record === "object" ? msg.record : {};
    const fallback = pageUrl ? urlParts(pageUrl) : null;
    logHealth({
      ...record,
      at: typeof record.at === "number" ? record.at : Date.now(),
      origin: fromExtensionPage ? (record.origin || "") : (fallback ? fallback.origin : ""),
      path: fromExtensionPage ? (record.path || "") : (fallback ? fallback.path : ""),
    });
    sendResponse({ ok: true });
    return false;
  }

  if (msg?.type === "health-clear") {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: "Only extension pages can clear the health log." });
      return false;
    }
    // Clear after any in-flight health/status writes so a late append cannot resurrect a record,
    // and keep "applied" snapshots while dropping missing selectors so override chips stay useful.
    const afterStatus = overrideStatusQueue;
    const afterHealth = healthWriteQueue;
    const task = afterStatus
      .then(() => afterHealth)
      .then(async () => {
        const { overrideStatus } = await chrome.storage.local.get("overrideStatus");
        const norm = matcher.normalizeOverrideStatus(overrideStatus);
        const nextStatus = {};
        for (const [key, entry] of Object.entries(norm)) {
          if (entry.matched.length) nextStatus[key] = { ...entry, missing: [] };
        }
        await chrome.storage.local.set({ healthLog: [], overrideStatus: nextStatus });
        return { ok: true };
      });
    healthWriteQueue = task.then(() => undefined, () => undefined);
    overrideStatusQueue = healthWriteQueue;
    task.then(
      (result) => sendResponse(result),
      (err) => sendResponse({ ok: false, error: err?.message || "Failed to clear the log." })
    );
    return true;
  }

  if (msg?.type === "problem-dismiss") {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: "Only extension pages can dismiss problems." });
      return false;
    }
    const problem = msg.problem && typeof msg.problem === "object" && !Array.isArray(msg.problem) ? msg.problem : null;
    if (!problem) {
      sendResponse({ ok: false, error: "Missing problem details." });
      return false;
    }
    const kind = problem.kind === "health" || problem.kind === "override-missing" ? problem.kind : "";
    if (!kind) {
      sendResponse({ ok: false, error: "Unsupported problem kind." });
      return false;
    }
    const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
    const target = {
      at: Number.isFinite(problem.at) ? Math.floor(problem.at) : null,
      code: text(problem.code, 64),
      area: text(problem.area, 32),
      origin: text(problem.origin, 250),
      path: text(problem.path, 400),
      selector: text(problem.selector, 512),
      statusKey: text(problem.statusKey, 512),
    };
    const afterStatus = overrideStatusQueue;
    const afterHealth = healthWriteQueue;
    const task = afterStatus
      .then(() => afterHealth)
      .then(async () => {
        const stored = await chrome.storage.local.get(["healthLog", "overrideStatus"]);
        let nextHealth = Array.isArray(stored.healthLog) ? stored.healthLog : [];
        let changed = false;
        if (kind === "health" && target.at !== null) {
          let removed = false;
          nextHealth = nextHealth.filter((record) => {
            if (!record || removed) return true;
            const matches =
              record.at === target.at &&
              record.code === target.code &&
              (record.area || "") === target.area &&
              (record.origin || "") === target.origin &&
              (record.path || "") === target.path &&
              (record.selector || "") === target.selector;
            if (matches) removed = true;
            return !matches;
          });
          changed = removed;
        }

        const norm = matcher.normalizeOverrideStatus(stored.overrideStatus);
        const nextStatus = {};
        let statusTargetUrl = "";
        if (
          kind === "health" &&
          target.code === "override-not-found" &&
          target.selector &&
          /^https?:\/\//i.test(target.origin)
        ) {
          try {
            const originUrl = new URL(target.origin);
            if (originUrl.origin === target.origin) {
              const path = !target.path ? "/" : target.path.startsWith("/") ? target.path : `/${target.path}`;
              statusTargetUrl = `${target.origin}${path}`;
            }
          } catch {
            // Malformed origin: skip status matching for this record.
          }
        }
        for (const [key, entry] of Object.entries(norm)) {
          let missing = entry.missing;
          const dismissStatus =
            target.selector &&
            ((kind === "override-missing" && key === target.statusKey) ||
              (statusTargetUrl && matchesOverrideStatusKey(key, statusTargetUrl)));
          if (dismissStatus) {
            const filtered = missing.filter((selector) => selector !== target.selector);
            if (filtered.length !== missing.length) {
              missing = filtered;
              changed = true;
            }
          }
          if (entry.matched.length || missing.length) {
            nextStatus[key] = { ...entry, missing };
          }
        }
        if (changed) await chrome.storage.local.set({ healthLog: nextHealth, overrideStatus: nextStatus });
        return { ok: true, dismissed: changed };
      });
    healthWriteQueue = task.then(() => undefined, () => undefined);
    overrideStatusQueue = healthWriteQueue;
    task.then(
      (result) => sendResponse(result),
      (err) => sendResponse({ ok: false, error: err?.message || "Failed to dismiss the problem." })
    );
    return true;
  }

  if (msg?.type === "update-log-clear") {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: "Only extension pages can clear the update log." });
      return false;
    }
    mutateStoredUpdateLog(() => []).then(
      () => sendResponse({ ok: true }),
      (err) => sendResponse({ ok: false, error: err?.message || "Failed to clear the update log." })
    );
    return true;
  }

  if (msg?.type === "override-status") {
    const pageUrl = getValidatedTopFrameUrl(sender);
    if (!pageUrl) {
      sendResponse({ ok: false, error: "Override status is only allowed from the top frame." });
      return false;
    }
    const statusKey = typeof msg.key === "string" ? msg.key : "";
    let pageOrigin = "";
    try { pageOrigin = new URL(pageUrl).origin; } catch {}
    if (!statusKey || (statusKey !== pageOrigin && !matcher.matchesSitePattern(statusKey, pageUrl))) {
      sendResponse({ ok: false, error: "Override status key does not match this tab." });
      return false;
    }
    recordOverrideStatus({
      key: statusKey,
      matched: msg.matched,
      missing: msg.missing,
      href: pageUrl,
    }).then(
      (result) => sendResponse(result),
      (err) => sendResponse({ ok: false, error: err?.message || "Failed to record override status." })
    );
    return true;
  }

  if (msg?.type === "update-check") {
    if (!isExtensionPageSender(sender)) {
      sendResponse({ ok: false, error: "Only extension pages can check for updates." });
      return false;
    }
    checkForUpdates(msg.force !== false).then(
      (result) => sendResponse(result),
      (err) => sendResponse({ ok: false, error: err?.message || "Update check failed." })
    );
    return true;
  }

  if (msg?.type === "override-mutate") {
    const fromExtensionPage = isExtensionPageSender(sender);
    if (!fromExtensionPage) {
      const pageUrl = getValidatedTopFrameUrl(sender);
      let pageOrigin = "";
      try { pageOrigin = pageUrl ? new URL(pageUrl).origin : ""; } catch {}
      if (!pageUrl || !pageOrigin) {
        sendResponse({ ok: false, error: "Invalid extension sender." });
        return false;
      }
      if (msg.operation === "merge" || msg.operation === "scope" || msg.key !== pageOrigin) {
        sendResponse({ ok: false, error: "Content scripts can only modify overrides for their own origin." });
        return false;
      }
    }
    mutateStoredOverrides(msg.operation, msg.key, msg.selector, msg.itemOrPatch).then(
      (result) => sendResponse(result),
      (err) => sendResponse({ ok: false, error: err?.message || "Failed to save override." })
    );
    return true;
  }

  if (msg?.type === "theme-external-css") {
    const pageUrl = getValidatedTopFrameUrl(sender);
    const tabId = sender?.tab?.id;
    if (!pageUrl || !Number.isInteger(tabId)) {
      sendResponse({ ok: false, error: "External CSS theming is only allowed from the top frame." });
      return false;
    }
    if (!matcher.isHttpUrl(msg.url)) {
      sendResponse({ ok: false, error: "Invalid CSS fetch URL." });
      return false;
    }
    const targetTheme = msg.targetTheme === "light" ? "light" : msg.targetTheme === "dark" ? "dark" : "";
    if (!targetTheme) {
      sendResponse({ ok: false, error: "Invalid target theme." });
      return false;
    }
    (async () => {
      try {
        const stored = await chrome.storage.local.get(["darkSites", "contrastLevel"]);
        const settings = matcher.resolveSiteSettings(stored.darkSites || [], pageUrl);
        if (!settings || (settings.mode !== "dynamic" && settings.mode !== "light")) {
          sendResponse({ ok: false, error: "Dynamic mode is not enabled for this tab." });
          return;
        }
        const fetched = await fetchExternalStylesheet(msg.url, pageUrl);
        if (!fetched || !fetched.ok || typeof fetched.css !== "string") {
          sendResponse(fetched || { ok: false, error: "CSS fetch failed." });
          return;
        }
        if (!(await isTabStillOnUrl(tabId, pageUrl))) {
          sendResponse({ ok: false, error: "Page navigated before the stylesheet was applied." });
          return;
        }
        const contrastLevel = matcher.resolveContrastLevel(stored, settings.contrast);
        const textContrast = colorEngine.stylesheetTextContrast(contrastLevel);
        // chrome.scripting.insertCSS places extension styles before page author sheets,
        // so transformed declarations must win over the original linked colors explicitly.
        const transformed = colorEngine.transformCssText(fetched.css, targetTheme, {
          textContrast,
          forceImportant: true,
        });
        if (!transformed) {
          sendResponse({ ok: true, handle: null });
          return;
        }
        // Globally unique handles also survive a service-worker restart without colliding.
        const handle = `di-ext-${Date.now().toString(36)}-${++externalCssHandleSeq}-${Math.random().toString(36).slice(2, 8)}`;
        const css = `/* dark-inverter-dynamic-${handle} */\n${transformed}`;
        if (!(await isTabStillOnUrl(tabId, pageUrl))) {
          sendResponse({ ok: false, error: "Page navigated before the stylesheet was applied." });
          return;
        }
        await chrome.scripting.insertCSS({ target: { tabId, frameIds: [0] }, css, origin: "USER" });
        if (!(await isTabStillOnUrl(tabId, pageUrl))) {
          try {
            await chrome.scripting.removeCSS({ target: { tabId, frameIds: [0] }, css, origin: "USER" });
          } catch {
            // Navigation already discarded the injected style.
          }
          sendResponse({ ok: false, error: "Page navigated before the stylesheet was applied." });
          return;
        }
        await rememberInjectedExternalCss(tabId, handle, css);
        sendResponse({ ok: true, handle });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || "External CSS theming failed." });
      }
    })();
    return true;
  }

  if (msg?.type === "remove-external-css") {
    const pageUrl = getValidatedTopFrameUrl(sender);
    const tabId = sender?.tab?.id;
    if (!pageUrl || !Number.isInteger(tabId) || typeof msg.handle !== "string" || !msg.handle || msg.handle.length > 256) {
      sendResponse({ ok: false, error: "Invalid external CSS removal request." });
      return false;
    }
    const handle = msg.handle;
    (async () => {
      const css = await takeInjectedExternalCss(tabId, handle);
      if (!css) {
        sendResponse({ ok: true });
        return;
      }
      try {
        await chrome.scripting.removeCSS({ target: { tabId, frameIds: [0] }, css, origin: "USER" });
      } catch {
        // Nothing left to remove (tab navigated/closed) — treat as success.
      }
      sendResponse({ ok: true });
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
