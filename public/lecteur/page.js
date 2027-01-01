// La page du lecteur : l'essayer, puis emporter un visage. Tout se passe dans le navigateur.
{
const $ = i => document.getElementById(i), v = $('v'), el = (t, o, ...e) => { const n = Object.assign(document.createElement(t), o); n.append(...e); return n; };
const ETATS = { repos: 'Au repos', ecoute: 'Écoute', reflechit: 'Réfléchit', fini: 'A fini', erreur: 'Erreur', dort: 'Dort' }, HUMEURS = { neutre: 'Neutre', content: 'Content', fache: 'Fâché', surpris: 'Surpris', dodo: 'Dodo' };
let liste = [], ici = null, vue = 'coque', actif = null;
const code = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'visage';
const erreur = m => { $('err').textContent = m; $('err').hidden = !m; };
const groupe = (id, l, sel, f) => $(id).replaceChildren(...Object.entries(l).map(([k, n]) => { const b = el('button', { textContent: n, onclick: () => f(k) }); b.dataset.k = k; b.setAttribute('aria-pressed', k === sel); return b; }));
const marquer = () => { for (const b of $('etats').children) b.setAttribute('aria-pressed', b.dataset.k === v.etat); for (const b of $('humeurs').children) b.setAttribute('aria-pressed', b.dataset.k === v.humeur); };
const balise = () => `<mokto-visage id="visage" nom="${code(ici.nom)}"${vue ? ' ' + vue : ''}></mokto-visage>`;
function montrer() {
  v.toggleAttribute('coque', vue === 'coque'); v.toggleAttribute('yeux', vue === 'yeux'); v.visage = ici; document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === vue));
  $('code').textContent = `<script src="mokto-lecteur.js"></script>\n<script src="${code(ici.nom)}.js"></script>\n${balise()}\n\n<script>\n  const v = document.getElementById('visage');\n  v.etat = 'reflechit';            // repos, ecoute, reflechit, fini, erreur, dort\n  v.humeur = 'content';            // neutre, content, fache, surpris, dodo\n  v.ecouter(monAudio);             // un <audio>, un flux, ou 'micro' : sa bouche suit\n  v.dire('Bonjour !');             // la voix du navigateur\n  v.regarder(0.5, -0.2);           // de -1 à 1\n</script>`;
  $('lic').textContent = ici.auteur === 'Mokto' ? `${ici.nom} est une création de Mokto : gratuit pour toi, tes projets et tes amis, en citant Mokto. Pas de vente ni d'usage commercial sans accord : contact@moktofaces.com.` : ici.source ? `${ici.nom} part de ${ici.source.nom}, de ${ici.source.auteur} : cite son nom, et pas d'usage commercial sans son accord.` : ici.mien ? `${ici.nom} est ta création : tu en fais ce que tu veux. La coque dessinée autour, elle, est de Mokto : pas d'usage commercial.` : `${ici.nom} est une création de ${ici.auteur}, qui accepte que tu l'utilises gratuitement en citant son nom. Pas de vente ni d'usage commercial sans son accord.`;
}
const arreter = () => { actif = null; v.taire(); $('lect').pause(); $('lect').hidden = true; boutons(); };
function boutons() { for (const k of ['micro', 'fichier']) $(k).setAttribute('aria-pressed', actif === k); $('micro').textContent = actif === 'micro' ? 'Arrêter le micro' : 'Parler au micro'; $('stop').hidden = actif !== 'fichier'; }
async function brancher(quoi, source, role) {
  erreur(''); if (actif === quoi && quoi !== 'fichier') return arreter(); arreter(); actif = quoi; boutons();
  try { await v.ecouter(source, { role }); } catch (e) { if (actif !== quoi) return; arreter(); erreur(e.name === 'NotAllowedError' ? 'Le micro est refusé. Autorise-le dans les réglages du site, puis réessaie.' : e.name === 'NotFoundError' ? 'Aucun micro trouvé sur cet appareil.' : 'Le son n\'a pas pu démarrer : ' + e.message); }
}
// rien n'arrive du micro : le dire, avec le nom du micro, plutot que de laisser croire que ca marche
let entendu = 0, fort = -100, avis = false; setInterval(() => {
  const t = performance.now(), m = v.micro; if (m === null) { entendu = 0; if (avis) { avis = false; erreur(''); } return; }
  const s = v.son; if (!entendu) { entendu = t; fort = -100; } fort = Math.max(fort, s.db ?? -100); if (s.voix) { entendu = t; fort = -100; if (avis) { avis = false; erreur(''); } return; }
  if (!avis && t - entendu > 6000) { avis = true; erreur((fort < -90 ? 'Ce micro n\'envoie aucun son' : 'Je n\'entends presque rien') + (m ? ' : « ' + m + ' »' : '') + (fort < -90 ? '. Vérifie' : '. Parle plus fort ou plus près. Sinon, vérifie') + ' qu\'il n\'est pas coupé, ou choisis-en un autre dans les réglages du navigateur.'); }
}, 150);
if (new URLSearchParams(location.search).has('test')) { $('diag').hidden = false; setInterval(() => { $('diag').textContent = v.diagnostic; }, 250); }      // /lecteur/?test : a photographier quand un micro ne marche pas
$('micro').onclick = () => brancher('micro', 'micro', 'parle'); $('stop').onclick = arreter;
$('fichier').onclick = () => $('son').click();
$('son').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const a = $('lect'); await brancher('fichier', a, 'parle'); URL.revokeObjectURL(a.src); a.src = URL.createObjectURL(f); a.hidden = false; a.play().catch(() => erreur('Ce fichier ne se lit pas ici. Essaie un MP3 ou un WAV.')); };
$('txt').value = Langue.T($('txt').value);
$('dire').onclick = async () => { erreur(''); arreter(); $('dire').disabled = true; await v.dire($('txt').value, { langue: { fr: 'fr-FR', en: 'en-US', es: 'es-ES' }[Langue.langue] }); $('dire').disabled = false; };
document.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { vue = b.dataset.vue; montrer(); });
groupe('etats', ETATS, 'repos', k => { v.etat = k; }); groupe('humeurs', HUMEURS, 'neutre', k => { v.humeur = k; marquer(); });
const PHRASES = { repos: 'Il attend.', ecoute: 'Il t\'écoute.', reflechit: 'Il réfléchit…', parle: 'Il parle.', fini: 'C\'est fait !', erreur: 'Il y a un souci.', dort: 'Il dort.' };
v.addEventListener('etat', () => { marquer(); if (v.etat !== 'parle' || $('dit').textContent !== PHRASES.parle) $('dit').textContent = PHRASES[v.etat]; });
const barre = $('niveau').firstChild; (function niveau() { barre.style.transform = 'scaleX(' + v.son.niveau.toFixed(2) + ')'; requestAnimationFrame(niveau); })();

