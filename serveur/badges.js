// Quand gagne-t-on un badge ? Le serveur decide, a partir de ce que dit la base. La liste et les textes sont dans public/badges.js.
import '../public/badges.js';
const { LISTE, trouver } = globalThis.Badges, LOCAUX = LISTE.filter(b => b.local).map(b => b.id);
const PHOTO = ['floue', 'pas-coque', 'choquant', 'autre'];      // pourquoi une photo est refusee

// Une photo JPEG, sans rien d'autre que l'image : le navigateur la redessine, donc un bloc EXIF (lieu, appareil) ou un commentaire ne vient pas de lui.
export function photoPropre(b64) {
  if (typeof b64 !== 'string' || b64.length > 400000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return false;
  let o; try { o = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); } catch { return false; }
  if (o[0] !== 0xFF || o[1] !== 0xD8 || o.at(-2) !== 0xFF || o.at(-1) !== 0xD9) return false;
  for (let p = 2; p + 4 <= o.length;) {
    if (o[p] !== 0xFF) return false; const m = o[p + 1], n = o[p + 2] << 8 | o[p + 3]; if (m === 0xDA) return true;
    if (n < 2 || m === 0xFE || m === 0xE1 || (m >= 0xE3 && m <= 0xEF)) return false; p += 2 + n;      // APP0 (JFIF) et APP2 (couleurs) seulement
  }
  return false;
}

// Les humeurs officielles pour lesquelles ce visage a d'autres yeux que ceux de tous les jours
const humeursDe = (v, codes) => codes.filter(c => v.yeux?.some(o => o.humeurs && c in o.humeurs && JSON.stringify(o.humeurs[c]) !== JSON.stringify(o.modele ?? null))).length;

export const badges = ({ q, tout, un, val, env, t, deBase }) => {
  // si : a quels comptes c le donner. Le badge et sa ligne d'historique partent ensemble, une seule fois.
  const donner = (id, palier, si, ...p) => [
    q(`INSERT INTO evenements(type,compte,genre,ref,cree) SELECT 'badge', c.id, ?, ?, ? FROM comptes c WHERE (${si}) AND NOT EXISTS (SELECT 1 FROM badges WHERE compte=c.id AND badge=? AND palier=?)`, id, palier, t, ...p, id, palier),
    q(`INSERT OR IGNORE INTO badges(compte,badge,palier,cree) SELECT c.id, ?, ?, ? FROM comptes c WHERE (${si})`, id, palier, t, ...p)];
  const finBeta = () => val("SELECT valeur FROM reglages WHERE cle='fin_beta'");      // sans date, la beta continue
  const pionniers = (fin, c) => donner('pionnier', 0, 'c.cree<?' + (c ? ' AND c.id=?' : ''), fin ?? 1e12, ...(c ? [c] : []));
  const officielles = async () => [...deBase.filter(c => c !== 'neutre'), ...(await tout("SELECT code FROM humeurs WHERE statut='officielle' ORDER BY num")).map(x => x.code)];
  const avancee = async c => {
    const codes = await officielles(), l = await tout(`SELECT json FROM visages WHERE compte=? AND statut='public' AND json LIKE '%"humeurs":%' ORDER BY maj DESC LIMIT 40`, c);
    return { adopte: await val('SELECT COUNT(*) n FROM flashs f JOIN visages v ON v.id=f.visage WHERE v.compte=? GROUP BY f.visage ORDER BY n DESC LIMIT 1', c) ?? 0, palette: Math.max(0, ...l.map(x => humeursDe(JSON.parse(x.json), codes))), humeurs: codes.length };
  };
  // ce que ce compte a gagne, d'apres la base. Peut se refaire autant qu'on veut.
  const attribuer = async c => {
    if (!c) return; const a = await avancee(c), moi = 'c.id=?', lot = [
      ...pionniers(await finBeta(), c),
      ...donner('esquisse', 0, moi + " AND EXISTS (SELECT 1 FROM visages WHERE compte=c.id AND statut='public')", c),
      ...donner('facon', 0, moi + " AND EXISTS (SELECT 1 FROM visages v WHERE v.compte=c.id AND v.statut='public' AND (SELECT part FROM licences WHERE visage=v.id AND actif=1 ORDER BY id DESC LIMIT 1) IS NOT NULL)", c),
      ...donner('canonise', 0, moi + " AND EXISTS (SELECT 1 FROM humeurs WHERE compte=c.id AND statut='officielle')", c),
      ...(a.palette >= a.humeurs ? donner('palette', 0, moi, c) : []),
      ...LISTE.filter(b => b.id === 'adopte' && a.adopte >= b.nombre).flatMap(b => donner(b.id, b.palier, moi, c))];
    await env.DB.batch(lot); return a;
  };
  const locaux = (l, c) => [...new Set(Array.isArray(l) ? l : [])].filter(b => LOCAUX.includes(b)).flatMap(b => donner(b, 0, 'c.id=?', c));
  const gagnes = c => tout('SELECT badge, palier, cree, vu, fete FROM badges WHERE compte=? AND retire=0 ORDER BY cree, palier', c);
  // des visages viennent de partir sur la carte de ce compte
  const flasher = async (ids, c) => {
    const l = [...new Set(Array.isArray(ids) ? ids : [])].filter(x => Number.isInteger(x) && x > 0).slice(0, 24), m = l.map(() => '?').join(',');
    const si = `FROM visages v WHERE v.id IN (${m}) AND v.statut='public' AND v.compte<>? AND NOT EXISTS (SELECT 1 FROM flashs WHERE visage=v.id AND compte=?)`;
    const auteurs = l.length ? await tout(`SELECT DISTINCT v.compte ${si}`, ...l, c, c) : [];
    await env.DB.batch([...locaux(['souffle'], c), ...(auteurs.length ? [q(`INSERT INTO evenements(type,compte,genre,ref,cree) SELECT 'flash', NULL, 'visage', v.id, ? ${si}`, t, ...l, c, c), q(`INSERT OR IGNORE INTO flashs SELECT v.id, ?, ? ${si}`, c, t, ...l, c, c)] : [])]);
    for (const a of auteurs) await attribuer(a.compte);
  };
  return { donner, attribuer, avancee, gagnes, flasher, locaux, pionniers, finBeta, connu: (id, palier) => !!trouver(id, palier), PHOTO };
};
