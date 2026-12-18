/* Draws the month calendar for the next session (uses SESSION from session.js). */
(function () {
  "use strict";
  if (!window.SESSION) return;
  var IST = 5.5 * 3600000;
  var d = new Date(window.SESSION.nextStart(Date.now()) + IST);
  var year = d.getUTCFullYear(), month = d.getUTCMonth(), day = d.getUTCDate();
  var names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  document.getElementById("cal-month").textContent = names[month] + " " + year;

  var first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  var total = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  var html = "SMTWTFS".split("").map(function (c) { return "<b>" + c + "</b>"; }).join("");
  for (var i = 0; i < first; i++) html += "<i></i>";
  for (var n = 1; n <= total; n++) {
    var cls = n === day ? "on" : (first + n - 1) % 7 === 6 ? "sat" : "";
    html += '<i class="' + cls + '">' + n + "</i>";
  }
  document.getElementById("cal-grid").innerHTML = html;
})();
