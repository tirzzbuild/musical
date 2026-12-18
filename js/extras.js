(function () {
  'use strict';

  var CONSENT_KEY = 'mm_consent_v1';

  // Storage Liked lama dibersihkan sekali (fitur dihapus sepenuhnya).
  try { localStorage.removeItem('malz_liked_v1'); localStorage.removeItem('malz_liked_v1_backup'); } catch (e) {}

  function readConsent() {
    var c = null;
    try { c = localStorage.getItem(CONSENT_KEY); } catch (e) {}
    if (!c) {
      var m = /(^|;\s*)mm_consent_v1=([^;]*)/.exec(document.cookie || '');
      if (m) c = m[2];
    }
    return c === 'granted' || c === 'denied' ? c : null;
  }

  function saveConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) {}
    document.cookie = CONSENT_KEY + '=' + value + '; Max-Age=31536000; Path=/; SameSite=Lax';
  }

  function showConsent() {
    if (document.getElementById('cookieConsent')) return;
    var old = document.getElementById('cookieConsent');
    if (old) old.remove();

    var box = document.createElement('div');
    box.id = 'cookieConsent';
    box.className = 'cookie-consent';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Kebenihan kuki');

    var text = document.createElement('div');
    text.className = 'cookie-consent-text';
    text.innerHTML =
      '<b>Adakah anda ingin kuki?</b>' +
      '<span>Kami guna kuki untuk tetapan pemain dan pengalaman gunaan anda yang lebih baik.</span>';

    var actions = document.createElement('div');
    actions.className = 'cookie-consent-actions';

    var accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'cookie-btn cookie-btn-yes';
    accept.textContent = 'Ya';
    accept.onclick = function () {
      saveConsent('granted');
      box.classList.remove('show');
      setTimeout(function () { box.remove(); }, 260);
      if (window.App && App.toast) App.toast('Kuki dibenarkan');
    };

    var reject = document.createElement('button');
    reject.type = 'button';
    reject.className = 'cookie-btn cookie-btn-no';
    reject.textContent = 'Tidak / Tolak Semua';
    reject.onclick = function () {
      saveConsent('denied');
      box.classList.remove('show');
      setTimeout(function () { box.remove(); }, 260);
      if (window.App && App.toast) App.toast('Kuki ditolak');
    };

    actions.appendChild(accept);
    actions.appendChild(reject);
    box.appendChild(text);
    box.appendChild(actions);
    document.body.appendChild(box);
    requestAnimationFrame(function () { box.classList.add('show'); });
  }

  function boot() {
    if (!readConsent()) {
      setTimeout(showConsent, 1200);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
