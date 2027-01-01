// site-matcher.js — Shared URL pattern parser, matcher, storage normalizer, toggle helper, and MV3 registration planner.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.DarkInverterMatcher = api;
})(typeof globalThis !== "undefined" ? globalThis : self, function () {
  "use strict";

  const MAX_PATTERN_LENGTH = 512;
  const MAX_TAG_LENGTH = 32;
  const MAX_TAGS_PER_SITE = 12;
  const MAX_EXCLUDES_PER_SITE = 20;
  const MAX_INCLUDES_PER_SITE = 20;
  const MAX_EXCLUDE_LENGTH = 256;
  const ALLOWED_SCHEMES = new Set(["http:", "https:", "*:"]);
  const ALL_DIGITS_HOST_RE = /^\d+(?:\.\d+)*$/;
  const HOST_LABEL_RE = /^[a-z0-9*](?:[a-z0-9*-]*[a-z0-9*])?$/;
  const NON_HIERARCHICAL_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d+(?:[/?#]|$))/;
  const INVALID_PATH_CHARS_RE = /[\\\x00-\x1f\x7f<>"{}|^`]/;
  const MULTI_PART_PUBLIC_SUFFIXES = new Set([
    "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk", "net.uk", "ltd.uk", "plc.uk", "sch.uk",
    "com.au", "net.au", "org.au", "edu.au", "gov.au", "asn.au", "id.au",
    "co.jp", "ne.jp", "or.jp", "ac.jp", "go.jp", "ed.jp", "gr.jp", "lg.jp",
    "co.kr", "or.kr", "ne.kr", "go.kr", "ac.kr", "re.kr",
    "com.br", "net.br", "org.br", "gov.br", "edu.br",
    "com.cn", "net.cn", "org.cn", "gov.cn", "edu.cn",
    "com.tw", "org.tw", "net.tw", "edu.tw", "gov.tw",
    "com.hk", "org.hk", "net.hk", "edu.hk", "gov.hk",
    "com.sg", "org.sg", "net.sg", "edu.sg", "gov.sg",
    "com.mx", "org.mx", "net.mx", "edu.mx", "gob.mx",
    "com.vn", "org.vn", "net.vn", "edu.vn", "gov.vn",
    "co.in", "net.in", "org.in", "ac.in", "edu.in", "gov.in", "res.in",
    "co.nz", "net.nz", "org.nz", "ac.nz", "govt.nz", "school.nz",
    "co.za", "org.za", "net.za", "ac.za", "gov.za", "edu.za",
    "co.id", "or.id", "ac.id", "go.id", "web.id", "sch.id",
    "co.il", "org.il", "net.il", "ac.il", "gov.il", "muni.il",
    "com.tr", "org.tr", "net.tr", "gov.tr", "edu.tr", "gen.tr",
    "com.ar", "net.ar", "org.ar", "gob.ar", "edu.ar",
    "com.co", "net.co", "org.co", "gov.co", "edu.co",
    "com.pe", "net.pe", "org.pe", "gob.pe", "edu.pe",
    "com.ve", "net.ve", "org.ve", "gob.ve", "edu.ve",
    "com.ec", "net.ec", "org.ec", "gov.ec", "edu.ec",
    "com.uy", "net.uy", "org.uy", "gub.uy", "edu.uy",
    "com.py", "net.py", "org.py", "gov.py", "edu.py",
    "com.bo", "net.bo", "org.bo", "gov.bo", "edu.bo",
    "com.do", "net.do", "org.do", "gob.do", "edu.do",
    "com.gt", "net.gt", "org.gt", "gob.gt", "edu.gt",
    "com.cr", "co.cr", "or.cr", "go.cr", "ed.cr",
    "com.pa", "net.pa", "org.pa", "gob.pa", "edu.pa",
    "com.sv", "org.sv", "gob.sv", "edu.sv",
    "com.ni", "net.ni", "org.ni", "gob.ni", "edu.ni",
    "com.hn", "net.hn", "org.hn", "gob.hn", "edu.hn",
    "com.pr", "net.pr", "org.pr", "gov.pr", "edu.pr",
    "com.ua", "net.ua", "org.ua", "gov.ua", "edu.ua", "in.ua", "kiev.ua",
    "com.my", "net.my", "org.my", "gov.my", "edu.my",
    "com.ph", "net.ph", "org.ph", "gov.ph", "edu.ph",
    "com.pk", "net.pk", "org.pk", "gov.pk", "edu.pk",
    "com.bd", "net.bd", "org.bd", "gov.bd", "edu.bd",
    "com.np", "net.np", "org.np", "gov.np", "edu.np",
    "com.lk", "net.lk", "org.lk", "gov.lk", "edu.lk",
    "co.th", "or.th", "ac.th", "go.th", "in.th", "mi.th", "net.th",
    "co.ae", "net.ae", "org.ae", "gov.ae", "ac.ae", "sch.ae",
    "com.sa", "net.sa", "org.sa", "gov.sa", "edu.sa", "med.sa", "sch.sa",
    "com.eg", "net.eg", "org.eg", "gov.eg", "edu.eg",
    "co.ke", "or.ke", "ne.ke", "go.ke", "ac.ke", "sc.ke",
    "com.ng", "net.ng", "org.ng", "gov.ng", "edu.ng",
    "co.zw", "org.zw", "gov.zw", "ac.zw",
    "com.gh", "org.gh", "gov.gh", "edu.gh",
    "co.tz", "or.tz", "ac.tz", "go.tz",
    "co.ug", "or.ug", "ac.ug", "go.ug",
    "co.ma", "net.ma", "org.ma", "gov.ma", "ac.ma",
    "com.dz", "net.dz", "org.dz", "gov.dz", "edu.dz",
    "com.tn", "net.tn", "org.tn", "gov.tn", "edu.tn",
    "com.cu", "net.cu", "org.cu", "gov.cu", "edu.cu",
    "com.jm", "net.jm", "org.jm", "gov.jm", "edu.jm",
    "com.bb", "net.bb", "org.bb", "gov.bb", "edu.bb",
    "com.tt", "net.tt", "org.tt", "gov.tt", "edu.tt",
    "com.bz", "net.bz", "org.bz", "gov.bz", "edu.bz",
    "com.vc", "net.vc", "org.vc", "gov.vc", "edu.vc",
    "com.lc", "net.lc", "org.lc", "gov.lc", "edu.lc",
    "com.bh", "net.bh", "org.bh", "gov.bh", "edu.bh",
    "com.qa", "net.qa", "org.qa", "gov.qa", "edu.qa",
    "com.kw", "net.kw", "org.kw", "gov.kw", "edu.kw",
    "com.om", "net.om", "org.om", "gov.om", "edu.om",
    "com.jo", "net.jo", "org.jo", "gov.jo", "edu.jo",
    "com.lb", "net.lb", "org.lb", "gov.lb", "edu.lb",
    "com.iq", "net.iq", "org.iq", "gov.iq", "edu.iq",
    "com.ir", "net.ir", "org.ir", "gov.ir", "ac.ir", "co.ir",
    "com.af", "net.af", "org.af", "gov.af", "edu.af",
    "com.kh", "net.kh", "org.kh", "gov.kh", "edu.kh",
    "com.mm", "net.mm", "org.mm", "gov.mm", "edu.mm",
    "com.mo", "net.mo", "org.mo", "gov.mo", "edu.mo",
    "com.bn", "net.bn", "org.bn", "gov.bn", "edu.bn",
    "com.fj", "net.fj", "org.fj", "gov.fj", "edu.fj",
    "com.pg", "net.pg", "org.pg", "gov.pg", "edu.pg",
    "com.ws", "net.ws", "org.ws", "gov.ws", "edu.ws",
    "com.to", "net.to", "org.to", "gov.to", "edu.to",
    "com.uz", "net.uz", "org.uz", "gov.uz", "edu.uz",
    "com.kz", "net.kz", "org.kz", "gov.kz", "edu.kz",
    "com.kg", "net.kg", "org.kg", "gov.kg", "edu.kg",
    "com.ge", "net.ge", "org.ge", "gov.ge", "edu.ge",
    "com.az", "net.az", "org.az", "gov.az", "edu.az",
    "com.am", "net.am", "org.am", "gov.am", "edu.am",
    "com.by", "net.by", "org.by", "gov.by", "edu.by",
    "com.md", "net.md", "org.md", "gov.md", "edu.md",
    "com.ba", "net.ba", "org.ba", "gov.ba", "edu.ba",
    "com.mk", "net.mk", "org.mk", "gov.mk", "edu.mk",
    "com.al", "net.al", "org.al", "gov.al", "edu.al",
    "com.mt", "net.mt", "org.mt", "gov.mt", "edu.mt",
    "com.cy", "net.cy", "org.cy", "gov.cy", "ac.cy",
    "com.gr", "net.gr", "org.gr", "gov.gr", "edu.gr",
    "com.pt", "org.pt", "gov.pt", "edu.pt",
    "com.es", "nom.es", "org.es", "gob.es", "edu.es",
    "com.pl", "net.pl", "org.pl", "gov.pl", "edu.pl",
    "com.ro", "org.ro", "tm.ro", "nt.ro",
    "com.sk", "org.sk",
    "com.hr", "from.hr", "iz.hr",
    "com.rs", "co.rs", "org.rs", "edu.rs", "gov.rs", "in.rs",
    "com.bg", "net.bg", "org.bg", "gov.bg", "edu.bg",
    "com.hu", "org.hu", "gov.hu", "edu.hu",
    "com.lt", "net.lt", "org.lt", "gov.lt", "edu.lt",
    "com.lv", "net.lv", "org.lv", "gov.lv", "edu.lv",
    "com.ee", "net.ee", "org.ee", "gov.ee", "edu.ee",
    "github.io", "gitlab.io", "pages.dev", "netlify.app", "vercel.app",
    "appspot.com", "blogspot.com", "herokuapp.com", "azurewebsites.net",
    "cloudfront.net", "firebaseapp.com", "web.app", "onrender.com",
    "fly.dev", "workers.dev", "pages.github.io",
  ]);
  // Common second-level registry categories under two-letter ccTLDs. Used only as a conservative
  // fallback when a suffix is missing from the set above, so unknown ccTLD suffixes do not collapse
  // unrelated registrable domains onto the same site.
  const SECOND_LEVEL_CATEGORIES = new Set([
    "com", "co", "net", "org", "gov", "gob", "gouv", "edu", "ac", "or", "ne", "go",
    "mil", "sch", "nom", "res", "ltd", "plc", "asn", "idv", "ind", "web", "info", "biz",
    "nic", "int", "reg", "per", "med", "tm", "in", "re", "lg", "gr", "ed", "sc",
  ]);
  const WILDCARD_PUBLIC_SUFFIXES = new Set(["ck"]);
  // PSL !www.ck makes "ck" the suffix, so www.ck and its descendants share that registrable site.
  const PUBLIC_SUFFIX_EXCEPTIONS = new Set(["www.ck"]);

  /** Rough eTLD+1. Not a full Public Suffix List, but covers common multi-part suffixes. */
  function getRegistrableSite(hostname) {
    const h = (hostname || "").toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
    if (!h) return "";
    if (h.includes(":") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(h) || !h.includes(".")) return h;
    const labels = h.split(".");
    if (labels.length <= 2) return h;
    const last = labels[labels.length - 1];
    const secondLast = labels[labels.length - 2];
    const lastTwo = `${secondLast}.${last}`;
    const multiPart =
      MULTI_PART_PUBLIC_SUFFIXES.has(lastTwo) ||
      (WILDCARD_PUBLIC_SUFFIXES.has(last) &&
        labels.length >= 3 &&
        !PUBLIC_SUFFIX_EXCEPTIONS.has(lastTwo)) ||
      (last.length === 2 && SECOND_LEVEL_CATEGORIES.has(secondLast));
    const take = multiPart ? 3 : 2;
    return labels.slice(-Math.min(labels.length, take)).join(".");
  }

  const ASCII_RE = /^[\x00-\x7f]*$/;

  /**
   * Internationalized domain names: page URLs carry the punycode form ("xn--mnchen-3ya.de"), so a pattern
   * or exclude typed as "münchen.de" could never match. Converts each non-ASCII label; null if a label
   * cannot be converted (or mixes a wildcard into a non-ASCII label).
   */
  function toAsciiHost(host) {
    if (ASCII_RE.test(host)) return host;
    const out = [];
    for (const label of host.split(".")) {
      if (ASCII_RE.test(label)) {
        out.push(label);
        continue;
      }
      if (!label || label.includes("*")) return null;
      try {
        const ascii = new URL(`http://${label}.invalid/`).hostname;
        if (!ascii.endsWith(".invalid") || ascii.slice(0, -8).includes(".")) return null;
        out.push(ascii.slice(0, -8));
      } catch {
        return null;
      }
    }
    return out.join(".");
  }

  function isHttpUrl(url) {
    return typeof url === "string" && /^https?:\/\//i.test(url);
  }

  function isValidIpv4(host) {
    const parts = host.split(".");
    if (parts.length !== 4) return false;
    return parts.every((p) => {
      if (!/^\d{1,3}$/.test(p)) return false;
      const n = Number(p);
      return n >= 0 && n <= 255;
    });
  }

  function globMatch(pattern, text) {
    let pi = 0;
    let ti = 0;
    let starIdx = -1;
    let matchIdx = 0;

    while (ti < text.length) {
      if (pi < pattern.length && pattern[pi] === text[ti]) {
        pi++;
        ti++;
      } else if (pi < pattern.length && pattern[pi] === "*") {
        starIdx = pi;
        matchIdx = ti;
        pi++;
      } else if (starIdx !== -1) {
        pi = starIdx + 1;
        matchIdx++;
        ti = matchIdx;
      } else {
        return false;
      }
    }

    while (pi < pattern.length && pattern[pi] === "*") {
      pi++;
    }
    return pi === pattern.length;
  }

  function collapseStars(str) {
    return str.replace(/\*{2,}/g, "*");
  }

  function formatNormalized(parsed) {
    const schemePart = parsed.scheme === "*:" ? "" : `${parsed.scheme}//`;
    const portPart = parsed.port ? `:${parsed.port}` : "";
    const pathPart = parsed.path || "";
    const queryPart = parsed.query || "";
    const hashPart = parsed.hash || "";
    return `${schemePart}${parsed.host}${portPart}${pathPart}${queryPart}${hashPart}`;
  }

  function parseSitePattern(raw) {
    if (typeof raw !== "string") {
      return { ok: false, error: "Pattern must be a string." };
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: false, error: "Enter a domain or URL pattern." };
    }
    if (trimmed.length > MAX_PATTERN_LENGTH) {
      return { ok: false, error: `Pattern is too long (max ${MAX_PATTERN_LENGTH} characters).` };
    }
    if (/\s/.test(trimmed)) {
      return { ok: false, error: "Pattern cannot contain whitespace." };
    }

    let scheme = "*:";
    let rest = trimmed;

    const schemeMatch = rest.match(/^([a-zA-Z][a-zA-Z0-9+.-]*|\*):\/\//);
    if (schemeMatch) {
      const candidateScheme = schemeMatch[1].toLowerCase() + ":";
      if (!ALLOWED_SCHEMES.has(candidateScheme)) {
        return { ok: false, error: "Only http://, https://, or *:// patterns are supported." };
      }
      scheme = candidateScheme;
      rest = rest.slice(schemeMatch[0].length);
    } else if (NON_HIERARCHICAL_SCHEME_RE.test(rest)) {
      return { ok: false, error: "Only http://, https://, or domain patterns are supported." };
    }

    if (!rest) {
      return { ok: false, error: "Missing host name in pattern." };
    }

    let hash = "";
    const hashIdx = rest.indexOf("#");
    if (hashIdx !== -1) {
      hash = collapseStars(rest.slice(hashIdx));
      rest = rest.slice(0, hashIdx);
    }

    let query = "";
    const queryIdx = rest.indexOf("?");
    if (queryIdx !== -1) {
      query = collapseStars(rest.slice(queryIdx));
      rest = rest.slice(0, queryIdx);
    }

    let path = "";
    const pathIdx = rest.indexOf("/");
    if (pathIdx !== -1) {
      path = collapseStars(rest.slice(pathIdx));
      rest = rest.slice(0, pathIdx);
    }

    if (INVALID_PATH_CHARS_RE.test(path)) {
      return { ok: false, error: "Path contains invalid URL characters." };
    }

    if (path === "/") {
      path = "";
    }

    const authority = rest;
    if (!authority || authority.includes("@")) {
      return { ok: false, error: "Invalid host name." };
    }

    let host = authority;
    let port = "";
    let isIpv6 = false;
    if (authority.startsWith("[")) {
      const closeIdx = authority.indexOf("]");
      if (closeIdx === -1) {
        return { ok: false, error: "Invalid IPv6 address in pattern." };
      }
      host = authority.slice(0, closeIdx + 1).toLowerCase();
      const afterBracket = authority.slice(closeIdx + 1);
      if (afterBracket) {
        if (!afterBracket.startsWith(":")) {
          return { ok: false, error: "Invalid host name." };
        }
        port = afterBracket.slice(1);
      }
      isIpv6 = true;
    } else {
      const colonIdx = authority.lastIndexOf(":");
      if (colonIdx !== -1) {
        host = authority.slice(0, colonIdx);
        port = authority.slice(colonIdx + 1);
      }
    }

    if (port !== "") {
      if (!/^\d{1,5}$/.test(port)) {
        return { ok: false, error: "Invalid port number." };
      }
      const portNum = Number(port);
      if (portNum < 1 || portNum > 65535) {
        return { ok: false, error: "Port must be between 1 and 65535." };
      }
      port = String(portNum);
      if ((scheme === "https:" && port === "443") || (scheme === "http:" && port === "80")) {
        port = "";
      }
    }

    if (isIpv6) {
      try {
        const testScheme = scheme === "*:" ? "https:" : scheme;
        const parsedIpv6 = new URL(`${testScheme}//${host}${port ? ":" + port : ""}/`);
        host = parsedIpv6.hostname.toLowerCase();
      } catch {
        return { ok: false, error: "Enter a valid IPv6 address." };
      }
    } else {
      host = toAsciiHost(collapseStars(host.toLowerCase()));
      if (host === null) {
        return { ok: false, error: "Host contains invalid characters." };
      }
      if (!host || host === "*" || host.startsWith(".") || host.endsWith(".") || host.includes("..")) {
        return { ok: false, error: "Enter a valid domain or subdomain (e.g. example.com or *.example.com)." };
      }

      const labels = host.split(".");
      for (const label of labels) {
        if (!HOST_LABEL_RE.test(label)) {
          return { ok: false, error: "Host contains invalid characters." };
        }
      }

      const lastLabel = labels[labels.length - 1];
      if (lastLabel.includes("*")) {
        return { ok: false, error: "Top-level domain cannot be a wildcard." };
      }

      if (ALL_DIGITS_HOST_RE.test(host)) {
        if (!isValidIpv4(host)) {
          return { ok: false, error: "Enter a valid IPv4 address or domain name." };
        }
      } else if (host.includes("*")) {
        let lastWildcardIdx = -1;
        for (let i = 0; i < labels.length; i++) {
          if (labels[i].includes("*")) lastWildcardIdx = i;
        }
        if (labels.length - 1 - lastWildcardIdx < 2) {
          return { ok: false, error: "Subdomain wildcard must specify a full domain (e.g. *.example.com)." };
        }
      } else if (host !== "localhost" && labels.length < 2) {
        return { ok: false, error: "Enter a full domain (e.g. example.com) or localhost." };
      }
    }

    try {
      const testHost = host.replace(/\*/g, "x");
      const testPath = path.replace(/\*/g, "x");
      const testScheme = scheme === "*:" ? "https:" : scheme;
      new URL(`${testScheme}//${testHost}${port ? ":" + port : ""}${testPath || "/"}`);
    } catch {
      return { ok: false, error: "Invalid URL pattern syntax." };
    }

    const parsed = {
      ok: true,
      scheme,
      host,
      port,
      path,
      query,
      hash,
      normalized: "",
    };
    parsed.normalized = formatNormalized(parsed);
    return parsed;
  }

  const PATTERN_CACHE_LIMIT = 512;
  const patternCache = new Map();

  /**
   * Internal cached parser for matching/normalizing hot paths. Cached objects are read-only here;
   * public parseSitePattern() still returns a fresh object.
   */
  function parseSitePatternCached(raw) {
    if (typeof raw !== "string") return parseSitePattern(raw);
    const cached = patternCache.get(raw);
    if (cached !== undefined) return cached;
    const parsed = parseSitePattern(raw);
    if (raw.length <= MAX_PATTERN_LENGTH) {
      if (patternCache.size >= PATTERN_CACHE_LIMIT) {
        patternCache.delete(patternCache.keys().next().value);
      }
      patternCache.set(raw, parsed);
    }
    return parsed;
  }

  function normalizePatternString(raw) {
    const parsed = parseSitePatternCached(raw);
    return parsed.ok ? parsed.normalized : null;
  }

  function normalizeTags(rawTags) {
    const items = Array.isArray(rawTags)
      ? rawTags
      : typeof rawTags === "string"
        ? rawTags.split(",")
        : [];
    const seen = new Set();
    const out = [];
    for (const item of items) {
      if (typeof item !== "string") continue;
      const cleaned = item.trim().slice(0, MAX_TAG_LENGTH);
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
      if (out.length >= MAX_TAGS_PER_SITE) break;
    }
    return out;
  }

  /**
   * Site theme modes:
   *   "dynamic" — recolor to dark (CSS engine)
   *   "invert"  — filter-invert to dark
   *   "light"   — recolor a dark page to light (CSS engine)
   */
  function normalizeMode(mode) {
    return mode === "invert" || mode === "light" ? mode : "dynamic";
  }

  /** `detect`: skip pages that already have the target theme (default on). */
  function normalizeDetect(detect) {
    return detect !== false;
  }

  /**
   * Per-site contrast override: null (inherit global), "off", "AA", "AAA", or numeric ratio 3..18
   * (18 is about pure white on the dark canvas).
   *
   * Numeric ratios are kept as numbers: the named levels carry the engine's safety margins
   * (stylesheets aim at AA 5.0 / AAA 7.0, see color-engine.js), while an exact ratio means exactly
   * that ratio. Never map a number onto a name here — color-engine.js `normalizeContrastLevel` is the
   * other half of this setting and keeps numbers as numbers too.
   */
  function normalizeSiteContrast(val) {
    if (val === null || val === undefined || val === "") return null;
    if (val === "off" || val === "AA" || val === "AAA") return val;
    const n = typeof val === "number" ? val : typeof val === "string" && /^\d+(?:\.\d+)?$/.test(val.trim()) ? Number(val) : NaN;
    if (Number.isFinite(n)) {
      if (n <= 0) return "off";
      return Math.min(18, Math.max(3, Math.round(n * 10) / 10));
    }
    return null;
  }

  /**
   * Resolves the Auto-Contrast level from storage: { contrastLevel: "off" | "AA" | "AAA" | number }.
   * Optional per-site `siteContrast` takes precedence when set (non-null).
   * Migrates the legacy boolean `autoContrast` (false -> "off"); new installs default to "AAA".
   */
  function resolveContrastLevel(stored, siteContrast) {
    const siteNorm = normalizeSiteContrast(siteContrast);
    if (siteNorm !== null) return siteNorm;
    const globalNorm = normalizeSiteContrast(stored && stored.contrastLevel);
    if (globalNorm !== null) return globalNorm;
    if (stored && stored.autoContrast === false) return "off";
    return "AAA";
  }

  function contrastLevelToRatio(level) {
    const norm = normalizeSiteContrast(level);
    if (norm === "off") return 0;
    if (norm === "AA") return 4.5;
    if (norm === "AAA" || norm === null) return 7;
    return norm;
  }

  function normalizeExcludes(rawExcludes) {
    const items = Array.isArray(rawExcludes) ? rawExcludes : [];
    const out = [];
    const seen = new Set();
    for (const item of items) {
      if (typeof item !== "string") continue;
      const cleaned = item.trim().slice(0, MAX_EXCLUDE_LENGTH);
      if (!cleaned) continue;
      let collapsed = collapseStars(cleaned);
      if (INVALID_PATH_CHARS_RE.test(collapsed)) continue;
      // Host excludes are compared against the punycode hostname
      if (!/^[/?#]/.test(collapsed)) {
        collapsed = toAsciiHost(collapsed.toLowerCase());
        if (!collapsed) continue;
      }
      const key = collapsed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(collapsed);
      if (out.length >= MAX_EXCLUDES_PER_SITE) break;
    }
    return out;
  }

  /**
   * Additional site patterns that share one rule's settings, tags, excludes and clarity. Each item is
   * validated like a primary pattern; duplicates and a repeat of the primary pattern are dropped.
   */
  function normalizeIncludes(rawIncludes, primaryPattern) {
    const items = Array.isArray(rawIncludes)
      ? rawIncludes
      : typeof rawIncludes === "string"
        ? rawIncludes.split(",")
        : [];
    const seen = new Set();
    if (typeof primaryPattern === "string" && primaryPattern) seen.add(primaryPattern);
    const out = [];
    for (const item of items) {
      if (typeof item !== "string") continue;
      const parsed = parseSitePatternCached(item);
      if (!parsed.ok) continue;
      const key = parsed.normalized;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(key);
      if (out.length >= MAX_INCLUDES_PER_SITE) break;
    }
    return out;
  }

  const MAX_FOLDER_NAME_LENGTH = 60;
  const MAX_FOLDER_ID_LENGTH = 64;
  const MAX_FOLDERS = 200;

  function normalizeFolderId(raw) {
    if (typeof raw !== "string") return null;
    const id = raw.trim();
    if (!id || id.length > MAX_FOLDER_ID_LENGTH) return null;
    if (!/^[A-Za-z0-9_-]+$/.test(id)) return null;
    return id;
  }

  /** Folders are an ordered list of { id, name, order }; ids and names are unique, order dense 0..n. */
  function normalizeFolders(rawFolders) {
    if (!Array.isArray(rawFolders)) return [];
    const out = [];
    const seenIds = new Set();
    const seenNames = new Set();
    for (const entry of rawFolders) {
      if (!entry || typeof entry !== "object") continue;
      const id = normalizeFolderId(entry.id);
      const name = typeof entry.name === "string" ? entry.name.trim().slice(0, MAX_FOLDER_NAME_LENGTH) : "";
      if (!id || !name) continue;
      const nameKey = name.toLowerCase();
      if (seenIds.has(id) || seenNames.has(nameKey)) continue;
      seenIds.add(id);
      seenNames.add(nameKey);
      out.push({ id, name, order: out.length });
      if (out.length >= MAX_FOLDERS) break;
    }
    return out;
  }

  function normalizeSiteEntry(entry) {
    if (typeof entry === "string") {
      const normalized = normalizePatternString(entry);
      return normalized
        ? { pattern: normalized, folderId: null, tags: [], mode: "dynamic", detect: true, contrast: null, excludes: [], includes: [] }
        : null;
    }
    if (entry && typeof entry === "object" && typeof entry.pattern === "string") {
      const normalized = normalizePatternString(entry.pattern);
      if (!normalized) return null;
      return {
        pattern: normalized,
        folderId: normalizeFolderId(entry.folderId),
        tags: normalizeTags(entry.tags),
        mode: normalizeMode(entry.mode),
        detect: normalizeDetect(entry.detect),
        contrast: normalizeSiteContrast(entry.contrast),
        excludes: normalizeExcludes(entry.excludes),
        includes: normalizeIncludes(entry.includes, normalized),
      };
    }
    return null;
  }

  function normalizeSites(rawSites) {
    if (!Array.isArray(rawSites)) return [];
    const byPattern = new Map();
    for (const entry of rawSites) {
      const normalized = normalizeSiteEntry(entry);
      if (!normalized) continue;
      const existing = byPattern.get(normalized.pattern);
      if (existing) {
        existing.tags = normalizeTags([...existing.tags, ...normalized.tags]);
        if (normalized.mode !== "dynamic") existing.mode = normalized.mode;
        existing.detect = existing.detect && normalized.detect;
        if (normalized.contrast !== null) existing.contrast = normalized.contrast;
        if (!existing.folderId && normalized.folderId) existing.folderId = normalized.folderId;
        existing.excludes = normalizeExcludes([...existing.excludes, ...normalized.excludes]);
        existing.includes = normalizeIncludes([...existing.includes, ...normalized.includes], existing.pattern);
      } else {
        byPattern.set(normalized.pattern, normalized);
      }
    }
    return Array.from(byPattern.values());
  }

  function matchHost(patternHost, targetHost) {
    if (patternHost === targetHost) return true;
    if (!patternHost.includes("*")) return false;

    if (patternHost.startsWith("*.") && !patternHost.slice(2).includes("*")) {
      const base = patternHost.slice(2);
      return targetHost === base || targetHost.endsWith("." + base);
    }

    const pLabels = patternHost.split(".");
    const tLabels = targetHost.split(".");
    let pi = 0;
    let ti = 0;
    let starIdx = -1;
    let matchIdx = 0;

    while (ti < tLabels.length) {
      if (pi < pLabels.length && pLabels[pi] === "*") {
        starIdx = pi;
        matchIdx = ti;
        pi++;
      } else if (pi < pLabels.length && globMatch(pLabels[pi], tLabels[ti])) {
        pi++;
        ti++;
      } else if (starIdx !== -1) {
        pi = starIdx + 1;
        matchIdx++;
        ti = matchIdx;
      } else {
        return false;
      }
    }

    while (pi < pLabels.length && pLabels[pi] === "*") {
      pi++;
    }
    return pi === pLabels.length;
  }

  function matchPath(patternPath, targetPath) {
    if (!patternPath) return true;
    if (patternPath.includes("*")) {
      return globMatch(patternPath, targetPath);
    }
    const prefix = patternPath.endsWith("/") ? patternPath.slice(0, -1) : patternPath;
    return targetPath === prefix || targetPath.startsWith(prefix + "/");
  }

  function safeDecodeQueryComponent(str) {
    const plusDecoded = str.replace(/\+/g, " ");
    try {
      return decodeURIComponent(plusDecoded);
    } catch {
      return plusDecoded;
    }
  }

  function matchQuery(patternQuery, targetUrl) {
    if (!patternQuery) return true;
    const rawBody = patternQuery.slice(1);
    if (!rawBody) return true;

    const rawParts = rawBody.split("&").filter(Boolean);
    for (const part of rawParts) {
      const eqIdx = part.indexOf("=");
      if (eqIdx === -1) {
        const keyPat = safeDecodeQueryComponent(part);
        if (keyPat.includes("*")) {
          let matchedKey = false;
          for (const k of targetUrl.searchParams.keys()) {
            if (globMatch(keyPat, k)) {
              matchedKey = true;
              break;
            }
          }
          if (!matchedKey) return false;
        } else if (!targetUrl.searchParams.has(keyPat)) {
          return false;
        }
      } else {
        const keyPat = safeDecodeQueryComponent(part.slice(0, eqIdx));
        const valPat = safeDecodeQueryComponent(part.slice(eqIdx + 1));
        if (keyPat.includes("*") || valPat.includes("*")) {
          let matchedPair = false;
          for (const [k, v] of targetUrl.searchParams.entries()) {
            const keyOk = keyPat.includes("*") ? globMatch(keyPat, k) : k === keyPat;
            const valOk = valPat.includes("*") ? globMatch(valPat, v) : v === valPat;
            if (keyOk && valOk) {
              matchedPair = true;
              break;
            }
          }
          if (!matchedPair) return false;
        } else if (!targetUrl.searchParams.getAll(keyPat).includes(valPat)) {
          return false;
        }
      }
    }
    return true;
  }

  function matchHash(patternHash, targetHash) {
    if (!patternHash) return true;
    if (patternHash.includes("*")) {
      return globMatch(patternHash, targetHash);
    }
    const prefix = patternHash.endsWith("/") ? patternHash.slice(0, -1) : patternHash;
    return targetHash === prefix || targetHash.startsWith(prefix + "/");
  }

  /**
   * Returns true if the target URL matches any exclude pattern.
   * Supports path (/...), query (?...), hash (#...), and host (domain) excludes.
   */
  function isUrlExcluded(excludes, url) {
    if (!excludes || !excludes.length) return false;
    for (const ex of excludes) {
      if (ex.startsWith("?")) {
        if (matchQuery(ex, url)) return true;
      } else if (ex.startsWith("#")) {
        if (matchHash(ex, url.hash)) return true;
      } else if (!ex.startsWith("/")) {
        // Host/subdomain exclude
        const hostPat = ex.toLowerCase();
        if (matchHost(hostPat, url.hostname.toLowerCase())) return true;
      } else {
        // Path exclude
        if (matchPath(ex, url.pathname)) return true;
      }
    }
    return false;
  }

  const URL_CACHE_LIMIT = 64;
  const httpUrlCache = new Map();

  /** Parses an http(s) URL once and reuses it across pattern checks (bounded to avoid growth). */
  function parseHttpUrl(targetUrlStr) {
    if (typeof targetUrlStr !== "string") return null;
    const cacheable = targetUrlStr.length <= 2048;
    if (cacheable) {
      const cached = httpUrlCache.get(targetUrlStr);
      if (cached !== undefined) return cached;
    }
    let url = null;
    try {
      const parsed = new URL(targetUrlStr);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") url = parsed;
    } catch {
      url = null;
    }
    if (cacheable) {
      if (httpUrlCache.size >= URL_CACHE_LIMIT) {
        httpUrlCache.delete(httpUrlCache.keys().next().value);
      }
      httpUrlCache.set(targetUrlStr, url);
    }
    return url;
  }

  function matchesParsedSitePattern(parsed, url, excludes) {
    if (!parsed || !parsed.ok) return false;
    if (parsed.scheme !== "*:" && parsed.scheme !== url.protocol) return false;
    if (!matchHost(parsed.host, url.hostname.toLowerCase())) return false;
    if (parsed.port) {
      const effectiveTargetPort = url.port || (url.protocol === "https:" ? "443" : "80");
      if (parsed.port !== effectiveTargetPort) return false;
    }
    if (!matchPath(parsed.path, url.pathname)) return false;
    if (!matchQuery(parsed.query, url)) return false;
    if (!matchHash(parsed.hash, url.hash)) return false;

    if (excludes && isUrlExcluded(excludes, url)) return false;

    return true;
  }

  function matchesSitePattern(patternInput, targetUrlStr, excludes) {
    const url = parseHttpUrl(targetUrlStr);
    if (!url) return false;
    const parsed =
      typeof patternInput === "string"
        ? parseSitePatternCached(patternInput)
        : patternInput && patternInput.ok
          ? patternInput
          : null;
    return matchesParsedSitePattern(parsed, url, excludes);
  }

  function sitePatternList(site) {
    const out = [];
    if (!site || typeof site.pattern !== "string") return out;
    out.push(site.pattern);
    if (Array.isArray(site.includes)) {
      for (const inc of site.includes) {
        if (typeof inc === "string" && inc && !out.includes(inc)) out.push(inc);
      }
    }
    return out;
  }

  function matchesSiteEntryWithUrl(site, url) {
    if (!site || typeof site.pattern !== "string") return false;
    if (matchesParsedSitePattern(parseSitePatternCached(site.pattern), url, site.excludes)) return true;
    if (Array.isArray(site.includes)) {
      for (const inc of site.includes) {
        if (typeof inc === "string" && inc && inc !== site.pattern) {
          if (matchesParsedSitePattern(parseSitePatternCached(inc), url, site.excludes)) return true;
        }
      }
    }
    return false;
  }

  function matchesSiteEntry(site, targetUrlStr) {
    if (!site || typeof site.pattern !== "string") return false;
    const url = parseHttpUrl(targetUrlStr);
    if (!url) return false;
    return matchesSiteEntryWithUrl(site, url);
  }

  function siteMatchScoreWithUrl(site, url) {
    if (!site || typeof site.pattern !== "string") return -1;
    let bestScore = -1;
    const checkPattern = (pattern) => {
      if (typeof pattern !== "string" || !pattern) return;
      const parsed = parseSitePatternCached(pattern);
      if (!matchesParsedSitePattern(parsed, url, site.excludes)) return;
      const score = pattern.replace(/\*/g, "").length;
      if (score > bestScore) bestScore = score;
    };
    checkPattern(site.pattern);
    if (Array.isArray(site.includes)) {
      for (const inc of site.includes) {
        if (typeof inc === "string" && inc && inc !== site.pattern) checkPattern(inc);
      }
    }
    return bestScore;
  }

  // Normalizing the stored site list allocates a Map plus one entry per site, and every matcher call
  // (badge per tab, sync per tab, popup state) used to redo it. Storage replaces the array on every
  // write and no caller mutates the normalized entries, so caching on array identity is safe and turns
  // "sync every tab" into one normalization. The normalized array is registered as its own key so
  // callers that already normalized (the set*ForUrl helpers) do not normalize a second time.
  const normalizedSitesCache = new WeakMap();

  function normalizeSitesCached(rawSites) {
    if (!Array.isArray(rawSites)) return [];
    const cached = normalizedSitesCache.get(rawSites);
    if (cached) return cached;
    const normalized = normalizeSites(rawSites);
    normalizedSitesCache.set(rawSites, normalized);
    normalizedSitesCache.set(normalized, normalized);
    return normalized;
  }

  /** Matching entries for a URL. The returned entries are shared: treat them as read-only. */
  function findMatchingSites(rawSites, targetUrlStr) {
    const normalized = normalizeSitesCached(rawSites);
    const url = parseHttpUrl(targetUrlStr);
    if (!url) return [];
    return normalized.filter((site) => matchesSiteEntryWithUrl(site, url));
  }

  function isUrlMatched(rawSites, targetUrlStr) {
    const normalized = normalizeSitesCached(rawSites);
    const url = parseHttpUrl(targetUrlStr);
    if (!url) return false;
    return normalized.some((site) => matchesSiteEntryWithUrl(site, url));
  }

  /** Most specific matching site entry (longest matching pattern without wildcards), or null. */
  function resolveSiteEntry(rawSites, targetUrlStr) {
    const normalized = normalizeSitesCached(rawSites);
    const url = parseHttpUrl(targetUrlStr);
    if (!url) return null;
    let best = null;
    let bestScore = -1;
    for (const site of normalized) {
      const score = siteMatchScoreWithUrl(site, url);
      if (score < 0) continue;
      if (score > bestScore) {
        best = site;
        bestScore = score;
      }
    }
    return best;
  }

  function resolveSiteMode(rawSites, targetUrlStr) {
    const best = resolveSiteEntry(rawSites, targetUrlStr);
    return best ? best.mode : null;
  }

  /** { mode, detect, contrast } for the most specific matching site, or null. */
  function resolveSiteSettings(rawSites, targetUrlStr) {
    const best = resolveSiteEntry(rawSites, targetUrlStr);
    return best ? { mode: best.mode, detect: best.detect, contrast: best.contrast } : null;
  }

  /** Sets `detect` on every site entry matching the URL (no-op when none match). */
  function setSiteDetectForUrl(rawSites, targetUrlStr, detect) {
    const normalized = normalizeSites(rawSites);
    if (!isHttpUrl(targetUrlStr)) return normalized;
    const matchedPatterns = new Set(findMatchingSites(normalized, targetUrlStr).map((s) => s.pattern));
    return normalized.map((s) => (matchedPatterns.has(s.pattern) ? { ...s, detect: normalizeDetect(detect) } : s));
  }

  /** Sets per-site `contrast` (null = inherit global) on every site entry matching the URL. */
  function setSiteContrastForUrl(rawSites, targetUrlStr, contrast) {
    const normalized = normalizeSites(rawSites);
    if (!isHttpUrl(targetUrlStr)) return normalized;
    const nextContrast = normalizeSiteContrast(contrast);
    const matchedPatterns = new Set(findMatchingSites(normalized, targetUrlStr).map((s) => s.pattern));
    return normalized.map((s) => (matchedPatterns.has(s.pattern) ? { ...s, contrast: nextContrast } : s));
  }

  function toggleSiteForUrl(rawSites, targetUrlStr, defaultMode = "dynamic") {
    const normalized = normalizeSites(rawSites);
    if (!isHttpUrl(targetUrlStr)) return normalized;
    const hostname = new URL(targetUrlStr).hostname.toLowerCase();
    const matched = findMatchingSites(normalized, targetUrlStr);
    if (matched.length > 0) {
      // Turning one page's site off must not delete a broader rule that also covers other hosts, along
      // with its tags, excludes and contrast: "*.example.com" gets this host as an exclude instead.
      const matchedPatterns = new Set(matched.map((s) => s.pattern));
      const next = [];
      for (const s of normalized) {
        if (!matchedPatterns.has(s.pattern)) {
          next.push(s);
          continue;
        }
        const patterns = sitePatternList(s);
        const parsedPatterns = patterns.map((pattern) => parseSitePatternCached(pattern)).filter((parsed) => parsed.ok);
        const onlyThisExactHost =
          parsedPatterns.length === 1 && !parsedPatterns[0].host.includes("*");
        if (onlyThisExactHost) continue; // rule only covers this host: remove it
        const excludes = normalizeExcludes([...s.excludes, hostname]);
        // Exclude list full: fall back to removing the rule so the toggle still works
        if (excludes.some((ex) => ex.toLowerCase() === hostname)) next.push({ ...s, excludes });
      }
      return next;
    }
    // Turning it back on: lift a host exclude (e.g. one added above) from a broader rule that would
    // otherwise match, so the page gets that rule's settings back instead of a new bare entry.
    let restored = false;
    const next = normalized.map((s) => {
      const excludes = s.excludes.filter((ex) => ex.toLowerCase() !== hostname);
      if (excludes.length === s.excludes.length) return s;
      const candidate = { ...s, excludes };
      if (!matchesSiteEntry(candidate, targetUrlStr)) return s;
      restored = true;
      return candidate;
    });
    if (restored) return next;
    const origin = new URL(targetUrlStr).origin;
    return [...normalized, { pattern: origin, tags: [], mode: normalizeMode(defaultMode), detect: true, contrast: null, excludes: [], includes: [] }];
  }

  function setSiteModeForUrl(rawSites, targetUrlStr, mode) {
    const normalized = normalizeSites(rawSites);
    if (!isHttpUrl(targetUrlStr)) return normalized;
    const nextMode = normalizeMode(mode);
    const matched = findMatchingSites(normalized, targetUrlStr);
    if (matched.length > 0) {
      const matchedPatterns = new Set(matched.map((s) => s.pattern));
      return normalized.map((s) =>
        matchedPatterns.has(s.pattern) ? { ...s, mode: nextMode } : s
      );
    }
    const origin = new URL(targetUrlStr).origin;
    return [...normalized, { pattern: origin, tags: [], mode: nextMode, detect: true, contrast: null, excludes: [], includes: [] }];
  }

  function toChromeMatchHost(host) {
    if (!host.includes("*")) {
      return { chromeHost: host, exactHost: true };
    }
    if (host.startsWith("*.") && !host.slice(2).includes("*")) {
      return { chromeHost: host, exactHost: true };
    }
    const labels = host.split(".");
    let lastWildcardIdx = -1;
    for (let i = 0; i < labels.length; i++) {
      if (labels[i].includes("*")) lastWildcardIdx = i;
    }
    const concreteSuffix = labels.slice(lastWildcardIdx + 1).join(".");
    return { chromeHost: `*.${concreteSuffix}`, exactHost: false };
  }

  function buildRegistrationPlan(rawSites) {
    const sites = normalizeSites(rawSites);
    const preloadSet = new Set();
    const conditionalSet = new Set();

    for (const site of sites) {
      const hasExcludes = Array.isArray(site.excludes) && site.excludes.length > 0;
      for (const patternStr of sitePatternList(site)) {
        const parsed = parseSitePatternCached(patternStr);
        if (!parsed.ok) continue;

        const chromeScheme = parsed.scheme === "*:" ? "*" : parsed.scheme.slice(0, -1);
        const { chromeHost, exactHost } = toChromeMatchHost(parsed.host);
        const isIpv6Host = parsed.host.startsWith("[");
        // Skip dark preload shield for excluded paths, Light mode, or patterns Chrome cannot match exactly
        const canPreloadDirectly =
          exactHost && !isIpv6Host && !parsed.port && !parsed.query && !parsed.hash && !hasExcludes && site.mode !== "light";

        if (canPreloadDirectly) {
          if (!parsed.path) {
            preloadSet.add(`${chromeScheme}://${chromeHost}/*`);
          } else if (parsed.path.includes("*")) {
            preloadSet.add(`${chromeScheme}://${chromeHost}${parsed.path}`);
            if (!parsed.path.endsWith("*")) {
              preloadSet.add(`${chromeScheme}://${chromeHost}${parsed.path}?*`);
            }
          } else {
            const prefix = parsed.path.endsWith("/") ? parsed.path.slice(0, -1) : parsed.path;
            preloadSet.add(`${chromeScheme}://${chromeHost}${prefix}`);
            preloadSet.add(`${chromeScheme}://${chromeHost}${prefix}?*`);
            preloadSet.add(`${chromeScheme}://${chromeHost}${prefix}/*`);
          }
        } else {
          conditionalSet.add(`${chromeScheme}://${chromeHost}/*`);
        }
      }
    }

    return {
      preloadMatches: Array.from(preloadSet),
      conditionalMatches: Array.from(conditionalSet),
    };
  }

  function toggleSubdomainWildcard(patternStr) {
    const parsed = parseSitePatternCached(patternStr);
    if (!parsed.ok) return patternStr;
    if (parsed.host === "localhost" || parsed.host.startsWith("[") || isValidIpv4(parsed.host)) {
      return parsed.normalized;
    }

    let nextHost;
    if (parsed.host.startsWith("*.")) {
      nextHost = parsed.host.slice(2);
    } else {
      const labels = parsed.host.split(".");
      const lastTwo = labels.slice(-2).join(".");
      const last = labels[labels.length - 1];
      const isMultiPartSuffix =
        MULTI_PART_PUBLIC_SUFFIXES.has(lastTwo) ||
        (last.length === 2 && labels.length >= 2 && SECOND_LEVEL_CATEGORIES.has(labels[labels.length - 2]));
      const apexLabelCount = isMultiPartSuffix ? 3 : 2;
      if (labels.length <= apexLabelCount) {
        nextHost = `*.${parsed.host}`;
      } else {
        nextHost = `*.${labels.slice(1).join(".")}`;
      }
    }

    return formatNormalized({ ...parsed, host: nextHost });
  }

  // ---- Element override selectors --------------------------------------------------------------------
  // An override inside a web component is saved as "host-selector >>> inner-selector" (one ">>>" per
  // open shadow root crossed). ">>>" was a CSS shadow-piercing combinator that browsers dropped, so it
  // never appears in a selector that is valid today and cannot collide with one.
  const DEEP_SELECTOR_SEPARATOR = ">>>";
  const MAX_SELECTOR_LENGTH = 512;
  const MAX_SHADOW_HOPS = 8;

  /** The per-root parts of an override selector, or null when it is empty, too long or has an empty part. */
  function splitDeepSelector(selector) {
    if (typeof selector !== "string") return null;
    const trimmed = selector.trim();
    if (!trimmed || trimmed.length > MAX_SELECTOR_LENGTH) return null;
    const parts = trimmed.split(DEEP_SELECTOR_SEPARATOR).map((p) => p.trim());
    if (parts.length > MAX_SHADOW_HOPS + 1 || parts.some((p) => !p)) return null;
    return parts;
  }

  /** Checks shape and, where a DOM is available, CSS syntax of every part. */
  function isValidOverrideSelector(selector) {
    const parts = splitDeepSelector(selector);
    if (!parts) return false;
    if (typeof document === "undefined" || typeof document.createDocumentFragment !== "function") return true;
    try {
      const frag = document.createDocumentFragment();
      for (const part of parts) frag.querySelector(part);
      return true;
    } catch {
      return false;
    }
  }

  function normalizeOverrideAction(action) {
    return action === "keep" || action === "contrast" ? action : "invert";
  }

  /** A stored override item, or null when unusable. Keeps only known fields. */
  function normalizeOverrideItem(item) {
    if (!item || typeof item !== "object" || !isValidOverrideSelector(item.selector)) return null;
    const out = { selector: item.selector.trim(), action: normalizeOverrideAction(item.action), enabled: item.enabled !== false };
    if (typeof item.tag === "string" && item.tag) out.tag = item.tag.slice(0, 32).toLowerCase();
    const excludes = normalizeExcludes(item.excludes);
    if (excludes.length) out.excludes = excludes;
    return out;
  }

  // ---- Settings export / import ----------------------------------------------------------------------
  // ---- Storage helpers (schema v3) ------------------------------------------------------------------

  /**
   * Normalizes the per-pattern UI metadata map: { tags, folderId, changedAt }. Kept separate from
   * darkSites so tag/folder edits never touch the engine rule list.
   */
  function normalizeSiteMeta(rawMeta, knownPatterns) {
    const out = {};
    if (!rawMeta || typeof rawMeta !== "object" || Array.isArray(rawMeta)) return out;
    const known = knownPatterns instanceof Set ? knownPatterns : null;
    for (const [pattern, value] of Object.entries(rawMeta)) {
      if (known && !known.has(pattern)) continue;
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const changedAt = Number.isFinite(value.changedAt) && value.changedAt > 0 ? Math.floor(value.changedAt) : null;
      out[pattern] = {
        tags: normalizeTags(value.tags),
        folderId: normalizeFolderId(value.folderId),
        changedAt,
      };
    }
    return out;
  }

  /** Strips UI metadata from combined site entries: { darkSites: rules, siteMeta: meta }. */
  function splitSiteStorage(rawSites) {
    const rules = [];
    const meta = {};
    for (const site of normalizeSites(rawSites)) {
      rules.push({
        pattern: site.pattern,
        mode: site.mode,
        detect: site.detect,
        contrast: site.contrast,
        excludes: site.excludes,
        includes: site.includes,
      });
      meta[site.pattern] = { tags: site.tags, folderId: site.folderId };
    }
    return { darkSites: rules, siteMeta: meta };
  }

  /** Rejoins engine rules with UI metadata for Options/export. Entries include folderId, tags, changedAt. */
  function combineSiteStorage(rawRules, rawMeta) {
    const rules = normalizeSites(rawRules);
    const known = new Set(rules.map((r) => r.pattern));
    const meta = normalizeSiteMeta(rawMeta, known);
    return rules.map((rule) => {
      const m = meta[rule.pattern] || { tags: [], folderId: null, changedAt: null };
      return {
        ...rule,
        folderId: m.folderId,
        tags: m.tags,
        changedAt: m.changedAt,
      };
    });
  }

  /**
   * Rebuilds an older storage dump into schema v3. Returns null when the dump is already current.
   * Pure: caller writes the returned keys. Tags/folderId inside legacy darkSites move to siteMeta.
   */
  function rebuildStorage(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.storageVersion === STORAGE_VERSION) return null;
    const legacySites = normalizeSites(Array.isArray(raw.darkSites) ? raw.darkSites : []);
    const patterns = new Set(legacySites.map((s) => s.pattern));
    const previousMeta = normalizeSiteMeta(raw.siteMeta, patterns);
    const siteMeta = {};
    const darkSites = [];
    for (const site of legacySites) {
      const prev = previousMeta[site.pattern];
      darkSites.push({
        pattern: site.pattern,
        mode: site.mode,
        detect: site.detect,
        contrast: site.contrast,
        excludes: site.excludes,
        includes: site.includes,
      });
      siteMeta[site.pattern] = {
        tags: site.tags.length ? site.tags : prev ? prev.tags : [],
        folderId: site.folderId || (prev ? prev.folderId : null),
        changedAt: prev ? prev.changedAt : null,
      };
    }
    const folders = normalizeFolders(raw.folders);
    const folderIds = new Set(folders.map((f) => f.id));
    for (const meta of Object.values(siteMeta)) {
      if (meta.folderId && !folderIds.has(meta.folderId)) meta.folderId = null;
    }
    return {
      storageVersion: STORAGE_VERSION,
      darkSites,
      siteMeta,
      folders,
    };
  }

  // ---- Health / update logs -------------------------------------------------------------------------

  const HEALTH_MAX_RECORDS = 200;
  const HEALTH_MAX_BYTES = 65536;
  const HEALTH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const HEALTH_LEVELS = new Set(["error", "warn", "info"]);
  const HEALTH_AREAS = new Set(["apply", "override", "registration", "fetch", "storage", "options", "updates"]);
  const UPDATE_LOG_MAX = 50;

  function clampText(value, max) {
    if (typeof value !== "string") return "";
    const s = value.replace(/\s+/g, " ").trim();
    return s.length > max ? s.slice(0, max) : s;
  }

  /** Drops credentials, query strings and fragments so a stored address cannot carry tokens. */
  function stripUrlSecrets(value) {
    if (typeof value !== "string") return "";
    return value.replace(/\/\/[^/@\s]+@/g, "//").replace(/[?#][^\s]*$/, "");
  }

  function normalizeHealthRecord(raw, now) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const fallbackAt = now || Date.now();
    const rawAt = Number.isFinite(raw.at) && raw.at > 0 ? Math.floor(raw.at) : fallbackAt;
    // Future timestamps from content-page reports must not defeat the 7-day prune.
    const at = Math.min(rawAt, fallbackAt);
    const level = HEALTH_LEVELS.has(raw.level) ? raw.level : "warn";
    const area = HEALTH_AREAS.has(raw.area) ? raw.area : "apply";
    const origin = clampText(stripUrlSecrets(typeof raw.origin === "string" ? raw.origin : ""), 200);
    const path = clampText(stripUrlSecrets(typeof raw.path === "string" ? raw.path : ""), 300);
    const selector = clampText(typeof raw.selector === "string" ? raw.selector : "", 512);
    const code = clampText(typeof raw.code === "string" ? raw.code : "", 48);
    const message = clampText(typeof raw.message === "string" ? raw.message : "", 240);
    const hint = clampText(typeof raw.hint === "string" ? raw.hint : "", 240);
    if (!message && !code) return null;
    return { at, level, area, origin, path, selector, code, message, hint };
  }

  function healthLogByteLength(list) {
    try {
      return JSON.stringify(list).length;
    } catch {
      return HEALTH_MAX_BYTES + 1;
    }
  }

  /**
   * Appends a record to the health ring: prunes entries older than 7 days, collapses an identical
   * unresolved record from the last hour, then trims to the record count and byte caps.
   */
  function appendHealthRecord(rawList, rawRecord, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const record = normalizeHealthRecord(rawRecord, t);
    const list = [];
    if (Array.isArray(rawList)) {
      for (const item of rawList) {
        const norm = normalizeHealthRecord(item, t);
        if (norm && t - norm.at <= HEALTH_MAX_AGE_MS) list.push(norm);
      }
    }
    if (!record) return list;
    const duplicate = list.some(
      (item) =>
        t - item.at <= 60 * 60 * 1000 &&
        item.area === record.area &&
        item.code === record.code &&
        item.origin === record.origin &&
        item.selector === record.selector
    );
    if (!duplicate) {
      list.push(record);
      while (list.length > HEALTH_MAX_RECORDS) list.shift();
      while (list.length > 0 && healthLogByteLength(list) > HEALTH_MAX_BYTES) list.shift();
    }
    return list;
  }

  function normalizeOverrideStatus(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    for (const [key, entry] of Object.entries(raw)) {
      if (!isValidOverrideKey(key) || !entry || typeof entry !== "object") continue;
      const at = Number.isFinite(entry.at) && entry.at > 0 ? Math.floor(entry.at) : 0;
      const cleanList = (value) =>
        Array.isArray(value)
          ? value.filter((s) => typeof s === "string").map((s) => clampText(s, 512)).filter(Boolean).slice(0, 200)
          : [];
      out[key] = {
        at,
        checked: Math.max(0, Math.min(200, Number.isFinite(entry.checked) ? Math.floor(entry.checked) : 0)),
        matched: cleanList(entry.matched),
        missing: cleanList(entry.missing),
      };
    }
    return out;
  }

  function appendUpdateLog(rawList, rawEntry, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const list = [];
    if (Array.isArray(rawList)) {
      for (const item of rawList) {
        if (!item || typeof item !== "object") continue;
        const at = Number.isFinite(item.at) && item.at > 0 ? Math.floor(item.at) : 0;
        const text = clampText(typeof item.text === "string" ? item.text : "", 200);
        if (at && text) list.push({ at, text });
      }
    }
    if (rawEntry && typeof rawEntry === "object") {
      const at = Number.isFinite(rawEntry.at) && rawEntry.at > 0 ? Math.floor(rawEntry.at) : t;
      const text = clampText(typeof rawEntry.text === "string" ? rawEntry.text : "", 200);
      if (text) {
        list.push({ at, text });
        while (list.length > UPDATE_LOG_MAX) list.shift();
      }
    }
    return list;
  }

  const SETTINGS_FORMAT = "dark-inverter-settings";
  const SETTINGS_VERSION = 2;
  // Storage schema version. 3 splits engine rules (darkSites) from UI metadata (siteMeta: tags/folder/changedAt)
  // so organising a site never rewrites the rule list the content-script planner depends on.
  const STORAGE_VERSION = 3;
  const MAX_IMPORT_BYTES = 1024 * 1024;
  const MAX_IMPORT_SITES = 2000;
  const MAX_IMPORT_OVERRIDE_KEYS = 1000;
  const MAX_OVERRIDES_PER_KEY = 200;

  /** Override keys are the picker's page origin or any valid site pattern; kept as written so they merge. */
  function isValidOverrideKey(key) {
    return typeof key === "string" && key.length > 0 && key.length <= MAX_PATTERN_LENGTH && parseSitePatternCached(key).ok;
  }

  /** True when an override under `key` applies to targetUrlStr, honoring its own exceptions. */
  function matchesOverrideItem(key, item, targetUrlStr) {
    if (!item || typeof item !== "object") return false;
    const excludes = Array.isArray(item.excludes) && item.excludes.length ? item.excludes : undefined;
    return matchesSitePattern(key, targetUrlStr, excludes);
  }

  function normalizeOverrides(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    for (const [key, list] of Object.entries(raw)) {
      if (!isValidOverrideKey(key) || !Array.isArray(list)) continue;
      const seen = new Set();
      const items = [];
      for (const item of list) {
        const norm = normalizeOverrideItem(item);
        if (!norm || seen.has(norm.selector)) continue;
        seen.add(norm.selector);
        items.push(norm);
      }
      if (items.length) out[key] = items;
    }
    return out;
  }

  function readOverridesMap(raw) {
    return raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
  }

  function overrideListFor(overrides, key) {
    return Array.isArray(overrides[key]) ? overrides[key].slice() : [];
  }

  /**
   * Adds or re-enables an override for `key` (a page origin or site pattern). Every writer (the picker's
   * `picked` message, the content.js override messages, and the Options page) goes through
   * this so the stored shape, selector validation and the "re-picking updates action + tag" rule cannot
   * drift between call sites. Returns a new overrides map; storage stays a plain get/set on the caller.
   */
  function upsertSiteOverride(rawOverrides, key, item, rejectDuplicate = false) {
    if (!isValidOverrideKey(key)) return { ok: false, error: "Invalid override key." };
    const entry = normalizeOverrideItem(item);
    if (!entry) return { ok: false, error: "Invalid selector." };
    const overrides = readOverridesMap(rawOverrides);
    const list = overrideListFor(overrides, key);
    const index = list.findIndex((o) => o && o.selector === entry.selector);
    const duplicate = index !== -1;
    if (duplicate) {
      if (rejectDuplicate) return { ok: false, error: "That selector is already saved for this site.", duplicate: true };
      const prev = normalizeOverrideItem(list[index]) || {};
      list[index] = {
        ...prev,
        action: entry.action,
        enabled: true,
        ...(entry.tag ? { tag: entry.tag } : {}),
        ...(entry.excludes ? { excludes: entry.excludes } : {}),
      };
    } else {
      if (list.length >= MAX_OVERRIDES_PER_KEY) return { ok: false, error: "Too many overrides for this page." };
      const added = { selector: entry.selector, action: entry.action, enabled: true };
      if (entry.tag) added.tag = entry.tag;
      if (entry.excludes) added.excludes = entry.excludes;
      list.push(added);
    }
    overrides[key] = list;
    return { ok: true, overrides, duplicate, item: list[duplicate ? index : list.length - 1] };
  }

  /** Removes one override. Returns a new overrides map with the key dropped when it empties. */
  function removeSiteOverride(rawOverrides, key, selector) {
    if (!isValidOverrideKey(key)) return { ok: false, error: "Invalid override key." };
    if (!isValidOverrideSelector(selector)) return { ok: false, error: "Invalid selector." };
    const target = selector.trim();
    const overrides = readOverridesMap(rawOverrides);
    const list = overrideListFor(overrides, key);
    const next = list.filter((o) => !(o && o.selector === target));
    const removed = next.length !== list.length;
    if (next.length) overrides[key] = next;
    else delete overrides[key];
    return { ok: true, overrides, removed };
  }

  /**
   * Patches one stored override (`action`, `enabled`, `tag`, `excludes`, or a selector rename). Used by
   * the Options page so its edit/toggle controls share the same validation as add/remove.
   */
  function updateSiteOverride(rawOverrides, key, selector, patch) {
    if (!isValidOverrideKey(key)) return { ok: false, error: "Invalid override key." };
    if (!isValidOverrideSelector(selector)) return { ok: false, error: "Invalid selector." };
    const target = selector.trim();
    const overrides = readOverridesMap(rawOverrides);
    const list = overrideListFor(overrides, key);
    const index = list.findIndex((o) => o && o.selector === target);
    if (index === -1) return { ok: false, error: "Override not found." };
    const prev = normalizeOverrideItem(list[index]);
    if (!prev) return { ok: false, error: "Invalid selector." };
    const next = { ...prev };
    if (patch && typeof patch === "object") {
      if (patch.selector !== undefined) {
        if (!isValidOverrideSelector(patch.selector)) return { ok: false, error: "Invalid selector." };
        const renamed = patch.selector.trim();
        if (renamed !== target && list.some((o) => o && o.selector === renamed)) {
          return { ok: false, error: "That selector is already saved." };
        }
        next.selector = renamed;
      }
      if (patch.action !== undefined) next.action = normalizeOverrideAction(patch.action);
      if (patch.enabled !== undefined) next.enabled = patch.enabled !== false;
      if (patch.tag !== undefined) {
        if (typeof patch.tag === "string" && patch.tag) next.tag = patch.tag.slice(0, 32).toLowerCase();
        else delete next.tag;
      }
      if (patch.excludes !== undefined) {
        const excludes = normalizeExcludes(patch.excludes);
        if (excludes.length) next.excludes = excludes;
        else delete next.excludes;
      }
    }
    list[index] = next;
    overrides[key] = list;
    return { ok: true, overrides, item: next };
  }

  /**
   * Applies one scope + exception list to a single override under `key`. When the new scope differs,
   * only that override moves there; conflicting selectors or limits refuse the move instead of
   * losing entries.
   */
  function updateOverrideItemScope(rawOverrides, key, selector, rawNewKey, rawExcludes) {
    if (!isValidOverrideKey(key)) return { ok: false, error: "Invalid override scope." };
    if (!isValidOverrideSelector(selector)) return { ok: false, error: "Invalid selector." };
    const target = selector.trim();
    const parsed = parseSitePatternCached(rawNewKey);
    if (!parsed.ok) return { ok: false, error: parsed.error || "Invalid override scope." };
    const nextKey = parsed.normalized;
    const overrides = readOverridesMap(rawOverrides);
    const list = overrideListFor(overrides, key);
    const index = list.findIndex((item) => item && item.selector === target);
    if (index === -1) return { ok: false, error: "Override not found." };
    const norm = normalizeOverrideItem(list[index]);
    if (!norm) return { ok: false, error: "Invalid selector." };
    const excludes = normalizeExcludes(rawExcludes);
    if (excludes.length) norm.excludes = excludes;
    else delete norm.excludes;
    if (nextKey === key) {
      const updatedList = list.slice();
      updatedList[index] = norm;
      overrides[key] = updatedList;
      return { ok: true, overrides, key: nextKey, selector: target, itemCount: 1 };
    }
    const destination = overrideListFor(overrides, nextKey).map(normalizeOverrideItem).filter(Boolean);
    if (destination.some((item) => item.selector === target)) {
      return { ok: false, error: `That scope already has an override for ${target}.` };
    }
    if (destination.length + 1 > MAX_OVERRIDES_PER_KEY) {
      return { ok: false, error: "That scope already has too many overrides." };
    }
    list.splice(index, 1);
    if (list.length) overrides[key] = list;
    else delete overrides[key];
    overrides[nextKey] = destination.concat(norm);
    return { ok: true, overrides, key: nextKey, selector: target, movedFrom: key, itemCount: 1 };
  }

  /**
   * The JSON-ready export of saved sites, folders and element overrides (global preferences and logs
   * are not included). `rawSites` are the combined entries (folderId + tags included).
   */
  function buildSettingsExport(rawSites, rawOverrides, rawFolders, now) {
    const folders = normalizeFolders(rawFolders);
    const folderIds = new Set(folders.map((f) => f.id));
    const sites = normalizeSites(rawSites).map((site) => ({
      ...site,
      folderId: site.folderId && folderIds.has(site.folderId) ? site.folderId : null,
    }));
    return {
      format: SETTINGS_FORMAT,
      version: SETTINGS_VERSION,
      exportedAt: (now instanceof Date ? now : new Date()).toISOString(),
      folders,
      darkSites: sites,
      overrides: normalizeOverrides(rawOverrides),
    };
  }

  /**
   * Parses an export file's text: { ok: true, darkSites, overrides, skipped } or { ok: false, error }.
   * Every entry goes through the same normalizers as saved settings; unusable ones are counted in `skipped`.
   */
  function parseSettingsImport(text) {
    if (typeof text !== "string" || !text.trim()) return { ok: false, error: "The file is empty." };
    if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: "The file is too large (over 1 MB)." };
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, error: "The file is not valid JSON." };
    }
    if (!data || typeof data !== "object" || data.format !== SETTINGS_FORMAT) {
      return { ok: false, error: "This is not a Dark Inverter settings file." };
    }
    if (typeof data.version !== "number" || data.version > SETTINGS_VERSION) {
      return { ok: false, error: "This file was made by a newer version of Dark Inverter." };
    }
    // Version 1 files carry no folders: every site takes folderId: null (normalizeSiteEntry does this
    // for entries without a folderId, and unknown folder references are cleared below too).
    const folders = normalizeFolders(data.folders);
    const folderIds = new Set(folders.map((f) => f.id));
    const rawSites = Array.isArray(data.darkSites) ? data.darkSites.slice(0, MAX_IMPORT_SITES) : [];
    const darkSites = normalizeSites(rawSites).map((site) => ({
      ...site,
      folderId: site.folderId && folderIds.has(site.folderId) ? site.folderId : null,
    }));
    let skipped = Math.max(0, rawSites.length - darkSites.length);
    if (Array.isArray(data.darkSites)) skipped += Math.max(0, data.darkSites.length - MAX_IMPORT_SITES);

    const rawOverrides = data.overrides && typeof data.overrides === "object" && !Array.isArray(data.overrides)
      ? data.overrides
      : {};
    const overrides = {};
    let keys = 0;
    for (const [key, list] of Object.entries(rawOverrides)) {
      const count = Array.isArray(list) ? list.length : 1;
      if (keys >= MAX_IMPORT_OVERRIDE_KEYS || !isValidOverrideKey(key) || !Array.isArray(list)) {
        skipped += count;
        continue;
      }
      const norm = normalizeOverrides({ [key]: list.slice(0, MAX_OVERRIDES_PER_KEY) })[key] || [];
      skipped += list.length - norm.length;
      if (norm.length) {
        overrides[key] = norm;
        keys++;
      }
    }
    return { ok: true, darkSites, overrides, folders, skipped };
  }

  /**
   * Adds imported sites, folders and overrides that are not saved yet. Existing entries are never
   * changed, so an import cannot silently rewrite a rule the user tuned and never moves an existing
   * site to a different folder. Imported folders are matched by name (case-insensitive); a new folder
   * keeps its imported id when free. Returns the merged combined sites, overrides, folders and counts.
   */
  function mergeSettingsImport(currentSites, currentOverrides, imported, currentFolders) {
    const sites = normalizeSites(currentSites);
    const folders = normalizeFolders(currentFolders);
    const folderByName = new Map(folders.map((f) => [f.name.toLowerCase(), f]));
    const importedFolders = normalizeFolders(imported && imported.folders);
    const folderIdMap = new Map();
    let foldersAdded = 0;
    for (const folder of importedFolders) {
      const existing = folderByName.get(folder.name.toLowerCase());
      if (existing) {
        folderIdMap.set(folder.id, existing.id);
        continue;
      }
      if (folders.length >= MAX_FOLDERS) continue;
      let id = folder.id;
      if (folders.some((f) => f.id === id)) {
        let n = folders.length + 1;
        while (folders.some((f) => f.id === `f-${n}`)) n++;
        id = `f-${n}`;
      }
      const created = { id, name: folder.name, order: folders.length };
      folders.push(created);
      folderByName.set(folder.name.toLowerCase(), created);
      folderIdMap.set(folder.id, id);
      foldersAdded++;
    }

    const known = new Set(sites.map((s) => s.pattern));
    let sitesAdded = 0;
    let sitesExisting = 0;
    for (const site of imported.darkSites || []) {
      if (known.has(site.pattern)) {
        sitesExisting++;
        continue;
      }
      known.add(site.pattern);
      sites.push({
        ...site,
        folderId: site.folderId ? folderIdMap.get(site.folderId) || null : null,
      });
      sitesAdded++;
    }

    const overrides =
      currentOverrides && typeof currentOverrides === "object" && !Array.isArray(currentOverrides)
        ? { ...currentOverrides }
        : {};
    let overridesAdded = 0;
    let overridesExisting = 0;
    for (const [key, list] of Object.entries(imported.overrides || {})) {
      const existing = Array.isArray(overrides[key]) ? overrides[key].slice() : [];
      const selectors = new Set(existing.map((o) => o && o.selector));
      for (const item of list) {
        if (selectors.has(item.selector) || existing.length >= MAX_OVERRIDES_PER_KEY) {
          overridesExisting++;
          continue;
        }
        selectors.add(item.selector);
        existing.push(item);
        overridesAdded++;
      }
      if (existing.length) overrides[key] = existing;
    }
    return {
      darkSites: sites,
      overrides,
      folders: normalizeFolders(folders),
      sitesAdded,
      sitesExisting,
      overridesAdded,
      overridesExisting,
      foldersAdded,
    };
  }

  return {
    isHttpUrl,
    toAsciiHost,
    getRegistrableSite,
    splitDeepSelector,
    isValidOverrideKey,
    matchesOverrideItem,
    isValidOverrideSelector,
    normalizeOverrideItem,
    normalizeOverrides,
    upsertSiteOverride,
    removeSiteOverride,
    updateSiteOverride,
    updateOverrideItemScope,
    buildSettingsExport,
    parseSettingsImport,
    mergeSettingsImport,
    parseSitePattern,
    normalizePatternString,
    normalizeTags,
    normalizeMode,
    normalizeDetect,
    normalizeSiteContrast,
    resolveContrastLevel,
    contrastLevelToRatio,
    normalizeExcludes,
    normalizeIncludes,
    sitePatternList,
    normalizeFolderId,
    normalizeFolders,
    normalizeSiteMeta,
    splitSiteStorage,
    combineSiteStorage,
    rebuildStorage,
    normalizeHealthRecord,
    appendHealthRecord,
    normalizeOverrideStatus,
    appendUpdateLog,
    STORAGE_VERSION,
    normalizeSiteEntry,
    normalizeSites,
    matchesSitePattern,
    matchesSiteEntry,
    findMatchingSites,
    isUrlMatched,
    resolveSiteEntry,
    resolveSiteMode,
    resolveSiteSettings,
    toggleSiteForUrl,
    setSiteModeForUrl,
    setSiteDetectForUrl,
    setSiteContrastForUrl,
    buildRegistrationPlan,
    toggleSubdomainWildcard,
  };
});