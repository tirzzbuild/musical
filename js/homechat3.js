/* MALZ MUSIFY — Homepage Global Chat Live Bar (general channel sahaja).
   Realtime private topic chat:<conv>, tiada mesej peribadi di homepage. */
(function () {
  'use strict';
  var host = document.getElementById('chat-livebar');
  if (!host) return;
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtTime(iso) { return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); }
  function verified(p) {
    if (!p || !p.is_verified) return '';
    return ' <svg viewBox="0 0 24 24" width="13" height="13" style="vertical-align:-2px" aria-label="Disahkan"><path fill="currentColor" d="M12 2l2.4 2.1 3.1-.5 1 3 3 1-.5 3.1L23 13l-2 2.3.5 3.1-3 1-1 3-3.1-.5L12 24l-2.4-2.1-3.1.5-1-3-3-1 .5-3.1L1 13l2-2.3L2.5 7.6l-3 1-1 3-3.1-.5L12 24l-2.4-2.1-3.1.5-1-3-3-1 .5-3.1L1 13z" transform="scale(.92)"/><path fill="#050505" d="m10.6 15.6-2.8-2.8 1.4-1.4 1.4 1.4 4.2-4.2 1.4 1.4z"/></svg>';
  }
  var client = null, me = null, chan = null, convId = null, started = false;
  var profiles = {}, typingClear = null;

  function renderLocked() {
    host.innerHTML = '<div class="hlc-head"><span><b>Global Chat</b> </span>'
      + '<a class="malz-btn" href="/music/chat/global/?c=general" style="padding:7px 14px">Buka Global Chat</a></div>'
      + '<p class="malz-meta" style="padding:6px 2px 2px">Log masuk untuk lihat mesej umum terkini dan sertai perbualan.</p>';
  }
  function preview(m) {
    if (!m) return '';
    if (m.deleted_at) return 'Mesej dipadam';
    if (m.kind === 'music') return 'Lagu dikongsi';
    if (m.kind === 'image') return 'Imej dilampirkan';
    if (m.kind === 'voice') return 'Mesej suara';
    if (m.kind === 'playlist') return 'Playlist dikongsi';
    if (m.kind === 'profile') return 'Profil dikongsi';
    return (m.body || '').slice(0, 90);
  }
  function rowHtml(m) {
    var p = profiles[m.sender_id] || {};
    var name = p.display_name || p.username || 'Pengguna';
    var av = p.avatar_url
      ? '<img class="hlc-av" loading="lazy" alt="" referrerpolicy="no-referrer" src="' + esc(p.avatar_url) + '">'
      : '<span class="hlc-av hlc-av-init">' + esc((name || '?').slice(0, 1).toUpperCase()) + '</span>';
    return '<div class="hlc-row" data-hlc="' + esc(m.id) + '">' + av
      + '<div style="flex:1;min-width:0"><div class="hlc-name">' + esc(name) + verified(p) + ' <span class="malz-meta">@' + esc(p.username || '') + ' · ' + esc(fmtTime(m.created_at)) + '</span></div>'
      + '<div class="hlc-body">' + esc(preview(m)) + '</div></div></div>';
  }
  function renderHead(state) {
    var unread = state.unread || 0;
    host.innerHTML = '<div class="hlc-head"><span class="hlc-title"><i id="hlc-dot" class="hlc-dot" aria-hidden="true"></i><b>Global Chat</b>  <span id="hlc-presence" class="malz-meta"></span></span>'
      + '<span style="display:flex;gap:8px;align-items:center"><span id="hlc-unread" class="chat-unread" ' + (unread ? '' : 'hidden') + '>' + unread + '</span>'
      + '<a class="malz-btn" href="/music/chat/global/?c=general" style="padding:7px 14px">Join Chat</a></span></div>'
      + '<div id="hlc-list" class="hlc-list" aria-live="polite"></div>'
      + '<div id="hlc-typing" class="hlc-typing" aria-live="polite"></div>';
  }
  function setConn(ok) {
    var d = $('#hlc-dot');
    if (d) d.className = 'hlc-dot' + (ok ? ' on' : '');
  }
  var PCACHE_KEY = 'malz_profile_cache_v1';
  function loadProfileCache() {
    try {
      var raw = JSON.parse(localStorage.getItem(PCACHE_KEY) || '{}');
      Object.keys(raw || {}).forEach(function (k) { if (!profiles[k] && raw[k] && Date.now()-(raw[k]._ts||0)<60000) profiles[k] = raw[k]; });
    } catch (e) {}
  }
  function saveProfileCache(p) {
    try {
      var raw = JSON.parse(localStorage.getItem(PCACHE_KEY) || '{}');
      raw[p.id] = { id: p.id, username: p.username, display_name: p.display_name, avatar_url: p.avatar_url, is_verified: p.is_verified, _ts: Date.now() };
      var keys = Object.keys(raw);
      if (keys.length > 200) keys.sort(function (a, b) { return (raw[a]._ts || 0) - (raw[b]._ts || 0); }).slice(0, keys.length - 200).forEach(function (k) { delete raw[k]; });
      localStorage.setItem(PCACHE_KEY, JSON.stringify(raw));
    } catch (e) {}
  }
  loadProfileCache();
  async function ensureProfiles(ids) {
    var missing = ids.filter(function (u) { return u && !profiles[u]; });
    if (!missing.length) return;
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        var r = await client.from('profiles').select('id,username,display_name,avatar_url,is_verified').in('id', missing);
        if (!r.error) {
          (r.data || []).forEach(function (p) { profiles[p.id] = p; saveProfileCache(p); });
          return;
        }
      } catch (e) {}
      await new Promise(function (res) { setTimeout(res, 700); });
    }
  }
  function showTyping(uid) {
    var el = $('#hlc-typing');
    if (!el || String(uid) === String(me.id)) return;
    var p = profiles[uid] || {};
    el.textContent = ((p.display_name || p.username || 'Seseorang') + ' sedang menaip…');
    clearTimeout(typingClear);
    typingClear = setTimeout(function () { el.textContent = ''; }, 4200);
  }
  async function init() {
    if (started) return;
    var auth = window.MalzAuth || {};
    if (!auth.session || !auth.user || !auth.client) { renderLocked(); return; }
    started=true; client = auth.client; me = auth.user;
    renderHead({ unread: 0 });
    try { await client.rpc('join_channel', { p_slug: 'general' }); } catch (e) {}
    var convR = await client.from('chat_conversations').select('id').eq('channel_slug', 'general').maybeSingle();
    if (convR.error || !convR.data) { started=false;renderLocked();return; }
    convId = convR.data.id;
    var prefs = { show_online: true, invisible: false };
    var pr = { data: null };
    try { pr = await client.from('chat_preferences').select('show_online,invisible').eq('user_id', me.id).maybeSingle(); } catch (e) {}
    if (pr && pr.data) prefs = pr.data;
    var msgsR = await client.from('chat_messages').select('*').eq('conversation_id', convId).order('created_at', { ascending: false }).limit(4);
    var rows = ((msgsR.data || []).slice()).reverse();
    await ensureProfiles(rows.map(function (x) { return x.sender_id; }));
    var list = $('#hlc-list');
    if (list) list.innerHTML = rows.length ? rows.map(rowHtml).join('') : '<p class="malz-meta" style="padding:4px 2px">Belum ada mesej — jadi yang pertama di Global Chat.</p>';
    var ur;
    try { ur = await client.rpc('chat_unread_count'); } catch (e) { ur = { data: null, error: {} }; }
    var badge = $('#hlc-unread');
    if (badge && ur && !ur.error && ur.data && Number(ur.data.messages || 0) > 0) { badge.hidden = false; badge.textContent = Number(ur.data.messages) > 99 ? '99+' : String(ur.data.messages); }
    var ch = client.channel('chat:' + convId, { config: { private: true } });
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: 'conversation_id=eq.' + convId }, async function (payload) {
      var nm = payload.new;
      if (!nm) return;
      var l = $('#hlc-list');
      if (!l || l.querySelector('[data-hlc="' + nm.id + '"]')) return;
      await ensureProfiles([nm.sender_id]);
      l.insertAdjacentHTML('beforeend', rowHtml(nm));
      var kids = l.querySelectorAll('.hlc-row');
      while (kids.length > 4) { kids[0].remove(); kids = l.querySelectorAll('.hlc-row'); }
      if (String(nm.sender_id) !== String(me.id)) {
        var b = $('#hlc-unread');
        if (b) { b.hidden = false; var bn = (b.textContent === '99+' ? 100 : Number(b.textContent || 0) + 1); b.textContent = bn > 99 ? '99+' : String(bn); }
      }
    });
    ch.on('broadcast', { event: 'typing' }, function (res) {
      var p = res.payload || {};
      if (p.typing && p.user_id) showTyping(p.user_id);
    });
    ch.on('presence', { event: 'sync' }, function () {
      var st = ch.presenceState(), seen = {};
      Object.keys(st || {}).forEach(function (k) {
        (st[k] || []).forEach(function (pp) { if (pp && pp.user_id && pp.invisible !== true) seen[String(pp.user_id)] = true; });
      });
      var el = $('#hlc-presence');
      if (el) el.textContent = seen[String(me.id)] && Object.keys(seen).length > 1 ? ('· ' + (Object.keys(seen).length - 1) + ' dalam talian') : (Object.keys(seen).length ? '· ' + Object.keys(seen).length + ' dalam talian' : '');
    });
    ch.subscribe(async function (status) {
      if (status === 'SUBSCRIBED') {
        setConn(true);
        if (!prefs.invisible && prefs.show_online !== false) {
          await ensureProfiles([me.id]);
          var mp = profiles[me.id] || {};
          await ch.track({ user_id: me.id, name: mp.display_name || mp.username || 'Pengguna' }).catch(function () {});
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setConn(false);
        try { await client.removeChannel(ch); } catch (e) {}
        if (chan === ch) subscribeFallback();
      } else if (status === 'CLOSED') { setConn(false); }
    });
    chan = ch;
  }
  function subscribeFallback() {
    if (!client || !convId) return;
    var ch = client.channel('chat-chan:general');
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: 'conversation_id=eq.' + convId }, async function (payload) {
      var nm = payload.new;
      if (!nm) return;
      var l = $('#hlc-list');
      if (!l || l.querySelector('[data-hlc="' + nm.id + '"]')) return;
      await ensureProfiles([nm.sender_id]);
      l.insertAdjacentHTML('beforeend', rowHtml(nm));
      var kids = l.querySelectorAll('.hlc-row');
      while (kids.length > 4) { kids[0].remove(); kids = l.querySelectorAll('.hlc-row'); }
    });
    ch.subscribe(function (status) { setConn(status === 'SUBSCRIBED'); });
    chan = ch;
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-nav],[data-v5nav]');
    if (!el) return;
    var v = el.getAttribute('data-nav') || el.getAttribute('data-v5nav');
    host.style.display = v === 'home' ? '' : 'none';
  }, true);
  addEventListener('pagehide', function () {
    if (chan) { try { chan.untrack().catch(function () {}); } catch (e) {} try { chan.unsubscribe().catch(function () {}); } catch (e) {} }
  });
  function authReady() {
    return new Promise(function (res) {
      var iv = setInterval(function () {
        if (window.MalzAuth && window.MalzAuth.ready) { clearInterval(iv); window.MalzAuth.ready.then(function () { res(window.MalzAuth); }); }
      }, 150);
      setTimeout(function () { clearInterval(iv); res(window.MalzAuth || {}); }, 8000);
    });
  }
  function startSafe(){init().catch(function(){started=false;renderLocked();});}
  authReady().then(startSafe);
  document.addEventListener('malzauthready',startSafe);
})();
