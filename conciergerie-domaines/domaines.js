/* O'dodo Conciergerie — interactions v2
   Drag slider + map + section reveals */
(function () {
  'use strict';

  /* ── Carrousel .d-vues : glisser (souris), balayer (doigt), flèches, clavier ── */
  var slider = document.querySelector('.d-vues');
  if (slider) {
    /* Enveloppe + flèches, ajoutées ici pour que la page marche aussi sans JS */
    var wrap = document.createElement('div');
    wrap.className = 'd-vues-wrap';
    slider.parentNode.insertBefore(wrap, slider);
    wrap.appendChild(slider);
    slider.setAttribute('tabindex', '0');
    slider.setAttribute('role', 'region');
    slider.setAttribute('aria-label', 'Lieux à visiter autour de La Flèche et Durtal');

    function pas() {
      var f = slider.querySelector('figure');
      return f ? f.getBoundingClientRect().width + 3 : 400;
    }
    function fleche(sens, libelle) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'd-vues-fl d-vues-fl-' + (sens < 0 ? 'g' : 'd');
      b.setAttribute('aria-label', libelle);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' +
        (sens < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
      b.addEventListener('click', function () {
        slider.scrollBy({ left: sens * pas(), behavior: 'smooth' });
      });
      wrap.appendChild(b);
      return b;
    }
    var bG = fleche(-1, 'Lieux précédents');
    var bD = fleche(1, 'Lieux suivants');
    function maj() {
      var max = slider.scrollWidth - slider.clientWidth - 2;
      bG.hidden = slider.scrollLeft <= 2;
      bD.hidden = slider.scrollLeft >= max;
      wrap.classList.toggle('au-bout', slider.scrollLeft >= max);
    }
    slider.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('resize', maj);
    maj();
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { slider.scrollBy({ left: pas(), behavior: 'smooth' }); e.preventDefault(); }
      if (e.key === 'ArrowLeft')  { slider.scrollBy({ left: -pas(), behavior: 'smooth' }); e.preventDefault(); }
    });

    /* Glisser à la souris (le doigt utilise le défilement natif du navigateur) */
    var isDown = false, moved = false, startX = 0, scrollLeft = 0, lastX = 0, velocity = 0, animReq = null;
    slider.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      isDown = true; moved = false;
      startX = e.clientX; scrollLeft = slider.scrollLeft; lastX = e.clientX; velocity = 0;
      if (animReq) { cancelAnimationFrame(animReq); animReq = null; }
    });
    window.addEventListener('pointermove', function (e) {
      if (!isDown) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; slider.classList.add('dragging'); }
      if (!moved) return;
      velocity = e.clientX - lastX; lastX = e.clientX;
      slider.scrollLeft = scrollLeft - dx;
    });
    function fin() {
      if (!isDown) return;
      isDown = false;
      slider.classList.remove('dragging');
      if (moved) inertie();
    }
    window.addEventListener('pointerup', fin);
    window.addEventListener('pointercancel', fin);
    function inertie() {
      if (Math.abs(velocity) < 0.5) return;
      slider.scrollLeft -= velocity;
      velocity *= 0.9;
      animReq = requestAnimationFrame(inertie);
    }
    /* pas de clic sur un lien/une image après un glissement */
    slider.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    slider.addEventListener('dragstart', function (e) { e.preventDefault(); });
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
