// Mokto : comptes et galerie communautaire (Cloudflare Workers + D1).
import { partage } from './partage.js';
import { verifierCoque, coqueConnue, memeCoque } from './coques.js';
import { MAJEUR, changeVisage, changeHumeur } from './ressemblance.js';
const SEUIL = 3;          // ecart de votes pour publier ou refuser un visage
const SIGNALEMENTS = 3;   // signalements avant retrait automatique
const MOTIFS = ['copie', 'choquant', 'casse', 'autre'], SIGNALER = [...MOTIFS, 'pseudo'], PUBLIER = ['lancement', 'qualite', 'verifie', 'autre'];      // PUBLIER : pourquoi la moderation publie sans attendre les votes
const plat = s => s.normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();      // pour comparer deux pseudos
const REGLES = 2;      // version des regles de publication (index.html, app.js) : a augmenter quand leur texte change, les accords deja donnes gardent la leur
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
const NOTES = { visage: 'moderations', humeur: 'moderations', coque: 'c_moderations' }, VOTES = { visage: 'votes', humeur: 'humeurs_votes', coque: 'c_votes' }, TABLES = { visage: 'visages', humeur: 'humeurs', coque: 'coques' };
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

const CHAMPS = 'v.id, (SELECT code FROM liens WHERE visage=v.id) code, v.statut, v.json, c.pseudo, (SELECT COUNT(*) FROM votes WHERE visage=v.id AND v=1) pour, (SELECT COUNT(*) FROM votes WHERE visage=v.id AND v=-1) contre, (SELECT COUNT(*) FROM visages r WHERE json_extract(r.json, \'$.source.id\')=+v.id AND r.statut=\'public\') remix';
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
async function api(rq, env, a) {
  const url = new URL(rq.url), poste = rq.method === 'POST', t = maintenant();
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p);
  const tout = async (sql, ...p) => (await q(sql, ...p).all()).results, un = (sql, ...p) => q(sql, ...p).first(), val = async (sql, ...p) => Object.values(await un(sql, ...p) ?? {})[0];
  let d = {};
  if (poste) {
    if (rq.headers.get('X-Mokto') !== '1') refus('requête refusée', 403);      // un autre site ne peut pas envoyer cet en-tete
    const brut = await rq.text(); if (brut.length > 1500000) refus('envoi trop lourd', 413);
    try { d = JSON.parse(brut); } catch { } if (!d || typeof d !== 'object' || Array.isArray(d)) refus('format inconnu');
  } else if (rq.method !== 'GET') refus('méthode refusée', 405);
  const biscuit = (v, duree) => ({ 'Set-Cookie': `mokto=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${duree}${url.protocol === 'https:' ? '; Secure' : ''}` });
  const mail = () => { const e = typeof d.email === 'string' ? d.email.trim().toLowerCase() : ''; return e.length < 190 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(e) ? e : refus('adresse e-mail invalide'); };

  // ---- sans compte ----
  if (a === 'galerie' && !poste) { const p = Math.max(0, Math.min(500, parseInt(url.searchParams.get('p')) || 0)); return liste(await tout(`SELECT ${CHAMPS}${DE}WHERE statut='public' ORDER BY maj DESC, v.id DESC LIMIT 24 OFFSET ?`, p * 24)); }
  if (a === 'retouches' && !poste) return rendre((await tout("SELECT ref, json FROM retouches WHERE genre='base'")).map(x => ({ ref: x.ref, ...JSON.parse(x.json) })));
  if (a === 'remix' && !poste) {                       // les visages publies partis de celui-ci : ?id= pour la communaute, ?base= pour un personnage Mokto
    const id = parseInt(url.searchParams.get('id')) || 0, b = (url.searchParams.get('base') ?? '').slice(0, 24), S = `SELECT ${CHAMPS}${DE}WHERE +statut='public' AND `;      // + : on cherche par la source (index i_remix, i_source_nom), pas par le statut
    return liste(id ? await tout(`SELECT ${CHAMPS}${DE}WHERE +statut='public' AND ` + "json_extract(v.json, '$.source.id')=? ORDER BY maj DESC LIMIT 30", id) : await tout(S + "json_extract(v.json, '$.source.id') IS NULL AND json_extract(v.json, '$.source.auteur')='Mokto' AND json_extract(v.json, '$.source.nom')=? ORDER BY maj DESC LIMIT 30", b));
  }
  if (a === 'visage' && !poste) { const c = url.searchParams.get('code'), r = await un(`SELECT ${CHAMPS}${DE}WHERE statut='public' AND v.id=${c ? '(SELECT visage FROM liens WHERE code=?)' : '?'}`, c || parseInt(url.searchParams.get('id')) || 0); return rendre(r ? sortir([r])[0] : null); }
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
    const jeton = alea(32);
    await env.DB.batch([q('DELETE FROM sessions WHERE expire<?', t), q('INSERT INTO sessions SELECT ?, id, ? FROM comptes WHERE email=?', await sha(jeton), t + 90 * JOUR, email)]);
    return rendre({ ok: true }, 200, biscuit(jeton, 90 * JOUR));
  }

  // ---- avec compte ----
  const jeton = await sha(/(?:^|;\s*)mokto=([0-9a-f]{64})/.exec(rq.headers.get('Cookie') ?? '')?.[1] ?? '');
  const moi = await un('SELECT c.*, (SELECT role FROM roles WHERE compte=c.id) role FROM sessions s JOIN comptes c ON c.id=s.compte WHERE jeton=? AND expire>?', jeton, t);
  if (a === 'moi' && !poste && !moi) return rendre({ connecte: false });
  if (!moi) refus("connecte-toi d'abord", 401);
  const uid = moi.id, admin = !!env.ADMIN && env.ADMIN.toLowerCase() === moi.email, role = admin ? 'admin' : moi.role === 'moderateur' ? 'moderateur' : 'membre', modo = role !== 'membre', id = Number.isInteger(d.id) ? d.id : 0;
  if (!poste) {
    if (a === 'moi') return rendre({ connecte: true, pseudoRefuse: await val('SELECT pseudo FROM pseudos_refuses WHERE compte=? AND nouveau=? LIMIT 1', uid, moi.pseudo) ?? null, pseudo: moi.pseudo, email: moi.email, admin, role, prefs: JSON.parse(moi.prefs ?? 'null') });
    if (a === 'mes') return liste(await tout(`SELECT ${CHAMPS}, CASE WHEN statut='retire' THEN ${retrait('visage', 'v.id')} END retrait, CASE WHEN statut='public' THEN ${publie('visage', 'v')} END publie${DE}WHERE v.compte=? ORDER BY maj DESC`, uid));
    if (a === 'attente') return liste(await tout(`SELECT ${CHAMPS}, COALESCE((SELECT v FROM votes WHERE visage=v.id AND compte=?),0) monvote${DE}WHERE statut='attente' AND v.compte<>? ORDER BY maj LIMIT 30`, uid, uid));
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
  const prouver = async (genre, json) => { const e = await sha(json); return q(`INSERT INTO accords(compte,genre,ref,regles,empreinte,cree) SELECT x.compte, ?, ${genre === 'visage' ? '(SELECT code FROM liens WHERE visage=x.id)' : 'x.code'}, ?, ?, ? FROM ${TABLES[genre]} x WHERE x.id=? AND x.statut IN ('prive','refuse')`, genre, REGLES, e, t, id); };
  const vider = () => [q('DELETE FROM votes WHERE visage=?', id), q('DELETE FROM signalements WHERE visage=?', id)];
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
  const signaler = async (table, col) => {
    if (!SIGNALER.includes(d.motif)) refus('choisis un motif');
    if (!await un(`SELECT 1 FROM ${table} WHERE id=? AND statut='public' AND compte<>?`, id, uid)) refus('introuvable', 404);
    await q(`REPLACE INTO ${SIGN[col]} VALUES(?,?,?,?)`, id, uid, d.motif, propre(d.texte, 300)).run();
    if (await val(`SELECT COUNT(*) FROM ${SIGN[col]} WHERE ${col}=?`, id) >= SIGNALEMENTS) await env.DB.batch([q(`UPDATE ${table} SET statut='attente' WHERE id=? AND statut='public'`, id), q(`DELETE FROM ${VOTES[col]} WHERE ${col}=?`, id)]);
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
  switch (a) {
    case 'sortir': await q('DELETE FROM sessions WHERE jeton=?', jeton).run(); return rendre({ ok: true }, 200, biscuit('', 0));
    case 'effacer': await env.DB.batch([q("DELETE FROM humeurs WHERE compte=? AND statut<>'officielle'", uid), q('DELETE FROM collection WHERE compte=?', uid), q('DELETE FROM packs WHERE compte=?', uid), q('DELETE FROM comptes WHERE id=?', uid), q('DELETE FROM codes WHERE email=?', moi.email)]); return rendre({ ok: true }, 200, biscuit('', 0));
    case 'pseudo': { const p = propre(d.pseudo, 24); if (p.length < 2) refus('pseudo trop court'); if ((await tout('SELECT pseudo FROM pseudos_refuses WHERE compte=?', uid)).some(x => plat(x.pseudo) === plat(p))) refus('ce pseudo a été refusé par la modération'); await q('UPDATE comptes SET pseudo=? WHERE id=?', p, uid).run(); return rendre({ pseudo: p }); }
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
      const j = JSON.stringify({ nom, visages: v.map(verifier), humeurs: h.map(verifierHumeurPack) }); if (j.length > 1400000) refus('pack trop lourd : retire quelques visages');
      if (id) { if (!(await q('UPDATE packs SET nom=?, json=?, maj=? WHERE id=? AND compte=?', nom, j, t, id, uid).run()).meta.changes) refus('pack introuvable', 404); return rendre({ id }); }
      if (await val('SELECT COUNT(*) FROM packs WHERE compte=?', uid) >= 50) refus('50 packs maximum');
      return rendre(await un('INSERT INTO packs(compte,nom,json,maj) VALUES(?,?,?,?) RETURNING id', uid, nom, j, t));
    }
    case 'pack-supprimer': await q('DELETE FROM packs WHERE id=? AND compte=?', id, uid).run(); return rendre({ ok: true });
    case 'garder': {
      const j = JSON.stringify(verifier(d.visage));
      if (id) { if ((await mien()).statut === 'public') refus('ce visage est déjà publié : enregistre une copie'); await pasRetire(mien); await env.DB.batch([q("UPDATE visages SET json=?, statut='prive', maj=? WHERE id=? AND statut NOT IN ('public','retire')", j, t, id), ...vider()]); return rendre({ id }); }
      if (await val('SELECT COUNT(*) FROM visages WHERE compte=?', uid) >= 200) refus('200 visages maximum par compte');
      const n = await un("INSERT INTO visages(compte,json,statut,maj) VALUES(?,?,'prive',?) RETURNING id", uid, j, t);
      while (!(await q('INSERT OR IGNORE INTO liens VALUES(?,?)', codeLien(), n.id).run()).meta.changes);      // code deja pris : un autre
      return rendre(n);
    }
    case 'soumettre':
      regles(); await pasRetire(mien);
      if (!['prive', 'refuse'].includes((await mien()).statut)) refus('déjà soumis');
      await nouveau('visage', (await mien()).json); if (d.parle === true) await parlable((await mien()).json);
      if (await val("SELECT COUNT(*) FROM visages WHERE compte=? AND statut='attente'", uid) >= 10) refus('10 visages en attente maximum');
      await env.DB.batch([await prouver('visage', (await mien()).json), ...vider(), ...(typeof d.parle === 'boolean' ? [mettreParle(d.parle)] : []), q("UPDATE visages SET statut='attente', maj=? WHERE id=? AND statut IN ('prive','refuse')", t, id)]); return rendre({ ok: true });
    case 'parler': { const f = await mien(); if (d.oui === true) { await pasRetire(mien); await parlable(f.json); } await mettreParle(d.oui === true).run(); return rendre({ parle: d.oui === true }); }
    case 'retirer': await pasRetire(mien); await q("UPDATE visages SET statut='prive' WHERE id=? AND statut<>'retire'", id).run(); return rendre({ ok: true });
    case 'supprimer': await mien(); await q('DELETE FROM visages WHERE id=?', id).run(); return rendre({ ok: true });
    case 'voter': {
      const r = await env.DB.batch([
        q("REPLACE INTO votes SELECT id, ?, ? FROM visages WHERE id=? AND statut='attente' AND compte<>?", uid, d.pour ? 1 : -1, id, uid),
        q(`UPDATE visages SET maj=?, statut=CASE WHEN (SELECT SUM(v) FROM votes WHERE visage=visages.id)>0 THEN 'public' ELSE 'refuse' END WHERE id=? AND statut='attente' AND ABS((SELECT SUM(v) FROM votes WHERE visage=visages.id))>=${SEUIL}`, t, id),
        q('SELECT statut FROM visages WHERE id=?', id), noter('visages', 'visage')]);
      if (!r[0].meta.changes) refus("ce visage n'est plus à valider", 404);
      return rendre(r[2].results[0]);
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
      await env.DB.batch([await prouver('coque', k.json), q('DELETE FROM c_votes WHERE coque=?', id), q('DELETE FROM c_signalements WHERE coque=?', id), q("UPDATE coques SET statut='attente', maj=? WHERE id=? AND statut IN ('prive','refuse')", t, id)]); return rendre({ ok: true });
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
      await env.DB.batch([await prouver('humeur', (await mienH()).json), q('DELETE FROM humeurs_votes WHERE humeur=?', id), q('DELETE FROM h_signalements WHERE humeur=?', id), q("UPDATE humeurs SET statut='attente', accord=?, maj=? WHERE id=? AND statut IN ('prive','refuse')", t, t, id)]); return rendre({ ok: true });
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
      const r = await env.DB.batch([q('INSERT INTO humeurs_alias VALUES(?,?)', h.code, code), q("UPDATE humeurs SET code=?, num=(SELECT COALESCE(MAX(num),4)+1 FROM humeurs), statut='officielle', maj=? WHERE id=? RETURNING code, num", code, t, id)]);
      return rendre(r[1].results[0]);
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
    case 'moderer': return moderer('visages', 'visage');
    case 'pseudo-refuser': {                 // l'auteur d'un visage ou d'une humeur en ligne reprend un pseudo neutre, et ne peut plus remettre l'ancien
      if (!modo) refus('réservé aux modérateurs', 403);
      const c = await un(`SELECT c.id, c.pseudo, c.email FROM ${Object.hasOwn(TABLES, d.genre) ? TABLES[d.genre] : 'visages'} x JOIN comptes c ON c.id=x.compte WHERE x.id=? AND x.statut IN ('attente','public')`, id) ?? refus('introuvable', 404);
      if (c.id === uid || c.email === env.ADMIN?.toLowerCase()) refus('impossible : change ton pseudo toi-même, et celui de l\'administrateur ne se refuse pas', 409);
      if (d.pseudo !== c.pseudo) refus('ce pseudo a déjà changé', 409);
      const neuf = 'Mokto ' + (1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
      await env.DB.batch([
        q('INSERT INTO pseudos_refuses VALUES(?,?,?,?,?)', c.id, c.pseudo, neuf, uid, t), q('UPDATE comptes SET pseudo=? WHERE id=?', neuf, c.id),
        q("UPDATE visages SET json=json_set(json, '$.source.auteur', ?) WHERE json_extract(json, '$.source.id') IN (SELECT id FROM visages WHERE compte=?)", neuf, c.id),      // les remix citent son nom
        q("DELETE FROM signalements WHERE motif='pseudo' AND visage IN (SELECT id FROM visages WHERE compte=?)", c.id), q("DELETE FROM h_signalements WHERE motif='pseudo' AND humeur IN (SELECT id FROM humeurs WHERE compte=?)", c.id), q("DELETE FROM c_signalements WHERE motif='pseudo' AND coque IN (SELECT id FROM coques WHERE compte=?)", c.id)]);
      return rendre({ pseudo: neuf });
    }
    case 'role': {                           // l'admin nomme un moderateur, ou lui retire ce role. L'admin, lui, vient toujours du secret ADMIN.
      if (!admin) refus("réservé à l'administrateur", 403);
      if (!['moderateur', 'membre'].includes(d.role)) refus('rôle inconnu');
      const c = await un('SELECT id FROM comptes WHERE email=?', mail()) ?? refus("aucun compte avec cette adresse : la personne doit d'abord se connecter une fois", 404);
      if (c.id === uid) refus('tu es déjà administrateur');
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
    try { return await api(rq, env, p.slice(5)); } catch (e) {
      if (e instanceof Refus) return rendre({ erreur: e.message }, e.code);
      console.error(e); return rendre({ erreur: 'erreur du serveur' }, 500);
    }
  }
};
