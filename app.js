'use strict';
{
  const KEY = 'depenses-recurrentes';
  // Icône déduite de l'intitulé : la première règle qui correspond l'emporte.
  const ICONS = [
    ['shield', /assur|mutuelle|prevoyance|\b(maif|macif|matmut|axa|maaf|gmf)\b/],
    ['landmark', /impot|taxe|tresor|urssaf|\bcaf\b|banque|bancaire|cotisation/],
    ['credit-card', /credit|\bpret\b|emprunt|carte|paypal|klarna|\balma\b/],
    ['house', /loyer|logement|copropri|syndic|charges|garage|parking/],
    ['droplet', /\beaux?\b|veolia|\bsuez\b/],
    ['flame', /\bgaz\b|chauffage|\bfioul\b/],
    ['zap', /electri|energie|\bedf\b|engie|enercoop|octopus/],
    ['wifi', /internet|\bbox\b|fibre|wifi/],
    ['cloud', /cloud|\bdrive\b|dropbox|google one|stockage|hebergement|microsoft|office|adobe|chatgpt|claude/],
    ['music', /musi|spotify|deezer|tidal|audible|podcast/],
    ['tv', /streaming|video|netflix|disney|canal|prime|youtube|paramount|crunchyroll|cinema|\btele\b|\btv\b/],
    ['gamepad-2', /\bjeux?\b|playstation|xbox|nintendo|\bsteam\b/],
    ['smartphone', /mobile|forfait|telephon|orange|\bsfr\b|\bfree\b|bouygues|sosh|\bred\b/],
    ['dumbbell', /sport|\bgym|fitness|basic.?fit|yoga|piscine|\bclub\b/],
    ['train-front', /navigo|\btrain\b|sncf|metro|\bbus\b|\btram|transport|velo/],
    ['car', /auto|voiture|essence|carburant|peage|\bmoto\b|\bloa\b|\blld\b/],
    ['baby', /creche|nounou|assmat|assistante maternelle|garde|\bbebe\b/],
    ['graduation-cap', /ecole|cantine|cours|scolar|etude|formation|universit/],
    ['heart-pulse', /sante|medecin|pharmacie|dentiste|lentilles|\bpsy|\bkine/],
    ['paw-print', /\bchat\b|\bchien\b|veterinaire|croquettes|animal/],
    ['newspaper', /journal|presse|magazine|le monde|mediapart|liberation|figaro/],
  ];
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const iconOf = name => (ICONS.find(([, re]) => re.test(plain(name))) || ['repeat'])[0];
  // Couleurs des catégories : toutes lisibles avec une icône blanche.
  const COLORS = {
    blue: ['Bleu', '#2563eb'], orange: ['Orange', '#c2560c'], green: ['Vert', '#2e7d32'], pink: ['Rose', '#d12f7a'],
    violet: ['Violet', '#7c3aed'], red: ['Rouge', '#c62828'], teal: ['Turquoise', '#0e7c86'], ochre: ['Ocre', '#8f6400'],
  };
  const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const MONTHS = Array.from({ length: 12 }, (_, m) => new Date(2024, m, 1).toLocaleDateString('fr-FR', { month: 'long' }));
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
  const defaultCats = () => [{ id: 'perso', name: 'Perso', color: 'blue' }, { id: 'pro', name: 'Pro', color: 'orange' }];
  function samples() {
    const t = today();
    const on = (d, shift = 0) => { const x = new Date(t.y, t.m + shift, 1); return iso(x.getFullYear(), x.getMonth(), d); };
    return [
      ['Loyer', 72000, 'monthly', on(5), 'perso'],
      ['Électricité', 6840, 'monthly', on(12), 'perso'],
      ['Box internet', 2999, 'monthly', on(18), 'pro'],
      ['Forfait mobile', 1299, 'monthly', on(26), 'pro'],
      ['Streaming vidéo', 1349, 'monthly', on(8), 'perso'],
      ['Streaming musique', 1112, 'monthly', on(28), 'perso'],
      ['Salle de sport', 2990, 'monthly', on(3), 'perso'],
      ['Assurance auto', 4730, 'monthly', on(10), 'perso'],
      ['Assurance habitation', 18600, 'yearly', on(15, 2), 'perso'],
      ['Eau', 5400, 'quarterly', on(20, 1), 'perso'],
    ].map(([name, cents, freq, date, catId]) => ({ id: newId(), name, cents, freq, date, catId, demo: true }));
  }
  // Données d'avant les catégories : on propose les deux premières, sans toucher aux dépenses.
  function cleanCats(list) {
    if (!Array.isArray(list)) return defaultCats();
    return list.filter(c => c && typeof c.id === 'string' && c.id && typeof c.name === 'string' && c.name.trim())
      .map(c => ({ id: c.id, name: c.name.trim().slice(0, 24), color: Object.hasOwn(COLORS, c.color) ? c.color : 'blue' }));
  }
  // Ne garde que des dépenses bien formées.
  function clean(list, cats) {
    if (!Array.isArray(list)) return null;
    return list.filter(x => x && typeof x.name === 'string' && x.name.trim() && Number.isSafeInteger(x.cents) && x.cents > 0
      && Object.hasOwn(FREQS, x.freq) && typeof x.date === 'string' && validDate(x.date))
      .map(x => ({
        id: typeof x.id === 'string' && x.id ? x.id : newId(), name: x.name.trim().slice(0, 60), cents: x.cents, freq: x.freq,
        date: x.date, ...(cats.some(c => c.id === x.catId) && { catId: x.catId }), ...(x.demo === true && { demo: true }),
      }));
  }
  let canSave = true;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch { canSave = false; }
    if (raw === null) return { items: samples(), cats: defaultCats(), sort: 'date', view: 'list' };
    try {
      const s = JSON.parse(raw), cats = cleanCats(s.cats), items = clean(s.items, cats);
      if (items) return { items, cats, sort: ['date', 'amount', 'name'].includes(s.sort) ? s.sort : 'date', view: s.view === 'calendar' ? 'calendar' : 'list' };
    } catch { /* contenu illisible : mis de côté ci-dessous */ }
    try { localStorage.setItem(KEY + '-illisible', raw); } catch { /* rien à faire */ }
    return { items: [], cats: defaultCats(), sort: 'date', view: 'list' };
  }
  const state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state })); canSave = true; }
    catch { canSave = false; }
    return canSave;
  }

  /* ---------- Affichage ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let view = today(), picked = null, filter = null; // filter : null, 'none' ou l'identifiant d'une catégorie
  const catOf = x => state.cats.find(c => c.id === x.catId);
  const shown = () => !filter ? state.items : state.items.filter(x => filter === 'none' ? !catOf(x) : x.catId === filter);
  const paint = (node, c) => { if (c) node.style.setProperty('--cat', COLORS[c.color][1]); return node; };
  function chip(label, c, id, on) {
    const b = el('button', 'chip'); b.type = 'button'; b.dataset.cat = id; b.setAttribute('aria-pressed', String(on));
    if (c) b.append(paint(el('i', 'dot'), c));
    b.append(el('span', '', label)); return b;
  }
  const byName = (a, b) => a.name.localeCompare(b.name, 'fr');

  function relative(n, t) {
    const k = dayNum(n.y, n.m, n.d) - dayNum(t.y, t.m, t.d);
    if (k === 0) return 'Aujourd’hui';
    if (k === 1) return 'Demain';
    const date = new Date(n.y, n.m, n.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(k > 330 && { year: 'numeric' }) });
    return k <= 7 ? `Dans ${k} jours` : `Le ${date}`;
  }

  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use');
    svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + name); svg.append(use); return svg;
  }
  // Prix avec des centimes plus discrets.
  function price(c) {
    const m = money(c), i = m.search(/[,\s\u00a0\u202f](?=\d\d\s*€$|€$)/), p = el('span', 'a');
    if (i < 0) p.textContent = m; else p.append(m.slice(0, i), el('small', '', m.slice(i)));
    return p;
  }
  // Une ligne : icône, intitulé, prix, détail discret. La toucher ouvre le formulaire.
  function row(x, when, soon) {
    const li = el('li'), b = el('button'), mark = el('span', 'mark'), detail = el('span', 'd'), c = catOf(x);
    mark.append(icon(iconOf(x.name)));
    if (c) { paint(mark, c).classList.add('has'); detail.append(el('b', '', c.name)); }
    if (c && when) detail.append(' · ');
    if (when) detail.append(el('span', soon ? 'soon' : '', when));
    b.type = 'button'; b.dataset.id = x.id; b.title = 'Modifier';
    b.append(mark, el('span', 'n', x.name), price(x.cents), detail, el('span', 'f', FREQS[x.freq].short));
    li.append(b); return li;
  }

  function render() {
    const t = today();
    if (filter === 'none' ? state.items.every(catOf) : !state.cats.some(c => c.id === filter)) filter = null;
    const items = shown();
    const total = items.reduce((s, x) => s + yearly(x), 0);
    $('avg').textContent = round(total / 12);
    $('year').textContent = items.length ? `${round(total)} par an` : 'Rien d’enregistré';
    $('demo').hidden = !state.items.some(x => x.demo);
    const isCal = state.view === 'calendar';
    $('calendar').hidden = !isCal; $('all').hidden = isCal;
    for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
    renderFilter();
    renderMonth(t);
    renderList(t);
  }

  function renderFilter() {
    const manage = el('button', 'chip manage', 'Gérer'); manage.type = 'button'; manage.setAttribute('aria-label', 'Gérer les catégories');
    const some = state.items.some(catOf), none = some && !state.items.every(catOf);
    $('filter').replaceChildren(chip('Tout', null, '', !filter), ...state.cats.map(c => chip(c.name, c, c.id, filter === c.id)),
      ...(none ? [chip('Sans catégorie', null, 'none', filter === 'none')] : []), manage);
  }

  function renderMonth(t) {
    const { y, m } = view, n = daysIn(y, m), days = Array.from({ length: n + 1 }, () => []);
    for (const x of shown()) for (const d of daysOf(x, y, m)) days[d].push(x);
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
        const here = state.cats.filter(k => days[d].some(x => x.catId === k.id)), dots = el('em');
        dots.append(...here.slice(0, 4).map(k => paint(el('i', 'dot'), k))); c.append(dots);
        c.setAttribute('aria-label', [`${d} ${title}`, money(sums[d]), ...here.map(k => k.name)].join(', '));
        c.setAttribute('aria-pressed', String(picked === d));
      }
      cells.push(c);
    }
    $('cal').replaceChildren(...cells);

    if (picked && !sums[picked]) picked = null;
    $('day-title').textContent = picked ? new Date(y, m, picked).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      : sum ? 'Touchez un jour coloré pour voir le détail.' : '';
    $('day-title').className = picked ? '' : 'help';
    $('day').replaceChildren(...(picked ? days[picked].sort(byName).map(x => row(x, '')) : []));
  }

  function renderList(t) {
    const rows = shown().map(x => { const n = nextDate(x, t); return { x, n, k: dayNum(n.y, n.m, n.d) }; });
    const sort = state.sort, now = dayNum(t.y, t.m, t.d);
    rows.sort((a, b) => (sort === 'amount' ? yearly(b.x) - yearly(a.x) : sort === 'date' ? a.k - b.k : 0) || byName(a.x, b.x));
    $('sort').value = sort;
    $('list').replaceChildren(...rows.map(({ x, n, k }) => row(x, relative(n, t), k - now <= 7)));
    $('empty').hidden = rows.length > 0;
    $('empty').textContent = filter ? 'Aucune dépense dans cette catégorie.' : 'Aucune dépense pour l’instant. Ajoutez un loyer, un abonnement ou une assurance.';
    $('sort').parentElement.hidden = rows.length < 2;
  }

  /* ---------- Message avec annulation ---------- */
  let timer, before;
  function toast(text, previous) {
    before = previous; $('undo').textContent = 'Annuler'; $('undo').hidden = !previous;
    $('toast-text').textContent = text; $('toast').hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { $('toast').hidden = true; }, 8000);
  }
  function change(items, text, cats = state.cats) {
    const previous = { items: state.items, cats: state.cats }; Object.assign(state, { items, cats });
    const ok = save(); render();
    if (ok) toast(text, previous); else failed();
  }
  // L'appareil a refusé l'enregistrement : la modification reste à l'écran, on propose de réessayer.
  function failed() {
    toast('Pas encore enregistré. Votre téléphone manque peut-être de place.', true);
    clearTimeout(timer); $('undo').textContent = 'Réessayer';
  }
  $('undo').onclick = () => {
    if (before === true) { if (save()) toast('C’est enregistré'); else failed(); return; }
    Object.assign(state, before); save(); render(); $('toast').hidden = true;
  };

  // Le titre reçoit le focus à l'ouverture : aucun champ n'est sélectionné, le clavier reste fermé.
  function open(id) { const d = $(id); d.showModal(); d.querySelector('h2').focus({ preventScroll: true }); d.scrollTop = 0; }

  /* ---------- Ajout, modification, suppression ---------- */
  let editing = null;
  $('f-freq').append(...Object.entries(FREQS).map(([k, f]) => new Option(f.label, k)));
  $('f-month').append(...MONTHS.map((n, i) => new Option(n, i)));
  const dayName = d => d === 1 ? '1er' : String(d);
  // Jours proposés selon la récurrence : jours de la semaine, ou jours du mois.
  function fields(day, month) {
    const f = FREQS[$('f-freq').value], several = f.m > 1;
    if (month !== undefined) $('f-month').value = month;
    $('month-field').hidden = !several;
    $('f-month-label').textContent = f.m === 12 ? 'Mois' : 'Un des mois';
    const n = f.m === 12 ? daysIn(2024, Number($('f-month').value)) : 31;
    $('f-day').replaceChildren(...(f.w ? DAYS.map((x, i) => new Option(x, i)) : Array.from({ length: n }, (_, i) => new Option(dayName(i + 1), i + 1))));
    $('f-day').value = f.w ? day : Math.min(day, n);
  }
  const weekday = d => (new Date(d.y, d.m, d.d).getDay() + 6) % 7;
  // Date de référence enregistrée, à partir du jour et du mois choisis.
  function anchor() {
    const f = FREQS[$('f-freq').value], day = Number($('f-day').value), t = today();
    if (f.w) { const d = new Date(t.y, t.m, t.d + (day - weekday(t) + 7) % 7); return iso(d.getFullYear(), d.getMonth(), d.getDate()); }
    let m = f.m === 1 ? 0 : Number($('f-month').value);
    // Le 31 d'un trimestre doit s'ancrer sur un mois qui a 31 jours, sinon il serait raccourci partout.
    for (let i = 0; i < 12 / f.m && daysIn(2024, m) < day; i++) m = (m + f.m) % 12;
    return iso(2024, m, Math.min(day, daysIn(2024, m)));
  }
  let was = '';
  $('f-freq').onchange = () => {
    const f = FREQS[$('f-freq').value], t = today(), kind = f.w ? 'w' : 'm';
    fields(kind === was ? Number($('f-day').value) : f.w ? weekday(t) : t.d); was = kind;
  };
  $('f-month').onchange = () => fields(Number($('f-day').value));
  // Accepte « 29,99 », « 1 250 » ou « 29.99 € ».
  function cents(s) {
    const v = s.replace(/[\s€]/g, '').replace(',', '.');
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return null;
    return Math.round(Number(v) * 100) || null;
  }
  function explain(node, title, text) { node.replaceChildren(...(title ? [el('strong', '', title), el('span', '', text)] : [])); }
  function flag(id, title, text) {
    for (const i of ['f-name', 'f-amount']) $(i).setAttribute('aria-invalid', String(i === id));
    explain($('error'), title, text);
    if (id) $(id).after($('error'));
    if (id) $(id).focus();
  }
  let chosen = null; // catégorie choisie dans le formulaire
  function renderChoice() {
    const add = el('button', 'chip manage', 'Nouvelle'); add.type = 'button'; add.setAttribute('aria-label', 'Nouvelle catégorie');
    $('f-cat').replaceChildren(...state.cats.map(c => chip(c.name, c, c.id, chosen === c.id)), add);
  }
  $('f-cat').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cat === undefined) return editCat(null);
    const id = b.dataset.cat; chosen = chosen === id ? null : id; renderChoice();
    [...$('f-cat').children].find(x => x.dataset.cat === id)?.focus();
  };
  function edit(item) {
    const t = today(); editing = item ? item.id : null;
    $('editor-title').textContent = item ? 'Modifier la dépense' : 'Nouvelle dépense';
    $('f-name').value = item ? item.name : '';
    $('f-amount').value = item ? (item.cents / 100).toFixed(item.cents % 100 ? 2 : 0).replace('.', ',') : '';
    $('f-freq').value = item ? item.freq : 'monthly';
    const weekly = item && FREQS[item.freq].w, a = item ? parse(item.date) : t;
    was = weekly ? 'w' : 'm';
    fields(weekly ? weekday(a) : a.d, item && !weekly ? nextDate(item, t).m : t.m);
    chosen = item ? catOf(item)?.id || null : state.cats.some(c => c.id === filter) ? filter : null;
    renderChoice();
    $('delete').hidden = !item;
    flag(); open('editor');
  }
  $('add').onclick = () => edit();
  $('cancel').onclick = () => $('editor').close();
  $('list').onclick = $('day').onclick = e => { const b = e.target.closest('button'); if (b) edit(state.items.find(x => x.id === b.dataset.id)); };
  $('form').onsubmit = e => {
    e.preventDefault();
    const name = $('f-name').value.trim(), amount = cents($('f-amount').value), freq = $('f-freq').value;
    if (!name) return flag('f-name', 'Il manque l’intitulé', 'Un mot suffit pour la reconnaître, par exemple Loyer.');
    if (!amount) return flag('f-amount', $('f-amount').value.trim() ? 'Ce prix n’est pas lisible' : 'Il manque le prix', 'Écrivez un montant comme 29,99.');
    const item = { id: editing || newId(), name, cents: amount, freq, date: anchor(), ...(chosen && { catId: chosen }) };
    if (filter && filter !== (chosen || 'none')) filter = null; // la dépense enregistrée reste visible
    $('editor').close();
    change(editing ? state.items.map(x => x.id === editing ? item : x) : [...state.items, item], editing ? `${name} : modifié` : `${name} : ajouté`);
    navigator.storage?.persist?.().catch(() => {});
  };
  $('delete').onclick = () => {
    const x = state.items.find(i => i.id === editing);
    $('editor').close(); change(state.items.filter(i => i !== x), `${x.name} : supprimé`);
  };
  $('clear-demo').onclick = () => change(state.items.filter(x => !x.demo), 'Exemples effacés');

  /* ---------- Catégories ---------- */
  let editingCat = null, color = 'blue';
  $('c-color').append(...Object.entries(COLORS).map(([k, [label, hex]]) => {
    const b = el('button'); b.type = 'button'; b.dataset.color = k; b.setAttribute('aria-label', label); b.style.setProperty('--cat', hex); return b;
  }));
  function pickColor(k) { color = k; for (const b of $('c-color').children) b.setAttribute('aria-pressed', String(b.dataset.color === k)); }
  $('c-color').onclick = e => { const b = e.target.closest('button'); if (b) pickColor(b.dataset.color); };
  function renderCats() {
    $('cats-list').replaceChildren(...state.cats.map(c => {
      const li = el('li'), b = el('button'), n = state.items.filter(x => x.catId === c.id).length;
      b.type = 'button'; b.dataset.cat = c.id; b.title = 'Modifier';
      b.append(paint(el('i', 'dot'), c), el('span', '', c.name), el('span', 'help', `${n} dépense${n > 1 ? 's' : ''}`)); li.append(b); return li;
    }));
    $('cats-empty').hidden = state.cats.length > 0;
  }
  function catError(title, text) { explain($('cat-error'), title, text); $('c-name').after($('cat-error')); $('c-name').setAttribute('aria-invalid', String(!!title)); if (title) $('c-name').focus(); }
  function editCat(c) {
    editingCat = c ? c.id : null;
    $('cat-title').textContent = c ? 'Modifier la catégorie' : 'Nouvelle catégorie';
    $('c-name').value = c ? c.name : '';
    pickColor(c ? c.color : Object.keys(COLORS).find(k => !state.cats.some(x => x.color === k)) || 'blue');
    $('cat-delete').hidden = !c;
    catError(''); open('cat-editor');
  }
  function catsChanged() { renderCats(); if ($('editor').open) renderChoice(); }
  $('filter').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cat === undefined) { renderCats(); return open('cats'); }
    const id = b.dataset.cat; filter = id && filter !== id ? id : null; picked = null; render();
    [...$('filter').children].find(x => x.dataset.cat === id)?.focus();
  };
  $('cats-list').onclick = e => { const b = e.target.closest('button'); if (b) editCat(state.cats.find(c => c.id === b.dataset.cat)); };
  $('cat-add').onclick = () => editCat(null);
  $('cats-close').onclick = () => $('cats').close();
  $('cat-cancel').onclick = () => $('cat-editor').close();
  $('cat-form').onsubmit = e => {
    e.preventDefault();
    const name = $('c-name').value.trim();
    if (!name) return catError('Il manque le nom', 'Par exemple Maison ou Loisirs.');
    if (state.cats.some(c => c.id !== editingCat && plain(c.name) === plain(name))) return catError('Vous avez déjà cette catégorie', 'Choisissez un autre nom pour les distinguer.');
    const c = { id: editingCat || newId(), name, color };
    $('cat-editor').close();
    if (!editingCat && $('editor').open) chosen = c.id;
    change(state.items, `${name} : ${editingCat ? 'catégorie modifiée' : 'catégorie créée'}`, editingCat ? state.cats.map(x => x.id === c.id ? c : x) : [...state.cats, c]);
    catsChanged();
  };
  // Supprimer une catégorie garde ses dépenses, qui passent sans catégorie.
  $('cat-delete').onclick = () => {
    const c = state.cats.find(x => x.id === editingCat);
    $('cat-editor').close();
    change(state.items.map(x => { if (x.catId !== c.id) return x; const { catId, ...rest } = x; return rest; }), `${c.name} : catégorie supprimée`, state.cats.filter(x => x !== c));
    catsChanged();
  };

  /* ---------- Navigation ---------- */
  const move = k => { const d = new Date(view.y, view.m + k, 1); view = { y: d.getFullYear(), m: d.getMonth() }; picked = null; renderMonth(today()); };
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('cal').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = Number(b.dataset.day); picked = picked === d ? null : d; renderMonth(today());
    $('cal').querySelector(`[data-day="${d}"]`)?.focus();
  };
  for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => { state.view = b.dataset.view; save(); render(); };
  $('sort').onchange = e => { state.sort = e.target.value; save(); render(); };

  /* ---------- Démarrage ---------- */
  const network = () => { $('net').hidden = navigator.onLine; };
  addEventListener('online', network); addEventListener('offline', network); network();
  // Sans cet écouteur, Safari sur iPhone n'affiche pas l'état « appuyé » des boutons.
  document.addEventListener('touchstart', () => {}, { passive: true });
  let last = JSON.stringify(today());
  document.addEventListener('visibilitychange', () => {
    const d = JSON.stringify(today());
    if (!document.hidden && d !== last) { last = d; view = today(); picked = null; render(); }
  });
  // Une autre fenêtre de l'application a modifié les données.
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { Object.assign(state, load()); render(); } });
  render();
  if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
    const sw = navigator.serviceWorker, updating = !!sw.controller;
    // Nouvelle version prête : on recharge, sauf pendant une saisie.
    sw.addEventListener('controllerchange', () => { if (updating && !document.querySelector('dialog[open]')) location.reload(); });
    sw.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline').textContent = 'Prête à fonctionner sans connexion.'; });
  }
}
