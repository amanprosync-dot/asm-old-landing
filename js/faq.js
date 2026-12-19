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
