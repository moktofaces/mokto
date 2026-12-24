// Templates de depart du prototype. Un template = des parametres + des calques ecrits avec ces parametres.
// Toute valeur peut etre "$param" ou une expression "= ...". Format complet : CONSIGNE, plus bas, et docs/yeux-calques.md.
const AMANDE = [[-100, -9], [-86, -31], [-71, -43], [-57, -51], [-43, -57], [-29, -61], [-14, -62], [0, -62], [14, -60], [29, -56], [43, -49], [57, -41], [71, -30], [86, -15], [100, 9], [86, 24], [71, 34], [57, 41], [43, 46], [29, 49], [14, 50], [0, 50], [-14, 48], [-29, 44], [-43, 38], [-57, 31], [-71, 21], [-86, 8]];

const MODELES = [
  {
    nom: 'Réaliste', fond: '#3b2566',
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
    nom: 'Robot', fond: '$ecran',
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
    nom: 'Mécanique', fond: '$plaque',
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
    nom: 'Pixel', fond: '$rose',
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
    nom: 'Chat', fond: '$pelage',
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
