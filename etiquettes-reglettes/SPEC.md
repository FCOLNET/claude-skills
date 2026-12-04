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
| Découpe | Trait pointillé sur le bord bas de chaque étiquette |
| Impression | À 100 %, sans « ajuster à la page » |

## Contenu d'une étiquette
| Zone | Position | Style |
|---|---|---|
| Logo « NOUMÉA PAS CHER » (hibiscus) | x 9–58 mm, y 2,6–6,6 mm | dégradé orange vers rouge |
| Libellé | x 3,5 mm, y 11–18 mm, 2 lignes max | MAJUSCULES, ~10 pt, réduit si trop long |
| Prix | bord droit à 65,5 mm, y 18,5–25 mm | gras 25,5 pt, rouge brun, **sans décimales**, séparateur de milliers (« 5 490 ») |
| Devise « XPF » | sous le prix, à droite | gras 8 pt |
| Prix barré (promo) | au-dessus du prix, optionnel | 10 pt barré |
| Code-barres EAN-13 + chiffres | bas gauche, si l'EAN existe | x 6,1 mm, y 25 mm, 25,1 × 5,2 mm (module 0,264 mm), chiffres en italique 7,4 pt |
| « Code: » | à la place du code-barres si pas d'EAN | 7,5 pt |
| Code article interne | x 33,3 mm, y 35 mm, 6 chiffres (« 000026 ») | 7,6 pt |

Positions relevées sur la photo et vérifiées par superposition (`comparaison.png`), écart < 0,5 mm.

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
