/* thank-you.html: session calendar, customer details and purchase conversion.
   Needs common.js to be loaded first. */

/* Draws the month calendar for the next session (uses SESSION from common.js). */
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

/* Customer details, shown only after payment. Razorpay adds razorpay_payment_id
   and razorpay_payment_link_status=paid to the callback URL; without both, the
   page keeps its generic text. Details come from the URL (?name=&email=&phone=)
   if present, else from what home.js saved when the form was submitted. */
(function () {
  "use strict";
  var q = window.PAGE_PARAMS || new URLSearchParams(location.search);
  if (!q.get("razorpay_payment_id") || q.get("razorpay_payment_link_status") !== "paid") return;
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem("prosync_registrant")) || {}; } catch (e) {}
  var name = q.get("name") || saved.name || "";
  var email = q.get("email") || saved.email || "";
  var phone = q.get("contact") || q.get("phone") || saved.phone || "";

  function fill(id, before, value, after) {
    var el = document.getElementById(id);
    if (!el || !value) return;
    var b = document.createElement("b");
    b.textContent = value;
    el.textContent = before;
    el.appendChild(b);
    if (after) el.appendChild(document.createTextNode(after));
  }

  if (name) document.getElementById("reg-name").textContent = name;
  fill("reg-email-line", "Workshop details will be sent to ", email, "");
  fill("reg-phone-line", "You'll receive the details on WhatsApp at +91 ", phone, "");
})();

/* Google Ads purchase conversion. Uses gtag from common.js. */
(function () {
  "use strict";

  // From Google Ads > Goals > Conversions, for example "AW-10822133412/AbC123".
  // No conversion is sent while this is empty.
  var SEND_TO = "";

  // Razorpay payment links add razorpay_payment_id and razorpay_payment_link_status
  // to the callback URL (set the callback URL to thank-you.html in the Razorpay dashboard).
  var params = new URLSearchParams(location.search);
  var paymentId = params.get("razorpay_payment_id");
  if (!SEND_TO || !window.whenAdsAllowed || !paymentId || params.get("razorpay_payment_link_status") !== "paid") return;

  window.whenAdsAllowed(function () {
    window.gtag("event", "conversion", {
      send_to: SEND_TO,
      value: 195,
      currency: "INR",
      transaction_id: paymentId // stops a reload counting twice
    });
  });
})();

/* Purchase event for Google Tag Manager (trigger: Custom Event "workshop_purchase").
   The payment page redirects to thank-you?utm_source=asm_v1 with no payment ID, so this
   fires only for a browser that submitted the form in the last 24 hours, once per
   submission. It filters out most false visits but does not prove payment. */
(function () {
  "use strict";
  var q = window.PAGE_PARAMS || new URLSearchParams(location.search);
  if (q.get("utm_source") !== "asm_v1" || !window.whenAdsAllowed) return;

  window.whenAdsAllowed(function () {
    var saved, counted;
    try {
      saved = JSON.parse(localStorage.getItem("prosync_registrant"));
      counted = localStorage.getItem("prosync_purchase_counted");
    } catch (e) {}
    if (!saved || !(Date.now() - saved.at < 86400000) || counted === String(saved.at)) return;
    try { localStorage.setItem("prosync_purchase_counted", String(saved.at)); } catch (e) {}

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "workshop_purchase", transaction_id: "wk-" + saved.at, value: 195, currency: "INR" });
  });
})();
