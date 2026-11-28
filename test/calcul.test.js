/* Cas de contrôle : node test/calcul.test.js */
const c = require('../js/calcul.js'); const assert = require('assert');
assert.strictEqual(c.parts({ couple: false, enfants: 0 }), 1);
assert.strictEqual(c.parts({ couple: true, enfants: 2 }), 3);
assert.strictEqual(c.parts({ couple: true, enfants: 3 }), 4);
assert.strictEqual(c.parts({ couple: false, enfants: 1 }), 2);
// Impôt célibataire 50 000 € imposables : (29579-11600)*11% + (50000-29579)*30% = 8103,99
assert.ok(Math.abs(c.ir(50000, { couple: false, enfants: 0 }) - 8103.99) < 0.01);
// Plafonnement : couple 2 enfants, 150 000 € -> avantage limité à 2 * 1807
const sans = c.ir(150000, { couple: true, enfants: 0 }), avec = c.ir(150000, { couple: true, enfants: 2 });
assert.ok(Math.abs((sans - avec) - 2 * 1807) < 0.01);
const r = c.simuler({ tjm: 550, jours: 200, frais: 3000, couple: false, enfants: 0, conjoint: 0 });
assert.strictEqual(r.ca, 110000); assert.strictEqual(r.micro.ok, false);
assert.ok(r.sasuMix.net >= r.sasu.net - 1 && r.eurlMix.net >= r.eurl.net - 1, 'le mix optimal ne peut pas faire moins bien');
const cdi = c.equivalentCDI(r.sasu.net, { couple: false, enfants: 0 }); assert.ok(cdi > r.sasu.net);
assert.strictEqual(c.trimestres(7212), 4); assert.strictEqual(c.trimestres(1803), 1);
console.log('OK', Math.round(r.portage.net / 12), Math.round(r.sasu.net / 12), Math.round(r.eurl.net / 12), Math.round(r.sasuMix.net / 12), Math.round(cdi));
