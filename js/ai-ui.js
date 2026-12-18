/* MALZ AI Premium Workspace — supersedes the generic v6 sheet AI. Backend/tools unchanged (ai.php). */
(function () {
  'use strict';
  function gid(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML; }
  function store(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(m) { if (window.App && App.toast) App.toast(m); }
  function AU() { return gid('audio'); }
  function V6() { return window.MALZ_V6 || {}; }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- safe mini-markdown (input escaped first) ---------- */
  function md(text) {
    var h = esc(text || '');
    h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
    h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    h = h.replace(/(^|\n)\s*[-•]\s+/g, '$1• ');
    h = h.split(/\n{2,}/).map(function (p) {
      var inner = p.replace(/\n/g, '<br>');
      return /^• /.test(inner) || inner.indexOf('<br>• ') !== -1 ? inner : '<p>' + inner + '</p>';
    }).join('');
    return h;
  }

  /* ---------- conversations ---------- */
  var CKEY = 'malz_ai_chats_v6';
  function chats() { var c = store(CKEY, null); if (Array.isArray(c)) return c; return []; }
  function setChats(c) { save(CKEY, c.slice(0, 30)); }
  function activeChat() {
    var list = chats();
    var id = null; try { id = localStorage.getItem('malz_ai_active_v6'); } catch (e) {}
    var cur = list.filter(function (c) { return c.id === id; })[0];
    if (!cur) {
      var legacy = store('malz_ai_chat_v6', []);
      cur = { id: 'chat-' + Date.now(), title: 'Perbualan baharu', msgs: legacy.length ? legacy : [], updated: Date.now() };
      list.unshift(cur); setChats(list);
      try { localStorage.setItem('malz_ai_active_v6', cur.id); } catch (e) {}
    }
    return cur;
  }
  function persist(msgs) {
    var list = chats(), cur = activeChat();
    cur.msgs = msgs.slice(-80); cur.updated = Date.now();
    if (cur.title === 'Perbualan baharu') {
      var firstUser = cur.msgs.filter(function (m) { return m.role === 'user'; })[0];
      if (firstUser) cur.title = String(firstUser.content || 'Perbualan').slice(0, 42);
    }
    var found = false;
    list = list.map(function (c) { if (c.id === cur.id) { found = true; return cur; } return c; });
    if (!found) list.unshift(cur);
    setChats(list);
    renderChatList();
  }
  function newChat() {
    var cur = { id: 'chat-' + Date.now(), title: 'Perbualan baharu', msgs: [], updated: Date.now() };
    var list = chats(); list.unshift(cur); setChats(list);
    try { localStorage.setItem('malz_ai_active_v6', cur.id); } catch (e) {}
    msgs = []; renderAll(); updateWelcome(); renderChatList();
    setState('idle');
    var inp = gid('ai-input'); if (inp) inp.focus();
  }

  /* ---------- orb ---------- */
  var orbState = 'idle', orbRAF = null, orbCv = null;
  var ORB_CFG = {
    idle: { speed: 0.7, amp: 7, hue: [225, 265], core: '#bcd2ff', css: 'Sedia membantu' },
    listening: { speed: 2.4, amp: 14, hue: [190, 220], core: '#a5f3ff', css: 'Sedang mendengar…' },
    thinking: { speed: 2.0, amp: 13, hue: [220, 275], core: '#d6c8ff', css: 'MALZ AI sedang berfikir…' },
    searching: { speed: 3.0, amp: 10, hue: [200, 260], core: '#cfe4ff', css: 'Mencari dalam katalog muzik…' },
    responding: { speed: 2.8, amp: 11, hue: [215, 280], core: '#e3dcff', css: 'MALZ AI membalas…' },
    error: { speed: 0.5, amp: 4, hue: [350, 15], core: '#ffb3b3', css: 'Ada masalah — cuba lagi' }
  };
  function setState(s) {
    orbState = ORB_CFG[s] ? s : 'idle';
    var el = gid('ai-state'); if (el) el.textContent = ORB_CFG[orbState].css;
    ['ai-orb', 'ai-orb-big'].forEach(function (oid) { var o = gid(oid); if (o) o.dataset.state = orbState; });
  }
  function orbDraw(ts) {
    if (!gid('ai-ws') || !gid('ai-ws').classList.contains('open')) { orbRAF = null; return; }
    var targets = [gid('ai-orb'), gid('ai-orb-big')].filter(Boolean);
    if (!targets.length) { orbRAF = null; return; }
    targets.forEach(function (cv) { orbPaint(cv, ts); });
    if (!reduced) orbRAF = requestAnimationFrame(orbDraw);
  }
  function orbPaint(orbCv, ts) {
    var cfg = ORB_CFG[orbState], ctx = orbCv.getContext('2d');
    var W = orbCv.width, H = orbCv.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.30;
    ctx.clearRect(0, 0, W, H);
    var t = ts / 1000 * cfg.speed;
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 6; i++) {
      var ph = i * 1.13, bx = cx + Math.cos(t + ph) * cfg.amp * (W / 110), by = cy + Math.sin(t * 1.31 + ph) * cfg.amp * (H / 110);
      var rad = R * (1.05 - i * 0.09);
      var g = ctx.createRadialGradient(bx, by, 0, bx, by, rad * 1.5);
      var hue = cfg.hue[0] + (cfg.hue[1] - cfg.hue[0]) * (i / 5);
      g.addColorStop(0, 'hsla(' + hue + ',95%,72%,.55)');
      g.addColorStop(1, 'hsla(' + hue + ',95%,60%,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, rad * 1.5, 0, 7); ctx.fill();
    }
    if (orbState === 'searching') {
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.45, t * 2.2, t * 2.2 + 1.5); ctx.stroke();
    }
    if (orbState === 'listening') {
      for (var k = 0; k < 2; k++) {
        var rr = R * (0.8 + ((t * 0.7 + k * 0.5) % 1) * 1.1);
        ctx.strokeStyle = 'rgba(140,240,255,' + Math.max(0, 0.5 - ((t * 0.7 + k * 0.5) % 1) * 0.5) + ')';
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
      }
    }
    var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55);
    cg.addColorStop(0, cfg.core); cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  function orbStart(cv) {
    orbCv = cv;
    if (reduced) { orbDraw(1200); return; }
    if (!orbRAF) orbRAF = requestAnimationFrame(orbDraw);
  }

  /* ---------- DOM build ---------- */
  var msgs = [], busy = false, abortCtl = null, stickBottom = true, npTimer = null;

  function orbSVG(uid, id, style) {
    return '<svg id="' + id + '" class="ai-orb-svg" viewBox="0 0 100 100" data-state="idle" style="' + style + '" role="img" aria-label="MALZ AI orb">' +
      '<defs>' +
      '<radialGradient id="og-' + uid + '" cx="38%" cy="32%" r="78%">' +
      '<stop offset="0%" class="os-a" style="stop-color:#e2ecff"/><stop offset="45%" class="os-b" style="stop-color:#7b9cff"/><stop offset="100%" class="os-c" style="stop-color:#6d4dff"/>' +
      '</radialGradient>' +
      '<filter id="ob-' + uid + '" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="3.4"/></filter>' +
      '</defs>' +
      '<circle class="orb-glow" cx="50" cy="50" r="29" fill="url(#og-' + uid + ')" opacity="0.55" filter="url(#ob-' + uid + ')"/>' +
      '<circle class="orb-ring" cx="50" cy="50" r="33" fill="none" stroke="#7dd3fc" stroke-width="1.4"/>' +
      '<circle class="orb-ring d2" cx="50" cy="50" r="33" fill="none" stroke="#a5b4fc" stroke-width="1.4"/>' +
      '<circle class="orb-r1" cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.6" stroke-dasharray="10 15"/>' +
      '<circle class="orb-r2" cx="50" cy="50" r="44" fill="none" stroke="rgba(150,170,255,.5)" stroke-width="1.3" stroke-dasharray="3 10"/>' +
      '<circle class="orb-core" cx="50" cy="50" r="24" fill="url(#og-' + uid + ')"/>' +
      '<ellipse class="orb-spec" cx="42" cy="41" rx="10" ry="4.5" fill="rgba(255,255,255,.55)" transform="rotate(-24 42 41)"/>' +
      '<circle class="orb-p p1" cx="30" cy="32" r="1.7" fill="#cfe0ff"/><circle class="orb-p p2" cx="70" cy="30" r="1.4" fill="#c4b5fd"/>' +
      '<circle class="orb-p p3" cx="66" cy="69" r="1.5" fill="#93c5fd"/><circle class="orb-p p4" cx="34" cy="70" r="1.3" fill="#67e8f9"/>' +
      '</svg>';
  }

  function buildWs() {
    if (gid('ai-ws')) return;
    var ws = document.createElement('div');
    ws.id = 'ai-ws'; ws.setAttribute('role', 'dialog'); ws.setAttribute('aria-label', 'MALZ AI');
    ws.innerHTML =
      '<div class="ai-panel" id="ai-panel">' +
      '<aside class="ai-drawer" id="ai-drawer" aria-label="Sejarah perbualan">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;"><b style="font-size:14px;">Sejarah Chat</b><button type="button" class="ai-icobtn" id="ai-drawer-close" aria-label="Tutup sejarah"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
      '<button type="button" class="v6-btn" id="ai-newchat" style="margin-bottom:10px;">+ Chat baharu</button>' +
      '<div id="ai-chatlist" style="overflow-y:auto;flex:1;"></div></aside>' +
      '<header class="ai-head">' +
      orbSVG('h', 'ai-orb', 'width:46px;height:46px;flex:none;') +
      '<div class="ttl"><b>MALZ AI</b><span id="ai-state">Sedia membantu</span></div>' +
      '<button type="button" class="ai-icobtn" id="ai-history-btn" aria-label="Sejarah chat"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button>' +
      '<button type="button" class="ai-icobtn" id="ai-close" aria-label="Tutup MALZ AI"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
      '</header>' +
      '<div class="ai-quick">' +
      [['dj', 'AI DJ'], ['lab', 'Audio Lab'], ['party', 'Listening Party'], ['radar', 'Music Radar'], ['wrapped', 'Wrapped']].map(function (x) { return '<button type="button" data-quick="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '</div>' +
      '<div class="ai-nowplay" id="ai-nowplay" style="display:none;" role="button" aria-label="Buka pemain penuh"><img id="ai-np-cover" alt=""><div class="t"><b id="ai-np-title"></b><span id="ai-np-artist"></span></div><button type="button" id="ai-np-toggle" aria-label="Main/Jeda"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg></button><button type="button" id="ai-np-next" aria-label="Seterusnya" style="background:rgba(255,255,255,.15);color:#fff;display:flex;align-items:center;justify-content:center;"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"/><rect x="17" y="4" width="2" height="16"/></svg></button></div>' +
      '<div class="ai-scroll" id="ai-scroll"><div class="ai-col" id="ai-col"></div></div>' +
      '<div class="ai-composer"><div class="ai-comp-in">' +
      '<button type="button" class="ai-mic" id="ai-mic" aria-label="Input suara" style="display:none;"><svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg></button>' +
      '<textarea id="ai-input" rows="1" placeholder="Tanya MALZ AI…" aria-label="Mesej MALZ AI"></textarea>' +
      '<button type="button" class="ai-send" id="ai-send" aria-label="Hantar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg></button>' +
      '</div></div>' +
      '</div>';
    document.body.appendChild(ws);
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) gid('ai-mic').style.display = '';
    wire();
  }
  function col() { return gid('ai-col'); }
  function scrollEl() { return gid('ai-scroll'); }
  function maybeScroll(force) { var s = scrollEl(); if (s && (stickBottom || force)) s.scrollTop = s.scrollHeight; }
  function updateWelcome() {
    var w = gid('ai-welcome'); if (!w) return;
    w.style.display = msgs.length ? 'none' : '';
  }
  function welcomeEl() {
    var w = document.createElement('div');
    w.className = 'ai-welcome'; w.id = 'ai-welcome';
    var ct = window.S && S.ct;
    var h = new Date().getHours();
    var greet = h < 12 ? 'Selamat pagi' : h < 18 ? 'Selamat petang' : 'Selamat malam';
    var chips = [];
    if (ct && ct.title) chips.push('Mainkan lagu yang mirip dengan ' + ct.title);
    chips.push('Carikan lagu galau untuk malam ini', 'Putarkan musik untuk belajar fokus', 'Buat playlist lagu Melayu tahun 90-an', 'Saya suka apa berdasarkan sejarah dengar saya?', 'Cadangkan lagu untuk workout');
    w.innerHTML = orbSVG('b', 'ai-orb-big', 'width:150px;height:150px;margin:0 auto;display:block;') +
      '<h2>' + greet + ' — saya MALZ AI</h2><p>Asisten muzik anda: cari, mainkan, susun antrian dan bina playlist daripada katalog sebenar.</p>' +
      '<div class="ai-chips">' + chips.map(function (c) { return '<button type="button" data-chip="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    return w;
  }
  function bubbleFor(role, text, idx) {
    var d = document.createElement('div');
    d.className = 'ai-msg ' + role;
    if (typeof idx === 'number') d.dataset.mi = idx;
    var body = document.createElement('div'); body.className = 'ai-md';
    if (role === 'user') body.textContent = text || '';
    else body.innerHTML = md(text || '');
    d.appendChild(body);
    col().appendChild(d);
    maybeScroll(true);
    return d;
  }
  function actsRow(bubble, rawText, isLastAi) {
    var row = document.createElement('div'); row.className = 'acts';
    var copy = document.createElement('button'); copy.type = 'button'; copy.textContent = 'Salin';
    copy.onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(rawText).then(function () { toast('Jawapan disalin'); }); };
    row.appendChild(copy);
    if (isLastAi) { var rg = document.createElement('button'); rg.type = 'button'; rg.textContent = 'Jana semula'; rg.onclick = regenerate; row.appendChild(rg); }
    bubble.appendChild(row);
    return row;
  }
  function renderAll() {
    var c = col(); if (!c) return;
    c.innerHTML = '';
    c.appendChild(welcomeEl());
    var lastAiIdx = -1;
    msgs.forEach(function (m, i) { if (m.role === 'assistant' && m.content) lastAiIdx = i; });
    msgs.forEach(function (m, i) {
      if (m.role === 'user') {
        var b = bubbleFor('user', String(m.content || ''), i);
        var row = document.createElement('div'); row.className = 'acts';
        var ed = document.createElement('button'); ed.type = 'button'; ed.textContent = 'Edit';
        ed.onclick = function () { editUser(i); };
        row.appendChild(ed); b.appendChild(row);
      } else if (m.role === 'assistant' && m.content) {
        var b2 = bubbleFor('ai', String(m.content), i);
        if (i === lastAiIdx) actsRow(b2, String(m.content), true);
      }
    });
    updateWelcome();
    stickBottom = true; maybeScroll(true);
  }
  function regenerate() {
    if (busy) return;
    var li = -1;
    for (var i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === 'user') { li = i; break; }
    if (li < 0) return;
    msgs = msgs.slice(0, li + 1);
    persist(msgs); renderAll();
    runTurn();
  }
  function editUser(idx) {
    if (busy) return;
    var orig = String(msgs[idx].content || '');
    var nv = prompt('Edit mesej:', orig);
    if (nv == null) return;
    nv = nv.trim(); if (!nv) return;
    msgs = msgs.slice(0, idx);
    persist(msgs); renderAll();
    sendUser(nv);
  }

  /* ---------- music cards ---------- */
  function playToggle(t, btn) {
    var S = window.S || {};
    var cur = S.ct && ((S.ct.videoId || S.ct.id) === t.videoId);
    if (cur && window.Player) Player.toggle();
    else if (window.Player && Player.playIndex) Player.playIndex([t], 0, 'ai-card');
    setTimeout(function () { if (btn) btn.innerHTML = isCurrent(t) ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>'; updateNowPlay(); }, 350);
  }
  function isCurrent(t) { var S = window.S || {}; return !!(S.ct && (S.ct.videoId || S.ct.id) === t.videoId && AU() && !AU().paused); }
  function cardBtn(label, title, fn) {
    var b = document.createElement('button'); b.type = 'button';
    if (label && label.indexOf('<svg') === 0) b.innerHTML = label; else b.textContent = label;
    b.title = title || ''; b.setAttribute('aria-label', title || (label && label.indexOf('<svg') === 0 ? 'Butang' : label));
    b.onclick = fn; return b;
  }
  function makeSongCard(t, delay) {
    var card = document.createElement('div'); card.className = 'ai-card';
    card.style.animationDelay = (delay || 0) + 'ms';
    var img = document.createElement('img'); img.loading = 'lazy'; img.alt = ''; img.src = t.cover || '';
    img.onerror = function () { img.style.visibility = 'hidden'; };
    var mid = document.createElement('div'); mid.className = 't';
    mid.innerHTML = '<b>' + esc(t.title || '—') + '</b><span>' + esc(t.artist || '') + (t.duration ? ' · ' + esc(t.duration) : '') + '</span>';
    var row = document.createElement('div'); row.className = 'row';
    var play = cardBtn(isCurrent(t) ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>', 'Main/Jeda', function () { playToggle(t, play); }); play.className = 'main';
    var add = cardBtn('+', 'Tambah ke antrian', function () { V6().execTool('addToQueue', { videoId: t.videoId }, []).then(function (r) { toast(r.ok ? 'Ditambah ke antrian' : ('Antrian: ' + (r.error || 'gagal'))); }); });
    var shr = cardBtn('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>', 'Kongsi', function () { if (V6().openShare) V6().openShare('song', t); });
    var link = document.createElement('a'); link.href = '/music/m-' + t.videoId; link.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'; link.title = 'Pautan lagu'; link.setAttribute('aria-label', 'Pautan lagu');
    row.appendChild(play); row.appendChild(add); row.appendChild(shr); row.appendChild(link);
    card.appendChild(img); card.appendChild(mid); card.appendChild(row);
    return card;
  }
  function sharePlaylistText(songs, title) {
    var lines = songs.slice(0, 10).map(function (t) { return '• ' + t.title + ' — ' + t.artist + ' ' + location.origin + '/music/m-' + t.videoId; });
    var text = 'MALZ AI Playlist: ' + title + '\n' + lines.join('\n');
    if (navigator.share) navigator.share({ title: title, text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Playlist disalin'); });
  }
  function renderTurnCards(groups) {
    if (!groups.length) return;
    var seen = {};
    var all = [];
    groups.forEach(function (g) { (g.songs || []).forEach(function (t) { if (t && t.videoId && !seen[t.videoId]) { seen[t.videoId] = 1; all.push(t); } }); });
    if (!all.length) return;
    var wrap = document.createElement('div'); wrap.className = 'ai-cards';
    var big = null;
    groups.forEach(function (g) { if (g.songs && g.songs.length >= 3 && (!big || g.songs.length > big.songs.length)) big = g; });
    var shownGrouped = {};
    if (big) {
      var songs = big.songs.slice(0, 20);
      songs.forEach(function (t) { shownGrouped[t.videoId] = 1; });
      var q = String((big.args && (big.args.query || big.args.name)) || 'MALZ AI Mix').slice(0, 44);
      var grp = document.createElement('div'); grp.className = 'ai-group';
      var head = document.createElement('div'); head.className = 'gh';
      head.innerHTML = '<img loading="lazy" alt="" src="' + esc(songs[0].cover || '') + '"><div style="min-width:0;flex:1;"><b style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(q) + '</b><span style="font-size:11px;color:rgba(255,255,255,.6)">' + songs.length + ' lagu · daripada katalog sebenar</span></div>';
      var acts = document.createElement('div'); acts.className = 'acts';
      var bPlay = document.createElement('button'); bPlay.type = 'button'; bPlay.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg> Main semua';
      bPlay.onclick = function () { if (window.Player) Player.playIndex(songs, 0, 'ai-group'); };
      var bShuf = document.createElement('button'); bShuf.type = 'button'; bShuf.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 18h4l10-12h4"/><path d="m18 2 4 4-4 4"/><path d="M2 6h4l2.5 3"/><path d="m18 22-4-4 4-4"/><path d="M8.5 15.5 11 18.5"/></svg> Shuffle'; bShuf.className = 'ghost';
      bShuf.onclick = function () { var sh = songs.slice().sort(function () { return Math.random() - 0.5; }); if (window.Player) Player.playIndex(sh, 0, 'ai-group'); };
      var bSave = document.createElement('button'); bSave.type = 'button'; bSave.textContent = 'Simpan playlist'; bSave.className = 'ghost';
      bSave.onclick = function () {
        V6().execTool('createPlaylist', { name: q, videoIds: songs.map(function (t) { return t.videoId; }) }, songs).then(function (r) {
          if (r.ok) { bSave.textContent = 'Tersimpan'; bSave.disabled = true; toast('Playlist tersimpan ke Library'); }
          else toast('Gagal simpan: ' + (r.error || ''));
        });
      };
      var bAdd = document.createElement('button'); bAdd.type = 'button'; bAdd.textContent = 'Tambah semua ke antrian'; bAdd.className = 'ghost';
      bAdd.onclick = function () {
        var S = window.S; if (!S) return;
        S.pl = (S.pl || []).concat(songs);
        if (V6().persistQueue) V6().persistQueue();
        toast(songs.length + ' lagu ditambah ke antrian');
      };
      var bShr = document.createElement('button'); bShr.type = 'button'; bShr.textContent = 'Kongsi playlist'; bShr.className = 'ghost';
      bShr.onclick = function () { sharePlaylistText(songs, q); };
      var bExp = document.createElement('button'); bExp.type = 'button'; bExp.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg> Senarai'; bExp.className = 'ghost';
      bExp.onclick = function () { grp.classList.toggle('open'); bExp.innerHTML = grp.classList.contains('open') ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg> Tutup' : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg> Senarai'; };
      acts.appendChild(bPlay); acts.appendChild(bShuf); acts.appendChild(bSave); acts.appendChild(bAdd); acts.appendChild(bShr); acts.appendChild(bExp);
      var list = document.createElement('div'); list.className = 'glist';
      songs.forEach(function (t) {
        var r = document.createElement('button'); r.type = 'button'; r.className = 'grow';
        r.innerHTML = '<img loading="lazy" alt="" src="' + esc(t.cover || '') + '"><span style="min-width:0;"><b>' + esc(t.title || '') + '</b><span>' + esc(t.artist || '') + '</span></span><span style="margin-left:auto;display:flex;color:#fff;"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg></span>';
        r.onclick = function () { if (window.Player) Player.playIndex(songs, songs.indexOf(t), 'ai-group'); };
        list.appendChild(r);
      });
      grp.appendChild(head); grp.appendChild(acts); grp.appendChild(list);
      wrap.appendChild(grp);
    }
    all.filter(function (t) { return !shownGrouped[t.videoId]; }).slice(0, big ? 3 : 6).forEach(function (t, i) {
      wrap.appendChild(makeSongCard(t, (big ? 60 : 0) + i * 70));
    });
    col().appendChild(wrap);
    maybeScroll(false);
  }

  /* ---------- activity chips ---------- */
  var ACT_LABEL = { searchMusic: 'Searching music catalog', getRecommendations: 'Finding similar songs', getListeningHistory: 'Analyzing listening history', createPlaylist: 'Creating playlist', playMusic: 'Preparing playback', addToQueue: 'Adding to queue', addToPlaylist: 'Adding to playlist', deletePlaylist: 'Deleting playlist', setAudioPreset: 'Applying audio preset', setSleepTimer: 'Setting sleep timer', getAvailableAudioDevices: 'Checking audio devices' };
  function activityChip(name) {
    var d = document.createElement('div'); d.className = 'ai-act';
    d.innerHTML = '<span class="spin"></span><span>' + esc(ACT_LABEL[name] || ('Using ' + name)) + '</span>';
    var det = document.createElement('details'); det.style.display = 'none';
    det.innerHTML = '<summary>Butiran</summary><pre></pre>';
    d.appendChild(det); det.style.display = '';
    col().appendChild(d); maybeScroll(false);
    return { done: function (out) {
      d.classList.add('done');
      var pre = det.querySelector('pre');
      try { pre.textContent = JSON.stringify(out).slice(0, 700); } catch (e) { pre.textContent = ''; }
    } };
  }

  /* ---------- streaming turn ---------- */
  function streamRound() {
    return fetch('/music/ai.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: msgs, tools: true, stream: true }),
      signal: abortCtl ? abortCtl.signal : undefined
    }).then(function (res) {
      var ct = res.headers.get('content-type') || '';
      if (!res.ok || ct.indexOf('text/event-stream') === -1) {
        return res.json().catch(function () { return {}; }).then(function (j) { throw new Error((j && j.error) || ('HTTP ' + res.status)); });
      }
      return res;
    });
  }
  function runTurn() {
    if (busy) return;
    busy = true;
    setSendMode(true);
    setState('thinking');
    var bubble = bubbleFor('ai', '');
    bubble.querySelector('.ai-md').textContent = '';
    var bubbleBody = bubble.querySelector('.ai-md');
    var known = [], groups = [];
    var rounds = 0;
    var snapshotLen = msgs.length;
    function finishOk() {
      busy = false; setSendMode(false); setState('idle');
      persist(msgs);
      renderTurnCards(groups);
      updateNowPlay(); updateWelcome();
    }
    function finishErr(err) {
      busy = false; setSendMode(false); setState('error');
      msgs.length = snapshotLen; // drop partial assistant/tool messages of this turn
      bubble.className = 'ai-msg ai err';
      bubbleBody.innerHTML = '';
      var p = document.createElement('div'); p.textContent = 'MALZ AI tidak dapat menyelesaikan permintaan ini: ' + String(err && err.message || err).slice(0, 220);
      bubble.insertBefore(p, bubble.firstChild);
      var row = document.createElement('div'); row.className = 'acts';
      var rb = document.createElement('button'); rb.type = 'button'; rb.textContent = 'Cuba semula';
      rb.onclick = function () { bubble.remove(); msgs.length = snapshotLen; persist(msgs); runTurn(); };
      row.appendChild(rb); bubble.appendChild(row);
      persist(msgs);
    }
    function oneRound() {
      if (abortCtl) { /* fresh per send */ }
      abortCtl = ('AbortController' in window) ? new AbortController() : null;
      streamRound().then(function (res) {
        var reader = res.body.getReader();
        var dec = new TextDecoder();
        var buf = '', text = '', toolMap = {}, gotText = false;
        function parseLine(line) {
          if (line.indexOf('data:') !== 0) return;
          var jstr = line.slice(5).trim();
          if (jstr === '[DONE]') return;
          var j; try { j = JSON.parse(jstr); } catch (e) { return; }
          if (j.error) throw new Error(j.error.message || 'Stream error');
          var delta = (j.choices && j.choices[0] && j.choices[0].delta) || {};
          if (delta.content) {
            text += delta.content; gotText = true;
            if (orbState !== 'responding') setState('responding');
            bubbleBody.textContent = text;
            maybeScroll(false);
          }
          if (delta.tool_calls) {
            delta.tool_calls.forEach(function (tc) {
              var ix = tc.index || 0;
              if (!toolMap[ix]) toolMap[ix] = { id: tc.id || '', type: 'function', function: { name: '', arguments: '' } };
              if (tc.id) toolMap[ix].id = tc.id;
              if (tc.function) {
                if (tc.function.name) toolMap[ix].function.name += tc.function.name;
                if (tc.function.arguments) toolMap[ix].function.arguments += tc.function.arguments;
              }
            });
            if (orbState !== 'searching') setState('searching');
          }
        }
        function pump() {
          return reader.read().then(function (r) {
            if (r.done) {
              if (buf.trim()) parseLine(buf.trim());
              var calls = Object.keys(toolMap).sort(function (a, b) { return a - b; }).map(function (k) { return toolMap[k]; }).filter(function (c) { return c.function.name; });
              if (calls.length && rounds++ < 4) {
                msgs.push({ role: 'assistant', content: text, tool_calls: calls });
                bubbleBody.innerHTML = md(text || '');
                var chain = Promise.resolve();
                calls.forEach(function (call) {
                  chain = chain.then(function () {
                    var chip = activityChip(call.function.name);
                    var args = {}; try { args = JSON.parse(call.function.arguments || '{}'); } catch (e) {}
                    return V6().execTool(call.function.name, args, known).then(function (out) {
                      chip.done(out);
                      msgs.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(out).slice(0, 6000) });
                      if (out && Array.isArray(out.songs) && out.songs.length) groups.push({ tool: call.function.name, args: args, songs: out.songs });
                      if (call.function.name === 'playMusic' || call.function.name === 'createPlaylist') updateNowPlay();
                    });
                  });
                });
                return chain.then(function () {
                  bubble = bubbleFor('ai', '');
                  bubbleBody = bubble.querySelector('.ai-md');
                  setState('thinking');
                  return oneRound();
                });
              }
              msgs.push({ role: 'assistant', content: text || 'Siap.' });
              bubbleBody.innerHTML = md(text || 'Siap.');
              actsRow(bubble, text || 'Siap.', true);
              bubble.dataset.mi = msgs.length - 1;
              finishOk();
              return;
            }
            buf += dec.decode(r.value, { stream: true });
            var lines = buf.split('\n'); buf = lines.pop();
            lines.forEach(function (l) { if (l.trim()) parseLine(l.trim()); });
            maybeScroll(false);
            return pump();
          });
        }
        return pump();
      }).catch(function (e) {
        if (e && e.name === 'AbortError') {
          bubbleBody.innerHTML = md((bubbleBody.textContent || '') + '\n(dijentikan)');
          msgs.push({ role: 'assistant', content: bubbleBody.textContent || '' });
          busy = false; setSendMode(false); setState('idle'); persist(msgs);
          return;
        }
        finishErr(e);
      });
    }
    oneRound();
  }
  function sendUser(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    msgs.push({ role: 'user', content: text });
    var b = bubbleFor('user', text, msgs.length - 1);
    var row = document.createElement('div'); row.className = 'acts';
    var ed = document.createElement('button'); ed.type = 'button'; ed.textContent = 'Edit';
    ed.onclick = function () { editUser(msgs.length - 2); };
    row.appendChild(ed); b.appendChild(row);
    stickBottom = true;
    updateWelcome();
    persist(msgs);
    runTurn();
  }
  function setSendMode(on) {
    var b = gid('ai-send'); if (!b) return;
    b.innerHTML = on ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>';
    b.classList.toggle('stop', on);
    b.setAttribute('aria-label', on ? 'Hentikan' : 'Hantar');
  }

  /* ---------- now playing ---------- */
  function updateNowPlay() {
    var bar = gid('ai-nowplay'); if (!bar) return;
    var S = window.S || {}, ct = S.ct;
    if (!ct) { bar.style.display = 'none'; return; }
    bar.style.display = '';
    gid('ai-np-cover').src = ct.cover || '';
    gid('ai-np-title').textContent = ct.title || '';
    gid('ai-np-artist').textContent = ct.artist || '';
    var a = AU();
    gid('ai-np-toggle').innerHTML = a && !a.paused ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
  }

  /* ---------- wire ---------- */
  var recog = null;
  function wire() {
    var ws = gid('ai-ws');
    gid('ai-close').onclick = closeWs;
    gid('ai-history-btn').onclick = function () { gid('ai-drawer').classList.toggle('open'); renderChatList(); };
    gid('ai-drawer-close').onclick = function () { gid('ai-drawer').classList.remove('open'); };
    gid('ai-newchat').onclick = function () { gid('ai-drawer').classList.remove('open'); newChat(); };
    gid('ai-send').onclick = function () {
      if (busy) { if (abortCtl) abortCtl.abort(); return; }
      var inp = gid('ai-input'); var v = inp.value.trim(); if (!v) return;
      inp.value = ''; inp.style.height = 'auto';
      sendUser(v);
    };
    var inp = gid('ai-input');
    inp.addEventListener('input', function () { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 120) + 'px'; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); gid('ai-send').click(); } });
    gid('ai-scroll').addEventListener('scroll', function () {
      var s = scrollEl();
      stickBottom = (s.scrollHeight - s.scrollTop - s.clientHeight) < 140;
    }, { passive: true });
    col().addEventListener('click', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (chip) { sendUser(chip.getAttribute('data-chip')); return; }
    });
    document.querySelectorAll('#ai-ws [data-quick]').forEach(function (b) {
      b.onclick = function () {
        var q = b.getAttribute('data-quick'), v = V6();
        if (q === 'dj' && v.openDJ) v.openDJ();
        else if (q === 'lab' && v.openLab) v.openLab();
        else if (q === 'party' && v.openParty) v.openParty();
        else if (q === 'radar' && v.openRadar) v.openRadar();
        else if (q === 'wrapped' && v.openWrapped) v.openWrapped();
      };
    });
    gid('ai-nowplay').addEventListener('click', function (e) {
      if (e.target.closest('button')) return;
      closeWs();
      if (window.FullPlayer && FullPlayer.open) FullPlayer.open();
    });
    gid('ai-np-toggle').onclick = function (e) { e.stopPropagation(); if (window.Player) Player.toggle(); setTimeout(updateNowPlay, 300); };
    gid('ai-np-next').onclick = function (e) { e.stopPropagation(); if (window.Player) Player.next(); setTimeout(updateNowPlay, 800); };
    var mic = gid('ai-mic');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR && mic.style.display !== 'none') {
      mic.onclick = function () {
        if (recog) { try { recog.stop(); } catch (e) {} return; }
        recog = new SR();
        recog.lang = navigator.language || 'id-ID';
        recog.interimResults = true;
        recog.onstart = function () { setState('listening'); mic.classList.add('on'); };
        recog.onend = function () { recog = null; mic.classList.remove('on'); if (!busy) setState('idle'); };
        recog.onerror = function () { recog = null; mic.classList.remove('on'); setState('error'); toast('Suara tidak dapat dikesan'); setTimeout(function () { setState('idle'); }, 1600); };
        recog.onresult = function (ev) {
          var txt = '';
          for (var i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
          inp.value = txt;
          inp.style.height = Math.min(inp.scrollHeight, 120) + 'px';
        };
        try { recog.start(); } catch (e) { recog = null; }
      };
    }
    if (window.visualViewport) {
      var applyVv = function () {
        var panel = gid('ai-panel'); if (!panel) return;
        var vv = window.visualViewport;
        if (vv.offsetTop > 10 || vv.height < window.innerHeight * 0.75) panel.style.height = vv.height + 'px';
        else panel.style.height = '';
      };
      window.visualViewport.addEventListener('resize', applyVv);
      window.visualViewport.addEventListener('scroll', applyVv);
    }
  }
  function renderChatList() {
    var box = gid('ai-chatlist'); if (!box) return;
    var list = chats().slice().sort(function (a, b) { return b.updated - a.updated; });
    var actId = null; try { actId = localStorage.getItem('malz_ai_active_v6'); } catch (e) {}
    box.innerHTML = list.length ? '' : '<p style="font-size:12px;color:rgba(255,255,255,.5)">Tiada perbualan lagi.</p>';
    list.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'ai-chatrow' + (c.id === actId ? ' on' : '');
      var t = document.createElement('div'); t.className = 't';
      t.innerHTML = '<b>' + esc(c.title || 'Perbualan') + '</b><span>' + new Date(c.updated || Date.now()).toLocaleString() + '</span>';
      var rn = document.createElement('button'); rn.type = 'button'; rn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>'; rn.title = 'Namakan semula';
      rn.onclick = function (e) {
        e.stopPropagation();
        var n = prompt('Nama perbualan:', c.title || '');
        if (!n) return;
        c.title = n.slice(0, 60);
        setChats(chats().map(function (x) { return x.id === c.id ? c : x; }));
        renderChatList();
      };
      var del = document.createElement('button'); del.type = 'button'; del.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'; del.title = 'Padam';
      del.onclick = function (e) {
        e.stopPropagation();
        if (!confirm('Padam perbualan ini?')) return;
        setChats(chats().filter(function (x) { return x.id !== c.id; }));
        if (actId === c.id) newChat(); else renderChatList();
      };
      row.appendChild(t); row.appendChild(rn); row.appendChild(del);
      row.onclick = function () {
        try { localStorage.setItem('malz_ai_active_v6', c.id); } catch (err) {}
        msgs = (c.msgs || []).slice();
        gid('ai-drawer').classList.remove('open');
        renderAll(); renderChatList();
      };
      box.appendChild(row);
    });
  }
  function openWs() {
    buildWs();
    var ws = gid('ai-ws');
    ws.classList.add('open');
    var cur = activeChat();
    msgs = (cur.msgs || []).slice();
    renderAll(); renderChatList(); updateNowPlay();
    setState('idle');
    /* SVG orb states are driven by setState() via data-state — no canvas loop. */
    if (npTimer) clearInterval(npTimer);
    npTimer = setInterval(updateNowPlay, 1200);
    document.documentElement.style.overflow = 'hidden';
    var inp = gid('ai-input'); if (inp && window.innerWidth >= 768) inp.focus();
  }
  function closeWs() {
    var ws = gid('ai-ws'); if (ws) ws.classList.remove('open');
    if (orbRAF) cancelAnimationFrame(orbRAF); orbRAF = null;
    if (npTimer) { clearInterval(npTimer); npTimer = null; }
    if (recog) { try { recog.stop(); } catch (e) {} recog = null; }
    document.documentElement.style.overflow = '';
  }
  function boot() {
    if (window.MALZ_V6) window.MALZ_V6.openAI = openWs;
    var btn = gid('v6-ai-btn');
    if (btn) btn.onclick = openWs;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && gid('ai-ws') && gid('ai-ws').classList.contains('open')) closeWs();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.MALZ_AI_WS = { open: openWs, close: closeWs };
})();
