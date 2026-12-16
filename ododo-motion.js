/* ================================================================
   O'dodo — Motion Design Premium
   ododo-motion-2026 (guard: ne pas inclure deux fois)
   Effets : transition-page rideau / parallax hero /
            reveal stagger / compteurs / highlight mot-cle
================================================================ */
if (window.__ododoMotion) { /* deja charge */ }
else {
window.__ododoMotion = true;
(function () {
  'use strict';

  /* ═══════════════════════════════════════════════════════════
     1. TRANSITION RIDEAU entre pages
     Rideau noir monte (sortie), descend (entree nouvelle page)
  ═══════════════════════════════════════════════════════════ */
  var curtain = document.createElement('div');
  curtain.id  = 'od-curtain';
  curtain.setAttribute('aria-hidden', 'true');
  document.body.appendChild(curtain);

  var curtainCSS = document.createElement('style');
  curtainCSS.textContent = [
    '#od-curtain{',
      'position:fixed;inset:0;z-index:99999;',
      'background:#1f1f1e;',
      'transform:translateY(100%);',
      'transition:transform .55s cubic-bezier(.76,0,.24,1);',
      'pointer-events:none;',
    '}',
    '#od-curtain.od-show{transform:translateY(0)}',
    '#od-curtain.od-hide{transform:translateY(-100%);transition-duration:.25s}'
  ].join('');
  document.head.appendChild(curtainCSS);

  /* Entree : on arrive d'une nouvelle page */
  if (sessionStorage.getItem('od-nav')) {
    sessionStorage.removeItem('od-nav');
    curtain.classList.add('od-show');
    curtain.style.transition = 'none';
    requestAnimationFrame(function () {
      curtain.style.transition = '';
      requestAnimationFrame(function () {
        curtain.classList.remove('od-show');
        curtain.classList.add('od-hide');
        setTimeout(function () {
          curtain.classList.remove('od-hide');
        }, 300);
      });
    });
  }

  /* Sortie : clic sur un lien interne */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href[0] === '#' || href.startsWith('http') ||
        href.startsWith('mailto') || href.startsWith('tel') ||
        a.target === '_blank') return;
    /* Laisser les liens qui ouvrent une popup (menu-proprio) a leur propre handler */
    if (a.classList.contains('menu-proprio')) return;
    e.preventDefault();
    curtain.classList.remove('od-hide');
    curtain.classList.add('od-show');
    sessionStorage.setItem('od-nav', '1');
    setTimeout(function () { window.location.href = href; }, 560);
  });


  /* ═══════════════════════════════════════════════════════════
     2. PARALLAX HERO (hero-bg, .d-hero > img)
     L'image monte lentement pendant le scroll
  ═══════════════════════════════════════════════════════════ */
  var heroImgs = Array.from(
    document.querySelectorAll('.hero-bg, .d-hero > img, .vedette img')
  );
  if (heroImgs.length) {
    var ticking = false;
    function applyParallax() {
      var y = window.scrollY;
      heroImgs.forEach(function (img) {
        var rect = img.closest('section, .d-hero, .vedette')
                      .getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        img.style.transform = 'translateY(' + (y * 0.22) + 'px)';
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(applyParallax); ticking = true; }
    }, { passive: true });
    applyParallax();
  }


  /* ═══════════════════════════════════════════════════════════
     3. SCROLL REVEAL stagger
     Chaque .sr et les enfants de grilles s'animent avec decalage
  ═══════════════════════════════════════════════════════════ */
  var revealCSS = document.createElement('style');
  revealCSS.textContent = [
    /* Etat initial */
    '.od-rev{opacity:0;transform:translateY(24px);',
      'transition:opacity .6s ease,transform .6s ease}',
    /* Stagger par position dans son parent */
    '.od-rev:nth-child(2){transition-delay:.08s}',
    '.od-rev:nth-child(3){transition-delay:.16s}',
    '.od-rev:nth-child(4){transition-delay:.24s}',
    '.od-rev:nth-child(5){transition-delay:.32s}',
    '.od-rev:nth-child(n+6){transition-delay:.4s}',
    '.od-rev.od-in{opacity:1;transform:none}'
  ].join('');
  document.head.appendChild(revealCSS);

  if (window.IntersectionObserver) {
    var revIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('od-in');
        revIO.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    /* Cibler les grilles et listes de cards */
    var grids = '.props-grid > *, .reviews-grid > *, .blocs-lc > *, ' +
                '.dest-grid > *, .val-lc, .bloc-lc, .review-card, ' +
                '.d-pilier, .d-formule, .d-porte, .d-avis, ' +
                '.geste-item, .hote-stat, .footer-cols > *';
    document.querySelectorAll(grids).forEach(function (el) {
      el.classList.add('od-rev');
      revIO.observe(el);
    });

    /* Sections entieres si pas deja .sr */
    document.querySelectorAll('section:not(.sr)').forEach(function (el, i) {
      if (i === 0) return;
      if (el.classList.contains('od-rev')) return;
      el.classList.add('od-rev');
      revIO.observe(el);
    });
  }


  /* ═══════════════════════════════════════════════════════════
     4. COMPTEURS ANIMES (chiffres cles)
     Cible : .val-display, .avis-chiffre, .hote-stat strong
  ═══════════════════════════════════════════════════════════ */
  function animCount(el) {
    var raw   = el.textContent.trim();
    /* Extraire la premiere suite de chiffres */
    var match = raw.match(/[\d,.]+/);
    if (!match) return;
    var numStr  = match[0].replace(',', '.');
    var num     = parseFloat(numStr);
    if (isNaN(num) || num === 0) return;
    var prefix  = raw.slice(0, raw.indexOf(match[0]));
    var suffix  = raw.slice(raw.indexOf(match[0]) + match[0].length);
    var dec     = (numStr.indexOf('.') >= 0) ?
                  numStr.split('.')[1].length : 0;
    var dur     = 1200;
    var start   = performance.now();

    function tick(now) {
      var p = Math.min((now - start) / dur, 1);
      /* ease out cubic */
      var e = 1 - Math.pow(1 - p, 3);
      var v = (num * e).toFixed(dec);
      /* Afficher avec virgule francaise */
      el.textContent = prefix + v.replace('.', ',') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (window.IntersectionObserver) {
    var cntSel = '.val-display, .avis-chiffre, .hote-stat strong, ' +
                 '.d-preuves li b';
    var cntIO  = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        animCount(e.target);
        cntIO.unobserve(e.target);
      });
    }, { threshold: 0.5 });
    document.querySelectorAll(cntSel).forEach(function (el) {
      cntIO.observe(el);
    });
  }


  /* ═══════════════════════════════════════════════════════════
     5. TEXTE HIGHLIGHT (mot accent comme monkeydzign)
     Usage HTML : <mark class="od-hl">mot</mark>
     Ou automatique sur .hero-h1 em et .split-h2 em
  ═══════════════════════════════════════════════════════════ */
  var hlCSS = document.createElement('style');
  hlCSS.textContent = [
    'mark.od-hl,em.od-hl{',
      'background:var(--lc-noir,#1f1f1e);',
      'color:#fff;font-style:normal;',
      'padding:0 .18em;display:inline;',
      'box-decoration-break:clone;',
      '-webkit-box-decoration-break:clone;',
    '}',
    /* Version orange */
    'mark.od-hl-orange{',
      'background:var(--lc-orange,#c65d1a);color:#fff;',
      'font-style:normal;padding:0 .18em;',
    '}'
  ].join('');
  document.head.appendChild(hlCSS);


  /* ═══════════════════════════════════════════════════════════
     6. MARQUEE TICKER (bandeau texte defilant)
     Usage : <div class="od-ticker"><span>Texte ... </span></div>
  ═══════════════════════════════════════════════════════════ */
  var tickerCSS = document.createElement('style');
  tickerCSS.textContent = [
    '.od-ticker{overflow:hidden;white-space:nowrap;',
      'border-top:1px solid var(--lc-bord,#e8e0d6);',
      'border-bottom:1px solid var(--lc-bord,#e8e0d6);',
      'padding:14px 0;',
    '}',
    '.od-ticker-track{display:inline-flex;gap:0;',
      'animation:od-tick 24s linear infinite;',
    '}',
    '.od-ticker-track span{',
      'display:inline-block;padding:0 48px;',
      'font-size:13px;letter-spacing:.18em;text-transform:uppercase;',
      'color:var(--lc-doux,#9a8f85);font-weight:600;',
    '}',
    '@keyframes od-tick{from{transform:translateX(0)}to{transform:translateX(-50%)}}'
  ].join('');
  document.head.appendChild(tickerCSS);

  document.querySelectorAll('.od-ticker').forEach(function (ticker) {
    var origNodes = Array.from(ticker.childNodes);
    var track = document.createElement('div');
    track.className = 'od-ticker-track';
    /* Dupliquer les noeuds existants pour un loop sans couture */
    origNodes.forEach(function (n) { track.appendChild(n.cloneNode(true)); });
    origNodes.forEach(function (n) { track.appendChild(n.cloneNode(true)); });
    while (ticker.firstChild) { ticker.removeChild(ticker.firstChild); }
    ticker.appendChild(track);
  });


  /* ═══════════════════════════════════════════════════════════
     7. BOUTONS MAGNETIQUES (legere attraction au survol)
  ═══════════════════════════════════════════════════════════ */
  var btns = '.btn-dark, .btn-white, .btn-ghost, .btn-outline, ' +
             '.nav-cta, .bouton.action, .wa-lc';
  document.querySelectorAll(btns).forEach(function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var r  = btn.getBoundingClientRect();
      var dx = (e.clientX - r.left - r.width  / 2) * 0.14;
      var dy = (e.clientY - r.top  - r.height / 2) * 0.14;
      btn.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    btn.addEventListener('mouseleave', function () {
      btn.style.transform = '';
    });
  });



  /* ═══════════════════════════════════════════════════════════
     8. JEU INTERACTIF : survol au lieu du clic
     Cible : [data-jeu] button[data-etape] sur /reservation-directe/
  ═══════════════════════════════════════════════════════════ */
  document.querySelectorAll('[data-jeu] button[data-etape]').forEach(function (btn) {
    btn.addEventListener('mouseenter', function () { btn.click(); });
  });

})();
} /* fin guard */
