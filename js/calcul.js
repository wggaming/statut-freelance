/* Calculs du simulateur « Freelance : combien je garde vraiment ? ».
   TOUS les taux et seuils sont dans HYP, avec leur source et leur statut (verifie: true/false).
   Une valeur non confirmée est affichée comme hypothèse sur la page. Mise à jour : voir README. */
var HYP = {
  annee: 2026,
  /* Micro-entreprise, activité libérale non réglementée (BNC, SSI) */
  microTaux:   { v: 0.256, verifie: true,  src: 'service-public.gouv.fr F36232, libéral non réglementé, 1/1/2026' },
  microPlafond:{ v: 83600, verifie: true,  src: 'service-public.gouv.fr A18813, seuil 2026-2028' },
  microAbatt:  { v: 0.34,  verifie: true,  src: 'impots.gouv.fr, aide-mémoire IR 2026' },
  /* Portage salarial : moyennes de marché, pas des taux légaux */
  portageFrais:{ v: 0.07,  verifie: false, src: 'moyenne de marché : 5 à 12 % selon l-expert-comptable.com' },
  portageNet:  { v: 0.52,  verifie: false, src: 'net ≈ 50 % du CA selon l-expert-comptable.com' },
  /* Société à l'IS */
  compta:      { v: 2000,  verifie: false, src: 'expert-comptable + frais fixes, estimation' },
  isReduit:    { v: 0.15,  verifie: true,  src: 'service-public.gouv.fr F23575 (PME, capital détenu à 75 % par des personnes physiques)' },
  isSeuil:     { v: 42500, verifie: true,  src: 'service-public.gouv.fr F23575' },
  isNormal:    { v: 0.25,  verifie: true,  src: 'service-public.gouv.fr F23575' },
  pfu:         { v: 0.314, verifie: true,  src: 'service-public.gouv.fr A18796 : 12,8 % + 18,6 % depuis le 1/1/2026' },
  pfuIR:       { v: 0.128, verifie: true,  src: 'service-public.gouv.fr A18796' },
  /* Président de SASU (assimilé salarié, sans chômage) */
  sasuPat:     { v: 0.43,  verifie: false, src: 'ordre de grandeur (42 à 45 % du brut), cabinet hayot-expertise' },
  sasuSal:     { v: 0.22,  verifie: false, src: 'ordre de grandeur (≈ 22 % du brut), cabinet hayot-expertise' },
  /* Gérant majoritaire d'EURL (TNS) */
  tnsSurNet:   { v: 0.45,  verifie: false, src: 'ordre de grandeur (40 à 45 % du net), assiette TNS réformée en 2025-2026' },
  eurlCapital: { v: 1000,  verifie: false, src: 'capital supposé ; dividendes au-delà de 10 % du capital + comptes courants soumis aux cotisations TNS (règle confirmée)' },
  /* Salarié cadre (pour l'équivalent CDI) */
  cadreSal:    { v: 0.21,  verifie: false, src: 'ordre de grandeur 2026 (net ≈ 79 % du brut), service-public F2302 et calcunet.fr' },
  csgNonDed:   { v: 0.029, verifie: false, src: 'CSG non déductible 2,4 % + CRDS 0,5 % sur 98,25 % du brut' },
  /* Impôt sur le revenu 2026 (revenus 2025) */
  bareme:      { v: [[11600,0],[29579,0.11],[84577,0.30],[181917,0.41],[Infinity,0.45]], verifie: true, src: 'service-public.gouv.fr A18045 (LF 2026)' },
  qfPlafond:   { v: 1807,  verifie: true,  src: 'impots.gouv.fr, aide-mémoire IR 2026' },
  qfIsole:     { v: 4262,  verifie: true,  src: 'impots.gouv.fr, parent isolé : deux premières demi-parts' },
  abatt10Min:  { v: 509,   verifie: true,  src: 'impots.gouv.fr, aide-mémoire IR 2026' },
  abatt10Max:  { v: 14555, verifie: true,  src: 'impots.gouv.fr, aide-mémoire IR 2026' },
  /* Retraite */
  smicH:       { v: 12.02, verifie: true,  src: 'SMIC au 1/1/2026, base de validation des trimestres (150 h = 1 trimestre)' },
  pass:        { v: 48060, verifie: true,  src: 'PASS 2026, service-public F2302' },
  arrcoTaux:   { v: 0.062, verifie: false, src: 'taux de calcul des points Agirc-Arrco tranche 1' },
  arrcoPrix:   { v: 20.1877, verifie: false, src: 'prix d\'achat du point Agirc-Arrco' }
};
function V(k) { return HYP[k].v; }

