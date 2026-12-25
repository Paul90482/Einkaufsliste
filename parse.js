const NUM = String.raw`\d+(?:[.,/]\d+)?`;
const UNIT = 'kg|g|ml|cl|l|liter|stk|stück|pck|pack|packung(?:en)?|päckchen|dosen?|flaschen?|gläser|glas|becher|beutel|tüten?|kisten?|kästen|kasten|bund|netz|tafeln?|rollen?|scheiben?|el|tl';
const FRONT = new RegExp(`^(${NUM})\\s*(?:x|(${UNIT})\\.?)?\\s+(.+)$`, 'i');
const BACK = new RegExp(`^(.+?)\\s+(${NUM})\\s*(?:x|(${UNIT})\\.?)$`, 'i');

// "2 l Milch" oder "Milch 2 l" -> { qty: "2 l", name: "Milch" }
export function parse(text) {
  text = text.trim().replace(/\s+/g, ' ');
  let num, unit, name, m;
  if ((m = text.match(FRONT))) [, num, unit, name] = m;
  else if ((m = text.match(BACK))) [, name, num, unit] = m;
  else return { qty: '', name: text };
  return { qty: unit ? `${num} ${unit}` : num, name };
}

// Frühere Namen passend zur Eingabe, Wortanfang zuerst; die Menge zählt nicht mit
export function suggest(text, known) {
  const query = parse(text).name.toLowerCase();
  if (!query) return [];
  const starts = name => name.toLowerCase().startsWith(query);
  return known.filter(name => name.toLowerCase().includes(query)).sort((a, b) => starts(b) - starts(a)).slice(0, 5);
}
