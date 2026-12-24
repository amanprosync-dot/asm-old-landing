/* Lead capture: every "Reserve Seat" button opens a short form.
   The lead is saved first, then the visitor goes to the Razorpay payment page. */
(function () {
  "use strict";

  // ----- SETTINGS -----
  // URL that receives each lead (Google Apps Script web app or CRM webhook).
  // It gets a form-encoded POST: name, email, phone, page.
  // WHILE THIS IS EMPTY, LEADS ARE NOT SAVED ANYWHERE.
  var LEAD_ENDPOINT = "https://script.google.com/macros/s/AKfycbxTEWt1GK3ovZPe6731KSFNXcKpXej2sUZEiUJx60xRNfyRktoqlLJTBiGnhLTRu38T/exec";
  var PAYMENT_URL = "https://rzp.io/rzp/NMUfS4Eg";
  // --------------------

  var overlay, form, submitBtn, lastFocus;

  // ----- ATTRIBUTION -----
  // Remember how the visitor arrived (UTMs, ad click IDs, referrer, landing page)
  // so the lead can be traced to its source, even after they browse other pages.
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid"];
  var STORE = "prosync_attribution";

  function captureAttribution() {
    var params = new URLSearchParams(location.search);
    var hasNew = KEYS.some(function (k) { return params.get(k); });
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
    if (saved && !hasNew) return saved;

    var a = { referrer: document.referrer || "", landing: location.href };
    KEYS.forEach(function (k) { a[k] = params.get(k) || ""; });
    try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {}
    return a;
  }
  var attribution = captureAttribution();

  function build() {
    overlay = document.createElement("div");
    overlay.className = "lead-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="lead-box" role="dialog" aria-modal="true" aria-labelledby="lead-title">' +
        '<button type="button" class="lead-close" aria-label="Close">&times;</button>' +
        '<h2 id="lead-title">Reserve Your Seat</h2>' +
        '<p class="lead-sub">Enter your details. Joining info is sent here after payment (₹195).</p>' +
        '<form novalidate>' +
          '<label>Full name<input name="name" type="text" autocomplete="name" required><span class="field-error" data-for="name" hidden></span></label>' +
          '<label>Email<input name="email" type="email" autocomplete="email" inputmode="email" required><span class="field-error" data-for="email" hidden></span></label>' +
          '<label>Phone number<input name="phone" type="tel" autocomplete="tel-national" inputmode="numeric" maxlength="10" pattern="[0-9]{10}" placeholder="10-digit mobile number" required><span class="field-error" data-for="phone" hidden></span></label>' +
          '<p class="lead-note">By continuing you agree to our <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>' +
          '<button type="submit" class="btn lead-submit"><span class="btn-main">Continue to Payment</span></button>' +
        '</form>' +
      '</div>';
    document.body.appendChild(overlay);

    form = overlay.querySelector("form");
    submitBtn = overlay.querySelector(".lead-submit");

    overlay.querySelector(".lead-close").addEventListener("click", close);
    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !overlay.hidden) close(); });
    form.addEventListener("submit", submit);
    // Phone accepts digits only, never more than 10.
    form.elements.phone.addEventListener("input", function () {
      this.value = this.value.replace(/\D/g, "").slice(0, 10);
    });
    // Clear a field's error as soon as the visitor edits it.
    ["name", "email", "phone"].forEach(function (n) {
      form.elements[n].addEventListener("input", function () { setError(n, ""); });
    });
  }

  function open() {
    if (!overlay) build();
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.documentElement.classList.add("lead-open");
    form.elements.name.focus();
    if (window.fbq) window.fbq("track", "InitiateCheckout");
  }

  function close() {
    overlay.hidden = true;
    document.documentElement.classList.remove("lead-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function setError(field, msg) {
    var box = form.querySelector('[data-for="' + field + '"]');
    box.textContent = msg;
    box.hidden = !msg;
    form.elements[field].setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function submit(event) {
    event.preventDefault();
    var f = form.elements;
    var name = f.name.value.trim();
    var email = f.email.value.trim();
    var phone = f.phone.value.trim();

    var errors = {};
    if (!name) errors.name = "Full name is required.";
    else if (name.length < 2) errors.name = "Please enter your full name.";
    if (!email) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = "Please enter a valid email address.";
    if (!phone) errors.phone = "Phone number is required.";
    else if (!/^\d{10}$/.test(phone)) errors.phone = "Phone number must be exactly 10 digits.";

    // Show every problem at once, then focus the first one.
    var first = null;
    ["name", "email", "phone"].forEach(function (n) {
      setError(n, errors[n] || "");
      if (errors[n] && !first) first = f[n];
    });
    if (first) { first.focus(); return; }

    var data = new URLSearchParams({
      name: name,
      email: email,
      phone: phone,
      page: location.href,
      landing: attribution.landing,
      referrer: attribution.referrer,
      device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : /iPad|Tablet/i.test(navigator.userAgent) ? "Tablet" : "Desktop",
      screen: screen.width + "x" + screen.height,
      language: navigator.language || "",
      user_agent: navigator.userAgent
    });
    KEYS.forEach(function (k) { data.set(k, attribution[k] || ""); });

    submitBtn.disabled = true;
    submitBtn.querySelector(".btn-main").textContent = "Redirecting to payment...";

    if (LEAD_ENDPOINT && navigator.sendBeacon) {
      navigator.sendBeacon(LEAD_ENDPOINT, data);
    } else if (LEAD_ENDPOINT) {
      fetch(LEAD_ENDPOINT, { method: "POST", mode: "no-cors", keepalive: true, body: data });
    } else {
      console.warn("LEAD_ENDPOINT is empty: this lead was not saved.");
    }

    // Kept so thank-you.html can show who registered after payment.
    try { localStorage.setItem("prosync_registrant", JSON.stringify({ name: name, email: email, phone: phone })); } catch (e) {}

    if (window.fbq) window.fbq("track", "Lead");
    if (window.gtag) window.gtag("event", "generate_lead");

    // Razorpay payment links accept these as prefill query parameters.
    var url = new URL(PAYMENT_URL);
    url.searchParams.set("name", name);
    url.searchParams.set("email", email);
    url.searchParams.set("contact", phone);
    setTimeout(function () { location.href = url.toString(); }, 250);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.btn, a.nav-cta");
    if (!a || a.classList.contains("closed")) return;
    if (a.getAttribute("href") !== PAYMENT_URL) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open();
  });
})();
