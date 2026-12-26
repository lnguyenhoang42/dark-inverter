[![stable](https://img.shields.io/github/v/release/lnguyenhoang42/dark-inverter?filter=!*-*&label=stable)](https://github.com/lnguyenhoang42/dark-inverter/releases/latest)
[![pre-release](https://img.shields.io/github/v/release/lnguyenhoang42/dark-inverter?include_prereleases&filter=!*-*&label=pre-release)](https://github.com/lnguyenhoang42/dark-inverter/releases)
# dark-inverter

> [!WARNING]
> This extension was generated using AI-assisted tool. While functional, please review the code thoroughly before use and test extensively in your environment.

Switch any site's theme cleanly with one click — powered by a semantic **Dynamic CSS Color Engine** (default) with an optional **Invert** filter fallback.

---

## What's new in 2.3.2

- **Popup clarity slider markers:** AA and AAA threshold lines and labels now sit inside the clarity slider track.
- **Settings-style per-site clarity:** the site editor's **Clarity for this site** control now uses the same **Global / Off / AA / AAA** presets, 3:1–18:1 slider, readout, and AA/AAA marks as Settings → Contrast guard.
- **Per-override scope and exceptions:** every element override can now get its own scope pattern and **Except** chips without affecting the other overrides on that site. Rows are grouped by scope, and a moved override follows the site rule that covers it (including Include patterns).
- **Folder drag sorting and remembered Library selection:** drag folders by their hover grip to reorder them, drag a site onto a folder to move it, and Options remembers the last selected rail view or folder (falling back to All sites if a remembered folder was deleted).
- **Include patterns and chip inputs:** Tag, Include, and Exclude fields (and override Except fields) now use removable chips — press Enter or comma to add one. **Include** lets one site rule cover extra patterns or subdomains, such as `drive.google.com` with `docs.google.com` and `translate.google.com`, sharing its mode, clarity, toggle, and exclusions. Library cards hide a leading `https://` from saved patterns for compact display while copy, edit, and export keep the full stored URL.
- **React-hydration-safe Dynamic mode and Fandom contrast:** document-level Dynamic CSS now uses constructed adopted stylesheets instead of inserting `<style>` nodes into the page, so React hydration keeps matching, and Fandom wikis get a dimmed wallpaper with readable header text in dark mode.
- **Library fixes:** the override enable switch no longer overlaps **Rename**, and narrow layouts wrap override actions cleanly.

## What's new in 2.3.1

- **Removed the page testing bridge:** the Options toggle, stored preference, and page-facing `dark-inverter:command` event are gone. Overrides are managed from the element picker and Options only.
- **Hardened cross-origin theming:** cross-origin stylesheets are now fetched, color-rewritten, and applied entirely inside the background worker with `chrome.scripting.insertCSS` (user origin). Raw cross-origin CSS never enters the content script or the page DOM/CSSOM. Fetches refuse redirects, honor `Cross-Origin-Resource-Policy`, and block wildcard-DNS loopback services and embedded-IPv4 address tricks.
- **Faster, quieter Smart Icon sampling:** loaded same-origin and CORS-enabled cross-origin images are sampled in-page without extra requests; images that have not loaded yet wait for `load`, and broken or blocked images are skipped.

## What's new in 2.3.0

- **Redesigned Options:** a Library with folders, tags, search, and **List / Cards** layouts; settings, Problems, and Updates are tabs in one place. The compact List layout fits many more sites on screen, and sites without overrides no longer take an extra row.
- **Drag-and-drop folders:** drag a saved site onto any folder in the rail (or onto Uncategorised) to move it, drag folders by their hover grip to reorder them, and **Move…** remains for keyboard and touch. Options remembers the last selected folder and falls back to All sites if that folder no longer exists.
- **Nested element overrides:** overrides are grouped under their site with applied / not-found status, edit, rename, retest, and remove actions.
- **Problems view:** recent apply failures and overrides whose selector no longer matches are collected in one place, with copy/download diagnostics and 7-day retention.
- **Updates view:** optional on-demand or automatic GitHub release checks (off by default) with release notes shown in place.
- **Storage v3:** automatic migration splits site rules from tags/folder metadata and never loses existing sites or overrides.
- **New extension icon:** the Dark Inverter emblem now appears in the toolbar and Extensions page.

---

## Setup

Make sure to enable developer mode first.

- Click `Code` → Download ZIP → Extract to a folder.
- `brave://extensions` or `chrome://extensions` → **Load unpacked** → select the folder with the source code.
- Click the **D** icon to toggle, or use `Alt + Shift + D`.

## Features

- **Dynamic CSS Engine (default):** Rewrites CSS colors and custom properties semantically without putting `filter` on `<body>`/`<html>`, so `position: fixed` sidebars and modals (e.g. YouTube navigation, language/confirmation dialogs), video embeds, fullscreen players, photos, and native emojis stay 100% intact. Pages that are already dark (YouTube, Reddit, Facebook, dark wikis, ...) are detected and left unchanged by default; choose **Light** mode to turn a dark page light instead, or untick "Leave the page unchanged if it already has this theme" to always apply. Keeps up with pages that change after load: CSS-in-JS rules, constructable/adopted stylesheets, nested Shadow DOM, class/style toggles, and SVG `fill`/`stroke` attributes are all re-themed.
- **Contrast Guard & Per-Site Clarity Slider (Off / AA / AAA / 3:1–10:1):** Selectable globally and per-site in Popup & Options (default **WCAG AAA**). In Dynamic mode it finds hard-to-read text, links, and inputs and adjusts their lightness while keeping their hue: AAA targets 7:1 (4.5:1 for large text), AA targets 4.5:1 (3:1 for large text), or fine-tune any target ratio with the contrast slider. It never lowers an element's existing contrast. Where text alone cannot reach the target (e.g. saturated red/blue buttons), the button background is adjusted too.
- **Zero-Flash Loading:** Registers dynamic `document_start` preload scripts so saved sites stay dark from the very first paint while loading.
- **Folders, Site Rules, Modes & Tags:** Add or edit saved sites in Options for subdomains (`*.example.com`), paths (`/tag/*`), queries (`?tag=x`), and `#hash` fragments, choose per-site `Dynamic`, `Invert`, or `Light` mode, and organize sites into folders and filterable tags. Use **Include** to add extra patterns or subdomains to the same rule (for example `docs.google.com` and `translate.google.com` under one saved site), with shared mode, clarity, and toggle settings. Tag, Include, and Exclude fields are chip inputs — press Enter or comma to add each chip and `×` to remove it. Library cards hide a leading `https://` on saved patterns and Include chips for compact display, while stored values, edit fields, exports, and copied text keep the full URL. Pick the compact **List** layout (one row per site) or **Cards** with room for overrides; drag a site onto a folder in the rail (or onto Uncategorised) to move it, drag folders by their hover grip to reorder them, or use **Move…** / `↑` `↓` for keyboard and touch. Deleting a folder never deletes the sites inside it, and Options reopens to the last selected folder when it still exists.
- **Invert Fallback Mode:** Classic `invert(100%) hue-rotate(180deg)` mode with video-player container protection, Shadow DOM media support, and React-safe native Unicode emoji preservation for canvas/PDF edge cases.
- **Element Picker & Nested Overrides:** Pick specific elements on any page and choose how to fix them — **Invert** (icons/canvases), **Keep original** (logos/swatches), or **High contrast** (boost text clarity) — with editable actions in Options and on-demand match counts in the popup. Works inside web components too (Reddit, YouTube): such picks are saved as `host >>> inner` selectors. Overrides are grouped by site in Options so you can edit, toggle, rename, or remove them together.
- **Problems & Updates Views:** Options → **Problems** lists recent apply failures and element overrides that no longer match anything, with one-click retest, reload, or remove actions (records expire after 7 days). Options → **Updates** checks GitHub releases only when you press **Check now** or enable automatic checks (off by default, every 24 hours or weekly) and shows release notes in place.
- **Backup & Share:** Export your saved sites, folders, and element overrides to a JSON file from Options, or import one. Importing only adds entries you don't have yet and never changes existing ones (restoring original timestamps for sites you already have). Export and import run locally and upload nothing.
- **Built-in Site Fixes:** A small bundled table handles pages a generic engine cannot reach on its own: Google Docs' canvas-rendered editor and sprite icons, the Fandom logo, and the native dark themes of Facebook, YouTube and Reddit. It ships with the extension and is never fetched remotely.
- **Smart Icon Inversion (experimental):** In Dynamic mode, small dark monochrome icons, sprites and logos that would vanish on the dark background are sampled once and inverted; photos, avatars and colorful logos are left alone. Can be turned off in Options.
- **Network Use:** Beyond normal page browsing, requests are limited to cross-origin stylesheets and small images needed for Dynamic mode and Smart Icon sampling (cookies/credentials are omitted), plus the optional GitHub release check described above. No browsing history, page content, or settings are uploaded.

> ⚠️ This extension inverts page colors. Some sites may display incorrectly. Use element overrides to fix specific issues.

---

Some site-fix selectors are derived from Dark Reader's site configuration (MIT License); see [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES).

For dark mode on Cloudflare error pages, see: https://gist.github.com/lnguyenhoang42/ffe5d4d96d14a4b39f3af5e134663d66
