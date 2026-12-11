(function () {
  "use strict";
  var body = document.body;
  if (!body || !body.classList.contains("lfg")) return;
  var CFG = {
    site: body.getAttribute("data-lfg-site") || "labrador-retriever-care",
    template: body.getAttribute("data-lfg-template") || "field-guide",
    version: body.getAttribute("data-lfg-version") || "1.0.0",
    page: body.getAttribute("data-lfg-page") || "page",
    content: body.getAttribute("data-lfg-content") || location.pathname,
    env: /(^|\.)github\.io$/.test(location.hostname) ? "production" : "test"
  };
  var debug = /[?&]lfg_debug=1/.test(location.search);
  var seen = Object.create(null);
  var counts = Object.create(null);
  var windowStart = Date.now();
  function consentOk() {
    try {
      if (window.aiosConsent && window.aiosConsent.analytics === false) return false;
      if (localStorage.getItem("aios-analytics-consent") === "denied") return false;
    } catch (e) {}
    return true;
  }
  function device() {
    var w = window.innerWidth || 0;
    return w < 600 ? "mobile" : w < 1024 ? "tablet" : "desktop";
  }
  function source() {
    try {
      var u = new URL(location.href), s = u.searchParams.get("utm_source");
      if (s) return s.slice(0, 40).toLowerCase();
    } catch (e) {}
    if (!document.referrer) return "direct";
    try {
      var h = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (/google\./.test(h)) return "google";
      if (/bing\./.test(h)) return "bing";
      return h.slice(0, 40);
    } catch (e) { return "referral"; }
  }
  var src = source();
  function track(name, data) {
    if (!consentOk()) return;
    var now = Date.now();
    if (now - windowStart > 60000) { counts = Object.create(null); windowStart = now; }
    counts[name] = (counts[name] || 0) + 1;
    if (counts[name] > 40) return;
    var p = { site_id: CFG.site, template_id: CFG.template, template_version: CFG.version, page_type: CFG.page, content_id: String(CFG.content).slice(0, 160), device_category: device(), traffic_source: src, environment: CFG.env, schema_version: 1 };
    if (data) for (var k in data) if (Object.prototype.hasOwnProperty.call(data, k)) {
      var v = data[k];
      if (typeof v === "string") v = v.slice(0, 120);
      if (typeof v === "number") v = Math.round(v * 100) / 100;
      p[k] = v;
    }
    p.event = name;
    try {
      (window.dataLayer = window.dataLayer || []).push(p);
      if (window.gtag && CFG.env === "production") window.gtag("event", name, p);
      document.dispatchEvent(new CustomEvent("aios:event", { detail: p }));
    } catch (e) {}
    if (debug) console.info("[lfg]", name, p);
  }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function slug(s) {
    return String(s || "section").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
  }

  var bar = el("div", { class: "lfg-progress", "aria-hidden": "true" }, "<i></i>");
  body.insertBefore(bar, body.firstChild);
  var fill = bar.firstChild;
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var d = document.documentElement, max = d.scrollHeight - window.innerHeight;
      fill.style.width = (max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0).toFixed(1) + "%";
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var depths = [25, 50, 75, 100], fired = Object.create(null);
  window.addEventListener("scroll", function () {
    var d = document.documentElement, max = d.scrollHeight - window.innerHeight;
    var pct = max > 0 ? window.scrollY / max * 100 : 0;
    depths.forEach(function (v) { if (pct >= v && !fired[v]) { fired[v] = 1; track("content_scroll_depth", { percent: v }); } });
  }, { passive: true });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-lfg-cta]");
    if (a) track("cta_click", { cta_id: a.getAttribute("data-lfg-cta"), cta_text: (a.textContent || "").trim().slice(0, 60), component_family_id: "lfg.cta", component_id: "lfg.cta." + a.getAttribute("data-lfg-cta") });
  }, true);

  var article = document.querySelector(".article");
  var sidebar = document.querySelector(".sidebar");
  if (article && sidebar) {
    var hs = article.querySelectorAll("h2");
    if (hs.length >= 3) {
      var card = el("div", { class: "lfg-rail", "data-lfg-component": "lfg.article.toc" }, "<b>In this guide</b>");
      var links = [];
      hs.forEach(function (h) {
        if (!h.id) h.id = slug(h.textContent);
        var a = el("a", { href: "#" + h.id });
        a.textContent = (h.textContent || "").trim().slice(0, 72);
        links.push(a);
        card.appendChild(a);
      });
      sidebar.insertBefore(card, sidebar.firstChild);
      if ("IntersectionObserver" in window) {
        var obs = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); });
          });
        }, { rootMargin: "-20% 0px -65% 0px", threshold: 0.1 });
        hs.forEach(function (h) { obs.observe(h); });
      }
    }
  }

  var sticky = el("div", { class: "lfg-sticky", "data-lfg-component": "lfg.cta.sticky-mobile" },
    '<div><small>Coat color tool</small><b>B / E calculator</b></div><a href="/labrador-coat-color-calculator.html" data-lfg-cta="sticky_mobile">Open →</a>');
  body.appendChild(sticky);

  var start = Date.now(), timeSent = false;
  function sendTime() {
    if (timeSent) return;
    timeSent = true;
    track("time_on_page", { seconds: Math.round((Date.now() - start) / 1000) });
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) sendTime(); });
  window.addEventListener("pagehide", sendTime);

  function perf() {
    try {
      var nav = performance.getEntriesByType("navigation")[0] || {};
      var p = { load_ms: Math.round(nav.loadEventEnd || 0), dom_ms: Math.round(nav.domContentLoadedEventEnd || 0), transfer_kb: Math.round(((nav.transferSize || 0) / 1024) * 10) / 10 };
      setTimeout(function () {
        var n2 = performance.getEntriesByType("navigation")[0] || {};
        p.load_ms = Math.round(n2.loadEventEnd || 0);
        p.dom_ms = Math.round(n2.domContentLoadedEventEnd || p.dom_ms || 0);
        p.transfer_kb = Math.round(((n2.transferSize || (p.transfer_kb * 1024) || 0) / 1024) * 10) / 10;
        track("page_performance", p);
      }, 2500);
    } catch (e) {}
  }
  window.addEventListener("load", perf, { once: true });
})();
