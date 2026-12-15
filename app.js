/* O'dodo — recherche « Où, Quand, Qui », calendrier, favoris, photos. Sans dépendance.
   Tout le contenu reste lisible sans ce script. */
(function () {
  'use strict';
  var script = document.currentScript;
  var API = script ? script.getAttribute('data-api') : '';
  var CLE = 'ododo-recherche', CLE_FAV = 'ododo-favoris';
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var VILLES = { 'angers': 'Angers', 'la-fleche': 'La Flèche', 'dunkerque': 'Dunkerque' };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function charger(coffre, cle, defaut) { try { return JSON.parse(window[coffre].getItem(cle)) || defaut; } catch (e) { return defaut; } }
  function garder(coffre, cle, val) { try { window[coffre].setItem(cle, JSON.stringify(val)); } catch (e) { /* stockage indisponible */ } }
  // Dates en heure locale (toISOString décalerait d'un jour en France).
  function iso(d) { var m = d.getMonth() + 1, j = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (j < 10 ? '0' : '') + j; }
  function date(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function court(s) { var d = date(s); return d.getDate() + ' ' + MOIS_COURTS[d.getMonth()]; }
  function longue(s) { var p = s.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  var AUJ = iso(new Date());

  /* ── État de la recherche ── */
  var etat = { ville: '', arrivee: '', depart: '', adultes: 2, enfants: 0, bebes: 0 };
  var SUR_LISTE = !!document.getElementById('resultat');
  var memo = SUR_LISTE ? {} : charger('sessionStorage', CLE, {});
  var adresse = new URLSearchParams(window.location.search);
  Object.keys(etat).forEach(function (k) {
    var v = adresse.has(k) ? adresse.get(k) : memo[k];
    if (v === undefined || v === null) return;
    etat[k] = typeof etat[k] === 'number' ? Math.max(k === 'adultes' ? 1 : 0, parseInt(v, 10) || 0) : String(v);
  });
  if (SUR_LISTE && window.location.search && window.history.replaceState) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  var FORMAT = /^\d{4}-\d{2}-\d{2}$/;
  if (!FORMAT.test(etat.arrivee) || etat.arrivee < AUJ) { etat.arrivee = ''; etat.depart = ''; }
  if (!FORMAT.test(etat.depart) || etat.depart <= etat.arrivee) etat.depart = '';
  if (etat.ville && !VILLES.hasOwnProperty(etat.ville)) etat.ville = '';
  function voyageurs() { return etat.adultes + etat.enfants; }
  function texteQui() {
    var n = voyageurs(), t = n + (n > 1 ? ' voyageurs' : ' voyageur');
    if (etat.bebes) t += ', ' + etat.bebes + (etat.bebes > 1 ? ' bébés' : ' bébé');
    return t;
  }

  var fiche = $('#demande');
  var MAXI = fiche ? +fiche.dataset.capacite : 8;
  var MAXI_ADULTES = fiche ? +fiche.dataset.adultesMax : 8;
  var BEBES_MAXI = 2;
  if (fiche) {
    etat.adultes = Math.min(etat.adultes, MAXI_ADULTES);
    etat.enfants = Math.min(etat.enfants, MAXI - etat.adultes);
  }

  function afficher() {
    var quand = etat.arrivee && etat.depart ? court(etat.arrivee) + ' – ' + court(etat.depart) : (etat.arrivee ? court(etat.arrivee) + ' – ?' : '');
    var valeurs = {
      'ou': etat.ville ? VILLES[etat.ville] : 'Partout', 'ou-court': etat.ville ? VILLES[etat.ville] : 'Où ?',
      'quand': quand || 'Ajouter des dates', 'quand-court': quand || 'Quand ?',
      'qui': texteQui(), 'qui-court': memo.adultes || adresse.has('adultes') || touche ? texteQui() : 'Voyageurs',
      'arrivee': etat.arrivee ? longue(etat.arrivee) : 'Ajouter une date', 'depart': etat.depart ? longue(etat.depart) : 'Ajouter une date'
    };
    $$('[data-val]').forEach(function (el) { el.textContent = valeurs[el.getAttribute('data-val')]; });
  }
  var touche = false;
  function memoriser() { garder('sessionStorage', CLE, etat); afficher(); }

  /* ── Calendriers en direct (moteur de réservation) ──
     Réponse du moteur : { jours: { "2026-12-02": { d: libre, p: prix de la nuit, m: nuits minimum } } } */
  var cals = {};
  var local = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  if (local && adresse.has('demo')) garder('sessionStorage', 'ododo-demo', adresse.get('demo') === '1');
  var DEMO = local && charger('sessionStorage', 'ododo-demo', false) === true;
  function lendemain(s) { var d = date(s); d.setDate(d.getDate() + 1); return iso(d); }
  // Démonstration, sur cet ordinateur uniquement : prix et nuits prises inventés pour montrer l'affichage.
  function calendrierDemo() {
    var jours = {}, d = date(AUJ);
    for (var i = 0; i < 240; i++, d.setDate(d.getDate() + 1)) {
      var we = d.getDay() === 5 || d.getDay() === 6;
      jours[iso(d)] = { d: !(i % 19 >= 8 && i % 19 <= 11), p: we ? 180 : 130, m: we ? 2 : 1 };
    }
    return jours;
  }
  function clesPage() {
    var vues = {};
    $$('[data-cal]').forEach(function (el) { var k = el.getAttribute('data-cal'); if (k) vues[k] = true; });
    return Object.keys(vues);
  }
  var lu = 0;
  function lireCalendriers() {
    var cles = clesPage();
    lu = Date.now();
    return Promise.all(cles.map(function (k) {
      if (DEMO) { cals[k] = calendrierDemo(); return null; }
      if (!API) return null;
      return fetch(API.replace('{slug}', encodeURIComponent(k)), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (rep) { if (rep && rep.jours && typeof rep.jours === 'object') cals[k] = rep.jours; else delete cals[k]; })
        .catch(function () { delete cals[k]; });
    }));
  }
  function nuitLibre(j, s) { return !!(j[s] && j[s].d); }
  function departPossible(j, a, d) {
    if (!a || d <= a) return false;
    for (var c = a; c < d; c = lendemain(c)) { if (!nuitLibre(j, c)) return false; }
    return true;
  }
  function sejour(j, a, d) {
    if (j[a] && j[a].a === false) return { ok: false, motif: 'Pas d\'arrivée possible ce jour-là. Choisissez un autre jour d\'arrivée.' };
    if (!departPossible(j, a, d)) return { ok: false, motif: 'Au moins une de ces nuits est déjà prise. Choisissez d\'autres dates.' };
    var total = 0, nuits = 0;
    for (var c = a; c < d; c = lendemain(c)) { total += Number(j[c].p) || 0; nuits++; }
    var mini = Number(j[a].m) || 1;
    if (nuits < mini) return { ok: false, motif: 'Pour cette arrivée, le séjour est de ' + mini + ' nuits minimum.' };
    return { ok: true, total: Math.round(total), nuits: nuits };
  }
  function dePrix(j) {
    var min = 0, c = AUJ;
    for (var i = 0; i < 90; i++, c = lendemain(c)) {
      if (nuitLibre(j, c) && j[c].p && (!min || j[c].p < min)) min = Number(j[c].p);
    }
    return Math.round(min);
  }
  function calFiche() { return fiche ? cals[fiche.getAttribute('data-cal')] || null : null; }

  /* ── Fenêtre « Où, Quand, Qui » ── */
  var dlg = $('#chercher');
  var vue = date(etat.arrivee || AUJ); vue.setDate(1);
  var large = window.matchMedia('(min-width: 760px)');

  function ouvrirEtape(nom) {
    $$('.etape', dlg).forEach(function (e) { e.classList.toggle('ouverte', e.dataset.etape === nom); });
  }
  function dessinerMois() {
    var zone = $('.mois-liste', dlg); zone.textContent = '';
    for (var i = 0; i < (large.matches ? 2 : 1); i++) {
      var m = new Date(vue.getFullYear(), vue.getMonth() + i, 1);
      var bloc = document.createElement('div'); bloc.className = 'mois';
      var h = document.createElement('h3'); h.textContent = MOIS[m.getMonth()] + ' ' + m.getFullYear(); bloc.appendChild(h);
      var jours = calFiche();
      var g = document.createElement('div'); g.className = 'grille-mois' + (jours ? ' avec-prix' : '');
      ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (l) { var a = document.createElement('abbr'); a.textContent = l; g.appendChild(a); });
      for (var v = 0; v < (m.getDay() + 6) % 7; v++) g.appendChild(document.createElement('span'));
      var nb = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (var j = 1; j <= nb; j++) {
        var s = iso(new Date(m.getFullYear(), m.getMonth(), j));
        var b = document.createElement('button'); b.type = 'button'; b.textContent = j; b.dataset.jour = s;
        b.setAttribute('aria-label', j + ' ' + MOIS[m.getMonth()] + ' ' + m.getFullYear());
        if (s < AUJ) b.disabled = true;
        else if (jours) {
          var departAttendu = etat.arrivee && !etat.depart && s > etat.arrivee;
          if (!(nuitLibre(jours, s) || (departAttendu && departPossible(jours, etat.arrivee, s)))) b.disabled = true;
          if (nuitLibre(jours, s) && jours[s].p) {
            var px = document.createElement('small'); px.textContent = Math.round(jours[s].p) + ' €'; b.appendChild(px);
            b.setAttribute('aria-label', b.getAttribute('aria-label') + ', ' + Math.round(jours[s].p) + ' euros la nuit');
          } else if (!b.disabled) b.setAttribute('aria-label', b.getAttribute('aria-label') + ', départ possible');
        }
        if (s === etat.arrivee || s === etat.depart) { b.className = 'choisi'; b.setAttribute('aria-pressed', 'true'); }
        else if (etat.arrivee && etat.depart && s > etat.arrivee && s < etat.depart) b.className = 'dedans';
        g.appendChild(b);
      }
      bloc.appendChild(g); zone.appendChild(bloc);
    }
    var debut = date(AUJ); debut.setDate(1);
    $('[data-mois="-1"]', dlg).disabled = vue <= debut;
    $('.aide-dates', dlg).textContent = !etat.arrivee ? "Choisissez la date d'arrivée." :
      (!etat.depart ? 'Arrivée le ' + longue(etat.arrivee) + '. Choisissez la date de départ.' : 'Du ' + longue(etat.arrivee) + ' au ' + longue(etat.depart) + '.');
    var cj = calFiche();
    if (cj && etat.arrivee && !etat.depart && cj[etat.arrivee] && cj[etat.arrivee].m > 1) $('.aide-dates', dlg).textContent += ' ' + cj[etat.arrivee].m + ' nuits minimum.';
    if (cj && refus) $('.aide-dates', dlg).textContent = refus;
  }
  var refus = '';
  function dessinerComptes() {
    $$('.compte', dlg).forEach(function (c) {
      var k = c.dataset.compte, v = etat[k];
      $('output', c).textContent = v;
      $('[data-moins]', c).disabled = v <= +c.dataset.min;
      var plein = k === 'bebes' ? v >= BEBES_MAXI : voyageurs() >= MAXI || (k === 'adultes' && v >= MAXI_ADULTES);
      $('[data-plus]', c).disabled = plein;
    });
  }
  function ouvrir(etape) {
    if (!dlg || !dlg.showModal) return false;
    dlg.classList.toggle('sur-fiche', !!fiche);
    $('[data-valide] span', dlg).textContent = fiche ? 'Valider' : 'Rechercher';
    $$('.choix', dlg).forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.ville === etat.ville)); });
    ouvrirEtape(fiche && etape === 'ou' ? 'quand' : etape);
    dessinerMois(); dessinerComptes();
    dlg.showModal(); document.body.classList.add('fige');
    return true;
  }
  if (dlg) {
    dlg.addEventListener('close', function () { document.body.classList.remove('fige'); });
    dlg.addEventListener('click', function (ev) {
      if (ev.target === dlg) { dlg.close(); return; }
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-ferme')) dlg.close();
      else if (b.classList.contains('resume')) ouvrirEtape(b.parentNode.dataset.etape);
      else if (b.classList.contains('choix')) {
        etat.ville = b.dataset.ville; memoriser();
        $$('.choix', dlg).forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
        ouvrirEtape('quand');
      } else if (b.dataset.mois) { vue.setMonth(vue.getMonth() + +b.dataset.mois); dessinerMois(); }
      else if (b.dataset.jour) {
        var s = b.dataset.jour;
        var cj = calFiche();
        refus = '';
        // Une date au-delà d'une nuit prise démarre un nouveau séjour, comme dans le moteur.
        if (!etat.arrivee || etat.depart || s <= etat.arrivee || (cj && !departPossible(cj, etat.arrivee, s))) { etat.arrivee = s; etat.depart = ''; }
        else if (cj && !sejour(cj, etat.arrivee, s).ok) refus = sejour(cj, etat.arrivee, s).motif;
        else etat.depart = s;
        memoriser(); dessinerMois();
        var c = $('[data-jour="' + s + '"]', dlg); if (c) c.focus();
        if (etat.depart) ouvrirEtape('qui');
      } else if (b.hasAttribute('data-plus') || b.hasAttribute('data-moins')) {
        var k = b.closest('.compte').dataset.compte;
        etat[k] += b.hasAttribute('data-plus') ? 1 : -1; touche = true; memoriser(); dessinerComptes();
      } else if (b.hasAttribute('data-efface')) {
        etat = { ville: '', arrivee: '', depart: '', adultes: Math.min(2, MAXI_ADULTES), enfants: 0, bebes: 0 };
        refus = ''; memoriser(); dessinerMois(); dessinerComptes(); if (fiche) majFiche();
        $$('.choix', dlg).forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.ville === '')); });
      } else if (b.hasAttribute('data-valide')) {
        touche = true; memoriser(); dlg.close();
        if (fiche) { majFiche(); return; }
        if ($('#resultat')) { favorisSeuls = false; filtrer(); $('#logements').scrollIntoView(); }
        else window.location.href = '/?' + new URLSearchParams(etat).toString() + '#logements';
      }
    });
    if (large.addEventListener) large.addEventListener('change', dessinerMois);
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-cherche]');
    if (t && ouvrir(t.getAttribute('data-cherche') || 'ou')) ev.preventDefault();
  });

  /* ── Favoris (gardés sur l'appareil, sans compte) ── */
  var favoris = charger('localStorage', CLE_FAV, []);
  function peindreFavoris() {
    $$('[data-favori]').forEach(function (b) {
      var oui = favoris.indexOf(b.dataset.favori) >= 0;
      b.setAttribute('aria-pressed', String(oui));
      var t = $('span', b); if (t) t.textContent = oui ? 'Enregistré' : 'Enregistrer';
    });
  }
  function bulle(texte) {
    var d = document.createElement('div'); d.className = 'bulle'; d.setAttribute('role', 'status'); d.textContent = texte;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200);
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-favori]');
    if (!b) return;
    ev.preventDefault();
    var i = favoris.indexOf(b.dataset.favori);
    if (i >= 0) favoris.splice(i, 1); else favoris.push(b.dataset.favori);
    garder('localStorage', CLE_FAV, favoris); peindreFavoris();
    bulle(i >= 0 ? 'Retiré de vos favoris' : 'Ajouté à vos favoris');
    if (favorisSeuls) filtrer();
  });

  /* ── Liste de l'accueil : envies, destination, voyageurs, favoris, disponibilités ── */
  var categorie = '';
  var favorisSeuls = adresse.get('favoris') === '1';
  function ligneePrix(zone, fort, suite) {
    zone.textContent = ''; var f = document.createElement('strong'); f.textContent = fort;
    zone.appendChild(f); zone.appendChild(document.createTextNode(' ' + suite));
  }
  // Pose le prix et la disponibilité sur toutes les cartes. Renvoie rien : le filtre lit data-pris.
  function peindreCartes() {
    $$('.carte-logement[data-cal]').forEach(function (c) {
      var zone = $('[data-prix]', c), j = cals[c.getAttribute('data-cal')];
      if (!zone) return;
      if (!zone.base) zone.base = Array.prototype.map.call(zone.childNodes, function (n) { return n.cloneNode(true); });
      c.removeAttribute('data-pris');
      if (j && etat.arrivee && etat.depart) {
        var r = sejour(j, etat.arrivee, etat.depart);
        if (r.ok) ligneePrix(zone, r.total + ' € les ' + r.nuits + (r.nuits > 1 ? ' nuits' : ' nuit'), '· libre, hors frais et taxe');
        else { c.setAttribute('data-pris', '1'); ligneePrix(zone, 'Pas libre', 'à ces dates'); }
      } else if (j && dePrix(j)) ligneePrix(zone, 'Dès ' + dePrix(j) + ' €', 'la nuit, en direct');
      else if (etat.arrivee && etat.depart) ligneePrix(zone, 'Disponibilité', 'confirmée sur demande');
      else { zone.textContent = ''; zone.base.forEach(function (n) { zone.appendChild(n.cloneNode(true)); }); }
    });
  }
  function filtrer() {
    peindreCartes();
    if (!$('#resultat')) return;
    var vus = 0, demandes = voyageurs(), visibles = {}, raisons = [];
    $$('.cartes.quatre .carte-logement').forEach(function (c) {
      var ok = (!etat.ville || c.dataset.ville === etat.ville) &&
        +c.dataset.capacite >= demandes && +c.dataset.adultesMax >= etat.adultes &&
        (!categorie || c.dataset.cats.split(' ').indexOf(categorie) >= 0) &&
        (!favorisSeuls || favoris.indexOf(c.dataset.slug) >= 0) &&
        !c.hasAttribute('data-pris') &&
        !(etat.arrivee && etat.depart && etat.ville !== 'dunkerque' && c.classList.contains('bientot'));
      c.hidden = !ok; if (ok) { vus++; if (c.dataset.slug) visibles[c.dataset.slug] = true; }
      // Écarté seulement à cause du nombre de personnes : on le dit.
      if (!ok && c.dataset.slug && (!etat.ville || c.dataset.ville === etat.ville) && (!categorie || c.dataset.cats.split(' ').indexOf(categorie) >= 0)) {
        var nom = $('.ligne1 span', c).textContent;
        if (+c.dataset.capacite < demandes) raisons.push(nom + ' accueille ' + c.dataset.capacite + ' voyageurs au maximum, bébés non comptés (vous en avez indiqué ' + demandes + ').');
        else if (+c.dataset.adultesMax < etat.adultes) raisons.push(nom + ' accueille ' + c.dataset.adultesMax + ' adultes au maximum.');
      }
    });
    var cherche = !!(etat.ville || etat.arrivee || touche || memo.adultes || adresse.has('adultes'));
    var r = $('#resultat'), t = '';
    if (favorisSeuls) t = vus ? 'Vos favoris, gardés sur cet appareil.' : 'Aucun favori pour le moment. Touchez le cœur d\'un logement pour le retrouver ici.';
    else if (!vus) t = 'Aucun logement ne correspond. Écrivez-nous sur WhatsApp, nous cherchons une solution avec vous.';
    else if (cherche || categorie) {
      t = vus + (vus > 1 ? ' logements correspondent' : ' logement correspond') + ' à votre recherche.';
      if (etat.arrivee && etat.depart) t += ' Vos dates sont reprises sur la fiche du logement.';
    }
    if (raisons.length && !favorisSeuls) t += ' ' + raisons.join(' ');
    r.textContent = t; r.hidden = !t;
    $$('[data-suit]').forEach(function (el) { el.hidden = !visibles[el.getAttribute('data-suit')]; });
    $$('.rail-dodo, .rail-avis').forEach(function (rl) {
      var bloc = rl.closest('section'), piste = $('.rail-piste', rl);
      if (rl.classList.contains('rail-dodo')) bloc.hidden = !$$('[data-suit]', rl).some(function (el) { return !el.hidden; });
      else rl.hidden = !$$('[data-suit]', rl).some(function (el) { return !el.hidden; });
      piste.scrollLeft = 0; piste.dispatchEvent(new Event('scroll'));
    });
    $('#titre-liste').textContent = favorisSeuls ? 'Mes favoris' : 'Nos logements';
    $('#vide').hidden = !(favorisSeuls || !vus);
  }
  if ($('#resultat')) {
    if (favorisSeuls) $('.vedette').parentNode.hidden = true;
    $$('.cat').forEach(function (b) {
      b.addEventListener('click', function () {
        categorie = b.dataset.cat; favorisSeuls = false; $('.vedette').parentNode.hidden = false;
        if (!categorie) { etat.ville = ''; memoriser(); }
        $$('.cat').forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
        filtrer();
      });
    });
    $('[data-reinit]').addEventListener('click', function () {
      etat = { ville: '', arrivee: '', depart: '', adultes: 2, enfants: 0, bebes: 0 };
      categorie = ''; favorisSeuls = false; touche = false; memo = {}; adresse = new URLSearchParams();
      memoriser();
      $$('.cat').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.cat === '')); });
      filtrer();
    });
    var onglet = $('[data-onglet="' + (favorisSeuls ? 'favoris' : 'explorer') + '"]'); if (onglet) onglet.classList.add('actif');
  }

  /* ── Photos des cartes : flèches et points ── */
  $$('.carte-logement .piste').forEach(function (p) {
    var boite = p.parentNode, prec = $('.prec', boite), suiv = $('.suiv', boite), pts = $('.points-photo', boite), n = p.children.length;
    function maj() {
      var i = Math.round(p.scrollLeft / (p.clientWidth || 1));
      pts.classList.add('suivi');
      $$('i', pts).forEach(function (x, k) { x.classList.toggle('actif', k === i); });
      prec.hidden = i <= 0; suiv.hidden = i >= n - 1;
    }
    p.addEventListener('scroll', maj, { passive: true });
    [prec, suiv].forEach(function (b) { b.addEventListener('click', function () { p.scrollBy({ left: (b === suiv ? 1 : -1) * p.clientWidth, behavior: 'smooth' }); }); });
  });

  /* ── Fiche logement : réservation, partage, équipements, photos ── */
  function alerte(texte) { var a = $('[data-alerte]'); if (a) { a.textContent = texte; a.hidden = !texte; } }
  function majFiche() {
    if (!fiche) return;
    var j = calFiche(), boite = $('[data-total]'), direct = $('[data-direct]');
    direct.hidden = !j;
    if (j) {
      var h = new Date(lu);
      direct.textContent = 'Disponibilités en direct, lues à ' + h.getHours() + ' h ' + (h.getMinutes() < 10 ? '0' : '') + h.getMinutes();
      var prises = 0, c = AUJ;
      for (var i = 0; i < 30; i++, c = lendemain(c)) { if (!nuitLibre(j, c)) prises++; }
      if (prises >= 12) direct.textContent += ' · déjà ' + prises + ' nuits sur 30 indisponibles';
    }
    $$('[data-des]').forEach(function (el) { el.textContent = j && dePrix(j) ? 'Dès ' + dePrix(j) + ' € la nuit' : 'Prix direct'; });
    boite.hidden = true; boite.textContent = ''; alerte('');
    if (!j || !etat.arrivee || !etat.depart) return;
    var r = sejour(j, etat.arrivee, etat.depart);
    if (!r.ok) { alerte(r.motif); return; }
    var f = document.createElement('strong');
    f.textContent = r.total + ' € pour ' + r.nuits + (r.nuits > 1 ? ' nuits' : ' nuit');
    boite.appendChild(f);
    boite.appendChild(document.createTextNode('Prix des nuits, avant remises, ménage, linge et taxe de séjour. Le total exact s\'affiche avant tout paiement.'));
    boite.hidden = false;
  }
  if (fiche) {
    fiche.addEventListener('submit', function (e) {
      e.preventDefault();
      var cj = calFiche();
      if (!etat.arrivee || !etat.depart || (cj && !sejour(cj, etat.arrivee, etat.depart).ok)) { ouvrir('quand'); return; }
      memoriser();
      var url, n = voyageurs();
      if (fiche.dataset.moteur) {
        url = fiche.dataset.moteur + (fiche.dataset.moteur.indexOf('?') < 0 ? '?' : '&') + new URLSearchParams({
          arrivee: etat.arrivee, depart: etat.depart, adultes: etat.adultes, enfants: etat.enfants, bebes: etat.bebes }).toString();
      } else {
        var msg = 'Bonjour, je souhaite réserver ' + fiche.dataset.nom + ' en direct du ' + longue(etat.arrivee) + ' au ' + longue(etat.depart) +
          ' pour ' + etat.adultes + ' adulte' + (etat.adultes > 1 ? 's' : '') +
          (etat.enfants ? ', ' + etat.enfants + ' enfant' + (etat.enfants > 1 ? 's' : '') : '') +
          (etat.bebes ? ', ' + etat.bebes + ' bébé' + (etat.bebes > 1 ? 's' : '') : '') + ' (' + n + ' voyageur' + (n > 1 ? 's' : '') + '). Est-il disponible ?';
        url = 'https://wa.me/' + fiche.dataset.wa + '?text=' + encodeURIComponent(msg);
      }
      window.location.href = url;
    });
  }
  $$('[data-partage]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = window.location.href.split('?')[0];
      if (navigator.share) navigator.share({ title: document.title, url: url }).catch(function () { /* partage annulé */ });
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { bulle('Lien copié'); });
    });
  });
  var liste = $('[data-replie]'), plus = $('[data-deplie]');
  if (liste && plus && liste.children.length > 8) {
    liste.classList.add('replie'); plus.hidden = false;
    plus.addEventListener('click', function () { liste.classList.remove('replie'); plus.hidden = true; });
  }
  var photos = $('#photos');
  if (photos && photos.showModal) {
    $$('[data-ouvre-photos]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); photos.showModal(); }); });
    $('[data-ferme]', photos).addEventListener('click', function () { photos.close(); });
  }

  /* ── Rails à faire défiler ── */
  $$('.rail').forEach(function (r) {
    var p = $('.rail-piste', r), prec = $('.rail-prec', r), suiv = $('.rail-suiv', r);
    function maj() { prec.hidden = p.scrollLeft < 5; suiv.hidden = p.scrollLeft + p.clientWidth > p.scrollWidth - 5; }
    p.addEventListener('scroll', maj, { passive: true }); window.addEventListener('resize', maj);
    [prec, suiv].forEach(function (b) { b.addEventListener('click', function () { p.scrollBy({ left: (b === suiv ? 1 : -1) * p.clientWidth * .9, behavior: 'smooth' }); }); });
    maj();
  });
  /* ── Fenêtre des équipements ── */
  $$('[data-ouvre]').forEach(function (b) {
    var d = document.getElementById(b.dataset.ouvre);
    if (!d || !d.showModal) return;
    b.addEventListener('click', function () { d.showModal(); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-ferme]')) d.close(); });
  });
  /* ── Carte : tuiles OpenStreetMap, affichée d'elle-même à l'approche, sans bibliothèque ── */
  function carteVivante(el) {
    var lat = +el.dataset.lat, lon = +el.dataset.lon, z = 15, T = 256;
    var cadre = el.parentNode, fond = document.createElement('div'), dessus = document.createElement('div'), tuiles = {};
    fond.className = 'tuiles'; dessus.className = 'reperage';
    dessus.innerHTML = '<span class="rayon"></span><span class="epingle-ododo"><img src="/images/icone-192.png" alt=""></span>';
    el.appendChild(fond); el.appendChild(dessus);
    function monde(la, lo, n) {
      var s = T * Math.pow(2, n), r = la * Math.PI / 180;
      return { x: (lo + 180) / 360 * s, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s };
    }
    var centre = monde(lat, lon, z), attente = false;
    function dessiner() {
      attente = false;
      var w = el.clientWidth, h = el.clientHeight, gx = centre.x - w / 2, gy = centre.y - h / 2, max = Math.pow(2, z), vus = {};
      for (var tx = Math.floor(gx / T); tx <= Math.floor((gx + w) / T); tx++) {
        for (var ty = Math.floor(gy / T); ty <= Math.floor((gy + h) / T); ty++) {
          if (ty < 0 || ty >= max) continue;
          var k = z + '/' + ((tx % max) + max) % max + '/' + ty, cle = z + '/' + tx + '/' + ty;
          vus[cle] = true;
          var im = tuiles[cle];
          if (!im) {
            im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async';
            im.onload = function () { this.classList.add('pret'); };
            im.src = 'https://tile.openstreetmap.org/' + k + '.png';
            tuiles[cle] = im; fond.appendChild(im);
          }
          im.style.transform = 'translate(' + Math.round(tx * T - gx) + 'px,' + Math.round(ty * T - gy) + 'px)';
        }
      }
      Object.keys(tuiles).forEach(function (c) { if (!vus[c]) { tuiles[c].remove(); delete tuiles[c]; } });
      var p = monde(lat, lon, z);
      dessus.style.transform = 'translate(' + (p.x - gx) + 'px,' + (p.y - gy) + 'px)';
      // Zone approximative d'environ 250 m de rayon.
      var rayon = 250 / (156543.03 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z));
      dessus.firstChild.style.width = dessus.firstChild.style.height = Math.round(rayon * 2) + 'px';
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(dessiner); } }
    function zoomer(d) {
      var n = Math.max(11, Math.min(17, z + d));
      if (n === z) return;
      var f = Math.pow(2, n - z); centre = { x: centre.x * f, y: centre.y * f }; z = n; demander();
    }
    $$('[data-zoom]', cadre).forEach(function (b) { b.addEventListener('click', function () { zoomer(+b.dataset.zoom); }); });
    el.addEventListener('dblclick', function () { zoomer(1); });
    el.addEventListener('wheel', function (e) { if (e.ctrlKey) { e.preventDefault(); zoomer(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
    var doigts = {}, ecart = 0;
    el.addEventListener('pointerdown', function (e) { doigts[e.pointerId] = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); el.classList.add('tire'); });
    el.addEventListener('pointermove', function (e) {
      var d = doigts[e.pointerId]; if (!d) return;
      var ids = Object.keys(doigts);
      if (ids.length === 2) {
        doigts[e.pointerId] = { x: e.clientX, y: e.clientY };
        var a = doigts[ids[0]], b = doigts[ids[1]], dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (!ecart) ecart = dist;
        else if (dist / ecart > 1.35) { zoomer(1); ecart = dist; } else if (dist / ecart < .74) { zoomer(-1); ecart = dist; }
        return;
      }
      centre.x -= e.clientX - d.x; centre.y -= e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; demander();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function (e) { delete doigts[e.pointerId]; ecart = 0; el.classList.remove('tire'); }); });
    window.addEventListener('resize', demander);
    dessiner();
  }
  $$('.carte-vivante').forEach(function (el) {
    if (!('IntersectionObserver' in window)) { carteVivante(el); return; }
    var veille = new IntersectionObserver(function (v) { if (v[0].isIntersecting) { veille.disconnect(); carteVivante(el); } }, { rootMargin: '700px' });
    veille.observe(el);
  });

  /* ── Candidature d'un propriétaire : le message et les photos restent chez le visiteur jusqu'à son envoi ── */
  var dossier = $('#dossier');
  if (dossier) {
    var choisies = [], MAXI_PHOTOS = 8;
    var champ = $('#photos-bien'), vignettes = $('#vignettes-bien'), suite = $('#suite-envoi');
    var peindrePhotos = function () {
      vignettes.textContent = '';
      choisies.forEach(function (f, i) {
        var li = document.createElement('li'), im = document.createElement('img'), x = document.createElement('button');
        var url = URL.createObjectURL(f);
        im.onload = function () { URL.revokeObjectURL(url); }; im.src = url; im.alt = 'Photo ' + (i + 1) + ' de votre logement';
        x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Retirer la photo ' + (i + 1));
        x.addEventListener('click', function () { choisies.splice(i, 1); peindrePhotos(); });
        li.appendChild(im); li.appendChild(x); vignettes.appendChild(li);
      });
      var t = $('.depot strong', dossier);
      t.textContent = choisies.length ? choisies.length + (choisies.length > 1 ? ' photos choisies' : ' photo choisie') : 'Ajouter des photos';
    };
    champ.addEventListener('change', function () {
      choisies = choisies.concat(Array.prototype.filter.call(champ.files, function (f) { return /^image\//.test(f.type); })).slice(0, MAXI_PHOTOS);
      champ.value = ''; peindrePhotos();
    });
    var etapePhotos = function (parMail) {
      suite.textContent = ''; suite.hidden = !choisies.length;
      if (!choisies.length) return;
      var n = choisies.length, h = document.createElement('strong'), p = document.createElement('span');
      h.textContent = 'Dernière étape : joindre ' + (n > 1 ? 'vos ' + n + ' photos' : 'votre photo');
      p.textContent = parMail ? 'Dans votre e-mail, ajoutez-les en pièces jointes avant d\'envoyer.' : 'Envoyez le message, puis dans la même conversation touchez le trombone et choisissez vos photos.';
      suite.appendChild(h); suite.appendChild(p);
      // Sur téléphone, les photos déjà choisies peuvent être partagées directement.
      if (!parMail && navigator.canShare && window.matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: choisies })) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'bouton'; b.textContent = 'Partager mes photos';
        var aide = document.createElement('small'); aide.textContent = 'Choisissez WhatsApp, puis la conversation O\'dodo que vous venez d\'ouvrir.';
        b.addEventListener('click', function () { navigator.share({ files: choisies }).catch(function () { /* partage annulé */ }); });
        suite.appendChild(b); suite.appendChild(aide);
      }
    };
    dossier.addEventListener('submit', function (e) {
      e.preventDefault();
      var bouton = e.submitter || dossier.querySelector('button[type=submit]');
      var dire = function (titre, texte) {
        suite.textContent = ''; suite.hidden = false;
        var h = document.createElement('strong'), p = document.createElement('span');
        h.textContent = titre; p.textContent = texte; suite.appendChild(h); suite.appendChild(p);
      };
      // Photos réduites avant l'envoi (1600 px au plus) : rapide même sur téléphone.
      var reduire = function (f) {
        return new Promise(function (ok) {
          var im = new Image(), url = URL.createObjectURL(f);
          im.onload = function () {
            var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
            c.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.8);
          };
          im.onerror = function () { URL.revokeObjectURL(url); ok(null); };
          im.src = url;
        });
      };
      var echec = function (raison) {
        bouton.disabled = false;
        dire('Le message n’est pas parti', (raison || 'Vérifiez votre connexion et réessayez.') + ' Vous pouvez aussi nous écrire à ' + dossier.dataset.mail + '.');
      };
      bouton.disabled = true;
      dire('Envoi en cours…', 'Merci de patienter quelques secondes.');
      Promise.all(choisies.map(reduire)).then(function (photos) {
        var fd = new FormData(dossier);
        photos.forEach(function (b, i) { if (b) fd.append('photos', b, 'photo-' + (i + 1) + '.jpg'); });
        return fetch(dossier.dataset.envoi, { method: 'POST', body: fd });
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || !j.ok) { echec(j.erreur); return; }
          dossier.reset(); choisies = []; peindrePhotos(); bouton.disabled = false;
          dire('Message envoyé, merci !', 'Nous l’avons bien reçu et nous vous rappelons très vite.');
        });
      }).catch(function () { echec(''); });
    });
    (function (e) {
      e.preventDefault();
      var v = function (n) { return dossier.elements[n].value.trim(); };
      var lignes = ['Bonjour, je souhaite vous proposer mon logement.',
        'Prénom : ' + v('prenom'), 'Nom : ' + v('nom'), 'Téléphone : ' + v('telephone'), 'Ville du logement : ' + v('ville'),
        'Chambres : ' + v('chambres'), 'Situation : ' + v('etage'), 'Déjà sur Airbnb : ' + v('airbnb'), 'Meublé : ' + v('meuble')];
      if (v('message')) lignes.push('Précisions : ' + v('message'));
      if (choisies.length) lignes.push('Photos : j\'en joins ' + choisies.length + ' à la suite.');
      lignes.push('J\'accepte d\'être recontacté au sujet de mon logement.');
      var texte = lignes.join('\n');
      var mail = e.submitter && e.submitter.value === 'mail';
      etapePhotos(mail);
      var lien = mail
        ? 'mailto:' + dossier.dataset.mail + '?subject=' + encodeURIComponent('Mon logement à ' + v('ville')) + '&body=' + encodeURIComponent(texte)
        : 'https://wa.me/' + dossier.dataset.wa + '?text=' + encodeURIComponent(texte);
      // WhatsApp s'ouvre à part, pour que l'étape des photos reste affichée ici.
      if (mail || !choisies.length || !window.open(lien, '_blank')) window.location.href = lien;
    });
  }

  /* ── Emblème : relief qui suit le doigt ou la souris, entrée animée ── */
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.sceau').forEach(function (el) {
    if (calme) return;
    var corps = $('.sceau-corps', el), chiffre = $('[data-compteur]', el), final = chiffre.getAttribute('data-compteur');
    var cible = parseFloat(final.replace(',', '.')), joue = false;
    function entrer() {
      if (joue) return; joue = true; el.classList.add('entre');
      var debut = null, DUREE = 1100;
      function pas(t) {
        if (debut === null) debut = t;
        var k = Math.min(1, (t - debut) / DUREE);
        chiffre.textContent = (cible * (1 - Math.pow(1 - k, 3))).toFixed(1).replace('.', ',');
        if (k < 1) requestAnimationFrame(pas); else chiffre.textContent = final;
      }
      requestAnimationFrame(pas);
      setTimeout(function () { chiffre.textContent = final; }, DUREE + 400);
    }
    el.classList.add('anime');
    if ('IntersectionObserver' in window) {
      var oeil = new IntersectionObserver(function (v) { if (v[0].isIntersecting) { oeil.disconnect(); entrer(); } }, { threshold: .45 });
      oeil.observe(el);
    } else entrer();
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.classList.add('suivi');
      corps.style.transform = 'rotateY(' + (x * 34).toFixed(1) + 'deg) rotateX(' + (-y * 34).toFixed(1) + 'deg)';
      el.style.setProperty('--rx', Math.round((x + .5) * 100) + '%'); el.style.setProperty('--ry', Math.round((y + .5) * 100) + '%');
    });
    el.addEventListener('pointerleave', function () { el.classList.remove('suivi'); corps.style.transform = ''; });
  });

  /* ── Réservation : les étapes se jouent toutes seules, et au toucher ── */
  var jeu = $('[data-jeu]');
  if (jeu) {
    var boutons = $$('[data-etape]', jeu), ecrans = $$('[data-ecran]', jeu), courant = 1, minuterie = null, touche_ = false;
    var tranquille = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var montrer = function (n) {
      courant = n;
      boutons.forEach(function (b) { var oui = +b.dataset.etape === n; b.parentNode.classList.toggle('actif', oui); b.parentNode.classList.toggle('fait', +b.dataset.etape < n); b.setAttribute('aria-pressed', String(oui)); });
      ecrans.forEach(function (x) { x.classList.toggle('actif', +x.dataset.ecran === n); });
    };
    var arreter = function () { clearInterval(minuterie); minuterie = null; jeu.classList.remove('auto'); };
    var lancer = function () {
      if (tranquille || touche_ || minuterie) return;
      jeu.classList.add('auto');
      minuterie = setInterval(function () { montrer(courant % boutons.length + 1); }, 4200);
    };
    boutons.forEach(function (b) { b.addEventListener('click', function () { touche_ = true; arreter(); montrer(+b.dataset.etape); }); });
    jeu.addEventListener('mouseenter', arreter);
    jeu.addEventListener('mouseleave', lancer);
    jeu.classList.add('pret');
    montrer(1);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (v) { if (v[0].isIntersecting) lancer(); else arreter(); }, { threshold: .25 }).observe(jeu);
  }

  /* ── Description repliée ── */
  var texte = $('[data-lire]'), lirePlus = $('[data-lire-plus]');
  if (texte && lirePlus) {
    texte.classList.add('court'); lirePlus.hidden = false;
    lirePlus.addEventListener('click', function () {
      var court = texte.classList.toggle('court');
      lirePlus.textContent = court ? 'Lire la suite' : 'Réduire';
    });
  }

  function rafraichir() {
    return lireCalendriers().then(function () { filtrer(); majFiche(); if (dlg && dlg.open) dessinerMois(); });
  }
  if (DEMO) {
    var ruban = document.createElement('div'); ruban.className = 'demo';
    ruban.textContent = 'Démonstration sur cet ordinateur : les prix et les nuits prises sont inventés.';
    document.body.insertBefore(ruban, document.body.firstChild);
  }
  // « En direct » : relu au retour sur la page, et toutes les 5 minutes tant qu'elle est affichée.
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - lu > 60000) rafraichir(); });
  setInterval(function () { if (!document.hidden) rafraichir(); }, 300000);
  peindreFavoris(); afficher(); filtrer(); rafraichir();
})();

