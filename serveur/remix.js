// Les remix : ce que l'auteur autorise, et ce qu'un remix a le droit de faire. Le serveur decide seul, le navigateur ne fait que montrer.
import { changeVisage } from './ressemblance.js';
export const VENTE = 0.4;                 // part du dessin a changer pour qu'un remix puisse se vendre (le nom et les couleurs ne comptent pas)
export const REMIX = ['non', 'oui', 'vente'];      // pas de remix ; remix sans vente ; remix, et vente de ceux qui changent au moins VENTE du dessin
export const connu = v => !!v?.tags?.includes('Pop culture');

// D'ou vient ce visage, et ce qu'il peut devenir. lire(id) : { compte, pseudo, statut, json, licence }, ou rien ; licenceDe(id) : la licence d'un visage efface.
// deja : ce visage a deja ete publie comme remix de la meme source. Son auteur peut le mettre a jour, meme si l'original s'est ferme depuis.
// Rend { source, mini, part, vente, refus } : la source verifiee, la licence la plus fermee permise, la part changee, et s'il peut se vendre.
export async function origine(visage, { lire, licenceDe, base, uid, pseudo, deja }) {
  const r = { source: visage.source, mini: 'non', part: null, vente: true, refus: null }, vus = new Set();
  const mesurer = o => { const p = changeVisage(o, visage); r.part = Math.min(r.part ?? 1, p); if (p < VENTE) r.vente = false; };
  let s = visage.source, direct = true;      // direct : le premier auteur rencontre qui n'est pas moi. C'est lui qui donne ou non l'autorisation.
  for (let premier = true; s; premier = false) {
    if (!s.id) {
      const b = s.auteur === 'Mokto' && base.find(x => x.nom === s.nom);
      if (b) { if (connu(b)) r.refus = `il part de « ${s.nom} », un personnage connu : son remix reste pour toi`; else { r.mini = 'oui'; mesurer(b); } }
      else if (premier && ['Anonyme', pseudo].includes(s.auteur)) r.source = undefined;      // mon propre dessin, repris sans compte
      else r.vente = false;                // un credit que rien ne permet de verifier
      break;
    }
    if (vus.has(s.id) || vus.size >= 30) { r.vente = false; break; } vus.add(s.id);
    const o = await lire(s.id);
    if (!o) { const l = await licenceDe(s.id); r.vente = false; if (l) r.mini = 'oui'; if (direct && !deja && l !== 'oui' && l !== 'vente') r.refus = `« ${s.nom} », dont il part, n'existe plus`; break; }      // plus rien a comparer
    const v = JSON.parse(o.json); if (connu(v)) { r.refus = `il part de « ${s.nom} », un personnage connu : son remix reste pour toi`; break; }
    if (o.compte !== uid) {
      if (direct) {
        if (!deja && (!['oui', 'vente'].includes(o.licence) || o.statut === 'retire')) { r.refus = `l'auteur de « ${s.nom} », dont il part, n'autorise pas les remix`; break; }
        if (o.licence !== 'vente') r.vente = false; direct = false;
      }
      r.mini = 'oui'; mesurer(v);
    }
    if (premier) r.source = { id: s.id, nom: v.nom, auteur: o.pseudo };
    s = v.source;
  }
  return r;
}
