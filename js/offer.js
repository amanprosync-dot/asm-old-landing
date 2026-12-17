/* 15-minute offer on index.html: ₹195, then ₹999. */
(function () {
  "use strict";

  // ----- SETTINGS -----
  var MINUTES = 15;
  var OFFER_URL = "https://imjo.in/pqWGtj"; // charges ₹195
  // Payment link that charges ₹999. MUST be filled in before going live,
  // otherwise visitors still pay ₹195 after the timer ends.
  var FULL_URL = "";
  // --------------------

  var KEY = "prosync_offer15_end"; // the timer starts on the first visit
  var end = 0;
  try { end = Number(localStorage.getItem(KEY)); } catch (e) {}
  if (!end) {
    end = Date.now() + MINUTES * 60000;
    try { localStorage.setItem(KEY, String(end)); } catch (e) {}
  }

  var interval;

  function pad(n) { return String(n).padStart(2, "0"); }

  function expire() {
    document.querySelectorAll("[data-price]").forEach(function (el) { el.textContent = "₹999"; });
    document.querySelectorAll("[data-offer]").forEach(function (el) { el.hidden = true; });
    document.querySelectorAll("[data-ended]").forEach(function (el) { el.hidden = false; });
    if (!FULL_URL) {
      console.warn("FULL_URL is empty: the payment link still charges ₹195.");
      return;
    }
    document.querySelectorAll('a[href="' + OFFER_URL + '"]').forEach(function (a) { a.href = FULL_URL; });
  }

  function tick() {
    var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    document.querySelectorAll('[data-unit="minutes"]').forEach(function (el) { el.textContent = pad(Math.floor(left / 60)); });
    document.querySelectorAll('[data-unit="seconds"]').forEach(function (el) { el.textContent = pad(left % 60); });
    if (!left) {
      clearInterval(interval);
      expire();
    }
  }

  interval = setInterval(tick, 1000);
  tick();
})();
