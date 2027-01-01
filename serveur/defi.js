// Le defi du mois. Un seul a la fois. Le gagnant : le visage inscrit, publie, qui a recu le plus de « J'aime » pendant le defi.
// Pas de tache planifiee : le defi se clot a la premiere visite, ou avant la premiere action, qui suit sa fin. Rien ne peut donc changer entre la fin et le compte.
const JOURS = 92 * 86400;

export const defi = ({ q, tout, un, env, t, propre, refus }) => {
  // l'interrupteur de l'admin. Coupe : rien ne se montre et personne ne s'inscrit, mais tout est garde. Un defi deja commence finit quand meme a sa date
  const actif = async () => (await un("SELECT valeur FROM reglages WHERE cle='defis'"))?.valeur !== 0;
  const enCours = async () => await actif() ? un('SELECT id, titre, theme, debut, fin FROM defis WHERE debut<=? AND fin>? AND clos IS NULL', t, t) : null;
  const clore = async () => {
    for (const d of await tout('SELECT id, debut, fin FROM defis WHERE fin<=? AND clos IS NULL ORDER BY fin', t)) await env.DB.batch([
      // votes reste vide pour un visage qui n'est pas en ligne a la cloture : il ne peut pas gagner
      q("UPDATE participations SET votes=(SELECT COUNT(*) FROM aimes a WHERE a.visage=participations.visage AND a.cree>=? AND a.cree<?) WHERE defi=? AND (SELECT statut FROM visages WHERE id=participations.visage)='public' AND (SELECT clos FROM defis WHERE id=participations.defi) IS NULL", d.debut, d.fin, d.id),
      q(`UPDATE defis SET clos=?, gagnant=(SELECT CASE WHEN COUNT(*)=1 THEN MIN(visage) END FROM participations p WHERE p.defi=defis.id AND p.votes>0 AND p.votes=(SELECT MAX(votes) FROM participations WHERE defi=defis.id)) WHERE id=? AND clos IS NULL`, t, d.id)]);      // plusieurs premiers : l'admin tranche
  };
  // les premiers a departager, encore en ligne
  const premiers = id => tout("SELECT p.visage, p.votes, json_extract(v.json,'$.nom') nom, c.pseudo FROM participations p JOIN visages v ON v.id=p.visage JOIN comptes c ON c.id=v.compte WHERE p.defi=?1 AND v.statut='public' AND p.votes>0 AND p.votes=(SELECT MAX(x.votes) FROM participations x JOIN visages y ON y.id=x.visage WHERE x.defi=?1 AND y.statut='public') ORDER BY p.cree LIMIT 50", id);
  const tous = async () => Promise.all((await tout('SELECT d.*, (SELECT COUNT(*) FROM participations WHERE defi=d.id) inscrits, (SELECT json_extract(json,\'$.nom\') FROM visages WHERE id=d.gagnant) nom FROM defis d ORDER BY debut DESC LIMIT 24')).map(async d => ({ ...d, egalite: d.clos && !d.gagnant ? await premiers(d.id) : [] })));
  const ecrire = async (id, d) => {
    const titre = propre(d.titre, 40), theme = propre(d.theme, 200); if (titre.length < 2) refus('donne un titre au défi');
    const a = id ? await un('SELECT * FROM defis WHERE id=?', id) ?? refus('introuvable', 404) : null;
    if (a?.clos) { await q('UPDATE defis SET titre=?, theme=? WHERE id=?', titre, theme, id).run(); return; }      // fini : ses dates ne bougent plus
    const { debut, fin } = d; if (![debut, fin].every(x => Number.isInteger(x) && x > 1e9 && x < 1e11) || fin <= debut || fin - debut > JOURS) refus('dates invalides : la fin vient après le début, et un défi dure trois mois au plus');
    if (fin <= t) refus('la fin du défi est déjà passée');
    // la condition est dans l'ecriture : deux defis ne peuvent pas se chevaucher, meme demandes en meme temps
    const libre = 'NOT EXISTS (SELECT 1 FROM defis WHERE id<>? AND debut<? AND fin>?)', r = await (a ? q(`UPDATE defis SET titre=?, theme=?, debut=?, fin=? WHERE id=? AND clos IS NULL AND ${libre}`, titre, theme, debut, fin, id, id, fin, debut) : q(`INSERT INTO defis(titre,theme,debut,fin) SELECT ?,?,?,? WHERE ${libre}`, titre, theme, debut, fin, 0, fin, debut)).run();
    if (!r.meta.changes) refus('un autre défi a lieu à ces dates', 409);
  };
  const trancher = async (id, visage) => {
    if (!(await premiers(id)).some(p => p.visage === visage)) refus('ce visage n\'est pas à égalité en tête');
    if (!(await q('UPDATE defis SET gagnant=? WHERE id=? AND clos IS NOT NULL AND gagnant IS NULL', visage, id).run()).meta.changes) refus('ce défi a déjà son gagnant', 409);
  };
  // a la soumission : l'inscrire, ou retirer l'inscription si l'auteur a change d'avis
  const inscrire = (d, visage, oui) => d ? [oui ? q('INSERT OR IGNORE INTO participations(defi,visage,cree) VALUES(?,?,?)', d.id, visage, t) : q('DELETE FROM participations WHERE defi=? AND visage=?', d.id, visage)] : [];
  return { actif, enCours, clore, tous, ecrire, trancher, inscrire, inscrit: (d, visage) => d && visage ? un('SELECT 1 FROM participations WHERE defi=? AND visage=?', d.id, visage) : null };
};
