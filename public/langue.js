if (window.Langue) Langue.pret(); else
// La langue du site. Le francais est la source : il reste dans le code, et langues/xx.js le traduit a l'affichage.
// Sans traduction, l'anglais d'abord, puis le francais : rien ne casse. {} : une valeur ; « texte@id » : seulement dans cet element ; <1>...</1> : un element garde tel quel. Rien n'est traduit sous translate="no".
(() => {      // charge en tete de page, puis rappele en bas, avant les autres scripts
  const LANGUES = { fr: 'Français', en: 'English', es: 'Español' }, H = document.documentElement, ici = document.currentScript.src, CLE = 'mokto.langue';
  const robot = /bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent), connue = l => Object.hasOwn(LANGUES, l ?? '') ? l : null;
  const garder = l => { try { localStorage.setItem(CLE, l); } catch { } };
  const u = new URL(location.href), demande = connue(u.searchParams.get('langue')); let langue = demande;
  if (demande) { garder(demande); u.searchParams.delete('langue'); history.replaceState(history.state, '', u); }      // un lien peut choisir la langue : /?langue=en
  if (!langue) try { langue = connue(localStorage.getItem(CLE)); } catch { }
  if (!langue) langue = robot ? 'fr' : (navigator.languages ?? [navigator.language ?? 'fr']).map(l => connue(l.slice(0, 2).toLowerCase())).find(Boolean) ?? 'en';      // un moteur de recherche lit la page en francais, sa langue d'origine
  if (H.lang !== 'fr') langue = H.lang;      // une page ecrite directement dans une autre langue

  const BORD = /^([^\p{L}\d«{(]+)(.+)$|^(.+?)(\s[^\p{L}\d]+)$/su, net = s => s.replace(/\s+/g, ' ').trim(), cache = new Map, ECH = /[.*+?^${}()|[\]\\]/g; let MOTS = null, motifs = [];
  const phrases = s => s.split(/\n|(?<=[.!?…])\s+(?=[A-ZÀ-Ý«{<\d])/);
  function exact(s) {
    if (Object.hasOwn(MOTS, s)) return MOTS[s];
    for (const [r, v] of motifs) { const m = s.match(r); if (m && !m.slice(1).some(x => /<\/?\d/.test(x))) { let i = 0; const c = m.slice(1).map(x => T(x)); return v.replace(/\{(\d?)\}/g, (_, n) => c[n ? n - 1 : i++] ?? ''); } }
    const b = s.match(BORD); if (b) { const r = exact(b[2] ?? b[3]); if (r !== undefined) return (b[1] ?? '') + r + (b[4] ?? ''); }      // « 😠 Fâché », « Fâché × »
  }
  // le texte affiche, dans la langue choisie ; les espaces autour sont gardes
  function T(s) {
    if (!MOTS || typeof s !== 'string' || !/\p{L}{2}|\p{L}$/u.test(s)) return s;
    if (cache.has(s)) return cache.get(s);
    const n = net(s), a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0]; let r = exact(n);
    if (r === undefined) { const l = phrases(s.trim()); if (l.length > 1) { let p = s.trim(), o = ''; for (const x of l) { const i = p.indexOf(x); o += p.slice(0, i) + (exact(net(x)) ?? x); p = p.slice(i + x.length); } r = o + p; } else r = n === s.trim() ? n : s.trim(); }
    r = a + r + z; if (cache.size > 4000) cache.clear(); cache.set(s, r); return r;
  }

  // ---- la page : chaque texte ajoute ou change passe ici, avant d'etre affiche ----
  const ecrits = new WeakMap, INL = /^(B|I|A|CODE|EM|STRONG|SMALL|KBD|SPAN|BR|MARK|U|S)$/, SAUTE = 'script,style,textarea,pre,[translate=no]', ATT = ['aria-label', 'title', 'placeholder', 'alt'];
  const plein = n => /\p{L}/u.test(n.textContent);
  // un element avec du texte et des balises melangees : « Il <1>efface</1> tout »
  function serie(e, l) { let s = ''; for (const n of e.childNodes) { if (n.nodeType === 3) s += n.data; else if (n.nodeType === 1) { const i = l.push(n); s += INL.test(n.tagName) && plein(n) && !n.matches(SAUTE) ? `<${i}>${serie(n, l)}</${i}>` : `<${i}/>`; } } return s; }
  function poser(e, s, l) {
    const pile = [e], sorties = new Map([[e, []]]);
    for (const [, t, ferme, i, seul] of s.matchAll(/([^<]+)|<(\/?)(\d+)(\/?)>/g)) { const h = pile.at(-1); if (t) { const n = document.createTextNode(t); ecrits.set(n, t); sorties.get(h).push(n); } else if (ferme) pile.pop(); else { const n = l[i - 1]; sorties.get(h).push(n); if (!seul) { pile.push(n); sorties.set(n, []); } } }
    for (const [n, c] of sorties) n.replaceChildren(...c);
  }
  const melange = e => INL.test(e.tagName) || e.firstElementChild ? [...e.childNodes].some(n => n.nodeType === 3 && /\p{L}/u.test(n.data)) && !!e.firstElementChild : false;
  const faits = new WeakMap;
  function texte(n) { if (ecrits.get(n) === n.data) return; const r = MOTS[net(n.data) + '@' + n.parentNode?.id] ?? T(n.data); if (n.parentNode?.tagName === 'OPTION' && !n.parentNode.hasAttribute('value')) n.parentNode.value = n.data; ecrits.set(n, r); if (r !== n.data) n.data = r; }
  function attribut(e, a) { const v = e.getAttribute(a); if (!v) return; let m = faits.get(e); if (!m) faits.set(e, m = {}); if (m[a] === v) return; const r = T(v); m[a] = r; if (r !== v) e.setAttribute(a, r); }
  function visiter(e) {
    if (e.nodeType === 3) { if (!e.parentElement?.closest(SAUTE)) texte(e); return; }
    if (e.nodeType !== 1 && e.nodeType !== 11) return;
    if (e.nodeType === 1) {
      for (const a of ATT) if (e.hasAttribute(a) && !e.closest('[translate=no]')) attribut(e, a);
      if (e.matches(SAUTE)) return;
      if (melange(e) && ![...e.childNodes].some(n => ecrits.has(n))) { const l = [], s = net(serie(e, l)), r = exact(s); if (r !== undefined) { poser(e, r, l); l.forEach(visiter); return; } }
    }
    for (const n of [...e.childNodes]) visiter(n);
  }
  function suivre(l) {
    for (const m of l) {
      if (m.type === 'attributes') { if (!m.target.closest('[translate=no]')) attribut(m.target, m.attributeName); }
      else if (m.type === 'characterData') visiter(m.target);
      else if (m.addedNodes.length && m.target.isConnected) { if (m.target.closest(SAUTE)) continue; if (melange(m.target)) visiter(m.target); else m.addedNodes.forEach(n => n.isConnected && visiter(n)); }
    }
  }
  function demarrer() {
    if (!MOTS) return;
    motifs = Object.entries(MOTS).filter(([k]) => k.includes('{}')).sort((a, b) => b[0].replaceAll('{}', '').length - a[0].replaceAll('{}', '').length).map(([k, v]) => [new RegExp('^' + k.split('{}').map(x => x.replace(ECH, '\\$&')).join('(.+?)') + '$', 's'), v]);
    document.title = T(document.title); visiter(document.body); H.style.visibility = '';
    new MutationObserver(suivre).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT });
  }
  // le choix, dans l'en-tete de chaque page
  function choix() {
    for (const s of document.querySelectorAll('select.langue')) {
      s.replaceChildren(...Object.entries(LANGUES).map(([v, n]) => { const o = new Option(v.toUpperCase(), v); o.title = n; return o; })); s.value = langue; s.hidden = false; s.setAttribute('translate', 'no');
      s.onchange = () => { garder(s.value); if (s.dataset.vers) location.href = s.dataset.vers; else location.reload(); };
    }
  }
  window.Langue = { langue, LANGUES, T, net, serie, melange, SAUTE, phrases, charger: m => { MOTS = { ...MOTS, ...m }; } };
  const source = H.lang === 'fr';
  if (source && langue !== 'fr') { H.lang = langue; H.style.visibility = 'hidden'; setTimeout(() => { H.style.visibility = ''; }, 3000); for (const l of new Set(['en', langue])) document.write(`<script src="${new URL(`langues/${l}.js`, ici)}"><\/script>`); }
  window.Langue.pret = () => { choix(); if (source) { demarrer(); H.style.visibility = ''; } };
})();
