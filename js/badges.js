/* MALZ MUSIFY V1 — Premium Badge System (helper bersama).
   Sumber data: RPC get_profile_badges (server). Tiada status dari
   localStorage/client. Klik badge membuka popup butiran. */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function client() {
    if (window.MalzAuth && window.MalzAuth.client) return window.MalzAuth.client;
    if (window.supabase && window.MALZ_SB_URL) return window.supabase.createClient(window.MALZ_SB_URL, window.MALZ_SB_ANON);
    return null;
  }
  var cache = {};
  var INLINE_PRIORITY = ['admin-shield', 'official-gold', 'verified-blue', 'top-one', 'top-two', 'top-three'];

  function fetchFor(userId) {
    if (!userId) return Promise.resolve([]);
    if (cache[userId]) return cache[userId];
    var c = client();
    if (!c) return Promise.resolve([]);
    cache[userId] = c.rpc('get_profile_badges', { p_user: userId }).then(function (r) {
      return r.error ? [] : (r.data || []);
    }).catch(function () { return []; });
    return cache[userId];
  }
  function badgeImg(b, size, extraCls) {
    var px = size || 20;
    var src = b.svg_path || b.png_path || '';
    return '<img class="malz-badge ' + (extraCls || '') + '" src="' + esc(src) + '" alt="' + esc(b.name) + '" title="' + esc(b.name) + '" width="' + px + '" height="' + px + '" loading="lazy" decoding="async" data-badge-id="' + esc(b.badge_id) + '" data-badge-name="' + esc(b.name) + '" data-badge-desc="' + esc(b.description || '') + '" data-badge-date="' + esc(b.granted_at || '') + '">';
  }
  function wrapBadge(b, size, extraCls) {
    var shine = size >= 30 ? ' malz-badge-shine' : '';
    return '<span class="malz-badge-wrap' + shine + '" data-badge-wrap tabindex="0" role="button" aria-label="' + esc(b.name) + '">' + badgeImg(b, size, extraCls) + '</span>';
  }
  function pickInline(badges, max) {
    var picked = [];
    INLINE_PRIORITY.forEach(function (id) {
      var b = badges.filter(function (x) { return x.badge_id === id; })[0];
      if (b && picked.length < (max || 3)) picked.push(b);
    });
    return picked;
  }
  function renderInlineInto(el, badges) {
    el.innerHTML = pickInline(badges, 3).map(function (b) { return wrapBadge(b, 19); }).join(' ');
  }
  function fillInline(root) {
    var scope = root || document;
    var slots = scope.querySelectorAll('[data-badges-inline]');
    Array.prototype.forEach.call(slots, function (el) {
      var uid = el.getAttribute('data-badges-inline');
      if (!uid || el.dataset.done) return;
      el.dataset.done = '1';
      fetchFor(uid).then(function (badges) { renderInlineInto(el, badges); });
    });
  }
  function renderCollection(el, badges, size) {
    size = size || 56;
    el.innerHTML = badges.length
      ? badges.map(function (b) {
          return '<div class="malz-badge-cell">' + wrapBadge(b, size)
            + '<div class="malz-badge-name">' + esc(b.name) + '</div></div>';
        }).join('')
      : '<p class="malz-meta">Tiada badge.</p>';
  }
  function ensurePopup() {
    var pop = document.getElementById('malz-badge-popup');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'malz-badge-popup';
    pop.className = 'malz-badge-popup-backdrop';
    pop.hidden = true;
    pop.innerHTML = '<div class="malz-auth-card malz-badge-popup-card" role="dialog" aria-modal="true">'
      + '<button type="button" class="malz-auth-x" data-badge-close aria-label="Tutup"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
      + '<div class="malz-badge-popup-img"></div>'
      + '<h3 class="malz-badge-popup-name"></h3>'
      + '<p class="malz-auth-note malz-badge-popup-desc"></p>'
      + '<p class="malz-meta malz-badge-popup-date"></p></div>';
    document.body.appendChild(pop);
    pop.addEventListener('click', function (e) {
      if (e.target === pop || e.target.closest('[data-badge-close]')) pop.hidden = true;
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') pop.hidden = true; });
    return pop;
  }
  function openPopupFrom(img) {
    var pop = ensurePopup();
    var b = {
      badge_id: img.dataset.badgeId, name: img.dataset.badgeName,
      description: img.dataset.badgeDesc, granted_at: img.dataset.badgeDate,
      svg_path: img.getAttribute('src'), png_path: img.getAttribute('src')
    };
    pop.querySelector('.malz-badge-popup-img').innerHTML = wrapBadge(b, 112, 'malz-badge--popup');
    pop.querySelector('.malz-badge-popup-name').textContent = b.name || '';
    pop.querySelector('.malz-badge-popup-desc').textContent = b.description || '';
    pop.querySelector('.malz-badge-popup-date').textContent = b.granted_at
      ? ('Diperoleh ' + new Date(b.granted_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })) : '';
    pop.hidden = false;
  }
  document.addEventListener('click', function (e) {
    var w = e.target.closest ? e.target.closest('[data-badge-wrap]') : null;
    if (!w) return;
    var img = w.querySelector('img.malz-badge');
    if (img) openPopupFrom(img);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var w = e.target.closest ? e.target.closest('[data-badge-wrap]') : null;
    if (!w) return;
    var img = w.querySelector('img.malz-badge');
    if (img) openPopupFrom(img);
  });

  window.MalzBadges = {
    fetchFor: fetchFor,
    badgeImg: badgeImg,
    wrapBadge: wrapBadge,
    pickInline: pickInline,
    renderInlineInto: renderInlineInto,
    fillInline: fillInline,
    renderCollection: renderCollection,
    clearCache: function () { cache = {}; }
  };
})();
