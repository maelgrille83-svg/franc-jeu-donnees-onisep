/**
 * Construit onisep-domaines.json : les domaines ONISEP de chaque formation (BUT, BTS / BTSA,
 * licence) utilisée par l'outil d'orientation Franc-Jeu.
 *
 * Entrées :
 *  - Idéo-Formations initiales en France (ONISEP, licence ODbL), fichier JSON publié sur
 *    https://www.data.gouv.fr/fr/datasets/ideo-formations-initiales-en-france/
 *    (téléchargé automatiquement, ou passé en argument : node construire.mjs fichier.json) ;
 *  - mentions.json : les formations de l'outil (identifiant et noms).
 * Sortie : onisep-domaines.json (base dérivée, licence ODbL).
 *
 * Aucune dépendance : Node 18 ou plus récent.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const JEU = 'https://www.data.gouv.fr/api/1/datasets/ideo-formations-initiales-en-france/';

/** Texte comparable : sans accents ni casse, mots reliés par des tirets. */
const cle = (t) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const texte = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

async function lireOnisep() {
  if (process.argv[2]) {
    return { brut: JSON.parse(readFileSync(process.argv[2], 'utf8')), modifie: null };
  }
  const jeu = await (await fetch(JEU)).json();
  const ressource = jeu.resources.find((r) => r.format === 'json');
  if (!ressource) throw new Error('Pas de ressource JSON dans le jeu ONISEP');
  const brut = await (await fetch(ressource.url)).json();
  return { brut, modifie: ressource.last_modified };
}

const { brut, modifie } = await lireOnisep();
const annee = modifie ? new Date(modifie).getFullYear() : Number(process.argv[3]);
if (!Number.isInteger(annee)) throw new Error('Année inconnue : node construire.mjs fichier.json 2026');

// Normalisation : intitulé, type de formation, domaines « domaine/sous-domaine » séparés par « | ».
const onisep = brut
  .map((r) => ({
    libelle: texte(r.libelle_formation_principal),
    type: texte(r.libelle_type_formation),
    domaines: texte(r['domainesous-domaine'])
      .split('|')
      .map((d) => d.trim())
      .filter(Boolean),
    url: texte(r.url_et_id_onisep),
  }))
  .filter((f) => f.libelle !== '' && /\/(FOR|MET)\.\d+\/?$/.test(f.url));

const FAMILLES = [
  { prefixe: 'but:', types: ['bachelor universitaire de technologie'], retirer: /^but-/ },
  {
    prefixe: 'bts:',
    types: ['brevet de technicien supérieur', 'brevet de technicien supérieur agricole'],
    retirer: /^btsa?-/,
  },
  { prefixe: 'licence:', types: ['licence'], retirer: /^licence-(mention-)?/ },
];

// Rapprochement : même type de diplôme, et l'intitulé ONISEP (sans « BUT », « BTS », « BTSA »,
// « licence mention ») commence par un nom de la formation. On garde les domaines présents dans
// au moins la moitié des variantes (options, parcours), et au moins le plus fréquent.
const mentions = JSON.parse(readFileSync(new URL('./mentions.json', import.meta.url), 'utf8'));
const domaines = {};
let sans = 0;
for (const m of mentions) {
  const famille = FAMILLES.find((f) => m.id.startsWith(f.prefixe));
  if (!famille) continue;
  const noms = m.noms.map(cle);
  const trouves = onisep.filter((o) => {
    if (!famille.types.includes(o.type)) return false;
    const k = cle(o.libelle).replace(famille.retirer, '');
    return noms.some((n) => k === n || k.startsWith(`${n}-`));
  });
  if (trouves.length === 0) {
    sans += 1;
    continue;
  }
  const compte = new Map();
  for (const o of trouves) for (const d of new Set(o.domaines)) compte.set(d, (compte.get(d) ?? 0) + 1);
  const max = Math.max(...compte.values());
  domaines[m.id] = [...compte]
    .filter(([, n]) => n >= trouves.length / 2 || n === max)
    .map(([d]) => d)
    .sort();
}

writeFileSync(
  new URL('./onisep-domaines.json', import.meta.url),
  `${JSON.stringify(
    {
      source: 'onisep-formations',
      annee,
      licence: 'ODbL 1.0 — base dérivée d’ONISEP Idéo-Formations initiales en France',
      domaines,
    },
    null,
    1,
  )}\n`,
);
console.log(`${Object.keys(domaines).length} formations avec des domaines ONISEP ; ${sans} sans.`);
