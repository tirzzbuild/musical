/* MALZ MUSIFY — Web Push: popup kebenaran, subscription, foreground toast.
   Isi mesej & kebenaran diputuskan pelayan/DB; fail ini hanya suis peranti. */
(function () {
  'use strict';
  if (!window.MalzAuth) return;
  function $(s, r) { return (r || document).querySelector(s); }
  function supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isStandalone() {
    try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; }
  }
  function prefs() {
    try { return JSON.parse(localStorage.getItem('malz_notif_prefs') || '{}') || {}; } catch (e) { return {}; }
  }
  var toastEl = null, toastTimer = null, lastBeep = 0;
  function toast(msg) {
    if (toastEl) toastEl.remove();
    toastEl = document.createElement('div');
    toastEl.className = 'malz-push-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.textContent = msg;
    document.body.appendChild(toastEl);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toastEl) { toastEl.remove(); toastEl = null; } }, 4200);
  }
  function beep() {
    var now = Date.now();
    if (now - lastBeep < 3000) return;
    lastBeep = now;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = beep._ctx || (beep._ctx = new AC());
      if (ctx.state === 'suspended') ctx.resume();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(740, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(560, ctx.currentTime + 0.12);
      g.gain.setValueAtTime(0.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.17);
    } catch (e) {}
  }
  function urlB64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function dismissFor(days) {
    try { localStorage.setItem('malz_push_dismissed_until', String(Date.now() + days * 86400000)); } catch (e) {}
  }
  function dismissed() {
    try { return Number(localStorage.getItem('malz_push_dismissed_until') || 0) > Date.now(); } catch (e) { return false; }
  }
  function removePopup() { var p = $('#malz-push-pop'); if (p) p.remove(); }
  function enable() {
    if (!supported()) { toast('Pelayar ini tidak menyokong Web Push.'); return Promise.resolve(false); }
    if (!window.isSecureContext) { toast('Notifikasi memerlukan sambungan HTTPS.'); return Promise.resolve(false); }
    if (isIOS() && !isStandalone()) {
      toast('Pada iPhone, pasang MALZ MUSIFY dahulu melalui Tambah ke Skrin Utama, kemudian aktifkan notifikasi.');
      return Promise.resolve(false);
    }
    if (!window.MALZ_VAPID_PUBLIC) { toast('Kunci push belum dikonfigurasi pada pelayan.'); return Promise.resolve(false); }
    var permP = Notification.permission === 'granted' ? Promise.resolve('granted') : Notification.requestPermission();
    return permP.then(function (perm) {
      if (perm !== 'granted') {
        toast('Kebenaran ditolak. Untuk membenarkan: tetapan pelayar → Kebenaran → Notifikasi → MALZ MUSIFY.');
        try { localStorage.setItem('malz_push_denied', '1'); } catch (e) {}
        return false;
      }
      return navigator.serviceWorker.register('/music/sw-v3.js', { scope: '/music/' }).then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) {
          return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(window.MALZ_VAPID_PUBLIC) });
        });
      }).then(function (sub) {
        if (!sub) throw new Error('Subscription gagal dicipta.');
        var token = (window.MalzAuth.session || {}).access_token || '';
        if (!token) throw new Error('Sesi tamat — log masuk semula.');
        function saveSub(attempt) {
          return fetch('/music/studio-api.php?action=push-subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({ subscription: sub.toJSON(), ua: navigator.userAgent })
          }).then(function (r) {
            return r.json().catch(function () { return { ok: false, error: 'Respons server tidak sah (HTTP ' + r.status + ')', _status: r.status }; })
              .then(function (j) { j._status = r.status; return j; });
          }).catch(function () { return { ok: false, error: 'Rangkaian gagal.', _status: 0 }; })
            .then(function (j) {
              if (j && !j.ok && attempt === 0 && (j._status >= 500 || j._status === 0)) {
                return new Promise(function (res) { setTimeout(function () { res(saveSub(1)); }, 900); });
              }
              return j;
            });
        }
        return saveSub(0).then(function (j) {
          if (!j.ok) throw new Error(j.error || 'Gagal simpan subscription.');
          removePopup();
          toast('Notifikasi berhasil diaktifkan');
          return true;
        });
      }).catch(function (e) {
        toast('Gagal mengaktifkan notifikasi: ' + (e.message || e));
        return false;
      });
    });
  }
  function unregister() {
    if (!supported() || !('serviceWorker' in navigator)) return Promise.resolve(false);
    return navigator.serviceWorker.getRegistration('/music/').then(function (reg) {
      if (!reg) return false;
      return reg.pushManager.getSubscription();
    }).then(function (sub) {
      if (!sub) return false;
      var token = (window.MalzAuth.session || {}).access_token || '';
      var p = token ? fetch('/music/studio-api.php?action=push-unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ endpoint: sub.endpoint })
      }).catch(function () {}) : Promise.resolve();
      return p.then(function () { return sub.unsubscribe(); }).then(function () { return true; });
    }).catch(function () { return false; });
  }
  function maybeShowPopup() {
    if (!supported() || !window.isSecureContext) return;
    if (location.pathname.indexOf('/admin/') !== -1) return;
    if (!(window.MalzAuth && window.MalzAuth.session)) return;
    if (Notification.permission !== 'default' || dismissed()) return;
    if ($('#malz-push-pop')) return;
    var pop = document.createElement('div');
    pop.className = 'malz-push-pop';
    pop.id = 'malz-push-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Aktifkan Notifikasi');
    pop.innerHTML = '<h3>Aktifkan Notifikasi</h3>'
      + '<p>Dapatkan pemberitahuan langsung saat ada pesan baru, lagu yang dibagikan, dan aktivitas komunitas MALZ MUSIFY.</p>'
      + '<div class="row"><button type="button" class="malz-btn" id="mp-allow">Izinkan Notifikasi</button>'
      + '<button type="button" class="malz-btn ghost" id="mp-later">Nanti Saja</button></div>';
    document.body.appendChild(pop);
    $('#mp-allow').addEventListener('click', function () { enable(); });
    $('#mp-later').addEventListener('click', function () { dismissFor(14); removePopup(); });
    setTimeout(function () { if ($('#malz-push-pop') === pop) { dismissFor(14); removePopup(); } }, 25000);
  }
  window.MalzPush = { enable: enable, unregister: unregister, showPopup: maybeShowPopup, toast: toast };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type !== 'malz-chat-msg') return;
      var p = prefs();
      if (p.enabled === false) return;
      if (p.dnd) return;
      try { if (p.mute_until && new Date(p.mute_until).getTime() > Date.now()) return; } catch (err) {}
      if (d.source === 'global' && p.global_chat === false) return;
      if (d.source === 'private' && p.private_messages === false) return;
      if (d.kind === 'music' && p.song_sharing === false) return;
      if (d.mentions && p.mentions === false) return;
      var txt = d.title || 'MALZ MUSIFY';
      if (p.preview !== false && d.body) txt += ' — ' + d.body;
      toast(txt.slice(0, 180));
      if (p.sound !== false) beep();
      if (p.vibration && navigator.vibrate) { try { navigator.vibrate(120); } catch (err) {} }
      try { document.dispatchEvent(new CustomEvent('malzpushmsg', { detail: d })); } catch (err) {}
    });
  }
  var popupTimer = null;
  function armPopup() {
    clearTimeout(popupTimer);
    popupTimer = setTimeout(maybeShowPopup, 1500);
  }
  if (window.MalzAuth && window.MalzAuth.ready) {
    window.MalzAuth.ready.then(function () { armPopup(); }).catch(function () {});
  }
  document.addEventListener('malzauthready', function () {
    if (window.MalzAuth && window.MalzAuth.session) armPopup();
  });
})();
