/* MALZ-MUSIFY V5.0 (Intelligent) — share, AI tools, DJ, Audio Lab, Party, Wrapped, Radar, mixes.
   All track data comes from the live MALZ-MUSIFY search API; AI acts only through validated tools. */
(function () {
  'use strict';
  function gid(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML; }
  function escAttr(s) { if (s == null) return ''; return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function store(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function api(q) { return (window.MALZ_CONFIG ? MALZ_CONFIG.api : '/music/api.php?endpoint=') + q; }
  function toast(m) { if (window.App && App.toast) App.toast(m); }
  function AU() { return gid('audio'); }
  function curTrack() { return (window.S && S.ct) || (window.__MALZ_META__ && __MALZ_META__.type === 'song' ? normMetaSong() : null); }
  function normMetaSong() { var m = window.__MALZ_META__ || {}; return { videoId: m.id, id: m.id, title: m.title || '', artist: m.artist || '', cover: m.cover || '', album: m.album || '' }; }
  function normSong(s) {
    if (!s) return null;
    var cover = '';
    try { cover = window.pickThumb ? pickThumb(s) : (s.thumbnail || s.cover || ''); } catch (e) { cover = s.thumbnail || s.cover || ''; }
    if (!cover && s.videoId) cover = 'https://i.ytimg.com/vi_webp/' + s.videoId + '/hqdefault.webp';
    return { videoId: s.videoId || s.id || '', id: s.videoId || s.id || '', title: s.title || s.name || '', artist: (typeof s.artist === 'string' ? s.artist : (s.artist && s.artist.name) || '') || '', cover: cover, albumId: s.albumId || '', artistId: s.artistId || (s.artists && s.artists[0] && s.artists[0].id) || '', duration: s.duration || '' };
  }
  function searchMusic(query, kind) {
    return fetch(api('search&query=' + encodeURIComponent(query) + '&type=all')).then(function (r) { return r.json(); }).then(function (d) {
      var r = (d && d.result) || {};
      var songs = ((r.songs || []).map(normSong).filter(function (t) { return t && t.videoId; }));
      var artists = ((r.artists || []).map(function (a) { return { browseId: a.browseId || a.artistId || '', name: a.name || '', cover: (a.thumbnails && a.thumbnails[a.thumbnails.length - 1] && a.thumbnails[a.thumbnails.length - 1].url) || '' }; }).filter(function (a) { return a.browseId; }));
      var albums = ((r.albums || []).map(function (a) { return { browseId: a.browseId || a.albumId || '', title: a.title || a.name || '', artist: (typeof a.artist === 'string' ? a.artist : '') || '', cover: (a.thumbnails && a.thumbnails[0] && a.thumbnails[0].url) || '' }; }).filter(function (a) { return a.browseId; }));
      return { songs: songs, artists: artists, albums: albums };
    });
  }
  function playList(list, idx) {
    if (!list || !list.length || !window.Player) return;
    Player.playIndex(list, Math.max(0, Math.min(idx || 0, list.length - 1)), 'v6');
  }
  function sheet(id, title) {
    var el = gid(id);
    if (!el) { el = document.createElement('div'); el.id = id; el.className = 'v5-sheet'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
    el.innerHTML = '<h3>' + esc(title) + ' <button type="button" class="v5-x" aria-label="Tutup"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></h3><div class="v5-sheet-body"></div>';
    el.querySelector('.v5-x').onclick = closeSheets;
    document.querySelectorAll('.v5-sheet.open').forEach(function (s) { if (s !== el) s.classList.remove('open'); });
    el.classList.add('open');
    return el.querySelector('.v5-sheet-body');
  }
  function closeSheets() { document.querySelectorAll('.v5-sheet.open').forEach(function (s) { s.classList.remove('open'); }); }
  function songCards(list, onPlay) {
    var wrap = document.createElement('div'); wrap.className = 'v6-cards';
    (list || []).slice(0, 15).forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'v6-card';
      b.innerHTML = '<img loading="lazy" alt="" src="' + escAttr(t.cover || '') + '" onerror="this.style.visibility=\'hidden\'"><span style="min-width:0;"><b>' + esc(t.title || '—') + '</b><span>' + esc(t.artist || '') + '</span></span><span class="pl"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg></span>';
      b.onclick = function () { (onPlay || function () { playList(list, i); })(t, i); };
      wrap.appendChild(b);
    });
    return wrap;
  }

  /* ============ SHARE ============ */
  function shareUrlFor(kind, obj) {
    var base = 'https://malz-official.com/music/';
    obj = obj || curTrack() || {};
    var keys = {song:['m',obj.videoId || obj.id],album:['a',obj.albumId || obj.browseId || obj.id],artist:['ar',obj.artistId || obj.browseId || obj.id],playlist:['p',obj.id],profile:['u',obj.username || obj.id],room:['room',obj.code || obj.id],mix:['mix',obj.seed || obj.id]};
    var entry = keys[kind];
    var valid = kind === 'profile' ? /^[A-Za-z0-9_.-]{2,40}$/ : kind === 'room' ? /^[A-Za-z0-9_-]{4,16}$/ : (kind === 'playlist' || kind === 'mix') ? /^[A-Za-z0-9_-]{3,64}$/ : /^[A-Za-z0-9_-]{4,64}$/;
    if (!entry || !entry[1] || !valid.test(String(entry[1]))) return base;
    var url = base + entry[0] + '-' + encodeURIComponent(entry[1]);
    if (kind === 'song' && obj.shareTimestamp === true) {
      var a = AU(), t = a && a.currentTime > 5 ? Math.floor(a.currentTime) : 0;
      if (t) url += '?t=' + Math.min(t,86400);
    }
    return url;
  }
  function drawShareCard(cv, track, statsText, done) {
    var W = 600, H = 315; cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    var grad = x.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#121212'); grad.addColorStop(1, '#070707');
    x.fillStyle = grad; x.fillRect(0, 0, W, H);
    x.strokeStyle='#414141'; x.strokeRect(14,14,572,287);
    x.fillStyle='#202020'; x.fillRect(342,44,225,225);
    for(var r=100;r>=25;r-=6){x.beginPath();x.arc(454.5,156.5,r,0,Math.PI*2);x.stroke();}
    x.fillStyle='#f7f7f7';x.beginPath();x.arc(454.5,156.5,27.5,0,Math.PI*2);x.fill();x.fillStyle='#121212';x.beginPath();x.arc(454.5,156.5,6,0,Math.PI*2);x.fill();
    function texts() {
      x.fillStyle = '#b0b0b0'; x.font = '800 17px system-ui'; x.fillText('MALZ-MUSIFY', 28, 44);
      x.fillStyle = '#fff'; x.font = '800 27px system-ui';
      var title = String(track.title || 'MALZ-MUSIFY').slice(0, 46);
      x.fillText(title, 28, 110, 292);
      x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '400 18px system-ui';
      x.fillText(String(track.artist || '').slice(0, 44), 28, 142, 292);
      if (statsText) { x.fillStyle = '#d7d7d7'; x.font = '700 15px system-ui'; x.fillText(statsText, 28, 185, 292); }
      x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '400 13px system-ui';
      x.fillText('Your Music. Your Intelligence. Your Universe.', 28, H - 26);
    }
    function finish() { texts(); done && done(cv); }
    if (track.cover) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { try { var side=Math.min(im.naturalWidth,im.naturalHeight); x.drawImage(im,(im.naturalWidth-side)/2,(im.naturalHeight-side)/2,side,side,342,44,225,225); } catch (e) {} x.strokeStyle = 'rgba(255,255,255,.4)'; x.strokeRect(342,44,225,225); finish(); };
      im.onerror = finish; im.src = track.cover;
    } else finish();
  }
  function openShare(kind, obj, statsText) {
    obj = obj || curTrack() || { title: 'MALZ-MUSIFY', artist: '', cover: '' };
    var url = shareUrlFor(kind, obj);
    var title = String(obj.title || obj.name || 'MALZ-MUSIFY').replace(/[\r\n]+/g, ' ').trim();
    var artist = String(obj.artist || '').replace(/[\r\n]+/g, ' ').trim();
    var label = title + (kind === 'song' && artist ? ' — ' + artist : '');
    var text = '*' + title.replace(/[*_~`]/g,'') + '*\n' + (kind === 'song' && artist ? artist + '\n' : '') + 'Dengarkan di MALZ-MUSIFY\n\n' + url;
    var body = sheet('v6-share', 'Kongsi Muzik');
    body.innerHTML = '<canvas id="v6-share-cv" class="v6-shareprev" width="600" height="315" aria-label="Kad perkongsian"></canvas>' +
      '<div class="v6-sharegrid">' +
      '<button type="button" data-sh="native">Kongsi…</button>' +
      '<a href="https://wa.me/?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(label) + '" target="_blank" rel="noopener">Telegram</a>' +
      '<a href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">Facebook</a>' +
      '<a href="https://twitter.com/intent/tweet?text=' + encodeURIComponent(label) + '&url=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">X</a>' +
      '<button type="button" data-sh="copy">Salin pautan</button>' +
      '<button type="button" data-sh="message">Salin mesej WA</button>' +
      (kind === 'song' ? '<button type="button" data-sh="timestamp">Kongsi dari masa ini</button>' : '') +
      '<button type="button" data-sh="card">Muat turun kad</button>' +
      '</div>' +
      '<div class="v6-row"><input type="text" readonly id="v6-share-url" value="' + esc(url) + '"><button type="button" class="v6-btn" data-sh="copy2">Salin</button></div>' +
      '<p style="font-size:11px;color:rgba(255,255,255,.55);margin:4px 0;">Kod QR — imbas untuk buka di peranti lain:</p>' +
      '<img loading="lazy" alt="QR pautan perkongsian" width="150" height="150" style="border-radius:14px;background:#fff;padding:8px;" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' + encodeURIComponent(url) + '">';
    var cv = gid('v6-share-cv');
    drawShareCard(cv, obj, statsText || '', function () {});
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sh]'); if (!b) return;
      var how = b.getAttribute('data-sh');
      if (how === 'native') {
        if (navigator.share) navigator.share({ title: label, text: label, url: url }).catch(function () {});
        else copyText(url);
      } else if (how === 'copy' || how === 'copy2') copyText(url);
      else if (how === 'message') copyText(text);
      else if (how === 'timestamp') openShare(kind, Object.assign({}, obj, {shareTimestamp:true}), statsText);
      else if (how === 'card') drawShareCard(cv, obj, statsText || '', function (c) {
        var a = document.createElement('a'); a.download = 'malz-share.png'; a.href = c.toDataURL('image/png'); a.click();
        toast('Kad perkongsian dimuat turun');
      });
    });
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast('Pautan disalin'); }, function () { toast(t); });
    else toast(t);
  }

  /* ============ AI CHAT + TOOLS ============ */
  var aiMsgs = [], aiBusy = false;
  var TOOL_NAMES = ['searchMusic', 'playMusic', 'pauseMusic', 'resumeMusic', 'skipTrack', 'previousTrack', 'seekTrack', 'setVolume', 'getCurrentTrack', 'getPlaybackQueue', 'addToQueue', 'createPlaylist', 'addToPlaylist', 'getListeningHistory', 'getRecommendations', 'setSleepTimer', 'setAudioPreset', 'getAvailableAudioDevices', 'deletePlaylist'];
  function findTrackByVid(vid, known) {
    if (known) { var f = known.filter(function (t) { return (t.videoId || t.id) === vid; })[0]; if (f) return f; }
    var S = window.S;
    if (S && S.pl) { var f2 = S.pl.filter(function (t) { return (t.videoId || t.id) === vid; })[0]; if (f2) return f2; }
    var h = store('malz_history_v5', []).filter(function (t) { return (t.videoId || t.id) === vid; })[0];
    return h || null;
  }
  function execTool(name, args, known) {
    args = args || {};
    var S = window.S || {}, a = AU();
    try {
      if (name === 'searchMusic') {
        return searchMusic(String(args.query || ''), args.kind).then(function (r) {
          if (known) known.push.apply(known, r.songs);
          return { songs: r.songs.slice(0, 10), artists: r.artists.slice(0, 5), albums: r.albums.slice(0, 5) };
        });
      }
      if (name === 'getCurrentTrack') return Promise.resolve(S.ct ? { title: S.ct.title, artist: S.ct.artist, videoId: S.ct.videoId || S.ct.id, playing: !!(a && !a.paused), positionSec: a ? Math.round(a.currentTime) : 0 } : { playing: false, note: 'Tiada lagu dimainkan' });
      if (name === 'getPlaybackQueue') return Promise.resolve((S.pl || []).map(function (t, i) { return { i: i, title: t.title, artist: t.artist, videoId: t.videoId || t.id, current: i === S.pi }; }).slice(0, 30));
      if (name === 'getListeningHistory') {
        var st = store('malz_stats_v5', {}), hist = store('malz_history_v5', []);
        var top = Object.keys(st).map(function (k) { return st[k]; }).sort(function (x, y) { return y.count - x.count; }).slice(0, 8);
        return Promise.resolve({ recent: hist.slice(0, 10), mostPlayed: top });
      }
      if (name === 'getRecommendations') {
        var basis = args.basis || 'history', q = String(args.query || '');
        if (basis === 'similar' && S.ct) q = (S.ct.artist || '') + ' ' + (S.ct.title || '') + ' similar popular';
        if (!q) {
          var st2 = store('malz_stats_v5', {}), topA = Object.keys(st2).map(function (k) { return st2[k]; }).sort(function (x, y) { return y.count - x.count; })[0];
          q = topA && topA.artist ? topA.artist + ' popular songs' : 'Top Hits 2026';
        }
        return searchMusic(q, 'songs').then(function (r) { if (known) known.push.apply(known, r.songs); return { basedOn: basis, query: q, songs: r.songs.slice(0, 10) }; });
      }
      if (name === 'playMusic') {
        var t = findTrackByVid(args.videoId, known);
        if (!t) return searchMusic(String(args.videoId), 'songs').then(function (r) { var f = r.songs.filter(function (x) { return x.videoId === args.videoId; })[0]; if (!f) return { ok: false, error: 'videoId tidak ditemui dalam katalog — cari dahulu dengan searchMusic' }; playList([f], 0); return { ok: true, played: f.title }; });
        playList([t], 0); return Promise.resolve({ ok: true, played: t.title });
      }
      if (name === 'pauseMusic') { if (a) a.pause(); return Promise.resolve({ ok: true }); }
      if (name === 'resumeMusic') { if (a) a.play().catch(function () {}); return Promise.resolve({ ok: true }); }
      if (name === 'skipTrack') { if (window.Player) Player.next(); return Promise.resolve({ ok: true }); }
      if (name === 'previousTrack') { if (window.Player) Player.prev(); return Promise.resolve({ ok: true }); }
      if (name === 'seekTrack') { var sec = parseFloat(args.seconds) || 0; if (a) a.currentTime = sec < 0 ? Math.max(0, a.currentTime + sec) : sec; return Promise.resolve({ ok: true, positionSec: a ? Math.round(a.currentTime) : 0 }); }
      if (name === 'setVolume') { if (window.Player && Player.setVolume) Player.setVolume(args.volume); return Promise.resolve({ ok: true, volume: args.volume }); }
      if (name === 'addToQueue') {
        var tq = findTrackByVid(args.videoId, known);
        if (!tq) return Promise.resolve({ ok: false, error: 'Lagu tidak ditemui — gunakan searchMusic dahulu' });
        S.pl = (S.pl || []).concat([tq]); persistQueue(); return Promise.resolve({ ok: true, queued: tq.title, queueLength: S.pl.length });
      }
      if (name === 'createPlaylist') {
        var ids = Array.from(new Set((args.videoIds || []).map(String))).slice(0, 30);
        var songs = ids.map(function (v) { return findTrackByVid(v, known); }).filter(Boolean);
        if (!songs.length) return Promise.resolve({ ok: false, error: 'Tiada videoId sah — cari lagu dahulu' });
        var pls = store('malz_playlists', []);
        var pl = { id: 'pl_' + Date.now(), name: String(args.name || 'MALZ AI Mix').slice(0, 60), songs: songs, cover: songs[0].cover || '', generatedBy: 'MALZ AI', createdAt: new Date().toISOString() };
        pls.push(pl); save('malz_playlists', pls);
        return Promise.resolve({ ok: true, playlist: pl.name, tracks: songs.length, titles: songs.map(function (s) { return s.title; }) });
      }
      if (name === 'addToPlaylist') {
        var pls2 = store('malz_playlists', []);
        var p = pls2.filter(function (x) { return x.name === String(args.playlistName || ''); })[0];
        if (!p) return Promise.resolve({ ok: false, error: 'Playlist tidak ditemui. Nama tersedia: ' + pls2.map(function (x) { return x.name; }).join(', ') });
        var ts = findTrackByVid(args.videoId, known); if (!ts) return Promise.resolve({ ok: false, error: 'Lagu tidak ditemui' });
        p.songs = p.songs || []; p.songs.push(ts); save('malz_playlists', pls2);
        return Promise.resolve({ ok: true, addedTo: p.name });
      }
      if (name === 'deletePlaylist') {
        if (!confirm('MALZ AI minta padam playlist "' + String(args.playlistName || '') + '"? Tindakan ini tidak boleh dibatalkan.')) return Promise.resolve({ ok: false, cancelledByUser: true });
        var pls3 = store('malz_playlists', []);
        var before = pls3.length;
        pls3 = pls3.filter(function (x) { return x.name !== String(args.playlistName || ''); });
        save('malz_playlists', pls3);
        return Promise.resolve({ ok: pls3.length < before, deleted: String(args.playlistName || '') });
      }
      if (name === 'setSleepTimer') { var m = parseInt(args.minutes, 10) || 0; if (m <= 0) { if (window.Player && Player.clearSleep) Player.clearSleep(); } else if (window.Player && Player.sleepMinutes) Player.sleepMinutes(m); return Promise.resolve({ ok: true, minutes: m }); }
      if (name === 'setAudioPreset') {
        var eq = store('malz_eq_v5', { bands: [0, 0, 0, 0, 0], bass: false, preset: 'Flat' });
        var presets = { Flat: [0, 0, 0, 0, 0], Pop: [2, 4, 1, -1, 2], Rock: [5, 2, -2, 3, 5], Bass: [9, 6, 0, 0, 1], Vocal: [-2, 2, 6, 4, 1], Klasik: [0, 0, 0, 0, 0] };
        if (!presets[args.preset]) return Promise.resolve({ ok: false, error: 'Preset tidak sah' });
        eq.bands = presets[args.preset].slice(); eq.preset = args.preset; eq.bass = args.preset === 'Bass';
        save('malz_eq_v5', eq);
        if (window.__MALZ_AUDIO__) { var g = window.__MALZ_AUDIO__; g.bands.forEach(function (n, i) { if (n) n.gain.value = eq.bands[i]; }); if (g.bass) g.bass.gain.value = eq.bass ? 9 : 0; }
        return Promise.resolve({ ok: true, preset: args.preset, note: 'EQ aktif apabila audio dimainkan dari server' });
      }
      if (name === 'getAvailableAudioDevices') {
        if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve({ ok: false, error: 'Browser tidak menyokong enumerateDevices' });
        return navigator.mediaDevices.enumerateDevices().then(function (ds) {
          return { ok: true, devices: ds.filter(function (d) { return d.kind === 'audiooutput'; }).map(function (d) { return { label: d.label || '(label tersembunyi — beri izin mikrofon)', deviceId: d.deviceId ? 'ada' : 'tiada' }; }) };
        }).catch(function () { return { ok: false, error: 'Gagal menyenaraikan peranti' }; });
      }
      return Promise.resolve({ ok: false, error: 'Tool tidak dibenarkan' });
    } catch (e) { return Promise.resolve({ ok: false, error: String(e).slice(0, 200) }); }
  }
  function persistQueue() {
    var S = window.S; if (!S) return;
    save('malz_queue_v5', (S.pl || []).map(function (t) { return normSong(t); }).filter(function (t) { return t.videoId; }));
  }
  function aiCall() {
    return fetch('/music/ai.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: aiMsgs, tools: true }) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); });
  }
  function addMsg(who, text, cls) {
    var log = gid('v6-ai-log'); if (!log) return null;
    var d = document.createElement('div'); d.className = 'v6-msg ' + (cls || who); d.textContent = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function renderKnownCards(container, known) {
    var st = store('malz_stats_v5', {});
    var ct = curTrack();
    var list = known.filter(function (t, i, arr) { return t && t.videoId && arr.findIndex(function (x) { return x.videoId === t.videoId; }) === i; }).slice(0, 8);
    if (list.length) container.appendChild(songCards(list, null));
    return list;
  }
  function aiSend(text) {
    if (aiBusy) return;
    var log = gid('v6-ai-log'); if (!log) return;
    aiMsgs.push({ role: 'user', content: text });
    addMsg('user', text, 'user');
    aiBusy = true;
    var btn = gid('v6-ai-send'); if (btn) btn.disabled = true;
    var pending = addMsg('ai', 'MALZ AI sedang mencari dalam katalog…', 'ai');
    var known = [];
    var rounds = 0;
    function loop() {
      aiCall().then(function (res) {
        if (!res.body || res.body.status !== true) {
          var err = (res.body && res.body.error) || 'Provider AI tidak tersedia';
          if (pending) pending.textContent = 'MALZ AI belum dapat dihubungi (' + err + '). Semak status di Panel AI / cuba lagi sebentar.';
          aiMsgs.pop();
          aiBusy = false; if (btn) btn.disabled = false;
          return;
        }
        var msg = res.body.choice.message || {};
        if (msg.tool_calls && msg.tool_calls.length && rounds++ < 4) {
          aiMsgs.push({ role: 'assistant', content: msg.content || '', tool_calls: msg.tool_calls });
          if (pending) pending.textContent = 'MALZ AI guna tool: ' + msg.tool_calls.map(function (c) { return c.function.name; }).join(', ') + '…';
          var chain = Promise.resolve();
          msg.tool_calls.forEach(function (call) {
            chain = chain.then(function () {
              var args = {};
              try { args = JSON.parse(call.function.arguments || '{}'); } catch (e) {}
              return execTool(call.function.name, args, known).then(function (out) {
                aiMsgs.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(out).slice(0, 6000) });
              });
            });
          });
          chain.then(loop);
          return;
        }
        var textOut = msg.content || 'Siap.';
        if (pending) pending.textContent = textOut;
        aiMsgs.push({ role: 'assistant', content: textOut });
        renderKnownCards(log, known);
        aiBusy = false; if (btn) btn.disabled = false;
        save('malz_ai_chat_v6', aiMsgs.slice(-30));
      }).catch(function (e) {
        if (pending) pending.textContent = 'Rangkaian AI gagal: ' + String(e).slice(0, 120);
        aiMsgs = aiMsgs.filter(function (m) { return m.role !== 'tool'; });
        aiBusy = false; if (btn) btn.disabled = false;
      });
    }
    loop();
  }
  function openAI() {
    var body = sheet('v6-ai', 'MALZ AI — Pembantu Muzik');
    var ct = (window.S && S.ct) || null;
    body.innerHTML =
      '<p style="font-size:12px;color:rgba(255,255,255,.6);margin:0 0 6px;">' + (ct ? 'Sedang dimainkan: <b style="color:#fff;">' + esc(ct.title || '') + ' — ' + esc(ct.artist || '') + '</b>' : 'Tiada lagu dimainkan sekarang.') + ' AI guna tool katalog sebenar — tiada lagu direka.</p>' +
      '<div class="v6-chips" id="v6-ai-prompts">' +
      ['Carikan lagu galau untuk malam ini', 'Mainkan lagu yang mirip dengan lagu sekarang', 'Buat playlist lagu Melayu tahun 90-an', 'Putarkan musik untuk belajar fokus', 'Saya suka apa berdasarkan sejarah dengar?', 'Skip lagu ini'].map(function (p) { return '<button type="button" class="v6-chip">' + esc(p) + '</button>'; }).join('') +
      '</div>' +
      '<div id="v6-ai-log" class="v6-sheet-body" style="max-height:46vh;overflow-y:auto;"></div>' +
      '<div class="v6-row"><input type="text" id="v6-ai-input" placeholder="Contoh: carikan lagu rock untuk workout 30 minit…" aria-label="Mesej MALZ AI"><button type="button" class="v6-btn" id="v6-ai-send">Hantar</button></div>' +
      '<div class="v6-row" style="flex-wrap:wrap;">' +
      '<button type="button" class="v6-btn ghost" id="v6-open-dj">AI DJ</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-open-lab">Audio Lab</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-open-party">Listening Party</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-open-radar">Music Radar</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-ai-clear">Padam sejarah chat</button></div>' +
      '<p style="font-size:10px;color:rgba(255,255,255,.45);margin:2px 0 0;" id="v6-ai-status">Memuat status AI…</p>';
    fetch('/music/ai.php?action=status').then(function (r) { return r.json(); }).then(function (j) {
      var el = gid('v6-ai-status');
      if (el) el.textContent = j.configured ? ('Gateway aktif · model utama ' + j.default_model + ' (fallback chain server-side) · key tidak pernah di frontend.') : 'AI belum dikonfigurasi di server.';
    }).catch(function () { var el = gid('v6-ai-status'); if (el) el.textContent = 'Status AI tidak dapat dibaca.'; });
    gid('v6-ai-prompts').addEventListener('click', function (e) { var b = e.target.closest('.v6-chip'); if (b) aiSend(b.textContent); });
    gid('v6-ai-send').onclick = function () { var inp = gid('v6-ai-input'); var v = inp.value.trim(); if (v) { inp.value = ''; aiSend(v); } };
    gid('v6-ai-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') gid('v6-ai-send').click(); });
    gid('v6-open-dj').onclick = openDJ;
    gid('v6-open-lab').onclick = openLab;
    gid('v6-open-party').onclick = openParty;
    gid('v6-open-radar').onclick = openRadar;
    gid('v6-ai-clear').onclick = function () { if (confirm('Padam sejarah chat MALZ AI?')) { aiMsgs = []; save('malz_ai_chat_v6', []); var l = gid('v6-ai-log'); if (l) l.innerHTML = ''; toast('Sejarah chat dipadam'); } };
    aiMsgs = store('malz_ai_chat_v6', []);
    var log = gid('v6-ai-log');
    aiMsgs.forEach(function (m) { if (m.role === 'user' || m.role === 'assistant') addMsg(m.role, String(m.content || ''), m.role === 'user' ? 'user' : 'ai'); });
  }

  /* ============ AI DJ (algorithmic queue from real search; labelled as such) ============ */
  var djUsed = {};
  var DJ_MODES = {
    Chill: ['chill acoustic songs', 'lagu santai akustik'], Gaming: ['gaming epic music', 'video game soundtrack hits'],
    Focus: ['lofi focus music', 'instrumental study piano'], Sleep: ['sleep relaxing piano', 'rain sounds music calm'],
    Workout: ['workout EDM party hits', 'semangat lari lagu'], Sad: ['lagu sedih galau Indonesia', 'sad acoustic songs'],
    Romantic: ['lagu romantis Indonesia', 'romantic love songs'], 'Night Drive': ['night drive synthwave', 'lagu malam perjalanan'],
    Party: ['EDM party hits 2026', 'dangdut koplo party'], 'Custom Mood': ['trending songs 2026']
  };
  function djStart(mode, minutes) {
    var queries = DJ_MODES[mode] || DJ_MODES.Chill;
    var chain = Promise.resolve([]), acc = [];
    queries.forEach(function (q) {
      chain = chain.then(function () {
        return searchMusic(q, 'songs').then(function (r) {
          r.songs.forEach(function (t) { if (t.videoId && !djUsed[t.videoId] && !acc.some(function (x) { return x.videoId === t.videoId; })) { acc.push(t); djUsed[t.videoId] = 1; } });
        }).catch(function () {});
      });
    });
    return chain.then(function () {
      if (!acc.length) { toast('AI DJ: tiada lagu dijumpai untuk mod ini'); return; }
      acc = acc.slice(0, 25);
      if (window.S) { S.pl = acc; S.pi = 0; persistQueue(); }
      playList(acc, 0);
      if (minutes > 0 && window.Player && Player.sleepMinutes) Player.sleepMinutes(minutes);
      toast('AI DJ ' + mode + ': ' + acc.length + ' lagu (algoritma katalog, bukan analisis BPM) dimainkan');
      closeSheets();
    });
  }
  function openDJ() {
    var body = sheet('v6-dj', 'AI DJ — Sesi Automatik');
    body.innerHTML = '<p style="font-size:12px;color:rgba(255,255,255,.6);">Pilih mood — DJ menyusun antrian daripada katalog sebenar, elak ulang dalam sesi ini, dan hormati sejarah dengar anda. Tiada data BPM direka.</p>' +
      '<div class="v6-chips">' + Object.keys(DJ_MODES).map(function (m) { return '<button type="button" class="v6-chip" data-dj="' + esc(m) + '">' + esc(m) + '</button>'; }).join('') + '</div>' +
      '<div class="v6-row"><label style="font-size:12px;color:rgba(255,255,255,.7);">Tempoh sesi</label><select id="v6-dj-min" style="flex:1;padding:11px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#fff;">' +
      '<option value="0">Tanpa had</option><option value="15">15 minit</option><option value="30">30 minit</option><option value="60">60 minit</option></select></div>' +
      '<div id="v6-dj-out"></div>';
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dj]'); if (!b) return;
      var mins = parseInt((gid('v6-dj-min') || {}).value || '0', 10);
      djStart(b.getAttribute('data-dj'), mins);
    });
  }

  /* ============ AUDIO LAB ============ */
  var lab = store('malz_lab_v6', { rate: 1, pitch: true, eightD: false, balance: 0, ab: null });
  var labNodes = null;
  function labRebuildChain() {
    var g = window.__MALZ_AUDIO__;
    if (!g || !g.ctx) return false;
    try { g.master.disconnect(); } catch (e) {}
    var dest = g.ctx.destination, node = g.master;
    if (labNodes) { try { labNodes.panner.disconnect(); } catch (e) {} try { labNodes.lfo.stop(); } catch (e) {} labNodes = null; }
    var bal = g.ctx.createStereoPanner ? g.ctx.createStereoPanner() : null;
    if (bal && lab.balance !== 0) { bal.pan.value = lab.balance; node.connect(bal); node = bal; }
    if (lab.eightD && g.ctx.createStereoPanner) {
      var pan = g.ctx.createStereoPanner();
      var lfo = g.ctx.createOscillator(); lfo.frequency.value = 0.14;
      var lg = g.ctx.createGain(); lg.gain.value = 0.85;
      lfo.connect(lg); lg.connect(pan.pan); lfo.start();
      node.connect(pan); node = pan;
      labNodes = { panner: pan, lfo: lfo, bal: bal };
    } else if (bal && lab.balance !== 0) labNodes = { bal: bal };
    node.connect(dest);
    return true;
  }
  function labSave() { save('malz_lab_v6', lab); }
  function openLab() {
    var body = sheet('v6-lab', 'Audio Lab');
    var a = AU();
    body.innerHTML =
      '<p style="font-size:12px;color:rgba(255,255,255,.6);margin:0;">Kesan Web Audio berjalan pada audio dari server MALZ-MUSIFY. Karaoke vocal-reduction tidak disokong untuk sumber ini — butang dilumpuhkan dengan jujur.</p>' +
      '<div class="v6-labrow"><span>Kelajuan</span><input type="range" id="v6-lab-rate" min="50" max="200" value="' + Math.round((lab.rate || 1) * 100) + '"><span id="v6-lab-ratev">' + (lab.rate || 1).toFixed(2) + 'x</span></div>' +
      '<div class="v6-labrow"><span>Pitch kekal</span><input type="checkbox" id="v6-lab-pitch" ' + (lab.pitch ? 'checked' : '') + ' style="width:20px;height:20px;"><span></span></div>' +
      '<div class="v6-labrow"><span>Seimbang L/R</span><input type="range" id="v6-lab-bal" min="-100" max="100" value="' + Math.round((lab.balance || 0) * 100) + '"><span id="v6-lab-balv">0</span></div>' +
      '<div class="v6-labbtns">' +
      '<button type="button" class="v6-btn ghost" id="v6-lab-8d">8D Audio: ' + (lab.eightD ? 'ON' : 'OFF') + '</button>' +
      '<button type="button" class="v6-btn ghost" data-labpreset="nightcore">Nightcore</button>' +
      '<button type="button" class="v6-btn ghost" data-labpreset="slowed">Slowed + Reverb*</button>' +
      '<button type="button" class="v6-btn ghost" data-labpreset="normal">Normal</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-lab-eq">EQ / Bass</button>' +
      '<button type="button" class="v6-btn ghost" disabled title="Tidak disokong untuk sumber audio ini">Karaoke (tidak disokong)</button></div>' +
      '<p style="font-size:11px;color:rgba(255,255,255,.5);">*Slowed menurunkan kelajuan & pitch; reverb sebenar memerlukan impulse response — ditanda jujur, bukan direka.</p>' +
      '<div class="v6-labrow"><span>A-B Repeat</span><span style="display:flex;gap:6px;"><button type="button" class="v6-btn ghost" id="v6-lab-a">Set A</button><button type="button" class="v6-btn ghost" id="v6-lab-b">Set B</button><button type="button" class="v6-btn ghost" id="v6-lab-abx">Padam</button></span><span id="v6-lab-abv">' + (lab.ab ? Math.round(lab.ab[0]) + 's–' + Math.round(lab.ab[1]) + 's' : '—') + '</span></div>' +
      '<div class="v6-labbtns"><button type="button" class="v6-btn ghost" id="v6-lab-spd">Kelajuan: ' + (S && S.rate ? S.rate : 1) + 'x</button></div>';
    function applyRate() {
      var r = parseInt(gid('v6-lab-rate').value, 10) / 100;
      lab.rate = r; gid('v6-lab-ratev').textContent = r.toFixed(2) + 'x';
      if (window.Player && Player.setRate) Player.setRate(r);
      labSave();
    }
    gid('v6-lab-rate').addEventListener('input', applyRate);
    gid('v6-lab-pitch').onchange = function () { lab.pitch = this.checked; if (a) { try { a.preservesPitch = lab.pitch; } catch (e) {} } labSave(); };
    gid('v6-lab-bal').addEventListener('input', function () { lab.balance = parseInt(this.value, 10) / 100; gid('v6-lab-balv').textContent = this.value; labRebuildChain(); labSave(); });
    gid('v6-lab-8d').onclick = function () {
      lab.eightD = !lab.eightD;
      if (!window.__MALZ_AUDIO__) { toast('Mainkan lagu (audio server) dahulu untuk aktifkan 8D'); lab.eightD = false; }
      else if (!labRebuildChain()) toast('Graf audio belum tersedia');
      this.textContent = '8D Audio: ' + (lab.eightD ? 'ON' : 'OFF'); labSave();
    };
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-labpreset]'); if (!b) return;
      var p = b.getAttribute('data-labpreset');
      if (p === 'nightcore') { lab.rate = 1.25; lab.pitch = false; }
      else if (p === 'slowed') { lab.rate = 0.82; lab.pitch = false; }
      else { lab.rate = 1; lab.pitch = true; }
      if (a) { try { a.preservesPitch = lab.pitch; } catch (err) {} }
      if (window.Player && Player.setRate) Player.setRate(lab.rate);
      gid('v6-lab-rate').value = Math.round(lab.rate * 100); gid('v6-lab-ratev').textContent = lab.rate.toFixed(2) + 'x';
      gid('v6-lab-pitch').checked = lab.pitch; labSave();
      toast('Preset Audio Lab: ' + p);
    });
    gid('v6-lab-eq').onclick = function () { if (window.MALZ_V5) MALZ_V5.openEQ(); };
    gid('v6-lab-a').onclick = function () { if (!a) return; lab.ab = [a.currentTime, lab.ab ? lab.ab[1] : a.currentTime + 30]; if (lab.ab[1] <= lab.ab[0]) lab.ab[1] = lab.ab[0] + 5; gid('v6-lab-abv').textContent = Math.round(lab.ab[0]) + 's–' + Math.round(lab.ab[1]) + 's'; labSave(); };
    gid('v6-lab-b').onclick = function () { if (!a) return; lab.ab = [lab.ab ? lab.ab[0] : Math.max(0, a.currentTime - 30), a.currentTime]; if (lab.ab[1] <= lab.ab[0]) lab.ab[0] = Math.max(0, lab.ab[1] - 5); gid('v6-lab-abv').textContent = Math.round(lab.ab[0]) + 's–' + Math.round(lab.ab[1]) + 's'; labSave(); };
    gid('v6-lab-abx').onclick = function () { lab.ab = null; gid('v6-lab-abv').textContent = '—'; labSave(); };
    var spd = gid('v6-lab-spd');
    if (spd) spd.onclick = function () { var nx = [1, 1.25, 1.5, 2, 0.75, 0.5][[1, 1.25, 1.5, 2, 0.75, 0.5].indexOf(Math.round(((window.S && S.rate) || 1) * 100) / 100) + 1] || 1; if (window.Player && Player.setRate) Player.setRate(nx); this.textContent = 'Kelajuan: ' + nx + 'x'; gid('v6-lab-rate').value = nx * 100; };
  }

  /* ============ LISTENING PARTY + CONNECT ============ */
  function device() {
    var d = store('malz_device_v6', null);
    if (!d || !d.id) { d = { id: 'dev-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: (function () { try { return localStorage.getItem('malz_profile_name') || 'Peranti MALZ'; } catch (e) { return 'Peranti MALZ'; } })() }; save('malz_device_v6', d); }
    return d;
  }
  var party = { code: null, isHost: false, hostToken: null, timer: null, lastTs: 0, applying: false };
  function roomCall(payload) {
    return fetch('/music/room-api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then(function (r) { return r.json(); });
  }
  function partyStateNow() {
    var S = window.S || {}, a = AU();
    return { track: S.ct ? normSong(S.ct) : null, playing: !!(a && !a.paused && !a.ended), pos: a ? Math.round(a.currentTime) : 0, queue: (S.pl || []).slice(0, 50).map(normSong) };
  }
  function paintRoom(room) {
    var box = gid('v6-party-log'); if (!box) return;
    var mem = gid('v6-party-members'), st = gid('v6-party-state');
    if (mem) mem.innerHTML = (room.members || []).map(function (m) { return '<span class="v6-member">' + esc(m.name) + '</span>'; }).join('') || '<span style="font-size:12px;color:rgba(255,255,255,.5)">—</span>';
    if (st) st.textContent = room.state && room.state.track ? ('Hos: ' + (room.state.track.title || '') + ' — ' + (room.state.track.artist || '') + (room.state.playing ? ' · dimainkan' : ' · dijeda')) : 'Belum ada lagu hos.';
    box.innerHTML = (room.chat || []).slice(-30).map(function (c) { return '<p><span class="w">' + esc(c.name) + '</span> ' + esc(c.text) + '</p>'; }).join('') +
      (room.reactions || []).slice(-8).map(function (r) { return '<p><span class="w">' + esc(r.name) + '</span> ' + esc(r.emoji) + '</p>'; }).join('');
    box.scrollTop = box.scrollHeight;
  }
  function applyRoomState(room) {
    var st = room.state; if (!st || !st.track || st.ts === party.lastTs) return;
    party.lastTs = st.ts;
    var S = window.S || {}, a = AU();
    var curVid = S.ct ? (S.ct.videoId || S.ct.id) : '';
    if (curVid !== st.track.videoId) {
      party.applying = true;
      var list = [normSong(st.track)].concat((st.queue || []).filter(function (t) { return t.videoId !== st.track.videoId; }).map(normSong));
      playList(list, 0);
      setTimeout(function () {
        var au = AU();
        if (au && isFinite(st.pos)) { try { au.currentTime = st.pos; } catch (e) {} if (!st.playing) au.pause(); else au.play().catch(function () {}); }
        party.applying = false;
      }, 1200);
    } else if (a && Math.abs(a.currentTime - st.pos) > 4) {
      try { a.currentTime = st.pos; } catch (e) {}
    }
  }
  function partyPoll() {
    if (!party.code) return;
    var d = device();
    roomCall({ action: 'join', code: party.code, name: d.name, deviceId: d.id }).then(function (j) {
      if (!j.status) { stopPartyPoll(); toast('Room tamat/tidak jumpa'); return; }
      paintRoom(j.room);
      if (!party.isHost) applyRoomState(j.room);
      else if (!party.applying) roomCall({ action: 'state', code: party.code, name: d.name, deviceId: d.id, hostToken: party.hostToken || '', state: partyStateNow() }).catch(function () {});
    }).catch(function () {});
  }
  function stopPartyPoll() { if (party.timer) { clearInterval(party.timer); party.timer = null; } }
  function startPartyPoll() { stopPartyPoll(); party.timer = setInterval(partyPoll, 2500); partyPoll(); }
  function openParty() {
    var body = sheet('v6-party', 'Listening Party & Peranti');
    var d = device();
    var saved = store('malz_room_v6', null);
    body.innerHTML =
      '<div class="v6-row"><input type="text" id="v6-dev-name" value="' + esc(d.name) + '" aria-label="Nama peranti"><button type="button" class="v6-btn ghost" id="v6-dev-save">Simpan nama peranti</button></div>' +
      '<p id="v6-party-state" style="font-size:13px;color:rgba(255,255,255,.85);margin:6px 0;">' + (saved && saved.code ? 'Room terakhir: ' + esc(saved.code) : 'Tiada room aktif.') + '</p>' +
      '<div class="v6-row" style="flex-wrap:wrap;"><button type="button" class="v6-btn" id="v6-party-create">Cipta room (hos)</button>' +
      '<input type="text" id="v6-party-code" placeholder="Kod room 6 aksara" style="flex:1;min-width:130px;"><button type="button" class="v6-btn ghost" id="v6-party-join">Sertai</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-party-leave">Keluar</button></div>' +
      '<div id="v6-party-members"></div>' +
      '<div id="v6-party-log" class="v6-chatlog"></div>' +
      '<div class="v6-row"><input type="text" id="v6-party-text" placeholder="Mesej untuk room…" aria-label="Mesej room"><button type="button" class="v6-btn" id="v6-party-send">Hantar</button>' +
      '<button type="button" class="v6-btn ghost" id="v6-party-react" aria-label="Hantar hati"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>' +
      '<button type="button" class="v6-btn ghost" id="v6-party-vote">Undi skip</button></div>' +
      '<p style="font-size:11px;color:rgba(255,255,255,.5);">Sync metadata sahaja (lagu/masa/antrian) ke pelayan MALZ — audio distrim daripada sumber asal pada setiap peranti. Kod room tamat dalam 12 jam.</p>' +
      '<div class="v6-row"><button type="button" class="v6-btn ghost" id="v6-party-qr">Tunjuk QR jemputan</button><span id="v6-party-link" style="font-size:11px;color:rgba(255,255,255,.6);word-break:break-all;"></span></div><div id="v6-party-qrbox"></div>';
    gid('v6-dev-save').onclick = function () { var v = gid('v6-dev-name').value.trim().slice(0, 32); if (!v) return; var dd = device(); dd.name = v; save('malz_device_v6', dd); toast('Nama peranti disimpan'); if (party.code) partyPoll(); };
    gid('v6-party-create').onclick = function () {
      var dd = device();
      roomCall({ action: 'create', name: dd.name }).then(function (j) {
        if (!j.status) { toast('Gagal cipta room'); return; }
        party.code = j.code; party.isHost = true; party.hostToken = j.hostToken || null; party.lastTs = 0;
        save('malz_room_v6', { code: j.code, isHost: true, hostToken: party.hostToken });
        try { history.replaceState({}, '', '/music/room-' + j.code); } catch (e) {}
        gid('v6-party-link').textContent = location.origin + '/music/room-' + j.code;
        paintRoom(j.room); startPartyPoll();
        toast('Room ' + j.code + ' dicipta — anda hos');
      });
    };
    gid('v6-party-join').onclick = function () {
      var code = (gid('v6-party-code').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 4) { toast('Masukkan kod room'); return; }
      var dd = device(); party.code = code; party.isHost = false; party.lastTs = 0;
      save('malz_room_v6', { code: code, isHost: false });
      gid('v6-party-link').textContent = location.origin + '/music/room-' + code;
      startPartyPoll(); toast('Menyertai room ' + code);
    };
    var leave = function () {
      var dd = device();
      if (party.code) roomCall({ action: 'leave', code: party.code, name: dd.name, deviceId: dd.id }).catch(function () {});
      party.code = null; party.isHost = false; stopPartyPoll(); save('malz_room_v6', null);
      var st = gid('v6-party-state'); if (st) st.textContent = 'Keluar dari room.';
    };
    gid('v6-party-leave').onclick = leave;
    gid('v6-party-send').onclick = function () {
      var inp = gid('v6-party-text'); var v = inp.value.trim(); if (!v || !party.code) return;
      roomCall({ action: 'chat', code: party.code, name: device().name, deviceId: device().id, text: v }).then(function () { inp.value = ''; partyPoll(); });
    };
    gid('v6-party-react').onclick = function () { if (party.code) roomCall({ action: 'react', code: party.code, name: device().name, deviceId: device().id, emoji: 'heart' }).then(partyPoll); };
    gid('v6-party-vote').onclick = function () { if (party.code) roomCall({ action: 'vote_skip', code: party.code, name: device().name, deviceId: device().id }).then(partyPoll); };
    gid('v6-party-qr').onclick = function () {
      var url = location.origin + '/music/room-' + (party.code || (saved && saved.code) || '');
      gid('v6-party-qrbox').innerHTML = '<img loading="lazy" alt="QR jemputan room" width="160" height="160" style="border-radius:14px;background:#fff;padding:8px;" src="https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=' + encodeURIComponent(url) + '">';
    };
    if (saved && saved.code) { party.code = saved.code; party.isHost = !!saved.isHost; party.hostToken = saved.hostToken || null; gid('v6-party-link').textContent = location.origin + '/music/room-' + saved.code; startPartyPoll(); }
  }

  /* ============ MUSIC RADAR (honest unavailable backend) ============ */
  function openRadar() {
    var body = sheet('v6-radar', 'MALZ Music Radar');
    var hist = store('malz_radar_history_v6', []);
    body.innerHTML = '<div class="v6-radar" aria-hidden="true"><span class="ring"></span><span class="ring"></span><span class="ring"></span><span style="color:#b7b7b7;display:flex;"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M21 14h-3a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2z"/><path d="M3 14v-2a9 9 0 0 1 18 0v2"/></svg></span></div>' +
      '<p style="font-size:13px;color:rgba(255,255,255,.8);line-height:1.55;">Kesan muzik memerlukan backend audio-fingerprinting (cth. AudD/acrcloud) dengan kunci pelayan — <b>provider itu belum dikonfigurasi</b> di MALZ-MUSIFY, jadi pengecaman <b>belum berfungsi</b>. Kami tidak akan mereka hasil pengecaman.</p>' +
      '<div class="v6-row"><button type="button" class="v6-btn" id="v6-radar-start">Minta izin mikrofon & uji</button></div>' +
      '<p id="v6-radar-out" style="font-size:12px;color:rgba(255,255,255,.65);">Mikrofon hanya diminta selepas anda tekan butang. Rakaman tidak dihantar ke mana-mana dalam mod ini.</p>' +
      '<h4 style="margin:12px 0 4px;font-size:13px;">Sejarah imbasan</h4>' +
      (hist.length ? hist.slice(-6).map(function (h) { return '<div class="v6-stat"><span>' + esc(h.when) + '</span><b>' + esc(h.status) + '</b></div>'; }).join('') : '<p style="font-size:12px;color:rgba(255,255,255,.5)">Belum ada imbasan.</p>');
    gid('v6-radar-start').onclick = function () {
      var out = gid('v6-radar-out');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { out.textContent = 'Browser ini tidak menyokong getUserMedia.'; return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        stream.getTracks().forEach(function (t) { t.stop(); });
        var rec = { when: new Date().toLocaleString(), status: 'Izin ditolak/tamat — fingerprint backend tiada' };
        var h2 = store('malz_radar_history_v6', []); h2.push(rec); save('malz_radar_history_v6', h2.slice(-20));
        out.textContent = 'Izin mikrofon diberikan, kemudian aliran ditutup serta-merta. Tanpa backend fingerprinting, lagu tidak dapat dikenal pasti.';
      }).catch(function () {
        var rec = { when: new Date().toLocaleString(), status: 'Izin mikrofon ditolak' };
        var h2 = store('malz_radar_history_v6', []); h2.push(rec); save('malz_radar_history_v6', h2.slice(-20));
        out.textContent = 'Izin mikrofon ditolak. Tiada apa-apa dirakam atau dihantar.';
      });
    };
  }

  /* ============ WRAPPED (real local playlog) ============ */
  function playlog() { return store('malz_playlog_v6', []); }
  function wrappedData() {
    var log = playlog();
    var bySong = {}, byArtist = {}, hours = new Array(24).fill(0), days = {};
    var now = Date.now(), week = 0;
    log.forEach(function (e) {
      bySong[e.videoId] = bySong[e.videoId] || { count: 0, title: e.title, artist: e.artist };
      bySong[e.videoId].count++;
      if (e.artist) byArtist[e.artist] = (byArtist[e.artist] || 0) + 1;
      var d = new Date(e.ts);
      hours[d.getHours()]++;
      days[d.toDateString()] = true;
      if (now - e.ts < 7 * 864e5) week++;
    });
    var topSongs = Object.keys(bySong).map(function (k) { return { videoId: k, count: bySong[k].count, title: bySong[k].title, artist: bySong[k].artist }; }).sort(function (a, b) { return b.count - a.count; });
    var topArtists = Object.keys(byArtist).map(function (k) { return { name: k, count: byArtist[k] }; }).sort(function (a, b) { return b.count - a.count; });
    var streak = 0, cur = new Date(); 
    while (days[cur.toDateString()]) { streak++; cur.setDate(cur.getDate() - 1); }
    var night = hours[20] + hours[21] + hours[22] + hours[23] + hours[0] + hours[1] + hours[2] + hours[3] + hours[4] + hours[5];
    var stats = (window.MALZ_V5 ? MALZ_V5.stats() : store('malz_stats_v5', {}));
    var secs = Object.keys(stats).reduce(function (acc, k) { return acc + (stats[k].secs || 0); }, 0);
    var personality = !log.length ? 'Belum ada data — putar lagu dahulu' :
      (topSongs[0] && log.length && topSongs[0].count / log.length > 0.35 ? 'Pengulang Setia' :
      (night / Math.max(1, log.length) > 0.55 ? 'Pendengar Malam' : 'Penjelajah Bunyi'));
    return { log: log, topSongs: topSongs, topArtists: topArtists, hours: hours, week: week, streak: streak, secs: secs, personality: personality };
  }
  function openWrapped() {
    var w = wrappedData();
    var body = sheet('v6-wrapped', 'MALZ Wrapped — Statistik Anda');
    if (!w.log.length) { body.innerHTML = '<p style="font-size:13px;color:rgba(255,255,255,.7);line-height:1.6;">Belum ada data log putar sebenar. Mainkan beberapa lagu di MALZ-MUSIFY, kemudian buka semula Wrapped — semua angka di sini daripada sejarah dengar anda sendiri, tiada angka direka.</p>'; return; }
    var maxH = Math.max.apply(null, w.hours.concat([1]));
    body.innerHTML =
      '<div class="v6-stat"><span>Jumlah putaran (log)</span><b>' + w.log.length + '</b></div>' +
      '<div class="v6-stat"><span>Masa dengar tercatat</span><b>' + Math.floor(w.secs / 60) + ' minit</b></div>' +
      '<div class="v6-stat"><span>Putaran minggu ini</span><b>' + w.week + '</b></div>' +
      '<div class="v6-stat"><span>Streak hari berturut</span><b>' + w.streak + ' hari</b></div>' +
      '<div class="v6-stat"><span>Personaliti muzik</span><b>' + esc(w.personality) + '</b></div>' +
      '<h4 style="margin:14px 0 4px;font-size:13px;">Heatmap ikut jam</h4><div class="v6-heat">' + w.hours.map(function (h) { return '<i style="height:' + Math.max(4, Math.round(h / maxH * 60)) + 'px" title="' + h + '"></i>'; }).join('') + '</div>' +
      '<p style="font-size:10px;color:rgba(255,255,255,.5);">00:00 hingga 23:00</p>' +
      '<h4 style="margin:12px 0 4px;font-size:13px;">Lagu paling diputar</h4>' +
      w.topSongs.slice(0, 5).map(function (s) { return '<div class="v6-stat"><span>' + esc(s.title) + ' — ' + esc(s.artist) + '</span><b>' + s.count + ' kali</b></div>'; }).join('') +
      '<h4 style="margin:12px 0 4px;font-size:13px;">Artis kegemaran</h4>' +
      (w.topArtists.slice(0, 3).map(function (s) { return '<div class="v6-stat"><span>' + esc(s.name) + '</span><b>' + s.count + '</b></div>'; }).join('') || '<p style="font-size:12px;color:rgba(255,255,255,.55)">Tiada data artis.</p>') +
      '<div class="v6-row" style="margin-top:14px;"><button type="button" class="v6-btn" id="v6-wrapped-share">Kongsi kad Wrapped</button></div>';
    gid('v6-wrapped-share').onclick = function () {
      var top = w.topSongs[0] || {};
      openShare('song', { videoId: top.videoId, title: top.title, artist: top.artist, cover: '' }, 'Wrapped saya: ' + w.log.length + ' putaran · ' + w.personality);
    };
  }

  /* ============ HOME MIXES (algorithmic, from real stats/history) ============ */
  function mixQueries() {
    var st = store('malz_stats_v5', {});
    var top = Object.keys(st).map(function (k) { return st[k]; }).sort(function (a, b) { return b.count - a.count; });
    var topArtist = top[0] && top[0].artist ? top[0].artist : '';
    try { var pp = JSON.parse(localStorage.getItem('malz_mv5_personalization') || '{}'); if (pp && pp.artists) { var pa = Object.keys(pp.artists).sort(function(a,b){ return (pp.artists[b]||0)-(pp.artists[a]||0); })[0]; if (pa) topArtist = pa; } } catch(e) {}
    var dailyIcon = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>';
    var mixes = [];
    for (var n = 1; n <= 6; n++) {
      mixes.push({id:'daily-'+n,glyph:dailyIcon,name:'Daily Mix '+n,sub:topArtist?'Untuk anda — '+topArtist:'Pilihan untuk anda',q:(topArtist?topArtist+' ':'')+(n===1?'popular songs':n===2?'new releases':n===3?'recommended':n===4?'mix':n===5?'hits':'similar songs')});
    }
    mixes.push(
      {id:'discover',glyph:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',name:'Discover Mix',sub:'Di luar kebiasaan anda',q:'Trending 2026'},
      {id:'repeat',glyph:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14m-14 16-4-4 4-4m14 1v1a4 4 0 0 1-4 4H3"/></svg>',name:'Repeat Favourites',sub:top[0]?top[0].title:'Putar lagu dahulu',q:top[0]?(top[0].artist+' '+top[0].title):'Top Hits 2026'},
      {id:'artist',glyph:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',name:'Artist Mix',sub:topArtist?'Lebih banyak dari '+topArtist:'Pilihan artis',q:topArtist?topArtist+' songs':'Popular Artists'},
      {id:'night',glyph:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',name:'Mood Mix',sub:'Tenang untuk malam',q:'lagu malam santai akustik'},
      {id:'focus',glyph:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 14h3a2 2 0 0 1 2 2v3H5a2 2 0 0 1-2-2zm18 0h-3a2 2 0 0 0-2 2v3h3a2 2 0 0 0 2-2zM3 14v-2a9 9 0 0 1 18 0v2"/></svg>',name:'Focus Mix',sub:'Untuk belajar & kerja',q:'lofi focus instrumental'}
    );
    return mixes;
  }
  function injectMixes() {
    var rows = gid('home-rows'); if (!rows || gid('v6-mixes-sec') || !rows.children.length) return;
    var sec = document.createElement('section'); sec.id = 'v6-mixes-sec';
    sec.innerHTML = '<h2 style="font-size:17px;font-weight:800;color:#fff;padding:10px 20px 0;">Mix Untukmu <span style="font-size:11px;color:rgba(255,255,255,.5);font-weight:600;">(algoritma dari sejarah anda)</span></h2>' +
      '<div class="v6-mixrow">' + mixQueries().map(function (m) {
        return '<button type="button" class="v6-mixcard" data-mixq="' + esc(m.q) + '" data-mixn="' + esc(m.name) + '"><span class="glyph">' + m.glyph + '</span><b>' + esc(m.name) + '</b><span>' + esc(m.sub) + '</span></button>';
      }).join('') + '</div>';
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mixq]'); if (!b) return;
      searchMusic(b.getAttribute('data-mixq'), 'songs').then(function (r) {
        if (!r.songs.length) { toast('Tiada lagu untuk mix ini'); return; }
        if (window.S) { S.pl = r.songs; S.pi = 0; persistQueue(); }
        playList(r.songs, 0);
        toast(b.getAttribute('data-mixn') + ' dimainkan (' + r.songs.length + ' lagu)');
      }).catch(function () { toast('Gagal memuatkan mix'); });
    });
    var recent = gid('v5-recent-sec');
    if (recent && recent.nextSibling) rows.insertBefore(sec, recent.nextSibling);
    else if (recent) rows.appendChild(sec);
    else rows.insertBefore(sec, rows.firstChild);
  }

  /* ============ DEEP LINKS ============ */
  function handleDeeplink() {
    var dl = window.__MALZ_DEEPLINK__, meta = window.__MALZ_META__;
    if (!dl) return;
    setTimeout(function () {
      if (dl.type === 'song' && meta) {
        var t = normMetaSong();
        if (window.S) { S.pl = [t]; S.pi = 0; }
        if (window.Player && Player.load) Player.load(t);
        if (window.MP && MP.show) MP.show();
        if (dl.t > 0) {
          var a = AU();
          if (a) a.addEventListener('loadedmetadata', function h() { try { a.currentTime = dl.t; } catch (e) {} a.removeEventListener('loadedmetadata', h); });
        }
        if (dl.sub === 'lyrics') {
          if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
          setTimeout(function () { var b = gid('fp-tab-lyrics'); if (b) b.click(); }, 600);
        } else toast('Lagu ' + (t.title || '') + ' sedia — tekan butang main (autoplay bergantung browser)');
      } else if (dl.type === 'artist' && meta && window.Artist && Artist.open) {
        Artist.open(meta.id, meta.title, meta.cover || '');
      } else if (dl.type === 'album' && meta && window.Album && Album.open) {
        Album.open(meta.id, meta.cover || '');
      } else if (dl.type === 'room') {
        var saved = store('malz_room_v6', null);
        if (!saved || saved.code !== dl.id) save('malz_room_v6', { code: dl.id.toUpperCase(), isHost: false });
        toast('Room ' + dl.id + ' — buka Listening Party untuk sertai');
      } else if (dl.type === 'mix') {
        startMixSeed(dl.id);
      } else if (dl.type === 'profile') {
        if (window.App) App.switch('dev');
      } else if (dl.type === 'playlist') {
        toast('Pautan playlist — buka Library anda; kandungan playlist pengguna disimpan pada peranti pemilik asal.');
      }
    }, 900);
  }
  function startMixSeed(seed) {
    var qs = ['Trending 2026', 'Lagu Indonesia Populer 2026', 'Top Hits 2026', 'K-Pop Hits 2026', 'lagu melayu popular', 'chill lofi'];
    var h = 0; for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    var q = qs[h % qs.length];
    searchMusic(q, 'songs').then(function (r) {
      if (!r.songs.length) return;
      if (window.S) { S.pl = r.songs; S.pi = 0; persistQueue(); }
      playList(r.songs, 0);
      toast('Mix ' + seed + ' dimainkan (' + q + ')');
    }).catch(function () {});
  }

  /* ============ PROFILE WRAPPED INJECT + FP BUTTONS + PLAYLOG ============ */
  function injectProfileBits() {
    var el = gid('view-dev');
    if (el && el.style.display !== 'none' && el.innerHTML && !gid('v6-wrapped-btn')) {
      var wrap = document.createElement('div');
      wrap.style.cssText = 'padding:0 20px 20px;';
      wrap.innerHTML = '<button type="button" class="v6-btn" id="v6-wrapped-btn" style="width:100%;">MALZ Wrapped — statistik dengar saya</button>' +
        '<button type="button" class="v6-btn ghost" id="v6-profile-party" style="width:100%;margin-top:8px;">Listening Party & Peranti</button>';
      el.appendChild(wrap);
      gid('v6-wrapped-btn').onclick = openWrapped;
      gid('v6-profile-party').onclick = openParty;
    }
  }
  function injectFpButtons() {
    var more = gid('fp-more-btn');
    if (!more || !more.parentNode || gid('v6-share-btn')) return;
    var bar = more.parentNode;
    var b1 = document.createElement('button');
    b1.id = 'v6-share-btn'; b1.type = 'button'; b1.className = 'v5-fpbtn'; b1.setAttribute('aria-label', 'Kongsi');
    b1.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>';
    b1.onclick = function () { openShare('song', curTrack()); };
    var b2 = document.createElement('button');
    b2.id = 'v6-lab-btn'; b2.type = 'button'; b2.className = 'v5-fpbtn'; b2.setAttribute('aria-label', 'Audio Lab'); b2.textContent = 'LAB';
    b2.onclick = openLab;
    bar.insertBefore(b2, more); bar.insertBefore(b1, more);
  }
  function wrapPlaylog() {
    if (!window.Player || typeof Player.load !== 'function' || Player._v6wrapped) return;
    var orig = Player.load;
    Player.load = function (track) {
      var r = orig.call(Player, track);
      if (track && (track.videoId || track.id)) {
        var log = playlog();
        log.push({ videoId: track.videoId || track.id, title: track.title || '', artist: track.artist || '', ts: Date.now() });
        save('malz_playlog_v6', log.slice(-600));
      }
      return r;
    };
    Player._v6wrapped = true;
  }

  function boot() {
    wrapPlaylog();
    handleDeeplink();
    var aiBtn = gid('v6-ai-btn'); if (aiBtn) aiBtn.onclick = openAI;
    var tries = 0;
    var iv = setInterval(function () {
      injectFpButtons(); injectMixes(); injectProfileBits();
      if (gid('v6-share-btn') && tries > 3) { /* keep scanning cheaply for SPA renders */ }
      if (++tries > 60) clearInterval(iv);
    }, 700);
    new MutationObserver(function () { injectFpButtons(); injectMixes(); injectProfileBits(); }).observe(document.body, { childList: true, subtree: true });
    var a = AU();
    if (a) a.addEventListener('timeupdate', function () {
      if (lab.ab && a.currentTime >= lab.ab[1]) { try { a.currentTime = lab.ab[0]; } catch (e) {} }
      if (party.isHost && party.code && !party.applying) { /* state pushed on poll cycle */ }
    });
    window.MALZ_V6 = { openShare: openShare, openAI: openAI, openDJ: openDJ, openLab: openLab, openParty: openParty, openRadar: openRadar, openWrapped: openWrapped, searchMusic: searchMusic, execTool: execTool, persistQueue: persistQueue, normSong: normSong, closeSheets: closeSheets };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
