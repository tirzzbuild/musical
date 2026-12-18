/* MALZ MUSIFY V1 — profil publik /music/u-{username} (reka bentuk baharu).
   Pemilik ditentukan dengan UUID sesi === UUID profil (bukan nama/username). */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function levelName(l) {
    if (l >= 100) return 'Music Legend'; if (l >= 75) return 'Global Superstar';
    if (l >= 50) return 'Elite Artist'; if (l >= 30) return 'Music Creator';
    if (l >= 20) return 'Active Artist'; if (l >= 10) return 'Rising Artist';
    if (l >= 5) return 'Music Explorer'; return 'New Listener';
  }
  function xpForLevel(l) { return 50 * (l - 1) * (l - 1); }
  function isMissingDb(err) { return err && /PGRST202|PGRST205|does not exist|42P01|42703/i.test(String(err.message || '') + ' ' + (err.code || '')); }
  var username = window.MALZ_PROFILE_USERNAME || '';
  var activeProfile = null, authState = null;
  var pageEl = $('#profile-page');
  if (!pageEl) return;
  if (!window.supabase) { fillNotFound("Perkhidmatan profil tidak dapat dimuatkan. Muat semula halaman."); return; }
  var client = window.MalzAuth && window.MalzAuth.client || window.supabase.createClient(window.MALZ_SB_URL, window.MALZ_SB_ANON);
  var likedByMe = false;
  var ACH_ART = {
    first_upload: 'music-creator', uploads_10: 'music-creator', uploads_50: 'music-creator', uploads_100: 'music-creator',
    first_follower: 'rising-star', first_profile_like: 'rising-star',
    attendance_7: 'streak-flame', attendance_30: 'streak-flame', attendance_100: 'streak-flame',
    top_1: 'top-one', top_3: 'top-three', top_10: 'top-two', top_100: 'rising-star'
  };

  function applyProfileOwnership(session, profile) {
    var user = session && (session.user || (session.session && session.session.user));
    var isOwner = Boolean(user && user.id && profile && user.id === profile.id);
    var cs = document.getElementById('creatorStudio');
    var oa = document.getElementById('ownerActions');
    var va = document.getElementById('visitorActions');
    if (cs) cs.hidden = !isOwner;
    if (oa) oa.hidden = !isOwner;
    if (va) va.hidden = isOwner || !(profile && profile.id);
    return isOwner;
  }
  function verifiedBadge(p) {
    if (!p.is_verified) return '';
    return '<svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-3px" aria-label="Artis disahkan"><path fill="currentColor" d="M12 2l2.4 2.1 3.1-.5 1 3 3 1-.5 3.1L23 13l-2 2.3.5 3.1-3 1-1 3-3.1-.5L12 24l-2.4-2.1-3.1.5-1-3-3-1 .5-3.1L1 13l2-2.3L2.5 7.6l3-1 1-3 3.1.5z"/><path fill="#050505" d="m10.6 15.6-2.8-2.8 1.4-1.4 1.4 1.4 4.2-4.2 1.4 1.4z"/></svg>';
  }
  function fillProfile(p, st, counts, rank) {
    var name = p.display_name || p.username;
    var level = st.level || 1, xp = Number(st.total_xp || 0);
    var curNeed = xpForLevel(level), nextNeed = xpForLevel(level + 1);
    var pct = nextNeed > curNeed ? Math.max(0, Math.min(100, Math.round((xp - curNeed) / (nextNeed - curNeed) * 100))) : 100;
    var coverUrl = p.cover_url || p.banner_url || '';
    var coverEl = $('#profileCover');
    if (coverUrl) { coverEl.onerror = function () { coverEl.hidden = true; }; coverEl.src = coverUrl; coverEl.hidden = false; } else { coverEl.hidden = true; }
    var avEl = $('#profileAvatar'), avInit = $('#profileAvatarInit');
    if (p.avatar_url) {
      avEl.onerror = function () { avEl.hidden = true; avInit.hidden = false; avInit.textContent = (name || '?').slice(0, 1).toUpperCase(); };
      avEl.hidden = false; avInit.hidden = true; avEl.src = p.avatar_url;
    } else {
      avEl.hidden = true;
      avInit.hidden = false;
      avInit.textContent = (name || '?').slice(0, 1).toUpperCase();
    }
    $('#displayName').textContent = name;
    $('#verifiedBadge').innerHTML = verifiedBadge(p);
    var badgesHost = $('#profileBadges');
    if (badgesHost) badgesHost.setAttribute('data-badges-inline', p.id || '');
    $('#rankBadge').textContent = rank != null ? ('#' + rank + ' Global') : '';
    $('#rankBadge').hidden = rank == null;
    $('#username').textContent = '@' + p.username;
    $('#profileJoined').textContent = p.created_at ? 'Menyertai ' + new Date(p.created_at).toLocaleDateString('ms-MY', { year: 'numeric', month: 'long' }) : '';
    $('#profileLevel').textContent = st.level == null ? '' : 'Lv ' + level + ' · ' + levelName(level);
    var bioEl = $('#profileBio');
    if (p.bio) { bioEl.textContent = p.bio; bioEl.hidden = false; } else { bioEl.hidden = true; }
    var webEl = $('#profileWebsite');
    if (p.website && /^https?:\/\//i.test(String(p.website).trim())) {
      webEl.hidden = false;
      webEl.innerHTML = '';
      var a = document.createElement('a');
      a.href = p.website; a.textContent = p.website;
      a.rel = 'nofollow noopener'; a.target = '_blank';
      webEl.appendChild(a);
    } else if (p.website) {
      webEl.hidden = false; webEl.textContent = p.website;
    } else { webEl.hidden = true; }
    $('#totalXP').textContent = st.total_xp == null ? 'XP tidak tersedia' : xp.toLocaleString('id-ID') + ' XP';
    $('#globalRank').textContent = rank != null ? ('Ranking global #' + rank) : '';
    $('#xpProgress').style.width = pct + '%';
    $('#xpTrack').setAttribute('aria-valuenow', String(pct));
    $('#profileStreak').textContent = 'Streak ' + Number(st.current_streak || 0) + ' hari (terpanjang ' + Number(st.longest_streak || 0) + ' hari) · ' + Number(st.plays_total || 0).toLocaleString('id-ID') + ' plays';
    $('#trackCount').textContent = counts.tracks == null ? '—' : counts.tracks;
    $('#followerCount').textContent = counts.followers == null ? '—' : counts.followers;
    $('#followingCount').textContent = counts.following == null ? '—' : counts.following;
    $('#profileLikeCount').textContent = counts.likes == null ? '—' : counts.likes;
    var loading = $('#profile-loading'), loaded = $('#profile-loaded');
    if (loading) loading.hidden = true;
    if (loaded) loaded.hidden = false;
    $('.profile-library').hidden = false;
  }
  function fillNotFound(msg) {
    var loading = $('#profile-loading'), loaded = $('#profile-loaded');
    if (loading) loading.hidden = true;
    if (loaded) loaded.hidden = false;
    pageEl.classList.add('mp-unavailable');
    $('#displayName').textContent = window.MALZ_PROFILE_SELF ? 'Profil saya' : 'Profil tidak tersedia';
    $('#profileBio').insertAdjacentHTML('afterend','<div class="mp-retry"><button type="button" id="mp-reload">Muat semula</button> <a href="/music/?login=1">Log masuk</a></div>');
    $('#mp-reload').onclick = function(){location.reload();};
    $('#username').textContent = '@' + username;
    var bioEl = $('#profileBio');
    bioEl.hidden = false;
    bioEl.textContent = msg || 'Pengguna ini tidak wujud atau profilnya tidak terbuka kepada umum.';
    $('#xpTrack').setAttribute('aria-valuenow', '0');
  }
  function renderAlbums(tracks) {
    var host = $('#profile-albums');
    if (!host) return;
    var groups = Object.create(null);
    (tracks || []).forEach(function (t) {
      var key = (t.album && String(t.album).trim()) || 'Single / Tiada Album';
      (groups[key] = groups[key] || []).push(t);
    });
    var names = Object.keys(groups).sort();
    if (!names.length) { host.innerHTML = '<p class="malz-meta">Tiada album.</p>'; return; }
    host.innerHTML = names.map(function (n) {
      return '<div class="malz-track"><img alt="" loading="lazy" src="' + esc((groups[n][0].cover_url || '/music/assets/og-default.jpg')) + '" onerror="this.onerror=null;this.src=\'/music/assets/og-default.jpg\'"><div style="flex:1"><b>' + esc(n) + '</b><div class="malz-meta">' + groups[n].length + ' lagu</div></div></div>';
    }).join('');
  }
  function renderAchievements(list, st, rank) {
    var host = $('#profile-achievements');
    if (!host) return;
    st = st || {};
    var unlocked = {};
    (list || []).forEach(function (a) { unlocked[a.code || a.title] = a; });
    var prog = {
      first_upload: [st.uploads_count || 0, 1, 'lagu diterbit'],
      uploads_10: [st.uploads_count || 0, 10, 'lagu diterbit'],
      uploads_50: [st.uploads_count || 0, 50, 'lagu diterbit'],
      uploads_100: [st.uploads_count || 0, 100, 'lagu diterbit'],
      first_follower: [st.followers_count || 0, 1, 'followers'],
      first_profile_like: [st.profile_likes_count || 0, 1, 'profile likes'],
      attendance_7: [st.longest_streak || 0, 7, 'hari streak terpanjang'],
      attendance_30: [st.longest_streak || 0, 30, 'hari streak terpanjang'],
      attendance_100: [st.longest_streak || 0, 100, 'hari streak terpanjang']
    };
    client.from('achievements').select('*').order('sort_order', { ascending: true }).then(function (r) {
      var catalog = r.data || [];
      if (!catalog.length) { host.innerHTML = '<p class="malz-meta">Katalog achievement belum tersedia.</p>'; return; }
      host.innerHTML = '<p class="malz-meta" style="margin-bottom:12px">Koleksi: <b style="color:var(--text)">' + (list || []).length + ' / ' + catalog.length + ' achievement dibuka</b></p>'
        + '<div style="display:flex;flex-wrap:wrap">' + catalog.map(function (a, i) {
          var un = unlocked[a.code];
          var art = ACH_ART[a.code] || 'rising-star';
          var pr = prog[a.code];
          var progText = un ? ('Dibuka ' + (un.awarded_at ? new Date(un.awarded_at).toLocaleDateString('id-ID') : '')) :
            (pr ? ('Progres: ' + pr[0] + ' / ' + pr[1] + ' ' + pr[2]) : 'Belum dibuka');
          var badge = { badge_id: art, name: a.title, description: a.description || '', svg_path: '/music/assets/badges/svg/' + art + '.svg', png_path: '/music/assets/badges/png/' + art + '-128.png', granted_at: un ? un.awarded_at : null };
          return '<div class="malz-badge-cell" style="--i:' + Math.min(i, 10) + '">'
            + (window.MalzBadges ? MalzBadges.wrapBadge(badge, 56, un ? '' : 'malz-badge-locked') : '')
            + '<div class="malz-badge-name">' + esc(a.title) + '</div>'
            + '<div class="malz-meta" style="font-size:10.5px;text-align:center;max-width:96px">' + esc(progText) + '</div></div>';
        }).join('') + '</div>';
    }).catch(function () {
      host.innerHTML = '<p class="malz-meta">Katalog achievement belum tersedia.</p>';
    });
  }
  function activateTab(name) {
    document.querySelectorAll('.profile-tabs [data-tab]').forEach(function (b) {
      var act = b.dataset.tab === name;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
      b.tabIndex = act ? 0 : -1;
    });
    document.querySelectorAll('[data-panel]').forEach(function (panel) {
      panel.hidden = panel.dataset.panel !== name;
    });
  }
  function wireTabs() {
    var bar = $('.profile-tabs');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      activateTab(b.dataset.tab);
    });
    bar.addEventListener('keydown', function(e){
      var tabs = Array.from(bar.querySelectorAll('[data-tab]')); var i = tabs.indexOf(e.target);
      if (i < 0 || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault(); i = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length-1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      activateTab(tabs[i].dataset.tab); tabs[i].focus();
    });
  }
  function renderTracks(p, isOwner) {
    var host = $('#profile-tracks');
    if (!host) return;
    client.from('tracks').select('*').eq('user_id', p.id).eq('visibility', 'public').eq('status', 'published')
      .order('created_at', { ascending: false }).limit(50).then(function (r) {
        if (r.error) { host.textContent = 'Gagal memuatkan lagu. Cuba semula.'; var retry=document.createElement('button'); retry.textContent='Cuba semula'; retry.onclick=function(){renderTracks(p,isOwner);}; host.appendChild(retry); $('#profile-albums').textContent='Album tidak dapat dimuatkan.'; return; }
        if (!(r.data || []).length) {
          host.innerHTML = '<div class="mp-empty" id="profile-tracks-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg><h3>Belum ada lagu diterbitkan</h3><p>Karya publik akan muncul di sini.</p>' + (isOwner ? '<a class="mp-primary" href="/music/studio/upload/">Upload Lagu Pertama</a>' : '') + '</div>';
          renderAlbums([]);
          return;
        }
        renderAlbums(r.data);
        host.innerHTML = '';
        r.data.forEach(function (t) {
          var row = document.createElement('div');
          row.className = 'malz-track';
          row.innerHTML = '<img alt="" loading="lazy" src="' + esc(t.cover_url || '/music/assets/og-default.jpg') + '" onerror="this.onerror=null;this.src=\'/music/assets/og-default.jpg\'">'
            + '<div style="flex:1;min-width:0"><b>' + esc(t.title) + '</b> <span class="malz-meta">— ' + esc(t.artist_name || '') + '</span>'
            + '<div class="malz-meta">' + esc(t.genre || '') + (t.album ? ' · ' + esc(t.album) : '') + '</div>'
            + '<audio controls preload="none" src="/music/studio-api.php?action=audio&id=' + t.id + '"></audio>'
            + ' <a class="malz-btn ghost" href="/music/m-' + t.id + '/lyrics">Lirik</a></div>';
          host.appendChild(row);
          var au = $('audio', row), counted = false;
          au.addEventListener('play', function () {
            if (counted) return; counted = true;
            var fd = new FormData(); fd.append('action', 'play'); fd.append('track_id', t.id);
            fetch('/music/studio-api.php', { method: 'POST', body: fd }).catch(function () {});
          });
        });
      });
  }
  function renderPlaylists(p) {
    var host = $('#profile-playlists');
    if (!host) return;
    client.from('playlists').select('*').eq('user_id', p.id).eq('is_public', true)
      .order('created_at', { ascending: false }).limit(20).then(function (r) {
        if (r.error) { host.textContent = 'Gagal memuatkan playlist.'; return; }
        if (!(r.data || []).length) { host.innerHTML = '<div class="mp-empty"><h3>Tiada playlist publik</h3><p>Playlist yang dikongsi akan muncul di sini.</p></div>'; return; }
        host.innerHTML = '';
        r.data.forEach(function (pl) {
          var row = document.createElement('div');
          row.className = 'malz-track';
          row.innerHTML = '<div style="flex:1"><b>' + esc(pl.title) + '</b>'
            + (pl.description ? '<div class="malz-meta">' + esc(pl.description) + '</div>' : '')
            + '</div><a class="malz-btn ghost" href="/music/p-' + pl.id + '">Buka</a>';
          host.appendChild(row);
        });
      }).catch(function () {});
  }
  function renderFollows(p, mode) {
    var panel = document.getElementById('profile-follows-panel');
    if (!panel) return;
    if (!panel.hidden && panel.dataset.mode === mode) { panel.hidden = true; return; }
    panel.hidden = false; panel.dataset.mode = mode;
    panel.innerHTML = '<p class="malz-meta">Memuatkan…</p>';
    var col = mode === 'followers' ? 'followee_id' : 'follower_id';
    var otherCol = mode === 'followers' ? 'follower_id' : 'followee_id';
    client.from('user_followers').select(otherCol).eq(col, p.id).limit(100).then(function (r) {
      if (r.error) { panel.textContent='Gagal memuatkan senarai.'; return null; }
      var ids = (r.data || []).map(function (x) { return x[otherCol]; });
      if (!ids.length) { panel.innerHTML = '<p class="malz-meta">Tiada ' + mode + ' lagi.</p>'; return null; }
      return client.from('profiles').select('*').in('id', ids);
    }).then(function (r2) {
      if (!r2) return;
      if (r2.error || !r2.data) { panel.textContent='Gagal memuatkan profil.'; return; }
      panel.innerHTML = r2.data.map(function (u) {
        return '<div class="gm-card-row"><img class="gm-av" loading="lazy" alt="" src="' + esc(u.avatar_url || '/music/assets/og-default.jpg') + '" onerror="this.onerror=null;this.src=\'/music/assets/og-default.jpg\'"><div style="flex:1"><b>' + esc(u.display_name || u.username) + '</b> <span data-badges-inline="' + esc(u.id) + '"></span><div class="malz-meta">@' + esc(u.username) + '</div></div><a class="malz-btn ghost" href="/music/u-' + encodeURIComponent(u.username) + '">Profil</a></div>';
      }).join('');
      if (window.MalzBadges) MalzBadges.fillInline(panel);
    });
  }

  function loadProfile(auth) {
    authState = auth;
    if (auth && auth.client) client=auth.client;
    var user = auth && (auth.user || (auth.session && auth.session.user));
    if (window.MALZ_PROFILE_SELF && !user) { fillNotFound('Sila log masuk untuk melihat profil anda.'); return; }
    var q = client.from('profiles').select('*');
    (window.MALZ_PROFILE_SELF ? q.eq('id', user.id) : q.eq('username', username)).maybeSingle().then(function (r) {
    var p = r.data;
    if (r.error) { fillNotFound('Gagal memuatkan profil. Cuba semula.'); return; }
    if (!p) { fillNotFound(); return; }
    activeProfile = p; var isOwner = applyProfileOwnership(auth,p);
    var countQ = function (table, col, val) {
      return client.from(table).select(col, { count: 'exact', head: true }).eq(col, val).then(function (x) { return x.error ? null : (x.count || 0); }).catch(function () { return null; });
    };
    var statsQ = client.from('user_statistics').select('*').eq('user_id', p.id).maybeSingle()
      .then(function (x) { return x.error ? null : (x.data || null); }).catch(function () { return null; });
    var rankQ = statsQ.then(function (st) {
      if (!st) return null;
      return (isOwner ? client.rpc('get_my_rank',{p_category:'all_time'}) : client.rpc('get_leaderboard',{p_category:'all_time',p_limit:100})).then(function(r){
        if(r.error || !Array.isArray(r.data)) return null;
        var item=isOwner ? r.data[0] : r.data.find(function(x){return x.user_id===p.id;});
        return item && Number(item.rank)>0 ? Number(item.rank) : null;
      }).catch(function(){return null;});
    });
    var achQ = client.from('user_achievements')
      .select('achievement_code, awarded_at, achievements(title, description)')
      .eq('user_id', p.id).then(function (x) {
        return (x.data || []).map(function (row) {
          return { code: row.achievement_code, title: (row.achievements && row.achievements.title) || row.achievement_code, description: (row.achievements && row.achievements.description) || '', awarded_at: row.awarded_at || null };
        });
      }).catch(function () { return []; });
    Promise.all([
      countQ('user_followers', 'followee_id', p.id),
      countQ('user_followers', 'follower_id', p.id),
      countQ('profile_likes', 'profile_id', p.id),
      client.from('tracks').select('id', { count: 'exact', head: true }).eq('user_id', p.id).eq('visibility', 'public').eq('status', 'published').then(function (x) { return x.error ? null : (x.count || 0); }).catch(function () { return null; }),
      statsQ, rankQ, achQ
    ]).then(function (vals) {
      var st = vals[4] || {};
      fillProfile(p, st, {
        followers: vals[0], following: vals[1], likes: vals[2],
        tracks: vals[3], plays: Number(st.plays_total || 0)
      }, vals[5]);
      var knownOwner = isOwner;
      renderTracks(p, knownOwner);
      renderPlaylists(p);
      if (window.MalzBadges) {
        MalzBadges.fillInline(pageEl);
        var featHost = document.getElementById('profile-featured');
        if (featHost && p.featured_badges && p.featured_badges.length) {
          MalzBadges.fetchFor(p.id).then(function (all) {
            var f = all.filter(function (b) { return p.featured_badges.indexOf(b.badge_id) !== -1; });
            featHost.innerHTML = f.map(function (b) { return MalzBadges.wrapBadge(b, 30); }).join(' '); featHost.hidden = !f.length;
          });
        }
      }
      renderAchievements(vals[6], st, vals[5]);
      wireTabs();
      document.querySelectorAll('.profile-stats [data-action]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.action === 'tracks') { activateTab('tracks'); $('.profile-library').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }
          else if (b.dataset.action === 'followers' || b.dataset.action === 'following') renderFollows(p, b.dataset.action);
        });
      });
      function shareProfile() {
        var url = location.origin + '/music/u-' + encodeURIComponent(p.username);
        function copy(){ if(navigator.clipboard) navigator.clipboard.writeText(url).then(function(){alert('Pautan profil disalin.');}).catch(function(){prompt('Salin pautan profil:',url);}); else prompt('Salin pautan profil:',url); }
        if (navigator.share) { navigator.share({ title: p.display_name || p.username, url: url }).catch(function(e){if(e.name!=='AbortError')copy();}); } else copy();
      }
      var shareBtns = [document.getElementById('share-profile-btn'), document.getElementById('share-profile-owner')];
      shareBtns.forEach(function (sb) { if (sb) sb.addEventListener('click', shareProfile); });

      function wireActions(auth) {
        if (auth && !auth.user && auth.session && auth.session.user) auth = Object.assign({},auth,{user:auth.session.user});
        var isOwner = applyProfileOwnership(auth, p);
        var fBtn = $('#profile-follow'), lBtn = $('#profile-like');
        if (!auth || !auth.session || !auth.user) {
          if (fBtn) { fBtn.textContent = 'Log masuk untuk follow'; fBtn.onclick = function () { location.href = '/music/?login=1'; }; }
          if (lBtn) { lBtn.textContent = 'Log masuk untuk like profil'; lBtn.onclick = function () { location.href = '/music/?login=1'; }; }
          var mb0 = $('#profile-message'); if (mb0) mb0.onclick = function () { location.href = '/music/?login=1'; };
          var rb0 = $('#profile-report'); if (rb0) rb0.onclick = function () { location.href = '/music/?login=1'; };
          return;
        }
        if (isOwner) {
          var emptyEl = document.getElementById('profile-tracks-empty');
          if (emptyEl && !emptyEl.querySelector('a')) emptyEl.insertAdjacentHTML('beforeend','<a class="mp-primary" href="/music/studio/upload/">Upload Lagu Pertama</a>');
          var picker = document.getElementById('profile-featured-picker');
          if (picker && window.MalzBadges) {
            window.MalzBadges.fetchFor(p.id).then(function (earned) {
              var current = (p.featured_badges || []);
              picker.innerHTML = '<div class="malz-panel" style="margin-bottom:14px"><h3 style="font-size:15px;margin-bottom:8px">Featured badges (maks 3 di profil)</h3>'
                + earned.map(function (b) {
                    return '<label style="display:inline-flex;gap:7px;align-items:center;margin:4px 10px 4px 0;font-size:13px"><input type="checkbox" data-feat="' + esc(b.badge_id) + '"' + (current.indexOf(b.badge_id) !== -1 ? ' checked' : '') + ' style="width:auto"> ' + esc(b.name) + '</label>';
                  }).join('')
                + '<div style="margin-top:10px"><button type="button" class="malz-btn ghost" id="feat-save">Simpan featured</button> <span class="malz-meta" id="feat-msg"></span></div></div>';
              var saveBtn = document.getElementById('feat-save');
              if (saveBtn) saveBtn.addEventListener('click', function () {
                var picks = Array.prototype.slice.call(picker.querySelectorAll('[data-feat]:checked')).map(function (c) { return c.getAttribute('data-feat'); });
                if (picks.length > 3) { document.getElementById('feat-msg').textContent = 'Maksimum 3 badge.'; return; }
                auth.client.rpc('set_featured_badges', { p_badges: picks }).then(function (r) {
                  var m = document.getElementById('feat-msg');
                  if (m) m.textContent = r.error ? ('Gagal: ' + r.error.message) : 'Featured disimpan.';
                  if (!r.error) location.reload();
                });
              });
            });
          }
          return;
        }
        var refresh = function () {
          auth.client.from('user_followers').select('follower_id').eq('follower_id', auth.user.id).eq('followee_id', p.id).maybeSingle()
            .then(function (chk) { if (fBtn) fBtn.textContent = chk.data ? 'Mengikuti' : 'Follow'; });
          auth.client.from('profile_likes').select('liker_id').eq('liker_id', auth.user.id).eq('profile_id', p.id).maybeSingle()
            .then(function (chk) { likedByMe = !!chk.data; if (lBtn) lBtn.textContent = likedByMe ? 'Disukai ✓' : 'Like Profil'; }).catch(function () { if (lBtn) lBtn.textContent = 'Like Profil'; });
        };
        refresh();
        if (fBtn) fBtn.onclick = function () {
          if(fBtn.disabled)return; fBtn.disabled=true;
          var was = fBtn.textContent === 'Mengikuti';
          var call = was ? auth.client.rpc('unfollow_user', { p_followee: p.id }) : auth.client.rpc('follow_user', { p_followee: p.id });
          call.then(function (res) {
            if (!res.error) { refresh(); return; }
            fBtn.textContent = 'Gagal — cuba lagi';
          }).catch(function(){fBtn.textContent='Gagal — cuba lagi';}).finally(function(){fBtn.disabled=false;});
        };
        if (lBtn) lBtn.onclick = function () {
          if(lBtn.disabled)return; lBtn.disabled=true;
          var call = likedByMe ? auth.client.rpc('unlike_profile', { p_profile: p.id }) : auth.client.rpc('like_profile', { p_profile: p.id });
          call.then(function (res) {
            if (!res.error) { refresh(); return; }
            lBtn.textContent = 'Gagal — cuba lagi';
          }).catch(function(){lBtn.textContent='Gagal — cuba lagi';}).finally(function(){lBtn.disabled=false;});
        };
        var mb = $('#profile-message');
        if (mb) mb.onclick = function () {
          auth.client.rpc('ensure_direct_conversation', { p_other: p.id }).then(function (r) {
            if (r.error) { mb.textContent = 'Chat belum tersedia'; return; }
            var result = Array.isArray(r.data) ? r.data[0] : r.data;
            var cid = typeof result === 'string' ? result : result && (result.id || result.conversation_id);
            if (cid) location.href = '/music/chat/c-' + cid + '/';
          });
        };
        var rb = $('#profile-report');
        if (rb) rb.onclick = function () {
          var cat = prompt('Kategori laporan (copyright / inappropriate / fake_account / impersonation / spam / invalid_upload / xp_farming / other):', 'other');
          if (!cat) return;
          var details = prompt('Butiran laporan (nyatakan sebab):') || '';
          auth.client.rpc('create_report', {
            p_target_type: 'profile', p_target_id: p.id, p_category: cat.trim().toLowerCase(), p_details: details
          }).then(function (r) {
            rb.textContent = r.error ? ('Gagal: ' + String(r.error.message || '').slice(0, 40)) : 'Dilaporkan — terima kasih';
          });
        };
      }
      wireActions(auth);
      document.addEventListener('malzauthready', function (e) {
        var next=e.detail; var nextUser=next && (next.user || (next.session && next.session.user));
        var prev=authState && (authState.user || (authState.session && authState.session.user));
        if ((nextUser && nextUser.id)!==(prev && prev.id)) location.reload();
      });
    });
  }).catch(function () {
    fillNotFound('Gagal memuatkan profil (pangkalan data belum tersedia).');
  });
  }
  // Wait for existing auth bootstrap, with bounded timeout instead of polling forever.
  (async function(){
    try {
      var deadline=Date.now()+10000;
      while ((!window.MalzAuth || !window.MalzAuth.ready) && Date.now()<deadline) await new Promise(function(resolve){setTimeout(resolve,100);});
      var a=window.MalzAuth;
      var auth = a && a.ready ? await Promise.race([a.ready,new Promise(function(resolve){setTimeout(function(){resolve(null);},10000);})]) : null;
      if (!auth || (!auth.user && !auth.session)) {
        var sess=await client.auth.getSession();
        if(sess.data && sess.data.session) auth={session:sess.data.session,user:sess.data.session.user,client:client};
      }
      if(auth && !auth.client) auth=Object.assign({},auth,{client:client});
      loadProfile(auth);
    } catch(e){fillNotFound('Gagal menyambung. Muat semula halaman.');}
  })();
})();
