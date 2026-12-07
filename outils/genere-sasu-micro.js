/* Régénère le tableau de sasu-ou-micro-entreprise.html à partir de js/calcul.js (mêmes hypothèses que le simulateur).
   Usage : node outils/genere-sasu-micro.js  (à relancer quand HYP change dans js/calcul.js) */
const fs = require('fs'), path = require('path');
const c = require('../js/calcul.js');
const f = { couple: false, enfants: 0, conjoint: 0 };
const eur = x => Math.round(x).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' €';
const noms = { micro: 'Micro', portage: 'Portage', sasu: 'SASU', eurl: 'EURL' };
const rows = [40000, 50000, 60000, 70000, 83600, 100000, 120000, 150000].map(ca => {
  const tjm = ca / 200, r = c.simuler({ tjm, jours: 200, frais: 3000, ...f });
  const opts = ['micro', 'portage', 'sasu', 'eurl'].filter(k => r[k] && r[k].ok);
  const best = opts.reduce((a, k) => !a || r[k].net > r[a].net ? k : a, null);
  const cell = k => r[k] && r[k].ok ? (k === best ? '<b>' + eur(r[k].net / 12) + '</b>' : eur(r[k].net / 12)) : 'hors plafond';
  return `<tr><td><a href="./?tjm=${tjm}&amp;jours=200&amp;frais=3000">${eur(ca)}</a></td><td>${cell('micro')}</td><td>${cell('sasu')}</td><td>${cell('eurl')}</td><td>${cell('portage')}</td><td>${noms[best]}</td></tr>`;
}).join('\n');
const file = path.join(__dirname, '..', 'sasu-ou-micro-entreprise.html');
const html = fs.readFileSync(file, 'utf8');
fs.writeFileSync(file, html.replace(/(<!-- TABLEAU -->)[\s\S]*?(<!-- \/TABLEAU -->)/, `$1\n${rows}\n$2`));
console.log('Tableau régénéré (' + c.HYP.annee + ').');
