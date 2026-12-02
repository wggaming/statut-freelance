# Combien je garde ? (freelance.wagramconseil.fr)

**Site en ligne : [freelance.wagramconseil.fr](https://freelance.wagramconseil.fr/)** · tous les jeux et simulateurs : [jeux.wagramconseil.fr/nos-jeux.html](https://jeux.wagramconseil.fr/nos-jeux.html) · [vote.wagramconseil.fr](https://vote.wagramconseil.fr/) · [frais.wagramconseil.fr](https://frais.wagramconseil.fr/) · [freelance.wagramconseil.fr](https://freelance.wagramconseil.fr/)

Simulateur freelance : net en poche en micro-entreprise, portage salarial, SASU et EURL, impôt du foyer compris, et salaire brut de CDI équivalent. Partie payante : mix salaire / dividendes optimal en SASU et EURL avec droits retraite. Site statique GitHub Pages, branche `main` = production.

## Où modifier quoi

| Je veux changer… | Fichier |
| --- | --- |
| Le prix affiché, le lien de paiement Mollie, l'adresse de contact | `reglages.js` (et le prix dans `legal.html`, bloc « Identité du vendeur ») |
| Un taux, un seuil, une source, le statut « vérifié / hypothèse » | `js/calcul.js`, objet `HYP` en haut du fichier |
| Les formules (micro, portage, SASU, EURL, impôt du foyer, retraite, équivalent CDI) | `js/calcul.js` |
| Les textes, l'offre, les questions fréquentes | `index.html` |
| L'affichage des résultats, la partie payante, les événements de suivi | `js/page.js` |
| Les couleurs | `site.css` |
| Le déblocage après paiement | `merci.html` (empreinte PBKDF2 du jeton de redirection Mollie, sel `merci-v1:freelance`) |
| Mentions légales, CGV, confidentialité | `legal.html` |

## Suivi (GoatCounter, sans cookie, chemins préfixés `/freelance`)

Événements : `fl-saisie`, `fl-clic-exemple` (bouton « Mettre mes chiffres » du bandeau exemple), `fl-situation-seul` / `-couple`, `fl-resultat-vu`, `fl-offre-vue`, `fl-achat-sans-cgv`, `fl-clic-achat`, `fl-merci-debloque`, `fl-merci-sans-jeton`, `fl-mix-curseur`, `fl-imprimer`.
Tunnel à suivre : visites → saisie → résultat vu → offre vue → clic achat → débloqué.

## Tests

`node test/calcul.test.js` (cas de contrôle des calculs).
