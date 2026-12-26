const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const input = $('input');
const area = $('select');
const key = 'mysuru-bookmarks-v1';
let category = 'All';
let saved = new Set();
let persistent = true;

try {
  const ids = JSON.parse(localStorage.getItem(key) || '[]');
  saved = new Set(places.filter(place => ids.includes(place.id)).map(place => place.id));
} catch {
  persistent = false;
}

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));

const types = {All:'layout-grid', Food:'food', 'Cafés':'coffee', Nature:'leaf', Heritage:'landmark', 'Art & culture':'palette', Birding:'bird'};
$('#categories').innerHTML = Object.entries(types).map(([name, symbol]) =>
  `<button data-category="${name}">${icon(symbol)}${name}</button>`).join('');

function bookmark(place) {
  return `<button class="save" data-save="${place.id}" aria-pressed="${saved.has(place.id)}"
    aria-label="Save ${place.name}">${icon('bookmark')}</button>`;
}

function number(p) {
  return String(places.indexOf(p) + 1).padStart(2, '0');
}

function cards(items) {
  return items.map(p => `<article>
    <div class="photo">${p.example ? '<span class="example">Dish example</span>' : ''}<img loading="lazy" src="assets/${p.id}.webp" alt="${p.alt}">
      <span class="tag" data-type="${p.type}">${p.type}</span>
    </div>
    ${bookmark(p)}
    <div class="where"><span>№ ${number(p)}</span>${p.area}</div>
    <h3><button data-place="${p.id}">${p.name}${icon('arrow-up-right')}</button></h3>
    <p>${p.note}</p>
  </article>`).join('');
}

let matches = [];
let sequence = [];
let current;
let returnToSaved = false;

function normalize(term) {
  return term.toLowerCase().normalize('NFD').replaceAll('mysore','mysuru').replace(/[^a-z0-9]/g,'');
}
function render() {
  const terms = input.value.trim().split(/\s+/).map(normalize);
  const results = places.filter(p => {
    if (category !== 'All' && p.type !== category) return false;
    if (area.value !== 'any' && (area.value === 'city') !== !!p.city) return false;
    const text = normalize([p.name,p.area,p.type,p.map,p.note,p.detail,p.city?'Mysuru':'day trip'].join(' '));
    return terms.every(term => text.includes(term));
  });
  document.querySelectorAll('[data-category]').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.category === category));
  $('#heading').textContent = input.value.trim() ? 'Results' : 'Place index';
  const count = document.createElement('sup');
  count.textContent = results.length;
  $('#heading').append(count);
  $('#status').textContent = results.length + (results.length === 1 ? ' place' : ' places') + ' found';
  matches = results;
  $('#grid').innerHTML = cards(results) || '<div class="empty">No places match your search or filters.<button id="reset">Clear all filters</button></div>';
}

function show(content, mode) {
  dialog.className = mode;
  dialog.innerHTML = `<button id="close" aria-label="Close">${icon('x')}</button>` + content;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('#close').focus({preventScroll:true});
}

function collection() {
  const items = places.filter(p => saved.has(p.id));
  show(`<h2 id="title">Saved places</h2><p>${persistent ? 'Stored in this browser.' : 'Storage unavailable. Saves last until you refresh.'}</p>
    <div class="grid">${cards(items) || '<div class="empty">Tap the bookmark on a place to save it here.<button id="browse">Explore places</button></div>'}</div>`, 'collection');
}

function openPlace(p, fromSaved = false, items = places) {
  sequence = fromSaved ? places.filter(item => saved.has(item.id)) : items;
  returnToSaved = fromSaved;
  if (!location.hash.startsWith('#place-')) history.pushState({place:true}, '', '#place-' + p.id);
  details(p);
}

