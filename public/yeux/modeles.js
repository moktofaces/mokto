// Templates de depart du prototype. Un template = des parametres + des calques ecrits avec ces parametres.
// Toute valeur peut etre "$param" ou une expression "= ...". Format complet : CONSIGNE, plus bas, et docs/yeux-calques.md.
const AMANDE = [[-100, -9], [-86, -31], [-71, -43], [-57, -51], [-43, -57], [-29, -61], [-14, -62], [0, -62], [14, -60], [29, -56], [43, -49], [57, -41], [71, -30], [86, -15], [100, 9], [86, 24], [71, 34], [57, 41], [43, 46], [29, 49], [14, 50], [0, 50], [-14, 48], [-29, 44], [-43, 38], [-57, 31], [-71, 21], [-86, 8]];

// Formes partagees par les templates d'humeur, dans un carre de 100 (de -50 a 50) : "etirer" les met a la taille voulue.
const COEUR = Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16; return [47 * Math.sin(a) ** 3, 15 * Math.cos(2 * a) + 6 * Math.cos(3 * a) + 3 * Math.cos(4 * a) - 39 * Math.cos(a) - 7].map(v => Math.round(v * 10) / 10); });
const CROIX = [[-14, -50], [14, -50], [14, -14], [50, -14], [50, 14], [14, 14], [14, 50], [-14, 50], [-14, 14], [-50, 14], [-50, -14], [-14, -14]];
const FLAMMES = [[-50, 50], [-48, 5], [-38, -22], [-33, 2], [-24, -12], [-17, -40], [-8, -10], [2, -26], [9, -50], [19, -8], [27, -20], [34, -36], [38, -6], [48, 8], [50, 50]];
// une spirale de 96 x 96 cases, a "bras" bras qui font "tours" tours : une grille coute bien moins cher a la carte qu'un long polygone.
// Les bords sont adoucis : a, b, c, puis s pour une case pleine (TEINTE_S donne leurs couleurs).
const spirale = (tours, bras = 1) => Array.from({ length: 96 }, (_, y) => Array.from({ length: 96 }, (_, x) => {
  let n = 0;
  for (let i = 0; i < 16; i++) { const u = x - 47.875 + (i & 3) / 4, v = y - 47.875 + (i >> 2) / 4, r = Math.hypot(u, v), t = r / 48 * tours - Math.atan2(v, u) / (2 * Math.PI) * bras; if (r < 47.5 && t - Math.floor(t) < .5) n++; }
  return '.abcs'[Math.round(n / 4)];
}).join(''));
const TEINTE_S = (trait, fond) => ({ a: `= melange(${fond}, ${trait}, .25)`, b: `= melange(${fond}, ${trait}, .5)`, c: `= melange(${fond}, ${trait}, .75)`, s: trait });
const SPIRALES = { large: spirale(2.5), moyenne: spirale(3.5), serree: spirale(5), galaxie: spirale(1.4, 3) };
// les facettes d'un oeil d'insecte : les joints d'un nid d'abeilles
const FACETTES = Array.from({ length: 120 }, (_, y) => Array.from({ length: 104 }, (_, x) => {
  const l = [Math.round(y / 13.8) - 1, Math.round(y / 13.8), Math.round(y / 13.8) + 1].flatMap(j => [-1, 0, 1].map(k => { const d = j & 1 ? 8 : 0; return Math.hypot(x - (Math.round((x - d) / 16) + k) * 16 - d, y - j * 13.8); })).sort((a, b) => a - b); return l[1] - l[0] < 2.4 ? 'n' : '.';
}).join(''));

// un $ et un crane en gros pixels, une flamme, et les formes du modele Arcade
const DOLLAR = ['..sssss..', '.sssssss.', 'sss...sss', 'sss......', '.ssssss..', '..ssssss.', '......sss', 'sss...sss', '.sssssss.', '..sssss..'];
const CRANE = ['..wwwwwww..', '.wwwwwwwww.', 'wwwwwwwwwww', 'ww...w...ww', 'ww...w...ww', 'wwwwwwwwwww', '.wwww.wwww.', '..wwwwwww..', '..w.w.w.w..', '..wwwwwww..'];
const BRAISE = [[0, 50], [-24, 46], [-42, 30], [-48, 8], [-42, -12], [-32, -28], [-26, -8], [-18, -18], [-12, -36], [2, -50], [4, -30], [14, -14], [22, -20], [24, -36], [38, -16], [48, 8], [42, 30], [24, 46]];
const ARCADE = {
  haut: ['..xxxx..', '.xxxxxx.', 'xxwwxxxx', 'xxwwxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxoo', '.xxxxoo.', '..xooo..'],
  coeur: ['.xx...xx.', 'xxxx.xxxx', 'xwwxxxxxx', 'xwxxxxxxo', 'xxxxxxxxo', '.xxxxxxo.', '..xxxxo..', '...xxo...', '....o....'],
  envahisseur: ['..x.....x..', '...x...x...', '..xxxxxxx..', '.xx.xxx.xx.', 'xxxxxxxxxxx', 'x.xxxxxxx.x', 'x.x.....x.x', '...oo.oo...'],
  lunettes: ['xxxxxxxxxxx', 'xxxxxxxxxxx', '.xwxwxxxxx.', '.xxwxwxxxx.', '..xxwxwxx..', '...ooooo...']
};