/* ---------- Foyer fiscal ---------- */
function parts(f) {
  var p = f.couple ? 2 : 1, e = Math.max(0, f.enfants | 0);
  p += Math.min(e, 2) * 0.5 + Math.max(0, e - 2);
  if (!f.couple && e > 0) p += 0.5; /* parent isolé (case T) */
  return p;
}
function irBrut(rev, p) {
  var q = rev / p, t = 0, prev = 0, b = V('bareme');
  for (var i = 0; i < b.length; i++) { if (q > prev) t += (Math.min(q, b[i][0]) - prev) * b[i][1]; prev = b[i][0]; }
  return t * p;
}
function ir(rev, f) {
  rev = Math.max(0, rev);
  var p = parts(f), base = f.couple ? 2 : 1;
  var avec = irBrut(rev, p), sans = irBrut(rev, base);
  var demi = (p - base) * 2, plaf;
  if (!f.couple && f.enfants > 0) plaf = V('qfIsole') + Math.max(0, demi - 2) * V('qfPlafond'); /* parent isolé */
  else plaf = demi * V('qfPlafond');
  return Math.max(0, Math.max(avec, sans - plaf));
}
function abatt10(x) { if (x <= 0) return 0; return Math.min(V('abatt10Max'), Math.max(Math.min(V('abatt10Min'), x), x * 0.1)); }
/* Impôt supplémentaire dû à cause de l'activité freelance (le conjoint seul sert de base). */
function irActivite(imposableActivite, f) {
  var conj = f.couple ? Math.max(0, f.conjoint || 0) : 0;
  var conjImp = conj - abatt10(conj);
  return ir(conjImp + imposableActivite, f) - ir(conjImp, f);
}

