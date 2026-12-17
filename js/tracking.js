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
