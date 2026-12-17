/* Google Ads purchase conversion on thank-you.html. Runs after tracking.js. */
(function () {
  "use strict";

  // From Google Ads > Goals > Conversions, for example "AW-10822133412/AbC123".
  // No conversion is sent while this is empty.
  var SEND_TO = "";

  // Instamojo adds payment_id and payment_status to the redirect URL.
  var params = new URLSearchParams(location.search);
  var paymentId = params.get("payment_id");
  if (!SEND_TO || !window.gtag || !paymentId || params.get("payment_status") !== "Credit") return;

  window.gtag("event", "conversion", {
    send_to: SEND_TO,
    value: 195,
    currency: "INR",
    transaction_id: paymentId // stops a reload counting twice
  });
})();
