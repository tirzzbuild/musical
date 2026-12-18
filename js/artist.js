/* MALZ MUSIFY — artist page (scoped).
 * Reuses the existing .mv5-* visual language, adds artist-specific layout,
 * light/dark theming, responsive sizing, real actions and real data only.
 */
(function () {
  'use strict';

  function gid(id) { return document.getElementById(id); }
  function es(s) { if (s == null) return ''; var d = document.createElement('div'); d.textContent = String(s); return d.innerHTML; }
  function ea(s) { if (s == null) return ''; return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function toast(msg) { if (window.App && App.toast) App.toast(msg); }
  function api(path) {
    var base = (window.MALZ_CONFIG && MALZ_CONFIG.api) ? MALZ_CONFIG.api : '/music/api.php?endpoint=';
    return base + path;
  }
  function bestThumb(arr, fallback) {
    if (!arr || !arr.length) return fallback || '';
    var last = arr[arr.length - 1];
    return (typeof last === 'string' ? last : (last && last.url)) || fallback || '';
  }
  function coverOf(s, fallback) {
    if (!s) return fallback || '';
    if (s.cover) return s.cover;
    if (s.thumbnail) return s.thumbnail;
    return bestThumb(s.thumbnails, fallback);
  }
  function fmtDur(sec) {
    var n = parseFloat(sec);
    if (!isFinite(n) || n <= 0) return '';
    // upstream returns decimal minutes for search results (e.g. 3.72 = 3:43)
    if (n < 20) n = n * 60;
    n = Math.round(n);
    var m = Math.floor(n / 60), s = n % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function dedupe(list) {
    var seen = {}, out = [];
    list.forEach(function (t) {
      var k = t && (t.videoId || t.id);
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push(t);
    });
    return out;
  }

  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    back: SVG + '<path d="M19 12H5m7-7-7 7 7 7"/></svg>',
    share: SVG + '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.7 6.8-4m-6.8 6.6 6.8 4"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l14-8z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    shuffle: SVG + '<path d="m3 5 15 14m-5 0h5v-5M3 19l5-5m5-5 5-4m-5 0h5v5"/></svg>',
    plus: SVG + '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/></svg>',
    check: SVG + '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
    retry: SVG + '<path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg>'
  };

  var Artist = {
    _songs: [],
    _popular: [],
    _name: '',
    _id: '',
    _cover: '',
    _followId: null,
    _following: false,
    _watch: null,
    _drag: null,
    _pushed: false,

    init: function () { /* container already in index.php */ },

    /* ---------------- open / close ---------------- */
    open: function (id, name, cover) {
      if (!id) return;
      this._id = id;
      this._name = name || '';
      this._cover = cover || '';
      this._songs = [];
      this._popular = [];
      this._followId = null;
      this._following = false;
      this._pushed = false;

      var modal = gid('artist-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'artist-modal';
        modal.className = 'viewer-overlay ap-overlay';
        document.body.appendChild(modal);
      }
      modal.classList.add('ap-overlay');
      modal.style.display = 'flex';
      // marketing promo sits above the shell; dismiss it so the artist page is usable
      var promo = document.getElementById('apkPromo');
      if (promo) { promo.classList.remove('show'); promo.style.display = 'none'; }
      document.documentElement.classList.add('ap-lock');

      var fallback = (window.Player && Player.FI) || '/music/assets/og-default.jpg';
      var img = cover || fallback;

      modal.innerHTML =
        '<div class="mv5-album ap-page" id="ap-page">' +
          '<div class="ap-scroll" id="ap-scroll">' +
            '<div class="mv5-hero ap-hero" id="ap-hero">' +
              '<div class="mv5-topbar ap-topbar">' +
                '<button type="button" class="mv5-round ap-back" id="ap-back" aria-label="Kembali">' + IC.back + '</button>' +
                '<button type="button" class="mv5-round ap-top-share" id="ap-top-share" aria-label="Kongsi artis">' + IC.share + '</button>' +
              '</div>' +
              '<div class="mv5-head ap-head">' +
                '<img class="ap-avatar" id="ap-avatar" src="' + ea(img) + '" alt="' + ea(name) + '" width="200" height="200" onerror="this.onerror=null;this.src=\'' + ea(fallback) + '\'">' +
                '<div class="mv5-meta ap-meta">' +
                  '<span class="ap-eyebrow">Artis</span>' +
                  '<h1 class="ap-name" id="ap-name">' + (name ? es(name) : 'Memuat…') + '</h1>' +
                  '<p class="ap-stats" id="ap-stats">Memuatkan lagu…</p>' +
                  '<div class="ap-actions" id="ap-actions">' +
                    '<button type="button" class="ap-btn ap-primary" id="ap-play" disabled>' + IC.play + '<span>Putar Semua</span></button>' +
                    '<button type="button" class="ap-btn" id="ap-shuffle" disabled>' + IC.shuffle + '<span>Shuffle</span></button>' +
                    '<button type="button" class="ap-btn ap-follow" id="ap-follow" hidden>' + IC.plus + '<span>Ikuti</span></button>' +
                    '<button type="button" class="ap-btn" id="ap-share" disabled>' + IC.share + '<span>Kongsi</span></button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ap-body" id="ap-body">' +
              '<section class="ap-sec"><div class="ap-sec-head"><h2>Lagu Popular</h2></div>' +
                '<div class="ap-list">' + (new Array(6)).join('<div class="mv5-skel"></div>') + '</div></section>' +
              '<section class="ap-sec"><div class="ap-sec-head"><h2>Semua Lagu</h2></div>' +
                '<div class="ap-grid">' + (new Array(6)).join('<div class="mv5-skel-card"></div>') + '</div></section>' +
            '</div>' +
          '</div>' +
        '</div>';

      var hero = gid('ap-hero');
      if (hero) hero.style.setProperty('--mv5-cover', 'url("' + String(img).replace(/"/g, '') + '")');

      gid('ap-back').onclick = function () { Artist.close(); };
      gid('ap-top-share').onclick = function () { Artist.share(); };
      gid('ap-share').onclick = function () { Artist.share(); };
      gid('ap-play').onclick = function () { Artist.playAll(false); };
      gid('ap-shuffle').onclick = function () { Artist.playAll(true); };
      gid('ap-follow').onclick = function () { Artist.toggleFollow(); };
      gid('ap-body').addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-ap-play]') : null;
        if (b) { Artist.play(parseInt(b.getAttribute('data-ap-play'), 10)); }
      });

      this._startWatch();

      if (location.pathname !== '/music/ar-' + id) {
        try { history.pushState({ malzArtist: id }, '', '/music/ar-' + encodeURIComponent(id)); this._pushed = true; } catch (e) {}
      }

      this._load(id, name, img);
    },

    close: function (fromPop) {
      var modal = gid('artist-modal');
      this._stopWatch();
      document.documentElement.classList.remove('ap-lock');
      if (!modal) return;
      if (!fromPop && this._pushed && typeof history.back === 'function') {
        this._pushed = false;
        history.back();
        return;
      }
      if (!fromPop && !this._pushed && location.pathname.indexOf('/music/ar-') === 0) {
        location.href = '/music/';
        return;
      }
      modal.style.display = 'none';
    },

    _onPop: function () {
      var modal = gid('artist-modal');
      if (modal && modal.style.display !== 'none' && !(history.state && history.state.malzArtist)) {
        Artist.close(true);
      }
    },

    share: function () {
      var url = location.origin + '/music/ar-' + encodeURIComponent(this._id || '');
      var title = (this._name || 'Artis') + ' — MALZ MUSIFY';
      if (navigator.share) {
        navigator.share({ title: title, text: title, url: url }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { toast('Pautan artis disalin'); }).catch(function () { toast(url); });
      } else {
        toast(url);
      }
    },

    /* ---------------- data ---------------- */
    _load: function (id, name, img) {
      var self = this;
      fetch(api('artist&id=' + encodeURIComponent(id)), { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var res = d && d.result;
          if (!res || !res.name) throw new Error('artist');
          var nm = res.name;
          self._name = nm;
          var av = bestThumb(res.thumbnails, img);
          if (av) {
            self._cover = av;
            var ai = gid('ap-avatar'); if (ai) ai.src = av;
            var he = gid('ap-hero'); if (he) he.style.setProperty('--mv5-cover', 'url("' + String(av).replace(/"/g, '') + '")');
          }
          var nmEl = gid('ap-name'); if (nmEl) nmEl.textContent = nm;
          var fallback = (window.Player && Player.FI) || '';
          self._popular = (res.topSongs || []).map(function (s) {
            return {
              videoId: s.videoId, id: s.videoId, title: s.title || '',
              artist: s.artist || nm, cover: coverOf(s, fallback), ytUrl: 'https://youtube.com/watch?v=' + s.videoId
            };
          });
          self._songs = self._popular.slice();
          self._render(res, nm);
          self._resolveFollow(nm);
          self._loadExtras(nm);
        })
        .catch(function () {
          var body = gid('ap-body');
          if (body) body.innerHTML = '<div class="mv5-empty">Gagal memuatkan artis.<br><button type="button" class="ap-retry" id="ap-retry">' + IC.retry + ' Cuba lagi</button></div>';
          var rb = gid('ap-retry');
          if (rb) rb.onclick = function () { Artist._load(id, name, img); };
          var st = gid('ap-stats'); if (st) st.textContent = 'Tidak dapat dimuatkan';
        });
    },

    _render: function (res, nm) {
      var stats = gid('ap-stats');
      var n = this._popular.length;
      if (stats) stats.textContent = n ? (n + ' lagu popular · Sumber YouTube Music') : 'Tiada lagu ditemui';

      var playBtn = gid('ap-play'), shBtn = gid('ap-shuffle'), shareBtn = gid('ap-share');
      if (n) {
        if (playBtn) playBtn.disabled = false;
        if (shBtn) shBtn.disabled = false;
      }
      if (shareBtn) shareBtn.disabled = false;

      var body = gid('ap-body');
      if (!body) return;
      var fallback = (window.Player && Player.FI) || '';
      var html = '';

      if (this._popular.length) {
        html += '<section class="ap-sec" data-sec="popular"><div class="ap-sec-head"><h2>Lagu Popular</h2><span>' + this._popular.length + ' lagu</span></div><div class="ap-list">' +
          this._popular.map(function (t, i) {
            return '<button type="button" class="ap-row" data-ap-play="' + i + '" style="--i:' + i + '" aria-label="Putar ' + ea(t.title) + '">' +
              '<span class="ap-row-num">' + (i + 1) + '</span>' +
              '<span class="ap-row-art"><img src="' + ea(t.cover || fallback) + '" loading="lazy" alt="" onerror="this.onerror=null;this.src=\'' + ea(fallback) + '\'"><span class="ap-row-play">' + IC.play + '</span></span>' +
              '<span class="ap-row-main"><strong>' + es(t.title) + '</strong><em>' + es(t.artist || nm) + '</em></span>' +
              '<span class="ap-row-dur" data-dur="' + ea(t.videoId) + '"></span>' +
            '</button>';
          }).join('') + '</div></section>';
      }

      html += '<div id="ap-extra"></div>';

      if (!this._popular.length) {
        html = '<div class="mv5-empty">Tiada lagu popular ditemui untuk artis ini.</div><div id="ap-extra"></div>';
      }
      body.innerHTML = html;
      this._bindRows();
    },

    _loadExtras: function (nm) {
      var self = this;
      var songsReq = fetch(api('search&query=' + encodeURIComponent(nm) + '&type=songs'), { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (d) { return (d && d.result && d.result.songs) || []; })
        .catch(function () { return []; });
      var artistsReq = fetch(api('search&query=' + encodeURIComponent(nm) + '&type=artists'), { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (d) { return (d && d.result && d.result.artists) || []; })
        .catch(function () { return []; });

      Promise.all([songsReq, artistsReq]).then(function (vals) {
        if (gid('artist-modal') === null || !gid('ap-extra')) return;
        if (self._name !== nm) return;
        var songs = vals[0] || [];
        var artists = vals[1] || [];
        self._renderExtras(songs, artists, nm);
      });
    },

    _renderExtras: function (songs, artists, nm) {
      var fallback = (window.Player && Player.FI) || '';
      var self = this;
      var mapped = (songs || []).map(function (s) {
        return {
          videoId: s.videoId, id: s.videoId, title: s.title || '', artist: s.artist || nm,
          album: s.album || '', albumId: s.albumId || '', duration: s.duration || '',
          cover: s.thumbnail || coverOf(s, fallback), ytUrl: s.url || ('https://youtube.com/watch?v=' + s.videoId)
        };
      });

      // fill durations for popular rows from search results (real values only)
      var byVid = {};
      mapped.forEach(function (t) { byVid[t.videoId] = t; });
      self._popular.forEach(function (t) {
        var m = byVid[t.videoId];
        if (m && m.duration) {
          t.duration = m.duration;
          var el = document.querySelector('[data-dur="' + t.videoId + '"]');
          if (el) el.textContent = fmtDur(m.duration);
        }
      });

      // albums derived from real album metadata in search results
      var albums = [], seenAlbum = {};
      mapped.forEach(function (t) {
        if (!t.album || !t.albumId || seenAlbum[t.albumId]) return;
        seenAlbum[t.albumId] = 1;
        albums.push({ id: t.albumId, title: t.album, cover: t.cover });
      });

      // "all songs" = artist top songs + search results, deduped by track id
      var all = dedupe(self._popular.concat(mapped));
      self._songs = all;

      var html = '';
      if (albums.length) {
        html += '<section class="ap-sec" data-sec="albums"><div class="ap-sec-head"><h2>Album &amp; Single</h2><span>' + albums.length + ' item</span></div>' +
          '<div class="ap-rail" data-rail><div class="ap-rail-in">' +
          albums.map(function (a, i) {
            return '<button type="button" class="ap-card ap-card-album" data-album="' + ea(a.id) + '" data-cover="' + ea(a.cover) + '" style="--i:' + i + '">' +
              '<span class="ap-card-art"><img src="' + ea(a.cover || fallback) + '" loading="lazy" alt="" onerror="this.onerror=null;this.src=\'' + ea(fallback) + '\'"></span>' +
              '<span class="ap-card-title">' + es(a.title) + '</span><span class="ap-card-sub">Album</span>' +
            '</button>';
          }).join('') + '</div></div></section>';
      }

      if (all.length) {
        html += '<section class="ap-sec" data-sec="all"><div class="ap-sec-head"><h2>Semua Lagu</h2><span>' + all.length + ' lagu</span></div>' +
          '<div class="ap-grid">' + all.map(function (t, i) {
            return '<button type="button" class="ap-card" data-ap-play="' + i + '" style="--i:' + i + '" aria-label="Putar ' + ea(t.title) + '">' +
              '<span class="ap-card-art"><img src="' + ea(t.cover || fallback) + '" loading="lazy" alt="" onerror="this.onerror=null;this.src=\'' + ea(fallback) + '\'"><span class="ap-card-play">' + IC.play + '</span></span>' +
              '<span class="ap-card-title">' + es(t.title) + '</span>' +
              '<span class="ap-card-sub">' + es(t.album || t.artist || '') + '</span>' +
            '</button>';
          }).join('') + '</div></section>';
      }

      var related = (artists || []).filter(function (a) { return a && a.title && a.title.toLowerCase() !== String(nm).toLowerCase(); }).slice(0, 8);
      if (related.length) {
        html += '<section class="ap-sec" data-sec="related"><div class="ap-sec-head"><h2>Artis Berkaitan</h2></div>' +
          '<div class="ap-rail" data-rail><div class="ap-rail-in">' +
          related.map(function (a, i) {
            return '<button type="button" class="ap-card ap-card-artist" data-artist="' + ea(a.id) + '" data-name="' + ea(a.title) + '" data-cover="' + ea(a.cover) + '" style="--i:' + i + '">' +
              '<span class="ap-card-art round"><img src="' + ea(a.cover || fallback) + '" loading="lazy" alt="" onerror="this.onerror=null;this.src=\'' + ea(fallback) + '\'"></span>' +
              '<span class="ap-card-title">' + es(a.title) + '</span>' +
              '<span class="ap-card-sub">' + es((a.artist || '').replace(/^Artis\s*•\s*/, '')) + '</span>' +
            '</button>';
          }).join('') + '</div></div></section>';
      }

      var extra = gid('ap-extra');
      if (!extra) return;
      extra.innerHTML = html;
      this._bindRows();

      var cards = extra.querySelectorAll('[data-album]');
      for (var i = 0; i < cards.length; i++) {
        cards[i].onclick = function () {
          var aid = this.getAttribute('data-album'), cov = this.getAttribute('data-cover');
          if (window.Album && Album.open) Album.open(aid, cov);
        };
      }
      var acards = extra.querySelectorAll('[data-artist]');
      for (var j = 0; j < acards.length; j++) {
        acards[j].onclick = function () {
          Artist.open(this.getAttribute('data-artist'), this.getAttribute('data-name'), this.getAttribute('data-cover'));
        };
      }
      var rails = extra.querySelectorAll('[data-rail]');
      for (var k = 0; k < rails.length; k++) this._bindRail(rails[k]);

      var allSec = extra.querySelector('[data-sec="all"]');
      var count = all.length;
      var st = gid('ap-stats');
      if (st && count > this._popular.length) st.textContent = count + ' lagu tersedia · Sumber YouTube Music';
    },

    _bindRows: function () {
      var rows = document.querySelectorAll('#artist-modal .ap-row');
      for (var i = 0; i < rows.length; i++) {
        rows[i].addEventListener('animationend', function () { this.style.animation = 'none'; }, { once: true });
      }
    },

    _bindRail: function (el) {
      if (!el || el._apRail) return;
      el._apRail = true;
      var down = false, sx = 0, sl = 0, moved = 0;
      el.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        down = true; moved = 0; sx = e.clientX; sl = el.scrollLeft;
      });
      el.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - sx;
        moved = Math.max(moved, Math.abs(dx));
        if (Math.abs(dx) > 4) {
          el.classList.add('dragging');
          el.scrollLeft = sl - dx;
          if (e.cancelable) e.preventDefault();
        }
      });
      function up() {
        if (!down) return;
        down = false;
        el.classList.remove('dragging');
        if (moved > 6) {
          var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); el.removeEventListener('click', stop, true); };
          el.addEventListener('click', stop, true);
          setTimeout(function () { el.removeEventListener('click', stop, true); }, 60);
        }
      }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    },

    /* ---------------- playback ---------------- */
    play: function (i) {
      if (!this._songs[i] || !window.Player) return;
      Player.playIndex(this._songs, i, 'artist');
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
      setTimeout(Artist._refreshPlayFab, 200);
    },

    playAll: function (shuffle) {
      if (!this._songs.length || !window.Player) return;
      var S = window.S || Player.S;
      if (S) S.isShuffle = !!shuffle;
      var idx = 0;
      if (shuffle) idx = Math.floor(Math.random() * this._songs.length);
      Player.playIndex(this._songs, idx, 'artist');
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
      setTimeout(Artist._refreshPlayFab, 200);
    },

    _refreshPlayFab: function () {
      var b = gid('ap-play');
      if (!b) return;
      var S = window.S || (window.Player && Player.S);
      if (!S || !S.ct) return;
      var cur = S.ct.videoId || S.ct.id;
      var au = gid('audio');
      var found = Artist._songs.some(function (t) { return (t.videoId || t.id) === cur; });
      var playing = found && au && !au.paused;
      b.innerHTML = (playing ? IC.pause : IC.play) + '<span>' + (playing ? 'Jeda' : 'Putar Semua') + '</span>';
    },

    _startWatch: function () {
      this._stopWatch();
      this._watch = setInterval(function () {
        var m = gid('artist-modal');
        if (!m || m.style.display === 'none') { Artist._stopWatch(); return; }
        Artist._refreshPlayFab();
      }, 1200);
    },
    _stopWatch: function () { if (this._watch) { clearInterval(this._watch); this._watch = null; } },

    /* ---------------- follow (real profile only) ---------------- */
    _resolveFollow: function (nm) {
      var self = this;
      if (!window.MalzAuth || !MalzAuth.ready) return;
      MalzAuth.ready.then(function (A) {
        if (!A || !A.user || !A.client) return;
        var q = A.client.from('profiles').select('id,username,display_name,avatar_url');
        Promise.all([
          q.eq('display_name', nm).limit(1),
          A.client.from('profiles').select('id,username,display_name,avatar_url').eq('username', nm).limit(1)
        ]).then(function (rs) {
          var prof = (rs[0] && rs[0].data && rs[0].data[0]) || (rs[1] && rs[1].data && rs[1].data[0]) || null;
          if (!prof || !prof.id) return;
          self._followId = prof.id;
          return A.client.from('user_followers').select('followee_id').eq('follower_id', A.user.id).eq('followee_id', prof.id).limit(1)
            .then(function (r) {
              self._following = !!(r && r.data && r.data.length);
              var b = gid('ap-follow');
              if (!b) return;
              b.hidden = false;
              b.setAttribute('aria-pressed', self._following ? 'true' : 'false');
              b.innerHTML = (self._following ? IC.check : IC.plus) + '<span>' + (self._following ? 'Mengikuti' : 'Ikuti') + '</span>';
            });
        }).catch(function () {});
      });
    },

    toggleFollow: function () {
      var self = this;
      if (!this._followId || !window.MalzAuth || !MalzAuth.client) return;
      var A = MalzAuth;
      if (!A.user) { toast('Log masuk untuk mengikuti'); return; }
      var b = gid('ap-follow');
      if (b) b.disabled = true;
      var call = this._following
        ? A.client.rpc('unfollow_user', { p_followee: this._followId })
        : A.client.rpc('follow_user', { p_followee: this._followId });
      call.then(function () {
        self._following = !self._following;
        if (b) {
          b.setAttribute('aria-pressed', self._following ? 'true' : 'false');
          b.innerHTML = (self._following ? IC.check : IC.plus) + '<span>' + (self._following ? 'Mengikuti' : 'Ikuti') + '</span>';
        }
        toast(self._following ? 'Mengikuti artis' : 'Berhenti mengikuti');
      }).catch(function () {
        toast('Gagal mengemas kini status ikut');
      }).then(function () { if (b) b.disabled = false; });
    }
  };

  window.Artist = Artist;
  window.addEventListener('popstate', function () { Artist._onPop(); });
})();