/* Bouton « Propriétaires » : choisir entre la reprise d'un logement (loyer fixe) et la conciergerie de grandes
   demeures. Sans ce script, le lien mène simplement à /proprietaires/, qui renvoie aussi vers la conciergerie. */
(function () {
  'use strict';
  var liens = document.querySelectorAll('a.menu-proprio, a.onglet-proprio');
  if (!liens.length || !window.HTMLDialogElement) return;
  var d = document.createElement('dialog');
  d.className = 'choix-proprio';
  d.setAttribute('aria-labelledby', 'choix-proprio-titre');
  d.innerHTML =
    '<div class="tete-choix"><h2 id="choix-proprio-titre">Propriétaires : que souhaitez-vous nous confier ?</h2>' +
    '<button type="button" class="fermer-choix" aria-label="Fermer">\u00d7</button></div>' +
    '<a class="offre-proprio" href="/proprietaires/"><span class="titre-offre">Mon appartement ou ma maison</span>' +
    '<span>Nous le reprenons avec un loyer fixe, que le logement soit occupé ou non. Contrat de 3 ans, un seul interlocuteur.</span>' +
    '<span class="suite-offre">Proposer mon logement \u2192</span></a>' +
    '<a class="offre-proprio" href="/conciergerie-domaines/"><span class="titre-offre">Mon château ou ma grande demeure</span>' +
    '<span>Conciergerie autour de La Flèche et Durtal : vous restez le loueur, nous nous occupons du terrain.</span>' +
    '<span class="suite-offre">Découvrir la conciergerie \u2192</span></a>';
  document.body.appendChild(d);
  d.querySelector('.fermer-choix').addEventListener('click', function () { d.close(); });
  d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); });
  d.addEventListener('close', function () { document.body.classList.remove('fige'); });
  Array.prototype.forEach.call(liens, function (a) {
    a.addEventListener('click', function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
      ev.preventDefault(); d.showModal(); document.body.classList.add('fige');
    });
  });
})();

/* ── Révélation au défilement ── */
(function () {
  if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var GRPS = ['.confiance li', '.carte-logement', '.atouts li', '.gestes li', '.avis', '.sources li', '.ville'];
  var SOLO = '.bloc:not(.boite-resa), .bilan';
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, dl = Number(el.dataset.dl) || 0;
      setTimeout(function () { el.classList.add('vu'); }, dl);
      obs.unobserve(el);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -16px 0px' });
  function register(els, stagger) {
    els.forEach(function (el) {
      el.classList.add('anm');
      if (stagger) {
        var idx = 0, sib = el.previousElementSibling;
        while (sib) { idx++; sib = sib.previousElementSibling; }
        el.dataset.dl = idx * 90;
      }
      obs.observe(el);
    });
  }
  GRPS.forEach(function (sel) { register(Array.prototype.slice.call(document.querySelectorAll(sel)), true); });
  Array.prototype.slice.call(document.querySelectorAll(SOLO)).forEach(function (el) { el.classList.add('anm'); obs.observe(el); });
  setTimeout(function () {
    Array.prototype.slice.call(document.querySelectorAll('.anm:not(.vu)')).forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) { el.classList.add('vu'); }
    });
  }, 100);
})();
