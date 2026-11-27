/* Mediofia site behaviour. Plain JavaScript, no libraries. Loaded with `defer` on every page.
   Every feature checks that its markup exists, so the same file works on all pages. */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var reduced = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = w.matchMedia("(pointer: fine)").matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var raf = w.requestAnimationFrame.bind(w);
  var hasIO = "IntersectionObserver" in w;
  var onScrollFns = [];
  var ticking = false;
  w.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    raf(function () { ticking = false; for (var i = 0; i < onScrollFns.length; i++) onScrollFns[i](); });
  }, { passive: true });

  /* ---------- Header: shadow on scroll, Services menu, mobile menu ---------- */
  var header = $("[data-header]");
  if (header) {
    var setScrolled = function () { header.classList.toggle("is-scrolled", w.scrollY > 12); };
    setScrolled(); onScrollFns.push(setScrolled);

    var dd = $("[data-dd]", header), ddBtn = dd && $("button", dd);
    var setDd = function (open) { if (!dd) return; dd.classList.toggle("is-open", open); ddBtn.setAttribute("aria-expanded", open); };
    if (dd) {
      dd.addEventListener("mouseenter", function () { setDd(true); });
      dd.addEventListener("mouseleave", function () { setDd(false); });
      ddBtn.addEventListener("click", function () { setDd(!dd.classList.contains("is-open")); });
      d.addEventListener("pointerdown", function (e) { if (!dd.contains(e.target)) setDd(false); });
    }

    var menuBtn = $("[data-menu-btn]", header), menu = $("#mobile-menu");
    var setMenu = function (open) {
      if (!menu) return;
      menu.hidden = !open; menu.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", open);
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      header.classList.toggle("menu-open", open);
      root.classList.toggle("no-scroll", open);
    };
    if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(menu.hidden); });
    if (menu) $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") { setDd(false); setMenu(false); } });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$("[data-reveal]");
  if (!hasIO || reduced) reveals.forEach(function (el) { el.classList.add("is-in"); });
  else {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); rio.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { rio.observe(el); });
  }

  /* ---------- Pause animations that are off screen (saves battery and CPU) ---------- */
  if (hasIO) {
    var aio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle("is-off", !e.isIntersecting); });
    });
    $$("[data-anim], .marquee, .cta-band, .hero, .v2-final").forEach(function (el) { aio.observe(el); });
  }

  /* ---------- Counters ---------- */
  var fmtNum = function (v, dec) { return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
  var counters = $$("[data-count]");
  if (hasIO && !reduced && counters.length) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, from = +el.dataset.from || 0, dec = +el.dataset.dec || 0;
        var pre = el.dataset.pre || "", suf = el.dataset.suf || "", start = performance.now(), dur = 1400;
        var tick = function (t) {
          var p = Math.min(1, (t - start) / dur), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = pre + fmtNum(from + (to - from) * eased, dec) + suf;
          if (p < 1) raf(tick);
        };
        el.textContent = pre + fmtNum(from, dec) + suf;
        raf(tick);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Report toggle ---------- */
  $$("[data-report]").forEach(function (box) {
    var title = $(".report__title", box);
    $$("[data-mode]", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.dataset.mode;
        box.classList.toggle("report--ours", mode === "ours");
        box.classList.toggle("report--typical", mode === "typical");
        $$("[data-mode]", box).forEach(function (b) { b.setAttribute("aria-selected", b === btn); });
        $$("[data-list]", box).forEach(function (el) { el.hidden = el.dataset.list !== mode; });
        title.textContent = title.dataset[mode];
      });
    });
  });

  /* ---------- Situations ---------- */
  $$("[data-situations]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), panels = $$("[role=tabpanel]", box);
    var pick = function (i) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i); });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(i); });
      if (finePointer) t.addEventListener("mouseenter", function () { pick(i); });
    });
  });

  /* ---------- 3D Climb tilt (desktop pointer only) ---------- */
  var tilts = $$("[data-tilt]");
  if (tilts.length && finePointer && !reduced) {
    var tx = 0, ty = 0, cx = 0, cy = 0, looping = false;
    var loop = function () {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      tilts.forEach(function (el) {
        if (el.classList.contains("is-off")) return;
        el.style.setProperty("--rx", (-cy * 6).toFixed(2) + "deg");
        el.style.setProperty("--rz", (cx * 10).toFixed(2) + "deg");
      });
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) raf(loop); else looping = false;
    };
    w.addEventListener("pointermove", function (e) {
      tx = (e.clientX / w.innerWidth - 0.5) * 2; ty = (e.clientY / w.innerHeight - 0.5) * 2;
      if (!looping) { looping = true; raf(loop); }
    }, { passive: true });
  }

  /* ---------- Live search demo ---------- */
  $$("[data-demo]").forEach(function (demo) {
    if (reduced) return;
    var items; try { items = JSON.parse(demo.dataset.demo); } catch (e) { return; }
    var q = $("[data-demo-q]", demo), biz = $("[data-demo-biz]", demo), line = $("[data-demo-line]", demo), from = $("[data-demo-from]", demo);
    var caret = $(".demo__caret", demo), result = $(".demo__result", demo), btn = $(".demo__btn", demo), toast = $(".demo__toast", demo);
    var i = 0;
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var whenVisible = function () {
      return new Promise(function (r) {
        var check = function () { if (!demo.classList.contains("is-off") && !d.hidden) r(); else setTimeout(check, 400); };
        check();
      });
    };
    var run = async function () {
      await wait(1600);
      for (;;) {
        await whenVisible();
        var it = items[i];
        result.classList.remove("is-on"); btn.classList.remove("is-pressed"); toast.classList.remove("is-on");
        caret.classList.add("is-on"); q.textContent = "";
        for (var k = 1; k <= it.q.length; k++) { q.textContent = it.q.slice(0, k); await wait(55 + Math.random() * 45); }
        await wait(450);
        caret.classList.remove("is-on");
        biz.textContent = it.biz; line.textContent = it.line; from.textContent = it.q;
        result.classList.add("is-on"); btn.classList.add("is-pressed");
        await wait(1500);
        toast.classList.add("is-on");
        await wait(2600);
        i = (i + 1) % items.length;
      }
    };
    run();
  });

  /* ---------- Missed-lead calculator ---------- */
  $$("[data-calc]").forEach(function (box) {
    var inputs = {}; $$("input[type=range]", box).forEach(function (el) { inputs[el.name] = el; });
    var money = function (v) { return "$" + Math.round(v).toLocaleString("en-US"); };
    var shows = { value: money, missed: function (v) { return v + " a week"; }, close: function (v) { return v + " of 10"; } };
    var update = function () {
      Object.keys(inputs).forEach(function (k) {
        var el = inputs[k], v = +el.value;
        el.style.setProperty("--fill", ((v - el.min) / (el.max - el.min)) * 100 + "%");
        $("[data-calc-show=" + k + "]", box).textContent = shows[k](v);
      });
      var monthly = +inputs.value.value * +inputs.missed.value * (+inputs.close.value / 10) * 4.33;
      $("[data-calc-out=monthly]", box).textContent = money(monthly);
      $("[data-calc-out=yearly]", box).textContent = money(monthly * 12);
    };
    Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener("input", update); });
  });

  /* ---------- Growth System scroll story ---------- */
  $$("[data-scrolly]").forEach(function (box) {
    if (!hasIO) return;
    var steps = $$(".scrolly__step", box), layers = $$(".layer", box), n = $("[data-scrolly-n]", box);
    var setActive = function (a) {
      steps.forEach(function (s, i) { s.classList.toggle("is-active", i === a); });
      layers.forEach(function (l) {
        var si = +l.dataset.si;
        l.classList.toggle("is-active", si === a);
        l.classList.toggle("is-lit", si < a || l.classList.contains("layer--measured"));
      });
      n.textContent = "0" + (a + 1);
    };
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setActive(+e.target.dataset.i); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(function (s) { sio.observe(s); });
  });

  /* ---------- Carousel arrows ---------- */
  $$("[data-carousel]").forEach(function (box) {
    var track = $(".carousel__track", box);
    $$("[data-dir]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        track.scrollBy({ left: +b.dataset.dir * Math.min(track.clientWidth * 0.8, 420), behavior: reduced ? "auto" : "smooth" });
      });
    });
  });

  /* ---------- Process line fill ---------- */
  var processEl = $(".process");
  if (processEl && !reduced) {
    var updProcess = function () {
      var r = processEl.getBoundingClientRect();
      if (r.bottom < -200 || r.top > w.innerHeight + 200) return;
      var p = Math.min(1, Math.max(0, (w.innerHeight * 0.75 - r.top) / r.height));
      processEl.style.setProperty("--progress", p.toFixed(3));
    };
    updProcess(); onScrollFns.push(updProcess);
  }

  /* ---------- Reading progress bar ---------- */
  var bar = $("[data-progress]");
  if (bar) {
    var updBar = function () { bar.style.transform = "scaleX(" + root.scrollTop / Math.max(1, root.scrollHeight - root.clientHeight) + ")"; };
    updBar(); onScrollFns.push(updBar);
  }

  /* ---------- Mobile CTA bar: hidden where the same button is already on screen ---------- */
  var mcta = $("[data-mobile-cta]");
  if (mcta && hasIO) {
    var blockers = new Set(), mlink = $("a", mcta);
    var updM = function () {
      var show = w.scrollY > 500 && blockers.size === 0;
      mcta.classList.toggle("is-shown", show); mcta.setAttribute("aria-hidden", !show); mlink.tabIndex = show ? 0 : -1;
    };
    var mio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) blockers.add(e.target); else blockers.delete(e.target); });
      updM();
    }, { threshold: 0.15 });
    $$(".hero, .pg-hero, .cta-band, .v2-final, .site-footer, .calc-section, .sc-form, .sc-last").forEach(function (t) { mio.observe(t); });
    onScrollFns.push(updM);
  }

  /* ---------- Magnetic primary buttons (desktop) ---------- */
  if (finePointer && !reduced) {
    $$(".btn--primary.btn--md").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.translate = ((e.clientX - r.left) / r.width - 0.5) * 8 + "px " + ((e.clientY - r.top) / r.height - 0.5) * 8 + "px";
      });
      el.addEventListener("pointerleave", function () { el.style.translate = "0 0"; });
    });
  }

  /* ---------- Cookie consent (Consent Mode v2 default is set in the page head) ---------- */
  var banner = $("[data-consent-banner]");
  if (banner) {
    var saved = null; try { saved = localStorage.getItem("mf-consent"); } catch (e) {}
    if (!saved) banner.hidden = false;
    $$("[data-consent]", banner).forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.dataset.consent;
        try { localStorage.setItem("mf-consent", v); } catch (e) {}
        w.dataLayer = w.dataLayer || [];
        if (typeof w.gtag === "function") w.gtag("consent", "update", { ad_storage: v, analytics_storage: v, ad_user_data: v, ad_personalization: v });
        w.dataLayer.push({ event: "consent_update", consent: v });
        banner.hidden = true;
      });
    });
  }

  /* ---------- Scorecard: fill the website field when it arrives from a start form (?website=) ---------- */
  var preSite = $("[data-lead-form=roi_scorecard] input[name=website]");
  if (preSite && !preSite.value && w.URLSearchParams) {
    var siteParam = new URLSearchParams(w.location.search).get("website");
    if (siteParam) preSite.value = siteParam.trim().slice(0, 200);
  }

  /* ---------- Lead forms (ROI Scorecard, Contact): check fields, send to our leads Worker, open the thank-you page ---------- */
  var thanksPage = { roi_scorecard: "/m/roi-scorecard/thank-you/", contact: "/m/contact/thanks/" };
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, siteRe = /^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i;
  $$("[data-lead-form]").forEach(function (form) {
    if (!w.fetch) return;
    var formName = form.getAttribute("data-lead-form");
    var status = $("[data-form-status]", form), btn = $("button[type=submit]", form), btnLabel = $("[data-submit-label]", form);
    var label0 = btnLabel.textContent;
    var fields = function () { return $$("input, select, textarea", form).filter(function (el) { return el.type !== "hidden" && el.name !== "botcheck" && el.name !== "cf-turnstile-response"; }); };
    var check = function (el) {
      var box = el.closest("[data-field]"); if (!box) return true;
      var v = el.type === "checkbox" ? el.checked : el.value.trim();
      var ok = !el.required || !!v;
      if (ok && v && el.type === "email") ok = emailRe.test(v);
      if (ok && v && el.name === "website") ok = siteRe.test(v);
      box.classList.toggle("is-invalid", !ok); el.setAttribute("aria-invalid", !ok);
      return ok;
    };
    fields().forEach(function (el) {
      el.addEventListener("blur", function () { if (el.value || el.closest(".is-invalid")) check(el); });
      el.addEventListener("change", function () { if (el.closest(".is-invalid")) check(el); });
    });
    var started = false;
    form.addEventListener("focusin", function () {
      if (started) return; started = true;
      w.dataLayer = w.dataLayer || []; w.dataLayer.push({ event: "form_start", form_name: formName });
    });
    var fail = function () {
      status.textContent = form.dataset.error; status.className = "sc-form__status is-error";
      btn.disabled = false; btnLabel.textContent = label0;
      if (w.turnstile) { try { w.turnstile.reset(); } catch (e) {} }
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = fields().filter(function (el) { return !check(el); });
      if (bad.length) { bad[0].focus(); return; }
      if (form.elements.botcheck && form.elements.botcheck.checked) return;
      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== "botcheck") data[k] = v; });
      data.page = w.location.pathname;
      btn.disabled = true; btnLabel.textContent = form.dataset.sending; status.textContent = ""; status.className = "sc-form__status";
      fetch(form.action, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.success) throw new Error("not sent");
          w.dataLayer = w.dataLayer || [];
          w.dataLayer.push({ event: "generate_lead", form_name: formName, business_type: data.business_type || "", country: data.country || "", monthly_ad_spend: data.monthly_ad_spend || "" });
          status.textContent = form.dataset.success; status.classList.add("is-ok");
          setTimeout(function () { w.location.href = thanksPage[formName] || "/"; }, 600);
        })
        .catch(fail);
    });
  });

  /* ---------- Results filter tabs ---------- */
  var filt = $("[data-filters]");
  if (filt) {
    var cards = $$("[data-filter-list] [data-group]");
    $$("[data-filter]", filt).forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-filter");
        $$("[data-filter]", filt).forEach(function (x) { var on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
        cards.forEach(function (c) { c.hidden = f !== "all" && c.getAttribute("data-group") !== f; if (!c.hidden) c.classList.add("is-in"); });
      });
    });
  }

  /* ---------- CTA click tracking for GTM (any element with data-track) ---------- */
  d.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-track]");
    if (!el) return;
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: "cta_click", cta_name: el.getAttribute("data-track"), cta_url: el.getAttribute("href") || "" });
  });

  /* ---------- Optional copy of the old site's right-click / F12 / Ctrl+U block (lib/site.js blockDevTools) ---------- */
  if (d.body.dataset.devtools === "1") {
    d.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    d.addEventListener("keydown", function (e) {
      var k = (e.key || "").toLowerCase();
      if (e.key === "F12" || (e.ctrlKey && k === "u") || (e.ctrlKey && e.shiftKey && ["i", "j", "c"].indexOf(k) > -1)) e.preventDefault();
    });
  }
})();
