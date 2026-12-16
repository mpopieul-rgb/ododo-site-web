/* O'dodo — Motion : scroll reveal, stagger, compteurs, clip-path reveal.
   Zero dependance. Respecte prefers-reduced-motion. */
(function () {
  'use strict';
  if (!window.IntersectionObserver) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Slow Ken Burns sur le hero ── */
  var vedette = document.querySelector('.vedette');
  if (vedette) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) vedette.classList.add('od-in');
      });
    }, { threshold: 0.1 });
    vio.observe(vedette);
  }

  if (reduced) {
    /* Accessibilite : tout visible immediatement */
    document.querySelectorAll('.od-watch').forEach(function (el) {
      el.classList.add('od-in');
    });
    return;
  }

  /* ── Clip-path reveal sur les images (signature luxe) ── */
  var clipIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.style.clipPath = 'inset(0 0% 0 0)';
      clipIO.unobserve(e.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

  document.querySelectorAll('.ville img, .dodo img').forEach(function (img) {
    img.style.clipPath = 'inset(0 100% 0 0)';
    img.style.transition = 'clip-path .95s cubic-bezier(.16,1,.3,1), transform .55s cubic-bezier(.16,1,.3,1)';
    clipIO.observe(img);
  });

  /* ── Scroll reveal generique ── */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('od-in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.07, rootMargin: '0px 0px -48px 0px' });

  /* Elements seuls */
  ['section h2', 'section h3.avant', '.encart', '.boite-resa', '.appel', '.bilan', '.hote']
    .forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (!el.classList.contains('od-watch')) {
          el.classList.add('od-watch');
          io.observe(el);
        }
      });
    });

  /* Groupes avec stagger : delai progressif sur chaque enfant direct */
  ['.grille3', '.cartes', '.gestes', '.chiffres', '.points', '.confiance', '.sources']
    .forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (parent) {
        Array.prototype.forEach.call(parent.children, function (child, i) {
          if (child.classList.contains('od-watch')) return;
          child.classList.add('od-watch');
          child.style.transitionDelay = (Math.min(i, 4) * 0.08) + 's';
          io.observe(child);
        });
      });
    });

  /* Puces : stagger rapide */
  document.querySelectorAll('.puces').forEach(function (ul) {
    Array.prototype.forEach.call(ul.children, function (li, i) {
      li.classList.add('od-watch');
      li.style.transitionDelay = (i * 0.04) + 's';
      io.observe(li);
    });
  });

  /* ── Compteur anime ── */
  function animCount(el, to, dec, suf) {
    var start = performance.now();
    var dur = 1200;
    function frame(now) {
      var p = Math.min((now - start) / dur, 1);
      var ease = 1 - Math.pow(1 - p, 3);
      el.textContent = (to * ease).toFixed(dec).replace('.', ',') + suf;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function parseCount(text) {
    var clean = text.replace(/ /g, ' ').trim();
    var m = clean.match(/^([\d]+(?:[,\.][\d]+)?)/);
    if (!m) return null;
    var num = parseFloat(m[1].replace(',', '.'));
    var dec = m[1].indexOf(',') > -1 || m[1].indexOf('.') > -1 ? 1 : 0;
    var suf = clean.slice(m[0].length);
    return { num: num, dec: dec, suf: suf };
  }

  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var stored = el.getAttribute('data-od-val');
      if (!stored) return;
      var parts = stored.split('|');
      animCount(el, parseFloat(parts[0]), parseInt(parts[1], 10), parts[2]);
      cio.unobserve(el);
    });
  }, { threshold: 0.5 });

  /* [data-compteur] */
  document.querySelectorAll('[data-compteur]').forEach(function (el) {
    var raw = el.getAttribute('data-compteur');
    var p = parseCount(raw);
    if (!p) return;
    el.setAttribute('data-od-val', p.num + '|' + p.dec + '|' + p.suf);
    el.textContent = '0' + (p.dec ? ',0' : '') + p.suf;
    cio.observe(el);
  });

  /* Stats hote */
  document.querySelectorAll('.hote-stats strong').forEach(function (el) {
    var txt = el.firstChild ? el.firstChild.textContent : el.textContent;
    var p = parseCount(txt.trim());
    if (!p || p.num < 1) return;
    el.setAttribute('data-od-val', p.num + '|' + p.dec + '|' + p.suf);
    if (el.firstChild && el.firstChild.nodeType === 3) {
      el.firstChild.textContent = '0' + (p.dec ? ',0' : '');
    }
    cio.observe(el);
  });

  /* ── Hover parallax leger sur les cartes ── */
  document.querySelectorAll('.carte-logement').forEach(function (carte) {
    var img = carte.querySelector('.piste');
    if (!img) return;
    carte.addEventListener('mousemove', function (e) {
      var r = carte.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width - .5) * 5;
      var y = ((e.clientY - r.top) / r.height - .5) * 3;
      img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(1.04)';
    });
    carte.addEventListener('mouseleave', function () {
      img.style.transform = '';
      img.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)';
      setTimeout(function () { img.style.transition = ''; }, 520);
    });
  });

})();
