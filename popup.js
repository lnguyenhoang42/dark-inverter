// popup.js — Extension action popup for toggling site dark mode, switching Dynamic/Invert/Light mode, "skip if already dark", contrast level (Off/AA/AAA), and element picker.
(function () {
  "use strict";

  const matcher = globalThis.DarkInverterMatcher;
  const colorEngine = globalThis.DarkInverterColor;
  const toggleBtn = document.getElementById("toggle");
  const modeDynamicBtn = document.getElementById("modeDynamic");
  const modeInvertBtn = document.getElementById("modeInvert");
  const modeLightBtn = document.getElementById("modeLight");
  const detectBtn = document.getElementById("detect");
  const detectLabel = document.getElementById("detectLabel");
  const contrastLabel = document.getElementById("contrastLabel");
  const contrastValueEl = document.getElementById("contrastValue");
  const contrastResetBtn = document.getElementById("contrastReset");
  const contrastSlider = document.getElementById("contrastSlider");
  const contrastBtns = {
    off: document.getElementById("contrastOff"),
    AA: document.getElementById("contrastAA"),
    AAA: document.getElementById("contrastAAA"),
  };
  const pickBtn = document.getElementById("pick");
  const manageBtn = document.getElementById("manage");
  const diagBtn = document.getElementById("diag");
  const ruleInfoEl = document.getElementById("ruleInfo");
  const statusLinesEl = document.getElementById("statusLines");
  const problemsLineBtn = document.getElementById("problemsLine");
  const updateLineBtn = document.getElementById("updateLine");
  const previewRatioEl = document.getElementById("previewRatio");
  const previewBodyEl = document.getElementById("previewBody");
  const previewBaseEl = document.getElementById("previewBase");
  const previewAppliedEl = document.getElementById("previewApplied");
  const previewTagEls = [
    document.getElementById("previewBaseTag"),
    document.getElementById("previewAppliedTag"),
  ];

  // Representative colors for the clarity preview: the engine's dark canvas (#131313) and a muted
  // secondary-text gray, plus a light-mode canvas for "light" sites. ensureContrast() then renders the
  // exact color the guard would pick for the selected ratio, so the two rows differ like a real page.
  const PREVIEW_DARK_CANVAS = { r: 19, g: 19, b: 19, a: 1 };
  const PREVIEW_LIGHT_CANVAS = { r: 255, g: 255, b: 255, a: 1 };
  const PREVIEW_DARK_TEXT = { r: 90, g: 90, b: 90, a: 1 };
  const PREVIEW_LIGHT_TEXT = { r: 140, g: 140, b: 140, a: 1 };
  const PREVIEW_LABEL_TEXT = { r: 128, g: 128, b: 128, a: 1 };
  const HEALTH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

  let selectedMode = "dynamic";
  let refreshSeq = 0;
  let delayedRefreshTimer = null;
  let sliderSaveTimer = null;
  let activeSiteMatched = false;

  function scheduleRefresh(delayMs = 250) {
    if (delayedRefreshTimer) clearTimeout(delayedRefreshTimer);
    delayedRefreshTimer = setTimeout(() => {
      delayedRefreshTimer = null;
      refreshState();
    }, delayMs);
  }

  /** Cancels an older storage-triggered refresh so it cannot overwrite a newer local choice. */
  function beginLocalChange() {
    refreshSeq++;
  }

  function setSwitchVisual(btn, isOn) {
    btn.classList.toggle("on", isOn);
    btn.setAttribute("aria-checked", isOn ? "true" : "false");
  }

  function setModeVisual(mode) {
    selectedMode = matcher.normalizeMode(mode);
    modeDynamicBtn.setAttribute("aria-pressed", selectedMode === "dynamic" ? "true" : "false");
    modeInvertBtn.setAttribute("aria-pressed", selectedMode === "invert" ? "true" : "false");
    modeLightBtn.setAttribute("aria-pressed", selectedMode === "light" ? "true" : "false");
    detectLabel.textContent = selectedMode === "light" ? "Skip if already light" : "Skip if already dark";
  }

  function formatContrastReadout(level) {
    if (level === "off") return "Off";
    const ratio = matcher.contrastLevelToRatio(level);
    if (level === "AA" || ratio === 4.5) return "4.5:1 · AA";
    if (level === "AAA" || ratio === 7) return "7.0:1 · AAA";
    return ratio >= 18 ? `${ratio.toFixed(1)}:1 · Max` : `${ratio.toFixed(1)}:1`;
  }

  function cssRgb(color) {
    return `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`;
  }

  /** Paints the before/after sample so the selected clarity level is visible, not just a number. */
  function updateClarityPreview(level, mode) {
    if (!previewBodyEl || !colorEngine) return;
    const light = mode === "light";
    const canvas = light ? PREVIEW_LIGHT_CANVAS : PREVIEW_DARK_CANVAS;
    const base = light ? PREVIEW_LIGHT_TEXT : PREVIEW_DARK_TEXT;
    const ratio = matcher.contrastLevelToRatio(level);
    const adjusted = ratio > 0 ? colorEngine.ensureContrast(base, canvas, ratio) : base;
    // Row labels are chrome, not part of the demo: keep them at AA against the shown surface.
    const label = colorEngine.ensureContrast(PREVIEW_LABEL_TEXT, canvas, 4.5);
    previewBodyEl.style.background = cssRgb(canvas);
    previewBaseEl.style.color = cssRgb(base);
    previewAppliedEl.style.color = cssRgb(adjusted);
    for (const tag of previewTagEls) {
      if (tag) tag.style.color = cssRgb(label);
    }
    previewRatioEl.textContent = formatContrastReadout(level);
  }

  function setContrastVisual(level, isSiteOverride, mode) {
    const ratio = matcher.contrastLevelToRatio(level);
    const activeKey = level === "off" ? "off" : level === "AA" || ratio === 4.5 ? "AA" : level === "AAA" || ratio === 7 ? "AAA" : null;
    for (const [key, btn] of Object.entries(contrastBtns)) {
      btn.setAttribute("aria-pressed", key === activeKey ? "true" : "false");
    }
    const readout = formatContrastReadout(level);
    contrastValueEl.textContent = readout;
    contrastSlider.setAttribute("aria-valuetext", readout);
    if (ratio > 0) {
      const sliderVal = Math.min(18, Math.max(3, ratio));
      // Thumb center along the full track: 8px thumb inset + (width - 16px) * fraction.
      const frac = (sliderVal - 3) / 15;
      contrastSlider.value = String(sliderVal);
      contrastSlider.style.setProperty(
        "--slider-fill",
        `calc(${(frac * 100).toFixed(4)}% + ${(8 * (1 - 2 * frac)).toFixed(4)}px)`
      );
    }
    contrastLabel.textContent = activeSiteMatched ? "Clarity (this site)" : "Clarity (global)";
    contrastResetBtn.hidden = !(activeSiteMatched && isSiteOverride);
    updateClarityPreview(level, mode || selectedMode);
  }

  function setRuleHint(text) {
    if (text) {
      ruleInfoEl.textContent = text;
      ruleInfoEl.hidden = false;
    } else {
      ruleInfoEl.textContent = "";
      ruleInfoEl.hidden = true;
    }
  }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  async function openOptionsAt(view) {
    const hash = view === "library" ? "" : `#${view}`;
    let opened = false;
    try {
      await chrome.tabs.create({ url: chrome.runtime.getURL(`options.html${hash}`) });
      opened = true;
    } catch {
      try {
        await chrome.runtime.openOptionsPage();
        opened = true;
      } catch {
        opened = false;
      }
    }
    if (opened) window.close();
  }

  // Storage schema v3: engine rules live in `darkSites`, folder/tag metadata in `siteMeta`.
  async function loadCombinedSites() {
    const stored = await chrome.storage.local.get(["darkSites", "siteMeta", "storageVersion"]);
    const source =
      stored.storageVersion === matcher.STORAGE_VERSION
        ? stored
        : matcher.rebuildStorage(stored) || stored;
    return matcher.combineSiteStorage(source.darkSites, source.siteMeta);
  }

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

  async function updateSites(mutator) {
    const previous = await loadCombinedSites();
    const next = mutator(previous);
    await saveCombinedSites(previous, next);
    return next;
  }

  // Compact mirror of Options' attention count: fresh health errors/warnings plus override selectors
  // that stopped matching, deduplicated the same way as Options' Problems view.
  function patternProbeUrl(pattern) {
    const raw = String(pattern || "").trim();
    if (!raw) return "";
    try {
      const candidate = /^https?:\/\//i.test(raw)
        ? raw
        : `https://${raw.replace(/^\*\./, "")}`;
      return new URL(candidate).href;
    } catch {
      return "";
    }
  }

  function stripWww(href) {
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
    const ua = patternProbeUrl(a);
    const ub = patternProbeUrl(b);
    if (!ua || !ub) return false;
    if (patternMatchesUrl(a, ub) || patternMatchesUrl(b, ua)) return true;
    const wa = stripWww(ua);
    const wb = stripWww(ub);
    return patternMatchesUrl(a, wb) || patternMatchesUrl(b, wa);
  }

  function overrideOriginHost(origin) {
    try {
      const raw = String(origin || "");
      return new URL(raw.startsWith("http") ? raw : `https://${raw}`).hostname.replace(/^www\./, "");
    } catch {
      return String(origin || "");
    }
  }

  function countAttentionProblems(stored) {
    const now = Date.now();
    const healthLog = Array.isArray(stored.healthLog) ? stored.healthLog : [];
    const overrideStatus = matcher.normalizeOverrideStatus(stored.overrideStatus);
    const overrides = matcher.normalizeOverrides(stored.overrides);
    let count = 0;
    const healthMissing = new Set();
    const healthRecords = [];
    for (const raw of healthLog) {
      const rec = matcher.normalizeHealthRecord(raw, now);
      if (!rec || now - rec.at > HEALTH_MAX_AGE_MS) continue;
      healthRecords.push(rec);
      if (rec.code === "override-not-found" && rec.selector) {
        healthMissing.add(`${rec.origin || ""}|${rec.selector}`);
      }
      if (rec.level !== "info") count++;
    }
    for (const [statusKey, entry] of Object.entries(overrideStatus)) {
      if (!entry || !Array.isArray(entry.missing) || !entry.missing.length) continue;
      for (const selector of entry.missing) {
        if (!selector) continue;
        const keys = [];
        for (const [key, list] of Object.entries(overrides)) {
          if (!Array.isArray(list)) continue;
          const present = list.some((item) => item && item.selector === selector && item.enabled !== false);
          if (!present) continue;
          if (key === statusKey || keysOverlap(key, statusKey)) keys.push(key);
        }
        if (!keys.length) continue;
        const origin = /^https?:\/\//i.test(statusKey) ? statusKey : keys[0] || statusKey;
        const dedupe = `${origin}|${selector}`;
        if (healthMissing.has(dedupe)) continue;
        const originHost = overrideOriginHost(origin);
        const dupHealth = healthRecords.some((r) => {
          if (!r || r.code !== "override-not-found" || r.selector !== selector) return false;
          if (r.origin === origin) return true;
          try {
            return overrideOriginHost(r.origin) === originHost;
          } catch {
            return false;
          }
        });
        if (dupHealth) continue;
        healthMissing.add(dedupe);
        count++;
      }
    }
    return count;
  }

  function getAvailableUpdateVersion(stored) {
    if (typeof stored.updateAvailableVersion === "string" && stored.updateAvailableVersion) {
      return stored.updateAvailableVersion;
    }
    const cache = stored.updateCache;
    if (cache && cache.ok && cache.newer && cache.latest && typeof cache.latest.version === "string") {
      return cache.latest.version;
    }
    return "";
  }

  function renderStatusLines(stored) {
    const version = getAvailableUpdateVersion(stored);
    const problems = countAttentionProblems(stored);
    const prefs = stored.updatePrefs && typeof stored.updatePrefs === "object" ? stored.updatePrefs : null;
    if (version) {
      const text = `Update v${version} available`;
      updateLineBtn.textContent = text;
      updateLineBtn.title = prefs && prefs.auto ? "Automatic update checks are on" : "Automatic update checks are off";
      updateLineBtn.setAttribute("aria-label", `${text}. Open Updates in Options.`);
      updateLineBtn.hidden = false;
    } else {
      updateLineBtn.textContent = "";
      updateLineBtn.removeAttribute("aria-label");
      updateLineBtn.removeAttribute("title");
      updateLineBtn.hidden = true;
    }
    if (problems > 0) {
      const text = `${problems} ${problems === 1 ? "problem needs" : "problems need"} attention`;
      problemsLineBtn.textContent = text;
      problemsLineBtn.setAttribute("aria-label", `${text}. Open Problems in Options.`);
      problemsLineBtn.hidden = false;
    } else {
      problemsLineBtn.textContent = "";
      problemsLineBtn.removeAttribute("aria-label");
      problemsLineBtn.hidden = true;
    }
    statusLinesEl.hidden = problems === 0 && !version;
  }

  async function refreshState() {
    const seq = ++refreshSeq;
    const stored = await chrome.storage.local.get([
      "darkSites",
      "contrastLevel",
      "updateCache",
      "updateAvailableVersion",
      "overrideStatus",
      "overrides",
      "healthLog",
      "updatePrefs",
    ]);
    if (seq !== refreshSeq) return;
    renderStatusLines(stored);
    const darkSites = stored.darkSites || [];
    const globalContrast = matcher.resolveContrastLevel(stored);

    const tab = await getActiveTab();
    if (seq !== refreshSeq) return;
    if (!tab?.url || !matcher.isHttpUrl(tab.url)) {
      activeSiteMatched = false;
      setContrastVisual(globalContrast, false, selectedMode);
      toggleBtn.disabled = true;
      modeDynamicBtn.disabled = true;
      modeInvertBtn.disabled = true;
      modeLightBtn.disabled = true;
      detectBtn.disabled = true;
      pickBtn.disabled = true;
      diagBtn.disabled = true;
      setSwitchVisual(toggleBtn, false);
      setRuleHint("Unavailable on this page");
      return;
    }

    toggleBtn.disabled = false;
    modeDynamicBtn.disabled = false;
    modeInvertBtn.disabled = false;
    modeLightBtn.disabled = false;
    pickBtn.disabled = false;
    diagBtn.disabled = false;

    const best = matcher.resolveSiteEntry(darkSites, tab.url);
    const active = Boolean(best);
    activeSiteMatched = active;
    setSwitchVisual(toggleBtn, active);

    const settings = best ? { mode: best.mode, detect: best.detect, contrast: best.contrast } : null;
    const effectiveContrast = matcher.resolveContrastLevel(stored, settings ? settings.contrast : null);
    const effectiveMode = settings ? settings.mode : selectedMode;
    setContrastVisual(effectiveContrast, Boolean(settings && settings.contrast !== null), effectiveMode);
    setModeVisual(settings ? settings.mode : selectedMode);
    detectBtn.disabled = !active;
    setSwitchVisual(detectBtn, settings ? settings.detect : true);

    const origin = new URL(tab.url).origin;
    const hints = [];
    if (active && best && best.pattern !== origin) {
      hints.push(`Rule: ${best.pattern}`);
    }
    // Report when the page was left untouched because it already has the wanted theme
    if (active && tab.id) {
      try {
        const state = await chrome.tabs.sendMessage(tab.id, { type: "page-state" });
        if (seq !== refreshSeq) return;
        if (state && state.ok && state.theme === "skip") {
          hints.push(
            state.siteMode === "light"
              ? "Page is already light, so it was left unchanged"
              : "Page is already dark, so it was left unchanged"
          );
        }
      } catch {
        // Content script not attached yet
      }
    }
    // Issue #9: On-demand override element match count (computed only when popup opens — zero page-load overhead)
    if (active && tab.id) {
      try {
        const stats = await chrome.tabs.sendMessage(tab.id, { type: "override-stats" });
        if (seq !== refreshSeq) return;
        if (stats && stats.ok && stats.totalRules > 0) {
          const elements = Number(stats.matchedElements) || 0;
          const rules = Number(stats.totalRules) || 0;
          hints.push(
            `Overrides: ${elements} element${elements === 1 ? "" : "s"} ` +
              `(${stats.activeRules}/${rules} rule${rules === 1 ? "" : "s"})`
          );
        }
      } catch {
        // Content script not attached yet
      }
    }
    if (seq !== refreshSeq) return;
    setRuleHint(hints.join(" · "));
  }

  toggleBtn.addEventListener("click", async () => {
    const tab = await getActiveTab();
    if (!tab?.url || !matcher.isHttpUrl(tab.url)) return;
    beginLocalChange();
    await updateSites((sites) => matcher.toggleSiteForUrl(sites, tab.url, selectedMode));
    await refreshState();
    scheduleRefresh(300);
  });

  async function onSelectMode(mode) {
    beginLocalChange();
    setModeVisual(mode);
    const tab = await getActiveTab();
    if (!tab?.url || !matcher.isHttpUrl(tab.url)) return;
    await updateSites((sites) => matcher.setSiteModeForUrl(sites, tab.url, mode));
    await refreshState();
    scheduleRefresh(300);
  }

  modeDynamicBtn.addEventListener("click", () => onSelectMode("dynamic"));
  modeInvertBtn.addEventListener("click", () => onSelectMode("invert"));
  modeLightBtn.addEventListener("click", () => onSelectMode("light"));

  detectBtn.addEventListener("click", async () => {
    const tab = await getActiveTab();
    if (!tab?.url || !matcher.isHttpUrl(tab.url)) return;
    const previous = await loadCombinedSites();
    const settings = matcher.resolveSiteSettings(previous, tab.url);
    if (!settings) return;
    const nextDetect = !settings.detect;
    beginLocalChange();
    setSwitchVisual(detectBtn, nextDetect);
    await saveCombinedSites(previous, matcher.setSiteDetectForUrl(previous, tab.url, nextDetect));
    // Give the tab a moment to re-apply before reading its state
    scheduleRefresh(300);
  });

  async function saveContrastChoice(level) {
    const tab = await getActiveTab();
    if (activeSiteMatched && tab?.url && matcher.isHttpUrl(tab.url)) {
      await updateSites((sites) => matcher.setSiteContrastForUrl(sites, tab.url, level));
      return;
    }
    const nextGlobal = level === null ? "AAA" : level;
    await chrome.storage.local.set({ contrastLevel: nextGlobal });
  }

  for (const [level, btn] of Object.entries(contrastBtns)) {
    btn.addEventListener("click", async () => {
      beginLocalChange();
      setContrastVisual(level, activeSiteMatched, selectedMode);
      await saveContrastChoice(level);
    });
  }

  contrastSlider.addEventListener("input", () => {
    beginLocalChange();
    const val = Number(contrastSlider.value);
    const norm = matcher.normalizeSiteContrast(val);
    setContrastVisual(norm, activeSiteMatched, selectedMode);
    if (sliderSaveTimer) clearTimeout(sliderSaveTimer);
    sliderSaveTimer = setTimeout(() => {
      sliderSaveTimer = null;
      saveContrastChoice(norm);
    }, 80);
  });

  contrastSlider.addEventListener("change", async () => {
    if (sliderSaveTimer) {
      clearTimeout(sliderSaveTimer);
      sliderSaveTimer = null;
    }
    beginLocalChange();
    const val = Number(contrastSlider.value);
    const norm = matcher.normalizeSiteContrast(val);
    setContrastVisual(norm, activeSiteMatched, selectedMode);
    await saveContrastChoice(norm);
  });

  contrastResetBtn.addEventListener("click", async () => {
    beginLocalChange();
    await saveContrastChoice(null);
    await refreshState();
  });

  pickBtn.addEventListener("click", async () => {
    const tab = await getActiveTab();
    if (!tab?.id || !tab?.url || !matcher.isHttpUrl(tab.url)) return;

    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          if (typeof window.__darkInverterCleanupPicker === "function") {
            window.__darkInverterCleanupPicker();
          }

          const box = document.createElement("div");
          box.id = "dark-inverter-picker-box";
          Object.assign(box.style, {
            position: "fixed",
            pointerEvents: "none",
            zIndex: "2147483646",
            border: "2px solid #4a90d9",
            borderRadius: "2px",
            display: "none",
            boxShadow: "0 0 0 99999px rgba(0,0,0,0.3)",
          });
          document.documentElement.appendChild(box);

          const label = document.createElement("div");
          label.id = "dark-inverter-picker-label";
          label.textContent = "Click to select \u00b7 Esc to cancel";
          Object.assign(label.style, {
            position: "fixed",
            top: "10px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#000",
            color: "#fff",
            padding: "6px 12px",
            borderRadius: "4px",
            zIndex: "2147483647",
            fontFamily: "sans-serif",
            fontSize: "13px",
            pointerEvents: "none",
          });
          document.documentElement.appendChild(label);

          const prevCursor = document.body ? document.body.style.cursor : "";
          if (document.body) document.body.style.cursor = "crosshair";

          let currentTarget = null;
          let lockedTarget = null;
          let lockedSelector = "";
          let chooserBar = null;

          function showPickerNotice(message, isError = false) {
            document.querySelector("[data-dark-inverter-picker-notice]")?.remove();
            const notice = document.createElement("div");
            notice.setAttribute("data-dark-inverter-picker-notice", "");
            notice.setAttribute("role", isError ? "alert" : "status");
            notice.textContent = message;
            Object.assign(notice.style, {
              position: "fixed",
              left: "50%",
              bottom: "16px",
              transform: "translateX(-50%)",
              maxWidth: "calc(100vw - 32px)",
              padding: "10px 14px",
              borderRadius: "6px",
              background: isError ? "#7a2424" : "#1d5e37",
              color: "#fff",
              font: "13px/1.4 system-ui, sans-serif",
              boxShadow: "0 4px 16px rgba(0,0,0,.35)",
              zIndex: "2147483647",
              pointerEvents: "none",
            });
            document.documentElement.appendChild(notice);
            setTimeout(() => notice.remove(), isError ? 7000 : 3000);
          }

          function cleanup() {
            box.remove();
            label.remove();
            if (chooserBar) chooserBar.remove();
            if (document.body) document.body.style.cursor = prevCursor;
            currentTarget = null;
            lockedTarget = null;
            lockedSelector = "";
            chooserBar = null;
            document.removeEventListener("pointerdown", blockPointer, true);
            document.removeEventListener("mousedown", blockPointer, true);
            document.removeEventListener("click", onClick, true);
            document.removeEventListener("mouseover", onHover, true);
            document.removeEventListener("keydown", onKey, true);
            document.removeEventListener("scroll", onScroll, true);
            delete window.__darkInverterCleanupPicker;
          }
          window.__darkInverterCleanupPicker = cleanup;

          function resolvePickTarget(el) {
            if (!el || el === box || el === label) return null;
            if (chooserBar && (el === chooserBar || chooserBar.contains(el))) return null;
            if (el.tagName === "DI-EMOJI" && el.parentElement) return el.parentElement;
            return el;
          }

          function commitPick(action) {
            const selector = lockedSelector;
            const tag = lockedTarget ? lockedTarget.tagName.toLowerCase() : "";
            cleanup();
            if (selector) {
              chrome.runtime.sendMessage(
                {
                  type: "picked",
                  selector,
                  tag,
                  action,
                },
                (res) => {
                  const error =
                    chrome.runtime.lastError?.message ||
                    (res && res.ok ? "" : res?.error || "No response from the extension.");
                  showPickerNotice(
                    error ? `Could not save override: ${error}` : "Override saved.",
                    Boolean(error)
                  );
                }
              );
            }
          }

          function copyLogOnly() {
            cleanup();
            const copy = window.__darkInverterCopyDiagnosticLog;
            if (typeof copy !== "function") {
              showPickerNotice("Could not copy diagnostic log. Reload the tab and try again.", true);
              return;
            }
            Promise.resolve()
              .then(() => copy())
              .then(
                (res) => {
                  if (res && res.ok) {
                    showPickerNotice("Diagnostic log copied.");
                  } else {
                    const detail = res && res.error ? `: ${res.error}` : ".";
                    showPickerNotice(`Could not copy diagnostic log${detail}`, true);
                  }
                },
                (err) => {
                  const detail = err && err.message ? err.message : String(err);
                  showPickerNotice(`Could not copy diagnostic log: ${detail}`, true);
                }
              );
          }

          function showActionChooser(target, selector) {
            lockedTarget = target;
            lockedSelector = selector;
            // Read by content.js (same isolated world) for the diagnostic log
            window.__darkInverterLastPick = selector;
            positionBox(target);
            label.style.display = "none";
            if (document.body) document.body.style.cursor = prevCursor;

            const bar = document.createElement("div");
            bar.id = "dark-inverter-picker-chooser";
            Object.assign(bar.style, {
              position: "fixed",
              top: "12px",
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 10px",
              background: "#181818",
              color: "#fff",
              border: "1px solid #444",
              borderRadius: "8px",
              boxShadow: "0 6px 24px rgba(0,0,0,0.45)",
              zIndex: "2147483647",
              fontFamily: "system-ui, -apple-system, sans-serif",
              fontSize: "12px",
              pointerEvents: "auto",
            });

            const title = document.createElement("span");
            title.textContent = "Fix element:";
            Object.assign(title.style, { color: "#bbb", marginRight: "4px", whiteSpace: "nowrap" });
            bar.appendChild(title);

            const makeActionBtn = (text, tip, bg, onPress) => {
              const b = document.createElement("button");
              b.type = "button";
              b.textContent = text;
              b.title = tip;
              Object.assign(b.style, {
                background: bg,
                color: "#fff",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: "5px",
                padding: "5px 9px",
                fontSize: "12px",
                fontWeight: "500",
                cursor: "pointer",
                whiteSpace: "nowrap",
              });
              b.addEventListener("click", (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                onPress();
              });
              return b;
            };

            bar.appendChild(
              makeActionBtn(
                "1 · Invert",
                "Filter-invert this element (best for dark icons, wordmarks, canvases)",
                "#3b7cc0",
                () => commitPick("invert")
              )
            );
            bar.appendChild(
              makeActionBtn(
                "2 · Keep original",
                "Leave this element's original colors untouched",
                "#333",
                () => commitPick("keep")
              )
            );
            bar.appendChild(
              makeActionBtn(
                "3 · High contrast",
                "Boost text clarity on this element without inverting colors",
                "#2e6b4e",
                () => commitPick("contrast")
              )
            );
            bar.appendChild(
              makeActionBtn(
                "4 · Log only",
                "Save nothing; copy this element's diagnostic log to the clipboard",
                "#5a4a8a",
                copyLogOnly
              )
            );
            bar.appendChild(
              makeActionBtn("Cancel", "Cancel (Esc)", "transparent", () => cleanup())
            );

            chooserBar = bar;
            document.documentElement.appendChild(bar);
          }

          // Selectors are built per root: inside a web component the part for the shadow tree is joined
          // to its host's selector with " >>> " (see site-matcher.js splitDeepSelector).
          const MAX_SELECTOR = 512;
          const STABLE_ATTRS = ["data-testid", "data-test-id", "data-qa", "data-cy", "aria-label", "name", "role"];

          function deepElementFromPoint(x, y) {
            let el = document.elementFromPoint(x, y);
            for (let depth = 0; el && depth < 8; depth++) {
              let sr = null;
              try {
                sr = chrome.dom && chrome.dom.openOrClosedShadowRoot ? chrome.dom.openOrClosedShadowRoot(el) : el.shadowRoot;
              } catch {
                sr = el.shadowRoot;
              }
              if (!sr || typeof sr.elementFromPoint !== "function") break;
              const inner = sr.elementFromPoint(x, y);
              if (!inner || inner === el) break;
              el = inner;
            }
            return el;
          }

          function isUniqueIn(root, sel, targetEl) {
            if (!sel || sel.length > MAX_SELECTOR) return false;
            try {
              const matches = root.querySelectorAll(sel);
              return matches.length === 1 && matches[0] === targetEl;
            } catch {
              return false;
            }
          }

          // Hashed / state classes ("css-1x2y3z", "sc-AxjAm", "is-active") break on the next deploy or click
          function isStableClass(cls) {
            if (!cls || cls.length > 40) return false;
            if (/^(?:is|has)-|(?:^|-)(?:active|hover|focus|open|selected|visible|hidden|loading)$/.test(cls)) return false;
            if (/^(?:css|sc|jsx|emotion|styled|svelte)-|__[a-z0-9]{5,}$|_[a-z0-9]{5,}$/i.test(cls)) return false;
            const digits = (cls.match(/[0-9]/g) || []).length;
            return digits <= 2;
          }

          function stableAttrPart(el) {
            for (const name of STABLE_ATTRS) {
              const value = el.getAttribute(name);
              if (value && value.length <= 80) return `${el.tagName.toLowerCase()}[${name}="${CSS.escape(value)}"]`;
            }
            return "";
          }

          /** Unique selector for targetEl within its own root (document or shadow root). */
          function buildLocalSelector(targetEl, root) {
            const isDocRoot = root === document;
            if (targetEl.id && isUniqueIn(root, `#${CSS.escape(targetEl.id)}`, targetEl)) return `#${CSS.escape(targetEl.id)}`;
            const ownAttr = stableAttrPart(targetEl);
            if (ownAttr && isUniqueIn(root, ownAttr, targetEl)) return ownAttr;
            const parts = [];
            let el = targetEl;
            while (el && !(isDocRoot && (el === document.body || el === document.documentElement))) {
              if (el !== targetEl && el.id && isUniqueIn(root, `#${CSS.escape(el.id)}`, el)) {
                parts.unshift(`#${CSS.escape(el.id)}`);
                break;
              }
              let part = stableAttrPart(el) || el.tagName.toLowerCase();
              if (part === el.tagName.toLowerCase()) {
                const cls = Array.from(el.classList).find(isStableClass);
                if (cls) part += "." + CSS.escape(cls);
              }
              const parent = el.parentElement;
              if (parent) {
                const siblings = Array.from(parent.children).filter((c) => c.tagName === el.tagName);
                if (siblings.length > 1 && !isUniqueIn(parent, `:scope > ${part}`, el)) {
                  part += `:nth-of-type(${siblings.indexOf(el) + 1})`;
                }
              }
              parts.unshift(part);
              const candidate = parts.join(" > ");
              if (isUniqueIn(root, candidate, targetEl)) return candidate;
              el = parent;
            }
            const full = parts.join(" > ");
            return isDocRoot && !isUniqueIn(root, full, targetEl) && document.body && targetEl !== document.body
              ? `body > ${full}`
              : full;
          }

          function getSelector(targetEl) {
            const segments = [];
            let el = targetEl;
            for (let hops = 0; el && hops < 9; hops++) {
              const root = el.getRootNode();
              segments.unshift(buildLocalSelector(el, root === document || !root.host ? document : root));
              if (root === document || !root.host) break;
              el = root.host;
            }
            const selector = segments.join(" >>> ");
            return selector && selector.length <= MAX_SELECTOR ? selector : "";
          }

          function positionBox(target) {
            const r = target.getBoundingClientRect();
            box.style.display = "block";
            box.style.top = r.top + "px";
            box.style.left = r.left + "px";
            box.style.width = r.width + "px";
            box.style.height = r.height + "px";
          }

          const blockPointer = (e) => {
            if (chooserBar && chooserBar.contains(e.target)) return;
            e.preventDefault();
            e.stopPropagation();
          };

          const onHover = (e) => {
            if (lockedTarget) return;
            const target = resolvePickTarget(deepElementFromPoint(e.clientX, e.clientY));
            if (!target) return;
            currentTarget = target;
            positionBox(target);
          };

          const onScroll = () => {
            const activeTarget = lockedTarget || currentTarget;
            if (!activeTarget) return;
            positionBox(activeTarget);
          };

          const onClick = (e) => {
            if (chooserBar && chooserBar.contains(e.target)) return;
            e.preventDefault();
            e.stopPropagation();
            if (lockedTarget) {
              cleanup();
              return;
            }
            const target = resolvePickTarget(deepElementFromPoint(e.clientX, e.clientY));
            if (!target) return;
            const selector = getSelector(target);
            if (!selector) {
              cleanup();
              showPickerNotice("Could not build a stable selector for that element.", true);
              return;
            }
            showActionChooser(target, selector);
          };

          const onKey = (e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              cleanup();
              return;
            }
            if (!lockedTarget) return;
            if (e.key === "1") { e.preventDefault(); e.stopPropagation(); commitPick("invert"); }
            else if (e.key === "2") { e.preventDefault(); e.stopPropagation(); commitPick("keep"); }
            else if (e.key === "3") { e.preventDefault(); e.stopPropagation(); commitPick("contrast"); }
            else if (e.key === "4") { e.preventDefault(); e.stopPropagation(); copyLogOnly(); }
          };

          document.addEventListener("pointerdown", blockPointer, true);
          document.addEventListener("mousedown", blockPointer, true);
          document.addEventListener("click", onClick, true);
          document.addEventListener("mouseover", onHover, true);
          document.addEventListener("keydown", onKey, true);
          document.addEventListener("scroll", onScroll, true);
        },
      });
      window.close();
    } catch {
      setRuleHint("Cannot pick elements on this page");
    }
  });

  diagBtn.addEventListener("click", async () => {
    if (diagBtn.disabled) return;
    const tab = await getActiveTab();
    if (!tab?.id || !tab?.url || !matcher.isHttpUrl(tab.url)) return;
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { type: "diagnose" });
      if (!res || !res.ok) throw new Error(res?.error || "no response");
      await navigator.clipboard.writeText(res.text);
      setRuleHint("Diagnostic log copied. Paste it into an issue or AI chat.");
    } catch {
      setRuleHint("Couldn't build a log here. Turn the site on and reload the tab first.");
    }
  });

  problemsLineBtn.addEventListener("click", () => {
    openOptionsAt("problems");
  });

  updateLineBtn.addEventListener("click", () => {
    openOptionsAt("updates");
  });

  manageBtn.addEventListener("click", async () => {
    await chrome.runtime.openOptionsPage();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (
      changes.darkSites ||
      changes.contrastLevel ||
      changes.overrides ||
      changes.overrideStatus ||
      changes.healthLog ||
      changes.updateCache ||
      changes.updateAvailableVersion ||
      changes.updatePrefs
    ) {
      scheduleRefresh(150);
    }
  });

  refreshState();
})();
