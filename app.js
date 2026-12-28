import { SCHOOLS, EVENTS, POINTS, SEED, START, END } from './data.js';
import { iso, wd, addDays, diff, monday, tasks, coursesOn, blocksOn, plan, missed, progress, merge } from './plan.js';
import { conf, forget, connect, sync } from './sync.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Mouvement ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)');
const anim = (el, from, duration = 240) => { if (el && !still.matches) el.animate([from, {}], { duration, easing: 'cubic-bezier(.2, .8, .2, 1)' }); };
// dir : next, prev ou fade. Sans prise en charge, la vue change sans animation.
function go(dir, fn) {
  if (!document.startViewTransition || still.matches) return fn();
  document.documentElement.dataset.go = dir;
  document.startViewTransition(fn).ready.catch(() => {}); // interrompue par la suivante : la vue est quand même à jour
}

/* ---------- Dates et heures ---------- */
const DAY = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MON = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dm = d => `${+d.slice(8) === 1 ? '1er' : +d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
const dl = d => `${DAY[wd(d)].slice(0, 3)}. ${dm(d)}`;
const hm = m => `${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`;
const inp = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const min = s => { const [h, m] = s.split(':'); return h * 60 + +m; };
// "?d=2027-02-01" montre l'app comme ce jour-là.
const q = new URLSearchParams(location.search).get('d');
const today = () => /^\d{4}-\d\d-\d\d$/.test(q) ? q : iso(new Date());
const now = () => new Date().getHours() * 60 + new Date().getMinutes();
const rel = d => { const n = diff(d, today()); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : n === -1 ? 'Hier' : dl(d); };

/* ---------- État ---------- */
const KEY = 'pe-data';
let U = { ...SEED };
try { U = merge(SEED, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* premier passage ou stockage illisible : on part du planning de base */ }
let syncMsg = '', syncBad = false, syncT;
const val = k => U[k]?.v;
function keep() {
  if (q) return; // un aperçu ne modifie jamais les vraies données
  try { localStorage.setItem(KEY, JSON.stringify(U)); }
  catch { toast('Ton navigateur bloque l’enregistrement : tes changements seront perdus en fermant la page.'); }
}
function set(o, msg) {
  const old = Object.fromEntries(Object.keys(o).map(k => [k, val(k) ?? null]));
  const t = Math.max(Date.now(), ...Object.keys(o).map(k => (U[k]?.t || 0) + 1));
  for (const [k, v] of Object.entries(o)) U[k] = { t, v };
  keep();
  // Cocher reste instantané ; un changement du planning se fond, car plusieurs séances bougent.
  if (Object.keys(o).some(k => /^(done|chk):/.test(k))) render(); else go('fade', render);
  if (msg) toast(msg, () => set(old));
  clearTimeout(syncT); syncT = setTimeout(runSync, 1500);
}
let busy = false;
async function runSync() {
  if (!conf() || q) return;
  if (busy) { clearTimeout(syncT); syncT = setTimeout(runSync, 1500); return; }
  busy = true;
  try { await sync(() => U, all => { U = all; keep(); }); syncMsg = `Synchronisé à ${hm(now())}`; syncBad = false; }
  catch (e) { syncMsg = e.message; syncBad = true; }
  busy = false;
  render();
  const p = $('#sync-state'); if (p) p.textContent = syncMsg;
}

/* ---------- Icônes ---------- */
const I = {
  check: 'M5 12.5l4.5 4.5L19 7.5', list: 'M4 7h16M4 12h16M4 17h10', gear: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 5.5v5M9 13.5v5',
  plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
  today: 'M12 3a9 9 0 1 0 9 9M12 12V7', plan: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', schools: 'M3 7h7l2 2h9v10H3z', out: 'M8 16L17 7M9 7h8v8'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;

/* ---------- Aujourd'hui ---------- */
let school = null;
const task = id => tasks(U).find(t => t.id === id);
const nextDue = sc => EVENTS.find(e => (!sc || e.sc === sc) && e.d >= today());
const urgent = d => diff(d, today()) < 7;
const checks = sc => { const a = SCHOOLS[sc].todo.flatMap(g => g[1]); return [a.filter(t => val(ck(sc, t))).length, a.length]; };
const ck = (sc, t) => { let h = 0; for (const c of t) h = (h * 31 + c.codePointAt(0)) | 0; return `chk:${sc}:${(h >>> 0).toString(36)}`; };
const doneVal = s => ({ task: s.task, d: s.d, s: s.s, e: s.e });

function viewToday() {
  const { sessions, late } = plan(U, today());
  const cur = sessions.find(s => !s.done), t = cur && task(cur.task);
  const sc = school || t?.sc || nextDue()?.sc || 'pcs', S = SCHOOLS[sc];
  const p = progress(U, sc), [c, n] = checks(sc);
  const pct = Math.round(p.total ? p.done / p.total * 100 : c / n * 100);
  const due = nextDue(sc), left = due && diff(due.d, today());
  const miss = missed(U, today());
  const lead = !cur ? '' : cur.d === today() ? (cur.e <= now() ? 'À terminer' : cur.s <= now() ? 'Maintenant' : `Aujourd’hui à ${hm(cur.s)}`) : `${rel(cur.d)} à ${hm(cur.s)}`;
  return `<h1 class="vh">Aujourd’hui</h1>
  ${miss.length ? `<section class="notice" aria-labelledby="miss-t"><h2 id="miss-t">Séances non cochées</h2>
    <p>Leurs heures sont déjà replacées dans la suite du planning. Si tu les as faites, coche-les.</p>
    <ul class="rows">${miss.slice(0, 3).map(row).join('')}</ul>${miss.length > 3 ? `<p>Et ${miss.length - 3} de plus, à retrouver dans <a href="#planning/${miss[3].d}">le planning</a>.</p>` : ''}
    <button class="btn" data-a="ack">Pas faites, garder le nouveau planning</button></section>` : ''}
  ${late.length ? `<section class="notice hot" role="alert"><h2>Trop juste</h2><ul>${late.map(t => `<li><b>${esc(SCHOOLS[t.sc].n)}, ${esc(t.n)}</b> ${t.end ? `finit le ${dm(t.end)}` : 'n’a plus de place'}, à finir pour le ${dm(t.due)}</li>`).join('')}</ul>
    <p>Ajoute une séance un week-end pour rattraper.</p><button class="btn" data-a="add">Ajouter une séance</button></section>` : ''}
  <div class="widget">
    <section class="top">
      <div class="head">
        <p class="date"><b>${today().slice(8)}/${today().slice(5, 7)}</b><span>${Math.floor(now() / 60)} H</span></p>
        <div class="rings"><a class="ring" href="#ecoles/${sc}" aria-label="Ouvrir le dossier ${S.n}">${S.i}</a><button class="ring${syncBad ? ' hot' : ''}" data-a="settings" aria-label="Réglages et synchro${syncBad ? ' : problème de synchro' : ''}">${ico('gear')}</button></div>
      </div>
      <div class="now">
        ${cur ? `<div class="now-t"><p>${lead}</p><h2><span class="vh">${esc(SCHOOLS[t.sc]?.n)}, </span>${esc(t.n)} <span class="tag">${hm(cur.e - cur.s)}</span></h2><p>${esc(SCHOOLS[t.sc].n)}</p></div>
        <button class="round" data-a="done" data-id="${esc(cur.id)}" aria-label="Marquer ${esc(t.n)} comme fait">${ico('check')}</button>` : `<div class="now-t"><p>Rien à faire</p><h2>Tout est fait</h2></div>`}
        <a class="round" href="#planning" aria-label="Voir le planning de la semaine">${ico('list')}</a>
      </div>
    </section>
    <section class="dial" aria-label="Avancement ${S.n}">
      <svg viewBox="0 0 200 200" aria-hidden="true"><path class="tick" d="M100 12v14M188 100h-14M100 188v-14M12 100h14"/><circle class="arc" data-p="${pct}" cx="100" cy="100" r="74" pathLength="100" stroke-dasharray="${pct} 100" ${pct ? '' : 'hidden'}/></svg>
      <p><b>${pct}<small> %</small></b><span>${S.n}</span><span class="sub">${p.total ? `${hm(p.done)} sur ${hm(p.total)}` : `${c} sur ${n} étapes`}</span></p>
    </section>
    <section class="side" aria-label="Prochaine date ${S.n}">
      ${due ? `<a class="tile${urgent(due.d) ? ' hot' : ''}" href="#planning/${due.d}"><b>${left ? 'J-' + left : 'Jour<br>J'}</b><span>${dm(due.d)}</span></a><p>${esc(due.n)}</p>` : `<div class="tile"><b>Fini</b></div><p>Plus de date</p>`}
      <div class="nut"><svg viewBox="0 0 133 60" aria-hidden="true"><path d="M30 0C45 0 52 11 66.5 11S88 0 103 0a30 30 0 0 1 0 60C88 60 81 49 66.5 49S45 60 30 60A30 30 0 0 1 30 0Z"/></svg>
        <button data-a="school" data-n="-1" aria-label="École précédente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 6v12L7 12z"/></svg></button><button data-a="school" data-n="1" aria-label="École suivante"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12l9-6z"/></svg></button></div>
    </section>
  </div>`;
}

/* ---------- Planning ---------- */
const row = s => {
  const t = task(s.task), n = t ? `${SCHOOLS[t.sc].n}, ${t.n}` : 'Séance';
  return `<li class="blk work${s.done ? ' done' : ''}" style="--s:${s.s};--e:${s.e}">
    <button class="tickb" data-a="done" data-id="${esc(s.id)}" aria-pressed="${!!s.done}" aria-label="${esc(n)}, ${rel(s.d)} ${hm(s.s)} : fait">${s.done ? ico('check') : ''}</button>
    <button class="body" data-a="edit" data-id="${esc(s.id)}"><span class="time">${s.d < today() && !s.done ? dl(s.d) + ', ' : ''}${hm(s.s)} – ${hm(s.e)}</span><b>${esc(t?.n || 'Séance')}</b><span>${esc(t ? SCHOOLS[t.sc].n : '')}</span></button></li>`;
};
function viewPlan(arg) {
  const d0 = /^\d{4}-\d\d-\d\d$/.test(arg) && arg >= START && arg <= END ? arg : today() > END ? END : today() < START ? START : today();
  const w = monday(d0), days = Array.from({ length: 7 }, (_, i) => addDays(w, i));
  const miss = missed(U, today());
  const all = [...plan(U, today()).sessions, ...miss];
  const inWeek = all.filter(s => days.includes(s.d));
  const cs = days.flatMap(d => coursesOn(U, d));
  const h0 = Math.min(540, ...inWeek.map(s => s.s), ...cs.map(c => c.s)), h1 = Math.max(1200, ...inWeek.map(s => s.e), ...cs.map(c => c.e));
  const span = `--h0:${Math.floor(h0 / 60) * 60};--h1:${Math.ceil(h1 / 60) * 60}`;
  const work = inWeek.reduce((n, s) => n + s.e - s.s, 0);
  const go = n => { const d = addDays(w, n); return addDays(d, 6) < START || d > END ? '' : `href="#planning/${d}"`; };
  const day = d => {
    const ev = [...EVENTS.filter(e => e.d === d).map(e => `<li class="ev${e.k === 'due' && diff(d, today()) >= 0 && urgent(d) ? ' hot' : ''}"><a href="#ecoles/${e.sc}"><b>${esc(SCHOOLS[e.sc].n)}</b><span>${esc(e.n)}</span></a></li>`),
      ...(POINTS.includes(d) ? ['<li class="ev pt"><b>Point avec Claude</b><span>Montre ton avancement</span></li>'] : [])];
    const bl = [
      ...all.filter(s => s.d === d).map(s => [s.s, row(s)]),
      ...coursesOn(U, d).map(c => [c.s, `<li class="blk course${c.off ? ' off' : ''}" style="--s:${c.s};--e:${c.e}"><button class="body" data-a="course" data-id="${esc(c.id)}" data-d="${d}"><span class="time">${hm(c.s)} – ${hm(c.e)}</span><b>${esc(c.n)}</b><span>${c.off ? 'Annulé' : 'Cours'}</span></button></li>`]),
      ...blocksOn(U, d).filter(b => b.e - b.s >= 30).map(b => [b.s, `<li class="blk free" style="--s:${b.s};--e:${b.e}"><button class="body" data-a="unblock" data-id="${esc(b.id)}"><span class="time">${hm(b.s)} – ${hm(b.e)}</span><b>Pas disponible</b><span>Toucher pour libérer</span></button></li>`])
    ].sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return `<section class="day${d === today() ? ' is-today' : ''}${d < today() ? ' past' : ''}" id="j-${d}" aria-labelledby="h-${d}"><h2 id="h-${d}"><span>${DAY[wd(d)].slice(0, 3)}.</span> <b>${+d.slice(8)}</b>${d === today() ? '<span class="vh"> aujourd’hui</span>' : ''}</h2>
      <ul class="evs">${ev.join('')}</ul><ul class="rows grid">${bl.join('') || (ev.length ? '' : '<li class="none">Libre</li>')}</ul></section>`;
  };
  return `<header class="bar"><div><h1>${w.slice(0, 7) === days[6].slice(0, 7) ? dm(w).split(' ')[0] : dm(w)} – ${dm(days[6])}</h1><p>${work ? `${hm(work)} pour tes dossiers` : 'Rien de prévu pour tes dossiers'}</p></div>
    <div class="tools"><a class="round" ${go(-7)} ${go(-7) ? '' : 'aria-disabled="true" role="link"'} aria-label="Semaine précédente">${ico('prev')}</a><a class="round" ${go(7)} ${go(7) ? '' : 'aria-disabled="true" role="link"'} aria-label="Semaine suivante">${ico('next')}</a><button class="round" data-a="add" data-d="${days.includes(today()) ? today() : w}" aria-label="Ajouter une séance ou un cours">${ico('plus')}</button></div></header>
  <div class="week"><div class="hours" style="${span}" aria-hidden="true">${Array.from({ length: Math.ceil(h1 / 60) - Math.floor(h0 / 60) }, (_, i) => Math.floor(h0 / 60) + i).map(h => `<span style="--s:${h * 60}">${h} h</span>`).join('')}</div><div class="days"><div class="track" style="${span}">${days.map(day).join('')}</div></div></div>`;
}

/* ---------- Écoles ---------- */
function viewSchools(id) {
  const S = SCHOOLS[id];
  if (!S) return `<header class="bar"><h1>Écoles</h1></header><ul class="schools">${Object.entries(SCHOOLS).map(([k, s]) => {
    const [c, n] = checks(k), p = progress(U, k), e = nextDue(k);
    return `<li><a href="#ecoles/${k}"><span class="ring" aria-hidden="true">${s.i}</span><span class="who"><b>${s.n}</b><span>${s.sub}</span></span>
      <span class="when${e && urgent(e.d) ? ' hot' : ''}">${e ? `<b>${dm(e.d)}</b><span>${esc(e.n)}</span>` : 'Plus de date'}</span><span class="cnt">${p.total ? `${hm(p.done)} sur ${hm(p.total)}, ` : ''}${c} sur ${n} étapes</span></a></li>`;
  }).join('')}</ul>`;
  const { sessions } = plan(U, today()), ts = tasks(U).filter(t => t.sc === id);
  return `<header class="bar"><div><p><a href="#ecoles">Écoles</a></p><h1>${S.n}</h1><p>${S.sub}</p></div><a class="btn" href="${S.url}" target="_blank" rel="noopener">Page officielle ${ico('out')}</a></header>
  <div class="file"><section><h2>Dates</h2><ul class="lines">${EVENTS.filter(e => e.sc === id).map(e => `<li class="${e.d < today() ? 'past' : urgent(e.d) ? 'hot' : ''}"><b>${dl(e.d)}</b><span>${esc(e.n)}. ${esc(e.x)}</span></li>`).join('')}</ul></section>
  ${ts.length ? `<section><h2>Travail prévu</h2><ul class="lines">${ts.map(t => {
    const mine = sessions.filter(s => s.task === t.id), d = mine.filter(s => s.done).reduce((n, s) => n + s.e - s.s, 0), end = mine.filter(s => !s.done).at(-1);
    return `<li><b>${esc(t.n)}</b><span>${t.x ? esc(t.x) + '. ' : ''}${hm(d)} sur ${hm(Math.max(t.m, d))}, ${end ? `fini le ${dm(end.d)}` : 'terminé'}</span></li>`;
  }).join('')}</ul></section>` : ''}
  ${S.todo.map(([h, l]) => `<section><h2>${esc(h)}</h2><ul class="cks">${l.map(t => { const k = ck(id, t); return `<li><label><input type="checkbox" data-a="ck" data-id="${k}" ${val(k) ? 'checked' : ''}><span>${esc(t)}</span></label></li>`; }).join('')}</ul></section>`).join('')}
  <section><h2>Bon à savoir</h2><ul class="lines know">${S.know.map(k => `<li><span>${esc(k)}</span></li>`).join('')}</ul></section></div>`;
}

/* ---------- Rendu ---------- */
const VIEWS = { aujourdhui: ['Aujourd’hui', 'today', viewToday], planning: ['Planning', 'plan', viewPlan], ecoles: ['Écoles', 'schools', viewSchools] };
const route = () => { const [v, a] = location.hash.slice(1).split('/'); return [VIEWS[v] ? v : 'aujourdhui', a]; };
const same = el => el?.dataset?.a ? `[data-a="${el.dataset.a}"]${['id', 'n', 'd'].map(k => el.dataset[k] ? `[data-${k}="${CSS.escape(el.dataset[k])}"]` : '').join('')}` : null;
$('.dock').innerHTML = `<i class="pill"></i>${Object.entries(VIEWS).map(([k, x]) => `<a href="#${k}">${ico(x[1])}<span>${x[0]}</span></a>`).join('')}`;
const tabs = document.querySelectorAll('.dock a');
let shown = [], arcWas = 0, nowWas;
function render() {
  const [v, a] = shown = route(), f = same(document.activeElement);
  $('#vue').innerHTML = VIEWS[v][2](a);
  $('#vue').dataset.v = v;
  document.title = `${v === 'ecoles' && SCHOOLS[a] ? SCHOOLS[a].n : VIEWS[v][0]} · Planning écoles`;
  // La barre reste en place : seuls l'onglet actif et la position du creux changent.
  tabs.forEach((t, i) => { if (t.hash === '#' + v) { t.setAttribute('aria-current', 'page'); $('.dock').style.setProperty('--i', i); } else t.removeAttribute('aria-current'); });
  if (f) ($(f) || $('#vue')).focus({ preventScroll: true });
  const arc = $('.arc'), id = $('.now [data-a=done]')?.dataset.id;
  if (!arc) return;
  if (+arc.dataset.p !== arcWas) anim(arc, { strokeDasharray: `${arcWas} 100` }, 450);
  if (nowWas && id !== nowWas) anim($('.now-t'), { opacity: 0, transform: 'translateY(12px)' });
  arcWas = +arc.dataset.p; nowWas = id;
}
const way = ([v, a], [w, b]) => {
  const k = Object.keys(VIEWS), n = v !== w ? k.indexOf(w) - k.indexOf(v) : v === 'planning' ? diff(monday(b || today()), monday(a || today())) : (b ? 1 : 0) - (a ? 1 : 0);
  return n > 0 ? 'next' : n < 0 ? 'prev' : 'fade';
};
addEventListener('hashchange', () => {
  if (location.hash === '#vue') return;
  const to = route(), dir = way(shown, to);
  if (shown[0] === 'planning' && to[0] === 'planning' && dir !== 'fade') return slide(dir === 'next' ? 1 : -1);
  go(dir, () => { render(); scrollTo(0, 0); $('#vue').focus({ preventScroll: true }); toDay(); });
});
// Les semaines forment un ruban : celle qui part et celle qui arrive glissent ensemble. Un clic rapide repart de la position en cours.
function slide(n) {
  const old = [...$('.days').children], x = new DOMMatrix(getComputedStyle(old[0]).transform).m41, y = $('.hours').getBoundingClientRect().top;
  const arrow = document.activeElement.closest('.tools a')?.getAttribute('aria-label');
  render();
  (arrow && $(`.tools [href][aria-label="${arrow}"]`) || $('#vue')).focus({ preventScroll: true });
  toDay();
  if (still.matches) return;
  const box = $('.days'), w = box.offsetWidth + 32, opt = { duration: 480, easing: 'cubic-bezier(.32, .72, 0, 1)' };
  const move = (el, k) => el.animate([{ transform: `translateX(${x + (k + n) * w}px)` }, { transform: `translateX(${k * w}px)` }], opt);
  move(box.firstChild, 0);
  for (const el of old) {
    el.k = (el.k || 0) - n;
    if (!el.k) continue; // retour sur une semaine encore visible : la nouvelle la remplace
    el.getAnimations().forEach(a => a.cancel());
    el.classList.add('ghost'); el.inert = true;
    el.style.transform = `translateX(${el.k * w}px)`; // reste hors champ jusqu'à son retrait
    box.append(el);
    move(el, el.k).onfinish = () => el.remove();
  }
  anim($('.hours'), { transform: `translateY(${y - $('.hours').getBoundingClientRect().top}px)` }, 480);
  document.querySelectorAll('.bar h1, .bar p').forEach(e => anim(e, { opacity: .3, transform: `translateX(${n * 20}px)` }, 480));
}
function toDay() { const [v, a] = route(); const d = a || today(); if (v === 'planning' && innerWidth < 900 && wd(d) !== 1) $(`#j-${d}`)?.scrollIntoView(); }

let toastT;
function toast(msg, undo) {
  const t = $('.toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Annuler</button>' : ''}`;
  t.classList.add('on');
  const hide = () => t.classList.remove('on'), arm = () => { clearTimeout(toastT); toastT = setTimeout(hide, 7000); };
  if (undo) $('button', t).onclick = () => { hide(); undo(); };
  t.onpointerenter = t.onfocusin = () => clearTimeout(toastT);
  t.onpointerleave = t.onfocusout = arm;
  arm();
}

/* ---------- Fenêtres ---------- */
const dlg = $('dialog');
const open = (title, html) => { dlg.innerHTML = `<header><h2 id="dlg-t">${title}</h2><button class="round" data-a="close" aria-label="Fermer">${ico('close')}</button></header>${html}`; if (!dlg.open) dlg.showModal(); };
const field = (l, c, h = '') => `<label class="field"><span>${l}</span>${c}${h ? `<small>${h}</small>` : ''}</label>`;
const err = m => { const p = $('.error', dlg); p.textContent = m; p.scrollIntoView({ block: 'nearest' }); };
const find = id => [...plan(U, today()).sessions, ...missed(U, today())].find(s => s.id === id);
const clash = (d, s, e, skip) => {
  const c = coursesOn(U, d).find(c => !c.off && c.id !== skip && c.s < e && c.e > s);
  const p = plan(U, today()).sessions.find(x => (x.pin || x.done) && x.id !== skip && x.d === d && x.s < e && x.e > s);
  return c ? `${c.n} (${hm(c.s)} – ${hm(c.e)})` : p ? `${task(p.task)?.n || 'une séance'} (${hm(p.s)} – ${hm(p.e)})` : '';
};
const when = s => `<div class="cols">${field('Jour', `<input type="date" name="d" required min="${START}" max="${END}" value="${s.d}">`)}${field('Début', `<input type="time" name="s" required step="900" value="${inp(s.s)}">`)}${field('Fin', `<input type="time" name="e" required step="900" value="${inp(s.e)}">`)}</div>`;

function openSession(s) {
  const t = task(s.task);
  open(`${esc(t ? `${SCHOOLS[t.sc].n}, ${t.n}` : 'Séance')}`, s.done
    ? `<p>${rel(s.d)}, ${hm(s.s)} – ${hm(s.e)}. Cette séance est faite.</p><button class="btn" data-a="done" data-id="${esc(s.id)}">Marquer comme non faite</button>`
    : `<p>${esc(t?.x || '')}</p><form data-f="move" data-id="${esc(s.id)}">${when(s)}<p class="error" role="alert"></p><button class="btn main">Déplacer la séance</button></form>
    <div class="more">${s.pin ? `<button class="btn" data-a="unpin" data-id="${esc(s.id)}">Laisser l’app la placer</button>` : `<button class="btn" data-a="block" data-id="${esc(s.id)}">Pas disponible, trouver un autre moment</button>`}
    <button class="btn" data-a="drop" data-id="${esc(s.id)}">Supprimer ces ${hm(s.e - s.s)} de travail</button></div>`);
}
function openAdd(d) {
  const ts = tasks(U), sel = plan(U, today()).sessions.find(s => !s.done)?.task;
  open('Ajouter', `<form data-f="add">
    ${field('Quoi', `<select name="k"><option value="">Un cours</option><option value="new">Un nouveau sujet</option><optgroup label="Travailler sur">${ts.map(t => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(SCHOOLS[t.sc].n)}, ${esc(t.n)}</option>`).join('')}</optgroup></select>`)}
    <div class="if-name">${field('Nom', '<input name="n" maxlength="40" autocomplete="off">')}</div>
    <div class="if-new">${field('École', `<select name="sc">${Object.entries(SCHOOLS).map(([k, s]) => `<option value="${k}">${s.n}</option>`).join('')}</select>`)}</div>
    ${when({ d: d > today() ? d : today(), s: 600, e: 780 })}
    <label class="ck1 if-course"><input type="checkbox" name="w"><span>Chaque semaine à partir de ce jour</span></label>
    <p class="hint if-task">Les heures sont prises sur le total du sujet : tu finiras plus tôt.</p>
    <p class="error" role="alert"></p><button class="btn main">Ajouter</button></form>`);
  const f = $('form', dlg), upd = () => { f.dataset.k = f.k.value === '' ? 'course' : f.k.value === 'new' ? 'new' : 'task'; };
  f.k.onchange = upd; upd();
}
function openCourse(id, d) {
  const c = coursesOn(U, d).find(c => c.id === id);
  if (c.off) return set({ [`skip:${id}@${d}`]: null }, `${c.n} est rétabli le ${dm(d)}.`);
  open(esc(c.n), `<form data-f="course" data-id="${esc(id)}" data-d="${d}">${field('Nom', `<input name="n" required maxlength="40" value="${esc(c.n)}">`)}
    ${when({ d, s: c.s, e: c.e })}<p class="hint">${c.d ? 'Ce cours a lieu une seule fois.' : `Ce cours revient chaque ${DAY[c.wd]}. Le changement vaut pour toutes les semaines.`}</p>
    <p class="error" role="alert"></p><button class="btn main">Enregistrer</button></form>
    <div class="more">${c.d ? '' : `<button class="btn" data-a="skip" data-id="${esc(id)}" data-d="${d}">Annulé ce ${dl(d)} seulement</button>`}<button class="btn" data-a="delcourse" data-id="${esc(id)}">Supprimer le cours</button></div>`);
}
function openSettings() {
  const c = conf();
  open('Synchro', c ? `<p>Tes données sont dans <b>${esc(c.repo)}</b>.</p><p id="sync-state" role="status">${esc(syncMsg || 'Pas encore synchronisé.')}</p>
    <button class="btn main" data-a="sync">Synchroniser maintenant</button><div class="more"><button class="btn" data-a="logout">Déconnecter cet appareil</button></div>`
    : `<p>Pour retrouver le même planning sur ton téléphone et ton ordinateur, connecte chacun à ton dépôt GitHub privé.</p>
    <ol class="steps"><li>Sur GitHub, ouvre <a href="https://github.com/settings/personal-access-tokens/new?name=Planning&expires_in=120&contents=write" target="_blank" rel="noopener">la création de clé</a>.</li><li>Dans « Repository access », choisis « Only select repositories », puis planning-data.</li><li>Touche « Generate token ». Les droits sont déjà réglés.</li><li>Copie la clé, qui commence par github_pat_, et colle-la ici. Elle reste sur cet appareil.</li></ol>
    <form data-f="sync">${field('Dépôt', `<input name="r" required autocomplete="off" autocapitalize="off" spellcheck="false" value="${location.hostname.endsWith('.github.io') ? esc(location.hostname.split('.')[0]) + '/planning-data' : ''}" placeholder="ton-nom/planning-data">`)}${field('Clé GitHub', '<input name="t" type="password" required autocomplete="off">')}
    <p class="error" role="alert"></p><button class="btn main">Connecter</button></form>`);
}

