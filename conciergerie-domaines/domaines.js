/* O'dodo Conciergerie - effets dynamiques */
(function () {
  'use strict';

  /* ── Slider horizontal scroll-driven ────────────────────────── */
  var vues = document.querySelector('.d-vues');
  if (vues) {
    var section = vues.closest('section');
    var currentX = 0;
    var targetX  = 0;
    var raf      = null;

    function maxShift() {
      return Math.max(0, vues.scrollWidth - window.innerWidth + 32);
    }

    function setupHeight() {
      if (!section) return;
      var extra = maxShift();
      /* Tunnel de scroll : extra pixels de padding pour "derouler" le strip */
      section.style.paddingBottom = (96 + Math.round(extra * 0.65)) + 'px';
    }

    function getProgress() {
      if (!section) return 0;
      var rect  = section.getBoundingClientRect();
      var range = rect.height - window.innerHeight;
      if (range <= 0) return 0;
      return Math.max(0, Math.min(1, -rect.top / range));
    }

    function step() {
      raf = null;
      currentX += (targetX - currentX) * 0.12;
      vues.style.transform = 'translateX(' + (-currentX) + 'px)';
      if (Math.abs(targetX - currentX) > 0.3) {
        raf = requestAnimationFrame(step);
      }
    }

    function onScroll() {
      targetX = getProgress() * maxShift();
      if (!raf) raf = requestAnimationFrame(step);
    }

    setupHeight();
    window.addEventListener('resize', function () {
      setupHeight();
      onScroll();
    }, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Carte SVG : survol communes ────────────────────────────── */
  var dmap = document.querySelector('.d-map');
  if (dmap) {
    var zone = dmap.querySelector('.zone');
    if (zone) {
      zone.style.transition = 'opacity .3s';
      dmap.addEventListener('mouseenter', function () {
        zone.style.opacity = '1';
      });
      dmap.addEventListener('mouseleave', function () {
        zone.style.opacity = '';
      });
    }
  }

  /* ── Transitions de section : fade + slide depuis le bas ──── */
  if (window.IntersectionObserver) {
    var style = document.createElement('style');
    style.textContent = [
      '.dom-section-hidden { opacity: 0; transform: translateY(32px); transition: opacity .7s ease, transform .7s ease; }',
      '.dom-section-in     { opacity: 1; transform: none; }'
    ].join('');
    document.head.appendChild(style);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.remove('dom-section-hidden');
          e.target.classList.add('dom-section-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.07, rootMargin: '0px 0px -48px 0px' });

    document.querySelectorAll('.dom section').forEach(function (el, i) {
      /* Premiere section visible sans animation (hero) */
      if (i === 0) return;
      el.classList.add('dom-section-hidden');
      io.observe(el);
    });
  }

})();
