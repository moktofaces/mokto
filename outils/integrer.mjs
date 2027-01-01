// Le tuto d'integration, /integrer/. Les exemples sont ecrits une seule fois, ici. Mis en page par outils/pages.mjs.
const e = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt() + ';');
export const EXEMPLES = {
  page: `<script src="mokto-lecteur.js"></script>
<script src="igloo.js"></script>

<mokto-visage id="mokto" nom="igloo" coque style="width:320px"></mokto-visage>`,
  texte: `<button id="bonjour">Dis bonjour</button>

<script>
  const mokto = document.getElementById('mokto');

  document.getElementById('bonjour').onclick = () => {
    mokto.dire('Bonjour ! Je suis ravi de te voir.');
  };
</script>`,
  son: `<audio id="son" src="ma-voix.mp3" controls></audio>

<script>
  const son = document.getElementById('son');

  son.onplay = () => {
    son.onplay = null;       // une seule fois suffit
    document.getElementById('mokto').ecouter(son);
  };
</script>`,
  micro: `<button id="micro">Parler</button>

<script>
  document.getElementById('micro').onclick = async () => {
    const mokto = document.getElementById('mokto');
    if (mokto.micro !== null) return mokto.couper();      // déjà allumé : on arrête
    try { await mokto.ecouter('micro'); }
    catch (e) { alert('Micro indisponible : ' + e.message); }
  };
</script>`,
  assistant: `<form id="question"><input name="q" required> <button>Demander</button></form>

<script>
  const visage = document.getElementById('mokto'), voix = new Audio();
  voix.onended = () => { visage.etat = 'fini'; };         // il sourit, puis se repose

  document.getElementById('question').onsubmit = async e => {
    e.preventDefault();
    const q = e.target.q.value;
    try {
      await visage.ecouter(voix);                         // tout de suite, pendant le clic
      visage.etat = 'reflechit';
      const r = await fetch('/api/voix', { method: 'POST', body: q });   // ton serveur
      if (!r.ok) throw Error(r.status);
      voix.src = URL.createObjectURL(await r.blob());     // un MP3 ou un WAV
      await voix.play();                                  // sa bouche suit toute seule
    } catch { visage.etat = 'erreur'; }
  };
</script>`,
  react: `import { useEffect, useRef } from 'react';

export function Mokto({ etat = 'repos', humeur = 'neutre', taille = 320 }) {
  const v = useRef(null);
  useEffect(() => { v.current.etat = etat; }, [etat]);
  useEffect(() => { v.current.humeur = humeur; }, [humeur]);
  return <mokto-visage ref={v} nom="igloo" coque="" style={{ width: taille }} />;
}`
};
const ex = k => `<div class="ex"><button type="button" class="copier">Copier</button><pre tabindex="0" data-ex="${k}"><code>${e(EXEMPLES[k])}</code></pre></div>`;
const ETATS = [['repos', 'Il attend'], ['ecoute', 'Quelqu\'un lui parle'], ['reflechit', 'Il prépare sa réponse'], ['parle', 'Il répond. Il s\'y met tout seul quand il y a du son'], ['fini', 'C\'est fait, il sourit'], ['erreur', 'Il y a un souci'], ['dort', 'Il dort']];
export const SOUCIS = [
  ['Je ne vois rien', 'Vérifie que mokto-lecteur.js et igloo.js sont dans le même dossier que ta page, et que le nom est le même partout : nom="igloo" va avec igloo.js.'],
  ['Le micro ne démarre pas', 'Il faut une adresse en https, ou localhost pendant tes essais, et un clic de la personne. Dans une appli ou un cadre (iframe), autorise aussi le micro.'],
  ['Le son passe, mais la bouche ne bouge pas', 'Si le son vient d\'un autre site, ajoute crossorigin="anonymous" à la balise audio. L\'autre site doit aussi l\'accepter. Le plus simple : mets le fichier sur ton site.'],
  ['Il ne parle qu\'après un clic', 'C\'est une règle des navigateurs : aucune page ne peut faire de bruit avant un premier clic.'],
  ['Je ne comprends pas ce qui bloque', 'Affiche mokto.diagnostic : une ligne qui dit ce qu\'il entend. Envoie-la nous à contact@moktofaces.com.']
];
export const corps = (depot, n) => `<div class="duo"><div class="joue"><mokto-visage id="v" src="/visages/igloo/visage.json" coque></mokto-visage><div class="l"><button onclick="v.dire('Salut ! Je peux vivre dans ton site.')">Parler</button><button onclick="v.etat='ecoute'">Écouter</button><button onclick="v.etat='reflechit'">Réfléchir</button><button onclick="v.etat='fini'">Fini</button></div></div>
<div><h1>Mets un Mokto dans ton site</h1><p class="gros">Un visage animé pour ton site, ton appli ou ton assistant. Deux fichiers et trois lignes à copier, rien à installer.</p><div class="l"><a class="bt go" href="/lecteur/">1. Choisir et télécharger</a></div></div></div>
<h2>1. Prends ton visage</h2><p>Sur la page <a href="/lecteur/">Mokto parle</a>, choisis un visage parmi ${n}, ou le tien depuis l'éditeur, puis touche « Télécharger le dossier ». Dedans :</p>
<ul><li><b>mokto-lecteur.js</b> : le lecteur, le même pour tous les visages</li><li><b>igloo.js</b> : le visage que tu as choisi, à son nom</li><li><b>index.html</b> : une page d'exemple, qui marche avec un double clic</li></ul>
<h2>2. Pose-le dans ta page</h2><p>Copie les deux fichiers .js à côté de ta page, puis colle ceci là où tu veux le voir. Si ton visage n'est pas Igloo, change les deux <b>igloo</b>.</p>${ex('page')}
<p>Il est là, il cligne des yeux et regarde autour de lui. Enlève <b>coque</b> pour n'avoir que le visage, ou mets <b>yeux</b> à la place pour n'avoir que les yeux.</p>
<h2>3. Fais-le parler</h2><p>Choisis ce qui te va. Chaque exemple se colle sous le visage.</p>
<h3>Avec un texte</h3><p>Le navigateur prête sa voix. Pour bouger la bouche sans aucun son, écris <b>mokto.dire('Bonjour', { voix: false })</b>.</p>${ex('texte')}
<h3>Avec un fichier audio</h3><p>Ta voix enregistrée, ou celle d'un service de voix.</p>${ex('son')}
<h3>Avec le micro</h3><p>Sa bouche suit la personne qui parle. Le son reste sur son appareil.</p>${ex('micro')}
<h2>4. Branche-le sur ton assistant</h2><p>Ton serveur reçoit la question et renvoie la réponse en audio. Mokto réfléchit en attendant, parle, puis sourit. Remplace <b>/api/voix</b> par ton adresse.</p>${ex('assistant')}
<p class="note">Ne mets jamais la clé de ton service d'IA dans la page : tout le monde pourrait la lire. Elle reste sur ton serveur.</p>
<p>Ton assistant a une voix en direct (WebRTC) ? Donne son flux au visage, avec <b>mokto.ecouter(flux)</b>, et garde ta balise audio pour entendre le son.</p>
<h3>Ses états</h3><p>Change-les quand tu veux, avec <b>mokto.etat = 'reflechit'</b>.</p><table><tbody>${ETATS.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</tbody></table>
<h2>5. Avec React, ou dans une appli</h2><p><b>React</b> : mets les deux fichiers dans le dossier public, et leurs deux lignes script dans le head de index.html. Puis :</p>${ex('react')}
<p><b>Une appli qui affiche du web</b> (Electron, borne, vue web sur téléphone) : mets le dossier dans l'appli et ouvre sa page. Tout marche sans internet, sauf certaines voix du navigateur. Pour le micro, l'appli doit en demander l'autorisation.</p>
<h2>Ça ne marche pas ?</h2><div class="guide">${SOUCIS.map(([q, r]) => `<details><summary>${e(q)}</summary><p>${e(r)}</p></details>`).join('')}</div>
<h2>Ce que tu as le droit de faire</h2><ul><li><b>Le lecteur</b> est open source (MPL 2.0) : tu peux le mettre partout, même dans un produit vendu.</li><li><b>Les visages de Mokto</b> sont gratuits pour tes projets personnels, en citant Mokto. Pour un usage commercial, écris à <a href="mailto:contact@moktofaces.com">contact@moktofaces.com</a>.</li><li><b>Ton visage à toi</b>, dessiné dans l'éditeur, est à toi.</li></ul>
<div class="l"><a class="bt go" href="/lecteur/">Télécharger un visage</a><a class="bt" href="${depot}/blob/main/docs/lecteur.md">Toutes les fonctions</a></div>
<script>for(const b of document.querySelectorAll('.copier'))b.onclick=async()=>{const p=b.nextElementSibling;try{await navigator.clipboard.writeText(p.textContent);b.textContent='Copié'}catch{getSelection().selectAllChildren(p);b.textContent='Sélectionné'}setTimeout(()=>b.textContent='Copier',1600)}</script>`;
