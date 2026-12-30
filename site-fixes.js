// site-fixes.js — Bundled per-site fixes for pages a generic engine cannot theme on its own
// (canvas-rendered editors, sprite icons, sites with their own dark mode). Shipped with the
// extension and never fetched remotely.
//
// Portions of the selectors below are derived from Dark Reader's dynamic-theme-fixes.config,
// inversion-fixes.config and detector-hints.config (MIT License, Copyright (c) 2026 Dark Reader Ltd.).
// See THIRD_PARTY_NOTICES for the full license text.
//
// Entry fields (all optional except patterns):
//   patterns        site patterns in site-matcher.js syntax ("*.example.com" also matches example.com)
//   darkHint        selector that only matches while the site's own dark theme is on
//   invert          Dynamic mode (dark target): elements to filter-invert (canvas, sprite icons, logos);
//                   their subtree is also left out of color rewriting so it is not flipped twice
//   noCounterInvert Invert mode: elements that must invert with the page instead of being counter-inverted
//   ignoreInline    Dynamic mode: elements whose inline style / SVG color attributes must stay as authored
//   clearBackgroundImage Dynamic mode: decorative background layers that stay light behind recolored text
//   clearBackgroundImagePseudo Dynamic mode: decorative pseudo-element background layers that remain light
//   darkCss         Dynamic mode (dark target): extra CSS appended verbatim (scope selectors to html[data-dark-inverter-dynamic="dark"])
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.DarkInverterSiteFixes = api;
})(typeof globalThis !== "undefined" ? globalThis : self, function () {
  "use strict";

  const SITE_FIXES = [
    {
      // Facebook / Messenger: native dark theme toggles a class on <html>. Verified 2026-12.
      patterns: ["*.facebook.com", "*.messenger.com"],
      darkHint: "html.__fb-dark-mode",
    },
    {
      // YouTube: <html dark> while the dark theme is on. Verified 2026-12.
      patterns: ["*.youtube.com"],
      darkHint: "html[dark]",
    },
    {
      // Reddit (shreddit): html.theme-dark while the dark theme is on. Verified 2026-12.
      patterns: ["*.reddit.com"],
      darkHint: "html.theme-dark",
    },
    {
      // Google Docs / Sheets / Slides / Forms: the document body is painted on a <canvas> and
      // toolbar icons are dark sprite sheets, neither of which CSS color rewriting can reach. Masked
      // icons (.docs-icon-masked-image) paint via mask-image + background-color, which Dynamic rewrites
      // itself; filter-inverting them too would flip the rewritten light glyph back to dark. Verified 2026-12.
      patterns: ["docs.google.com"],
      invert: [
        "#docs-editor canvas",
        ".docs-icon-img:not(.docs-icon-masked-image)",
        ".docs-homescreen-icon",
        ".kix-equation-toolbar-icon",
        ".kix-equation-toolbar-palette-icon",
        ".goog-menuitem-checkbox",
        "#docs-star",
        ".vs-icon",
        ".share-butter-copy-icon",
        ".punch-filmstrip-controls-icon",
        ".docs-instant-button-bubble-icon-container",
        ".freebirdMaterialIconIconEl",
        'img[src$="googlelogo_dark_clr_74x24px.svg"]',
      ],
      noCounterInvert: [
        "#docs-editor canvas",
        ".docs-icon",
        ".docs-homescreen-icon",
        ".kix-equation-toolbar-icon",
        ".goog-menuitem-checkbox",
        "#docs-star",
      ],
      // Color swatches must show the real picked color; the formula bar keeps its authored colors
      ignoreInline: [".cell-input", ".cell-input > span", ".docs-material-colorpalette-colorswatch"],
    },
    {
      // Fandom: the global-navigation logo is a dark wordmark; brand SVG sprites keep their colors.
      // Verified 2026-12.
      patterns: ["*.fandom.com"],
      invert: [".wds-global-navigation__logo-fandom", ".mobile-global-navigation__logo", ".mwe-math-element"],
      ignoreInline: [
        ".wds-global-navigation__logo-image g path",
        ".wds-global-footer__header-logo g path",
        ".wds-global-footer__link svg g path",
        'symbol[id^="wds-brand-other"] *',
      ],
      // Fandom wikis can paint a full-page wiki wallpaper on body (light theme: bright artwork) and drive
      // the community header/nav/tabs text from --theme-community-header-color (dark navy in light theme).
      // Native Fandom dark overlays the wallpaper with 70% black and flips that text to white; mirror both so
      // Dynamic's dark page does not keep a bright wallpaper with dark header text.
      darkCss: `
html[data-dark-inverter-dynamic="dark"] body { isolation: isolate !important; }
html[data-dark-inverter-dynamic="dark"] body::before {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  background: rgba(0, 0, 0, 0.7) !important;
  pointer-events: none !important;
  z-index: -1 !important;
}
html[data-dark-inverter-dynamic="dark"] {
  --theme-community-header-color: #ffffff !important;
  --theme-community-header-color--hover: #cccccc !important;
}`,
    },
    {
      // Team Fortress Wiki uses light background images and gradients on its page, article, header,
      // tabs, and footer surfaces. Dynamic mode recolors text and underlying colors but deliberately
      // preserves those background layers, leaving light text on pale surfaces. These are UI textures,
      // not article images.
      patterns: ["wiki.teamfortress.com"],
      clearBackgroundImage: [
        "body.mediawiki",
        "#content",
        "#mw-page-base",
        "#mw-head-base",
        "#p-search",
        "#footer",
        "div.vectorTabs ul li span",
      ],
      clearBackgroundImagePseudo: [
        "div.vectorTabs ul li:not([data-dark-inverter-override])::before",
        "div.vectorTabs ul li:not([data-dark-inverter-override])::after",
      ],
    },
  ];

  const EMPTY = Object.freeze({
    darkHints: Object.freeze([]),
    invert: Object.freeze([]),
    noCounterInvert: Object.freeze([]),
    ignoreInline: Object.freeze([]),
    clearBackgroundImage: Object.freeze([]),
    clearBackgroundImagePseudo: Object.freeze([]),
    darkCss: Object.freeze([]),
  });

  /**
   * Merges every bundled fix whose patterns match url. matcher is DarkInverterMatcher (passed in so
   * this file has no load-order dependency). Returns frozen-empty lists when nothing matches.
   */
  function resolveSiteFixes(url, matcher) {
    if (!matcher || typeof matcher.matchesSitePattern !== "function" || typeof url !== "string") return EMPTY;
    const out = {
      darkHints: [],
      invert: [],
      noCounterInvert: [],
      ignoreInline: [],
      clearBackgroundImage: [],
      clearBackgroundImagePseudo: [],
      darkCss: [],
    };
    let matched = false;
    for (const fix of SITE_FIXES) {
      let hit = false;
      for (const pattern of fix.patterns) {
        try {
          if (matcher.matchesSitePattern(pattern, url)) {
            hit = true;
            break;
          }
        } catch {
          // Ignore
        }
      }
      if (!hit) continue;
      matched = true;
      if (fix.darkHint) out.darkHints.push(fix.darkHint);
      if (fix.invert) out.invert.push(...fix.invert);
      if (fix.noCounterInvert) out.noCounterInvert.push(...fix.noCounterInvert);
      if (fix.ignoreInline) out.ignoreInline.push(...fix.ignoreInline);
      if (fix.clearBackgroundImage) out.clearBackgroundImage.push(...fix.clearBackgroundImage);
      if (fix.clearBackgroundImagePseudo) out.clearBackgroundImagePseudo.push(...fix.clearBackgroundImagePseudo);
      if (fix.darkCss) out.darkCss.push(fix.darkCss);
    }
    return matched ? out : EMPTY;
  }

  /** CSS for the matched fixes; each rule is scoped to the mode that needs it via the <html> state attributes. */
  function buildSiteFixCss(fixes) {
    if (!fixes) return "";
    const rules = [];
    if (fixes.invert && fixes.invert.length > 0) {
      rules.push(
        `html[data-dark-inverter-dynamic="dark"] :where(${fixes.invert.join(", ")}):not([data-dark-inverter-override="none"]) { filter: invert(100%) hue-rotate(180deg) !important; }`
      );
    }
    if (fixes.noCounterInvert && fixes.noCounterInvert.length > 0) {
      // Beats dark-mode.css counter-inversion (also covers sprite <img>/[data-dark-inverter-bg] children)
      // while yielding to explicit user element overrides ([data-dark-inverter-override="invert"]).
      const list = fixes.noCounterInvert.join(", ");
      rules.push(
        `html[data-dark-inverter="on"]:root body :where(${list}):not([data-dark-inverter-override]), html[data-dark-inverter="on"]:root body :where(${list}) :where(img, [data-dark-inverter-bg]):not([data-dark-inverter-override]) { filter: none !important; }`
      );
    }
    if (fixes.clearBackgroundImage && fixes.clearBackgroundImage.length > 0) {
      // :is() keeps the strongest selector specificity (notably #content), so this beats the site's
      // important background shorthand on that element as well as its lower-specificity body rule.
      rules.push(
        `html[data-dark-inverter-dynamic="dark"] :is(${fixes.clearBackgroundImage.join(", ")}):not([data-dark-inverter-override]) { background-image: none !important; }`
      );
    }
    if (fixes.clearBackgroundImagePseudo && fixes.clearBackgroundImagePseudo.length > 0) {
      rules.push(
        `${fixes.clearBackgroundImagePseudo.map((selector) => `html[data-dark-inverter-dynamic="dark"] ${selector}`).join(", ")} { background-image: none !important; }`
      );
    }
    if (fixes.darkCss && fixes.darkCss.length > 0) {
      rules.push(...fixes.darkCss);
    }
    return rules.join("\n");
  }

  return {
    SITE_FIXES,
    resolveSiteFixes,
    buildSiteFixCss,
  };
});
