/* O'dodo Conciergerie — interactions v2
   Drag slider + map + section reveals */
(function () {
  'use strict';

  /* ── Drag-to-scroll sur .d-vues ──────────────────────────── */
  var slider = document.querySelector('.d-vues');
  if (slider) {
    var isDown = false, startX = 0, scrollLeft = 0;
    var lastX = 0, velocity = 0, animReq = null;

    slider.addEventListener('mousedown', function (e) {
      isDown = true;
      slider.classList.add('dragging');
      startX     = e.pageX - slider.offsetLeft;
      scrollLeft = slider.scrollLeft;
      lastX      = e.pageX;
      velocity   = 0;
      if (animReq) { cancelAnimationFrame(animReq); animReq = null; }
      e.preventDefault(); /* stoppe le drag natif du navigateur sur les images */
    });

    document.addEventListener('mouseup', function () {
      if (!isDown) return;
      isDown = false;
      slider.classList.remove('dragging');
      applyInertia();
    });

    document.addEventListener('mousemove', function (e) {
      if (!isDown) return;
      var x    = e.pageX - slider.offsetLeft;
      var walk = (x - startX) * 1.5; /* multiplicateur 1.5× pour une réponse vive */
      velocity = e.pageX - lastX;
      lastX    = e.pageX;
      slider.scrollLeft = scrollLeft - walk;
    });

    function applyInertia() {
      if (Math.abs(velocity) < 0.5) return;
      slider.scrollLeft -= velocity * 1.5;
      velocity          *= 0.88; /* décélération douce */
      animReq = requestAnimationFrame(applyInertia);
    }

    /* Empêche un clic accidentel après un drag */
    slider.addEventListener('click', function (e) {
      if (Math.abs(slider.scrollLeft - scrollLeft) > 4) e.preventDefault();
    }, true);

    /* Touch : overflow natif gère déjà le swipe, on bloque juste le scroll vertical */
    slider.addEventListener('touchstart', function (e) {
      scrollLeft = slider.scrollLeft;
      startX     = e.touches[0].pageX;
    }, { passive: true });

    slider.addEventListener('touchmove', function (e) {
      var dx = e.touches[0].pageX - startX;
      if (Math.abs(dx) > 10) e.preventDefault();
    }, { passive: false });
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