/* ---------- Actions ---------- */
const ACT = {
  done(id) {
    const s = find(id), k = 'done:' + id;
    dlg.close();
    if (s.done) return set({ [k]: null }, 'Séance remise à faire.');
    set({ [k]: doneVal(s) }, `${task(s.task)?.n || 'Séance'} : ${hm(s.e - s.s)} faites.`);
    anim($(`.tickb[data-id="${CSS.escape(id)}"] .ico`), { opacity: 0, transform: 'scale(.6)' }, 160);
  },
  ack: () => set({ day: today() }, 'Nouveau planning gardé.'),
  school(_, el) { const k = Object.keys(SCHOOLS), cur = $('.head a.ring').hash.split('/')[1]; school = k[(k.indexOf(cur) + +el.dataset.n + k.length) % k.length]; render(); document.querySelectorAll('.dial p, .tile, .side > p').forEach(e => anim(e, { opacity: 0, transform: `translateX(${el.dataset.n * 16}px)` })); },
  settings: openSettings,
  add: (_, el) => openAdd(el.dataset.d || today()),
  edit: id => openSession(find(id)),
  close: () => dlg.close(),
  course: (id, el) => openCourse(id, el.dataset.d),
  block(id) { const s = find(id); dlg.close(); set({ ['blk:' + uid()]: { d: s.d, s: s.s, e: s.e } }, 'C’est noté. La suite est décalée.'); },
  unblock: id => set({ ['blk:' + id]: null }, 'Créneau libéré.'),
  unpin(id) { dlg.close(); set({ ['pin:' + id]: null }, 'Séance replacée par l’app.'); },
  drop(id) { const s = find(id), t = task(s.task); dlg.close(); set({ ['pin:' + id]: null, ['hrs:' + t.id]: Math.max(0, t.m - (s.e - s.s)) }, `${hm(s.e - s.s)} retirées de ${t.n}.`); },
  skip(id, el) { dlg.close(); set({ [`skip:${id}@${el.dataset.d}`]: true }, `Cours annulé le ${dm(el.dataset.d)}.`); },
  delcourse(id) { dlg.close(); set({ ['crs:' + id]: null }, 'Cours supprimé.'); },
  ck: (id, el) => set({ [id]: el.checked || null }),
  async sync(_, el) { el.disabled = true; $('#sync-state').textContent = 'Synchronisation…'; await runSync(); el.disabled = false; },
  logout() { forget(); syncMsg = ''; syncBad = false; dlg.close(); render(); toast('Appareil déconnecté. Le planning reste enregistré ici.'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.type !== 'checkbox') ACT[b.dataset.a](b.dataset.id, b); });
