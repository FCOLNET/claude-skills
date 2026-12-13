# Générateur IDML — prototype

Produit un document InDesign (`.idml`) où chaque produit occupe un bloc déjà posé
en grille : cadre photo, prix, désignation, référence, chacun à sa typographie.
Destiné à être porté en JavaScript dans `studio-planches-vNN.html` une fois le
format validé dans le vrai InDesign.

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

## Ce qui reste à faire

- Lier les photos (cadres `Rectangle` déjà posés, actuellement vides).
- Reprendre la pagination composée dans la table de travail au lieu d'un simple
  remplissage ligne par ligne.
- Porter le tout en JavaScript dans l'outil.
