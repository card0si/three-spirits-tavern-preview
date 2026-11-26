/* Three Spirits Tavern: concept preview. Vanilla JS, no dependencies. */
(function () {
  "use strict";
  var doc = document;

  /* ---------- Overlay nav (focus-trap-lite + Esc) ---------- */
  var nav = doc.getElementById("site-nav");
  var openers = doc.querySelectorAll("[data-nav-open]");
  var lastFocus = null;

  function focusables() {
    return Array.prototype.filter.call(
      nav.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null || el === doc.activeElement; }
    );
  }
  function setExpanded(v) {
    openers.forEach(function (b) { b.setAttribute("aria-expanded", v ? "true" : "false"); });
  }
  var hideTimer = null;
  function openNav() {
    if (!nav) return;
    clearTimeout(hideTimer);
    lastFocus = doc.activeElement;
    nav.hidden = false;
    void nav.offsetWidth; // force reflow so the fade-in transition runs
    nav.classList.add("open");
    doc.body.classList.add("nav-open");
    setExpanded(true);
    var closeBtn = nav.querySelector("[data-nav-close]");
    if (closeBtn) closeBtn.focus();
  }
  function closeNav() {
    if (!nav || nav.hidden) return;
    nav.classList.remove("open");
    doc.body.classList.remove("nav-open");
    setExpanded(false);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    hideTimer = setTimeout(function () { nav.hidden = true; }, reduce ? 0 : 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (nav) {
    openers.forEach(function (b) { b.addEventListener("click", openNav); });
    nav.querySelectorAll("[data-nav-close]").forEach(function (b) { b.addEventListener("click", closeNav); });
    nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeNav); });
    doc.addEventListener("keydown", function (e) {
      if (nav.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeNav(); return; }
      if (e.key === "Tab") {
        var f = focusables();
        if (!f.length) return;
        if (!nav.contains(doc.activeElement)) { e.preventDefault(); f[0].focus(); return; }
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Hours: highlight today's listed hours (not an "open now" claim) ---------- */
  var today = new Date().getDay(); // 0 = Sun
  doc.querySelectorAll("[data-day]").forEach(function (el) {
    if (parseInt(el.getAttribute("data-day"), 10) === today) el.classList.add("is-today");
  });
  var todayOut = doc.querySelector("[data-today-hours]");
  if (todayOut) {
    var row = doc.querySelector('.hours [data-day="' + today + '"]');
    if (row) {
      var day = row.querySelector("th").textContent;
      var hrs = row.querySelector("td").textContent;
      todayOut.textContent = "Today (" + day + "): " + hrs;
    }
  }

  /* ---------- Easter egg: a face in the lantern glass ---------- */
  doc.querySelectorAll(".lantern").forEach(function (l) {
    var t;
    l.addEventListener("click", function () {
      clearTimeout(t);
      l.classList.add("boo");
      t = setTimeout(function () { l.classList.remove("boo"); }, 2200);
    });
  });

  /* ---------- Menu sub-nav: highlight the section in view ---------- */
  var subLinks = doc.querySelectorAll(".subnav a[href^='#']");
  if (subLinks.length && "IntersectionObserver" in window) {
    var map = {};
    subLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          subLinks.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
          var a = map[en.target.id];
          a.classList.add("active");
          a.setAttribute("aria-current", "true");
          if (a.scrollIntoView && a.parentNode && a.parentNode.parentNode) {
            var ul = a.parentNode.parentNode;
            ul.scrollTo({ left: a.parentNode.offsetLeft - 20, behavior: "smooth" });
          }
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var s = doc.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Event inquiry form -> SMS ---------- */
  var form = doc.getElementById("inquiry");
  if (form) {
    var dateIn = form.querySelector("#f-date");
    if (dateIn) {
      var d = new Date();
      var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      dateIn.min = iso;
    }
    var status = doc.getElementById("form-status");

    function setErr(input, msg) {
      var box = doc.getElementById(input.getAttribute("aria-describedby").split(" ")[0]);
      if (msg) { input.setAttribute("aria-invalid", "true"); box.textContent = msg; }
      else { input.removeAttribute("aria-invalid"); box.textContent = ""; }
      return !msg;
    }
    function check(input) {
      var v = (input.value || "").trim();
      switch (input.name) {
        case "name": return setErr(input, v ? "" : "Please add your name.");
        case "phone":
          var digits = v.replace(/\D/g, "");
          return setErr(input, !v ? "Please add a phone number." : (digits.length < 10 ? "That number looks short. Include the area code." : ""));
        case "date":
          if (!v) return setErr(input, "Pick a date (a rough one is fine).");
          if (input.min && v < input.min) return setErr(input, "That date has already passed.");
          return setErr(input, "");
        case "guests":
          var n = parseInt(v, 10);
          return setErr(input, !v ? "About how many guests?" : (!(n > 0) ? "Enter a number of guests." : ""));
        case "type": return setErr(input, v ? "" : "Choose an event type.");
      }
      return true;
    }
    var required = form.querySelectorAll("[data-required]");
    required.forEach(function (input) {
      input.addEventListener("blur", function () { if (input.value) check(input); });
      input.addEventListener("input", function () { if (input.getAttribute("aria-invalid")) check(input); });
      input.addEventListener("change", function () { if (input.getAttribute("aria-invalid")) check(input); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      required.forEach(function (input) { if (!check(input) && !firstBad) firstBad = input; });
      if (firstBad) { firstBad.focus(); return; }

      var get = function (n) { var el = form.elements[n]; return el ? (el.value || "").trim() : ""; };
      var space = form.querySelector('input[name="space"]:checked');
      var dateStr = get("date");
      var pretty = dateStr;
      try {
        var p = dateStr.split("-");
        pretty = new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
      } catch (err) { /* keep ISO */ }

      var lines = [
        "Hi Charlie! Party inquiry for Three Spirits Tavern:",
        "Name: " + get("name"),
        "Phone: " + get("phone"),
        "Date: " + pretty,
        "Guests: " + get("guests"),
        "Event: " + get("type"),
        "Space: " + (space ? space.value : "Not sure yet")
      ];
      var notes = get("notes");
      if (notes) lines.push("Notes: " + notes);
      var body = lines.join("\n");

      if (status) {
        status.hidden = false;
        status.innerHTML = "Opening your messages app with the details filled in. Nothing is sent until you hit send. " +
          "If it didn't open, <a href=\"tel:+18599823039\">call (859) 982-3039</a> instead.";
      }
      window.location.href = "sms:+18599823039?&body=" + encodeURIComponent(body);
    });
  }

  /* Disabled placeholder links */
  doc.querySelectorAll('[aria-disabled="true"]').forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); });
  });
})();
