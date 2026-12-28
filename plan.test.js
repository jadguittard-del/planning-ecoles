import test from 'node:test';
import assert from 'node:assert/strict';
import { TASKS, EVENTS, SEED, SCHOOLS } from './data.js';
import { plan, missed, merge, coursesOn, blocksOn, tasks, progress, wd, addDays, monday } from './plan.js';

const set = (u, o, t = 1) => ({ ...u, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { t, v }])) });
const last = (p, id) => p.sessions.filter(s => s.task === id).at(-1).d;
const hours = (p, id) => p.sessions.filter(s => s.task === id).reduce((n, s) => n + s.e - s.s, 0);
const base = plan(SEED, '2026-12-26');

test('le planning de départ respecte le brief', () => {
  assert.deepEqual(base.late, []);
  for (const t of TASKS) assert.equal(hours(base, t.id), t.m, t.id);
  assert.equal(last(base, 'ume4'), '2026-12-27');
  assert.equal(last(base, 'ume3t'), '2026-12-27');
  assert.equal(last(base, 'umep'), '2027-01-03');
  assert.equal(last(base, 'dae1'), '2027-01-14');
  assert.equal(last(base, 'dae2'), '2027-01-28');
  assert.equal(last(base, 'ecal1'), '2027-02-05');
  assert.equal(last(base, 'daep'), '2027-02-18');
});

test('rien les 31 et 1er, ni pendant un cours, ni en double', () => {
  const s = base.sessions;
  assert(!s.some(x => ['2026-12-31', '2027-01-01'].includes(x.d)));
  s.forEach((x, i) => {
    for (const c of coursesOn(SEED, x.d)) assert(x.e <= c.s || x.s >= c.e, x.id);
    if (s[i + 1]?.d === x.d) assert(x.e <= s[i + 1].s, x.id);
    if (x.d >= '2027-01-04') assert([4, 5].includes(wd(x.d)) || x.d === '2027-01-30', x.id);
  });
});

test('une séance non faite est signalée et ses heures sont replacées', () => {
  assert.deepEqual(missed(SEED, '2026-12-28').map(s => s.task), ['ume4', 'ume4', 'ume3t']);
  const p = plan(SEED, '2026-12-28');
  assert.equal(p.sessions.find(s => !s.done).task, 'ume4');
  assert.equal(hours(p, 'ume4'), 660);
  assert(p.late.some(t => t.id === 'ecal1'), 'un jour perdu met l’ECAL en retard');
});

test('cocher ne déplace pas les autres séances', () => {
  const s = base.sessions.find(x => x.task === 'ume1');
  const p = plan(set(SEED, { ['done:' + s.id]: { task: s.task, d: s.d, s: s.s, e: s.e } }), '2026-12-26');
  assert.deepEqual(p.sessions.map(x => x.id), base.sessions.map(x => x.id));
  assert.equal(progress(set(SEED, { ['done:' + s.id]: s }), 'ume').done, 240 + 180);
});

test('créneau bloqué, séance déplacée, cours ajouté ou annulé', () => {
  let u = set(SEED, { 'blk:x': { d: '2027-01-07', s: 600, e: 780 }, 'pin:y': { task: 'dae1', d: '2027-01-09', s: 600, e: 780 } });
  let p = plan(u, '2026-12-26');
  assert(!p.sessions.some(s => s.d === '2027-01-07' && s.s < 780));
  assert(p.sessions.some(s => s.d === '2027-01-09' && s.pin));
  assert.equal(hours(p, 'dae1'), 1440);
  u = set(SEED, { 'crs:z': { n: 'Atelier', d: '2027-01-07', s: 840, e: 960 } });
  assert(!plan(u, '2026-12-26').sessions.some(s => s.d === '2027-01-07' && s.s < 960 && s.e > 840));
  assert.equal(coursesOn(set(SEED, { 'skip:eng@2027-01-04': true }), '2027-01-04').filter(c => c.off).length, 1);
  assert.equal(coursesOn(set(SEED, { 'crs:eng': null }), '2027-01-04').length, 1);
});

test('un créneau bloqué ne recouvre ni cours, ni séance fixée, ni autre créneau', () => {
  const d = '2027-01-02', on = o => blocksOn(set(SEED, { 'blk:a': { d, s: 600, e: 780 }, ...o }), d).map(b => [b.s, b.e]);
  assert.deepEqual(on({}), [[600, 780]]);
  assert.deepEqual(on({ 'crs:t': { n: 'Train', d, s: 559, e: 720 } }), [[720, 780]]);
  assert.deepEqual(on({ 'crs:t': { n: 'Train', d, s: 559, e: 800 } }), []);
  assert.deepEqual(on({ 'pin:p': { task: 'ume1', d, s: 660, e: 720 } }), [[600, 660], [720, 780]]);
  assert.deepEqual(on({ 'blk:b': { d, s: 720, e: 840 } }), [[600, 780], [780, 840]]);
  const u = set(SEED, { 'blk:a': { d, s: 600, e: 780 }, 'crs:t': { n: 'Train', d, s: 559, e: 720 } });
  assert(!plan(u, '2026-12-26').sessions.some(s => s.d === d && s.s < 780), 'le créneau reste bloqué pour le calcul');
});

test('sujet ajouté à la main et heures modifiées', () => {
  const u = set(SEED, { 'tsk:a': { n: 'Photo', sc: 'ume', m: 60 }, 'hrs:ume1': 540 });
  assert.equal(tasks(u)[0].id, 'a');
  assert.equal(hours(plan(u, '2026-12-26'), 'ume1'), 540);
});

test('fusion : le plus récent gagne, une suppression reste supprimée', () => {
  const a = { x: { t: 2, v: null }, y: { t: 1, v: 1 } }, b = { x: { t: 1, v: 5 }, y: { t: 3, v: 2 }, z: { t: 1, v: 9 } };
  assert.deepEqual(merge(a, b), { x: { t: 2, v: null }, y: { t: 3, v: 2 }, z: { t: 1, v: 9 } });
  assert.deepEqual(merge(b, a), merge(a, b));
});

test('dates et données cohérentes', () => {
  assert.equal(addDays('2027-03-27', 2), '2027-03-29'); // changement d'heure
  assert.equal(monday('2027-01-03'), '2026-12-28');
  for (const e of [...EVENTS, ...TASKS]) assert(SCHOOLS[e.sc]);
});
