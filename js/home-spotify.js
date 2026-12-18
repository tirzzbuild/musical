/* MALZ MUSIFY — Spotify on the home shell (additive).
   - Shows a small "connect" banner for users without Spotify.
   - For connected users, renders real Recently Played / Top Artists / Top Tracks
     rails using the existing spotify-api.php (server keeps the tokens).
   - Does not touch the MALZ player, personalization or the home renderer; it
     simply appends a block after #home-rows and re-appends it if home re-renders. */
(function () {
  'use strict';

  var API = '/music/spotify-api.php';
  /* Maintenance terpusat: apabila aktif, blok Spotify tidak dipasang dan
     TIADA permintaan ke spotify-api.php dibuat. Banner & seksyen Spotify
     disembunyikan; Daily Mix / Discover Mix asli tidak disentuh. */
  var maintNow = function () { return (window.MALZ_FLAGS || {}).spotifyMaintenance === true; };
  if (maintNow()) return;
  var CACHE_KEY = 'malz_hs_spotify_v1';
  var CACHE_TTL = 5 * 60 * 1000;
  var started = false;
  var status = null;
  var data = { recent: null, artists: null, tracks: null };
  var fetched = {};
  var observer = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function token() {
    return (window.MalzAuth && window.MalzAuth.session && window.MalzAuth.session.access_token) || '';
  }
  function api(query) {
    var headers = { Accept: 'application/json' };
    var t = token();
    if (t) headers.Authorization = 'Bearer ' + t;
    return fetch(API + '?' + query, { headers: headers, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function cacheGet() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !d.ts || (Date.now() - d.ts) > CACHE_TTL) return null;
      return d;
    } catch (e) { return null; }
  }
  function cachePut() {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), uid: status && status.id, data: data }));
    } catch (e) {}
  }
  function clearCache() {
    try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  function host() {
    var view = document.getElementById('view-home');
    if (!view || view.style.display === 'none') return null;
    return view;
  }

  function mount() {
    var view = host();
    if (!view) return null;
    if (!started) { started = true; boot(); }
    var rows = document.getElementById('home-rows');
    var block = document.getElementById('hs-block');
    if (!rows) return null;
    if (!block) {
      block = document.createElement('div');
      block.id = 'hs-block';
      block.className = 'hs-block';
      /* Above the discovery rows so the connect banner is the first thing
         a new user sees, right below the hero. */
      rows.parentNode.insertBefore(block, rows);
      renderBlock(block);
    } else if (block.nextElementSibling !== rows) {
      rows.parentNode.insertBefore(block, rows);
    }
    return block;
  }

  function renderBlock(block) {
    if (!block) return;
    if (!status) { block.innerHTML = ''; return; }
    if (!status.linked) {
      block.innerHTML = banner();
      bindBanner(block);
      return;
    }
    block.innerHTML = [
      rowShell('recent', 'Baru Saja Anda Dengar', '/music/spotify/#sp-recent'),
      rowShell('artists', 'Artis Paling Kerap Anda Dengar', '/music/spotify/#sp-artists'),
      rowShell('tracks', 'Lagu Kegemaran Anda', '/music/spotify/#sp-top-tracks')
    ].join('');
    // paint anything already cached/fetched, then lazy-load the rest
    ['recent', 'artists', 'tracks'].forEach(function (kind) {
      if (data[kind]) paint(kind);
    });
    setupLazy();
    bindRails(block);
  }

  function banner() {
    var loggedIn = !!(window.MalzAuth && window.MalzAuth.user);
    var label = loggedIn ? 'Hubungkan Spotify' : 'Log masuk / Daftar';
    return '<div class="hs-banner">'
      + '<span class="hs-banner-logo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.6 10.9c-3.2-1.9-8.4-2.1-11.4-1.2-.5.2-1-.2-1.1-.6-.2-.5.2-1 .6-1.1 3.5-1.1 9.3-.8 13 1.4.4.3.6.8.3 1.2-.2.4-.7.5-1.4.3zm-.1 2.9c-.2.3-.6.4-1 .2-2.7-1.7-6.8-2.2-10-1.2-.4.1-.8-.1-.9-.5-.1-.4.1-.8.5-.9 3.7-1.1 8.2-.6 11.3 1.3.4.2.5.7.1 1.1zm-.9 2.8c-.1.2-.4.3-.7.2-2.4-1.5-5.4-1.8-8.9-1-.3.1-.5-.1-.6-.4-.1-.3.1-.5.4-.6 3.9-.9 7.2-.5 9.9 1.1.2.1.3.4.1.7z"/></svg></span>'
      + '<div class="hs-banner-copy"><strong>Hubungkan Spotify anda</strong>'
      + '<span>Temui semula lagu, artis dan playlist kegemaran anda. Semua data adalah dari akaun Spotify anda sendiri.</span></div>'
      + '<button type="button" class="hs-banner-btn" data-hs-connect>' + label
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></button>'
      + '</div>';
  }

  function bindBanner(block) {
    var btn = block.querySelector('[data-hs-connect]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (window.MalzAuth && window.MalzAuth.user) { location.href = '/music/spotify/'; return; }
      if (window.MalzAuth && window.MalzAuth.open) {
        try { window.MalzAuth.open('in'); return; } catch (e) {}
      }
      location.href = '/music/?login=1';
    });
  }

  function rowShell(kind, title, href) {
    return '<section class="spotify-row hs-row" data-hs-kind="' + kind + '">'
      + '<div class="spotify-row-head"><h2>' + esc(title) + '<span class="hs-tag"><i></i>Spotify</span></h2>'
      + '<a class="spotify-row-more" href="' + esc(href) + '">Lihat semua</a></div>'
      + '<div class="spotify-grid hs-rail" data-hs-rail="' + kind + '">' + skeletonCards() + '</div>'
      + '</section>';
  }

  function skeletonCards() {
    var out = '';
    for (var i = 0; i < 6; i++) out += '<div class="spotify-card spotify-skel"><div class="spotify-card-img skel-img"></div><div class="skel-line"></div><div class="skel-line short"></div></div>';
    return out;
  }

  function card(kind, item, i) {
    var url = item.url || (kind === 'artists' ? 'https://open.spotify.com' : 'https://open.spotify.com');
    var title = kind === 'artists' ? item.name : item.title;
    var sub = kind === 'artists'
      ? (item.genres && item.genres.length ? item.genres[0] : 'Artis Spotify')
      : (item.artist || '');
    var img = item.image || item.cover || '';
    return '<a class="spotify-card" style="--i:' + i + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(title) + ' di Spotify">'
      + '<div class="spotify-card-img">' + (img
        ? '<img loading="lazy" decoding="async" src="' + esc(img) + '" alt="' + esc(title) + '" onerror="this.style.display=\'none\'">'
        : '') + '</div>'
      + '<div class="spotify-card-title">' + esc(title) + '</div>'
      + '<div class="spotify-card-artist">' + esc(sub) + '</div></a>';
  }

  function paint(kind) {
    var rail = document.querySelector('[data-hs-rail="' + kind + '"]');
    if (!rail) return;
    var list = data[kind] || [];
    rail.innerHTML = list.length
      ? list.map(function (t, i) { return card(kind, t, i); }).join('')
      : '<div class="home-state" style="grid-column:1/-1">Tiada data Spotify untuk bahagian ini.</div>';
  }

  function setupLazy() {
    if (observer || !('IntersectionObserver' in window)) {
      ['recent', 'artists', 'tracks'].forEach(fetchKind);
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var kind = en.target.getAttribute('data-hs-kind');
        observer.unobserve(en.target);
        fetchKind(kind);
      });
    }, { rootMargin: '240px 0px' });
    Array.prototype.forEach.call(document.querySelectorAll('[data-hs-kind]'), function (el) { observer.observe(el); });
  }

  function fetchKind(kind) {
    if (!status || !status.linked || fetched[kind]) return;
    fetched[kind] = true;
    var q;
    if (kind === 'recent') q = 'action=data&section=recent';
    else if (kind === 'artists') q = 'action=data&section=top_artists&range=medium_term&limit=10';
    else q = 'action=data&section=top_tracks&range=medium_term&limit=10';
    api(q).then(function (j) {
      if (!j || !j.ok) {
        fetched[kind] = false;
        var el = document.querySelector('[data-hs-kind="' + kind + '"] .hs-rail');
        if (el) el.innerHTML = '<div class="home-state" style="grid-column:1/-1">Spotify tidak dapat dimuatkan. <button type="button" data-hs-retry="' + kind + '" style="background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer">Cuba semula</button></div>';
        return;
      }
      if (kind === 'recent') data.recent = (j.items || []).slice(0, 12);
      else if (kind === 'artists') data.artists = (j.artists || []).slice(0, 12);
      else data.tracks = (j.tracks || []).slice(0, 12);
      paint(kind);
      cachePut();
    }).catch(function () { fetched[kind] = false; });
  }

  function bindRails(block) {
    Array.prototype.forEach.call(block.querySelectorAll('.hs-rail'), function (rail) {
      if (rail.dataset.hsBound === '1') return;
      rail.dataset.hsBound = '1';
      var down = false, startX = 0, startLeft = 0, moved = 0;
      rail.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        down = true; moved = 0; startX = e.clientX; startLeft = rail.scrollLeft;
      });
      rail.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - startX;
        moved = Math.max(moved, Math.abs(dx));
        if (Math.abs(dx) > 3) { rail.classList.add('is-drag'); rail.scrollLeft = startLeft - dx; }
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        rail.addEventListener(ev, function () { down = false; rail.classList.remove('is-drag'); });
      });
      rail.addEventListener('click', function (e) {
        if (moved > 8) { e.preventDefault(); e.stopPropagation(); }
      }, true);
    });
    Array.prototype.forEach.call(block.querySelectorAll('[data-hs-retry]'), function (btn) {
      btn.addEventListener('click', function () {
        fetched[btn.getAttribute('data-hs-retry')] = false;
        fetchKind(btn.getAttribute('data-hs-retry'));
      });
    });
  }

  function boot() {
    function start() {
      if (!window.MalzAuth) return;
      window.MalzAuth.ready.then(function () {
        var user = window.MalzAuth.user;
        if (!user) { status = { linked: false, id: '' }; mount(); return; }
        var cache = cacheGet();
        if (cache && cache.uid === user.id && cache.data) {
          status = { linked: true, id: user.id };
          data = cache.data;
          mount();
          return;
        }
        api('action=status').then(function (j) {
          if (!j || !j.ok) { status = { linked: false, id: user.id }; mount(); return; }
          status = { linked: !!j.linked, id: user.id, user: j.spotify_user };
          if (!status.linked) clearCache();
          mount();
        }).catch(function () {
          status = { linked: false, id: user.id };
          mount();
        });
      });
    }
    if (window.MalzAuth) start();
    else document.addEventListener('malzauthready', start, { once: true });
  }

  /* Keep the block alive across SPA renders of #view-home. */
  function watch() {
    var view = document.getElementById('view-home');
    if (!view) return;
    if (view.__hsObserver) return;
    view.__hsObserver = new MutationObserver(function () {
      if (view.style.display === 'none') return;
      if (!document.getElementById('hs-block')) mount();
    });
    view.__hsObserver.observe(view, { childList: true, subtree: false });
  }

  function init() {
    watch();
    mount();
    // also attempt once the home renderer finishes its own async paint
    setTimeout(mount, 1200);
    setTimeout(mount, 3000);
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-v5nav="home"], [data-nav="home"], a[href="/music/"]')) setTimeout(mount, 300);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
