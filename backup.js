import { CATEGORIES } from './categories.js';

const isText = v => typeof v === 'string';
const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const isList = (v, check) => Array.isArray(v) && v.every(e => check(e));

// Liest eine Sicherungsdatei; wirft bei allem, womit die App nicht starten oder Einträge nicht zeigen könnte
export function readBackup(text, main) {
  const data = JSON.parse(text);
  const isArea = id => data.areas.some(a => a.id === id);
  const ok = isObject(data)
    && isList(data.areas, a => isObject(a) && isText(a.id) && isText(a.name))
    && isArea(main) && isArea(data.open)
    && isList(data.items, i => isObject(i) && isText(i.name) && isText(i.qty) && typeof i.done === 'boolean' && isArea(i.area))
    && isList(data.known, isText)
    && isObject(data.learned) && Object.values(data.learned).every(c => CATEGORIES.includes(c))
    && isList(data.meals, m => isObject(m) && isText(m.name)
      && isList(m.ingredients, i => isObject(i) && isText(i.text) && isArea(i.area)));
  if (!ok) throw new Error('Keine gültige Sicherung');
  return data;
}
