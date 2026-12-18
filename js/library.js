(function () {
  'use strict';

  function gid(id) { return document.getElementById(id); }
  /* Maintenance terpusat — tiada permintaan Spotify dari Library. */
  function spMaint() { return (window.MALZ_FLAGS || {}).spotifyMaintenance === true; }
  function es(s) { if (s == null) return ''; var d = document.createElement('div'); d.textContent = String(s); return d.innerHTML; }
  function escAttr(s) { if (s == null) return ''; return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function getPlaylists() {
    try { return JSON.parse(localStorage.getItem('malz_playlists') || '[]'); } catch (e) { return []; }
  }
  function savePlaylists(p) {
    try { localStorage.setItem('malz_playlists', JSON.stringify(p)); } catch (e) {}
  }

  var Library = {
    tab: function (name) {
      this._tab = name;
      var mine = gid('library-mine'), sp = gid('library-spotify');
      if (mine) mine.style.display = name === 'mine' ? 'block' : 'none';
      if (sp) sp.style.display = name === 'spotify' ? 'block' : 'none';
      es2('[data-lib-tab]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.libTab === name); });
      if (spMaint()) return;
      if (name === 'spotify' && !sp.__loaded) { sp.__loaded = true; Library.spotify(); }
    },

    render: function () {
      var el = gid('view-library');
      if (!el) return;
      el.style.display = 'block';
      var pls = getPlaylists();
      var FI = window.Player ? Player.FI : '';
      var tab = this._tab || 'mine';
      if (spMaint()) tab = 'mine';

      el.innerHTML =
        '<section style="padding:90px 20px 12px;">' +
          '<h1 style="font-size:26px;font-weight:900;color:var(--text,#fff);margin-bottom:14px;">Library</h1>' +
          '<div class="lib-tabs" role="tablist" aria-label="Sumber library">' +
            '<button type="button" class="lib-tab' + (tab === 'mine' ? ' is-active' : '') + '" data-lib-tab="mine" role="tab" aria-selected="' + (tab === 'mine') + '">Playlist Saya</button>' +
            (spMaint() ? '' : '<button type="button" class="lib-tab' + (tab === 'spotify' ? ' is-active' : '') + '" data-lib-tab="spotify" role="tab" aria-selected="' + (tab === 'spotify') + '">Spotify</button>') +
          '</div>' +
        '</section>' +
        '<div id="library-mine" style="padding:0 20px 40px;display:' + (tab === 'mine' ? 'block' : 'none') + '">' +
          '<button onclick="Library.createNew()" style="width:100%;padding:14px;border-radius:14px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12);color:var(--text,#fff);font-weight:700;font-size:13px;cursor:pointer;margin-bottom:20px;">+ Buat Playlist Baru</button>' +
          '<div id="library-list"></div>' +
        '</div>' +
        '<div id="library-spotify" style="padding:0 20px 60px;display:' + (tab === 'spotify' ? 'block' : 'none') + '"><p class="sp-meta">Memuatkan Spotify…</p></div>';

      es2('[data-lib-tab]').forEach(function (b) {
        b.addEventListener('click', function () { Library.tab(b.dataset.libTab); });
      });
      var sp = gid('library-spotify');
      if (sp && tab === 'spotify') { sp.__loaded = true; this.spotify(); }

      var list = gid('library-list');
      if (!list) return;
      if (!pls.length) {
        list.innerHTML = '<div style="text-align:center;padding:40px 20px;color:var(--text-3,rgba(255,255,255,0.4));">' +
          '<p style="font-size:14px;margin-bottom:4px;">Belum ada playlist</p>' +
          '<p style="font-size:12px;">Buat playlist pertamamu</p>' +
        '</div>';
        return;
      }
      var abtn = 'background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.14);color:var(--text,#fff);border-radius:999px;padding:5px 10px;font-size:10px;font-weight:700;cursor:pointer;';
      list.innerHTML = '<div class="search-grid">' + pls.map(function (p, i) {
        var cover = p.cover || (p.songs && p.songs[0] ? p.songs[0].cover : FI);
        return '<div class="search-card" onclick="Library.open(' + i + ')">' +
          '<div class="search-card-img"><img loading="lazy" src="' + escAttr(cover) + '" alt="" onerror="this.src=\'' + FI + '\'"></div>' +
          '<div class="search-card-title">' + es(p.name) + '</div>' +
          '<div class="search-card-sub">' + (p.songs ? p.songs.length : 0) + ' lagu</div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;" onclick="event.stopPropagation()">' +
            '<button type="button" style="' + abtn + '" onclick="Library.detail(' + i + ')">Detail</button>' +
            '<button type="button" style="' + abtn + '" onclick="Library.rename(' + i + ')">Rename</button>' +
            '<button type="button" style="' + abtn + '" onclick="Library.share(' + i + ')">Share</button>' +
            '<button type="button" style="' + abtn + '" onclick="Library.remove(' + i + ')">Padam</button>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    },

    open: function (i) {
      var pls = getPlaylists();
      var p = pls[i];
      if (!p || !p.songs || !p.songs.length) { if (App && App.toast) App.toast('Playlist kosong'); return; }
      if (window.Player) Player.playIndex(p.songs, 0, 'library');
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
    },

    rename: function (i) {
      var pls = getPlaylists(); var p = pls[i]; if (!p) return;
      var n = prompt('Nama baharu:', p.name); if (!n || !n.trim()) return;
      p.name = n.trim().slice(0, 60); savePlaylists(pls); this.render();
      if (window.App && App.toast) App.toast('Playlist dinamakan semula');
    },
    remove: function (i) {
      var pls = getPlaylists(); var p = pls[i]; if (!p) return;
      if (!confirm('Padam playlist "' + p.name + '"?')) return;
      pls.splice(i, 1); savePlaylists(pls); this.render();
      if (window.App && App.toast) App.toast('Playlist dipadam');
    },
    share: function (i) {
      var pls = getPlaylists(); var p = pls[i]; if (!p) return;
      var first = p.songs && p.songs[0];
      if (first && window.MALZ_V6 && MALZ_V6.openShare) { MALZ_V6.openShare('song', first); if (window.App) App.toast('Playlist disimpan lokal; hanya lagu pertama dikongsi.'); return; }
      var url = 'https://malz-official.com/music/' + (first ? 'm-' + encodeURIComponent(first.videoId || first.id) : '');
      var text = first ? 'Lagu pertama daripada playlist ' + p.name : 'MALZ-MUSIFY';
      if (navigator.share) { navigator.share({ title: p.name, text: text, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(text + "\n" + url).then(function () { if (window.App) App.toast('Pautan disalin'); }, function () { if (window.App) App.toast(text); });
      else if (window.App) App.toast(text);
    },
    addCurrent: function (i) {
      var S = window.S; if (!S || !S.ct) { if (window.App) App.toast('Tiada lagu sedang diputar'); return; }
      var pls = getPlaylists(); var p = pls[i]; if (!p) return;
      p.songs = p.songs || [];
      p.songs.push({ videoId: S.ct.videoId || S.ct.id, id: S.ct.videoId || S.ct.id, title: S.ct.title || '', artist: S.ct.artist || '', cover: S.ct.cover || '', ytUrl: S.ct.ytUrl || '' });
      savePlaylists(pls); this.detail(i);
      if (window.App && App.toast) App.toast('Lagu ditambah');
    },
    moveSong: function (i, from, dir) {
      var pls = getPlaylists(); var p = pls[i]; if (!p || !p.songs) return;
      var to = from + dir; if (to < 0 || to >= p.songs.length) return;
      var t = p.songs.splice(from, 1)[0]; p.songs.splice(to, 0, t);
      savePlaylists(pls); this.detail(i);
    },
    removeSong: function (i, idx) {
      var pls = getPlaylists(); var p = pls[i]; if (!p || !p.songs) return;
      p.songs.splice(idx, 1); savePlaylists(pls); this.detail(i);
    },
    detail: function (i) {
      var pls = getPlaylists(); var p = pls[i]; if (!p) return;
      var m = gid('library-modal'); if (!m) return;
      var FI = window.Player ? Player.FI : '';
      var q = (this._q || '').toLowerCase();
      var rows = (p.songs || []).map(function (t, idx) {
        if (q && ((t.title || '') + ' ' + (t.artist || '')).toLowerCase().indexOf(q) === -1) return '';
        return '<div style="display:flex;gap:10px;align-items:center;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,0.06);">' +
          '<img loading="lazy" src="' + escAttr(t.cover || FI) + '" alt="" style="width:40px;height:40px;border-radius:8px;object-fit:cover;">' +
          '<div style="flex:1;min-width:0;"><b style="display:block;font-size:13px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + es(t.title) + '</b><span style="font-size:11px;color:rgba(255,255,255,0.55);">' + es(t.artist) + '</span></div>' +
          '<button type="button" onclick="Library.moveSong(' + i + ',' + idx + ',-1)" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.14);color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg></button>' +
          '<button type="button" onclick="Library.moveSong(' + i + ',' + idx + ',1)" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.14);color:#fff;width:28px;height:28px;border-radius:50%;cursor:pointer;"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
          '<button type="button" onclick="Library.removeSong(' + i + ',' + idx + ')" style="background:rgba(117,117,117,0.14);border:1px solid rgba(149,149,149,0.3);color:#afafaf;width:28px;height:28px;border-radius:50%;cursor:pointer;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
        '</div>';
      }).join('');
      m.style.display = 'block';
      m.innerHTML = '<div style="position:fixed;inset:0;background:rgba(4,4,4,0.72);backdrop-filter:blur(8px);z-index:300;" onclick="Library.closeDetail()"></div>' +
        '<div style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,94vw);max-height:86vh;overflow-y:auto;background:linear-gradient(180deg,rgba(30,30,30,.97),rgba(12,12,12,.98));border:1px solid rgba(255,255,255,0.18);border-radius:22px;padding:18px;z-index:301;color:#fff;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;"><h3 style="margin:0;font-size:17px;font-weight:800;">' + es(p.name) + '</h3>' +
          '<button type="button" onclick="Library.closeDetail()" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.16);color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
          '<p style="font-size:12px;color:rgba(255,255,255,0.55);margin:6px 0 12px;">' + (p.songs ? p.songs.length : 0) + ' lagu</p>' +
          '<input id="lib-detail-q" type="search" placeholder="Cari dalam playlist…" value="' + es(this._q || '') + '" style="width:100%;padding:11px 14px;border-radius:12px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.14);color:#fff;font-size:13px;margin-bottom:10px;" oninput="Library._q=this.value;Library.detail(' + i + ')">' +
          '<button type="button" onclick="Library.addCurrent(' + i + ')" style="width:100%;padding:11px;border-radius:12px;background:rgba(255,255,255,0.09);border:1px solid rgba(255,255,255,0.14);color:#fff;font-weight:700;font-size:12px;cursor:pointer;margin-bottom:10px;">+ Tambah lagu sedang diputar</button>' +
          (rows || '<p style="font-size:13px;color:rgba(255,255,255,0.5);padding:16px 0;">Tiada lagu.</p>') +
        '</div>';
      var inp = gid('lib-detail-q');
      if (inp && q) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    },
    closeDetail: function () { var m = gid('library-modal'); if (m) { m.style.display = 'none'; m.innerHTML = ''; } this._q = ''; },

    spotify: function () {
      var box = gid('library-spotify');
      if (!box) return;
      if (spMaint()) { box.innerHTML = ''; return; }
      var self = this;
      box.innerHTML = '<div class="lib-sp-loading"><div class="lib-sp-skel"></div><div class="lib-sp-skel"></div><div class="lib-sp-skel"></div></div>';
      var ready = (window.MalzAuth && window.MalzAuth.ready) ? window.MalzAuth.ready : Promise.resolve(null);
      ready.then(function () {
        if (!(window.MalzAuth && window.MalzAuth.user)) {
          box.innerHTML = self.spNotice('Log masuk untuk melihat library Spotify anda.',
            '<a class="lib-sp-btn" href="/music/?login=1">Log masuk</a>');
          return;
        }
        apiJson('/music/spotify-api.php?action=status').then(function (j) {
          if (!j || !j.ok || !j.linked) {
            box.innerHTML = self.spNotice('Spotify belum disambungkan pada akaun ini.',
              '<a class="lib-sp-btn" href="/music/spotify/">Hubungkan Spotify</a>');
            return;
          }
          self.spRender(box);
        }).catch(function () {
          box.innerHTML = self.spNotice('Status Spotify tidak dapat dimuatkan.', '<button type="button" class="lib-sp-btn" onclick="Library.spotify()">Cuba semula</button>');
        });
      });
    },

    spNotice: function (text, action) {
      return '<div class="lib-sp-notice"><div><strong>' + es(text) + '</strong>'
        + '<span>Semua data Spotify adalah dari akaun anda sendiri. MALZ MUSIFY tidak menyimpan audio Spotify.</span></div>'
        + action + '</div>';
    },

    spRender: function (box) {
      box.innerHTML =
        '<div class="lib-sp-tools"><label class="lib-sp-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
        + '<input type="search" id="lib-sp-q" placeholder="Cari dalam library Spotify" aria-label="Cari dalam library Spotify"></label>'
        + '<button type="button" class="lib-sp-btn ghost" id="lib-sp-refresh">Muat semula</button></div>'
        + spSection('recent', 'Baru Saja Anda Dengar', '/music/spotify/#sp-recent')
        + spSection('liked', 'Lagu Yang Anda Sukai', '/music/spotify/#sp-liked')
        + '<div class="lib-sp-more-wrap"><button type="button" class="lib-sp-btn ghost" id="lib-sp-more" hidden>Muat lagi</button></div>'
        + spSection('tracks', 'Top Tracks', '/music/spotify/#sp-top-tracks')
        + spSection('artists', 'Artis Paling Kerap', '/music/spotify/#sp-artists')
        + spSection('playlists', 'Playlist Spotify', '/music/spotify/#sp-playlists')
        + spSection('following', 'Artis Diikuti', '/music/spotify/#sp-following');

      var st = this._sp || (this._sp = { liked: { offset: 0, total: 0, done: false, loading: false } });
      st.liked = { offset: 0, total: 0, done: false, loading: false };
      var q = gid('lib-sp-q');
      if (q) q.addEventListener('input', function () {
        var term = q.value.trim().toLowerCase();
        es2('[data-sp-text]').forEach(function (el) {
          el.style.display = (!term || (el.getAttribute('data-sp-text') || '').toLowerCase().indexOf(term) !== -1) ? '' : 'none';
        });
      });
      var rf = gid('lib-sp-refresh');
      if (rf) rf.addEventListener('click', function () { Library.spotify(); });
      var more = gid('lib-sp-more');
      if (more) more.addEventListener('click', function () { Library.spLiked(false); });

      this.spFill('recent', 'section=recent', function (el, j) {
        var items = j.items || [];
        el.innerHTML = items.length ? items.map(function (t, i) { return spCard(t, 'track', i); }).join('') : '<p class="lib-sp-empty">Tiada sejarah main terakhir.</p>';
      });
      this.spLiked(true);
      this.spFill('tracks', 'section=top_tracks&range=medium_term&limit=10', function (el, j) {
        var items = j.tracks || [];
        el.innerHTML = items.length ? items.map(function (t, i) { return spCard(t, 'track', i); }).join('') : '<p class="lib-sp-empty">Tiada data top tracks.</p>';
      });
      this.spFill('artists', 'section=top_artists&range=medium_term&limit=10', function (el, j) {
        var items = j.artists || [];
        el.innerHTML = items.length ? items.map(function (a, i) { return spCard(a, 'artist', i); }).join('') : '<p class="lib-sp-empty">Tiada data artis.</p>';
      });
      this.spFill('playlists', 'section=playlists', function (el, j) {
        var items = j.playlists || [];
        el.innerHTML = items.length ? items.map(function (p, i) { return spCard(p, 'playlist', i); }).join('') : '<p class="lib-sp-empty">Tiada playlist.</p>';
      });
      this.spFill('following', 'section=following', function (el, j) {
        var items = j.artists || [];
        el.innerHTML = items.length ? items.map(function (a, i) { return spCard(a, 'artist', i); }).join('') : '<p class="lib-sp-empty">Tiada artis diikuti.</p>';
      });
    },

    spFill: function (id, query, paint) {
      var el = gid('lib-sp-' + id);
      if (!el) return;
      apiJson('/music/spotify-api.php?action=data&' + query).then(function (j) {
        if (!j || !j.ok) {
          el.innerHTML = '<p class="lib-sp-empty">Gagal muat bahagian ini. <button type="button" class="lib-sp-link" onclick="Library.spotify()">Cuba semula</button></p>';
          return;
        }
        paint(el, j);
      }).catch(function () {
        el.innerHTML = '<p class="lib-sp-empty">Ralat rangkaian. <button type="button" class="lib-sp-link" onclick="Library.spotify()">Cuba semula</button></p>';
      });
    },

    spLiked: function (reset) {
      var el = gid('lib-sp-liked'), more = gid('lib-sp-more');
      var st = this._sp && this._sp.liked;
      if (!el || !st || st.loading || st.done) return;
      if (reset) { st.offset = 0; el.innerHTML = '<div class="lib-sp-skel"></div><div class="lib-sp-skel"></div><div class="lib-sp-skel"></div>'; }
      st.loading = true;
      if (more) more.disabled = true;
      apiJson('/music/spotify-api.php?action=data&section=liked&limit=12&offset=' + st.offset).then(function (j) {
        st.loading = false;
        if (more) more.disabled = false;
        if (!j || !j.ok) {
          if (reset) el.innerHTML = '<p class="lib-sp-empty">Gagal muat lagu disukai. <button type="button" class="lib-sp-link" onclick="Library.spLiked(true)">Cuba semula</button></p>';
          return;
        }
        var items = j.items || [];
        st.offset += items.length;
        st.done = !j.has_more || !items.length;
        var html = items.map(function (t, i) { return spCard(t, 'track', i); }).join('');
        if (reset) el.innerHTML = html || '<p class="lib-sp-empty">Belum ada lagu disukai.</p>';
        else el.insertAdjacentHTML('beforeend', html);
        if (more) more.hidden = st.done;
      }).catch(function () {
        st.loading = false;
        if (more) more.disabled = false;
      });
    },

    createNew: function () {
      var name = prompt('Nama playlist:');
      if (!name) return;
      var pls = getPlaylists();
      pls.push({ id: 'pl_' + Date.now(), name: name, songs: [], cover: '' });
      savePlaylists(pls);
      this.render();
    }
  };


  function es2(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function apiJson(url) {
    var headers = { Accept: 'application/json' };
    var t = window.MalzAuth && window.MalzAuth.session && window.MalzAuth.session.access_token;
    if (t) headers.Authorization = 'Bearer ' + t;
    return fetch(url, { headers: headers, credentials: 'same-origin' }).then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function spCard(item, kind, i) {
    var url = item.url || 'https://open.spotify.com';
    var title = kind === 'artist' ? item.name : item.title;
    var sub = kind === 'artist' ? ((item.genres && item.genres[0]) || 'Artis') : (item.artist || '');
    var img = item.image || item.cover || '';
    return '<a class="search-card lib-sp-card" style="--i:' + i + '" href="' + escAttr(url) + '" target="_blank" rel="noopener noreferrer" data-sp-text="' + escAttr((title || '') + ' ' + sub) + '">'
      + '<div class="search-card-img">' + (img ? '<img loading="lazy" src="' + escAttr(img) + '" alt="">' : '') + '</div>'
      + '<div class="search-card-title">' + es(title) + '</div>'
      + '<div class="search-card-sub">' + es(sub) + '</div></a>';
  }
  function spSection(id, title, moreHref) {
    return '<section class="lib-sp-sec" data-sp-sec="' + id + '"><div class="lib-sp-head"><h2>' + es(title) + '</h2>'
      + (moreHref ? '<a href="' + escAttr(moreHref) + '">Lihat semua</a>' : '') + '</div>'
      + '<div id="lib-sp-' + id + '" class="lib-sp-grid"><div class="lib-sp-skel"></div><div class="lib-sp-skel"></div><div class="lib-sp-skel"></div></div></section>';
  }

  window.Library = Library;
  window.getUserPlaylists = getPlaylists;
  window.saveUserPlaylists = savePlaylists;
  window.createPlaylist = function (name, cover) {
    var pls = getPlaylists();
    var id = 'pl_' + Date.now();
    pls.push({ id: id, name: name, cover: cover || '', songs: [] });
    savePlaylists(pls);
    return id;
  };

})();