const MODELES = [
  {
    nom: 'Réaliste', genre: 'Humains', fond: '#3b2566',
    params: [
      { id: 'proportion', nom: 'Proportion (haut ÷ large)', groupe: 'Forme', type: 'nombre', min: .6, max: 1.3, pas: .01, defaut: .95 },
      { id: 'cils', nom: 'Cils', groupe: 'Forme', type: 'nombre', min: 0, max: 7, pas: 1, defaut: 0 },
      { id: 'tailleIris', nom: 'Taille de l\'iris', groupe: 'Iris', type: 'nombre', min: 30, max: 75, pas: 1, defaut: 58 },
      { id: 'iris', nom: 'Iris', groupe: 'Iris', type: 'couleur', defaut: '#ee4438' },
      { id: 'iris2', nom: 'Iris, en bas', groupe: 'Iris', type: 'couleur', defaut: '= clair($iris, .45)' },
      { id: 'pupille', nom: 'Pupille', groupe: 'Iris', type: 'choix', options: ['ronde', 'fente', 'etoile', 'croix'], defaut: 'ronde' },
      { id: 'noir', nom: 'Couleur de la pupille', groupe: 'Iris', type: 'couleur', defaut: '#0a080e' },
      { id: 'reflets', nom: 'Reflets', groupe: 'Iris', type: 'oui', defaut: true },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffcb2e' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#1a0e30' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 50, y: 100, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 100, ry: '= 100 * $proportion', suit: 4 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 5, courbe: .6 },
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 100, ry: '= 100 * $proportion', couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 }, suit: 4 },
      { nom: 'iris', forme: 'rond', r: '$tailleIris', couleur: '$iris', degrade: { couleur: '$iris2', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .45)', epaisseur: 5 }, suit: '= 96 - $tailleIris', dans: 'blanc' },
      { afficher: "= $pupille == 'ronde'", nom: 'pupille', forme: 'rond', r: '= $tailleIris * .52', couleur: '$noir', suit: '= 96 - $tailleIris', dans: 'iris',
        liens: [{ si: 'pupille', alors: 'echelle', fois: 1.8, autour: .55 }] },
      { afficher: "= $pupille == 'fente'", nom: 'pupille', forme: 'rond', rx: '= $tailleIris * .16', ry: '= $tailleIris * .85', couleur: '$noir', suit: '= 96 - $tailleIris', dans: 'iris',
        liens: [{ si: 'pupille', alors: 'sx', fois: 3, autour: .55 }, { si: 'ouvert', alors: 'sx', fois: 2 }] },
      { afficher: "= $pupille == 'etoile'", nom: 'pupille', forme: 'etoile', branches: 5, r1: '= $tailleIris * .62', r2: '= $tailleIris * .26', couleur: '$noir', suit: '= 96 - $tailleIris', dans: 'iris',
        liens: [{ si: 'pupille', alors: 'echelle', fois: 1.5, autour: .55 }, { si: 'sourire', alors: 'rotation', fois: 36 }] },
      { afficher: "= $pupille == 'croix'", nom: 'pupille', forme: 'poly', rotation: 45, couleur: '$noir', suit: '= 96 - $tailleIris', dans: 'iris',
        points: [['= -.14 * $tailleIris', '= -.6 * $tailleIris'], ['= .14 * $tailleIris', '= -.6 * $tailleIris'], ['= .14 * $tailleIris', '= -.14 * $tailleIris'], ['= .6 * $tailleIris', '= -.14 * $tailleIris'],
                 ['= .6 * $tailleIris', '= .14 * $tailleIris'], ['= .14 * $tailleIris', '= .14 * $tailleIris'], ['= .14 * $tailleIris', '= .6 * $tailleIris'], ['= -.14 * $tailleIris', '= .6 * $tailleIris'],
                 ['= -.14 * $tailleIris', '= .14 * $tailleIris'], ['= -.6 * $tailleIris', '= .14 * $tailleIris'], ['= -.6 * $tailleIris', '= -.14 * $tailleIris'], ['= -.14 * $tailleIris', '= -.14 * $tailleIris']],
        liens: [{ si: 'pupille', alors: 'echelle', fois: 1.5, autour: .55 }, { si: 'incl', alors: 'rotation', fois: 45 }] },
      { afficher: '$reflets', nom: 'reflet', forme: 'rond', r: '= $tailleIris * .24', x: '= -.31 * $tailleIris', y: '= -.38 * $tailleIris', miroir: false, couleur: '#ffffff', suit: '= 96 - $tailleIris', dans: 'blanc', opacite: .95 },
      { afficher: '$reflets', nom: 'reflet2', forme: 'rond', r: '= $tailleIris * .12', x: '= .34 * $tailleIris', y: '= .34 * $tailleIris', miroir: false, couleur: '#ffffff', suit: '= 96 - $tailleIris', dans: 'blanc', opacite: .6 },
      { repeter: '$cils', comme: 'i', faire: {
        nom: 'cil', forme: 'rect', w: 6, h: 26, arrondi: 3, couleur: '$contour', paupiere: false,
        x: '= cos(-90 + ($i - ($cils - 1) / 2) * 22) * 110', y: '= sin(-90 + ($i - ($cils - 1) / 2) * 22) * (100 * $proportion + 10)', rotation: '= ($i - ($cils - 1) / 2) * 22',
        liens: [{ si: 'ferme', alors: 'dy', fois: '= 130 * $proportion' }, { si: 'ferme', alors: 'opacite', fois: -1.2 }] } }
    ]
  },
  {
    nom: 'Robot', genre: 'Robots', fond: '$ecran',
    params: [
      { id: 'forme', nom: 'Forme', groupe: 'Forme', type: 'choix', options: ['rectangle', 'rond'], defaut: 'rectangle' },
      { id: 'proportion', nom: 'Proportion (haut ÷ large)', groupe: 'Forme', type: 'nombre', min: .3, max: 1.6, pas: .01, defaut: 1.14 },
      { id: 'arrondi', nom: 'Arrondi des coins', groupe: 'Forme', type: 'nombre', min: 0, max: 70, pas: 1, defaut: 42 },
      { id: 'couleur', nom: 'Couleur', groupe: 'Lumière', type: 'couleur', defaut: '#4ee8f0' },
      { id: 'halo', nom: 'Halo', groupe: 'Lumière', type: 'nombre', min: 0, max: 30, pas: 1, defaut: 12 },
      { id: 'lueur', nom: 'Pulse doucement', groupe: 'Lumière', type: 'oui', defaut: true },
      { id: 'ecran', nom: 'Fond de l\'écran', groupe: 'Lumière', type: 'couleur', defaut: '#05070d' },
      { id: 'expressif', nom: 'Expressivité', groupe: 'Mouvement', type: 'nombre', min: 0, max: 2, pas: .05, defaut: 1 },
      { id: 'regard', nom: 'Déplacement du regard', groupe: 'Mouvement', type: 'nombre', min: 0, max: 80, pas: 1, defaut: 45 },
      { id: 'clignement', nom: 'Clignement', groupe: 'Mouvement', type: 'choix', options: ['ecrase', 'paupiere'], defaut: 'ecrase' }
    ],
    visage: { ecart: 52, y: 112, taille: .45 }, eyes: { taille: .7 },
    boite: { rx: 70, ry: '= 70 * $proportion', suit: '$regard' }, clin: '$clignement',
    paupieres: { couleur: null, bord: null, bas: '= 2.2 * $expressif', incl: '= 1.3 * $expressif', haut: '$expressif', courbe: 0, max: .9 },
    calques: [
      { afficher: "= $forme == 'rectangle'", nom: 'oeil', forme: 'rect', w: 140, h: '= 140 * $proportion', arrondi: '$arrondi', couleur: '$couleur', halo: '$halo', lueur: '$lueur', suit: '$regard',
        liens: [{ si: 'ouvert', alors: 'echelle', fois: '= .3 * $expressif' }, { si: 'pupille', alors: 'sx', fois: '= -.6 * $expressif', autour: .55 }] },
      { afficher: "= $forme == 'rond'", nom: 'oeil', forme: 'rond', rx: 70, ry: '= 70 * $proportion', couleur: '$couleur', halo: '$halo', lueur: '$lueur', suit: '$regard',
        liens: [{ si: 'ouvert', alors: 'echelle', fois: '= .3 * $expressif' }, { si: 'pupille', alors: 'sx', fois: '= -.6 * $expressif', autour: .55 }] }
    ]
  },
  {
    nom: 'Mécanique', genre: 'Robots', fond: '$plaque',
    params: [
      { id: 'dents', nom: 'Dents de l\'engrenage', groupe: 'Forme', type: 'nombre', min: 6, max: 24, pas: 1, defaut: 14 },
      { id: 'branches', nom: 'Branches de la pupille', groupe: 'Forme', type: 'nombre', min: 3, max: 8, pas: 1, defaut: 5 },
      { id: 'sourcils', nom: 'Sourcils', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'vitesse', nom: 'Rotation', groupe: 'Mouvement', type: 'nombre', min: -60, max: 60, pas: 1, defaut: 12 },
      { id: 'metal', nom: 'Métal', groupe: 'Couleurs', type: 'couleur', defaut: '#8a8f99' },
      { id: 'creux', nom: 'Creux', groupe: 'Couleurs', type: 'couleur', defaut: '#101216' },
      { id: 'iris', nom: 'Anneau', groupe: 'Couleurs', type: 'couleur', defaut: '#ff5a2a' },
      { id: 'coeur', nom: 'Pupille', groupe: 'Couleurs', type: 'couleur', defaut: '#ffd27a' },
      { id: 'plaque', nom: 'Fond', groupe: 'Couleurs', type: 'couleur', defaut: '#2a2d33' }
    ],
    visage: { ecart: 54, y: 112, taille: .38 }, eyes: { taille: .78 },
    boite: { rx: 80, ry: 80 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .12)', bord: '= sombre($peau, .5)', epaisseur: 6, courbe: .2 },
    calques: [
      { nom: 'engrenage', forme: 'etoile', branches: '$dents', r1: 100, r2: 88, couleur: '$metal', contour: { couleur: '= sombre($metal, .55)', epaisseur: 3 }, paupiere: false, liens: [{ si: 'temps', alors: 'rotation', fois: '$vitesse' }] },
      { nom: 'creux', forme: 'rond', r: 80, couleur: '$creux' },
      { nom: 'iris', forme: 'anneau', r: 42, e: 14, couleur: '$iris', halo: 10, lueur: true, suit: 26, dans: 'creux', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.2, autour: .55 }] },
      { nom: 'pupille', forme: 'etoile', branches: '$branches', r1: 26, r2: 11, couleur: '$coeur', suit: 26, dans: 'creux', liens: [{ si: 'temps', alors: 'rotation', fois: '= -3 * $vitesse' }, { si: 'sourire', alors: 'echelle', fois: .4 }] },
      { afficher: '$sourcils', nom: 'sourcil', forme: 'rect', w: 120, h: 16, arrondi: 8, y: -118, couleur: '= sombre($peau, .5)', paupiere: false,
        liens: [{ si: 'incl', alors: 'rotation', fois: 24 }, { si: 'incl', alors: 'dy', fois: 16 }, { si: 'haut', alors: 'dy', fois: 30 }, { si: 'ouvert', alors: 'dy', fois: -40 }] }
    ]
  },
  {
    nom: 'Pixel', genre: 'Pixel', fond: '$rose',
    params: [
      { id: 'forme', nom: 'Forme', groupe: 'Forme', type: 'choix', options: ['rond', 'carre'], defaut: 'rond' },
      { id: 'case', nom: 'Taille des pixels', groupe: 'Forme', type: 'nombre', min: 12, max: 26, pas: 1, defaut: 20 },
      { id: 'joues', nom: 'Joues quand il sourit', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#1b1b2f' },
      { id: 'blanc', nom: 'Blanc', groupe: 'Couleurs', type: 'couleur', defaut: '#f4f4f4' },
      { id: 'noir', nom: 'Pupille', groupe: 'Couleurs', type: 'couleur', defaut: '$contour' },
      { id: 'rougeur', nom: 'Joues', groupe: 'Couleurs', type: 'couleur', defaut: '#ff5c7a' },
      { id: 'rose', nom: 'Fond', groupe: 'Couleurs', type: 'couleur', defaut: '#ff8fa3' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: '= 5 * $case', ry: '= 4 * $case' }, clin: 'paupiere',
    paupieres: { couleur: '$peau', bord: '$contour', epaisseur: 5, courbe: 0, pas: '$case' },
    calques: [
      { afficher: "= $forme == 'rond'", nom: 'blanc', forme: 'pixels', case: '$case', couleurs: { x: '$contour', w: '$blanc' }, grille: [
        '..xxxxxx..',
        '.xwwwwwwx.',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        '.xwwwwwwx.',
        '..xxxxxx..'] },
      { afficher: "= $forme == 'carre'", nom: 'blanc', forme: 'pixels', case: '$case', couleurs: { x: '$contour', w: '$blanc' }, grille: [
        'xxxxxxxxxx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xwwwwwwwwx',
        'xxxxxxxxxx'] },
      { nom: 'pupille', forme: 'pixels', case: '$case', pas: '$case', suit: '= 2 * $case', dans: 'blanc', grille: ['hpp', 'ppp', 'ppp'], couleurs: { p: '$noir', h: '#ffffff' } },
      { afficher: '$joues', nom: 'joue', forme: 'pixels', case: '$case', y: '= 5.5 * $case', x: '= -1.5 * $case', paupiere: false, grille: ['rr.rr'], couleurs: { r: '$rougeur' },
        liens: [{ si: 'sourire', alors: 'opacite', fois: 1.6, autour: .4 }], opacite: 0 }
    ]
  },
  {
    nom: 'Chat', genre: 'Animaux', fond: '$pelage',
    params: [
      { id: 'ouverture', nom: 'Ouverture', groupe: 'Forme', type: 'nombre', min: .6, max: 1.4, pas: .05, defaut: 1 },
      { id: 'rayures', nom: 'Rayures', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'finesse', nom: 'Largeur de la pupille', groupe: 'Pupille', type: 'nombre', min: 4, max: 24, pas: 1, defaut: 9 },
      { id: 'dilate', nom: 'Dilatation (surpris)', groupe: 'Pupille', type: 'nombre', min: 0, max: 6, pas: .1, defaut: 3 },
      { id: 'louche', nom: 'Louche quand il est fâché', groupe: 'Pupille', type: 'nombre', min: 0, max: 60, pas: 1, defaut: 30 },
      { id: 'reflet', nom: 'Reflet', groupe: 'Pupille', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#d8ec5a' },
      { id: 'iris2', nom: 'Iris, au bord', groupe: 'Couleurs', type: 'couleur', defaut: '#5e8c18' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#1a1008' },
      { id: 'pelage', nom: 'Pelage', groupe: 'Couleurs', type: 'couleur', defaut: '#e08a3c' },
      { id: 'raie', nom: 'Rayures', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .4)' }
    ],
    visage: { ecart: 50, y: 104, taille: .42 }, eyes: { taille: .85 },
    boite: { rx: 100, ry: '= 62 * $ouverture' }, clin: 'paupiere',
    paupieres: { couleur: '= sombre($peau, .06)', bord: '$contour', epaisseur: 5, courbe: .3, incl: 1.2 },
    calques: [
      { nom: 'oeil', forme: 'poly', points: AMANDE, etirer: [1, '$ouverture'], couleur: '$iris', degrade: { couleur: '$iris2', sens: 'radial' }, contour: { couleur: '$contour', epaisseur: 6 } },
      { nom: 'pupille', forme: 'rond', rx: '$finesse', ry: '= 50 * $ouverture', couleur: '= sombre($contour, .5)', suit: 24, dans: 'oeil',
        liens: [{ si: 'ouvert', alors: 'sx', fois: '$dilate' }, { si: 'sourire', alors: 'sx', fois: .5 }, { si: 'incl', alors: 'dx', fois: '$louche' }] },
      { afficher: '$reflet', nom: 'reflet', forme: 'rond', r: 9, x: -22, y: '= -24 * $ouverture', miroir: false, couleur: '#ffffff', opacite: .85, suit: 24, dans: 'oeil', liens: [{ si: 'incl', alors: 'dx', fois: '$louche' }] },
      { afficher: '$rayures', nom: 'rayure', forme: 'poly', points: [[-30, -105], [10, -95], [5, -85], [-28, -92]], couleur: '$raie', paupiere: false },
      { afficher: '$rayures', nom: 'rayure2', forme: 'poly', points: [[-70, -95], [-40, -85], [-44, -77], [-70, -84]], couleur: '$raie', paupiere: false }
    ]
  },
  // ---- les humeurs : ces yeux gardent leur expression, quelle que soit l'humeur du visage ----
  {
    nom: 'Étourdi', genre: 'Humeurs', fond: '#6c4fb0',
    params: [
      { id: 'tours', nom: 'Spirale', groupe: 'Spirale', type: 'choix', options: ['large', 'moyenne', 'serree'], defaut: 'moyenne' },
      { id: 'vitesse', nom: 'Rotation', groupe: 'Spirale', type: 'nombre', min: -360, max: 360, pas: 10, defaut: 150 },
      { id: 'vertige', nom: 'Tangue', groupe: 'Spirale', type: 'nombre', min: 0, max: 14, pas: 1, defaut: 6 },
      { id: 'etoiles', nom: 'Étoiles qui tournent autour', groupe: 'Étoiles', type: 'nombre', min: 0, max: 5, pas: 1, defaut: 3 },
      { id: 'etoile', nom: 'Couleur des étoiles', groupe: 'Étoiles', type: 'couleur', defaut: '#ffd23e' },
      { id: 'iris', nom: 'Couleur de la spirale', groupe: 'Couleurs', type: 'couleur', defaut: '#3a2470' },
      { id: 'blanc', nom: 'Fond de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fff8ea' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#24143f' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 52, y: 104, taille: .4 }, eyes: { taille: .82 },
    boite: { rx: 100, ry: 100 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 5 },
    calques: [
      { nom: 'blanc', forme: 'rond', r: 100, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      ...['large', 'moyenne', 'serree'].map(t => ({ afficher: `= $tours == '${t}'`, nom: 'iris', forme: 'pixels', case: 1.8, grille: SPIRALES[t], couleurs: TEINTE_S('$iris', '$blanc'), suit: 5, dans: 'blanc',
        liens: [{ si: 'temps', alors: 'rotation', fois: '$vitesse' }, { si: 'onde', alors: 'dy', fois: '$vertige' }] })),
      { repeter: '$etoiles', comme: 'n', faire: {
        nom: 'etoile', forme: 'poly', couleur: '$etoile', contour: { couleur: '= sombre($etoile, .45)', epaisseur: 3 }, paupiere: false, rotation: '= $n * 360 / $etoiles',
        points: Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 20; return [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a)) - 106]; }),
        liens: [{ si: 'temps', alors: 'rotation', fois: 80 }] } }
    ]
  },
  {
    nom: 'Amoureux', genre: 'Humeurs', fond: '#ffb3c7',
    params: [
      { id: 'forme', nom: 'Forme', groupe: 'Forme', type: 'choix', options: ['coeur', 'pupille'], defaut: 'coeur' },
      { id: 'battement', nom: 'Battement', groupe: 'Forme', type: 'nombre', min: 0, max: .2, pas: .01, defaut: .07 },
      { id: 'reflet', nom: 'Reflet', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Cœur', groupe: 'Couleurs', type: 'couleur', defaut: '#ff2f5e' },
      { id: 'iris2', nom: 'Cœur, en bas', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .28)' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fff6f8' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#5a0f2c' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 100, ry: 96 }, clin: 'paupiere',
    paupieres: { couleur: "= $forme == 'coeur' ? $peau : $paupiere", bord: '$contour', epaisseur: 5, courbe: .4 },
    calques: [
      { afficher: "= $forme == 'coeur'", nom: 'blanc', forme: 'poly', points: COEUR, etirer: [1.95, 1.95], couleur: '$iris', degrade: { couleur: '$iris2', sens: 'vertical' }, contour: { couleur: '$contour', epaisseur: 3 }, suit: 5,
        liens: [{ si: 'onde', alors: 'echelle', fois: '$battement' }] },
      { afficher: "= $forme == 'pupille'", nom: 'blanc', forme: 'rond', rx: 100, ry: 96, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { afficher: "= $forme == 'pupille'", nom: 'iris', forme: 'poly', points: COEUR, etirer: [1.25, 1.25], couleur: '$iris', degrade: { couleur: '$iris2', sens: 'vertical' }, suit: 30, dans: 'blanc',
        liens: [{ si: 'onde', alors: 'echelle', fois: '$battement' }, { si: 'pupille', alors: 'echelle', fois: .6, autour: .55 }] },
      { afficher: '$reflet', nom: 'reflet', forme: 'rond', rx: "= $forme == 'coeur' ? 19 : 11", ry: "= $forme == 'coeur' ? 11 : 7", x: "= $forme == 'coeur' ? -46 : -28", y: "= $forme == 'coeur' ? -48 : -30", rotation: -35, miroir: false, couleur: '#ffffff', opacite: .85, suit: "= $forme == 'coeur' ? 5 : 30", dans: 'blanc' }
    ]
  },
  {
    nom: 'Émerveillé', genre: 'Humeurs', fond: '#2d2a6e',
    params: [
      { id: 'eclat', nom: 'Éclat', groupe: 'Étincelles', type: 'choix', options: ['etoile', 'etincelle'], defaut: 'etoile' },
      { id: 'taille', nom: 'Taille de l\'éclat', groupe: 'Étincelles', type: 'nombre', min: 20, max: 60, pas: 1, defaut: 42 },
      { id: 'scintille', nom: 'Scintille', groupe: 'Étincelles', type: 'nombre', min: 0, max: .4, pas: .02, defaut: .16 },
      { id: 'lumiere', nom: 'Couleur de l\'éclat', groupe: 'Étincelles', type: 'couleur', defaut: '#fffbe0' },
      { id: 'iris', nom: 'Iris, en haut', groupe: 'Couleurs', type: 'couleur', defaut: '#3b2fb8' },
      { id: 'iris2', nom: 'Iris, en bas', groupe: 'Couleurs', type: 'couleur', defaut: '#59d8ff' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#15113c' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 100, ry: 104 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6 },
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 100, ry: 104, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 7 } },
      { nom: 'iris', forme: 'rond', rx: 78, ry: 84, couleur: '$iris', degrade: { couleur: '$iris2', sens: 'vertical' }, contour: { couleur: '$contour', epaisseur: 5 }, suit: 14, dans: 'blanc' },
      { afficher: "= $eclat == 'etoile'", nom: 'pupille', forme: 'etoile', branches: 5, r1: '$taille', r2: '= $taille * .46', couleur: '$lumiere', suit: 16, dans: 'iris', liens: [{ si: 'onde', alors: 'echelle', fois: '$scintille' }, { si: 'onde', alors: 'rotation', fois: 8 }] },
      { afficher: "= $eclat == 'etincelle'", nom: 'pupille', forme: 'etoile', branches: 4, r1: '= $taille * 1.2', r2: '= $taille * .3', couleur: '$lumiere', suit: 16, dans: 'iris', liens: [{ si: 'onde', alors: 'echelle', fois: '$scintille' }] },
      { nom: 'reflet', forme: 'etoile', branches: 4, r1: 21, r2: 6, x: -42, y: -42, miroir: false, couleur: '#ffffff', suit: 16, dans: 'iris', liens: [{ si: 'onde', alors: 'echelle', fois: '= -2 * $scintille' }] },
      { nom: 'reflet2', forme: 'etoile', branches: 4, r1: 17, r2: 5, x: 42, y: 40, miroir: false, couleur: '#ffffff', suit: 16, dans: 'iris', liens: [{ si: 'onde', alors: 'echelle', fois: '= -2 * $scintille' }] },
      { nom: 'reflet3', forme: 'rond', r: 7, x: -34, y: 48, miroir: false, couleur: '#ffffff', opacite: .85, suit: 16, dans: 'iris' }
    ]
  },
  {
    nom: 'K.O.', genre: 'Humeurs', fond: '#c9d4dc',
    params: [
      { id: 'forme', nom: 'Forme', groupe: 'Forme', type: 'choix', options: ['croix', 'chevron', 'trait'], defaut: 'croix' },
      { id: 'epaisseur', nom: 'Épaisseur', groupe: 'Forme', type: 'nombre', min: 16, max: 50, pas: 1, defaut: 32 },
      { id: 'tremble', nom: 'Tremble', groupe: 'Forme', type: 'nombre', min: 0, max: 12, pas: 1, defaut: 4 },
      { id: 'etoiles', nom: 'Étoiles qui tournent autour', groupe: 'Étoiles', type: 'nombre', min: 0, max: 5, pas: 1, defaut: 0 },
      { id: 'etoile', nom: 'Couleur des étoiles', groupe: 'Étoiles', type: 'couleur', defaut: '#ffc21f' },
      { id: 'iris', nom: 'Couleur', groupe: 'Couleurs', type: 'couleur', defaut: '#262333' }
    ],
    visage: { ecart: 52, y: 104, taille: .38 }, eyes: { taille: .85 },
    boite: { rx: 90, ry: 90 }, clin: 'ecrase',
    paupieres: { couleur: null, bord: null, haut: 0, bas: 0, incl: 0 },
    calques: [
      { afficher: "= $forme == 'croix'", nom: 'oeil', forme: 'rect', w: 200, h: '$epaisseur', arrondi: '= $epaisseur / 2', rotation: 45, couleur: '$iris', liens: [{ si: 'onde', alors: 'rotation', fois: '$tremble' }] },
      { afficher: "= $forme == 'croix'", nom: 'oeil2', forme: 'rect', w: 200, h: '$epaisseur', arrondi: '= $epaisseur / 2', rotation: -45, couleur: '$iris', liens: [{ si: 'onde', alors: 'rotation', fois: '$tremble' }] },
      { afficher: "= $forme == 'chevron'", nom: 'oeil', forme: 'rect', w: '= 128 + $epaisseur', h: '$epaisseur', arrondi: '= $epaisseur / 2', rotation: 30, y: -32, couleur: '$iris', liens: [{ si: 'onde', alors: 'dx', fois: '$tremble' }] },
      { afficher: "= $forme == 'chevron'", nom: 'oeil2', forme: 'rect', w: '= 128 + $epaisseur', h: '$epaisseur', arrondi: '= $epaisseur / 2', rotation: -30, y: 32, couleur: '$iris', liens: [{ si: 'onde', alors: 'dx', fois: '$tremble' }] },
      { afficher: "= $forme == 'trait'", nom: 'oeil', forme: 'rect', w: 170, h: '$epaisseur', arrondi: '= $epaisseur / 2', couleur: '$iris', liens: [{ si: 'onde', alors: 'rotation', fois: '$tremble' }] },
      { repeter: '$etoiles', comme: 'n', faire: {
        nom: 'etoile', forme: 'poly', couleur: '$etoile', contour: { couleur: '= sombre($etoile, .45)', epaisseur: 3 }, paupiere: false, rotation: '= $n * 360 / $etoiles',
        points: Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 20; return [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a)) - 104]; }),
        liens: [{ si: 'temps', alors: 'rotation', fois: 80 }] } }
    ]
  },
  {
    nom: 'En larmes', genre: 'Humeurs', fond: '#8fb4e8',
    params: [
      { id: 'pleurs', nom: 'Pleurs', groupe: 'Larmes', type: 'choix', options: ['torrent', 'goutte', 'yeux humides'], defaut: 'torrent' },
      { id: 'longueur', nom: 'Longueur du torrent', groupe: 'Larmes', type: 'nombre', min: 40, max: 180, pas: 5, defaut: 110 },
      { id: 'largeur', nom: 'Largeur du torrent', groupe: 'Larmes', type: 'nombre', min: 24, max: 90, pas: 2, defaut: 56 },
      { id: 'vitesse', nom: 'Vitesse du torrent', groupe: 'Larmes', type: 'nombre', min: 20, max: 200, pas: 10, defaut: 90 },
      { id: 'eau', nom: 'Couleur des larmes', groupe: 'Larmes', type: 'couleur', defaut: '#58bdf5' },
      { id: 'sourcils', nom: 'Sourcils tristes', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#3568c9' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#16264a' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 52, y: 96, taille: .4 }, eyes: { taille: .72 },
    boite: { rx: 100, ry: 92 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6 },
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 100, ry: 92, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { nom: 'iris', forme: 'rond', r: 56, couleur: '$iris', degrade: { couleur: '= clair($iris, .5)', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .45)', epaisseur: 5 }, suit: 30, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: 28, couleur: '= sombre($contour, .4)', suit: 30, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 18, x: -20, y: -22, miroir: false, couleur: '#ffffff', suit: 30, dans: 'blanc', liens: [{ si: 'onde', alors: 'sx', fois: .14 }, { si: 'onde', alors: 'sy', fois: -.14 }] },
      { nom: 'reflet2', forme: 'rond', r: 11, x: 22, y: 20, miroir: false, couleur: '#ffffff', opacite: .8, suit: 30, dans: 'blanc', liens: [{ si: 'onde', alors: 'dx', fois: 3 }] },
      { nom: 'eau', forme: 'rond', rx: 130, ry: 60, y: 96, couleur: '= clair($eau, .25)', opacite: .8, dans: 'blanc', contour: { couleur: '#ffffff', epaisseur: 5 }, liens: [{ si: 'onde', alors: 'rotation', fois: 5 }] },
      { afficher: "= $pleurs == 'torrent'", nom: 'torrent', forme: 'rect', w: '$largeur', h: '$longueur', arrondi: '= $largeur * .3', x: -14, y: '= 62 + $longueur / 2', couleur: '$eau', contour: { couleur: '= clair($eau, .6)', epaisseur: 5 }, paupiere: false, liens: [{ si: 'onde', alors: 'sx', fois: .05 }] },
      { afficher: "= $pleurs == 'torrent'", nom: 'vagues', forme: 'etoile', branches: 12, r1: 150, r2: 96, x: -134, y: '= 62 + $longueur / 2', couleur: '= clair($eau, .5)', opacite: .8, dans: 'torrent', paupiere: false, liens: [{ si: 'temps', alors: 'rotation', fois: '$vitesse' }] },
      { afficher: "= $pleurs == 'goutte'", nom: 'goutte', forme: 'poly', points: [[0, -34], [10, -12], [18, 6], [17, 20], [9, 29], [0, 32], [-9, 29], [-17, 20], [-18, 6], [-10, -12]], x: -34, y: 104, couleur: '= clair($eau, .35)', degrade: { couleur: '$eau', sens: 'vertical' }, contour: { couleur: '= sombre($eau, .35)', epaisseur: 4 }, paupiere: false,
        liens: [{ si: 'onde', alors: 'dy', fois: 9 }, { si: 'onde', alors: 'echelle', fois: .16 }] },
      { afficher: '$sourcils', nom: 'sourcil', forme: 'rect', w: 100, h: 14, arrondi: 7, y: -116, rotation: -16, couleur: '$contour', paupiere: false, liens: [{ si: 'onde', alors: 'dy', fois: 3 }, { si: 'incl', alors: 'rotation', fois: 24 }] }
    ]
  },
  {
    nom: 'Furieux', genre: 'Humeurs', fond: '#5c0d14',
    params: [
      { id: 'flammes', nom: 'Flammes', groupe: 'Feu', type: 'oui', defaut: true },
      { id: 'hauteur', nom: 'Hauteur des flammes', groupe: 'Feu', type: 'nombre', min: .6, max: 1.5, pas: .05, defaut: 1 },
      { id: 'feu', nom: 'Flammes, dehors', groupe: 'Feu', type: 'couleur', defaut: '#ff6a1a' },
      { id: 'feu2', nom: 'Flammes, dedans', groupe: 'Feu', type: 'couleur', defaut: '#ffd23e' },
      { id: 'colere', nom: 'Sourcil penché', groupe: 'Forme', type: 'nombre', min: 5, max: 35, pas: 1, defaut: 22 },
      { id: 'taille', nom: 'Taille de l\'iris', groupe: 'Forme', type: 'nombre', min: 20, max: 60, pas: 1, defaut: 36 },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#e01b1b' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fff1c9' },
      { id: 'contour', nom: 'Contour et sourcils', groupe: 'Couleurs', type: 'couleur', defaut: '#1f060a' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .15)' }
    ],
    visage: { ecart: 52, y: 114, taille: .4 }, eyes: { taille: .76 },
    boite: { rx: 100, ry: 78 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6, courbe: .2 },
    calques: [
      { afficher: '$flammes', nom: 'feu', forme: 'poly', points: FLAMMES, etirer: [1.9, '= 1.7 * $hauteur'], y: '= 5 - 85 * $hauteur', couleur: '$feu', paupiere: false, liens: [{ si: 'onde', alors: 'sy', fois: .09 }, { si: 'onde', alors: 'dx', fois: 4 }] },
      { afficher: '$flammes', nom: 'feu2', forme: 'poly', points: FLAMMES, etirer: [1.4, '= 1.2 * $hauteur'], y: '= 5 - 60 * $hauteur', couleur: '$feu2', paupiere: false, liens: [{ si: 'onde', alors: 'sy', fois: -.13 }, { si: 'onde', alors: 'dx', fois: -5 }] },
      { nom: 'blanc', forme: 'rond', rx: 100, ry: 78, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { nom: 'iris', forme: 'rond', r: '$taille', couleur: '= clair($iris, .3)', degrade: { couleur: '$iris', sens: 'radial' }, contour: { couleur: '= sombre($iris, .5)', epaisseur: 5 }, y: 14, suit: 28, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: '= $taille * .38', couleur: '$contour', y: 14, suit: 28, dans: 'iris', liens: [{ si: 'onde', alors: 'echelle', fois: .12 }, { si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { nom: 'sourcil', forme: 'poly', points: [[-112, -22], [104, -26], [112, -10], [104, 16], [-104, 6]], y: -52, rotation: '$colere', couleur: '$contour', paupiere: false,
        liens: [{ si: 'incl', alors: 'rotation', fois: 8 }, { si: 'incl', alors: 'dy', fois: 10 }, { si: 'ouvert', alors: 'dy', fois: -18 }] }
    ]
  },
  {
    nom: 'Rieur', genre: 'Humeurs', fond: '#ffd76b',
    params: [
      { id: 'sens', nom: 'Sens', groupe: 'Forme', type: 'choix', options: ['rire', 'paisible'], defaut: 'rire' },
      { id: 'epaisseur', nom: 'Épaisseur', groupe: 'Forme', type: 'nombre', min: 14, max: 44, pas: 1, defaut: 28 },
      { id: 'sautille', nom: 'Sautille', groupe: 'Forme', type: 'nombre', min: 0, max: 16, pas: 1, defaut: 6 },
      { id: 'joues', nom: 'Joues roses', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Couleur', groupe: 'Couleurs', type: 'couleur', defaut: '#3a2412' },
      { id: 'joue', nom: 'Joues', groupe: 'Couleurs', type: 'couleur', defaut: '#ff7d8e' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 95, ry: 80 }, clin: 'ecrase',
    paupieres: { couleur: null, bord: null, haut: 0, bas: 0, incl: 0 },
    calques: [
      // la moitie d'un anneau : il ne depasse pas d'un cache invisible
      { nom: 'cache', forme: 'rect', w: 200, h: 100, y: "= $sens == 'rire' ? -30 : 10", opacite: 0, liens: [{ si: 'onde', alors: 'dy', fois: '$sautille' }] },
      { nom: 'arc', forme: 'anneau', r: 70, e: '$epaisseur', y: "= $sens == 'rire' ? 20 : -40", couleur: '$iris', dans: 'cache', liens: [{ si: 'onde', alors: 'dy', fois: '$sautille' }] },
      { repeter: 2, comme: 'n', faire: { nom: 'bout', forme: 'rond', r: '= $epaisseur / 2', x: '= $n * 140 - 70', y: "= $sens == 'rire' ? 20 : -40", couleur: '$iris', liens: [{ si: 'onde', alors: 'dy', fois: '$sautille' }] } },
      { afficher: '$joues', nom: 'joue', forme: 'rond', rx: 40, ry: 21, x: -34, y: 74, couleur: '$joue', opacite: .75, paupiere: false }
    ]
  },
  {
    nom: 'Fatigué', genre: 'Humeurs', fond: '#a9a3c9',
    params: [
      { id: 'lourdeur', nom: 'Paupières lourdes', groupe: 'Forme', type: 'nombre', min: 20, max: 80, pas: 1, defaut: 54 },
      { id: 'cernes', nom: 'Cernes', groupe: 'Forme', type: 'nombre', min: 0, max: 3, pas: 1, defaut: 2 },
      { id: 'veines', nom: 'Petites veines', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#7d8a5a' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fdeeee' },
      { id: 'cerne', nom: 'Cernes', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .3)' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#2a2440' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .12)' }
    ],
    visage: { ecart: 52, y: 102, taille: .42 }, eyes: { taille: .85 },
    boite: { rx: 100, ry: 90 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6, courbe: 0 },
    calques: [
      { repeter: '$cernes', comme: 'n', faire: { nom: 'cerne', forme: 'rond', rx: '= 88 - $n * 14', ry: '= 90 - $n * 4', y: '= ($cernes - $n) * 11', couleur: '= melange($peau, $cerne, .4 + $n * .3)', paupiere: false } },
      { nom: 'blanc', forme: 'rond', rx: 100, ry: 90, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { afficher: '$veines', nom: 'veine', forme: 'poly', points: [[-98, 22], [-74, 26], [-62, 18], [-66, 28], [-52, 36], [-72, 33], [-98, 30]], couleur: '#e58a8a', dans: 'blanc' },
      { afficher: '$veines', nom: 'veine2', forme: 'poly', points: [[96, 34], [76, 36], [62, 48], [74, 42], [70, 56], [82, 43], [96, 42]], couleur: '#e58a8a', dans: 'blanc' },
      { nom: 'iris', forme: 'rond', r: 44, y: 14, couleur: '$iris', contour: { couleur: '= sombre($iris, .5)', epaisseur: 5 }, suit: 30, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: 20, y: 14, couleur: '= sombre($contour, .4)', suit: 30, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 8, x: -14, y: 22, miroir: false, couleur: '#ffffff', opacite: .7, suit: 30, dans: 'blanc' },
      // la paupiere lourde : elle dodeline, et remonte quand il est surpris
      { nom: 'lourde', forme: 'rect', w: 240, h: 200, y: '= -190 + $lourdeur * 1.8', rotation: -5, couleur: '$paupiere', contour: { couleur: '$contour', epaisseur: 6 }, dans: 'blanc', liens: [{ si: 'onde', alors: 'dy', fois: 5 }, { si: 'ouvert', alors: 'dy', fois: -70 }] },
      { nom: 'tour', forme: 'anneau', r: 97, e: 6, etirer: [1, .9], couleur: '$contour' }
    ]
  },
  {
    // le seul qui change de pupille selon l'humeur : chaque symbole apparait par-dessus, avec un disque qui cache l'iris
    nom: 'Émotif', genre: 'Humeurs', fond: '#3aa79b',
    params: [
      { id: 'content', nom: 'Quand il est content', groupe: 'Selon l\'humeur', type: 'choix', options: ['coeur', 'etoile', 'rien'], defaut: 'coeur' },
      { id: 'fache', nom: 'Quand il est fâché', groupe: 'Selon l\'humeur', type: 'choix', options: ['croix', 'flamme', 'rien'], defaut: 'flamme' },
      { id: 'surpris', nom: 'Quand il est surpris', groupe: 'Selon l\'humeur', type: 'choix', options: ['spirale', 'etincelle', 'rien'], defaut: 'spirale' },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#6a4bd6' },
      { id: 'teinteC', nom: 'Symbole content', groupe: 'Couleurs', type: 'couleur', defaut: '#ff2f5e' },
      { id: 'teinteF', nom: 'Symbole fâché', groupe: 'Couleurs', type: 'couleur', defaut: '#ff5a1a' },
      { id: 'teinteS', nom: 'Symbole surpris', groupe: 'Couleurs', type: 'couleur', defaut: '$contour' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#1b1838' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 100, ry: 100 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6, bas: .6 },
    calques: [
      { nom: 'blanc', forme: 'rond', r: 100, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { nom: 'iris', forme: 'rond', r: 58, couleur: '$iris', degrade: { couleur: '= clair($iris, .5)', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .45)', epaisseur: 5 }, suit: 34, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: 30, couleur: '= sombre($contour, .4)', suit: 34, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.6, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 14, x: -20, y: -22, miroir: false, couleur: '#ffffff', suit: 34, dans: 'blanc' },
      { afficher: "= $content != 'rien'", nom: 'cacheC', forme: 'rond', r: 64, couleur: '$blanc', opacite: 0, suit: 34, dans: 'blanc', liens: [{ si: 'sourire', alors: 'opacite', fois: 5, autour: .6 }] },
      { afficher: "= $content == 'coeur'", nom: 'pupilleC', forme: 'poly', points: COEUR, etirer: [1.3, 1.3], couleur: '$teinteC', opacite: 0, suit: 30, dans: 'blanc', liens: [{ si: 'sourire', alors: 'opacite', fois: 5, autour: .6 }, { si: 'onde', alors: 'echelle', fois: .08 }] },
      { afficher: "= $content == 'etoile'", nom: 'pupilleC', forme: 'etoile', branches: 5, r1: 68, r2: 31, couleur: '$teinteC', opacite: 0, suit: 30, dans: 'blanc', liens: [{ si: 'sourire', alors: 'opacite', fois: 5, autour: .6 }, { si: 'onde', alors: 'echelle', fois: .08 }] },
      { afficher: "= $fache != 'rien'", nom: 'cacheF', forme: 'rond', r: 64, couleur: '$blanc', opacite: 0, suit: 34, dans: 'blanc', liens: [{ si: 'incl', alors: 'opacite', fois: 6, autour: .3 }] },
      { afficher: "= $fache == 'croix'", nom: 'pupilleF', forme: 'poly', points: CROIX, etirer: [1.25, 1.25], rotation: 45, couleur: '$teinteF', opacite: 0, y: 10, suit: 30, dans: 'blanc', liens: [{ si: 'incl', alors: 'opacite', fois: 6, autour: .3 }, { si: 'onde', alors: 'rotation', fois: 5 }] },
      { afficher: "= $fache == 'flamme'", nom: 'pupilleF', forme: 'poly', points: [[0, -50], [14, -26], [20, -8], [28, -20], [34, 6], [32, 26], [20, 42], [0, 50], [-20, 42], [-32, 26], [-34, 4], [-24, -14], [-16, -4], [-8, -24]], etirer: [1.35, 1.35], couleur: '$teinteF', degrade: { couleur: '= clair($teinteF, .55)', sens: 'vertical' }, opacite: 0, y: 8, suit: 26, dans: 'blanc', liens: [{ si: 'incl', alors: 'opacite', fois: 6, autour: .3 }, { si: 'onde', alors: 'sy', fois: .1 }] },
      { afficher: "= $surpris != 'rien'", nom: 'cacheS', forme: 'rond', r: 66, couleur: '$blanc', opacite: 0, suit: 34, dans: 'blanc', liens: [{ si: 'ouvert', alors: 'opacite', fois: 8, autour: .5 }] },
      { afficher: "= $surpris == 'spirale'", nom: 'pupilleS', forme: 'pixels', case: 1.6, grille: SPIRALES.large, couleurs: TEINTE_S('$teinteS', '$blanc'), opacite: 0, suit: 16, dans: 'blanc', liens: [{ si: 'ouvert', alors: 'opacite', fois: 8, autour: .5 }, { si: 'temps', alors: 'rotation', fois: 160 }] },
      { afficher: "= $surpris == 'etincelle'", nom: 'pupilleS', forme: 'etoile', branches: 4, r1: 74, r2: 20, couleur: '$teinteS', opacite: 0, suit: 30, dans: 'blanc', liens: [{ si: 'ouvert', alors: 'opacite', fois: 8, autour: .5 }, { si: 'onde', alors: 'echelle', fois: .12 }] }
    ]
  },
  // ---- des creatures et des matieres ----
  {
    nom: 'Manga', genre: 'Humains', fond: '#ffd9c2',
    params: [
      { id: 'proportion', nom: 'Proportion (haut ÷ large)', groupe: 'Forme', type: 'nombre', min: .9, max: 1.5, pas: .01, defaut: 1.25 },
      { id: 'cils', nom: 'Cils au coin', groupe: 'Forme', type: 'nombre', min: 0, max: 3, pas: 1, defaut: 2 },
      { id: 'iris', nom: 'Iris, en haut', groupe: 'Iris', type: 'couleur', defaut: '#1d5c4a' },
      { id: 'iris2', nom: 'Iris, en bas', groupe: 'Iris', type: 'couleur', defaut: '= clair($iris, .6)' },
      { id: 'reflets', nom: 'Reflets', groupe: 'Iris', type: 'oui', defaut: true },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'contour', nom: 'Cils', groupe: 'Couleurs', type: 'couleur', defaut: '#2b1420' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '$peau' }
    ],
    visage: { ecart: 50, y: 104, taille: .42 }, eyes: { taille: .8 },
    boite: { rx: 84, ry: '= 84 * $proportion' }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 12, courbe: .8 },
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 84, ry: '= 84 * $proportion', couleur: '$blanc', contour: { couleur: '= melange($contour, $peau, .35)', epaisseur: 3 } },
      { nom: 'iris', forme: 'rond', rx: 55, ry: '= 66 * $proportion', y: 6, couleur: '$iris', degrade: { couleur: '$iris2', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .6)', epaisseur: 5 }, suit: 20, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', rx: 24, ry: '= 32 * $proportion', couleur: '= sombre($iris, .75)', suit: 20, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { afficher: '$reflets', nom: 'reflet', forme: 'rond', rx: 19, ry: 25, x: -22, y: '= -34 * $proportion', miroir: false, couleur: '#ffffff', suit: 16, dans: 'blanc' },
      { afficher: '$reflets', nom: 'reflet2', forme: 'rond', r: 10, x: 22, y: '= 34 * $proportion', miroir: false, couleur: '#ffffff', opacite: .9, suit: 16, dans: 'blanc' },
      { nom: 'cil', forme: 'poly', paupiere: false, couleur: '$contour', etirer: [1, '$proportion'],
        points: [[-94, -14], [-88, -46], [-70, -72], [-42, -90], [0, -98], [40, -91], [68, -72], [82, -48], [66, -58], [38, -73], [0, -79], [-38, -72], [-62, -56], [-76, -34], [-80, -8]],
        liens: [{ si: 'ferme', alors: 'dy', fois: '= 72 * $proportion' }, { si: 'ferme', alors: 'sy', fois: -.6 }] },
      { repeter: '$cils', comme: 'n', faire: { nom: 'coin', forme: 'poly', paupiere: false, couleur: '$contour', points: [[-78, -30], [-116, -44], [-88, -8]], y: '= ($n * 24 - 18) * $proportion', liens: [{ si: 'ferme', alors: 'dy', fois: '= 60 * $proportion' }] } }
    ]
  },
  {
    nom: 'Dragon', genre: 'Animaux', fond: '#1f3a2c',
    params: [
      { id: 'finesse', nom: 'Largeur de la pupille', groupe: 'Pupille', type: 'nombre', min: 4, max: 26, pas: 1, defaut: 10 },
      { id: 'dilate', nom: 'Dilatation (surpris)', groupe: 'Pupille', type: 'nombre', min: 0, max: 6, pas: .1, defaut: 2.5 },
      { id: 'braise', nom: 'Braise', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'ecailles', nom: 'Écailles', groupe: 'Forme', type: 'nombre', min: 0, max: 5, pas: 1, defaut: 4 },
      { id: 'iris', nom: 'Iris, au centre', groupe: 'Couleurs', type: 'couleur', defaut: '#ffe04a' },
      { id: 'iris2', nom: 'Iris, au bord', groupe: 'Couleurs', type: 'couleur', defaut: '#d8340c' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#0c140f' },
      { id: 'ecaille', nom: 'Écailles', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .25)' }
    ],
    visage: { ecart: 52, y: 106, taille: .42 }, eyes: { taille: .85 },
    boite: { rx: 100, ry: 64 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .1)', bord: '$contour', epaisseur: 6, courbe: .3, incl: 1.2 },
    calques: [
      { repeter: '$ecailles', comme: 'n', faire: { nom: 'ecaille', forme: 'poly', points: [[-20, 14], [-16, -8], [-6, -26], [10, -6], [18, 14], [0, 20]], x: '= -74 + $n * 34', y: '= -66 - $n * (4 - $n) * 4 + $n * 5', rotation: '= -28 + $n * 15', couleur: '$ecaille', contour: { couleur: '= sombre($peau, .45)', epaisseur: 4 }, paupiere: false } },
      { nom: 'oeil', forme: 'poly', points: AMANDE, couleur: '$iris', degrade: { couleur: '$iris2', sens: 'radial' }, contour: { couleur: '$contour', epaisseur: 7 } },
      { afficher: '$braise', nom: 'braise', forme: 'etoile', branches: 12, r1: 46, r2: 26, couleur: '= clair($iris, .35)', opacite: .5, suit: 26, dans: 'oeil', liens: [{ si: 'onde', alors: 'echelle', fois: .1 }, { si: 'temps', alors: 'rotation', fois: 10 }] },
      { nom: 'pupille', forme: 'rond', rx: '$finesse', ry: 50, couleur: '$contour', suit: 26, dans: 'oeil', liens: [{ si: 'ouvert', alors: 'sx', fois: '$dilate' }, { si: 'pupille', alors: 'sx', fois: 2, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', rx: 8, ry: 11, x: -24, y: -24, miroir: false, couleur: '#ffffff', opacite: .85, suit: 26, dans: 'oeil' }
    ]
  },
  {
    nom: 'Grenouille', genre: 'Animaux', fond: '#6cc04a',
    params: [
      { id: 'pupille', nom: 'Hauteur de la pupille', groupe: 'Pupille', type: 'nombre', min: 14, max: 50, pas: 1, defaut: 28 },
      { id: 'bosse', nom: 'Œil globuleux', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#ffc53d' },
      { id: 'iris2', nom: 'Iris, au bord', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .35)' },
      { id: 'noir', nom: 'Pupille', groupe: 'Couleurs', type: 'couleur', defaut: '#15180c' },
      { id: 'paupiere', nom: 'Bosse et paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .18)' }
    ],
    visage: { ecart: 54, y: 92, taille: .4 }, eyes: { taille: .85 },
    boite: { rx: 84, ry: 84 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '= sombre($peau, .5)', epaisseur: 6, courbe: .3 },
    calques: [
      { afficher: '$bosse', nom: 'bosse', forme: 'rond', r: 108, couleur: '$paupiere', degrade: { couleur: '= sombre($peau, .1)', sens: 'vertical' }, contour: { couleur: '= sombre($peau, .4)', epaisseur: 5 }, paupiere: false },
      { nom: 'iris', forme: 'rond', r: 84, couleur: '$iris', degrade: { couleur: '$iris2', sens: 'radial' }, contour: { couleur: '$noir', epaisseur: 6 } },
      { nom: 'pupille', forme: 'rond', rx: 54, ry: '= $pupille', couleur: '$noir', contour: { couleur: '= melange($noir, $iris, .3)', epaisseur: 4 }, suit: 22, dans: 'iris', liens: [{ si: 'ouvert', alors: 'sy', fois: 1 }, { si: 'pupille', alors: 'sy', fois: 1.5, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 13, x: -30, y: -34, miroir: false, couleur: '#ffffff', opacite: .95, suit: 14, dans: 'iris' }
    ]
  },
  {
    nom: 'Hibou', genre: 'Animaux', fond: '#7a5638',
    params: [
      { id: 'plumes', nom: 'Plumes', groupe: 'Forme', type: 'nombre', min: 10, max: 24, pas: 1, defaut: 18 },
      { id: 'taille', nom: 'Taille de la pupille', groupe: 'Forme', type: 'nombre', min: 20, max: 55, pas: 1, defaut: 38 },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#ff9a1f' },
      { id: 'iris2', nom: 'Anneau de l\'iris', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($iris, .5)' },
      { id: 'noir', nom: 'Pupille et contour', groupe: 'Couleurs', type: 'couleur', defaut: '#1c120a' },
      { id: 'plume', nom: 'Plumes, dehors', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .55)' },
      { id: 'plume2', nom: 'Plumes, dedans', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .35)' }
    ],
    visage: { ecart: 54, y: 104, taille: .38 }, eyes: { taille: .8 },
    boite: { rx: 82, ry: 82 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .3)', bord: '$noir', epaisseur: 6, courbe: .4 },
    calques: [
      { nom: 'plumes', forme: 'etoile', branches: '$plumes', r1: 124, r2: 100, couleur: '$plume2', degrade: { couleur: '$plume', sens: 'radial' }, paupiere: false, liens: [{ si: 'ouvert', alors: 'echelle', fois: .12 }] },
      { nom: 'iris', forme: 'rond', r: 82, couleur: '$iris', contour: { couleur: '$noir', epaisseur: 7 } },
      { nom: 'anneau', forme: 'anneau', r: '= $taille + 12', e: 8, couleur: '$iris2', suit: 12, dans: 'iris' },
      { nom: 'pupille', forme: 'rond', r: '$taille', couleur: '$noir', suit: 14, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: '= $taille * .3', x: '= -.4 * $taille', y: '= -.45 * $taille', miroir: false, couleur: '#ffffff', suit: 14, dans: 'iris' }
    ]
  },
  {
    nom: 'Insecte', genre: 'Animaux', fond: '#2f7d5b',
    params: [
      { id: 'proportion', nom: 'Proportion (haut ÷ large)', groupe: 'Forme', type: 'nombre', min: .8, max: 1.3, pas: .01, defaut: 1.12 },
      { id: 'penche', nom: 'Penché', groupe: 'Forme', type: 'nombre', min: -40, max: 40, pas: 1, defaut: 18 },
      { id: 'iris', nom: 'Couleur, au centre', groupe: 'Couleurs', type: 'couleur', defaut: '#ff5a4a' },
      { id: 'iris2', nom: 'Couleur, au bord', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .65)' },
      { id: 'joint', nom: 'Entre les facettes', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .55)' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#1a0c10' }
    ],
    visage: { ecart: 54, y: 100, taille: .4 }, eyes: { taille: .82 },
    boite: { rx: 94, ry: '= 94 * $proportion' }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .1)', bord: '$contour', epaisseur: 6 },
    calques: [
      { nom: 'oeil', forme: 'rond', rx: 88, ry: '= 94 * $proportion', rotation: '$penche', couleur: '$iris', degrade: { couleur: '$iris2', sens: 'radial' }, contour: { couleur: '$contour', epaisseur: 7 } },
      { nom: 'lueur', forme: 'rond', r: 34, couleur: '= clair($iris, .35)', opacite: .6, suit: 38, dans: 'oeil', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.5, autour: .55 }] },
      { nom: 'facettes', forme: 'pixels', case: '= 2.05 * max(1, $proportion)', grille: FACETTES, couleurs: { n: '$joint' }, suit: 5, dans: 'oeil', opacite: .75 },
      { nom: 'reflet', forme: 'rond', rx: 25, ry: 13, x: -34, y: -52, rotation: -30, miroir: false, couleur: '#ffffff', opacite: .75, dans: 'oeil' }
    ]
  },
  {
    nom: 'Viseur', genre: 'Robots', fond: '#0a0d12',
    params: [
      { id: 'segments', nom: 'Segments', groupe: 'Forme', type: 'nombre', min: 2, max: 4, pas: 1, defaut: 3 },
      { id: 'mire', nom: 'Mire', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'vitesse', nom: 'Rotation', groupe: 'Mouvement', type: 'nombre', min: -180, max: 180, pas: 5, defaut: 45 },
      { id: 'halo', nom: 'Halo', groupe: 'Lumière', type: 'nombre', min: 0, max: 24, pas: 1, defaut: 10 },
      { id: 'iris', nom: 'Lumière', groupe: 'Lumière', type: 'couleur', defaut: '#ff2a2a' },
      { id: 'verre', nom: 'Verre', groupe: 'Couleurs', type: 'couleur', defaut: '#16090c' },
      { id: 'metal', nom: 'Métal', groupe: 'Couleurs', type: 'couleur', defaut: '#7c8794' }
    ],
    visage: { ecart: 54, y: 106, taille: .4 }, eyes: { taille: .9 },
    boite: { rx: 90, ry: 90 }, clin: 'paupiere',
    paupieres: { couleur: '= sombre($metal, .35)', bord: '= sombre($metal, .7)', epaisseur: 6, courbe: 0 },
    calques: [
      { nom: 'bague', forme: 'rond', r: 106, couleur: '= clair($metal, .3)', degrade: { couleur: '= sombre($metal, .5)', sens: 'vertical' }, contour: { couleur: '= sombre($metal, .7)', epaisseur: 4 }, paupiere: false },
      { nom: 'verre', forme: 'rond', r: 90, couleur: '= melange($verre, $iris, .3)', degrade: { couleur: '$verre', sens: 'radial' }, contour: { couleur: '= sombre($metal, .75)', epaisseur: 4 } },
      { repeter: '$segments', comme: 'n', faire: { nom: 'segment', forme: 'poly', couleur: '$iris', lueur: true, dans: 'verre', rotation: '= $n * 360 / $segments',
        points: [...[-28, -14, 0, 14, 28].map(d => [d, 76]), ...[28, 14, 0, -14, -28].map(d => [d, 64])].map(([d, r]) => [Math.round(r * Math.sin(d * Math.PI / 180)), Math.round(-r * Math.cos(d * Math.PI / 180))]),
        liens: [{ si: 'temps', alors: 'rotation', fois: '$vitesse' }] } },
      { nom: 'iris', forme: 'anneau', r: 34, e: 7, couleur: '$iris', suit: 22, dans: 'verre', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.6, autour: .55 }] },
      { afficher: '$mire', nom: 'mireH', forme: 'rect', w: 96, h: 4, couleur: '$iris', opacite: .7, suit: 22, dans: 'verre' },
      { afficher: '$mire', nom: 'mireV', forme: 'rect', w: 4, h: 96, couleur: '$iris', opacite: .7, suit: 22, dans: 'verre' },
      { nom: 'pupille', forme: 'rond', r: 12, couleur: '= clair($iris, .6)', halo: '$halo', lueur: true, suit: 22, dans: 'verre' },
      { nom: 'reflet', forme: 'rond', rx: 26, ry: 10, x: -34, y: -58, rotation: -30, miroir: false, couleur: '#ffffff', opacite: .25, dans: 'verre' }
    ]
  },
  {
    nom: 'Galaxie', genre: 'Fantastiques', fond: '#120a2a',
    params: [
      { id: 'vitesse', nom: 'Rotation', groupe: 'Mouvement', type: 'nombre', min: -90, max: 90, pas: 2, defaut: 24 },
      { id: 'etoiles', nom: 'Étoiles', groupe: 'Forme', type: 'nombre', min: 0, max: 8, pas: 1, defaut: 6 },
      { id: 'iris', nom: 'Bras de la galaxie', groupe: 'Couleurs', type: 'couleur', defaut: '#b06bff' },
      { id: 'coeur', nom: 'Centre', groupe: 'Couleurs', type: 'couleur', defaut: '#ffe9b8' },
      { id: 'ciel', nom: 'Ciel', groupe: 'Couleurs', type: 'couleur', defaut: '#1c1050' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($iris, .4)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .98 },
    boite: { rx: 100, ry: 100 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .1)', bord: '$contour', epaisseur: 5 },
    calques: [
      { nom: 'ciel', forme: 'rond', r: 100, couleur: '= melange($ciel, $iris, .55)', degrade: { couleur: '= sombre($ciel, .4)', sens: 'radial' }, contour: { couleur: '$contour', epaisseur: 4 } },
      { nom: 'iris', forme: 'pixels', case: 1.75, grille: SPIRALES.galaxie, couleurs: TEINTE_S('$iris', '$ciel'), opacite: .55, suit: 14, dans: 'ciel', liens: [{ si: 'temps', alors: 'rotation', fois: '$vitesse' }] },
      { nom: 'pupille', forme: 'rond', r: 20, couleur: '= clair($coeur, .5)', degrade: { couleur: '$coeur', sens: 'radial' }, halo: 45, lueur: true, suit: 18, dans: 'ciel', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.6, autour: .55 }] },
      { repeter: '$etoiles', comme: 'n', faire: { nom: 'etoile', forme: 'rond', r: '= 3 + cos($n * 140) * 1.5', x: '= cos($n * 137) * (50 + $n * 4)', y: '= sin($n * 137) * (50 + $n * 4)', couleur: '#ffffff', opacite: .75, dans: 'ciel', suit: 6, liens: [{ si: 'onde', alors: 'opacite', fois: '= cos($n * 180) * .25' }, { si: 'onde', alors: 'echelle', fois: '= cos($n * 180) * .3' }] } }
    ]
  },
  {
    nom: 'Lanterne', genre: 'Fantastiques', fond: '#e8751a',
    params: [
      { id: 'forme', nom: 'Forme', groupe: 'Forme', type: 'choix', options: ['triangle', 'mechant', 'rond'], defaut: 'triangle' },
      { id: 'vacille', nom: 'La flamme vacille', groupe: 'Lumière', type: 'nombre', min: 0, max: .3, pas: .01, defaut: .12 },
      { id: 'iris', nom: 'Lumière', groupe: 'Lumière', type: 'couleur', defaut: '#ffd84a' },
      { id: 'braise', nom: 'Lumière, au bord', groupe: 'Lumière', type: 'couleur', defaut: '#f0660e' },
      { id: 'creux', nom: 'Bord creusé', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .6)' }
    ],
    visage: { ecart: 52, y: 100, taille: .42 }, eyes: { taille: .9 },
    boite: { rx: 95, ry: 85 }, clin: 'paupiere',
    paupieres: { couleur: '= sombre($peau, .1)', bord: '$creux', epaisseur: 6, courbe: 0 },
    calques: [
      { afficher: "= $forme == 'triangle'", nom: 'bord', forme: 'poly', points: [[-6, -84], [6, -84], [94, 68], [88, 80], [-88, 80], [-94, 68]], couleur: '$creux' },
      { afficher: "= $forme == 'triangle'", nom: 'trou', forme: 'poly', points: [[-6, -84], [6, -84], [94, 68], [88, 80], [-88, 80], [-94, 68]], etirer: [.78, .78], x: 0, y: 6, couleur: '$braise', dans: 'bord' },
      { afficher: "= $forme == 'mechant'", nom: 'bord', forme: 'poly', points: [[-94, -70], [-84, -78], [88, 8], [92, 20], [56, 58], [0, 74], [-52, 58], [-84, 10]], couleur: '$creux' },
      { afficher: "= $forme == 'mechant'", nom: 'trou', forme: 'poly', points: [[-94, -70], [-84, -78], [88, 8], [92, 20], [56, 58], [0, 74], [-52, 58], [-84, 10]], etirer: [.78, .78], x: -3, y: -1, couleur: '$braise', dans: 'bord' },
      { afficher: "= $forme == 'rond'", nom: 'bord', forme: 'rond', rx: 92, ry: 82, couleur: '$creux' },
      { afficher: "= $forme == 'rond'", nom: 'trou', forme: 'rond', rx: 78, ry: 68, couleur: '$braise', dans: 'bord' },
      { nom: 'iris', forme: 'rond', rx: 44, ry: 52, y: 26, couleur: '$iris', degrade: { couleur: '= melange($iris, $braise, .7)', sens: 'radial' }, halo: 28, lueur: true, suit: 18, dans: 'trou', liens: [{ si: 'onde', alors: 'sy', fois: '$vacille' }, { si: 'onde', alors: 'sx', fois: '= -.5 * $vacille' }] },
      { nom: 'pupille', forme: 'poly', points: [[0, -38], [9, -16], [15, 2], [12, 16], [0, 24], [-12, 16], [-15, 2], [-7, -14]], y: 34, couleur: '= clair($iris, .7)', suit: 24, dans: 'trou', liens: [{ si: 'onde', alors: 'sy', fois: '= 1.6 * $vacille' }, { si: 'onde', alors: 'rotation', fois: '= 40 * $vacille' }, { si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] }
    ]
  },
  {
    nom: 'Bouton', genre: 'Fantastiques', fond: '#c98d5a',
    params: [
      { id: 'trous', nom: 'Trous', groupe: 'Forme', type: 'choix', options: ['quatre', 'deux'], defaut: 'quatre' },
      { id: 'couture', nom: 'Couture', groupe: 'Forme', type: 'choix', options: ['croix', 'paralleles', 'rien'], defaut: 'croix' },
      { id: 'tourne', nom: 'Tourne avec l\'humeur', groupe: 'Forme', type: 'nombre', min: 0, max: 60, pas: 1, defaut: 25 },
      { id: 'iris', nom: 'Bouton', groupe: 'Couleurs', type: 'couleur', defaut: '#2b2f45' },
      { id: 'fil', nom: 'Fil', groupe: 'Couleurs', type: 'couleur', defaut: '#f2e6c8' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .1)' }
    ],
    visage: { ecart: 52, y: 104, taille: .4 }, eyes: { taille: .95 },
    boite: { rx: 96, ry: 96 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '= sombre($peau, .5)', epaisseur: 5 },
    calques: [
      { nom: 'bouton', forme: 'rond', r: 96, couleur: '= clair($iris, .3)', degrade: { couleur: '$iris', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .5)', epaisseur: 5 } },
      { nom: 'rebord', forme: 'anneau', r: 70, e: 7, couleur: '= sombre($iris, .45)', dans: 'bouton' },
      // les trous et le fil : des formes decalees, qui tournent ensemble autour du centre
      { repeter: "= $trous == 'quatre' ? 4 : 2", comme: 'n', faire: { nom: 'trou', forme: 'poly', points: Array.from({ length: 8 }, (_, k) => [Math.round(13 * Math.cos(k * Math.PI / 4)), Math.round(13 * Math.sin(k * Math.PI / 4)) - 36]), rotation: "= $trous == 'quatre' ? 45 + $n * 90 : 90 + $n * 180", couleur: '= sombre($iris, .75)', suit: 14, dans: 'bouton', liens: [{ si: 'incl', alors: 'rotation', fois: '$tourne' }] } },
      { afficher: "= $couture != 'rien' && ($trous == 'deux' || $couture == 'croix')", nom: 'fil', forme: 'rect', w: 76, h: 11, arrondi: 5, rotation: "= $trous == 'deux' ? 0 : 45", couleur: '$fil', contour: { couleur: '= sombre($fil, .35)', epaisseur: 2 }, suit: 14, dans: 'bouton', liens: [{ si: 'incl', alors: 'rotation', fois: '$tourne' }] },
      { afficher: "= $couture == 'croix' && $trous == 'quatre'", nom: 'fil2', forme: 'rect', w: 76, h: 11, arrondi: 5, rotation: -45, couleur: '$fil', contour: { couleur: '= sombre($fil, .35)', epaisseur: 2 }, suit: 14, dans: 'bouton', liens: [{ si: 'incl', alors: 'rotation', fois: '$tourne' }] },
      { afficher: "= $couture == 'paralleles' && $trous == 'quatre'", nom: 'fil', forme: 'poly', points: [[-31, -31], [31, -31], [31, -20], [-31, -20]], couleur: '$fil', suit: 14, dans: 'bouton', liens: [{ si: 'incl', alors: 'rotation', fois: '$tourne' }] },
      { afficher: "= $couture == 'paralleles' && $trous == 'quatre'", nom: 'fil2', forme: 'poly', points: [[-31, 20], [31, 20], [31, 31], [-31, 31]], couleur: '$fil', suit: 14, dans: 'bouton', liens: [{ si: 'incl', alors: 'rotation', fois: '$tourne' }] },
      { nom: 'reflet', forme: 'rond', rx: 24, ry: 9, x: -44, y: -64, rotation: -36, miroir: false, couleur: '#ffffff', opacite: .5, dans: 'bouton' }
    ]
  },
  // ---- 0.10 : encore des humeurs, des gens, des betes et des machines ----
  {
    nom: 'Riche', genre: 'Humeurs', fond: '#2f8f5b',
    params: [
      { id: 'forme', nom: 'Pupille', groupe: 'Forme', type: 'choix', options: ['dollar', 'diamant', 'piece'], defaut: 'dollar' },
      { id: 'battement', nom: 'Brille', groupe: 'Forme', type: 'nombre', min: 0, max: .2, pas: .01, defaut: .08 },
      { id: 'eclats', nom: 'Éclats', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Couleur de la pupille', groupe: 'Couleurs', type: 'couleur', defaut: "= $forme == 'diamant' ? '#5fd3ff' : $forme == 'piece' ? '#f5b81f' : '#1f9a4c'" },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fbfff4' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#0f3322' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .15)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 100, ry: 100 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6, bas: .7 },
    calques: [
      { nom: 'blanc', forme: 'rond', r: 100, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { afficher: "= $forme == 'dollar'", nom: 'barre', forme: 'rect', w: 13, h: 132, arrondi: 4, couleur: '= sombre($iris, .25)', miroir: false, suit: 22, dans: 'blanc', liens: [{ si: 'onde', alors: 'echelle', fois: '$battement' }] },
      { afficher: "= $forme == 'dollar'", nom: 'pupille', forme: 'pixels', case: 10, miroir: false, suit: 22, dans: 'blanc', couleurs: { s: '$iris' }, liens: [{ si: 'cote', alors: 'opacite', fois: -1 }, { si: 'onde', alors: 'echelle', fois: '$battement' }], grille: DOLLAR },
      // l'oeil droit est retourne : il a son propre $, ecrit a l'envers
      { afficher: "= $forme == 'dollar'", nom: 'pupilleD', forme: 'pixels', case: 10, miroir: false, opacite: 0, suit: 22, dans: 'blanc', couleurs: { s: '$iris' }, liens: [{ si: 'cote', alors: 'opacite', fois: 1 }, { si: 'onde', alors: 'echelle', fois: '$battement' }], grille: DOLLAR.map(l => [...l].reverse().join('')) },
      { afficher: "= $forme == 'diamant'", nom: 'pupille', forme: 'poly', points: [[-34, -40], [34, -40], [62, -10], [0, 60], [-62, -10]], couleur: '= clair($iris, .55)', degrade: { couleur: '$iris', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .55)', epaisseur: 5 }, suit: 24, dans: 'blanc', liens: [{ si: 'onde', alors: 'echelle', fois: '$battement' }] },
      { afficher: "= $forme == 'diamant'", nom: 'facette', forme: 'poly', points: [[-20, -10], [20, -10], [0, 46]], couleur: '#ffffff', opacite: .45, suit: 24, dans: 'pupille', liens: [{ si: 'onde', alors: 'echelle', fois: '$battement' }] },
      { afficher: "= $forme == 'diamant'", nom: 'arete', forme: 'rect', w: 116, h: 4, y: -10, couleur: '= sombre($iris, .4)', opacite: .7, suit: 24, dans: 'pupille' },
      { afficher: "= $forme == 'piece'", nom: 'pupille', forme: 'rond', r: 58, couleur: '= clair($iris, .35)', degrade: { couleur: '$iris', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .45)', epaisseur: 6 }, suit: 26, dans: 'blanc', liens: [{ si: 'onde', alors: 'sx', fois: '= -3 * $battement' }] },
      { afficher: "= $forme == 'piece'", nom: 'chiffre', forme: 'rect', w: 14, h: 58, arrondi: 4, couleur: '= sombre($iris, .45)', suit: 26, dans: 'pupille', liens: [{ si: 'onde', alors: 'sx', fois: '= -3 * $battement' }] },
      { afficher: '$eclats', nom: 'eclat', forme: 'etoile', branches: 4, r1: 24, r2: 6, x: -50, y: -46, miroir: false, couleur: '#ffffff', contour: { couleur: '= clair($iris, .3)', epaisseur: 2 }, suit: 12, dans: 'blanc', liens: [{ si: 'onde', alors: 'echelle', fois: .35 }, { si: 'temps', alors: 'rotation', fois: 40 }] },
      { afficher: '$eclats', nom: 'eclat2', forme: 'etoile', branches: 4, r1: 17, r2: 4, x: 54, y: 46, miroir: false, couleur: '#ffffff', contour: { couleur: '= clair($iris, .3)', epaisseur: 2 }, suit: 12, dans: 'blanc', liens: [{ si: 'onde', alors: 'echelle', fois: -.35 }, { si: 'temps', alors: 'rotation', fois: -40 }] }
    ]
  },
  {
    nom: 'Endormi', genre: 'Humeurs', fond: '#4a5aa8',
    params: [
      { id: 'epaisseur', nom: 'Épaisseur', groupe: 'Forme', type: 'nombre', min: 10, max: 36, pas: 1, defaut: 20 },
      { id: 'cils', nom: 'Cils', groupe: 'Forme', type: 'nombre', min: 0, max: 5, pas: 1, defaut: 3 },
      { id: 'zzz', nom: 'Zzz', groupe: 'Forme', type: 'nombre', min: 0, max: 3, pas: 1, defaut: 2 },
      { id: 'respire', nom: 'Respire', groupe: 'Forme', type: 'nombre', min: 0, max: 14, pas: 1, defaut: 5 },
      { id: 'iris', nom: 'Paupière', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .65)' },
      { id: 'lettre', nom: 'Couleur des Zzz', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .7)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .9 },
    boite: { rx: 95, ry: 80 }, clin: 'paupiere',
    paupieres: { couleur: null, bord: null, haut: 0, bas: 0, incl: 0 },
    calques: [
      { repeter: '$cils', comme: 'n', faire: { nom: 'cil', forme: 'rect', w: '= $epaisseur * .55', h: 34, arrondi: 5, couleur: '$iris', paupiere: false, x: '= cos(90 + ($n - ($cils - 1) / 2) * 30) * 84', y: '= -26 + sin(90 + ($n - ($cils - 1) / 2) * 30) * 84', rotation: '= ($n - ($cils - 1) / 2) * 30', liens: [{ si: 'onde', alors: 'dy', fois: '$respire' }] } },
      { nom: 'cache', forme: 'rect', w: 200, h: 100, y: 34, opacite: 0, paupiere: false, liens: [{ si: 'onde', alors: 'dy', fois: '$respire' }] },
      { nom: 'arc', forme: 'anneau', r: 70, e: '$epaisseur', y: -16, couleur: '$iris', dans: 'cache', paupiere: false, liens: [{ si: 'onde', alors: 'dy', fois: '$respire' }] },
      { repeter: 2, comme: 'n', faire: { nom: 'bout', forme: 'rond', r: '= $epaisseur / 2', x: '= $n * 140 - 70', y: -16, couleur: '$iris', paupiere: false, liens: [{ si: 'onde', alors: 'dy', fois: '$respire' }] } },
      // les Zzz : seulement au-dessus de l'oeil droit, donc dessines a l'envers
      { repeter: '$zzz', comme: 'n', faire: { nom: 'z', forme: 'poly', points: [[16, -18], [-16, -18], [-16, -10], [5, 10], [-16, 10], [-16, 18], [16, 18], [16, 10], [-5, -10], [16, -10]], etirer: ['= 1.15 - $n * .25', '= 1.15 - $n * .25'], x: '= 10 + $n * 34', y: '= -58 - $n * 34', miroir: false, couleur: '$lettre', opacite: 0, paupiere: false,
        liens: [{ si: 'cote', alors: 'opacite', fois: 1 }, { si: 'onde', alors: 'dy', fois: '= -5 - $n * 3' }, { si: 'onde', alors: 'rotation', fois: '= 6 + $n * 4' }] } }
    ]
  },
  {
    nom: 'Hypnotisé', genre: 'Humeurs', fond: '#5a2a8f',
    params: [
      { id: 'anneaux', nom: 'Anneaux', groupe: 'Forme', type: 'nombre', min: 2, max: 5, pas: 1, defaut: 4 },
      { id: 'pulse', nom: 'Pulsation', groupe: 'Forme', type: 'nombre', min: 0, max: .3, pas: .01, defaut: .14 },
      { id: 'iris', nom: 'Anneaux clairs', groupe: 'Couleurs', type: 'couleur', defaut: '#ffe14d' },
      { id: 'fonce', nom: 'Anneaux foncés', groupe: 'Couleurs', type: 'couleur', defaut: '#c22aa6' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#28103f' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: 100, ry: 100 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .12)', bord: '$contour', epaisseur: 6, haut: .8 },
    calques: [
      { nom: 'fond', forme: 'rond', r: 100, couleur: '$fonce', contour: { couleur: '$contour', epaisseur: 6 } },
      // un anneau sur deux gonfle quand l'autre se resserre
      { repeter: '$anneaux', comme: 'n', faire: { nom: 'iris', forme: 'anneau', r: '= 84 * ($n + 1) / ($anneaux + .4)', e: '= 38 / $anneaux', couleur: '= melange(clair($iris, .4), $iris, $n / $anneaux)', dans: 'fond', suit: '= 22 - $n * 5', liens: [{ si: 'onde', alors: 'echelle', fois: '= cos($n * 180) * $pulse' }] } },
      { nom: 'pupille', forme: 'rond', r: '= 30 / $anneaux + 4', couleur: '$contour', dans: 'fond', suit: 24, liens: [{ si: 'onde', alors: 'echelle', fois: '= -2 * $pulse' }, { si: 'pupille', alors: 'echelle', fois: 1.5, autour: .55 }] }
    ]
  },
  {
    nom: 'Sceptique', genre: 'Humeurs', fond: '#d9a066',
    params: [
      { id: 'sourcil', nom: 'Sourcil levé', groupe: 'Forme', type: 'nombre', min: 0, max: 50, pas: 1, defaut: 34 },
      { id: 'plisse', nom: 'Œil plissé', groupe: 'Forme', type: 'nombre', min: 0, max: 60, pas: 1, defaut: 38 },
      { id: 'epaisseur', nom: 'Épaisseur du sourcil', groupe: 'Forme', type: 'nombre', min: 10, max: 34, pas: 1, defaut: 20 },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#4b7f5f' },
      { id: 'poil', nom: 'Sourcils', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .65)' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#2a1a12' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .08)' }
    ],
    visage: { ecart: 52, y: 110, taille: .4 }, eyes: { taille: .75 },
    boite: { rx: 100, ry: 88 }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$contour', epaisseur: 6, courbe: .2 },
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 100, ry: 88, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { nom: 'iris', forme: 'rond', r: 44, couleur: '= clair($iris, .3)', degrade: { couleur: '$iris', sens: 'radial' }, contour: { couleur: '= sombre($iris, .5)', epaisseur: 5 }, suit: 34, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: 20, couleur: '$contour', suit: 34, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 9, x: -14, y: -16, miroir: false, couleur: '#ffffff', suit: 34, dans: 'blanc' },
      // a gauche, la paupiere tombe et le sourcil descend ; a droite, le sourcil monte
      { nom: 'lourde', forme: 'rect', w: 240, h: 200, y: '= -208 + $plisse', couleur: '$paupiere', contour: { couleur: '$contour', epaisseur: 6 }, dans: 'blanc', liens: [{ si: 'cote', alors: 'dy', fois: '= -$plisse' }] },
      { nom: 'tour', forme: 'anneau', r: 97, e: 6, etirer: [1, .88], couleur: '$contour' },
      { nom: 'sourcil', forme: 'rect', w: 170, h: '$epaisseur', arrondi: '= $epaisseur / 2', y: '= -92 - $sourcil / 2', couleur: '$poil', paupiere: false,
        liens: [{ si: 'cote', alors: 'dy', fois: '= -$sourcil / 2 - 6' }, { si: 'cote', alors: 'rotation', fois: -9 }, { si: 'incl', alors: 'rotation', fois: 16 }, { si: 'ouvert', alors: 'dy', fois: -20 }] }
    ]
  },
  {
    nom: 'Complice', genre: 'Humeurs', fond: '#ff9f5a',
    params: [
      { id: 'cote', nom: 'Œil fermé', groupe: 'Forme', type: 'choix', options: ['droit', 'gauche'], defaut: 'droit' },
      { id: 'epaisseur', nom: 'Épaisseur du clin d\'œil', groupe: 'Forme', type: 'nombre', min: 14, max: 40, pas: 1, defaut: 26 },
      { id: 'eclat', nom: 'Étincelle', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#2f7fd1' },
      { id: 'brille', nom: 'Étincelle', groupe: 'Couleurs', type: 'couleur', defaut: '#fff2a8' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#33180c' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .85 },
    boite: { rx: 95, ry: 95 }, clin: 'ecrase',
    paupieres: { couleur: null, bord: null, haut: 0, bas: 0, incl: 0 },
    // un oeil unique (cote 0) reste ouvert
    calques: [
      { nom: 'blanc', forme: 'rond', r: 92, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 }, opacite: 1, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? -1 : 1" }] },
      { nom: 'iris', forme: 'rond', r: 56, couleur: '$iris', degrade: { couleur: '= clair($iris, .5)', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .45)', epaisseur: 5 }, suit: 28, dans: 'blanc', liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? -1 : 1" }] },
      { nom: 'pupille', forme: 'rond', r: 28, couleur: '$contour', suit: 28, dans: 'iris', liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? -1 : 1" }, { si: 'pupille', alors: 'echelle', fois: 1.6, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 15, x: -20, y: -24, miroir: false, couleur: '#ffffff', suit: 26, dans: 'blanc', liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? -1 : 1" }] },
      { nom: 'clin', forme: 'rect', w: '= 118 + $epaisseur', h: '$epaisseur', arrondi: '= $epaisseur / 2', y: -26, rotation: 24, couleur: '$contour', opacite: 0, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? 1 : -1" }] },
      { nom: 'clin2', forme: 'rect', w: '= 118 + $epaisseur', h: '$epaisseur', arrondi: '= $epaisseur / 2', y: 26, rotation: -24, couleur: '$contour', opacite: 0, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? 1 : -1" }] },
      { afficher: '$eclat', nom: 'etincelle', forme: 'etoile', branches: 4, r1: 36, r2: 9, x: -78, y: -74, couleur: '$brille', contour: { couleur: '= sombre($brille, .4)', epaisseur: 3 }, opacite: 0, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'droit' ? 1 : -1" }, { si: 'onde', alors: 'echelle', fois: .3 }, { si: 'onde', alors: 'rotation', fois: 14 }] }
    ]
  },
  {
    nom: 'Cartoon', genre: 'Humains', fond: '#f2e3c4',
    params: [
      { id: 'proportion', nom: 'Proportion (haut ÷ large)', groupe: 'Forme', type: 'nombre', min: .9, max: 1.6, pas: .01, defaut: 1.35 },
      { id: 'part', nom: 'Part de tarte', groupe: 'Forme', type: 'nombre', min: 10, max: 40, pas: 1, defaut: 24 },
      { id: 'taille', nom: 'Taille de la pupille', groupe: 'Forme', type: 'nombre', min: 24, max: 50, pas: 1, defaut: 38 },
      { id: 'sourcils', nom: 'Sourcils', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Pupille et contour', groupe: 'Couleurs', type: 'couleur', defaut: '#17120f' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fffdf4' },
      { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '$peau' }
    ],
    visage: { ecart: 42, y: 104, taille: .4 }, eyes: { taille: .72 },
    boite: { rx: 72, ry: '= 72 * $proportion' }, clin: 'paupiere',
    paupieres: { couleur: '$paupiere', bord: '$iris', epaisseur: 7, courbe: .4 },
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 72, ry: '= 72 * $proportion', couleur: '$blanc', contour: { couleur: '$iris', epaisseur: 8 } },
      { nom: 'pupille', forme: 'rond', rx: '$taille', ry: '= $taille * $proportion', y: 14, couleur: '$iris', suit: 24, dans: 'blanc', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.2, autour: .55 }] },
      { nom: 'part', forme: 'poly', points: [[0, 0], ['= 60 * cos(-45 - $part)', '= 60 * sin(-45 - $part)'], ['= 60 * cos(-45 + $part)', '= 60 * sin(-45 + $part)']], y: 14, miroir: false, couleur: '$blanc', suit: 24, dans: 'pupille' },
      { afficher: '$sourcils', nom: 'sourcil', forme: 'poly', points: [[-46, 8], [-30, -6], [0, -13], [30, -6], [46, 8], [28, 3], [0, -2], [-28, 3]], y: '= -72 * $proportion - 24', couleur: '$iris', paupiere: false, liens: [{ si: 'incl', alors: 'rotation', fois: 28 }, { si: 'incl', alors: 'dy', fois: 12 }, { si: 'ouvert', alors: 'dy', fois: -18 }] }
    ]
  },
  {
    nom: 'Kawaii', genre: 'Humains', fond: '#ffc6d9',
    params: [
      { id: 'proportion', nom: 'Proportion (haut ÷ large)', groupe: 'Forme', type: 'nombre', min: .8, max: 1.5, pas: .01, defaut: 1.15 },
      { id: 'joues', nom: 'Joues', groupe: 'Forme', type: 'choix', options: ['rondes', 'traits', 'rien'], defaut: 'rondes' },
      { id: 'reflet', nom: 'Taille du reflet', groupe: 'Forme', type: 'nombre', min: 8, max: 34, pas: 1, defaut: 24 },
      { id: 'iris', nom: 'Couleur', groupe: 'Couleurs', type: 'couleur', defaut: '#2b1b2e' },
      { id: 'iris2', nom: 'Couleur, en bas', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($iris, .28)' },
      { id: 'joue', nom: 'Joues', groupe: 'Couleurs', type: 'couleur', defaut: '#ff7d9c' }
    ],
    visage: { ecart: 50, y: 104, taille: .34 }, eyes: { taille: .85 },
    boite: { rx: 74, ry: '= 74 * $proportion' }, clin: 'ecrase',
    paupieres: { couleur: '$peau', bord: '$iris', epaisseur: 10, haut: .9, bas: 1.2 },
    calques: [
      { nom: 'oeil', forme: 'rond', rx: 66, ry: '= 66 * $proportion', couleur: '$iris', degrade: { couleur: '$iris2', sens: 'vertical' }, suit: 8, liens: [{ si: 'pupille', alors: 'echelle', fois: .5, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: '$reflet', x: -20, y: '= -26 * $proportion', miroir: false, couleur: '#ffffff', suit: 14, dans: 'oeil' },
      { nom: 'reflet2', forme: 'rond', r: '= $reflet * .5', x: 24, y: '= 24 * $proportion', miroir: false, couleur: '#ffffff', opacite: .9, suit: 14, dans: 'oeil', liens: [{ si: 'onde', alors: 'echelle', fois: .12 }] },
      { afficher: "= $joues == 'rondes'", nom: 'joue', forme: 'rond', rx: 42, ry: 24, x: -52, y: '= 66 * $proportion + 26', couleur: '$joue', opacite: .65, paupiere: false, liens: [{ si: 'sourire', alors: 'opacite', fois: .4, autour: .3 }] },
      { afficher: "= $joues == 'traits'", repeter: 3, comme: 'n', faire: { nom: 'trait', forme: 'rect', w: 8, h: 34, arrondi: 4, x: '= -72 + $n * 22', y: '= 66 * $proportion + 26', rotation: 24, couleur: '$joue', paupiere: false } }
    ]
  },
  {
    nom: 'Lunettes', genre: 'Humains', fond: '#e9b48a',
    params: [
      { id: 'forme', nom: 'Monture', groupe: 'Monture', type: 'choix', options: ['rondes', 'carrees', 'soleil'], defaut: 'rondes' },
      { id: 'epaisseur', nom: 'Épaisseur', groupe: 'Monture', type: 'nombre', min: 6, max: 24, pas: 1, defaut: 13 },
      { id: 'pont', nom: 'Longueur du pont', groupe: 'Monture', type: 'nombre', min: 0, max: 90, pas: 2, defaut: 44 },
      { id: 'monture', nom: 'Monture', groupe: 'Couleurs', type: 'couleur', defaut: '#2a2330' },
      { id: 'verre', nom: 'Verre', groupe: 'Couleurs', type: 'couleur', defaut: "= $forme == 'soleil' ? '#1c1a2b' : '#dff3ff'" },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#6b4a2c' },
      { id: 'contour', nom: 'Contour de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#2b1a12' }
    ],
    visage: { ecart: 54, y: 106, taille: .4 }, eyes: { taille: .85 },
    boite: { rx: 100, ry: 100 }, clin: 'paupiere',
    paupieres: { couleur: '= sombre($peau, .06)', bord: '$contour', epaisseur: 6, courbe: .4 },
    calques: [
      { nom: 'oeil', forme: 'rond', rx: 62, ry: 58, couleur: '#ffffff', contour: { couleur: '$contour', epaisseur: 5 } },
      { nom: 'iris', forme: 'rond', r: 32, couleur: '= clair($iris, .3)', degrade: { couleur: '$iris', sens: 'radial' }, suit: 20, dans: 'oeil' },
      { nom: 'pupille', forme: 'rond', r: 16, couleur: '= sombre($iris, .75)', suit: 20, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 7, x: -11, y: -12, miroir: false, couleur: '#ffffff', suit: 20, dans: 'oeil' },
      { nom: 'tige', forme: 'rect', w: '= $pont + 6', h: '$epaisseur', arrondi: 3, x: '= 94 + $pont / 2', y: -14, couleur: '$monture', paupiere: false },
      { nom: 'branche', forme: 'rect', w: 60, h: '$epaisseur', arrondi: 3, x: -122, y: -20, rotation: 6, couleur: '$monture', paupiere: false },
      { afficher: "= $forme == 'rondes'", nom: 'verre', forme: 'rond', r: 92, couleur: '$verre', opacite: .16, paupiere: false },
      { afficher: "= $forme == 'rondes'", nom: 'monture', forme: 'anneau', r: 94, e: '$epaisseur', couleur: '$monture', paupiere: false },
      { afficher: "= $forme == 'soleil'", nom: 'monture', forme: 'rect', w: 196, h: 166, arrondi: 60, couleur: '$monture', paupiere: false },
      { afficher: "= $forme == 'carrees'", nom: 'verre', forme: 'rect', w: 184, h: 154, arrondi: 26, couleur: '$verre', opacite: .16, paupiere: false },
      { afficher: "= $forme == 'carrees'", nom: 'haut', forme: 'rect', w: 196, h: '= $epaisseur * 1.3', arrondi: 5, y: -78, couleur: '$monture', paupiere: false },
      { afficher: "= $forme == 'carrees'", nom: 'bas', forme: 'rect', w: 196, h: '$epaisseur', arrondi: 5, y: 78, couleur: '$monture', paupiere: false },
      { afficher: "= $forme == 'carrees'", repeter: 2, comme: 'n', faire: { nom: 'cote', forme: 'rect', w: '$epaisseur', h: 166, arrondi: 5, x: '= $n * 184 - 92', couleur: '$monture', paupiere: false } },
      { afficher: "= $forme == 'soleil'", nom: 'verre', forme: 'rect', w: '= 196 - $epaisseur * 1.4', h: '= 166 - $epaisseur * 1.4', arrondi: 52, couleur: '= clair($verre, .25)', degrade: { couleur: '$verre', sens: 'vertical' }, paupiere: false },
      { nom: 'eclat', forme: 'poly', points: [[-14, -60], [16, -60], [-22, 60], [-52, 60]], miroir: false, x: -14, couleur: '#ffffff', opacite: .22, paupiere: false, dans: 'verre' }
    ]
  },
  {
    nom: 'Panda', genre: 'Animaux', fond: '#f7f5f0',
    params: [
      { id: 'tache', nom: 'Taille de la tache', groupe: 'Forme', type: 'nombre', min: 95, max: 150, pas: 1, defaut: 112 },
      { id: 'penche', nom: 'Tache penchée', groupe: 'Forme', type: 'nombre', min: 0, max: 50, pas: 1, defaut: 32 },
      { id: 'poil', nom: 'Tache', groupe: 'Couleurs', type: 'couleur', defaut: '#26222b' },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#7a4a26' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' }
    ],
    visage: { ecart: 52, y: 108, taille: .4 }, eyes: { taille: .75 },
    boite: { rx: 72, ry: 72 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($poil, .12)', bord: '= sombre($poil, .5)', epaisseur: 5, courbe: .4 },
    calques: [
      { nom: 'tache', forme: 'rond', rx: '= $tache * .78', ry: '$tache', x: -14, y: 14, rotation: '$penche', couleur: '$poil', paupiere: false },
      { nom: 'blanc', forme: 'rond', r: 72, couleur: '$blanc', contour: { couleur: '= sombre($poil, .4)', epaisseur: 4 } },
      { nom: 'iris', forme: 'rond', r: 54, couleur: '$iris', degrade: { couleur: '= clair($iris, .35)', sens: 'vertical' }, contour: { couleur: '= sombre($iris, .6)', epaisseur: 5 }, suit: 16, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: 30, couleur: '= sombre($poil, .6)', suit: 16, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.3, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 16, x: -18, y: -22, miroir: false, couleur: '#ffffff', suit: 14, dans: 'blanc' },
      { nom: 'reflet2', forme: 'rond', r: 7, x: 18, y: 20, miroir: false, couleur: '#ffffff', opacite: .85, suit: 14, dans: 'blanc' }
    ]
  },
  {
    nom: 'Caméléon', genre: 'Animaux', fond: '#56b04c',
    params: [
      { id: 'anneaux', nom: 'Plis de peau', groupe: 'Forme', type: 'nombre', min: 1, max: 5, pas: 1, defaut: 4 },
      { id: 'regard', nom: 'Le regard tourne de', groupe: 'Forme', type: 'nombre', min: 10, max: 60, pas: 1, defaut: 42 },
      { id: 'louche', nom: 'Les yeux se croisent', groupe: 'Forme', type: 'nombre', min: 0, max: 40, pas: 1, defaut: 20 },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#ffb42e' },
      { id: 'ecaille', nom: 'Peau, dehors', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($peau, .3)' },
      { id: 'ecaille2', nom: 'Peau, dedans', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .45)' }
    ],
    visage: { ecart: 56, y: 100, taille: .4 }, eyes: { taille: .9 },
    boite: { rx: 104, ry: 104 }, clin: 'ecrase',
    paupieres: { couleur: null, bord: null, haut: 0, bas: 0, incl: 0 },
    // une tourelle : les plis se decalent de plus en plus vers la ou il regarde ; le trou du milieu se plisse
    calques: [
      { repeter: '= $anneaux + 1', comme: 'n', faire: { nom: 'pli', forme: 'rond', r: '= 104 - $n * 60 / ($anneaux + 1)', couleur: '= melange($ecaille, $ecaille2, $n / $anneaux)', contour: { couleur: '= sombre($ecaille, .35)', epaisseur: 3 }, suit: '= $regard * $n / ($anneaux + 1)', liens: [{ si: 'onde', alors: 'dx', fois: '= $louche * $n / ($anneaux + 1) * .5' }] } },
      { nom: 'iris', forme: 'rond', r: 33, couleur: '$iris', contour: { couleur: '= sombre($ecaille, .6)', epaisseur: 5 }, suit: '$regard', liens: [{ si: 'onde', alors: 'dx', fois: '= $louche * .5' }, { si: 'haut', alors: 'sy', fois: -.8, autour: .1 }, { si: 'bas', alors: 'sy', fois: -.6 }] },
      { nom: 'pupille', forme: 'rond', r: 19, couleur: '#14100c', suit: '= $regard + 3', dans: 'iris', liens: [{ si: 'onde', alors: 'dx', fois: '= $louche * .5' }, { si: 'pupille', alors: 'echelle', fois: 1.4, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 7, x: -9, y: -11, miroir: false, couleur: '#ffffff', suit: '$regard', dans: 'iris', liens: [{ si: 'onde', alors: 'dx', fois: '= $louche * .5' }] }
    ]
  },
  {
    nom: 'Araignée', genre: 'Animaux', fond: '#4a3a5c',
    params: [
      { id: 'petits', nom: 'Petits yeux', groupe: 'Forme', type: 'nombre', min: 0, max: 3, pas: 1, defaut: 3 },
      { id: 'taille', nom: 'Leur taille', groupe: 'Forme', type: 'nombre', min: 14, max: 34, pas: 1, defaut: 26 },
      { id: 'iris', nom: 'Couleur', groupe: 'Couleurs', type: 'couleur', defaut: '#1a1020' },
      { id: 'lueur', nom: 'Lueur, en bas', groupe: 'Couleurs', type: 'couleur', defaut: '#8a3a6a' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '= clair($peau, .3)' }
    ],
    visage: { ecart: 44, y: 116, taille: .4 }, eyes: { taille: .75 },
    boite: { rx: 82, ry: 82 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .1)', bord: '= sombre($peau, .5)', epaisseur: 6, courbe: .3 },
    calques: [
      { nom: 'oeil', forme: 'rond', r: 82, couleur: '$iris', degrade: { couleur: '$lueur', sens: 'vertical' }, contour: { couleur: '$contour', epaisseur: 5 } },
      { nom: 'reflet', forme: 'rond', rx: 26, ry: 21, x: -26, y: -32, rotation: -25, miroir: false, couleur: '#ffffff', suit: 14, dans: 'oeil' },
      { nom: 'reflet2', forme: 'rond', r: 9, x: 28, y: 30, miroir: false, couleur: '#ffffff', opacite: .7, suit: 14, dans: 'oeil' },
      { repeter: '$petits', comme: 'n', faire: { nom: 'petit', forme: 'rond', r: '= $taille - $n * 3', x: '= 46 - $n * 58', y: '= -112 + $n * $n * 14', couleur: '$iris', degrade: { couleur: '$lueur', sens: 'vertical' }, contour: { couleur: '$contour', epaisseur: 4 }, paupiere: false, liens: [{ si: 'ferme', alors: 'sy', fois: -.85 }] } },
      { repeter: '$petits', comme: 'n', faire: { nom: 'eclat', forme: 'rond', r: '= $taille * .28', x: '= 46 - $n * 58 + $taille * .28', y: '= -112 + $n * $n * 14 - $taille * .34', couleur: '#ffffff', paupiere: false, liens: [{ si: 'ferme', alors: 'opacite', fois: -1.5 }] } }
    ]
  },
  {
    nom: 'Radar', genre: 'Robots', fond: '#0a1a12',
    params: [
      { id: 'vitesse', nom: 'Vitesse du balayage', groupe: 'Mouvement', type: 'nombre', min: -240, max: 240, pas: 10, defaut: 120 },
      { id: 'cercles', nom: 'Cercles', groupe: 'Forme', type: 'nombre', min: 1, max: 3, pas: 1, defaut: 2 },
      { id: 'croix', nom: 'Croix', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'points', nom: 'Échos', groupe: 'Forme', type: 'nombre', min: 0, max: 3, pas: 1, defaut: 2 },
      { id: 'iris', nom: 'Lumière', groupe: 'Couleurs', type: 'couleur', defaut: '#4dff88' },
      { id: 'ecran', nom: 'Écran', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .85)' },
      { id: 'metal', nom: 'Cadre', groupe: 'Couleurs', type: 'couleur', defaut: '#5c6a70' }
    ],
    visage: { ecart: 54, y: 106, taille: .4 }, eyes: { taille: .95 },
    boite: { rx: 92, ry: 92 }, clin: 'paupiere',
    paupieres: { couleur: '= sombre($metal, .3)', bord: '= sombre($metal, .7)', epaisseur: 6, courbe: 0 },
    calques: [
      { nom: 'cadre', forme: 'rond', r: 104, couleur: '= clair($metal, .3)', degrade: { couleur: '= sombre($metal, .4)', sens: 'vertical' }, contour: { couleur: '= sombre($metal, .7)', epaisseur: 4 }, paupiere: false },
      { nom: 'ecran', forme: 'rond', r: 90, couleur: '= melange($ecran, $iris, .18)', degrade: { couleur: '$ecran', sens: 'radial' }, contour: { couleur: '= sombre($metal, .8)', epaisseur: 4 } },
      // le balayage : trois parts de plus en plus claires, qui tournent ensemble
      { repeter: 3, comme: 'n', faire: { nom: 'balai', forme: 'poly', points: [[0, 0], ['= 100 * cos(-90 + $n * 22)', '= 100 * sin(-90 + $n * 22)'], ['= 100 * cos(-68 + $n * 22)', '= 100 * sin(-68 + $n * 22)']], couleur: '$iris', opacite: '= .12 + $n * .17', miroir: false, dans: 'ecran', liens: [{ si: 'temps', alors: 'rotation', fois: '$vitesse' }] } },
      { repeter: '$cercles', comme: 'n', faire: { nom: 'cercle', forme: 'anneau', r: '= 86 * ($n + 1) / ($cercles + 1)', e: 3, couleur: '$iris', opacite: .5, dans: 'ecran' } },
      { afficher: '$croix', nom: 'ligneH', forme: 'rect', w: 180, h: 3, couleur: '$iris', opacite: .4, dans: 'ecran' },
      { afficher: '$croix', nom: 'ligneV', forme: 'rect', w: 3, h: 180, couleur: '$iris', opacite: .4, dans: 'ecran' },
      { repeter: '$points', comme: 'n', faire: { nom: 'echo', forme: 'rond', r: 6, x: '= cos(40 + $n * 130) * (62 - $n * 12)', y: '= sin(40 + $n * 130) * (62 - $n * 12)', couleur: '= clair($iris, .5)', dans: 'ecran', opacite: .6, liens: [{ si: 'onde', alors: 'opacite', fois: '= cos($n * 180) * .4' }] } },
      { nom: 'pupille', forme: 'rond', r: 17, couleur: '= clair($iris, .55)', halo: 16, lueur: true, suit: 40, dans: 'ecran', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.6, autour: .55 }] }
    ]
  },
  {
    nom: 'Caméra', genre: 'Robots', fond: '#3a4048',
    params: [
      { id: 'lames', nom: 'Lames', groupe: 'Forme', type: 'nombre', min: 5, max: 8, pas: 1, defaut: 6 },
      { id: 'ouverture', nom: 'Ouverture', groupe: 'Forme', type: 'nombre', min: 20, max: 50, pas: 1, defaut: 36 },
      { id: 'voyant', nom: 'Voyant rouge', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Reflet du verre', groupe: 'Couleurs', type: 'couleur', defaut: '#5b7cff' },
      { id: 'metal', nom: 'Métal', groupe: 'Couleurs', type: 'couleur', defaut: '#23272e' },
      { id: 'lame', nom: 'Lames', groupe: 'Couleurs', type: 'couleur', defaut: '#565e69' }
    ],
    visage: { ecart: 54, y: 106, taille: .4 }, eyes: { taille: .92 },
    boite: { rx: 84, ry: 84 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($metal, .1)', bord: '= sombre($metal, .6)', epaisseur: 5, courbe: 0 },
    calques: [
      { nom: 'bague', forme: 'etoile', branches: 24, r1: 110, r2: 105, couleur: '= clair($metal, .25)', degrade: { couleur: '$metal', sens: 'vertical' }, contour: { couleur: '= sombre($metal, .5)', epaisseur: 3 }, paupiere: false },
      { nom: 'lames', forme: 'rond', r: 84, couleur: '= clair($lame, .2)', degrade: { couleur: '= sombre($lame, .3)', sens: 'radial' }, contour: { couleur: '= sombre($metal, .6)', epaisseur: 5 } },
      { repeter: '$lames', comme: 'n', faire: { nom: 'joint', forme: 'poly', points: [['= $ouverture * .5', '= -$ouverture'], ['= $ouverture * .5 + 4', '= -$ouverture'], [-52, -84], [-58, -80]], rotation: '= $n * 360 / $lames', couleur: '= sombre($lame, .65)', dans: 'lames', liens: [{ si: 'pupille', alors: 'rotation', fois: 90, autour: .55 }] } },
      { nom: 'verre', forme: 'rond', r: '= $ouverture + 6', couleur: '= sombre($iris, .8)', degrade: { couleur: '= sombre($iris, .35)', sens: 'radial' }, contour: { couleur: '= sombre($metal, .7)', epaisseur: 5 }, suit: 8, dans: 'lames', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.5, autour: .55 }] },
      { nom: 'pupille', forme: 'rond', r: '= $ouverture * .42', couleur: '#05060a', suit: 20, dans: 'verre' },
      { nom: 'reflet', forme: 'rond', rx: '= $ouverture * .32', ry: '= $ouverture * .22', x: '= -.4 * $ouverture', y: '= -.42 * $ouverture', rotation: -35, miroir: false, couleur: '= clair($iris, .75)', opacite: .9, suit: 12, dans: 'verre' },
      { afficher: '$voyant', nom: 'voyant', forme: 'rond', r: 9, x: -74, y: -74, couleur: '#ff3b30', halo: 14, opacite: .65, paupiere: false, liens: [{ si: 'onde', alors: 'opacite', fois: .6 }] }
    ]
  },
  {
    nom: 'Fantôme', genre: 'Fantastiques', fond: '#e6ecfa',
    params: [
      { id: 'coulures', nom: 'Coulures', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'flotte', nom: 'Flotte', groupe: 'Forme', type: 'nombre', min: 0, max: 14, pas: 1, defaut: 6 },
      { id: 'taille', nom: 'Taille de la lueur', groupe: 'Forme', type: 'nombre', min: 0, max: 30, pas: 1, defaut: 15 },
      { id: 'creux', nom: 'Creux', groupe: 'Couleurs', type: 'couleur', defaut: '#1b1730' },
      { id: 'iris', nom: 'Lueur', groupe: 'Couleurs', type: 'couleur', defaut: '#9fe8ff' }
    ],
    visage: { ecart: 48, y: 100, taille: .4 }, eyes: { taille: .8 },
    boite: { rx: 74, ry: 100 }, clin: 'ecrase',
    paupieres: { couleur: '$peau', bord: null, haut: .8, bas: 1, incl: 1.3, courbe: .2 },
    calques: [
      { nom: 'creux', forme: 'rond', rx: 70, ry: 96, rotation: 8, couleur: '$creux', degrade: { couleur: '= clair($creux, .22)', sens: 'vertical' }, liens: [{ si: 'onde', alors: 'dy', fois: '$flotte' }, { si: 'ouvert', alors: 'echelle', fois: .12 }] },
      { afficher: '$coulures', nom: 'coulure', forme: 'rect', w: 20, h: 90, arrondi: 10, x: -26, y: 84, couleur: '= clair($creux, .2)', paupiere: false, liens: [{ si: 'ferme', alors: 'opacite', fois: -1.6, autour: .1 }, { si: 'bas', alors: 'opacite', fois: -9 }, { si: 'ferme', alors: 'dy', fois: -40, autour: .1 }, { si: 'onde', alors: 'dy', fois: '= $flotte * 1.6' }] },
      { afficher: '$coulures', nom: 'coulure2', forme: 'rect', w: 15, h: 60, arrondi: 7, x: 14, y: 92, couleur: '= clair($creux, .2)', paupiere: false, liens: [{ si: 'ferme', alors: 'opacite', fois: -1.6, autour: .1 }, { si: 'bas', alors: 'opacite', fois: -9 }, { si: 'onde', alors: 'dy', fois: '= $flotte * .4' }] },
      { afficher: '= $taille > 0', nom: 'pupille', forme: 'rond', r: '= max(1, $taille)', y: 6, couleur: '= clair($iris, .5)', halo: 26, lueur: true, suit: 32, dans: 'creux', liens: [{ si: 'onde', alors: 'dy', fois: '$flotte' }, { si: 'pupille', alors: 'echelle', fois: 1.8, autour: .55 }] }
    ]
  },
  {
    nom: 'Pirate', genre: 'Fantastiques', fond: '#d99a6c',
    params: [
      { id: 'cote', nom: 'Cache-œil', groupe: 'Forme', type: 'choix', options: ['gauche', 'droit'], defaut: 'gauche' },
      { id: 'dessin', nom: 'Dessin dessus', groupe: 'Forme', type: 'choix', options: ['crane', 'croix', 'rien'], defaut: 'crane' },
      { id: 'iris', nom: 'Iris', groupe: 'Couleurs', type: 'couleur', defaut: '#2f8f8a' },
      { id: 'cuir', nom: 'Cache-œil', groupe: 'Couleurs', type: 'couleur', defaut: '#1d1a22' },
      { id: 'marque', nom: 'Dessin', groupe: 'Couleurs', type: 'couleur', defaut: '#f3efe2' },
      { id: 'blanc', nom: 'Blanc de l\'œil', groupe: 'Couleurs', type: 'couleur', defaut: '#fffaf0' },
      { id: 'contour', nom: 'Contour', groupe: 'Couleurs', type: 'couleur', defaut: '#2a1710' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .8 },
    boite: { rx: 90, ry: 86 }, clin: 'paupiere',
    paupieres: { couleur: '= sombre($peau, .08)', bord: '$contour', epaisseur: 6, courbe: .3 },
    // un oeil unique (cote 0) n'a pas de cache
    calques: [
      { nom: 'blanc', forme: 'rond', rx: 90, ry: 86, couleur: '$blanc', contour: { couleur: '$contour', epaisseur: 6 } },
      { nom: 'iris', forme: 'rond', r: 46, couleur: '= clair($iris, .3)', degrade: { couleur: '$iris', sens: 'radial' }, contour: { couleur: '= sombre($iris, .5)', epaisseur: 5 }, suit: 32, dans: 'blanc' },
      { nom: 'pupille', forme: 'rond', r: 22, couleur: '$contour', suit: 32, dans: 'iris', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.5, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 11, x: -16, y: -18, miroir: false, couleur: '#ffffff', suit: 32, dans: 'blanc' },
      ...[[-190, -64, 150, 30], [190, -64, 150, -30]].map(([x, y, w, r]) => ({ nom: 'lien', forme: 'rect', w, h: 13, x: x * .8, y: y * 1.25, rotation: r, couleur: '$cuir', opacite: 0, paupiere: false, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'gauche' ? -1 : 1" }] })),
      { nom: 'cache', forme: 'poly', points: [[-96, -62], [-50, -84], [0, -90], [50, -84], [96, -62], [96, 6], [74, 60], [38, 92], [0, 102], [-38, 92], [-74, 60], [-96, 6]], couleur: '= clair($cuir, .18)', degrade: { couleur: '$cuir', sens: 'vertical' }, contour: { couleur: '= sombre($cuir, .5)', epaisseur: 6 }, opacite: 0, paupiere: false, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'gauche' ? -1 : 1" }] },
      { afficher: "= $dessin == 'crane'", nom: 'crane', forme: 'pixels', case: 9, grille: CRANE, couleurs: { w: '$marque' }, miroir: false, y: 2, opacite: 0, paupiere: false, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'gauche' ? -1 : 1" }, { si: 'onde', alors: 'rotation', fois: 3 }] },
      { afficher: "= $dessin == 'croix'", nom: 'croix', forme: 'poly', points: CROIX, rotation: 45, couleur: '$marque', opacite: 0, paupiere: false, liens: [{ si: 'cote', alors: 'opacite', fois: "= $cote == 'gauche' ? -1 : 1" }] }
    ]
  },
  {
    nom: 'Planète', genre: 'Fantastiques', fond: '#171336',
    params: [
      { id: 'bandes', nom: 'Bandes de nuages', groupe: 'Forme', type: 'nombre', min: 0, max: 4, pas: 1, defaut: 3 },
      { id: 'anneau', nom: 'Anneau', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'penche', nom: 'Anneau penché', groupe: 'Forme', type: 'nombre', min: -40, max: 40, pas: 1, defaut: -18 },
      { id: 'lune', nom: 'Petite lune', groupe: 'Forme', type: 'oui', defaut: true },
      { id: 'iris', nom: 'Planète', groupe: 'Couleurs', type: 'couleur', defaut: '#ff9d5c' },
      { id: 'iris2', nom: 'Côté ombre', groupe: 'Couleurs', type: 'couleur', defaut: '= melange(sombre($iris, .45), \'#5a1f6e\', .4)' },
      { id: 'bague', nom: 'Anneau', groupe: 'Couleurs', type: 'couleur', defaut: '#ffe2a8' }
    ],
    visage: { ecart: 52, y: 104, taille: .38 }, eyes: { taille: .8 },
    boite: { rx: 100, ry: 88 }, clin: 'paupiere',
    paupieres: { couleur: '= clair($peau, .1)', bord: '= sombre($iris2, .3)', epaisseur: 5 },
    calques: [
      { nom: 'planete', forme: 'rond', r: 78, couleur: '= clair($iris, .2)', degrade: { couleur: '$iris2', sens: 'vertical' }, contour: { couleur: '= sombre($iris2, .3)', epaisseur: 4 } },
      { repeter: '$bandes', comme: 'n', faire: { nom: 'bande', forme: 'rect', w: 190, h: '= 13 - $n * 2', arrondi: 5, y: '= -44 + $n * 27', rotation: '$penche', couleur: '= clair($iris, .55)', opacite: .38, dans: 'planete', liens: [{ si: 'onde', alors: 'dy', fois: '= cos($n * 180) * 3' }] } },
      { nom: 'pupille', forme: 'rond', r: 30, couleur: '= sombre($iris2, .7)', contour: { couleur: '= clair($iris, .3)', epaisseur: 4 }, suit: 32, dans: 'planete', liens: [{ si: 'pupille', alors: 'echelle', fois: 1.6, autour: .55 }] },
      { nom: 'reflet', forme: 'rond', r: 9, x: -10, y: -12, miroir: false, couleur: '#ffffff', suit: 32, dans: 'planete' },
      { afficher: '$anneau', nom: 'devant', forme: 'rect', w: 260, h: 60, y: 30, rotation: '$penche', opacite: 0, paupiere: false },
      { afficher: '$anneau', nom: 'bague', forme: 'anneau', r: 104, e: 32, etirer: [1.05, .32], rotation: '$penche', y: 6, couleur: '$bague', contour: { couleur: '= sombre($bague, .4)', epaisseur: 2 }, dans: 'devant', paupiere: false },
      { afficher: '$lune', nom: 'lune', forme: 'poly', points: Array.from({ length: 10 }, (_, k) => [Math.round(12 * Math.cos(k * Math.PI / 5)), Math.round(12 * Math.sin(k * Math.PI / 5)) - 100]), couleur: '#f2f0ff', paupiere: false, liens: [{ si: 'temps', alors: 'rotation', fois: 45 }] }
    ]
  },
  {
    nom: 'Brasier', genre: 'Fantastiques', fond: '#2a0f14',
    params: [
      { id: 'hauteur', nom: 'Hauteur des flammes', groupe: 'Forme', type: 'nombre', min: .6, max: 1.3, pas: .05, defaut: 1 },
      { id: 'vacille', nom: 'Vacille', groupe: 'Forme', type: 'nombre', min: 0, max: .3, pas: .01, defaut: .13 },
      { id: 'pupille', nom: 'Pupille', groupe: 'Forme', type: 'choix', options: ['fente', 'ronde', 'rien'], defaut: 'fente' },
      { id: 'iris', nom: 'Flamme', groupe: 'Couleurs', type: 'couleur', defaut: '#ff6a1a' },
      { id: 'coeur', nom: 'Cœur de la flamme', groupe: 'Couleurs', type: 'couleur', defaut: '#ffd23e' },
      { id: 'noir', nom: 'Pupille', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .85)' }
    ],
    visage: { ecart: 50, y: 108, taille: .42 }, eyes: { taille: .85 },
    boite: { rx: 90, ry: 100 }, clin: 'ecrase',
    paupieres: { couleur: null, bord: null, haut: .8, bas: .8, incl: 1.4, courbe: 0, max: .85 },
    calques: [
      { nom: 'flamme', forme: 'poly', points: BRAISE, etirer: [1.7, '= 1.9 * $hauteur'], y: '= 90 - 95 * $hauteur', couleur: '= sombre($iris, .12)', degrade: { couleur: '= melange($iris, $coeur, .35)', sens: 'vertical' }, liens: [{ si: 'onde', alors: 'sy', fois: '$vacille' }, { si: 'onde', alors: 'rotation', fois: '= 20 * $vacille' }, { si: 'ouvert', alors: 'echelle', fois: .12 }] },
      { nom: 'coeur', forme: 'poly', points: BRAISE, etirer: [1.1, '= 1.25 * $hauteur'], y: '= 84 - 60 * $hauteur', couleur: '= melange($iris, $coeur, .6)', degrade: { couleur: '= clair($coeur, .35)', sens: 'vertical' }, suit: 8, dans: 'flamme', liens: [{ si: 'onde', alors: 'sy', fois: '= -1.2 * $vacille' }, { si: 'onde', alors: 'rotation', fois: '= -30 * $vacille' }] },
      { afficher: "= $pupille != 'rien'", nom: 'pupille', forme: 'rond', rx: "= $pupille == 'fente' ? 10 : 24", ry: "= $pupille == 'fente' ? 34 : 24", y: 36, couleur: '$noir', suit: 22, dans: 'flamme', liens: [{ si: 'pupille', alors: 'sx', fois: 1.6, autour: .55 }, { si: 'ouvert', alors: 'sx', fois: .6 }] }
    ]
  },
  {
    nom: 'Arcade', genre: 'Pixel', fond: '#2b2350',
    params: [
      { id: 'forme', nom: 'Forme', groupe: 'Forme', type: 'choix', options: ['haut', 'coeur', 'envahisseur', 'lunettes'], defaut: 'haut' },
      { id: 'case', nom: 'Taille des pixels', groupe: 'Forme', type: 'nombre', min: 13, max: 20, pas: 1, defaut: 17 },
      { id: 'saute', nom: 'Sautille', groupe: 'Forme', type: 'oui', defaut: false },
      { id: 'iris', nom: 'Couleur', groupe: 'Couleurs', type: 'couleur', defaut: "= $forme == 'coeur' ? '#ff3b5c' : $forme == 'envahisseur' ? '#6dff6a' : $forme == 'lunettes' ? '#15131f' : '#4ad8ff'" },
      { id: 'clair', nom: 'Reflet', groupe: 'Couleurs', type: 'couleur', defaut: '#ffffff' },
      { id: 'ombre', nom: 'Ombre', groupe: 'Couleurs', type: 'couleur', defaut: '= sombre($iris, .4)' }
    ],
    visage: { ecart: 52, y: 104, taille: .42 }, eyes: { taille: .95 },
    boite: { rx: '= 5.5 * $case', ry: '= 5 * $case' }, clin: 'paupiere',
    paupieres: { couleur: '$peau', bord: '$ombre', epaisseur: 5, courbe: 0, pas: '$case' },
    calques: Object.entries(ARCADE).map(([f, grille]) => ({ afficher: `= $forme == '${f}'`, nom: 'oeil', forme: 'pixels', case: '$case', pas: '$case', suit: f === 'lunettes' ? 0 : '$case', miroir: false, grille, couleurs: { x: '$iris', w: '$clair', o: '$ombre' }, liens: [{ si: 'onde', alors: 'dy', fois: '= $saute ? $case * .7 : 0' }] }))
  }
];

// Ce qu'on donne a une IA pour qu'elle invente un template. Garder d'accord avec docs/yeux-calques.md.
const CONSIGNE = `Tu crées un TEMPLATE d'yeux animés pour Mokto, un petit personnage avec un écran rond de 240 x 240 pixels.
Un template = des paramètres réglables + des calques écrits avec ces paramètres. Les gens règlent ensuite les paramètres avec des curseurs.
Réponds seulement avec le JSON du template, sans commentaire.

PARAMÈTRES ("params", une liste) :
  { "id": "iris", "nom": "Couleur de l'iris", "groupe": "Couleurs", "type": "couleur", "defaut": "#ee4438" }
  types : "nombre" (avec "min", "max", "pas"), "couleur" ("#rrggbb"), "choix" (avec "options": ["a", "b"]), "oui" (vrai ou faux)
  Mets beaucoup de paramètres utiles : couleurs, tailles, formes au choix, options à cocher. Tout ce qui peut varier doit être un paramètre.

VALEURS : partout dans le template, une valeur peut être
  - fixe : 42, "#ff0000", "rond"
  - un paramètre : "$iris"
  - une expression qui commence par "=" : "= $proportion * 100", "= $forme == 'rond'", "= $a > 2 ? 10 : 20"
    opérateurs : + - * / ( ) == != < > <= >= && || ! ? :
    fonctions : min, max, abs, round, sqrt, cos, sin (en degrés), borne(v, a, b),
                clair(couleur, t), sombre(couleur, t), melange(c1, c2, t)
  - "$peau" : la couleur de peau du visage où l'œil est posé (sinon le "fond" du template). Pratique pour les paupières : "= clair($peau, .15)".
  Un paramètre peut avoir une expression comme valeur par défaut : "defaut": "= clair($iris, .4)".

INSTRUCTIONS dans les listes (calques, liens, points) :
  - "afficher": expression → l'élément n'existe que si elle est vraie. Ex. : { "afficher": "= $pupille == 'fente'", ... }
  - { "repeter": nombre ou expression, "comme": "i", "faire": { ... } } → copie "faire" autant de fois, avec $i = 0, 1, 2...
    Ex. des cils : x: "= cos(-90 + $i * 20) * 110"

LE MODÈLE (ce qui reste quand les paramètres sont remplacés) :
{
  "nom": "...", "fond": "#rrggbb",                         couleur derrière les yeux quand l'œil n'est pas posé sur un visage
  "visage": { "ecart": 50, "y": 105, "taille": 0.42 },     deux yeux sur un écran : écart au centre et hauteur en pixels, taille = pixels par unité
  "eyes": { "taille": 0.9 },                               mode deux écrans : un œil par écran, centré
  "boite": { "rx": 100, "ry": 100, "suit": 0 },            zone des paupières, en unités ; sert aussi à caler l'œil sur un visage. suit = bouge avec le regard
  "clin": "paupiere" | "ecrase",
  "paupieres": { "couleur": "#rrggbb" | null, "bord": "#rrggbb" | null, "epaisseur": 4,
                 "haut": 1, "bas": 1, "incl": 1, "courbe": 0.5, "max": 1, "pas": 0 },   gain de chaque humeur ; max < 1 garde une fente ; pas > 0 = paupières en gros pixels
  "calques": [ ... ]                                       16 au maximum, dessinés dans l'ordre
}

Repère d'un œil : en unités, centre (0, 0), x positif vers le nez, y vers le bas. L'œil droit est le miroir du gauche.
Un calque :
  "nom", "forme" : "rond" (r, ou rx et ry), "rect" (w, h, arrondi), "anneau" (r, e = épaisseur), "etoile" (branches, r1, r2),
                   "poly" (points : [[x, y], ...]), "pixels" (grille : lignes de lettres, couleurs : { lettre: "#rrggbb" }, case : taille d'une case, "." = vide)
  "x", "y", "rotation" (degrés), "etirer": [sx, sy], "opacite" (0 à 1), "couleur",
  "contour": { "couleur", "epaisseur" }, "degrade": { "couleur", "sens": "vertical" | "radial" }, "halo" (unités), "lueur": true (pulse doucement),
  "suit" : déplacement quand le regard va au bord (0 = fixe, 40 = iris), "pas" : déplacement par sauts (pixel art),
  "dans" : nom d'un calque précédent, dont il ne dépasse pas,
  "paupiere" : false pour ne pas être coupé par les paupières (sourcils, décor),
  "miroir" : false pour garder x et la rotation dans le sens de l'écran (reflets de lumière),
  "liens" : [{ "si": variable, "alors": propriété, "fois": nombre, "autour": valeur de repos }]   propriété += fois × (variable − autour)
            propriétés : dx, dy, rotation, echelle, sx, sy, opacite
            variables de l'humeur : haut (paupière haute 0..1), bas (0..0.6), incl (-1..1, positif = fâché), sourire (-1..1),
            ouvert (bouche 0..1), large, pupille (0.15..0.9, 0.55 au repos), oeil (clin d'œil -1..1), et aussi
            gx, gy (regard -1..1), clin (0..1), ferme (fermeture réelle de la paupière), temps (secondes), onde (sinus du temps), cote (-1 gauche, 1 droite)

Les humeurs (neutre, content, fâché, surpris, dodo...) bougent les paupières toutes seules ; les liens servent au reste.
Garde l'œil dans la boîte quand il regarde au bord : forme + suit ≤ environ 110 unités.`;
