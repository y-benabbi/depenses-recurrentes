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
  // Couleur de l'application : [nom, fond clair, fond sombre, texte posé sur la version sombre].
  const ACCENTS = {
    lagoon: ['Lagon', '#123f42', '#86d3cc', '#0d2523'], blue: ['Bleu', '#1d4ed8', '#8fb6ff', '#0a1f44'], violet: ['Violet', '#5b2bbd', '#c5adff', '#22104a'],
    pink: ['Rose', '#a81d62', '#ff9fc8', '#45092a'], orange: ['Orange', '#a8460a', '#ffb583', '#3d1a03'], graphite: ['Graphite', '#2b2b2b', '#e6e6e6', '#1a1a1a'],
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
  const money = c => (c % 100 && state.prefs.cents ? eur : eur0).format(c / 100);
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
  const PREFS = { theme: 'auto', accent: 'lagoon', period: 'month', cents: true, hide: false, cap: null };
  function cleanPrefs(p) {
    p = p && typeof p === 'object' ? p : {};
    return {
      theme: ['auto', 'light', 'dark'].includes(p.theme) ? p.theme : PREFS.theme, accent: Object.hasOwn(ACCENTS, p.accent) ? p.accent : PREFS.accent,
      period: p.period === 'year' ? 'year' : 'month', cents: p.cents !== false, hide: p.hide === true, cap: Number.isSafeInteger(p.cap) && p.cap > 0 ? p.cap : null,
    };
  }
  let canSave = true;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch { canSave = false; }
    if (raw === null) return { items: samples(), cats: defaultCats(), sort: 'date', view: 'list', prefs: cleanPrefs() };
    try {
      const s = JSON.parse(raw), cats = cleanCats(s.cats), items = clean(s.items, cats);
      if (items) return { items, cats, sort: ['date', 'amount', 'name'].includes(s.sort) ? s.sort : 'date', view: s.view === 'calendar' ? 'calendar' : 'list', prefs: cleanPrefs(s.prefs) };
    } catch { /* contenu illisible : mis de côté ci-dessous */ }
    try { localStorage.setItem(KEY + '-illisible', raw); } catch { /* rien à faire */ }
    return { items: [], cats: defaultCats(), sort: 'date', view: 'list', prefs: cleanPrefs() };
  }
  const state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state })); canSave = true; }
    catch { canSave = false; }
    return canSave;
  }

  /* ---------- Animations ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = 'cubic-bezier(.2,.8,.2,1)', TIME = 340;
  const play = (node, frames, options) => node.animate(frames, { duration: TIME, easing: EASE, fill: 'backwards', ...options });
  const seen = node => node.getClientRects().length > 0;
  const keyOf = node => node.dataset.key || node.id || node;

  // Position, couleurs et contenu des enfants visibles d'un bloc, avant une mise à jour.
  function snapshot(group) {
    if (!group || !seen(group)) return null;
    const box = group.getBoundingClientRect(), kids = new Map();
    for (const node of group.children) {
      if (node.dataset.ghost || !seen(node)) continue;
      const r = node.getBoundingClientRect();
      kids.set(keyOf(node), {
        node, copy: node.dataset.key && node.id ? node.cloneNode(true) : null, x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height,
        parts: parts(node).map(p => { const c = getComputedStyle(p); return { bg: c.backgroundColor, ink: c.color, html: p.innerHTML }; }),
      });
    }
    return { key: keyOf(group), kids };
  }
  // Éléments dont on anime la couleur ou le contenu.
  const parts = node => node.matches('li') ? [...node.querySelectorAll('button > *')] : node.matches('button, span, h2, h3, .month-sum, .sub, .empty') ? [node] : [];

  // Laisse un élément disparu s'effacer là où il était.
  function leave(group, old, slide, delay) {
    const node = old.copy || (old.node.isConnected ? old.node.cloneNode(true) : old.node);
    node.hidden = false; node.inert = true; node.dataset.ghost = '1'; node.setAttribute('aria-hidden', 'true');
    node.style.cssText += `;position:absolute;margin:0;left:${old.x + group.scrollLeft}px;top:${old.y}px;width:${old.w}px;height:${old.h}px;pointer-events:none`;
    group.append(node);
    const x = slide && node.matches('section, #cal') ? -slide * 36 : 0;
    play(node, [{ opacity: 1 }, { opacity: 0, transform: x ? `translateX(${x}px)` : 'scale(.96)' }], { duration: 220, delay }).finished.catch(() => {}).then(() => node.remove());
  }

  // Applique une mise à jour, puis anime ce qui est apparu, parti, déplacé ou modifié.
  function motion(update, groups, { grow = [], slide = 0, delay = 0 } = {}) {
    if (calm.matches || !document.body.animate) return update();
    const before = groups.map(snapshot), sizes = grow.map(g => seen(g) ? g.getBoundingClientRect().height : 0);
    update();
    const after = grow.map(g => seen(g) ? g.offsetHeight : 0);
    grow.forEach((g, i) => { if (sizes[i] && after[i] && Math.abs(sizes[i] - after[i]) > 1) play(g, [{ height: sizes[i] + 'px' }, { height: after[i] + 'px' }], { delay }); });
    groups.forEach((group, i) => {
      const old = before[i]; if (!old || !seen(group) || keyOf(group) !== old.key) return;
      const box = group.getBoundingClientRect();
      const now = [...group.children].filter(n => !n.dataset.ghost && seen(n)).map(n => ({ n, r: n.getBoundingClientRect() }));
      for (const { n, r } of now) {
        const was = old.kids.get(keyOf(n));
        if (!was) {
          const from = slide && n.matches('section, #cal') ? `translateX(${slide * 36}px)` : 'translateY(10px) scale(.97)';
          play(n, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { delay }); continue;
        }
        const dx = was.x - (r.left - box.left), dy = was.y - (r.top - box.top);
        if (Math.abs(dx) > .5 || Math.abs(dy) > .5) play(n, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { delay });
        parts(n).forEach((p, j) => {
          const w = was.parts[j]; if (!w) return;
          const c = getComputedStyle(p);
          if (w.bg !== c.backgroundColor || w.ink !== c.color) play(p, [{ backgroundColor: w.bg, color: w.ink }, { backgroundColor: c.backgroundColor, color: c.color }], { delay });
          if (w.html !== p.innerHTML) play(p, [{ opacity: 0 }, { opacity: 1 }], { delay });
        });
      }
      const kept = new Set(now.map(({ n }) => keyOf(n)));
      for (const [key, k] of old.kids) if (!kept.has(key)) leave(group, k, slide, delay);
    });
  }

  // Fait défiler un montant de sa valeur affichée vers la nouvelle.
  let counting = 0, amount = null;
  function count(node, to) {
    const from = amount; cancelAnimationFrame(counting); amount = to;
    if (from === null || from === to || calm.matches) { node.textContent = round(to); return; }
    const start = performance.now();
    const step = t => {
      const p = Math.min(1, Math.max(0, (t - start) / 500)), v = from + (to - from) * (1 - (1 - p) ** 3);
      amount = p < 1 ? v : to; node.textContent = round(amount);
      if (p < 1) counting = requestAnimationFrame(step); else amount = to;
    };
    counting = requestAnimationFrame(step);
  }

  /* ---------- Formulaires en volet ---------- */
  // La page derrière reste immobile tant qu'un volet est ouvert.
  let scrollY0 = null;
  function lock() {
    if (scrollY0 !== null) return;
    scrollY0 = scrollY; document.body.style.top = -scrollY0 + 'px'; document.body.classList.add('locked');
  }
  function unlock() {
    if (scrollY0 === null || document.querySelector('dialog[open]')) return;
    document.documentElement.classList.remove('sheet'); document.body.classList.remove('locked'); document.body.style.top = '';
    scrollTo(0, scrollY0); scrollY0 = null;
  }
  const narrow = matchMedia('(max-width: 600px)');
  const away = () => narrow.matches ? 'translateY(100%)' : 'translateY(28px)';
  const leaving = new Map();
  function finish(d) {
    leaving.get(d)?.cancel(); leaving.delete(d);
    if (d.open) d.close();
    d.inert = false; d.style.transform = ''; d.classList.remove('dragging'); unlock();
  }
  // Le titre reçoit le focus à l'ouverture : aucun champ n'est sélectionné, le clavier reste fermé.
  function open(id) {
    const d = $(id); if (leaving.has(d)) finish(d);
    lock(); document.documentElement.classList.add('sheet'); d.style.setProperty('--dim', 0); d.showModal();
    d.querySelector('h2').focus({ preventScroll: true }); d.scrollTop = 0;
    if (!calm.matches) play(d, [{ transform: away(), opacity: narrow.matches ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: 380 });
    d.getBoundingClientRect(); d.style.setProperty('--dim', 1);
  }
  function close(id) {
    const d = $(id); if (!d.open || leaving.has(d)) return;
    if (![...document.querySelectorAll('dialog[open]')].some(x => x !== d && !leaving.has(x))) document.documentElement.classList.remove('sheet');
    if (calm.matches) return finish(d);
    d.inert = true; d.classList.remove('dragging'); d.style.setProperty('--dim', 0);
    const a = d.animate([{ transform: d.style.transform || 'none', opacity: 1 }, { transform: away(), opacity: narrow.matches ? 1 : 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' });
    leaving.set(d, a); a.onfinish = () => { if (leaving.get(d) === a) finish(d); };
  }
  for (const d of document.querySelectorAll('dialog')) {
    d.addEventListener('cancel', e => { e.preventDefault(); close(d.id); });
    d.addEventListener('close', () => { if (!d.open) finish(d); });
    d.addEventListener('scroll', () => d.classList.toggle('scrolled', d.scrollTop > 4), { passive: true });
    // Glisser vers le bas : le volet suit le doigt, puis se ferme ou revient en place.
    let start = null;
    d.addEventListener('touchstart', e => {
      const t = e.touches[0];
      start = e.touches.length === 1 && narrow.matches && !leaving.has(d) && d.scrollTop <= 0 ? { x: t.clientX, y: t.clientY, pull: 0, drag: false, trail: [] } : null;
    }, { passive: true });
    d.addEventListener('touchmove', e => {
      if (!start) return;
      const t = e.touches[0], dx = t.clientX - start.x, dy = t.clientY - start.y;
      if (!start.drag && (dy < 0 || Math.abs(dx) > Math.abs(dy))) { if (Math.hypot(dx, dy) > 6) start = null; return; }
      if (e.cancelable) e.preventDefault();
      if (!start.drag) { if (dy < 6) return; start.drag = true; start.y += 6; d.classList.add('dragging'); }
      start.pull = Math.max(0, t.clientY - start.y);
      start.trail.push([e.timeStamp, start.pull]); if (start.trail.length > 5) start.trail.shift();
      d.style.transform = `translateY(${start.pull}px)`;
      d.style.setProperty('--dim', Math.max(0, 1 - start.pull / d.offsetHeight));
    }, { passive: false });
    const drop = e => {
      if (!start?.drag) { start = null; return; }
      const { pull, trail } = start, [t0, p0] = trail[0], recent = e.timeStamp - trail.at(-1)[0] < 80;
      const speed = recent ? (pull - p0) / Math.max(1, trail.at(-1)[0] - t0) : 0;
      start = null;
      if (e.type === 'touchend' && (pull > Math.min(110, d.offsetHeight / 3) || (speed > .5 && pull > 24))) return close(d.id);
      d.classList.remove('dragging'); d.style.transform = ''; d.style.setProperty('--dim', 1);
      if (!calm.matches) play(d, [{ transform: `translateY(${pull}px)` }, { transform: 'none' }]);
    };
    d.addEventListener('touchend', drop); d.addEventListener('touchcancel', drop);
  }
  // Mise à jour animée à l'intérieur d'un volet.
  const inSheet = (id, update) => motion(update, [...$(id).querySelectorAll('form, .group, .line, #f-cat')], { grow: [$(id)] });

  /* ---------- Affichage ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let view = today(), picked = null, filter = null; // filter : null, 'none' ou l'identifiant d'une catégorie
  const catOf = x => state.cats.find(c => c.id === x.catId);
  const shown = () => !filter ? state.items : state.items.filter(x => filter === 'none' ? !catOf(x) : x.catId === filter);
  const paint = (node, c) => { if (c) node.style.setProperty('--cat', COLORS[c.color][1]); return node; };
  function chip(label, c, id, on, sum) {
    const b = el('button', 'chip'); b.type = 'button'; b.dataset.cat = id; b.dataset.key = 'c' + id; b.setAttribute('aria-pressed', String(on));
    if (c) b.append(paint(el('i', 'dot'), c));
    b.append(el('span', '', label)); if (sum) b.append(el('b', 'secret', sum)); return b;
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
    const m = money(c), i = m.search(/[,\s\u00a0\u202f](?=\d\d\s*€$|€$)/), p = el('span', 'a secret');
    if (i < 0) p.textContent = m; else p.append(m.slice(0, i), el('small', '', m.slice(i)));
    return p;
  }
  // Une ligne : icône, intitulé, prix, détail discret. La toucher ouvre le formulaire.
  function row(x, when, soon) {
    const li = el('li'), b = el('button'), mark = el('span', 'mark'), detail = el('span', 'd'), c = catOf(x);
    mark.append(icon(iconOf(x.name)));
    if (c) { paint(mark, c).classList.add('has'); detail.append(el('b', '', c.name)); }
    if (when) detail.append(el('span', soon ? 'soon' : '', (c ? '· ' : '') + when));
    li.dataset.key = x.id; b.type = 'button'; b.dataset.id = x.id; b.title = 'Modifier';
    b.append(mark, el('span', 'n', x.name), price(x.cents), detail, el('span', 'f', FREQS[x.freq].short));
    li.append(b); return li;
  }

  const main = document.querySelector('main');
  const TABS = ['list', 'calendar', 'settings'];
  let tab = state.view;
  const blocks = () => [$('summary'), main, $('all'), $('calendar'), $('filter'), $('list'), $('cal'), $('day'), $('listhead')];
  const cards = () => [$('summary'), $('list'), $('cal'), $('day')];
  let started = false;
  function render(slide = 0) {
    if (!started) { started = true; return draw(); }
    motion(draw, blocks(), { grow: cards(), slide, delay: leaving.size ? 140 : 0 });
  }
  const month = (slide = 0) => motion(() => renderMonth(today()), blocks(), { grow: cards(), slide });

  function draw() {
    const t = today();
    if (filter === 'none' ? state.items.every(catOf) : !state.cats.some(c => c.id === filter)) filter = null;
    const items = shown();
    const total = items.reduce((s, x) => s + yearly(x), 0);
    const byYear = state.prefs.period === 'year', cap = state.prefs.cap, left = cap && cap - total / 12;
    count($('avg'), byYear ? total : total / 12);
    $('per').textContent = byYear ? 'par an' : 'par mois';
    $('year').textContent = !items.length ? 'Rien d’enregistré' : (byYear ? `${round(total / 12)} par mois` : `${round(total)} par an`)
      + (cap && !filter ? (left >= 0 ? `, ${round(left)} sous le plafond` : `, plafond dépassé de ${round(-left)}`) : '');
    $('year').classList.toggle('over', !!cap && !filter && left < 0);
    renderSplit();
    $('demo').hidden = !state.items.some(x => x.demo);
    $('summary').hidden = $('filter').hidden = tab === 'settings';
    $('calendar').hidden = tab !== 'calendar'; $('all').hidden = tab !== 'list'; $('settings').hidden = tab !== 'settings';
    TABS.forEach((name, i) => {
      const b = document.querySelector(`.tabs [data-view=${name}]`);
      if (name === tab) { b.setAttribute('aria-current', 'page'); b.parentElement.style.setProperty('--i', i); } else b.removeAttribute('aria-current');
    });
    renderSettings();
    renderFilter();
    renderMonth(t);
    renderList(t);
  }

  // Barre des catégories : la part de chacune dans le total moyen. Un filtre estompe les autres.
  function renderSplit() {
    const sum = list => list.reduce((s, x) => s + yearly(x) / 12, 0), all = sum(state.items);
    const shares = [...state.cats.map(c => ({ id: c.id, name: c.name, c, v: sum(state.items.filter(x => x.catId === c.id)) })),
      { id: 'none', name: 'Sans catégorie', c: null, v: sum(state.items.filter(x => !catOf(x))) }].filter(s => s.v > 0);
    const bar = $('split'), show = shares.some(s => s.c);
    bar.hidden = !show;
    if (!show) { bar.replaceChildren(); return; }
    bar.setAttribute('aria-label', 'Répartition : ' + shares.map(s => `${s.name} ${Math.round(s.v / all * 100)} %`).join(', '));
    // Les segments sont conservés d'un affichage à l'autre : leur largeur et leur couleur changent par transition.
    const old = new Map([...bar.children].map(n => [n.dataset.key, n])), fresh = !old.size;
    let place = null;
    for (const s of [...shares].reverse()) {
      let n = old.get(s.id); old.delete(s.id);
      if (!n) { n = el('i'); n.dataset.key = s.id; if (!fresh) n.style.flexGrow = 0; }
      if (n.nextSibling !== place || !n.parentNode) bar.insertBefore(n, place);
      place = n;
      n.getBoundingClientRect();
      n.classList.remove('gone');
      n.style.backgroundColor = s.c ? COLORS[s.c.color][1] : ''; n.style.flexGrow = s.v / all * 1000;
      n.classList.toggle('dim', !!filter && filter !== s.id);
    }
    for (const n of old.values()) { n.classList.add('gone'); n.style.flexGrow = 0; setTimeout(() => { if (n.classList.contains('gone')) n.remove(); }, calm.matches ? 0 : 500); }
  }

  function renderFilter() {
    const year = state.prefs.period === 'year' ? 1 : 12, sum = list => { const v = list.reduce((s, x) => s + yearly(x) / year, 0); return v ? round(v) : ''; };
    const none = state.items.filter(x => !catOf(x)), some = none.length < state.items.length;
    $('filter').replaceChildren(...(!state.cats.length ? [] : [chip('Tout', null, '', !filter),
      ...state.cats.map(c => chip(c.name, c, c.id, filter === c.id, sum(state.items.filter(x => x.catId === c.id)))),
      ...(some && none.length ? [chip('Sans catégorie', null, 'none', filter === 'none', sum(none))] : [])]));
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
    for (let i = (new Date(y, m, 1).getDay() + 6) % 7; i > 0; i--) { const s = el('span'); s.setAttribute('aria-hidden', 'true'); s.dataset.key = 'v' + i; cells.push(s); }
    for (let d = 1; d <= n; d++) {
      const c = el(sums[d] ? 'button' : 'span', '', String(d)); c.dataset.key = 'd' + d;
      if (now && d === t.d) c.classList.add('today');
      if (sums[d]) {
        c.type = 'button'; c.dataset.day = d;
        if (now && d < t.d) c.classList.add('past');
        c.append(el('b', 'secret', sums[d] >= 1e6 ? Math.round(sums[d] / 1e5) + ' k€' : round(sums[d]).replace(/\s/g, '')));
        const here = state.cats.filter(k => days[d].some(x => x.catId === k.id)), dots = el('em');
        dots.append(...here.slice(0, 4).map(k => paint(el('i', 'dot'), k))); c.append(dots);
        c.setAttribute('aria-label', [`${d} ${title}`, money(sums[d]), ...here.map(k => k.name)].join(', '));
        c.setAttribute('aria-pressed', String(picked === d));
      }
      cells.push(c);
    }
    $('cal').replaceChildren(...cells); $('cal').dataset.key = `${y}-${m}`;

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
    $('listcount').textContent = `${rows.length} dépense${rows.length > 1 ? 's' : ''}`;
    $('listhead').hidden = !rows.length;
  }

  /* ---------- Message avec annulation ---------- */
  let timer, before, fading;
  function hideToast() {
    if (calm.matches) { $('toast').hidden = true; return; }
    fading = play($('toast'), [{ opacity: 1 }, { opacity: 0, transform: 'translateY(24px) scale(.96)' }], { duration: 220 });
    fading.onfinish = () => { $('toast').hidden = true; };
  }
  function toast(text, previous) {
    before = previous; $('undo').textContent = 'Annuler'; $('undo').hidden = !previous;
    $('toast-text').textContent = text; $('toast').hidden = false; fading?.cancel();
    if (!calm.matches) play($('toast'), [{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }]);
    clearTimeout(timer); timer = setTimeout(hideToast, 8000);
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
    Object.assign(state, before); save(); render(); clearTimeout(timer); hideToast();
  };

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
    inSheet('editor', () => fields(kind === was ? Number($('f-day').value) : f.w ? weekday(t) : t.d)); was = kind;
  };
  $('f-month').onchange = () => inSheet('editor', () => fields(Number($('f-day').value)));
  // Accepte « 29,99 », « 1 250 » ou « 29.99 € ».
  function cents(s) {
    const v = s.replace(/[\s€]/g, '').replace(',', '.');
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return null;
    return Math.round(Number(v) * 100) || null;
  }
  function explain(node, title, text) { node.replaceChildren(...(title ? [el('strong', '', title), el('span', '', text)] : [])); }
  function flag(id, title, text) {
    for (const i of ['f-name', 'f-amount']) $(i).setAttribute('aria-invalid', String(i === id));
    inSheet('editor', () => { explain($('error'), title, text); if (id) $(id).after($('error')); });
    if (id) $(id).focus();
  }
  let chosen = null; // catégorie choisie dans le formulaire
  function renderChoice() {
    const add = el('button', 'chip manage', 'Nouvelle'); add.type = 'button'; add.dataset.key = 'manage'; add.setAttribute('aria-label', 'Nouvelle catégorie');
    $('f-cat').replaceChildren(...state.cats.map(c => chip(c.name, c, c.id, chosen === c.id)), add);
  }
  $('f-cat').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cat === undefined) return editCat(null);
    const id = b.dataset.cat; chosen = chosen === id ? null : id; inSheet('editor', renderChoice);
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
  $('cancel').onclick = () => close('editor');
  $('list').onclick = $('day').onclick = e => { const b = e.target.closest('button'); if (b) edit(state.items.find(x => x.id === b.dataset.id)); };
  $('form').onsubmit = e => {
    e.preventDefault();
    const name = $('f-name').value.trim(), amount = cents($('f-amount').value), freq = $('f-freq').value;
    if (!name) return flag('f-name', 'Il manque l’intitulé', 'Un mot suffit pour la reconnaître, par exemple Loyer.');
    if (!amount) return flag('f-amount', $('f-amount').value.trim() ? 'Ce prix n’est pas lisible' : 'Il manque le prix', 'Écrivez un montant comme 29,99.');
    const item = { id: editing || newId(), name, cents: amount, freq, date: anchor(), ...(chosen && { catId: chosen }) };
    if (tab === 'settings') tab = 'list';
    if (filter && filter !== (chosen || 'none')) filter = null; // la dépense enregistrée reste visible
    close('editor');
    change(editing ? state.items.map(x => x.id === editing ? item : x) : [...state.items, item], editing ? `${name} : modifié` : `${name} : ajouté`);
    navigator.storage?.persist?.().catch(() => {});
  };
  $('delete').onclick = () => {
    const x = state.items.find(i => i.id === editing);
    close('editor'); change(state.items.filter(i => i !== x), `${x.name} : supprimé`);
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
      li.dataset.key = c.id; b.type = 'button'; b.dataset.cat = c.id; b.title = 'Modifier';
      b.append(paint(el('i', 'dot'), c), el('span', '', c.name), el('span', 'help', `${n} dépense${n > 1 ? 's' : ''}`)); li.append(b); return li;
    }));
    $('cats-empty').hidden = state.cats.length > 0;
  }
  function catError(title, text) { inSheet('cat-editor', () => { explain($('cat-error'), title, text); $('c-name').after($('cat-error')); }); $('c-name').setAttribute('aria-invalid', String(!!title)); if (title) $('c-name').focus(); }
  function editCat(c) {
    editingCat = c ? c.id : null;
    $('cat-title').textContent = c ? 'Modifier la catégorie' : 'Nouvelle catégorie';
    $('c-name').value = c ? c.name : '';
    pickColor(c ? c.color : Object.keys(COLORS).find(k => !state.cats.some(x => x.color === k)) || 'blue');
    $('cat-delete').hidden = !c;
    catError(''); open('cat-editor');
  }
  function catsChanged() { inSheet('cats', renderCats); if ($('editor').open) inSheet('editor', renderChoice); }
  $('filter').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.cat; filter = id && filter !== id ? id : null; picked = null; render();
    [...$('filter').children].find(x => x.dataset.cat === id)?.focus();
  };
  $('cats-list').onclick = e => { const b = e.target.closest('button'); if (b) editCat(state.cats.find(c => c.id === b.dataset.cat)); };
  $('cat-add').onclick = () => editCat(null);
  $('cats-close').onclick = () => close('cats');
  $('cat-cancel').onclick = () => close('cat-editor');
  $('cat-form').onsubmit = e => {
    e.preventDefault();
    const name = $('c-name').value.trim();
    if (!name) return catError('Il manque le nom', 'Par exemple Maison ou Loisirs.');
    if (state.cats.some(c => c.id !== editingCat && plain(c.name) === plain(name))) return catError('Vous avez déjà cette catégorie', 'Choisissez un autre nom pour les distinguer.');
    const c = { id: editingCat || newId(), name, color };
    close('cat-editor');
    if (!editingCat && $('editor').open) chosen = c.id;
    change(state.items, `${name} : ${editingCat ? 'catégorie modifiée' : 'catégorie créée'}`, editingCat ? state.cats.map(x => x.id === c.id ? c : x) : [...state.cats, c]);
    catsChanged();
  };
  // Supprimer une catégorie garde ses dépenses, qui passent sans catégorie.
  $('cat-delete').onclick = () => {
    const c = state.cats.find(x => x.id === editingCat);
    close('cat-editor');
    change(state.items.map(x => { if (x.catId !== c.id) return x; const { catId, ...rest } = x; return rest; }), `${c.name} : catégorie supprimée`, state.cats.filter(x => x !== c));
    catsChanged();
  };

  /* ---------- Navigation ---------- */
  const places = {}; // position de défilement de chaque onglet
  for (const b of document.querySelectorAll('.tabs [data-view]')) b.onclick = () => {
    const to = b.dataset.view, slide = Math.sign(TABS.indexOf(to) - TABS.indexOf(tab));
    if (!slide) return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
    places[tab] = scrollY; tab = to;
    if (to !== 'settings') { state.view = to; save(); }
    render(slide); scrollTo(0, places[to] || 0);
  };
  const move = k => { const d = new Date(view.y, view.m + k, 1); view = { y: d.getFullYear(), m: d.getMonth() }; picked = null; month(k); };
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('cal').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = Number(b.dataset.day); picked = picked === d ? null : d; month();
    $('cal').querySelector(`[data-day="${d}"]`)?.focus();
  };
  $('sort').onchange = e => { state.sort = e.target.value; save(); render(); };

  /* ---------- Réglages ---------- */
  let revealed = false;
  const veil = () => document.body.classList.toggle('private', state.prefs.hide && !revealed);
  function applyPrefs() {
    const { theme, accent } = state.prefs, root = document.documentElement, [, light, dark, ink] = ACCENTS[accent];
    if (theme === 'auto') delete root.dataset.theme; else root.dataset.theme = theme;
    root.style.setProperty('--on', `light-dark(${light},${dark})`); root.style.setProperty('--onink', `light-dark(#ffffff,${ink})`);
    for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = (theme === 'auto' ? m.media.includes('dark') : theme === 'dark') ? '#1a1a1a' : '#f2f4f3';
    veil();
  }
  $('accents').append(...Object.entries(ACCENTS).map(([k, [name, light, dark]]) => {
    const b = el('button'); b.type = 'button'; b.dataset.accent = k; b.setAttribute('aria-label', name); b.style.setProperty('--cat', `light-dark(${light},${dark})`); return b;
  }));
  function renderSettings() {
    for (const s of document.querySelectorAll('.seg')) s.style.setProperty('--n', s.children.length), [...s.children].forEach((b, i) => {
      const on = b.dataset.value === state.prefs[s.dataset.pref]; b.setAttribute('aria-pressed', String(on)); if (on) s.style.setProperty('--i', i);
    });
    for (const b of $('accents').children) b.setAttribute('aria-pressed', String(b.dataset.accent === state.prefs.accent));
    for (const i of document.querySelectorAll('[role=switch]')) i.checked = state.prefs[i.dataset.pref];
    if (document.activeElement !== $('p-cap')) $('p-cap').value = state.prefs.cap ? money(state.prefs.cap) : '';
    $('cats-count').textContent = state.cats.length;
  }
  function setPref(key, value) {
    if (state.prefs[key] === value) return;
    state.prefs = { ...state.prefs, [key]: value }; revealed = false;
    if (!save()) failed();
    const paintAll = () => { applyPrefs(); render(); };
    // Un changement de couleurs se fait en fondu sur tout l'écran.
    if ((key === 'theme' || key === 'accent') && document.startViewTransition && !calm.matches) document.startViewTransition(paintAll).finished.catch(() => {}); else paintAll();
  }
  $('settings').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.value) setPref(b.parentElement.dataset.pref, b.dataset.value);
    if (b?.dataset.accent) setPref('accent', b.dataset.accent);
  });
  $('settings').addEventListener('change', e => {
    const i = e.target;
    if (i.matches('[role=switch]')) setPref(i.dataset.pref, i.checked);
    if (i !== $('p-cap')) return;
    const text = i.value.trim(), v = text ? cents(text) : null;
    if (text && !v) toast('Ce plafond n’est pas lisible. Écrivez un montant comme 900.'); else setPref('cap', v);
    i.value = state.prefs.cap ? money(state.prefs.cap) : '';
  });
  $('p-cap').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  // Le total révèle les montants masqués ; sinon il alterne entre mois et année.
  $('total').onclick = () => {
    if (state.prefs.hide && !revealed) { revealed = true; veil(); return; }
    const keep = revealed; setPref('period', state.prefs.period === 'year' ? 'month' : 'year'); revealed = keep; veil();
  };
  $('open-cats').onclick = () => { renderCats(); open('cats'); };
  const version = async () => {
    const names = 'caches' in window ? await caches.keys().catch(() => []) : [];
    $('version').textContent = names.filter(n => /-v\d+$/.test(n)).map(n => Number(n.split('-v').pop())).sort((a, b) => b - a).slice(0, 1).map(n => 'Version ' + n).join('');
  };
  $('update').onclick = async () => {
    if (!navigator.onLine) return toast('Vous êtes hors ligne. La mise à jour se fera à la prochaine ouverture avec du réseau.');
    try {
      const reg = await navigator.serviceWorker.getRegistration(); await reg.update();
      toast(reg.installing || reg.waiting ? 'Nouvelle version trouvée, elle s’installe.' : 'Vous avez déjà la dernière version.');
    } catch { toast('Impossible de vérifier pour l’instant. Réessayez dans un moment.'); }
  };

  /* ---------- Démarrage ---------- */
  // Le style des boutons suit l'appareil.
  document.documentElement.dataset.os = /Android/i.test(navigator.userAgent) ? 'android' : 'ios';
  // Effet verre : iPhone et iPad seulement (un iPad se présente comme un Mac tactile), sauf si l'appareil réduit la transparence.
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const solid = matchMedia('(prefers-reduced-transparency: reduce)');
  const glass = () => document.documentElement.toggleAttribute('data-glass', apple && !solid.matches);
  solid.addEventListener('change', glass); glass();
  applyPrefs(); version();
  const network = () => { $('net').hidden = navigator.onLine; };
  for (const type of ['online', 'offline']) addEventListener(type, () => motion(network, [main]));
  network();
  // Sans cet écouteur, Safari sur iPhone n'affiche pas l'état « appuyé » des boutons.
  document.addEventListener('touchstart', () => {}, { passive: true });
  let last = JSON.stringify(today());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { revealed = false; veil(); }
    const d = JSON.stringify(today());
    if (!document.hidden && d !== last) { last = d; view = today(); picked = null; render(); }
  });
  // Une autre fenêtre de l'application a modifié les données.
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { Object.assign(state, load()); applyPrefs(); render(); } });
  render();
  if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
    const sw = navigator.serviceWorker, updating = !!sw.controller;
    // Nouvelle version prête : on recharge, sauf pendant une saisie.
    sw.addEventListener('controllerchange', () => { if (updating && !document.querySelector('dialog[open]')) location.reload(); });
    sw.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    navigator.serviceWorker.ready.then(() => { $('offline').textContent = 'L’application fonctionne aussi hors ligne.'; version(); });
  }
}
