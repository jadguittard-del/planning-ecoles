// Logique pure, sans DOM. u = changements de l'utilisateur : { clé: { t: horodatage, v: valeur | null } }.
import { TASKS, COURSES, END, windows } from './data.js';

const at = d => new Date(d + 'T12:00:00');
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const wd = d => at(d).getDay();
export const addDays = (d, n) => { const x = at(d); x.setDate(x.getDate() + n); return iso(x); };
export const diff = (a, b) => Math.round((at(a) - at(b)) / 864e5);
export const monday = d => addDays(d, -((wd(d) + 6) % 7));

const list = (u, p) => Object.entries(u).filter(([k, x]) => k.startsWith(p) && x.v).map(([k, x]) => ({ ...x.v, id: k.slice(p.length) }));
const byTime = (a, b) => a.d.localeCompare(b.d) || a.s - b.s;
const len = a => a.reduce((n, x) => n + x.e - x.s, 0);

// Les sujets ajoutés à la main passent en premier.
export const tasks = u => [...list(u, 'tsk:'), ...TASKS].map(t => ({ ...t, m: u['hrs:' + t.id]?.v ?? t.m }));

export function coursesOn(u, d) {
  const ids = new Set(COURSES.map(c => c.id));
  const all = [
    ...COURSES.map(c => u['crs:' + c.id] ? u['crs:' + c.id].v && { ...u['crs:' + c.id].v, id: c.id } : c),
    ...list(u, 'crs:').filter(c => !ids.has(c.id))
  ];
  return all.filter(c => c && (c.d ? c.d === d : c.wd === wd(d) && d >= c.from))
    .map(c => ({ ...c, on: d, off: !!u[`skip:${c.id}@${d}`]?.v }));
}

const cut = (free, busy) => busy.reduce((f, [s, e]) => f.flatMap(([a, b]) => e <= a || s >= b ? [[a, b]] : [[a, s], [e, b]].filter(([x, y]) => y > x)), free);

// Un créneau « Pas disponible » laisse la place aux cours et aux séances fixées, pour ne jamais les recouvrir.
export function blocksOn(u, d) {
  const busy = [...coursesOn(u, d).filter(c => !c.off), ...list(u, 'done:'), ...list(u, 'pin:')].filter(x => (x.on ?? x.d) === d).map(x => [x.s, x.e]);
  return list(u, 'blk:').filter(b => b.d === d).sort(byTime).flatMap(b => {
    const free = cut([[b.s, b.e]], busy);
    busy.push([b.s, b.e]);
    return free.map(([s, e]) => ({ ...b, s, e }));
  });
}

// Place les heures restantes dans les créneaux libres, à partir du jour `from`.
export function plan(u, from) {
  const done = list(u, 'done:').map(s => ({ ...s, done: true }));
  const ids = new Set(done.map(s => s.id));
  const pins = list(u, 'pin:').filter(p => !ids.has(p.id) && p.d >= from).map(p => ({ ...p, pin: true }));
  const fixed = [...done, ...pins];
  const queue = tasks(u).map(t => ({ t, left: t.m - len(fixed.filter(s => s.task === t.id)) })).filter(q => q.left > 0);
  const auto = [];
  for (let d = from; queue.length && d <= END; d = addDays(d, 1)) {
    const busy = [...fixed.filter(s => s.d === d), ...blocksOn(u, d), ...coursesOn(u, d).filter(c => !c.off)].map(x => [x.s, x.e]);
    for (let [a, b] of cut(windows(d, wd(d)), busy)) {
      if (b - a < 30) continue;
      while (a < b && queue.length) {
        const q = queue[0], n = Math.min(q.left, b - a);
        auto.push({ id: `${q.t.id}@${d}@${a}`, task: q.t.id, d, s: a, e: a + n });
        a += n; q.left -= n;
        if (!q.left) queue.shift();
      }
    }
  }
  const sessions = [...fixed, ...auto].sort(byTime);
  const late = tasks(u).flatMap(t => {
    const end = queue.some(q => q.t.id === t.id) ? null : sessions.filter(s => s.task === t.id && !s.done).at(-1)?.d;
    return t.due && end !== undefined && (end === null || end > t.due) ? [{ ...t, end }] : [];
  });
  return { sessions, late };
}

// Séances prévues depuis la dernière ouverture et jamais cochées.
export const missed = (u, today) => !u.day?.v || u.day.v >= today ? [] : plan(u, u.day.v).sessions.filter(s => !s.done && s.d < today);

export function progress(u, sc) {
  const done = list(u, 'done:');
  const r = { done: 0, total: 0 };
  for (const t of tasks(u).filter(t => t.sc === sc)) {
    const n = len(done.filter(s => s.task === t.id));
    r.done += n; r.total += Math.max(t.m, n);
  }
  return r;
}

// shortcut: le changement le plus récent gagne, clé par clé, selon l'heure de chaque appareil ; à revoir si plusieurs personnes partagent le planning.
export function merge(a, b) {
  const r = { ...a };
  for (const [k, x] of Object.entries(b)) if (!r[k] || x.t > r[k].t) r[k] = x;
  return r;
}
