/* MALZ MUSIFY V5.0 — Intelligent Personalization Engine V1.0 */
(function () {
  'use strict';

  var KEY = 'malz_mv5_personalization';
  var GUEST = 'malz_mv5_guest_key';
  var queue = [];
  var inflight = false;
  var lastFeedVersion = '';
  var refreshing = false;
  var sessionId = '';
  var current = null;
  var sessionMilestones = {};
  var actualSeconds = 0;
  var lastPos = null;
  var lastTick = 0;
  var buffering = false;

  function randomId() {
    try { return (crypto.randomUUID && crypto.randomUUID()) || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)); }
    catch (e) { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2); }
  }
  function guestKey() {
    var k = '';
    try { k = localStorage.getItem(GUEST) || ''; } catch (e) {}
    if (!k) { k = 'g_' + randomId().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60); try { localStorage.setItem(GUEST, k); } catch (e) {} }
    return k;
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function gid(id) { return document.getElementById(id); }
  function authHeaders() {
    var h = {'Content-Type': 'application/json'};
    try { if (window.MalzAuth && MalzAuth.session && MalzAuth.session.access_token) h.Authorization = 'Bearer ' + MalzAuth.session.access_token; } catch (e) {}
    return h;
  }
  function loadProfile() {
    try { var x = JSON.parse(localStorage.getItem(KEY) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; }
  }
  function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }

  function addLocalScore(track, eventType) {
    var p = loadProfile();
    p.artists = p.artists || {}; p.tracks = p.tracks || {};
    var score = 0;
    if (eventType === 'play_30_seconds') score = 3;
    else if (eventType === 'qualified_play' || eventType === 'play_50_percent') score = 5;
    else if (eventType === 'play_90_percent' || eventType === 'play_complete') score = 10;
    else if (eventType === 'like') score = 15;
    else if (eventType === 'replay') score = 12;
    else if (eventType === 'playlist_add') score = 20;
    else if (eventType === 'artist_follow') score = 25;
    else if (eventType === 'search') score = 2;
    else if (eventType === 'play_skip') score = -8;
    else if (eventType === 'not_interested') score = -30;
    var artist = track && track.artist ? track.artist : '';
    var tid = track && (track.videoId || track.id) ? (track.videoId || track.id) : '';
    if (artist && score) p.artists[artist] = (p.artists[artist] || 0) + score;
    if (tid && score) p.tracks[tid] = (p.tracks[tid] || 0) + score;
    p.updatedAt = Date.now();
    saveProfile(p);
  }

  function record(eventType, track, extra) {
    var privacy = loadProfile();
    try { privacy = JSON.parse(localStorage.getItem('malz_settings_v1') || '{}'); } catch(e) {}
    if (privacy.historyPaused || privacy.privateSession || privacy.personalized === false) return;
    track = track || (window.S && S.ct) || {};
    var tid = track.videoId || track.id || '';
    if (!tid) return;
    var idem = sessionId + ':' + tid + ':' + eventType;
    var milestoneKey = tid + ':' + eventType;
    if (eventType.indexOf('play_') === 0 || eventType === 'qualified_play' || eventType === 'play_complete') {
      if (sessionMilestones[milestoneKey]) return;
      sessionMilestones[milestoneKey] = true;
    }
    var ev = {
      event_type: eventType,
      track_id: tid,
      track_title: track.title || '',
      track_artist: track.artist || '',
      track_album: track.album || '',
      session_id: sessionId,
      idempotency_key: idem,
      listened_seconds: extra && isFinite(extra.listened_seconds) ? extra.listened_seconds : actualSeconds,
      completion_ratio: extra && isFinite(extra.completion_ratio) ? extra.completion_ratio : 0,
      metadata: extra && extra.metadata ? extra.metadata : {},
      guest_key: guestKey()
    };
    queue.push(ev);
    addLocalScore(track, eventType);
    if (eventType === 'qualified_play' || eventType === 'play_30_seconds' || eventType === 'play_50_percent' || eventType === 'play_90_percent') refreshFeed(true);
    scheduleFlush();
  }

  var flushTimer = null;
  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(flush, 2500);
  }
  function flush() {
    flushTimer = null;
    if (inflight || !queue.length) return;
    var batch = queue.slice(0, 20);
    inflight = true;
    fetch('/music/personalization-api.php?action=batch', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({guest_key: guestKey(), events: batch}), keepalive: true
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function () { queue.splice(0, batch.length); inflight = false; if (queue.length) scheduleFlush(); })
      .catch(function () { inflight = false; if (queue.length) setTimeout(scheduleFlush, 5000); });
  }

  function resetSession(track) {
    if (!track) return;
    sessionId = randomId();
    sessionMilestones = {};
    actualSeconds = 0;
    lastPos = null;
    lastTick = 0;
  }

  function onPlayState() {
    var au = document.getElementById('audio');
    if (!au) return;
    var track = window.S && S.ct ? S.ct : null;
    if (!track) return;
    var tid = track.videoId || track.id || '';
    if (!sessionId || current !== tid) { current = tid; resetSession(track); record('play_start', track, {listened_seconds: 0, completion_ratio: 0}); }
  }

  function tick() {
    var au = document.getElementById('audio');
    if (!au || au.paused || au.ended || buffering || document.hidden) { lastTick = 0; lastPos = au ? au.currentTime : null; return; }
    var now = Date.now();
    var pos = au.currentTime;
    if (lastTick && lastPos != null) {
      var delta = pos - lastPos;
      var wall = (now - lastTick) / 1000;
      if (delta >= 0 && delta <= 1.5 && wall <= 2 && isFinite(pos)) actualSeconds += Math.min(wall, delta + 0.25);
    }
    lastTick = now;
    lastPos = pos;
    var track = window.S && S.ct ? S.ct : null;
    if (!track) return;
    var tid = track.videoId || track.id || '';
    var dur = au.duration;
    if (!isFinite(dur) || dur <= 0) dur = 0;
    var ratio = dur ? Math.max(0, Math.min(1, pos / dur)) : 0;
    if (actualSeconds >= 30) record('play_30_seconds', track, {listened_seconds: actualSeconds, completion_ratio: ratio});
    if (ratio >= 0.5) record('play_50_percent', track, {listened_seconds: actualSeconds, completion_ratio: ratio});
    if (ratio >= 0.9) record('play_90_percent', track, {listened_seconds: actualSeconds, completion_ratio: ratio});
    if (actualSeconds >= 30) record('qualified_play', track, {listened_seconds: actualSeconds, completion_ratio: ratio});
  }

  function initAudio() {
    var au = document.getElementById('audio');
    if (!au || au._malzPersonalization) return;
    au._malzPersonalization = true;
    au.addEventListener('play', onPlayState);
    au.addEventListener('playing', function () { buffering = false; onPlayState(); });
    au.addEventListener('waiting', function () { buffering = true; });
    au.addEventListener('pause', function () { lastTick = 0; lastPos = null; });
    au.addEventListener('ended', function () {
      var track = window.S && S.ct ? S.ct : null;
      if (track) record('play_complete', track, {listened_seconds: actualSeconds, completion_ratio: 1});
      current = null;
    });
    au.addEventListener('error', function () { buffering = true; });
  }

  function fetchCatalog(query, limit) {
    var base = window.MALZ_CONFIG && MALZ_CONFIG.api ? MALZ_CONFIG.api : '/music/api.php?endpoint=';
    return fetch(base + 'search&query=' + encodeURIComponent(query) + '&type=songs')
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var items = d && d.result && Array.isArray(d.result.songs) ? d.result.songs : [];
        return items.slice(0, limit || 20);
      });
  }

  function injectSection(title, items, index) {
    var rows = gid('home-rows');
    if (!rows || !items.length) return;
    var old = gid('mv5-personal-' + index); if (old) old.remove();
    var sec = document.createElement('section'); sec.id = 'mv5-personal-' + index; sec.className = 'spotify-row mv5-personal-row'; sec.style.animation = 'hp-reveal .36s ease both';
    sec.innerHTML = '<div class="spotify-row-head"><h2>' + esc(title) + '</h2><button class="spotify-row-more" type="button">Lihat semua</button></div>' +
      '<div class="spotify-grid">' + items.map(function (t, i) {
        var tid = esc(t.videoId || t.id || ''); var title = esc(t.title || t.name || 'Lagu'); var artist = esc(t.artist || 'Artis');
        var cover = esc(window.pickThumb ? pickThumb(t) : (t.thumbnail || t.cover || ''));
        return '<div class="spotify-card" data-pv5-id="' + tid + '" style="--i:' + i + '"><div class="spotify-card-img"><img src="' + cover + '" alt="' + title + '" loading="lazy"><button class="spotify-card-play" type="button" aria-label="Main ' + title + '"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg></button></div><div class="spotify-card-title">' + title + '</div><div class="spotify-card-artist">' + artist + '</div></div>';
      }).join('') + '</div>';
    rows.insertBefore(sec, rows.firstChild);
    sec.addEventListener('click', function (e) {
      var card = e.target.closest('[data-pv5-id]'); if (!card) return;
      var tid = card.getAttribute('data-pv5-id');
      var item = items.filter(function (x) { return (x.videoId || x.id) === tid; })[0];
      if (!item || !window.Player) return;
      var list = items.map(function (x) { var id = x.videoId || x.id; return {id:id, videoId:id, title:x.title||x.name||'', artist:x.artist||'', cover:window.pickThumb?pickThumb(x):(x.thumbnail||x.cover||''), artistId:x.artistId||'', ytUrl:x.url||('https://youtube.com/watch?v='+id)}; });
      var pos = list.map(function (x) { return x.videoId; }).indexOf(tid);
      Player.playIndex(list, pos >= 0 ? pos : 0, 'personalized');
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
    });
  }

  function refreshFeed(force) {
    if (refreshing) return;
    refreshing = true;
    var url = '/music/personalization-api.php?action=feed&guest_key=' + encodeURIComponent(guestKey()) + (force ? '&v=' + Date.now() : '');
    fetch(url, {headers: authHeaders(), cache: 'no-store'})
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.sections)) return;
        var signature = JSON.stringify(d.sections);
        if (!force && signature === lastFeedVersion) return;
        lastFeedVersion = signature;
        Promise.all(d.sections.slice(0, 4).map(function (s) {
          return fetchCatalog(s.q, 20).then(function (items) { return {title:s.title, items:items}; }).catch(function () { return null; });
        })).then(function (parts) {
          if (!parts.length) return;
          for (var i = 0; i < parts.length; i++) if (parts[i] && parts[i].items.length) injectSection(parts[i].title, parts[i].items, i);
        });
      })
      .catch(function () {})
      .finally(function () { refreshing = false; });
  }

  window.MALZ_PERSONALIZATION = {
    record: record,
    refresh: refreshFeed,
    extendRadio: function (track, done) {
      var p = loadProfile();
      var artists = p.artists || {};
      var top = '';
      try { top = Object.keys(artists).sort(function(a,b){return (artists[b]||0)-(artists[a]||0);})[0] || (track&&track.artist) || ''; } catch(e) { top=(track&&track.artist)||''; }
      var q = top ? top + ' popular songs' : 'Trending 2026';
      fetchCatalog(q, 30).then(function(items) {
        var existing = {};
        (window.S && S.pl || []).forEach(function(t){ existing[t.videoId||t.id||'']=true; });
        var added = items.filter(function(t){ var id=t.videoId||t.id; if(!id||existing[id]) return false; existing[id]=true; return true; }).slice(0,20).map(function(t){ var id=t.videoId||t.id; return {id:id,videoId:id,title:t.title||t.name||'',artist:t.artist||'',cover:window.pickThumb?pickThumb(t):(t.thumbnail||t.cover||''),artistId:t.artistId||'',ytUrl:t.url||('https://youtube.com/watch?v='+id)}; });
        if (added.length && window.S) { S.pl = S.pl.concat(added); if (typeof done === 'function') done(); }
        else if (typeof done === 'function') done();
      }).catch(function(){ if(typeof done==='function') done(); });
    },
    feedback: function (track, type) { record(type, track, {metadata:{source:'recommendation_feedback'}}); },
    search: function (query) {
      var evTrack = {id:'search', videoId:'search', title:query, artist:''};
      record('search', evTrack, {metadata:{query:String(query).slice(0,120)}});
    },
    skip: function (track) { record('play_skip', track, {listened_seconds: actualSeconds}); },
    replay: function (track) { record('replay', track, {listened_seconds: actualSeconds}); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    initAudio();
    refreshFeed(false);
  });
  setInterval(tick, 500);
  setInterval(flush, 5000);
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });

  var searchForm = document.getElementById('search-form');
  if (searchForm) searchForm.addEventListener('submit', function () { var q = gid('search-input'); if (q) window.MALZ_PERSONALIZATION.search(q.value); });
  else document.addEventListener('DOMContentLoaded', function () { var f = gid('search-form'); if (f) f.addEventListener('submit', function () { var q = gid('search-input'); if (q) MALZ_PERSONALIZATION.search(q.value); }); });
})();
