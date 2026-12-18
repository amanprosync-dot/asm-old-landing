/* Sign-up form on google.html: save the lead, then go to payment. */
(function () {
  "use strict";

  // ----- SETTINGS -----
  // URL that receives each lead (CRM webhook or Google Apps Script).
  // WHILE THIS IS EMPTY, LEADS ARE NOT SAVED ANYWHERE.
  var LEAD_ENDPOINT = "";
  var PAYMENT_URL = "https://rzp.io/rzp/NMUfS4Eg";
  // --------------------

  var form = document.getElementById("register");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new URLSearchParams(new FormData(form));
    if (!data.has("consent")) data.set("consent", "no");
    data.set("page", location.href); // keeps gclid and UTM values

    if (LEAD_ENDPOINT && navigator.sendBeacon) {
      navigator.sendBeacon(LEAD_ENDPOINT, data);
    } else if (LEAD_ENDPOINT) {
      fetch(LEAD_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: true, body: data });
    } else {
      console.warn("LEAD_ENDPOINT is empty: this lead was not saved.");
    }

    location.href = PAYMENT_URL;
  });
})();
