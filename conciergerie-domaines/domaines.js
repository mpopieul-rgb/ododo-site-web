/* Page grandes demeures : le message se prépare chez le visiteur, rien n'est enregistré par le site. */
(function () {
  'use strict';
  var f = document.getElementById('domaine');
  if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f), v = function (n) { return String(d.get(n) || '').trim(); };
    var lignes = ['Bonjour, je souhaite vous parler de ma demeure.',
      'Prénom : ' + v('prenom'), 'Nom : ' + v('nom'), 'E-mail : ' + v('email'), 'Commune : ' + v('commune'),
      'Type : ' + v('type'), 'Couchages : ' + v('couchages'), 'Déjà louée : ' + v('louee')];
    if (d.getAll('envies').length) lignes.push('Je cherche : ' + d.getAll('envies').join(', '));
    if (v('message')) lignes.push('Précisions : ' + v('message'));
    var texte = encodeURIComponent(lignes.join('\n'));
    window.location.href = 'mailto:' + f.dataset.mail + '?subject=' + encodeURIComponent('Ma demeure à ' + v('commune')) + '&body=' + texte;
  });
})();
