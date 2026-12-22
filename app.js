'use strict';
{
  const KEY = 'depenses-recurrentes';
  const CATS = ['Logement', 'Énergie', 'Télécom', 'Abonnements', 'Assurances', 'Transport', 'Crédits', 'Impôts', 'Santé', 'Famille', 'Autre'];
  // m : période en mois ; w : période en semaines
  const FREQS = {
    weekly: { label: 'Chaque semaine', short: 'par semaine', w: 1 },
    monthly: { label: 'Chaque mois', short: 'par mois', m: 1 },
    bimonthly: { label: 'Tous les 2 mois', short: 'tous les 2 mois', m: 2 },
    quarterly: { label: 'Chaque trimestre', short: 'par trimestre', m: 3 },
    halfyearly: { label: 'Tous les 6 mois', short: 'tous les 6 mois', m: 6 },
    yearly: { label: 'Chaque année', short: 'par an', m: 12 },
  };
  const $ = id => document.getElementById(id);
  const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  const eur0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const money = c => (c % 100 ? eur : eur0).format(c / 100);
  const round = c => eur0.format(c / 100);

  /* ---------- Dates : toujours locales, au format AAAA-MM-JJ ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d }; };
  const dayNum = (y, m, d) => Math.round(Date.UTC(y, m, d) / 864e5);
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  const today = () => { const t = new Date(); return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() }; };
  const validDate = s => {
    if (!/^\d{4}-\d\d-\d\d$/.test(s)) return false;
    const { y, m, d } = parse(s);
    return y >= 1970 && y <= 2200 && m >= 0 && m < 12 && d >= 1 && d <= daysIn(y, m);
  };

  // Jours du mois (y, m) où la dépense tombe. Le 31 devient le dernier jour des mois courts.
  function daysOf(item, y, m) {
    const a = parse(item.date), f = FREQS[item.freq], last = daysIn(y, m);
    if (f.w) {
      const step = 7 * f.w, first = dayNum(y, m, 1);
      const offset = (((dayNum(a.y, a.m, a.d) - first) % step) + step) % step;
      const out = [];
      for (let d = 1 + offset; d <= last; d += step) out.push(d);
      return out;
    }
    return ((y * 12 + m) - (a.y * 12 + a.m)) % f.m === 0 ? [Math.min(a.d, last)] : [];
  }
  function nextDate(item, from) {
    for (let i = 0; i <= 12; i++) {
      const y = from.y + Math.floor((from.m + i) / 12), m = (from.m + i) % 12;
      const d = daysOf(item, y, m).find(x => i > 0 || x >= from.d);
      if (d) return { y, m, d };
    }
  }
  const yearly = item => { const f = FREQS[item.freq]; return f.w ? item.cents * 52 / f.w : item.cents * 12 / f.m; };

  /* ---------- Données ---------- */
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function samples() {
    const t = today();
    const on = (d, shift = 0) => { const x = new Date(t.y, t.m + shift, 1); return iso(x.getFullYear(), x.getMonth(), d); };
    return [
      ['Loyer', 72000, 'monthly', on(5), 'Logement'],
      ['Électricité', 6840, 'monthly', on(12), 'Énergie'],
      ['Box internet', 2999, 'monthly', on(18), 'Télécom'],
      ['Forfait mobile', 1299, 'monthly', on(26), 'Télécom'],
      ['Streaming vidéo', 1349, 'monthly', on(8), 'Abonnements'],
      ['Streaming musique', 1112, 'monthly', on(28), 'Abonnements'],
      ['Salle de sport', 2990, 'monthly', on(3), 'Santé'],
      ['Assurance auto', 4730, 'monthly', on(10), 'Assurances'],
      ['Assurance habitation', 18600, 'yearly', on(15, 2), 'Assurances'],
      ['Eau', 5400, 'quarterly', on(20, 1), 'Logement'],
    ].map(([name, cents, freq, date, cat]) => ({ id: newId(), name, cents, freq, date, cat, demo: true }));
  }
  // Ne garde que des dépenses bien formées.
  function clean(list) {
    if (!Array.isArray(list)) return null;
    return list.filter(x => x && typeof x.name === 'string' && x.name.trim() && Number.isSafeInteger(x.cents) && x.cents > 0
      && Object.hasOwn(FREQS, x.freq) && typeof x.date === 'string' && validDate(x.date))
      .map(x => ({
        id: typeof x.id === 'string' && x.id ? x.id : newId(), name: x.name.trim().slice(0, 60), cents: x.cents, freq: x.freq,
        date: x.date, cat: CATS.includes(x.cat) ? x.cat : 'Autre', ...(x.demo === true && { demo: true }),
      }));
  }
  let canSave = true;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch { canSave = false; }
    if (raw === null) return { items: samples(), sort: 'date' };
    try {
      const s = JSON.parse(raw), items = clean(s.items);
      if (items) return { items, sort: ['date', 'amount', 'name'].includes(s.sort) ? s.sort : 'date' };
    } catch { /* contenu illisible : mis de côté ci-dessous */ }
    try { localStorage.setItem(KEY + '-illisible', raw); } catch { /* rien à faire */ }
    return { items: [], sort: 'date' };
  }
  const state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state })); canSave = true; }
    catch { canSave = false; }
    return canSave;
  }

  /* ---------- Affichage ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let view = today(), picked = null, cat = null;
  const byName = (a, b) => a.name.localeCompare(b.name, 'fr');

  function relative(n, t) {
    const k = dayNum(n.y, n.m, n.d) - dayNum(t.y, t.m, t.d);
    if (k === 0) return 'Aujourd’hui';
    if (k === 1) return 'Demain';
    const date = new Date(n.y, n.m, n.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(n.y !== t.y && { year: 'numeric' }) });
    return k <= 14 ? `Dans ${k} jours, le ${date}` : `Le ${date}`;
  }

  function render() {
    const t = today(), items = state.items;
    const total = items.reduce((s, x) => s + yearly(x), 0);
    $('avg').textContent = round(total / 12);
    $('year').textContent = items.length ? `${round(total)} par an, ${items.length} dépense${items.length > 1 ? 's' : ''}` : 'Rien d’enregistré';
    $('demo').hidden = !items.some(x => x.demo);
    renderMonth(t);
    renderCats(total);
    renderList(t);
  }

  function renderMonth(t) {
    const { y, m } = view, n = daysIn(y, m), days = Array.from({ length: n + 1 }, () => []);
    for (const x of state.items) for (const d of daysOf(x, y, m)) days[d].push(x);
    const sums = days.map(l => l.reduce((s, x) => s + x.cents, 0)), sum = sums.reduce((a, b) => a + b, 0);
    const title = new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    $('month').textContent = title[0].toUpperCase() + title.slice(1);
    const now = y === t.y && m === t.m, left = sums.slice(t.d).reduce((a, b) => a + b, 0);
    $('month-sum').textContent = !sum ? 'Aucun prélèvement' : now ? (left ? `${money(sum)} ce mois-ci, dont ${money(left)} encore à venir` : `${money(sum)} ce mois-ci, plus rien à venir`) : `${money(sum)} prévus`;

    const cells = [];
    for (let i = (new Date(y, m, 1).getDay() + 6) % 7; i > 0; i--) { const s = el('span'); s.setAttribute('aria-hidden', 'true'); cells.push(s); }
    for (let d = 1; d <= n; d++) {
      const c = el(sums[d] ? 'button' : 'span', '', String(d));
      if (now && d === t.d) c.classList.add('today');
      if (sums[d]) {
        c.type = 'button'; c.dataset.day = d;
        if (now && d < t.d) c.classList.add('past');
        c.append(el('b', '', sums[d] >= 1e6 ? Math.round(sums[d] / 1e5) + ' k€' : round(sums[d]).replace(/\s/g, '')));
        c.setAttribute('aria-label', `${d} ${title}, ${money(sums[d])}`);
        c.setAttribute('aria-pressed', String(picked === d));
      }
      cells.push(c);
    }
    $('cal').replaceChildren(...cells);

    const box = $('day'); box.replaceChildren();
    if (picked && !sums[picked]) picked = null;
    if (picked) {
      box.append(el('h3', '', new Date(y, m, picked).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })));
      for (const x of days[picked]) { const p = el('p'); p.append(el('span', '', x.name), el('span', '', money(x.cents))); box.append(p); }
    } else if (sum) box.append(el('p', 'help', 'Touchez un jour coloré pour voir le détail.'));
  }

  function renderCats(total) {
    const by = new Map();
    for (const x of state.items) by.set(x.cat, (by.get(x.cat) || 0) + yearly(x) / 12);
    if (cat && !by.has(cat)) cat = null;
    const rows = [...by].sort((a, b) => b[1] - a[1]), max = rows[0]?.[1] || 1;
    $('cats-box').hidden = !rows.length;
    $('cats').replaceChildren(...rows.map(([name, v]) => {
      const b = el('button'); b.type = 'button'; b.dataset.cat = name; b.setAttribute('aria-pressed', String(cat === name));
      const bar = el('i'); bar.style.width = v / max * 100 + '%';
      b.append(el('span', '', name), el('span', '', `${round(v)} (${Math.round(v * 1200 / total)} %)`), bar);
      return b;
    }));
  }

  function renderList(t) {
    const f = $('filter'); f.hidden = !cat; f.replaceChildren();
    if (cat) { const b = el('button', '', 'Tout afficher'); b.type = 'button'; b.onclick = () => { cat = null; render(); }; f.append(`${cat} seulement. `, b); }
    const rows = state.items.filter(x => !cat || x.cat === cat).map(x => { const n = nextDate(x, t); return { x, n, k: dayNum(n.y, n.m, n.d) }; });
    const sort = state.sort;
    rows.sort((a, b) => (sort === 'amount' ? yearly(b.x) - yearly(a.x) : sort === 'date' ? a.k - b.k : 0) || byName(a.x, b.x));
    $('sort').value = sort;
    $('list').replaceChildren(...rows.map(({ x, n, k }) => {
      const li = el('li'), b = el('button'); b.type = 'button'; b.dataset.id = x.id;
      b.append(el('span', 'n', x.name), el('span', 'a', money(x.cents)),
        el('span', k - dayNum(t.y, t.m, t.d) <= 7 ? 'd soon' : 'd', relative(n, t)), el('span', 'f', FREQS[x.freq].short));
      li.append(b); return li;
    }));
    $('empty').hidden = state.items.length > 0;
  }

  /* ---------- Message avec annulation ---------- */
  let timer, before;
  function toast(text, previous) {
    before = previous; $('undo').hidden = !previous;
    $('toast-text').textContent = text; $('toast').hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { $('toast').hidden = true; }, 8000);
  }
  function change(items, text) {
    const previous = state.items; state.items = items;
    const ok = save(); render();
    toast(ok ? text : 'Enregistrement impossible sur cet appareil. Cette modification sera perdue à la fermeture.', previous);
  }
  $('undo').onclick = () => { state.items = before; save(); render(); $('toast').hidden = true; };

  /* ---------- Ajout, modification, suppression ---------- */
  let editing = null;
  $('f-freq').append(...Object.entries(FREQS).map(([k, f]) => new Option(f.label, k)));
  $('f-cat').append(...CATS.map(c => new Option(c, c)));
  // Accepte « 29,99 », « 1 250 » ou « 29.99 € ».
  function cents(s) {
    const v = s.replace(/[\s€]/g, '').replace(',', '.');
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return null;
    return Math.round(Number(v) * 100) || null;
  }
  function flag(id, text) {
    for (const i of ['f-name', 'f-amount', 'f-date']) $(i).setAttribute('aria-invalid', String(i === id));
    $('error').textContent = text || '';
    if (id) $(id).focus();
  }
  function edit(item) {
    const t = today(); editing = item ? item.id : null;
    $('editor-title').textContent = item ? 'Modifier la dépense' : 'Nouvelle dépense';
    $('f-name').value = item ? item.name : '';
    $('f-amount').value = item ? (item.cents / 100).toFixed(item.cents % 100 ? 2 : 0).replace('.', ',') : '';
    $('f-freq').value = item ? item.freq : 'monthly';
    $('f-date').value = item ? item.date : iso(t.y, t.m, t.d);
    $('f-cat').value = item ? item.cat : cat || 'Abonnements';
    $('delete').hidden = !item;
    flag(); $('editor').showModal();
  }
  $('add').onclick = () => edit();
  $('cancel').onclick = () => $('editor').close();
  $('list').onclick = e => { const b = e.target.closest('button'); if (b) edit(state.items.find(x => x.id === b.dataset.id)); };
  $('form').onsubmit = e => {
    e.preventDefault();
    const name = $('f-name').value.trim(), amount = cents($('f-amount').value), date = $('f-date').value;
    if (!name) return flag('f-name', 'Donnez un nom à cette dépense.');
    if (!amount) return flag('f-amount', 'Entrez un montant supérieur à zéro, par exemple 29,99.');
    if (!validDate(date)) return flag('f-date', 'Choisissez la date d’un prélèvement.');
    const item = { id: editing || newId(), name, cents: amount, freq: $('f-freq').value, date, cat: $('f-cat').value };
    $('editor').close();
    change(editing ? state.items.map(x => x.id === editing ? item : x) : [...state.items, item], editing ? `${name} : modifié` : `${name} : ajouté`);
    navigator.storage?.persist?.().catch(() => {});
  };
  $('delete').onclick = () => {
    const x = state.items.find(i => i.id === editing);
    $('editor').close(); change(state.items.filter(i => i !== x), `${x.name} : supprimé`);
  };
  $('clear-demo').onclick = () => change(state.items.filter(x => !x.demo), 'Exemples effacés');

  /* ---------- Navigation ---------- */
  const move = k => { const d = new Date(view.y, view.m + k, 1); view = { y: d.getFullYear(), m: d.getMonth() }; picked = null; renderMonth(today()); };
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('cal').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = Number(b.dataset.day); picked = picked === d ? null : d; renderMonth(today());
    $('cal').querySelector(`[data-day="${d}"]`)?.focus();
  };
  $('cats').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = b.dataset.cat; cat = cat === c ? null : c; render();
    [...$('cats').children].find(x => x.dataset.cat === c)?.focus();
  };
  $('sort').onchange = e => { state.sort = e.target.value; save(); render(); };

  /* ---------- Démarrage ---------- */
  let last = JSON.stringify(today());
  document.addEventListener('visibilitychange', () => {
    const d = JSON.stringify(today());
    if (!document.hidden && d !== last) { last = d; view = today(); picked = null; render(); }
  });
  // Une autre fenêtre de l'application a modifié les données.
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { Object.assign(state, load()); render(); } });
  render();
  if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline').textContent = 'Prête à fonctionner sans connexion.'; });
  }
}
