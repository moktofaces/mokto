// La memoire de la carte, vue du site : ou sont les visages, ou commence le programme. Tout est lu dans la table de la carte
// ou dans celle du firmware, jamais suppose. Essaye sans carte par outils/essais.mjs.
export const TABLE = 0x8000, TAILLE_TABLE = 0xC00, PROGRAMME = 0x10000;
export const ANCIENNE_MOITIE = 0xF8000;               // cartes d'avant la 0.8 : elles ne disent pas leur place par le wifi
export const RESERVE = 12000;                         // garde pour les humeurs, a la fin des visages
const PUCES = { esp32: 0, esp32c3: 5, esp32s3: 9, esp32c6: 13 }, MARQUE = 288;      // MARQUE : juste apres la fiche du programme, voir « marque » dans mokto.ino
const texte = (a, p, n) => new TextDecoder().decode(a.subarray(p, p + n)).replace(/\0.*$/s, ''), vue = a => new DataView(a.buffer, a.byteOffset, a.byteLength);
const erreur = (m, plus) => Object.assign(new Error(m), plus);

export function lireTable(a) {                        // les 3 Ko lus a 0x8000 ; [] si la carte est vierge
  const l = [], v = vue(a);
  for (let p = 0; p + 32 <= a.length && v.getUint16(p, true) === 0x50AA; p += 32) l.push({ type: a[p + 2], sous: a[p + 3], debut: v.getUint32(p + 4, true), taille: v.getUint32(p + 8, true), nom: texte(a, p + 12, 16) });
  return l;
}
// Ou sont les visages. Une erreur plutot qu'une adresse au hasard ; « vierge » : ce n'est pas encore un Mokto.
export function decoupage(a) {
  const l = lireTable(a), vis = l.filter(x => x.type === 1 && x.sous === 0x40 && x.nom === 'visages'), apps = l.filter(x => x.type === 0);
  if (!vis.length) throw erreur('cette carte n\'a pas de place pour les visages', { vierge: true, table: true });
  const { debut, taille } = vis[0], pages = x => !(x.debut & 4095) && !(x.taille & 4095) && x.taille > 0 && x.debut + x.taille <= 0x1000000;
  if (vis.length > 1 || !apps.length || !l.every(pages) || debut < PROGRAMME || taille < 0x10000 || l.some(x => x !== vis[0] && x.debut < debut + taille && debut < x.debut + x.taille)) throw erreur('la table de la mémoire est illisible', { table: true });
  return { visages: debut, taille, moitie: taille / 2 & ~4095, place: Math.min(...apps.map(x => x.taille)), majWifi: apps.filter(x => x.sous === 0x10 || x.sous === 0x11).length === 2 };
}
// Le programme seul, tire de public/firmware/*.bin (l'image complete, depuis 0x0). C'est lui qui part par le wifi.
export function programme(image, puce) {
  const place = decoupage(image.subarray(TABLE, TABLE + TAILLE_TABLE)).place, p = image.slice(PROGRAMME);
  if (p.length < 4096 || p[0] !== 0xE9 || vue(p).getUint16(12, true) !== PUCES[puce]) throw erreur('ce firmware n\'est pas pour cette puce');
  if (texte(p, MARQUE, 16) !== 'MOKTO-PROGRAMME' || texte(p, MARQUE + 16, 12) !== puce) throw erreur('ce n\'est pas un programme Mokto pour le wifi');
  if (p.length > place) throw erreur('le programme est trop gros');
  return p;
}
export const empreinte = async a => [...new Uint8Array(await crypto.subtle.digest('SHA-256', a))].map(x => x.toString(16).padStart(2, '0')).join('');
