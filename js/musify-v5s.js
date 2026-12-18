(function () {
  'use strict';
  /* MALZ MUSIFY V5.0 — playback state persistence across page loads.
     Within the SPA the single <audio id="audio"> already persists (player2.js).
     This layer saves {queue,index,position} and restores it PAUSED after a
     full reload (e.g. /music/ -> /music/profile/) so the mini-player shows
     the track at the saved position; resume needs a user tap (autoplay rules). */
  var KEY = 'malz_mv5_player_state';
  var MAX_AGE_MS = 7 * 24 * 3600 * 1000;

  function audioEl() {
    return document.getElementById('audio') || document.querySelector('audio');
  }
  function minTrack(t) {
    return {
      videoId: t.videoId || t.id || '', id: t.videoId || t.id || '',
      title: t.title || '', artist: t.artist || '', cover: t.cover || '',
      artistId: t.artistId || '', ytUrl: t.ytUrl || ''
    };
  }
  function save() {
    try {
      var S = window.S;
      if (!S || !S.pl || !S.pl.length || !S.ct) return;
      var au = audioEl();
      if (!au || !au.src) return;
      /* Don't overwrite a good saved position with the just-restored 0 while
         the stream is still loading after a reload. */
      if (au.currentTime < 0.5) {
        try {
          var prev = JSON.parse(localStorage.getItem(KEY) || 'null');
          var prevVid = prev && prev.pl && prev.pl[prev.pi || 0] &&
            (prev.pl[prev.pi || 0].videoId || prev.pl[prev.pi || 0].id);
          if (prev && prev.t > 2 && prevVid === (S.ct.videoId || S.ct.id) &&
              (Date.now() - (prev.at || 0) < 120000)) return;
        } catch (e) {}
      }
      var state = {
        pl: S.pl.map(minTrack),
        pi: (typeof S.pi === 'number' ? S.pi : 0),
        t: au && isFinite(au.currentTime) ? au.currentTime : 0,
        sh: !!S.isShuffle,
        rm: S.rm || 'off',
        at: Date.now()
      };
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }
  function restore() {
    try {
      if (!window.Player || typeof Player.playIndex !== 'function') return;
      if (window.S && window.S.ct) return; /* something already loaded this page-load */
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
      if (!raw || !raw.pl || !raw.pl.length || !raw.pl[raw.pi || 0]) return;
      if (raw.at && (Date.now() - raw.at > MAX_AGE_MS)) return;
      var target = (typeof raw.t === 'number' && raw.t > 0) ? raw.t : 0;
      /* Enforce paused-at-position until settled AND stable: the player loader
         may swap audio.src (proxy -> stream) and call play() asynchronously,
         each swap resets currentTime to 0. Never pause while a play() call is
         still pending (loader aborts and clears src) — only pause once the
         'playing' event confirms playback actually started for this src.
         Settled = paused at target, src unchanged for 2s. Hard stop ~30s. */
      var lastSrc = '', lastSrcAt = 0, playSeenFor = '', done = false, iv = null;
      function enforce(fromPlaying) {
        if (done) return true;
        var au = audioEl();
        if (!au || !au.src) return false;
        var now = Date.now();
        if (au.src !== lastSrc) { lastSrc = au.src; lastSrcAt = now; }
        var canSeek = target > 0 && au.readyState >= 1;
        if (fromPlaying) playSeenFor = au.src;
        if (canSeek && Math.abs(au.currentTime - target) > 2.5) {
          try { au.currentTime = target; } catch (e) {}
        }
        if (!au.paused && playSeenFor === au.src) {
          try { au.pause(); } catch (e) {}
        }
        return au.paused && playSeenFor === au.src &&
          (!canSeek || Math.abs(au.currentTime - target) <= 2.5) &&
          (now - lastSrcAt >= 2000);
      }
      var pre = audioEl();
      function finish() {
        if (done) return;
        done = true;
        if (iv) clearInterval(iv);
        if (pre) {
          pre.removeEventListener('playing', onPlaying);
          pre.removeEventListener('loadedmetadata', onLoadedMeta);
        }
      }
      function onPlaying() {
        if (done) return;
        var au = audioEl();
        if (!au) return;
        var ua = navigator.userActivation;
        /* A user-initiated play after the queued restore must never be paused. */
        if ((ua && ua.isActive) || playSeenFor === au.src) { finish(); return; }
        enforce(true);
      }
      function onLoadedMeta() { enforce(false); }
      if (pre) {
        pre.addEventListener('playing', onPlaying);
        pre.addEventListener('loadedmetadata', onLoadedMeta);
      }
      Player.playIndex(raw.pl, raw.pi || 0, 'mv5-restore');
      /* restore shuffle/repeat flags without toast spam (set state directly) */
      try {
        if (window.S) {
          if (typeof raw.sh === 'boolean' && !!S.isShuffle !== raw.sh) {
            S.isShuffle = raw.sh;
            if (Player.updateShuffleUI) Player.updateShuffleUI();
          }
          if (raw.rm && S.rm !== raw.rm) {
            S.rm = raw.rm;
            if (Player.updateRepeatUI) Player.updateRepeatUI();
          }
        }
      } catch (e) {}
      var tries = 0;
      iv = setInterval(function () {
        tries++;
        if (enforce()) { finish(); return; }
        if (tries > 120) finish();
      }, 250);
    } catch (e) {}
  }

  /* Test/debug handle (harmless in production): lets QA trigger/inspect saving. */
  window.MALZ_MV5 = { saveNow: save, restoreNow: restore, KEY: KEY };

  /* Measured bottom padding: real stacked height of nav + player bars so the
     last content can always scroll clear (replaces guessed constants). */
  function measure() {
    try {
      var vh = window.innerHeight || 0;
      var pad = 16;
      var nav = document.getElementById('v5-nav');
      if (nav) {
        var nr = nav.getBoundingClientRect();
        var cs = getComputedStyle(nav);
        /* mobile/tablet bottom bar only: horizontal bar ~64px tall.
           Desktop rail is vertical (248px wide, ~full height) — exclude it. */
        if (cs.display !== 'none' && nr.height > 20 && nr.height < 140 && nr.width > 200 && nr.bottom > vh - 90) {
          pad += nr.height + Math.max(0, vh - nr.bottom);
        }
      }
      var barH = 0;
      ['mini-player', 'dsb-player'].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var r = el.getBoundingClientRect();
        if (r.height > 0 && getComputedStyle(el).display !== 'none' && r.top < vh && r.bottom > 0) {
          barH = Math.max(barH, r.height + 10);
        }
      });
      pad += barH;
      document.documentElement.style.setProperty('--mv5-bottom-pad', pad + 'px');
      /* Search lives inside #main-area, which production already pads
         (v5.css 190/275px !important + home-premium --hp-* space). Only add
         the shortfall so we don't double-count into a huge blank tail. */
      var main = document.getElementById('main-area');
      var mainPad = main ? (parseFloat(getComputedStyle(main).paddingBottom) || 0) : 0;
      var searchPad = Math.max(24, pad - mainPad);
      document.documentElement.style.setProperty('--mv5-search-bottom-pad', searchPad + 'px');
    } catch (e) {}
  }
  window.addEventListener('resize', measure);
  setInterval(measure, 2000);

  setInterval(save, 3000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) save();
  });
  window.addEventListener('pagehide', save);

  /* Mini-player tint: mirror current cover into --mv5-mini-cover for the
     blurred cover-gradient bar defined in musify-v5.css. */
  function tint() {
    try {
      var c = document.getElementById('mini-cover');
      if (!c) return;
      var src = c.getAttribute && c.getAttribute('src');
      if (src) {
        document.documentElement.style.setProperty(
          '--mv5-mini-cover', 'url("' + String(src).replace(/"/g, '') + '")');
      }
    } catch (e) {}
  }
  function watchTint() {
    var c = document.getElementById('mini-cover');
    tint();
    if (!c || !window.MutationObserver) return;
    new MutationObserver(tint).observe(c, { attributes: true, attributeFilter: ['src'] });
  }

  window.addEventListener('load', function () {
    watchTint();
    measure();
    setTimeout(restore, 600);
  });
})();
