# AGENTS.md

Guidance for AI coding agents (Codex, Claude Code, Cursor, Copilot, etc.) working in this repository.

## Project constraints

- Chrome/Brave **Manifest V3** extension: **zero dependencies, no build step, pure vanilla JS/HTML/CSS**. Files are loaded exactly as they sit in the repo root.
- **Do not commit test suites, package manifests, or other tooling.** The maintainer has asked for these to stay out of PRs. Keep any throwaway test harness outside the repo.
- PRs must **disclose AI assistance**. The README also carries an AI-generated warning banner.
- UI code renders with `textContent` only. There is no `innerHTML` anywhere; keep it that way.

## UI work: popup and Options

`popup.html` (fixed 210px, borderless compact controls) and `options.html` (fluid, two-column) are hand-written single-file pages. Before changing either, load the **`frontend-design`** skill; load **`modern-web`** when the change touches platform APIs, performance, or accessibility semantics. Both pages share one design system:

- **Tokens by role, in both `:root` blocks.** Shared core, same value in both pages: `--bg`, `--fg`, `--muted`, `--surface`, `--accent`, `--accent-fill`, `--track-off`, `--track-on`, `--knob`, `--on-accent`, `--hover`. Options adds the roles its surfaces need: `--input-bg`, `--border`, `--border-subtle`, `--accent-fill-hover`, `--accent-soft`, `--danger`, `--danger-soft`. Add a role to both `:root` blocks when both pages need it; never a one-off hex inside a rule.
- **Contrast floors:** body text ≥ 4.5:1, large text ≥ 3:1, control borders and toggle tracks ≥ 3:1 — in light *and* dark. Measure instead of trusting existing values (white on the `#4a90d9` fill is 3.34:1; borders and off-tracks sit near 1.6:1). Darken a fill before placing small text on it.
- **One switch geometry.** A toggle must look the same in popup and Options: same track radius, knob shape, and travel. Do not let the two pages drift into different switch designs.
- **Long selectors/patterns** wrap with `overflow-wrap: anywhere`, never `word-break: break-all`, which splits words mid-token and reads as missing text.
- **States:** default, hover, `:focus-visible`, active, disabled for every control. Wrap any new transition in a `prefers-reduced-motion` guard.
- **Forced colors (Windows High Contrast):** a state shown only by a background fill disappears there. Add any new switch, selected state or fill-only button to the `@media (forced-colors: active)` block in both pages.
- **Keyboard focus survives re-renders:** Options rebuilds its lists on every storage change. Give each rebuilt control a `data-focus-key` (and `data-focus-kind` inside a `[data-row]`) so `captureFocus` / `restoreFocus` in `options.js` can put focus back.
- **Verify rendered, not read:** popup at 210px; Options at 320px, 768px, and a wide window; light and dark; tab through the page. Report what you saw.

## Visual ground truth: native dark vs. Dark Inverter

Don't treat theming as a vague "make it dark or light" task, and don't over-engineer hacks to perfect every site on Earth. Evaluate changes against **dual-theme reference sites** (sites with both a native light and a native dark mode):

