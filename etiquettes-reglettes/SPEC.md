# Étiquettes réglettes manquantes – spécification du format

## Besoin
Les équipes scannent en rayon les produits dont l'étiquette prix manque. L'outil
édite ensuite les étiquettes réglettes correspondantes sur des feuilles A4.

## Format physique (relevé sur le modèle existant)
| Élément | Valeur |
|---|---|
| Étiquette | **70 mm × 39 mm** |
| Planche | A4 portrait, **3 colonnes × 7 rangées = 21 étiquettes** |
| Occupation | 3 × 70 = 210 mm (pleine largeur) ; 7 × 39 = 273 mm, soit 12 mm de marge en haut et en bas |
| Découpe | Trait pointillé en bas de chaque étiquette |
| Impression | À 100 %, sans « ajuster à la page » |

## Contenu d'une étiquette
| Zone | Position | Style |
|---|---|---|
| Logo « NOUMÉA PAS CHER » (hibiscus) | haut, ~7 mm du bord gauche | dégradé orange vers rouge |
| Libellé | gauche, 2 lignes max | MAJUSCULES, ~10 pt, réduit si trop long |
| Prix | droite, centre | gras ~25 pt, rouge brun, **sans décimales**, séparateur de milliers (« 5 490 ») |
| Devise « XPF » | sous le prix, à droite | gras 8 pt |
| Prix barré (promo) | au-dessus du prix, optionnel | 10 pt barré |
| Code-barres EAN-13 + chiffres | bas gauche, si l'EAN existe | ~25,7 mm × 6 mm, chiffres en italique |
| « Code: » | à la place du code-barres si pas d'EAN | 7,5 pt |
| Code article interne | bas, 6 chiffres (« 000026 ») | 6,5 pt |

## Données nécessaires par produit
`code_interne`, `ean` (optionnel), `libelle` (2 lignes), `prix`, `prix_barre` (optionnel).

## Points ouverts
- Fichier officiel du logo (l'actuel est une reproduction approximative).
- Mode de scan : caméra du téléphone, douchette ou terminal portable.
- Source des prix : export caisse ou ERP (format, fréquence de mise à jour).
- Support : application web sur téléphone, utilisable hors connexion ?

## Fichiers
- `gabarit-a4.html` : gabarit de validation, à ouvrir dans un navigateur puis imprimer.
- `gabarit-a4-test.pdf` : la même planche en PDF, pour un test d'impression sur papier.
