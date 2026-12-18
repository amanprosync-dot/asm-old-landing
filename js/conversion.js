/* Google Ads purchase conversion on thank-you.html. Runs after tracking.js. */
(function () {
  "use strict";

  // From Google Ads > Goals > Conversions, for example "AW-10822133412/AbC123".
  // No conversion is sent while this is empty.
  var SEND_TO = "";

  // Razorpay payment links add razorpay_payment_id and razorpay_payment_link_status
  // to the callback URL (set the callback URL to thank-you.html in the Razorpay dashboard).
  var params = new URLSearchParams(location.search);
  var paymentId = params.get("razorpay_payment_id");
  if (!SEND_TO || !window.gtag || !paymentId || params.get("razorpay_payment_link_status") !== "paid") return;

  window.gtag("event", "conversion", {
    send_to: SEND_TO,
    value: 195,
    currency: "INR",
    transaction_id: paymentId // stops a reload counting twice
  });
})();
