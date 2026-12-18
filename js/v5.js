/* MALZ-MUSIFY V5.0 — liquid glass nav, EQ/visualizer, queue, history, lazy reveal.
   Additive layer over v4 Player/App. Bubble gesture adapted from MALZ-FLIX liquid-glass-nav. */
(function () {
  'use strict';
  function gid(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML; }
  function store(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = reduced || (navigator.deviceMemory && navigator.deviceMemory <= 3) || ((navigator.hardwareConcurrency || 4) <= 2);

  /* ============ 1. LIQUID GLASS BUBBLE NAV ============ */
  function initNav() {
    var nav = gid('v5-nav');
    if (!nav || nav.dataset.v5Init) return;
    var items = Array.prototype.slice.call(nav.querySelectorAll('.v5-item'));
    if (items.length < 2) return;
    nav.dataset.v5Init = '1';

    if (!lite && !gid('lg-svg-defs')) {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; svg.id = 'lg-svg-defs';
      svg.innerHTML = '<filter id="lg-refract" x="-25%" y="-25%" width="150%" height="150%">' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="4" result="mp"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="mp" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter>';
      document.body.appendChild(svg);
    }
    var bubble = document.createElement('div');
    bubble.className = 'lg-bubble' + (lite ? ' lg-lite' : '');
    bubble.setAttribute('aria-hidden', 'true');
    bubble.innerHTML = '<span class="lg-spec"></span><span class="lg-rim"></span>';
    nav.insertBefore(bubble, nav.firstChild);

    var vertical = false, centers = [], navLen = 0, bubSize = 52;
    function measure() {
      var nr = nav.getBoundingClientRect();
      vertical = nr.height > nr.width * 1.4;
      navLen = vertical ? nr.height : nr.width;
      centers = items.map(function (it) {
        var r = it.getBoundingClientRect();
        if (!r.width && !r.height) return -9999; // hidden (desktop-only extras on mobile)
        return vertical ? (r.top - nr.top + r.height / 2) : (r.left - nr.left + r.width / 2);
      });
      var s0 = items[0].getBoundingClientRect();
      bubSize = Math.max(40, Math.min(72, (vertical ? s0.height : s0.width) * 0.94));
      if (vertical) { bubble.style.height = bubSize + 'px'; bubble.style.width = ''; }
      else { bubble.style.width = bubSize + 'px'; bubble.style.height = ''; }
    }
    function activeIndex() {
      for (var i = 0; i < items.length; i++) if (items[i].classList.contains('active')) return i;
      return 0;
    }
    measure();
    var x = centers[activeIndex()] || 0, v = 0, target = x;
    var dragging = false, rafId = null, lastTs = 0, suppressClickUntil = 0;

    function render() {
      var stretch = Math.min(0.38, Math.abs(v) / 900), squash = 1 - stretch * 0.30;
      if (vertical) {
        bubble.style.transform = 'translate3d(0,' + (x - bubSize / 2).toFixed(2) + 'px,0) scale(' + squash.toFixed(3) + ',' + (1 + stretch).toFixed(3) + ')';
      } else {
        bubble.style.transform = 'translate3d(' + (x - bubSize / 2).toFixed(2) + 'px,0,0) scale(' + (1 + stretch).toFixed(3) + ',' + squash.toFixed(3) + ')';
      }
      var frac = navLen > 0 ? Math.max(0, Math.min(1, x / navLen)) : 0.5;
      bubble.style.setProperty('--sx', frac.toFixed(3));
      if (!lite && !reduced) {
        for (var i = 0; i < items.length; i++) {
          var d = Math.abs(centers[i] - x), s = 1 + 0.22 * Math.max(0, 1 - d / 90);
          items[i].style.transform = s > 1.01 ? 'scale(' + s.toFixed(3) + ')' : '';
        }
      }
    }
    function frame(ts) {
      rafId = null;
      var dt = lastTs ? Math.min(0.032, (ts - lastTs) / 1000) : 0.016; lastTs = ts;
      var k = dragging ? 190 : 150, c = dragging ? 23 : 15;
      v += ((target - x) * k - v * c) * dt; x += v * dt;
      var minX = bubSize / 2, maxX = navLen - bubSize / 2;
      if (x < minX) { x = minX; v = Math.abs(v) * 0.4; }
      if (x > maxX) { x = maxX; v = -Math.abs(v) * 0.4; }
      render();
      if (dragging || Math.abs(target - x) > 0.4 || Math.abs(v) > 6) { rafId = requestAnimationFrame(frame); }
      else {
        x = target; v = 0; render();
        var ai = activeIndex();
        items.forEach(function (it, i) { it.style.transform = i === ai && !reduced ? 'scale(1.12)' : ''; });
      }
    }
    function ensureLoop() { if (rafId == null) { lastTs = 0; rafId = requestAnimationFrame(frame); } }

    var drag = null;
    items.forEach(function (it, i) {
      it.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button > 0) return;
        measure();
        try { it.setPointerCapture(e.pointerId); } catch (err) {}
        var start = vertical ? e.clientY : e.clientX;
        drag = { id: e.pointerId, start: start, last: start, lastT: performance.now(), moved: false, vel: 0 };
        target = centers[i]; ensureLoop();
      });
      it.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var pos = vertical ? e.clientY : e.clientX;
        if (Math.abs(pos - drag.start) > 6) drag.moved = true;
        if (!drag.moved) return;
        e.preventDefault();
        dragging = true;
        var now = performance.now(), dt = (now - drag.lastT) / 1000;
        if (dt > 0.001) drag.vel = (pos - drag.last) / dt;
        drag.last = pos; drag.lastT = now;
        var nr = nav.getBoundingClientRect();
        var rel = vertical ? (e.clientY - nr.top) : (e.clientX - nr.left);
        target = Math.max(bubSize / 2, Math.min(navLen - bubSize / 2, rel));
        ensureLoop();
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var wasDrag = drag.moved, vel = Math.max(-1400, Math.min(1400, drag.vel || 0));
        drag = null; dragging = false;
        var best = 0, bd = Infinity;
        centers.forEach(function (cc, ci) { var d = Math.abs(cc - x); if (d < bd) { bd = d; best = ci; } });
        target = centers[best];
        if (wasDrag) {
          v = vel; suppressClickUntil = performance.now() + 450;
          if (window.App && App.switch) App.switch(items[best].getAttribute('data-v5nav'));
        }
        ensureLoop();
      }
      it.addEventListener('pointerup', up);
      it.addEventListener('pointercancel', up);
      it.addEventListener('click', function (e) {
        if (performance.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
        if (window.App && App.switch) App.switch(it.getAttribute('data-v5nav'));
      }, true);
    });
    var mo = new MutationObserver(function () {
      if (dragging) return;
      measure();
      var ai = activeIndex();
      if (centers[ai] !== undefined && Math.abs(target - centers[ai]) > 1) { target = centers[ai]; ensureLoop(); }
    });
    items.forEach(function (it) { mo.observe(it, { attributes: true, attributeFilter: ['class'] }); });
    window.addEventListener('resize', function () {
      measure();
      if (!dragging) { target = centers[activeIndex()]; x = target; v = 0; render(); }
    }, { passive: true });

    nav.classList.add('lg-on'); render();
    var ai0 = activeIndex();
    items.forEach(function (it, i) { it.style.transform = i === ai0 && !reduced ? 'scale(1.12)' : ''; });
  }

  /* ============ 2. HISTORY + STATS (Player.load wrapper) ============ */
  var HKEY = 'malz_history_v5', SKEY = 'malz_stats_v5';
  function pushHistory(tr) {
    if (!tr) return;
    var vid = tr.videoId || tr.id; if (!vid) return;
    var item = { videoId: vid, id: vid, title: tr.title || '', artist: tr.artist || '', cover: tr.cover || '', ytUrl: tr.ytUrl || '' };
    var h = store(HKEY, []).filter(function (t) { return (t.videoId || t.id) !== vid; });
    h.unshift(item); save(HKEY, h.slice(0, 24));
    var st = store(SKEY, {});
    var e = st[vid] || { count: 0, secs: 0, title: item.title, artist: item.artist, cover: item.cover };
    e.count++; e.title = item.title; e.artist = item.artist; e.cover = item.cover; st[vid] = e;
    save(SKEY, st);
    injectRecent();
  }
  function wrapPlayer() {
    if (!window.Player || Player._v5wrapped || typeof Player.load !== 'function') return;
    var orig = Player.load;
    Player.load = function (track) { pushHistory(track); var r = orig.call(Player, track); persistQueue(); return r; };
    Player._v5wrapped = true;
    // listen-seconds accumulator
    setInterval(function () {
      var S = window.S, AU = gid('audio');
      if (!S || !S.ct || !AU || AU.paused || AU.ended) return;
      var vid = S.ct.videoId || S.ct.id; if (!vid) return;
      var st = store(SKEY, {}), e = st[vid];
      if (!e) return;
      e.secs = (e.secs || 0) + 5; st[vid] = e; save(SKEY, st);
    }, 5000);
    // mini player visible -> body class for content padding
    var mo = new MutationObserver(function () {
      var mp = gid('mini-player');
      document.body.classList.toggle('v5-mini', !!(mp && mp.style.display !== 'none' && mp.style.transform !== 'translateY(100%)'));
    });
    var c = gid('mini-container'); if (c) mo.observe(c, { childList: true, subtree: true, attributes: true });
  }

  /* ============ 3. HOME "Recently played" ============ */
  function injectRecent() {
    var rows = gid('home-rows'); if (!rows || gid('v5-recent-sec')) return;
    var h = store(HKEY, []); if (!h.length) return;
    var sec = document.createElement('section');
    sec.id = 'v5-recent-sec';
    sec.innerHTML = '<h2 style="font-size:17px;font-weight:800;color:#fff;padding:6px 20px 0;">Baru Saja Diputar</h2>' +
      '<div class="v5-recent">' + h.slice(0, 12).map(function (t) {
        return '<button type="button" class="v5-rcard" data-vid="' + esc(t.videoId) + '">' +
          '<img loading="lazy" alt="" src="' + esc(t.cover || '') + '" onerror="this.style.visibility=\'hidden\'">' +
          '<b>' + esc(t.title) + '</b><span>' + esc(t.artist) + '</span></button>';
      }).join('') + '</div>';
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-vid]'); if (!b) return;
      var t = store(HKEY, []).filter(function (x) { return x.videoId === b.getAttribute('data-vid'); })[0];
      if (t && window.Player && Player.playIndex) Player.playIndex([t], 0, 'recent');
    });
    rows.insertBefore(sec, rows.firstChild);
  }

  /* ============ 4. QUEUE DRAWER (drag reorder + click play) ============ */
  function sheet(id) {
    var el = gid(id); if (el) return el;
    el = document.createElement('div'); el.id = id; el.className = 'v5-sheet'; el.setAttribute('role', 'dialog');
    document.body.appendChild(el); return el;
  }
  function closeSheets() { document.querySelectorAll('.v5-sheet.open').forEach(function (s) { s.classList.remove('open'); }); }
  function persistQueue() {
    var S = window.S; if (!S) return;
    save('malz_queue_v5', (S.pl || []).map(function (t) { return { videoId: t.videoId || t.id, id: t.videoId || t.id, title: t.title || '', artist: t.artist || '', cover: t.cover || '', ytUrl: t.ytUrl || '' }; }));
  }
  function moveInQueue(from, to) {
    var S = window.S; if (!S || !S.pl || from === to || to < 0 || to >= S.pl.length) return;
    var it = S.pl.splice(from, 1)[0]; S.pl.splice(to, 0, it);
    if (S.pi === from) S.pi = to;
    else if (from < S.pi && to >= S.pi) S.pi--;
    else if (from > S.pi && to <= S.pi) S.pi++;
    persistQueue(); openQueue();
  }
  function openQueue() {
    var S = window.S || {}, pl = S.pl || [];
    var el = sheet('v5-queue');
    el.innerHTML = '<h3>Antrian <button type="button" class="v5-x" aria-label="Tutup"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></h3><div class="v5-groups">' +
      (pl.length ? pl.map(function (t, i) {
        return '<div class="v5-qrow' + (i === S.pi ? ' cur' : '') + '" draggable="true" data-i="' + i + '">' +
          '<span class="drag" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span><img loading="lazy" alt="" src="' + esc(t.cover || '') + '">' +
          '<div class="t"><b>' + esc(t.title || '—') + '</b><span>' + esc(t.artist || '') + '</span></div>' +
          '<button type="button" data-mv="-1" aria-label="Naik"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg></button><button type="button" data-mv="1" aria-label="Turun"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>';
      }).join('') : '<p style="color:rgba(255,255,255,.55);font-size:13px;padding:18px 4px;">Antrian kosong. Putar lagu dari Home atau Pencarian.</p>') +
      '</div>';
    el.querySelector('.v5-x').onclick = closeSheets;
    el.addEventListener('click', function (e) {
      var row = e.target.closest('.v5-qrow'); if (!row) return;
      var i = parseInt(row.dataset.i, 10);
      var mv = e.target.closest('[data-mv]');
      if (mv) { moveInQueue(i, i + parseInt(mv.getAttribute('data-mv'), 10)); return; }
      if (window.Player && Player.playIndex) Player.playIndex(S.pl, i, 'queue');
    });
    let dragFrom = null;
    el.addEventListener('dragstart', function (e) { var r = e.target.closest('.v5-qrow'); if (r) dragFrom = parseInt(r.dataset.i, 10); });
    el.addEventListener('dragover', function (e) { if (e.target.closest('.v5-qrow')) e.preventDefault(); });
    el.addEventListener('drop', function (e) {
      var r = e.target.closest('.v5-qrow'); if (!r || dragFrom == null) return;
      e.preventDefault(); moveInQueue(dragFrom, parseInt(r.dataset.i, 10)); dragFrom = null;
    });
    closeSheets(); el.classList.add('open');
  }
  function restoreQueue() {
    var S = window.S; if (!S || (S.pl && S.pl.length)) return;
    var q = store('malz_queue_v5', []);
    if (q.length) { S.pl = q; S.pi = 0; }
  }

  /* ============ 5. WEB AUDIO EQ + VISUALIZER (same-origin sources only) ============ */
  var EQ = store('malz_eq_v5', { bands: [0, 0, 0, 0, 0], bass: false, preset: 'Flat' });
  var AC = null, analyser = null, bandNodes = [], bassNode = null, eqTried = false;
  var BAND_FREQ = [60, 250, 1000, 4000, 12000], BAND_LABEL = ['60', '250', '1k', '4k', '12k'];
  var PRESETS = { Flat: [0, 0, 0, 0, 0], Pop: [2, 4, 1, -1, 2], Rock: [5, 2, -2, 3, 5], Bass: [9, 6, 0, 0, 1], Vocal: [-2, 2, 6, 4, 1], Klasik: [0, 0, 0, 0, 0] };
  function applyEQ() {
    bandNodes.forEach(function (n, i) { if (n) n.gain.setTargetAtTime(EQ.bands[i] || 0, AC.currentTime, 0.03); });
    if (bassNode) bassNode.gain.setTargetAtTime(EQ.bass ? 9 : 0, AC.currentTime, 0.03);
    save('malz_eq_v5', EQ);
  }
  function initAudioGraph() {
    if (AC || eqTried) return; eqTried = true;
    var AU = gid('audio'); if (!AU) return;
    var src = AU.currentSrc || AU.src || '';
    try { if (new URL(src, location.href).origin !== location.origin) { eqTried = false; return; } } catch (e) { return; }
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      var node = AC.createMediaElementSource(AU);
      var prev = node;
      bandNodes = BAND_FREQ.map(function (f) {
        var b = AC.createBiquadFilter(); b.type = (f === 60 ? 'lowshelf' : f === 12000 ? 'highshelf' : 'peaking');
        b.frequency.value = f; b.Q.value = 0.9; prev.connect(b); prev = b; return b;
      });
      bassNode = AC.createBiquadFilter(); bassNode.type = 'lowshelf'; bassNode.frequency.value = 100; prev.connect(bassNode); prev = bassNode;
      analyser = AC.createAnalyser(); analyser.fftSize = 128; analyser.smoothingTimeConstant = 0.82;
      var master = AC.createGain(); master.gain.value = 1;
      prev.connect(analyser); analyser.connect(master); master.connect(AC.destination);
      window.__MALZ_AUDIO__ = { ctx: AC, analyser: analyser, master: master, bands: bandNodes, bass: bassNode };
      applyEQ();
      if (window.App && App.toast) App.toast('EQ audio aktif');
    } catch (e) { AC = null; }
  }
  function openEQ() {
    var el = sheet('v5-eq');
    var presets = Object.keys(PRESETS).map(function (p) {
      return '<button type="button" data-preset="' + p + '"' + (EQ.preset === p ? ' class="on"' : '') + '>' + p + '</button>';
    }).join('');
    el.innerHTML = '<h3>Equalizer <button type="button" class="v5-x" aria-label="Tutup"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></h3>' +
      '<p style="font-size:11px;color:rgba(255,255,255,.55);margin:0 0 4px;">Berlaku untuk audio dari server Malz-Musify. Preset tersimpan otomatis.</p>' +
      '<div class="v5-presets">' + presets + '</div>' +
      BAND_FREQ.map(function (f, i) {
        return '<div class="v5-eqrow"><span>' + BAND_LABEL[i] + ' Hz</span><input type="range" min="-12" max="12" step="1" data-band="' + i + '" value="' + (EQ.bands[i] || 0) + '" aria-label="Band ' + BAND_LABEL[i] + ' Hz"><span data-bandv="' + i + '">' + (EQ.bands[i] || 0) + '</span></div>';
      }).join('') +
      '<label class="v5-switch"><span>Bass boost</span><input type="checkbox" data-bass ' + (EQ.bass ? 'checked' : '') + '></label>';
    el.querySelector('.v5-x').onclick = closeSheets;
    el.querySelectorAll('[data-preset]').forEach(function (b) {
      b.onclick = function () {
        EQ.preset = b.getAttribute('data-preset'); EQ.bands = PRESETS[EQ.preset].slice();
        el.querySelectorAll('[data-band]').forEach(function (inp) { inp.value = EQ.bands[inp.dataset.band]; });
        el.querySelectorAll('[data-bandv]').forEach(function (s) { s.textContent = EQ.bands[s.dataset.bandv]; });
        el.querySelectorAll('[data-preset]').forEach(function (x) { x.classList.toggle('on', x === b); });
        if (AC) applyEQ(); else { save('malz_eq_v5', EQ); initAudioGraph(); }
      };
    });
    el.querySelectorAll('[data-band]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        EQ.bands[inp.dataset.band] = parseInt(inp.value, 10); EQ.preset = 'Khusus';
        var lab = el.querySelector('[data-bandv="' + inp.dataset.band + '"]'); if (lab) lab.textContent = inp.value;
        if (AC) applyEQ(); else save('malz_eq_v5', EQ);
      });
    });
    var bass = el.querySelector('[data-bass]');
    if (bass) bass.addEventListener('change', function () { EQ.bass = bass.checked; if (AC) applyEQ(); else save('malz_eq_v5', EQ); });
    closeSheets(); el.classList.add('open');
    if (!AC) initAudioGraph();
  }
  function vizLoop() {
    var cv = gid('v5-viz'), fp = gid('full-player');
    if (cv && fp && fp.style.display !== 'none' && analyser && !reduced) {
      var ctx = cv.getContext('2d'), W = cv.width = cv.clientWidth * 2, H = cv.height = 104;
      var data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      ctx.clearRect(0, 0, W, H);
      var bars = 36, bw = W / bars;
      for (var i = 0; i < bars; i++) {
        var val = data[Math.floor(i * data.length / bars * 0.72)] / 255;
        var h = Math.max(3, val * H);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + val * 0.6).toFixed(2) + ')';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(i * bw + 2, H - h, bw - 4, h, 6); else ctx.rect(i * bw + 2, H - h, bw - 4, h);
        ctx.fill();
      }
    }
    requestAnimationFrame(vizLoop);
  }

  /* ============ 6. FULLPLAYER EXTRAS (viz canvas, queue/EQ buttons, 3D tilt) ============ */
  function injectFullPlayerExtras() {
    var more = gid('fp-more-btn');
    if (!more || more.dataset.v5) return;
    var bar = more.parentNode;
    if (!gid('v5-eq-btn')) {
      var b1 = document.createElement('button');
      b1.id = 'v5-eq-btn'; b1.type = 'button'; b1.className = 'v5-fpbtn'; b1.setAttribute('aria-label', 'Equalizer'); b1.textContent = 'EQ';
      b1.onclick = openEQ;
      var b2 = document.createElement('button');
      b2.id = 'v5-queue-btn'; b2.type = 'button'; b2.className = 'v5-fpbtn'; b2.setAttribute('aria-label', 'Antrian');
      b2.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>';
      b2.onclick = openQueue;
      bar.insertBefore(b2, more); bar.insertBefore(b1, more);
    }
    more.dataset.v5 = '1';
    var seek = gid('fp-seek');
    if (seek && !gid('v5-viz')) {
      var cv = document.createElement('canvas'); cv.id = 'v5-viz'; cv.setAttribute('aria-hidden', 'true');
      var row = seek.closest('div');
      if (row && row.parentNode) row.parentNode.insertBefore(cv, row);
    }
    var stage = gid('fp-stage-cover');
    if (stage && !stage.dataset.v5tilt && !reduced) {
      stage.dataset.v5tilt = '1';
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect(), cov = gid('fp-cover'); if (!cov) return;
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        cov.style.transform = 'perspective(700px) rotateY(' + (px * 14).toFixed(1) + 'deg) rotateX(' + (-py * 14).toFixed(1) + 'deg)';
      });
      stage.addEventListener('pointerleave', function () { var c = gid('fp-cover'); if (c) c.style.transform = ''; });
    }
  }

  /* ============ 7. MINI SWIPE (next/prev) ============ */
  function initMiniSwipe() {
    var mp = gid('mini-player'); if (!mp || mp.dataset.v5swipe) return;
    mp.dataset.v5swipe = '1';
    var sx = null, sy = null;
    mp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button,input')) return;
      sx = e.clientX; sy = e.clientY;
    }, { passive: true });
    mp.addEventListener('pointerup', function (e) {
      if (sx == null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && window.Player) {
        if (dx < 0) Player.next(); else Player.prev();
      }
    }, { passive: true });
  }

  /* ============ 8. LAZY REVEAL + IMG LAZY ============ */
  var io = null;
  function revealScan(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var els = scope.querySelectorAll('.song-card,.search-card,.artist-card,.album-card,.spotify-row,.v5-rcard');
    if (!io) {
      io = new IntersectionObserver(function (ents) {
        var n = 0;
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          en.target.style.transitionDelay = Math.min(n++ * 55, 330) + 'ms';
          en.target.classList.add('in');
          setTimeout(function () { en.target.style.transitionDelay = ''; }, 900);
        });
      }, { threshold: 0.06, rootMargin: '120px 0px' });
    }
    els.forEach(function (el) {
      if (el.dataset.v5rev) return; el.dataset.v5rev = '1';
      if (reduced) { el.classList.add('in'); return; }
      el.classList.add('v5-rev'); io.observe(el);
    });
    scope.querySelectorAll('img:not([loading])').forEach(function (im) { im.loading = 'lazy'; });
  }

  /* ============ BOOT ============ */
  function boot() {
    initNav(); wrapPlayer(); restoreQueue();
    var AU = gid('audio');
    if (AU) AU.addEventListener('playing', initAudioGraph);
    requestAnimationFrame(vizLoop);
    var tries = 0;
    var iv = setInterval(function () {
      injectFullPlayerExtras(); initMiniSwipe(); injectRecent();
      if (gid('fp-more-btn') && gid('v5-viz')) { clearInterval(iv); }
      if (++tries > 40) clearInterval(iv);
    }, 600);
    revealScan(document);
    var deb = null;
    new MutationObserver(function () {
      clearTimeout(deb);
      deb = setTimeout(function () { revealScan(document); injectFullPlayerExtras(); initMiniSwipe(); injectRecent(); }, 350);
    }).observe(document.body, { childList: true, subtree: true });
    window.MALZ_V5 = { openQueue: openQueue, openEQ: openEQ, history: function () { return store(HKEY, []); }, stats: function () { return store(SKEY, {}); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
