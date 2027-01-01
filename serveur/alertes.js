// L'e-mail a l'administrateur et aux moderateurs quand quelque chose attend la moderation. Le premier part tout de suite, les suivants sont groupes : un par heure au plus, moins s'ils sont nombreux, car les codes de connexion partagent le meme quota d'envoi.
// Table alertes_non : les comptes qui n'en veulent pas. Table reglages. alerte_due : il y a du nouveau depuis le dernier e-mail. alerte_envoi : quand il est parti.
// Seulement des nombres et un lien : ni pseudo, ni texte ecrit par un membre, ni image. Un e-mail par personne : aucune adresse n'est montree aux autres.
const pause = n => Math.max(3600, n * 1800) - 300;      // 48 e-mails par jour au plus, en tout. Un peu moins d'une heure : la tache planifiee (wrangler.jsonc) ne tombe jamais a la seconde pres
// ?1 : 1 pour l'admin. ?2 : le compte. Un moderateur ne juge pas ses propres creations : elles ne sont pas comptees pour lui.
const SIEN = '(?1 OR x.compte<>?2)', signales = (s, col, table) => `(SELECT COUNT(DISTINCT s.${col}) FROM ${s} s JOIN ${table} x ON x.id=s.${col} WHERE x.statut='public' AND ${SIEN})`;
const QUOI = [
  [`SELECT COUNT(*) FROM visages x WHERE statut='attente' AND ${SIEN}`, 'visage à vérifier', 'visages à vérifier'],
  [`SELECT COUNT(*) FROM versions w JOIN visages x ON x.id=w.visage WHERE w.statut='attente' AND x.statut='public' AND ${SIEN}`, 'nouvelle version d\'un visage', 'nouvelles versions de visages'],
  [`SELECT COUNT(*) FROM humeurs x WHERE statut='attente' AND ${SIEN}`, 'humeur proposée', 'humeurs proposées'],
  [`SELECT COUNT(*) FROM coques x WHERE statut='attente' AND ${SIEN}`, 'coque proposée', 'coques proposées'],
  [`SELECT COUNT(*) FROM photos x WHERE statut='attente' AND ${SIEN}`, 'photo de coque', 'photos de coques'],
  [`SELECT ${signales('signalements', 'visage', 'visages')} + ${signales('h_signalements', 'humeur', 'humeurs')} + ${signales('c_signalements', 'coque', 'coques')}`, 'création signalée', 'créations signalées']];

export const alertes = env => {
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p), due = t => q("REPLACE INTO reglages VALUES('alerte_due',1,?)", t), chef = (env.ADMIN ?? '').toLowerCase();
  const actif = async compte => !await q('SELECT 1 FROM alertes_non WHERE compte=?', compte).first();
  async function lettre({ id, email }) {      // rien pour lui : pas d'e-mail
    const l = (await env.DB.batch(QUOI.map(([sql]) => q(sql, +(email === chef), id)))).map((x, i) => [Object.values(x.results[0])[0], ...QUOI[i].slice(1)]).filter(([n]) => n > 0), total = l.reduce((s, [n]) => s + n, 0);
    return total ? { from: env.EXPEDITEUR, to: [email], subject: `Mokto : ${total} ${total > 1 ? 'choses' : 'chose'} à valider`, text: `${l.map(([n, un, des]) => `- ${n} ${n > 1 ? des : un}`).join('\n')}\n\nOuvrir la modération : ${env.ESSAI === '1' ? 'http://localhost:8787' : env.SITE}/#compte/moderation\n\nUn e-mail par heure au plus. Pour ne plus en recevoir : page Compte, « Notifications ».\n` } : null;
  }
  async function envoyer(t = Math.floor(Date.now() / 1000)) {
    const qui = (await q('SELECT id, email FROM comptes WHERE (email=? OR id IN (SELECT compte FROM roles WHERE role=\'moderateur\')) AND id NOT IN (SELECT compte FROM alertes_non) ORDER BY email<>?, id LIMIT 48', chef, chef).all()).results; if (!qui.length) return;
    // un seul envoi a la fois : celui qui change alerte_envoi
    const r = await env.DB.batch([q("INSERT OR IGNORE INTO reglages VALUES('alerte_envoi',0,?)", t), q("UPDATE reglages SET valeur=?1, maj=?1 WHERE cle='alerte_envoi' AND valeur<=?2 AND EXISTS(SELECT 1 FROM reglages WHERE cle='alerte_due')", t, t - pause(qui.length))]);
    if (!r[1].meta.changes) return;
    await q("DELETE FROM reglages WHERE cle='alerte_due'").run();      // avant de compter : ce qui arrive ensuite aura son e-mail
    const l = []; for (const c of qui) { const m = await lettre(c); if (m) l.push(m); }
    if (!l.length) return q("UPDATE reglages SET valeur=0 WHERE cle='alerte_envoi'").run();      // quelqu'un est deja passe : pas d'e-mail, et le prochain n'attend pas
    if (env.ESSAI === '1') { for (const m of l) console.log(`\n[e-mail de modération] pour ${m.to[0]}\n${m.subject}\n${m.text}`); return; }      // en local, rien ne part : il s'ecrit dans la fenetre de npm start
    let ok = false; try { ok = !!env.RESEND_KEY && (await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(l) })).ok; } catch { /* reseau */ }
    if (!ok) { console.error('e-mails de modération non envoyés'); await due(t).run(); }      // nouvel essai dans une heure
  }
  return { actif, envoyer, prevenir: async t => { await due(t).run(); await envoyer(t); } };
};