function details(p) {
  current = p;
  history.replaceState(history.state, '', '#place-' + p.id);
  const index = sequence.indexOf(p);
  const credit = credits[p.id];
  const maps = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent([p.map || p.name,p.area,'Karnataka','India'].join(', '));
  const cc0 = credit.license === 'CC0';
  const license = cc0 ? 'publicdomain/zero/1.0' : 'licenses/' + credit.license;
  const label = credit.url ? '' : cc0 ? 'CC0' : 'CC ' + credit.license.replace('/',' ').toUpperCase();
  show(`<div class="spread">
    <div class="plate"><img class="cover" src="assets/${p.id}.webp" alt="${p.alt}">
      <span class="tag" data-type="${p.type}">${p.type}</span>
    </div>
    <div class="body">
      ${returnToSaved ? '<button id="back">← Saved places</button>' : ''}
      <div class="meta"><span>№ ${number(p)}</span> ${p.area} · ${p.city ? "Mysuru" : "Day trip"}</div>
      <h2 id="title">${p.name}</h2>
      <p>${p.detail}</p><aside><strong>Field note</strong> ${p.tip}</aside>
      <div class="actions"><a class="primary" href="${maps}" target="_blank" rel="noopener">Open in Google Maps ${icon('arrow-up-right')}</a>${bookmark(p)}</div>
      <small>${p.example ? 'Illustrative food photo, not taken at this venue. ' : ''}${p.gallery ? `<a href="${p.gallery}" target="_blank" rel="noopener">Venue photos</a> · ` : ""}<a href="${p.source}" target="_blank" rel="noopener">Reading source</a> · ${credit.url ? `Photo via <a href="${credit.url}" target="_blank" rel="noopener">${credit.author}</a>` : `Photo by <a href="https://commons.wikimedia.org/wiki/File:${credit.file}" target="_blank" rel="noopener">${credit.author}</a>
      (<a href="https://creativecommons.org/${license}/" target="_blank" rel="noopener">${label}</a>, cropped to fit)`}</small>
    </div>
    </div>
    ${sequence.length > 1 ? `<div class="turn">
      <button data-step="-1">← Previous</button>
      <span>${index + 1} / ${sequence.length}</span>
      <button data-step="1">Next place →</button>
    </div>` : ''}`, 'detail');
}

function updateSaved() {
  $('#count').textContent = saved.size || '';
  document.querySelectorAll('[data-save]').forEach(b =>
    b.setAttribute('aria-pressed',saved.has(Number(b.dataset.save))));
}

function browse() {
  $('#heading').focus({preventScroll:true});
  $('#places').scrollIntoView();
}
function reset() {
  input.value = '';
  category = 'All';
  area.value = 'any';
  render();
  browse();
}

$('form').onsubmit = event => { event.preventDefault(); render(); browse(); };
input.oninput = render;
$('#find').onclick = () => {
  $('#places').scrollIntoView();
  input.focus({preventScroll:true});
};
let remaining = [];
$('#shuffle').onclick = () => {
  if (!remaining.length) remaining = [...places];
  const [pick] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
  openPlace(pick);
};
area.onchange = render;
$('#saved').onclick = collection;
$('#top').onclick = () => { $('.brand').focus(); window.scrollTo(0,0); };
$('#about').onclick = () => show(`<div class="body">
  <h2 id="title">Mysuru Unexplored</h2>
  <p>A small, independent guide to Mysuru and the surrounding towns. Start with a walk in the city or choose Day trips for places further out.</p>
  <p>Each entry links to the source behind it. Check local access and opening times before setting out, especially at working institutions and places of worship.</p>
  <p>Food photos illustrate the order. Follow the venue links for on-site photos. All listings credit Wikimedia Commons photographers. The cover uses <a href="https://commons.wikimedia.org/wiki/File:Mysore_Palace_Morning.jpg" target="_blank" rel="noopener">Mysore Palace Morning</a> by Muhammad Mahdi Karim. The cropped monochrome version is available under the same <a href="https://artlibre.org/licence/lal/en/" target="_blank" rel="noopener">Free Art License</a>.</p></div>`, 'about');

document.addEventListener('click', event => {
  if (event.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  }
  const b = event.target.closest('button');
  if (!b) return;
  if (b.id === 'close') dialog.close();
  if (b.id === 'back') {
    history.replaceState(null, '', '#places');
    collection();
  }
  if (b.dataset.step) {
    const at = sequence.indexOf(current);
    details(sequence[(at + Number(b.dataset.step) + sequence.length) % sequence.length]);
    dialog.querySelector('[data-step="' + b.dataset.step + '"]').focus({preventScroll:true});
  }
  if (b.id === 'reset' || b.id === 'browse') { dialog.close(); reset(); }
  if (b.dataset.category) { category = b.dataset.category; render(); }
  if (b.dataset.place) openPlace(places.find(p => p.id === Number(b.dataset.place)), dialog.open, matches);
  if (b.dataset.save) {
    const id = Number(b.dataset.save);
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try { localStorage.setItem(key, JSON.stringify([...saved])); }
    catch { persistent = false; }
    updateSaved();
    if (dialog.open && dialog.classList.contains('collection')) collection();
  }
});
render();
updateSaved();



function route() {
  const p = places.find(item => location.hash === '#place-' + item.id);
  if (p) openPlace(p);
  else if (dialog.open) dialog.close();
}
dialog.addEventListener('close', () => {
  if (location.hash.startsWith('#place-')) {
    if (history.state?.place) history.back();
    else history.replaceState(null, '', location.pathname + location.search);
  }
});
window.addEventListener('hashchange', route);
route();
