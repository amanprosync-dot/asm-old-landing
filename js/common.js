/* Loaded on index.html and thank-you.html: session dates, tracking tags, CRM retry.
   */

/* Weekly session: every Saturday, 11AM-2PM IST.
   Works out the next session from the current time (in IST, whatever the
   visitor's time zone) and writes its date into the page. */
(function () {
  "use strict";

  // ----- SETTINGS -----
  var SESSION_DAY = 6;     // 0 = Sunday ... 6 = Saturday
  var START_HOUR = 11;     // 11AM IST, registration closes and the session starts
  var DURATION_HOURS = 3;  // 11AM-2PM
  // --------------------

  var IST = 5.5 * 3600000;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // Start time (ms) of the next session after `now`. At exactly 11:00:00 IST
  // on session day the answer is already the following week.
  function nextStart(now) {
    var ist = new Date(now + IST);
    var ahead = (SESSION_DAY - ist.getUTCDay() + 7) % 7;
    var start = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + ahead, START_HOUR) - IST;
    if (start <= now) start += 7 * 86400000;
    return start;
  }

  function ordinal(n) {
    if (n % 100 >= 11 && n % 100 <= 13) return n + "th";
    return n + (["th", "st", "nd", "rd"][n % 10] || "th");
  }

  // "Saturday, 26th December"
  function label(start) {
    var d = new Date(start + IST);
    return DAYS[d.getUTCDay()] + ", " + ordinal(d.getUTCDate()) + " " + MONTHS[d.getUTCMonth()];
  }

  function stamp(ms) { return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""); }

  var api = { nextStart: nextStart, label: label };

  api.apply = function (start) {
    var text = label(start);
    document.querySelectorAll("[data-session-date]").forEach(function (el) { el.textContent = text; });
    document.querySelectorAll("[data-calendar]").forEach(function (a) {
      a.href = a.href.replace(/dates=[^&]*/, "dates=" + stamp(start) + "/" + stamp(start + DURATION_HOURS * 3600000));
    });
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = meta.content.replace(/(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \d+(?:st|nd|rd|th) [A-Za-z]+/, text);
  };

  if (typeof module !== "undefined") module.exports = api;
  if (typeof window !== "undefined") {
    window.SESSION = api;
    api.apply(nextStart(Date.now()));
  }
})();

/* Personal details and tracking tags. */
(function () {
  "use strict";

  // Keep name, email and phone out of the address bar before any tool can read it.
  window.PAGE_PARAMS = new URLSearchParams(location.search);
  var clean = new URLSearchParams(location.search);
  var found = false;
  ["name", "email", "phone", "contact"].forEach(function (k) {
    if (clean.has(k)) { clean.delete(k); found = true; }
  });
  if (found) {
    var rest = clean.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
  }

  // Details saved for the thank-you page are removed after 24 hours.
  try {
    var saved = JSON.parse(localStorage.getItem("prosync_registrant"));
    if (saved && !(Date.now() - saved.at < 86400000)) localStorage.removeItem("prosync_registrant");
  } catch (e) {}

  // Tracking IDs copied from the current live page.
  // They load only on prosyncedu.com addresses, so local testing
  // never sends page views to your ad accounts.
  var GTM_ID = "GTM-KR85QHR";         // Do not also paste the GTM snippet into the pages.
  var META_PIXEL_ID = "646865766429889";
  var GOOGLE_ADS_ID = "AW-10822133412";
  var CLARITY_ID = "z04wazd8ie";

  var host = location.hostname;
  var live = host === "prosyncedu.com" || host.endsWith(".prosyncedu.com");

  // Runs fn if the advertising tags are on this page (live site only).
  window.whenAdsAllowed = function (fn) { if (live) fn(); };
  if (!live) return;

  function load(src) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };

  // Google Tag Manager
  if (GTM_ID) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    load("https://www.googletagmanager.com/gtm.js?id=" + GTM_ID);
  }

  // Meta Pixel
  if (!window.fbq) {
    var fbq = window.fbq = function () {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    load("https://connect.facebook.net/en_US/fbevents.js");
  }
  window.fbq("init", META_PIXEL_ID);
  if (!GTM_ID) window.fbq("track", "PageView"); // the GTM container sends PageView itself

  // Google Ads (the GTM container loads this tag itself)
  if (!GTM_ID) {
    window.gtag("js", new Date());
    window.gtag("config", GOOGLE_ADS_ID);
    load("https://www.googletagmanager.com/gtag/js?id=" + GOOGLE_ADS_ID);
  }

  // Microsoft Clarity
  window.clarity = window.clarity || function () {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
  load("https://www.clarity.ms/tag/" + CLARITY_ID);
})();

/* ProSync CRM: connect.js (in <head>) delivers the entries. This keeps retrying while the
   page is open if the CRM can't be reached, including when connect.js itself didn't load. */
(function () {
  "use strict";

  var QUEUE = "prosync_connect_waiting"; // undelivered entries; connect.js reads the same list
  var KEEP = 86400000;                   // connect.js drops entries after 24 hours
  var tag = document.querySelector('script[src*="/connect.js"]');
  var delay = 5000, timer = 0, busy = false;

  function queued() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem(QUEUE)) || []; } catch (e) {}
    return list.filter(function (item) { return Date.now() - item.submittedAt < KEEP; });
  }

  function schedule(ms) {
    if (!timer && !busy) timer = setTimeout(retry, ms || delay);
  }

  function next(ms) {
    busy = false;
    if (!window.ProSyncConnect || queued().length) schedule(ms);
  }

  function backOff() { delay = Math.min(delay * 2, 60000); }

  function retry() {
    timer = 0;
    busy = true;
    if (!window.ProSyncConnect) {
      var script = document.createElement("script");
      script.src = tag.getAttribute("src");
      script.setAttribute("data-bot-check", tag.getAttribute("data-bot-check") || "");
      // Once loaded it sends the queue itself, so give it time before checking.
      script.onload = function () { delay = 5000; next(30000); };
      script.onerror = function () { script.remove(); backOff(); next(); };
      document.head.appendChild(script);
      return;
    }
    // Skip very new entries: their first attempt may still be on its way.
    var due = queued().filter(function (item) { return Date.now() - item.submittedAt > 15000; });
    Promise.all(due.map(window.ProSyncConnect.send)).then(function () {
      if (due.length) backOff();
      next();
    });
  }

  // Sends one entry ({ name, email, phone, ... }). Resolves when the first attempt is over.
  window.sendToCRM = function (entry) {
    var body = Object.assign({ page: location.pathname, submittedAt: Date.now() }, entry);
    delay = 5000;
    if (window.ProSyncConnect) {
      return window.ProSyncConnect.send(body).then(function () { if (queued().length) schedule(); });
    }
    // connect.js isn't here yet: keep the entry where it will find it.
    var list = queued().filter(function (item) { return item.email !== body.email || item.phone !== body.phone; });
    try { localStorage.setItem(QUEUE, JSON.stringify(list.concat([body]).slice(-5))); } catch (e) {}
    schedule();
    return Promise.resolve();
  };

  window.addEventListener("online", function () {
    delay = 5000;
    clearTimeout(timer);
    timer = 0;
    schedule(1000);
  });

  if (tag && (!window.ProSyncConnect || queued().length)) schedule();
})();
