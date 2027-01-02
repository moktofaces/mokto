// Mokto : comptes et galerie communautaire (Cloudflare Workers + D1).
import { partage } from './partage.js';
import { verifierCoque, coqueConnue, memeCoque } from './coques.js';
import { MAJEUR, changeVisage, changeHumeur } from './ressemblance.js';
import { REMIX, VENTE, connu, origine } from './remix.js';
import { badges, photoPropre } from './badges.js';
import { defi } from './defi.js';
import { alertes } from './alertes.js';
const SEUIL = 3;          // ecart de votes pour publier ou refuser une humeur ou une coque
const VALIDE = 10;        // « J'aime » pour qu'un visage publie soit valide par la communaute, si l'admin n'a rien regle (table reglages)
const SIGNALEMENTS = 3;   // signalements avant retrait automatique
const MOTIFS = ['copie', 'choquant', 'casse', 'autre'], SIGNALER = [...MOTIFS, 'pseudo'], PUBLIER = ['lancement', 'qualite', 'verifie', 'autre'];      // PUBLIER : pourquoi la moderation publie sans attendre les votes
// la liste des membres (admin) : les filtres et les tris possibles
const MEMBRES = { tous: '1', moderateurs: "c.id IN (SELECT compte FROM roles WHERE role='moderateur')", bloques: 'c.id IN (SELECT compte FROM bloques)', auteurs: "c.id IN (SELECT compte FROM visages WHERE statut='public')", sans: "c.id NOT IN (SELECT compte FROM visages WHERE statut='public')" };
const TRIS = { recents: 'c.cree DESC, c.id DESC', anciens: 'c.cree, c.id', pseudo: 'c.pseudo COLLATE NOCASE, c.id', visages: 'visages DESC, c.cree DESC, c.id DESC' };
const plat = s => s.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();      // pour comparer deux pseudos
const REGLES = 3;      // version des regles de publication (index.html, app.js) : a augmenter quand leur texte change, les accords deja donnes gardent la leur
const JOUR = 86400, maintenant = () => Math.floor(Date.now() / 1000);

class Refus extends Error { constructor(m, code = 400) { super(m); this.code = code; } }
const refus = (m, code) => { throw new Refus(m, code); };
const rendre = (v, code = 200, entetes = {}) => new Response(JSON.stringify(v), { status: code, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...entetes } });
const hexa = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hexa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const alea = n => hexa(crypto.getRandomValues(new Uint8Array(n)));
const propre = (s, max) => [...(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f<>]/g, '').trim()].slice(0, max).join('');

// Oeil en template (public/yeux/pont.js, meme regle) : { tpl, reglages }, ou rien.
// "Dessiné" garde aussi son dessin plie (public/yeux/dessin.js, serrer) : verifie ici a grands traits, le site le relit en entier et retombe sur l'oeil classique s'il est abime.
function dessinOeil(d) {
  const TAILLES = [16, 20, 24, 32, 48, 64, 96, 128, 256], IDS = ['dessous', 'oeil', 'iris', 'pupille', 'reflet', 'dessus'];
  if (!d || typeof d !== 'object' || !TAILLES.includes(d.taille) || !d.couleurs || typeof d.couleurs !== 'object') return;
  const couleurs = {}; for (const [k, v] of Object.entries(d.couleurs)) { if (!/^[a-zA-Z]$/.test(k) || typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) return; couleurs[k] = v.toLowerCase(); }
  const pieces = P => { if (!P || typeof P !== 'object') return; const r = {}; for (const id of IDS) { const t = P[id] ?? ''; if (typeof t !== 'string' || t.length > d.taille * d.taille * 2 || !/^[0-9a-zA-Z./]*$/.test(t)) return; r[id] = t; } return r; };
  const r = { taille: d.taille, couleurs, pieces: pieces(d.pieces) }; if (!r.pieces) return;
  if (d.droit) { r.droit = pieces(d.droit); if (!r.droit) return; }
  const S = d.source; if (S && typeof S === 'object' && typeof S.tpl === 'string' && S.tpl.length <= 24) { const g = modeleOeil({ tpl: S.tpl, reglages: S.reglages }); if (g) r.source = { ...g, sig: typeof S.sig === 'number' && isFinite(S.sig) ? S.sig : 0 }; }
  return JSON.stringify(r).length <= 300000 ? r : undefined;
}
function modeleOeil(m) {
  if (!m || typeof m !== 'object' || typeof m.tpl !== 'string' || !m.tpl.trim() || m.tpl.length > 24) return;
  const r = {}, l = m.reglages && typeof m.reglages === 'object' && !Array.isArray(m.reglages) ? Object.entries(m.reglages) : [];
  if (l.length > 40) return;
  for (const [k, v] of l) {
    if (!/^[a-zA-Z_]\w{0,23}$/.test(k)) return;
    if (typeof v === 'number' ? !isFinite(v) : typeof v === 'string' ? v.length > 24 || /[\u0000-\u001f<>]/.test(v) : typeof v !== 'boolean') return;
    r[k] = v;
  }
  if (m.tpl !== 'Dessiné') return { tpl: m.tpl, reglages: r };
  const d = dessinOeil(m.dessin); if (d) return { tpl: m.tpl, reglages: r, dessin: d };
}

// D'autres yeux selon l'humeur (public/yeux/pont.js, meme regle) : { code: modele, ou null pour l'oeil classique }
function humeursOeil(h) {
  if (!h || typeof h !== 'object' || Array.isArray(h)) return; const r = {};
  for (const [k, m] of Object.entries(h).slice(0, 12)) if (/^[a-z][a-z0-9]{2,14}$/.test(k) && k !== 'neutre' && k !== 'auto') { if (m === null) r[k] = null; else { const x = modeleOeil(m); if (x) r[k] = x; } }
  if (Object.keys(r).length && JSON.stringify(r).length <= 300000) return r;
}

const TAGS = ['Monstres', 'Animaux', 'Robots', 'Héros', 'Pop culture', 'Fêtes', 'Mignons', 'Pixel art'], lesTags = l => [...new Set(l.filter(t => TAGS.includes(t)))].slice(0, 4);
// Ne garde que les champs connus, avec des valeurs valides.
function verifier(d) {
  const n = (v, a, b) => typeof v === 'number' && v >= a && v <= b ? Math.round(v) : refus('valeur hors limites');
  const c = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : refus('couleur invalide');
  const l = s => typeof s === 'string' && s.length <= 80000 && /^[A-Za-z0-9+/]*={0,2}$/.test(s) ? s : refus('dessin invalide');
  if (!d || typeof d !== 'object' || !Array.isArray(d.pal) || !d.pal.length || d.pal.length > 32 || !Array.isArray(d.yeux) || d.yeux.length > 4) refus('format inconnu');
  const m = d.bouche, k = d.coque && typeof d.coque === 'object' ? d.coque : {};
  return {
    nom: propre(d.nom, 24) || 'Sans nom', pal: d.pal.map(c), fond: l(d.fond), devant: l(d.devant), grain: [2, 4, 8].includes(d.grain) ? d.grain : 1,
    yeux: d.yeux.map(o => o && typeof o === 'object' ? { x: n(o.x, 0, 119), y: n(o.y, 0, 119), rx: n(o.rx, 2, 40), ry: n(o.ry, 2, 40), cote: n(o.cote, -1, 1), ri: n(o.ri, 1, 38), fente: +!!o.fente, lueur: o.lueur === 2 ? 2 : +!!o.lueur, blanc: c(o.blanc), iris: c(o.iris), paup: c(o.paup), trt: c(o.trt), ...(modeleOeil(o.modele) ? { modele: modeleOeil(o.modele) } : {}), ...(humeursOeil(o.humeurs) ? { humeurs: humeursOeil(o.humeurs) } : {}) } : refus('format inconnu')),
    coque: { type: n(k.type ?? 0, 0, 39), couleur: c(k.couleur ?? d.pal[0]), accent: c(k.accent ?? '#ffcb2e'), modele: lien(k.modele) },
    ...(d.source && typeof d.source === 'object' && propre(d.source.nom, 24) ? { source: { ...(Number.isInteger(d.source.id) && d.source.id > 0 ? { id: d.source.id } : {}), nom: propre(d.source.nom, 24), auteur: propre(d.source.auteur, 24) || 'Anonyme' } } : {}),      // remix : d'apres quel visage
    ...(Array.isArray(d.tags) ? (t => t.length ? { tags: t } : {})(lesTags(d.tags)) : {}),      // categories, meme liste que public/app.js
    bouche: m && typeof m === 'object' ? { x: n(m.x, 0, 119), y: n(m.y, 0, 119), w: n(m.w, 3, 50), style: n(m.style, 0, 29), lueur: +!!m.lueur, trt: c(m.trt), dedans: c(m.dedans), dent: c(m.dent), langue: c(m.langue), ...Object.fromEntries(['ep', 'haut', 'dents'].map(k => [k, n(m[k] ?? 100, 50, 200)]).filter(([, v]) => v !== 100)) } : null
  };
}

