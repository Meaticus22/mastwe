

"use strict";

var ALARM_PREFIX = "amber-";
var DAILY_ALARM = "amber-daily-resync";
var HORIZON_MS = 30 * 24 * 60 * 60 * 1000;

function pad(n) { return (n < 10 ? "0" : "") + n; }

function fireTime(item, dateStr) {
  var dp = dateStr.split("-").map(Number);
  var tp = (item.time || "09:00").split(":").map(Number);
  var d = new Date(dp[0], dp[1] - 1, dp[2], tp[0], tp[1], 0, 0);
  d = new Date(d.getTime() - (item.remind || 0) * 60 * 1000);
  return d.getTime();
}

function fmtTime(hhmm) {
  var p = (hhmm || "09:00").split(":"), h = +p[0], m = +p[1];
  var ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12;
  return h12 + ":" + pad(m) + ap;
}

function prettyDate(ds) {
  var p = ds.split("-").map(Number);
  var d = new Date(p[0], p[1] - 1, p[2]);
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var diff = Math.round((d - today) / 86400000);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  var names = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  return names[d.getDay()] + " " + (p[1]) + "/" + p[2];
}

function resync() {
  chrome.storage.local.get(["events", "canvasItems", "canvasOverrides", "canvasDone", "canvasReminders", "canvasHidden", "canvasHiddenCourses"], function (res) {
    var events = res.events || {};
    var now = Date.now();
    chrome.alarms.clearAll(function () {
      Object.keys(events).forEach(function (dateStr) {
        (events[dateStr] || []).forEach(function (item) {
          if (item.done) return;
          var when = fireTime(item, dateStr);
          if (when > now && when - now < HORIZON_MS) {
            chrome.alarms.create(ALARM_PREFIX + item.id, { when: when });
          }
        });
      });

      var cItems = res.canvasItems || {};
      var overrides = res.canvasOverrides || {};
      var cDone = res.canvasDone || {};
      var cRem = res.canvasReminders || {};
      var cHidden = res.canvasHidden || {};
      var cHiddenCourses = res.canvasHiddenCourses || {};
      Object.keys(cItems).forEach(function (uid) {
        if (cHidden[uid] || cDone[uid]) return;
        var remind = cRem[uid];
        if (remind == null) return;
        var it = cItems[uid];
        if (cHiddenCourses[it.course || "Canvas"]) return;
        var dateStr = overrides[uid] || it.date;
        var when = fireTime({ time: it.time || "09:00", remind: remind }, dateStr);
        if (when > now && when - now < HORIZON_MS) {
          chrome.alarms.create(ALARM_PREFIX + "c" + uid, { when: when });
        }
      });

      chrome.alarms.create(DAILY_ALARM, { periodInMinutes: 60 * 24 });
    });
  });
}

chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name === DAILY_ALARM) { resync(); return; }
  if (alarm.name.indexOf(ALARM_PREFIX) !== 0) return;
  var id = alarm.name.slice(ALARM_PREFIX.length);
  if (id.charAt(0) === "c") {
    var uid = id.slice(1);
    chrome.storage.local.get(["canvasItems", "canvasOverrides", "canvasDone", "canvasReminders"], function (res) {
      var it = (res.canvasItems || {})[uid];
      if (!it || (res.canvasDone || {})[uid]) return;
      var dateStr = ((res.canvasOverrides || {})[uid]) || it.date;
      var lead = (res.canvasReminders || {})[uid] || 0;
      chrome.notifications.create(id, {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: it.title,
        message: "Canvas assignment " + prettyDate(dateStr) + " at " + fmtTime(it.time || "09:00") +
                 (lead > 0 ? " — reminder " + (lead >= 60 ? (lead / 60) + "h" : lead + " min") + " early" : ""),
        priority: 2
      });
    });
    return;
  }
  chrome.storage.local.get("events", function (res) {
    var events = res.events || {};
    Object.keys(events).forEach(function (dateStr) {
      (events[dateStr] || []).forEach(function (item) {
        if (item.id !== id || item.done) return;
        var lead = (item.remind || 0);
        var msg = (item.kind === "todo" ? "Todo" : "Event") + " " + prettyDate(dateStr) +
                  " at " + fmtTime(item.time) +
                  (lead > 0 ? " — reminder " + (lead >= 60 ? (lead / 60) + "h" : lead + " min") + " early" : "");
        chrome.notifications.create(id, {
          type: "basic",
          iconUrl: "icons/icon128.png",
          title: item.title,
          message: msg,
          priority: 2
        });
      });
    });
  });
});

chrome.notifications.onClicked.addListener(function (id) {
  chrome.notifications.clear(id);
  chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html") });
});

chrome.runtime.onStartup.addListener(resync);
chrome.runtime.onInstalled.addListener(resync);
chrome.runtime.onMessage.addListener(function (msg) {
  if (msg && msg.type === "resync") resync();
  if (msg && msg.type === "timerSync") syncTimerAlarm();
});

var TIMER_ALARM = "focus-timer-end";
function syncTimerAlarm() {
  chrome.storage.local.get("focusTimer", function (res) {
    var t = res.focusTimer;
    chrome.alarms.clear(TIMER_ALARM);
    if (t && t.status === "running" && t.endAt) {
      chrome.alarms.create(TIMER_ALARM, { when: t.endAt });
    }
  });
}
chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name !== TIMER_ALARM) return;
  chrome.storage.local.get("focusTimer", function (res) {
    var t = res.focusTimer;
    if (!t || t.status !== "running" || !t.endAt || t.endAt > Date.now() + 2000) return;
    var isBreakEnd = t.phase === "break" || t.onBreak;
    chrome.notifications.create("focus-timer", {
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: isBreakEnd ? "Break over" : "Focus complete 🎉",
      message: isBreakEnd ? "Time to get back to it." : ("Nice work on \"" + (t.itemTitle || "your task") + "\"."),
      priority: 2
    });
  });
});
