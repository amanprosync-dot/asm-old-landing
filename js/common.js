/* Loaded on index.html and thank-you.html: session dates, then tracking tags. */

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

/* Tracking IDs copied from the current live page.
   They load only on prosyncedu.com addresses, so local testing
   never sends page views to your ad accounts. */
(function () {
  "use strict";

  var META_PIXEL_ID = "646865766429889";
  var GOOGLE_ADS_ID = "AW-10822133412";
  var CLARITY_ID = "z04wazd8ie";

  var host = location.hostname;
  if (host !== "prosyncedu.com" && !host.endsWith(".prosyncedu.com")) return;

  function load(src) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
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
  window.fbq("track", "PageView");

  // Google Ads
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GOOGLE_ADS_ID);
  load("https://www.googletagmanager.com/gtag/js?id=" + GOOGLE_ADS_ID);

  // Microsoft Clarity
  window.clarity = window.clarity || function () {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };
  load("https://www.clarity.ms/tag/" + CLARITY_ID);
})();