1. Open the site's **native dark mode** as the ground-truth reference.
2. Open the site's **native light mode** with **Dark Inverter** enabled (`Dynamic` mode).
3. Compare the two across the **four core element classes** and fix concrete divergences:
   - **States:** Check default, hover, selected/active, focus-visible, and disabled — plus before/after each transition (hover on and off, selected and unselected, menu closed and open, scroll top and mid-page). A surface that is fine at rest can hide an icon or label once hovered or selected; measure against the actual state background (including gradients) and confirm the element was visible before *and* after. On scroll-heavy sites, scroll and verify theme markers, injected styles, and contrast counts stay stable.
   - **Text:** Must meet the active contrast level (AA 4.5 / 3.0 large; AAA 7.0 / 4.5 large), with muted labels and placeholders still legible. Measure translucent text composited over its background. Leave text painted directly over images/video untouched (media-aware hit-test).
   - **Icons:** Distinguish how icons are built:
     - *Vector / CSS-variable icons* (inline `<svg>`, icon fonts): recolor via CSS variables, CSS rules, and SVG presentation attributes (`fill`, `stroke`, `stop-color`, `flood-color`).
     - *Monochrome raster / wordmark icons* (PNG sprites, black `<img src="*.svg">`): CSS color parsing can't reach pixels; invert with `filter: invert(1) hue-rotate(180deg)` (the filter Wikipedia uses natively on `.skin-invert`).
     - *Colorful brand marks & color swatches:* leave untouched.
   - **Video:** Never recolor or double-invert `<video>`, player containers/HUDs (`.html5-video-player`, `.ytp-*`, `.video-js`, etc.), or fullscreen top-layer players. Fixed dialogs, consent banners, and `<dialog>.showModal()` / `:popover-open` overlays must stay visible and centered (#6).
   - **Images:** Photos, thumbnails, avatars, and full-color illustrations keep their original colors. Only monochrome icons/wordmarks/sprites invert.

### Reference site behaviors

- **YouTube:** Red play button identical in both modes; only the `YouTube` / `Premium` wordmark flips via CSS variables / SVG color. Video surfaces, player chrome (`.ytp-*`), and hover-preview controls over thumbnails must not be recolored. Native dark signal: `html[dark]`.
- **Wikipedia:** 3D globe and article photos stay uninverted; monochrome wordmarks and UI icons flip via `filter: invert(1) hue-rotate(180deg)` (`.skin-invert`). Native dark signal: `html.skin-theme-clientpref-night`.
- **Reddit (`shreddit-*`):** Deeply nested Web Components with shared `adoptedStyleSheets` and low-alpha translucent borders (`rgba(255,255,255,0.1)` / `rgba(0,0,0,0.1)`) that act as relative overlays, not solid colors. Native dark signal: `html.theme-dark`.
- **Google Drive:** Material 3 `--gm3-sys-color-*-container` tokens are surfaces and `--ws-sys-color-genai-muted-gradient*` tokens paint backgrounds; `color-engine.js` classifies names containing `container`/`gradient` as `bg` while `on-*` partners stay text. Selected layout toggles/sidebar items must keep their icon visible against the selected pill, and "Ask Gemini" must stay legible at rest and over its hover gradient. Verified 2026-12.
- **Google Docs:** Document body is an HTML5 `<canvas>`; toolbar icons are dark PNG sprite sheets (filter-inverted via `site-fixes.js`). Masked icons (`.docs-icon-masked-image`) paint via `mask-image` + `background-color`, which Dynamic rewrites to a light glyph — do not filter-invert them (only `.docs-icon-img:not(.docs-icon-masked-image)`); `.docs-icon` stays in `noCounterInvert` for Invert mode. Color swatches and `.cell-input` keep their authored inline colors.
- **itch.io:** Scrolling toggles `body.disable_hover` and `html[style*="scroll-padding-top"]`; neither is a theme change. The theme observer ignores non-thematic class/style mutations, and viewport-sampled detection temporarily suspends rewritten cross-origin `USER` CSS (`itch.io/main.css`) so Dark Inverter's own dark injection cannot make a light page look natively dark; `detectTargetThemeClean()` serializes concurrent detections and waits for pending external CSS fetches, while `background.js` mirrors injected CSS handles into `chrome.storage.session` (globally unique handles, cleared before awaits on navigation) so a restarted service worker can still remove `USER` CSS. DCL only rescans stylesheets and load uses `skipUnchanged`; never re-run clean detection at load (suspending/re-injecting `USER` CSS after paint visibly flickers). Preserve hover-card button labels/icons: external CSS with `forceImportant` may re-emit only cascade-reset color values (`isCascadeResetColorValue`), not arbitrary unchanged declarations that override the page's hover rules. Verify scroll stability, hover-card white button text/border on the dark popup, and theme-switch transitions. Verified 2026-12.
- **artificialanalysis.ai:** Next.js/Tailwind page with 2 inline `<style>` (45/91 rules), a same-origin 6394-rule stylesheet, 6 document `adoptedStyleSheets`, 220 `<svg>` (99 with no `fill`, 423 SVG color-attribute matches). Dynamic dark gives `html/body rgb(19, 19, 19)` and ~75-77 contrast marks (~2787 elements). Warm DCL is typically ~350-380ms base and ~790-900ms extension; extension JS is ~350-380ms total, mostly CSSOM serialization/transform (~75ms), clean detection (~60-80ms), default-black SVG style recalc (~40ms), and auto-contrast. Keep performance work generic: `parseColor` cache and non-color declaration bailout in `color-engine.js`; cached computed styles/background chains and attribute-based SVG size fast path in `dynamic-engine.js`; mask-before-geometry/closest checks; case-sensitive `FLOATING_SELECTOR` (case-insensitive class matching was ~7x slower); startup `skipUnchanged`; ignore our own `data-dark-inverter*` attribute mutations in the DOM observer. Cold-cache first load can record an unstyled body-margin `v=1` shift before page CSS; warm loads keep page hydration/font shifts (~0.0103/0.0107) plus the header 0.0016 shift. Verified 2026-12.
- **Fandom:** Inline SVG `fill`/`stroke` presentation attributes and brand wordmarks (`site-fixes.js` protects brand SVG sprites).
- **One-off quirks:** Keep generic rules simple. Prefer **Element Overrides** or small bundled entries in `site-fixes.js` over brittle site-specific heuristics in the core engine.

## Git

- Branch new work from `main` and open PRs against `main`.
- Some files have CRLF line endings; use `git diff --ignore-cr-at-eol` to see real changes. Don't churn line endings in unrelated lines.

## Running / debugging

There is no build, lint, or test command.

- Load the repo folder as an unpacked extension (`chrome://extensions` or `brave://extensions` → Developer mode → **Load unpacked**). After editing, click reload on the extension card, then reload the target tab.
- Background logs: Extensions → Inspect views → **service worker**. Content-script logs appear in the page's DevTools console.
- Toggle the current site with the popup or `Alt+Shift+D`.
- The pure modules (`site-matcher.js`, `site-fixes.js`, `color-engine.js`, `dom-processor.js`, `dynamic-engine.js`, `icon-classifier.js`) export via `module.exports` when `module` exists and via `globalThis.DarkInverter*` otherwise, so they can be exercised by an out-of-repo harness.

## Architecture

### No static content scripts; everything is registered at runtime
`manifest.json` declares no `content_scripts`. `background.js` (service worker; `importScripts("site-matcher.js")`) reads `darkSites` from `chrome.storage.local` and calls `chrome.scripting.registerContentScripts`. Up to three script sets, all at `document_start`, top frame only (`allFrames: false`):

- **`dark-inverter-preload`**: `dark-mode.css` + `preload.js` + `CONTENT_JS_FILES`. For exact-match dark-target patterns with no `excludes`, port, query, hash, or `mode: "light"`. `preload.js` sets `data-dark-inverter-preload="on"` synchronously to prevent a white flash.
- **`dark-inverter-conditional`**: `dark-mode.css` + `CONTENT_JS_FILES`, no preload shield. For wildcard/query/hash/port/IPv6/excluded/`mode: "light"` patterns; `content.js` decides at runtime whether the URL matches.
- **`dark-inverter-page-hook`**: `page-hook.js` in `world: "MAIN"`. Payload-free notifier for CSSOM mutations (`insertRule`, `replaceSync`, `replace`), `adoptedStyleSheets` assignments/ObservableArray mutators, and `attachShadow`.

`site-matcher.js` `buildRegistrationPlan()` splits patterns across these sets. Registration is serialized through a promise queue, with a per-pattern non-persistent probe fallback if bulk registration fails. The installed plan key (prefixed with the manifest version) is mirrored in `chrome.storage.session` (`diInstalledPlanKey`) so a worker restart does not force a full re-register; `darkSites` edits that change only `contrast`/`detect`/tags still sync tabs without re-registering scripts. To change the content-script file list, edit `CONTENT_JS_FILES` in `background.js`.

### Shared modules via globals (load order matters)
1. `site-matcher.js` → `DarkInverterMatcher`
2. `site-fixes.js` → `DarkInverterSiteFixes`
3. `color-engine.js` → `DarkInverterColor`
4. `dom-processor.js` → `DarkInverterDom`
5. `dynamic-engine.js` → `DarkInverterDynamic`
6. `icon-classifier.js` → `DarkInverterIcons`
7. `content.js` (top-frame coordinator)

`popup.html` and `options.html` load `site-matcher.js` directly so pattern validation and normalization are shared across background, content scripts, and UI. The popup also loads `color-engine.js`: its clarity preview calls the engine's real `ensureContrast()` on a sample text color, so the "Base → Clarity" rows show the color the guard would actually produce for the selected ratio and target theme. Keep the preview math in the engine — don't approximate it with CSS filters or a second contrast implementation.

### Engines, gating, and contrast guard (`content.js`)
- **Theme detection (`dom-processor.js` `detectPageTheme`)**: bundled site `darkHint` → `html`/`body` theme attributes/classes → `<meta name="color-scheme" i>` → computed `color-scheme` (with OS dark check) → 4×4 shadow-piercing `elementFromPoint` luminance grid. With `detect: true` (default), pages already in the target theme are skipped. Users can toggle "Skip if already dark/light" per site, or use `mode: "light"` to flip a dark site to light.
- **Dynamic (default; `mode: "dynamic"` or `"light"`)**:
  - `dynamic-engine.js` reads same-origin `<style>`/`<link>` via CSSOM (incl. `@import`), cross-origin `<link>` sheets via the background `theme-external-css` handler (which fetches, transforms via `color-engine.js`, and injects into `origin: "USER"` with forced `!important` inside `background.js` — raw cross-origin CSS never enters the content script or page DOM), and `document`/`ShadowRoot` `adoptedStyleSheets` (a shared per-source override `CSSStyleSheet` spliced right after each source). When detection falls back to the viewport luminance grid, `detectTargetThemeClean()` / `suspendInjectedCssForDetection()` temporarily remove those injected `USER` sheets so they cannot be sampled as page paint; an unchanged verdict must re-inject them via `rescanStylesheets`.
  - Colors are rewritten by `color-engine.js` (hex, `rgb`/`hsl`/`oklab`/`oklch`, CSS Color 4 `none`, CSS Nesting, `@media`/`@container` range queries, `var(--x, fallback)`, custom properties including surface roles for `*-container` and `*gradient*` names, relative translucent overlays, scrim preservation, a dedicated `shadow` role). `transformSingleDeclaration` must bail out before value parsing for non-color/non-custom properties, and `parseColor` caches normalized results; keep those fast paths for large Tailwind-style sheets. When `forceImportant` emits unchanged custom properties for cross-origin `USER` CSS, limit it to cascade-reset values or hover state colors get stuck.
  - The theme recheck observer (`content.js`) watches theme-related attributes plus `class`/`style` with `attributeOldValue`; only added/removed theme class tokens or changed color/background/custom-property declarations schedule a recheck. Unrelated hover/scroll churn must not trigger redetection.
  - Inline `style` colors and SVG presentation attributes (`fill`, `stroke`, `stop-color`, `flood-color`) are rewritten reversibly. `rewriteSvgAttributes` trusts explicit pixel `width`/`height` attributes up to the icon limit instead of forcing layout; `runAutoContrast` caches per-pass computed styles and ancestor background chains; `detectPageTheme` caches computed styles/backgrounds/rects across its 4×4 grid. Don't add per-element geometry reads before cached style/mask checks, and don't react to our own `data-dark-inverter*` marker attribute mutations.
  - `icon-classifier.js` (`smartIcons` toggle) classifies loaded small icons (`<= 64×64` or thin `<= 8px`; requires `complete && naturalWidth > 0`) by sampling pixels in-page first (canvas for same-origin/CORS images, bounded streaming `fetch` for same-origin SVGs), falling back to `fetch-image` only for cross-origin no-CORS assets, and marks dark monochrome glyphs on darkened surfaces with `data-dark-inverter-img="invert"`. The same-origin fetch caps bytes (`content-length` + reader) and cancels the body on early returns; `data:` scheme checks are case-insensitive.
  - Diagnostic report (`buildDiagnosticReport`) strips queries/fragments from absolute, root-relative and CSS `url(...)` references, and omits page-text/sensitive opening-tag attributes (`value`, `alt`, `title`, `placeholder`, `aria-label`, `nonce`, `srcdoc`, `integrity`, token-like names) so copied logs do not leak tokens or page text. Preserve this redaction when touching diagnostics or the picker's "Log only" path.
  - Dynamic element overrides filter the selected element and apply the same filter to nested media so the filters cancel; keep `keep` and `contrast` rules present in both document and shadow-root override sheets.
  - Settings syncs skip stylesheet rescans unless the target theme or contrast target changes. Do not add a full-document icon rescan to every storage sync; DOM mutations and icon/theme changes schedule the necessary scans.
- **Invert (fallback; `mode: "invert"`)**:
  - `dark-mode.css` applies `filter: invert(100%) hue-rotate(180deg)` on `html` (not `body`, so `position: fixed` dialogs stay pinned, #6) and handles top-layer `dialog:modal`, `:popover-open`, `:fullscreen` (incl. `body:fullscreen`).
  - Media, video players, `url()` backgrounds, and `<di-emoji>` wrappers are counter-inverted. When `invertSkipped` is true, Invert mode leaves the DOM untouched.
  - `dark-mode.css` must work before JavaScript at `document_start`, so its player selectors cannot rely on JS-added markers or generated CSS; keep its repeated static lists aligned with `dom-processor.js`.
- **Auto-Contrast Guard (`contrastLevel`: `"off" | "AA" | "AAA"`, default `"AAA"`)**: batched read-then-write passes in `dynamic-engine.js` with size-aware WCAG targets, mid-luminance background nudging, and media-aware `elementsFromPoint` hit-testing.
- **Clean teardown:** State lives on `<html>` and elements as `data-dark-inverter*` attributes (`-preload`, `-source`, `-dynamic`, `-override`, `-bg`, `-contrast`, `-emoji`, `-shadow`, `-img`, `-fill`/`-stroke`/`-stop-color`/`-flood-color`, `-fixes`). Disabling or skipping must remove all of them and restore contrast fixes *before* inline styles.

### Storage (`chrome.storage.local`)
- **`darkSites`**: array of `{ pattern, tags, mode, detect, contrast, excludes }`. `mode`: `"dynamic" | "invert" | "light"`; `detect`: boolean, default `true`; `contrast`: `null` (inherit) or `"off" | "AA" | "AAA" | number` 3..18. Always pass through `site-matcher.js` normalizers.
- **`overrides`**: `{ [origin]: [{ selector, tag, action, enabled }] }` (`selector` may cross shadow roots as `host >>> inner`, see `site-matcher.js` `splitDeepSelector`; Options can export/import sites + overrides as JSON via `buildSettingsExport` / `parseSettingsImport` / `mergeSettingsImport`, add-only), from the element picker (`picked` message; `action`: `"invert" | "keep" | "contrast"`) or Options.
- Override writes must go through the background `override-mutate` message and shared `site-matcher.js` helpers; do not add direct read-modify-write storage paths, which can overwrite concurrent picker/Options changes. If that message fails in transit (closed port / restarted service worker), reconcile against stored `overrides` instead of reporting failure, and only resend operations that are safe to repeat (`remove` and the enabled toggle); a repeated add/rename/import produces false errors.
- **`contrastLevel`**: `"off" | "AA" | "AAA" | number` (legacy `autoContrast: false` migrates to `"off"`; default `"AAA"`).
- **`smartIcons`**: boolean, default `true`.
- **`updateLog`**: every write (update check, version migration, clear) must go through `mutateStoredUpdateLog()` so an in-flight check cannot re-add entries the user just cleared. GitHub release responses are bounded by `MAX_UPDATE_RESPONSE_BYTES`.

`background.js` listens to `storage.onChanged` to re-register scripts and push `{ type: "sync" }` to tabs.

### Messages
- `theme-external-css` (content → background): fetches cross-origin CSS (`text/css`, 1.5 MB cap, 40-entry LRU), transforms it inside `background.js` with `color-engine.js` (`forceImportant: true`), injects it via `chrome.scripting.insertCSS` (`origin: "USER"`) into the top frame, and returns an opaque `{ ok, handle }`. Raw cross-origin CSS never enters the content script. It re-checks that the tab is still on the requesting document (hash ignored) before and after `insertCSS`; if navigation raced the fetch, it skips/removes the style and returns an error. Handles are mirrored to `chrome.storage.session` for worker restarts, and a teardown that wins a race against the mirror write removes the key afterwards.
- `remove-external-css` (content → background): revokes a previously injected top-frame handle owned by `sender.tab.id` (stays allowed after disable so teardown can revoke it).
- `fetch-image` (content → background): proxies small cross-origin images for pixel classification (`IMAGE_TYPES` allowlist, 512 KB cap, honors `Cross-Origin-Resource-Policy`).
- `picked` (content → background): saves an element override.
- `override-mutate` (Options/content → background): serializes override add/update/remove/clear/import operations to avoid lost updates. Extension pages can manage any key; content scripts are scoped to their own top-frame origin and cannot `merge`.
- `health-clear` / `update-check` (Options → background): restricted to extension-page senders (`isExtensionPageSender`).
- `sync` (background → content): re-applies settings in the tab.
- `page-state` (popup → content): reports current mode/skip state.
- `override-stats` (popup → content): on-demand override match counts.
- `override-add` / `override-remove` / `override-test` / `override-list` (extension page → content): add/remove/test/list element overrides for the page origin.

### Agent testing / real-site verification
- **Element-picker regression gate (mandatory before merging picker/override changes):** Use a real browser with the unpacked extension on a disposable HTTP test page. Start Pick element from the popup, verify hover highlighting and chooser selection, save an action, and confirm the exact selector/action is persisted and applied. Remove that saved override from Options and confirm storage is cleared and the page's override marker/effect is gone. Also cancel with Escape and confirm the overlay, chooser, temporary cursor state, and picker globals are cleaned up. Verify save failures are visible in-page, not only in the console. Exercise a shadow-root selector when changing deep-selector behavior. Keep the harness outside the repository; do not add test tooling or dependencies.
- **Picker "4 · Log only":** Must copy the same diagnostic report (`# Dark Inverter diagnostic log`, including the `Last picked element:` block for the selected selector) to the clipboard without saving an override, then show a visible in-page status notice and clean up the picker. Verify the clipboard text itself, not just the notice. If the copy helper is unavailable or clipboard access fails, show a visible `role="alert"` error in-page; do not close silently. Also verify pressing `4` follows the same path.
- **State-change visual checks:** For hover/selection/scroll bugs, capture both sides of the transition (before hover -> hovered, unselected -> selected, scroll top -> scrolled) with real pointer/wheel input, measure computed background/foreground/icon contrast and `filter`, and inspect the screenshot so a merely computed-but-invisible element cannot pass. When a logged-in real page cannot be reloaded with new code, exercise it on a synthetic page served at the real hostname (CDP request interception) using the page's actual token names and state classes.
- **Theme recheck / injected CSS:** When touching theme observers or cross-origin CSS, load a site with a cross-origin rewritten sheet, scroll through hover/scroll class churn, and confirm `data-dark-inverter-dynamic`, computed colors, and contrast-mark counts do not flip. Then toggle the page's declarative theme signal (e.g. `html.dark` / `html.theme-dark`) off and back on and verify skip/active transitions still work and injected CSS is re-applied after an unchanged verdict.
- Real Reddit (`shreddit-*`) is usually native-dark (`html.theme-dark`), so Dark Inverter skips when `detect` is on. To exercise Dynamic on real Reddit, temporarily switch the page to light (`theme-light` / light `color-scheme`) and restore after; Reddit blocks headless browsers.
- **itch.io flicker/first paint:** In a fresh profile, navigate repeatedly and log `data-dark-inverter-dynamic`, `data-dark-inverter-preload`, computed `html/body` background and contrast marks in `requestAnimationFrame` and at DCL/load. Pass means `dark` is applied with marks before `first-paint` and no measured light background/`skip` frame ever paints; a boot snapshot taken at `document_start` before the extension applies is not a render. Check the hover-card `.popup_details.visible .game_recommendations .button` has white text/border on the dark popup after real mouse hover.
- **artificialanalysis.ai profile:** Fresh profile seeded with `dynamic`/`detect: true`, warm cache. Expect `data-dark-inverter-dynamic="dark"`, `html/body` rgb(19, 19, 19), ~75-77 contrast marks and ~2787 elements. Profile with CDP `Profiler` across a full navigation; keep extension CPU in the ~350-400ms range and watch for redundant post-DCL `refreshInternal` loops. Use fresh profiles after extension edits (reused profiles can serve stale content/SW code); the compare harness ends in baseline light config, so re-seed before profiling.
- #29 (resolved 2026-12, commit `302eec9`): a saved deep shadow-DOM override (`host >>> inner`) now auto-applies after reload and to shadow roots attached or loaded lazily; re-verify with the out-of-repo shadow-DOM harness when touching override/shadow-root apply timing.

### Security-sensitive code (do not regress)
- **`theme-external-css` / `fetch-image` proxies in `background.js`**:
  - Require `sender.frameId === 0` and validate `sender.url` origin against `sender.tab.url` on saved Dynamic/Light-mode sites.
  - Refuse every redirect (`fetchWithoutRedirects`): `redirect: "manual"` yields an opaque `opaqueredirect` with no readable `Location`, so a hop can never be vetted before it is sent, and `follow` would send it first (blind SSRF).
  - Honor `Cross-Origin-Resource-Policy` (`same-origin` / `same-site`) on every fetch *and* on `cssCache` hits (re-evaluate the cached CORP directive against the requesting tab; never treat it as a URL property). `same-site` compares `matcher.getRegistrableSite()` from `site-matcher.js` (expanded multi-part suffix set plus a conservative ccTLD-category fallback). Do not reintroduce a duplicate suffix list in `background.js`.
  - Block loopback, private, link-local, multicast, and reserved IPv4/IPv6 ranges (including Teredo, deprecated site-local `fec0::/10`, benchmark/doc ranges), trailing-dot hosts (`localhost.`), `.local`/`.internal`, LAN suffixes (`.lan`, `.home.arpa`, `.localdomain`, `.intranet`, `.corp`, `.home`, `.private`), single-label intranet hostnames, embedded IPv4 DNS labels, known wildcard/rebinding DNS suffixes (`nip.io`, `sslip.io`, `localtest.me`, `lvh.me`, etc.), and cross-host cloud metadata endpoints even from private tabs. Browser fetch cannot resolve/check arbitrary custom DNS answers; do not weaken these guards.
  - Cross-origin stylesheet text must never enter the content script or page-readable DOM (`<style>`, adopted sheets, attributes); fetch, transform, and inject it inside `background.js` via `chrome.scripting.insertCSS` (`origin: "USER"`), returning only an opaque handle.
  - Never serve or cache private/loopback CSS across public tabs (`cssCache` checks `finalUrl` and skips caching/reads for private tabs).
  - Use `credentials: "omit"`, strict MIME checks, streamed byte caps, and cancel response bodies on early returns.
- **Message senders**: `background.js` and `content.js` reject runtime messages whose `sender.id !== chrome.runtime.id` before dispatch. Extension-only handlers additionally use `isExtensionPageSender`, and page handlers validate the top-frame URL; keep those checks on new messages and validate payload shapes.
- **Pattern validation**: iterative glob, no regex backtracking; rejects `sub.*.com` and invalid IPv4 octets; supports bracketed IPv6 hosts.
- **`tabs.onUpdated`**: clears navigation-scoped state (`syncedTabUrls`, injected external CSS handles including session mirrors) synchronously before any await on `status === "loading"` so a new document's `document_start` requests are not dropped; ignores unrelated changeInfo events.
- `site-matcher.js` caches normalized site arrays by identity. Treat arrays passed to its matching helpers as immutable; create a new array for storage updates rather than mutating a cached array in place.