// Humeurs : des fiches de reglages (memes bornes que REGLAGES dans moteur.js). Les cinq premieres officielles sont dans moteur.js.
const DE_BASE = ['neutre', 'content', 'fache', 'surpris', 'dodo'], REGLAGES = { haut: [0, 100, 10], bas: [0, 60, 0], incl: [-100, 100, 0], sourire: [-100, 100, 30], ouvert: [0, 200, 0], large: [20, 150, 100], pupille: [15, 90, 55], oeil: [-100, 100, 0], rx: [-100, 100, 0], ry: [-100, 100, 0], regard: [0, 100, 100], clin: [0, 50, 10], vitesse: [1, 30, 9], souffle: [0, 100, 0], souffleV: [0, 200, 0], duree: [5, 250, 50], alea: [0, 250, 50], poids: [0, 9, 1], forme: [0, 1, 0], drapeaux: [0, 7, 0] }, POSE = ['haut', 'bas', 'incl', 'sourire', 'ouvert', 'large', 'pupille', 'oeil', 'rx', 'ry'], TEMPS = { tenue: [0, 100, 5], passage: [0, 100, 4], effet: [0, 3, 0], bx: [-100, 100, 0], coin: [-100, 100, 0], tire: [0, 100, 0] };
function verifierHumeur(h) {
  if (!h || typeof h !== 'object') refus('format inconnu'); const r = { nom: propre(h.nom, 20) || 'Sans nom', base: Number.isInteger(h.base) && h.base >= 0 && h.base < 100 ? h.base : 0 };
  for (const k in REGLAGES) { const [a, b, d] = REGLAGES[k], v = h[k] ?? d; if (typeof v !== 'number' || !(v >= a && v <= b)) refus('réglage hors limites : ' + k); r[k] = Math.round(v); }
  if (h.etapes !== undefined) {               // animation : 2 a 6 etapes, la premiere est la pose de la fiche
    if (!Array.isArray(h.etapes) || h.etapes.length > 6) refus('6 étapes maximum');
    if (h.etapes.length > 1) { r.etapes = h.etapes.map(e => { const o = {}; for (const k of [...POSE, ...Object.keys(TEMPS)]) { const [a, b, d] = REGLAGES[k] ?? TEMPS[k], v = e?.[k] ?? d; if (typeof v !== 'number' || !(v >= a && v <= b)) refus('réglage hors limites : ' + k); o[k] = Math.round(v); } return o; }); for (const k of POSE) r[k] = r.etapes[0][k]; }
  } return r;
}
// Humeur rangee dans un pack : elle garde son code, son numero et son auteur (meme regle que verifierHumeur dans public/moteur.js). Ne garde que les champs connus.
function verifierHumeurPack(h) {
  if (!h || typeof h !== 'object' || Array.isArray(h) || typeof h.code !== 'string' || !/^[a-z][a-z0-9]{2,14}$/.test(h.code) || h.code === 'auto') refus('humeur de pack invalide');
  const num = Number.isInteger(h.num) && h.num >= 0 && h.num < 100 ? h.num : 255;
  if (num < 100 && !/^[a-z]+$/.test(h.code)) refus('humeur de pack invalide');
  const r = { num, code: h.code, nom: propre(h.nom, 20) || h.code, auteur: propre(h.auteur, 24), base: Number.isInteger(h.base) && h.base >= 0 && h.base < 100 ? h.base : 0 };
  for (const k in REGLAGES) { const [a, b, d] = REGLAGES[k], v = h[k] ?? d; if (typeof v !== 'number' || !(v >= a && v <= b)) refus('réglage hors limites : ' + k); r[k] = Math.round(v); }
  if (h.etapes !== undefined) {
    if (!Array.isArray(h.etapes) || h.etapes.length > 6) refus('6 étapes maximum');
    if (h.etapes.length > 1) { r.etapes = h.etapes.map(e => { const o = {}; for (const k of [...POSE, ...Object.keys(TEMPS)]) { const [a, b, d] = REGLAGES[k] ?? TEMPS[k], v = e?.[k] ?? d; if (typeof v !== 'number' || !(v >= a && v <= b)) refus('réglage hors limites : ' + k); o[k] = Math.round(v); } return o; }); for (const k of POSE) r[k] = r.etapes[0][k]; }
  } return r;
}
function codeCustom() {                     // une lettre, cinq caracteres, au moins un chiffre : jamais un mot officiel
  const L = 'abcdefghjkmnpqrstuvwxyz', T = L + '23456789';
  for (;;) { const b = crypto.getRandomValues(new Uint8Array(6)), s = L[b[0] % L.length] + [...b.slice(1)].map(x => T[x % T.length]).join(''); if (/\d/.test(s)) return s; }
}
// Dernier retrait par la moderation : son motif (montre a l'auteur) et qui l'a fait (montre a l'admin seulement).
const NOTES = { visage: 'moderations', humeur: 'moderations', coque: 'c_moderations' }, VOTES = { humeur: 'humeurs_votes', coque: 'c_votes' }, TABLES = { visage: 'visages', humeur: 'humeurs', coque: 'coques' };
const retrait = (col, ref) => `(SELECT motif FROM ${NOTES[col]} WHERE ${col}=${ref} AND faire='retire' ORDER BY id DESC LIMIT 1)`;
const retirePar = (col, ref) => `(SELECT p.pseudo FROM ${NOTES[col]} m LEFT JOIN comptes p ON p.id=m.compte WHERE m.${col}=${ref} AND m.faire='retire' ORDER BY m.id DESC LIMIT 1) par`;
// Publie a la main, sans attendre les votes : meme principe. La decision date de la derniere mise a jour, sinon elle parle d'une version d'avant.
const publie = (col, x) => `(SELECT motif FROM ${NOTES[col]} WHERE ${col}=${x}.id AND faire='public' AND motif IS NOT NULL AND cree>=${x}.maj ORDER BY id DESC LIMIT 1)`;
const publiePar = (col, x) => `(SELECT p.pseudo FROM ${NOTES[col]} m LEFT JOIN comptes p ON p.id=m.compte WHERE m.${col}=${x}.id AND m.faire='public' AND m.motif IS NOT NULL ORDER BY m.id DESC LIMIT 1) par`;
function codeLien() {                       // adresse de partage d'un visage : 8 caracteres au hasard, sans ceux qui se confondent (0 o, 1 l i)
  const T = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 8) s += T[b % 31];
  return s;
}
const COQUE = 'k.id, k.code, k.statut, k.json, c.pseudo, (SELECT COUNT(*) FROM c_votes WHERE coque=k.id AND v=1) pour, (SELECT COUNT(*) FROM c_votes WHERE coque=k.id AND v=-1) contre FROM coques k JOIN comptes c ON c.id=k.compte ';
const sortirC = l => l.map(({ json, pseudo, ...r }) => ({ ...r, auteur: pseudo, coque: JSON.parse(json) }));
const HUMEUR = 'h.id, h.code, h.num, h.statut, h.json, c.pseudo, (SELECT COUNT(*) FROM humeurs_votes WHERE humeur=h.id AND v=1) pour, (SELECT COUNT(*) FROM humeurs_votes WHERE humeur=h.id AND v=-1) contre FROM humeurs h LEFT JOIN comptes c ON c.id=h.compte ';
const sortirH = l => l.map(({ id, statut, json, pseudo, code, num, pour, contre, ...r }) => ({ id, statut, pour, contre, humeur: { ...JSON.parse(json), code, num, auteur: pseudo ?? 'ancien membre' }, ...r }));

// Lien vers un modele 3D : https et sites connus seulement (meme regle que moteur.js).
const SITES = ['makerworld.com', 'printables.com', 'thingiverse.com', 'cults3d.com', 'thangs.com', 'github.com'];
function lien(u) { try { const l = new URL(u); return l.protocol === 'https:' && !l.username && SITES.includes(l.hostname.replace(/^www\./, '')) && l.href.length <= 200 ? l.href : ''; } catch { return ''; } }

