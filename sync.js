// Synchro par l'API GitHub : un seul fichier, data.json, dans un dépôt privé.
import { merge } from './plan.js';

const KEY = 'pe-sync';
export const conf = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const forget = () => localStorage.removeItem(KEY);

const ERR = {
  401: 'La clé est refusée ou expirée. Crée-en une nouvelle sur GitHub, puis reconnecte-toi.',
  403: 'La clé n’a pas le droit d’écrire. Donne-lui « Contents : Read and write ».',
  404: 'Dépôt introuvable. Vérifie son nom et que la clé y a accès.'
};
async function api(c, path, opt = {}) {
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${c.repo}${path}`, {
      ...opt, cache: 'no-store',
      headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', ...(opt.body && { 'Content-Type': 'application/json' }) }
    });
  } catch { throw Object.assign(new Error('Pas de connexion. Tes changements sont gardés ici et partiront plus tard.'), { status: 0 }); }
  if (!r.ok) throw Object.assign(new Error(ERR[r.status] || `GitHub ne répond pas correctement (erreur ${r.status}). Réessaie plus tard.`), { status: r.status });
  return r.json();
}

const enc = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o, null, 1))));
const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0))));

export async function connect(repo, token) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Écris le dépôt comme ceci : ton-nom/planning-data');
  if (!/^(github_pat_|ghp_)\w+$/.test(token)) throw new Error('Ce n’est pas une clé GitHub : elle commence par github_pat_. Sur GitHub, copie-la avec le bouton à côté de la clé, puis colle-la ici.');
  const c = { repo, token };
  if (!(await api(c, '')).private) throw new Error('Ce dépôt est public : tout le monde verrait tes données. Rends-le privé, puis réessaie.');
  localStorage.setItem(KEY, JSON.stringify(c));
}

// Lit, fusionne, puis écrit s'il y a du nouveau. Rejoue si l'autre appareil a écrit entre-temps.
export async function sync(getLocal, setLocal) {
  const c = conf();
  for (let i = 0; ; i++) {
    let sha, remote = {};
    try {
      const f = await api(c, '/contents/data.json');
      sha = f.sha; remote = dec(f.content);
    } catch (e) { if (e.status !== 404) throw e; }
    const all = merge(getLocal(), remote);
    setLocal(all);
    if (Object.keys(all).every(k => remote[k] && remote[k].t >= all[k].t)) return;
    try {
      await api(c, '/contents/data.json', { method: 'PUT', body: JSON.stringify({ message: 'Mise à jour du planning', content: enc(all), sha }) });
      return;
    } catch (e) { if (i >= 3 || ![409, 422].includes(e.status)) throw e; }
  }
}
