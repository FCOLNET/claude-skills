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
| Logo officiel « NOUMÉA PAS CHER » (hibiscus) | x 7,3–59,3 mm, y 1,8–8,8 mm | version signalétique enseigne APOGOTI (fichier .ai) |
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

## Application mobile (`app/`)
- **Articles** : chargement du CSV articles superviseur (séparateur `;` `,` ou tabulation, UTF-8 ou Windows-1252 détectés).
  Les colonnes sont devinées puis confirmées une fois ; le choix est mémorisé. Prix promo inférieur au prix de vente :
  le prix promo s'affiche en gros et le prix de vente est barré. Données stockées sur le téléphone uniquement.
- **Scanner** : caméra arrière, EAN-13 / EAN-8 / UPC-A. Lecteur natif du navigateur (Android) ou ZXing (iPhone).
  Bip + vibration ; un produit déjà dans la liste n'est pas ajouté deux fois (bouton « +1 étiquette »).
- **Saisie à la main** : code-barres, code article (avec ou sans zéros) ou recherche par mots du libellé.
  Article absent du fichier : fiche libre (libellé, prix, prix barré, EAN, code).
- **Liste** : quantités, modification, nombre de feuilles A4, aperçu puis impression ; proposition de vider après impression.
- **Export / import** de la liste en CSV pour imprimer depuis un PC.
- Fonctionne hors connexion une fois ouverte (service worker) ; la caméra exige une adresse **https**.

## Diffusion en artefact Claude
- Lien : https://claude.ai/artifact/RCUx8PzbpoTNa3hj3MChgz (privé tant que le propriétaire ne le partage pas).
- Dans l'artefact : scan **par photo** (la caméra en direct et l'impression directe y sont bloquées) et
  **PDF A4 vectoriel** téléchargé (capacité `downloads`), aux mêmes cotes que le gabarit.
- Le même `index.html`, hébergé en https, ajoute la visée en continu et l'impression directe.

## Fichier art_superviseur.CSV (vérifié sur l'export réel, 22 655 articles)
- Virgule comme séparateur, Windows-1252, prix au format `190.000`, 50 colonnes.
- Colonnes utilisées : `code`, `libelle`, `codebarre`, `prix_vente`. Les autres (prix de revient, coefficient,
  fournisseurs, stocks) ne sont **pas** conservées par l'application.
- Guillemets internes non doublés (ex. `15,6"-16,2`) : gérés.
- `codebarre` : 5 712 codes internes `999999…` (imprimés en code-barres, validé), quelques codes non numériques
  (`999999E000026`) ignorés, 35 codes à clé invalide (pas de code-barres dessiné, « Code: » à la place).
- `prix_vente` à 0 pour 2 857 articles : signalés au scan, prix à saisir.
- Pas de colonne promo : le prix promo et le prix barré se saisissent dans l'application (« Promo / modifier »).

## Douchette
- Newland HR23 Dorada Bluetooth (NLS-HR2300-BT), mode Bluetooth HID, testée avec succès sur téléphone Android
  et le mode douchette de l'application. Mise en service : `fiche-douchette-HR23.pdf`.

## Points ouverts
- Import d'un fichier promo (validé sur le principe) : en attente d'un exemple d'export.
- Hébergement : Cloudflare Workers (fichiers statiques), https://etiquettes-npc.fcolnet.workers.dev,
  protégé par Cloudflare Access (Zero Trust Free, équipe noumeapascher, production et préversions).
  Mise à jour : redéposer le contenu du dossier `app/` sur le Worker etiquettes-npc.

## Fichiers
- `gabarit-a4.html` : gabarit de validation, à ouvrir dans un navigateur puis imprimer.
- `gabarit-a4-test.pdf` : la même planche en PDF, pour un test d'impression sur papier.
