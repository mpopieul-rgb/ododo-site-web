/* O'dodo Conciergerie — interactions v2
   Drag slider + map + section reveals */
(function () {
  'use strict';

  /* ── Drag-to-scroll sur .d-vues ──────────────────────────── */
  var vues = document.querySelector('.d-vues');
  if (vues) {
    var startX = 0, startScroll = 0, isDragging = false;

    vues.addEventListener('mousedown', function (e) {
      isDragging = true;
      startX = e.pageX;
      startScroll = vues.scrollLeft;
      vues.classList.add('dragging');
    });

    document.addEventListener('mousemove', function (e) {
      if (!isDragging) return;
      var dx = e.pageX - startX;
      vues.scrollLeft = startScroll - dx;
    });

    document.addEventListener('mouseup', function () {
      if (!isDragging) return;
      isDragging = false;
      vues.classList.remove('dragging');
    });

    /* Inertie legere au depart */
    vues.addEventListener('click', function (e) {
      if (Math.abs(vues.scrollLeft - startScroll) > 4) e.preventDefault();
    }, true);
  }

  /* ── Carte SVG : survol zone ────────────────────────────── */
  var zone = document.querySelector('.d-map .zone');
  if (zone) {
    zone.style.transition = 'opacity .3s';
    zone.closest('svg').addEventListener('mouseenter', function () {
      zone.style.opacity = '1';
    });
    zone.closest('svg').addEventListener('mouseleave', function () {
      zone.style.opacity = '';
    });
  }

  /* ── Transitions section : fade + glissement vers le haut ── */
  if (window.IntersectionObserver) {
    var css = document.createElement('style');
    css.textContent =
      '.dom-s-hidden{opacity:0;transform:translateY(28px);transition:opacity .65s ease,transform .65s ease}' +
      '.dom-s-in{opacity:1!important;transform:none!important}';
    document.head.appendChild(css);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('dom-s-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.07, rootMargin: '0px 0px -48px 0px' });

    document.querySelectorAll('.dom section').forEach(function (el, i) {
      if (i === 0) return;
      el.classList.add('dom-s-hidden');
      io.observe(el);
    });
  }

})();
