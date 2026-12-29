"use strict";

function pad(n) { return (n < 10 ? "0" : "") + n; }
function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h > 0) return h + ":" + pad(m) + ":" + pad(s);
  return pad(m) + ":" + pad(s);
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
function pauseT(t) {
  if (!t || t.status !== "running") return t;
  t.phaseElapsedBase = phaseElapsed(t);
  t.phaseStartAt = null;
  if (t.onBreak) {
    t.breakRemainingBase = breakRemaining(t);
    t.breakEndsAt = 0;
  }
  t.status = "paused";
  t.endAt = 0;
  return t;
}
function resumeT(t) {
  if (!t || t.status !== "paused") return t;
  t.status = "running";
  if (t.onBreak) {
    t.breakEndsAt = Date.now() + (t.breakRemainingBase || 300) * 1000;
    t.endAt = t.breakEndsAt;
    t.phaseStartAt = null;
  } else {
    t.phaseStartAt = Date.now();
    t.endAt = isStopwatch(t) ? 0 : Date.now() + phaseRemaining(t) * 1000;
  }
  return t;
}

var ACCENTS = [
  { name: "Amber",  dark: { a: "#ffd60a", d: "#8a7305", b: "#1d1a00" }, light: { a: "#c99300", d: "#8a6d00", b: "#fff1bd" } },
  { name: "Orange", dark: { a: "#ff9f0a", d: "#9a5f06", b: "#211304" }, light: { a: "#d97a06", d: "#9a5f06", b: "#ffe8c7" } },
  { name: "Red",    dark: { a: "#ff6b6b", d: "#9e3d3d", b: "#220d0d" }, light: { a: "#d63d3d", d: "#9e3d3d", b: "#ffdbdb" } },
  { name: "Green",  dark: { a: "#4ade80", d: "#2f8a4e", b: "#0a1f13" }, light: { a: "#1f9d4d", d: "#2f8a4e", b: "#d6f5df" } },
  { name: "Blue",   dark: { a: "#5b9cf5", d: "#38629e", b: "#0b1526" }, light: { a: "#2f6fd0", d: "#38629e", b: "#dbe9fd" } },
  { name: "Purple", dark: { a: "#b388f5", d: "#6e4fa3", b: "#170f26" }, light: { a: "#7c4fd0", d: "#6e4fa3", b: "#e9defc" } },
  { name: "Pink",   dark: { a: "#f472b6", d: "#96517e", b: "#220f1a" }, light: { a: "#d14d8d", d: "#96517e", b: "#fbdcef" } }
];
var FONTS = [
  { name: "DM Sans", stack: "\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Inter, Helvetica, Arial, sans-serif" },
  { name: "Inter", stack: "\"Inter\", \"DM Sans\", -apple-system, sans-serif" },
  { name: "Space Grotesk", stack: "\"Space Grotesk\", \"DM Sans\", -apple-system, sans-serif" },
  { name: "Outfit", stack: "\"Outfit\", \"DM Sans\", sans-serif" },
  { name: "IBM Plex Mono", stack: "\"IBM Plex Mono\", ui-monospace, SFMono-Regular, monospace" },
  { name: "Fraunces", stack: "\"Fraunces\", Georgia, serif" },
  { name: "Newsreader", stack: "\"Newsreader\", Georgia, serif" },
  { name: "Patrick Hand", stack: "\"Patrick Hand\", \"Comic Sans MS\", cursive" }
];
var CAVEAT = { name: "Caveat", stack: "\"Caveat\", \"Comic Sans MS\", cursive" };
function shade(hex, amt) {
  var n = parseInt(hex.slice(1), 16);
  var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  var t = amt < 0 ? 0 : 255, p = Math.abs(amt) / 100;
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function customAccent(hex) {
  return {
    dark: { a: hex, d: shade(hex, -38), b: shade(hex, -88) },
    light: { a: hex, d: shade(hex, -35), b: shade(hex, 88) }
  };
}
function fontStack(name, choices) {
  for (var i = 0; i < choices.length; i++) {
    if (choices[i].name === name) return choices[i].stack;
  }
  return choices[0].stack;
}
var injectedFonts = {};
function injectCustomFonts(customFonts) {
  Object.keys(customFonts || {}).forEach(function (n) {
    if (injectedFonts[n]) return;
    injectedFonts[n] = true;
    var weights = customFonts[n];
    Object.keys(weights).forEach(function (w) {
      var st = document.createElement("style");
      st.textContent = "@font-face{font-family:\"" + n + "\";font-style:normal;font-weight:" + w + ";font-display:swap;src:url(" + weights[w] + ") format(\"woff2\");}";
      document.head.appendChild(st);
    });
  });
}
var lookSig = "";
function applyLook(ui, customFonts) {
  ui = ui || {};
  var sig = JSON.stringify(ui) + "|" + Object.keys(customFonts || {}).join(",");
  if (sig === lookSig) return;
  lookSig = sig;
  var theme = ui.theme === "light" ? "light" : "dark";
  var wb = ui.monthStyle === "whiteboard";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-monthstyle", wb ? "whiteboard" : "classic");
  document.documentElement.setAttribute("data-corners", ui.corners === "round" ? "round" : "square");
  document.body.style.background = "var(--bg)";

  var preset = null;
  var accentName = ui.accent || "Amber";
  if (accentName.charAt(0) === "#" && /^[0-9a-fA-F]{6}$/.test(accentName.slice(1))) {
    preset = customAccent(accentName);
  } else {
    for (var i = 0; i < ACCENTS.length; i++) if (ACCENTS[i].name === accentName) preset = ACCENTS[i];
    if (!preset) preset = ACCENTS[0];
  }
  var t = theme === "light" ? preset.light : preset.dark;
  var root = document.documentElement.style;
  root.setProperty("--accent", t.a);
  root.setProperty("--accent-dim", t.d);
  root.setProperty("--accent-bg", t.b);
  if (ui.fontColor) root.setProperty("--ink", ui.fontColor); else root.removeProperty("--ink");

  injectCustomFonts(customFonts);
  var choices = FONTS.slice();
  Object.keys(customFonts || {}).sort().forEach(function (n) {
    choices.push({ name: n, stack: "\"" + n + "\", \"DM Sans\", sans-serif" });
  });
  var stack = wb
    ? fontStack(ui.wbFont || "Caveat", [CAVEAT].concat(choices))
    : fontStack(ui.font || "DM Sans", choices);
  document.body.style.fontFamily = stack;
}

var fClock = document.getElementById("fClock");
var fTitle = document.getElementById("fTitle");
var fDot = document.getElementById("fDot");
var fPause = document.getElementById("fPause");
var cur = null;

function render() {
  if (!cur) {
    fClock.textContent = "--:--";
    fTitle.textContent = "no timer running";
    fPause.disabled = true;
    fPause.textContent = "⏸";
    fDot.classList.remove("break");
    fClock.classList.remove("on-break");
    document.body.classList.remove("paused");
    return;
  }
  var onBreak = !!cur.onBreak || cur.phase === "break";
  fClock.textContent = fmtClock(timerDisplaySec(cur));
  fTitle.textContent = cur.itemTitle || "focus session";
  fTitle.title = cur.itemTitle || "";
  fPause.disabled = false;
  fPause.textContent = cur.status === "running" ? "⏸" : "▶";
  fDot.classList.toggle("break", onBreak);
  fClock.classList.toggle("on-break", !!cur.onBreak);
  document.body.classList.toggle("paused", cur.status === "paused");
}
function poll() {
  chrome.storage.local.get(["focusTimer", "ui", "customFonts"], function (res) {
    cur = res.focusTimer || null;
    applyLook(res.ui, res.customFonts);
    render();
  });
}
fPause.addEventListener("click", function () {
  chrome.storage.local.get("focusTimer", function (res) {
    var t = res.focusTimer;
    if (!t) return;
    t = t.status === "running" ? pauseT(t) : resumeT(t);
    chrome.storage.local.set({ focusTimer: t }, function () {
      chrome.runtime.sendMessage({ type: "timerSync" });
      cur = t;
      render();
    });
  });
});
document.getElementById("fExpand").addEventListener("click", function () {
  chrome.storage.local.set({ openTimerAt: Date.now() }, function () {
    chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html") });
  });
});
poll();
setInterval(poll, 500);
