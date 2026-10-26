/* WorldBankFx — shared behaviour (theme, menus, modals, helpers).
   Loaded with `defer` on every page. No dependencies. */
(function () {
  'use strict';

  var d = document, root = d.documentElement, KEY = 'cc-theme';
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  /* ---------- Theme ---------- */
  function currentTheme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function applyTheme(t, persist) {
    root.setAttribute('data-theme', t);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0a1220' : '#fbf9f4');
    $$('.theme-toggle').forEach(function (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
    if (persist) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    try { window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } })); } catch (e) {}
  }
  window.toggleTheme = function () { applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); };
  window.getTheme = currentTheme;
  (function followSystem() {
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved || !window.matchMedia) return;
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var h = function (e) { applyTheme(e.matches ? 'dark' : 'light', false); };
    if (mq.addEventListener) mq.addEventListener('change', h); else if (mq.addListener) mq.addListener(h);
  })();

  /* ---------- Mobile menu ---------- */
  function menuEls() { return { nav: $('#mobileNav'), back: $('.mobile-nav-backdrop'), btn: $('.mobile-menu-btn') }; }
  window.toggleMobileMenu = function (force) {
    var m = menuEls(); if (!m.nav) return;
    var open = typeof force === 'boolean' ? force : !m.nav.classList.contains('active');
    m.nav.classList.toggle('active', open);
    if (m.back) m.back.classList.toggle('active', open);
    if (m.btn) m.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    m.nav.setAttribute('aria-hidden', open ? 'false' : 'true');
    d.body.classList.toggle('sx-lock', open);
    if (open) { var c = $('.mobile-nav-close', m.nav); if (c) c.focus(); }
    else if (m.btn && d.activeElement && m.nav.contains(d.activeElement)) { m.btn.focus(); }
  };
  window.toggleMobileDropdown = function (el) {
    var content = el.nextElementSibling; if (!content) return;
    var willOpen = !content.classList.contains('active');
    $$('.mobile-dropdown-content').forEach(function (c) { c.classList.remove('active'); });
    $$('.mobile-dropdown-toggle').forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
    if (willOpen) { content.classList.add('active'); el.setAttribute('aria-expanded', 'true'); }
  };

  /* ---------- Brokers modal ---------- */
  var lastFocus = null;
  window.openBrokers = function () {
    var m = $('#brokersModal'); if (!m) return;
    lastFocus = d.activeElement; m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    d.body.classList.add('sx-lock');
    var f = $('.brokers-close', m); if (f) f.focus();
  };
  window.closeBrokers = function () {
    var m = $('#brokersModal'); if (!m) return;
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
    d.body.classList.remove('sx-lock');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  };

  /* ---------- Back to top ---------- */
  window.scrollToTop = function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- Toast + clipboard + share helpers (window.sx) ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('.sx-toast');
    if (!t) { t = d.createElement('div'); t.className = 'sx-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); d.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function copy(text, okMsg) {
    var done = function () { toast(okMsg || 'Copied to clipboard'); };
    if (navigator.clipboard && window.isSecureContext) { return navigator.clipboard.writeText(text).then(done, function () { fallback(); }); }
    function fallback() {
      var ta = d.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      d.body.appendChild(ta); ta.select();
      try { d.execCommand('copy'); done(); } catch (e) { toast('Press Ctrl+C to copy'); }
      d.body.removeChild(ta);
    }
    fallback();
  }
  function share(data) {
    data = data || {}; data.url = data.url || location.href; data.title = data.title || d.title;
    if (navigator.share) { return navigator.share(data).catch(function () {}); }
    return copy((data.text ? data.text + ' ' : '') + data.url, 'Link copied — paste it anywhere');
  }
  window.sx = { toast: toast, copy: copy, share: share, theme: currentTheme };

  /* ---------- Wire-up on ready ---------- */
  function ready() {
    applyTheme(currentTheme(), false);

    var nav = $('nav');
    var btt = $('.back-to-top');
    if (!btt) {
      btt = d.createElement('button'); btt.type = 'button'; btt.className = 'back-to-top';
      btt.setAttribute('aria-label', 'Back to top'); btt.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
      d.body.appendChild(btt);
    }
    btt.addEventListener('click', window.scrollToTop);
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.pageYOffset || root.scrollTop;
        if (nav) nav.classList.toggle('scrolled', y > 8);
        btt.classList.toggle('show', y > 700);
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // close the drawer when any link inside it is used
    var mn = $('#mobileNav');
    if (mn) mn.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) window.toggleMobileMenu(false); });
    var back = $('.mobile-nav-backdrop');
    if (back) back.addEventListener('click', function () { window.toggleMobileMenu(false); });
    var bm = $('#brokersModal');
    if (bm) bm.addEventListener('click', function (e) { if (e.target === bm) window.closeBrokers(); });

    // Escape closes whatever is open
    d.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (mn && mn.classList.contains('active')) window.toggleMobileMenu(false);
      if (bm && bm.classList.contains('open')) window.closeBrokers();
      var pm = $('#paymentModal');
      if (pm && getComputedStyle(pm).display !== 'none' && typeof window.closePayment === 'function') window.closePayment();
    });

    // scroll reveal
    var items = $$('.sx-reveal');
    if (items.length) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        items.forEach(function (el) { io.observe(el); });
      } else { items.forEach(function (el) { el.classList.add('in'); }); }
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', ready); else ready();
})();
