/* MALZ MUSIFY — resilient audio layer (additive, no UI redesign).
 * Adds: explicit playback state machine, buffering spinner state, stall watchdog,
 * automatic recovery with capped exponential backoff, offline/reconnect handling,
 * buffered-range indicator, session resume and next-track warming.
 * Loaded after player2p.js. It never creates a second <audio> element.
 */
(function () {
  'use strict';

  if (!window.Player || !window.S) return;
  var P = window.Player;
  var S = window.S;

  function gid(id) { return document.getElementById(id); }
  function now() { return Date.now(); }
  function toast(msg) {
    if (window.App && App.toast) App.toast(msg);
  }
  function trackKey(t) {
    if (!t) return '';
    return t.provider === 'community' ? ('c:' + t.id) : (t.videoId || t.id || '');
  }

  var RETRY_DELAYS = [1000, 2000, 4000, 8000, 16000];
  var ST = {
    name: 'IDLE',
    intent: false,
    manual: false,
    retry: 0,
    timer: null,
    recovering: false,
    transitioning: false,
    seeking: false,
    seekUntil: 0,
    lastT: 0,
    lastMove: 0,
    track: '',
    restored: false,
    off: false,
    bufTimer: 0
  };
  P.audioState = ST;

  function setState(name) {
    if (ST.name === name) return;
    ST.name = name;
    try { document.body.setAttribute('data-audio-state', name.toLowerCase()); } catch (e) {}
  }

  function showBuffering(on) {
    var au = gid('audio');
    if (!au) return;
    if (on) {
      S.il = true;
      if (ST.intent) S.ip = true;
      P.updateUI();
    } else {
      S.il = false;
      P.updateUI();
    }
  }

  function ensureRetryButton() {
    var b = gid('malz-audio-retry');
    if (b) return b;
    b = document.createElement('button');
    b.id = 'malz-audio-retry';
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg><span>Cuba Semula</span>';
    b.style.cssText = 'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:9600;display:none;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:1px solid var(--border-strong,rgba(255,255,255,.25));background:var(--surface,rgba(20,20,20,.92));color:var(--text,#fff);font:600 13px/1 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)';
    b.querySelector('svg').style.cssText = 'width:16px;height:16px';
    b.onclick = function () {
      b.style.display = 'none';
      ST.retry = 0;
      ST.manual = false;
      ST.intent = true;
      ST.lastMove = now();
      recover('manual');
    };
    document.body.appendChild(b);
    return b;
  }
  function showRetry(on) {
    var b = ensureRetryButton();
    b.style.display = on ? 'flex' : 'none';
  }

  function cancelRecovery() {
    if (ST.timer) { clearTimeout(ST.timer); ST.timer = null; }
    ST.recovering = false;
    showRetry(false);
  }

  function giveUp() {
    if (ST.timer) { clearTimeout(ST.timer); ST.timer = null; }
    ST.recovering = false;
    ST.intent = false;
    showBuffering(false);
    S.ip = false;
    S.il = false;
    P.updateUI();
    setState('ERROR');
    showRetry(true);
  }

  /* Reload the same track at the last position, with a fresh URL when needed. */
  function reloadAt(pos, fresh) {
    var au = gid('audio');
    var track = S.ct;
    if (!au || !track) return;
    if (ST.intent === false) return;
    var key = trackKey(track);
    if (!key) return;

    var url;
    if (track.provider === 'community') {
      url = '/music/studio-api.php?action=audio&id=' + encodeURIComponent(track.id) + '&r=' + now();
    } else {
      url = (window.MALZ_CONFIG ? MALZ_CONFIG.base : '/music') + '/audio?id=' + encodeURIComponent(key) + '&r=' + now() + (fresh ? '&fresh=1' : '');
    }

    ST.recovering = true;
    setState('RECOVERING');
    showBuffering(true);

    try { au.pause(); } catch (e) {}
    au.src = url;
    try { au.playbackRate = S.rate || 1; } catch (e) {}
    au.load();

    var settled = false;
    function restore() {
      if (settled) return;
      settled = true;
      if (S.ct !== track) return;
      try {
        if (pos > 0 && isFinite(pos) && au.duration && pos < au.duration - 0.4) au.currentTime = pos;
      } catch (e) {}
      var p = au.play();
      if (p && p.then) {
        p.then(function () {
          if (S.ct !== track) return;
          ST.recovering = false;
          ST.manual = false;
          ST.lastMove = now();
          ST.lastT = au.currentTime || pos;
          setState('PLAYING');
          showBuffering(false);
        }).catch(function (e) {
          if (S.ct !== track) return;
          ST.recovering = false;
          showBuffering(false);
          if (e && e.name === 'NotAllowedError') {
            ST.intent = false;
            S.ip = false;
            P.updateUI();
            setState('PAUSED');
            toast('Tekan Play untuk sambung');
          } else {
            scheduleRecovery('play-rejected');
          }
        });
      }
    }

    au.addEventListener('loadedmetadata', restore, { once: true });
    au.addEventListener('canplay', restore, { once: true });
    setTimeout(function () {
      if (!settled && S.ct === track) {
        if (au.readyState >= 1) restore();
        else scheduleRecovery('no-metadata');
      }
    }, 9000);
  }

  function scheduleRecovery(reason) {
    if (!ST.intent || !S.ct) return;
    if (ST.timer) return;
    if (ST.retry >= RETRY_DELAYS.length) { giveUp(); return; }
    var delay = RETRY_DELAYS[ST.retry];
    var attempt = ST.retry;
    ST.retry++;
    if (ST.timer) clearTimeout(ST.timer);
    ST.recovering = true;
    setState(ST.off ? 'RECOVERING' : 'RECOVERING');
    showBuffering(true);
    ST.timer = setTimeout(function () {
      ST.timer = null;
      if (!ST.intent || !S.ct) return;
      var au = gid('audio');
      var pos = au ? (au.currentTime || 0) : (S.pt || 0);
      if (!isFinite(pos) || pos < 0) pos = 0;
      var fresh = attempt >= 1 || ST.off || reason === 'online';
      reloadAt(pos, fresh);
    }, delay);
  }
  P.recoverAudio = function () { ST.retry = 0; ST.manual = false; ST.intent = true; ST.lastMove = now(); recover('api'); };

  function recover(reason) {
    if (!S.ct) return;
    var au = gid('audio');
    if (au && au.ended) return;
    if (!ST.intent) return;
    scheduleRecovery(reason);
  }

  /* ---------- patch failure handling: never auto-skip on a recoverable stall ---------- */
  var origHandleFail = P.handleFail;
  P.handleFail = function (track) {
    if (S.ct !== track) { if (origHandleFail) return origHandleFail.apply(P, arguments); return; }
    if (!ST.intent) {
      // user had stopped playback: surface the failure instead of silently skipping
      giveUp();
      return;
    }
    scheduleRecovery('error');
  };

  /* ---------- cancel recovery on explicit user intent ---------- */
  function cancelOnUser() {
    cancelRecovery();
    ST.retry = 0;
  }
  ['next', 'prev', 'playIndex'].forEach(function (m) {
    var orig = P[m];
    if (typeof orig !== 'function') return;
    P[m] = function () {
      // musify-v5s.js restores with playIndex then pauses asynchronously; this
      // layer owns reload restore (paused at position) so skip that path.
      if (m === 'playIndex' && arguments[2] === 'mv5-restore') return;
      cancelOnUser();
      ST.manual = false;
      ST.intent = true;
      return orig.apply(P, arguments);
    };
  });

  var origSeek = P.seek;
  P.seek = function (v) {
    cancelOnUser();
    ST.seeking = true;
    ST.seekUntil = now() + 1600;
    var au = gid('audio');
    try {
      if (au && au.duration && isFinite(au.duration)) {
        var t = (parseFloat(v) / 100) * au.duration;
        if (isFinite(t)) { au.currentTime = Math.max(0, Math.min(au.duration - 0.3, t)); S.pt = t; P.renderProgress(); }
      }
    } catch (e) {
      if (typeof origSeek === 'function') return origSeek.call(P, v);
    }
  };

  var origToggle = P.toggle;
  P.toggle = function () {
    var au = gid('audio');
    if (au && au.error && ST.name === 'ERROR') {
      ST.retry = 0; ST.manual = false; ST.intent = true; ST.lastMove = now();
      recover('toggle');
      return;
    }
    if (au && !au.paused) {
      ST.manual = true;
      ST.intent = false;
      cancelOnUser();
      setState('PAUSED');
      showBuffering(false);
    } else {
      ST.manual = false;
      ST.intent = true;
      ST.lastMove = now();
      showRetry(false);
    }
    return origToggle.apply(P, arguments);
  };

  var origLoad = P.load;
  P.load = function () {
    ST.transitioning = true;
    ST.retry = 0;
    ST.recovering = false;
    ST.manual = false;
    ST.intent = true;
    ST.lastT = 0;
    ST.lastMove = now();
    if (ST.timer) { clearTimeout(ST.timer); ST.timer = null; }
    showRetry(false);
    setState('LOADING');
    showBuffering(true);
    var out = origLoad.apply(P, arguments);
    setTimeout(function () { ST.transitioning = false; }, 400);
    return out;
  };

  /* ---------- buffered range indicator (played / buffered / remaining) ---------- */
  function ensureBufferedUI() {
    var mini = gid('mini-progress');
    if (mini && mini.parentNode && !gid('mini-buffered')) {
      var mb = document.createElement('i');
      mb.id = 'mini-buffered';
      mb.setAttribute('aria-hidden', 'true');
      mb.style.cssText = 'position:absolute;left:0;top:0;height:100%;width:0;background:rgba(255,255,255,.30);transition:width .35s linear;pointer-events:none';
      mini.parentNode.insertBefore(mb, mini);
    }
    var seek = gid('fp-seek');
    if (seek && seek.parentNode && !gid('fp-buffered-wrap')) {
      var wrap = document.createElement('div');
      wrap.id = 'fp-buffered-wrap';
      wrap.style.cssText = 'position:relative;flex:1;display:flex;min-width:0;align-items:center';
      seek.parentNode.insertBefore(wrap, seek);
      wrap.appendChild(seek);
      seek.style.flex = '1';
      seek.style.minWidth = '0';
      var fb = document.createElement('i');
      fb.id = 'fp-buffered';
      fb.setAttribute('aria-hidden', 'true');
      fb.style.cssText = 'position:absolute;left:0;right:0;bottom:-2px;height:3px;border-radius:2px;background:rgba(127,127,127,.35);pointer-events:none;overflow:hidden';
      var fbi = document.createElement('b');
      fbi.style.cssText = 'display:block;height:100%;width:0;background:rgba(255,255,255,.45);transition:width .35s linear';
      fb.appendChild(fbi);
      wrap.appendChild(fb);
      seek._malzBufFill = fbi;
    }
  }

  function bufferedPct(au) {
    if (!au || !au.duration || !au.buffered || !au.buffered.length) return 0;
    var t = au.currentTime || 0;
    var end = 0;
    for (var i = 0; i < au.buffered.length; i++) {
      if (au.buffered.start(i) <= t + 0.5 && au.buffered.end(i) >= t) { end = au.buffered.end(i); break; }
      if (au.buffered.end(i) > end) end = au.buffered.end(i);
    }
    return Math.max(0, Math.min(100, (end / au.duration) * 100));
  }
  function renderBuffered(au) {
    ensureBufferedUI();
    var pct = bufferedPct(au) + '%';
    var m = gid('mini-buffered');
    if (m && m.style.width !== pct) m.style.width = pct;
    var s = gid('fp-seek');
    if (s && s._malzBufFill) s._malzBufFill.style.width = pct;
  }

  /* ---------- session state ---------- */
  var RESUME_KEY = 'malz_playback_state_v2';
  function saveState() {
    try {
      var au = gid('audio');
      if (!S.ct) return;
      var payload = {
        v: 2,
        t: S.ct,
        pl: (S.pl || []).slice(0, 80),
        pi: S.pi,
        pt: au ? (au.currentTime || 0) : (S.pt || 0),
        vol: S.vol,
        rate: S.rate,
        sh: S.isShuffle,
        rm: S.rm,
        intent: !!ST.intent,
        ts: now()
      };
      sessionStorage.setItem(RESUME_KEY, JSON.stringify(payload));
    } catch (e) {}
  }
  window.addEventListener('pagehide', saveState);
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveState(); });
  setInterval(saveState, 5000);

  function restoreSession() {
    if (ST.restored) return;
    ST.restored = true;
    if (S.ct) return;
    if (window.__MALZ_DEEPLINK__ && window.__MALZ_DEEPLINK__.type === 'song') return;
    var raw = '';
    try { raw = sessionStorage.getItem(RESUME_KEY) || ''; } catch (e) {}
    var d = null;
    if (raw) {
      try { d = JSON.parse(raw); } catch (e) { d = null; }
    }
    if (!d) {
      // one-time import of the legacy key so upgrading users keep their spot
      try {
        var leg = JSON.parse(localStorage.getItem('malz_mv5_player_state') || 'null');
        if (leg && leg.pl && leg.pl.length && leg.pl[leg.pi || 0]) {
          d = { v: 2, t: leg.pl[leg.pi || 0], pl: leg.pl, pi: leg.pi || 0, pt: leg.t || 0, vol: S.vol, rate: S.rate, sh: !!leg.sh, rm: leg.rm, intent: true, ts: leg.at || now() };
        }
      } catch (e) {}
    }
    if (!d || d.v !== 2 || !d.t) return;
    if (!d.ts || (now() - d.ts) > 6 * 3600 * 1000) return;
    if (!d.pl || !d.pl.length) return;

    var pos = Math.max(0, d.pt || 0);
    var key = trackKey(d.t);
    if (!key) return;
    S.pl = d.pl;
    S.pi = typeof d.pi === 'number' ? d.pi : 0;
    if (typeof d.vol === 'number') { S.vol = d.vol; S.lastVol = d.vol > 0 ? d.vol : S.lastVol; }
    if (typeof d.rate === 'number') S.rate = d.rate;
    S.isShuffle = !!d.sh;
    if (d.rm) S.rm = d.rm;
    S.ct = d.t;
    S.pt = pos;
    S.pd = 0;
    S.ip = false;
    S.il = false;
    ST.intent = false;
    ST.manual = true;
    ST.recovering = false;
    setState('PAUSED');

    var au = gid('audio');
    if (!au) return;
    au.volume = S.vol;
    try { au.playbackRate = S.rate; } catch (e) {}
    var url = d.t.provider === 'community'
      ? '/music/studio-api.php?action=audio&id=' + encodeURIComponent(d.t.id)
      : (window.MALZ_CONFIG ? MALZ_CONFIG.base : '/music') + '/audio?id=' + encodeURIComponent(key);
    // Load metadata only: never force autoplay on restore.
    au.preload = 'metadata';
    au.src = url;
    try { au.load(); } catch (e) {}

    function applyPos() {
      try {
        if (pos > 0 && au.duration && isFinite(au.duration) && pos < au.duration - 0.4) au.currentTime = pos;
      } catch (e) {}
      S.pt = au.currentTime || pos;
      S.pd = au.duration || 0;
      P.renderProgress();
      P.updateUI();
    }
    au.addEventListener('loadedmetadata', applyPos, { once: true });
    au.addEventListener('canplay', applyPos, { once: true });
    setTimeout(applyPos, 2500);

    if (window.MP && MP.update) { try { MP.update(d.t); } catch (e) {} }
    P.updateUI();
    P.renderProgress();
    setTimeout(function () {
      if (au && au.paused && !au.error) toast('Sesi dipulihkan — tekan Play untuk sambung');
    }, 2500);
  }

  /* ---------- watchdog ---------- */
  function tick() {
    var au = gid('audio');
    if (!au) return;
    ensureBufferedUI();
    renderBuffered(au);

    var t = au.currentTime || 0;
    if (Math.abs(t - ST.lastT) > 0.2) {
      ST.lastT = t;
      ST.lastMove = now();
      if (ST.name === 'BUFFERING' || ST.name === 'RECOVERING') {
        ST.recovering = false;
        setState('PLAYING');
        showBuffering(false);
      }
    }

    if (ST.seeking) {
      if (now() > ST.seekUntil) { ST.seeking = false; ST.lastMove = now(); ST.lastT = t; }
      return;
    }

    if (ST.intent && !au.paused && !au.ended) {
      var still = now() - ST.lastMove;
      if (still > 3000 && au.readyState < 3 && ST.name !== 'BUFFERING' && ST.name !== 'RECOVERING') {
        setState('BUFFERING');
        showBuffering(true);
      }
      // A seek into an unbuffered region legitimately waits on the network.
      // Only treat it as stalled after a long grace period, and never abort
      // an in-flight download just because timeupdate paused.
      var stallLimit = (ST.name === 'BUFFERING' || ST.name === 'SEEKING') ? 60000 : 12000;
      if (still > stallLimit && ST.name !== 'RECOVERING' && (!au.networkState || au.networkState === 3 || still > 90000)) {
        recover('stalled');
      }
      if (ST.name === 'PLAYING') {
        S.pt = t;
        S.pd = au.duration || 0;
        P.renderProgress();
      }
    } else if (ST.intent && au.paused && !au.ended && !ST.manual && !ST.transitioning && ST.name !== 'PAUSED') {
      // Playback was supposed to be running but the element stopped on its own.
      if (au.error) { recover('paused-error'); }
      else if (au.readyState >= 2 && ST.name !== 'RECOVERING') {
        var pr = au.play();
        if (pr && pr.then) {
          pr.catch(function (e) {
            if (e && e.name === 'NotAllowedError') {
              ST.intent = false;
              S.ip = false;
              S.il = false;
              P.updateUI();
              setState('PAUSED');
            }
          });
        }
      }
    }

    if ('mediaSession' in navigator && au.duration && navigator.mediaSession.setPositionState) {
      if (!ST.bufTimer || now() - ST.bufTimer > 4000) {
        ST.bufTimer = now();
        try {
          navigator.mediaSession.setPositionState({
            duration: au.duration,
            playbackRate: au.playbackRate || 1,
            position: Math.max(0, Math.min(t, au.duration))
          });
        } catch (e) {}
      }
    }
  }

  function warmNext() {
    if (ST.off) return;
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (c && (c.saveData || c.effectiveType === '2g' || c.effectiveType === 'slow-2g')) return;
    if (!S.pl || S.pl.length < 2) return;
    var ni = S.isShuffle ? Math.floor(Math.random() * S.pl.length) : (S.pi + 1) % S.pl.length;
    var nt = S.pl[ni];
    if (!nt || nt.provider === 'community') return;
    var vid = nt.videoId || nt.id;
    if (!vid || vid === P._warmVid) return;
    P._warmVid = vid;
    try {
      fetch((window.MALZ_CONFIG ? MALZ_CONFIG.base : '/music') + '/audio?id=' + encodeURIComponent(vid) + '&warm=1', { cache: 'no-store' }).catch(function () {});
    } catch (e) {}
  }

  function bind() {
    var au = gid('audio');
    if (!au) return;
    if (au._malzRecoveryBound) return;
    au._malzRecoveryBound = true;

    au.addEventListener('play', function () {
      ST.intent = true;
      ST.manual = false;
      ST.lastMove = now();
      ST.lastT = au.currentTime || 0;
      showRetry(false);
      setState(au.readyState >= 3 ? 'PLAYING' : 'BUFFERING');
      if (au.readyState < 3) showBuffering(true);
    });

    au.addEventListener('playing', function () {
      ST.intent = true;
      ST.retry = 0;
      ST.recovering = false;
      ST.manual = false;
      ST.lastMove = now();
      ST.lastT = au.currentTime || 0;
      setState('PLAYING');
      showBuffering(false);
      showRetry(false);
      warmNext();
    });

    au.addEventListener('pause', function () {
      if (au.ended) return;
      if (ST.transitioning || ST.recovering || ST.seeking) return;
      if (ST.manual) {
        ST.intent = false;
        setState('PAUSED');
        showBuffering(false);
        cancelRecovery();
      }
      // pause without user intent is handled by the watchdog (resume/recover)
    });

    au.addEventListener('waiting', function () {
      if (!ST.intent) return;
      setState('BUFFERING');
      showBuffering(true);
      ST.lastMove = ST.lastMove || now();
    });
    au.addEventListener('stalled', function () {
      if (!ST.intent) return;
      setState('BUFFERING');
      showBuffering(true);
    });
    au.addEventListener('canplay', function () {
      if (ST.intent && au.readyState >= 3 && !au.paused) {
        setState('PLAYING');
        showBuffering(false);
      }
    });
    au.addEventListener('seeking', function () {
      if (!ST.intent) return;
      setState('SEEKING');
      ST.seeking = true;
      ST.seekUntil = now() + 1600;
      ST.lastMove = now();
    });
    au.addEventListener('seeked', function () {
      ST.seeking = false;
      ST.lastMove = now();
      ST.lastT = au.currentTime || 0;
      if (ST.intent && !au.paused) { setState(au.readyState >= 3 ? 'PLAYING' : 'BUFFERING'); if (au.readyState >= 3) showBuffering(false); }
    });
    au.addEventListener('ended', function () {
      ST.intent = false;
      setState('ENDED');
      showBuffering(false);
      showRetry(false);
    });
    au.addEventListener('error', function () {
      if (!au.src) return;
      if (!ST.intent) return;
      setState('RECOVERING');
      showBuffering(true);
      scheduleRecovery('element-error');
    });
  }

  window.addEventListener('offline', function () {
    ST.off = true;
    if (ST.intent) { setState('RECOVERING'); showBuffering(true); }
  });
  window.addEventListener('online', function () {
    ST.off = false;
    if (ST.intent) { ST.retry = 0; ST.lastMove = now(); recover('online'); }
  });

  function boot() {
    bind();
    setInterval(tick, 1000);
    setInterval(ensureBufferedUI, 4000);
    // player2p may create/attach the audio element after this script
    var tries = 0;
    var iv = setInterval(function () {
      bind();
      ensureBufferedUI();
      if (++tries > 20 || (gid('audio') && gid('audio')._malzRecoveryBound)) clearInterval(iv);
    }, 500);
    setTimeout(restoreSession, 1400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
