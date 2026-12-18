/* Registration countdown on index.html.
   Counts down to the next Saturday 11AM IST, then restarts for the following
   Saturday and updates every session date on the page (see session.js). */
(function () {
  "use strict";

  var S = window.SESSION;
  var end = S.nextStart(Date.now());

  function pad(n) { return String(n).padStart(2, "0"); }

  function tick() {
    var now = Date.now();
    if (now >= end) {
      end = S.nextStart(now);
      S.apply(end);
    }
    var left = Math.max(0, Math.ceil((end - now) / 1000));
    var v = { days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 };
    document.querySelectorAll("[data-countdown]").forEach(function (box) {
      Object.keys(v).forEach(function (unit) {
        var el = box.querySelector('[data-unit="' + unit + '"]');
        if (el) el.textContent = pad(v[unit]);
      });
    });
  }

  setInterval(tick, 1000);
  tick();
})();
