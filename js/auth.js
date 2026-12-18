/* MALZ MUSIFY V5.0 — Supabase Auth: PKCE + Google, sesi kekal, refresh auto.
   Publishable key sahaja; token sesi TIDAK PERNAH ditulis ke console/log. */
(function () {
  'use strict';
  if (!window.supabase || !window.MALZ_SB_URL) return;
  var client = window.supabase.createClient(window.MALZ_SB_URL, window.MALZ_SB_ANON, {
    auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce', autoRefreshToken: true }
  });
  window.MalzAuth = { client: client, session: null, user: null, profile: null, ready: null };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Bersihkan token daripada URL (implicit remnants / error) — ?code PKCE
  // hanya bersih di halaman callback selepas exchange oleh supabase-js.
  function scrubUrl() {
    try {
      var url = new URL(location.href);
      var dirty = false;
      ['access_token', 'refresh_token', 'provider_token', 'error', 'error_code', 'error_description'].forEach(function (k) {
        if (url.searchParams.has(k)) { url.searchParams.delete(k); dirty = true; }
      });
      var hashParams = new URLSearchParams((location.hash || '').replace(/^#/, ''));
      var hashDirty = false;
      ['access_token', 'refresh_token', 'provider_token', 'token_type', 'expires_at', 'expires_in', 'type', 'error', 'error_code', 'error_description'].forEach(function (k) {
        if (hashParams.has(k)) { hashParams.delete(k); hashDirty = true; }
      });
      if (dirty || hashDirty) {
        var newHash = hashParams.toString();
        history.replaceState(null, '', url.pathname + (url.searchParams.toString() ? '?' + url.searchParams.toString() : '') + (newHash ? '#' + newHash : ''));
      }
    } catch (e) { /* tiada log token */ }
  }
  window.MalzAuth.scrubUrl = scrubUrl;

  function metaOf(user) { return (user && user.user_metadata) || {}; }
  function avatarOf(user, profile) {
    var md = metaOf(user);
    return (profile && profile.avatar_url) || md.avatar_url || md.picture || '';
  }
  function displayOf(user, profile) {
    var md = metaOf(user);
    return (profile && (profile.display_name || profile.username)) || md.full_name || md.name || md.username || ((user && user.email) || '').split('@')[0] || 'Akaun';
  }

  function sanitizeUsername(raw, fallbackEmail) {
    var base = String(raw || '').toLowerCase();
    base = base.replace(/[^a-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '');
    if (base.length < 3) {
      var em = String(fallbackEmail || '').split('@')[0].toLowerCase().replace(/[^a-z0-9_.-]+/g, '_');
      base = (em.length >= 3 ? em : 'user') + '_' + Math.random().toString(36).slice(2, 6);
    }
    return base.slice(0, 40);
  }

  // Auto-create profil ikut skema live public.profiles (id, username,
  // display_name, avatar_url, bio, website, social_links, created_at).
  function ensureProfile(user) {
    if (!user) return Promise.resolve(null);
    return client.from('profiles').select('*').eq('id', user.id).maybeSingle().then(function (r) {
      if (r.data) return r.data;
      var md = metaOf(user);
      var wanted = sanitizeUsername(md.username || md.preferred_username || md.user_name || '', user.email);
      var row = {
        id: user.id,
        username: wanted,
        display_name: md.full_name || md.name || null,
        avatar_url: md.avatar_url || md.picture || null,
        bio: '', website: '', social_links: {}
      };
      return client.from('profiles').insert(row).select('*').maybeSingle().then(function (ins) {
        if (!ins.error && ins.data) return ins.data;
        // Konflik username (23505) — cuba sekali lagi dengan suffix rawak.
        if (ins.error && (ins.error.code === '23505' || /duplicate|unique/i.test(ins.error.message || ''))) {
          row.username = sanitizeUsername(wanted + '_' + Math.random().toString(36).slice(2, 6), user.email);
          return client.from('profiles').insert(row).select('*').maybeSingle()
            .then(function (r2) { return r2.data || null; })
            .catch(function () { return null; });
        }
        return null;
      }).catch(function () { return null; });
    }).catch(function () { return null; });
  }
  window.MalzAuth.ensureProfile = ensureProfile;

  function renderUserChip(auth) {
    var isAdmin = !!(auth && auth.user && auth.user.app_metadata && auth.user.app_metadata.app_role === 'admin');
    ['#malz-admin-nav', '#malz-admin-nav-m'].forEach(function (sel) {
      var el = $(sel); if (el) el.hidden = !isAdmin;
    });
    var btn = $('#malz-login-btn'); if (!btn) return;
    var user = auth && auth.user, profile = auth && auth.profile;
    if (!user) {
      btn.innerHTML = 'Log masuk';
      btn.dataset.state = 'out';
      return;
    }
    var av = avatarOf(user, profile);
    var name = displayOf(user, profile);
    btn.dataset.state = 'in';
    btn.innerHTML = (av ? '<img class="malz-avatar-img" src="' + esc(av) + '" alt="" referrerpolicy="no-referrer">' : '')
      + '<span>' + esc(name) + '</span>';
  }
  window.MalzAuth.renderUserChip = renderUserChip;

  document.addEventListener('malzauthready', function (e) {
    var d = e.detail || {};
    if (d.user) { window.MalzAuth.user = d.user; window.MalzAuth.session = d.session || window.MalzAuth.session; }
    if (d.profile) window.MalzAuth.profile = d.profile;
    renderUserChip(window.MalzAuth);
  });

  // Salin avatar Google ke storage sendiri sekali per sesi (permanent).
  function maybeSyncAvatar() {
    var prof = window.MalzAuth.profile, user = window.MalzAuth.user, sess = window.MalzAuth.session;
    if (!prof || !user || !sess) return;
    var url = prof.avatar_url || '';
    if (!url || !/^https:\/\//i.test(url) || url.indexOf('/studio-api.php?action=avatar') !== -1) return;
    var flag = 'malz_avsync_' + user.id + '_' + url.length + '_' + url.slice(-12);
    try { if (sessionStorage.getItem(flag)) return; sessionStorage.setItem(flag, '1'); } catch (e) {}
    fetch('/music/studio-api.php', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + sess.access_token, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'action=sync-avatar'
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.ok && res.avatar_url) {
        window.MalzAuth.profile.avatar_url = res.avatar_url;
        publish();
      }
    }).catch(function () {});
  }

  function publish() {
    document.dispatchEvent(new CustomEvent('malzauthready', {
      detail: { session: window.MalzAuth.session, user: window.MalzAuth.user, profile: window.MalzAuth.profile, client: client }
    }));
  }

  window.MalzAuth.ready = client.auth.getSession().then(function (r) {
    window.MalzAuth.session = r.data.session;
    window.MalzAuth.user = r.data.session ? r.data.session.user : null;
    scrubUrl();
    return window.MalzAuth.user ? ensureProfile(window.MalzAuth.user) : null;
  }).then(function (p) {
    window.MalzAuth.profile = p;
    publish();
    maybeSyncAvatar();
    return window.MalzAuth;
  });

  client.auth.onAuthStateChange(function (_evt, session) {
    window.MalzAuth.session = session;
    window.MalzAuth.user = session ? session.user : null;
    ensureProfile(window.MalzAuth.user).then(function (p) {
      window.MalzAuth.profile = p;
      publish();
      maybeSyncAvatar();
    });
  });

  // ---------- modal log masuk ----------
  var modal = $('#malz-auth-modal');
  function openModal(mode) {
    if (!modal) return;
    modal.hidden = false;
    setMode(mode || 'in');
    var f = $('#malz-auth-email'); if (f) f.focus();
  }
  function closeModal() { if (modal) modal.hidden = true; }
  function setMode(mode) {
    var isUp = mode === 'up';
    var tIn = $('#malz-auth-tab-in'), tUp = $('#malz-auth-tab-up');
    var userRow = $('#malz-auth-username-row');
    var submit = $('#malz-auth-submit');
    if (tIn) tIn.classList.toggle('is-active', !isUp);
    if (tUp) tUp.classList.toggle('is-active', isUp);
    if (userRow) userRow.hidden = !isUp;
    if (submit) submit.textContent = isUp ? 'Daftar akaun' : 'Log masuk';
    if (modal) modal.dataset.mode = isUp ? 'up' : 'in';
  }
  function showMsg(text, isErr) {
    var m = $('#malz-auth-msg'); if (!m) return;
    m.textContent = text || '';
    m.classList.toggle('is-error', !!isErr);
    m.hidden = !text;
  }

  document.addEventListener('click', function (e) {
    var lo = e.target.closest('#malz-logout-nav, #malz-logout-nav-m');
    if (lo) {
      e.preventDefault();
      if (window.MalzAuth.session) window.MalzAuth.logout();
      else openModal('in');
      return;
    }
    var btn = e.target.closest('#malz-login-btn');
    if (btn) {
      if (btn.dataset.state === 'in') { location.href = '/music/studio.php'; }
      else openModal('in');
      return;
    }
    if (e.target.closest('[data-malz-auth-close]')) closeModal();
    var tab = e.target.closest('[data-malz-auth-tab]');
    if (tab) setMode(tab.dataset.malzAuthTab);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  var form = $('#malz-auth-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var mode = modal ? modal.dataset.mode : 'in';
    var email = ($('#malz-auth-email') || {}).value || '';
    var pass = ($('#malz-auth-password') || {}).value || '';
    showMsg('');
    if (email.trim() === '' || pass.length < 6) { showMsg('Emel dan kata laluan (min. 6 aksara) diperlukan.', true); return; }
    if (mode === 'up') {
      var uname = ($('#malz-auth-username') || {}).value || '';
      client.auth.signUp({
        email: email.trim(), password: pass,
        options: {
          data: { username: typeof uname === 'string' ? uname.trim() : '' },
          emailRedirectTo: location.origin + '/music/auth/callback/'
        }
      }).then(function (r) {
        if (r.error) { showMsg(r.error.message, true); return; }
        if (r.data.session) { closeModal(); showMsg(''); }
        else showMsg('Akaun dibuat. Semak emel untuk pautan pengesahan, kemudian log masuk.');
      }).catch(function (err) { showMsg(String(err && err.message || err), true); });
    } else {
      client.auth.signInWithPassword({ email: email.trim(), password: pass }).then(function (r) {
        if (r.error) { showMsg(r.error.message, true); return; }
        closeModal();
      }).catch(function (err) { showMsg(String(err && err.message || err), true); });
    }
  });

  var googleBtn = $('#malz-auth-google');
  if (googleBtn) googleBtn.addEventListener('click', function () {
    showMsg('');
    client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + '/music/auth/callback/' }
    }).then(function (r) {
      if (r.error) showMsg('Google Login belum dikonfigurasi di Supabase (Authentication > Providers > Google). ' + r.error.message, true);
    }).catch(function (err) { showMsg(String(err && err.message || err), true); });
  });

  // Spotify — paut identiti pada akaun sedia ada (linkIdentity) bila sudah log masuk,
  // atau log masuk/Daftar melalui Spotify bila belum. Google/emel tidak diubah.
  // Nota: Supabase SENTIASA menambah "user-read-email" sendiri
  // (supabase/auth internal/api/provider/spotify.go), jadi ia tidak diulang di sini.
  var SPOTIFY_SCOPES_FULL = ['user-read-private', 'user-read-recently-played', 'user-top-read',
    'user-library-read', 'playlist-read-private', 'playlist-read-collaborative',
    'user-read-currently-playing', 'user-read-playback-state', 'user-follow-read'];
  var SPOTIFY_SCOPES_MIN = ['user-read-private'];

  function spotifyMinMode(on) {
    try {
      if (on === undefined) return sessionStorage.getItem('malz_spotify_min') === '1';
      if (on) sessionStorage.setItem('malz_spotify_min', '1');
      else sessionStorage.removeItem('malz_spotify_min');
    } catch (e) {}
    return false;
  }

  /* Feature flag terpusat (window.MALZ_FLAGS) — semasa maintenance, OAuth
     Spotify TIDAK dimulakan langsung. Butang kekal kelihatan (disabled). */
  var FLAGS = window.MALZ_FLAGS || {};
  function spotifyMaint() { return FLAGS.spotifyMaintenance === true; }
  function spotifyMaintMsg() {
    return FLAGS.spotifyMaintenanceMessage
      || 'Spotify sedang dalam penyelenggaraan. Sila gunakan Google atau emel untuk log masuk buat sementara waktu.';
  }
  function applySpotifyMaintUI() {
    var wrap = document.querySelector('.malz-auth-spotify-wrap');
    var btn = $('#malz-auth-spotify');
    if (!wrap || !btn) return;
    if (!spotifyMaint()) {
      btn.disabled = false;
      btn.removeAttribute('aria-disabled');
      btn.classList.remove('is-maint');
      return;
    }
    btn.disabled = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.classList.add('is-maint');
    btn.setAttribute('title', spotifyMaintMsg());
    wrap.setAttribute('title', spotifyMaintMsg());
  }
  applySpotifyMaintUI();

  // Butang disabled tidak mencetuskan event click di banyak penyemak imbas.
  // Pembungkus kekal boleh diklik supaya notifikasi maintenance sentiasa muncul.
  var spWrap = document.querySelector('.malz-auth-spotify-wrap');
  if (spWrap) spWrap.addEventListener('click', function (e) {
    if (!spotifyMaint()) return;
    e.preventDefault();
    e.stopPropagation();
    showMsg(spotifyMaintMsg(), true);
  });

  var spotifyBtn = $('#malz-auth-spotify');
  if (spotifyBtn) spotifyBtn.addEventListener('click', function (e) {
    if (spotifyBtn.disabled) {
      e.preventDefault();
      showMsg(spotifyMaintMsg(), true);
      return;
    }
    if (spotifyMaint()) {
      e.preventDefault();
      showMsg(spotifyMaintMsg(), true);
      return;
    }
    showMsg('');
    var min = spotifyMinMode();
    spotifyMinMode(false);
    var labels = min ? SPOTIFY_SCOPES_MIN : SPOTIFY_SCOPES_FULL;
    var next = /^\/music\//.test(location.pathname) ? location.pathname : '/music/';
    try { sessionStorage.setItem('malz_post_login', next); sessionStorage.setItem('malz_spotify_intent', '1'); } catch (e) {}
    spotifyBtn.disabled = true;
    spotifyBtn.classList.add('is-loading');
    var done = function () { spotifyBtn.disabled = false; spotifyBtn.classList.remove('is-loading'); };
    var opts = { scopes: labels.join(' '), redirectTo: location.origin + '/music/auth/callback/' };
    var call = client.auth.getSession().then(function (r) {
      var hasSession = !!(r && r.data && r.data.session);
      if (hasSession && client.auth.linkIdentity) return client.auth.linkIdentity({ provider: 'spotify', options: opts });
      return client.auth.signInWithOAuth({ provider: 'spotify', options: opts });
    });
    call.then(function (r) {
      if (!r || !r.error) return; // redirect berlaku
      done();
      var m = String(r.error.message || '');
      var code = String(r.error.code || '');
      if (/identity.*already|already.*linked/i.test(m) || code === 'identity_already_exists') {
        showMsg('Akaun Spotify ini sudah dipautkan. Buka Tetapan > Connected Accounts untuk urus atau putuskan sambungan.', true);
      } else if (/manual linking/i.test(m) || code === 'manual_linking_disabled') {
        showMsg('Pautan akaun dimatikan pada Supabase. Hidupkan Authentication > Manual linking, atau log masuk dengan Spotify sebagai akaun berasingan.', true);
      } else if (/cancel/i.test(m)) {
        showMsg('Log masuk Spotify dibatalkan.', true);
      } else if (/provider is not enabled|not enabled/i.test(m) || code === 'validation_failed') {
        showMsg('Spotify Login belum dikonfigurasi di Supabase (Authentication > Providers > Spotify).', true);
      } else {
        showMsg('Log masuk Spotify tidak dapat dimulakan. Cuba lagi sebentar.', true);
      }
    }).catch(function (err) {
      done();
      var e = String(err && err.message || err);
      showMsg(/cancel/i.test(e) ? 'Log masuk Spotify dibatalkan.' : 'Log masuk Spotify tidak dapat dimulakan. Cuba lagi sebentar.', true);
    });
  });

  function emailHash(email) {
    var norm = String(email || '').trim().toLowerCase();
    if (!norm || !window.crypto || !crypto.subtle) return Promise.resolve(null);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }).catch(function () { return null; });
  }
  function auditReset(eventType, status, email) {
    emailHash(email).then(function (hash) {
      return client.rpc('log_password_reset_event', {
        p_event_type: eventType, p_status: status, p_email_hash: hash, p_error_code: null
      });
    }).catch(function () {});
  }
  var forgotCooldownUntil = 0;
  var forgot = $('#malz-auth-forgot');
  if (forgot) forgot.addEventListener('click', function () {
    var email = ($('#malz-auth-email') || {}).value || '';
    if (!email.trim()) { showMsg('Isi emel dahulu, kemudian tekan "Lupa kata laluan".', true); return; }
    var now = Date.now();
    if (now < forgotCooldownUntil) {
      showMsg('Sila tunggu ' + Math.ceil((forgotCooldownUntil - now) / 1000) + ' saat sebelum meminta pautan baharu.', true);
      return;
    }
    forgotCooldownUntil = now + 60000;
    auditReset('requested', 'requested', email);
    client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: location.origin + '/music/reset-password/'
    }).then(function (r) {
      if (!r.error) auditReset('request_accepted', 'request_accepted', email);
      // Mesej generik — tidak mendedahkan sama ada akaun wujud.
      showMsg('Jika akaun dengan emel ini wujud, pautan reset telah dihantar. Semak inbox anda.');
    }).catch(function () {
      showMsg('Jika akaun dengan emel ini wujud, pautan reset telah dihantar. Semak inbox anda.');
    });
  });

  var authParams = new URLSearchParams(location.search);
  // Ralat OAuth dihantar oleh /music/auth/callback/ melalui sessionStorage.
  // Dipaparkan SEKALI sahaja, dalam Bahasa Melayu, kemudian dibuang.
  function takeAuthError() {
    try {
      var t = sessionStorage.getItem('malz_auth_error') || '';
      sessionStorage.removeItem('malz_auth_error');
      return t;
    } catch (e) { return ''; }
  }
  var authErr = takeAuthError();
  var wantMin = authParams.get('spotify_min') === '1';
  if (wantMin) spotifyMinMode(true);

  if (authParams.get('spotify_maint') === '1') {
    openModal('in');
    showMsg(spotifyMaintMsg(), true);
    scrubUrl();
  } else if (authParams.get('reset') === 'done') {
    openModal('in');
    showMsg('Kata laluan anda berjaya ditukar. Log masuk dengan kata laluan baharu anda.');
    scrubUrl();
  } else if (authParams.get('login') === '1') {
    openModal('in');
    if (authErr) showMsg(authErr, true);
    else if (wantMin) showMsg('Tekan "Teruskan dengan Spotify" untuk cuba semula dengan kebenaran minimum.', false);
    scrubUrl();
  } else if (authErr) {
    openModal('in');
    showMsg(authErr, true);
  }

  // Unread chat counter (sumber kebenaran DB last_read_at) — DM & Global asing.
  var MALZ_BASE_TITLE = document.title.replace(/^\(\d+\+?\)\s*/, '');
  var generalConvId = null;
  var unreadCh = null;
  var badgeBC = null;
  try {
    if ('BroadcastChannel' in window) {
      badgeBC = new BroadcastChannel('malz-unread');
      badgeBC.onmessage = function () { refreshChatUnread(false); };
    }
  } catch (e) {}
  function fmtBadge(n) { return n > 99 ? '99+' : String(n); }
  function setBadgeAll(cls, n) {
    document.querySelectorAll('.' + cls).forEach(function (el) {
      if (n <= 0) { el.hidden = true; return; }
      var txt = fmtBadge(n);
      el.hidden = false;
      if (el.textContent !== txt) {
        el.textContent = txt;
        el.classList.remove('chat-badge-pop');
        void el.offsetWidth;
        el.classList.add('chat-badge-pop');
      }
    });
  }
  function refreshChatUnread(broadcast) {
    if (!window.MalzAuth.session || !window.MalzAuth.user) return Promise.resolve();
    var meId = window.MalzAuth.user.id;
    var dmP = client.from('chat_members').select('conversation_id,last_read_at,chat_conversations!inner(kind)').eq('user_id', meId).eq('chat_conversations.kind', 'direct').then(function (mr) {
      if (mr.error || !mr.data) return 0;
      var jobs = mr.data.slice(0, 50).map(function (m) {
        var q = client.from('chat_messages').select('id', { count: 'exact', head: true }).eq('conversation_id', m.conversation_id).neq('sender_id', meId);
        if (m.last_read_at) q = q.gt('created_at', m.last_read_at);
        return q.then(function (r) { return r.error ? 0 : (r.count || 0); }).catch(function () { return 0; });
      });
      return Promise.all(jobs).then(function (xs) { return xs.reduce(function (a, b) { return a + b; }, 0); });
    }).catch(function () { return 0; });
    var gP = (generalConvId ? Promise.resolve(generalConvId) : client.from('chat_conversations').select('id').eq('channel_slug', 'general').maybeSingle().then(function (r) {
      generalConvId = r.data ? r.data.id : null;
      return generalConvId;
    }).catch(function () { return null; })).then(function (cid) {
      if (!cid) return 0;
      return client.from('chat_members').select('last_read_at').eq('conversation_id', cid).eq('user_id', meId).maybeSingle().then(function (mr) {
        var lr = mr.data ? mr.data.last_read_at : null;
        var q = client.from('chat_messages').select('id', { count: 'exact', head: true }).eq('conversation_id', cid).neq('sender_id', meId);
        if (lr) q = q.gt('created_at', lr);
        return q.then(function (r) { return r.error ? 0 : (r.count || 0); }).catch(function () { return 0; });
      }).catch(function () { return 0; });
    });
    var notifP = client.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', meId).eq('is_read', false).then(function (r) { return r.error ? 0 : (r.count || 0); }).catch(function () { return 0; });
    return Promise.all([dmP, gP, notifP]).then(function (xs) {
      var dmN = xs[0] || 0, gN = xs[1] || 0, nN = xs[2] || 0, total = dmN + gN + nN;
      setBadgeAll('mz-badge-dm', dmN);
      setBadgeAll('mz-badge-global', gN);
      setBadgeAll('mz-badge-notif', nN);
      document.title = total > 0 ? ('(' + fmtBadge(total) + ') ' + MALZ_BASE_TITLE) : MALZ_BASE_TITLE;
      if (broadcast !== false && badgeBC) { try { badgeBC.postMessage({ type: 'refresh' }); } catch (e) {} }
    }).catch(function () {});
  }
  window.MalzAuth.refreshChatUnread = refreshChatUnread;
  document.addEventListener('malzauthready', function () {
    if (!window.MalzAuth.session) return;
    refreshChatUnread();
    if (unreadCh) return;
    try {
      unreadCh = client.channel('malz-chat-unread');
      unreadCh.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, function (payload) {
        if (payload.new && window.MalzAuth.user && payload.new.sender_id !== window.MalzAuth.user.id) refreshChatUnread();
      }).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + window.MalzAuth.user.id }, function () {
        refreshChatUnread();
      }).subscribe();
    } catch (e) {}
  });
  window.MalzAuth.open = openModal;
  window.MalzAuth.close = closeModal;
  // Global logout: tamatkan semua sesi pengguna di semua peranti.
  window.MalzAuth.logout = function () {
    var unreg = Promise.resolve();
    try { if (window.MalzPush && window.MalzPush.unregister) unreg = window.MalzPush.unregister().catch(function () {}); } catch (e) {}
    return unreg.then(function () { return client.auth.signOut({ scope: 'global' }); }).then(function () { location.href = '/music/'; });
  };
})();
