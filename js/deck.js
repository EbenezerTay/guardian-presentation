/* Guardian · Group 02 — presentation engine (no dependencies, works offline) */
(function () {
  'use strict';

  var root = document.documentElement;
  var PRINT = root.classList.contains('print');
  var stage = document.getElementById('stage');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var total = slides.length;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Split headings into word masks ---------- */
  // (skipped for print so the PDF keeps a clean, searchable text layer)
  if (!PRINT) document.querySelectorAll('.split').forEach(function (el) {
    var base = parseInt(el.getAttribute('data-wbase') || '0', 10);
    var wi = 0;
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.textContent = '';
    nodes.forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span'); w.className = 'w';
          var i = document.createElement('span'); i.textContent = part;
          w.style.setProperty('--wi', base + wi++);
          w.appendChild(i); el.appendChild(w);
        });
      } else {
        el.appendChild(n); // keep inline elements (e.g. decorative svg)
      }
    });
  });

  /* ---------- Number formatting / counters ---------- */
  function fmt(v, dec) {
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  var counters = Array.prototype.slice.call(document.querySelectorAll('.count'));
  counters.forEach(function (c) {
    c._to = parseFloat(c.getAttribute('data-to'));
    c._dec = parseInt(c.getAttribute('data-dec') || '0', 10);
    c.textContent = fmt(c._to, c._dec); // final value is the default (print / no-JS safe)
  });
  function runCounters(slide) {
    var list = slide.querySelectorAll('.count');
    if (reduce.matches) return;
    list.forEach(function (c) {
      cancelAnimationFrame(c._raf);
      clearTimeout(c._t);
      var to = c._to, dec = c._dec;
      var from = to >= 1000 ? Math.round(to * 0.6) : 0;
      if (to === 1) from = 0;
      c.textContent = fmt(from, dec);
      c._t = setTimeout(function () {
        var t0 = performance.now(), dur = 1700;
        (function tick(now) {
          var p = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(2, -10 * p); // easeOutExpo
          if (p >= 1) e = 1;
          c.textContent = fmt(from + (to - from) * e, dec);
          if (p < 1) c._raf = requestAnimationFrame(tick);
        })(t0);
      }, 650);
    });
  }

  if (PRINT) {
    // Static document: every slide visible in its final state.
    document.querySelectorAll('.ui').forEach(function (u) { u.remove(); });
    return;
  }

  /* ---------- Responsive 16:9 scaling ---------- */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var s = Math.min(w / 1920, h / 1080);
    // fill the whole screen: stretch the stage to the screen's shape,
    // and pad the 1920x1080 content area to stay centred inside it
    var W = Math.max(1920, w / s), H = Math.max(1080, h / s);
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    stage.style.setProperty('--ex', ((W - 1920) / 2) + 'px');
    stage.style.setProperty('--ey', ((H - 1080) / 2) + 'px');
    stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
    stage.style.transformOrigin = '50% 50%';
  }
  // left/top 50% + translate(-50%,-50%) centers the stage; origin center keeps it centered when scaled
  fit();
  window.addEventListener('resize', fit);

  /* ---------- Navigation ---------- */
  var cur = -1;
  var bar = document.getElementById('bar');
  var count = document.getElementById('count');
  var leaveTimer;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function go(n, opts) {
    n = Math.max(0, Math.min(total - 1, n));
    if (n === cur) return;
    var prev = cur;
    var dir = n > prev ? 'fwd' : 'back';
    stage.setAttribute('data-dir', dir);

    var next = slides[n];
    // shared-element rail: slide the indicator from the previous stage position
    var ind = next.querySelector('.rail .ind');
    if (ind) {
      var from = 0;
      var pk = prev >= 0 ? slides[prev].getAttribute('data-stage') : null;
      var nk = next.getAttribute('data-stage');
      if (pk !== null && nk !== null) from = (parseInt(pk, 10) - parseInt(nk, 10)) * 160;
      ind.style.transition = 'none';
      ind.style.setProperty('--from', from + 'px');
      ind.style.transform = 'translateX(' + from + 'px)';
      void ind.offsetWidth;
      ind.style.transition = '';
      ind.style.transform = '';
    }

    slides.forEach(function (s) { s.classList.remove('is-leaving'); });
    if (prev >= 0) {
      var p = slides[prev];
      p.classList.remove('is-active');
      p.classList.add('is-leaving');
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function () { p.classList.remove('is-leaving'); }, 1000);
    }
    // force style flush so re-entering slides replay their animations
    void next.offsetWidth;
    next.classList.add('is-active');
    cur = n;

    runCounters(next);
    resetJourney(next);

    bar.style.width = ((n + 1) / total * 100) + '%';
    count.innerHTML = pad(n + 1) + ' <em>/ ' + pad(total) + '</em>';
    document.title = slides[n].getAttribute('data-title') + ' · Guardian · Group 02';
    if (!opts || !opts.noHash) history.replaceState(null, '', '#' + (n + 1));
  }

  function nextSlide() { go(cur + 1); }
  function prevSlide() { go(cur - 1); }

  document.getElementById('next').addEventListener('click', nextSlide);
  document.getElementById('prev').addEventListener('click', prevSlide);
  document.getElementById('fs').addEventListener('click', toggleFs);

  function toggleFs() {
    if (!document.fullscreenElement) {
      (document.documentElement.requestFullscreen || function () {}).call(document.documentElement);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case 'Enter':
        e.preventDefault(); nextSlide(); break;
      case ' ': case 'Spacebar':
        e.preventDefault(); e.shiftKey ? prevSlide() : nextSlide(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        e.preventDefault(); prevSlide(); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(total - 1); break;
      case 'f': case 'F': toggleFs(); break;
    }
    pokeUi();
  });

  /* Touch / swipe */
  var tx = null, ty = null;
  document.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? nextSlide() : prevSlide(); }
    tx = ty = null;
    pokeUi();
  }, { passive: true });

  /* Wheel (debounced) */
  var wheelLock = 0;
  window.addEventListener('wheel', function (e) {
    var now = Date.now();
    if (now < wheelLock || Math.abs(e.deltaY) < 30) return;
    wheelLock = now + 900;
    e.deltaY > 0 ? nextSlide() : prevSlide();
  }, { passive: true });

  /* Auto-hide controls */
  var uiTimer;
  function pokeUi() {
    document.body.classList.add('show-ui');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(function () { document.body.classList.remove('show-ui'); }, 2600);
  }
  document.addEventListener('mousemove', pokeUi);

  /* ---------- Interactive journey map (slide 11) ---------- */
  var jmap = document.getElementById('jmap');
  function focusCol(c) {
    var same = jmap.getAttribute('data-focus') === String(c);
    jmap.querySelectorAll('.f').forEach(function (el) { el.classList.remove('f'); });
    if (same || c === null) { jmap.classList.remove('focusing'); jmap.removeAttribute('data-focus'); return; }
    jmap.setAttribute('data-focus', c);
    jmap.classList.add('focusing');
    jmap.querySelectorAll('[data-c="' + c + '"], .jstage[data-col="' + c + '"]').forEach(function (el) { el.classList.add('f'); });
  }
  function resetJourney(slide) { if (slide.contains(jmap)) focusCol(null); }
  jmap.addEventListener('click', function (e) {
    var t = e.target.closest('[data-col], [data-c]');
    if (!t) { focusCol(null); return; }
    focusCol(t.getAttribute('data-col') || t.getAttribute('data-c'));
  });

  /* ---------- Start ---------- */
  var start = parseInt((location.hash || '').replace('#', ''), 10);
  document.fonts && document.fonts.ready ? document.fonts.ready.then(begin) : begin();
  function begin() { go(isNaN(start) ? 0 : start - 1, { noHash: true }); pokeUi(); }
  window.addEventListener('hashchange', function () {
    var h = parseInt(location.hash.replace('#', ''), 10);
    if (!isNaN(h)) go(h - 1, { noHash: true });
  });
})();
