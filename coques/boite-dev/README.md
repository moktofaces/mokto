# Boîte de dev

Une boîte pour essayer un Mokto à deux écrans : deux écrans ronds de 1,28 pouce, un ESP32-C3 SuperMini, les fils et les Dupont doubles. Sans vis, sans support d'impression. 117 × 88 × 62 mm, 64 avec le couvercle.

![La boîte vue de devant](apercu.png)
![La boîte vue de derrière, sans son couvercle](apercu-dos.png)

**Pas encore imprimée.** Les tailles viennent des fiches des vendeurs, et changent d'un écran à l'autre. Commence par `essai.stl`.

| Fichier | Rôle |
|---|---|
| `essai.stl` | la place d'un seul écran, à imprimer en premier avec une barrette |
| `facade.stl` | l'avant, avec les deux écrans |
| `barrettes.stl` | les deux pièces qui bloquent les écrans |
| `bac.stl` | la boîte |
| `couvercle.stl` | facultatif |

Les pièces s'impriment à plat, comme elles sont dans les fichiers.

## Montage

1. Pose chaque écran derrière la façade, broches vers le bas.
2. Glisse une barrette par le haut, derrière chaque écran. S'il bouge, ajoute un bout de mousse adhésive.
3. Glisse la façade dans les rainures du bac.
4. Pose l'ESP32 au milieu, contre le mur du fond : prise USB vers le trou, picots et fils vers le haut.
5. Range les Dupont doubles à gauche et à droite de la carte. Les fentes du fond servent à passer un collier.

Le câblage des deux écrans est dans [docs/mode-eyes.md](../../docs/mode-eyes.md) et sur [moktofaces.com](https://moktofaces.com/#montage).

## Autres tailles

Prévue pour un écran de 38 × 45,5 mm et une carte de 18 × 22,5 mm. Pour un autre matériel, ouvre [boite-dev.scad](../boite-dev.scad) dans OpenSCAD, change les mesures en haut du fichier, choisis la pièce et exporte-la. La pièce `controle` doit rester vide : ce qui s'y affiche se touche. Garde `mokto-clip.scad` dans le même dossier.