document.addEventListener('change', e => { if (e.target.dataset.a === 'ck') ACT.ck(e.target.dataset.id, e.target); });
dlg.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, id = f.dataset.id;
  err('');
  if (f.dataset.f === 'sync') {
    const b = $('.main', f); b.disabled = true; b.textContent = 'Connexion…';
    try { await connect(f.r.value.trim(), f.t.value.trim()); openSettings(); await runSync(); }
    catch (x) { err(x.message); b.disabled = false; b.textContent = 'Connecter'; }
    return;
  }
  const v = { d: f.d.value, s: min(f.s.value), e: min(f.e.value) };
  if (v.e - v.s < 30) return err('La fin doit être au moins 30 minutes après le début.');
  const isCourse = f.dataset.f === 'course' || f.dataset.k === 'course';
  if (!isCourse && v.d < today()) return err('Choisis aujourd’hui ou un jour à venir.');
  const c = clash(v.d, v.s, v.e, id);
  if (c) return err(`Ce moment est déjà pris par ${c}.`);
  const n = f.n?.value.trim();
  if ((isCourse || f.dataset.k === 'new') && !n) return err('Donne un nom.');
  if (f.dataset.f === 'move') {
    const s = find(id);
    dlg.close();
    return set({ ['pin:' + (s.pin ? id : uid())]: { task: s.task, ...v }, ...(s.pin || s.d < today() || (v.d === s.d && v.s < s.e && v.e > s.s) ? {} : { ['blk:' + uid()]: { d: s.d, s: s.s, e: s.e } }) }, `Séance déplacée : ${rel(v.d)} à ${hm(v.s)}.`);
  }
  if (f.dataset.f === 'course') {
    const old = coursesOn(U, f.dataset.d).find(c => c.id === id);
    dlg.close();
    return set({ ['crs:' + id]: old.d ? { n, ...v } : { n, wd: wd(v.d), from: old.from, s: v.s, e: v.e } }, 'Cours enregistré.');
  }
  dlg.close();
  if (isCourse) return set({ ['crs:' + uid()]: f.w.checked ? { n, wd: wd(v.d), from: v.d, s: v.s, e: v.e } : { n, ...v } }, `${n} ajouté.`);
  const t = f.dataset.k === 'new' ? uid() : f.k.value;
  set({ ...(f.dataset.k === 'new' && { ['tsk:' + t]: { n, sc: f.sc.value, m: v.e - v.s } }), ['pin:' + uid()]: { task: t, ...v } }, `Séance ajoutée : ${rel(v.d)} à ${hm(v.s)}.`);
});

/* ---------- Démarrage ---------- */
// Rien d'oublié : la journée de référence avance toute seule.
function tick() { if (val('day') < today() && !missed(U, today()).length) set({ day: today() }); else render(); }
tick(); toDay();
runSync().then(() => conf() && tick());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); runSync(); } });
addEventListener('online', runSync);
setInterval(() => { if (!document.hidden && !dlg.open && route()[0] === 'aujourdhui') render(); }, 60000);
