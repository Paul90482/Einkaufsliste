import { parse, suggest } from './parse.js';
import { CATEGORIES, categorize } from './categories.js';
import { readBackup } from './backup.js';

const $ = id => document.getElementById(id);
const load = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;
const MAIN = 'einkaufen'; // feste ID, damit der Hauptbereich auch umbenannt erkennbar bleibt

let items = load('items', []).map(i => ({ area: MAIN, ...i }));
let areas = load('areas', [{ id: MAIN, name: 'Einkaufen' }, { id: 'getraenke', name: 'Getränke' }, { id: 'baecker', name: 'Bäcker' }]);
let known = load('known', []);
let learned = load('learned', {}); // Korrekturen: Name klein geschrieben -> Kategorie
let meals = load('meals', []); // { name, ingredients: [{ text, area }] }
let open = load('open', MAIN);
let editing, categoryPicked, editingMeal, picked;
if (!localStorage.getItem('known')) items.forEach(i => remember(i.name));

// Zuletzt benutzte Namen zuerst, jeder nur einmal
function remember(name) {
  known = [name, ...known.filter(k => k.toLowerCase() !== name.toLowerCase())];
}

const state = () => ({ items, areas, known, learned, meals, open });

function update() {
  try {
    for (const [key, value] of Object.entries(state())) localStorage.setItem(key, JSON.stringify(value));
  } catch {
    alert('Die Liste konnte nicht gespeichert werden.');
  }
  render();
}

function render() {
  $('areas').replaceChildren(...areas.map(tab), button('+', addArea, 'Bereich hinzufügen'));
  $('deleteArea').hidden = open === MAIN;
  const shown = items.filter(i => i.area === open);
  const todo = shown.filter(i => !i.done);
  const done = shown.filter(i => i.done);
  $('list').replaceChildren(...(open === MAIN
    ? [...CATEGORIES.flatMap(c => group(c, todo.filter(i => categorize(i.name, learned) === c))), ...group('Erledigt', done)]
    : [...todo, ...done].map(row)));
  $('empty').hidden = shown.length > 0;
  $('finish').hidden = !shown.some(i => i.done);
  $('mealList').replaceChildren(...meals.map(mealRow));
  $('noMeals').hidden = meals.length > 0;
  renderSuggestions();
}

function renderSuggestions() {
  const text = $('entry').value;
  $('suggestions').replaceChildren(...suggest(text, known).map(name =>
    button(name, () => { add({ ...parse(text), name }); $('entry').focus(); })));
}

function button(text, onclick, ariaLabel = null) {
  return Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick, ariaLabel });
}

function tab(area) {
  const el = button(area.name, () => { open = area.id; update(); });
  el.ariaPressed = String(area.id === open);
  return el;
}

function addArea() {
  const name = prompt('Name des neuen Bereichs')?.trim();
  if (!name) return;
  open = String(Date.now());
  areas.push({ id: open, name });
  update();
}

function group(title, members) {
  if (!members.length) return [];
  const li = document.createElement('li');
  li.append(Object.assign(document.createElement('h2'), { textContent: title }));
  return [li, ...members.map(row)];
}

function row(item) {
  const check = Object.assign(document.createElement('input'), { type: 'checkbox', checked: item.done });
  check.onchange = () => { item.done = check.checked; update(); };
  const name = Object.assign(document.createElement('span'), { className: 'name', textContent: item.name });
  const qty = Object.assign(document.createElement('span'), { textContent: item.qty });
  const label = document.createElement('label');
  label.classList.toggle('done', item.done);
  label.append(check, name, qty);

  const edit = button('✎', () => openEdit(item), `${item.name} bearbeiten`);
  const del = button('✕', () => { items = items.filter(i => i !== item); update(); }, `${item.name} löschen`);

  const li = document.createElement('li');
  li.append(label, edit, del);
  return li;
}

function areaOptions(selected) {
  return areas.map(a => new Option(a.name, a.id, false, a.id === selected));
}

function openEdit(item) {
  editing = item;
  $('editName').value = item.name;
  $('editQty').value = item.qty;
  $('editArea').replaceChildren(...areaOptions(item.area));
  $('editCategory').replaceChildren(...CATEGORIES.map(c => new Option(c)));
  categoryPicked = false;
  syncCategory();
  $('edit').showModal();
}

// Kategorie folgt dem Namen, bis sie von Hand gewählt wird
function syncCategory() {
  $('editCategoryRow').hidden = $('editArea').value !== MAIN;
  if (!categoryPicked) $('editCategory').value = categorize($('editName').value.trim(), learned);
}

function mealRow(meal) {
  const pick = button(meal.name, () => openPick(meal));
  pick.className = 'meal';
  const edit = button('✎', () => openMealEdit(meal), `${meal.name} bearbeiten`);
  const del = button('✕', () => {
    if (!confirm(`„${meal.name}“ löschen?`)) return;
    meals = meals.filter(m => m !== meal);
    update();
  }, `${meal.name} löschen`);
  const li = document.createElement('li');
  li.append(pick, edit, del);
  return li;
}

