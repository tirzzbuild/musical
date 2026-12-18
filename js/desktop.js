/* MALZ-MUSIFY V5.0 — Desktop & adaptive workspace (sidebar, right panel, bottom player, shortcuts).
   Mobile/tablet keep the v5 bubble nav untouched; desktop gets a structurally different layout. */
(function () {
  'use strict';
  function gid(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML; }
  function store(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(m) { if (window.App && App.toast) App.toast(m); }
  function AU() { return gid('audio'); }
  function isDesktop() { return window.matchMedia('(min-width:1024px)').matches; }
  function I(paths, size) { return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>'; }
  var ICO = {
    ai: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>',
    explore: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    recent: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    albums: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>',
    artists: '<path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>',
    playlists: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    lab: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M2 14h4M10 8h4M18 16h4"/>',
    party: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    collapse: '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    expand: '<path d="m13 17 5-5-5-5"/><path d="m6 17 5-5-5-5"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0Z"/>',
    shuffle: '<path d="M2 18h4l10-12h4"/><path d="m18 2 4 4-4 4"/><path d="M2 6h4l2.5 3"/><path d="m18 22-4-4 4-4"/><path d="M8.5 15.5 11 18.5"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    vol: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    lyrics: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    queue: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    connect: '<path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><path d="M5 12.55a11 11 0 0 1 14.08 0"/><circle cx="12" cy="20" r="1"/>',
    full: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    prev: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>',
    next: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    chevu: '<path d="m18 15-6-6-6 6"/>', chevd: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
  };
  function icon(name, size) {
    var st = (name === 'play' || name === 'pause') ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" ' + st + ' aria-hidden="true">' + ICO[name] + '</svg>';
  }

  /* ===== inject sidebar extras BEFORE v5 nav init (runs at deferred parse time) ===== */
  (function injectSidebar() {
    var nav = gid('v5-nav'); if (!nav || nav.dataset.dsb) return;
    nav.dataset.dsb = '1';
    var logo = (window.MALZ_CONFIG && MALZ_CONFIG.logo) || '/images/logo-web.png';
    var head = document.createElement('a');
    head.className = 'dsb-logo dsb-extra'; head.href = '/music/';
    head.innerHTML = '<img alt="" src="' + esc(logo) + '"><span><b>MALZ-MUSIFY</b><small>LIQUID GLASS</small></span>';
    nav.insertBefore(head, nav.firstChild);
    var items = [
      ['ai', 'MALZ AI', 'ai'], ['explore', 'Explore', 'explore'], ['recent', 'Baru Dimainkan', 'recent'],
      ['albums', 'Albums', 'albums'], ['artists', 'Artists', 'artists'], ['playlists', 'Playlists', 'playlists'],
      ['lab', 'Audio Lab', 'lab'], ['party', 'Listening Party', 'party'], ['settings', 'Settings', 'settings']
    ];
    var sep = document.createElement('div'); sep.className = 'dsb-sep dsb-extra';
    nav.appendChild(sep);
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'v5-item dsb-extra dsb-tip';
      b.setAttribute('data-action', it[0]); b.setAttribute('data-tip', it[1]);
      b.innerHTML = icon(it[2]) + '<span>' + it[1] + '</span>';
      // insert before separator for first group is unnecessary; append in order (separator already appended visually before extras on desktop we re-order below)
      nav.appendChild(b);
    });
    var foot = document.createElement('div'); foot.className = 'dsb-foot dsb-extra';
    foot.innerHTML = '<button type="button" class="v5-item dsb-tip" id="dsb-collapse" data-tip="Ciutkan sidebar">' + icon('collapse') + '<span>Ciutkan</span></button>' +
      '<button type="button" class="v5-item dsb-tip" id="dsb-perf" data-tip="Mod grafik rendah"><span id="dsb-perf-ic">' + icon('gauge') + '</span><span>Graf Rendah</span></button>';
    nav.appendChild(foot);
    var rz = document.createElement('div'); rz.id = 'dsb-resize'; rz.setAttribute('aria-label', 'Ubah lebar sidebar');
    nav.appendChild(rz);
  })();

  function openSearchWith(q) {
    if (window.App) App.switch('search');
    setTimeout(function () {
      var inp = gid('search-input');
      if (inp) {
        inp.value = q;
        var f = gid('search-form');
        if (f) f.dispatchEvent(new Event('submit'));
      }
    }, 180);
  }
  function openRecent() {
    var V6 = window.MALZ_V6 || {};
    var body = sheetLike('v6-recent', 'Baru Dimainkan');
    var hist = (window.MALZ_V5 ? MALZ_V5.history() : []);
    if (!hist.length) { body.innerHTML = '<p style="font-size:13px;color:rgba(255,255,255,.65)">Belum ada sejarah dengar. Mainkan lagu, ia akan muncul di sini.</p>'; return; }
    var wrap = document.createElement('div');
    hist.slice(0, 20).forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'v6-card';
      b.innerHTML = '<img loading="lazy" alt="" src="' + esc(t.cover || '') + '"><span style="min-width:0"><b>' + esc(t.title || '') + '</b><span>' + esc(t.artist || '') + '</span></span><span class="pl">' + icon('play', 13) + '</span>';
      b.onclick = function () { if (window.Player) Player.playIndex(hist, i, 'recent'); };
      wrap.appendChild(b);
    });
    body.appendChild(wrap);
  }
  function sheetLike(id, title) {
    if (window.MALZ_V6 && MALZ_V6.closeSheets) MALZ_V6.closeSheets();
    var el = gid(id);
    if (!el) { el = document.createElement('div'); el.id = id; el.className = 'v5-sheet'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
    el.innerHTML = '<h3>' + esc(title) + ' <button type="button" class="v5-x" aria-label="Tutup">' + icon('x', 16) + '</button></h3><div class="v5-sheet-body"></div>';
    el.querySelector('.v5-x').onclick = function () { el.classList.remove('open'); };
    document.querySelectorAll('.v5-sheet.open').forEach(function (s) { if (s !== el) s.classList.remove('open'); });
    el.classList.add('open');
    return el.querySelector('.v5-sheet-body');
  }
  function openAIWorkspace(docked) {
    if (window.MALZ_V6 && MALZ_V6.openAI) MALZ_V6.openAI();
    var ws = gid('ai-ws');
    if (ws) ws.classList.toggle('ai-docked', !!docked && isDesktop());
  }
  function sidebarAction(act) {
    if (act === 'ai') openAIWorkspace(true);
    else if (act === 'explore') openSearchWith('Trending 2026');
    else if (act === 'recent') openRecent();
    else if (act === 'albums') openSearchWith('popular albums');
    else if (act === 'artists') openSearchWith('popular artists');
    else if (act === 'playlists') { if (window.App) App.switch('library'); }
    else if (act === 'lab') { if (window.MALZ_V6 && MALZ_V6.openLab) MALZ_V6.openLab(); }
    else if (act === 'party') { if (window.MALZ_V6 && MALZ_V6.openParty) MALZ_V6.openParty(); }
    else if (act === 'settings') { if (window.App) App.switch('dev'); }
  }

  /* ===== desktop player ===== */
  function fmt(s) { if (!isFinite(s) || s < 0) s = 0; var m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ':' + (x < 10 ? '0' : '') + x; }
  function buildPlayer() {
    if (gid('dsb-player')) return;
    var bar = document.createElement('div');
    bar.id = 'dsb-player';
    bar.innerHTML =
      '<div class="dsb-p-row">' +
      '<div class="dsb-p-left"><img id="dsb-p-cover" alt="" src="/images/logo-web.png"><div class="t"><b id="dsb-p-title">Tiada lagu</b><span id="dsb-p-artist">MALZ-MUSIFY</span></div>' +
      '</div>' +
      '<div class="dsb-p-mid"><div class="dsb-p-btns">' +
      '<button type="button" class="dsb-pbtn" id="dsb-shuffle" aria-label="Shuffle" title="Shuffle">' + icon('shuffle') + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-prev" aria-label="Sebelumnya">' + icon('prev') + '</button>' +
      '<button type="button" class="dsb-pbtn main" id="dsb-play" aria-label="Main/Jeda">' + icon('play', 20) + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-next" aria-label="Seterusnya">' + icon('next') + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-repeat" aria-label="Ulang" title="Ulang: mati / semua / satu">' + icon('repeat') + '</button>' +
      '</div><div class="dsb-p-seek"><span id="dsb-tcur">0:00</span><input type="range" id="dsb-seek" min="0" max="1000" value="0" aria-label="Seek"><span id="dsb-tdur">0:00</span></div></div>' +
      '<div class="dsb-p-right">' +
      '<button type="button" class="dsb-pbtn" id="dsb-volicon" aria-label="Mute">' + icon('vol', 19) + '</button>' +
      '<input type="range" id="dsb-vol" min="0" max="100" value="100" aria-label="Volume">' +
      '<button type="button" class="dsb-pbtn" id="dsb-lyricsbtn" aria-label="Lirik" title="Lirik">' + icon('lyrics', 19) + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-queuebtn" aria-label="Antrian" title="Antrian">' + icon('queue', 19) + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-connectbtn" aria-label="MALZ Connect" title="Listening Party / Connect">' + icon('connect', 19) + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-labbtn" aria-label="Audio Lab" title="Audio Lab">' + icon('lab', 19) + '</button>' +
      '<button type="button" class="dsb-pbtn dsb-pipbtn" id="dsb-pipbtn" aria-label="Picture in picture" title="Picture in picture">' + icon('full', 18) + '</button>' +
      '<button type="button" class="dsb-pbtn" id="dsb-fullbtn" aria-label="Pemain penuh" title="Pemain penuh">' + icon('full', 19) + '</button>' +
      '</div></div>';
    document.body.appendChild(bar);
    var seeking = false;
    gid('dsb-seek').addEventListener('pointerdown', function () { seeking = true; });
    gid('dsb-seek').addEventListener('input', function () {
      var a = AU(); if (!a || !a.duration) return;
      gid('dsb-tcur').textContent = fmt(a.duration * this.value / 1000);
    });
    gid('dsb-seek').addEventListener('change', function () {
      var a = AU(); seeking = false;
      if (a && a.duration) a.currentTime = a.duration * this.value / 1000;
    });
    gid('dsb-play').onclick = function () { if (window.Player) Player.toggle(); };
    gid('dsb-next').onclick = function () { if (window.Player) Player.next(); };
    gid('dsb-prev').onclick = function () { if (window.Player) Player.prev(); };
    gid('dsb-shuffle').onclick = function () { if (window.Player) Player.toggleShuffle(); syncPlayerChrome(); };
    gid('dsb-repeat').onclick = function () { if (window.Player) Player.toggleRepeat(); syncPlayerChrome(); };
    gid('dsb-vol').addEventListener('input', function () { if (window.Player) Player.setVolume(this.value); });
    gid('dsb-volicon').onclick = function () { if (window.Player) Player.toggleMute(); };
    gid('dsb-lyricsbtn').onclick = function () { toggleRight('lyrics'); };
    gid('dsb-queuebtn').onclick = function () { toggleRight('queue'); };
    gid('dsb-connectbtn').onclick = function () { sidebarAction('party'); };
    gid('dsb-labbtn').onclick = function () { sidebarAction('lab'); };
    gid('dsb-fullbtn').onclick = function () { if (window.FullPlayer && FullPlayer.open) FullPlayer.open(); };
    if ('documentPictureInPicture' in window) {
      var pipb = gid('dsb-pipbtn');
      pipb.style.display = ''; pipb.classList.remove('dsb-pipbtn');
      pipb.onclick = openPiP;
    }
    var a = AU();
    if (a) {
      a.addEventListener('timeupdate', function () {
        if (seeking) return;
        var sk = gid('dsb-seek'); if (!sk) return;
        if (a.duration) sk.value = Math.round(a.currentTime / a.duration * 1000);
        gid('dsb-tcur').textContent = fmt(a.currentTime);
      });
      a.addEventListener('loadedmetadata', function () { gid('dsb-tdur').textContent = fmt(a.duration); });
      a.addEventListener('play', syncPlayerChrome);
      a.addEventListener('pause', syncPlayerChrome);
    }
    setInterval(function () { if (isDesktop()) syncPlayerChrome(); }, 900);
    syncPlayerChrome();
  }
  function syncPlayerChrome() {
    var S = window.S || {}, a = AU();
    var play = gid('dsb-play'); if (!play) return;
    play.innerHTML = icon(a && !a.paused ? 'pause' : 'play', 20);
    gid('dsb-shuffle').classList.toggle('on', !!S.isShuffle);
    gid('dsb-repeat').classList.toggle('on', S.rm && S.rm !== 'off');
    gid('dsb-repeat').title = 'Ulang: ' + (S.rm === 'one' ? 'satu lagu' : S.rm === 'all' ? 'semua' : 'mati');
    var vol = gid('dsb-vol'); if (vol && a) vol.value = Math.round(a.volume * 100);
    var ct = S.ct;
    if (ct) {
      gid('dsb-p-title').textContent = ct.title || '—';
      gid('dsb-p-artist').textContent = ct.artist || '';
      var cov = gid('dsb-p-cover');
      if (cov && cov.getAttribute('src') !== (ct.cover || '')) cov.src = ct.cover || '/images/logo-web.png';
    }
    if (a && a.duration) gid('dsb-tdur').textContent = fmt(a.duration);
  }

  /* ===== right sidebar ===== */
  var rightTab = 'now', rightVid = '';
  var RTABS = [['now', 'Now Playing'], ['queue', 'Antrian'], ['lyrics', 'Lirik'], ['artist', 'Artis'], ['ai', 'MALZ AI'], ['party', 'Party'], ['devices', 'Peranti'], ['audio', 'Audio']];
  function buildRight() {
    if (gid('dsb-right')) return;
    var el = document.createElement('aside');
    el.id = 'dsb-right'; el.setAttribute('aria-label', 'Panel kanan MALZ-MUSIFY');
    el.innerHTML = '<div id="dsb-rresize" aria-label="Ubah lebar panel"></div>' +
      '<div class="dsb-rtabs">' + RTABS.map(function (t) { return '<button type="button" data-rtab="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
      '<button type="button" data-rtab="close" aria-label="Tutup panel" style="margin-left:auto;">×</button></div>' +
      '<div class="dsb-rbody" id="dsb-rbody"></div>';
    el.querySelector('[data-rtab="close"]').innerHTML = icon('x', 15);
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rtab]'); if (!b) return;
      if (b.getAttribute('data-rtab') === 'close') { toggleRight(null); return; }
      rightTab = b.getAttribute('data-rtab');
      document.body.classList.add('dsb-right-open');
      paintRight();
    });
    // default open on standard desktop+
    try {
      var stored = localStorage.getItem('malz_dsb_right');
      var openByDefault = stored === '1' || (stored === null && window.matchMedia('(min-width:1600px)').matches);
      if (openByDefault) document.body.classList.add('dsb-right-open');
    } catch (e) {}
  }
  function toggleRight(tab) {
    if (!tab) { document.body.classList.remove('dsb-right-open'); try { localStorage.setItem('malz_dsb_right', '0'); } catch (e) {} return; }
    if (document.body.classList.contains('dsb-right-open') && rightTab === tab) { toggleRight(null); return; }
    rightTab = tab;
    document.body.classList.add('dsb-right-open');
    try { localStorage.setItem('malz_dsb_right', '1'); } catch (e) {}
    paintRight();
  }
  function paintRight() {
    document.querySelectorAll('[data-rtab]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-rtab') === rightTab); });
    var body = gid('dsb-rbody'); if (!body) return;
    var S = window.S || {}, ct = S.ct || null, a = AU();
    if (rightTab === 'now') {
      if (!ct) { body.innerHTML = '<p style="color:rgba(255,255,255,.6);font-size:13px;line-height:1.6">Belum ada lagu dimainkan. Pilih lagu daripada halaman utama.</p>'; return; }
      body.innerHTML = '<img loading="lazy" alt="" src="' + esc(ct.cover || '') + '" style="width:100%;aspect-ratio:1;border-radius:18px;object-fit:cover;border:1px solid rgba(255,255,255,.16)">' +
        '<h3 style="margin:14px 0 2px;font-size:18px;">' + esc(ct.title || '') + '</h3><p style="margin:0;color:rgba(255,255,255,.6);font-size:13px;">' + esc(ct.artist || '') + '</p>' +
        '<div style="display:flex;justify-content:center;gap:10px;margin:16px 86px 0;margin-top:16px;">' +
        '<button type="button" class="dsb-pbtn" id="dsb-r-prev" aria-label="Sebelumnya">' + icon('prev') + '</button>' +
        '<button type="button" class="dsb-pbtn main" id="dsb-r-play" aria-label="Main/Jeda">' + icon(a && !a.paused ? 'pause' : 'play', 20) + '</button>' +
        '<button type="button" class="dsb-pbtn" id="dsb-r-next" aria-label="Seterusnya">' + icon('next') + '</button></div>' +
        '<div class="dsb-p-seek" style="margin-top:12px;width:100%;"><span>' + fmt(a ? a.currentTime : 0) + '</span><span style="flex:1;text-align:right">' + fmt(a ? a.duration : 0) + '</span></div>' +
        '<div class="v6-row" style="margin-top:14px;"><button type="button" class="v6-btn" id="dsb-r-full" style="flex:1;">Pemain penuh</button><button type="button" class="v6-btn ghost" id="dsb-r-share" style="flex:1;">Kongsi</button></div>';
      gid('dsb-r-play').onclick = function () { if (window.Player) Player.toggle(); setTimeout(paintRight, 250); };
      gid('dsb-r-prev').onclick = function () { if (window.Player) Player.prev(); };
      gid('dsb-r-next').onclick = function () { if (window.Player) Player.next(); };
      gid('dsb-r-full').onclick = function () { if (window.FullPlayer && FullPlayer.open) FullPlayer.open(); };
      gid('dsb-r-share').onclick = function () { if (window.MALZ_V6 && MALZ_V6.openShare) MALZ_V6.openShare('song', ct); };
    } else if (rightTab === 'queue') {
      var pl = S.pl || [];
      if (!pl.length) { body.innerHTML = '<p style="color:rgba(255,255,255,.6);font-size:13px">Antrian kosong.</p>'; return; }
      body.innerHTML = '';
      pl.forEach(function (t, i) {
        var row = document.createElement('div'); row.className = 'v5-qrow' + (i === S.pi ? ' cur' : '');
        row.innerHTML = '<img loading="lazy" alt="" src="' + esc(t.cover || '') + '"><div class="t"><b>' + esc(t.title || '') + '</b><span>' + esc(t.artist || '') + '</span></div>' +
          '<button type="button" data-qmv="-1" aria-label="Naik">' + icon('chevu', 15) + '</button><button type="button" data-qmv="1" aria-label="Turun">' + icon('chevd', 15) + '</button>';
        row.onclick = function (e) {
          var mv = e.target.closest('[data-qmv]');
          if (mv) {
            var to = i + parseInt(mv.getAttribute('data-qmv'), 10);
            if (to < 0 || to >= pl.length) return;
            var it = pl.splice(i, 1)[0]; pl.splice(to, 0, it);
            if (S.pi === i) S.pi = to; else if (i < S.pi && to >= S.pi) S.pi--; else if (i > S.pi && to <= S.pi) S.pi++;
            if (window.MALZ_V6 && MALZ_V6.persistQueue) MALZ_V6.persistQueue();
            paintRight(); return;
          }
          if (window.Player) Player.playIndex(pl, i, 'dsb-queue');
        };
        body.appendChild(row);
      });
    } else if (rightTab === 'lyrics') {
      var lines = (S.ld && S.ld.lines) || [];
      var vidNow = ct ? (ct.videoId || ct.id) : '';
      if (!ct) { body.innerHTML = '<p style="color:rgba(255,255,255,.6);font-size:13px">Mainkan lagu untuk melihat lirik tersync.</p>'; return; }
      if (!lines.length) { body.innerHTML = '<p style="color:rgba(255,255,255,.6);font-size:13px;line-height:1.6">Lirik tidak tersedia untuk lagu ini dari sumber semasa.</p>'; return; }
      body.innerHTML = '<div id="dsb-lyr" style="display:flex;flex-direction:column;gap:4px;">' + lines.map(function (l, ix) {
        return '<p class="lyric-line" data-time="' + (l.time || 0) + '" data-index="' + ix + '" onclick="Player.seekToLine(' + (l.time || 0) + ')" style="cursor:pointer;margin:3px 0;font-size:15px;line-height:1.55;color:rgba(255,255,255,.55)">' + esc(l.text || '') + '</p>';
      }).join('') + '</div>';
      if (window.Player && Player.updateLyricsHighlight && a) Player.updateLyricsHighlight(a.currentTime || 0);
      rightVid = vidNow;
    } else if (rightTab === 'artist') {
      if (!ct || !ct.artist) { body.innerHTML = '<p style="color:rgba(255,255,255,.6);font-size:13px">Mainkan lagu untuk info artis.</p>'; return; }
      body.innerHTML = '<p style="color:rgba(255,255,255,.6);font-size:12px">Memuat artis ' + esc(ct.artist) + '…</p>';
      var q = ct.artist + ' popular songs';
      if (window.MALZ_V6 && MALZ_V6.searchMusic) {
        MALZ_V6.searchMusic(q, 'songs').then(function (r) {
          var b2 = gid('dsb-rbody'); if (!b2 || rightTab !== 'artist') return;
          b2.innerHTML = '<h3 style="margin:2px 0 4px;font-size:17px;">' + esc(ct.artist) + '</h3><p style="color:rgba(255,255,255,.55);font-size:12px;margin:0 0 10px;">Lagu popular (katalog sebenar)</p>';
          (r.songs || []).slice(0, 8).forEach(function (t, ix, arr) {
            var row = document.createElement('button'); row.type = 'button'; row.className = 'v6-card';
            row.innerHTML = '<img loading="lazy" alt="" src="' + esc(t.cover || '') + '"><span style="min-width:0;flex:1"><b>' + esc(t.title || '') + '</b><span>' + esc(t.artist || '') + '</span></span>';
            row.onclick = function () { if (window.Player) Player.playIndex(arr, ix, 'dsb-artist'); };
            b2.appendChild(row);
          });
        }).catch(function () {});
      }
    } else if (rightTab === 'ai') {
      body.innerHTML = '<h3 style="margin:2px 0 6px;font-size:16px;">MALZ AI</h3><p style="color:var(--text-2);font-size:13px;line-height:1.6">Berbual dengan AI sambil halaman utama kekal di sebelah kiri.</p>' +
        '<div class="v6-row" style="flex-direction:column;align-items:stretch;">' +
        '<button type="button" class="v6-btn" id="dsb-ai-dock">Buka AI split (sebelah kanan)</button>' +
        '<button type="button" class="v6-btn ghost" id="dsb-ai-full">Buka AI fullscreen</button></div>';
      gid('dsb-ai-dock').onclick = function () { openAIWorkspace(true); };
      gid('dsb-ai-full').onclick = function () { openAIWorkspace(false); };
    } else if (rightTab === 'party') {
      var saved = store('malz_room_v6', null);
      body.innerHTML = '<h3 style="margin:2px 0 6px;font-size:16px;">Listening Party</h3>' +
        '<p style="color:var(--text-2);font-size:13px;line-height:1.6">' + (saved && saved.code ? 'Room semasa: <b style="color:#fff">' + esc(saved.code) + '</b>' : 'Tiada room aktif.') + '</p>' +
        '<button type="button" class="v6-btn" id="dsb-party-open" style="width:100%;">Cipta / Sertai room</button>';
      gid('dsb-party-open').onclick = function () { sidebarAction('party'); };
    } else if (rightTab === 'devices') {
      var dev = store('malz_device_v6', null);
      body.innerHTML = '<h3 style="margin:2px 0 6px;font-size:16px;">Peranti Terhubung</h3>' +
        '<div class="v6-stat"><span>Peranti ini</span><b>' + esc(dev && dev.name ? dev.name : 'Peranti web') + '</b></div>' +
        '<p style="color:rgba(255,255,255,.6);font-size:12px;line-height:1.6">Peng pairing peranti berlaku melalui room Listening Party (kod/QR). Peranti lain yang menyertai room yang sama akan muncul dalam senarai ahli room.</p>' +
        '<button type="button" class="v6-btn ghost" id="dsb-dev-party" style="width:100%;">Urus pairing & peranti</button>';
      gid('dsb-dev-party').onclick = function () { sidebarAction('party'); };
    } else if (rightTab === 'audio') {
      body.innerHTML = '<h3 style="margin:2px 0 8px;font-size:16px;">Audio Settings</h3>' +
        '<div class="v6-labrow" style="display:grid;"><span>Volume</span><input type="range" id="dsb-audio-vol" min="0" max="100" value="' + Math.round((a ? a.volume : 1) * 100) + '"><span>' + Math.round((a ? a.volume : 1) * 100) + '%</span></div>' +
        '<div class="v6-row" style="flex-direction:column;align-items:stretch;">' +
        '<button type="button" class="v6-btn" id="dsb-audio-lab">Buka Audio Lab</button>' +
        '<button type="button" class="v6-btn ghost" id="dsb-audio-eq">Equalizer & Bass</button></div>' +
        '<p style="font-size:11px;color:rgba(255,255,255,.5)">Preset EQ disimpan per pelayar ini dan berkuat kuasa untuk audio dari server.</p>';
      var vs = gid('dsb-audio-vol');
      if (vs) vs.addEventListener('input', function () { if (window.Player) Player.setVolume(this.value); this.nextElementSibling.textContent = this.value + '%'; syncPlayerChrome(); });
      gid('dsb-audio-lab').onclick = function () { sidebarAction('lab'); };
      gid('dsb-audio-eq').onclick = function () { if (window.MALZ_V5) MALZ_V5.openEQ(); };
    }
  }
  setInterval(function () {
    if (!isDesktop() || !document.body.classList.contains('dsb-right-open')) return;
    var S = window.S || {}, vid = S.ct ? (S.ct.videoId || S.ct.id) : '';
    if (rightTab === 'lyrics' && vid !== rightVid) paintRight();
    if (rightTab === 'now') { /* light refresh of play icon only */ var b = gid('dsb-r-play'); var a2 = AU(); if (b && a2) b.innerHTML = icon(a2.paused ? 'play' : 'pause', 20); }
  }, 1500);

  /* ===== song table (desktop home) ===== */
  var tableCache = null, tableSort = { key: 'title', dir: 1 };
  function durSec(d) {
    var s = String(d || '');
    if (/^\d+\.\d+$/.test(s)) return parseFloat(s) * 60;
    var parts = s.split(':').map(parseFloat);
    return parts.length === 2 ? parts[0] * 60 + parts[1] : 0;
  }
  function injectTable() {
    var rows = gid('home-rows');
    if (!rows || !isDesktop() || gid('dsb-table-sec')) return;
    if (!window.MALZ_V6 || !MALZ_V6.searchMusic) return;
    var sec = document.createElement('section');
    sec.id = 'dsb-table-sec'; sec.className = 'dsb-table-wrap';
    sec.innerHTML = '<h2 style="font-size:17px;font-weight:800;color:var(--text);margin:10px 0 2px;">Trending — jadual lagu</h2><div id="dsb-table-holder"><p style="color:rgba(255,255,255,.55);font-size:12px">Memuat jadual…</p></div>';
    rows.appendChild(sec);
    var load = function () {
      return MALZ_V6.searchMusic('Top Hits 2026', 'songs').then(function (r) { tableCache = r.songs || []; return tableCache; });
    };
    var draw = function () {
      var holder = gid('dsb-table-holder'); if (!holder || !tableCache) return;
      var list = tableCache.slice().sort(function (x, y) {
        var k = tableSort.key, d = tableSort.dir;
        if (k === 'dur') return (durSec(x.duration) - durSec(y.duration)) * d;
        return String(x[k] || '').localeCompare(String(y[k] || '')) * d;
      });
      holder.innerHTML = '<table class="dsb-table"><thead><tr>' +
        '<th data-sort="title">Tajuk ' + (tableSort.key === 'title' ? (tableSort.dir > 0 ? ' (naik)' : ' (turun)') : '') + '</th>' +
        '<th data-sort="artist">Artis ' + (tableSort.key === 'artist' ? (tableSort.dir > 0 ? ' (naik)' : ' (turun)') : '') + '</th>' +
        '<th data-sort="dur">Tempoh ' + (tableSort.key === 'dur' ? (tableSort.dir > 0 ? ' (naik)' : ' (turun)') : '') + '</th><th></th></tr></thead><tbody>' +
        list.slice(0, 30).map(function (t, i) {
          return '<tr data-i="' + i + '"><td><span class="tt"><img loading="lazy" alt="" src="' + esc(t.cover || '') + '"><b>' + esc(t.title || '') + '</b></span></td><td>' + esc(t.artist || '') + '</td><td>' + esc(t.duration || '—') + '</td><td>' + icon('play', 12) + '</td></tr>';
        }).join('') + '</tbody></table>';
      holder.querySelector('thead').addEventListener('click', function (e) {
        var th = e.target.closest('[data-sort]'); if (!th) return;
        var k = th.getAttribute('data-sort');
        if (tableSort.key === k) tableSort.dir *= -1; else { tableSort.key = k; tableSort.dir = 1; }
        draw();
      });
      holder.querySelector('tbody').addEventListener('click', function (e) {
        var tr = e.target.closest('tr[data-i]'); if (!tr) return;
        var orig = tableCache; // play in displayed sorted order
        var sorted = list;
        if (window.Player) Player.playIndex(sorted, parseInt(tr.getAttribute('data-i'), 10), 'dsb-table');
      });
    };
    load().then(draw).catch(function () { var h2 = gid('dsb-table-holder'); if (h2) h2.innerHTML = '<p style="color:rgba(255,255,255,.55);font-size:12px">Jadual tidak dapat dimuatkan sekarang.</p>'; });
  }

  /* ===== top search ===== */
  function injectTopSearch() {
    var inn = document.querySelector('.nav-in'); if (!inn || gid('dsb-topsearch')) return;
    var d = document.createElement('label');
    d.className = 'dsb-topsearch'; d.id = 'dsb-topsearch';
    d.innerHTML = icon('search', 16) + '<input id="dsb-top-input" type="search" placeholder="Cari lagu, artis, album… (Ctrl+K)" aria-label="Carian global">';
    var right = inn.querySelector('.nav-right');
    if (right) inn.insertBefore(d, right); else inn.appendChild(d);
    var inp = gid('dsb-top-input');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') openSearchWith(inp.value.trim()); });
  }

  /* ===== context menu + drag-drop + multi-select ===== */
  function cardTrack(card) {
    if (!card) return null;
    var vid = card.getAttribute('data-track-id') || '';
    var title = (card.querySelector('.spotify-card-title, .search-card-title, .song-meta b, b') || {}).textContent || '';
    var artist = (card.querySelector('.spotify-card-artist, .search-card-sub, .song-meta span') || {}).textContent || '';
    var img = card.querySelector('img');
    var cover = img ? (img.currentSrc || img.src || '') : '';
    if (!vid) {
      var m = card.innerHTML.match(/videoId["']?\s*[:=]\s*["']([A-Za-z0-9_-]{6,})/) || card.innerHTML.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
      if (m) vid = m[1];
    }
    if (!title && !vid) return null;
    return { videoId: vid, id: vid, title: title.trim(), artist: artist.trim(), cover: cover };
  }
  var selSet = new Set();
  function updateSelbar() {
    var bar = gid('dsb-selbar'); if (!bar) return;
    bar.classList.toggle('open', selSet.size > 0);
    var c = gid('dsb-sel-count'); if (c) c.textContent = selSet.size + ' dipilih';
  }
  function buildSelbar() {
    if (gid('dsb-selbar')) return;
    var bar = document.createElement('div'); bar.id = 'dsb-selbar';
    bar.innerHTML = '<span id="dsb-sel-count">0 dipilih</span><button type="button" id="dsb-sel-play">Main</button><button type="button" class="ghost" id="dsb-sel-queue">+ Antrian</button><button type="button" class="ghost" id="dsb-sel-clear">Kosongkan</button>';
    document.body.appendChild(bar);
    gid('dsb-sel-play').onclick = function () { var list = Array.from(selSet); if (list.length && window.Player) Player.playIndex(list, 0, 'dsb-multi'); };
    gid('dsb-sel-queue').onclick = function () { var S = window.S; if (!S) return; S.pl = (S.pl || []).concat(Array.from(selSet)); if (window.MALZ_V6 && MALZ_V6.persistQueue) MALZ_V6.persistQueue(); toast(Array.from(selSet).length + ' lagu ditambah ke antrian'); };
    gid('dsb-sel-clear').onclick = function () { selSet.clear(); document.querySelectorAll('.dsb-sel').forEach(function (e) { e.classList.remove('dsb-sel'); }); updateSelbar(); };
  }
  function buildCtx() {
    if (gid('dsb-ctx')) return;
    var m = document.createElement('div'); m.id = 'dsb-ctx'; m.setAttribute('role', 'menu');
    document.body.appendChild(m);
  }
  function closeCtx() { var m = gid('dsb-ctx'); if (m) m.classList.remove('open'); }
  function openCtx(x, y, track) {
    buildCtx();
    var m = gid('dsb-ctx');
    m.innerHTML = '';
    var items = [
      ['play', 'Main', function () { if (window.Player) Player.playIndex([track], 0, 'ctx'); }],
      ['queue', 'Tambah ke antrian', function () { if (window.MALZ_V6 && MALZ_V6.execTool) MALZ_V6.execTool('addToQueue', { videoId: track.videoId }, [track]).then(function (r) { toast(r.ok ? 'Ditambah ke antrian' : 'Gagal tambah'); }); }],
      ['lyrics', 'Buka lirik', function () { if (window.Player) Player.playIndex([track], 0, 'ctx'); toggleRight('lyrics'); }],
      ['share', 'Kongsi', function () { if (window.MALZ_V6 && MALZ_V6.openShare) MALZ_V6.openShare('song', track); }]
    ];
    items.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = icon(it[0], 16) + '<span>' + it[1] + '</span>';
      b.onclick = function () { closeCtx(); it[2](); };
      m.appendChild(b);
    });
    m.classList.add('open');
    var r = m.getBoundingClientRect();
    m.style.left = Math.min(x, window.innerWidth - r.width - 12) + 'px';
    m.style.top = Math.min(y, window.innerHeight - r.height - 12) + 'px';
  }
  function wireDesktopInteractions() {
    buildCtx(); buildSelbar();
    document.addEventListener('click', function (e) {
      if (!isDesktop()) return;
      if (!e.target.closest('#dsb-ctx')) closeCtx();
      if ((e.ctrlKey || e.metaKey) && !e.target.closest('a,button,input,textarea,select')) {
        var card = e.target.closest('.spotify-card,.song-card,.search-card,.ai-card,.dsb-table tbody tr');
        if (card) {
          e.preventDefault();
          var t = cardTrack(card) || (card.querySelector && null);
          if (card.tagName === 'TR') { var i = parseInt(card.getAttribute('data-i') || '0', 10); /* table handled by its own click */ }
          if (t && t.videoId) {
            if (selSet.has(t.videoId)) { selSet.delete(t.videoId); card.classList.remove('dsb-sel'); }
            else { selSet.add(t.videoId); card.classList.add('dsb-sel'); }
            // store full track objects keyed by vid in a map via dataset cache
            selSet._map = selSet._map || new Map();
            if (selSet.has(t.videoId)) selSet._map.set(t.videoId, t); else selSet._map.delete(t.videoId);
            // selbar play uses values: monkey-adjust by storing objects list
            updateSelbar();
          }
        }
      }
    });
    // selbar list conversion: wrap play handlers to use map values
    var origPlay = gid('dsb-sel-play').onclick;
    gid('dsb-sel-play').onclick = function () { var list = selSet._map ? Array.from(selSet._map.values()) : Array.from(selSet); if (list.length && window.Player) Player.playIndex(list, 0, 'dsb-multi'); };
    gid('dsb-sel-queue').onclick = function () { var S = window.S; if (!S) return; var list = selSet._map ? Array.from(selSet._map.values()) : Array.from(selSet); S.pl = (S.pl || []).concat(list); if (window.MALZ_V6 && MALZ_V6.persistQueue) MALZ_V6.persistQueue(); toast(list.length + ' lagu ditambah ke antrian'); };

    document.addEventListener('contextmenu', function (e) {
      if (!isDesktop()) return;
      var card = e.target.closest('.spotify-card,.song-card,.search-card,.ai-card');
      if (!card) return;
      var t = cardTrack(card);
      if (!t || !t.videoId) return;
      e.preventDefault();
      openCtx(e.clientX, e.clientY, t);
    });
    // drag source
    document.addEventListener('dragstart', function (e) {
      if (!isDesktop()) return;
      var card = e.target.closest('.spotify-card,.song-card,.search-card,.dsb-table tbody tr');
      if (!card) return;
      var t = cardTrack(card);
      if (!t) return;
      try { e.dataTransfer.setData('text/plain', JSON.stringify(t)); e.dataTransfer.effectAllowed = 'copy'; } catch (err) {}
    });
    // drop targets: library playlist cards + sidebar Playlists
    document.addEventListener('dragover', function (e) {
      if (!isDesktop()) return;
      if (e.target.closest('#view-library .search-card, [data-action="playlists"]')) e.preventDefault();
    });
    document.addEventListener('drop', function (e) {
      if (!isDesktop()) return;
      var card = e.target.closest('#view-library .search-card');
      var onPlaylists = e.target.closest('[data-action="playlists"]');
      if (!card && !onPlaylists) return;
      e.preventDefault();
      var data = null;
      try { data = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (err) {}
      if (!data || !data.videoId) return;
      if (onPlaylists) { if (window.App) App.switch('library'); toast('Buka playlist, kemudian lepas lagu pada kad playlist'); return; }
      var cards = Array.from(document.querySelectorAll('#library-list .search-card'));
      var idx = cards.indexOf(card);
      if (idx < 0 || typeof getUserPlaylists !== 'function') return;
      var pls = getUserPlaylists(); var p = pls[idx]; if (!p) return;
      p.songs = p.songs || [];
      if (!p.songs.some(function (s) { return (s.videoId || s.id) === data.videoId; })) {
        p.songs.push({ videoId: data.videoId, id: data.videoId, title: data.title || '', artist: data.artist || '', cover: data.cover || '' });
        if (typeof saveUserPlaylists === 'function') saveUserPlaylists(pls);
        toast('Ditambah ke "' + p.name + '"');
        if (window.Library && Library.render) Library.render();
      } else toast('Lagu sudah ada dalam playlist ini');
    });
    // make cards draggable on desktop (observed)
    var markDraggable = function () {
      if (!isDesktop()) return;
      document.querySelectorAll('.spotify-card,.song-card,.search-card').forEach(function (c) { if (!c.draggable) c.draggable = true; });
    };
    markDraggable();
    new MutationObserver(markDraggable).observe(document.body, { childList: true, subtree: true });
  }

  /* ===== resize handles ===== */
  function dragVar(handle, varName, min, max, base) {
    if (!handle) return;
    handle.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var startX = e.clientX, startW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(varName)) || base;
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      var mv = function (ev) {
        var delta = ev.clientX - startX;
        var isRight = varName === '--dsb-rw';
        var nw = Math.max(min, Math.min(max, isRight ? startW - delta : startW + delta));
        document.documentElement.style.setProperty(varName, nw + 'px');
      };
      var up = function () {
        handle.removeEventListener('pointermove', mv);
        handle.removeEventListener('pointerup', up);
        var v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
        try { localStorage.setItem(varName === '--dsb-w' ? 'malz_dsb_w' : 'malz_dsb_rw', v); } catch (err) {}
      };
      handle.addEventListener('pointermove', mv);
      handle.addEventListener('pointerup', up);
    });
  }

  /* ===== PiP ===== */
  function openPiP() {
    if (!('documentPictureInPicture' in window)) return;
    window.documentPictureInPicture.requestWindow({ width: 340, height: 230 }).then(function (pip) {
      var S = window.S || {}, ct = S.ct || {};
      pip.document.body.style.cssText = 'margin:0;background:#070b1c;color:#fff;font-family:system-ui;padding:16px;';
      pip.document.body.innerHTML = '<img alt="" src="' + esc(ct.cover || '') + '" style="width:56px;height:56px;border-radius:12px;object-fit:cover">' +
        '<div style="font-weight:800;margin:8px 0 2px;">' + esc(ct.title || 'MALZ-MUSIFY') + '</div><div style="opacity:.6;font-size:12px;">' + esc(ct.artist || '') + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;"><button id="pip-play" style="width:42px;height:42px;border-radius:50%;background:#fff;border:none;cursor:pointer;font-size:11px;font-weight:800;">Play</button><button id="pip-next" style="width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;border:none;cursor:pointer;font-size:11px;font-weight:800;">Next</button></div>';
      var pb = pip.document.getElementById('pip-play'), nb = pip.document.getElementById('pip-next');
      if (pb) pb.onclick = function () { if (window.Player) Player.toggle(); };
      if (nb) nb.onclick = function () { if (window.Player) Player.next(); };
    }).catch(function () { toast('Picture-in-picture tidak tersedia'); });
  }

  /* ===== keyboard ===== */
  function wireKeyboard() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeCtx();
        if (gid('ai-ws') && gid('ai-ws').classList.contains('open')) { if (window.MALZ_AI_WS) MALZ_AI_WS.close(); }
        else if (document.body.classList.contains('dsb-right-open')) toggleRight(null);
        else if (window.MALZ_V6 && MALZ_V6.closeSheets) MALZ_V6.closeSheets();
        return;
      }
      var t = (e.target === document ? document.activeElement : e.target) || document.body;
      var typing = t && t.matches && t.matches('input,textarea,select,[contenteditable="true"]');
      var mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (isDesktop()) { var ti = gid('dsb-top-input'); if (ti) ti.focus(); }
        else { if (window.App) App.switch('search'); setTimeout(function () { var si = gid('search-input'); if (si) si.focus(); }, 250); }
        return;
      }
      if (mod && (e.key === 'm' || e.key === 'M') || (e.altKey && (e.key === 'a' || e.key === 'A'))) {
        e.preventDefault();
        var ws = gid('ai-ws');
        if (ws && ws.classList.contains('open')) { if (window.MALZ_AI_WS) MALZ_AI_WS.close(); }
        else openAIWorkspace(isDesktop());
        return;
      }
      if ((mod && (e.key === 'l' || e.key === 'L')) || (e.altKey && (e.key === 'l' || e.key === 'L'))) {
        if (isDesktop()) { e.preventDefault(); toggleRight('lyrics'); if (window.Player) Player.updateLyricsHighlight && AU() && Player.updateLyricsHighlight(AU().currentTime || 0); }
        return;
      }
      if (typing) return;
      var a = AU();
      var inPlayer = t && (t.closest && t.closest('#dsb-player'));
      if (e.code === 'Space' && (t === document.body || inPlayer)) { e.preventDefault(); if (window.Player) Player.toggle(); return; }
      if (inPlayer || document.activeElement === gid('dsb-seek') || document.activeElement === gid('dsb-player')) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          if (!a) return;
          e.preventDefault();
          if (e.shiftKey) { if (window.Player) Player.setVolume(((a.volume || 0) + (e.key === 'ArrowRight' ? 0.05 : -0.05)) * 100); }
          else { try { a.currentTime = Math.max(0, Math.min(a.duration || 0, a.currentTime + (e.key === 'ArrowRight' ? 10 : -10))); } catch (err) {} }
        }
      }
    });
  }

  /* ===== AI dock button injected into workspace header ===== */
  function injectAiDockBtn() {
    var head = document.querySelector('#ai-ws .ai-head');
    if (!head || gid('ai-dock-toggle')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ai-icobtn'; b.id = 'ai-dock-toggle';
    b.setAttribute('aria-label', 'Mod split skrin desktop'); b.title = 'Split skrin (desktop)';
    b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></svg>';
    b.onclick = function () {
      var ws = gid('ai-ws');
      if (!ws || !isDesktop()) return;
      ws.classList.toggle('ai-docked');
    };
    var close = gid('ai-close');
    if (close) head.insertBefore(b, close); else head.appendChild(b);
    var panel = gid('ai-panel');
    if (panel && !gid('ai-dock-resize')) {
      var rz = document.createElement('div'); rz.id = 'ai-dock-resize';
      panel.style.position = 'relative'; panel.appendChild(rz);
      dragVar(rz, '--dsb-rw', 360, 720, 420);
    }
  }

  /* ===== boot ===== */
  function applyPrefs() {
    try {
      var w = localStorage.getItem('malz_dsb_w');
      if (w) document.documentElement.style.setProperty('--dsb-w', w);
      var rw = localStorage.getItem('malz_dsb_rw');
      if (rw) document.documentElement.style.setProperty('--dsb-rw', rw);
      if (localStorage.getItem('malz_dsb_compact') === '1') document.body.classList.add('dsb-compact');
      var perf = localStorage.getItem('malz_perf_low');
      var autoLow = (navigator.deviceMemory && navigator.deviceMemory <= 3) || ((navigator.hardwareConcurrency || 4) <= 2) || reducedMotion();
      if (perf === '1' || (perf === null && autoLow)) document.body.classList.add('perf-low');
    } catch (e) {}
  }
  function reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function boot() {
    applyPrefs();
    buildPlayer(); buildRight(); injectTopSearch(); injectTable(); wireDesktopInteractions(); wireKeyboard();
    document.querySelectorAll('[data-action]').forEach(function (b) {
      b.addEventListener('click', function () { sidebarAction(b.getAttribute('data-action')); });
    });
    var col = gid('dsb-collapse');
    if (col) col.onclick = function () {
      var on = document.body.classList.toggle('dsb-compact');
      try { localStorage.setItem('malz_dsb_compact', on ? '1' : '0'); } catch (e) {}
      col.innerHTML = icon(on ? 'expand' : 'collapse') + '<span>' + (on ? 'Kembangkan' : 'Ciutkan') + '</span>';
    };
    if (document.body.classList.contains('dsb-compact') && col) col.innerHTML = icon('expand') + '<span>Kembangkan</span>';
    var perfBtn = gid('dsb-perf');
    if (perfBtn) perfBtn.onclick = function () {
      var on = document.body.classList.toggle('perf-low');
      try { localStorage.setItem('malz_perf_low', on ? '1' : '0'); } catch (e) {}
      toast(on ? 'Mod grafik rendah aktif' : 'Mod grafik penuh aktif');
    };
    dragVar(gid('dsb-resize'), '--dsb-w', 210, 340, 248);
    dragVar(gid('dsb-rresize'), '--dsb-rw', 300, 520, 360);
    paintRight();
    var tries = 0;
    var iv = setInterval(function () {
      injectTable(); injectAiDockBtn();
      if (++tries > 30) clearInterval(iv);
    }, 800);
    new MutationObserver(function () { injectAiDockBtn(); injectTable(); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', function () { if (!isDesktop()) { document.body.classList.remove('dsb-right-open'); } injectTable(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.MALZ_DSB = { toggleRight: toggleRight, paintRight: paintRight, sidebarAction: sidebarAction };
})();
