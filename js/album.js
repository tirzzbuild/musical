(function () {
  'use strict';

  function gid(id) { return document.getElementById(id); }
  function es(s) { if (s == null) return ''; var d = document.createElement('div'); d.textContent = String(s); return d.innerHTML; }
  function escAttr(s) { if (s == null) return ''; return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function toast(msg) {
    if (window.App && App.toast) App.toast(msg);
    else if (window.MALZ_V6 && MALZ_V6.toast) MALZ_V6.toast(msg);
  }
  function songId(t) { return (t && (t.videoId || t.id)) || ''; }

  var SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICONS = {
    back: SVG_OPEN + '<path d="M19 12H5m7-7-7 7 7 7"/></svg>',
    share: SVG_OPEN + '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>',
    plus: SVG_OPEN + '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/></svg>',
    check: SVG_OPEN + '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
    shuffle: SVG_OPEN + '<path d="m3 5 15 14m-5 0h5v-5M3 19l5-5m5-5 5-4m-5 0h5v5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l14-8z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>'
  };

  function durSec(v) {
    if (v == null || v === '') return 0;
    if (typeof v === 'number' && isFinite(v)) return v < 20 ? Math.round(v * 60) : Math.round(v);
    var s = String(v).trim();
    var m = s.match(/^(\d+):([0-5]?\d)$/);
    if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    var f = parseFloat(s);
    if (isFinite(f)) return Math.round(f * 60);
    return 0;
  }
  function fmtClock(sec) {
    if (!sec || sec < 0) return '';
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function fmtTotal(sec) {
    if (!sec) return '';
    if (sec < 60) return sec + ' detik';
    return Math.round(sec / 60) + ' menit';
  }

  /* Playlist storage — same malz_playlists format Library (library.js) owns. */
  function plsLoad() {
    try { var p = JSON.parse(localStorage.getItem('malz_playlists') || '[]'); return Array.isArray(p) ? p : []; }
    catch (e) { return []; }
  }
  function plsSave(p) {
    try { localStorage.setItem('malz_playlists', JSON.stringify(p)); } catch (e) {}
  }
  function minTrack(t) {
    return { videoId: songId(t), id: songId(t), title: t.title || '', artist: t.artist || '', cover: t.cover || '', ytUrl: t.ytUrl || '' };
  }

  var Album = {
    _songs: [],
    _title: '',
    _desc: '',
    _albumId: '',
    _activeTimer: null,

    init: function () {
      if (!gid('album-container')) {
        var d = document.createElement('div');
        d.id = 'album-container';
        document.body.appendChild(d);
      }
    },

    _storedName: function () { return String(Album._title || 'Album').slice(0, 60); },
    _albumPlsIndex: function (pls) {
      var name = Album._storedName();
      for (var i = 0; i < pls.length; i++) if (pls[i] && pls[i].name === name) return i;
      return -1;
    },
    _isSavedAlbum: function () {
      var pls = plsLoad();
      var i = Album._albumPlsIndex(pls);
      if (i < 0) return false;
      var songs = pls[i].songs || [];
      if (songs.length !== Album._songs.length) return false;
      for (var j = 0; j < songs.length; j++) {
        if (songId(songs[j]) !== songId(Album._songs[j])) return false;
      }
      return true;
    },

    _refreshSaveBtn: function () {
      var b = gid('mv5-save-album');
      if (!b) return;
      var saved = Album._isSavedAlbum();
      b.setAttribute('aria-pressed', saved ? 'true' : 'false');
      b.setAttribute('aria-label', saved ? 'Album sudah disimpan, ketik untuk hapus playlist album' : 'Simpan album ke playlist');
      b.innerHTML = saved ? ICONS.check : ICONS.plus;
    },
    _refreshShuffleBtn: function () {
      var b = gid('mv5-shuffle');
      if (!b) return;
      var on = !!(window.S && S.isShuffle);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    },
    _currentIdx: function () {
      var S = window.S;
      if (!S || !S.ct) return -1;
      var vid = songId(S.ct);
      if (!vid) return -1;
      for (var i = 0; i < Album._songs.length; i++) if (songId(Album._songs[i]) === vid) return i;
      return -1;
    },
    _refreshPlayFab: function () {
      var b = gid('mv5-play');
      if (!b) return;
      var au = gid('audio');
      var playing = Album._currentIdx() >= 0 && au && !au.paused;
      b.innerHTML = playing ? ICONS.pause : ICONS.play;
      b.setAttribute('aria-label', playing ? 'Jeda album' : 'Putar album');
    },
    _refreshActive: function () {
      var modal = gid('album-modal');
      if (!modal) return;
      var cur = Album._currentIdx();
      var rows = modal.querySelectorAll('.mv5-track');
      for (var i = 0; i < rows.length; i++) {
        rows[i].classList.toggle('active', parseInt(rows[i].getAttribute('data-i'), 10) === cur);
      }
      Album._refreshPlayFab();
      Album._refreshShuffleBtn();
    },
    _startWatch: function () {
      Album._stopWatch();
      Album._activeTimer = setInterval(function () {
        var modal = gid('album-modal');
        if (!modal || modal.style.display === 'none') { Album._stopWatch(); return; }
        Album._refreshActive();
      }, 1200);
    },
    _stopWatch: function () {
      if (Album._activeTimer) { clearInterval(Album._activeTimer); Album._activeTimer = null; }
    },

    _shareAlbum: function () {
      var url = location.origin + '/music/';
      var title = Album._title || 'MALZ MUSIFY';
      if (navigator.share) {
        navigator.share({ title: title, text: title, url: url }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { toast('Tautan album disalin'); }).catch(function () {});
      }
    },

    _toggleSaveAlbum: function () {
      var pls = plsLoad();
      var idx = Album._albumPlsIndex(pls);
      if (Album._isSavedAlbum() && idx >= 0) {
        if (!confirm('Hapus playlist album "' + Album._storedName() + '"?')) return;
        pls.splice(idx, 1);
        plsSave(pls);
        toast('Playlist album dihapus');
      } else if (idx >= 0) {
        toast('Playlist bernama sama sudah ada dengan isi berbeza');
        return;
      } else {
        pls.push({ name: Album._storedName(), songs: Album._songs.map(minTrack) });
        plsSave(pls);
        toast('Album disimpan ke playlist');
      }
      Album._refreshSaveBtn();
    },

    _saveTrack: function (i) {
      var t = Album._songs[i];
      if (!t) return;
      var pls = plsLoad();
      var idx = Album._albumPlsIndex(pls);
      if (idx < 0) {
        pls.push({ name: Album._storedName(), songs: [] });
        idx = pls.length - 1;
      }
      pls[idx].songs = pls[idx].songs || [];
      var vid = songId(t);
      for (var j = 0; j < pls[idx].songs.length; j++) {
        if (songId(pls[idx].songs[j]) === vid) { toast('Lagu sudah ada di playlist album'); return; }
      }
      pls[idx].songs.push(minTrack(t));
      plsSave(pls);
      toast('Lagu disimpan ke playlist album');
      Album._refreshSaveBtn();
    },

    openMenu: function (i) {
      var t = Album._songs[i];
      if (!t) return;
      var old = gid('mv5-track-menu');
      if (old) old.remove();
      var vid = songId(t);
      var trackUrl = 'https://malz-official.com/music/m-' + encodeURIComponent(vid);
      var m = document.createElement('div');
      m.id = 'mv5-track-menu';
      m.className = 'track-menu';
      var html = '<div class="track-menu-backdrop"></div><div class="track-menu-box"><b>' + es(t.title || 'Lagu') + '</b>' +
        '<button data-action="play">Putar</button>' +
        '<button data-action="save">Simpan lagu</button>' +
        '<button data-action="share">Bagikan</button>';
      if (t.artistId) html += '<button data-action="artist">Buka artis</button>';
      html += '<button data-action="close">Tutup</button></div>';
      m.innerHTML = html;
      document.body.appendChild(m);
      function close() { m.remove(); }
      m.querySelector('.track-menu-backdrop').onclick = close;
      m.querySelector('[data-action="close"]').onclick = close;
      m.querySelector('[data-action="play"]').onclick = function () { close(); Album.play(i); };
      m.querySelector('[data-action="save"]').onclick = function () { Album._saveTrack(i); close(); };
      m.querySelector('[data-action="share"]').onclick = function () {
        close();
        if (window.MALZ_V6 && MALZ_V6.openShare) MALZ_V6.openShare('song', t);
        else if (navigator.share) navigator.share({ title: t.title || 'Lagu', text: (t.title || 'Lagu') + ' — ' + (t.artist || 'Malz-Musify'), url: trackUrl }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(trackUrl).then(function () { toast('Tautan lagu disalin'); }).catch(function () {});
      };
      var ab = m.querySelector('[data-action="artist"]');
      if (ab) ab.onclick = function () {
        close();
        if (window.Artist) Artist.open(t.artistId, t.artist || '', t.cover || '');
      };
    },

    open: function (id, cover) {
      if (!id) return;
      var FI = window.Player ? Player.FI : '';
      Album._albumId = id;
      Album._title = '';
      Album._desc = '';
      Album._songs = [];
      var modal = gid('album-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'album-modal';
        modal.className = 'viewer-overlay';
        modal.style.cssText = 'position:fixed;inset:0;z-index:100;background:#111;display:flex;flex-direction:column;';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';
      var im = cover || FI;

      modal.innerHTML =
        '<div class="mv5-album" style="flex:1;overflow-y:auto;">' +
          '<div class="mv5-hero" id="mv5-hero">' +
            '<div class="mv5-topbar">' +
              '<button type="button" class="mv5-round" id="mv5-back" aria-label="Kembali">' + ICONS.back + '</button>' +
              '<button type="button" class="mv5-round" id="mv5-share" aria-label="Bagikan album">' + ICONS.share + '</button>' +
            '</div>' +
            '<div class="mv5-head">' +
              '<img class="mv5-cover" id="mv5-cover-img" src="' + escAttr(im) + '" alt="" onerror="this.onerror=null;this.src=\'' + escAttr(FI) + '\'">' +
              '<div class="mv5-meta">' +
                '<h1 id="album-name">Memuat…</h1>' +
                '<p id="album-sub"></p>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mv5-actions">' +
            '<button type="button" class="mv5-save" id="mv5-save-album" aria-pressed="false" aria-label="Simpan album ke playlist">' + ICONS.plus + '</button>' +
            '<span class="mv5-spacer"></span>' +
            '<button type="button" class="mv5-iconbtn" id="mv5-shuffle" aria-pressed="false" aria-label="Shuffle album">' + ICONS.shuffle + '</button>' +
            '<button type="button" class="mv5-playfab" id="mv5-play" aria-label="Putar album">' + ICONS.play + '</button>' +
          '</div>' +
          '<div id="album-body" class="mv5-tracks">' +
            '<div class="mv5-skel"></div><div class="mv5-skel"></div><div class="mv5-skel"></div><div class="mv5-skel"></div><div class="mv5-skel"></div>' +
          '</div>' +
        '</div>';

      var hero = gid('mv5-hero');
      if (hero && im) hero.style.setProperty('--mv5-cover', 'url("' + String(im).replace(/"/g, '') + '")');

      gid('mv5-back').onclick = function () {
        Album._stopWatch();
        modal.style.display = 'none';
      };
      gid('mv5-share').onclick = Album._shareAlbum;
      gid('mv5-save-album').onclick = Album._toggleSaveAlbum;
      gid('mv5-shuffle').onclick = function () {
        if (window.Player && Player.toggleShuffle) Player.toggleShuffle();
        setTimeout(Album._refreshShuffleBtn, 80);
      };
      gid('mv5-play').onclick = function () {
        if (!Album._songs.length || !window.Player) return;
        var idx = Album._currentIdx();
        Player.playIndex(Album._songs, idx >= 0 ? idx : 0, 'album');
        setTimeout(Album._refreshActive, 350);
      };
      gid('album-body').addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-act]') : null;
        if (!btn) return;
        var i = parseInt(btn.getAttribute('data-i'), 10);
        if (btn.getAttribute('data-act') === 'menu') { e.stopPropagation(); Album.openMenu(i); }
        else if (btn.getAttribute('data-act') === 'play') { Album.play(i); }
      });

      Album._startWatch();

      fetch(window.MALZ_CONFIG.api + 'album&id=' + encodeURIComponent(id))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var body = gid('album-body');
          if (!body) return;
          if (!d || !d.result) {
            body.innerHTML = '<div class="mv5-empty">Gagal memuat album.<br><button type="button" class="mv5-retry" id="mv5-retry-album">Cuba lagi</button></div>';
            var rb = gid('mv5-retry-album');
            if (rb) rb.onclick = function () { Album.open(id, cover); };
            return;
          }
          var a = d.result;
          Album._title = a.title || 'Album';
          Album._desc = a.description || '';

          var heroCover = '';
          if (a.thumbnails && a.thumbnails.length) {
            var th0 = a.thumbnails[0];
            heroCover = (typeof th0 === 'string' ? th0 : (th0.url || ''));
          }
          heroCover = heroCover || cover || FI;
          var heroEl = gid('mv5-hero');
          if (heroEl && heroCover) heroEl.style.setProperty('--mv5-cover', 'url("' + String(heroCover).replace(/"/g, '') + '")');
          var coverImg = gid('mv5-cover-img');
          if (coverImg && heroCover) coverImg.src = heroCover;

          Album._songs = (a.songs || []).map(function (s) {
            var sim = (s.thumbnails && s.thumbnails.length) ? (typeof s.thumbnails[0] === 'string' ? s.thumbnails[0] : s.thumbnails[0].url) : FI;
            var sec = durSec(s.duration);
            var durLabel = (typeof s.duration === 'string' && s.duration.indexOf(':') >= 0) ? s.duration : fmtClock(sec);
            return {
              id: s.videoId, videoId: s.videoId, title: s.title, artist: s.artist,
              cover: sim || FI, artistId: s.artistId || '',
              duration: s.duration, _sec: sec, _durLabel: durLabel,
              ytUrl: 'https://youtube.com/watch?v=' + s.videoId
            };
          });

          var tn = gid('album-name');
          if (tn) tn.textContent = Album._title;
          var totalSec = 0;
          var artistSet = {};
          Album._songs.forEach(function (t) {
            totalSec += t._sec || 0;
            if (t.artist && t.artist !== 'Unknown Artist') artistSet[t.artist] = 1;
          });
          var artistPart = '';
          var aKeys = Object.keys(artistSet);
          if (aKeys.length === 1) artistPart = aKeys[0];
          else if (Album._desc) {
            var parts = Album._desc.split(/[•\ufffd]+/).map(function (p) { return p.trim(); })
              .filter(function (p) { return p && p.toLowerCase() !== 'album'; });
            if (parts.length) artistPart = parts[parts.length - 1];
          }
          var subParts = [];
          if (artistPart) subParts.push(artistPart);
          subParts.push(Album._songs.length + ' lagu');
          var tot = fmtTotal(totalSec);
          if (tot) subParts.push(tot);
          var ts = gid('album-sub');
          if (ts) ts.textContent = subParts.join(' • ');

          if (!Album._songs.length) {
            body.innerHTML = '<div class="mv5-empty">Tidak ada lagu dalam album ini.</div>';
            Album._refreshSaveBtn();
            return;
          }

          body.innerHTML = Album._songs.map(function (t, i) {
            var subBits = [];
            if (t.artist && t.artist !== 'Unknown Artist') subBits.push(t.artist);
            if (t._durLabel) subBits.push(t._durLabel);
            return '<div class="mv5-track" data-i="' + i + '" data-vid="' + escAttr(songId(t)) + '" style="--i:' + i + '">' +
              '<span class="mv5-track-num">' + (i + 1) + '</span>' +
              '<button type="button" class="mv5-track-main" data-act="play" data-i="' + i + '" aria-label="Putar ' + escAttr(t.title || 'lagu') + '">' +
                '<span class="mv5-track-name">' + es(t.title) + '</span>' +
                (subBits.length ? '<span class="mv5-track-sub">' + es(subBits.join(' • ')) + '</span>' : '') +
              '</button>' +
              '<button type="button" class="mv5-kebab" data-act="menu" data-i="' + i + '" aria-label="Menu lagu">' + ICONS.more + '</button>' +
            '</div>';
          }).join('');

          Album._refreshSaveBtn();
          Album._refreshShuffleBtn();
          Album._refreshActive();
        })
        .catch(function () {
          var body = gid('album-body');
          if (body) body.innerHTML = '<div class="mv5-empty">Gagal memuat album.<br><button type="button" class="mv5-retry" id="mv5-retry-album">Cuba lagi</button></div>';
          var rb = gid('mv5-retry-album');
          if (rb) rb.onclick = function () { Album.open(id, cover); };
        });
    },

    play: function (i) {
      if (Album._songs[i] && window.Player) Player.playIndex(Album._songs, i, 'album');
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
      setTimeout(function () { Album._refreshActive(); }, 350);
    }
  };

  window.Album = Album;

})();