function openPick(meal) {
  $('pickTitle').textContent = meal.name;
  picked = new Set(meal.ingredients);
  $('pickList').replaceChildren(...meal.ingredients.map(ingredient => {
    const check = Object.assign(document.createElement('input'), { type: 'checkbox', checked: true });
    check.onchange = () => { check.checked ? picked.add(ingredient) : picked.delete(ingredient); };
    const label = document.createElement('label');
    label.append(check, Object.assign(document.createElement('span'), { className: 'name', textContent: ingredient.text }));
    const li = document.createElement('li');
    li.append(label);
    return li;
  }));
  $('pick').showModal();
}

function openMealEdit(meal) {
  editingMeal = meal;
  $('mealName').value = meal.name;
  $('ingredients').replaceChildren(...meal.ingredients.map(ingredientRow));
  $('mealEdit').showModal();
}

function ingredientRow({ text, area }) {
  const input = Object.assign(document.createElement('input'), { value: text, autocomplete: 'off', placeholder: 'z. B. 500 g Hack', ariaLabel: 'Zutat' });
  input.onkeydown = e => {
    if (e.key !== 'Enter') return;
    e.preventDefault(); // sonst speichert Enter das ganze Essen
    addIngredient();
  };
  const select = Object.assign(document.createElement('select'), { ariaLabel: 'Bereich' });
  select.append(...areaOptions(area));
  const li = document.createElement('li');
  li.append(input, select, button('✕', () => li.remove(), 'Zutat entfernen'));
  return li;
}

function addIngredient() {
  const li = ingredientRow({ text: '', area: MAIN });
  $('ingredients').append(li);
  li.querySelector('input').focus();
}

function add(item) {
  items.push({ ...item, done: false, area: open });
  remember(item.name);
  $('entry').value = '';
  update();
}

$('add').onsubmit = e => {
  e.preventDefault();
  const item = parse($('entry').value);
  if (item.name) add(item);
};
$('entry').oninput = renderSuggestions;

$('editName').oninput = $('editArea').onchange = syncCategory;
$('editCategory').onchange = () => { categoryPicked = true; };

$('edit').onsubmit = e => {
  const name = $('editName').value.trim();
  if (!name) return e.preventDefault();
  Object.assign(editing, { name, qty: $('editQty').value.trim(), area: $('editArea').value });
  if (categoryPicked && editing.area === MAIN) learned[name.toLowerCase()] = $('editCategory').value;
  remember(name);
  update();
};
document.querySelectorAll('.close').forEach(b => { b.onclick = () => b.closest('dialog').close(); });

$('openSettings').onclick = () => $('settings').showModal();
$('theme').value = localStorage.getItem('theme') ?? '';
$('theme').onchange = () => {
  document.documentElement.style.colorScheme = $('theme').value;
  localStorage.setItem('theme', $('theme').value);
};
$('openMeals').onclick = () => $('meals').showModal();
$('newMeal').onclick = () => openMealEdit({ name: '', ingredients: [{ text: '', area: MAIN }] });
$('addIngredient').onclick = addIngredient;

$('mealEdit').onsubmit = e => {
  const name = $('mealName').value.trim();
  if (!name) return e.preventDefault();
  const ingredients = [...$('ingredients').children]
    .map(li => ({ text: li.querySelector('input').value.trim(), area: li.querySelector('select').value }))
    .filter(i => i.text);
  Object.assign(editingMeal, { name, ingredients });
  if (!meals.includes(editingMeal)) meals.push(editingMeal);
  update();
};

$('pick').onsubmit = () => {
  for (const { text, area } of picked) {
    const item = parse(text);
    items.push({ ...item, done: false, area });
    remember(item.name);
  }
  $('meals').close();
  update();
};

$('renameArea').onclick = () => {
  const area = areas.find(a => a.id === open);
  const name = prompt('Neuer Name', area.name)?.trim();
  if (!name) return;
  area.name = name;
  update();
};

$('deleteArea').onclick = () => {
  const { name } = areas.find(a => a.id === open);
  const count = items.filter(i => i.area === open).length;
  if (!confirm(`„${name}“ löschen?${count ? ` Artikel darin, die mitgelöscht werden: ${count}.` : ''}`)) return;
  areas = areas.filter(a => a.id !== open);
  items = items.filter(i => i.area !== open);
  meals.forEach(m => m.ingredients.forEach(i => { if (i.area === open) i.area = MAIN; }));
  open = MAIN;
  update();
};

$('finish').onclick = () => { items = items.filter(i => i.area !== open || !i.done); update(); };

$('save').onclick = async () => {
  const file = new File([JSON.stringify(state())], `einkaufsliste-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' });
  // iPhone: über das Teilen-Menü „In Dateien sichern“, Downloads sind in installierten Web-Apps unzuverlässig
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name !== 'AbortError') alert('Die Sicherung hat nicht geklappt.');
    }
    return;
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

$('restore').onclick = () => $('restoreFile').click();
$('restoreFile').onchange = async () => {
  const [file] = $('restoreFile').files;
  if (!file) return;
  let data;
  try {
    data = readBackup(await file.text(), MAIN);
  } catch {
    alert('Das ist keine gültige Sicherung. Es wurde nichts geändert.');
  }
  $('restoreFile').value = ''; // sonst löst dieselbe Datei kein zweites Mal aus
  if (!data || !confirm('Alle jetzigen Daten durch die Sicherung ersetzen?')) return;
  ({ items, areas, known, learned, meals, open } = data);
  update();
};

render();

navigator.serviceWorker?.register('sw.js');
navigator.serviceWorker?.ready.then(r => r.active.postMessage('refresh'));