const licence = (x, ref = 'v.id') => `(SELECT ${x} FROM licences WHERE visage=${ref} AND actif=1 ORDER BY id DESC LIMIT 1)`;
const CHAMPS = `v.id, (SELECT code FROM liens WHERE visage=v.id) code, v.statut, v.json, v.maj, c.pseudo, (SELECT adresse FROM profils WHERE compte=v.compte AND public=1) profil, (SELECT COUNT(*) FROM aimes WHERE visage=v.id) aime, EXISTS(SELECT 1 FROM valides WHERE visage=v.id) valide, COALESCE(${licence('remix')},'non') licence, ${licence('part')} part, ${licence('vente')} vente, (SELECT COUNT(*) FROM visages r WHERE json_extract(r.json, '$.source.id')=+v.id AND r.statut='public') remix`;
const CHAMPS_VERSION = CHAMPS.replace('v.statut, v.json, v.maj', 'w.statut, w.json, w.maj, 1 version');      // la nouvelle version d'un visage publie, a la place de celle en ligne
const DE = ' FROM visages v JOIN comptes c ON c.id=v.compte ';
const sortir = l => l.map(({ id, statut, json, pseudo, ...r }) => ({ id, statut, visage: { ...JSON.parse(json), auteur: pseudo }, ...r }));
// la meme chose, sans relire ni reecrire le JSON des visages (environ 20 Ko chacun) : presque pas de calcul, meme pour une page entiere
const liste = l => new Response('[' + l.map(({ id, statut, json, pseudo, ...r }) => { const x = JSON.stringify(r).slice(1, -1); return '{"id":' + JSON.stringify(id) + ',"statut":' + JSON.stringify(statut) + ',"visage":' + json.slice(0, -1) + ',"auteur":' + JSON.stringify(pseudo) + '}' + (x ? ',' + x : '') + '}'; }).join(',') + ']', { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

// l'e-mail de connexion, dans la langue du site (public/langue.js)
const LETTRES = {
  fr: c => ['Ton code Mokto : ' + c, `Voici ton code pour te connecter à Mokto : ${c}\n\nIl est valable 10 minutes. Si tu n'as rien demandé, ignore ce message.`],
  en: c => ['Your Mokto code: ' + c, `Here is your code to sign in to Mokto: ${c}\n\nIt is valid for 10 minutes. If you did not ask for it, ignore this message.`],
  es: c => ['Tu código Mokto: ' + c, `Este es tu código para iniciar sesión en Mokto: ${c}\n\nEs válido durante 10 minutos. Si no lo has pedido, ignora este mensaje.`]
};
const lettre = (l, c) => { const [subject, text] = (typeof l === 'string' && Object.hasOwn(LETTRES, l) ? LETTRES[l] : LETTRES.fr)(c); return { subject, text }; };
async function api(rq, env, a, ctx) {
  const url = new URL(rq.url), poste = rq.method === 'POST', t = maintenant();
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p);
  const tout = async (sql, ...p) => (await q(sql, ...p).all()).results, un = (sql, ...p) => q(sql, ...p).first(), val = async (sql, ...p) => Object.values(await un(sql, ...p) ?? {})[0];
  const seuil = async () => await val("SELECT valeur FROM reglages WHERE cle='seuil'") ?? VALIDE;
  const B = badges({ q, tout, un, val, env, t, deBase: DE_BASE }), D = defi({ q, tout, un, env, t, propre, refus });
  let d = {};
  if (poste) {
    if (rq.headers.get('X-Mokto') !== '1') refus('requête refusée', 403);      // un autre site ne peut pas envoyer cet en-tete
    const brut = await rq.text(); if (brut.length > 1500000) refus('envoi trop lourd', 413);
    try { d = JSON.parse(brut); } catch { } if (!d || typeof d !== 'object' || Array.isArray(d)) refus('format inconnu');
  } else if (rq.method !== 'GET') refus('méthode refusée', 405);
  const biscuit = (v, duree) => ({ 'Set-Cookie': `mokto=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${duree}${url.protocol === 'https:' ? '; Secure' : ''}` });
  const mail = () => { const e = typeof d.email === 'string' ? d.email.trim().toLowerCase() : ''; return e.length < 190 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(e) ? e : refus('adresse e-mail invalide'); };

  // ---- sans compte ----
  if (a === 'galerie' && !poste) {                     // les valides d'abord. v=1 : eux seuls ; v=0 : les nouveautes, publiees mais pas encore validees
    const p = Math.max(0, Math.min(500, parseInt(url.searchParams.get('p')) || 0)), v = { 1: ' AND v.id IN (SELECT visage FROM valides)', 0: ' AND v.id NOT IN (SELECT visage FROM valides)' }[url.searchParams.get('v')] ?? '';
    return liste(await tout(`SELECT ${CHAMPS}${DE}WHERE statut='public'${v} ORDER BY valide DESC, maj DESC, v.id DESC LIMIT 24 OFFSET ?`, p * 24));
  }
  if (a === 'retouches' && !poste) return rendre((await tout("SELECT ref, json FROM retouches WHERE genre='base'")).map(x => ({ ref: x.ref, ...JSON.parse(x.json) })));
  if (a === 'remix' && !poste) {                       // les visages publies partis de celui-ci : ?id= pour la communaute, ?base= pour un personnage Mokto
    const id = parseInt(url.searchParams.get('id')) || 0, b = (url.searchParams.get('base') ?? '').slice(0, 24), S = `SELECT ${CHAMPS}${DE}WHERE +statut='public' AND `;      // + : on cherche par la source (index i_remix, i_source_nom), pas par le statut
    return liste(id ? await tout(`SELECT ${CHAMPS}${DE}WHERE +statut='public' AND ` + "json_extract(v.json, '$.source.id')=? ORDER BY maj DESC LIMIT 30", id) : await tout(S + "json_extract(v.json, '$.source.id') IS NULL AND json_extract(v.json, '$.source.auteur')='Mokto' AND json_extract(v.json, '$.source.nom')=? ORDER BY maj DESC LIMIT 30", b));
  }
  if (a === 'visage' && !poste) { const c = url.searchParams.get('code'), r = await un(`SELECT ${CHAMPS}${DE}WHERE statut='public' AND v.id=${c ? '(SELECT visage FROM liens WHERE code=?)' : '?'}`, c || parseInt(url.searchParams.get('id')) || 0); return rendre(r ? sortir([r])[0] : null); }
  // un profil cache, ou qui n'existe pas : la meme reponse, rien ne les distingue. Jamais l'e-mail, ni le numero du compte.
  if ((a === 'profil' || a === 'profil-visages') && !poste) {
    const c = await un('SELECT c.id, c.pseudo FROM profils p JOIN comptes c ON c.id=p.compte WHERE p.adresse=? AND p.public=1', url.searchParams.get('a') ?? ''); if (!c) refus('ce profil n\'existe pas, ou il est caché', 404);
    if (a === 'profil-visages') return liste(await tout(`SELECT ${CHAMPS}${DE}WHERE v.compte=? AND v.statut='public' ORDER BY valide DESC, maj DESC, v.id DESC LIMIT 24 OFFSET ?`, c.id, Math.max(0, Math.min(500, parseInt(url.searchParams.get('p')) || 0)) * 24));
    return rendre({ pseudo: c.pseudo, badges: (await B.gagnes(c.id)).map(({ badge, palier }) => ({ badge, palier })), ...await un("SELECT COUNT(*) visages, COALESCE(SUM(id IN (SELECT visage FROM valides)),0) valides, (SELECT COUNT(DISTINCT f.compte) FROM flashs f JOIN visages w ON w.id=f.visage WHERE w.compte=?1) flashs FROM visages WHERE compte=?1 AND statut='public'", c.id) });
  }
  if (a === 'defi' && !poste) {                        // le defi en cours, et le dernier gagnant
    await D.clore(); if (!await D.actif()) return rendre({ courant: null, gagnant: null }); const courant = await D.enCours(), g = await un("SELECT f.titre, f.gagnant FROM defis f JOIN visages v ON v.id=f.gagnant WHERE v.statut='public' AND f.fin>? ORDER BY f.fin DESC LIMIT 1", t - 31 * JOUR);      // un mois en page d'accueil, pas plus
    return rendre({ courant: courant && { ...courant, visages: await val("SELECT COUNT(*) FROM participations p JOIN visages v ON v.id=p.visage WHERE p.defi=? AND v.statut='public'", courant.id) }, gagnant: g && { titre: g.titre, ...sortir(await tout(`SELECT ${CHAMPS}${DE}WHERE v.id=?`, g.gagnant))[0] } });
  }
  if (a === 'defi-visages' && !poste) return liste(!await D.actif() ? [] : await tout(`SELECT ${CHAMPS}${DE}JOIN participations i ON i.visage=v.id WHERE i.defi=(SELECT id FROM defis WHERE debut<=? AND fin>?) AND v.statut='public' ORDER BY i.cree DESC, v.id DESC LIMIT 24 OFFSET ?`, t, t, Math.max(0, Math.min(500, parseInt(url.searchParams.get('p')) || 0)) * 24));      // les derniers inscrits d'abord : pas de classement
  if (a === 'humeurs' && !poste) {
    const l = sortirH(await tout(`SELECT ${HUMEUR}WHERE statut IN ('officielle','public') ORDER BY num, maj DESC LIMIT 300`));
    return rendre({ officielles: l.filter(x => x.statut === 'officielle').map(x => x.humeur), communaute: l.filter(x => x.statut === 'public'), alias: Object.fromEntries((await tout('SELECT de, vers FROM humeurs_alias')).map(x => [x.de, x.vers])) });
  }
  // les coques : COQUES (wrangler.jsonc) ouvre leur publication. Fermee, chacun garde les siennes dans son compte.
  const ouvert = env.COQUES === '1';
  if (a === 'coques' && !poste) return rendre({ ouvert, coques: ouvert ? sortirC(await tout(`SELECT ${COQUE}WHERE statut='public' ORDER BY maj DESC, k.id DESC LIMIT 200`)) : [] });
  if (a === 'coque' && !poste) return rendre(ouvert ? sortirC(await tout(`SELECT ${COQUE}WHERE statut='public' AND k.code=?`, url.searchParams.get('code') ?? ''))[0] ?? null : null);
  if (a === 'code' && poste) {
    const email = mail(), m = 'm:' + await sha(email), ip = 'i:' + await sha(rq.headers.get('CF-Connecting-IP') ?? '');
    await q('DELETE FROM envois WHERE cree<?', t - 3600).run();
    if (await val('SELECT COUNT(*) FROM envois WHERE qui=?', m) >= 5 || await val('SELECT COUNT(*) FROM envois WHERE qui=?', ip) >= 20) refus('trop de demandes, réessaie dans une heure', 429);
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'), sel = alea(16);
    await env.DB.batch([q('INSERT INTO envois VALUES(?,?),(?,?)', m, t, ip, t), q('REPLACE INTO codes VALUES(?,?,?,0,?)', email, sel, await sha(sel + code), t + 600)]);
    if (env.ESSAI === '1' && ['localhost', '127.0.0.1'].includes(url.hostname)) return rendre({ ok: true, essai: code });
    if (!env.RESEND_KEY) refus("l'envoi d'e-mails n'est pas configuré", 503);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.EXPEDITEUR, to: [email], ...lettre(d.langue, code) }) });
    return r.ok ? rendre({ ok: true }) : refus("le code n'a pas pu être envoyé", 502);
  }
  if (a === 'entrer' && poste) {
    const email = mail(), code = typeof d.code === 'string' ? d.code.trim() : '';
    const c = await un('UPDATE codes SET essais=essais+1 WHERE email=? AND expire>? AND essais<5 RETURNING sel, hash', email, t);   // compte avant de verifier
    if (!c || await sha(c.sel + code) !== c.hash) refus('code faux ou expiré', 403);
    if (!(await q('DELETE FROM codes WHERE email=? AND hash=?', email, c.hash).run()).meta.changes) refus('code faux ou expiré', 403);  // un code ne sert qu'une fois
    await q('INSERT OR IGNORE INTO comptes(email,pseudo,cree) VALUES(?,?,?)', email, 'Mokto ' + (1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000), t).run();
    if (await un('SELECT 1 FROM bloques b JOIN comptes c ON c.id=b.compte WHERE c.email=?', email)) refus('ce compte est bloqué. Pour le contester, écris à contact@moktofaces.com', 403);      // apres le code : seul son proprietaire l'apprend
    const jeton = alea(32);
    await env.DB.batch([q('DELETE FROM sessions WHERE expire<?', t), q('INSERT INTO sessions SELECT ?, id, ? FROM comptes WHERE email=?', await sha(jeton), t + 90 * JOUR, email)]);
    await env.DB.batch(B.pionniers(await B.finBeta(), await val('SELECT id FROM comptes WHERE email=?', email)));
    return rendre({ ok: true }, 200, biscuit(jeton, 90 * JOUR));
  }

  // ---- avec compte ----
  const jeton = await sha(/(?:^|;\s*)mokto=([0-9a-f]{64})/.exec(rq.headers.get('Cookie') ?? '')?.[1] ?? '');
  const moi = await un('SELECT c.*, (SELECT role FROM roles WHERE compte=c.id) role FROM sessions s JOIN comptes c ON c.id=s.compte WHERE jeton=? AND expire>? AND c.id NOT IN (SELECT compte FROM bloques)', jeton, t);
  if (a === 'moi' && !poste && !moi) return rendre({ connecte: false });
  if (!moi) refus("connecte-toi d'abord", 401);
  const uid = moi.id, admin = !!env.ADMIN && env.ADMIN.toLowerCase() === moi.email, role = admin ? 'admin' : moi.role === 'moderateur' ? 'moderateur' : 'membre', modo = role !== 'membre', id = Number.isInteger(d.id) ? d.id : 0;
  if (!poste) {
    if (a === 'moi') return rendre({ connecte: true, pseudoRefuse: await val('SELECT pseudo FROM pseudos_refuses WHERE compte=? AND nouveau=? LIMIT 1', uid, moi.pseudo) ?? null, pseudo: moi.pseudo, email: moi.email, admin, role, seuil: await seuil(), profil: await un('SELECT adresse, public FROM profils WHERE compte=?', uid), ...(admin ? { finBeta: await B.finBeta() ?? null, defis: await D.actif() } : {}), ...(modo ? { alertes: await alertes(env).actif(uid) } : {}), prefs: JSON.parse(moi.prefs ?? 'null') });
    if (a === 'mes') return liste(await tout(`SELECT ${CHAMPS}, CASE WHEN statut IN ('refuse','retire') THEN (SELECT motif FROM moderations WHERE visage=v.id AND faire=v.statut ORDER BY id DESC LIMIT 1) END retrait, CASE WHEN statut='public' THEN ${publie('visage', 'v')} END publie${DE}WHERE v.compte=? ORDER BY maj DESC`, uid));
    if (a === 'mes-versions') return liste(await tout(`SELECT ${CHAMPS_VERSION}, w.motif retrait${DE}JOIN versions w ON w.visage=v.id WHERE v.compte=? AND v.statut='public' ORDER BY w.maj DESC`, uid));
    if (a === 'mes-aimes') return rendre((await tout('SELECT visage FROM aimes WHERE compte=?', uid)).map(x => x.visage));
    if (a === 'mes-badges') { const avancee = await B.attribuer(uid); return rendre({ gagnes: await B.gagnes(uid), avancee, photo: await un('SELECT statut, motif FROM photos WHERE compte=?', uid) }); }
    if (a === 'photos' && modo) return rendre(await tout("SELECT p.id, c.pseudo, p.image FROM photos p JOIN comptes c ON c.id=p.compte WHERE p.statut='attente' AND (? OR p.compte<>?) ORDER BY p.cree LIMIT 10", +admin, uid));
    if (a === 'badges-de' && admin) {        // pour enlever un badge obtenu en trichant : les comptes qui portent ce pseudo
      const l = await tout('SELECT id, pseudo FROM comptes WHERE pseudo=? COLLATE NOCASE LIMIT 10', (url.searchParams.get('pseudo') ?? '').trim());
      return rendre(await Promise.all(l.map(async c => ({ compte: c.id, pseudo: c.pseudo, badges: await tout('SELECT badge, palier, retire FROM badges WHERE compte=? ORDER BY cree, palier', c.id) }))));
    }
    if (a === 'defis' && admin) { await D.clore(); return rendre(await D.tous()); }
    if (a === 'versions' && modo) return liste(await tout(`SELECT ${CHAMPS_VERSION}${DE}JOIN versions w ON w.visage=v.id WHERE w.statut='attente' AND v.statut='public' AND (? OR v.compte<>?) ORDER BY w.maj LIMIT 40`, +admin, uid));
    if (a === 'signales' && modo) return liste(await tout(`SELECT ${CHAMPS}, (SELECT GROUP_CONCAT(motif || CASE WHEN texte<>'' THEN ' : ' || texte ELSE '' END, ' / ') FROM signalements WHERE visage=v.id) motifs${DE}WHERE (statut='attente' OR (statut='public' AND v.id IN (SELECT visage FROM signalements))) AND (? OR v.compte<>?) ORDER BY motifs IS NULL, maj LIMIT 40`, +admin, uid));      // les signales d'abord ; jamais un visage prive
    if (a === 'publies' && admin) return liste(await tout(`SELECT ${CHAMPS}, ${publie('visage', 'v')} publie, ${publiePar('visage', 'v')}${DE}WHERE statut='public' AND ${publie('visage', 'v')} IS NOT NULL ORDER BY maj DESC LIMIT 30`));
    if (a === 'retires' && admin) return liste(await tout(`SELECT ${CHAMPS}, ${retrait('visage', 'v.id')} retrait, ${retirePar('visage', 'v.id')}${DE}WHERE statut='retire' ORDER BY maj DESC LIMIT 60`));
    if (a === 'equipe' && admin) return rendre(await tout('SELECT c.pseudo, c.email, r.role FROM roles r JOIN comptes c ON c.id=r.compte ORDER BY r.cree'));
    if (a === 'collection') {                // ce qui a un coeur : les personnages Mokto par leur nom, le reste tel qu'il est maintenant
      const l = await tout('SELECT genre, ref FROM collection WHERE compte=? ORDER BY cree DESC', uid), de = g => l.filter(x => x.genre === g).map(x => x.ref);
      const ids = de('visage').map(Number).filter(Number.isInteger).slice(0, 500), codes = de('humeur').slice(0, 500), marques = n => Array(n).fill('?').join(',');
      const v = ids.length ? sortir(await tout(`SELECT ${CHAMPS}${DE}WHERE v.id IN (${marques(ids.length)}) AND (statut='public' OR v.compte=?)`, ...ids, uid)) : [];
      const h = codes.length ? sortirH(await tout(`SELECT ${HUMEUR}WHERE h.code IN (${marques(codes.length)}) AND (statut IN ('public','officielle') OR h.compte=?)`, ...codes, uid)) : [];
      return rendre({ base: de('base'), visages: v, humeurs: h });
    }
    if (a === 'packs') return rendre((await tout('SELECT id, nom, json, maj FROM packs WHERE compte=? ORDER BY maj DESC', uid)).map(({ json, ...r }) => ({ ...r, ...JSON.parse(json) })));
    if (a === 'h-mes') return rendre(sortirH(await tout(`SELECT CASE WHEN statut='retire' THEN ${retrait('humeur', 'h.id')} END retrait, CASE WHEN statut='public' THEN ${publie('humeur', 'h')} END publie, ${HUMEUR}WHERE h.compte=? ORDER BY maj DESC`, uid)));
    if (a === 'h-attente') return rendre(sortirH(await tout(`SELECT ${HUMEUR}WHERE statut='attente' AND h.compte<>? ORDER BY maj LIMIT 30`, uid)));
    if (a === 'h-merge' && modo) return rendre(sortirH(await tout(`SELECT (SELECT GROUP_CONCAT(motif || CASE WHEN texte<>'' THEN ' : ' || texte ELSE '' END, ' / ') FROM h_signalements WHERE humeur=h.id) motifs, ${HUMEUR}WHERE statut IN ('attente','public') AND (? OR h.compte<>?) ORDER BY motifs IS NULL, pour-contre DESC, maj LIMIT 60`, +admin, uid)));
    if (a === 'h-publies' && admin) return rendre(sortirH(await tout(`SELECT ${publie('humeur', 'h')} publie, ${publiePar('humeur', 'h')}, ${HUMEUR}WHERE statut='public' AND ${publie('humeur', 'h')} IS NOT NULL ORDER BY maj DESC LIMIT 30`)));
    if (a === 'h-retires' && admin) return rendre(sortirH(await tout(`SELECT ${retrait('humeur', 'h.id')} retrait, ${retirePar('humeur', 'h.id')}, ${HUMEUR}WHERE statut='retire' ORDER BY maj DESC LIMIT 60`)));
    if (a === 'c-mes') return rendre(sortirC(await tout(`SELECT CASE WHEN statut='retire' THEN ${retrait('coque', 'k.id')} END retrait, CASE WHEN statut='public' THEN ${publie('coque', 'k')} END publie, ${COQUE}WHERE k.compte=? ORDER BY maj DESC, k.id DESC`, uid)));
    if (a === 'c-attente') return rendre(sortirC(await tout(`SELECT ${COQUE}WHERE statut='attente' AND k.compte<>? ORDER BY maj LIMIT 30`, uid)));
    if (a === 'c-signales' && modo) return rendre(sortirC(await tout(`SELECT (SELECT GROUP_CONCAT(motif || CASE WHEN texte<>'' THEN ' : ' || texte ELSE '' END, ' / ') FROM c_signalements WHERE coque=k.id) motifs, ${COQUE}WHERE (statut='attente' OR (statut='public' AND k.id IN (SELECT coque FROM c_signalements))) AND (? OR k.compte<>?) ORDER BY motifs IS NULL, maj LIMIT 40`, +admin, uid)));
    if (a === 'c-retires' && admin) return rendre(sortirC(await tout(`SELECT ${retrait('coque', 'k.id')} retrait, ${retirePar('coque', 'k.id')}, ${COQUE}WHERE statut='retire' ORDER BY maj DESC LIMIT 60`)));
    refus('inconnu', 404);
  }
  const mienH = async () => await un('SELECT * FROM humeurs WHERE id=? AND compte=?', id, uid) ?? refus('humeur introuvable', 404);
  const libre = async () => { for (;;) { const c = codeCustom(); if (!await un('SELECT 1 FROM humeurs WHERE code=? UNION SELECT 1 FROM humeurs_alias WHERE de=?', c, c)) return c; } };
  const mien = async () => await un('SELECT * FROM visages WHERE id=? AND compte=?', id, uid) ?? refus('visage introuvable', 404);
  const pasRetire = async f => { if ((await f()).statut === 'retire') refus('retiré par la modération : tu peux seulement le supprimer ou enregistrer une copie', 403); };
  // l'accord de l'auteur pour que d'autres le fassent parler ailleurs (docs/lecteur.md) : range dans le json du visage, jamais accepte tel quel d'un envoi (verifier l'enleve)
  const parlable = async j => {
    const v = JSON.parse(j), s = v.source; if (v.tags?.includes('Pop culture')) refus('un personnage connu ne peut pas être proposé pour « Faire parler »'); if (!s) return;
    if (s.id) { const o = await un("SELECT compte, statut, json_extract(json,'$.parle') parle FROM visages WHERE id=?", s.id); if (!o || (o.compte !== uid && !(o.statut === 'public' && o.parle))) refus('« ' + s.nom + ' », dont il part, est de ' + s.auteur + ', qui n\'a pas accepté cette utilisation'); return; }
    const b = await (await env.ASSETS.fetch(new URL('/galerie/base.json', rq.url))).json(), o = b.find(x => x.nom === s.nom); if (!o || o.tags?.includes('Pop culture')) refus('il part de « ' + s.nom + ' », un personnage connu : il ne peut pas être proposé pour « Faire parler »');
  };
  const mettreParle = oui => q(`UPDATE visages SET json=${oui ? "json_set(json,'$.parle',1)" : "json_remove(json,'$.parle')"} WHERE id=? AND compte=?`, id, uid);
  // les regles de publication : sans accord sur la version en cours, rien n'est propose. La preuve part dans le meme lot que la mise au vote.
  const regles = () => { if (d.regles !== REGLES) refus('il faut accepter les règles de publication. Si tu ne les vois pas, recharge la page'); };
  const prouver = async (genre, json) => { const e = await sha(json); return q(`INSERT INTO accords(compte,genre,ref,regles,empreinte,cree) SELECT x.compte, ?, x.code, ?, ?, ? FROM ${TABLES[genre]} x WHERE x.id=? AND x.statut IN ('prive','refuse')`, genre, REGLES, e, t, id); };
  const prouverV = async json => q("INSERT INTO accords(compte,genre,ref,regles,empreinte,cree) SELECT ?, 'visage', code, ?, ?, ? FROM liens WHERE visage=?", uid, REGLES, await sha(json), t, id);
  const noterE = (type, compte, genre, ref) => q('INSERT INTO evenements(type,compte,genre,ref,cree) VALUES(?,?,?,?,?)', type, compte, genre, ref, t);      // l'historique
  // le label : pose des que le seuil est atteint, jamais retire. ref : un visage, ou rien pour tous (le seuil vient de changer)
  const valider = async ref => { const s = await seuil(), si = `v.statut='public' AND v.id NOT IN (SELECT visage FROM valides) AND (SELECT COUNT(*) FROM aimes WHERE visage=v.id)>=?${ref ? ' AND v.id=?' : ''}`, p = ref ? [s, ref] : [s]; return [q(`INSERT INTO evenements(type,compte,genre,ref,cree) SELECT 'validation', v.compte, 'visage', v.id, ? FROM visages v WHERE ${si}`, t, ...p), q(`INSERT OR IGNORE INTO valides SELECT v.id, ? FROM visages v WHERE ${si}`, t, ...p)]; };
  // d'ou vient ce visage (remix.js), et la licence que son auteur choisit
  const provenance = async v => { const deja = !!id && !!await un('SELECT 1 FROM licences l JOIN visages v ON v.id=l.visage WHERE l.visage=? AND v.compte=? AND l.actif=1 AND l.part IS NOT NULL', id, uid); return { deja, ...await origine(v, { base: v.source ? await personnages() : [], uid, pseudo: moi.pseudo, deja, lire: x => un(`SELECT v.compte, v.statut, v.json, c.pseudo, ${licence('remix')} licence${DE}WHERE v.id=?`, x), licenceDe: x => val(`SELECT ${licence('remix', '?')}`, x) }) }; };      // deja : publie une premiere fois comme remix. Sa source ne change plus (crediter)
  const choisir = async v => {
    if (!REMIX.includes(d.remix)) refus('choisis ce que les autres peuvent faire de ton visage');
    const o = await provenance(v); if (o.refus) refus(o.refus, 403);
    if (connu(v) && d.remix !== 'non') refus('un personnage connu ne peut pas être remixé');
    if (o.mini === 'oui' && d.remix === 'non' && !o.deja) refus('un remix reste ouvert aux remix, comme son original');
    if (d.remix === 'vente' && !o.vente) refus(o.part !== null && o.part < VENTE ? `ton remix change ${Math.floor(o.part * 100)} % du dessin : il en faut au moins ${VENTE * 100} pour autoriser la vente` : 'la vente de ce remix ne peut pas être autorisée');
    return { o, ligne: actif => q('INSERT INTO licences(visage,remix,part,vente,actif,cree) VALUES(?,?,?,?,?,?)', id, d.remix, o.part, +(o.vente && !connu(v)), actif, t) };
  };
  // le credit vient de la base, pas du navigateur. Un visage prive ne livre ni son nom ni son auteur. Un remix enregistre garde sa source.
  const crediter = async (v, avant) => {
    if (avant?.source) v.source = avant.source; const s = v.source; if (!s) return v;
    if (s.id) { const o = await un(`SELECT json_extract(v.json,'$.nom') nom, c.pseudo${DE}WHERE v.id=? AND (v.compte=? OR v.statut='public' OR ${licence('remix')} IS NOT NULL)`, s.id, uid); if (o) v.source = { id: s.id, nom: o.nom, auteur: o.pseudo }; }
    else if (s.auteur === 'Mokto' && !(await personnages()).some(x => x.nom === s.nom)) delete v.source;
    return v;
  };
  const version = () => un('SELECT * FROM versions WHERE visage=?', id);
  // un nouveau pseudo suit sur les remix qui citent l'ancien
  const renommer = (p, compte) => ['visages', 'versions'].map(T => q(`UPDATE ${T} SET json=json_set(json, '$.source.auteur', ?) WHERE json_extract(json, '$.source.id') IN (SELECT id FROM visages WHERE compte=?)`, p, compte));
  // Refus (vote ou moderation) : la version refusee est notee par compte. Une copie ou une nouvelle version trop proche ne repasse pas au vote.
  const noter = (table, genre) => q(`INSERT INTO refus(compte,genre,json,cree) SELECT compte, ?, json, ? FROM ${table} x WHERE id=? AND statut IN ('refuse','retire') AND NOT EXISTS (SELECT 1 FROM refus r WHERE r.compte=x.compte AND r.genre=? AND r.json=x.json)`, genre, t, id, genre);
  const nouveau = async (genre, json) => {
    const x = JSON.parse(json), l = await tout('SELECT json FROM refus WHERE compte=? AND genre=? ORDER BY id DESC LIMIT 30', uid, genre);
    for (const r of l) { const y = JSON.parse(r.json); if (genre === 'coque') { if (memeCoque(y, x)) refus(`la même que « ${y.nom} », déjà refusée : change la taille, les trous ou les découpes (le nom et les couleurs ne suffisent pas)`, 409); continue; } if (genre === 'visage' ? changeVisage(y, x) < MAJEUR : changeHumeur(y, x, { ...REGLAGES, bx: TEMPS.bx, coin: TEMPS.coin, tire: TEMPS.tire }) <= 0.5) refus(genre === 'visage' ? `trop proche de « ${y.nom} », déjà refusé : change nettement le dessin, les yeux ou la bouche (le nom et les couleurs ne suffisent pas)` : `trop proche de « ${y.nom} », déjà refusée : change nettement au moins 3 réglages (le nom ne suffit pas)`, 409); }
  };
  // Moderation. refuse : l'auteur peut soumettre une version nettement modifiee. retire : cette creation est bloquee, seul l'admin remet en ligne.
  // Un moderateur ne touche pas a ses propres creations. Chaque decision est notee dans moderations.
  const SIGN = { visage: 'signalements', humeur: 'h_signalements', coque: 'c_signalements' };
  const personnages = async () => (await env.ASSETS.fetch(new URL('/galerie/base.json', rq.url))).json(), mienC = async () => await un('SELECT * FROM coques WHERE id=? AND compte=?', id, uid) ?? refus('coque introuvable', 404);
  const aValider = () => { if (!admin) ctx.waitUntil(alertes(env).prevenir(t).catch(e => console.error(e))); };      // apres la reponse : un e-mail en panne ne bloque personne
  const signaler = async (table, col) => {
    if (!SIGNALER.includes(d.motif)) refus('choisis un motif');
    if (!await un(`SELECT 1 FROM ${table} WHERE id=? AND statut='public' AND compte<>?`, id, uid)) refus('introuvable', 404);
    await q(`REPLACE INTO ${SIGN[col]} VALUES(?,?,?,?)`, id, uid, d.motif, propre(d.texte, 300)).run();
    if (await val(`SELECT COUNT(*) FROM ${SIGN[col]} WHERE ${col}=?`, id) >= SIGNALEMENTS) await env.DB.batch([q(`UPDATE ${table} SET statut='attente' WHERE id=? AND statut='public'`, id), ...(col === 'visage' ? [] : [q(`DELETE FROM ${VOTES[col]} WHERE ${col}=?`, id)])]);      // les « J'aime » d'un visage restent
    aValider();
    return rendre({ ok: true });
  };
  const moderer = async (table, col) => {
    if (!modo) refus('réservé aux modérateurs', 403);
    const de = { public: admin ? "'attente','public','retire'" : "'attente','public'", refuse: "'attente','public'", retire: "'attente','public'" }, faire = Object.hasOwn(de, d.faire) ? d.faire : refus('action inconnue');
    if (faire === 'retire' && !MOTIFS.includes(d.motif)) refus('choisis un motif');
    const x = propre(d.texte, 300), sansVotes = faire === 'public' && await val(`SELECT statut FROM ${table} WHERE id=?`, id) === 'attente';      // publier avant la fin du vote demande un motif, garder ou remettre en ligne non
    if (sansVotes && !PUBLIER.includes(d.motif)) refus('choisis un motif'); if (sansVotes && d.motif === 'autre' && !x) refus('écris le motif');
    const motif = faire === 'retire' || sansVotes ? d.motif + (x ? ' : ' + x : '') : null, si = `id=? AND statut IN (${de[faire]}) AND (? OR compte<>?)`, p = [id, +admin, uid];
    const r = await env.DB.batch([
      q(`INSERT INTO ${NOTES[col]}(${col},compte,faire,motif,cree) SELECT id,?,?,?,? FROM ${table} WHERE ${si}`, uid, faire, motif, t, ...p),
      q(`DELETE FROM ${SIGN[col]} WHERE ${col} IN (SELECT id FROM ${table} WHERE ${si})`, ...p),
      q(`UPDATE ${table} SET statut=?, maj=? WHERE ${si}`, faire, t, ...p),
      faire === 'public' ? q(`DELETE FROM refus WHERE genre=? AND EXISTS (SELECT 1 FROM ${table} x WHERE x.id=? AND x.statut='public' AND x.compte=refus.compte AND x.json=refus.json)`, col, id) : noter(table, col)]);
    if (!r[0].meta.changes) refus('impossible : déjà traité, ou c\'est ta propre création', 409);
    return rendre({ ok: true });
  };
  // Les visages n'attendent pas de vote : la moderation verifie qu'un visage marche et n'est pas choquant, puis l'accepte. Refuser ou retirer demande un motif, montre a l'auteur.
  // maj : la date de ce que le moderateur a sous les yeux. Si l'auteur a change son visage entre-temps, rien n'est accepte a l'aveugle.
  const modererVisage = async () => {
    if (!modo) refus('réservé aux modérateurs', 403);
    const faire = ['public', 'refuse', 'retire'].includes(d.faire) ? d.faire : refus('action inconnue'), x = propre(d.texte, 300), nouvelle = d.version === true;
    if (faire !== 'public' && !MOTIFS.includes(d.motif)) refus('choisis un motif'); if (faire === 'refuse' && d.motif === 'autre' && !x) refus('écris le motif');
    const motif = faire === 'public' ? null : d.motif + (x ? ' : ' + x : ''), v = await un('SELECT * FROM visages WHERE id=? AND (? OR compte<>?)', id, +admin, uid), w = nouvelle && v ? await version() : null, tard = () => refus('impossible : déjà traité, ou c\'est ta propre création', 409);
    if (!v || (nouvelle ? faire === 'retire' || v.statut !== 'public' || w?.statut !== 'attente' : !(v.statut === 'attente' || v.statut === 'public' || (admin && v.statut === 'retire' && faire === 'public')))) tard();
    const lu = nouvelle ? w : v; if (faire === 'public' && lu.statut === 'attente' && d.maj !== lu.maj) refus('son auteur vient de le changer : recharge la page et regarde-le à nouveau', 409);
    const note = f => q('INSERT INTO moderations(visage,compte,faire,motif,cree) VALUES(?,?,?,?,?)', id, uid, f, motif, t), activer = q('UPDATE licences SET actif=1 WHERE id=(SELECT MAX(id) FROM licences WHERE visage=?)', id);
    const remix = q("INSERT INTO evenements(type,compte,genre,ref,cree) SELECT 'remix',?1,'visage',?2,?3 WHERE EXISTS (SELECT 1 FROM licences WHERE visage=?2 AND actif=1 AND part IS NOT NULL) AND NOT EXISTS (SELECT 1 FROM evenements WHERE type='remix' AND genre='visage' AND ref=?2)", v.compte, id, t);      // apres « activer ». Une seule fois par visage
    const label = faire === 'public' ? await valider(id) : [];
    if (nouvelle) {
      const r = await env.DB.batch(faire === 'public'
        ? [q("UPDATE visages SET json=(SELECT json FROM versions WHERE visage=visages.id), maj=? WHERE id=? AND statut='public' AND EXISTS (SELECT 1 FROM versions WHERE visage=visages.id AND statut='attente' AND maj=?)", t, id, w.maj), q("DELETE FROM versions WHERE visage=? AND statut='attente' AND maj=?", id, w.maj)]
        : [q("UPDATE versions SET statut='refuse', motif=?, maj=? WHERE visage=? AND statut='attente' AND maj=?", motif, t, id, w.maj)]);
      if (!r[0].meta.changes) tard(); await env.DB.batch([note(faire === 'public' ? 'version' : 'version refusee'), ...(faire === 'public' ? [activer, remix] : []), noterE(faire === 'public' ? 'publication' : 'refus', v.compte, 'visage', id)]); if (faire === 'public') await B.attribuer(v.compte);
      return rendre({ ok: true });
    }
    const r = await q('UPDATE visages SET statut=?, maj=CASE WHEN statut=? THEN maj ELSE ? END WHERE id=? AND statut=? AND maj=?', faire, faire, t, id, v.statut, v.maj).run(); if (!r.meta.changes) tard();
    await env.DB.batch([note(faire), q('DELETE FROM signalements WHERE visage=?', id),
      ...(faire === 'public' ? [...(v.statut === 'attente' ? [activer, remix] : []), ...label, q("DELETE FROM refus WHERE genre='visage' AND compte=? AND json=?", v.compte, v.json)] : []), ...(faire === 'retire' ? [noter('visages', 'visage')] : []),
      ...(faire === v.statut ? [] : [noterE({ public: 'publication', refuse: 'refus', retire: 'retrait' }[faire], v.compte, 'visage', id)])]); if (faire === 'public') await B.attribuer(v.compte);
    return rendre({ ok: true });
  };
  // Supprimer un compte : le sien, ou celui d'un membre par l'admin. Les humeurs officielles restent, les cartes s'en servent.
  const effacer = (c, email) => env.DB.batch([q("DELETE FROM humeurs WHERE compte=? AND statut<>'officielle'", c), q('DELETE FROM collection WHERE compte=?', c), q('DELETE FROM packs WHERE compte=?', c), q('DELETE FROM comptes WHERE id=?', c), q('DELETE FROM codes WHERE email=?', email)]);
  // Le membre vise par l'admin. Le pseudo affiche est verifie aussi : un numero de compte supprime peut resservir.
  const membre = async (moiAussi = false) => {
    if (!admin) refus("réservé à l'administrateur", 403);
    const c = await un('SELECT id, pseudo, email FROM comptes WHERE id=?', id) ?? refus('compte introuvable', 404);
    if (c.id === uid && !moiAussi) refus('impossible sur ton propre compte', 409); if (d.pseudo !== c.pseudo) refus('ce compte a changé, recharge la liste', 409);
    return c;
  };
  await D.clore();      // avant toute action : un « J'aime » ou un retrait apres la fin ne change pas le gagnant
  switch (a) {
    case 'sortir': await q('DELETE FROM sessions WHERE jeton=?', jeton).run(); return rendre({ ok: true }, 200, biscuit('', 0));
    case 'effacer': await effacer(uid, moi.email); return rendre({ ok: true }, 200, biscuit('', 0));
    case 'pseudo': { const p = propre(d.pseudo, 24); if (p.length < 2) refus('pseudo trop court'); if ((await tout('SELECT pseudo FROM pseudos_refuses WHERE compte=?', uid)).some(x => plat(x.pseudo) === plat(p))) refus('ce pseudo a été refusé par la modération'); await env.DB.batch([q('UPDATE comptes SET pseudo=? WHERE id=?', p, uid), ...renommer(p, uid)]); return rendre({ pseudo: p }); }
    case 'prefs': { if (!d.prefs || typeof d.prefs !== 'object') refus('format inconnu'); const p = JSON.stringify(d.prefs); if (p.length > 1400000) refus('préférences trop lourdes'); await q('UPDATE comptes SET prefs=? WHERE id=?', p, uid).run(); return rendre({ ok: true }); }
    case 'coeur': {                          // ajoute a ma collection, ou retire
      const g = d.genre, ref = typeof d.ref === 'string' ? d.ref : String(d.ref ?? '');
      if (!['base', 'visage', 'humeur'].includes(g) || !ref || ref.length > 40 || /[\u0000-\u001f<>]/.test(ref)) refus('format inconnu');
      if (!d.garder) { await q('DELETE FROM collection WHERE compte=? AND genre=? AND ref=?', uid, g, ref).run(); return rendre({ garde: false }); }
      if (await val('SELECT COUNT(*) FROM collection WHERE compte=?', uid) >= 500) refus('500 éléments maximum dans ta collection');
      await q('INSERT OR IGNORE INTO collection VALUES(?,?,?,?)', uid, g, ref, t).run(); return rendre({ garde: true });
    }
    case 'pack': {                           // une selection enregistree : ses visages en entier, ses humeurs en plus des officielles
      const nom = propre(d.nom, 30) || 'Mon pack', v = d.visages, h = d.humeurs;
      if (!Array.isArray(v) || v.length > 24 || !Array.isArray(h) || h.length > 60) refus('format inconnu');
      const j = JSON.stringify({ nom, visages: v.map(x => ({ ...verifier(x), ...(Number.isInteger(x.vid) && x.vid > 0 ? { vid: x.vid } : {}) })), humeurs: h.map(verifierHumeurPack) }); if (j.length > 1400000) refus('pack trop lourd : retire quelques visages');
      if (id) { if (!(await q('UPDATE packs SET nom=?, json=?, maj=? WHERE id=? AND compte=?', nom, j, t, id, uid).run()).meta.changes) refus('pack introuvable', 404); return rendre({ id }); }
      if (await val('SELECT COUNT(*) FROM packs WHERE compte=?', uid) >= 50) refus('50 packs maximum');
      return rendre(await un('INSERT INTO packs(compte,nom,json,maj) VALUES(?,?,?,?) RETURNING id', uid, nom, j, t));
    }
    case 'pack-supprimer': await q('DELETE FROM packs WHERE id=? AND compte=?', id, uid).run(); return rendre({ ok: true });
    case 'garder': {
      const f = id ? await mien() : null; if (f) await pasRetire(mien);
      const enLigne = f?.statut === 'public', w = enLigne ? await version() : null, j = JSON.stringify(await crediter(verifier(d.visage), f && JSON.parse((w ?? f).json)));
      if (enLigne) { await q("REPLACE INTO versions VALUES(?,?,'prive',NULL,?)", id, j, t).run(); return rendre({ id, version: true }); }      // celle en ligne ne bouge pas
      if (f) { await env.DB.batch([q("UPDATE visages SET json=?, statut='prive', maj=? WHERE id=? AND statut NOT IN ('public','retire')", j, t, id), q('DELETE FROM signalements WHERE visage=?', id)]); return rendre({ id }); }
      if (await val('SELECT COUNT(*) FROM visages WHERE compte=?', uid) >= 200) refus('200 visages maximum par compte');
      const n = await un("INSERT INTO visages(id,compte,json,statut,maj) SELECT 1+MAX(COALESCE((SELECT MAX(id) FROM visages),0),COALESCE((SELECT MAX(visage) FROM licences),0)),?,?,'prive',? RETURNING id", uid, j, t);      // un numero ne ressert pas : les remix d'un visage efface le citent encore
      while (!(await q('INSERT OR IGNORE INTO liens VALUES(?,?)', codeLien(), n.id).run()).meta.changes);      // code deja pris : un autre
      return rendre(n);
    }
    case 'provenance': {
      const v = verifier(d.visage), o = await provenance(v), e = connu(v) || (id && (await mien()).statut === 'public') ? null : await D.enCours();
      return rendre({ defi: e && { ...e, inscrit: !!await D.inscrit(e, id) }, mini: o.deja ? 'non' : o.mini, part: o.part, vente: o.vente, refus: o.refus, remix: !!o.source });
    }      // avant de proposer : ce que l'auteur pourra choisir
    case 'soumettre': {                      // un visage, ou la nouvelle version d'un visage en ligne
      regles(); const f = await mien(); await pasRetire(mien);
      const w = f.statut === 'public' ? await version() ?? refus('déjà publié') : null, x = w ?? f; if (!['prive', 'refuse'].includes(x.statut)) refus('déjà soumis');
      await nouveau('visage', x.json); const v = JSON.parse(x.json), c = await choisir(v);
      const e = w ? null : await D.enCours(); if (d.defi && (d.defi !== e?.id || connu(v))) refus(connu(v) ? 'un personnage connu ne peut pas participer au défi' : 'ce défi est fini');      // seulement la premiere publication, pas une nouvelle version
      if (d.remix === 'non' && d.parle === true) await parlable(x.json);
      if (await val("SELECT (SELECT COUNT(*) FROM visages WHERE compte=?1 AND statut='attente') + (SELECT COUNT(*) FROM versions w JOIN visages v ON v.id=w.visage WHERE v.compte=?1 AND w.statut='attente')", uid) >= 10) refus('10 visages en attente maximum');
      if (c.o.source) v.source = c.o.source; else delete v.source; delete v.parle; if (d.remix !== 'non' || d.parle === true) v.parle = 1;      // un remix permis emporte aussi « Faire parler »
      const j = JSON.stringify(v), r = await (w ? q("UPDATE versions SET json=?, statut='attente', motif=NULL, maj=? WHERE visage=? AND statut IN ('prive','refuse') AND json=?", j, t, id, x.json) : q("UPDATE visages SET json=?, statut='attente', maj=? WHERE id=? AND statut IN ('prive','refuse') AND json=?", j, t, id, x.json)).run();
      if (!r.meta.changes) refus('ce visage vient de changer, recommence', 409);
      await env.DB.batch([await prouverV(j), c.ligne(0), noterE('soumission', uid, 'visage', id), ...D.inscrire(e, id, !!d.defi)]); aValider(); return rendre({ ok: true });
    }
    case 'licence': {                        // l'auteur change d'avis : fermer les remix (ceux deja faits restent), ou les ouvrir, avec son accord
      const f = await mien(); if (f.statut !== 'public') refus('ce visage n\'est pas publié');
      if (d.remix === 'non') { await q("INSERT INTO licences(visage,remix,part,vente,actif,cree) SELECT visage,'non',part,vente,1,? FROM licences WHERE visage=? AND actif=1 ORDER BY id DESC LIMIT 1", t, id).run(); return rendre({ licence: 'non' }); }
      regles(); const v = JSON.parse(f.json), c = await choisir(v); await env.DB.batch([await prouverV(f.json), c.ligne(1), mettreParle(true)]); return rendre({ licence: d.remix });
    }
    case 'parler': { const f = await mien(); if (d.oui === true) { await pasRetire(mien); await parlable(f.json); } else if (['oui', 'vente'].includes(await val(`SELECT ${licence('remix', '?')}`, id))) refus('ta licence de remix le permet déjà : ferme d\'abord les remix'); await mettreParle(d.oui === true).run(); return rendre({ parle: d.oui === true }); }
    case 'retirer': await pasRetire(mien); await env.DB.batch([q("UPDATE visages SET json=COALESCE((SELECT json FROM versions WHERE visage=visages.id),json), statut='prive' WHERE id=? AND statut<>'retire'", id), q('DELETE FROM versions WHERE visage=?', id)]); return rendre({ ok: true });      // le brouillon reprend la derniere version
    case 'version-supprimer': await mien(); await q('DELETE FROM versions WHERE visage=?', id).run(); return rendre({ ok: true });
    case 'supprimer': await mien(); await q('DELETE FROM visages WHERE id=?', id).run(); return rendre({ ok: true });
    case 'aimer': {                          // « J'aime » : une voix par compte, jamais pour soi, qui se retire
      if (!await un("SELECT 1 FROM visages WHERE id=? AND statut='public'", id)) refus('ce visage n\'est plus publié', 404);
      if (await un('SELECT 1 FROM visages WHERE id=? AND compte=?', id, uid)) refus('tu ne peux pas voter pour ton propre visage', 403);
      if (d.oui === false) await env.DB.batch([q("INSERT INTO evenements(type,genre,ref,cree) SELECT 'vote retire','visage',visage,? FROM aimes WHERE visage=? AND compte=?", t, id, uid), q('DELETE FROM aimes WHERE visage=? AND compte=?', id, uid)]);
      else { const r = await q("INSERT OR IGNORE INTO aimes SELECT id, ?, ? FROM visages WHERE id=? AND statut='public' AND compte<>?", uid, t, id, uid).run(); await env.DB.batch([...(r.meta.changes ? [noterE('vote', null, 'visage', id)] : []), ...await valider(id)]); }
      return rendre(await un('SELECT (SELECT COUNT(*) FROM aimes WHERE visage=?1) aime, EXISTS(SELECT 1 FROM valides WHERE visage=?1) valide, EXISTS(SELECT 1 FROM aimes WHERE visage=?1 AND compte=?2) oui', id, uid));
    }
    case 'flash': await B.flasher(d.visages, uid); return rendre({ ok: true });      // en arriere-plan, apres un envoi reussi
    case 'badges-locaux': await env.DB.batch([...B.locaux(d.badges, uid), q('SELECT 1')]); return rendre({ gagnes: await B.gagnes(uid) });
    case 'badges-vus': await q('UPDATE badges SET vu=1 WHERE compte=?', uid).run(); return rendre({ ok: true });
    case 'badges-fetes': await q('UPDATE badges SET fete=1 WHERE compte=?', uid).run(); return rendre({ ok: true });      // sa carte a joue les confettis
    case 'badge-enlever': {                  // l'admin, pour un abus. Il peut le rendre
      if (!admin) refus("réservé à l'administrateur", 403);
      if (!B.connu(d.badge, d.palier)) refus('badge inconnu');
      const r = await q('UPDATE badges SET retire=? WHERE compte=? AND badge=? AND palier=? AND retire<>?', +(d.rendre !== true), id, d.badge, d.palier, +(d.rendre !== true)).run(); if (!r.meta.changes) refus('introuvable', 404);
      await q('INSERT INTO evenements(type,compte,genre,ref,cree) VALUES(?,?,?,?,?)', d.rendre === true ? 'badge rendu' : 'badge retire', id, d.badge, d.palier, t).run(); return rendre({ ok: true });
    }
    case 'profil': {                         // montrer ou cacher son profil. L'adresse ne change pas
      if (typeof d.public !== 'boolean') refus('format inconnu');
      await q('INSERT INTO profils VALUES(?,?,?,?) ON CONFLICT(compte) DO UPDATE SET public=excluded.public, maj=excluded.maj', uid, codeLien(), +d.public, t).run(); return rendre(await un('SELECT adresse, public FROM profils WHERE compte=?', uid));
    }
    case 'photo': {
      if ((await B.gagnes(uid)).some(x => x.badge === 'corps')) refus('tu as déjà ce badge'); if (!photoPropre(d.image)) refus('photo illisible : essaie avec une autre');
      if (await val("SELECT COUNT(*) FROM photos WHERE statut='attente'") >= 200) refus('trop de photos attendent déjà, réessaie dans quelques jours', 429);      // la base ne se remplit pas de photos
      await q("REPLACE INTO photos(compte,image,statut,cree) VALUES(?,?,'attente',?)", uid, d.image, t).run(); aValider(); return rendre({ statut: 'attente' });
    }
    case 'photo-retirer': await q('DELETE FROM photos WHERE compte=?', uid).run(); return rendre({ ok: true });
    case 'photo-moderer': {                  // oui ou non, et l'image s'efface
      if (!modo) refus('réservé aux modérateurs', 403);
      if (d.oui !== true && !B.PHOTO.includes(d.motif)) refus('choisis un motif');
      const p = await un("UPDATE photos SET image=NULL, statut=?, motif=? WHERE id=? AND statut='attente' AND (? OR compte<>?) RETURNING compte", d.oui === true ? 'acceptee' : 'refusee', d.oui === true ? null : d.motif, id, +admin, uid) ?? refus('impossible : déjà traité, ou c\'est ta propre photo', 409);
      if (d.oui === true) await env.DB.batch(B.donner('corps', 0, 'c.id=?', p.compte)); return rendre({ ok: true });
    }
    case 'defi': case 'defi-supprimer': case 'defi-gagnant': {      // l'admin : creer ou changer un defi, le supprimer, departager les premiers
      if (!admin) refus("réservé à l'administrateur", 403);
      if (a === 'defi') await D.ecrire(id, d); else if (a === 'defi-gagnant') await D.trancher(id, d.visage); else if (!(await q('DELETE FROM defis WHERE id=?', id).run()).meta.changes) refus('introuvable', 404);
      return rendre({ ok: true });
    }
    case 'reglage': {                        // l'admin change le seuil : les visages qui l'atteignent sont valides, aucun ne perd son label
      if (!admin) refus("réservé à l'administrateur", 403);
      if (d.cle === 'fin_beta') {            // null : la beta continue. Ceux d'avant l'ancienne date et ceux d'avant la nouvelle sont Pionniers : deplacer la date n'enleve rien a personne
        if (d.valeur !== null && (!Number.isInteger(d.valeur) || d.valeur < 1e9 || d.valeur > 1e11)) refus('date invalide');
        const avant = await B.finBeta(); await env.DB.batch([...B.pionniers(avant), ...B.pionniers(d.valeur), d.valeur === null ? q("DELETE FROM reglages WHERE cle='fin_beta'") : q("REPLACE INTO reglages VALUES('fin_beta',?,?)", d.valeur, t)]); return rendre({ finBeta: d.valeur });
      }
      if (d.cle === 'defis') { if (typeof d.valeur !== 'boolean') refus('format inconnu'); await q("REPLACE INTO reglages VALUES('defis',?,?)", +d.valeur, t).run(); return rendre({ defis: d.valeur }); }
      if (d.cle !== 'seuil' || !Number.isInteger(d.valeur) || d.valeur < 1 || d.valeur > 100000) refus('un nombre entier, à partir de 1');
      await q("REPLACE INTO reglages VALUES('seuil',?,?)", d.valeur, t).run(); const r = await env.DB.batch(await valider()); return rendre({ seuil: d.valeur, valides: r[1].meta.changes });
    }
    case 'signaler': return signaler('visages', 'visage');
    case 'h-signaler': return signaler('humeurs', 'humeur');
    // ---- coques de l'atelier 3D ----
    case 'c-garder': {
      const j = JSON.stringify(verifierCoque(d.coque, await personnages(), propre, refus));
      if (id) { const k = await mienC(); if (k.statut === 'public') refus('cette coque est déjà publiée : enregistre une copie'); await pasRetire(mienC); await env.DB.batch([q("UPDATE coques SET json=?, statut='prive', maj=? WHERE id=? AND statut NOT IN ('public','retire')", j, t, id), q('DELETE FROM c_votes WHERE coque=?', id), q('DELETE FROM c_signalements WHERE coque=?', id)]); return rendre({ id, code: k.code }); }
      if (await val('SELECT COUNT(*) FROM coques WHERE compte=?', uid) >= 100) refus('100 coques maximum par compte');
      for (;;) { const n = await un("INSERT OR IGNORE INTO coques(compte,code,json,statut,maj) VALUES(?,?,?,'prive',?) RETURNING id, code", uid, codeLien(), j, t); if (n) return rendre(n); }      // code deja pris : un autre
    }
    case 'c-soumettre': {
      if (!ouvert) refus('la publication des coques n\'est pas encore ouverte', 403);
      regles(); await pasRetire(mienC); const k = await mienC(); if (!['prive', 'refuse'].includes(k.statut)) refus('déjà soumise');
      if (coqueConnue(JSON.parse(k.json), await personnages())) refus('la coque d\'un personnage connu reste pour toi : elle ne se publie pas');
      await nouveau('coque', k.json); if (await val("SELECT COUNT(*) FROM coques WHERE compte=? AND statut='attente'", uid) >= 10) refus('10 coques en attente maximum');
      await env.DB.batch([await prouver('coque', k.json), q('DELETE FROM c_votes WHERE coque=?', id), q('DELETE FROM c_signalements WHERE coque=?', id), q("UPDATE coques SET statut='attente', maj=? WHERE id=? AND statut IN ('prive','refuse')", t, id)]); aValider(); return rendre({ ok: true });
    }
    case 'c-retirer': await pasRetire(mienC); await q("UPDATE coques SET statut='prive' WHERE id=? AND statut<>'retire'", id).run(); return rendre({ ok: true });
    case 'c-supprimer': await mienC(); await q('DELETE FROM coques WHERE id=?', id).run(); return rendre({ ok: true });
    case 'c-voter': {
      const r = await env.DB.batch([
        q("REPLACE INTO c_votes SELECT id, ?, ? FROM coques WHERE id=? AND statut='attente' AND compte<>?", uid, d.pour ? 1 : -1, id, uid),
        q(`UPDATE coques SET maj=?, statut=CASE WHEN (SELECT SUM(v) FROM c_votes WHERE coque=coques.id)>0 THEN 'public' ELSE 'refuse' END WHERE id=? AND statut='attente' AND ABS((SELECT SUM(v) FROM c_votes WHERE coque=coques.id))>=${SEUIL}`, t, id),
        q('SELECT statut FROM coques WHERE id=?', id), noter('coques', 'coque')]);
      if (!r[0].meta.changes) refus("cette coque n'est plus à valider", 404);
      return rendre(r[2].results[0]);
    }
    case 'c-signaler': return signaler('coques', 'coque');
    case 'c-moderer': return moderer('coques', 'coque');
    // ---- humeurs ----
    case 'h-garder': {
      const j = JSON.stringify(verifierHumeur(d.humeur));
      if (id) { const h = await mienH(); if (['public', 'officielle'].includes(h.statut)) refus('cette humeur est déjà publiée : enregistre une copie'); await pasRetire(mienH); await env.DB.batch([q("UPDATE humeurs SET json=?, statut='prive', accord=NULL, maj=? WHERE id=? AND statut NOT IN ('public','officielle','retire')", j, t, id), q('DELETE FROM h_signalements WHERE humeur=?', id), q('DELETE FROM humeurs_votes WHERE humeur=?', id)]); return rendre({ id, code: h.code }); }
      if (await val('SELECT COUNT(*) FROM humeurs WHERE compte=?', uid) >= 100) refus('100 humeurs maximum par compte');
      return rendre(await un("INSERT INTO humeurs(compte,code,json,statut,maj) VALUES(?,?,?,'prive',?) RETURNING id, code", uid, await libre(), j, t));
    }
    case 'h-soumettre':                      // accord : elle pourra devenir officielle et open source, avec le nom de l'auteur
      if (d.accord !== true) refus("il faut accepter que l'humeur puisse devenir officielle");
      regles(); await pasRetire(mienH);
      if (!['prive', 'refuse'].includes((await mienH()).statut)) refus('déjà soumise');
      await nouveau('humeur', (await mienH()).json);
      if (await val("SELECT COUNT(*) FROM humeurs WHERE compte=? AND statut='attente'", uid) >= 10) refus('10 humeurs en attente maximum');
      await env.DB.batch([await prouver('humeur', (await mienH()).json), q('DELETE FROM humeurs_votes WHERE humeur=?', id), q('DELETE FROM h_signalements WHERE humeur=?', id), q("UPDATE humeurs SET statut='attente', accord=?, maj=? WHERE id=? AND statut IN ('prive','refuse')", t, t, id)]); aValider(); return rendre({ ok: true });
    case 'h-retirer': case 'h-supprimer':
      if ((await mienH()).statut === 'officielle') refus('une humeur officielle ne peut plus être retirée');
      if (a === 'h-retirer') await pasRetire(mienH);
      await q(a === 'h-retirer' ? "UPDATE humeurs SET statut='prive', accord=NULL WHERE id=? AND statut NOT IN ('officielle','retire')" : "DELETE FROM humeurs WHERE id=? AND statut<>'officielle'", id).run(); return rendre({ ok: true });
    case 'h-voter': {
      const r = await env.DB.batch([
        q("REPLACE INTO humeurs_votes SELECT id, ?, ? FROM humeurs WHERE id=? AND statut='attente' AND compte<>?", uid, d.pour ? 1 : -1, id, uid),
        q(`UPDATE humeurs SET maj=?, statut=CASE WHEN (SELECT SUM(v) FROM humeurs_votes WHERE humeur=humeurs.id)>0 THEN 'public' ELSE 'refuse' END WHERE id=? AND statut='attente' AND ABS((SELECT SUM(v) FROM humeurs_votes WHERE humeur=humeurs.id))>=${SEUIL}`, t, id),
        q('SELECT statut FROM humeurs WHERE id=?', id), noter('humeurs', 'humeur')]);
      if (!r[0].meta.changes) refus("cette humeur n'est plus à valider", 404);
      return rendre(r[2].results[0]);
    }
    case 'h-moderer': return moderer('humeurs', 'humeur');
    case 'h-fusionner': {                    // une custom devient officielle, ou est redirigee vers une officielle. Son ancien code marche toujours.
      if (!admin) refus("réservé à l'administrateur", 403);
      const h = await un("SELECT * FROM humeurs WHERE id=? AND statut IN ('attente','public') AND accord IS NOT NULL", id) ?? refus('humeur introuvable', 404);
      if (typeof d.vers === 'string') {
        if (!DE_BASE.includes(d.vers) && !await un("SELECT 1 FROM humeurs WHERE code=? AND statut='officielle'", d.vers)) refus('humeur officielle inconnue');
        await env.DB.batch([q('INSERT INTO humeurs_alias VALUES(?,?)', h.code, d.vers), q("UPDATE humeurs SET code=?, statut='prive', accord=NULL, maj=? WHERE id=?", await libre(), t, id), q('DELETE FROM humeurs_votes WHERE humeur=?', id)]);      // l'auteur garde sa version, en prive
        return rendre({ code: d.vers });
      }
      const code = typeof d.code === 'string' ? d.code.trim().toLowerCase() : '';
      if (!/^[a-z]{3,15}$/.test(code) || code === 'auto') refus('nom officiel : 3 à 15 lettres, sans accent ni espace');
      if (DE_BASE.includes(code) || await un('SELECT 1 FROM humeurs WHERE code=?', code)) refus('ce nom officiel existe déjà');
      if (await val('SELECT COALESCE(MAX(num),4) FROM humeurs') >= 99) refus('il ne reste plus de numéro officiel');
      const r = await env.DB.batch([q('INSERT INTO humeurs_alias VALUES(?,?)', h.code, code), q("UPDATE humeurs SET code=?, num=(SELECT COALESCE(MAX(num),4)+1 FROM humeurs), statut='officielle', maj=? WHERE id=? RETURNING code, num", code, t, id), noterE('humeur officielle', h.compte, 'humeur', id)]);
      await B.attribuer(h.compte); return rendre(r[1].results[0]);
    }
    case 'b-retoucher': {                    // un visage de base : le masquer, le renommer, changer ses categories (ref = son nom d'origine)
      if (!admin) refus("réservé à l'administrateur", 403);
      const ref = propre(d.ref, 24) || refus('format inconnu'), nom = propre(d.nom, 24);
      const r = { ...(d.cache === true ? { cache: true } : {}), ...(nom && nom !== ref ? { nom } : {}), ...(Array.isArray(d.tags) ? { tags: lesTags(d.tags) } : {}) };
      if (!Object.keys(r).length) await q("DELETE FROM retouches WHERE genre='base' AND ref=?", ref).run();
      else await q("INSERT INTO retouches VALUES('base',?,?,?) ON CONFLICT(genre, ref) DO UPDATE SET json=excluded.json, maj=excluded.maj", ref, JSON.stringify(r), t).run();
      return rendre({ ok: true });
    }
    case 'meta': {                           // un visage de la communaute : son nom et ses categories
      if (!admin) refus("réservé à l'administrateur", 403);
      const v = await un('SELECT json FROM visages WHERE id=?', id) ?? refus('visage introuvable', 404), j = JSON.parse(v.json), nom = propre(d.nom, 24);
      if (nom) j.nom = nom; if (Array.isArray(d.tags)) { const l = lesTags(d.tags); if (l.length) j.tags = l; else delete j.tags; }
      await q('UPDATE visages SET json=? WHERE id=?', JSON.stringify(j), id).run(); return rendre({ ok: true });
    }
    case 'moderer': return modererVisage();
    case 'pseudo-refuser': {                 // l'auteur d'un visage ou d'une humeur en ligne reprend un pseudo neutre, et ne peut plus remettre l'ancien
      if (!modo) refus('réservé aux modérateurs', 403);
      const c = await un(`SELECT c.id, c.pseudo, c.email FROM ${Object.hasOwn(TABLES, d.genre) ? TABLES[d.genre] : 'visages'} x JOIN comptes c ON c.id=x.compte WHERE x.id=? AND x.statut IN ('attente','public')`, id) ?? refus('introuvable', 404);
      if (c.id === uid || c.email === env.ADMIN?.toLowerCase()) refus('impossible : change ton pseudo toi-même, et celui de l\'administrateur ne se refuse pas', 409);
      if (d.pseudo !== c.pseudo) refus('ce pseudo a déjà changé', 409);
      const neuf = 'Mokto ' + (1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
      await env.DB.batch([
        q('INSERT INTO pseudos_refuses VALUES(?,?,?,?,?)', c.id, c.pseudo, neuf, uid, t), q('UPDATE comptes SET pseudo=? WHERE id=?', neuf, c.id),
        ...renommer(neuf, c.id),      // les remix citent son nom
        q("DELETE FROM signalements WHERE motif='pseudo' AND visage IN (SELECT id FROM visages WHERE compte=?)", c.id), q("DELETE FROM h_signalements WHERE motif='pseudo' AND humeur IN (SELECT id FROM humeurs WHERE compte=?)", c.id), q("DELETE FROM c_signalements WHERE motif='pseudo' AND coque IN (SELECT id FROM coques WHERE compte=?)", c.id)]);
      return rendre({ pseudo: neuf });
    }
    case 'alertes': {                        // chacun garde ou coupe ses e-mails de moderation
      if (!modo) refus('réservé aux modérateurs', 403);
      if (typeof d.oui !== 'boolean') refus('format inconnu');
      await q(d.oui ? 'DELETE FROM alertes_non WHERE compte=?' : 'INSERT OR IGNORE INTO alertes_non VALUES(?)', uid).run(); return rendre({ alertes: d.oui });
    }
    case 'membres': {                        // la liste, pour l'admin. En POST : une adresse e-mail cherchee ne reste pas dans les journaux
      if (!admin) refus("réservé à l'administrateur", 403);
      const m = propre(d.cherche, 190), p = Number.isInteger(d.p) ? Math.max(0, Math.min(5000, d.p)) : 0, choix = (l, v, defaut) => l[v === undefined ? defaut : typeof v === 'string' && Object.hasOwn(l, v) ? v : refus('format inconnu')], tri = choix(TRIS, d.tri, 'recents');
      const si = `(?1='' OR instr(lower(c.pseudo), lower(?1)) OR instr(c.email, lower(?1))) AND ${choix(MEMBRES, d.filtre, 'tous')}`;
      const [n, l] = await env.DB.batch([q(`SELECT COUNT(*) n FROM comptes c WHERE ${si}`, m), q(`SELECT c.id, c.pseudo, c.email, c.cree, CASE WHEN c.email=?2 THEN 'admin' ELSE COALESCE((SELECT role FROM roles WHERE compte=c.id),'membre') END role, EXISTS(SELECT 1 FROM bloques WHERE compte=c.id) bloque, (SELECT motif FROM bloques_motifs WHERE compte=c.id) motif, ${Object.values(TABLES).map(T => `(SELECT COUNT(*) FROM ${T} WHERE compte=c.id AND statut IN ('public','attente'))`).join('+')} creations, (SELECT COUNT(*) FROM visages WHERE compte=c.id AND statut='public') visages FROM comptes c WHERE ${si} ORDER BY ${tri} LIMIT 30 OFFSET ?3`, m, env.ADMIN.toLowerCase(), p * 30)]);
      return rendre({ total: n.results[0].n, membres: l.results });
    }
    case 'membre-bloquer': {                 // deconnecte partout, et ne peut plus se connecter. Ses creations restent ; un moderateur perd son role
      if (typeof d.oui !== 'boolean') refus('format inconnu'); const c = await membre(), motif = propre(d.motif, 300);
      await env.DB.batch(d.oui ? [q('INSERT OR IGNORE INTO bloques VALUES(?,?)', c.id, t), ...(motif ? [q('REPLACE INTO bloques_motifs VALUES(?,?)', c.id, motif)] : []), q('DELETE FROM sessions WHERE compte=?', c.id), q('DELETE FROM roles WHERE compte=?', c.id)] : [q('DELETE FROM bloques WHERE compte=?', c.id), q('DELETE FROM bloques_motifs WHERE compte=?', c.id)]); return rendre({ ok: true });
    }
    case 'membre-creations': {               // ce qu'il a publie ou propose, jamais ses brouillons
      const c = await membre(true), ou = (x, plus = '') => `WHERE ${x}.compte=? AND ${x}.statut IN ('public','attente'${plus}) ORDER BY ${x}.maj DESC, ${x}.id DESC LIMIT 40`;
      const [v, h, k] = await Promise.all([tout(`SELECT ${CHAMPS}${DE}${ou('v')}`, c.id), tout(`SELECT ${HUMEUR}${ou('h', ",'officielle'")}`, c.id), tout(`SELECT ${COQUE}${ou('k')}`, c.id)]);
      return rendre({ visages: sortir(v), humeurs: sortirH(h), coques: sortirC(k) });
    }
    case 'membre-retirer': {                 // tout ce qu'il a publie ou propose, comme si chaque creation etait retiree a la main. Les humeurs officielles restent
      const c = await membre(), x = propre(d.texte, 300); if (!MOTIFS.includes(d.motif)) refus('choisis un motif');
      const motif = d.motif + (x ? ' : ' + x : ''), si = "compte=? AND statut IN ('public','attente')";
      const r = await env.DB.batch(Object.entries(TABLES).flatMap(([col, T]) => [
        q(`INSERT INTO ${NOTES[col]}(${col},compte,faire,motif,cree) SELECT id,?,'retire',?,? FROM ${T} WHERE ${si}`, uid, motif, t, c.id),
        ...(col === 'visage' ? [q(`INSERT INTO evenements(type,compte,genre,ref,cree) SELECT 'retrait', compte, 'visage', id, ? FROM visages WHERE ${si}`, t, c.id)] : []),
        q(`DELETE FROM ${SIGN[col]} WHERE ${col} IN (SELECT id FROM ${T} WHERE ${si})`, c.id),
        q(`INSERT INTO refus(compte,genre,json,cree) SELECT DISTINCT compte, ?, json, ? FROM ${T} x WHERE ${si} AND NOT EXISTS (SELECT 1 FROM refus r WHERE r.compte=x.compte AND r.genre=? AND r.json=x.json)`, col, t, c.id, col),
        q(`UPDATE ${T} SET statut='retire', maj=? WHERE ${si} RETURNING id`, t, c.id)]));
      return rendre({ retires: r.reduce((n, y) => n + y.results.length, 0) });
    }
    case 'membre-supprimer': { const c = await membre(); await effacer(c.id, c.email); return rendre({ ok: true }); }
    case 'role': {                           // l'admin nomme un moderateur, ou lui retire ce role. L'admin, lui, vient toujours du secret ADMIN.
      if (!admin) refus("réservé à l'administrateur", 403);
      if (!['moderateur', 'membre'].includes(d.role)) refus('rôle inconnu');
      const c = await un('SELECT id FROM comptes WHERE email=?', mail()) ?? refus("aucun compte avec cette adresse : la personne doit d'abord se connecter une fois", 404);
      if (c.id === uid) refus('tu es déjà administrateur');
      if (d.role !== 'membre' && await un('SELECT 1 FROM bloques WHERE compte=?', c.id)) refus('ce compte est bloqué', 409);
      if (d.role === 'membre') await q('DELETE FROM roles WHERE compte=?', c.id).run();
      else await q('INSERT OR REPLACE INTO roles VALUES(?,?,?)', c.id, d.role, t).run();
      return rendre({ ok: true });
    }
  }
  refus('inconnu', 404);
}

export default {
  async fetch(rq, env, ctx) {
    const p = new URL(rq.url).pathname;
    if (p.startsWith('/v/')) try { return await partage(rq, env, ctx); } catch (e) { console.error(e); return Response.redirect(new URL('/', rq.url), 302); }
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(rq);
    try { return await api(rq, env, p.slice(5), ctx); } catch (e) {
      if (e instanceof Refus) return rendre({ erreur: e.message }, e.code);
      console.error(e); return rendre({ erreur: 'erreur du serveur' }, 500);
    }
  },
  async scheduled(e, env) { await alertes(env).envoyer(); }      // ce qui est arrive depuis le dernier e-mail
};