/* ---------- Statuts ---------- */
function micro(ca, frais, f) {
  var cot = ca * V('microTaux'), imp = ca * (1 - V('microAbatt'));
  var impot = irActivite(imp, f);
  return { ok: ca <= V('microPlafond'), net: ca - cot - frais - impot, cot: cot, impot: impot, frais: frais,
           cotiseRetraite: ca * (1 - V('microAbatt')) };
}
function portage(ca, frais, f) {
  var gestion = ca * V('portageFrais'), env = Math.max(0, ca - gestion - frais);
  var netSal = env * V('portageNet');
  var brut = netSal / (1 - V('sasuSal'));
  var imp = netSal + brut * V('csgNonDed'); imp -= abatt10(imp);
  var impot = irActivite(imp, f);
  return { ok: true, net: netSal - impot, gestion: gestion, netSal: netSal, impot: impot, brut: brut, cotiseRetraite: brut };
}
function is(b) { b = Math.max(0, b); return Math.min(b, V('isSeuil')) * V('isReduit') + Math.max(0, b - V('isSeuil')) * V('isNormal'); }
/* SASU : brut = salaire brut annuel du président (0 = tout en dividendes). */
function sasu(ca, frais, f, brut) {
  brut = Math.max(0, brut || 0);
  var cout = brut * (1 + V('sasuPat')), netSal = brut * (1 - V('sasuSal'));
  var benef = ca - frais - V('compta') - cout;
  if (benef < -1) return null; benef = Math.max(0, benef);
  var impS = is(benef), div = benef - impS;
  var imp = netSal + brut * V('csgNonDed'); imp -= abatt10(imp);
  var impotSal = irActivite(imp, f), flat = div * V('pfu');
  return { ok: true, net: netSal - impotSal + div - flat, brut: brut, netSal: netSal, cout: cout, is: impS, div: div, flat: flat,
           impot: impotSal, cotiseRetraite: brut };
}
/* EURL à l'IS : rem = rémunération nette du gérant (TNS). */
function eurl(ca, frais, f, rem) {
  rem = Math.max(0, rem || 0);
  var cot = rem * V('tnsSurNet'), benef = ca - frais - V('compta') - rem - cot;
  if (benef < -1) return null; benef = Math.max(0, benef);
  var impS = is(benef), div = benef - impS;
  var seuil = V('eurlCapital') * 0.1, divSoc = Math.max(0, div - seuil);
  /* au-delà du seuil : cotisations TNS (assiette brute ≈ net × (1 + t)) puis part IR du PFU */
  var tBrut = V('tnsSurNet') / (1 + V('tnsSurNet'));
  var cotDiv = divSoc * tBrut, divNet = div - cotDiv - Math.min(div, seuil) * (V('pfu') - V('pfuIR')) - div * V('pfuIR');
  var imp = rem - abatt10(rem);
  var impot = irActivite(imp, f);
  return { ok: true, net: rem - impot + divNet, rem: rem, cot: cot, is: impS, div: div, cotDiv: cotDiv, impot: impot,
           cotiseRetraite: rem + cot };
}
/* Meilleur mix rémunération / dividendes (recherche par pas). */
function meilleur(fn, ca, frais, f, max) {
  var best = null, pas = Math.max(250, Math.round(max / 200 / 50) * 50);
  for (var x = 0; x <= max; x += pas) { var r = fn(ca, frais, f, x); if (r && (!best || r.net > best.net)) best = r; }
  return best;
}
/* Retraite : trimestres validés (base) et points Agirc-Arrco (SASU). */
function trimestres(revenuCotise) { return Math.min(4, Math.floor(revenuCotise / (150 * V('smicH')))); }
function pointsArrco(brut) { return Math.min(brut, V('pass')) * V('arrcoTaux') / V('arrcoPrix'); }

/* Salaire brut annuel de CDI cadre qui laisse le même net après impôt. */
function equivalentCDI(netCible, f) {
  function netCDI(b) { var n = b * (1 - V('cadreSal')), imp = n + b * V('csgNonDed'); imp -= abatt10(imp); return n - irActivite(imp, f); }
  var lo = 0, hi = 2000000;
  for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (netCDI(m) < netCible) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function simuler(e) {
  var ca = e.tjm * e.jours, f = { couple: e.couple, enfants: e.enfants, conjoint: e.conjoint };
  var r = {
    ca: ca, parts: parts(f),
    micro: micro(ca, e.frais, f),
    portage: portage(ca, e.frais, f),
    sasu: sasu(ca, e.frais, f, 0),
    eurl: eurl(ca, e.frais, f, Math.max(0, (ca - e.frais - V('compta')) / (1 + V('tnsSurNet'))))
  };
  r.sasuMix = meilleur(sasu, ca, e.frais, f, Math.max(0, (ca - e.frais - V('compta')) / (1 + V('sasuPat'))));
  r.eurlMix = meilleur(eurl, ca, e.frais, f, Math.max(0, (ca - e.frais - V('compta')) / (1 + V('tnsSurNet'))));
  return r;
}
if (typeof module !== 'undefined') module.exports = { HYP: HYP, simuler: simuler, sasu: sasu, eurl: eurl, equivalentCDI: equivalentCDI, parts: parts, ir: ir, trimestres: trimestres, pointsArrco: pointsArrco };
