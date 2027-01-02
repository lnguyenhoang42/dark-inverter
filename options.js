// options.js — Dark Inverter Options: Library (folders, nested overrides), Settings, Problems, Updates.
(function () {
  "use strict";

  const matcher = globalThis.DarkInverterMatcher;
  const $ = (id) => document.getElementById(id);
  let tokenFieldSeq = 0;

  const versionLabel = $("versionLabel");
  const tabButtons = Array.from(document.querySelectorAll(".view-tab"));
  const viewPanels = {
    library: $("viewLibrary"),
    settings: $("viewSettings"),
    problems: $("viewProblems"),
    updates: $("viewUpdates"),
  };
  const problemsPill = $("problemsPill");
  const updatePill = $("updatePill");

  const railPrimary = $("railPrimary");
  const railFolders = $("railFolders");
  const railOverrides = $("railOverrides");
  const mobileRailSelect = $("mobileRailSelect");
  const shellEl = document.querySelector(".shell");
  const newFolderBtn = $("newFolderBtn");
  const newFolderForm = $("newFolderForm");
  const newFolderName = $("newFolderName");
  const cancelFolderBtn = $("cancelFolderBtn");
  const newFolderError = $("newFolderError");

  const libraryHeadWrap = $("libraryHeadWrap");
  const libraryTitle = $("libraryTitle");
  const librarySub = $("librarySub");
  const folderRenameForm = $("folderRenameForm");
  const folderRenameInput = $("folderRenameInput");
  const cancelFolderRename = $("cancelFolderRename");
  const folderRenameError = $("folderRenameError");
  const folderActions = $("folderActions");
  const newFolderMobileBtn = $("newFolderMobileBtn");
  const renameFolderBtn = $("renameFolderBtn");
  const moveFolderUpBtn = $("moveFolderUpBtn");
  const moveFolderDownBtn = $("moveFolderDownBtn");
  const deleteFolderBtn = $("deleteFolderBtn");
  const siteSearch = $("siteSearch");
  const libraryStatus = $("libraryStatus");
  const addSiteForm = $("addSiteForm");
  const newPattern = $("newPattern");
  const newFolder = $("newFolder");
  const newMode = $("newMode");
  const newTagsSlot = $("newTags");
  const newIncludesSlot = $("newIncludes");
  const newExcludesSlot = $("newExcludes");
  const addError = $("addError");
  const tagFilter = $("tagFilter");
  const siteList = $("siteList");
  const layoutButtons = [$("layoutList"), $("layoutCards")].filter(Boolean);
  const clearAllBtn = $("clearAll");
  const overrideManual = $("overrideManual");
  const addOverrideForm = $("addOverrideForm");
  const ovOrigin = $("ovOrigin");
  const ovSelector = $("ovSelector");
  const ovExcludesSlot = $("ovExcludes");
  const ovAction = $("ovAction");
  const ovError = $("ovError");

  const siteTagOptions = {
    kind: "tag",
    ariaLabel: "Tags",
    inputLabel: "Add tag",
    placeholder: "Add tag (Enter)",
    removeLabel: "Remove tag",
    maxItems: 12,
    maxMessage: "Up to 12 tags per site.",
    invalidMessage: "That tag doesn't look valid.",
    normalizeToken: (raw) => matcher.normalizeTags([raw])[0] || "",
  };
  const siteIncludeOptions = {
    kind: "include",
    ariaLabel: "Include",
    inputLabel: "Add included pattern",
    placeholder: "Also include: docs.example.com",
    removeLabel: "Remove included pattern",
    title: "Press Enter or comma to add another pattern or subdomain for this same site rule",
    maxItems: 20,
    maxMessage: "Up to 20 included patterns per site.",
    invalidMessage: "Use a domain, *.example.com, /path/*, ?query, or #hash.",
    normalizeToken: (raw) => {
      const parsed = matcher.parseSitePattern(raw);
      return parsed.ok ? parsed.normalized : "";
    },
  };
  const siteExcludeOptions = {
    kind: "exclude",
    ariaLabel: "Exclude",
    inputLabel: "Add exclude",
    placeholder: "Add exclude, e.g. admin.example.com",
    removeLabel: "Remove exclude",
    maxItems: 20,
    maxMessage: "Up to 20 exclusions per site.",
    invalidMessage: "Use /path/*, admin.example.com, ?query, or #hash.",
    normalizeToken: (raw) => matcher.normalizeExcludes([raw])[0] || "",
  };
  const overrideExcludeOptions = {
    kind: "exclude",
    ariaLabel: "Override exceptions",
    inputLabel: "Add override exception",
    placeholder: "Add exception: admin.example.com",
    removeLabel: "Remove exception",
    maxItems: 20,
    maxMessage: "Up to 20 exceptions per override.",
    invalidMessage: "Use /path/*, admin.example.com, ?query, or #hash.",
    normalizeToken: (raw) => matcher.normalizeExcludes([raw])[0] || "",
  };
  const newTagsField = createTokenField({ ...siteTagOptions, id: "newTags", className: "input-tags" });
  const newIncludesField = createTokenField({ ...siteIncludeOptions, id: "newIncludes", className: "input-includes" });
  const newExcludesField = createTokenField({ ...siteExcludeOptions, id: "newExcludes", className: "input-excludes" });
  const ovExcludesField = createTokenField({ ...overrideExcludeOptions, id: "ovExcludes", className: "input-excludes" });
  if (newTagsSlot) newTagsSlot.replaceWith(newTagsField.element);
  if (newIncludesSlot) newIncludesSlot.replaceWith(newIncludesField.element);
  if (newExcludesSlot) newExcludesSlot.replaceWith(newExcludesField.element);
  if (ovExcludesSlot) ovExcludesSlot.replaceWith(ovExcludesField.element);

  const contrastButtons = {
    off: $("contrastOff"),
    AA: $("contrastAA"),
    AAA: $("contrastAAA"),
  };
  const contrastSlider = $("contrastSlider");
  const contrastReadout = $("contrastReadout");
  const smartIconsToggle = $("smartIconsToggle");
  const settingsStatus = $("settingsStatus");
  const backupStatus = $("backupStatus");
  const exportBtn = $("exportBtn");
  const importBtn = $("importBtn");
  const importFile = $("importFile");

  const problemsHeading = $("problemsHeading");
  const problemsSub = $("problemsSub");
  const problemsStatus = $("problemsStatus");
  const problemList = $("problemList");
  const problemLogInfo = $("problemLogInfo");
  const problemFilterButtons = Array.from(document.querySelectorAll("[data-problem-filter]"));
  const downloadHealthBtn = $("downloadHealthBtn");
  const copyHealthBtn = $("copyHealthBtn");
  const clearHealthBtn = $("clearHealthBtn");

  const updatesHeading = $("updatesHeading");
  const updatesSub = $("updatesSub");
  const checkUpdatesBtn = $("checkUpdatesBtn");
  const autoUpdateToggle = $("autoUpdateToggle");
  const updateInterval = $("updateInterval");
  const updateStatus = $("updateStatus");
  const updateLogList = $("updateLogList");
  const updateLogEmpty = $("updateLogEmpty");
  const updateAvailable = $("updateAvailable");
  const clearUpdateLogBtn = $("clearUpdateLogBtn");

  const RELEASES_PAGE_URL = "https://github.com/lnguyenhoang42/dark-inverter/releases";
  const HEALTH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const RECENT_MS = 30 * 24 * 60 * 60 * 1000;
  const STORAGE_KEYS = [
    "darkSites", "siteMeta", "folders", "overrides", "overrideStatus",
    "healthLog", "updateCache", "updateLog", "updatePrefs", "updateAvailableVersion",
    "contrastLevel", "smartIcons",
  ];
  const SITE_DRAG_MIME = "application/x-dark-inverter-site";
  const FOLDER_DRAG_MIME = "application/x-dark-inverter-folder";
  const LAYOUT_STORAGE_KEY = "dark-inverter:library-layout";
  const RAIL_STORAGE_KEY = "dark-inverter:library-rail";
  const DEFAULT_RAIL = { type: "all", id: null };
  const SIMPLE_RAIL_TYPES = new Set(["all", "recent", "uncat", "unmatched"]);

  const state = {
    sites: [],
    folders: [],
    overrides: {},
    overrideStatus: {},
    healthLog: [],
    updateCache: null,
    updateLog: [],
    updatePrefs: { auto: false, intervalHours: 24 },
    updateAvailableVersion: "",
    contrastLevel: "AAA",
    smartIcons: true,
    version: "",
    view: "library",
    rail: { type: "all", id: null },
    search: "",
    layout: "list",
    activeTag: null,
    addFolderChoice: null,
    expanded: new Set(),
    editingPattern: null,
    movingPattern: null,
    editingFolderId: null,
    folderRenameMode: false,
    clearAllArmed: false,
    clearHealthArmed: false,
    clearUpdateLogArmed: false,
    deleteFolderArmedId: null,
    problemFilter: "all",
    pendingFocusKey: null,
    updatesBusy: false,
    updatesMessage: null,
  };

  let refreshSeq = 0;
  let selectorEditSeq = 0;
  let problemCache = null;
  let libraryStatusTimer = null;
  let settingsStatusTimer = null;
  let problemsStatusTimer = null;
  let clearAllTimer = null;
  let clearHealthTimer = null;
  let clearUpdateLogTimer = null;
  let deleteFolderTimer = null;
  let storageRefreshTimer = null;
  let updatesMessageTimer = null;
  let draggingSitePattern = null;
  let draggingFolderId = null;
  const statusFlashTimers = new WeakMap();

  // ---- Small helpers -------------------------------------------------------------------------------

  function plural(n, word, pluralWord) {
    return `${n} ${n === 1 ? word : pluralWord || `${word}s`}`;
  }

  function showError(el, msg) {
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function makeTimedStatus(el, setTimer) {
    return function show(msg, isError) {
      if (!el) return;
      setTimer(null);
      if (!msg) {
        el.textContent = "";
        el.hidden = true;
        el.classList.remove("error");
        return;
      }
      el.textContent = msg;
      el.classList.toggle("error", Boolean(isError));
      el.hidden = false;
      if (!isError) {
        setTimer(setTimeout(() => {
          if (el.textContent === msg) {
            el.textContent = "";
            el.hidden = true;
          }
        }, 4500));
      }
    };
  }

  const showLibraryStatus = makeTimedStatus(libraryStatus, (timer) => {
    if (libraryStatusTimer) clearTimeout(libraryStatusTimer);
    libraryStatusTimer = timer;
  });

  const showSettingsStatus = makeTimedStatus(settingsStatus, (timer) => {
    if (settingsStatusTimer) clearTimeout(settingsStatusTimer);
    settingsStatusTimer = timer;
  });

  const showProblemsStatus = makeTimedStatus(problemsStatus, (timer) => {
    if (problemsStatusTimer) clearTimeout(problemsStatusTimer);
    problemsStatusTimer = timer;
  });

  function showBackupStatus(msg, isError) {
    if (!backupStatus) return;
    backupStatus.textContent = msg || "";
    backupStatus.classList.toggle("error", Boolean(isError));
    backupStatus.hidden = !msg;
  }

  function flashButton(btn, text, revertMs, fallbackLabel) {
    if (!btn) return;
    const original = fallbackLabel || btn.dataset.flashLabel || btn.textContent;
    btn.dataset.flashLabel = original;
    btn.textContent = text;
    const prev = statusFlashTimers.get(btn);
    if (prev) clearTimeout(prev);
    const timer = setTimeout(() => {
      if (btn.isConnected) btn.textContent = original;
      statusFlashTimers.delete(btn);
    }, revertMs || 2200);
    statusFlashTimers.set(btn, timer);
  }

  function formatModeLabel(mode) {
    if (mode === "invert") return "Invert";
    if (mode === "light") return "Light";
    return "Dynamic";
  }

  function formatContrastBadge(contrast) {
    if (contrast === null || contrast === undefined) return "";
    if (contrast === "off") return "Clarity Off";
    if (contrast === "AA") return "Clarity AA";
    if (contrast === "AAA") return "Clarity AAA";
    return `Clarity ${Number(contrast).toFixed(1)}:1`;
  }

  function parseExcludes(raw) {
    const items = Array.isArray(raw) ? raw : String(raw || "").split(",");
    return matcher.normalizeExcludes(
      items
        .map((s) => String(s).trim())
        .filter(Boolean)
    );
  }

  /**
   * Shows a saved pattern without its `https://` prefix while keeping the full text in the DOM,
   * so selecting and copying the displayed pattern still yields the stored value.
   */
  function appendPatternDisplay(container, pattern) {
    const raw = String(pattern || "");
    container.dataset.fullPattern = raw;
    const match = /^https:\/\//i.exec(raw);
    if (!match) {
      container.textContent = raw;
      return;
    }
    const scheme = document.createElement("span");
    scheme.className = "pattern-scheme";
    scheme.textContent = raw.slice(0, match[0].length);
    container.append(scheme, document.createTextNode(raw.slice(match[0].length)));
  }

  /**
   * Chip/list input for tags, exclusions, and override exceptions. Enter or comma (or paste)
   * commits typed values; Backspace on an empty entry removes the last chip. Each token is
   * normalized per item so invalid entries can stay in the entry with an inline error.
   */
  function createTokenField(options) {
    const opts = options || {};
    const normalizeToken =
      typeof opts.normalizeToken === "function" ? opts.normalizeToken : (raw) => String(raw).trim();
    const maxItems = Number.isFinite(opts.maxItems) ? opts.maxItems : Infinity;
    const invalidMessage = opts.invalidMessage || "That value doesn't look valid.";
    const maxMessage = opts.maxMessage || "Too many items.";

    const root = document.createElement("div");
    root.className = "token-control" + (opts.className ? ` ${opts.className}` : "");
    if (opts.id) root.id = opts.id;
    root.dataset.tokenKind = opts.kind || "tag";

    const field = document.createElement("div");
    field.className = "token-field";
    const chips = document.createElement("div");
    chips.className = "token-chips";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "token-entry";
    input.placeholder = opts.placeholder || "";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.title = opts.title || "Press Enter or comma to add";
    input.setAttribute("aria-label", opts.inputLabel || opts.ariaLabel || "Add item");
    field.append(chips, input);

    const errorEl = document.createElement("p");
    errorEl.className = "token-error";
    errorEl.id = `token-error-${++tokenFieldSeq}`;
    errorEl.setAttribute("role", "alert");
    errorEl.hidden = true;
    input.setAttribute("aria-describedby", errorEl.id);
    root.append(field, errorEl);
    if (opts.ariaLabel) {
      field.setAttribute("role", "group");
      field.setAttribute("aria-label", opts.ariaLabel);
    }

    let values = [];
    const chipClass =
      opts.kind === "exclude"
        ? "token-chip is-exclude"
        : opts.kind === "include"
          ? "token-chip is-include"
          : "token-chip";

    const showTokenError = (message) => {
      errorEl.textContent = message;
      errorEl.hidden = false;
      field.classList.add("has-error");
      input.setAttribute("aria-invalid", "true");
    };
    const clearTokenError = () => {
      errorEl.textContent = "";
      errorEl.hidden = true;
      field.classList.remove("has-error");
      input.removeAttribute("aria-invalid");
    };
    const renderChips = () => {
      chips.replaceChildren();
      values.forEach((value, index) => {
        const chip = document.createElement("span");
        chip.className = chipClass;
        const text = document.createElement("span");
        text.className = "token-chip-text";
        if (opts.kind === "include") appendPatternDisplay(text, value);
        else text.textContent = value;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "token-chip-remove";
        remove.textContent = "×";
        remove.title = opts.removeLabel || "Remove";
        remove.setAttribute("aria-label", `${opts.removeLabel || "Remove"} ${value}`);
        remove.addEventListener("click", () => {
          values.splice(index, 1);
          renderChips();
          clearTokenError();
          input.focus();
        });
        chip.append(text, remove);
        chips.appendChild(chip);
      });
    };

    const splitParts = (raw) =>
      String(raw || "")
        .split(/[,\n\r\t]+/)
        .map((part) => part.trim())
        .filter(Boolean);

    const ingest = (raw) => {
      const parts = splitParts(raw);
      if (!parts.length) {
        input.value = "";
        clearTokenError();
        return true;
      }
      const leftover = [];
      let errorMessage = "";
      let added = false;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const value = normalizeToken(part);
        if (!value) {
          if (!errorMessage) errorMessage = invalidMessage;
          leftover.push(part);
          continue;
        }
        if (values.some((existing) => existing.toLowerCase() === value.toLowerCase())) continue;
        if (values.length >= maxItems) {
          if (!errorMessage) errorMessage = maxMessage;
          leftover.push(...parts.slice(i));
          break;
        }
        values.push(value);
        added = true;
      }
      if (added) renderChips();
      if (errorMessage) {
        showTokenError(errorMessage);
        input.value = leftover.join(", ");
        return false;
      }
      clearTokenError();
      input.value = "";
      return true;
    };

    const commit = () => ingest(input.value);
    const setValues = (rawList) => {
      const list = Array.isArray(rawList) ? rawList : splitParts(rawList);
      values = [];
      for (const raw of list) {
        const value = normalizeToken(String(raw));
        if (!value) continue;
        if (values.some((existing) => existing.toLowerCase() === value.toLowerCase())) continue;
        if (values.length >= maxItems) break;
        values.push(value);
      }
      renderChips();
      input.value = "";
      clearTokenError();
    };
    const clear = () => {
      values = [];
      input.value = "";
      renderChips();
      clearTokenError();
    };

    field.addEventListener("click", (e) => {
      if (e.target === field) input.focus();
    });
    root.addEventListener("focusout", (e) => {
      if (e.relatedTarget && root.contains(e.relatedTarget)) return;
      if (input.value.trim()) ingest(input.value);
    });
    input.addEventListener("input", () => {
      if (input.value.includes(",") || /[\n\r\t]/.test(input.value)) {
        ingest(input.value);
      } else if (field.classList.contains("has-error")) {
        clearTokenError();
      }
    });
    input.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "Enter") {
        if (input.value.trim()) {
          e.preventDefault();
          e.stopPropagation();
          ingest(input.value);
        }
        return;
      }
      if (e.key === ",") {
        e.preventDefault();
        ingest(input.value);
        return;
      }
      if (e.key === "Backspace" && input.value === "" && values.length) {
        e.preventDefault();
        values.pop();
        renderChips();
        clearTokenError();
        return;
      }
      if (e.key === "Escape" && input.value) {
        e.preventDefault();
        e.stopPropagation();
        input.value = "";
        clearTokenError();
      }
    });
    input.addEventListener("paste", (e) => {
      const text = e.clipboardData && e.clipboardData.getData("text");
      if (!text || !/[\n\r\t,]/.test(text)) return;
      e.preventDefault();
      const pending = input.value.trim();
      ingest(pending ? `${pending},${text}` : text);
    });

    renderChips();
    return {
      element: root,
      getValues: () => values.slice(),
      setValues,
      commit,
      clear,
      focusInput: () => input.focus(),
    };
  }

  function sameExcludesForItem(item, excludes) {
    const actual = item && Array.isArray(item.excludes) ? item.excludes : [];
    return actual.length === excludes.length && actual.every((ex, i) => ex === excludes[i]);
  }

  function formatWhen(at) {
    if (!at || !Number.isFinite(at)) return "";
    const diff = Math.max(0, Date.now() - at);
    const min = Math.floor(diff / 60000);
    if (min < 1) return "just now";
    if (min < 60) return `${min} min ago`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    if (hours < 48) return "yesterday";
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} days ago`;
    return new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function formatLogWhen(at) {
    if (!at || !Number.isFinite(at)) return "";
    const diff = Math.max(0, Date.now() - at);
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "just now";
    if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    if (hours < 48) return "Yesterday";
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} days ago`;
    return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  function formatDate(isoOrMs) {
    if (!isoOrMs) return "";
    const d = new Date(isoOrMs);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function urlKeyToUrl(key) {
    const raw = String(key || "").trim();
    if (!raw) return "";
    if (matcher.isHttpUrl(raw)) return raw;
    const cleaned = raw.replace(/^\*\./, "").split("#")[0];
    const candidate = `https://${cleaned}`;
    return matcher.isHttpUrl(candidate) ? candidate : "";
  }

  function openUrl(url) {
    if (!matcher.isHttpUrl(url)) return;
    try {
      chrome.tabs.create({ url });
    } catch {
      showLibraryStatus("Could not open that site.", true);
    }
  }

  function reportOptionsHealth(record) {
    try {
      if (!chrome.runtime || !chrome.runtime.id) return;
      chrome.runtime.sendMessage(
        { type: "health-log", record: { ...record, area: "options" } },
        () => {
          void chrome.runtime.lastError;
        }
      );
    } catch {
      // Best effort; an extension reload destroys the context.
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  function downloadJson(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function createEmptyMessage(text) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = text;
    return p;
  }

  // ---- Storage load / persist ----------------------------------------------------------------------

  function normalizeUpdatePrefs(raw) {
    const auto = Boolean(raw && raw.auto);
    const intervalHours = raw && Number(raw.intervalHours) === 168 ? 168 : 24;
    return { auto, intervalHours };
  }

  function sanitizeSites(rawRules, rawMeta, folders) {
    const ids = new Set(folders.map((f) => f.id));
    return matcher.combineSiteStorage(rawRules, rawMeta).map((site) => ({
      ...site,
      folderId: site.folderId && ids.has(site.folderId) ? site.folderId : null,
    }));
  }

  function applyStored(stored) {
    const now = Date.now();
    state.folders = matcher.normalizeFolders(stored.folders);
    state.sites = sanitizeSites(stored.darkSites, stored.siteMeta, state.folders);
    state.overrides = matcher.normalizeOverrides(stored.overrides);
    state.overrideStatus = matcher.normalizeOverrideStatus(stored.overrideStatus);
    const healthRaw = Array.isArray(stored.healthLog) ? stored.healthLog : [];
    state.healthLog = [];
    for (const raw of healthRaw) {
      const rec = matcher.normalizeHealthRecord(raw, now);
      if (rec && now - rec.at <= HEALTH_MAX_AGE_MS) state.healthLog.push(rec);
    }
    state.updateCache =
      stored.updateCache && typeof stored.updateCache === "object" && !Array.isArray(stored.updateCache)
        ? stored.updateCache
        : null;
    state.updateLog = Array.isArray(stored.updateLog)
      ? stored.updateLog
          .filter((item) => item && typeof item.text === "string" && Number.isFinite(item.at) && item.at > 0)
          .map((item) => ({ at: Math.floor(item.at), text: item.text.slice(0, 200) }))
      : [];
    state.updatePrefs = normalizeUpdatePrefs(stored.updatePrefs);
    state.updateAvailableVersion = typeof stored.updateAvailableVersion === "string" ? stored.updateAvailableVersion : "";
    state.contrastLevel = matcher.resolveContrastLevel(stored);
    state.smartIcons = stored.smartIcons !== false;
    try {
      state.version = chrome.runtime.getManifest().version;
    } catch {
      state.version = state.version || "";
    }
    if (state.rail.type === "folder" && !state.folders.some((f) => f.id === state.rail.id)) {
      state.rail = { ...DEFAULT_RAIL };
      saveRailPreference();
    }
    if (state.editingFolderId && !state.folders.some((f) => f.id === state.editingFolderId)) {
      state.editingFolderId = null;
      state.folderRenameMode = false;
    }
    if (state.editingPattern && !state.sites.some((s) => s.pattern === state.editingPattern)) {
      state.editingPattern = null;
    }
    if (state.movingPattern && !state.sites.some((s) => s.pattern === state.movingPattern)) {
      state.movingPattern = null;
    }
    if (state.deleteFolderArmedId && !state.folders.some((f) => f.id === state.deleteFolderArmedId)) {
      state.deleteFolderArmedId = null;
    }
    problemCache = null;
  }

  async function readStorage() {
    const stored = await chrome.storage.local.get([...STORAGE_KEYS, "storageVersion"]);
    if (stored && stored.storageVersion !== matcher.STORAGE_VERSION) {
      const rebuilt = matcher.rebuildStorage(stored);
      if (rebuilt) return { ...stored, ...rebuilt };
    }
    return stored;
  }

  async function refreshAll() {
    const seq = ++refreshSeq;
    let stored;
    try {
      stored = await readStorage();
    } catch (err) {
      showLibraryStatus(`Could not read settings: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-storage-read",
        message: "Options could not read saved settings.",
        hint: "Reload this page; if it keeps failing, restart the browser.",
      });
      return;
    }
    if (seq !== refreshSeq) return;
    applyStored(stored);
    renderAll();
  }

  /**
   * Writes combined sites + UI metadata back into schema v3. `splitSiteStorage` drops `changedAt`,
   * which "Recently changed" relies on, so it is persisted here alongside tags and folderId.
   */
  async function persistSitesAndFolders(nextSites, nextFolders) {
    const folders = matcher.normalizeFolders(nextFolders);
    const folderIds = new Set(folders.map((f) => f.id));
    const cleaned = nextSites.map((site) => ({
      ...site,
      folderId: site.folderId && folderIds.has(site.folderId) ? site.folderId : null,
    }));
    const split = matcher.splitSiteStorage(cleaned);
    const byPattern = new Map(cleaned.map((site) => [site.pattern, site]));
    const meta = {};
    for (const pattern of Object.keys(split.siteMeta)) {
      const m = split.siteMeta[pattern];
      const src = byPattern.get(pattern);
      const changedAt = src && Number.isFinite(src.changedAt) && src.changedAt > 0 ? Math.floor(src.changedAt) : null;
      meta[pattern] = { tags: m.tags, folderId: m.folderId, changedAt };
    }
    await chrome.storage.local.set({
      darkSites: split.darkSites,
      siteMeta: meta,
      folders,
      storageVersion: matcher.STORAGE_VERSION,
    });
  }

  async function persistFoldersOnly(nextFolders) {
    const folders = matcher.normalizeFolders(nextFolders);
    await chrome.storage.local.set({ folders, storageVersion: matcher.STORAGE_VERSION });
  }

  // ---- Focus preservation --------------------------------------------------------------------------

  const focusKey = (...parts) => JSON.stringify(parts);

  function findByFocusKey(container, key) {
    return Array.from(container.querySelectorAll("[data-focus-key]")).find((n) => n.dataset.focusKey === key) || null;
  }

  function captureFocus(container) {
    const el = document.activeElement;
    if (!el || el === document.body || !container.contains(el)) return null;
    const row = el.closest("[data-row]");
    return {
      el,
      key: el.dataset.focusKey || el.closest("[data-focus-return]")?.dataset.focusReturn || "",
      kind: el.dataset.focusKind || "",
      rowIndex: row ? Array.from(container.querySelectorAll("[data-row]")).indexOf(row) : -1,
    };
  }

  function restoreFocus(container, saved, fallback) {
    if (!saved) return;
    if (saved.el.isConnected && !saved.el.closest("[hidden]") && document.activeElement === saved.el) return;
    let target = saved.key ? findByFocusKey(container, saved.key) : null;
    if (!target && saved.kind && saved.rowIndex >= 0) {
      const rows = container.querySelectorAll("[data-row]");
      const row = rows[Math.min(saved.rowIndex, rows.length - 1)];
      target = row ? row.querySelector(`[data-focus-kind="${saved.kind}"]`) : null;
    }
    const chosen = target && !target.closest("[hidden]") ? target : fallback;
    chosen?.focus?.();
  }

  function applyPendingFocus() {
    const key = state.pendingFocusKey;
    if (!key) return;
    state.pendingFocusKey = null;
    const target = findByFocusKey(document, key);
    if (target && !target.closest("[hidden]")) target.focus();
  }

  // ---- Override mutations (single writer in background) -------------------------------------------

  const CONTEXT_LOST_ERROR =
    "Dark Inverter was reloaded or updated. Reload this page and try again.";

  function contextWasLost() {
    return !(chrome.runtime && chrome.runtime.id);
  }

  // True when a stored overrides map already reflects the requested mutation. Used only after a
  // transport failure, where the background may have written before its response port closed.
  function overrideChangeLanded(overrides, operation, key, selector, itemOrPatch) {
    const list = Array.isArray(overrides[key]) ? overrides[key] : [];
    if (operation === "remove") {
      return !list.some((item) => item && item.selector === selector);
    }
    if (operation === "add") {
      const target = itemOrPatch && itemOrPatch.selector ? itemOrPatch.selector : selector;
      return list.some((item) => item && item.selector === target);
    }
    if (operation === "update" && itemOrPatch && typeof itemOrPatch === "object") {
      if (Object.prototype.hasOwnProperty.call(itemOrPatch, "selector")) {
        return list.some((item) => item && item.selector === itemOrPatch.selector);
      }
      const stored = list.find((item) => item && item.selector === selector);
      if (!stored) return false;
      if (Object.prototype.hasOwnProperty.call(itemOrPatch, "enabled")) {
        return Boolean(stored.enabled) === Boolean(itemOrPatch.enabled);
      }
      if (Object.prototype.hasOwnProperty.call(itemOrPatch, "action")) {
        return stored.action === itemOrPatch.action;
      }
      if (Object.prototype.hasOwnProperty.call(itemOrPatch, "tag")) {
        return (stored.tag || "") === (itemOrPatch.tag || "");
      }
    }
    if (operation === "scope" && itemOrPatch && typeof itemOrPatch === "object") {
      const nextKey = typeof itemOrPatch.key === "string" ? itemOrPatch.key : key;
      const destination = Array.isArray(overrides[nextKey]) ? overrides[nextKey] : [];
      const stored = destination.find((item) => item && item.selector === selector);
      if (!stored) return false;
      if (nextKey !== key) {
        const remaining = Array.isArray(overrides[key]) ? overrides[key] : [];
        if (remaining.some((item) => item && item.selector === selector)) return false;
      }
      const expected = Array.isArray(itemOrPatch.excludes) ? itemOrPatch.excludes : [];
      const actual = Array.isArray(stored.excludes) ? stored.excludes : [];
      return actual.length === expected.length && actual.every((ex, i) => ex === expected[i]);
    }
    return false;
  }

  // `chrome.runtime.sendMessage` can report "The message port closed before a response was received."
  // when the background service worker is restarted mid-call. Reconcile before reporting an error,
  // and only resend `remove` and the enabled toggle (safe to repeat).
  function mutateOverride(operation, key, selector, itemOrPatch) {
    const canRetry =
      operation === "remove" ||
      (operation === "update" &&
        itemOrPatch &&
        typeof itemOrPatch === "object" &&
        Object.prototype.hasOwnProperty.call(itemOrPatch, "enabled"));

    return new Promise((resolve) => {
      let settled = false;
      let attempts = 0;
      let retryTimer = null;
      let mergeBefore = null;

      const finish = (result) => {
        if (settled) return;
        settled = true;
        if (retryTimer) clearTimeout(retryTimer);
        resolve(result);
      };

      const readOverrides = async () => {
        const { overrides = {} } = await chrome.storage.local.get("overrides");
        return overrides && typeof overrides === "object" ? overrides : {};
      };

      const mergeResult = (overrides) => {
        let total = 0;
        let existing = 0;
        for (const [origin, items] of Object.entries(itemOrPatch || {})) {
          if (!Array.isArray(items)) continue;
          const stored = Array.isArray(overrides[origin]) ? overrides[origin] : [];
          const before = mergeBefore && Array.isArray(mergeBefore[origin]) ? mergeBefore[origin] : [];
          for (const entry of items) {
            if (!entry || typeof entry.selector !== "string") continue;
            total += 1;
            if (!stored.some((item) => item && item.selector === entry.selector)) return null;
            if (before.some((item) => item && item.selector === entry.selector)) existing += 1;
          }
        }
        return { ok: true, verified: true, added: total - existing, existing };
      };

      const reconcile = async (transportError) => {
        if (contextWasLost()) {
          finish({ ok: false, error: CONTEXT_LOST_ERROR });
          return;
        }
        let overrides = null;
        try {
          overrides = await readOverrides();
        } catch {
          // Fall through to the transport error / retry decision.
        }
        if (overrides) {
          if (operation === "merge") {
            const merged = mergeResult(overrides);
            if (merged) {
              finish(merged);
              return;
            }
          } else if (overrideChangeLanded(overrides, operation, key, selector, itemOrPatch)) {
            finish({
              ok: true,
              verified: true,
              ...(operation === "remove" ? { removed: 1 } : {}),
            });
            return;
          }
        }
        if (canRetry && attempts < 2) {
          retryTimer = setTimeout(sendAttempt, 300);
          return;
        }
        finish({ ok: false, error: transportError });
      };

      const sendAttempt = () => {
        attempts += 1;
        try {
          chrome.runtime.sendMessage(
            { type: "override-mutate", operation, key, selector, itemOrPatch },
            (response) => {
              if (settled) return;
              const transportError = chrome.runtime.lastError?.message;
              if (!transportError && response) {
                finish(response);
                return;
              }
              reconcile(transportError || "No response from the background service worker.");
            }
          );
        } catch (err) {
          finish({
            ok: false,
            error: contextWasLost() ? CONTEXT_LOST_ERROR : err?.message || "Override storage is unavailable.",
          });
        }
      };

      const start = async () => {
        if (operation === "merge") {
          try {
            mergeBefore = await readOverrides();
          } catch {
            mergeBefore = null;
          }
          if (settled) return;
        }
        sendAttempt();
      };

      start();
    });
  }

  // ---- Override <-> site association + problem model ----------------------------------------------

  function probeUrlForPattern(pattern) {
    const raw = String(pattern || "").trim();
    if (!raw) return "";
    let candidate;
    if (/^https?:\/\//i.test(raw)) {
      candidate = raw;
    } else {
      const clean = raw.replace(/^\*\./, "");
      candidate = `https://${clean}`;
    }
    try {
      const u = new URL(candidate);
      return u.href;
    } catch {
      return "";
    }
  }

  function stripWwwHref(href) {
    try {
      const u = new URL(href);
      if (u.hostname.startsWith("www.")) {
        u.hostname = u.hostname.slice(4);
        return u.href;
      }
      return u.href;
    } catch {
      return href;
    }
  }

  function patternMatchesUrl(pattern, url) {
    if (!pattern || !url) return false;
    try {
      return matcher.matchesSitePattern(pattern, url);
    } catch {
      return false;
    }
  }

  function keysOverlap(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const ua = probeUrlForPattern(a);
    const ub = probeUrlForPattern(b);
    if (!ua || !ub) return false;
    if (patternMatchesUrl(a, ub) || patternMatchesUrl(b, ua)) return true;
    const wa = stripWwwHref(ua);
    const wb = stripWwwHref(ub);
    return patternMatchesUrl(a, wb) || patternMatchesUrl(b, wa);
  }

  function sitePatterns(site) {
    if (!site) return [];
    if (typeof matcher.sitePatternList === "function") return matcher.sitePatternList(site);
    return typeof site.pattern === "string" ? [site.pattern] : [];
  }

  function siteHasPattern(site, pattern) {
    return sitePatterns(site).includes(pattern);
  }

  function siteMatchesUrls(site, urls) {
    return sitePatterns(site).some((pattern) => urls.some((url) => patternMatchesUrl(pattern, url)));
  }

  function siteUrlSpecificity(site, urls) {
    let best = -1;
    for (const pattern of sitePatterns(site)) {
      if (urls.some((url) => patternMatchesUrl(pattern, url))) {
        best = Math.max(best, pattern.replace(/\*/g, "").length);
      }
    }
    return best;
  }

  function sitePatternSpecificity(site) {
    return sitePatterns(site).reduce((best, pattern) => Math.max(best, pattern.replace(/\*/g, "").length), 0);
  }

  function siteForOrigin(origin) {
    if (!origin) return null;
    const url = probeUrlForPattern(origin);
    if (!url) return null;
    const probeUrls = [url];
    const bare = stripWwwHref(url);
    if (bare !== url) probeUrls.push(bare);
    const candidates = state.sites.filter(
      (site) => siteHasPattern(site, origin) || siteMatchesUrls(site, probeUrls)
    );
    if (!candidates.length) return null;
    const exact = candidates.find((site) => siteHasPattern(site, origin));
    if (exact) return exact;
    return candidates.slice().sort((a, b) => siteUrlSpecificity(b, probeUrls) - siteUrlSpecificity(a, probeUrls))[0];
  }

  function resolveOverrideDisplaySite(key) {
    const url = probeUrlForPattern(key);
    if (!url) return null;
    const probeUrls = [url];
    const bare = stripWwwHref(url);
    if (bare !== url) probeUrls.push(bare);
    const candidates = state.sites.filter((site) => {
      if (siteHasPattern(site, key)) return true;
      if (siteMatchesUrls(site, probeUrls)) return true;
      if (!matcher.isValidOverrideKey(key)) return false;
      for (const pattern of sitePatterns(site)) {
        const siteUrl = probeUrlForPattern(pattern);
        if (siteUrl && patternMatchesUrl(key, siteUrl)) return true;
        if (siteUrl && patternMatchesUrl(key, stripWwwHref(siteUrl))) return true;
      }
      return false;
    });
    if (!candidates.length) return null;
    const exact = candidates.find((site) => siteHasPattern(site, key));
    if (exact) return exact;
    const score = (site) => Math.max(siteUrlSpecificity(site, probeUrls), sitePatternSpecificity(site));
    return candidates.slice().sort((a, b) => score(b) - score(a))[0];
  }

  function overrideKeysForSite(site) {
    const keys = [];
    for (const [key, list] of Object.entries(state.overrides)) {
      if (!Array.isArray(list) || !list.length) continue;
      const owner = resolveOverrideDisplaySite(key);
      if (owner && owner.pattern === site.pattern) keys.push(key);
    }
    keys.sort((a, b) => (a === site.pattern ? -1 : b === site.pattern ? 1 : a.localeCompare(b)));
    return keys;
  }

  function unmatchedOverrideKeys() {
    return Object.keys(state.overrides).filter((key) => {
      const list = state.overrides[key];
      if (!Array.isArray(list) || !list.length) return false;
      return !resolveOverrideDisplaySite(key);
    });
  }

  function overrideStatusFor(key, selector, enabled) {
    if (enabled === false) return { code: "muted", label: "Not checked", title: "This override is turned off." };
    const entry = state.overrideStatus[key];
    if (!entry) {
      // Fall back to a status key that overlaps this override key (origin vs pattern).
      let fallback = null;
      for (const [statusKey, st] of Object.entries(state.overrideStatus)) {
        if (!st) continue;
        if (!st.matched.includes(selector) && !st.missing.includes(selector)) continue;
        if (statusKey !== key && !keysOverlap(statusKey, key)) continue;
        if (!fallback || (st.at || 0) > (fallback.at || 0)) fallback = st;
      }
      if (!fallback) return { code: "muted", label: "Not checked", title: "Open this site in a tab to check whether the selector still matches." };
      if (fallback.missing.includes(selector)) {
        return { code: "warn", label: "! Not found", title: `Last checked ${formatWhen(fallback.at)}.` };
      }
      if (fallback.matched.includes(selector)) {
        return { code: "ok", label: "● Applied", title: `Last checked ${formatWhen(fallback.at)}.` };
      }
    }
    if (entry) {
      if (entry.missing.includes(selector)) {
        return { code: "warn", label: "! Not found", title: `Last checked ${formatWhen(entry.at)}.` };
      }
      if (entry.matched.includes(selector)) {
        return { code: "ok", label: "● Applied", title: `Last checked ${formatWhen(entry.at)}.` };
      }
    }
    return { code: "muted", label: "Not checked", title: "Open this site in a tab to check whether the selector still matches." };
  }

  function matchingOverrideKeysForStatus(statusKey, selector) {
    const keys = [];
    for (const [key, list] of Object.entries(state.overrides)) {
      if (!Array.isArray(list)) continue;
      const present = list.some((item) => item && item.selector === selector && item.enabled !== false);
      if (!present) continue;
      if (key === statusKey || keysOverlap(key, statusKey)) keys.push(key);
    }
    return keys;
  }

  function buildProblems() {
    const problems = [];
    const now = Date.now();
    const healthMissing = new Set();
    for (const rec of state.healthLog) {
      if (!rec || now - rec.at > HEALTH_MAX_AGE_MS) continue;
      if (rec.code === "override-not-found" && rec.selector) {
        healthMissing.add(`${rec.origin || ""}|${rec.selector}`);
      }
      problems.push({
        kind: "health",
        at: rec.at,
        level: rec.level,
        area: rec.area,
        origin: rec.origin,
        path: rec.path,
        selector: rec.selector,
        code: rec.code,
        message: rec.message,
        hint: rec.hint,
      });
    }

    for (const [statusKey, entry] of Object.entries(state.overrideStatus)) {
      if (!entry || !Array.isArray(entry.missing) || !entry.missing.length) continue;
      for (const selector of entry.missing) {
        if (!selector) continue;
        const actualKeys = matchingOverrideKeysForStatus(statusKey, selector);
        if (!actualKeys.length) continue;
        const origin = /^https?:\/\//i.test(statusKey) ? statusKey : actualKeys[0] || statusKey;
        const dedupe = `${origin}|${selector}`;
        if (healthMissing.has(dedupe)) continue;
        const originHost = (() => {
          try { return new URL(origin.startsWith("http") ? origin : `https://${origin}`).hostname.replace(/^www\./, ""); } catch { return origin; }
        })();
        const dupHealth = state.healthLog.some((r) => {
          if (!r || r.code !== "override-not-found" || r.selector !== selector) return false;
          if (r.origin === origin) return true;
          try {
            return new URL(r.origin.startsWith("http") ? r.origin : `https://${r.origin}`).hostname.replace(/^www\./, "") === originHost;
          } catch {
            return false;
          }
        });
        if (dupHealth) continue;
        healthMissing.add(dedupe);
        const display = origin.replace(/^https?:\/\//, "") || statusKey;
        problems.push({
          kind: "override-missing",
          at: entry.at || now,
          level: "warn",
          area: "override",
          origin,
          path: "",
          selector,
          code: "override-not-found",
          message: `An element override on ${display} no longer matches anything.`,
          hint: "The site probably renamed or removed it. Re-pick the element, or remove the override.",
          overrideKeys: actualKeys,
          statusKey,
        });
      }
    }

    const unmatchedKeys = unmatchedOverrideKeys();
    const unmatchedItems = unmatchedKeys.reduce((n, key) => n + (state.overrides[key] || []).length, 0);
    if (unmatchedItems > 0) {
      problems.push({
        kind: "unmatched",
        at: null,
        level: "info",
        area: "override",
        origin: "",
        path: "",
        selector: "",
        code: "unmatched-overrides",
        message: `${plural(unmatchedItems, "element override")} ${unmatchedItems === 1 ? "is" : "are"} not covered by any saved site.`,
        hint: "",
        unmatchedKeys,
        unmatchedItems,
      });
    }

    const weight = (p) => (p.level === "error" ? 3 : p.level === "warn" ? 2 : 1);
    problems.sort((a, b) => {
      const wa = weight(a);
      const wb = weight(b);
      if (wa !== wb) return wb - wa;
      return (b.at || 0) - (a.at || 0);
    });
    const attentionCount = problems.filter((p) => p.level !== "info").length;
    const infoCount = problems.length - attentionCount;
    return { problems, attentionCount, infoCount, unmatchedKeys, unmatchedItems };
  }

  function getProblemData() {
    if (!problemCache) problemCache = buildProblems();
    return problemCache;
  }

  function problemSite(problem) {
    if (problem.kind === "unmatched") return null;
    if (problem.origin) return siteForOrigin(problem.origin);
    if (problem.kind === "override-missing" && problem.overrideKeys && problem.overrideKeys.length) {
      return resolveOverrideDisplaySite(problem.overrideKeys[0]);
    }
    return null;
  }

  function attentionProblemsForSite(site) {
    const { problems } = getProblemData();
    return problems.filter((p) => p.level !== "info" && problemSite(p)?.pattern === site.pattern);
  }

  function attentionProblemsForFolder(folderId) {
    const { problems } = getProblemData();
    const seen = new Set();
    let n = 0;
    for (const p of problems) {
      if (p.level === "info") continue;
      const site = problemSite(p);
      if (!site || site.folderId !== folderId) continue;
      if (seen.has(p)) continue;
      seen.add(p);
      n++;
    }
    return n;
  }

  // ---- Rail + library header -----------------------------------------------------------------------

  function railKeyFor(rail) {
    if (rail.type === "folder") return `folder:${rail.id}`;
    if (rail.type === "uncat") return "uncat";
    if (rail.type === "recent") return "recent";
    if (rail.type === "unmatched") return "unmatched";
    return "all";
  }

  function readRailPreference() {
    try {
      const raw = localStorage.getItem(RAIL_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      if (parsed.type === "folder") {
        const id = matcher.normalizeFolderId(parsed.id);
        return id ? { type: "folder", id } : null;
      }
      if (SIMPLE_RAIL_TYPES.has(parsed.type)) return { type: parsed.type, id: null };
    } catch {
      // A blocked or malformed preference falls back to the default view.
    }
    return null;
  }

  function saveRailPreference() {
    try {
      const value = state.rail.type === "folder" ? { type: "folder", id: state.rail.id } : { type: state.rail.type };
      localStorage.setItem(RAIL_STORAGE_KEY, JSON.stringify(value));
    } catch {
      // A blocked storage API only loses the preference, not the current view.
    }
  }

  function selectRail(nextRail) {
    state.rail = nextRail;
    saveRailPreference();
    state.activeTag = null;
    state.editingPattern = null;
    state.movingPattern = null;
    state.folderRenameMode = false;
    state.editingFolderId = null;
    state.addFolderChoice = null;
    resetDeleteFolderArm();
    resetClearAllArm();
    showLibraryStatus("");
    renderAll();
  }

  function clearDropHighlights() {
    for (const el of document.querySelectorAll(".drop-target, .drop-before, .drop-after")) {
      el.classList.remove("drop-target", "drop-before", "drop-after");
    }
  }

  function configureFolderDropTarget(btn, folderId) {
    const targetFolderId = folderId || null;
    btn.dataset.dropFolderId = targetFolderId || "";
    btn.addEventListener("dragover", (e) => {
      const site = draggingSitePattern
        ? state.sites.find((s) => s.pattern === draggingSitePattern)
        : null;
      const carriesSite =
        e.dataTransfer && Array.from(e.dataTransfer.types || []).includes(SITE_DRAG_MIME);
      if (!site || !carriesSite) return;
      e.preventDefault();
      if ((site.folderId || null) === targetFolderId) {
        e.dataTransfer.dropEffect = "none";
        btn.classList.remove("drop-target");
        return;
      }
      e.dataTransfer.dropEffect = "move";
      btn.classList.add("drop-target");
    });
    btn.addEventListener("dragleave", (e) => {
      if (!e.relatedTarget || !btn.contains(e.relatedTarget)) btn.classList.remove("drop-target");
    });
    btn.addEventListener("drop", (e) => {
      btn.classList.remove("drop-target");
      if (!draggingSitePattern) return;
      e.preventDefault();
      const pattern =
        (e.dataTransfer && e.dataTransfer.getData(SITE_DRAG_MIME)) || draggingSitePattern;
      draggingSitePattern = null;
      clearDropHighlights();
      moveSiteFromDrop(pattern, targetFolderId);
    });
  }

  function configureFolderDragSource(btn, folderId) {
    btn.draggable = true;
    btn.addEventListener("dragstart", (e) => {
      resetClearAllArm();
      resetDeleteFolderArm();
      draggingFolderId = folderId;
      btn.classList.add("dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData(FOLDER_DRAG_MIME, folderId);
        e.dataTransfer.setData("text/plain", folderId);
      }
    });
    btn.addEventListener("dragend", () => {
      btn.classList.remove("dragging");
      if (draggingFolderId === folderId) draggingFolderId = null;
      clearDropHighlights();
    });
  }

  function configureFolderReorderTarget(btn, folderId) {
    const dropPosition = (e) => {
      const rect = btn.getBoundingClientRect();
      return e.clientY < rect.top + rect.height / 2 ? "before" : "after";
    };
    btn.addEventListener("dragover", (e) => {
      const carriesFolder =
        e.dataTransfer && Array.from(e.dataTransfer.types || []).includes(FOLDER_DRAG_MIME);
      if (!draggingFolderId || !carriesFolder) return;
      e.preventDefault();
      if (draggingFolderId === folderId) {
        e.dataTransfer.dropEffect = "none";
        btn.classList.remove("drop-before", "drop-after");
        return;
      }
      e.dataTransfer.dropEffect = "move";
      const position = dropPosition(e);
      btn.classList.toggle("drop-before", position === "before");
      btn.classList.toggle("drop-after", position === "after");
    });
    btn.addEventListener("dragleave", (e) => {
      if (!e.relatedTarget || !btn.contains(e.relatedTarget)) {
        btn.classList.remove("drop-before", "drop-after");
      }
    });
    btn.addEventListener("drop", (e) => {
      const position = dropPosition(e);
      btn.classList.remove("drop-before", "drop-after");
      const carriesFolder =
        e.dataTransfer && Array.from(e.dataTransfer.types || []).includes(FOLDER_DRAG_MIME);
      if (!draggingFolderId || !carriesFolder) return;
      e.preventDefault();
      const sourceId = draggingFolderId;
      draggingFolderId = null;
      clearDropHighlights();
      if (sourceId !== folderId) reorderFolderByDrop(sourceId, folderId, position);
    });
  }

  function makeRailButton({ label, count, dotClass, flagText, active, focusKeyValue, title, onClick, extraDotClass, dropFolderId, folderDragId }) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rail-item";
    if (active) btn.setAttribute("aria-current", "true");
    if (folderDragId) {
      const grip = document.createElement("span");
      grip.className = "drag-handle rail-drag-handle";
      grip.setAttribute("aria-hidden", "true");
      grip.textContent = "⋮⋮";
      btn.appendChild(grip);
    }
    if (dotClass) {
      const dot = document.createElement("span");
      dot.className = `dot ${dotClass}${extraDotClass ? ` ${extraDotClass}` : ""}`;
      dot.setAttribute("aria-hidden", "true");
      btn.appendChild(dot);
    }
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = label;
    btn.appendChild(name);
    if (flagText) {
      const flag = document.createElement("span");
      flag.className = "flag";
      flag.textContent = flagText;
      btn.appendChild(flag);
    }
    if (count !== null && count !== undefined) {
      const cnt = document.createElement("span");
      cnt.className = "count";
      cnt.textContent = String(count);
      btn.appendChild(cnt);
    }
    btn.dataset.focusKey = focusKeyValue;
    btn.dataset.focusKind = "rail";
    if (title) btn.title = title;
    btn.addEventListener("click", onClick);
    if (dropFolderId !== undefined) configureFolderDropTarget(btn, dropFolderId);
    if (folderDragId) {
      configureFolderDragSource(btn, folderDragId);
      configureFolderReorderTarget(btn, folderDragId);
    }
    return btn;
  }

  function renderRail() {
    const railEl = railPrimary.closest(".rail");
    const focus = railEl ? captureFocus(railEl) : null;
    const now = Date.now();
    const recentCount = state.sites.filter((s) => s.changedAt && now - s.changedAt <= RECENT_MS).length;
    const currentKey = railKeyFor(state.rail);

    railPrimary.replaceChildren();
    railPrimary.appendChild(
      makeRailButton({
        label: "All sites",
        count: state.sites.length,
        active: state.rail.type === "all",
        focusKeyValue: focusKey("rail", "all"),
        onClick: () => selectRail({ type: "all", id: null }),
      })
    );
    railPrimary.appendChild(
      makeRailButton({
        label: "Recently changed",
        count: recentCount,
        active: state.rail.type === "recent",
        focusKeyValue: focusKey("rail", "recent"),
        title: "Sites edited in the last 30 days",
        onClick: () => selectRail({ type: "recent", id: null }),
      })
    );

    railFolders.replaceChildren();
    for (const folder of state.folders) {
      const count = state.sites.filter((s) => s.folderId === folder.id).length;
      const attention = attentionProblemsForFolder(folder.id);
      const dotClass = count === 0 ? "idle" : attention > 0 ? "warn" : "ok";
      railFolders.appendChild(
        makeRailButton({
          label: folder.name,
          count,
          dotClass,
          extraDotClass: dotClass === "warn" ? "dot-lg" : "",
          flagText: attention > 0 ? `! ${plural(attention, "problem")}` : "",
          active: state.rail.type === "folder" && state.rail.id === folder.id,
          focusKeyValue: focusKey("rail", "folder", folder.id),
          title: `${attention > 0 ? `${attention} need attention · ` : ""}${folder.name} — drag to reorder`,
          onClick: () => selectRail({ type: "folder", id: folder.id }),
          dropFolderId: folder.id,
          folderDragId: folder.id,
        })
      );
    }
    const uncatSites = state.sites.filter((s) => !s.folderId);
    const uncatAttention = uncatSites.reduce((n, s) => n + attentionProblemsForSite(s).length, 0);
    railFolders.appendChild(
      makeRailButton({
        label: "Uncategorised",
        count: uncatSites.length,
        dotClass: uncatSites.length === 0 ? "idle" : uncatAttention > 0 ? "warn" : "ok",
        flagText: uncatAttention > 0 ? `! ${plural(uncatAttention, "problem")}` : "",
        active: state.rail.type === "uncat",
        focusKeyValue: focusKey("rail", "uncat"),
        onClick: () => selectRail({ type: "uncat", id: null }),
        dropFolderId: null,
      })
    );

    railOverrides.replaceChildren();
    const unmatchedItems = getProblemData().unmatchedItems;
    railOverrides.appendChild(
      makeRailButton({
        label: "Unmatched overrides",
        count: unmatchedItems,
        dotClass: unmatchedItems > 0 ? "warn" : "ok",
        extraDotClass: unmatchedItems > 0 ? "dot-lg" : "",
        active: state.rail.type === "unmatched",
        focusKeyValue: focusKey("rail", "unmatched"),
        title: "Overrides saved for a page or pattern with no matching saved site",
        onClick: () => selectRail({ type: "unmatched", id: null }),
      })
    );

    renderMobileRail(currentKey);
    if (railEl && focus) restoreFocus(railEl, focus, libraryTitle);
  }

  function renderMobileRail(currentKey) {
    const wasFocused = document.activeElement === mobileRailSelect;
    mobileRailSelect.replaceChildren();
    const addOption = (parent, value, label) => {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      parent.appendChild(opt);
    };
    const now = Date.now();
    const recentCount = state.sites.filter((s) => s.changedAt && now - s.changedAt <= RECENT_MS).length;
    addOption(mobileRailSelect, "all", `All sites (${state.sites.length})`);
    addOption(mobileRailSelect, "recent", `Recently changed (${recentCount})`);
    const group = document.createElement("optgroup");
    group.label = "Folders";
    for (const folder of state.folders) {
      const count = state.sites.filter((s) => s.folderId === folder.id).length;
      addOption(group, `folder:${folder.id}`, `${folder.name} (${count})`);
    }
    const uncatCount = state.sites.filter((s) => !s.folderId).length;
    addOption(group, "uncat", `Uncategorised (${uncatCount})`);
    mobileRailSelect.appendChild(group);
    const unmatchedItems = getProblemData().unmatchedItems;
    addOption(mobileRailSelect, "unmatched", `Unmatched overrides (${unmatchedItems})`);
    if (Array.from(mobileRailSelect.options).some((o) => o.value === currentKey)) {
      mobileRailSelect.value = currentKey;
    }
    if (wasFocused) mobileRailSelect.focus();
  }

  function renderLibraryHeader() {
    const rail = state.rail;
    let title = "All sites";
    let sub = "";
    const attentionTotal = getProblemData().attentionCount;
    if (rail.type === "all") {
      title = "All sites";
      sub = `${plural(state.sites.length, "saved site")}${attentionTotal > 0 ? ` · ${attentionTotal} need attention` : ""}`;
    } else if (rail.type === "recent") {
      const now = Date.now();
      const count = state.sites.filter((s) => s.changedAt && now - s.changedAt <= RECENT_MS).length;
      title = "Recently changed";
      sub = `${plural(count, "site")} changed in the last 30 days · newest first`;
    } else if (rail.type === "folder") {
      const folder = state.folders.find((f) => f.id === rail.id);
      const folderSites = state.sites.filter((s) => s.folderId === rail.id);
      const attention = attentionProblemsForFolder(rail.id);
      title = folder ? folder.name : "Folder";
      sub = `${plural(folderSites.length, "site")}${attention > 0 ? ` · ${attention} need${attention === 1 ? "s" : ""} attention` : ""}`;
    } else if (rail.type === "uncat") {
      const uncatSites = state.sites.filter((s) => !s.folderId);
      const attention = uncatSites.reduce((n, s) => n + attentionProblemsForSite(s).length, 0);
      title = "Uncategorised";
      sub = `${plural(uncatSites.length, "site")} with no folder${attention > 0 ? ` · ${attention} need attention` : ""}`;
    } else if (rail.type === "unmatched") {
      const { unmatchedItems, unmatchedKeys } = getProblemData();
      title = "Unmatched overrides";
      sub = `${plural(unmatchedItems, "element override")} across ${plural(unmatchedKeys.length, "key")} · not covered by any saved site`;
    }

    libraryTitle.textContent = title;
    librarySub.textContent = sub;

    const isFolder = rail.type === "folder";
    const folder = isFolder ? state.folders.find((f) => f.id === rail.id) : null;
    const isRenaming = state.folderRenameMode && Boolean(folder);
    if (state.folderRenameMode && !folder) {
      state.folderRenameMode = false;
      state.editingFolderId = null;
    }
    libraryHeadWrap.hidden = isRenaming;
    folderRenameForm.hidden = !isRenaming;
    folderActions.hidden = !isFolder || !folder || isRenaming;
    if (isRenaming) {
      if (folderRenameInput.dataset.folderId !== folder.id) {
        folderRenameInput.dataset.folderId = folder.id;
        folderRenameInput.value = folder.name;
        showError(folderRenameError, "");
      }
    } else {
      folderRenameForm.dataset.folderId = "";
      if (folder) {
        const idx = state.folders.findIndex((f) => f.id === folder.id);
        moveFolderUpBtn.disabled = idx <= 0;
        moveFolderDownBtn.disabled = idx < 0 || idx >= state.folders.length - 1;
        deleteFolderBtn.disabled = false;
        deleteFolderBtn.textContent = state.deleteFolderArmedId === folder.id ? "Confirm delete folder" : "Delete folder";
        renameFolderBtn.dataset.focusKey = focusKey("folder", folder.id, "rename");
        moveFolderUpBtn.dataset.focusKey = focusKey("folder", folder.id, "up");
        moveFolderDownBtn.dataset.focusKey = focusKey("folder", folder.id, "down");
        deleteFolderBtn.dataset.focusKey = focusKey("folder", folder.id, "delete");
      } else {
        for (const btn of [renameFolderBtn, moveFolderUpBtn, moveFolderDownBtn, deleteFolderBtn]) delete btn.dataset.focusKey;
      }
    }

    const showAddForm = rail.type !== "unmatched";
    addSiteForm.hidden = !showAddForm;
    overrideManual.hidden = false;
    clearAllBtn.hidden = rail.type !== "all" || state.sites.length === 0;
    if (clearAllBtn.hidden) resetClearAllArm();

    // Folder select in add form (edit/move forms rebuild their own).
    const prevFolderValue = newFolder.value;
    newFolder.replaceChildren();
    const optUncat = document.createElement("option");
    optUncat.value = "";
    optUncat.textContent = "Uncategorised";
    newFolder.appendChild(optUncat);
    for (const f of state.folders) {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = f.name;
      newFolder.appendChild(opt);
    }
    let desired;
    if (state.addFolderChoice !== null) desired = state.addFolderChoice;
    else if (rail.type === "folder") desired = rail.id;
    else desired = "";
    if (desired && !state.folders.some((f) => f.id === desired)) desired = "";
    if (desired === "" && state.addFolderChoice === null && rail.type === "folder" && state.folders.some((f) => f.id === rail.id)) {
      desired = rail.id;
    }
    // Keep what the user picked in the select across unrelated renders.
    if (state.addFolderChoice === null && prevFolderValue && state.folders.some((f) => f.id === prevFolderValue) && rail.type !== "folder" && rail.type !== "uncat") {
      desired = prevFolderValue;
    }
    newFolder.value = desired || "";
  }

  function resetClearAllArm() {
    if (clearAllTimer) {
      clearTimeout(clearAllTimer);
      clearAllTimer = null;
    }
    if (!state.clearAllArmed) return;
    state.clearAllArmed = false;
    clearAllBtn.textContent = "Clear all sites";
  }

  // ---- Library list rendering ----------------------------------------------------------------------

  async function loadSitesAndFoldersFresh() {
    const stored = await chrome.storage.local.get(["darkSites", "siteMeta", "folders", "storageVersion"]);
    const source =
      stored.storageVersion === matcher.STORAGE_VERSION ? stored : matcher.rebuildStorage(stored) || stored;
    const folders = matcher.normalizeFolders(source.folders);
    return { sites: sanitizeSites(source.darkSites, source.siteMeta, folders), folders };
  }

  function siteOpenUrl(pattern) {
    const raw = String(pattern || "").trim();
    if (!raw) return "";
    const cleaned = raw.replace(/^https?:\/\//i, "").replace(/^\*\./, "").replace(/\*/g, "");
    if (!cleaned) return "";
    try {
      return new URL(`https://${cleaned}`).href;
    } catch {
      return "";
    }
  }

  function baseSitesForRail() {
    let list = state.sites.slice();
    if (state.rail.type === "recent") {
      const now = Date.now();
      list = list
        .filter((site) => site.changedAt && now - site.changedAt <= RECENT_MS)
        .sort((a, b) => (b.changedAt || 0) - (a.changedAt || 0));
    } else if (state.rail.type === "folder") {
      list = list.filter((site) => site.folderId === state.rail.id);
    } else if (state.rail.type === "uncat") {
      list = list.filter((site) => !site.folderId);
    }
    const q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter((site) => {
        if (sitePatterns(site).some((pattern) => pattern.toLowerCase().includes(q))) return true;
        if (site.tags.some((tag) => tag.toLowerCase().includes(q))) return true;
        const folder = state.folders.find((f) => f.id === site.folderId);
        if (folder && folder.name.toLowerCase().includes(q)) return true;
        const keys = overrideKeysForSite(site);
        if (keys.some((key) => key.toLowerCase().includes(q))) return true;
        return keys.some((key) => (state.overrides[key] || []).some((o) => o.selector.toLowerCase().includes(q)));
      });
    }
    return list;
  }

  function collectAllTags(sites) {
    const map = new Map();
    for (const site of sites) {
      for (const tag of site.tags) {
        const key = tag.toLowerCase();
        if (!map.has(key)) map.set(key, tag);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }

  function renderTagFilter(baseSites) {
    const tags = collectAllTags(baseSites);
    tagFilter.replaceChildren();
    if (state.rail.type === "unmatched" || !tags.length) {
      state.activeTag = null;
      tagFilter.hidden = true;
      return;
    }
    if (state.activeTag && !tags.some((t) => t.toLowerCase() === state.activeTag)) {
      state.activeTag = null;
    }
    tagFilter.hidden = false;
    const lead = document.createElement("span");
    lead.className = "lead";
    lead.textContent = "Tags";
    tagFilter.appendChild(lead);
    const makeChip = (label, key) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-chip";
      btn.textContent = label;
      btn.setAttribute("aria-pressed", state.activeTag === key ? "true" : "false");
      btn.dataset.focusKey = focusKey("tag", key === null ? "all" : key);
      btn.dataset.focusKind = "tag";
      btn.addEventListener("click", () => {
        state.activeTag = key;
        renderLibrarySection();
      });
      return btn;
    };
    tagFilter.appendChild(makeChip("All", null));
    for (const tag of tags) tagFilter.appendChild(makeChip(tag, tag.toLowerCase()));
  }

  function buildEditForm(site) {
    const form = document.createElement("form");
    form.className = "site-edit-form";
    form.noValidate = true;
    form.dataset.focusReturn = focusKey("site", site.pattern, "edit");

    const row = document.createElement("div");
    row.className = "form-row";

    const patternWrap = document.createElement("input");
    patternWrap.type = "text";
    patternWrap.className = "input-pattern";
    patternWrap.value = site.pattern;
    patternWrap.placeholder = "Domain or URL pattern (e.g. *.example.com/tag/*)";
    patternWrap.setAttribute("aria-label", "Edit domain or URL pattern");
    patternWrap.dataset.focusKey = form.dataset.focusReturn;
    row.appendChild(patternWrap);

    const tagsField = createTokenField({ ...siteTagOptions, className: "input-tags" });
    tagsField.setValues(site.tags);
    row.appendChild(tagsField.element);

    const folderSelect = document.createElement("select");
    folderSelect.className = "input-folder";
    folderSelect.setAttribute("aria-label", "Edit folder");
    const optUncat = document.createElement("option");
    optUncat.value = "";
    optUncat.textContent = "Uncategorised";
    folderSelect.appendChild(optUncat);
    for (const folder of state.folders) {
      const opt = document.createElement("option");
      opt.value = folder.id;
      opt.textContent = folder.name;
      folderSelect.appendChild(opt);
    }
    folderSelect.value = site.folderId && state.folders.some((f) => f.id === site.folderId) ? site.folderId : "";
    row.appendChild(folderSelect);

    const modeSelect = document.createElement("select");
    modeSelect.className = "input-mode";
    modeSelect.setAttribute("aria-label", "Edit theme mode");
    for (const [val, label] of [
      ["dynamic", "Dynamic"],
      ["invert", "Invert"],
      ["light", "Light"],
    ]) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = label;
      modeSelect.appendChild(opt);
    }
    modeSelect.value = matcher.normalizeMode(site.mode);
    row.appendChild(modeSelect);
    form.appendChild(row);

    const includesField = createTokenField({
      ...siteIncludeOptions,
      className: "input-includes",
      ariaLabel: "Included patterns",
    });
    includesField.setValues(site.includes || []);
    form.appendChild(includesField.element);

    const excludesField = createTokenField({
      ...siteExcludeOptions,
      className: "input-excludes",
      ariaLabel: "Exclude paths",
    });
    excludesField.setValues(site.excludes || []);
    form.appendChild(excludesField.element);

    const clarityControl = document.createElement("div");
    clarityControl.className = "clarity-control";
    const clarityHead = document.createElement("div");
    clarityHead.className = "contrast-head";
    const clarityTitle = document.createElement("span");
    clarityTitle.className = "clarity-title";
    clarityTitle.textContent = "Clarity for this site";
    const clarityReadout = document.createElement("span");
    clarityReadout.className = "contrast-readout";
    clarityHead.append(clarityTitle, clarityReadout);
    clarityControl.appendChild(clarityHead);

    const claritySeg = document.createElement("div");
    claritySeg.className = "seg contrast-seg clarity-seg";
    claritySeg.setAttribute("role", "group");
    claritySeg.setAttribute("aria-label", "Per-site clarity preset");
    const clarityButtons = {};
    for (const [key, label, title] of [
      ["global", "Global", "Use the global Contrast guard setting from Settings"],
      ["off", "Off", "Do not adjust text contrast"],
      ["AA", "AA", "WCAG AA: 4.5:1 text, 3:1 large text"],
      ["AAA", "AAA", "WCAG AAA: 7:1 text, 4.5:1 large text"],
    ]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.clarity = key;
      btn.textContent = label;
      btn.title = title;
      btn.setAttribute("aria-pressed", "false");
      clarityButtons[key] = btn;
      claritySeg.appendChild(btn);
    }
    clarityControl.appendChild(claritySeg);

    const claritySliderRow = document.createElement("div");
    claritySliderRow.className = "contrast-slider-row";
    const clarityMin = document.createElement("span");
    clarityMin.className = "contrast-tick";
    clarityMin.setAttribute("aria-hidden", "true");
    clarityMin.textContent = "3";
    const claritySliderWrap = document.createElement("div");
    claritySliderWrap.className = "contrast-slider-wrap";
    const claritySlider = document.createElement("input");
    claritySlider.type = "range";
    claritySlider.className = "contrast-slider";
    claritySlider.min = "3";
    claritySlider.max = "18";
    claritySlider.step = "0.5";
    claritySlider.setAttribute("aria-label", "Per-site clarity target contrast ratio");
    const clarityMarks = document.createElement("div");
    clarityMarks.className = "contrast-marks";
    clarityMarks.setAttribute("aria-hidden", "true");
    for (const [markClass, label] of [["contrast-mark-aa", "AA"], ["contrast-mark-aaa", "AAA"]]) {
      const mark = document.createElement("span");
      mark.className = `contrast-mark-label ${markClass}`;
      mark.textContent = label;
      clarityMarks.appendChild(mark);
    }
    claritySliderWrap.append(claritySlider, clarityMarks);
    const clarityMax = document.createElement("span");
    clarityMax.className = "contrast-tick";
    clarityMax.setAttribute("aria-hidden", "true");
    clarityMax.textContent = "Max";
    claritySliderRow.append(clarityMin, claritySliderWrap, clarityMax);
    clarityControl.appendChild(claritySliderRow);
    form.appendChild(clarityControl);

    const initialContrast = matcher.normalizeSiteContrast(site.contrast);
    let clarityMode =
      initialContrast === null
        ? "global"
        : initialContrast === "off" || initialContrast === "AA" || initialContrast === "AAA"
          ? initialContrast
          : "custom";
    claritySlider.value = String(
      initialContrast === null
        ? Math.max(3, Math.min(18, matcher.contrastLevelToRatio(state.contrastLevel) || 7))
        : matcher.contrastLevelToRatio(initialContrast) || 7
    );
    const clarityLevelNow = () => {
      if (clarityMode === "global") return matcher.resolveContrastLevel({ contrastLevel: state.contrastLevel }, null);
      if (clarityMode === "custom") return matcher.normalizeSiteContrast(Number(claritySlider.value));
      return clarityMode;
    };
    const syncClarityUi = () => {
      if (clarityMode !== "custom") {
        const ratio = matcher.contrastLevelToRatio(clarityLevelNow());
        if (ratio > 0) claritySlider.value = String(Math.min(18, Math.max(3, ratio)));
      }
      const level = clarityLevelNow();
      const ratio = matcher.contrastLevelToRatio(level);
      const activeKey =
        clarityMode === "global"
          ? "global"
          : level === "off" || ratio === 0
            ? "off"
            : ratio === 4.5
              ? "AA"
              : ratio === 7
                ? "AAA"
                : null;
      for (const [key, btn] of Object.entries(clarityButtons)) {
        btn.setAttribute("aria-pressed", key === activeKey ? "true" : "false");
      }
      const readout = contrastReadoutText(level);
      clarityReadout.textContent = readout;
      clarityReadout.title =
        clarityMode === "global" ? "Using the global Contrast guard setting from Settings" : "";
      const sliderVal = Number(claritySlider.value);
      const frac = (sliderVal - 3) / 15;
      claritySlider.style.setProperty(
        "--slider-fill",
        `calc(${(frac * 100).toFixed(4)}% + ${(8 * (1 - 2 * frac)).toFixed(4)}px)`
      );
      claritySlider.setAttribute("aria-valuetext", readout);
    };
    for (const [key, btn] of Object.entries(clarityButtons)) {
      btn.addEventListener("click", () => {
        clarityMode = key;
        syncClarityUi();
      });
    }
    claritySlider.addEventListener("input", () => {
      clarityMode = "custom";
      syncClarityUi();
    });
    syncClarityUi();

    const detectRow = document.createElement("label");
    detectRow.className = "detect-row";
    const detectInput = document.createElement("input");
    detectInput.type = "checkbox";
    detectInput.checked = site.detect !== false;
    const detectText = document.createElement("span");
    detectText.textContent = "Leave the page unchanged if it already has this theme";
    detectRow.appendChild(detectInput);
    detectRow.appendChild(detectText);
    form.appendChild(detectRow);

    const errorEl = document.createElement("p");
    errorEl.className = "error-msg";
    errorEl.setAttribute("role", "alert");
    errorEl.hidden = true;
    form.appendChild(errorEl);

    const controls = document.createElement("div");
    controls.className = "edit-controls";
    const subBtn = document.createElement("button");
    subBtn.type = "button";
    subBtn.className = "btn-secondary";
    subBtn.textContent = "*. Subdomains";
    subBtn.title = "Toggle subdomain wildcard (*.example.com)";
    subBtn.addEventListener("click", () => {
      patternWrap.value = matcher.toggleSubdomainWildcard(patternWrap.value);
      showError(errorEl, "");
      patternWrap.focus();
    });
    const buttons = document.createElement("div");
    buttons.className = "edit-buttons";
    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.className = "btn-primary";
    saveBtn.textContent = "Save";
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-secondary";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      state.editingPattern = null;
      state.pendingFocusKey = focusKey("site", site.pattern, "edit");
      renderAll();
    });
    buttons.appendChild(saveBtn);
    buttons.appendChild(cancelBtn);
    controls.appendChild(subBtn);
    controls.appendChild(buttons);
    form.appendChild(controls);

    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        state.editingPattern = null;
        state.pendingFocusKey = focusKey("site", site.pattern, "edit");
        renderAll();
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const parsed = matcher.parseSitePattern(patternWrap.value);
      if (!parsed.ok) {
        showError(errorEl, parsed.error);
        patternWrap.focus();
        return;
      }
      if (!tagsField.commit()) {
        tagsField.focusInput();
        return;
      }
      if (!includesField.commit()) {
        includesField.focusInput();
        return;
      }
      if (includesField.getValues().some((value) => value.toLowerCase() === parsed.normalized.toLowerCase())) {
        showError(errorEl, "That pattern is already this site's main pattern.");
        includesField.focusInput();
        return;
      }
      if (!excludesField.commit()) {
        excludesField.focusInput();
        return;
      }
      const nextTags = matcher.normalizeTags(tagsField.getValues());
      const nextMode = matcher.normalizeMode(modeSelect.value);
      const nextIncludes = matcher.normalizeIncludes(includesField.getValues(), parsed.normalized);
      const nextExcludes = parseExcludes(excludesField.getValues());
      const nextContrast =
        clarityMode === "global"
          ? null
          : clarityMode === "custom"
            ? matcher.normalizeSiteContrast(Number(claritySlider.value))
            : clarityMode;
      try {
        const fresh = await loadSitesAndFoldersFresh();
        const conflict = fresh.sites.some((s) => s.pattern === parsed.normalized && s.pattern !== site.pattern);
        if (conflict) {
          showError(errorEl, "That URL pattern is already saved.");
          patternWrap.focus();
          return;
        }
        const folderId =
          folderSelect.value && fresh.folders.some((f) => f.id === folderSelect.value) ? folderSelect.value : null;
        const nextEntry = {
          pattern: parsed.normalized,
          folderId,
          tags: nextTags,
          mode: nextMode,
          detect: detectInput.checked,
          contrast: nextContrast,
          excludes: nextExcludes,
          includes: nextIncludes,
          changedAt: Date.now(),
        };
        const idx = fresh.sites.findIndex((s) => s.pattern === site.pattern);
        const nextSites =
          idx >= 0 ? fresh.sites.map((s, i) => (i === idx ? nextEntry : s)) : [...fresh.sites, nextEntry];
        if (state.activeTag && !nextTags.some((t) => t.toLowerCase() === state.activeTag)) state.activeTag = null;
        if (state.editingPattern === site.pattern) state.editingPattern = null;
        if (state.movingPattern === site.pattern) state.movingPattern = null;
        if (site.pattern !== parsed.normalized) {
          state.expanded.delete(site.pattern);
          state.expanded.delete(`!${site.pattern}`);
          state.expanded.add(parsed.normalized);
        }
        await persistSitesAndFolders(nextSites, fresh.folders);
        state.pendingFocusKey = focusKey("site", parsed.normalized, "edit");
        await refreshAll();
        showLibraryStatus(`Saved ${parsed.normalized}.`);
      } catch (err) {
        showError(errorEl, `Could not save: ${(err && err.message) || err}`);
        reportOptionsHealth({
          level: "error",
          code: "options-site-save",
          message: "Options could not save a site edit.",
          hint: "Try again; if it keeps failing, export your settings from Settings.",
        });
      }
    });

    queueMicrotask(() => {
      patternWrap.focus();
      patternWrap.select();
    });
    return form;
  }

  function buildMoveForm(site) {
    const form = document.createElement("form");
    form.className = "move-form";
    form.noValidate = true;
    form.dataset.focusReturn = focusKey("site", site.pattern, "move");
    const label = document.createElement("label");
    label.textContent = "Move to";
    label.htmlFor = `move-folder-${Math.random().toString(36).slice(2, 8)}`;
    const select = document.createElement("select");
    select.id = label.htmlFor;
    select.setAttribute("aria-label", `Move ${site.pattern} to folder`);
    select.dataset.focusKey = focusKey("site", site.pattern, "move-select");
    select.dataset.focusKind = "move";
    const uncat = document.createElement("option");
    uncat.value = "";
    uncat.textContent = "Uncategorised";
    select.appendChild(uncat);
    for (const folder of state.folders) {
      const opt = document.createElement("option");
      opt.value = folder.id;
      opt.textContent = folder.name;
      select.appendChild(opt);
    }
    select.value = site.folderId || "";
    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.className = "btn-primary";
    saveBtn.textContent = "Move";
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-secondary";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      state.movingPattern = null;
      state.pendingFocusKey = focusKey("site", site.pattern, "move");
      renderAll();
    });
    form.append(label, select, saveBtn, cancelBtn);
    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        state.movingPattern = null;
        state.pendingFocusKey = focusKey("site", site.pattern, "move");
        renderAll();
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fresh = await loadSitesAndFoldersFresh();
        const folderId = select.value && fresh.folders.some((f) => f.id === select.value) ? select.value : null;
        const nextSites = fresh.sites.map((s) =>
          s.pattern === site.pattern ? { ...s, folderId, changedAt: Date.now() } : s
        );
        state.movingPattern = null;
        await persistSitesAndFolders(nextSites, fresh.folders);
        const folderName = folderId ? fresh.folders.find((f) => f.id === folderId)?.name : "Uncategorised";
        state.pendingFocusKey = focusKey("site", site.pattern, "move");
        await refreshAll();
        showLibraryStatus(`Moved ${site.pattern} to ${folderName || "Uncategorised"}.`);
      } catch (err) {
        showLibraryStatus(`Could not move site: ${(err && err.message) || err}`, true);
        reportOptionsHealth({
          level: "error",
          code: "options-site-move",
          message: "Options could not move a site to another folder.",
          hint: "Try again from the Library.",
        });
      }
    });
    return form;
  }

  async function moveSiteFromDrop(pattern, folderId) {
    if (!pattern) return;
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const site = fresh.sites.find((s) => s.pattern === pattern);
      if (!site) {
        showLibraryStatus("That site is no longer saved.", true);
        return;
      }
      const validFolderId = folderId && fresh.folders.some((f) => f.id === folderId) ? folderId : null;
      if ((site.folderId || null) === validFolderId) {
        showLibraryStatus(
          validFolderId
            ? `${pattern} is already in ${fresh.folders.find((f) => f.id === validFolderId)?.name || "that folder"}.`
            : `${pattern} is already uncategorised.`
        );
        return;
      }
      const nextSites = fresh.sites.map((s) =>
        s.pattern === pattern ? { ...s, folderId: validFolderId, changedAt: Date.now() } : s
      );
      if (state.movingPattern === pattern) state.movingPattern = null;
      const activeCard =
        document.activeElement && typeof document.activeElement.closest === "function"
          ? document.activeElement.closest(".card")
          : null;
      const cardRemovedFromView =
        activeCard &&
        activeCard.dataset.pattern === pattern &&
        state.rail.type !== "all" &&
        state.rail.type !== "recent";
      await persistSitesAndFolders(nextSites, fresh.folders);
      if (cardRemovedFromView) {
        state.pendingFocusKey = validFolderId
          ? focusKey("rail", "folder", validFolderId)
          : focusKey("rail", "uncat");
      }
      await refreshAll();
      const folderName = validFolderId
        ? fresh.folders.find((f) => f.id === validFolderId)?.name || "that folder"
        : "Uncategorised";
      showLibraryStatus(`Moved ${pattern} to ${folderName}.`);
    } catch (err) {
      showLibraryStatus(`Could not move site: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-site-move",
        message: "Options could not move a site to another folder.",
        hint: "Try again from the Library.",
      });
    }
  }

  function buildOverrideRow(key, item, site) {
    const row = document.createElement("div");
    row.className = "override";
    row.dataset.row = "";

    const selectorBtn = document.createElement("button");
    selectorBtn.type = "button";
    selectorBtn.className = "override-selector";
    selectorBtn.textContent = item.selector;
    selectorBtn.title = "Click to edit selector";
    selectorBtn.dataset.focusKey = focusKey("ov", key, item.selector, "selector");
    selectorBtn.dataset.focusKind = "selector";
    selectorBtn.addEventListener("click", () => startSelectorEdit(row, selectorBtn, key, item));
    row.appendChild(selectorBtn);

    const chipInfo = overrideStatusFor(key, item.selector, item.enabled);
    const chip = document.createElement("span");
    chip.className = `state ${chipInfo.code === "ok" ? "ok" : chipInfo.code === "warn" ? "warn" : "mut"}`;
    chip.textContent = chipInfo.label;
    chip.title = chipInfo.title;
    row.appendChild(chip);

    const actions = document.createElement("div");
    actions.className = "actions";

    const actionSelect = document.createElement("select");
    actionSelect.className = "override-action";
    actionSelect.setAttribute("aria-label", `Action for override ${item.selector}`);
    actionSelect.dataset.focusKey = focusKey("ov", key, item.selector, "action");
    actionSelect.dataset.focusKind = "action";
    for (const [val, label] of [
      ["invert", "Invert"],
      ["keep", "Keep original"],
      ["contrast", "High contrast"],
    ]) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = label;
      actionSelect.appendChild(opt);
    }
    const currentAction = item.action === "keep" || item.action === "contrast" ? item.action : "invert";
    actionSelect.value = currentAction;
    actionSelect.addEventListener("change", async () => {
      const action =
        actionSelect.value === "keep" || actionSelect.value === "contrast" ? actionSelect.value : "invert";
      try {
        const result = await mutateOverride("update", key, item.selector, { action });
        if (!result.ok) {
          actionSelect.value = currentAction;
          showLibraryStatus(result.error || "Could not update override.", true);
          reportOptionsHealth({
            level: "error",
            code: "options-override-update",
            message: "Options could not update an element override.",
            hint: "Try again; if it keeps failing, reload this page.",
          });
          return;
        }
        await refreshAll();
      } catch (err) {
        actionSelect.value = currentAction;
        showLibraryStatus(`Could not update override: ${(err && err.message) || err}`, true);
      }
    });
    actions.appendChild(actionSelect);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle override-action" + (item.enabled ? " on" : "");
    toggleBtn.setAttribute("role", "switch");
    toggleBtn.setAttribute("aria-checked", item.enabled ? "true" : "false");
    toggleBtn.setAttribute("aria-label", `Enable override ${item.selector}`);
    toggleBtn.dataset.focusKey = focusKey("ov", key, item.selector, "toggle");
    toggleBtn.dataset.focusKind = "toggle";
    toggleBtn.addEventListener("click", async () => {
      try {
        const result = await mutateOverride("update", key, item.selector, { enabled: !item.enabled });
        if (!result.ok) {
          showLibraryStatus(result.error || "Could not update override.", true);
          reportOptionsHealth({
            level: "error",
            code: "options-override-update",
            message: "Options could not update an element override.",
            hint: "Try again; if it keeps failing, reload this page.",
          });
          return;
        }
        await refreshAll();
      } catch (err) {
        showLibraryStatus(`Could not update override: ${(err && err.message) || err}`, true);
      }
    });
    actions.appendChild(toggleBtn);

    const scopeBtn = document.createElement("button");
    scopeBtn.type = "button";
    scopeBtn.className = "btn-ghost override-action";
    scopeBtn.textContent = "Edit scope";
    scopeBtn.setAttribute("aria-label", `Edit scope for override ${item.selector}`);
    scopeBtn.dataset.focusKey = focusKey("ov", key, item.selector, "scope");
    scopeBtn.dataset.focusKind = "scope";
    scopeBtn.addEventListener("click", () => startScopeEdit(row, key, item, scopeBtn));
    actions.appendChild(scopeBtn);

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "btn-ghost override-action";
    renameBtn.textContent = "Rename";
    renameBtn.setAttribute("aria-label", `Rename override ${item.selector}`);
    renameBtn.dataset.focusKey = focusKey("ov", key, item.selector, "edit");
    renameBtn.dataset.focusKind = "edit";
    renameBtn.addEventListener("click", () => startSelectorEdit(row, selectorBtn, key, item));
    actions.appendChild(renameBtn);

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn-danger override-action";
    rmBtn.textContent = "Remove";
    rmBtn.setAttribute("aria-label", `Remove override ${item.selector}`);
    rmBtn.dataset.focusKey = focusKey("ov", key, item.selector, "remove");
    rmBtn.dataset.focusKind = "remove";
    rmBtn.addEventListener("click", async () => {
      try {
        const result = await mutateOverride("remove", key, item.selector);
        if (!result.ok) {
          showLibraryStatus(result.error || "Could not remove override.", true);
          reportOptionsHealth({
            level: "error",
            code: "options-override-remove",
            message: "Options could not remove an element override.",
            hint: "Try again from the Library or Problems.",
          });
          return;
        }
        await refreshAll();
      } catch (err) {
        showLibraryStatus(`Could not remove override: ${(err && err.message) || err}`, true);
      }
    });
    actions.appendChild(rmBtn);
    row.appendChild(actions);

    if (chipInfo.code === "warn") {
      const explain = document.createElement("p");
      explain.className = "explain warn";
      const label = (site && site.pattern) || key.replace(/^https?:\/\//, "");
      explain.textContent = `Nothing on ${label} matches this selector any more — the site probably renamed or removed it. Re-pick the element, or remove the override.`;
      row.appendChild(explain);
    } else if (item.enabled === false) {
      const explain = document.createElement("p");
      explain.className = "explain";
      explain.textContent = "Turned off — switch it on to apply it again.";
      row.appendChild(explain);
    }
    if (Array.isArray(item.excludes) && item.excludes.length) {
      const exceptLine = document.createElement("p");
      exceptLine.className = "explain";
      exceptLine.textContent = `Does not apply on: ${item.excludes.join(", ")}.`;
      row.appendChild(exceptLine);
    }
    return row;
  }

  async function copyDiagnosticLog(key, btn) {
    const label = "Copy diagnostic log";
    try {
      const tabs = await chrome.tabs.query({});
      const tab = tabs.find((t) => {
        if (!t.id || !t.url || !matcher.isHttpUrl(t.url)) return false;
        return tabMatchesKey(t, key);
      });
      if (!tab) {
        flashButton(btn, "Open this site in a tab first", 2500, label);
        return;
      }
      const res = await chrome.tabs.sendMessage(tab.id, { type: "diagnose" });
      if (!res || !res.ok) throw new Error((res && res.error) || "no response");
      await navigator.clipboard.writeText(res.text);
      flashButton(btn, "Copied", 2000, label);
    } catch {
      flashButton(btn, "Couldn't read the tab, reload it", 2800, label);
    }
  }

  function buildNestedOverrides(site) {
    const nested = document.createElement("div");
    nested.className = "nested";
    const keys = overrideKeysForSite(site);
    if (!keys.length) {
      nested.appendChild(
        createEmptyMessage("No element overrides for this site. Pick an element in the popup, or add one by hand below.")
      );
      return nested;
    }
    for (const key of keys) {
      const list = state.overrides[key] || [];
      const originRow = document.createElement("div");
      originRow.className = "nested-origin";
      const originName = document.createElement("span");
      originName.className = "origin-name";
      originName.textContent = key === site.pattern ? "Saved for this site" : `Saved for ${key}`;
      originRow.appendChild(originName);
      const originActions = document.createElement("div");
      originActions.className = "origin-actions";
      const logBtn = document.createElement("button");
      logBtn.type = "button";
      logBtn.className = "btn-ghost override-action";
      logBtn.textContent = "Copy diagnostic log";
      logBtn.title = "Build a log from an open tab on this site and copy it, for an issue or an AI chat";
      logBtn.dataset.focusKey = focusKey("ov", key, "log");
      logBtn.addEventListener("click", () => copyDiagnosticLog(key, logBtn));
      originActions.appendChild(logBtn);
      originRow.appendChild(originActions);
      nested.appendChild(originRow);
      for (const item of list) {
        if (!item || typeof item.selector !== "string") continue;
        nested.appendChild(buildOverrideRow(key, item, site));
      }
    }
    return nested;
  }

  function buildSiteCard(site) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.row = "";
    card.dataset.pattern = site.pattern;

    if (state.editingPattern === site.pattern) {
      card.dataset.editing = "true";
      card.appendChild(buildEditForm(site));
      return card;
    }

    const siteRow = document.createElement("div");
    siteRow.className = "site";
    const main = document.createElement("div");
    main.className = "site-main";
    const top = document.createElement("div");
    top.className = "site-top";

    const dragHandle = document.createElement("span");
    dragHandle.className = "drag-handle";
    dragHandle.setAttribute("aria-hidden", "true");
    dragHandle.title = "Drag to a folder";
    dragHandle.textContent = "⋮⋮";
    top.appendChild(dragHandle);

    const attention = attentionProblemsForSite(site);
    const dot = document.createElement("span");
    dot.className = `dot ${attention.length > 0 ? "warn" : "ok"} dot-lg`;
    dot.setAttribute("aria-hidden", "true");
    top.appendChild(dot);

    const patternSpan = document.createElement("span");
    patternSpan.className = "site-pattern";
    appendPatternDisplay(patternSpan, site.pattern);
    top.appendChild(patternSpan);

    const modeBadge = document.createElement("span");
    modeBadge.className = "mode-badge";
    modeBadge.textContent = formatModeLabel(site.mode);
    top.appendChild(modeBadge);

    if (site.contrast !== null && site.contrast !== undefined) {
      const clarityBadge = document.createElement("span");
      clarityBadge.className = "mode-badge";
      clarityBadge.textContent = formatContrastBadge(site.contrast);
      clarityBadge.title = "Per-site clarity override";
      top.appendChild(clarityBadge);
    }
    if (site.detect === false) {
      const forceBadge = document.createElement("span");
      forceBadge.className = "mode-badge";
      forceBadge.textContent = "Always apply";
      forceBadge.title = "Applied even when the page already has this theme";
      top.appendChild(forceBadge);
    }
    if (attention.length > 0) {
      const flag = document.createElement("span");
      flag.className = "flag";
      flag.textContent = `! ${plural(attention.length, "problem")}`;
      top.appendChild(flag);
    }
    main.appendChild(top);

    const tagList = document.createElement("div");
    tagList.className = "tag-list";
    if (Array.isArray(site.includes) && site.includes.length) {
      const includeLabel = document.createElement("span");
      includeLabel.className = "include-label";
      includeLabel.textContent = "also";
      tagList.appendChild(includeLabel);
      for (const included of site.includes) {
        const chip = document.createElement("span");
        chip.className = "include-chip";
        appendPatternDisplay(chip, included);
        chip.title = `Also applies to ${included}`;
        tagList.appendChild(chip);
      }
    }
    for (const tag of site.tags) {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.textContent = tag;
      tagList.appendChild(chip);
    }
    if (site.excludes && site.excludes.length) {
      const exceptLabel = document.createElement("span");
      exceptLabel.className = "exclude-label";
      exceptLabel.textContent = "except";
      tagList.appendChild(exceptLabel);
      for (const ex of site.excludes) {
        const chip = document.createElement("span");
        chip.className = "exclude-chip";
        chip.textContent = ex;
        chip.title = "Excluded path";
        tagList.appendChild(chip);
      }
    }
    main.appendChild(tagList);
    siteRow.appendChild(main);

    const actions = document.createElement("div");
    actions.className = "actions";

    const detectOn = site.detect !== false;
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle skip-toggle" + (detectOn ? " on" : "");
    toggleBtn.setAttribute("role", "switch");
    toggleBtn.setAttribute("aria-checked", detectOn ? "true" : "false");
    toggleBtn.setAttribute("aria-label", `Skip if already themed: ${site.pattern}`);
    toggleBtn.title = "Leave the page unchanged if it already has this theme";
    toggleBtn.dataset.focusKey = focusKey("site", site.pattern, "detect");
    toggleBtn.dataset.focusKind = "toggle";
    toggleBtn.addEventListener("click", async () => {
      resetClearAllArm();
      try {
        const fresh = await loadSitesAndFoldersFresh();
        const nextSites = fresh.sites.map((s) =>
          s.pattern === site.pattern ? { ...s, detect: !detectOn, changedAt: Date.now() } : s
        );
        await persistSitesAndFolders(nextSites, fresh.folders);
        await refreshAll();
      } catch (err) {
        showLibraryStatus(`Could not update site: ${(err && err.message) || err}`, true);
        reportOptionsHealth({
          level: "error",
          code: "options-site-toggle",
          message: "Options could not change a site setting.",
          hint: "Try again from the Library.",
        });
      }
    });
    actions.appendChild(toggleBtn);

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn-secondary override-action";
    openBtn.textContent = "Open";
    openBtn.setAttribute("aria-label", `Open ${site.pattern}`);
    openBtn.dataset.focusKey = focusKey("site", site.pattern, "open");
    openBtn.dataset.focusKind = "open";
    openBtn.addEventListener("click", () => {
      const url = siteOpenUrl(site.pattern);
      if (url) openUrl(url);
      else showLibraryStatus("That pattern cannot be opened as a URL.", true);
    });
    actions.appendChild(openBtn);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-ghost override-action";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", `Edit ${site.pattern}`);
    editBtn.dataset.focusKey = focusKey("site", site.pattern, "edit");
    editBtn.dataset.focusKind = "edit";
    editBtn.addEventListener("click", () => {
      resetClearAllArm();
      state.editingPattern = site.pattern;
      state.movingPattern = null;
      renderAll();
    });
    actions.appendChild(editBtn);

    const moveBtn = document.createElement("button");
    moveBtn.type = "button";
    moveBtn.className = "btn-ghost override-action";
    moveBtn.textContent = "Move…";
    moveBtn.setAttribute("aria-label", `Move ${site.pattern} to a folder`);
    moveBtn.dataset.focusKey = focusKey("site", site.pattern, "move");
    moveBtn.dataset.focusKind = "move";
    moveBtn.addEventListener("click", () => {
      resetClearAllArm();
      state.movingPattern = state.movingPattern === site.pattern ? null : site.pattern;
      state.editingPattern = null;
      state.pendingFocusKey =
        state.movingPattern === site.pattern
          ? focusKey("site", site.pattern, "move-select")
          : focusKey("site", site.pattern, "move");
      renderAll();
    });
    actions.appendChild(moveBtn);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-danger override-action";
    removeBtn.textContent = "Delete";
    removeBtn.setAttribute("aria-label", `Delete ${site.pattern}`);
    removeBtn.dataset.focusKey = focusKey("site", site.pattern, "remove");
    removeBtn.dataset.focusKind = "remove";
    removeBtn.addEventListener("click", async () => {
      resetClearAllArm();
      resetDeleteFolderArm();
      try {
        const fresh = await loadSitesAndFoldersFresh();
        const nextSites = fresh.sites.filter((s) => s.pattern !== site.pattern);
        if (state.editingPattern === site.pattern) state.editingPattern = null;
        if (state.movingPattern === site.pattern) state.movingPattern = null;
        state.expanded.delete(site.pattern);
        state.expanded.delete(`!${site.pattern}`);
        await persistSitesAndFolders(nextSites, fresh.folders);
        await refreshAll();
        showLibraryStatus(`Deleted ${site.pattern}. Its overrides, if any, are kept under Unmatched overrides.`);
      } catch (err) {
        showLibraryStatus(`Could not delete site: ${(err && err.message) || err}`, true);
        reportOptionsHealth({
          level: "error",
          code: "options-site-delete",
          message: "Options could not delete a saved site.",
          hint: "Try again from the Library.",
        });
      }
    });
    actions.appendChild(removeBtn);
    siteRow.appendChild(actions);
    card.appendChild(siteRow);

    if (state.movingPattern === site.pattern) card.appendChild(buildMoveForm(site));

    const keys = overrideKeysForSite(site);
    const overrideCount = keys.reduce((n, key) => n + (state.overrides[key] || []).length, 0);
    const missingCount = keys.reduce((n, key) => {
      const list = state.overrides[key] || [];
      return n + list.filter((item) => overrideStatusFor(key, item.selector, item.enabled).code === "warn").length;
    }, 0);
    const hasOverrides = overrideCount > 0;
    const expanded = state.expanded.has(site.pattern)
      ? true
      : state.expanded.has(`!${site.pattern}`)
        ? false
        : hasOverrides && state.layout === "cards";

    const disc = document.createElement("button");
    disc.type = "button";
    disc.className = state.layout === "cards" ? "disc" : "disc disc-inline";
    disc.setAttribute("aria-expanded", expanded ? "true" : "false");
    disc.setAttribute("aria-label", `Toggle element overrides for ${site.pattern}`);
    disc.dataset.focusKey = focusKey("site", site.pattern, "overrides");
    disc.dataset.focusKind = "overrides";
    const chev = document.createElement("span");
    chev.className = "chev";
    chev.setAttribute("aria-hidden", "true");
    chev.textContent = expanded ? "▼" : "▶";
    disc.appendChild(chev);
    const discText = document.createElement("span");
    discText.textContent = state.layout === "cards"
      ? plural(overrideCount, "element override")
      : `${expanded ? "Hide" : "View"} ${plural(overrideCount, "override")}`;
    disc.appendChild(discText);
    if (missingCount > 0) {
      const quick = document.createElement("span");
      quick.className = "quick warn";
      quick.textContent = `${missingCount} not working`;
      disc.appendChild(quick);
    }
    disc.addEventListener("click", () => {
      const isExpanded = disc.getAttribute("aria-expanded") === "true";
      if (isExpanded) {
        state.expanded.delete(site.pattern);
        state.expanded.add(`!${site.pattern}`);
      } else {
        state.expanded.add(site.pattern);
        state.expanded.delete(`!${site.pattern}`);
      }
      state.pendingFocusKey = focusKey("site", site.pattern, "overrides");
      renderAll();
    });
    if (hasOverrides) {
      if (state.layout === "cards") card.appendChild(disc);
      else top.appendChild(disc);
      if (expanded) card.appendChild(buildNestedOverrides(site));
    }

    card.draggable = true;
    let dragBlocked = false;
    card.addEventListener("pointerdown", (e) => {
      dragBlocked = Boolean(
        state.movingPattern === site.pattern ||
        e.target.closest(
          "button, input, select, textarea, a, summary, label, .nested, .move-form, .site-pattern, .include-chip"
        )
      );
    });
    card.addEventListener("dragstart", (e) => {
      if (dragBlocked || state.movingPattern === site.pattern) {
        e.preventDefault();
        return;
      }
      resetClearAllArm();
      resetDeleteFolderArm();
      draggingSitePattern = site.pattern;
      card.classList.add("dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData(SITE_DRAG_MIME, site.pattern);
        e.dataTransfer.setData("text/plain", site.pattern);
      }
    });
    card.addEventListener("dragend", () => {
      dragBlocked = false;
      card.classList.remove("dragging");
      if (draggingSitePattern === site.pattern) draggingSitePattern = null;
      clearDropHighlights();
    });
    return card;
  }

  function buildUnmatchedCard(key) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.row = "";
    const list = state.overrides[key] || [];

    const siteRow = document.createElement("div");
    siteRow.className = "site";
    const main = document.createElement("div");
    main.className = "site-main";
    const top = document.createElement("div");
    top.className = "site-top";

    const missingCount = list.filter(
      (item) => overrideStatusFor(key, item.selector, item.enabled).code === "warn"
    ).length;
    const dot = document.createElement("span");
    dot.className = `dot ${missingCount > 0 ? "warn" : "ok"} dot-lg`;
    dot.setAttribute("aria-hidden", "true");
    top.appendChild(dot);

    const patternSpan = document.createElement("span");
    patternSpan.className = "site-pattern";
    appendPatternDisplay(patternSpan, key);
    top.appendChild(patternSpan);

    const badge = document.createElement("span");
    badge.className = "mode-badge";
    badge.textContent = "Override only";
    top.appendChild(badge);

    if (missingCount > 0) {
      const flag = document.createElement("span");
      flag.className = "flag";
      flag.textContent = `! ${plural(missingCount, "problem")}`;
      top.appendChild(flag);
    }
    main.appendChild(top);
    const tagList = document.createElement("div");
    tagList.className = "tag-list";
    const countChip = document.createElement("span");
    countChip.className = "mode-badge";
    countChip.textContent = plural(list.length, "override");
    tagList.appendChild(countChip);
    main.appendChild(tagList);
    siteRow.appendChild(main);

    const actions = document.createElement("div");
    actions.className = "actions";
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn-secondary override-action";
    addBtn.textContent = "Add as site";
    addBtn.setAttribute("aria-label", `Add ${key} as a saved site`);
    addBtn.dataset.focusKey = focusKey("unmatched", key, "add-site");
    addBtn.dataset.focusKind = "add";
    addBtn.addEventListener("click", () => addUnmatchedKeysAsSites([key]));
    actions.appendChild(addBtn);

    const openTarget = urlKeyToUrl(key);
    if (openTarget) {
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "btn-secondary override-action";
      openBtn.textContent = "Open";
      openBtn.setAttribute("aria-label", `Open ${key}`);
      openBtn.dataset.focusKey = focusKey("unmatched", key, "open");
      openBtn.dataset.focusKind = "open";
      openBtn.addEventListener("click", () => openUrl(openTarget));
      actions.appendChild(openBtn);
    }

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "btn-danger override-action";
    clearBtn.textContent = "Remove all";
    clearBtn.setAttribute("aria-label", `Remove all overrides for ${key}`);
    clearBtn.dataset.focusKey = focusKey("unmatched", key, "remove");
    clearBtn.dataset.focusKind = "remove";
    clearBtn.addEventListener("click", async () => {
      try {
        const result = await mutateOverride("clear", key);
        if (!result.ok) {
          showLibraryStatus(result.error || "Could not remove overrides.", true);
          reportOptionsHealth({
            level: "error",
            code: "options-override-remove",
            message: "Options could not remove element overrides.",
            hint: "Try again from the Library.",
          });
          return;
        }
        await refreshAll();
      } catch (err) {
        showLibraryStatus(`Could not remove overrides: ${(err && err.message) || err}`, true);
      }
    });
    actions.appendChild(clearBtn);
    siteRow.appendChild(actions);
    card.appendChild(siteRow);

    const nested = document.createElement("div");
    nested.className = "nested";
    for (const item of list) {
      if (!item || typeof item.selector !== "string") continue;
      nested.appendChild(buildOverrideRow(key, item, null));
    }
    card.appendChild(nested);
    return card;
  }

  function renderUnmatchedList(unmatchedKeys) {
    if (!unmatchedKeys.length) {
      siteList.appendChild(
        createEmptyMessage("No unmatched overrides. Saved overrides appear here only when no saved site covers them.")
      );
      return;
    }
    const topBar = document.createElement("div");
    topBar.className = "view-head";
    const hint = document.createElement("div");
    hint.className = "sub";
    hint.textContent = "These overrides are saved under a page or pattern with no matching site card.";
    topBar.appendChild(hint);
    if (unmatchedKeys.length > 1) {
      const addAll = document.createElement("button");
      addAll.type = "button";
      addAll.className = "btn-secondary";
      addAll.textContent = `Add all ${unmatchedKeys.length} as sites`;
      addAll.dataset.focusKey = focusKey("unmatched", "add-all");
      addAll.addEventListener("click", () => addUnmatchedKeysAsSites(unmatchedKeys));
      topBar.appendChild(addAll);
    }
    siteList.appendChild(topBar);
    for (const key of unmatchedKeys) siteList.appendChild(buildUnmatchedCard(key));
  }

  async function addUnmatchedKeysAsSites(keys) {
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const now = Date.now();
      const next = fresh.sites.slice();
      const existing = new Set(next.map((s) => s.pattern));
      const folderId =
        state.rail.type === "folder" && fresh.folders.some((f) => f.id === state.rail.id) ? state.rail.id : null;
      let added = 0;
      for (const key of keys) {
        const parsed = matcher.parseSitePattern(key);
        const normalized = parsed.ok ? parsed.normalized : matcher.normalizePatternString(key);
        if (!normalized || existing.has(normalized)) continue;
        next.push({
          pattern: normalized,
          folderId,
          tags: [],
          mode: "dynamic",
          detect: true,
          contrast: null,
          excludes: [],
          includes: [],
          changedAt: now,
        });
        existing.add(normalized);
        added++;
      }
      if (!added) {
        showLibraryStatus("Those overrides already have matching saved sites.");
        return;
      }
      await persistSitesAndFolders(next, fresh.folders);
      await refreshAll();
      showLibraryStatus(`Added ${plural(added, "site")} from unmatched overrides.`);
    } catch (err) {
      showLibraryStatus(`Could not add sites: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-add-site",
        message: "Options could not add unmatched overrides as saved sites.",
        hint: "Try again from the Library.",
      });
    }
  }

  function readLibraryLayout() {
    try {
      return localStorage.getItem(LAYOUT_STORAGE_KEY) === "cards" ? "cards" : "list";
    } catch {
      return "list";
    }
  }

  function applyLibraryLayout() {
    const isList = state.layout !== "cards";
    siteList.classList.toggle("layout-list", isList);
    for (const btn of layoutButtons) {
      btn.setAttribute("aria-pressed", btn.dataset.layout === state.layout ? "true" : "false");
    }
  }

  function setLibraryLayout(layout) {
    const next = layout === "cards" ? "cards" : "list";
    if (next === state.layout) return;
    state.layout = next;
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
      // A blocked storage API only loses the preference, not the layout switch.
    }
    applyLibraryLayout();
    renderAll();
  }

  function renderSiteList(baseSites) {
    applyLibraryLayout();
    siteList.replaceChildren();
    if (state.rail.type === "unmatched") {
      renderUnmatchedList(getProblemData().unmatchedKeys);
      return;
    }
    if (state.sites.length === 0) {
      siteList.appendChild(createEmptyMessage("No sites saved. Add one above to get started."));
      return;
    }
    if (state.rail.type === "recent") {
      if (!baseSites.length) {
        siteList.appendChild(
          createEmptyMessage(
            state.search.trim()
              ? "No recently changed sites match your search."
              : "No sites changed in the last 30 days."
          )
        );
        return;
      }
    } else if (!baseSites.length) {
      siteList.appendChild(
        createEmptyMessage(state.search.trim() ? "No saved sites match your search." : "No sites in this view.")
      );
      return;
    }
    const visible = state.activeTag
      ? baseSites.filter((s) => s.tags.some((t) => t.toLowerCase() === state.activeTag))
      : baseSites;
    if (!visible.length) {
      siteList.appendChild(createEmptyMessage("No saved sites match this tag."));
      return;
    }
    for (const site of visible) siteList.appendChild(buildSiteCard(site));
  }

  function renderLibrarySection() {
    const mainEl = siteList.closest(".main");
    const focus = mainEl ? captureFocus(mainEl) : null;
    renderLibraryHeader();
    if (state.rail.type === "unmatched") {
      renderTagFilter([]);
      renderSiteList([]);
    } else {
      const base = baseSitesForRail();
      renderTagFilter(base);
      renderSiteList(base);
    }
    if (mainEl && focus) restoreFocus(mainEl, focus, libraryTitle);
  }

  /**
   * Swaps an override's selector for an input. An invalid value, or a save that fails, keeps the input open
   * with the error beside it, so what was typed is not lost. Escape or an unchanged value puts the button back.
   */
  function startSelectorEdit(row, selectorBtn, key, item) {
    const open = row.querySelector(".override-edit input");
    if (open) {
      open.focus();
      return;
    }
    const editKey = focusKey("ov", key, item.selector, "edit");
    const wrap = document.createElement("div");
    wrap.className = "override-edit";
    const input = document.createElement("input");
    input.type = "text";
    input.value = item.selector;
    input.setAttribute("aria-label", `Edit selector ${item.selector}`);
    input.dataset.focusKey = editKey;
    const errorEl = document.createElement("p");
    errorEl.className = "error-msg";
    errorEl.id = `ovEditError${++selectorEditSeq}`;
    errorEl.setAttribute("role", "alert");
    errorEl.hidden = true;
    input.setAttribute("aria-describedby", errorEl.id);
    wrap.append(input, errorEl);
    selectorBtn.replaceWith(wrap);
    input.focus();
    input.select();

    let closed = false;
    let saving = false;
    const restoreButton = () => {
      if (closed) return;
      closed = true;
      if (wrap.isConnected) wrap.replaceWith(selectorBtn);
      const target = findByFocusKey(row, focusKey("ov", key, item.selector, "selector"));
      if (target) target.focus();
    };
    const fail = (message) => {
      input.dataset.focusKey = editKey;
      input.setAttribute("aria-invalid", "true");
      showError(errorEl, message);
    };
    const commit = async () => {
      if (closed || saving) return;
      const nextSel = input.value.trim();
      if (!nextSel || nextSel === item.selector) {
        restoreButton();
        return;
      }
      if (nextSel.length > 512) {
        fail("Enter a valid CSS selector (1–512 characters).");
        return;
      }
      if (!matcher.isValidOverrideSelector(nextSel)) {
        fail('Invalid CSS selector syntax. Join shadow-DOM parts with " >>> ".');
        return;
      }
      saving = true;
      input.dataset.focusKey = focusKey("ov", key, nextSel, "edit");
      let result;
      try {
        result = await mutateOverride("update", key, item.selector, { selector: nextSel });
      } catch (err) {
        saving = false;
        fail((err && err.message) || "Could not rename selector.");
        return;
      }
      saving = false;
      if (result.ok) {
        closed = true;
        state.pendingFocusKey = focusKey("ov", key, nextSel, "selector");
        await refreshAll();
        showLibraryStatus(`Renamed selector to ${nextSel}.`);
        return;
      }
      fail(result.error || "Could not rename selector.");
      reportOptionsHealth({
        level: "error",
        code: "options-override-rename",
        message: "Options could not rename an element override selector.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    };
    input.addEventListener("blur", () => {
      commit();
    });
    input.addEventListener("input", () => {
      input.removeAttribute("aria-invalid");
      showError(errorEl, "");
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        restoreButton();
      }
    });
  }

  /**
   * Inline editor for one override's scope pattern and exceptions. Changing the scope moves only
   * that override; exceptions apply only to it. Escape or Cancel restores the row.
   */
  function startScopeEdit(anchorRow, key, item, triggerBtn) {
    const host = anchorRow.parentNode;
    if (!host) return;
    const existing = Array.from(host.children).find((el) => el.classList && el.classList.contains("scope-edit-form"));
    if (existing) {
      existing.querySelector("input")?.focus();
      return;
    }
    const selector = item && typeof item.selector === "string" ? item.selector : "";
    if (!selector) return;
    const form = document.createElement("form");
    form.className = "scope-edit-form";
    form.noValidate = true;

    const fields = document.createElement("div");
    fields.className = "scope-edit-fields";
    const makeField = (labelText, className, value, placeholder) => {
      const label = document.createElement("label");
      label.className = "scope-field";
      const text = document.createElement("span");
      text.textContent = labelText;
      const input = document.createElement("input");
      input.type = "text";
      input.className = className;
      input.value = value;
      input.placeholder = placeholder;
      label.append(text, input);
      fields.appendChild(label);
      return input;
    };
    const scopeInput = makeField("Scope", "input-pattern", key, "docs.example.com or example.com/docs/*");
    const exceptWrap = document.createElement("div");
    exceptWrap.className = "scope-field";
    const exceptLabel = document.createElement("span");
    exceptLabel.textContent = "Except (optional)";
    const exceptField = createTokenField({ ...overrideExcludeOptions });
    exceptField.setValues(Array.isArray(item.excludes) ? item.excludes : []);
    exceptWrap.append(exceptLabel, exceptField.element);
    fields.appendChild(exceptWrap);
    form.appendChild(fields);

    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent =
      "Scope and exceptions apply to this override only. Except skips /path/*, admin.example.com (subdomain), *.example.com (all subdomains), ?query, or #hash — press Enter or comma to add each one.";
    form.appendChild(hint);

    const errorEl = document.createElement("p");
    errorEl.className = "error-msg";
    errorEl.setAttribute("role", "alert");
    errorEl.hidden = true;
    form.appendChild(errorEl);

    const actions = document.createElement("div");
    actions.className = "scope-edit-actions";
    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.className = "btn-primary btn-sm";
    saveBtn.textContent = "Save scope";
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-secondary btn-sm";
    cancelBtn.textContent = "Cancel";
    actions.append(saveBtn, cancelBtn);
    form.appendChild(actions);

    let closed = false;
    let saving = false;
    const close = (restoreFocus) => {
      if (closed) return;
      closed = true;
      form.remove();
      if (restoreFocus && triggerBtn && triggerBtn.isConnected) triggerBtn.focus();
    };
    cancelBtn.addEventListener("click", () => close(true));

    anchorRow.after(form);
    scopeInput.focus();
    scopeInput.select();

    scopeInput.addEventListener("input", () => {
      scopeInput.removeAttribute("aria-invalid");
      showError(errorEl, "");
    });
    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (saving || closed) return;
      const parsed = matcher.parseSitePattern(scopeInput.value);
      if (!parsed.ok) {
        showError(errorEl, parsed.error);
        scopeInput.focus();
        return;
      }
      if (!exceptField.commit()) {
        exceptField.focusInput();
        return;
      }
      const nextKey = parsed.normalized;
      const nextExcludes = parseExcludes(exceptField.getValues());
      if (nextKey === key && sameExcludesForItem(item, nextExcludes)) {
        close(true);
        showLibraryStatus("Override scope is unchanged.");
        return;
      }
      saving = true;
      saveBtn.disabled = true;
      cancelBtn.disabled = true;
      let result;
      try {
        result = await mutateOverride("scope", key, selector, {
          key: nextKey,
          excludes: nextExcludes,
        });
      } catch (err) {
        saving = false;
        saveBtn.disabled = false;
        cancelBtn.disabled = false;
        showError(errorEl, (err && err.message) || "Could not update override scope.");
        return;
      }
      saving = false;
      saveBtn.disabled = false;
      cancelBtn.disabled = false;
      if (!result.ok) {
        showError(errorEl, result.error || "Could not update override scope.");
        reportOptionsHealth({
          level: "error",
          code: "options-override-scope",
          message: "Options could not update an element override scope.",
          hint: "Try again; if it keeps failing, reload this page.",
        });
        return;
      }
      closed = true;
      form.remove();
      const owner = resolveOverrideDisplaySite(nextKey);
      if (owner) state.expanded.add(owner.pattern);
      state.pendingFocusKey =
        owner || state.rail.type === "unmatched"
          ? focusKey("ov", nextKey, selector, "scope")
          : null;
      await refreshAll();
      if (nextKey !== key) {
        showLibraryStatus(
          `Moved ${selector} to scope ${nextKey}${nextExcludes.length ? ` (except ${nextExcludes.join(", ")})` : ""}.`
        );
      } else {
        showLibraryStatus(
          nextExcludes.length
            ? `Updated exceptions for ${selector}: ${nextExcludes.join(", ")}.`
            : `Cleared exceptions for ${selector}.`
        );
      }
    });
  }

  // ---- Folder CRUD --------------------------------------------------------------------------------

  const MAX_FOLDERS = 200;

  function openNewFolderForm() {
    resetDeleteFolderArm();
    shellEl?.classList.add("rail-open");
    newFolderForm.hidden = false;
    newFolderBtn.setAttribute("aria-expanded", "true");
    newFolderName.value = "";
    showError(newFolderError, "");
    newFolderName.focus();
  }

  function closeNewFolderForm(restoreFocus) {
    newFolderForm.hidden = true;
    newFolderBtn.setAttribute("aria-expanded", "false");
    shellEl?.classList.remove("rail-open");
    showError(newFolderError, "");
    if (restoreFocus) newFolderBtn.focus();
  }

  function validateFolderName(raw, folders, ignoreId) {
    const name = String(raw || "").trim();
    if (!name) return { ok: false, error: "Enter a folder name." };
    if (name.length > 60) return { ok: false, error: "Folder names can be at most 60 characters." };
    const lower = name.toLowerCase();
    if (folders.some((f) => f.id !== ignoreId && f.name.toLowerCase() === lower)) {
      return { ok: false, error: "A folder with that name already exists." };
    }
    return { ok: true, name };
  }

  async function createFolder() {
    const check = validateFolderName(newFolderName.value, state.folders, null);
    if (!check.ok) {
      showError(newFolderError, check.error);
      newFolderName.focus();
      return;
    }
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const checkFresh = validateFolderName(check.name, fresh.folders, null);
      if (!checkFresh.ok) {
        showError(newFolderError, checkFresh.error);
        newFolderName.focus();
        return;
      }
      if (fresh.folders.length >= MAX_FOLDERS) {
        showError(newFolderError, `You can have at most ${MAX_FOLDERS} folders.`);
        newFolderName.focus();
        return;
      }
      let n = fresh.folders.length + 1;
      while (fresh.folders.some((f) => f.id === `f-${n}`)) n++;
      const created = { id: `f-${n}`, name: checkFresh.name, order: fresh.folders.length };
      const nextFolders = fresh.folders.map((f, i) => ({ ...f, order: i })).concat(created);
      await persistFoldersOnly(nextFolders);
      closeNewFolderForm(false);
      await refreshAll();
      selectRail({ type: "folder", id: created.id });
      showLibraryStatus(`Created folder “${checkFresh.name}”.`);
    } catch (err) {
      showError(newFolderError, `Could not create folder: ${(err && err.message) || err}`);
      reportOptionsHealth({
        level: "error",
        code: "options-folder-create",
        message: "Options could not create a folder.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    }
  }

  function startFolderRename() {
    if (state.rail.type !== "folder" || !state.folders.some((f) => f.id === state.rail.id)) return;
    resetDeleteFolderArm();
    const folder = state.folders.find((f) => f.id === state.rail.id);
    state.folderRenameMode = true;
    state.editingFolderId = folder.id;
    renderAll();
    folderRenameInput.focus();
    folderRenameInput.select();
  }

  function cancelFolderRenameEdit() {
    const folderId = state.editingFolderId || state.rail.id;
    state.folderRenameMode = false;
    state.editingFolderId = null;
    showError(folderRenameError, "");
    state.pendingFocusKey = focusKey("folder", folderId, "rename");
    renderAll();
  }

  async function submitFolderRename() {
    const folderId = state.editingFolderId || state.rail.id;
    if (!folderId) {
      cancelFolderRenameEdit();
      return;
    }
    const check = validateFolderName(folderRenameInput.value, state.folders, folderId);
    if (!check.ok) {
      showError(folderRenameError, check.error);
      folderRenameInput.focus();
      return;
    }
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const folder = fresh.folders.find((f) => f.id === folderId);
      if (!folder) {
        showError(folderRenameError, "That folder no longer exists.");
        return;
      }
      if (folder.name === check.name) {
        state.folderRenameMode = false;
        state.editingFolderId = null;
        showError(folderRenameError, "");
        state.pendingFocusKey = focusKey("folder", folderId, "rename");
        await refreshAll();
        return;
      }
      const checkFresh = validateFolderName(check.name, fresh.folders, folderId);
      if (!checkFresh.ok) {
        showError(folderRenameError, checkFresh.error);
        folderRenameInput.focus();
        return;
      }
      const nextFolders = fresh.folders.map((f) => (f.id === folderId ? { ...f, name: checkFresh.name } : f));
      await persistFoldersOnly(nextFolders);
      state.folderRenameMode = false;
      state.editingFolderId = null;
      showError(folderRenameError, "");
      state.pendingFocusKey = focusKey("folder", folderId, "rename");
      await refreshAll();
      showLibraryStatus(`Renamed folder to “${checkFresh.name}”.`);
    } catch (err) {
      showError(folderRenameError, `Could not rename folder: ${(err && err.message) || err}`);
      reportOptionsHealth({
        level: "error",
        code: "options-folder-rename",
        message: "Options could not rename a folder.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    }
  }

  async function moveFolderBy(id, delta) {
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const list = fresh.folders.slice();
      const idx = list.findIndex((f) => f.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= list.length) return;
      [list[idx], list[target]] = [list[target], list[idx]];
      const nextFolders = list.map((f, i) => ({ ...f, order: i }));
      await persistFoldersOnly(nextFolders);
      await refreshAll();
      const upEnabled = target > 0;
      const downEnabled = target < list.length - 1;
      let focusPart;
      if (delta < 0) focusPart = upEnabled || !downEnabled ? "up" : "down";
      else focusPart = downEnabled || !upEnabled ? "down" : "up";
      const targetEl = findByFocusKey(document, focusKey("folder", id, focusPart));
      if (targetEl && !targetEl.disabled && !targetEl.closest("[hidden]")) targetEl.focus();
      else findByFocusKey(document, focusKey("rail", "folder", id))?.focus();
    } catch (err) {
      showLibraryStatus(`Could not reorder folders: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-folder-move",
        message: "Options could not reorder folders.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    }
  }

  async function reorderFolderByDrop(sourceId, targetId, position) {
    if (sourceId === targetId) return;
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const list = fresh.folders.slice();
      const fromIdx = list.findIndex((f) => f.id === sourceId);
      const target = list.find((f) => f.id === targetId);
      if (fromIdx < 0 || !target) return;
      const [moved] = list.splice(fromIdx, 1);
      const targetIdx = list.findIndex((f) => f.id === targetId);
      const insertAt = targetIdx + (position === "after" ? 1 : 0);
      if (insertAt === fromIdx) return;
      list.splice(insertAt, 0, moved);
      const nextFolders = list.map((f, i) => ({ ...f, order: i }));
      await persistFoldersOnly(nextFolders);
      state.pendingFocusKey = focusKey("rail", "folder", sourceId);
      await refreshAll();
      showLibraryStatus(`Moved folder “${moved.name}” ${position} “${target.name}”.`);
    } catch (err) {
      showLibraryStatus(`Could not reorder folders: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-folder-move",
        message: "Options could not reorder folders.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    }
  }

  function resetDeleteFolderArm() {
    if (deleteFolderTimer) {
      clearTimeout(deleteFolderTimer);
      deleteFolderTimer = null;
    }
    if (!state.deleteFolderArmedId) return;
    state.deleteFolderArmedId = null;
    if (deleteFolderBtn.isConnected) deleteFolderBtn.textContent = "Delete folder";
  }

  async function deleteFolder(id) {
    if (state.deleteFolderArmedId !== id) {
      state.deleteFolderArmedId = id;
      deleteFolderBtn.textContent = "Confirm delete folder";
      if (deleteFolderTimer) clearTimeout(deleteFolderTimer);
      deleteFolderTimer = setTimeout(() => {
        deleteFolderTimer = null;
        if (state.deleteFolderArmedId === id) {
          state.deleteFolderArmedId = null;
          if (deleteFolderBtn.isConnected) deleteFolderBtn.textContent = "Delete folder";
        }
      }, 5000);
      return;
    }
    resetDeleteFolderArm();
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const folder = fresh.folders.find((f) => f.id === id);
      if (!folder) {
        await refreshAll();
        return;
      }
      const movedCount = fresh.sites.filter((s) => s.folderId === id).length;
      const nextFolders = fresh.folders.filter((f) => f.id !== id).map((f, i) => ({ ...f, order: i }));
      const nextSites = fresh.sites.map((s) => (s.folderId === id ? { ...s, folderId: null } : s));
      await persistSitesAndFolders(nextSites, nextFolders);
      if (state.rail.type === "folder" && state.rail.id === id) {
        state.rail = { ...DEFAULT_RAIL };
        saveRailPreference();
      }
      if (state.editingFolderId === id) state.editingFolderId = null;
      state.folderRenameMode = false;
      state.addFolderChoice = null;
      await refreshAll();
      showLibraryStatus(
        movedCount > 0
          ? `Deleted folder “${folder.name}”. ${plural(movedCount, "site")} moved to Uncategorised.`
          : `Deleted folder “${folder.name}”.`
      );
      libraryTitle.focus();
    } catch (err) {
      showLibraryStatus(`Could not delete folder: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-folder-delete",
        message: "Options could not delete a folder.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    }
  }

  // ---- Add site / add override / clear all ---------------------------------------------------------

  async function addSiteFromForm() {
    resetClearAllArm();
    const parsed = matcher.parseSitePattern(newPattern.value);
    if (!parsed.ok) {
      showError(addError, parsed.error);
      newPattern.focus();
      return;
    }
    if (!newTagsField.commit()) {
      newTagsField.focusInput();
      return;
    }
    if (!newIncludesField.commit()) {
      newIncludesField.focusInput();
      return;
    }
    if (newIncludesField.getValues().some((value) => value.toLowerCase() === parsed.normalized.toLowerCase())) {
      showError(addError, "That pattern is already the site's main pattern.");
      newIncludesField.focusInput();
      return;
    }
    if (!newExcludesField.commit()) {
      newExcludesField.focusInput();
      return;
    }
    const tags = matcher.normalizeTags(newTagsField.getValues());
    const mode = matcher.normalizeMode(newMode.value);
    const includes = matcher.normalizeIncludes(newIncludesField.getValues(), parsed.normalized);
    const excludes = parseExcludes(newExcludesField.getValues());
    const pickedFolder = newFolder.value;
    try {
      const fresh = await loadSitesAndFoldersFresh();
      if (fresh.sites.some((s) => s.pattern === parsed.normalized)) {
        showError(addError, "That URL pattern is already saved.");
        newPattern.focus();
        return;
      }
      const folderId = pickedFolder && fresh.folders.some((f) => f.id === pickedFolder) ? pickedFolder : null;
      const nextSites = [
        ...fresh.sites,
        {
          pattern: parsed.normalized,
          folderId,
          tags,
          mode,
          detect: true,
          contrast: null,
          excludes,
          includes,
          changedAt: Date.now(),
        },
      ];
      await persistSitesAndFolders(nextSites, fresh.folders);
      showError(addError, "");
      newPattern.value = "";
      newTagsField.clear();
      newIncludesField.clear();
      newExcludesField.clear();
      state.addFolderChoice = null;
      state.editingPattern = null;
      if (state.activeTag && !tags.some((t) => t.toLowerCase() === state.activeTag)) state.activeTag = null;
      await refreshAll();
      showLibraryStatus(`Added ${parsed.normalized}.`);
    } catch (err) {
      showError(addError, `Could not add site: ${(err && err.message) || err}`);
      reportOptionsHealth({
        level: "error",
        code: "options-add-site",
        message: "Options could not add a saved site.",
        hint: "Try again from the Library.",
      });
    }
  }

  async function addOverrideFromForm() {
    showError(ovError, "");
    const parsed = matcher.parseSitePattern(ovOrigin.value);
    if (!parsed.ok) {
      showError(ovError, parsed.error);
      ovOrigin.focus();
      return;
    }
    const selector = ovSelector.value.trim();
    if (!selector || selector.length > 512) {
      showError(ovError, "Enter a valid CSS selector (1–512 characters).");
      ovSelector.focus();
      return;
    }
    if (!matcher.isValidOverrideSelector(selector)) {
      showError(ovError, 'Invalid CSS selector syntax. Join shadow-DOM parts with " >>> ".');
      ovSelector.focus();
      return;
    }
    const key = parsed.normalized;
    if (!matcher.isValidOverrideKey(key)) {
      showError(ovError, "Enter a site origin or URL pattern.");
      ovOrigin.focus();
      return;
    }
    const action = ovAction.value === "keep" || ovAction.value === "contrast" ? ovAction.value : "invert";
    if (!ovExcludesField.commit()) {
      ovExcludesField.focusInput();
      return;
    }
    const excludes = parseExcludes(ovExcludesField.getValues());
    try {
      const result = await mutateOverride("add", key, selector, { selector, action, excludes });
      if (!result.ok) {
        showError(ovError, result.error || "Could not add override.");
        ovSelector.focus();
        reportOptionsHealth({
          level: "error",
          code: "options-override-add",
          message: "Options could not add an element override.",
          hint: "Try again; if it keeps failing, reload this page.",
        });
        return;
      }
      showError(ovError, "");
      ovOrigin.value = "";
      ovSelector.value = "";
      ovExcludesField.clear();
      await refreshAll();
      showLibraryStatus(`Added element override for ${key}.`);
    } catch (err) {
      showError(ovError, `Could not add override: ${(err && err.message) || err}`);
      reportOptionsHealth({
        level: "error",
        code: "options-override-add",
        message: "Options could not add an element override.",
        hint: "Try again; if it keeps failing, reload this page.",
      });
    }
  }

  async function clearAllSites() {
    if (!state.clearAllArmed) {
      state.clearAllArmed = true;
      clearAllBtn.textContent = "Click again to confirm";
      if (clearAllTimer) clearTimeout(clearAllTimer);
      clearAllTimer = setTimeout(resetClearAllArm, 5000);
      return;
    }
    resetClearAllArm();
    try {
      const fresh = await loadSitesAndFoldersFresh();
      const count = fresh.sites.length;
      await persistSitesAndFolders([], fresh.folders);
      state.editingPattern = null;
      state.movingPattern = null;
      state.activeTag = null;
      state.search = "";
      siteSearch.value = "";
      state.addFolderChoice = null;
      state.expanded.clear();
      await refreshAll();
      showLibraryStatus(`Cleared ${plural(count, "site")}. Folders were kept.`);
    } catch (err) {
      showLibraryStatus(`Could not clear sites: ${(err && err.message) || err}`, true);
      reportOptionsHealth({
        level: "error",
        code: "options-clear-sites",
        message: "Options could not clear all saved sites.",
        hint: "Try again from the Library.",
      });
    }
  }

  // ---- Shared runtime helpers ----------------------------------------------------------------------

  function sendRuntimeMessage(message) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          const err = chrome.runtime.lastError?.message;
          if (err) reject(new Error(err));
          else resolve(response);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  function hostOf(key) {
    const raw = String(key || "").trim();
    if (!raw) return "";
    try {
      const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\*\./, "")}`;
      return new URL(candidate).host;
    } catch {
      return raw.replace(/^https?:\/\//i, "");
    }
  }

  function tabMatchesKey(tab, key) {
    if (!tab || !tab.url || !matcher.isHttpUrl(tab.url) || !key) return false;
    try {
      if (new URL(tab.url).origin === key) return true;
    } catch {
      return false;
    }
    if (patternMatchesUrl(key, tab.url)) return true;
    const bare = stripWwwHref(tab.url);
    return bare !== tab.url && patternMatchesUrl(key, bare);
  }

  function overrideKeysContaining(originKey, selector) {
    const keys = [];
    for (const [key, list] of Object.entries(state.overrides)) {
      if (!Array.isArray(list)) continue;
      if (!list.some((item) => item && item.selector === selector)) continue;
      if (key === originKey || keysOverlap(key, originKey)) keys.push(key);
    }
    return keys;
  }

  function flashMessage(el, text, isError, ms) {
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("error", Boolean(isError));
    el.hidden = !text;
    const prev = el._flashTimer;
    if (prev) clearTimeout(prev);
    if (text && !isError) {
      el._flashTimer = setTimeout(() => {
        if (el.textContent === text) {
          el.textContent = "";
          el.hidden = true;
        }
      }, ms || 4500);
    }
  }

  // ---- Problems view -------------------------------------------------------------------------------

  function defaultProblemMessage(problem) {
    if (problem.message) return problem.message;
    if (problem.kind === "unmatched") return "Some element overrides are not covered by any saved site.";
    return "Dark Inverter reported a problem.";
  }

  function problemWhereParts(problem) {
    const parts = [];
    const addText = (text) => {
      if (text) parts.push({ type: "text", text });
    };
    const addCode = (text) => {
      if (text) parts.push({ type: "code", text });
    };
    if (problem.kind === "unmatched") {
      const keys = Array.isArray(problem.unmatchedKeys) ? problem.unmatchedKeys : [];
      for (const key of keys.slice(0, 4)) addCode(key);
      if (keys.length > 4) addText(`+${keys.length - 4} more`);
    } else if (problem.selector) {
      addCode(problem.selector);
      if (problem.path) addText(problem.path);
      const host = hostOf(problem.origin);
      if (host && !String(problem.message || "").toLowerCase().includes(host.toLowerCase())) addText(host);
    } else if (problem.origin) {
      addCode(hostOf(problem.origin));
      if (problem.path) addText(problem.path);
    }
    addText(problem.hint);
    return parts;
  }

  function problemText(problem) {
    const lines = [
      `Problem: ${defaultProblemMessage(problem)}`,
      `Level: ${problem.level || "warn"}`,
      `Area: ${problem.area || "options"}`,
      `Code: ${problem.code || ""}`,
      problem.origin ? `Site: ${problem.origin}` : "",
      problem.path ? `Path: ${problem.path}` : "",
      problem.selector ? `Selector: ${problem.selector}` : "",
      problem.hint ? `Hint: ${problem.hint}` : "",
      problem.kind === "unmatched" ? `Unmatched keys: ${(problem.unmatchedKeys || []).join(", ")}` : "",
      problem.at ? `When: ${new Date(problem.at).toISOString()}` : "",
    ];
    return lines.filter(Boolean).join("\n");
  }

  async function copyProblemDetails(problem, btn) {
    const ok = await copyText(problemText(problem));
    if (ok) flashButton(btn, "Copied", 1800, "Copy details");
    else showProblemsStatus("Could not copy to clipboard.", true);
  }

  function problemUrl(problem) {
    if (problem.origin && /^https?:\/\//i.test(problem.origin)) {
      try {
        return new URL(problem.origin).href;
      } catch {
        // fall through to the saved site
      }
    }
    const site = problemSite(problem);
    return site ? siteOpenUrl(site.pattern) : "";
  }

  async function retestOverride(originKey, selector) {
    let tabs = [];
    try {
      tabs = await chrome.tabs.query({});
    } catch {
      tabs = [];
    }
    const tab = tabs.find((t) => t && t.id && tabMatchesKey(t, originKey));
    if (!tab) {
      const url = urlKeyToUrl(originKey) || (() => {
        const site = siteForOrigin(originKey);
        return site ? siteOpenUrl(site.pattern) : "";
      })();
      if (url) {
        openUrl(url);
        showProblemsStatus(`Opened ${hostOf(originKey)} — press Re-test once the page has loaded.`);
      } else {
        showProblemsStatus("Open this site in a tab first, then press Re-test.", true);
      }
      return;
    }
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { type: "override-check" });
      if (!res || !res.ok) throw new Error((res && res.error) || "No response from the page.");
      const label = hostOf(res.key || originKey);
      const snaps = Array.isArray(res.statuses) ? res.statuses : [];
      const snap = snaps.find((s) => s && (s.key === res.key || s.key === originKey || keysOverlap(s.key, originKey)));
      let message;
      let isProblem = false;
      if (!snap) {
        message = `Checked ${label} — this override is not active on that page.`;
        isProblem = true;
      } else if (snap.missing.includes(selector)) {
        message = `Still not found on ${label} — the site may have changed again.`;
        isProblem = true;
      } else if (snap.matched.includes(selector)) {
        message = `Matches again on ${label}.`;
      } else {
        message = `Checked ${label} — ${selector} was not on that page.`;
        isProblem = true;
      }
      await refreshAll();
      showProblemsStatus(message, isProblem);
    } catch (err) {
      showProblemsStatus("Could not re-test: reload that tab, then press Re-test again.", true);
    }
  }

  async function removeProblemOverride(keys, selector) {
    let removed = 0;
    let lastError = "";
    for (const key of keys) {
      try {
        const result = await mutateOverride("remove", key, selector);
        if (result.ok && (result.verified || Number(result.removed) > 0)) removed++;
        else if (!result.ok) lastError = result.error || "Could not remove override.";
      } catch (err) {
        lastError = (err && err.message) || "Could not remove override.";
      }
    }
    if (!removed) {
      showProblemsStatus(lastError || "That override is no longer saved.", true);
      return;
    }
    await refreshAll();
    showProblemsStatus(`Removed override ${selector}.`);
  }

  async function reloadProblemSite(problem) {
    const site = problemSite(problem);
    const keys = [problem.origin, site && site.pattern].filter(Boolean);
    let tabs = [];
    try {
      tabs = await chrome.tabs.query({});
    } catch {
      tabs = [];
    }
    const tab = tabs.find((t) => t && t.id && keys.some((key) => tabMatchesKey(t, key)));
    if (!tab) {
      const url = problemUrl(problem);
      if (url) {
        openUrl(url);
        showProblemsStatus(`Opened ${hostOf(url)} in a new tab.`);
      } else {
        showProblemsStatus("No open tab or saved site address to reload.", true);
      }
      return;
    }
    try {
      await chrome.tabs.reload(tab.id);
      showProblemsStatus(`Reloaded ${hostOf(tab.url)}.`);
    } catch {
      showProblemsStatus("Could not reload that tab.", true);
    }
  }

  async function dismissProblem(problem) {
    try {
      const res = await sendRuntimeMessage({
        type: "problem-dismiss",
        problem: {
          kind: problem.kind,
          at: problem.at,
          area: problem.area,
          origin: problem.origin,
          path: problem.path,
          selector: problem.selector,
          code: problem.code,
          statusKey: problem.statusKey,
        },
      });
      if (!res || !res.ok) throw new Error((res && res.error) || "No response from the background service worker.");
      await refreshAll();
      showProblemsStatus(res.dismissed === false ? "That problem is no longer listed." : "Dismissed that problem.");
    } catch (err) {
      showProblemsStatus(`Could not dismiss the problem: ${(err && err.message) || err}`, true);
    }
  }

  function buildProblemCard(problem) {
    const card = document.createElement("div");
    card.className = "problem" + (problem.level === "info" ? " info" : "");

    const dot = document.createElement("span");
    dot.className = `dot ${problem.level === "info" ? "idle" : "warn"} dot-lg`;
    dot.setAttribute("aria-hidden", "true");
    card.appendChild(dot);

    const body = document.createElement("div");
    body.className = "body";
    const sentence = document.createElement("p");
    sentence.className = "sentence";
    sentence.textContent = defaultProblemMessage(problem);
    body.appendChild(sentence);

    const whereParts = problemWhereParts(problem);
    if (whereParts.length) {
      const where = document.createElement("div");
      where.className = "where";
      whereParts.forEach((part, i) => {
        if (i > 0) where.appendChild(document.createTextNode(" · "));
        if (part.type === "code") {
          const code = document.createElement("code");
          code.textContent = part.text;
          where.appendChild(code);
        } else {
          const span = document.createElement("span");
          span.textContent = part.text;
          where.appendChild(span);
        }
      });
      body.appendChild(where);
    }

    const fix = document.createElement("div");
    fix.className = "fix";
    const baseKey = (action) =>
      focusKey("problem", problem.kind, problem.code || "", problem.origin || "", problem.selector || "", action);
    const addBtn = (label, className, action, onClick) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = className;
      btn.textContent = label;
      btn.dataset.focusKey = baseKey(action);
      btn.addEventListener("click", onClick);
      fix.appendChild(btn);
      return btn;
    };

    if (problem.kind === "unmatched") {
      const keys = Array.isArray(problem.unmatchedKeys) ? problem.unmatchedKeys : [];
      if (keys.length) {
        addBtn(
          keys.length === 1 ? "Add as site" : "Add as sites",
          "btn-secondary",
          "add-sites",
          () => addUnmatchedKeysAsSites(keys)
        );
      }
      addBtn("Review them", "btn-ghost", "review", () => selectRail({ type: "unmatched", id: null }));
      addBtn("Copy details", "btn-ghost", "copy", (e) => copyProblemDetails(problem, e.currentTarget));
    } else {
      const overrideKeys =
        problem.origin && problem.selector ? overrideKeysContaining(problem.origin, problem.selector) : [];
      const hasOverride = overrideKeys.length > 0;
      if (hasOverride) {
        addBtn("Re-test", "btn-secondary", "retest", () => retestOverride(problem.origin, problem.selector));
      }
      if (problemUrl(problem)) {
        if (!hasOverride && problem.level !== "info") {
          addBtn("Reload and retry", "btn-secondary", "reload", () => reloadProblemSite(problem));
        }
        addBtn("Open site", "btn-secondary", "open", () => {
          const url = problemUrl(problem);
          if (url) openUrl(url);
          else showProblemsStatus("No site address is saved for this problem.", true);
        });
      }
      if (hasOverride) {
        addBtn("Remove override", "btn-danger", "remove", () =>
          removeProblemOverride(overrideKeys, problem.selector)
        );
      }
      if (problem.kind === "health" || problem.kind === "override-missing") {
        addBtn("Dismiss", "btn-ghost", "dismiss", () => dismissProblem(problem));
      }
      addBtn("Copy details", "btn-ghost", "copy", (e) => copyProblemDetails(problem, e.currentTarget));
    }
    body.appendChild(fix);
    card.appendChild(body);

    if (problem.at) {
      const when = document.createElement("span");
      when.className = "when";
      when.textContent = formatWhen(problem.at);
      when.title = new Date(problem.at).toLocaleString();
      card.appendChild(when);
    }
    return card;
  }

  function problemsPayload() {
    const data = getProblemData();
    return {
      format: "dark-inverter-problems",
      exportedAt: new Date().toISOString(),
      healthLog: state.healthLog,
      overrideStatus: state.overrideStatus,
      problems: data.problems,
    };
  }

  function resetClearHealthArm() {
    if (clearHealthTimer) {
      clearTimeout(clearHealthTimer);
      clearHealthTimer = null;
    }
    if (!state.clearHealthArmed) return;
    state.clearHealthArmed = false;
    if (clearHealthBtn.isConnected) clearHealthBtn.textContent = "Clear log";
  }

  function resetClearUpdateLogArm() {
    if (clearUpdateLogTimer) {
      clearTimeout(clearUpdateLogTimer);
      clearUpdateLogTimer = null;
    }
    if (!state.clearUpdateLogArmed) return;
    state.clearUpdateLogArmed = false;
    if (clearUpdateLogBtn && clearUpdateLogBtn.isConnected) clearUpdateLogBtn.textContent = "Clear log";
  }

  function renderProblems() {
    const focus = captureFocus(problemList);
    const data = getProblemData();
    const all = data.problems;
    const filter = ["all", "attention", "site"].includes(state.problemFilter) ? state.problemFilter : "all";
    let filtered = all;
    if (filter === "attention") filtered = all.filter((p) => p.level !== "info");

    let sub;
    if (!all.length) {
      sub = "Nothing needs attention · last 7 days";
    } else {
      const parts = [
        data.attentionCount > 0
          ? `${plural(data.attentionCount, "problem")} need${data.attentionCount === 1 ? "s" : ""} attention`
          : "Nothing needs attention",
      ];
      if (data.infoCount > 0) parts.push(`${data.infoCount} for information`);
      sub = `${parts.join(" · ")} · last 7 days`;
    }
    problemsSub.textContent = sub;

    for (const btn of problemFilterButtons) {
      btn.setAttribute("aria-pressed", btn.dataset.problemFilter === filter ? "true" : "false");
    }

    problemList.replaceChildren();
    if (!all.length) {
      problemList.appendChild(
        createEmptyMessage(
          "No problems. Element overrides, fetch failures and registration issues will show up here with a fix."
        )
      );
    } else if (!filtered.length) {
      problemList.appendChild(createEmptyMessage("Nothing needs attention right now."));
    } else if (filter === "site") {
      const groups = new Map();
      for (const problem of filtered) {
        const site = problemSite(problem);
        const label = site
          ? site.pattern
          : problem.origin
            ? hostOf(problem.origin)
            : problem.kind === "unmatched"
              ? "Overrides without a saved site"
              : "General";
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(problem);
      }
      const labels = Array.from(groups.keys()).sort((a, b) => a.localeCompare(b));
      for (const label of labels) {
        const heading = document.createElement("h3");
        heading.textContent = label;
        problemList.appendChild(heading);
        for (const problem of groups.get(label)) problemList.appendChild(buildProblemCard(problem));
      }
    } else {
      for (const problem of filtered) problemList.appendChild(buildProblemCard(problem));
    }

    problemLogInfo.textContent = `Showing ${filtered.length} of ${all.length} · kept for 7 days · only site addresses and selectors are stored, never page content`;

    const hasSomethingToClear =
      state.healthLog.length > 0 ||
      Object.values(state.overrideStatus).some((entry) => entry && entry.missing && entry.missing.length);
    clearHealthBtn.disabled = !hasSomethingToClear;
    if (!hasSomethingToClear) resetClearHealthArm();

    if (focus) restoreFocus(problemList, focus, problemsHeading);
  }

  // ---- Settings view -------------------------------------------------------------------------------

  function contrastPrefLabel(level) {
    if (level === "off") return "Off";
    if (level === "AA") return "WCAG AA";
    if (level === "AAA") return "WCAG AAA";
    return `${Number(level).toFixed(1)}:1`;
  }

  function contrastReadoutText(level) {
    if (level === "off") return "Off";
    const ratio = matcher.contrastLevelToRatio(level);
    if (level === "AA" || ratio === 4.5) return "4.5:1 · AA";
    if (level === "AAA" || ratio === 7) return "7.0:1 · AAA";
    return ratio >= 18 ? `${ratio.toFixed(1)}:1 · Max` : `${ratio.toFixed(1)}:1`;
  }

  function renderContrastControl(level) {
    const ratio = matcher.contrastLevelToRatio(level);
    const activeKey =
      level === "off"
        ? "off"
        : level === "AA" || ratio === 4.5
          ? "AA"
          : level === "AAA" || ratio === 7
            ? "AAA"
            : null;
    for (const [key, btn] of Object.entries(contrastButtons)) {
      if (btn) btn.setAttribute("aria-pressed", key === activeKey ? "true" : "false");
    }
    const readout = contrastReadoutText(level);
    if (contrastReadout) contrastReadout.textContent = readout;
    if (!contrastSlider) return;
    if (ratio > 0) {
      const sliderVal = Math.min(18, Math.max(3, ratio));
      // Thumb center along the full track: 8px thumb inset + (width - 16px) * fraction.
      const frac = (sliderVal - 3) / 15;
      if (contrastSlider.value !== String(sliderVal)) contrastSlider.value = String(sliderVal);
      contrastSlider.style.setProperty(
        "--slider-fill",
        `calc(${(frac * 100).toFixed(4)}% + ${(8 * (1 - 2 * frac)).toFixed(4)}px)`
      );
    }
    contrastSlider.setAttribute("aria-valuetext", readout);
  }

  async function saveContrastLevel(level) {
    try {
      await chrome.storage.local.set({ contrastLevel: level });
      state.contrastLevel = level;
      renderSettings();
      showSettingsStatus(
        level === "off"
          ? "Contrast guard is off."
          : `Contrast guard saved (${contrastPrefLabel(level)}).`
      );
    } catch (err) {
      renderSettings();
      showSettingsStatus(`Could not save: ${(err && err.message) || err}`, true);
    }
  }

  function renderSettings() {
    renderContrastControl(state.contrastLevel);
    const smartOn = state.smartIcons !== false;
    smartIconsToggle.classList.toggle("on", smartOn);
    smartIconsToggle.setAttribute("aria-checked", smartOn ? "true" : "false");
  }

  // ---- Updates view --------------------------------------------------------------------------------

  function setUpdatesMessage(text, isError, autoClear) {
    if (updatesMessageTimer) {
      clearTimeout(updatesMessageTimer);
      updatesMessageTimer = null;
    }
    state.updatesMessage = text ? { text, error: Boolean(isError) } : null;
    renderUpdates();
    if (text && autoClear) {
      const shown = text;
      updatesMessageTimer = setTimeout(() => {
        updatesMessageTimer = null;
        if (state.updatesMessage && state.updatesMessage.text === shown) {
          state.updatesMessage = null;
          renderUpdates();
        }
      }, 4500);
    }
  }

  function openReleaseUrl(url) {
    if (typeof url !== "string") return;
    try {
      const parsed = new URL(url);
      if (
        parsed.protocol !== "https:" ||
        parsed.hostname !== "github.com" ||
        !parsed.pathname.startsWith("/lnguyenhoang42/dark-inverter/")
      ) {
        return;
      }
    } catch {
      return;
    }
    try {
      chrome.tabs.create({ url });
    } catch {
      setUpdatesMessage("Could not open the release page in a new tab.", true, false);
    }
  }

  function makeStep(parts) {
    const li = document.createElement("li");
    for (const part of parts) {
      if (typeof part === "string") {
        li.appendChild(document.createTextNode(part));
      } else if (part && part.tag) {
        const el = document.createElement(part.tag);
        el.textContent = part.text;
        li.appendChild(el);
      }
    }
    return li;
  }

  function buildUpdateAvailable(latest, availableVersion) {
    const wrap = document.createElement("div");
    wrap.className = "avail";

    const head = document.createElement("div");
    head.className = "avail-head";
    const dot = document.createElement("span");
    dot.className = "dot ok dot-lg";
    dot.setAttribute("aria-hidden", "true");
    head.appendChild(dot);
    const title = document.createElement("span");
    title.className = "t";
    const displayTag = typeof latest.tag === "string" && latest.tag ? latest.tag : `v${availableVersion}`;
    title.textContent = `${displayTag} is available`;
    head.appendChild(title);
    const dateText = formatDate(latest.publishedAt);
    if (dateText) {
      const date = document.createElement("span");
      date.className = "d";
      date.textContent = dateText;
      head.appendChild(date);
    }
    wrap.appendChild(head);

    const notes = document.createElement("pre");
    notes.className = "notes";
    notes.textContent =
      typeof latest.notes === "string" && latest.notes.trim()
        ? latest.notes.trim()
        : "No release notes were included with this release.";
    wrap.appendChild(notes);

    const releaseUrl = /^https:\/\//i.test(latest.url || "") ? latest.url : RELEASES_PAGE_URL;
    const actions = document.createElement("div");
    actions.className = "avail-actions";
    const downloadBtn = document.createElement("button");
    downloadBtn.type = "button";
    downloadBtn.className = "btn-primary";
    downloadBtn.textContent = `Download ${displayTag}`;
    downloadBtn.dataset.focusKey = focusKey("update", "download");
    downloadBtn.addEventListener("click", () => openReleaseUrl(releaseUrl));
    const releaseBtn = document.createElement("button");
    releaseBtn.type = "button";
    releaseBtn.className = "btn-ghost";
    releaseBtn.textContent = "Release page";
    releaseBtn.dataset.focusKey = focusKey("update", "release-page");
    releaseBtn.addEventListener("click", () => openReleaseUrl(RELEASES_PAGE_URL));
    actions.append(downloadBtn, releaseBtn);
    wrap.appendChild(actions);

    const steps = document.createElement("ol");
    steps.className = "steps";
    steps.appendChild(makeStep(["Unzip the download over your existing extension folder."]));
    steps.appendChild(
      makeStep([
        "Open ",
        { tag: "code", text: "brave://extensions" },
        " and press ",
        { tag: "strong", text: "Reload" },
        " on Dark Inverter.",
      ])
    );
    steps.appendChild(makeStep(["Your sites, overrides and folders are kept."]));
    wrap.appendChild(steps);
    return wrap;
  }

  function renderUpdates() {
    const version = state.version || (state.updateCache && state.updateCache.current) || "";
    updatesSub.textContent = version ? `You are on v${version}` : "";

    const prefs = state.updatePrefs;
    autoUpdateToggle.classList.toggle("on", Boolean(prefs.auto));
    autoUpdateToggle.setAttribute("aria-checked", prefs.auto ? "true" : "false");
    const intervalValue = prefs.intervalHours === 168 ? "168" : "24";
    if (updateInterval.value !== intervalValue) updateInterval.value = intervalValue;

    checkUpdatesBtn.disabled = state.updatesBusy;
    checkUpdatesBtn.textContent = state.updatesBusy ? "Checking…" : "Check now";

    const cache = state.updateCache;
    let statusText = "";
    let isError = false;
    if (state.updatesMessage) {
      statusText = state.updatesMessage.text;
      isError = Boolean(state.updatesMessage.error);
    } else if (cache && Number.isFinite(cache.checkedAt)) {
      const when = formatLogWhen(cache.checkedAt);
      if (cache.ok) {
        if (cache.newer && cache.latest && cache.latest.version) {
          statusText = `Last checked ${when} — v${cache.latest.version} is available.`;
        } else {
          statusText = `Last checked ${when} — you have the newest version.`;
        }
      } else {
        isError = true;
        statusText = `Last checked ${when} — could not reach GitHub${cache.error ? ` (${cache.error})` : ""}. It will retry on the next check.`;
      }
    } else {
      statusText = "No update check has run yet.";
    }
    updateStatus.textContent = statusText;
    updateStatus.classList.toggle("error", isError);
    updateStatus.hidden = !statusText;

    const logItems = state.updateLog.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    updateLogList.replaceChildren();
    for (const item of logItems) {
      const li = document.createElement("li");
      const t = document.createElement("span");
      t.className = "t";
      t.textContent = formatLogWhen(item.at);
      const what = document.createElement("span");
      what.className = "what";
      what.textContent = item.text;
      li.append(t, what);
      updateLogList.appendChild(li);
    }
    updateLogList.hidden = logItems.length === 0;
    updateLogEmpty.hidden = logItems.length > 0;
    if (clearUpdateLogBtn) {
      clearUpdateLogBtn.hidden = logItems.length === 0;
      clearUpdateLogBtn.disabled = logItems.length === 0;
      if (!logItems.length) resetClearUpdateLogArm();
    }

    updateAvailable.replaceChildren();
    const latest = cache && cache.latest && typeof cache.latest === "object" ? cache.latest : null;
    const availableVersion =
      state.updateAvailableVersion ||
      (cache && cache.ok && cache.newer && latest && latest.version ? latest.version : "");
    if (cache && cache.ok && cache.newer && latest && availableVersion) {
      updateAvailable.appendChild(buildUpdateAvailable(latest, availableVersion));
    } else if (cache && cache.ok) {
      const up = document.createElement("div");
      up.className = "upd-up-to-date";
      const strong = document.createElement("strong");
      strong.textContent = "You're up to date.";
      up.appendChild(strong);
      if (version) up.appendChild(document.createTextNode(` v${version} is the newest release.`));
      updateAvailable.appendChild(up);
    } else if (cache && !cache.ok && Number.isFinite(cache.checkedAt)) {
      const box = document.createElement("div");
      box.className = "upd-up-to-date";
      box.textContent = "Could not reach GitHub on the last check. Your saved settings are unaffected.";
      updateAvailable.appendChild(box);
    } else if (!cache || !Number.isFinite(cache.checkedAt)) {
      const box = document.createElement("div");
      box.className = "upd-up-to-date";
      box.textContent = "No update check has run yet. Use Check now to ask GitHub.";
      updateAvailable.appendChild(box);
    }
    const privacy = document.createElement("p");
    privacy.className = "note-soft";
    privacy.textContent =
      "Update checks are the only time the extension contacts the internet. No page content, addresses or settings are sent.";
    updateAvailable.appendChild(privacy);
  }

  // ---- Tabs, render orchestration, wiring ----------------------------------------------------------

  function renderTabs() {
    for (const btn of tabButtons) {
      const selected = btn.dataset.view === state.view;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
    }
    for (const [view, panel] of Object.entries(viewPanels)) {
      if (panel) panel.hidden = view !== state.view;
    }
  }

  function renderPillsAndVersion() {
    versionLabel.textContent = state.version ? `v${state.version}` : "";
    const data = getProblemData();
    const count = data.attentionCount;
    problemsPill.hidden = count === 0;
    problemsPill.textContent = count > 0 ? String(count) : "";
    const tabProblems = $("tabProblems");
    if (tabProblems) {
      tabProblems.setAttribute(
        "aria-label",
        count > 0 ? `Problems, ${plural(count, "problem")} need${count === 1 ? "s" : ""} attention` : "Problems"
      );
    }
    const cache = state.updateCache;
    const available =
      state.updateAvailableVersion ||
      (cache && cache.ok && cache.newer && cache.latest && cache.latest.version ? cache.latest.version : "");
    updatePill.hidden = !available;
    updatePill.textContent = available ? "1" : "";
    const tabUpdates = $("tabUpdates");
    if (tabUpdates) {
      tabUpdates.setAttribute("aria-label", available ? `Updates, version ${available} is available` : "Updates");
    }
  }

  function renderAll() {
    const active = document.activeElement;
    const focusSnapshot =
      active && active !== document.body && !active.closest("[hidden]") && (active.dataset.focusKey || active.id)
        ? { key: active.dataset.focusKey || "", id: active.id || "" }
        : null;

    renderTabs();
    renderRail();
    renderLibrarySection();
    renderSettings();
    renderProblems();
    renderUpdates();
    renderPillsAndVersion();

    if (state.pendingFocusKey) {
      const key = state.pendingFocusKey;
      state.pendingFocusKey = null;
      const target = findByFocusKey(document, key);
      if (target && !target.closest("[hidden]") && !target.disabled) {
        target.focus();
        return;
      }
    }
    if (focusSnapshot && document.activeElement !== active) {
      let target = focusSnapshot.key ? findByFocusKey(document, focusSnapshot.key) : null;
      if (!target && focusSnapshot.id) target = document.getElementById(focusSnapshot.id);
      if (target && !target.closest("[hidden]") && !target.disabled) target.focus();
    }
  }

  function activateView(view, options = {}) {
    if (!viewPanels[view]) return;
    state.view = view;
    renderTabs();
    if (options.focusTab) {
      const btn = tabButtons.find((b) => b.dataset.view === view);
      if (btn) btn.focus();
    }
    try {
      history.replaceState(
        null,
        "",
        view === "library" ? location.pathname + location.search : `#${view}`
      );
    } catch {
      // History API unavailable on this page.
    }
  }

  function isUserEditing() {
    if (state.editingPattern || state.movingPattern) return true;
    const active = document.activeElement;
    if (active && typeof active.closest === "function" && active.closest(".override-edit, .scope-edit-form")) return true;
    return false;
  }

  let storageRefreshPending = false;

  function scheduleStorageRefresh() {
    if (storageRefreshTimer) return;
    storageRefreshTimer = setTimeout(() => {
      storageRefreshTimer = null;
      if (isUserEditing()) {
        storageRefreshPending = true;
        return;
      }
      refreshAll();
    }, 100);
  }

  function wireEvents() {
    // Copying a displayed pattern without its visually hidden `https://` still yields the full value.
    document.addEventListener("copy", (e) => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return;
      const range = selection.getRangeAt(0);
      const startEl =
        range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
      const patternEl = startEl && startEl.closest ? startEl.closest("[data-full-pattern]") : null;
      if (!patternEl || !patternEl.contains(range.endContainer)) return;
      const full = patternEl.dataset.fullPattern || "";
      const visible = full.replace(/^https:\/\//i, "");
      if (full === visible || selection.toString().trim() !== visible) return;
      if (e.clipboardData) {
        e.clipboardData.setData("text/plain", full);
        e.preventDefault();
      }
    });

    // Tabs: click + roving arrow keys.
    tabButtons.forEach((btn, index) => {
      btn.addEventListener("click", () => activateView(btn.dataset.view));
      btn.addEventListener("keydown", (e) => {
        let nextIndex = -1;
        if (e.key === "ArrowRight") nextIndex = (index + 1) % tabButtons.length;
        else if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === "Home") nextIndex = 0;
        else if (e.key === "End") nextIndex = tabButtons.length - 1;
        if (nextIndex < 0) return;
        e.preventDefault();
        const next = tabButtons[nextIndex];
        activateView(next.dataset.view, { focusTab: true });
      });
    });

    // Library: search, tag filter (rendered), rail selection.
    siteSearch.addEventListener("input", () => {
      state.search = siteSearch.value;
      renderLibrarySection();
    });
    layoutButtons.forEach((btn) => {
      btn.addEventListener("click", () => setLibraryLayout(btn.dataset.layout));
    });

    mobileRailSelect.addEventListener("change", () => {
      const value = mobileRailSelect.value;
      if (value === "all") selectRail({ type: "all", id: null });
      else if (value === "recent") selectRail({ type: "recent", id: null });
      else if (value === "uncat") selectRail({ type: "uncat", id: null });
      else if (value === "unmatched") selectRail({ type: "unmatched", id: null });
      else if (value.startsWith("folder:")) selectRail({ type: "folder", id: value.slice(7) });
    });

    newFolderBtn.addEventListener("click", () => {
      if (newFolderForm.hidden) openNewFolderForm();
      else {
        newFolderName.focus();
        newFolderName.select();
      }
    });
    newFolderMobileBtn.addEventListener("click", () => openNewFolderForm());
    cancelFolderBtn.addEventListener("click", () => closeNewFolderForm(true));
    newFolderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (newFolderForm.dataset.busy === "1") return;
      newFolderForm.dataset.busy = "1";
      createFolder().finally(() => {
        delete newFolderForm.dataset.busy;
      });
    });
    newFolderForm.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeNewFolderForm(true);
      }
    });

    renameFolderBtn.addEventListener("click", startFolderRename);
    cancelFolderRename.addEventListener("click", cancelFolderRenameEdit);
    folderRenameForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (folderRenameForm.dataset.busy === "1") return;
      folderRenameForm.dataset.busy = "1";
      submitFolderRename().finally(() => {
        delete folderRenameForm.dataset.busy;
      });
    });
    folderRenameForm.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelFolderRenameEdit();
      }
    });
    moveFolderUpBtn.addEventListener("click", () => {
      if (state.rail.type === "folder") moveFolderBy(state.rail.id, -1);
    });
    moveFolderDownBtn.addEventListener("click", () => {
      if (state.rail.type === "folder") moveFolderBy(state.rail.id, 1);
    });
    deleteFolderBtn.addEventListener("click", () => {
      if (state.rail.type === "folder") deleteFolder(state.rail.id);
    });
    deleteFolderBtn.addEventListener("blur", resetDeleteFolderArm);

    newFolder.addEventListener("change", () => {
      state.addFolderChoice = newFolder.value;
    });
    addSiteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (addSiteForm.dataset.busy === "1") return;
      addSiteForm.dataset.busy = "1";
      addSiteFromForm().finally(() => {
        delete addSiteForm.dataset.busy;
      });
    });
    addOverrideForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (addOverrideForm.dataset.busy === "1") return;
      addOverrideForm.dataset.busy = "1";
      addOverrideFromForm().finally(() => {
        delete addOverrideForm.dataset.busy;
      });
    });
    clearAllBtn.addEventListener("click", clearAllSites);
    clearAllBtn.addEventListener("blur", resetClearAllArm);

    // Settings.
    for (const [level, btn] of Object.entries(contrastButtons)) {
      if (!btn) continue;
      btn.addEventListener("click", async () => {
        if (state.contrastLevel === level) return;
        renderContrastControl(level);
        await saveContrastLevel(level);
      });
    }
    contrastSlider.addEventListener("input", () => {
      const level = matcher.normalizeSiteContrast(Number(contrastSlider.value));
      if (level !== null) renderContrastControl(level);
    });
    contrastSlider.addEventListener("change", async () => {
      const level = matcher.normalizeSiteContrast(Number(contrastSlider.value));
      if (level === null) return;
      renderContrastControl(level);
      await saveContrastLevel(level);
    });
    smartIconsToggle.addEventListener("click", async () => {
      const next = !state.smartIcons;
      try {
        await chrome.storage.local.set({ smartIcons: next });
        state.smartIcons = next;
        renderSettings();
        showSettingsStatus(next ? "Smart icon inversion is on." : "Smart icon inversion is off.");
      } catch (err) {
        showSettingsStatus(`Could not save: ${(err && err.message) || err}`, true);
      }
    });

    exportBtn.addEventListener("click", () => {
      try {
        const payload = matcher.buildSettingsExport(state.sites, state.overrides, state.folders);
        downloadJson("dark-inverter-settings.json", payload);
        const overrideCount = Object.values(payload.overrides).reduce(
          (n, list) => n + (Array.isArray(list) ? list.length : 0),
          0
        );
        showBackupStatus(
          `Exported ${plural(payload.darkSites.length, "site")}, ${plural(payload.folders.length, "folder")} and ${plural(overrideCount, "element override")}.`
        );
      } catch (err) {
        showBackupStatus(`Could not export settings: ${(err && err.message) || err}`, true);
      }
    });
    importBtn.addEventListener("click", () => {
      importFile.value = "";
      importFile.click();
    });
    importFile.addEventListener("change", async () => {
      const file = importFile.files && importFile.files[0];
      importFile.value = "";
      if (!file) return;
      if (file.size > 1024 * 1024) {
        showBackupStatus("That file is too large (over 1 MB).", true);
        return;
      }
      let text;
      try {
        text = await file.text();
      } catch {
        showBackupStatus("Could not read that file.", true);
        return;
      }
      const parsed = matcher.parseSettingsImport(text);
      if (!parsed.ok) {
        showBackupStatus(parsed.error || "That file could not be imported.", true);
        return;
      }
      try {
        const fresh = await loadSitesAndFoldersFresh();
        const merged = matcher.mergeSettingsImport(
          fresh.sites,
          state.overrides,
          { darkSites: parsed.darkSites, folders: parsed.folders, overrides: {} },
          fresh.folders
        );
        const existingAt = new Map(fresh.sites.map((s) => [s.pattern, s.changedAt]));
        const now = Date.now();
        const mergedSites = merged.darkSites.map((site) => ({
          ...site,
          changedAt: existingAt.has(site.pattern)
            ? Number.isFinite(existingAt.get(site.pattern))
              ? existingAt.get(site.pattern)
              : null
            : now,
        }));
        if (merged.sitesAdded > 0 || merged.foldersAdded > 0) {
          await persistSitesAndFolders(mergedSites, merged.folders);
        }
        let overridesAdded = 0;
        let overridesExisting = 0;
        if (parsed.overrides && Object.keys(parsed.overrides).length) {
          const mergedOv = await mutateOverride("merge", null, null, parsed.overrides);
          if (!mergedOv.ok) throw new Error(mergedOv.error || "Could not merge element overrides.");
          overridesAdded = Number(mergedOv.added) || 0;
          overridesExisting = Number(mergedOv.existing) || 0;
        }
        await refreshAll();
        const skipped = parsed.skipped || 0;
        const existing = merged.sitesExisting + overridesExisting;
        const addedTotal = merged.sitesAdded + merged.foldersAdded + overridesAdded;
        const pieces = [];
        if (merged.sitesAdded) pieces.push(plural(merged.sitesAdded, "site"));
        if (merged.foldersAdded) pieces.push(plural(merged.foldersAdded, "folder"));
        if (overridesAdded) pieces.push(plural(overridesAdded, "element override"));
        let message;
        if (addedTotal > 0) {
          message = `Imported ${pieces.join(", ")}.`;
          if (existing > 0) message += ` ${plural(existing, "existing entry", "existing entries")} kept unchanged.`;
          if (skipped > 0) message += ` ${plural(skipped, "unusable entry", "unusable entries")} skipped.`;
        } else if (skipped > 0) {
          message = `Nothing new to import; ${plural(skipped, "unusable entry", "unusable entries")} skipped.`;
        } else {
          message = "Everything in the file is already saved.";
        }
        showBackupStatus(message);
      } catch (err) {
        showBackupStatus(`Could not import settings: ${(err && err.message) || err}`, true);
        reportOptionsHealth({
          level: "error",
          code: "options-import",
          message: "Options could not import a settings file.",
          hint: "Check the file and try again; existing settings were not overwritten.",
        });
      }
    });

    // Problems.
    problemFilterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const value = btn.dataset.problemFilter;
        if (!["all", "attention", "site"].includes(value)) return;
        state.problemFilter = value;
        renderProblems();
      });
    });
    copyHealthBtn.addEventListener("click", async () => {
      const text = JSON.stringify(problemsPayload(), null, 2);
      const ok = await copyText(text);
      if (ok) flashButton(copyHealthBtn, "Copied", 2000, "Copy all");
      else showProblemsStatus("Could not copy to clipboard.", true);
    });
    downloadHealthBtn.addEventListener("click", () => {
      const payload = problemsPayload();
      downloadJson("dark-inverter-problems.json", payload);
      showProblemsStatus(`Downloaded ${plural(payload.problems.length, "problem")} and the log.`);
    });
    clearHealthBtn.addEventListener("click", async () => {
      if (!state.clearHealthArmed) {
        state.clearHealthArmed = true;
        clearHealthBtn.textContent = "Confirm clear";
        if (clearHealthTimer) clearTimeout(clearHealthTimer);
        clearHealthTimer = setTimeout(resetClearHealthArm, 5000);
        return;
      }
      resetClearHealthArm();
      try {
        const res = await sendRuntimeMessage({ type: "health-clear" });
        if (!res || !res.ok) {
          throw new Error((res && res.error) || "No response from the background service worker.");
        }
        await refreshAll();
        showProblemsStatus("Cleared the problem log.");
      } catch (err) {
        showProblemsStatus(`Could not clear the log: ${(err && err.message) || err}`, true);
      }
    });
    clearHealthBtn.addEventListener("blur", resetClearHealthArm);

    // Updates.
    if (clearUpdateLogBtn) {
      clearUpdateLogBtn.addEventListener("click", async () => {
        if (!state.clearUpdateLogArmed) {
          state.clearUpdateLogArmed = true;
          clearUpdateLogBtn.textContent = "Confirm clear";
          if (clearUpdateLogTimer) clearTimeout(clearUpdateLogTimer);
          clearUpdateLogTimer = setTimeout(resetClearUpdateLogArm, 5000);
          return;
        }
        resetClearUpdateLogArm();
        try {
          const res = await sendRuntimeMessage({ type: "update-log-clear" });
          if (!res || !res.ok) throw new Error((res && res.error) || "No response from the background service worker.");
          await refreshAll();
          setUpdatesMessage("Cleared the update log.", false, true);
        } catch (err) {
          setUpdatesMessage(`Could not clear the update log: ${(err && err.message) || err}`, true, false);
        }
      });
      clearUpdateLogBtn.addEventListener("blur", resetClearUpdateLogArm);
    }
    checkUpdatesBtn.addEventListener("click", async () => {
      if (state.updatesBusy) return;
      state.updatesBusy = true;
      if (updatesMessageTimer) {
        clearTimeout(updatesMessageTimer);
        updatesMessageTimer = null;
      }
      state.updatesMessage = null;
      renderUpdates();
      try {
        const res = await sendRuntimeMessage({ type: "update-check", force: true });
        state.updatesBusy = false;
        await refreshAll();
        if (!res || !Number.isFinite(res.checkedAt)) {
          setUpdatesMessage((res && res.error) || "The update check did not return a result.", true, false);
        }
      } catch (err) {
        state.updatesBusy = false;
        setUpdatesMessage(`Could not check for updates: ${(err && err.message) || err}`, true, false);
        reportOptionsHealth({
          level: "error",
          code: "options-update-check",
          message: "Options could not ask the background to check for updates.",
          hint: "Reload this page and try again.",
        });
      }
    });
    autoUpdateToggle.addEventListener("click", async () => {
      const next = !state.updatePrefs.auto;
      const prefs = { auto: next, intervalHours: state.updatePrefs.intervalHours === 168 ? 168 : 24 };
      try {
        await chrome.storage.local.set({ updatePrefs: prefs });
        state.updatePrefs = prefs;
        renderUpdates();
        setUpdatesMessage(
          next
            ? "Automatic checks are on. The first check runs within a minute."
            : "Automatic checks are off.",
          false,
          true
        );
      } catch (err) {
        setUpdatesMessage(`Could not save: ${(err && err.message) || err}`, true, false);
      }
    });
    updateInterval.addEventListener("change", async () => {
      const intervalHours = updateInterval.value === "168" ? 168 : 24;
      const prefs = { auto: state.updatePrefs.auto, intervalHours };
      try {
        await chrome.storage.local.set({ updatePrefs: prefs });
        state.updatePrefs = prefs;
        renderUpdates();
        setUpdatesMessage(
          intervalHours === 168 ? "Check frequency set to weekly." : "Check frequency set to daily.",
          false,
          true
        );
      } catch (err) {
        setUpdatesMessage(`Could not save: ${(err && err.message) || err}`, true, false);
      }
    });

    // React to changes made here, in the popup, or in the background.
    if (chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local") return;
        if (STORAGE_KEYS.some((key) => Object.prototype.hasOwnProperty.call(changes, key))) {
          scheduleStorageRefresh();
        }
      });
    }
    document.addEventListener("focusout", () => {
      setTimeout(() => {
        if (storageRefreshPending && !isUserEditing()) {
          storageRefreshPending = false;
          refreshAll();
        }
      }, 0);
    });
  }

  async function init() {
    const hash = location.hash.replace(/^#/, "").toLowerCase();
    if (viewPanels[hash]) state.view = hash;
    state.layout = readLibraryLayout();
    applyLibraryLayout();
    const savedRail = readRailPreference();
    if (savedRail) state.rail = savedRail;
    wireEvents();
    await refreshAll();
  }

  init();
})();
