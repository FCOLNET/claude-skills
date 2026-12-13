# Générateur IDML — prototype

Produit un document InDesign (`.idml`) où chaque produit occupe un bloc déjà posé
en grille : cadre photo, prix, désignation, référence, chacun à sa typographie.
Porté dans l'outil depuis la **V45** (« 🅰 Document InDesign (.idml) » dans le menu de
livraison) : ce dossier garde le prototype Python et, surtout, les trois contrôles de
conformité, qui restent le moyen le plus rapide d'examiner un `.idml` produit par
l'outil sans ouvrir InDesign.

## Pourquoi un squelette

Un IDML est une archive ZIP d'une quinzaine de fichiers XML. Écrire ce format de
mémoire mène à un fichier qu'InDesign refuse d'ouvrir sans dire pourquoi. Le
générateur part donc d'un IDML **réellement produit par InDesign**, reprend ses
ressources telles quelles (designmap, préférences, couleurs, polices, gabarit) et
ne régénère que ce qui dépend des données : les pages, les blocs, les textes et
les trois styles.

Le squelette utilisé est un fichier de test du projet SimpleIDML (BSD) :

    curl -L -o sample.idml \
      https://raw.githubusercontent.com/Starou/SimpleIDML/master/tests/regressiontests/IDML/4-pages.idml

## Utilisation

    python3 -I faire.py                      # écrit planche-contact-NPC.idml
    python3 -I verif.py <fichier.idml>       # contrôles de conformité du paquet
    python3 -I apercu.py <fichier.idml> apercu.html   # redessine la page

`verif.py` contrôle la structure du ZIP (mimetype en première position et non
compressé), la bonne formation de chaque XML, la résolution de toutes les
références croisées (stories, styles, polices, calques), le format de page et le
fait que les cadres tiennent dans la page.

`apercu.py` redessine la page **à partir des coordonnées lues dans le paquet** et
non des variables du générateur : une erreur de grille se voit à l'œil.

## Typographie

Réglée dans `TYPO`, en haut de `idml.py` :

| Partie      | Police                    | Graisse | Corps |
|-------------|---------------------------|---------|-------|
| Prix        | Hiragino Kaku Gothic Std  | W8      | 24    |
| Désignation | Arial                     | Bold    | 8     |
| Référence   | DIN Condensed             | Bold    | 7     |

Le `F` du prix porte le style de caractère `Devise`, en exposant.

## Examiner un fichier produit par l'outil

    python3 -I verif.py  <fichier.idml>
    python3 -I apercu.py <fichier.idml> apercu.html

Le prototype est resté en arrière de l'outil sur deux points — il ne lie pas les photos
et ne lit pas la pagination de la table de travail, que la V45 fait toutes les deux.
Les contrôles, eux, s'appliquent à n'importe quel `.idml`.

## Deux pièges rencontrés

- **Les entrées de dossier.** Un IDML produit par InDesign ne contient que des fichiers,
  chemin complet dans le nom. JSZip ajoute d'office des entrées `Spreads/`, `XML/`… et
  un lecteur qui parcourt l'archive s'arrête en tentant de les analyser comme du XML.
- **GraphicBounds.** Pour une image, `Right` est sa largeur et `Bottom` sa hauteur, en
  points ; l'échelle et la translation sont portées par l'`ItemTransform` de l'`Image`,
  pas du `Rectangle` qui la contient.
