/* Régénère le tableau de tjm-salaire-cdi.html à partir de js/calcul.js (mêmes hypothèses que le simulateur).
   Usage : node outils/genere-tjm-cdi.js  (à relancer quand HYP change dans js/calcul.js) */
const fs = require('fs'), path = require('path');
const c = require('../js/calcul.js');
const f = { couple: false, enfants: 0, conjoint: 0 };
const eur = x => Math.round(x).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' €';
const noms = { micro: 'Micro', portage: 'Portage', sasu: 'SASU', eurl: 'EURL' };
const rows = [300, 400, 500, 600, 700, 800, 900, 1000].map(tjm => {
  const r = c.simuler({ tjm, jours: 200, frais: 3000, ...f });
  const opts = ['micro', 'portage', 'sasu', 'eurl'].filter(k => r[k] && r[k].ok);
  const best = opts.reduce((a, k) => !a || r[k].net > r[a].net ? k : a, null);
  return `<tr><td><a href="./?tjm=${tjm}&amp;jours=200">${eur(tjm)}</a></td><td>${eur(r.ca)}</td><td>${noms[best]}</td><td>${eur(r[best].net / 12)}</td><td>${eur(c.equivalentCDI(r[best].net, f))}</td><td>${eur(r.portage.net / 12)}</td><td>${eur(c.equivalentCDI(r.portage.net, f))}</td></tr>`;
}).join('\n');
const file = path.join(__dirname, '..', 'tjm-salaire-cdi.html');
const html = fs.readFileSync(file, 'utf8');
const out = html.replace(/(<!-- TABLEAU -->)[\s\S]*?(<!-- \/TABLEAU -->)/, `$1\n${rows}\n$2`);
fs.writeFileSync(file, out);
console.log('Tableau régénéré (' + c.HYP.annee + ').');
