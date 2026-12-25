import assert from 'node:assert';
import { parse, suggest } from './parse.js';
import { CATEGORIES, categorize } from './categories.js';
import { readBackup } from './backup.js';

for (const [text, qty, name] of [
  ['Milch', '', 'Milch'],
  ['2 l Milch', '2 l', 'Milch'],
  ['500g Hackfleisch', '500 g', 'Hackfleisch'],
  ['1,5 L Cola', '1,5 L', 'Cola'],
  ['3 Äpfel', '3', 'Äpfel'],
  ['2 Gurken', '2', 'Gurken'],
  ['2x Joghurt', '2', 'Joghurt'],
  ['2 Dosen gehackte Tomaten', '2 Dosen', 'gehackte Tomaten'],
  ['Milch 2 l', '2 l', 'Milch'],
  ['Milch 1,5%', '', 'Milch 1,5%'],
  ['7up', '', '7up'],
  ['  rote   Zwiebeln ', '', 'rote Zwiebeln'],
]) assert.deepStrictEqual(parse(text), { qty, name }, text);

const known = ['Hafermilch', 'Brot', 'Milch', 'Milchreis'];
assert.deepStrictEqual(suggest('2 l mi', known), ['Milch', 'Milchreis', 'Hafermilch']);
assert.deepStrictEqual(suggest('  ', known), []);
assert.deepStrictEqual(suggest('Käse', known), []);

for (const [name, category] of [
  ['Äpfel', 'Obst & Gemüse'], ['rote Zwiebeln', 'Obst & Gemüse'], ['Rucola', 'Obst & Gemüse'], ['Eisbergsalat', 'Obst & Gemüse'],
  ['Vollkornbrot', 'Brot'],
  ['Milch 1,5%', 'Kühlregal'], ['Hafermilch', 'Kühlregal'], ['Eier', 'Kühlregal'], ['Ei', 'Kühlregal'],
  ['Hackfleisch', 'Fleisch'], ['Schwein', 'Fleisch'],
  ['Milchreis', 'Vorräte'], ['gehackte Tomaten', 'Vorräte'], ['Kokosmilch', 'Vorräte'], ['Olivenöl', 'Vorräte'],
  ['Butterkekse', 'Süßes & Snacks'],
  ['Vanilleeis', 'Tiefkühl'], ['TK-Erbsen', 'Tiefkühl'], ['Tiefkühlgemüse', 'Tiefkühl'],
  ['Apfelsaft', 'Getränke'], ['Eistee', 'Getränke'],
  ['Klopapier', 'Drogerie & Haushalt'], ['Glühbirnen', 'Drogerie & Haushalt'],
  ['Brei', 'Sonstiges'], ['Geschenk', 'Sonstiges'], ['constructor', 'Sonstiges'],
]) assert.strictEqual(categorize(name, {}), category, name);
assert.strictEqual(categorize('Milch', { milch: 'Getränke' }), 'Getränke');
assert.strictEqual(CATEGORIES.length, 10);

const backup = {
  items: [{ name: 'Milch', qty: '2 l', done: false, area: 'einkaufen' }], areas: [{ id: 'einkaufen', name: 'Einkaufen' }],
  known: ['Milch'], learned: { milch: 'Getränke' }, open: 'einkaufen',
  meals: [{ name: 'Chili', ingredients: [{ text: '500 g Hack', area: 'einkaufen' }] }],
};
const read = change => readBackup(JSON.stringify({ ...backup, ...change }), 'einkaufen');
assert.deepStrictEqual(read({}), backup);
for (const bad of [
  { items: undefined }, { items: [null] }, { items: [{ ...backup.items[0], area: 'weg' }] }, { areas: [] }, { open: 'weg' },
  { known: [1] }, { learned: { milch: 'Quatsch' } }, { meals: [{ name: 'Chili' }] },
]) assert.throws(() => read(bad), undefined, JSON.stringify(bad));
for (const text of ['', 'null', '[]', '{}']) assert.throws(() => readBackup(text, 'einkaufen'));
console.log('ok');