const exemple = () => `<!doctype html>\n<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ici.nom}</title>\n<style>body{font:18px system-ui;display:grid;justify-items:center;gap:16px;padding:24px;background:#ffcb2e;color:#21123a}mokto-visage{width:320px}button{font:inherit;padding:10px 16px;border:0;border-radius:12px;margin:4px}</style>\n<script src="mokto-lecteur.js"></script>\n<script src="${code(ici.nom)}.js"></script>\n${balise()}\n<div>\n  <button onclick="v.dire('Bonjour ! Je suis ${ici.nom.replace(/[^\p{L}\p{N} -]/gu, '')}.')">Parler</button>\n  <button onclick="v.ecouter('micro')">Imiter ma voix</button>\n  <button onclick="v.etat = 'reflechit'">Réfléchir</button>\n  <button onclick="v.taire(); v.etat = 'repos'">Repos</button>\n</div>\n<script>const v = document.getElementById('visage');</script>\n</html>\n`;
const lisez = () => `${ici.nom}, un visage Mokto (https://moktofaces.com)\n\nOuvre index.html pour l'essayer. Copie mokto-lecteur.js et ${code(ici.nom)}.js dans ton projet pour l'utiliser.\nLe tuto, avec des exemples à copier : https://moktofaces.com/integrer/\nToutes les fonctions : https://github.com/moktofaces/mokto/blob/main/docs/lecteur.md\n\nLicences\n- Le lecteur (mokto-lecteur.js) : MPL 2.0, https://mozilla.org/MPL/2.0/, code source sur https://github.com/moktofaces/mokto. Tu peux l'intégrer partout, même dans un produit vendu. Si tu modifies ce fichier et que tu le distribues, publie ta version.\n- Le visage : ${ici.auteur === 'Mokto' ? 'création de Mokto, CC BY-NC-SA 4.0. Gratuit en citant Mokto, sans vente ni usage commercial. Pour un usage commercial : contact@moktofaces.com' : 'création de ' + ici.auteur + ', qui en garde les droits.' + (ici.source ? ' Il part de ' + ici.source.nom + ', de ' + ici.source.auteur + ' : cite son nom, et pas d\'usage commercial sans son accord.' : '') + ' La coque dessinée autour (attribut coque) est de Mokto, CC BY-NC-SA 4.0 : pas d\'usage commercial.'}\n`;
$('prendre').onclick = async () => {
  try { const r = await fetch('mokto-lecteur.js'); if (!r.ok) throw Error(r.status); const o = s => new TextEncoder().encode(s).buffer, n = code(ici.nom), { id, statut, ref, mien, source, ...d } = ici;
    Coques.donner(Coques.zip([['index.html', o(exemple())], ['mokto-lecteur.js', await r.arrayBuffer()], [n + '.js', o('MoktoLecteur.definir(' + JSON.stringify(n) + ', ' + JSON.stringify(d).replace(/</g, '\\u003c') + ');\n')], ['LISEZMOI.txt', o(lisez().split('\n').map(Langue.T).join('\n'))]]), n + '-mokto-lecteur.zip');
  } catch { erreur('Le téléchargement a échoué. Vérifie ta connexion et réessaie.'); }
};
(async () => {
  // les personnages connus ne s'emportent pas : aucune licence n'est donnee dessus
  try { liste = (await (await fetch('../galerie/base.json')).json()).filter(d => !(d.tags ?? []).includes('Pop culture')); } catch { return erreur('Les visages n\'ont pas pu être chargés. Recharge la page.'); }
  let mien = null; try { mien = JSON.parse(sessionStorage.getItem('mokto.lecteur')); } catch { /* rien d'apporte */ } if (mien && !(mien.tags ?? []).includes('Pop culture')) { liste = liste.filter(d => d.nom !== mien.nom || d.auteur !== mien.auteur); liste.unshift(mien); } else mien = null;
  $('qui').append(...liste.map((d, i) => el('option', { value: i, textContent: d.nom + (mien?.mien && !i ? ' (ton visage)' : '') }))); const n = new URLSearchParams(location.search).get('v'), k = Math.max(0, liste.findIndex(d => d.nom === n)); $('qui').value = k; ici = liste[k];
  $('qui').onchange = e => { ici = liste[+e.target.value]; montrer(); }; try { montrer(); } catch { sessionStorage.removeItem('mokto.lecteur'); liste.shift(); ici = liste[0]; $('qui').options[0].remove(); [...$('qui').options].forEach((o, i) => { o.value = i; }); montrer(); }
})();
}
