/* Réglages du simulateur freelance : seul endroit où changer le prix affiché, le lien de paiement et l'adresse de contact
   (legal.html garde sa propre copie du prix dans son bloc « Identité du vendeur »). */
var PAYMENT_URL = 'https://payment-links.mollie.com/payment/HEwyihJobfMqGHaB7LEqn';                          // lien de paiement Mollie réutilisable (redirige vers merci.html?t=…)
var PRICE_LABEL = '9,90 €';                    // prix affiché
var CONTACT_EMAIL = 'matthieu@wagramconseil.fr';
Array.prototype.forEach.call(document.querySelectorAll('.js-mail'), function (a) { a.href = 'mailto:' + CONTACT_EMAIL; a.textContent = a.textContent === 'Contact' ? 'Contact' : CONTACT_EMAIL; });
Array.prototype.forEach.call(document.querySelectorAll('.js-price'), function (e) { e.textContent = PRICE_LABEL; });
