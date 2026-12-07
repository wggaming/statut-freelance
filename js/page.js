/* Fonctionnement de la page : lecture du formulaire, cartes de résultat, offre payante, suivi du parcours (sans cookie). */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function eur(x) { return Math.round(x).toLocaleString('fr-FR') + '\u00a0€'; }
  function mois(x) { return eur(x / 12) + '/mois'; }
  var done = {};
  function once(ev) { if (done[ev]) return; done[ev] = 1; if (window.track) track(ev); }
  function unlocked() { try { return localStorage.getItem('fl-unlock') === 'true'; } catch (e) { return false; } }

  function lire() {
    var couple = (document.querySelector('input[name=sit]:checked') || {}).value === 'couple';
    $('conjBox').hidden = !couple;
    return { tjm: +$('tjm').value || 0, jours: +$('jours').value || 0, frais: +$('frais').value || 0,
             enfants: Math.max(0, Math.min(10, +$('enfants').value || 0)), couple: couple, conjoint: couple ? (+$('conjoint').value || 0) : 0 };
  }

  var last = null;
  function rendre() {
    var e = lire(), r = simuler(e), f = { couple: e.couple, enfants: e.enfants, conjoint: e.conjoint };
    last = { e: e, r: r, f: f };
    $('ca').textContent = eur(r.ca);
    $('parts').textContent = r.parts + (r.parts > 1 ? ' parts fiscales' : ' part fiscale');
    var opts = [
      { k: 'micro', n: 'Micro-entreprise', r: r.micro, d: r.micro.ok ? 'Cotisations ' + eur(r.micro.cot) + ' · impôt ' + eur(r.micro.impot) + ' · frais à ta charge ' + eur(e.frais) : 'Ton CA dépasse le plafond de ' + eur(V('microPlafond')) },
      { k: 'portage', n: 'Portage salarial', r: r.portage, d: 'Frais de gestion ' + eur(r.portage.gestion) + ' · salaire net ' + eur(r.portage.netSal) + ' · impôt ' + eur(r.portage.impot) },
      { k: 'sasu', n: 'SASU, tout en dividendes', r: r.sasu, d: r.sasu ? 'IS ' + eur(r.sasu.is) + ' · flat tax ' + eur(r.sasu.flat) + ' · comptable ' + eur(V('compta')) : '' },
      { k: 'eurl', n: 'EURL, tout en rémunération', r: r.eurl, d: r.eurl ? 'Cotisations TNS ' + eur(r.eurl.cot) + ' · impôt ' + eur(r.eurl.impot) + ' · comptable ' + eur(V('compta')) : '' }
    ].filter(function (o) { return o.r; });
    var valides = opts.filter(function (o) { return o.r.ok; });
    var best = valides.reduce(function (a, o) { return !a || o.r.net > a.r.net ? o : a; }, null);
    valides.sort(function (a, b) { return b.r.net - a.r.net; });
    var ordre = valides.concat(opts.filter(function (o) { return !o.r.ok; }));
    $('cards').innerHTML = ordre.map(function (o) {
      var isBest = best && o === best;
      if (!o.r.ok) return '<div class="opt off"><b>' + o.n + '</b><span class="v">hors plafond</span><span class="m">' + o.d + '</span></div>';
      return '<div class="opt' + (isBest ? ' best' : '') + '"><b>' + o.n + (isBest ? '<span class="tag">le plus de net</span>' : '') + '</b>' +
        '<span class="v">' + mois(o.r.net) + '</span>' +
        '<span class="m">' + eur(o.r.net) + ' par an dans ta poche, après impôt. ' + o.d + '</span>' +
        '<span class="cdi">Équivalent CDI cadre : <b>' + eur(equivalentCDI(o.r.net, f)) + ' brut/an</b></span></div>';
    }).join('');
    $('alert').textContent = r.ca > V('microPlafond') ? '' : '';
    /* Accroche de l'offre : le gain réel du meilleur mix par rapport au meilleur statut gratuit. */
    var mix = [r.sasuMix, r.eurlMix].filter(Boolean).reduce(function (a, x) { return !a || x.net > a.net ? x : a; }, null);
    var gain = mix && best ? mix.net - best.r.net : 0;
    if (gain >= 300) {
      $('teaserTitre').textContent = 'Jusqu\'à ' + eur(gain) + ' de plus par an avec le bon mix';
      $('teaserTxt').textContent = 'Pour ta situation, le meilleur dosage salaire et dividendes rapporte ' + eur(gain) + ' net de plus par an que le meilleur statut ci-dessus. On te donne le montant exact à te verser, et ce qu\'il te rapporte en retraite.';
    } else {
      $('teaserTitre').textContent = 'Net immédiat ou retraite : trouve ton bon dosage';
      $('teaserTxt').textContent = 'Tout en dividendes maximise le net, mais ne valide aucun trimestre de retraite. On te montre combien coûte chaque trimestre et chaque point de retraite, pour choisir en connaissance de cause.';
    }
    /* Accroche juste sous les cartes : le visiteur voit tout de suite ce que la partie payante ajoute. */
    var tz = $('teaserLien');
    if (tz) {
      tz.hidden = unlocked();
      $('teaserLienTxt').textContent = gain >= 300
        ? 'Avec le bon mix salaire et dividendes : jusqu\'à ' + eur(gain) + ' de plus par an pour ta situation.'
        : 'Combien de trimestres de retraite chaque statut te valide-t-il ? Le détail et ton mix optimal sont dans l\'optimisation.';
    }
    sauver(e);
    if (unlocked()) rendrePayant();
  }
  /* Les chiffres saisis sont gardés sur cet appareil : après le paiement, on retrouve son calcul. */
  function sauver(e) { if (!$('exemple').classList.contains('mine')) return; try { localStorage.setItem('fl-chiffres', JSON.stringify(e)); } catch (x) {} }
  function lienCalcul() {
    var e = last.e, q = 'tjm=' + e.tjm + '&jours=' + e.jours + '&frais=' + e.frais;
    if (e.enfants) q += '&enfants=' + e.enfants;
    if (e.couple) q += '&sit=couple&conjoint=' + e.conjoint;
    return 'https://freelance.wagramconseil.fr/?' + q;
  }

  /* ---------- Partie payante ---------- */
  var choix = { sasu: null, eurl: null };
  function bloc(type) {
    var L = last, fn = type === 'sasu' ? sasu : eurl, opt = type === 'sasu' ? L.r.sasuMix : L.r.eurlMix;
    var max = Math.max(0, (L.r.ca - L.e.frais - V('compta')) / (1 + (type === 'sasu' ? V('sasuPat') : V('tnsSurNet'))));
    if (choix[type] === null || choix[type] > max) choix[type] = opt ? (type === 'sasu' ? opt.brut : opt.rem) : 0;
    var x = choix[type], s = fn(L.r.ca, L.e.frais, L.f, x) || fn(L.r.ca, L.e.frais, L.f, 0);
    var trim = trimestres(s.cotiseRetraite), pts = type === 'sasu' ? pointsArrco(s.brut) : null;
    var lab = type === 'sasu' ? 'Salaire brut annuel du président' : 'Rémunération nette annuelle du gérant';
    var lignes = type === 'sasu'
      ? [['Salaire brut', s.brut], ['Coût total pour la société', s.cout], ['Salaire net', s.netSal], ['Impôt sur les sociétés', s.is], ['Dividendes versés', s.div], ['Flat tax sur dividendes', s.flat], ['Impôt sur le revenu (part due au salaire)', s.impot]]
      : [['Rémunération nette', s.rem], ['Cotisations TNS', s.cot], ['Impôt sur les sociétés', s.is], ['Dividendes versés', s.div], ['Cotisations sur dividendes (au-delà de 10 % du capital)', s.cotDiv], ['Impôt sur le revenu (part due à la rémunération)', s.impot]];
    return '<div class="mix"><h3>' + (type === 'sasu' ? 'SASU' : 'EURL') + ' : ton mix</h3>' +
      '<p class="opt-line">Mix optimal pour ton net : <b>' + eur(type === 'sasu' ? opt.brut : opt.rem) + '</b> · ' + mois(opt.net) + '</p>' +
      '<label>' + lab + ' : <b>' + eur(x) + '</b></label>' +
      '<input type="range" min="0" max="' + Math.round(max) + '" step="500" value="' + Math.round(x) + '" data-mix="' + type + '">' +
      '<div class="res2"><div><small>Net en poche</small><b>' + mois(s.net) + '</b></div><div><small>Trimestres validés</small><b>' + trim + ' / 4</b></div>' +
      (pts !== null ? '<div><small>Points Agirc-Arrco</small><b>' + Math.round(pts) + '</b></div>' : '') + '</div>' +
      '<table class="det">' + lignes.map(function (l) { return '<tr><td>' + l[0] + '</td><td>' + eur(l[1]) + '</td></tr>'; }).join('') + '</table></div>';
  }
  function rendrePayant() {
    $('locked').hidden = true;
    var u = $('unlocked'); u.hidden = false;
    u.innerHTML = '<p class="ok">Accès débloqué. Bouge les curseurs pour arbitrer entre net immédiat et retraite.</p>' + bloc('sasu') + bloc('eurl') +
      '<p class="small">4 trimestres = revenu cotisé d\'au moins ' + eur(600 * V('smicH')) + ' dans l\'année.</p>' +
      '<button class="btn" type="button" id="print">Imprimer ou enregistrer en PDF</button>';
    Array.prototype.forEach.call(u.querySelectorAll('input[type=range]'), function (inp) {
      inp.addEventListener('change', function () { choix[inp.getAttribute('data-mix')] = +inp.value; once('fl-mix-curseur'); rendrePayant(); });
    });
    $('print').onclick = function () { once('fl-imprimer'); window.print(); };
  }

  /* ---------- Hypothèses affichées ---------- */
  var noms = { microTaux: 'Cotisations micro BNC', microPlafond: 'Plafond micro BNC', microAbatt: 'Abattement micro BNC', portageFrais: 'Frais de gestion du portage', portageNet: 'Salaire net / enveloppe (portage)', compta: 'Comptable et frais fixes', isReduit: 'IS taux réduit', isSeuil: 'Plafond du taux réduit d\'IS', isNormal: 'IS taux normal', pfu: 'Flat tax sur dividendes', sasuPat: 'Cotisations patronales (président SASU)', sasuSal: 'Cotisations salariales', tnsSurNet: 'Cotisations TNS / rémunération nette', eurlCapital: 'Capital de l\'EURL', cadreSal: 'Cotisations salariales cadre', qfPlafond: 'Plafond par demi-part', qfIsole: 'Plafond parent isolé (2 premières demi-parts)', smicH: 'SMIC horaire brut', pass: 'Plafond de la Sécurité sociale', arrcoPrix: 'Prix d\'achat du point Agirc-Arrco' };
  function fmt(k, v) { if (k === 'bareme') return ''; if (v < 1) return (Math.round(v * 1000) / 10).toString().replace('.', ',') + ' %'; return v.toLocaleString('fr-FR') + (k === 'eurlCapital' || k === 'compta' || k === 'microPlafond' || k === 'isSeuil' || k === 'qfPlafond' || k === 'qfIsole' || k === 'pass' ? '\u00a0€' : (k === 'smicH' || k === 'arrcoPrix' ? '\u00a0€' : '')); }
  $('hyp').innerHTML = '<tr><th>Paramètre ' + HYP.annee + '</th><th>Valeur</th><th>Statut</th></tr>' +
    Object.keys(noms).map(function (k) { var h = HYP[k]; return '<tr><td>' + noms[k] + '<small>' + h.src + '</small></td><td>' + fmt(k, h.v) + '</td><td>' + (h.verifie ? '<span class="ok">vérifié</span>' : '<span class="hy">hypothèse</span>') + '</td></tr>'; }).join('') +
    '<tr><td>Barème de l\'impôt sur le revenu<small>' + HYP.bareme.src + '</small></td><td>0 / 11 / 30 / 41 / 45 %</td><td>' + (HYP.bareme.verifie ? '<span class="ok">vérifié</span>' : '<span class="hy">hypothèse</span>') + '</td></tr>';

  /* ---------- Événements ---------- */
  /* Bandeau « exemple » : tant que le visiteur n'a rien saisi, on dit que le résultat est un exemple (test du 29/11 : 0 saisie sur 9 résultats vus). */
  function saisi() { once('fl-saisie'); var x = $('exemple'); if (x && !x.classList.contains('mine')) { x.classList.add('mine'); $('exTxt').textContent = 'Calcul avec tes chiffres.'; } }
  $('exBtn').addEventListener('click', function () { once('fl-clic-exemple'); var t = $('tjm'); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('focus-me'); t.focus(); t.select(); setTimeout(function () { t.classList.remove('focus-me'); }, 2500); });
  ['tjm', 'jours', 'frais', 'enfants', 'conjoint'].forEach(function (id) { $(id).addEventListener('input', function () { saisi(); rendre(); }); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name=sit]'), function (r) { r.addEventListener('change', function () { saisi(); once('fl-situation-' + r.value); rendre(); }); });
  if ('IntersectionObserver' in window) {
    var seen = function (el, ev) { new IntersectionObserver(function (es, o) { es.forEach(function (x) { if (x.isIntersecting) { once(ev); o.disconnect(); } }); }, { threshold: 0.4 }).observe(el); };
    seen($('cards'), 'fl-resultat-vu'); seen($('offre'), 'fl-offre-vue');
  }
  $('buy').addEventListener('click', function (ev) {
    ev.preventDefault();
    if (!$('cgv').checked) { $('cgv').parentNode.classList.add('need'); once('fl-achat-sans-cgv'); return; }
    if (window.track) track('fl-clic-achat');
    setTimeout(function () { location.href = PAYMENT_URL; }, 150);
  });
  $('cgv').addEventListener('change', function () { $('cgv').parentNode.classList.remove('need'); });
  /* Pré-remplissage depuis un lien (ex. tableau TJM : ?tjm=500&jours=200). */
  function remplir(src) {
    var ok = false;
    ['tjm', 'jours', 'frais', 'enfants', 'conjoint'].forEach(function (id) { var v = +src[id]; if (src[id] !== undefined && src[id] !== null && src[id] !== '' && v >= 0 && v < 100000) { $(id).value = Math.round(v); if (id !== 'enfants' && id !== 'conjoint') ok = true; } });
    if (src.couple === true || src.sit === 'couple') { var c = document.querySelector('input[name=sit][value=couple]'); if (c) c.checked = true; }
    return ok;
  }
  try {
    var q = new URLSearchParams(location.search), o = {};
    ['tjm', 'jours', 'frais', 'enfants', 'conjoint', 'sit'].forEach(function (k) { if (q.get(k) !== null) o[k] = q.get(k); });
    var x = $('exemple');
    if (remplir(o)) { once('fl-prerempli'); x.classList.add('mine'); $('exTxt').textContent = 'Calcul pour ' + $('tjm').value + ' € par jour et ' + $('jours').value + ' jours. Change tes chiffres ci-dessus.'; }
    else {
      var m = JSON.parse(localStorage.getItem('fl-chiffres') || 'null');
      if (m && remplir(m)) { once('fl-chiffres-repris'); x.classList.add('mine'); $('exTxt').textContent = 'Ton dernier calcul, repris sur cet appareil. Change tes chiffres ci-dessus.'; }
    }
  } catch (e) {}
  /* Partage du calcul : lien qui rouvre le simulateur avec les mêmes chiffres. */
  $('share').addEventListener('click', function () {
    var url = lienCalcul(), txt = 'Freelance : combien je garde en micro, portage, SASU ou EURL ?';
    if (navigator.share) { once('fl-partage'); navigator.share({ title: 'Combien je garde', text: txt, url: url }).catch(function () {}); return; }
    var fin = function () { once('fl-partage-copie'); $('shareMsg').textContent = 'Lien copié : colle-le où tu veux.'; };
    var montrer = function () { once('fl-partage-lien'); $('shareMsg').textContent = url; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(fin, montrer);
    else montrer();
  });
  $('teaserGo').addEventListener('click', function () { once('fl-clic-teaser'); });
  rendre();
})();
