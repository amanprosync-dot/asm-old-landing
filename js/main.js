/* Countdown timers (offer section + sticky bar) */
(function () {
  "use strict";

  // ----- SETTINGS -----
  // Same behaviour as the current page: 10 minutes from a visitor's first visit.
  var MINUTES = 10;
  // To count down to a real date instead, set it here (IST), for example:
  // var DEADLINE = "2026-12-19T11:00:00+05:30";
  var DEADLINE = "";
  // --------------------

  var KEY = "prosync_offer_end";

  function getEnd() {
    if (DEADLINE) return new Date(DEADLINE).getTime();
    var end = 0;
    try { end = Number(localStorage.getItem(KEY)); } catch (e) {}
    if (!end) {
      end = Date.now() + MINUTES * 60000;
      try { localStorage.setItem(KEY, String(end)); } catch (e) {}
    }
    return end;
  }

  var end = getEnd();
  var timers = document.querySelectorAll("[data-countdown]");
  var interval;

  function pad(n) { return String(n).padStart(2, "0"); }

  function tick() {
    var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    var values = {
      hours: pad(Math.floor(left / 3600)),
      minutes: pad(Math.floor(left / 60) % 60),
      seconds: pad(left % 60)
    };
    timers.forEach(function (timer) {
      Object.keys(values).forEach(function (unit) {
        timer.querySelector('[data-unit="' + unit + '"]').textContent = values[unit];
      });
    });
    if (!left) clearInterval(interval);
  }

  interval = setInterval(tick, 1000);
  tick();
})();
