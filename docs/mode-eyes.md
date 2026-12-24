# Mode Eyes et duplicateur (à faire)

Un seul kit : avec un écran, Mokto affiche un visage. Avec le duplicateur et un deuxième écran, il affiche deux yeux.

**Duplicateur** : une entrée, deux sorties. VCC, GND, SCL, SDA, DC, RST et BL sont dédoublés. Le CS de l'écran 2 sort sur un fil volant, vers le GPIO 5 du C3 SuperMini, avec 1 kΩ entre ce fil et la masse.

**Détection, à l'allumage** : GPIO 5 en entrée avec résistance de tirage interne.

- Niveau bas : fil branché, deux yeux, un par écran. Le GPIO 5 devient ensuite la sortie CS de l'écran 2.
- Niveau haut : fil absent, un visage. Si un deuxième écran est là, il affiche le même visage.

**Rendu** : reprendre les yeux du personnage, agrandis, avec ses couleurs et ses humeurs. Rien à redessiner dans la galerie.

**À vérifier avant de programmer** : la vitesse réelle sur C3 (`ips` et `msImage` dans `/etat`), et l'ordre des broches des écrans avant de dessiner la carte.
