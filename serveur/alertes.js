// L'e-mail a l'administrateur quand quelque chose attend la moderation. Le premier part tout de suite, les suivants sont groupes : un par heure au plus, car les codes de connexion partagent le meme quota d'envoi.
// Table reglages. alertes : 0 si l'admin les a coupees. alerte_due : il y a du nouveau depuis le dernier e-mail. alerte_envoi : quand il est parti.
// Seulement des nombres et un lien : ni pseudo, ni texte ecrit par un membre, ni image.
const PAUSE = 3300;      // un peu moins d'une heure : la tache planifiee (wrangler.jsonc) ne tombe jamais a la seconde pres
const QUOI = [
  ["SELECT COUNT(*) FROM visages WHERE statut='attente'", 'visage à vérifier', 'visages à vérifier'],
  ["SELECT COUNT(*) FROM versions w JOIN visages v ON v.id=w.visage WHERE w.statut='attente' AND v.statut='public'", 'nouvelle version d\'un visage', 'nouvelles versions de visages'],
  ["SELECT COUNT(*) FROM humeurs WHERE statut='attente'", 'humeur proposée', 'humeurs proposées'],
  ["SELECT COUNT(*) FROM coques WHERE statut='attente'", 'coque proposée', 'coques proposées'],
  ["SELECT COUNT(*) FROM photos WHERE statut='attente'", 'photo de coque', 'photos de coques'],
  ["SELECT (SELECT COUNT(DISTINCT s.visage) FROM signalements s JOIN visages v ON v.id=s.visage WHERE v.statut='public') + (SELECT COUNT(DISTINCT s.humeur) FROM h_signalements s JOIN humeurs h ON h.id=s.humeur WHERE h.statut='public') + (SELECT COUNT(DISTINCT s.coque) FROM c_signalements s JOIN coques k ON k.id=s.coque WHERE k.statut='public')", 'création signalée', 'créations signalées']];

export const alertes = env => {
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p), due = t => q("REPLACE INTO reglages VALUES('alerte_due',1,?)", t);
  const actif = async () => (await q("SELECT valeur FROM reglages WHERE cle='alertes'").first())?.valeur !== 0;
  async function envoyer(t = Math.floor(Date.now() / 1000)) {
    if (!env.ADMIN || !await actif()) return;
    // un seul envoi a la fois : celui qui change alerte_envoi
    const r = await env.DB.batch([q("INSERT OR IGNORE INTO reglages VALUES('alerte_envoi',0,?)", t), q("UPDATE reglages SET valeur=?1, maj=?1 WHERE cle='alerte_envoi' AND valeur<=?2 AND EXISTS(SELECT 1 FROM reglages WHERE cle='alerte_due')", t, t - PAUSE)]);
    if (!r[1].meta.changes) return;
    await q("DELETE FROM reglages WHERE cle='alerte_due'").run();      // avant de compter : ce qui arrive ensuite aura son e-mail
    const l = (await env.DB.batch(QUOI.map(([sql]) => q(sql)))).map((x, i) => [Object.values(x.results[0])[0], ...QUOI[i].slice(1)]).filter(([n]) => n > 0), total = l.reduce((s, [n]) => s + n, 0);
    if (!total) return q("UPDATE reglages SET valeur=0 WHERE cle='alerte_envoi'").run();      // un moderateur est deja passe : pas d'e-mail, et le prochain n'attend pas
    const local = env.ESSAI === '1', subject = `Mokto : ${total} ${total > 1 ? 'choses' : 'chose'} à valider`, text = `${l.map(([n, un, des]) => `- ${n} ${n > 1 ? des : un}`).join('\n')}\n\nOuvrir la modération : ${local ? 'http://localhost:8787' : env.SITE}/#compte/moderation\n\nUn e-mail par heure au plus. Pour les couper : page Compte, « Notifications ».\n`;
    if (local) return console.log(`\n[e-mail à l'administrateur] ${subject}\n${text}`);      // en local, rien ne part : il s'ecrit dans la fenetre de npm start
    let ok = false; try { ok = !!env.RESEND_KEY && (await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.EXPEDITEUR, to: [env.ADMIN], subject, text }) })).ok; } catch { /* reseau */ }
    if (!ok) { console.error('e-mail à l\'administrateur non envoyé'); await due(t).run(); }      // nouvel essai dans une heure
  }
  return { actif, envoyer, prevenir: async t => { await due(t).run(); await envoyer(t); } };
};
