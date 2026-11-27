/* Home v2 behaviour. Plain JavaScript, no libraries. Loaded only on /home-v2/.
   site.js already handles: reveal, counters, calculator, CTA click tracking, pausing off-screen animations (.is-off). */
(function () {
  "use strict";
  var d = document, w = window;
  var reduced = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = w.matchMedia("(pointer: fine)").matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var raf = w.requestAnimationFrame.bind(w);
  var hero = $("[data-v2-hero]");
  if (!hero) return;
  var heroOn = function () { return !hero.classList.contains("is-off") && !d.hidden; };

  /* ---------- Start form: empty field goes straight to the Scorecard page ---------- */
  var start = $("[data-v2-start]");
  if (start) start.addEventListener("submit", function (e) {
    var inp = start.elements.website, v = (inp.value || "").trim();
    if (!v) { e.preventDefault(); w.location.href = start.getAttribute("action"); return; }
    inp.value = v.slice(0, 200);
  });

  /* ---------- Pointer: spotlight, 3D tilt of the Climb, parallax of the glass cards ---------- */
  var scene = $("[data-v2-scene]");
  if (scene && fine && !reduced) {
    var tx = 0, ty = 0, cx = 0, cy = 0, sp = 0, looping = false;
    var loop = function () {
      cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
      scene.style.setProperty("--tx", (cx * 12 + sp * 16).toFixed(2) + "deg");
      scene.style.setProperty("--ty", (-cy * 8).toFixed(2) + "deg");
      scene.style.setProperty("--px", cx.toFixed(3));
      scene.style.setProperty("--py", cy.toFixed(3));
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) raf(loop); else looping = false;
    };
    var kick = function () { if (!looping) { looping = true; raf(loop); } };
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      hero.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      kick();
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
    // Scroll turns the Climb a little as the hero leaves the screen
    w.addEventListener("scroll", function () {
      var p = Math.min(1, Math.max(0, w.scrollY / Math.max(1, hero.offsetHeight)));
      if (Math.abs(p - sp) > 0.004) { sp = p; kick(); }
    }, { passive: true });
  }

  /* ---------- Live search demo: a search is typed, your business shows up, a booking lands ---------- */
  var demo = $("[data-v2-demo]");
  if (demo && !reduced) {
    var items; try { items = JSON.parse(demo.getAttribute("data-v2-demo")); } catch (e) { items = null; }
    if (items && items.length) {
      var q = $("[data-v2-q]", demo), biz = $("[data-v2-biz]", demo), line = $("[data-v2-line]", demo);
      var caret = $(".v2-caret", demo), hit = $(".v2-search__hit", demo);
      var toast = $("[data-v2-toast]"), from = $("[data-v2-from]");
      var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
      var visible = function () { return new Promise(function (r) { (function c() { if (heroOn()) r(); else setTimeout(c, 400); })(); }); };
      (async function () {
        var i = 0;
        await wait(2400);
        for (;;) {
          await visible();
          var it = items[i];
          hit.classList.remove("is-on"); toast.classList.remove("is-on");
          caret.classList.add("is-on"); q.textContent = "";
          for (var k = 1; k <= it.q.length; k++) { q.textContent = it.q.slice(0, k); await wait(50 + Math.random() * 45); }
          await wait(420);
          caret.classList.remove("is-on");
          biz.textContent = it.biz; line.textContent = it.line; from.textContent = it.q;
          hit.classList.add("is-on");
          await wait(1500);
          toast.classList.add("is-on");
          await wait(2800);
          i = (i + 1) % items.length;
        }
      })();
    }
  }

  /* ---------- Rising pixels in the hero (brand squares, blue and mint) ---------- */
  var cv = $("[data-v2-fx]");
  if (cv && cv.getContext && !reduced) {
    var ctx = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, w.devicePixelRatio || 1), dots = [];
    var colours = ["24,138,246", "124,220,186", "24,138,246"];
    var make = function (y) {
      return { x: Math.random() * W, y: y == null ? Math.random() * H : H + 10, s: 2 + Math.random() * 4,
        v: 0.12 + Math.random() * 0.4, a: 0.12 + Math.random() * 0.4, c: colours[(Math.random() * 3) | 0], ph: Math.random() * 6.28 };
    };
    var size = function () {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = W < 640 ? 22 : 46; dots = []; for (var i = 0; i < n; i++) dots.push(make());
    };
    size();
    var rt; w.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(size, 200); }, { passive: true });
    var t = 0;
    var draw = function () {
      raf(draw);
      if (!heroOn()) return;
      t += 0.01; ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i];
        p.y -= p.v; p.x += Math.sin(t + p.ph) * 0.15;
        if (p.y < -10) dots[i] = p = make(1);
        var fade = Math.min(1, p.y / (H * 0.35));
        ctx.fillStyle = "rgba(" + p.c + "," + (p.a * fade).toFixed(3) + ")";
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
    };
    raf(draw);
  }

  /* ---------- 3D tilt and light on cards (desktop pointer only) ---------- */
  if (fine && !reduced) {
    $$("[data-v2-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add("is-tilting");
        el.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - y) * 6).toFixed(2) + "deg");
        el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Pick your business: swaps every [data-nk] text on the page (ads, maps, funnel screens) ---------- */
  var nicheBox = $("[data-v2-niches]");
  if (nicheBox) {
    var nicheData; try { nicheData = JSON.parse(nicheBox.getAttribute("data-v2-niches")); } catch (e) { nicheData = []; }
    var pickNiche = function (key) {
      var n = nicheData.filter(function (x) { return x.key === key; })[0]; if (!n) return;
      $$("[data-v2-niche]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v2-niche") === key); });
      $$("[data-nk]").forEach(function (el) {
        var path = el.getAttribute("data-nk").split("."), v = n[path[0]];
        if (path.length > 1 && v) v = v[+path[1]];
        if (v == null || el.textContent === v) return;
        el.textContent = v;
        if (!reduced) { el.classList.remove("v2-swap"); void el.offsetWidth; el.classList.add("v2-swap"); }
      });
      w.dataLayer = w.dataLayer || []; w.dataLayer.push({ event: "home_niche_pick", niche: key });
    };
    $$("[data-v2-niche]").forEach(function (b) { b.addEventListener("click", function () { pickNiche(b.getAttribute("data-v2-niche")); }); });
  }

  /* ---------- Search / Maps / PMax tabs (arrow keys move between tabs) ---------- */
  $$("[data-v2-tabs]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), pans = $$("[role=tabpanel]", box), whys = $$("[data-why]", box);
    var pick = function (i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
      pans.forEach(function (p, k) { p.hidden = k !== i; });
      var key = tabs[i].id.replace("v2-tab-", "");
      whys.forEach(function (x) { x.hidden = x.getAttribute("data-why") !== key; });
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener("click", function () { pick(i); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); pick((i + 1) % tabs.length, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); pick((i + tabs.length - 1) % tabs.length, true); }
      });
    });
  });

  /* ---------- Funnel journey: auto tour while on screen, tap a step, typical vs Mediofia ---------- */
  var fun = $("[data-v2-funnel]");
  if (fun) {
    var steps = $$(".v2-fstep", fun), panels = $$("[data-panel]", fun), caps = $$("[data-cap]", fun);
    var playBtn = $("[data-v2-play]", fun), playLbl = $("[data-v2-play-label]", fun);
    var cur = 0, timer = null, wantPlay = !reduced, onScreen = false, STEP = 5500;
    var show = function (i, scrollChip) {
      cur = (i + steps.length) % steps.length;
      steps.forEach(function (s, k) { s.setAttribute("aria-selected", k === cur); s.tabIndex = k === cur ? 0 : -1; });
      panels.forEach(function (p, k) { p.classList.toggle("is-active", k === cur); });
      caps.forEach(function (c, k) { c.classList.toggle("is-active", k === cur); });
      var list = steps[cur].closest("ol");
      if (scrollChip && list && list.scrollWidth > list.clientWidth) {
        var li = steps[cur].parentNode;
        list.scrollTo({ left: li.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft - 20, behavior: reduced ? "auto" : "smooth" });
      }
      var bar = $(".v2-fstep__bar", steps[cur]);
      if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; }
    };
    var setPlaying = function (on) {
      fun.classList.toggle("is-playing", on);
      clearInterval(timer); timer = null;
      if (on) timer = setInterval(function () { if (!d.hidden) show(cur + 1, true); }, STEP);
      playLbl.textContent = on ? "Pause" : "Play tour";
      playBtn.setAttribute("aria-label", on ? "Pause the tour" : "Play the tour");
    };
    var sync = function () { setPlaying(wantPlay && onScreen); };
    var go = function (i) { wantPlay = false; show(i, true); sync(); };
    steps.forEach(function (s, i) {
      s.tabIndex = i === 0 ? 0 : -1;
      s.addEventListener("click", function () { go(i); });
      s.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(cur + 1); steps[cur].focus(); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(cur + steps.length - 1); steps[cur].focus(); }
      });
    });
    $$("[data-v2-dir]", fun).forEach(function (b) {
      b.addEventListener("click", function () { go(cur + steps.length + Number(b.getAttribute("data-v2-dir"))); });
    });
    playBtn.addEventListener("click", function () { wantPlay = !fun.classList.contains("is-playing"); sync(); });
    $$("[data-v2-mode]", fun).forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-v2-mode");
        fun.classList.toggle("is-typical", m === "typical");
        $$("[data-v2-mode]", fun).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        w.dataLayer = w.dataLayer || []; w.dataLayer.push({ event: "home_funnel_mode", mode: m });
      });
    });
    if ("IntersectionObserver" in w) {
      new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe($(".v2-funnel__body", fun));
    }
    sync();
  }

  /* ---------- Mobile bottom bar: after the hero, hidden near the final CTA and the footer ---------- */
  var bar = $("[data-v2-mbar]");
  if (bar && "IntersectionObserver" in w) {
    var link = $("a", bar), seen = new Set();
    var upd = function () {
      var on = seen.size === 0 && w.scrollY > 200;
      bar.classList.toggle("is-on", on); bar.setAttribute("aria-hidden", !on); link.tabIndex = on ? 0 : -1;
    };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      upd();
    }, { threshold: 0.05 });
    [hero, $("[data-v2-final]"), $(".site-footer"), $(".v2-calc__box")].forEach(function (el) { if (el) io.observe(el); });
  }
})();
