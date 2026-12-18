(function () {
  'use strict';

  function gid(id) { return document.getElementById(id); }
  function es(s) { if (s == null) return ''; var d = document.createElement('div'); d.textContent = String(s); return d.innerHTML; }
  function escAttr(s) { if (s == null) return ''; return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var _thumbCache = {};

  function pickThumb(t) {
    if (!t) return '';
    var key = (t.videoId || t.id || t.browseId || '') + '|' + (t.title || t.name || '');
    if (_thumbCache[key]) return _thumbCache[key];

    var list = [];

    if (t.thumbnails && Array.isArray(t.thumbnails)) {
      t.thumbnails.forEach(function (th) {
        var u = typeof th === 'string' ? th : (th.url || '');
        var w = typeof th === 'object' ? (th.width || 0) : 0;
        var h = typeof th === 'object' ? (th.height || 0) : 0;
        if (u) list.push({ url: u, w: w, h: h });
      });
    }

    if (t.thumbnail) list.push({ url: t.thumbnail, w: 0, h: 0 });
    if (t.cover) list.push({ url: t.cover, w: 0, h: 0 });

    if (!list.length) { _thumbCache[key] = ''; return ''; }

    var best = null;
    var bestScore = -1;

    list.forEach(function (x) {
      var url = String(x.url);
      if (!/^https?:\/\//i.test(url) && !/^data:image\//i.test(url) && !/^\//.test(url)) return;

      var score = 0;
      if (x.w > 0 && x.h > 0) {
        var ratio = x.w / x.h;
        var squareDiff = Math.abs(ratio - 1);
        score -= squareDiff * 100;
        score += Math.min(x.w, 1000) / 10;
      } else {
        score -= 5;
      }
      var u = url.toLowerCase();
      if (u.indexOf('=w544-h544') !== -1 || u.indexOf('=w800-h800') !== -1) score += 50;
      if (u.indexOf('=w226-h226') !== -1) score += 20;
      if (u.indexOf('=w576-h576') !== -1) score += 30;
      if (u.indexOf('hqdefault') !== -1) score -= 10;
      if (u.indexOf('maxresdefault') !== -1) score += 30;
      if (u.indexOf('sddefault') !== -1) score -= 5;
      if (score > bestScore) { bestScore = score; best = url; }
    });

    if (best && best.indexOf('i.ytimg.com/vi/') !== -1) {
      best = best.replace('i.ytimg.com/vi/', 'i.ytimg.com/vi_webp/').replace(/(hqdefault|mqdefault|sddefault|default)\.(jpg|jpeg|png)/i, 'hqdefault.webp');
    }

    best = best || '';
    _thumbCache[key] = best;
    return best;
  }

  window.pickThumb = pickThumb;

  var POPULAR = [
    'Trending 2026',
    'Lagu Indonesia Populer',
    'Viral TikTok',
    'Top Hits Global',
    'K-Pop Hits',
    'Chill Lofi',
    'Pop Indonesia',
    'Dangdut Koplo',
    'EDM Party',
    'Romantis',
    'Nostalgia 2000an',
    'Gaming Music'
  ];

  /* V5.0 genre grid — labels/colors/icons from malz-musify-reference.html;
     q = real catalog search query (genre names as typed queries). */
  var GENRES = [
    { label: 'Pop Indonesia', color: '#e82d05', icon: 'mic', q: 'Pop Indonesia' },
    { label: 'Dangdut & Koplo', color: '#8e67ad', icon: 'drum', q: 'Dangdut Koplo' },
    { label: 'Indie & Senja', color: '#1c305e', icon: 'city', q: 'Indie Senja' },
    { label: 'Galau', color: '#477b8f', icon: 'rain', q: 'Galau' },
    { label: 'DJ / Remix', color: '#ee0755', icon: 'headphones', q: 'DJ Remix' },
    { label: 'Jawa / Ambyar', color: '#513d50', icon: 'fire', q: 'Jawa Ambyar' },
    { label: 'Rock', color: '#ed1129', icon: 'guitar', q: 'Rock' },
    { label: 'Akustik & Santai', color: '#168600', icon: 'coffee', q: 'Akustik Santai' },
    { label: 'K-Pop', color: '#dc0b82', icon: 'star', q: 'K-Pop' },
    { label: 'Hip-Hop', color: '#b95800', icon: 'mic', q: 'Hip-Hop' },
    { label: 'Nostalgia 2000an', color: '#005d50', icon: 'disc', q: 'Nostalgia 2000an' },
    { label: 'Podcast', color: '#267b65', icon: 'radio', q: 'Podcast Indonesia' }
  ];
  var GENRE_ICON_PATHS = {
    mic: '<rect x="9" y="2" width="6" height="12" rx="3" fill="#9dd3de"/><path d="M6 10v2a6 6 0 0 0 12 0v-2M12 18v4M8 22h8"/>',
    drum: '<ellipse cx="12" cy="9" rx="9" ry="4" fill="#ffdf94"/><path d="M3 9v8c0 5 18 5 18 0V9M6 12v7m6-6v7m6-8v7M3 2l10 7m8-7-8 7"/>',
    city: '<path d="M2 22V10h6v12M8 22V3h7v19m0 0V8h7v14M4 13h1m-1 4h1m6-11h1m-1 4h1m-1 4h1m1 4h1m6-7h1m-1 5h1"/>',
    rain: '<path d="M6 15a4 4 0 1 1 .8-7.9A6 6 0 0 1 18 8a3.5 3.5 0 0 1 0 7z" fill="#dff5ff"/><path d="m7 18-2 3m7-3-2 3m7-3-2 3" stroke="#80ddff"/>',
    headphones: '<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="5" height="9" rx="2" fill="#333"/><rect x="16" y="12" width="5" height="9" rx="2" fill="#333"/>',
    fire: '<path d="M13 2c1 5-3 6-2 10 2-1 4-3 4-5 4 4 6 7 4 11-2 5-12 5-14-1-2-5 2-8 4-10 0 3 1 3 1 3z" fill="#ff8c32" stroke="#ffdb78"/>',
    guitar: '<path d="m13 11 8-8 2 2-8 8c2 4-2 8-5 7-3 4-8 2-8-2 0-3 3-4 4-5 0-4 4-5 7-2z" fill="#ef9846"/><circle cx="10" cy="16" r="2"/>',
    coffee: '<path d="M3 9h15v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z" fill="#e7dbca"/><path d="M18 10h2a2 2 0 0 1 0 5h-2M2 22h18M8 2v3m5-3v3"/>',
    star: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" fill="#ffe572"/>',
    disc: '<circle cx="12" cy="12" r="10" fill="#99d9d6"/><circle cx="12" cy="12" r="3" fill="#333"/><path d="m5 5 3 3m8 8 3 3"/>',
    radio: '<rect x="2" y="7" width="20" height="14" rx="2" fill="#ebac45"/><path d="M4 7 20 2M5 11h6m-6 3h6m-6 3h6"/><circle cx="17" cy="15" r="3"/>'
  };
  function genreIcon(name) {
    var inner = GENRE_ICON_PATHS[name] || GENRE_ICON_PATHS.mic;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }

  var SUGGEST_TRIGGER = [
    'lagu', 'pop', 'rock', 'jazz', 'kpop', 'dangdut', 'lofi', 'chill',
    'romantis', 'sedih', 'galau', 'semangat', 'party', 'study', 'tidur'
  ];

  var Search = {
    filter: 'songs',
    _songs: [], _artists: [], _albums: [],
    _abortSuggest: null,
    _abortSearch: null,
    _suggestTimer: null,
    _suggestCache: {},
    _lastQuery: '',

    render: function () {
      var el = gid('view-search');
      if (!el) return;
      el.style.display = 'block';
      if (el.dataset.rendered) return;
      el.dataset.rendered = '1';

      el.innerHTML =
        '<section class="mv5-search-head">' +
          '<h1 class="mv5-search-title">Cari</h1>' +
          '<form id="search-form"><label class="mv5-searchbar">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>' +
            '<input id="search-input" type="search" placeholder="Apa yang ingin kamu dengarkan?" aria-label="Cari musik" autocomplete="off">' +
          '</label><button type="submit" class="mv5-sr-submit" aria-label="Cari">Cari</button></form>' +
          '<div id="suggest-box" style="display:none;margin-top:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:8px 0;"></div>' +
          '<div id="filter-tabs" style="display:none;gap:6px;margin-top:16px;flex-wrap:wrap;">' +
            '<button class="filter-btn active" data-f="songs" onclick="Search.setFilter(\'songs\')">Musik</button>' +
            '<button class="filter-btn" data-f="artists" onclick="Search.setFilter(\'artists\')">Artis</button>' +
            '<button class="filter-btn" data-f="albums" onclick="Search.setFilter(\'albums\')">Album</button>' +
          '</div>' +
        '</section>' +
        '<div id="search-results" style="padding:0 20px 40px;"></div>';

      var form = gid('search-form');
      if (form) form.addEventListener('submit', this.onSubmit.bind(this));

      var input = gid('search-input');
      if (input) {
        input.addEventListener('input', this.onInput.bind(this));
        input.addEventListener('focus', this.onInput.bind(this));
      }

      this.renderDefault();
    },

    renderDefault: function () {
      var res = gid('search-results');
      if (!res) return;
      res.innerHTML =
        '<div>' +
          '<h2 class="mv5-browse-title" style="margin-top:2px;">Jelajahi semua</h2>' +
          '<div class="mv5-cat-grid">' + GENRES.map(function (g, i) {
            return '<button type="button" class="mv5-cat" style="--tile:' + escAttr(g.color) + ';--i:' + i + '" data-genre-q="' + escAttr(g.q) + '" aria-label="Genre ' + escAttr(g.label) + '">' +
              '<strong>' + es(g.label) + '</strong>' +
              '<span class="mv5-tile-art" aria-hidden="true">' + genreIcon(g.icon) + '</span>' +
            '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div style="margin-top:26px;">' +
          '<div class="mv5-trend-title">Trending Sekarang</div>' +
          '<div class="search-grid" id="popular-grid"></div>' +
        '</div>';
      var genreBtns = res.querySelectorAll('[data-genre-q]');
      for (var gb = 0; gb < genreBtns.length; gb++) {
        (function (btn) {
          btn.addEventListener('click', function () { Search.quickQuery(btn.getAttribute('data-genre-q')); });
        })(genreBtns[gb]);
      }
      var grid = gid('popular-grid');
      if (!grid) return;
      grid.innerHTML = POPULAR.slice(0, 6).map(function (q) {
        return '<div class="search-card" onclick="Search.quickQuery(\'' + escAttr(q) + '\')">' +
          '<div class="search-card-img mv5-trend-img" data-trend-q="' + escAttr(q) + '">' +
            '<span class="mv5-trend-fallback" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></span>' +
            '<img alt="" loading="lazy" onload="this.classList.add(\'mv5-loaded\')" onerror="this.remove()">' +
          '</div>' +
          '<div class="search-card-title">' + es(q) + '</div>' +
          '<div class="search-card-sub">Trending</div>' +
        '</div>';
      }).join('');
      this._loadTrendCovers(grid);
    },

    /* Real catalog cover per trending query (first song thumbnail that loads);
       cached 7d only after a successful load. Falls back silently to the
       music-note placeholder if the catalog has no usable cover. */
    _loadTrendCovers: function (grid) {
      var boxes = grid.querySelectorAll('[data-trend-q]');
      var cache = {};
      try { cache = JSON.parse(localStorage.getItem('malz_mv5_trend_v1') || '{}'); } catch (e) {}
      var self = this;
      function tryUrls(box, img, urls, idx) {
        if (!img || idx >= urls.length) {
          var qq = box.getAttribute('data-trend-q');
          if (cache[qq]) { delete cache[qq]; try { localStorage.setItem('malz_mv5_trend_v1', JSON.stringify(cache)); } catch (e) {} }
          return;
        }
        var url = urls[idx];
        if (!url) { tryUrls(box, img, urls, idx + 1); return; }
        img.onerror = function () { tryUrls(box, img, urls, idx + 1); };
        img.onload = function () {
          img.classList.add('mv5-loaded');
          var q = box.getAttribute('data-trend-q');
          cache[q] = { url: url, exp: Date.now() + 7 * 24 * 3600 * 1000 };
          try { localStorage.setItem('malz_mv5_trend_v1', JSON.stringify(cache)); } catch (e) {}
        };
        img.src = url;
      }
      boxes.forEach(function (box) {
        var q = box.getAttribute('data-trend-q');
        var img = box.querySelector('img');
        if (!img) return;
        var hit = cache[q];
        if (hit && hit.url && hit.exp > Date.now()) { tryUrls(box, img, [hit.url], 0); return; }
        fetch(window.MALZ_CONFIG.api + 'search&query=' + encodeURIComponent(q) + '&type=songs')
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var songs = self.normalize(d).songs.slice(0, 3);
            tryUrls(box, img, songs.map(function (s) { return pickThumb(s); }), 0);
          })
          .catch(function () {});
      });
    },

    onInput: function () {
      var input = gid('search-input');
      if (!input) return;
      var q = input.value.trim();
      var box = gid('suggest-box');
      if (!box) return;

      clearTimeout(this._suggestTimer);

      if (q.length < 2) {
        box.style.display = 'none';
        if (q.length === 0) this.renderDefault();
        return;
      }

      var self = this;
      this._suggestTimer = setTimeout(function () {
        self.fetchSuggest(q);
      }, 300);
    },

    fetchSuggest: function (q) {
      var box = gid('suggest-box');
      if (!box) return;
      var key = q.toLowerCase();
      if (this._suggestCache[key] && this._suggestCache[key].exp > Date.now()) {
        this.renderSuggest(this._suggestCache[key].data, q);
        return;
      }
      var self = this;
      if (this._abortSuggest) try { this._abortSuggest.abort(); } catch (e) {}
      this._abortSuggest = new AbortController();

      fetch(window.MALZ_CONFIG.api + 'suggest&query=' + encodeURIComponent(q), { signal: this._abortSuggest.signal })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var items = [];
          if (Array.isArray(d)) items = d;
          else if (d && Array.isArray(d.result)) items = d.result;
          else if (d && d.result && Array.isArray(d.result.suggestions)) items = d.result.suggestions;
          self._suggestCache[key] = { data: items, exp: Date.now() + 60000 };
          self.renderSuggest(items, q);
        })
        .catch(function (e) {
          if (e && e.name === 'AbortError') return;
          self.renderSuggest(self.fallbackSuggest(q), q);
        });
    },

    fallbackSuggest: function (q) {
      var lower = q.toLowerCase();
      var out = [];
      SUGGEST_TRIGGER.forEach(function (word) {
        if (word.indexOf(lower) !== -1 || lower.indexOf(word) !== -1) out.push(q + ' ' + word);
      });
      POPULAR.forEach(function (p) {
        if (p.toLowerCase().indexOf(lower) !== -1) out.push(p);
      });
      if (out.length === 0) {
        out.push(q);
        out.push(q + ' viral');
        out.push(q + ' populer');
      }
      return out.slice(0, 6);
    },

    renderSuggest: function (items, q) {
      var box = gid('suggest-box');
      if (!box) return;
      if (!items || !items.length) { box.style.display = 'none'; return; }
      box.innerHTML = items.slice(0, 8).map(function (s) {
        var text = typeof s === 'string' ? s : (s.title || s.query || s.name || '');
        if (!text) return '';
        return '<div class="suggest-item" onclick="Search.quickQuery(\'' + escAttr(text) + '\')" style="display:flex;align-items:center;gap:12px;padding:12px 18px;cursor:pointer;transition:background .2s;" onmouseover="this.style.background=\'rgba(255,255,255,0.05)\'" onmouseout="this.style.background=\'transparent\'">' +
          '<svg viewBox="0 0 24 24" style="width:16px;height:16px;stroke:rgba(255,255,255,0.4);fill:none;stroke-width:2;flex-shrink:0;">' +
            '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>' +
          '</svg>' +
          '<span style="font-size:13px;color:rgba(255,255,255,0.8);">' + es(text) + '</span>' +
          '<svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:rgba(255,255,255,0.2);fill:none;stroke-width:2;margin-left:auto;flex-shrink:0;">' +
            '<polyline points="9 18 15 12 9 6"/>' +
          '</svg>' +
        '</div>';
      }).join('');
      box.style.display = 'block';
    },

    quickQuery: function (q) {
      var input = gid('search-input');
      if (input) input.value = q;
      var box = gid('suggest-box');
      if (box) box.style.display = 'none';
      var tabs = gid('filter-tabs');
      if (tabs) tabs.style.display = 'flex';
      this.fetchAll(q);
    },

    onSubmit: function (e) {
      e.preventDefault();
      var q = (gid('search-input').value || '').trim();
      if (!q) return;
      var box = gid('suggest-box');
      if (box) box.style.display = 'none';
      var tabs = gid('filter-tabs');
      if (tabs) tabs.style.display = 'flex';
      this.fetchAll(q);
    },

    setFilter: function (f) {
      this.filter = f;
      var btns = document.querySelectorAll('#filter-tabs .filter-btn');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', btns[i].getAttribute('data-f') === f);
      this.show();
    },

    fetchAll: function (q) {
      var res = gid('search-results');
      if (res) res.innerHTML = '<div class="search-grid" aria-hidden="true">' + new Array(7).join('<div class="mv5-skel-card"></div>') + '</div>';
      if (this._abortSearch) try { this._abortSearch.abort(); } catch (e) {}
      this._abortSearch = new AbortController();

      var self = this;
      this._lastQuery = q;

      fetch(window.MALZ_CONFIG.api + 'search&query=' + encodeURIComponent(q) + '&type=all', { signal: this._abortSearch.signal })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var s = self.normalize(d);
          self._songs = s.songs;
          self._artists = s.artists;
          self._albums = s.albums;
          self.show();
        })
        .catch(function (e) {
          if (e && e.name === 'AbortError') return;
          self._songs = [];
          self._artists = [];
          self._albums = [];
          var res = gid('search-results');
          if (res) res.innerHTML = '<div style="text-align:center;padding:40px 20px;"><p style="color:rgba(255,255,255,0.5);font-size:14px;">Tidak dapat memuat hasil.</p><button type="button" class="mv5-retry" onclick="Search.fetchAll(Search._lastQuery)">Cuba lagi</button></div>';
        });
    },

    normalize: function (d) {
      var out = { songs: [], artists: [], albums: [] };
      if (!d) return out;
      var r = d.result || d.data || d;
      if (Array.isArray(r)) { out.songs = r; return out; }
      if (r.result && typeof r.result === 'object') r = r.result;
      if (r.songs && Array.isArray(r.songs)) out.songs = r.songs;
      if (r.tracks && Array.isArray(r.tracks)) out.songs = r.tracks;
      if (r.items && Array.isArray(r.items) && !out.songs.length) out.songs = r.items;
      if (r.artists && Array.isArray(r.artists)) out.artists = r.artists;
      if (r.albums && Array.isArray(r.albums)) out.albums = r.albums;
      if (r.playlists && Array.isArray(r.playlists)) out.albums = out.albums.concat(r.playlists);
      if (r.data && typeof r.data === 'object') {
        if (r.data.songs && Array.isArray(r.data.songs) && !out.songs.length) out.songs = r.data.songs;
        if (r.data.artists && Array.isArray(r.data.artists) && !out.artists.length) out.artists = r.data.artists;
        if (r.data.albums && Array.isArray(r.data.albums) && !out.albums.length) out.albums = r.data.albums;
      }
      return out;
    },

    show: function () {
      var el = gid('search-results');
      if (!el) return;
      var FI = window.Player ? Player.FI : '';
      var list = this.filter === 'songs' ? this._songs : (this.filter === 'artists' ? this._artists : this._albums);

      if (!list.length) {
        var other = (this.filter === 'songs') ? (this._artists.length + this._albums.length) :
                    (this.filter === 'artists') ? (this._songs.length + this._albums.length) :
                    (this._songs.length + this._artists.length);
        if (other > 0) {
          var tabs = gid('filter-tabs');
          if (tabs) tabs.style.display = 'flex';
          var best = this._songs.length ? 'songs' : (this._artists.length ? 'artists' : 'albums');
          this.filter = best;
          var btns = document.querySelectorAll('#filter-tabs .filter-btn');
          for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', btns[i].getAttribute('data-f') === best);
          list = best === 'songs' ? this._songs : (best === 'artists' ? this._artists : this._albums);
        }
      }

      if (!list.length) {
        el.innerHTML = '<div style="text-align:center;padding:40px 20px;">' +
          '<svg viewBox="0 0 24 24" style="width:48px;height:48px;stroke:rgba(255,255,255,0.2);fill:none;stroke-width:1.5;margin:0 auto 16px;display:block;">' +
            '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>' +
          '</svg>' +
          '<p style="color:rgba(255,255,255,0.5);font-size:14px;margin-bottom:4px;">Tiada hasil untuk "' + es(this._lastQuery) + '"</p>' +
          '<p style="color:rgba(255,255,255,0.3);font-size:12px;">Cuba kata kunci lain</p>' +
        '</div>';
        return;
      }

      var self = this;
      el.innerHTML = '<div class="search-grid">' + list.map(function (t, i) {
        var cover = pickThumb(t) || FI;
        var title = t.title || t.name || 'Unknown';
        var artist = t.artist || t.subtitle || '';
        var cb = self.filter === 'songs' ? 'Search.playSong' : (self.filter === 'artists' ? 'Search.playArtist' : 'Search.playAlbum');
        var key = escAttr(t.videoId || t.id || '');
        var isSong = self.filter === 'songs';
        return '<div class="search-card" data-track-id="' + key + '" style="--i:' + i + '" onclick="' + cb + '(' + i + ')">' +
          '<div class="search-card-img"><img src="' + escAttr(cover) + '" alt="' + escAttr(title) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + escAttr(FI) + '\'">' + '<button class="card-more" type="button" aria-label="Menu" onclick="event.stopPropagation();Search.openMenu(' + i + ')">&#8942;</button></div>' +
          '<div class="search-card-title">' + es(title) + '</div>' +
          (artist ? '<div class="search-card-sub">' + es(artist) + '</div>' : '') +
        '</div>';
      }).join('') + '</div>';
    },

    openMenu: function (i) {
      var t = this._songs[i]; if (!t) return;
      var trackUrl = 'https://malz-official.com/music/m-' + encodeURIComponent(t.videoId || t.id || '');
      var text = (t.title || 'Lagu') + ' — ' + (t.artist || 'Malz-Musify') + '\n' + trackUrl;
      var old = document.getElementById('search-track-menu'); if (old) old.remove(); var m = document.createElement('div'); m.id='search-track-menu'; m.className='track-menu'; m.innerHTML='<div class="track-menu-backdrop"></div><div class="track-menu-box"><b>'+es(t.title||'Lagu')+'</b><button data-action="copy">Copy link</button><button data-action="share">Share link</button><button data-action="play">Putar</button><button data-action="close">Tutup</button></div>';
      document.body.appendChild(m);
      m.querySelector('[data-action="copy"]').onclick=function(){navigator.clipboard.writeText(trackUrl);};
      m.querySelector('[data-action="share"]').onclick=function(){m.remove();if(window.MALZ_V6 && MALZ_V6.openShare) MALZ_V6.openShare('song',t);else if(navigator.share) navigator.share({title:t.title||'Lagu',url:trackUrl}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(trackUrl);};
      m.querySelector('[data-action="play"]').onclick=function(){Search.playSong(i);m.remove();};
      m.querySelector('[data-action="close"]').onclick=function(){m.remove();};
      m.querySelector('.track-menu-backdrop').onclick=function(){m.remove();};
    },

    playSong: function (i) {
      var list = this._songs.map(function (s) {
        var vid = s.videoId || s.id;
        return {
          id: vid,
          videoId: vid,
          title: s.title || s.name,
          artist: s.artist || '',
          cover: pickThumb(s),
          artistId: s.artistId || '',
          ytUrl: s.url || ('https://youtube.com/watch?v=' + vid)
        };
      });
      if (list[i] && window.Player) Player.playIndex(list, i, 'search');
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
    },

    playArtist: function (i) {
      var a = this._artists[i];
      if (a && window.Artist) Artist.open(a.id || a.artistId || a.browseId, a.title || a.name, pickThumb(a));
    },

    playAlbum: function (i) {
      var a = this._albums[i];
      if (a && window.Album) Album.open(a.id || a.browseId || a.albumId, pickThumb(a));
    }
  };

  window.Search = Search;

})();