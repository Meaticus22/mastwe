

(function () {
  "use strict";

  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  var viewTitle = document.getElementById("viewTitle");
  var grid = document.getElementById("grid");
  var weekGrid = document.getElementById("weekGrid");
  var yearGrid = document.getElementById("yearGrid");
  var dayList = document.getElementById("dayList");
  var sections = {
    day: document.getElementById("view-day"),
    week: document.getElementById("view-week"),
    month: document.getElementById("view-month"),
    year: document.getElementById("view-year"),
    stats: document.getElementById("view-stats"),
    timer: document.getElementById("view-timer")
  };
  var tabs = {
    day: document.getElementById("tabDay"),
    week: document.getElementById("tabWeek"),
    month: document.getElementById("tabMonth"),
    year: document.getElementById("tabYear"),
    stats: document.getElementById("tabStats")
  };

  var panel = document.getElementById("panel");
  var panelDate = document.getElementById("panelDate");
  var itemList = document.getElementById("itemList");
  var addForm = document.getElementById("addForm");
  var titleInput = document.getElementById("titleInput");
  var timeInput = document.getElementById("timeInput");
  var dateInput = document.getElementById("dateInput");
  var remindSelect = document.getElementById("remindSelect");
  var kindEvent = document.getElementById("kindEvent");
  var kindTodo = document.getElementById("kindTodo");

  var dayForm = document.getElementById("dayForm");
  var dayTitle = document.getElementById("dayTitle");
  var dayTime = document.getElementById("dayTime");
  var dayRemind = document.getElementById("dayRemind");
  var daySubmit = document.getElementById("daySubmit");
  var dayCancel = document.getElementById("dayCancel");
  var panelSubmit = document.getElementById("panelSubmit");
  var panelCancel = document.getElementById("panelCancel");
  var exportBtn = document.getElementById("exportBtn");
  var importBtn = document.getElementById("importBtn");
  var importFile = document.getElementById("importFile");
  var toast = document.getElementById("toast");
  var toastTimer = null;
  var themeBtn = document.getElementById("themeBtn");
  var dayProgressEl = document.getElementById("dayProgress");
  var syncBtn = document.getElementById("syncBtn");
  var syncPanel = document.getElementById("syncPanel");
  var closeSync = document.getElementById("closeSync");
  var feedUrl = document.getElementById("feedUrl");
  var saveFeed = document.getElementById("saveFeed");
  var syncNowBtn = document.getElementById("syncNowBtn");
  var clearFeed = document.getElementById("clearFeed");
  var syncStatus = document.getElementById("syncStatus");
  var courseList = document.getElementById("courseList");
  var typeList = document.getElementById("typeList");
  var hiddenSection = document.getElementById("hiddenSection");
  var hiddenList = document.getElementById("hiddenList");

  var now = new Date();
  var view = "month";
  var theme = "dark";
  var viewYear = now.getFullYear();
  var viewMonth = now.getMonth();
  var weekStart = startOfWeek(new Date(now));
  var dayDate = ymd(now);
  var selectedDate = null;
  var kind = "event";
  var cache = {};

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function key(y, m, d) { return y + "-" + pad(m + 1) + "-" + pad(d); }
  function parseKey(ds) { var p = ds.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function startOfWeek(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return x; }
  function fmtTime(hhmm) {
    var p = (hhmm || "09:00").split(":"), h = +p[0], m = +p[1];
    var ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12;
    return h12 + ":" + pad(m) + ap;
  }
  function prettyDate(ds, withYear) {
    var d = parseKey(ds);
    var s = DAYS[d.getDay()] + ", " + MONTHS[d.getMonth()] + " " + d.getDate();
    return withYear ? s + ", " + d.getFullYear() : s;
  }
  function sortedItems(dateStr) {
    return ((cache[dateStr] || []).slice()).sort(function (a, b) {
      var ta = a.time || "99:99", tb = b.time || "99:99";
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    });
  }

  function defaultTimeFor(ds) {
    if (ds === ymd(new Date())) {
      var h = new Date().getHours();
      return pad(h >= 23 ? 23 : h + 1) + ":00";
    }
    return "09:00";
  }

  function newId() { return "i" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function ensureIds() {

    var changed = false;
    Object.keys(cache).forEach(function (k) {
      (cache[k] || []).forEach(function (it) {
        if (!it.id) { it.id = newId(); changed = true; }
      });
    });
    if (changed) save();
  }
  function loadAll(cb) {
    chrome.storage.local.get(["events", "ui", "whiteboardNotes", "customFonts"], function (res) {
      cache = res.events || {};
      ensureIds();
      customFonts = res.customFonts || {};
      injectCustomFonts();
      if (res.ui && res.ui.view && sections[res.ui.view]) view = res.ui.view;
      theme = (res.ui && res.ui.theme) || "dark";
      accentName = (res.ui && res.ui.accent) || "Amber";
      fontName = (res.ui && res.ui.font) || "DM Sans";
      wbFontName = (res.ui && res.ui.wbFont) || "Caveat";
      seasonsOn = !res.ui || res.ui.seasons !== false;
      quotesOn = !res.ui || res.ui.quotes !== false;
      corners = (res.ui && res.ui.corners) || "square";
      monthStyle = (res.ui && res.ui.monthStyle) || "classic";
      fontColor = (res.ui && res.ui.fontColor) || "";
      customDoodle = (res.ui && res.ui.customDoodle) || "";
      showTimes = !res.ui || res.ui.showTimes !== false;
      wbNotesText.value = res.whiteboardNotes || "";
      buildFontSelects();
      renderGfAdded();
      applyTheme();
      applyAccent();
      applyFontColor();
      applyFont();
      applyWbFont();
      applyCorners();
      applyMonthStyle();
      seasonsToggle.checked = seasonsOn;
      quotesToggle.checked = quotesOn;
      timesToggle.checked = showTimes;
      renderQuote();
      cb();
    });
  }
  function save() {
    chrome.storage.local.set({ events: cache }, function () {
      chrome.runtime.sendMessage({ type: "resync" });
    });
  }
  function saveView() {
    chrome.storage.local.set({ ui: { view: view, theme: theme, accent: accentName, font: fontName, wbFont: wbFontName, seasons: seasonsOn, quotes: quotesOn, corners: corners, monthStyle: monthStyle, fontColor: fontColor, customDoodle: customDoodle, showTimes: showTimes, } });
  }
  function applyFontColor() {
    var root = document.documentElement.style;
    if (fontColor) {
      root.setProperty("--ink", fontColor);
      var n = parseInt(fontColor.slice(1), 16);
      var r = Math.round(((n >> 16) & 255) * 0.55 + 128 * 0.45);
      var g = Math.round(((n >> 8) & 255) * 0.55 + 128 * 0.45);
      var b = Math.round((n & 255) * 0.55 + 128 * 0.45);
      root.setProperty("--dim", "rgb(" + r + "," + g + "," + b + ")");
    } else {
      root.removeProperty("--ink");
      root.removeProperty("--dim");
    }
    renderFontColorSwatches();
  }
  var FONT_COLORS = ["", "#232323", "#31456b", "#5b2333", "#14532d", "#7c2d12", "#6d28d9"];
  function renderFontColorSwatches() {
    var wrap = document.getElementById("fontColorSwatches");
    if (!wrap) return;
    wrap.replaceChildren();
    FONT_COLORS.forEach(function (hex) {
      var b = document.createElement("button");
      b.className = "swatch" + (fontColor === hex ? " selected" : "");
      b.style.background = hex || "linear-gradient(135deg, #f5f5f5 50%, #2b2b2b 50%)";
      b.title = hex ? hex : "default";
      b.setAttribute("aria-label", hex ? "Font color " + hex : "Default font color");
      b.addEventListener("click", function () { fontColor = hex; applyFontColor(); saveView(); });
      wrap.appendChild(b);
    });
    var inp = document.createElement("input");
    inp.type = "color";
    inp.className = "swatch-input";
    inp.value = fontColor && FONT_COLORS.indexOf(fontColor) < 0 ? fontColor : "#888888";
    inp.title = "Custom font color";
    inp.setAttribute("aria-label", "Custom font color");
    inp.addEventListener("input", function () { fontColor = inp.value; applyFontColor(); saveView(); });
    wrap.appendChild(inp);
  }
  function applyCustomDoodle() {
    decorateTitle();
    paintTimerDoodle();
  }
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", theme);
    themeBtn.textContent = theme === "dark" ? "light" : "dark";
  }
  themeBtn.addEventListener("click", function () {
    theme = theme === "dark" ? "light" : "dark";
    applyTheme();
    applyAccent();
    saveView();
  });

  var ACCENTS = [
    { name: "Amber",  dark: { a: "#ffd60a", d: "#8a7305", b: "#1d1a00" }, light: { a: "#c99300", d: "#8a6d00", b: "#fff1bd" } },
    { name: "Orange", dark: { a: "#ff9f0a", d: "#9a5f06", b: "#211304" }, light: { a: "#d97a06", d: "#9a5f06", b: "#ffe8c7" } },
    { name: "Red",    dark: { a: "#ff6b6b", d: "#9e3d3d", b: "#220d0d" }, light: { a: "#d63d3d", d: "#9e3d3d", b: "#ffdbdb" } },
    { name: "Green",  dark: { a: "#4ade80", d: "#2f8a4e", b: "#0a1f13" }, light: { a: "#1f9d4d", d: "#2f8a4e", b: "#d6f5df" } },
    { name: "Blue",   dark: { a: "#5b9cf5", d: "#38629e", b: "#0b1526" }, light: { a: "#2f6fd0", d: "#38629e", b: "#dbe9fd" } },
    { name: "Purple", dark: { a: "#b388f5", d: "#6e4fa3", b: "#170f26" }, light: { a: "#7c4fd0", d: "#6e4fa3", b: "#e9defc" } },
    { name: "Pink",   dark: { a: "#f472b6", d: "#96517e", b: "#220f1a" }, light: { a: "#d14d8d", d: "#96517e", b: "#fbdcef" } }
  ];
  var accentName = "Amber";
  var fontColor = "";
  var customDoodle = "";
  var settingsBtn = document.getElementById("settingsBtn");
  var settingsModal = document.getElementById("settingsModal");
  var closeSettings = document.getElementById("closeSettings");
  var accentSwatches = document.getElementById("accentSwatches");

  function accentPreset() {
    if (accentName && accentName.charAt(0) === "#" && /^[0-9a-fA-F]{6}$/.test(accentName.slice(1))) return customAccent(accentName);
    for (var i = 0; i < ACCENTS.length; i++) {
      if (ACCENTS[i].name === accentName) return ACCENTS[i];
    }
    return ACCENTS[0];
  }
  function shade(hex, amt) {

    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var t = amt < 0 ? 0 : 255, p = Math.abs(amt) / 100;
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function customAccent(hex) {
    return {
      name: hex,
      dark: { a: hex, d: shade(hex, -38), b: shade(hex, -88) },
      light: { a: hex, d: shade(hex, -35), b: shade(hex, 88) }
    };
  }
  function applyAccent() {
    var t = theme === "light" ? accentPreset().light : accentPreset().dark;
    var root = document.documentElement.style;
    root.setProperty("--accent", t.a);
    root.setProperty("--accent-dim", t.d);
    root.setProperty("--accent-bg", t.b);
    renderSwatches();
  }
  function renderSwatches() {
    accentSwatches.innerHTML = "";
    var isCustom = accentName && accentName.charAt(0) === "#";
    ACCENTS.forEach(function (p) {
      var b = document.createElement("button");
      b.className = "swatch" + (p.name === accentName ? " selected" : "");
      b.style.background = p.dark.a;
      b.title = p.name;
      b.setAttribute("aria-label", p.name + " accent");
      b.addEventListener("click", function () {
        accentName = p.name;
        applyAccent();
        saveView();
      });
      accentSwatches.appendChild(b);
    });

    var wrap = document.createElement("label");
    wrap.className = "swatch custom-wrap" + (isCustom ? " selected" : "");
    wrap.title = "Custom color";
    var pick = document.createElement("input");
    pick.type = "color";
    pick.className = "swatch-pick";
    pick.value = isCustom ? accentName : "#ffd60a";
    pick.setAttribute("aria-label", "Custom accent color");
    pick.addEventListener("input", function () {
      accentName = pick.value;
      var t = theme === "light" ? customAccent(accentName).light : customAccent(accentName).dark;
      var root = document.documentElement.style;
      root.setProperty("--accent", t.a);
      root.setProperty("--accent-dim", t.d);
      root.setProperty("--accent-bg", t.b);
      saveView();
    });
    pick.addEventListener("change", function () { renderSwatches(); });
    wrap.appendChild(pick);
    accentSwatches.appendChild(wrap);
  }
  function openSettings() { settingsModal.hidden = false; }
  function closeSettingsModal() { settingsModal.hidden = true; }
  settingsBtn.addEventListener("click", function () { openSettings(); });
  closeSettings.addEventListener("click", function () { closeSettingsModal(); });
  settingsModal.addEventListener("click", function (e) {
    if (e.target === settingsModal) closeSettingsModal();
  });

  var corners = "square";
  var cornerSeg = document.getElementById("cornerSeg");
  function applyCorners() {
    document.documentElement.setAttribute("data-corners", corners);
    var btns = cornerSeg.querySelectorAll(".seg-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("active", btns[i].getAttribute("data-corners") === corners);
    }
  }
  cornerSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".seg-btn") : null;
    if (!b) return;
    corners = b.getAttribute("data-corners");
    applyCorners();
    saveView();
  });

  var monthStyle = "classic";
  var monthStyleSeg = document.getElementById("monthStyleSeg");
  var wbNotes = document.getElementById("wbNotes");
  var wbNotesText = document.getElementById("wbNotesText");
  function isWhiteboard() { return monthStyle === "whiteboard"; }
  function applyMonthStyle() {
    var wb = isWhiteboard();
    document.documentElement.setAttribute("data-monthstyle", wb ? "whiteboard" : "classic");
    wbNotes.hidden = !(wb && view === "month");
    var btns = monthStyleSeg.querySelectorAll(".seg-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("active", btns[i].getAttribute("data-monthstyle") === monthStyle);
    }
    var fsEl = document.getElementById("fontSection");
    var wsEl = document.getElementById("wbFontSection");
    if (fsEl) fsEl.hidden = wb;
    if (wsEl) wsEl.hidden = !wb;
  }
  monthStyleSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".seg-btn") : null;
    if (!b) return;
    monthStyle = b.getAttribute("data-monthstyle");
    applyMonthStyle();
    decorateTitle();
    saveView();
  });
  var wbNotesT = null;
  wbNotesText.addEventListener("input", function () {
    clearTimeout(wbNotesT);
    wbNotesT = setTimeout(function () {
      chrome.storage.local.set({ whiteboardNotes: wbNotesText.value });
    }, 600);
  });

  var FONTS = [
    { name: "DM Sans", stack: "\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Inter, Helvetica, Arial, sans-serif" },
    { name: "Inter", stack: "\"Inter\", \"DM Sans\", -apple-system, sans-serif" },
    { name: "Space Grotesk", stack: "\"Space Grotesk\", \"DM Sans\", -apple-system, sans-serif" },
    { name: "Outfit", stack: "\"Outfit\", \"DM Sans\", -apple-system, sans-serif" },
    { name: "IBM Plex Mono", stack: "\"IBM Plex Mono\", ui-monospace, SFMono-Regular, monospace" },
    { name: "Fraunces", stack: "\"Fraunces\", Georgia, serif" },
    { name: "Newsreader", stack: "\"Newsreader\", Georgia, serif" },
    { name: "Patrick Hand", stack: "\"Patrick Hand\", \"Comic Sans MS\", cursive" }
  ];
  var fontName = "DM Sans";
  var wbFontName = "Caveat";
  var CAVEAT = { name: "Caveat", stack: "\"Caveat\", \"Comic Sans MS\", cursive" };
  var customFonts = {};
  var fontSelect = document.getElementById("fontSelect");
  var wbFontSelect = document.getElementById("wbFontSelect");
  function allFontChoices() {
    var list = FONTS.slice();
    Object.keys(customFonts).sort().forEach(function (n) {
      list.push({ name: n, stack: "\"" + n + "\", \"DM Sans\", sans-serif" });
    });
    return list;
  }
  function fontStack(name, choices) {
    for (var i = 0; i < choices.length; i++) {
      if (choices[i].name === name) return choices[i].stack;
    }
    return choices[0].stack;
  }
  function buildFontSelects() {
    var cf = fontSelect.value, cw = wbFontSelect.value;
    fontSelect.innerHTML = "";
    wbFontSelect.innerHTML = "";
    allFontChoices().forEach(function (f) {
      var o = document.createElement("option");
      o.value = f.name;
      o.textContent = f.name;
      fontSelect.appendChild(o);
    });
    [CAVEAT].concat(allFontChoices()).forEach(function (f) {
      var o = document.createElement("option");
      o.value = f.name;
      o.textContent = f.name;
      wbFontSelect.appendChild(o);
    });
    fontSelect.value = cf || fontName;
    wbFontSelect.value = cw || wbFontName;
  }
  function applyFont() {
    document.documentElement.style.setProperty("--font-body", fontStack(fontName, allFontChoices()));
    fontSelect.value = fontName;
  }
  function applyWbFont() {
    document.documentElement.style.setProperty("--wb-font", fontStack(wbFontName, [CAVEAT].concat(allFontChoices())));
    wbFontSelect.value = wbFontName;
  }
  fontSelect.addEventListener("change", function () {
    fontName = fontSelect.value;
    applyFont();
    saveView();
  });
  wbFontSelect.addEventListener("change", function () {
    wbFontName = wbFontSelect.value;
    applyWbFont();
    saveView();
  });
  function injectCustomFonts() {
    Object.keys(customFonts).forEach(function (n) {
      if (injectedFonts[n]) return;
      injectedFonts[n] = true;
      var weights = customFonts[n];
      Object.keys(weights).forEach(function (w) {
        var st = document.createElement("style");
        st.setAttribute("data-gfont", n);
        st.textContent = "@font-face{font-family:\"" + n + "\";font-style:normal;font-weight:" + w + ";font-display:swap;src:url(" + weights[w] + ") format(\"woff2\");}";
        document.head.appendChild(st);
      });
    });
  }
  var injectedFonts = {};

  var GF_POPULAR = ["Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Raleway", "Nunito", "Quicksand", "Comfortaa", "Rubik", "Work Sans", "Manrope", "Ubuntu", "Noto Sans", "Playfair Display", "Merriweather", "Lora", "PT Serif", "Libre Baskerville", "Cormorant Garamond", "Oswald", "Bebas Neue", "Abril Fatface", "Lobster", "Dancing Script", "Pacifico", "Shadows Into Light", "Kalam", "Indie Flower", "Architects Daughter", "Gochi Hand", "Nanum Pen Script", "Caveat", "Patrick Hand", "Roboto Mono", "JetBrains Mono", "Fira Code", "Source Code Pro", "Space Mono", "IBM Plex Sans", "IBM Plex Serif", "Zilla Slab", "Bitter", "Arvo", "Inter Tight", "DM Serif Display", "Fraunces", "Newsreader", "Outfit"];
  var gfInput = document.getElementById("gfInput");
  var gfList = document.getElementById("gfList");
  GF_POPULAR.forEach(function (n) {
    var o = document.createElement("option");
    o.value = n;
    gfList.appendChild(o);
  });
  function blobToDataUrl(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }
  function renderGfAdded() {
    var box = document.getElementById("gfAdded");
    box.innerHTML = "";
    Object.keys(customFonts).sort().forEach(function (n) {
      var row = document.createElement("div");
      row.className = "gf-row-item";
      var s = document.createElement("span");
      s.textContent = n;
      s.style.fontFamily = "\"" + n + "\", sans-serif";
      row.appendChild(s);
      var x = document.createElement("button");
      x.className = "cp-x";
      x.textContent = "×";
      x.setAttribute("aria-label", "Remove " + n);
      x.addEventListener("click", function () {
        delete customFonts[n];
        document.querySelectorAll("style[data-gfont=\"" + n + "\"]").forEach(function (st) { st.remove(); });
        delete injectedFonts[n];
        chrome.storage.local.set({ customFonts: customFonts }, function () {
          if (fontName === n) { fontName = "DM Sans"; applyFont(); }
          if (wbFontName === n) { wbFontName = "Caveat"; applyWbFont(); }
          buildFontSelects();
          renderGfAdded();
          saveView();
          showToast(n + " removed");
        });
      });
      row.appendChild(x);
      box.appendChild(row);
    });
  }
  function addGoogleFont() {
    var name = (gfInput.value || "").trim().replace(/\s+/g, " ");
    if (!name) return;
    if (customFonts[name]) { showToast("already added"); return; }
    showToast("downloading " + name + "…");
    var fam = name.split(" ").map(encodeURIComponent).join("+");
    fetch("https://fonts.googleapis.com/css2?family=" + fam + ":wght@400;700&display=swap")
      .then(function (r) {
        if (!r.ok) throw new Error("not found");
        return r.text();
      })
      .then(function (css) {
        var faces = [], re = /\/\* latin \*\/\s*@font-face\s*{([^}]*)}/g, m;
        while ((m = re.exec(css))) {
          var w = /font-weight:\s*(\d+)/.exec(m[1]);
          var u = /url\((https:[^)]+\.woff2)\)/.exec(m[1]);
          if (w && u) faces.push({ weight: w[1], url: u[1] });
        }
        if (!faces.length) throw new Error("not found");
        return Promise.all(faces.map(function (f) {
          return fetch(f.url).then(function (r) {
            if (!r.ok) throw new Error("download failed");
            return r.blob();
          }).then(function (b) {
            return blobToDataUrl(b).then(function (du) { return { weight: f.weight, dataUrl: du }; });
          });
        }));
      })
      .then(function (parts) {
        var entry = {};
        parts.forEach(function (p) { entry[p.weight] = p.dataUrl; });
        customFonts[name] = entry;
        chrome.storage.local.set({ customFonts: customFonts }, function () {
          injectCustomFonts();
          buildFontSelects();
          renderGfAdded();
          gfInput.value = "";
          showToast(name + " added — pick it in the font lists");
        });
      })
      .catch(function () {
        showToast("couldn't find \"" + name + "\" on Google Fonts");
      });
  }
  document.getElementById("gfAdd").addEventListener("click", addGoogleFont);
  gfInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addGoogleFont(); }
  });

  var SEASONS = {
    0: { emoji: "\u2744\uFE0F" },
    1: { emoji: "\uD83D\uDC98" },
    2: { emoji: "\u2618\uFE0F" },
    3: { emoji: "\uD83D\uDC23" },
    4: { emoji: "\uD83C\uDF38" },
    5: { emoji: "\u2600\uFE0F" },
    6: { emoji: "\uD83C\uDF86" },
    7: { emoji: "\uD83C\uDF3B" },
    8: { emoji: "\uD83C\uDF42" },
    9: { emoji: "\uD83C\uDF83", spooky: true },
    10: { emoji: "\uD83E\uDD83" },
    11: { emoji: "\uD83C\uDF84" }
  };
  var seasonsOn = true;
  var titleDate = null;
  var seasonsToggle = document.getElementById("seasonsToggle");
  var quotesToggle = document.getElementById("quotesToggle");
  var quotesOn = true;
  seasonsToggle.addEventListener("change", function () {
    seasonsOn = seasonsToggle.checked;
    saveView();
    decorateTitle();
  });
  quotesToggle.addEventListener("change", function () {
    quotesOn = quotesToggle.checked;
    saveView();
    lastQuoteDay = "";
    renderQuote();
  });
  var timesToggle = document.getElementById("timesToggle");
  var showTimes = true;
  timesToggle.addEventListener("change", function () {
    showTimes = timesToggle.checked;
    saveView();
    render();
    if (!panel.hidden && selectedDate) renderItems();
  });
  document.getElementById("replayTutorial").addEventListener("click", function () {
    closeSettingsModal();
    openTutorial();
  });
  function decorateTitle() {
    viewTitle.classList.remove("spooky");
    var olds = viewTitle.querySelectorAll(".doodle");
    for (var di = 0; di < olds.length; di++) olds[di].remove();
    if (!titleDate) return;
    if (customDoodle) {
      var base0 = viewTitle.textContent;
      viewTitle.textContent = "";
      var cd = document.createElement("span");
      cd.className = "doodle custom-doodle";
      cd.setAttribute("aria-hidden", "true");
      cd.style.backgroundImage = "url(\"" + customDoodle + "\")";
      var t0 = document.createElement("span");
      t0.textContent = base0;
      var cd2 = document.createElement("span");
      cd2.className = "doodle custom-doodle doodle-flip";
      cd2.setAttribute("aria-hidden", "true");
      cd2.style.backgroundImage = "url(\"" + customDoodle + "\")";
      viewTitle.appendChild(cd);
      viewTitle.appendChild(t0);
      viewTitle.appendChild(cd2);
      return;
    }
    if (!seasonsOn) return;
    var m = titleDate.getMonth();
    if (isWhiteboard()) {

      var base = viewTitle.textContent;
      viewTitle.textContent = "";
      var d1 = document.createElement("span");
      d1.className = "doodle dm" + m + "a";
      d1.setAttribute("aria-hidden", "true");
      var t = document.createElement("span");
      t.textContent = base;
      viewTitle.appendChild(d1);
      if (m === 9) {
        var d2 = document.createElement("span");
        d2.className = "doodle dm9b";
        d2.setAttribute("aria-hidden", "true");
        viewTitle.appendChild(d2);
      }
      viewTitle.appendChild(t);
      if (m === 9) {
        var d2f = document.createElement("span");
        d2f.className = "doodle dm9b doodle-flip";
        d2f.setAttribute("aria-hidden", "true");
        viewTitle.appendChild(d2f);
      }
      var d1f = document.createElement("span");
      d1f.className = "doodle dm" + m + "a doodle-flip";
      d1f.setAttribute("aria-hidden", "true");
      viewTitle.appendChild(d1f);
      return;
    }
    var s = SEASONS[m];
    if (!s) return;
    var base = viewTitle.textContent;
    viewTitle.innerHTML = "";
    var e1 = document.createElement("span");
    e1.className = "season-emoji";
    e1.textContent = s.emoji + "\u00A0";
    var t = document.createElement("span");
    t.textContent = base;
    var e2 = document.createElement("span");
    e2.className = "season-emoji";
    e2.textContent = "\u00A0" + s.emoji;
    viewTitle.appendChild(e1);
    viewTitle.appendChild(t);
    viewTitle.appendChild(e2);
    if (s.spooky) viewTitle.classList.add("spooky");
  }

  var QUOTES = [
    ["Don't watch the clock; do what it does. Keep going.", "Sam Levenson"],
    ["Success is the sum of small efforts, repeated day in and day out.", "Robert Collier"],
    ["The expert in anything was once a beginner.", "Helen Hayes"],
    ["Push yourself, because no one else is going to do it for you.", ""],
    ["Great things never come from comfort zones.", ""],
    ["Dream bigger. Do bigger.", ""],
    ["Don't stop when you're tired. Stop when you're done.", ""],
    ["The secret of getting ahead is getting started.", "Mark Twain"],
    ["It always seems impossible until it's done.", "Nelson Mandela"],
    ["There is no substitute for hard work.", "Thomas Edison"],
    ["The future depends on what you do today.", "Mahatma Gandhi"],
    ["It's not about perfect. It's about effort.", "Jillian Michaels"],
    ["Do something today that your future self will thank you for.", "Sean Patrick Flanery"],
    ["The best way to predict the future is to create it.", "Peter Drucker"],
    ["Hard work beats talent when talent doesn't work hard.", "Tim Notke"],
    ["Education is the most powerful weapon which you can use to change the world.", "Nelson Mandela"],
    ["The beautiful thing about learning is that no one can take it away from you.", "B.B. King"],
    ["Start where you are. Use what you have. Do what you can.", "Arthur Ashe"],
    ["Don't let what you cannot do interfere with what you can do.", "John Wooden"],
    ["Motivation gets you started. Habit keeps you going.", "Jim Ryun"],
    ["The mind is not a vessel to be filled, but a fire to be kindled.", "Plutarch"],
    ["One day at a time, one chapter at a time.", ""],
    ["Your only limit is you.", ""],
    ["A little progress each day adds up to big results.", ""],
    ["You've got this. One page, one problem, one win at a time.", ""],
    ["Stay focused and keep moving toward your goals.", ""],
    ["Learn as if you will live forever.", "Mahatma Gandhi"],
    ["What we learn with pleasure we never forget.", "Alfred Mercier"],
    ["Study now, shine later.", ""],
    ["Small steps every day lead somewhere big.", ""],
    ["Be stronger than your excuses.", ""],
    ["Done is better than perfect.", ""]
  ];
  var quoteEl = document.getElementById("quote");
  var lastQuoteDay = "";
  function renderQuote() {
    quoteEl.hidden = !quotesOn;
    if (!quotesOn) return;
    var k = ymd(new Date());
    if (k === lastQuoteDay && quoteEl.textContent) return;
    lastQuoteDay = k;
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 0);
    var day = Math.floor((now - start) / 86400000);
    var q = QUOTES[day % QUOTES.length];
    quoteEl.innerHTML = "";
    var qt = document.createElement("span");
    qt.textContent = "\u201C" + q[0] + "\u201D";
    quoteEl.appendChild(qt);
    if (q[1]) {
      var qa = document.createElement("span");
      qa.textContent = " \u2014 " + q[1];
      quoteEl.appendChild(qa);
    }
    quoteEl.classList.remove("q-in");
    void quoteEl.offsetWidth;
    quoteEl.classList.add("q-in");
  }

  var COURSE_PALETTE = ["#5b9cf5", "#63d68a", "#b388f5", "#f27373", "#f5b45b", "#5bd6e0", "#f08bbc", "#9ccc65", "#8fa3b8", "#ff9e6b", "#ffd60a", "#7e9bf5"];
  var canvas = { url: "", useSample: false, lastFetch: 0, items: {}, courseColors: {}, courseIcons: {}, typeIcons: {}, overrides: {}, done: {}, reminders: {}, hidden: {}, hiddenCourses: {}, priorities: {} };

  function loadCanvas(cb) {
    chrome.storage.local.get(["canvasUrl", "canvasUseSample", "canvasLastFetch", "canvasItems", "canvasCourseColors", "canvasCourseIcons", "canvasTypeIcons", "canvasOverrides", "canvasDone", "canvasReminders", "canvasHidden", "canvasHiddenCourses", "canvasPriorities"], function (res) {
      canvas.url = res.canvasUrl || "";
      canvas.useSample = !!res.canvasUseSample;
      canvas.lastFetch = res.canvasLastFetch || 0;
      canvas.items = res.canvasItems || {};
      canvas.courseColors = res.canvasCourseColors || {};
      canvas.courseIcons = res.canvasCourseIcons || {};
      canvas.typeIcons = res.canvasTypeIcons || {};
      canvas.overrides = res.canvasOverrides || {};
      canvas.done = res.canvasDone || {};
      canvas.reminders = res.canvasReminders || {};
      canvas.hidden = res.canvasHidden || {};
      canvas.hiddenCourses = res.canvasHiddenCourses || {};
      canvas.priorities = res.canvasPriorities || {};
      cb();
    });
  }
  function saveCanvas() {
    chrome.storage.local.set({
      canvasUrl: canvas.url, canvasUseSample: canvas.useSample, canvasLastFetch: canvas.lastFetch,
      canvasItems: canvas.items, canvasCourseColors: canvas.courseColors,
      canvasCourseIcons: canvas.courseIcons, canvasTypeIcons: canvas.typeIcons,
      canvasOverrides: canvas.overrides, canvasDone: canvas.done, canvasReminders: canvas.reminders,
      canvasHidden: canvas.hidden, canvasHiddenCourses: canvas.hiddenCourses,
      canvasPriorities: canvas.priorities
    }, function () { chrome.runtime.sendMessage({ type: "resync" }); });
  }

  function zonedToUtc(tz, y, mo, d, h, mi) {
    var guess = Date.UTC(y, mo - 1, d, h, mi);
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hour12: false,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    function offsetAt(ms) {
      var o = {};
      fmt.formatToParts(new Date(ms)).forEach(function (x) { o[x.type] = x.value; });
      return Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute, +o.second) - ms;
    }
    var off = offsetAt(guess);
    off = offsetAt(guess - off);
    return new Date(guess - off);
  }
  function parseICSDate(prop, val) {
    var tzid = /TZID=([^;:]+)/.exec(prop);
    if (/VALUE=DATE/.test(prop)) {
      var m0 = /^(\d{4})(\d{2})(\d{2})$/.exec(val);
      if (!m0) return null;
      return { date: m0[1] + "-" + m0[2] + "-" + m0[3], time: null };
    }
    var m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(val);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], dt;
    if (m[7] === "Z") dt = new Date(Date.UTC(y, mo - 1, d, h, mi));
    else if (tzid) dt = zonedToUtc(tzid[1], y, mo, d, h, mi);
    else dt = new Date(y, mo - 1, d, h, mi);
    return { date: ymd(dt), time: pad(dt.getHours()) + ":" + pad(dt.getMinutes()) };
  }
  function cleanCourse(s) {
    return (s || "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  }
  function normalizeCourse(s) {
    s = (s || "").trim();
    var mu = /^([A-Za-z]+)_(\d+)/.exec(s);
    if (mu) return mu[1] + " " + mu[2];
    s = cleanCourse(s);
    s = s.replace(/\s*\(.*?\)\s*/g, " ").trim();
    s = s.replace(/\s*-\s*Fall\s*\d*\s*$/i, "").trim();
    return s;
  }
  function extractCourse(ev) {
    var summary = ev.summary || "", m;

    m = /\[(.+?)\]\s*$/.exec(summary);
    if (m) return { course: normalizeCourse(m[1]), title: summary.slice(0, m.index).trim() };
    m = /^([A-Za-z]{2,6}\s*\d{3,4}[A-Za-z]?(?:\s+[A-Za-z]+)?)\s*[-–:]\s+/.exec(summary);
    if (m) return { course: cleanCourse(m[1]), title: summary.slice(m[0].length) };
    m = /^([A-Za-z]+_\d+(?:_\d+)*)\s*[-–:]\s+/.exec(summary);
    if (m) return { course: cleanCourse(m[1].split("_").slice(0, 2).join(" ")), title: summary.slice(m[0].length) };
    var desc = ev.description || "";
    m = /course\s*:\s*([^\n\\]+)/i.exec(desc);
    if (m) return { course: cleanCourse(m[1]), title: summary };
    return { course: "Canvas", title: summary };
  }
  function parseICS(text) {
    var lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    var unfolded = [];
    lines.forEach(function (ln) {
      if (/^[ \t]/.test(ln) && unfolded.length) unfolded[unfolded.length - 1] += ln.slice(1);
      else unfolded.push(ln);
    });
    var items = [], cur = null;
    unfolded.forEach(function (ln) {
      if (ln === "BEGIN:VEVENT") cur = {};
      else if (ln === "END:VEVENT") { if (cur && cur.uid && cur.dtstart) items.push(cur); cur = null; }
      else if (cur) {
        var idx = ln.indexOf(":");
        if (idx < 0) return;
        var prop = ln.slice(0, idx), val = ln.slice(idx + 1);
        if (prop === "UID") cur.uid = val;
        else if (prop.indexOf("DTSTART") === 0) cur.dtstart = parseICSDate(prop, val);
        else if (prop === "SUMMARY") cur.summary = val.replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/g, " ");
        else if (prop === "DESCRIPTION") cur.description = val.replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/g, "\n");
        else if (prop === "URL" || prop.indexOf("URL;") === 0) cur.url = val;
      }
    });
    return items.map(function (ev) {
      var cc = extractCourse(ev);
      return { uid: ev.uid, title: cc.title || "untitled", course: cc.course, date: ev.dtstart.date, time: ev.dtstart.time, description: cleanDescription(ev.description), url: ev.url || "" };
    });
  }
  function cleanDescription(d) {
    if (!d) return "";
    var t = String(d).replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
    return t.length > 600 ? t.slice(0, 600).trim() + "…" : t;
  }

  function courseColor(course) {
    course = course || "Canvas";
    if (!canvas.courseColors[course]) {
      var h = 0, i;
      for (i = 0; i < course.length; i++) h = ((h * 31) + course.charCodeAt(i)) >>> 0;
      var used = {};
      Object.keys(canvas.courseColors).forEach(function (c) { used[canvas.courseColors[c]] = 1; });
      var idx = h % COURSE_PALETTE.length, tries = 0;
      while (used[COURSE_PALETTE[idx]] && tries < COURSE_PALETTE.length) { idx = (idx + 1) % COURSE_PALETTE.length; tries++; }
      canvas.courseColors[course] = COURSE_PALETTE[idx];
      chrome.storage.local.set({ canvasCourseColors: canvas.courseColors });
    }
    return canvas.courseColors[course];
  }
  function setCourseColor(course, hex) {
    canvas.courseColors[course] = hex;
    chrome.storage.local.set({ canvasCourseColors: canvas.courseColors }, function () {
      render();
      renderSyncPanel();
    });
  }

  var GLYPHS = {
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.6 10.6 0 012 12s3.5-7 10-7c2.4 0 4.5.8 6.2 1.9M22 12s-3.5 7-10 7c-2.4 0-4.5-.8-6.2-1.9"/><path d="M9.9 4.24A9.5 9.5 0 0112 5c6.5 0 10 7 10 7a17.6 17.6 0 01-2.16 3.19M14.12 14.12A3 3 0 119.88 9.88"/><path d="M2 2l20 20"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>',
    question: '<svg viewBox="0 0 24 24"><text x="12" y="18" text-anchor="middle" font-size="17" font-weight="600" fill="currentColor" font-family="inherit">?</text></svg>',
    bubble: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6l-5.2 9.4A2 2 0 006.6 21h10.8a2 2 0 001.8-2.6L14 9V3"/></svg>',
    screen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4M8 20h8"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19a2 2 0 002 2h13"/></svg>',
    cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M22 9v5"/></svg>'
  };
  var GLYPH_ORDER = ["pencil", "doc", "question", "bubble", "star", "flask", "screen", "book", "cap"];
  var TYPE_ORDER = ["exam", "quiz", "discussion", "lab", "presentation", "homework", "reading"];
  var TYPE_PATTERNS = {
    exam: /exam|midterm|final/i,
    quiz: /quiz/i,
    discussion: /discussion/i,
    lab: /\blab\b/i,
    presentation: /presentation/i,
    homework: /homework|\bhw\b/i,
    reading: /reading|chapter|section/i
  };
  var TYPE_DEFAULT_GLYPH = { assignment: "pencil", homework: "doc", quiz: "question", discussion: "bubble", exam: "star", lab: "flask", presentation: "screen", reading: "book" };
  var TYPE_LABELS = { assignment: "assignments", homework: "homework", quiz: "quizzes", discussion: "discussions", exam: "exams", lab: "labs", presentation: "presentations", reading: "readings" };
  function detectType(title) {
    title = title || "";
    for (var i = 0; i < TYPE_ORDER.length; i++) {
      if (TYPE_PATTERNS[TYPE_ORDER[i]].test(title)) return TYPE_ORDER[i];
    }
    return "assignment";
  }
  function courseGlyph(course) { return canvas.courseIcons[course] || "cap"; }
  function typeGlyph(type) { return canvas.typeIcons[type] || TYPE_DEFAULT_GLYPH[type] || "pencil"; }
  function cycleGlyph(kind, key) {
    var cur = kind === "course" ? courseGlyph(key) : typeGlyph(key);
    var next = GLYPH_ORDER[(GLYPH_ORDER.indexOf(cur) + 1) % GLYPH_ORDER.length];
    if (kind === "course") canvas.courseIcons[key] = next;
    else canvas.typeIcons[key] = next;
    saveCanvas();
    render();
    renderSyncPanel();
  }

  function canvasOn(dateStr) {
    var out = [];
    Object.keys(canvas.items).forEach(function (uid) {
      if (canvas.hidden[uid]) return;
      var it = canvas.items[uid];
      if (canvas.hiddenCourses[it.course || "Canvas"]) return;
      var d = canvas.overrides[uid] || it.date;
      if (d !== dateStr) return;
      out.push({
        id: "c" + uid, uid: uid, isCanvas: true,
        title: it.title, course: it.course, color: courseColor(it.course),
        type: detectType(it.title),
        time: it.time || "09:00", allDay: !it.time,
        done: !!canvas.done[uid],
        remind: canvas.reminders[uid] || 0,
        priority: canvas.priorities[uid] || "",
        moved: !!canvas.overrides[uid],
        description: it.description || "",
        url: it.url || ""
      });
    });
    return out.sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; });
  }
  function allForDate(dateStr) {
    return sortedItems(dateStr).concat(canvasOn(dateStr)).sort(function (a, b) {
      var ta = a.time || "99:99", tb = b.time || "99:99";
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    });
  }

  function applyCanvasFeed(parsed) {
    var fresh = {};
    parsed.forEach(function (it) { if (it.uid && it.date) fresh[it.uid] = it; });
    ["overrides", "done", "reminders"].forEach(function (k) {
      Object.keys(canvas[k]).forEach(function (uid) { if (!fresh[uid]) delete canvas[k][uid]; });
    });
    canvas.items = fresh;
    saveCanvas();
    render();
    if (!panel.hidden && selectedDate) renderItems();
  }  function feedOrigin(url) {
    try { return new URL(url).origin + "/*"; }
    catch (e) { return null; }
  }
  function refreshCanvas(manual) {
    if (!canvas.url) return;
    var origin = feedOrigin(canvas.url);
    if (!origin) {
      if (manual) showToast("that doesn't look like a valid feed URL");
      renderSyncPanel();
      return;
    }
    if (!manual) {

      chrome.permissions.contains({ origins: [origin] }, function (has) {
        if (has) doFetchCanvas(false); else renderSyncPanel();
      });
      return;
    }

    chrome.permissions.request({ origins: [origin] }, function (granted) {
      if (granted) doFetchCanvas(true);
      else { renderSyncPanel(); showToast("permission needed to reach that feed"); }
    });
  }
  function doFetchCanvas(manual) {
    canvas.lastFetch = Date.now();
    chrome.storage.local.set({ canvasLastFetch: canvas.lastFetch });
    var p = fetch(canvas.url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.text();
    });
    p.then(function (text) {
      var parsed = parseICS(text);
      applyCanvasFeed(parsed);
      renderSyncPanel();
      if (manual) showToast("canvas synced · " + parsed.length + " assignments");
    }).catch(function () {
      renderSyncPanel();
      showToast("couldn't reach Canvas — showing cached");
    });
  }
  function maybeRefreshCanvas() {
    if (!canvas.url) return;
    if (Date.now() - (canvas.lastFetch || 0) < 60 * 1000) return;
    refreshCanvas(false);
  }

  function syncStatusText() {
    if (!canvas.url) return "not connected";
    if (!canvas.lastFetch) return "not synced yet";
    var mins = Math.floor((Date.now() - canvas.lastFetch) / 60000);
    var n = Object.keys(canvas.items).length;
    return "synced " + (mins < 1 ? "just now" : mins + "m ago") + " · " + n + " assignments";
  }
  function renderSyncPanel() {
    syncStatus.textContent = syncStatusText();
    var courses = {};
    Object.keys(canvas.items).forEach(function (uid) { courses[canvas.items[uid].course || "Canvas"] = 1; });
    courseList.innerHTML = "";
    Object.keys(courses).sort().forEach(function (c) {
      var li = document.createElement("li");
      li.className = "course-row";
      var pick = document.createElement("input");
      pick.type = "color";
      pick.className = "cpick";
      pick.title = "Pick any color";
      pick.setAttribute("aria-label", "Pick a color for " + c);
      pick.value = courseColor(c);
      pick.addEventListener("input", function () { setCourseColor(c, pick.value); });
      var ibtn = document.createElement("button");
      ibtn.className = "ibtn";
      ibtn.title = "Change icon";
      ibtn.setAttribute("aria-label", "Change icon for " + c);
      ibtn.innerHTML = GLYPHS[courseGlyph(c)] || "";
      ibtn.addEventListener("click", function () { cycleGlyph("course", c); });
      var nm = document.createElement("span");
      nm.textContent = c;
      var hide = document.createElement("button");
      hide.className = "ibtn" + (canvas.hiddenCourses[c] ? " off" : "");
      hide.title = canvas.hiddenCourses[c] ? "Show this course" : "Hide this course";
      hide.setAttribute("aria-label", (canvas.hiddenCourses[c] ? "Show " : "Hide ") + c);
      hide.innerHTML = GLYPHS[canvas.hiddenCourses[c] ? "eyeOff" : "eye"] || "";
      hide.addEventListener("click", function () {
        if (canvas.hiddenCourses[c]) delete canvas.hiddenCourses[c];
        else canvas.hiddenCourses[c] = true;
        saveCanvas();
        renderSyncPanel();
        render();
        showToast(canvas.hiddenCourses[c] ? c + " hidden from calendar" : c + " shown");
      });
      li.appendChild(pick);
      li.appendChild(ibtn);
      li.appendChild(hide);
      li.appendChild(nm);
      if (canvas.hiddenCourses[c]) li.classList.add("course-hidden");
      courseList.appendChild(li);
    });
    var types = ["assignment"].concat(TYPE_ORDER);
    typeList.innerHTML = "";
    types.forEach(function (t) {
      var li = document.createElement("li");
      li.className = "course-row";
      var ibtn = document.createElement("button");
      ibtn.className = "ibtn";
      ibtn.title = "Change icon";
      ibtn.setAttribute("aria-label", "Change icon for " + TYPE_LABELS[t]);
      ibtn.innerHTML = GLYPHS[typeGlyph(t)] || "";
      ibtn.addEventListener("click", function () { cycleGlyph("type", t); });
      var nm = document.createElement("span");
      nm.textContent = TYPE_LABELS[t];
      li.appendChild(ibtn);
      li.appendChild(nm);
      typeList.appendChild(li);
    });

    var hiddenUids = Object.keys(canvas.hidden || {}).filter(function (uid) { return canvas.items[uid]; });
    hiddenSection.hidden = hiddenUids.length === 0;
    hiddenList.innerHTML = "";
    hiddenUids.forEach(function (uid) {
      var it = canvas.items[uid];
      var li = document.createElement("li");
      li.className = "course-row";
      var nm = document.createElement("span");
      nm.textContent = it.title;
      nm.title = it.title;
      var rb = document.createElement("button");
      rb.className = "ghost-btn";
      rb.textContent = "restore";
      rb.addEventListener("click", function () {
        delete canvas.hidden[uid];
        saveCanvas();
        renderSyncPanel();
        render();
        showToast("restored");
      });
      li.appendChild(nm);
      li.appendChild(rb);
      hiddenList.appendChild(li);
    });
  }
  function openSync() {
    feedUrl.value = canvas.url || "";
    renderSyncPanel();
    syncPanel.hidden = false;
  }
  function closeSyncPanel() { syncPanel.hidden = true; }
  syncBtn.addEventListener("click", openSync);
  closeSync.addEventListener("click", closeSyncPanel);
  saveFeed.addEventListener("click", function () {
    var url = feedUrl.value.trim();
    canvas.url = url;
    canvas.useSample = false;
    saveCanvas();
    renderSyncPanel();
    if (!url) return;
    var origin = feedOrigin(url);
    if (!origin) { showToast("that doesn't look like a valid feed URL"); return; }

    chrome.permissions.request({ origins: [origin] }, function (granted) {
      if (granted) doFetchCanvas(true);
      else showToast("permission needed to reach that Canvas site");
    });
  });
  syncNowBtn.addEventListener("click", function () { refreshCanvas(true); });
  clearFeed.addEventListener("click", function () {
    canvas.url = ""; canvas.useSample = false; canvas.items = {};
    canvas.overrides = {}; canvas.done = {}; canvas.reminders = {};
    saveCanvas();
    render();
    renderSyncPanel();
  });

  function chipEl(it, dateStr) {
    var c = document.createElement("div");
    c.className = "chip" + (it.isCanvas ? " canvas" : (it.kind === "todo" ? " todo" : "")) + (it.done ? " done" : "");
    if (it.isCanvas) c.style.setProperty("--cc", it.color);
    var tp = it.isCanvas ? it.type : (it.kind === "todo" ? detectType(it.title) : null);
    if (tp) {
      var ic = document.createElement("span");
      ic.className = "cico";
      ic.innerHTML = GLYPHS[typeGlyph(tp)] || "";
      c.appendChild(ic);
    }
    var tm = document.createElement("span");
    tm.className = "ct";
    tm.textContent = it.allDay ? "" : (it.time ? fmtTime(it.time) : "");
    var t = document.createElement("span");
    t.className = "ctitle";
    t.textContent = it.title;
    t.title = it.title;
    if (showTimes) c.appendChild(tm);
    c.appendChild(t);
    var x = document.createElement("span");
    x.className = "chip-x";
    x.textContent = "×";
    x.title = "Delete";
    x.setAttribute("aria-label", "Delete " + it.title);
    x.addEventListener("click", function (e) { e.stopPropagation(); e.preventDefault(); deleteChip(it, dateStr); });
    x.addEventListener("mousedown", function (e) { e.stopPropagation(); });
    c.appendChild(x);
    c.addEventListener("click", function (e) { e.stopPropagation(); openChipPopup(it, dateStr, c); });
    c.draggable = true;
    c.addEventListener("dragstart", function (e) {
      if (e.target.classList && e.target.classList.contains("chip-x")) { e.preventDefault(); return; }
      e.dataTransfer.setData("text/plain", JSON.stringify(it.isCanvas ? { canvasUid: it.uid, from: dateStr } : { id: it.id, from: dateStr }));
      e.dataTransfer.effectAllowed = "move";
    });
    return c;
  }
  function makeDroppable(el, dateStr) {    el.addEventListener("dragover", function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      el.classList.add("drop-hint");
    });
    el.addEventListener("dragleave", function () { el.classList.remove("drop-hint"); });
    el.addEventListener("drop", function (e) {
      e.preventDefault();
      el.classList.remove("drop-hint");
      var data;
      try { data = JSON.parse(e.dataTransfer.getData("text/plain")); } catch (err) { return; }
      if (!data || !data.from) return;
      if (data.canvasUid) {
        var cv = canvas.items[data.canvasUid];
        if (!cv) return;
        if ((canvas.overrides[data.canvasUid] || cv.date) === dateStr) return;
        canvas.overrides[data.canvasUid] = dateStr;
        saveCanvas();
        render();
        showToast("moved to " + prettyDate(dateStr));
        return;
      }
      if (!data.id || data.from === dateStr) return;
      var src = cache[data.from] || [];
      var idx = -1;
      for (var i = 0; i < src.length; i++) { if (src[i].id === data.id) { idx = i; break; } }
      if (idx < 0) return;
      var moved = src.splice(idx, 1)[0];
      if (!src.length) delete cache[data.from];
      (cache[dateStr] = cache[dateStr] || []).push(moved);
      save();
      render();
      showToast("moved to " + prettyDate(dateStr));
    });
  }

  document.addEventListener("dragend", function () {
    var hs = document.querySelectorAll(".drop-hint");
    for (var i = 0; i < hs.length; i++) hs[i].classList.remove("drop-hint");
  });
  function deleteChip(it, dateStr) {
    if (it.isCanvas) {

      canvas.hidden[it.uid] = true;
      saveCanvas();
      render();
      showToast("hidden — restore anytime in sync settings");
      return;
    }
    var arr = cache[dateStr] || [];
    cache[dateStr] = arr.filter(function (x) { return x.id !== it.id; });
    if (!cache[dateStr].length) delete cache[dateStr];
    save();
    render();
    if (selectedDate === dateStr) renderItems();
    showToast("deleted");
  }

  var chipPopup = null;
  function chipPopupOutside(e) {
    if (chipPopup && !chipPopup.contains(e.target)) closeChipPopup();
  }
  function chipPopupKey(e) {
    if (e.key === "Escape") closeChipPopup();
  }
  function closeChipPopup() {
    if (chipPopup) { chipPopup.remove(); chipPopup = null; }
    document.removeEventListener("mousedown", chipPopupOutside);
    document.removeEventListener("keydown", chipPopupKey);
  }
  function openChipPopup(it, dateStr, anchor) {
    closeChipPopup();
    var pop = document.createElement("div");
    pop.className = "chip-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", it.title);
    var head = document.createElement("div");
    head.className = "cp-head";
    var tp = it.isCanvas ? it.type : (it.kind === "todo" ? detectType(it.title) : null);
    if (tp) {
      var ic = document.createElement("span");
      ic.className = "cico";
      ic.innerHTML = GLYPHS[typeGlyph(tp)] || "";
      head.appendChild(ic);
    }
    var title = document.createElement("div");
    title.className = "cp-title";
    title.textContent = it.title;
    head.appendChild(title);
    var x = document.createElement("button");
    x.className = "cp-x";
    x.textContent = "×";
    x.setAttribute("aria-label", "Close");
    x.addEventListener("click", closeChipPopup);
    head.appendChild(x);
    pop.appendChild(head);
    var meta = document.createElement("div");
    meta.className = "cp-meta";
    if (it.isCanvas) {
      var pill = document.createElement("span");
      pill.className = "cp-course";
      pill.style.setProperty("--cc", it.color);
      pill.textContent = it.course || "Canvas";
      meta.appendChild(pill);
    } else {
      var kind = document.createElement("span");
      kind.className = "cp-kind";
      kind.textContent = it.kind === "todo" ? "todo" : "event";
      meta.appendChild(kind);
    }
    var dt = document.createElement("span");
    dt.className = "cp-date";
    dt.textContent = prettyDate(dateStr) + (it.allDay ? " · all day" : " · " + fmtTime(it.time || "09:00"));
    if (it.isCanvas && it.moved) dt.textContent += " · moved";
    meta.appendChild(dt);
    pop.appendChild(meta);
    if (it.isCanvas && it.description) {
      var d = document.createElement("div");
      d.className = "cp-desc";
      d.textContent = it.description;
      pop.appendChild(d);
    }
    var acts = document.createElement("div");
    acts.className = "cp-actions";
    var openDayBtn = document.createElement("button");
    openDayBtn.className = "ghost-btn";
    openDayBtn.textContent = "open day";
    openDayBtn.addEventListener("click", function () { closeChipPopup(); openDay(dateStr); });
    acts.appendChild(openDayBtn);
    var timBtn = document.createElement("button");
    timBtn.className = "ghost-btn";
    timBtn.textContent = "⏱ timer";
    timBtn.addEventListener("click", function () { closeChipPopup(); startTimerFor(it, dateStr); });
    acts.appendChild(timBtn);
    if (it.isCanvas && it.url) {
      var link = document.createElement("a");
      link.className = "ghost-btn";
      link.href = it.url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "view in Canvas ↗";
      acts.appendChild(link);
    }
    var del = document.createElement("button");
    del.className = "ghost-btn danger";
    del.textContent = it.isCanvas ? "hide" : "delete";
    del.addEventListener("click", function () { closeChipPopup(); deleteChip(it, dateStr); });
    acts.appendChild(del);
    pop.appendChild(acts);
    document.body.appendChild(pop);
    chipPopup = pop;
    var r = anchor.getBoundingClientRect();
    var pw = 320, ph = Math.min(pop.offsetHeight, 420);
    var x0 = Math.min(Math.max(8, r.left), window.innerWidth - pw - 8);
    var y0 = r.bottom + 8;
    if (y0 + ph > window.innerHeight - 8) y0 = Math.max(8, r.top - ph - 8);
    pop.style.left = Math.max(8, x0) + "px";
    pop.style.top = y0 + "px";
    setTimeout(function () {
      document.addEventListener("mousedown", chipPopupOutside);
      document.addEventListener("keydown", chipPopupKey);
    }, 0);
  }
  function itemRow(it, dateStr, refresh, onEdit) {
    var li = document.createElement("li");
    li.className = "item" + (it.done ? " done" : "");
    var c = document.createElement("button");
    c.className = "check";
    c.setAttribute("aria-label", "Mark done");
    c.addEventListener("click", function () {
      var r = c.getBoundingClientRect();
      var nowDone;
      if (it.isCanvas) {
        nowDone = !canvas.done[it.uid];
        if (canvas.done[it.uid]) delete canvas.done[it.uid];
        else canvas.done[it.uid] = 1;
        saveCanvas();
      } else {
        it.done = !it.done;
        nowDone = it.done;
        save();
      }
      refresh();
      if (nowDone && (it.kind === "todo" || it.isCanvas)) maybeDayComplete(dateStr, r.left + r.width / 2, r.top + r.height / 2);
    });
    li.appendChild(c);
    var tm = document.createElement("span");
    tm.className = "time";
    tm.textContent = it.time ? fmtTime(it.time) : "—";
    if (showTimes) li.appendChild(tm);
    var t = document.createElement("span");
    t.className = "title";
    var itp = it.isCanvas ? it.type : (it.kind === "todo" ? detectType(it.title) : null);
    if (itp) {
      var tic = document.createElement("span");
      tic.className = "tico";
      tic.innerHTML = GLYPHS[typeGlyph(itp)] || "";
      t.appendChild(tic);
      t.appendChild(document.createTextNode(" "));
    }
    t.appendChild(document.createTextNode(it.title));
    t.title = it.title;
    li.appendChild(t);
    var tag = document.createElement("span");
    tag.className = "tag";
    if (it.isCanvas) {
      tag.textContent = it.course || "canvas";
      tag.classList.add("cc");
      tag.style.setProperty("--cc", it.color);
    } else {
      tag.textContent = it.kind;
    }
    li.appendChild(tag);
    if (onEdit && !it.isCanvas) {
      var edit = document.createElement("button");
      edit.className = "edit";
      edit.setAttribute("aria-label", "Edit");
      edit.textContent = "✎";
      edit.addEventListener("click", function () { onEdit(it, dateStr); });
      li.appendChild(edit);
    }
    if (!it.isCanvas) {
      var del = document.createElement("button");
      del.className = "del";
      del.setAttribute("aria-label", "Delete");
      del.textContent = "×";
      del.addEventListener("click", function () {
        cache[dateStr] = (cache[dateStr] || []).filter(function (x) { return x.id !== it.id; });
        if (!cache[dateStr].length) delete cache[dateStr];
        save(); refresh();
      });
      li.appendChild(del);
    } else {
      var hide = document.createElement("button");
      hide.className = "del";
      hide.setAttribute("aria-label", "Hide");
      hide.title = "Hide (restore in sync settings)";
      hide.textContent = "×";
      hide.addEventListener("click", function () {
        canvas.hidden[it.uid] = true;
        saveCanvas();
        refresh();
        showToast("hidden — restore anytime in sync settings");
      });
      li.appendChild(hide);
    }
    return li;
  }

  function dayTodos(dateStr) {
    return sortedItems(dateStr).filter(function (it) { return it.kind === "todo"; }).concat(canvasOn(dateStr));
  }
  function updateDayProgress() {
    var all = dayTodos(dayDate);
    if (!all.length) { dayProgressEl.hidden = true; return; }
    var done = all.filter(function (it) { return it.done; }).length;
    dayProgressEl.hidden = false;
    dayProgressEl.textContent = done + "/" + all.length;
    dayProgressEl.setAttribute("aria-label", done + " of " + all.length + " done");
  }
  function burst(vx, vy) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var layer = document.getElementById("confettiLayer");
    if (!layer) return;
    var lr = layer.getBoundingClientRect();
    if (!lr.width || !lr.height) return;
    var x = vx - lr.left, y = vy - lr.top;
    var colors = ["#ffc53d", "#ffffff", "#5b9cf5", "#63d68a", "#b388f5", "#f27373"];
    for (var i = 0; i < 60; i++) {
      var s = document.createElement("span");
      s.className = "confetti";
      s.style.background = colors[i % colors.length];
      s.style.left = x + "px";
      s.style.top = y + "px";
      layer.appendChild(s);
      (function (el) {
        var ang = Math.random() * Math.PI * 2;
        var dist = 80 + Math.random() * 150;
        var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 70;
        var rot = (Math.random() * 540 - 270) + "deg";
        var anim = el.animate([
          { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + dx + "px," + dy + "px) rotate(" + rot + ")", opacity: 0 }
        ], { duration: 900 + Math.random() * 700, easing: "cubic-bezier(.2,.7,.3,1)" });
        anim.onfinish = function () { el.remove(); };
        setTimeout(function () { el.remove(); }, 2200);
      })(s);
    }
  }
  function maybeDayComplete(dateStr, x, y) {
    var all = dayTodos(dateStr);
    if (!all.length) return;
    var done = all.filter(function (it) { return it.done; }).length;
    if (done === all.length) {
      burst(x, y);
      setTimeout(function () { burst(x, y); }, 180);
      var list = document.getElementById("dayList");
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (list && !reduced) {
        list.classList.remove("celebrate-fall");
        void list.offsetWidth;
        list.classList.add("celebrate-fall");
        setTimeout(function () {
          list.classList.remove("celebrate-fall");
          dayFellDown = true;
          if (view === "day") renderDayList();
        }, 1650);
      } else {
        dayFellDown = true;
        if (view === "day") renderDayList();
      }
      showToast("day complete!");
    }
  }

  function dayRow(it) {
    var li = document.createElement("li");
    li.className = "drow" + (it.done ? " done" : "");
    var main = document.createElement("div");
    main.className = "dmain";
    var kind = document.createElement("div");
    kind.className = "dkind";
    if (it.isCanvas) {
      var kic = document.createElement("span");
      kic.className = "kico";
      kic.innerHTML = GLYPHS[courseGlyph(it.course)] || "";
      kind.appendChild(kic);
      kind.appendChild(document.createTextNode(" " + (it.course || "canvas")));
      kind.classList.add("cc");
      kind.style.setProperty("--cc", it.color);
    } else {
      kind.textContent = it.kind;
    }
    var title = document.createElement("div");
    title.className = "dtitle";
    var ttp = it.isCanvas ? it.type : (it.kind === "todo" ? detectType(it.title) : null);
    if (ttp) {
      var tic = document.createElement("span");
      tic.className = "tico";
      tic.innerHTML = GLYPHS[typeGlyph(ttp)] || "";
      title.appendChild(tic);
      title.appendChild(document.createTextNode(" "));
    }
    title.appendChild(document.createTextNode(it.title));
    title.title = it.title;
    var time = document.createElement("div");
    time.className = "dtime";
    time.textContent = !showTimes ? "" : (it.allDay ? "all day" : (it.time ? fmtTime(it.time) : ""));
    main.appendChild(kind);
    main.appendChild(title);
    main.appendChild(time);
    li.appendChild(main);
    li.dataset.pri = it.priority || "";
    var psel = document.createElement("select");
    psel.className = "pri-sel" + (it.priority ? " pri-" + it.priority : "");
    psel.title = "Priority";
    psel.setAttribute("aria-label", "Priority");
    [["", "—"], ["low", "low"], ["medium", "med"], ["high", "high"]].forEach(function (o) {
      var op = document.createElement("option");
      op.value = o[0];
      op.textContent = o[1];
      psel.appendChild(op);
    });
    psel.value = it.priority || "";
    psel.addEventListener("change", function () {
      var v = psel.value;
      if (it.isCanvas) {
        if (v) canvas.priorities[it.uid] = v;
        else delete canvas.priorities[it.uid];
        saveCanvas();
      } else {
        if (v) it.priority = v;
        else delete it.priority;
        save();
      }
      renderDayList();
    });
    li.insertBefore(psel, main);
    var tbtn = document.createElement("button");
    tbtn.type = "button";
    tbtn.className = "tbtn";
    tbtn.innerHTML = TIMER_ICON;
    tbtn.setAttribute("data-tkey", dayDate + "|" + (it.isCanvas ? "c" + it.uid : it.id));
    tbtn.title = "Start focus timer";
    tbtn.setAttribute("aria-label", "Start focus timer for " + it.title);
    tbtn.addEventListener("click", function () { startTimerFor(it, dayDate); });
    var timeRow = document.createElement("div");
    timeRow.className = "dtimerow";
    time.parentNode.insertBefore(timeRow, time);
    timeRow.appendChild(time);
    timeRow.appendChild(tbtn);
    if (it.isCanvas) {
      var sel = document.createElement("select");
      sel.className = "remind-sel";
      sel.title = "Reminder";
      sel.setAttribute("aria-label", "Reminder");
      var cur = canvas.reminders[it.uid];
      [["-1", "off"], ["0", "at time"], ["5", "5m"], ["15", "15m"], ["30", "30m"], ["60", "1h"], ["1440", "1d"]].forEach(function (o) {
        var op = document.createElement("option");
        op.value = o[0];
        op.textContent = o[1];
        if ((cur === undefined && o[0] === "-1") || String(cur) === o[0]) op.selected = true;
        sel.appendChild(op);
      });
      sel.addEventListener("change", function () {
        var v = parseInt(sel.value, 10);
        if (v < 0) delete canvas.reminders[it.uid];
        else canvas.reminders[it.uid] = v;
        saveCanvas();
      });
      li.appendChild(sel);
    }
    if (it.kind === "todo" || it.isCanvas) {
      var c = document.createElement("button");
      c.className = "check";
      c.setAttribute("aria-label", "Mark done");
      c.addEventListener("click", function () {
        var r = c.getBoundingClientRect();
        var nowDone;
        if (it.isCanvas) {
          nowDone = !canvas.done[it.uid];
          if (canvas.done[it.uid]) delete canvas.done[it.uid];
          else canvas.done[it.uid] = 1;
          saveCanvas();
        } else {
          it.done = !it.done;
          nowDone = it.done;
          save();
        }
        renderDayList();
        render();
        if (nowDone) maybeDayComplete(dayDate, r.left + r.width / 2, r.top + r.height / 2);
      });
      li.appendChild(c);
    }
    if (!it.isCanvas) {
      var edit = document.createElement("button");
      edit.className = "edit";
      edit.setAttribute("aria-label", "Edit");
      edit.textContent = "✎";
      edit.addEventListener("click", function () { startDayEdit(it); });
      li.appendChild(edit);
      var del = document.createElement("button");
      del.className = "del";
      del.setAttribute("aria-label", "Delete");
      del.textContent = "×";
      del.addEventListener("click", function () {
        cache[dayDate] = (cache[dayDate] || []).filter(function (x) { return x.id !== it.id; });
        if (!cache[dayDate].length) delete cache[dayDate];
        save();
        renderDayList();
        render();
      });
      li.appendChild(del);
    }
    return li;
  }
  function addItem(dateStr, data) {
    var item = {
      id: newId(),
      title: data.title,
      kind: data.kind,
      time: data.time || "09:00",
      remind: data.remind || 0,
      done: false
    };
    if (data.priority) item.priority = data.priority;
    (cache[dateStr] = cache[dateStr] || []).push(item);
    save();
    render();
    if (!panel.hidden && selectedDate === dateStr) renderItems();
    if (view === "day" && dayDate === dateStr) renderDayList();
  }

  function setView(v) {
    cancelDayEdit();
    view = v;
    Object.keys(tabs).forEach(function (k) { tabs[k].classList.toggle("active", k === v); });
    Object.keys(sections).forEach(function (k) { sections[k].hidden = (k !== v); });
    applyMonthStyle();
    saveView();
    render();
  }
  Object.keys(tabs).forEach(function (k) {
    tabs[k].addEventListener("click", function () { setView(k); });
  });

  function render() {
    Object.keys(tabs).forEach(function (k) { tabs[k].classList.toggle("active", k === view); });
    Object.keys(sections).forEach(function (k) { sections[k].hidden = (k !== view); });
    titleDate = null;
    document.getElementById("prev").hidden = view === "stats";
    document.getElementById("next").hidden = view === "stats";
    applyMonthStyle();
    if (view === "month") renderMonth();
    else if (view === "week") renderWeek();
    else if (view === "day") renderDay();
    else if (view === "stats") renderStats();
    else if (view === "timer") renderTimerView();
    else renderYear();
    decorateTitle();
  }

  function renderMonth() {
    viewTitle.textContent = MONTHS[viewMonth] + " " + viewYear;
    titleDate = new Date(viewYear, viewMonth, 1);
    renderQuote();
    grid.innerHTML = "";
    var first = new Date(viewYear, viewMonth, 1).getDay();
    var days = new Date(viewYear, viewMonth + 1, 0).getDate();
    var prevDays = new Date(viewYear, viewMonth, 0).getDate();
    var todayKey = ymd(new Date());

    function cell(y, m, d, other) {
      var k = key(y, m, d);
      var b = document.createElement("div");
      b.className = "cell" + (other ? " other" : "") + (k === todayKey ? " today" : "") + (k < todayKey ? " past" : "");
      b.setAttribute("role", "gridcell");
      b.setAttribute("tabindex", "0");
      var num = document.createElement("span");
      num.className = "num";
      num.textContent = d;
      b.appendChild(num);
      var items = allForDate(k);
      var wrap = document.createElement("div");
      wrap.className = "cell-items";
      items.forEach(function (it) { wrap.appendChild(chipEl(it, k)); });
      b.appendChild(wrap);
      makeDroppable(b, k);
      b.addEventListener("click", function () { openDay(k); });
      b.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDay(k); }
      });
      grid.appendChild(b);
    }

    for (var i = first - 1; i >= 0; i--) cell(viewMonth === 0 ? viewYear - 1 : viewYear, viewMonth === 0 ? 11 : viewMonth - 1, prevDays - i, true);
    for (var d = 1; d <= days; d++) cell(viewYear, viewMonth, d, false);
    var filled = first + days;
    var tail = (7 - (filled % 7)) % 7;
    for (var t = 1; t <= tail; t++) cell(viewMonth === 11 ? viewYear + 1 : viewYear, viewMonth === 11 ? 0 : viewMonth + 1, t, true);
  }

  function weekTitleText() {
    var s = weekStart, e = addDays(weekStart, 6);
    var sm = MONTHS[s.getMonth()].slice(0, 3), em = MONTHS[e.getMonth()].slice(0, 3);
    if (s.getMonth() === e.getMonth()) return sm + " " + s.getDate() + " – " + e.getDate() + ", " + s.getFullYear();
    if (s.getFullYear() === e.getFullYear()) return sm + " " + s.getDate() + " – " + em + " " + e.getDate() + ", " + s.getFullYear();
    return sm + " " + s.getDate() + ", " + s.getFullYear() + " – " + em + " " + e.getDate() + ", " + e.getFullYear();
  }
  function renderWeek() {
    viewTitle.textContent = weekTitleText();
    titleDate = weekStart;
    weekGrid.innerHTML = "";
    var todayKey = ymd(new Date());
    for (var i = 0; i < 7; i++) {
      (function (i) {
        var d = addDays(weekStart, i);
        var k = ymd(d);
        var col = document.createElement("div");
        col.className = "wday" + (k === todayKey ? " today" : "") + (k < todayKey ? " past" : "");
        col.setAttribute("tabindex", "0");
        var head = document.createElement("div");
        head.className = "wday-head";
        var nm = document.createElement("span");
        nm.className = "wday-name";
        nm.textContent = DAYS[i];
        var num = document.createElement("span");
        num.className = "wday-num";
        num.textContent = d.getDate();
        head.appendChild(nm); head.appendChild(num);
        col.appendChild(head);
        var items = allForDate(k);
        items.forEach(function (it) { col.appendChild(chipEl(it, k)); });
        makeDroppable(col, k);
        function go() { openDay(k); }
        col.addEventListener("click", go);
        col.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
        });
        weekGrid.appendChild(col);
      })(i);
    }
    renderDeadlines();
  }

  function renderDay() {
    viewTitle.textContent = prettyDate(dayDate, true);
    titleDate = parseKey(dayDate);
    dayTime.value = defaultTimeFor(dayDate);
    renderDayList();
    updateDayProgress();
  }
  function fitDayTitles() {
    var titles = Array.prototype.slice.call(document.querySelectorAll("#dayList .dtitle"));
    if (!titles.length) return;
    titles.forEach(function (t) { t.style.fontSize = ""; });
    var base = parseFloat(getComputedStyle(titles[0]).fontSize) || 16;
    for (var cand = base; cand >= 12; cand -= 1) {
      titles.forEach(function (t) { t.style.fontSize = cand + "px"; });
      var allFit = titles.every(function (t) { return t.scrollWidth <= t.clientWidth + 1; });
      if (allFit) break;
    }
  }
  function renderDayList() {
    dayList.innerHTML = "";
    var todos = sortedItems(dayDate).filter(function (it) { return it.kind === "todo"; });
    var all = todos.concat(canvasOn(dayDate)).sort(function (a, b) {
      var ta = a.time || "99:99", tb = b.time || "99:99";
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    });
    all.forEach(function (it) {
      dayList.appendChild(dayRow(it));
    });
    fitDayTitles();
    syncDayFocus();
    var allDone = all.length > 0 && all.every(function (it) { return it.done; });
    if (!allDone) dayFellDown = false;
    dayList.classList.toggle("fallen", dayFellDown && allDone);
    var dcc = document.getElementById("dayCompleteCard");
    if (dcc) dcc.hidden = !(dayFellDown && allDone);
  }
  var dayFellDown = false;
  function syncDayFocus() {
    var ul = document.getElementById("dayList");
    if (!ul) return;
    var key = timer ? timer.itemKey : null;
    var any = false;
    Array.prototype.forEach.call(ul.children, function (li) {
      var b = li.querySelector(".tbtn[data-tkey]");
      var on = !!(b && key && b.getAttribute("data-tkey") === key);
      li.classList.toggle("timer-active", on);
      if (on) any = true;
    });
    ul.classList.toggle("has-active", any);
  }

  var editingDayId = null;
  var dayPri = "";
  var dayPriSeg = document.getElementById("dayPriSeg");
  function paintDayPriSeg() {
    dayPriSeg.querySelectorAll(".seg-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-pri") === dayPri);
    });
  }
  dayPriSeg.addEventListener("click", function (e) {
    var b = e.target.closest(".seg-btn");
    if (!b) return;
    dayPri = b.getAttribute("data-pri");
    paintDayPriSeg();
  });
  function startDayEdit(it) {
    editingDayId = it.id;
    dayTitle.value = it.title;
    dayTime.value = it.time || "09:00";
    dayRemind.value = String(it.remind || 0);
    dayPri = it.priority || "";
    paintDayPriSeg();
    daySubmit.textContent = "save";
    dayCancel.hidden = false;
    dayTitle.focus();
  }
  function cancelDayEdit() {
    editingDayId = null;
    daySubmit.textContent = "add";
    dayCancel.hidden = true;
    dayTitle.value = "";
    dayTime.value = defaultTimeFor(dayDate);
    dayRemind.value = "0";
    dayPri = "";
    paintDayPriSeg();
  }
  dayCancel.addEventListener("click", cancelDayEdit);
  dayForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = dayTitle.value.trim();
    if (!title) return;
    var data = {
      title: title,
      kind: "todo",
      time: dayTime.value || "09:00",
      remind: parseInt(dayRemind.value, 10) || 0,
      priority: dayPri || undefined
    };
    if (editingDayId) {
      var items = cache[dayDate] || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === editingDayId) {
          items[i].title = data.title;
          items[i].kind = data.kind;
          items[i].time = data.time;
          items[i].remind = data.remind;
          if (dayPri) items[i].priority = dayPri;
          else delete items[i].priority;
          break;
        }
      }
      save();
      cancelDayEdit();
      renderDayList();
      render();
    } else {
      addItem(dayDate, data);
      dayTitle.value = "";
      dayPri = "";
      paintDayPriSeg();
      dayTitle.focus();
    }
  });

  function renderYear() {
    viewTitle.textContent = viewYear;
    yearGrid.innerHTML = "";
    for (var m = 0; m < 12; m++) {
      (function (m) {
        var wrap = document.createElement("div");
        wrap.className = "mini";
        wrap.setAttribute("tabindex", "0");
        var h = document.createElement("h3");
        h.textContent = MONTHS[m];
        wrap.appendChild(h);
        var g = document.createElement("div");
        g.className = "mgrid";
        var first = new Date(viewYear, m, 1).getDay();
        var days = new Date(viewYear, m + 1, 0).getDate();
        for (var i = 0; i < first; i++) g.appendChild(document.createElement("span"));
        for (var d = 1; d <= days; d++) {
          var s = document.createElement("span");
          s.textContent = d;
          var kk = key(viewYear, m, d);
          if ((cache[kk] || []).length || canvasOn(kk).length) s.className = "has-ev";
          g.appendChild(s);
        }
        wrap.appendChild(g);
        function go() { viewMonth = m; setView("month"); }
        wrap.addEventListener("click", go);
        wrap.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
        });
        yearGrid.appendChild(wrap);
      })(m);
    }
  }

  function openDay(k) {
    cancelDayEdit();
    selectedDate = k;
    panelDate.textContent = prettyDate(k, true);
    timeInput.value = defaultTimeFor(k);
    renderItems();
    panel.hidden = false;
    titleInput.focus();
    render();
  }
  function closePanel() {
    panel.hidden = true;
    cancelPanelEdit();
    selectedDate = null;
    render();
  }
  function fitPanelTitles() {

    requestAnimationFrame(function () {
      var titles = Array.prototype.slice.call(document.querySelectorAll("#itemList .title"));
      if (!titles.length) return;
      titles.forEach(function (t) { t.style.fontSize = ""; });
      var base = parseFloat(getComputedStyle(titles[0]).fontSize) || 15;
      for (var cand = base; cand >= 11; cand -= 1) {
        titles.forEach(function (t) { t.style.fontSize = cand + "px"; });
        var allFit = titles.every(function (t) { return t.scrollWidth <= t.clientWidth + 1; });
        if (allFit) break;
      }
    });
  }
  function renderItems() {
    itemList.innerHTML = "";
    var items = sortedItems(selectedDate);
    items.forEach(function (it) {
      itemList.appendChild(itemRow(it, selectedDate, function () { renderItems(); render(); }, function (item) { startPanelEdit(item); }));
    });
    canvasOn(selectedDate).forEach(function (it) {
      itemList.appendChild(itemRow(it, selectedDate, function () { renderItems(); render(); }, null));
    });
    fitPanelTitles();
  }
  function setKind(k) {
    kind = k;
    kindEvent.classList.toggle("active", k === "event");
    kindTodo.classList.toggle("active", k === "todo");
  }
  kindEvent.addEventListener("click", function () { setKind("event"); });
  kindTodo.addEventListener("click", function () { setKind("todo"); });

  var editingPanelId = null;
  function startPanelEdit(it) {
    editingPanelId = it.id;
    titleInput.value = it.title;
    timeInput.value = it.time || "09:00";
    dateInput.value = selectedDate || "";
    dateInput.hidden = false;
    remindSelect.value = String(it.remind || 0);
    setKind(it.kind === "todo" ? "todo" : "event");
    panelSubmit.textContent = "save";
    panelCancel.hidden = false;
    titleInput.focus();
  }
  function cancelPanelEdit() {
    editingPanelId = null;
    panelSubmit.textContent = "add";
    panelCancel.hidden = true;
    titleInput.value = "";
    dateInput.value = "";
    dateInput.hidden = true;
    setKind("event");
    if (selectedDate) timeInput.value = defaultTimeFor(selectedDate);
    remindSelect.value = "0";
  }
  panelCancel.addEventListener("click", cancelPanelEdit);
  addForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = titleInput.value.trim();
    if (!title || !selectedDate) return;
    var data = {
      title: title,
      kind: kind,
      time: timeInput.value || "09:00",
      remind: parseInt(remindSelect.value, 10) || 0
    };
    if (editingPanelId) {
      var items = cache[selectedDate] || [];
      var newDate = (dateInput.value || selectedDate);
      var moved = null;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === editingPanelId) {
          items[i].title = data.title;
          items[i].kind = data.kind;
          items[i].time = data.time;
          items[i].remind = data.remind;
          if (newDate !== selectedDate) moved = items.splice(i, 1)[0];
          break;
        }
      }
      if (moved) {
        if (!items.length) delete cache[selectedDate];
        (cache[newDate] = cache[newDate] || []).push(moved);
        showToast("moved to " + prettyDate(newDate));
      }
      save();
      cancelPanelEdit();
      renderItems();
      render();
    } else {
      addItem(selectedDate, data);
      titleInput.value = "";
      titleInput.focus();
    }
  });

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 2600);
  }
  var CANVAS_KEYS = ["canvasUrl", "canvasItems", "canvasCourseColors", "canvasCourseIcons", "canvasTypeIcons", "canvasOverrides", "canvasDone", "canvasReminders", "canvasHidden", "canvasHiddenCourses", "canvasPriorities"];
  exportBtn.addEventListener("click", function () {
    chrome.storage.local.get(["events", "ui", "deadlines", "whiteboardNotes", "focusSessions", "statsRingRange", "statsCompare", "timerBreakDur", "customFonts"].concat(CANVAS_KEYS), function (res) {
      var data = {
        app: "amber-tab",
        version: 2,
        exportedAt: new Date().toISOString(),
        events: res.events || {},
        ui: res.ui || {},
        deadlines: res.deadlines || [],
        whiteboardNotes: res.whiteboardNotes || "",
        focusSessions: res.focusSessions || [],
        statsRingRange: res.statsRingRange || "week",
        statsCompare: !!res.statsCompare,
        timerBreakDur: res.timerBreakDur || 300,
        customFonts: res.customFonts || {},
        canvas: {}
      };
      CANVAS_KEYS.forEach(function (k) { data.canvas[k] = res[k]; });
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "amber-tab-backup-" + ymd(new Date()) + ".json";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      showToast("backup exported");
    });
  });
  importBtn.addEventListener("click", function () { importFile.click(); });
  importFile.addEventListener("change", function () {
    var f = importFile.files && importFile.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(r.result);
        if (!data || typeof data !== "object" || !data.events || typeof data.events !== "object") throw new Error("bad file");

        chrome.storage.local.get(["events", "deadlines"], function (res) {
          chrome.storage.local.set({ preImportBackup: { savedAt: new Date().toISOString(), events: res.events || {}, deadlines: res.deadlines || [] } }, function () {
            var n = 0;
            Object.keys(data.events).forEach(function (ds) {
              var incoming = data.events[ds];
              if (!Array.isArray(incoming)) return;
              var byId = {};
              (cache[ds] || []).forEach(function (it) { byId[it.id] = it; });
              incoming.forEach(function (it) {
                if (!it || !it.id || !it.title) return;
                if (byId[it.id]) {
                  var ex = byId[it.id];
                  ex.title = it.title;
                  ex.kind = it.kind === "todo" ? "todo" : "event";
                  ex.time = it.time || "09:00";
                  ex.remind = it.remind || 0;
                  if (typeof it.done === "boolean") ex.done = it.done;
                  if (it.priority) ex.priority = it.priority; else delete ex.priority;
                } else {
                  byId[it.id] = {
                    id: it.id,
                    title: String(it.title).slice(0, 120),
                    kind: it.kind === "todo" ? "todo" : "event",
                    time: it.time || "09:00",
                    remind: it.remind || 0,
                    done: !!it.done,
                    priority: it.priority || undefined
                  };
                }
                n++;
              });
              cache[ds] = Object.keys(byId).map(function (id) { return byId[id]; });
            });
            if (data.ui && data.ui.view && sections[data.ui.view]) { view = data.ui.view; saveView(); }
            if (data.ui && data.ui.accent) { accentName = data.ui.accent; applyAccent(); saveView(); }
            if (data.ui && data.ui.font) { fontName = data.ui.font; applyFont(); saveView(); }
            if (data.ui && typeof data.ui.seasons === "boolean") { seasonsOn = data.ui.seasons; seasonsToggle.checked = seasonsOn; decorateTitle(); saveView(); }
            if (data.ui && typeof data.ui.quotes === "boolean") { quotesOn = data.ui.quotes; quotesToggle.checked = quotesOn; lastQuoteDay = ""; renderQuote(); saveView(); }
            if (data.ui && (data.ui.corners === "square" || data.ui.corners === "round")) { corners = data.ui.corners; applyCorners(); saveView(); }
            if (data.ui && (data.ui.monthStyle === "classic" || data.ui.monthStyle === "whiteboard")) { monthStyle = data.ui.monthStyle; applyMonthStyle(); decorateTitle(); saveView(); }
            if (typeof data.whiteboardNotes === "string") { wbNotesText.value = data.whiteboardNotes; chrome.storage.local.set({ whiteboardNotes: data.whiteboardNotes }); }
            if (data.ui && typeof data.ui.fontColor === "string") { fontColor = data.ui.fontColor; applyFontColor(); saveView(); }
            if (data.ui && typeof data.ui.customDoodle === "string") { customDoodle = data.ui.customDoodle; saveView(); decorateTitle(); paintTimerDoodle(); }
            if (Array.isArray(data.focusSessions)) {
              var sById = {};
              sessions.forEach(function (x) { sById[x.id] = x; });
              data.focusSessions.forEach(function (x) {
                if (x && x.id && typeof x.seconds === "number" && typeof x.start === "number") sById[x.id] = x;
              });
              sessions = Object.keys(sById).map(function (id) { return sById[id]; }).sort(function (a, b) { return a.start - b.start; });
              if (sessions.length > 1000) sessions = sessions.slice(sessions.length - 1000);
              saveSessions();
              n += data.focusSessions.length;
            }
            if (data.canvas && typeof data.canvas === "object") {
              var cset = {};
              CANVAS_KEYS.forEach(function (k) { if (data.canvas[k] !== undefined) cset[k] = data.canvas[k]; });
              chrome.storage.local.set(cset, function () { loadCanvas(function () { render(); }); });
            }
            if (data.statsRingRange) { statsRingRange = data.statsRingRange; chrome.storage.local.set({ statsRingRange: statsRingRange }); }
            if (typeof data.statsCompare === "boolean") { statsCompare = data.statsCompare; chrome.storage.local.set({ statsCompare: statsCompare }); }
            if (data.customFonts && typeof data.customFonts === "object") { customFonts = data.customFonts; chrome.storage.local.set({ customFonts: customFonts }); injectCustomFonts(); buildFontSelects(); }
            if (Array.isArray(data.deadlines)) {
              var dById = {};
              deadlines.forEach(function (d) { dById[d.id] = d; });
              data.deadlines.forEach(function (d) {
                if (!d || !d.id || !d.title || !d.date) return;
                if (dById[d.id]) {
                  dById[d.id].title = String(d.title).slice(0, 120);
                  dById[d.id].date = d.date;
                  dById[d.id].pinned = d.pinned ? 1 : 0;
                } else {
                  dById[d.id] = {
                    id: d.id,
                    title: String(d.title).slice(0, 120),
                    date: d.date,
                    pinned: d.pinned ? 1 : 0
                  };
                }
                n++;
              });
              deadlines = Object.keys(dById).map(function (id) { return dById[id]; });
              saveDeadlines();
            }
            save();
            render();
            if (!panel.hidden && selectedDate) renderItems();
            if (view === "day") renderDayList();
            showToast("imported " + n + " item" + (n === 1 ? "" : "s"));
          });
        });
      } catch (err) {
        showToast("couldn't read that file");
      }
    };
    r.readAsText(f);
    importFile.value = "";
  });

  document.getElementById("prev").addEventListener("click", function () {
    cancelDayEdit();
    if (view === "stats" || view === "timer") return;
    if (view === "month") { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } }
    else if (view === "week") { weekStart = addDays(weekStart, -7); }
    else if (view === "day") { dayDate = ymd(addDays(parseKey(dayDate), -1)); }
    else { viewYear--; }
    render();
  });
  document.getElementById("next").addEventListener("click", function () {
    cancelDayEdit();
    if (view === "stats" || view === "timer") return;
    if (view === "month") { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } }
    else if (view === "week") { weekStart = addDays(weekStart, 7); }
    else if (view === "day") { dayDate = ymd(addDays(parseKey(dayDate), 1)); }
    else { viewYear++; }
    render();
  });
  document.getElementById("closePanel").addEventListener("click", closePanel);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!settingsModal.hidden) closeSettingsModal();
    else if (!syncPanel.hidden) closeSyncPanel();
    else if (!panel.hidden) closePanel();
  });

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "f" && e.key !== "F") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = document.activeElement;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;

    if (view === "timer" || timer) { toggleTimerFullscreen(); return; }
    toggleFullscreen();
  });

  document.addEventListener("keydown", function (e) {
    if (e.code !== "Space" || view !== "timer") return;
    var t = document.activeElement;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.tagName === "BUTTON" || t.isContentEditable)) return;
    e.preventDefault();
    if (!timer) { timerMainBtn.click(); return; }
    if (timer.status === "running") pauseTimer(); else resumeTimer();
    paintTimer();
  });

  var bannerSeen = {};
  function bannerFireTime(item, dateStr) {
    var dp = dateStr.split("-").map(Number);
    var tp = (item.time || "09:00").split(":").map(Number);
    var d = new Date(dp[0], dp[1] - 1, dp[2], tp[0], tp[1], 0, 0);
    return d.getTime() - (item.remind || 0) * 60 * 1000;
  }
  function bannerFmtTime(hhmm) {
    var p = (hhmm || "09:00").split(":"), h = +p[0];
    return (h % 12 || 12) + ":" + p[1] + (h >= 12 ? "pm" : "am");
  }
  function showReminderBanner(title, sub) {
    var b = document.createElement("div");
    b.className = "reminder-banner";
    var t = document.createElement("div");
    t.className = "rb-title";
    t.textContent = title;
    var s = document.createElement("div");
    s.className = "rb-sub";
    s.textContent = sub;
    var x = document.createElement("button");
    x.className = "rb-x";
    x.type = "button";
    x.textContent = "\u00D7";
    x.setAttribute("aria-label", "Dismiss");
    x.addEventListener("click", function () { b.remove(); });
    b.appendChild(t);
    b.appendChild(s);
    b.appendChild(x);
    document.body.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 45000);
  }
  function checkFullscreenReminders() {
    if (!document.fullscreenElement) return;
    var now = Date.now();
    chrome.storage.local.get(["events", "canvasItems", "canvasOverrides", "canvasDone", "canvasReminders"], function (res) {
      var fresh = [];
      Object.keys(res.events || {}).forEach(function (ds) {
        (res.events[ds] || []).forEach(function (it) {
          if (it.done) return;
          var when = bannerFireTime(it, ds);
          if (when <= now && when > now - 120000 && !bannerSeen["e" + it.id]) {
            bannerSeen["e" + it.id] = true;
            fresh.push({ title: it.title, sub: (it.kind === "todo" ? "Todo" : "Event") + " \u00B7 " + bannerFmtTime(it.time) });
          }
        });
      });
      var ci = res.canvasItems || {}, ov = res.canvasOverrides || {}, dn = res.canvasDone || {}, rm = res.canvasReminders || {}, hd = res.canvasHidden || {}, hc = res.canvasHiddenCourses || {};
      Object.keys(ci).forEach(function (uid) {
        if (hd[uid] || dn[uid] || rm[uid] == null) return;
        var it = ci[uid];
        if (hc[it.course || "Canvas"]) return;
        var when = bannerFireTime({ time: it.time || "09:00", remind: rm[uid] }, ov[uid] || it.date);
        if (when <= now && when > now - 120000 && !bannerSeen["c" + uid]) {
          bannerSeen["c" + uid] = true;
          fresh.push({ title: it.title, sub: "Canvas assignment" });
        }
      });
      fresh.forEach(function (r) { showReminderBanner(r.title, r.sub); });
    });
  }
  setInterval(checkFullscreenReminders, 30000);

  var deadlineHero = document.getElementById("deadlineHero");
  var deadlineList = document.getElementById("deadlineList");
  var deadlineForm = document.getElementById("deadlineForm");
  var deadlineTitle = document.getElementById("deadlineTitle");
  var deadlineDate = document.getElementById("deadlineDate");
  var deadlineSubmit = document.getElementById("deadlineSubmit");
  var deadlineCancel = document.getElementById("deadlineCancel");
  var deadlines = [];
  var editingDeadlineId = null;

  function loadDeadlines(cb) {
    chrome.storage.local.get("deadlines", function (res) {
      deadlines = res.deadlines || [];
      cb();
    });
  }
  function saveDeadlines() {
    chrome.storage.local.set({ deadlines: deadlines });
  }
  function daysUntil(ds) {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((parseKey(ds) - t) / 86400000);
  }
  function countdownText(ds) {
    var n = daysUntil(ds);
    if (n <= 0) return "today";
    if (n === 1) return "tomorrow";
    return n + " days";
  }
  function sortedDeadlines() {
    var t = ymd(new Date());
    return deadlines
      .filter(function (d) { return d.date >= t; })
      .sort(function (a, b) {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      });
  }
  function deadlineRow(d) {
    var li = document.createElement("li");
    li.className = "deadline-row" + (d.pinned ? " pinned" : "");
    var main = document.createElement("div");
    main.className = "dd-main";
    var t = document.createElement("div");
    t.className = "dd-title";
    t.textContent = d.title;
    t.title = d.title;
    var dt = document.createElement("div");
    dt.className = "dd-date";
    dt.textContent = prettyDate(d.date, true);
    main.appendChild(t);
    main.appendChild(dt);
    var cd = document.createElement("div");
    cd.className = "dd-count";
    cd.textContent = countdownText(d.date);
    var pin = document.createElement("button");
    pin.className = "dd-btn";
    pin.textContent = d.pinned ? "unpin" : "pin";
    pin.setAttribute("aria-label", d.pinned ? "Unpin" : "Pin");
    pin.addEventListener("click", function () {
      d.pinned = !d.pinned;
      saveDeadlines();
      renderDeadlines();
    });
    var edit = document.createElement("button");
    edit.className = "dd-btn";
    edit.textContent = "✎";
    edit.setAttribute("aria-label", "Edit");
    edit.addEventListener("click", function () { startDeadlineEdit(d); });
    var del = document.createElement("button");
    del.className = "dd-btn";
    del.textContent = "×";
    del.setAttribute("aria-label", "Delete");
    del.addEventListener("click", function () {
      deadlines = deadlines.filter(function (x) { return x.id !== d.id; });
      saveDeadlines();
      renderDeadlines();
    });
    li.appendChild(main);
    li.appendChild(cd);
    li.appendChild(pin);
    li.appendChild(edit);
    li.appendChild(del);
    return li;
  }
  function renderDeadlines() {
    var list = sortedDeadlines();
    deadlineList.innerHTML = "";
    if (!list.length) {
      deadlineHero.hidden = true;
      return;
    }
    var hero = list[0];
    deadlineHero.hidden = false;
    deadlineHero.innerHTML = "";
    var n = daysUntil(hero.date);
    var lbl = document.createElement("div");
    lbl.className = "dh-label";
    lbl.textContent = "next up";
    var big = document.createElement("div");
    big.className = "dh-days";
    big.textContent = n <= 0 ? "today" : n + (n === 1 ? " day" : " days");
    var ttl = document.createElement("div");
    ttl.className = "dh-title";
    ttl.textContent = hero.title;
    ttl.title = hero.title;
    var dt = document.createElement("div");
    dt.className = "dh-date";
    dt.textContent = prettyDate(hero.date, true);
    deadlineHero.appendChild(lbl);
    deadlineHero.appendChild(big);
    deadlineHero.appendChild(ttl);
    deadlineHero.appendChild(dt);
    var heroBtns = document.createElement("div");
    heroBtns.className = "dh-btns";
    var hPin = document.createElement("button");
    hPin.className = "dd-btn";
    hPin.textContent = hero.pinned ? "unpin" : "pin";
    hPin.addEventListener("click", function () { hero.pinned = !hero.pinned; saveDeadlines(); renderDeadlines(); });
    var hEdit = document.createElement("button");
    hEdit.className = "dd-btn";
    hEdit.textContent = "\u270e edit";
    hEdit.addEventListener("click", function () { startDeadlineEdit(hero); deadlineForm.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    var hDel = document.createElement("button");
    hDel.className = "dd-btn";
    hDel.textContent = "\u00d7";
    hDel.setAttribute("aria-label", "Delete");
    hDel.addEventListener("click", function () {
      deadlines = deadlines.filter(function (x) { return x.id !== hero.id; });
      saveDeadlines();
      renderDeadlines();
    });
    heroBtns.appendChild(hPin);
    heroBtns.appendChild(hEdit);
    heroBtns.appendChild(hDel);
    deadlineHero.appendChild(heroBtns);
    list.slice(1).forEach(function (d) {
      deadlineList.appendChild(deadlineRow(d));
    });
  }
  function startDeadlineEdit(d) {
    editingDeadlineId = d.id;
    deadlineTitle.value = d.title;
    deadlineDate.value = d.date;
    deadlineSubmit.textContent = "save";
    deadlineCancel.hidden = false;
    deadlineTitle.focus();
  }
  function cancelDeadlineEdit() {
    editingDeadlineId = null;
    deadlineSubmit.textContent = "add";
    deadlineCancel.hidden = true;
    deadlineTitle.value = "";
    deadlineDate.value = "";
  }
  deadlineForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = deadlineTitle.value.trim();
    var date = deadlineDate.value;
    if (!title || !date) return;
    if (editingDeadlineId) {
      var ex = null;
      deadlines.forEach(function (d) { if (d.id === editingDeadlineId) ex = d; });
      if (ex) { ex.title = title; ex.date = date; }
    } else {
      deadlines.push({
        id: "d" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
        title: title, date: date, pinned: 0
      });
    }
    saveDeadlines();
    cancelDeadlineEdit();
    renderDeadlines();
  });
  deadlineCancel.addEventListener("click", cancelDeadlineEdit);

  var sessions = [];
  var statsRingRange = "week";
  var statsCompare = false;
  var compareOffset = -1;
  var compareLeftOffset = 0;
  var dayOffset = 0;
  var timer = null;
  var pendingBreakDur = 300;
  var timerSection = document.getElementById("view-timer");
  var prevViewBeforeTimer = "month";
  var timerClock = document.getElementById("timerClock");
  var timerPhaseEl = document.getElementById("timerPhase");
  var timerTitleEl = document.getElementById("timerTitle");
  var timerCyclesEl = document.getElementById("timerCycles");
  var timerMainBtn = document.getElementById("timerMainBtn");
  var timerLogBtn = document.getElementById("timerLogBtn");
  var timerDiscardBtn = document.getElementById("timerDiscardBtn");
  var timerModeSeg = document.getElementById("timerModeSeg");
  var TIMER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4"/><path d="M12 8v4l2.5 2.5"/><circle cx="12" cy="13" r="8"/></svg>';
  var pendingItem = null;
  var pendingMode = "focus";
  var wakeLock = null;

  function loadTimerData(cb) {
    chrome.storage.local.get(["focusSessions", "focusTimer", "statsRingRange", "statsCompare", "timerBreakDur"], function (res) {
      if (res.timerBreakDur) pendingBreakDur = res.timerBreakDur;
      sessions = res.focusSessions || [];
      statsCompare = !!res.statsCompare;
      statsRingRange = ["day", "week"].indexOf(res.statsRingRange) >= 0 ? res.statsRingRange : "week";
      timer = res.focusTimer || null;
      cb();
    });
  }
  function saveSessions() {
    chrome.storage.local.set({ focusSessions: sessions.slice(-1000) });
  }
  function saveTimer() {
    chrome.storage.local.set({ focusTimer: timer }, function () {
      chrome.runtime.sendMessage({ type: "timerSync" });
    });
  }
  function recordSession(seconds, title, mode) {
    if (seconds < 5) return;
    sessions.push({
      id: newId(), title: title || "focus session", mode: mode || "focus",
      start: Date.now() - Math.round(seconds) * 1000, end: Date.now(),
      seconds: Math.round(seconds)
    });
    saveSessions();
    if (view === "stats") renderStats();
  }
  function fmtClock(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + ":" + pad(m) + ":" + pad(s);
    return pad(m) + ":" + pad(s);
  }
  function fmtDur(sec) {
    sec = Math.round(sec);
    if (sec >= 3600) {
      var h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
      return m ? h + "h " + m + "min" : h + "h";
    }
    if (sec >= 60) return Math.round(sec / 60) + "min";
    return sec + "s";
  }
  function phaseDuration(t) { return t.phase === "break" ? t.breakSec : t.workSec; }
  function phaseElapsed(t) {
    var e = t.phaseElapsedBase || 0;
    if (t.status === "running" && t.phaseStartAt) e += (Date.now() - t.phaseStartAt) / 1000;
    return e;
  }
  function phaseRemaining(t) { return Math.max(0, phaseDuration(t) - phaseElapsed(t)); }
  function isStopwatch(t) { return t.mode === "focus" && t.phase === "work"; }
  function breakRemaining(t) {
    if (!t.onBreak) return 0;
    if (t.breakEndsAt) return Math.max(0, (t.breakEndsAt - Date.now()) / 1000);
    return t.breakRemainingBase || 0;
  }
  function timerDisplaySec(t) {
    if (t.onBreak) return breakRemaining(t);
    return isStopwatch(t) ? phaseElapsed(t) : phaseRemaining(t);
  }
  function parseBreakInput(str) {
    str = (str || "").trim().toLowerCase();
    if (!str) return 0;
    var m = str.match(/^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/);
    if (m) {
      var a = +m[1], b = +m[2];
      return m[3] !== undefined ? a * 3600 + b * 60 + (+m[3]) : a * 60 + b;
    }
    m = str.match(/^(\d+(?:\.\d+)?)\s*(h|m|s)?$/);
    if (m) {
      var v = parseFloat(m[1]), u = m[2] || "m";
      return Math.round(v * (u === "h" ? 3600 : u === "s" ? 1 : 60));
    }
    return 0;
  }
  function startBreak(durSec) {
    if (!timer || timer.mode !== "focus" || timer.phase !== "work" || timer.onBreak) return;
    durSec = Math.round(durSec) || pendingBreakDur;
    if (durSec < 5) durSec = 5;
    if (durSec > 10800) durSec = 10800;
    pendingBreakDur = durSec;
    chrome.storage.local.set({ timerBreakDur: durSec });
    timer.phaseElapsedBase = phaseElapsed(timer);
    timer.phaseStartAt = null;
    timer.breakReturnStatus = timer.status;
    timer.status = "running";
    timer.onBreak = true;
    timer.breakStartAt = Date.now();
    timer.breakDurSec = durSec;
    timer.breakRemainingBase = 0;
    timer.breakEndsAt = Date.now() + durSec * 1000;
    timer.endAt = timer.breakEndsAt;
    saveTimer();
    paintTimer();
    var bi = document.getElementById("breakInput");
    if (bi) bi.blur();
    showToast("break time \u2615 \u2014 your stopwatch picks up where it left off");
  }
  function endBreak(manual) {
    if (!timer || !timer.onBreak) return;
    var dur = Math.max(0, (timer.breakDurSec || 0) - Math.ceil(breakRemaining(timer)));
    var title = timer.itemTitle;
    var backStatus = timer.breakReturnStatus || "paused";
    timer.onBreak = false;
    timer.breakEndsAt = 0;
    timer.breakRemainingBase = 0;
    timer.breakReturnStatus = null;
    timer.endAt = 0;
    timer.status = backStatus;
    timer.phaseStartAt = backStatus === "running" ? Date.now() : null;
    saveTimer();
    paintTimer();
    if (dur >= 5) recordSession(dur, title, "break");
    if (!manual) showToast("break over \u2014 back to it");
  }
  function newTimerState(item) {
    var pomo = pendingMode === "pomodoro";
    return {
      status: "running", mode: pendingMode, phase: "work",
      itemTitle: item.title, itemKey: item.key,
      workSec: pomo ? 1500 : 0, breakSec: 300,
      phaseElapsedBase: 0, phaseStartAt: Date.now(),
      endAt: pomo ? Date.now() + 1500000 : 0,
      cycles: 0, bankedSec: 0, runStartedAt: Date.now()
    };
  }

  function startTimerFor(it, dateStr) {
    var key = dateStr + "|" + (it.isCanvas ? "c" + it.uid : it.id);
    if (timer && timer.itemKey !== key) {
      showToast("timer is set for \u201c" + timer.itemTitle + "\u201d \u2014 log it or discard it to switch");
    } else if (!timer) {
      pendingItem = { title: it.title, key: key };
    }
    openTimerPage();
  }
  function logTimer() {
    if (!timer) return;
    if (timer.onBreak) {
      var bd = Math.max(0, (timer.breakDurSec || 0) - Math.ceil(breakRemaining(timer)));
      if (bd >= 5) recordSession(bd, timer.itemTitle, "break");
      timer.onBreak = false;
      timer.breakEndsAt = 0;
      timer.breakRemainingBase = 0;
      timer.breakReturnStatus = null;
      timer.endAt = 0;
    }
    var secs = (timer.bankedSec || 0) + (timer.phase === "work" ? phaseElapsed(timer) : 0);
    var title = timer.itemTitle, mode = timer.mode;
    timer = null;
    saveTimer();
    if (secs >= 5) {
      recordSession(secs, title, mode);
      showToast("logged " + fmtDur(secs) + " \u2014 nice work");
    } else {
      showToast("too short to log (under 5s)");
    }
    paintTimer();
  }
  function discardTimer() {
    if (!timer) return;
    timer = null;
    saveTimer();
    paintTimer();
  }

  function pauseTimer() {
    if (!timer || timer.status !== "running") return;
    timer.phaseElapsedBase = phaseElapsed(timer);
    timer.phaseStartAt = null;
    if (timer.onBreak) {
      timer.breakRemainingBase = breakRemaining(timer);
      timer.breakEndsAt = 0;
    }
    timer.status = "paused";
    timer.endAt = 0;
    saveTimer();
    paintTimer();
  }
  function resumeTimer() {
    if (!timer || timer.status !== "paused") return;
    timer.status = "running";
    if (timer.onBreak) {
      timer.breakEndsAt = Date.now() + (timer.breakRemainingBase || pendingBreakDur) * 1000;
      timer.endAt = timer.breakEndsAt;
      timer.phaseStartAt = null;
    } else {
      timer.phaseStartAt = Date.now();
      timer.endAt = isStopwatch(timer) ? 0 : Date.now() + phaseRemaining(timer) * 1000;
    }
    saveTimer();
    paintTimer();
  }
  function advancePhase() {
    if (!timer) return;
    if (timer.onBreak) { endBreak(false); return; }
    if (timer.phase === "work") {
      if (timer.mode === "pomodoro") {
        timer.bankedSec = (timer.bankedSec || 0) + phaseDuration(timer);
        timer.cycles++;
        timer.phase = "break";
        timer.breakSec = (timer.cycles % 4 === 0) ? 900 : 300;
        timer.phaseElapsedBase = 0;
        timer.phaseStartAt = Date.now();
        timer.endAt = Date.now() + timer.breakSec * 1000;
        saveTimer();
        showToast("focus complete — break time ☕");
      } else {
        var title = timer.itemTitle;
        timer = null;
        saveTimer();
        showToast("focus complete 🎉 " + title);
      }
    } else {
      timer.phase = "work";
      timer.phaseElapsedBase = 0;
      timer.phaseStartAt = Date.now();
      timer.endAt = Date.now() + timer.workSec * 1000;
      saveTimer();
      showToast("break over — back to it");
    }
    paintTimer();
  }
  function tickTimer() {
    if (!timer) { paintTimerButtons(); return; }
    var due = timer.onBreak ? breakRemaining(timer) <= 0 : phaseRemaining(timer) <= 0;
    if (timer.status === "running" && timer.endAt && due) {

      var expectedEnd = timer.endAt;
      chrome.storage.local.get("focusTimer", function (res) {
        if (res.focusTimer && res.focusTimer.endAt === expectedEnd) advancePhase();
        else timer = res.focusTimer || null;
        paintTimer();
      });
      return;
    }
    paintTimer();
  }
  setInterval(tickTimer, 500);

  function paintTimerDoodle() {
    var d = document.getElementById("timerDoodle");
    if (customDoodle) {
      d.className = "timer-doodle custom-doodle";
      d.style.backgroundImage = "url(\"" + customDoodle + "\")";
      d.hidden = false;
      return;
    }
    d.style.backgroundImage = "";
    var m = new Date().getMonth();

    d.className = "timer-doodle" + (m === 9 ? " is-cat" : " doodle dm" + m + "a");
    d.hidden = !seasonsOn;
  }
  function openTimerPage() {
    if (view !== "timer") prevViewBeforeTimer = view;
    setView("timer");
  }
  function renderTimerView() {
    viewTitle.textContent = "Timer";
    titleDate = null;
    paintTimerDoodle();
    paintTimer();
  }
  document.getElementById("timerBackBtn").addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen();
    setView(prevViewBeforeTimer || "month");
  });
  timerModeSeg.addEventListener("click", function (e) {
    var b = e.target.closest(".seg-btn");
    if (!b) return;
    pendingMode = b.getAttribute("data-tmode");
    timerModeSeg.querySelectorAll(".seg-btn").forEach(function (x) { x.classList.toggle("active", x === b); });
    if (timer && timer.status !== "running") { timer.mode = pendingMode; saveTimer(); }
    paintTimer();
  });
  timerMainBtn.addEventListener("click", function () {
    if (!timer) {
      if (!pendingItem) { showToast("pick a task first — hit ▶ on any todo"); return; }
      timer = newTimerState(pendingItem);
      saveTimer();
    } else if (timer.status === "running") pauseTimer();
    else resumeTimer();
    paintTimer();
  });
  timerLogBtn.addEventListener("click", logTimer);
  timerDiscardBtn.addEventListener("click", discardTimer);
  document.getElementById("timerBreakBtn").addEventListener("click", function () {
    if (!timer) return;
    if (timer.onBreak) { endBreak(true); return; }
    var inp = document.getElementById("breakInput");
    startBreak(parseBreakInput(inp.value) || pendingBreakDur);
    inp.value = "";
  });
  document.getElementById("breakInput").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!timer || timer.onBreak) return;
    var secs = parseBreakInput(this.value);
    if (secs < 5) { showToast("type a length like 6:00 first"); return; }
    this.value = "";
    startBreak(secs);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "b" && e.key !== "B") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (view !== "timer" || !timer || timer.mode !== "focus" || timer.phase !== "work") return;
    var t = document.activeElement;
    var inp = document.getElementById("breakInput");
    if (timer.onBreak) {
      if (t && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.tagName === "INPUT" && t !== inp))) return;
      e.preventDefault();
      endBreak(true);
      return;
    }
    if (t && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if (t && t.tagName === "INPUT" && t !== inp) return;
    e.preventDefault();
    if (document.fullscreenElement) { startBreak(pendingBreakDur); return; }
    if (t === inp) {
      var secs = parseBreakInput(inp.value);
      if (secs >= 5) { inp.value = ""; startBreak(secs); }
      return;
    }
    inp.focus();
    inp.select();
  });
  function paintTimer() {
    paintTimerButtons();
    if (view !== "timer") return;
    if (!timer) {
      timerPhaseEl.textContent = pendingMode === "pomodoro" ? "pomodoro" : "focus · stopwatch";
      timerTitleEl.textContent = pendingItem ? pendingItem.title : "no task picked";
      timerClock.textContent = pendingMode === "pomodoro" ? "25:00" : "00:00";
      timerCyclesEl.textContent = pendingMode === "pomodoro" ? "work 25m · break 5m · long break 15m every 4" : "counts up — stop whenever you're done";
      timerMainBtn.textContent = "start";
      timerLogBtn.hidden = true;
      timerDiscardBtn.hidden = true;
      document.getElementById("timerBreakRow").hidden = true;
      timerClock.classList.remove("on-break", "break-ending");
      return;
    }
    timerLogBtn.hidden = false;
    timerDiscardBtn.hidden = false;
    timerPhaseEl.textContent = timer.onBreak
      ? "on a break ☕" + (timer.status === "paused" ? " · paused" : "")
      : (timer.phase === "break" ? "break" : (timer.mode === "pomodoro" ? "pomodoro focus" : "focus")) + (timer.status === "paused" ? " · paused" : "");
    timerTitleEl.textContent = timer.itemTitle;
    timerClock.textContent = fmtClock(timerDisplaySec(timer));
    var bRem = timer.onBreak ? breakRemaining(timer) : -1;
    timerClock.classList.toggle("on-break", !!timer.onBreak);
    timerClock.classList.toggle("break-ending", bRem >= 0 && bRem <= 10 && timer.status === "running");
    var brkRow = document.getElementById("timerBreakRow");
    brkRow.hidden = !(timer.mode === "focus" && timer.phase === "work");
    document.getElementById("timerBreakBtn").textContent = timer.onBreak ? "end break" : "take a break";
    var bInp = document.getElementById("breakInput");
    bInp.style.visibility = timer.onBreak ? "hidden" : "visible";
    bInp.placeholder = fmtClock(pendingBreakDur);
    timerCyclesEl.textContent = timer.onBreak
      ? "then back to it — right where you left off"
      : timer.mode === "pomodoro" ? "🍅 × " + timer.cycles : "";
    timerMainBtn.textContent = timer.status === "running" ? "pause" : "resume";
  }

  function paintTimerButtons() {
    syncDayFocus();
    document.querySelectorAll(".tbtn[data-tkey]").forEach(function (b) {
      if (timer && b.getAttribute("data-tkey") === timer.itemKey) {
        b.textContent = "\u23f1 " + fmtClock(timerDisplaySec(timer));
        b.classList.add("timing");
      } else {
        if (b.classList.contains("timing") || !b.querySelector("svg")) b.innerHTML = TIMER_ICON;
        b.classList.remove("timing");
      }
    });
  }

  function toggleTimerFullscreen() {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (view !== "timer") openTimerPage();
    if (timerSection.requestFullscreen) timerSection.requestFullscreen();
    if (navigator.wakeLock) {
      navigator.wakeLock.request("screen").then(function (lock) { wakeLock = lock; }).catch(function () {});
    }
  }
  function setDoodleValue(v) {
    customDoodle = v;
    saveView();
    applyCustomDoodle();
  }
  function processDoodleFile(f) {
    if (!f) return;
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 128 / Math.max(img.width, img.height));
      var cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(img.width * scale));
      cv.height = Math.max(1, Math.round(img.height * scale));
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      setDoodleValue(cv.toDataURL("image/png"));
      showToast("doodle set");
    };
    img.onerror = function () { showToast("couldn't read that image"); };
    img.src = URL.createObjectURL(f);
  }
  document.getElementById("doodleSet").addEventListener("click", function () {
    var v = document.getElementById("doodleUrl").value.trim();
    if (!v) { showToast("paste an image URL first"); return; }
    setDoodleValue(v);
    showToast("doodle set");
  });
  document.getElementById("doodleClear").addEventListener("click", function () {
    document.getElementById("doodleUrl").value = "";
    setDoodleValue("");
    showToast("doodle cleared \u2014 seasonal is back");
  });
  document.getElementById("doodleFile").addEventListener("change", function () {
    var f = this.files && this.files[0];
    this.value = "";
    processDoodleFile(f);
  });
  document.getElementById("showCompletedBtn").addEventListener("click", function () {
    dayFellDown = false;
    renderDayList();
  });
  var fsBtn = document.getElementById("timerFsBtn");
  fsBtn.addEventListener("click", toggleTimerFullscreen);

  var floatWinId = null;
  document.getElementById("timerFloatBtn").addEventListener("click", function () {
    function createFloat() {
      chrome.windows.getCurrent(function (cur) {
        var w = 400, h = 132, left, top;
        if (cur && typeof cur.left === "number" && typeof cur.width === "number") left = Math.max(0, cur.left + cur.width - w - 24);
        if (cur && typeof cur.top === "number" && typeof cur.height === "number") top = Math.max(0, cur.top + cur.height - h - 48);
        chrome.windows.create({ url: "float.html", type: "popup", width: w, height: h, left: left, top: top }, function (win) {
          if (win) floatWinId = win.id;
        });
      });
    }
    if (floatWinId != null) {
      chrome.windows.update(floatWinId, { focused: true }, function () {
        if (chrome.runtime.lastError) { floatWinId = null; createFloat(); }
      });
    } else createFloat();
  });
  if (chrome.windows && chrome.windows.onRemoved) {
    chrome.windows.onRemoved.addListener(function (id) { if (id === floatWinId) floatWinId = null; });
  }

  if (chrome.storage.onChanged) chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "local") return;
    if (changes.openTimerAt && changes.openTimerAt.newValue) {
      chrome.storage.local.remove("openTimerAt");
      openTimerPage();
    }
    if (changes.focusTimer) {
      var nv = changes.focusTimer.newValue || null;
      var sig = function (t) { return t ? [t.status, t.endAt || 0, t.phaseElapsedBase || 0, t.breakEndsAt || 0, t.onBreak ? 1 : 0, t.runStartedAt || 0].join("|") : ""; };
      if (sig(nv) !== sig(timer)) { timer = nv; paintTimer(); }
    }
  });
  document.addEventListener("fullscreenchange", function () {
    document.querySelector(".timer-card").classList.toggle("fs", !!document.fullscreenElement);
    if (!document.fullscreenElement && wakeLock) { wakeLock.release(); wakeLock = null; }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && document.fullscreenElement && navigator.wakeLock) {
      navigator.wakeLock.request("screen").then(function (lock) { wakeLock = lock; }).catch(function () {});
    }
  });

  function dayKeyOf(ms) { return ymd(new Date(ms)); }
  function statsSource() { return sessions; }
  function streaks(list) {
    var days = {};
    list.forEach(function (s) { days[dayKeyOf(s.start)] = 1; });
    var longest = 0, run = 0, seen = Object.keys(days).sort();
    var prev = null;
    seen.forEach(function (k) {
      if (prev && (parseKey(k) - parseKey(prev)) === 86400000) run++; else run = 1;
      if (run > longest) longest = run;
      prev = k;
    });
    var cur = 0, d = new Date();
    if (!days[ymd(d)]) d.setDate(d.getDate() - 1);
    while (days[ymd(d)]) { cur++; d.setDate(d.getDate() - 1); }
    return { current: cur, longest: longest };
  }
  var graphTip = document.getElementById("graphTip");
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function showTip(anchor, text) {
    var wrap = document.querySelector(".graph-wrap");
    var wr = wrap.getBoundingClientRect();
    var r = anchor.getBoundingClientRect();
    graphTip.textContent = text;
    graphTip.hidden = false;
    var x = r.left - wr.left + r.width / 2;
    var y = r.top - wr.top;
    graphTip.style.left = Math.min(Math.max(70, x), wr.width - 70) + "px";
    graphTip.style.top = Math.max(0, y - 44) + "px";
  }
  function hideTip() { graphTip.hidden = true; }
  function renderChart(el, ctx) {
    if (statsCompare) return compareChart(el, ctx);
    return dayMain(el, ctx);
  }
  function sessionsOn(list, key) {
    return list.filter(function (x) { return dayKeyOf(x.start) === key; }).sort(function (a, b) { return a.start - b.start; });
  }

  function makeDaySelect(list, selectedOffset) {
    list = list.filter(function (x) { return x.mode !== "break"; });
    var sel = document.createElement("select");
    sel.className = "cmp-select";
    sel.setAttribute("aria-label", "Choose a day");
    var totals = {};
    list.forEach(function (x) { var k = dayKeyOf(x.start); totals[k] = (totals[k] || 0) + x.seconds; });
    var today = new Date(); today.setHours(0, 0, 0, 0);
    for (var off = 0; off >= -29; off--) {
      var d = new Date(today); d.setDate(d.getDate() + off);
      var k = ymd(d);
      var opt = document.createElement("option");
      opt.value = off;
      opt.textContent = off === 0 ? "today" : off === -1 ? "yesterday" : prettyDate(k) + (totals[k] ? " \u00b7 " + fmtDur(totals[k]) : "");
      if (off === selectedOffset) opt.selected = true;
      sel.appendChild(opt);
    }
    return sel;
  }
  function sweepStepMs() {
    return 190;
  }
  function dayClock(key, list, big) {
    var side = document.createElement("div");
    side.className = "cmp-side";
    var sessions = sessionsOn(list, key);
    var total = sessions.filter(function (x) { return x.mode !== "break"; }).reduce(function (a, x) { return a + x.seconds; }, 0);
    var S = big ? 660 : 400, C = S / 2, R = big ? 196 : 138;
    var svg = svgEl("svg", { viewBox: "0 0 " + S + " " + S, "class": "vol-svg cmp-svg" + (big ? " day-svg" : "") });
    svg.appendChild(svgEl("circle", { cx: C, cy: C, r: R, "class": "ring-track " + (big ? "day-track" : "cmp-track") }));
    var sweep = [];
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (big) {
      for (var h = 0; h < 24; h++) {
        var ang = (h / 24) * Math.PI * 2 - Math.PI / 2;
        var cos = Math.cos(ang), sin = Math.sin(ang);
        svg.appendChild(svgEl("line", { x1: C + (R + 8) * cos, y1: C + (R + 8) * sin, x2: C + (R + 17) * cos, y2: C + (R + 17) * sin, "class": "hour-tick" }));
        var hl = svgEl("text", { x: C + (R + 34) * cos, y: C + (R + 34) * sin + 4, "text-anchor": "middle", "class": "hour-lab" });
        hl.textContent = h === 0 ? "12a" : h < 12 ? h + "a" : h === 12 ? "12p" : (h - 12) + "p";
        svg.appendChild(hl);
      }
    }
    sessions.forEach(function (sess, i) {
      var st = new Date(sess.start);
      var startMin = st.getHours() * 60 + st.getMinutes() + st.getSeconds() / 60;
      var len = Math.max(0.6, (sess.seconds / 86400) * 100 - 0.25);
      len = Math.min(len, (1 - startMin / 1440) * 100);
      var arcWrap = svgEl("g", { transform: "rotate(" + (startMin / 1440 * 360 - 90) + " " + C + " " + C + ")" });
      var arc = svgEl("circle", { cx: C, cy: C, r: R, "class": "ring-seg cmp-arc" + (big ? " day-arc" : ""), pathLength: "100", "stroke-dasharray": len + " " + (100 - len) });
      if (sess.mode === "break") {
        arc.style.stroke = "var(--dim)";
        arc.style.setProperty("--o", "0.9");
      } else {
        arc.style.stroke = "var(--accent)";
        arc.style.setProperty("--o", sess.mode === "focus" ? "1" : "0.5");
      }
      arc.style.animationDelay = Math.min(i * 0.09, 2.2) + "s";
      (function (s2, entry) {
        arc.addEventListener("mouseenter", function () {
          var w = new Date(s2.start);
          showTip(arc, s2.title + " \u00b7 " + fmtTime(pad(w.getHours()) + ":" + pad(w.getMinutes())) + " \u00b7 " + fmtDur(s2.seconds) + (s2.mode === "pomodoro" ? " \u00b7 pomodoro" : s2.mode === "break" ? " \u00b7 break" : " \u00b7 focus"));
        });
        arc.addEventListener("mouseleave", hideTip);
        arc.addEventListener("click", function () { openDaySessions(entry, arc, list); });
      })(sess, { key: key, value: total });
      arcWrap.appendChild(arc);
      svg.appendChild(arcWrap);
      if (big) sweep.push({ el: arc, delay: (startMin / 1440) * 6 * sweepStepMs(), dur: sweepStepMs() * 1.3 });
    });

    var weekTotal = 0;
    if (big) {
      var RW = 268;
      var work = list.filter(function (x) { return x.mode !== "break"; });
      var selD = parseKey(key);
      var monday = new Date(selD); monday.setHours(0, 0, 0, 0);
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      var wEntries = [];
      for (var wd = 0; wd < 7; wd++) {
        var dd = new Date(monday); dd.setDate(dd.getDate() + wd);
        var dk = ymd(dd);
        var dss = sessionsOn(work, dk);
        wEntries.push({ key: dk, label: DAYS[dd.getDay()], short: DAYS[dd.getDay()].charAt(0), value: dss.reduce(function (a, x) { return a + x.seconds; }, 0), sessions: dss });
      }
      weekTotal = wEntries.reduce(function (a, e) { return a + e.value; }, 0);
      var wMax = wEntries.reduce(function (a, e) { return Math.max(a, e.value); }, 0) || 1;
      svg.appendChild(svgEl("circle", { cx: C, cy: C, r: RW, "class": "ring-track week-track" }));

      var stepMs = sweepStepMs();
      var stepIdx = 0;
      wEntries.forEach(function (e, dayIdx) {
        var sliceStart = dayIdx / 7;
        var fillFrac = e.value / wMax;
        var cursor = sliceStart;
        e.sessions.forEach(function (sess) {
          if (!e.value) return;
          var spanFrac = (sess.seconds / e.value) * fillFrac * (1 / 7);
          var wlen = Math.max(0.4, spanFrac * 100 - 0.25);
          var segWrap = svgEl("g", { transform: "rotate(" + (-90 + cursor * 360) + " " + C + " " + C + ")" });
          var seg = svgEl("circle", { cx: C, cy: C, r: RW, "class": "ring-seg week-seg", pathLength: "100", "stroke-dasharray": wlen + " " + (100 - wlen) });
          seg.style.stroke = "var(--accent)";
          seg.style.setProperty("--o", (0.45 + 0.55 * fillFrac).toFixed(2));
          (function (entry, s2) {
            seg.addEventListener("mouseenter", function () {
              showTip(seg, prettyDate(entry.key) + " \u00b7 " + s2.title + " \u00b7 " + fmtDur(s2.seconds));
            });
            seg.addEventListener("mouseleave", hideTip);
            seg.addEventListener("click", function () { openDaySessions(entry, seg, list); });
          })(e, sess);
          segWrap.appendChild(seg);
          svg.appendChild(segWrap);
          sweep.push({ el: seg, delay: 150 + stepIdx * stepMs, dur: stepMs * 1.25 });
          stepIdx++;
          cursor += spanFrac;
        });
        var midAng = ((dayIdx + 0.5) / 7) * Math.PI * 2 - Math.PI / 2;
        var wl = svgEl("text", { x: C + RW * Math.cos(midAng), y: C + RW * Math.sin(midAng) + 3.5, "text-anchor": "middle", "class": "week-lab anim-fade" });
        wl.textContent = e.short;
        svg.appendChild(wl);
      });
    }
    var tot = svgEl("text", { x: C, y: C - 2, "text-anchor": "middle", "class": "ring-total anim-fade" + (big ? "" : " cmp-total") });
    tot.textContent = fmtDur(total);
    svg.appendChild(tot);
    var sub = svgEl("text", { x: C, y: C + 24, "text-anchor": "middle", "class": "ring-sub anim-fade" });
    var workSessions = sessions.filter(function (x) { return x.mode !== "break"; });
    sub.textContent = big ? fmtDur(weekTotal) + " this week" : workSessions.length + (workSessions.length === 1 ? " session" : " sessions");
    svg.appendChild(sub);
    side.appendChild(svg);
    if (big && !reduced && svg.animate) {
      sweep.forEach(function (t) {
        try {
          t.el.animate(
            [{ strokeDasharray: "0 100" }, { strokeDasharray: t.el.getAttribute("stroke-dasharray") }],
            { duration: t.dur || 240, delay: t.delay, fill: "backwards", easing: "ease-out" }
          );
        } catch (err) {}
      });
    }
    var foot = document.createElement("div");
    foot.className = "cmp-foot";
    var longest = workSessions.reduce(function (a, x) { return Math.max(a, x.seconds); }, 0);
    foot.textContent = sessions.length
      ? "longest block " + fmtDur(longest) + (big ? " \u00b7 " + workSessions.length + (workSessions.length === 1 ? " session" : " sessions") : "")
      : "nothing logged";
    side.appendChild(foot);
    return side;
  }
  function dayMain(el, ctx) {
    el.replaceChildren();
    var wrap = document.createElement("div");
    wrap.className = "day-main";
    var todayK = dayKeyOf(Date.now());
    var selDate = parseKey(todayK);
    selDate.setDate(selDate.getDate() + dayOffset);
    var head = document.createElement("div");
    head.className = "cmp-head";
    var sel = makeDaySelect(ctx.list, dayOffset);
    sel.addEventListener("change", function () { dayOffset = +sel.value; renderStats(); });
    head.appendChild(sel);
    wrap.appendChild(head);
    wrap.appendChild(dayClock(ymd(selDate), ctx.list, true));
    el.appendChild(wrap);
  }
  function compareChart(el, ctx) {
    el.replaceChildren();
    var list = ctx.list;
    var todayK = dayKeyOf(Date.now());
    function keyFor(off) {
      var d = parseKey(todayK);
      d.setDate(d.getDate() + off);
      return ymd(d);
    }
    var wrap = document.createElement("div");
    wrap.className = "compare-wrap";
    function buildCol(off, onPick) {
      var col = document.createElement("div");
      col.className = "cmp-col";
      var head = document.createElement("div");
      head.className = "cmp-head";
      var sel = makeDaySelect(list, off);
      sel.addEventListener("change", function () { onPick(+sel.value); renderStats(); });
      head.appendChild(sel);
      col.appendChild(head);
      col.appendChild(dayClock(keyFor(off), list, false));
      return col;
    }
    wrap.appendChild(buildCol(compareLeftOffset, function (v) { compareLeftOffset = v; }));
    wrap.appendChild(buildCol(compareOffset, function (v) { compareOffset = v; }));

    var miniKey = keyFor(compareOffset - 7);
    var miniCol = document.createElement("div");
    miniCol.className = "cmp-col cmp-mini";
    var mh = document.createElement("div");
    mh.className = "cmp-head cmp-mini-head";
    var md = parseKey(miniKey);
    mh.textContent = DAYS[md.getDay()] + " last week \u00b7 " + MONTHS[md.getMonth()].slice(0, 3) + " " + md.getDate();
    miniCol.appendChild(mh);
    miniCol.appendChild(dayClock(miniKey, list, false));
    wrap.appendChild(miniCol);
    el.appendChild(wrap);
  }

  var statsPop = null;
  function closeDaySessions() {
    if (statsPop) { statsPop.remove(); statsPop = null; }
    document.removeEventListener("mousedown", dayPopOutside);
  }
  function dayPopOutside(e) { if (statsPop && !statsPop.contains(e.target)) closeDaySessions(); }
  function openDaySessions(day, anchor, list) {
    closeDaySessions();
    var daySessions = list.filter(function (s) { return dayKeyOf(s.start) === day.key; })
      .sort(function (a, b) { return a.start - b.start; });
    var pop = document.createElement("div");
    pop.className = "chip-pop day-pop";
    var head = document.createElement("div");
    head.className = "cp-head";
    head.textContent = prettyDate(day.key) + " \u00b7 " + (day.value ? fmtDur(day.value) : "no sessions");
    pop.appendChild(head);
    if (!daySessions.length) {
      var em = document.createElement("div");
      em.className = "cp-desc";
      em.textContent = "nothing logged this day";
      pop.appendChild(em);
    }
    daySessions.forEach(function (s) {
      var row = document.createElement("div");
      row.className = "day-pop-row";
      var tt = document.createElement("span");
      tt.className = "day-pop-title";
      tt.textContent = (s.mode === "pomodoro" ? "🍅 " : s.mode === "break" ? "\u2615 " : "\u23f1 ") + s.title;
      var mm = document.createElement("span");
      mm.className = "day-pop-meta";
      var when = new Date(s.start);
      mm.textContent = fmtDur(s.seconds) + " \u00b7 " + fmtTime(pad(when.getHours()) + ":" + pad(when.getMinutes()));
      row.appendChild(tt); row.appendChild(mm);
      pop.appendChild(row);
    });
    document.body.appendChild(pop);
    statsPop = pop;
    var r = anchor.getBoundingClientRect();
    var pw = 360;
    var x0 = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
    var y0 = r.bottom + 10;
    if (y0 + pop.offsetHeight > window.innerHeight - 8) y0 = Math.max(8, r.top - pop.offsetHeight - 10);
    pop.style.left = x0 + "px";
    pop.style.top = y0 + "px";
    setTimeout(function () { document.addEventListener("mousedown", dayPopOutside); }, 0);
  }
  var STAT_ICONS = {
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4 0 7-2.9 7-6.8 0-3.2-2.1-5.4-3.6-7.2C14 6.4 13 4.6 13 2c-3 2-5.5 5-5.5 8.2 0 1 .2 1.9.6 2.8C7.2 12.3 6.5 11.2 6.2 10 5.5 11.5 5 13 5 15.2 5 18.9 8 22 12 22z"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/></svg>',
    stopwatch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2h4"/><path d="M12 8v4l2.5 2.5"/><circle cx="12" cy="13" r="8"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    hourglass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12M6 22h12M8 2c0 6 8 6 8 10S8 16 8 22M16 2c0 6-8 6-8 10s8 4 8 10"/></svg>',
    coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16 11h1a3 3 0 0 1 0 6h-1.4"/><path d="M3 22h14"/><path d="M8 3.8c0 1.2-1.2 1.4-1.2 2.6M12.2 3.8c0 1.2-1.2 1.4-1.2 2.6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/></svg>'
  };
  function statGroup(text) {
    var d = document.createElement("div");
    d.className = "stat-group";
    d.textContent = text;
    return d;
  }
  function statRow(icon, value, label, sentence) {
    var d = document.createElement("div");
    d.className = "stat-row";
    var ic = document.createElement("span");
    ic.className = "stat-ico";
    ic.innerHTML = STAT_ICONS[icon] || "";
    var tx = document.createElement("div");
    tx.className = "stat-txt";
    if (value !== null && value !== undefined) {
      var v = document.createElement("div"); v.className = "stat-val"; v.textContent = value;
      tx.appendChild(v);
    }
    var l = document.createElement("div"); l.className = sentence ? "stat-sent" : "stat-lab"; l.textContent = label;
    tx.appendChild(l);
    d.appendChild(ic); d.appendChild(tx);
    return d;
  }
  function renderStats() {
    viewTitle.textContent = "Stats";
    titleDate = new Date();
    closeDaySessions();
    var list = statsSource().slice().sort(function (a, b) { return a.start - b.start; });
    var work = list.filter(function (x) { return x.mode !== "break"; });
    var brks = list.filter(function (x) { return x.mode === "break"; });
    var total = work.reduce(function (a, s) { return a + s.seconds; }, 0);
    var todayK = ymd(new Date());
    var todaySec = work.filter(function (s) { return dayKeyOf(s.start) === todayK; }).reduce(function (a, s) { return a + s.seconds; }, 0);
    var todayBreakSec = brks.filter(function (s) { return dayKeyOf(s.start) === todayK; }).reduce(function (a, s) { return a + s.seconds; }, 0);
    var totalBreakSec = brks.reduce(function (a, s) { return a + s.seconds; }, 0);
    var st = streaks(work);
    var todaySessions = work.filter(function (x) { return dayKeyOf(x.start) === todayK; });
    var todayPomos = todaySessions.filter(function (x) { return x.mode === "pomodoro"; }).length;
    var sl = document.getElementById("statsList");
    var briefEl = document.getElementById("statsBrief");
    sl.replaceChildren();

    sl.appendChild(statGroup("today"));
    sl.appendChild(statRow("list", String(todaySessions.length), "sessions today"));
    sl.appendChild(statRow("target", String(todayPomos), "pomodoro blocks today"));
    sl.appendChild(statRow("coffee", fmtDur(todayBreakSec), "break time today"));

    var nowD = new Date();
    var monday = new Date(nowD); monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    var lastDayOfMonth = new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0).getDate();
    var showWeekBrief = nowD.getDay() === 0;
    var showMonthBrief = nowD.getDate() === lastDayOfMonth;
    briefEl.replaceChildren();
    if (showWeekBrief) {
      var wk = work.filter(function (x) { return x.start >= monday.getTime(); });
      var wkTotal = wk.reduce(function (a, x) { return a + x.seconds; }, 0);
      var prevWkTotal = work.filter(function (x) { return x.start < monday.getTime() && x.start >= monday.getTime() - 7 * 86400000; }).reduce(function (a, x) { return a + x.seconds; }, 0);
      var dayMap = {};
      wk.forEach(function (x) { var k = dayKeyOf(x.start); dayMap[k] = (dayMap[k] || 0) + x.seconds; });
      var daysStudied = Object.keys(dayMap).length;
      var daysElapsed = Math.floor((new Date(nowD).setHours(0, 0, 0, 0) - monday.getTime()) / 86400000) + 1;
      var longestDayK = null, longestDaySec = 0;
      Object.keys(dayMap).forEach(function (k) { if (dayMap[k] > longestDaySec) { longestDaySec = dayMap[k]; longestDayK = k; } });
      var wkBox = document.createElement("div");
      wkBox.className = "brief-box";
      var bh = document.createElement("div");
      bh.className = "brief-head";
      bh.textContent = "Brief \u00b7 week of " + MONTHS[monday.getMonth()].slice(0, 3) + " " + monday.getDate();
      wkBox.appendChild(bh);
      var pctTxt = prevWkTotal ? Math.abs(Math.round(((wkTotal - prevWkTotal) / prevWkTotal) * 100)) + "% " + (wkTotal >= prevWkTotal ? "more" : "less") + " than last week." : "your first tracked week.";
      wkBox.appendChild(statRow("stopwatch", null, fmtDur(wkTotal) + " this week, " + pctTxt, true));
      wkBox.appendChild(statRow("calendar", null, "You worked on " + daysStudied + " of the " + daysElapsed + " days so far.", true));
      if (longestDayK) {
        var ldTxt = longestDayK === todayK ? "Today is your longest day so far, " + fmtDur(longestDaySec) + "." : DAYS[parseKey(longestDayK).getDay()] + " was your longest day, " + fmtDur(longestDaySec) + ".";
        wkBox.appendChild(statRow("award", null, ldTxt, true));
      }
      wkBox.appendChild(statRow("list", null, "All time: " + work.length + (work.length === 1 ? " session" : " sessions") + " and " + fmtDur(totalBreakSec) + " of breaks.", true));
      wkBox.appendChild(statRow("flame", null, "Streaks: current " + st.current + (st.current === 1 ? " day" : " days") + " \u00b7 longest " + st.longest + (st.longest === 1 ? " day" : " days") + ".", true));
      briefEl.appendChild(wkBox);
    }
    if (showMonthBrief) {
      var monthStart = new Date(nowD.getFullYear(), nowD.getMonth(), 1).getTime();
      var mo = work.filter(function (x) { return x.start >= monthStart; });
      var moTotal = mo.reduce(function (a, x) { return a + x.seconds; }, 0);
      var moDays = {};
      mo.forEach(function (x) { moDays[dayKeyOf(x.start)] = 1; });
      var moBox = document.createElement("div");
      moBox.className = "brief-box";
      var mh = document.createElement("div");
      mh.className = "brief-head";
      mh.textContent = "Brief \u00b7 month of " + MONTHS[nowD.getMonth()];
      moBox.appendChild(mh);
      moBox.appendChild(statRow("stopwatch", null, "You worked " + fmtDur(moTotal) + " in " + MONTHS[nowD.getMonth()] + " across " + Object.keys(moDays).length + (Object.keys(moDays).length === 1 ? " day." : " days."), true));
      moBox.appendChild(statRow("hourglass", null, "All time: " + fmtDur(total) + " of work across " + work.length + (work.length === 1 ? " session" : " sessions") + ".", true));
      moBox.appendChild(statRow("coffee", null, "And " + fmtDur(totalBreakSec) + " of breaks, all told.", true));
      briefEl.appendChild(moBox);
    }
    briefEl.hidden = !(showWeekBrief || showMonthBrief);
    var vol = [], volTotal = 0, prevTotal = 0, prevVol = [];
    for (var i = 6; i >= 0; i--) {
      var d1 = new Date(); d1.setHours(0, 0, 0, 0); d1.setDate(d1.getDate() - i);
      var k1 = ymd(d1);
      var s1 = work.filter(function (s) { return dayKeyOf(s.start) === k1; }).reduce(function (a, s) { return a + s.seconds; }, 0);
      volTotal += s1;
      vol.push({ label: DAYS[d1.getDay()], key: k1, value: s1, display: s1 ? fmtDur(s1) : "" });
    }
    for (var j = 13; j >= 7; j--) {
      var d2 = new Date(); d2.setHours(0, 0, 0, 0); d2.setDate(d2.getDate() - j);
      var k2 = ymd(d2);
      var s2v = list.filter(function (s) { return dayKeyOf(s.start) === k2; }).reduce(function (a, s) { return a + s.seconds; }, 0);
      prevTotal += s2v;
      prevVol.push({ label: DAYS[d2.getDay()], key: k2, value: s2v, display: s2v ? fmtDur(s2v) : "" });
    }
    var delta = prevTotal ? Math.round(((volTotal - prevTotal) / prevTotal) * 100) : null;
    var chartMonday = new Date(); chartMonday.setHours(0, 0, 0, 0);
    chartMonday.setDate(chartMonday.getDate() - ((chartMonday.getDay() + 6) % 7));
    renderChart(document.getElementById("statsVolumeGraph"), { cur: vol, prev: prevVol, list: list, monday: chartMonday, delta: delta });
    var legend = document.getElementById("statsVolumeLegend");
    legend.textContent = statsCompare
      ? "days face to face, plus the same weekday last week \u00b7 arcs are sessions on a 24-hour clock \u00b7 full color = focus, paler = pomodoro, grey = break"
      : "one day as a 24-hour clock, wrapped in its week \u00b7 each arc is a session \u00b7 full color = focus, paler = pomodoro, grey = break";
    var ct = document.getElementById("compareToggle");
    ct.classList.toggle("on", statsCompare);
    ct.setAttribute("aria-pressed", statsCompare ? "true" : "false");
  }
  document.getElementById("compareToggle").addEventListener("click", function () {
    statsCompare = !statsCompare;
    chrome.storage.local.set({ statsCompare: statsCompare });
    renderStats();
  });

  var tutOverlay = document.getElementById("tutorialOverlay");
  var tutBody = document.getElementById("tutBody");
  var tutDots = document.getElementById("tutDots");
  var tutBack = document.getElementById("tutBack");
  var tutNext = document.getElementById("tutNext");
  var tutHeadTitle = document.getElementById("tutHeadTitle");
  var tutStep = 0;
  var tutFeedUrl = "";
  function tutP(text) { var p = document.createElement("p"); p.textContent = text; return p; }
  function tutLabel(text) { var d = document.createElement("div"); d.className = "settings-title"; d.textContent = text; return d; }
  function tutSeg(options, current, onPick) {
    var seg = document.createElement("div"); seg.className = "seg tut-seg";
    options.forEach(function (o) {
      var b = document.createElement("button");
      b.textContent = o.label;
      if (o.value === current) b.className = "on";
      b.addEventListener("click", function () {
        onPick(o.value);
        seg.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
      seg.appendChild(b);
    });
    return seg;
  }
  function tutSwatches() {
    var wrap = document.createElement("div"); wrap.className = "swatches tut-swatches";
    ACCENTS.forEach(function (a) {
      var b = document.createElement("button");
      b.className = "swatch" + (accentName === a.name ? " selected" : "");
      b.style.background = a.light.a;
      b.title = a.name;
      b.setAttribute("aria-label", "Accent " + a.name);
      b.addEventListener("click", function () {
        accentName = a.name; customAccent = ""; applyAccent(); saveView();
        wrap.querySelectorAll(".swatch").forEach(function (x) { x.classList.toggle("selected", x === b); });
      });
      wrap.appendChild(b);
    });
    return wrap;
  }
  function tutSelectFrom(source, value, onChange) {
    var sel = document.createElement("select"); sel.className = "tut-select";
    Array.prototype.forEach.call(source.options, function (o) {
      var op = document.createElement("option"); op.value = o.value; op.textContent = o.textContent; sel.appendChild(op);
    });
    sel.value = value;
    sel.addEventListener("change", function () { onChange(sel.value); });
    return sel;
  }
  function tutFontColors() {
    var wrap = document.createElement("div"); wrap.className = "swatches";
    function paint() {
      wrap.replaceChildren();
      FONT_COLORS.forEach(function (hex) {
        var b = document.createElement("button");
        b.className = "swatch" + (fontColor === hex ? " selected" : "");
        b.style.background = hex || "linear-gradient(135deg, #f5f5f5 50%, #2b2b2b 50%)";
        b.title = hex ? hex : "default";
        b.addEventListener("click", function () { fontColor = hex; applyFontColor(); saveView(); paint(); });
        wrap.appendChild(b);
      });
      var inp = document.createElement("input");
      inp.type = "color"; inp.className = "swatch-input";
      inp.value = fontColor && FONT_COLORS.indexOf(fontColor) < 0 ? fontColor : "#888888";
      inp.title = "Custom font color";
      inp.addEventListener("input", function () { fontColor = inp.value; applyFontColor(); saveView(); });
      wrap.appendChild(inp);
    }
    paint();
    return wrap;
  }
  function tutCheck(label, checked, onChange) {
    var l = document.createElement("label"); l.className = "check";
    var c = document.createElement("input"); c.type = "checkbox"; c.checked = checked;
    c.addEventListener("change", function () { onChange(c.checked); });
    l.appendChild(c); l.appendChild(document.createTextNode(" " + label));
    return l;
  }
  var TUT_STEPS = [
    { view: "month", title: "your new tab is a calendar", build: function (body) {
        body.appendChild(tutP("Every new tab opens on your month \u2014 events, todos, reminders. No account, no subscription, and everything stays on this device."));
        body.appendChild(tutP("Pick your look now; you can change all of it later in settings."));
        body.appendChild(tutLabel("theme"));
        body.appendChild(tutSeg([{ value: "dark", label: "dark" }, { value: "light", label: "light" }], theme, function (v) { theme = v; applyTheme(); applyAccent(); saveView(); }));
        body.appendChild(tutLabel("accent color"));
        body.appendChild(tutSwatches());
      } },
    { view: "month", title: "sync your school calendar", build: function (body) {
        body.appendChild(tutP("First, let's get your classes on here. If your school uses Canvas (or another LMS), paste its calendar feed URL \u2014 the one ending in .ics \u2014 and hit sync. Your assignments land on the calendar automatically, color-coded by course."));
        var inp = document.createElement("input");
        inp.className = "tut-feed"; inp.type = "text"; inp.id = "tutFeed";
        inp.placeholder = "https://canvas.yourschool.edu/feeds/calendars/\u2026ics";
        inp.value = tutFeedUrl || canvas.url || "";
        inp.addEventListener("input", function () { tutFeedUrl = inp.value; });
        body.appendChild(inp);
        var syncBtn = document.createElement("button");
        syncBtn.className = "tut-mini"; syncBtn.type = "button"; syncBtn.textContent = "sync";
        syncBtn.addEventListener("click", function () {
          var url = inp.value.trim();
          tutFeedUrl = url;
          if (!url) { showToast("paste your feed URL first"); return; }
          var origin = feedOrigin(url);
          if (!origin) { showToast("that doesn't look like a valid feed URL"); return; }
          canvas.url = url; canvas.useSample = false; saveCanvas();
          chrome.permissions.request({ origins: [origin] }, function (granted) {
            if (granted) { doFetchCanvas(true); showToast("feed saved \u2014 syncing"); }
            else showToast("permission needed to reach that Canvas site");
          });
        });
        body.appendChild(syncBtn);
        body.appendChild(tutP("The URL is secret: it never leaves this device except to fetch your own feed. No feed? Just hit next \u2014 sync also lives under \u201csync\u201d at the bottom of the page."));
      } },
    { view: "day", title: "four ways to look at it", build: function (body) {
        body.appendChild(tutP("This is the day view \u2014 your checklist for one day. Tick things off, set priorities, start a timer right from a row."));
        body.appendChild(tutP("Week, month and year live in the tabs up top, and the arrows step through days, weeks and months. Click any day anywhere to open it here."));
      } },
    { view: "timer", title: "a timer that lives on the item", build: function (body) {
        body.appendChild(tutP("The little timer button on any row opens this page: a stopwatch, or a pomodoro with breaks. Sessions land in your stats automatically."));
        body.appendChild(tutP("The float button pops the timer into its own small window, so it stays on screen while you work in other tabs."));
      } },
    { view: "stats", title: "stats keep score", build: function (body) {
        body.appendChild(tutP("Stats turn your timer sessions into a ring for the day or week, a 24-hour clock, streaks and totals."));
        body.appendChild(tutP("On Sundays you get a short brief of your week; on the last day of the month, a monthly one."));
      } },
    { view: "month", title: "make it yours", build: function (body) {
        body.appendChild(tutP("The whiteboard look, the fonts, the colors \u2014 all of it is yours to set. Watch the month behind this card change as you pick."));
        var fontLabel = tutLabel("font");
        var fontSlot = document.createElement("div");
        function paintFontRow() {
          var wb = monthStyle === "whiteboard";
          fontLabel.textContent = wb ? "whiteboard font" : "font";
          fontSlot.replaceChildren(tutSelectFrom(wb ? wbFontSelect : fontSelect, wb ? wbFontName : fontName, function (v) {
            if (wb) { wbFontName = v; applyWbFont(); render(); } else { fontName = v; applyFont(); }
            saveView();
          }));
        }
        body.appendChild(tutLabel("month style"));
        body.appendChild(tutSeg([{ value: "classic", label: "classic" }, { value: "whiteboard", label: "whiteboard" }], monthStyle, function (v) { monthStyle = v; applyMonthStyle(); decorateTitle(); saveView(); render(); paintFontRow(); }));
        body.appendChild(tutLabel("corners"));
        body.appendChild(tutSeg([{ value: "square", label: "square" }, { value: "round", label: "round" }], corners, function (v) { corners = v; applyCorners(); saveView(); }));
        body.appendChild(fontLabel);
        body.appendChild(fontSlot);
        paintFontRow();
        body.appendChild(tutLabel("font color"));
        body.appendChild(tutFontColors());
      } },
    { view: "month", title: "the finishing touches", build: function (body) {
        body.appendChild(tutLabel("custom doodle"));
        var row = document.createElement("div"); row.className = "tut-doodle-row";
        var url = document.createElement("input");
        url.className = "tut-feed"; url.type = "text"; url.placeholder = "Image URL (png/jpg)...";
        if (customDoodle && customDoodle.indexOf("data:") !== 0) url.value = customDoodle;
        var set = document.createElement("button"); set.className = "tut-mini"; set.textContent = "set";
        set.addEventListener("click", function () {
          var v = url.value.trim();
          if (!v) { showToast("paste an image URL first"); return; }
          setDoodleValue(v); showToast("doodle set");
        });
        row.appendChild(url); row.appendChild(set);
        body.appendChild(row);
        var row2 = document.createElement("div"); row2.className = "tut-doodle-row";
        var up = document.createElement("label"); up.className = "tut-upload"; up.textContent = "upload png/jpg";
        var file = document.createElement("input"); file.type = "file"; file.accept = "image/png,image/jpeg"; file.hidden = true;
        file.addEventListener("change", function () { processDoodleFile(file.files && file.files[0]); file.value = ""; });
        up.appendChild(file);
        var clear = document.createElement("button"); clear.className = "tut-mini"; clear.textContent = "clear";
        clear.addEventListener("click", function () { url.value = ""; setDoodleValue(""); showToast("doodle cleared \u2014 seasonal is back"); });
        row2.appendChild(up); row2.appendChild(clear);
        body.appendChild(row2);
        body.appendChild(tutP("Replaces the seasonal doodle next to the title, everywhere."));
        var checks = document.createElement("div"); checks.className = "tut-checks";
        checks.appendChild(tutCheck("seasonal title", seasonsOn, function (v) { seasonsOn = v; seasonsToggle.checked = v; decorateTitle(); saveView(); }));
        checks.appendChild(tutCheck("motivational quotes", quotesOn, function (v) { quotesOn = v; quotesToggle.checked = v; renderQuote(); saveView(); }));
        checks.appendChild(tutCheck("show times", showTimes, function (v) { showTimes = v; timesToggle.checked = v; render(); saveView(); }));
        body.appendChild(checks);
      } },

    { view: "month", title: "you're all set", build: function (body) {
        body.appendChild(tutP("That's the tour. Click a day to add something, or just open a new tab and let the month greet you."));
        body.appendChild(tutP("Everything you picked here lives in settings (the gear, top right) whenever you want to change it."));
      } }
  ];
  function tutShowView(v) {
    if (v === "timer") { if (view !== "timer") openTimerPage(); }
    else if (view !== v) setView(v);
  }
  function renderTutStep() {
    var step = TUT_STEPS[tutStep];
    tutShowView(step.view);
    tutHeadTitle.hidden = tutStep !== 0;
    tutBody.replaceChildren();
    document.getElementById("tutTitle").textContent = step.title;
    step.build(tutBody);
    tutDots.replaceChildren();
    TUT_STEPS.forEach(function (_, i) {
      var d = document.createElement("span");
      d.className = "tut-dot" + (i === tutStep ? " on" : "");
      tutDots.appendChild(d);
    });
    tutBack.hidden = tutStep === 0;
    tutNext.textContent = tutStep === TUT_STEPS.length - 1 ? "start using amber tab" : "next";
    tutBody.scrollTop = 0;
  }
  function openTutorial() {
    tutStep = 0;
    tutFeedUrl = "";
    var card = tutOverlay.querySelector(".tut-card");
    card.style.left = ""; card.style.top = ""; card.style.right = "";
    tutOverlay.hidden = false;
    renderTutStep();
  }
  function closeTutorial(finished) {
    tutOverlay.hidden = true;
    chrome.storage.local.set({ tutorialSeen: true });
    if (finished) {
      var url = tutFeedUrl.trim();
      if (url && url !== canvas.url) {
        canvas.url = url;
        canvas.useSample = false;
        saveCanvas();
        var origin = feedOrigin(url);
        if (!origin) { showToast("that doesn't look like a valid feed URL"); return; }
        chrome.permissions.request({ origins: [origin] }, function (granted) {
          if (granted) doFetchCanvas(true);
          else showToast("permission needed to reach that Canvas site");
        });
      }
    }
  }
  tutBack.addEventListener("click", function () { if (tutStep > 0) { tutStep--; renderTutStep(); } });
  tutNext.addEventListener("click", function () {
    if (tutStep < TUT_STEPS.length - 1) { tutStep++; renderTutStep(); }
    else closeTutorial(true);
  });
  document.getElementById("tutSkip").addEventListener("click", function () { closeTutorial(false); });

  (function () {
    var head = tutOverlay.querySelector(".modal-head");
    var card = tutOverlay.querySelector(".tut-card");
    var drag = null;
    head.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".modal-x")) return;
      var r = card.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      card.style.left = r.left + "px"; card.style.top = r.top + "px"; card.style.right = "auto";
      if (head.setPointerCapture) { try { head.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    head.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var x = Math.min(Math.max(e.clientX - drag.dx, 4), window.innerWidth - 90);
      var y = Math.min(Math.max(e.clientY - drag.dy, 4), window.innerHeight - 60);
      card.style.left = x + "px"; card.style.top = y + "px";
    });
    head.addEventListener("pointerup", function () { drag = null; });
    head.addEventListener("pointercancel", function () { drag = null; });
  })();

  loadAll(function () {
    loadCanvas(function () {
      loadDeadlines(function () {
        loadTimerData(function () {
          render();
          paintTimerButtons();
          maybeRefreshCanvas();
          chrome.runtime.sendMessage({ type: "resync" });
          chrome.runtime.sendMessage({ type: "timerSync" });
          chrome.storage.local.get(null, function (all) {
            all = all || {};
            if (all.openTimerAt && Date.now() - all.openTimerAt < 15000) {
              chrome.storage.local.remove("openTimerAt");
              openTimerPage();
            }

            var hasAnyData = Object.keys(all).some(function (k) { return k !== "tutorialSeen"; });
            var freshInstall = !all.tutorialSeen && !hasAnyData;
            if (freshInstall) openTutorial();
          });
        });
      });
    });
  });
})();
