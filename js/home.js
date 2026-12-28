/* index.html: lead form, registration countdown, FAQ and photo carousel.
   Needs common.js to be loaded first. */

/* Lead capture: every "Reserve Seat" button opens a short form.
   The lead is saved first, then the visitor goes to the Razorpay payment page. */
(function () {
  "use strict";

  // ----- SETTINGS -----
  // URL that receives each lead (Google Apps Script web app or CRM webhook).
  // It gets a form-encoded POST: name, email, phone, page, consent record and more.
  // WHILE THIS IS EMPTY, LEADS ARE NOT SAVED ANYWHERE.
  var LEAD_ENDPOINT = "https://script.google.com/macros/s/AKfycbxTEWt1GK3ovZPe6731KSFNXcKpXej2sUZEiUJx60xRNfyRktoqlLJTBiGnhLTRu38T/exec";
  var PAYMENT_URL = "https://rzp.io/rzp/NMUfS4Eg"; // the link on the page's buttons
  // The page that short link opens. rzp.io drops the details when it redirects, so
  // the form sends people here directly. If the short link changes, change this too.
  var PAYMENT_PAGE = "https://pages.razorpay.com/pl_U75DSv9weqKpgv/view";
  // --------------------

  // Change this whenever the wording of the form's checkboxes or the privacy policy changes.
  var NOTICE_VERSION = "2026-12-28-nobanner";

  var overlay, form, submitBtn, lastFocus;

  // ----- ATTRIBUTION -----
  // Remember how the visitor arrived (UTMs, ad click IDs, referrer, landing page)
  // so the lead can be traced to its source, even after they browse other pages.
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid"];
  var STORE = "prosync_attribution";

  function captureAttribution() {
    var params = new URLSearchParams(location.search);
    var hasNew = KEYS.some(function (k) { return params.get(k); });
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
    // Remembered for 90 days.
    if (saved && !hasNew && Date.now() - saved.at < 90 * 86400000) return saved;

    var a = { referrer: document.referrer || "", landing: location.href, at: Date.now() };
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
      '<div class="lead-box" data-clarity-mask="True" role="dialog" aria-modal="true" aria-labelledby="lead-title">' +
        '<button type="button" class="lead-close" aria-label="Close">&times;</button>' +
        '<h2 id="lead-title">Reserve Your Seat</h2>' +
        '<p class="lead-sub">Enter your details. Joining info is sent here after payment (₹195).</p>' +
        '<form novalidate data-crm="off">' +
          '<label>Full name<input name="name" type="text" autocomplete="name" required><span class="field-error" data-for="name" hidden></span></label>' +
          '<label>Email<input name="email" type="email" autocomplete="email" inputmode="email" required><span class="field-error" data-for="email" hidden></span></label>' +
          '<label>Phone number<input name="phone" type="tel" autocomplete="tel-national" inputmode="numeric" maxlength="10" pattern="[0-9]{10}" placeholder="10-digit mobile number" required><span class="field-error" data-for="phone" hidden></span></label>' +
          '<p class="lead-note">We use your details and how you found us to register you, take payment and send joining info. <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy, withdrawal and complaints</a></p>' +
          '<label class="lead-check"><input name="consent" type="checkbox" checked required><span>I am 18 or older and I agree to my details being used for this registration.</span></label>' +
          '<span class="field-error" data-for="consent" hidden></span>' +
          '<label class="lead-check"><input name="marketing" type="checkbox" checked><span>Optional: send me news about future webinars, programs and offers by email, SMS, WhatsApp or call.</span></label>' +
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
    ["name", "email", "phone", "consent"].forEach(function (n) {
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

    if (!f.consent.checked) errors.consent = "Please tick this box to register.";

    // Show every problem at once, then focus the first one.
    var first = null;
    ["name", "email", "phone", "consent"].forEach(function (n) {
      setError(n, errors[n] || "");
      if (errors[n] && !first) first = f[n];
    });
    if (first) { first.focus(); return; }

    var record = {
      consent_version: NOTICE_VERSION,
      consent_at: new Date().toISOString(),
      adult_confirmed: "Yes",
      marketing_consent: f.marketing.checked ? "Yes" : "No"
    };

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
    Object.keys(record).forEach(function (k) { data.set(k, record[k]); });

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
    try { localStorage.setItem("prosync_registrant", JSON.stringify({ name: name, email: email, phone: phone, at: Date.now() })); } catch (e) {}

    var lead = { name: name, email: email, phone: phone, landing: attribution.landing, referrer: attribution.referrer, fields: record };
    KEYS.forEach(function (k) { if (attribution[k]) lead[k] = attribution[k]; });
    var toCRM = window.sendToCRM && window.sendToCRM(lead);

    if (window.fbq) window.fbq("track", "Lead");
    if (window.gtag) window.gtag("event", "generate_lead");

    // Prefill: the parameter names must match the field names on the Razorpay page.
    var url = new URL(PAYMENT_PAGE);
    url.searchParams.set("name", name);
    url.searchParams.set("email", email);
    url.searchParams.set("phone", phone);
    // Campaign details the visitor arrived with (utm_source, gclid and so on).
    KEYS.forEach(function (k) { if (attribution[k]) url.searchParams.set(k, attribution[k]); });
    // Give the CRM up to 3 seconds before leaving; anything undelivered is retried later.
    function pay() { location.href = url.toString(); }
    function after(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
    Promise.race([Promise.all([toCRM, after(250)]), after(3000)]).then(pay, pay);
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

/* Registration countdown on index.html.
   Counts down to the next Saturday 11AM IST, then restarts for the following
   Saturday and updates every session date on the page (see common.js). */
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

/* FAQ: accordion (one answer open at a time) and "Load more" for questions 6+. */
(function () {
  "use strict";

  // ----- ACCORDION -----
  var items = Array.prototype.slice.call(document.querySelectorAll(".faq"));

  items.forEach(function (item, i) {
    var q = item.querySelector("h3");
    if (!q) return;

    // Wrap everything after the question in a collapsible answer panel.
    var panel = document.createElement("div");
    var inner = document.createElement("div");
    panel.className = "faq-a";
    panel.id = "faq-a-" + i;
    inner.className = "faq-a-inner";
    while (q.nextSibling) inner.appendChild(q.nextSibling);
    panel.appendChild(inner);
    item.appendChild(panel);

    q.setAttribute("role", "button");
    q.setAttribute("tabindex", "0");
    q.setAttribute("aria-expanded", "false");
    q.setAttribute("aria-controls", panel.id);
    panel.inert = true;
  });

  function setOpen(item, open) {
    var q = item.querySelector("h3");
    var panel = item.querySelector(".faq-a");
    if (!q || !panel) return;
    item.classList.toggle("open", open);
    q.setAttribute("aria-expanded", String(open));
    panel.inert = !open;
  }

  function toggle(item) {
    var willOpen = !item.classList.contains("open");
    items.forEach(function (other) { if (other !== item) setOpen(other, false); });
    setOpen(item, willOpen);
  }

  items.forEach(function (item) {
    var q = item.querySelector("h3");
    if (!q) return;
    q.addEventListener("click", function () { toggle(item); });
    q.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(item); }
    });
  });

  // ----- LOAD MORE -----

  var more = document.getElementById("faq-more");
  var btn = document.querySelector(".faq-toggle");
  if (!more || !btn) return;

  // Hidden items must not be reachable with the keyboard while collapsed.
  more.inert = true;
  var settle;

  btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    btn.textContent = open ? "Load more questions" : "Show fewer questions";
    more.classList.toggle("open", !open);
    // Once fully open, stop clipping so card shadows and hover lift show in full.
    clearTimeout(settle);
    more.classList.remove("settled");
    if (!open) settle = setTimeout(function () { more.classList.add("settled"); }, 520);
    more.inert = open;
    more.setAttribute("aria-hidden", String(open));
    if (open) items.forEach(function (item) { setOpen(item, false); });
    if (open) {
      // Bring the button back into view after collapsing a long list.
      var top = btn.getBoundingClientRect().top;
      if (top < 0) btn.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
})();

(function () {
  document.querySelectorAll("[data-carousel]").forEach(function (car) {
    var track = car.querySelector(".car-track");
    var slides = track.children;
    var timer;
    function step() {
      var w = slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
      return w;
    }
    function go(dir) {
      var max = track.scrollWidth - track.clientWidth;
      if (dir > 0 && track.scrollLeft >= max - 4) track.scrollTo({ left: 0 });
      else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max });
      else track.scrollBy({ left: dir * step() });
    }
    car.querySelector(".car-prev").addEventListener("click", function () { go(-1); restart(); });
    car.querySelector(".car-next").addEventListener("click", function () { go(1); restart(); });
    function start() { timer = setInterval(function () { go(1); }, 2000); }
    function stop() { clearInterval(timer); }
    function restart() { stop(); start(); }
    car.addEventListener("mouseenter", stop);
    car.addEventListener("mouseleave", start);
    car.addEventListener("touchstart", stop, { passive: true });
    car.addEventListener("touchend", restart, { passive: true });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) start();
  });
})();
