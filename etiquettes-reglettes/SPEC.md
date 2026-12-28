# Hibiscan (ex « Étiquettes manquantes ») – spécification

## Besoin
Les équipes scannent en rayon les produits dont l'étiquette prix manque. L'outil
édite ensuite les étiquettes réglettes correspondantes sur des feuilles A4.

## Nom et identité
L'outil ne fait plus que des étiquettes (ruptures, casse, consultation des stocks) : il s'appelle
**Hibiscan** (hibiscus du logo NPC + scan). Petite phrase : « Bien étiqueté, vite acheté ! ».
- Icône (`app/icon.svg`, PNG 180/192/512) : fond blanc, hibiscus rouge penché dans un viseur
  aux coins multicolores (rouge, orange, jaune, vert), trait laser rouge et petites étincelles.
- En-tête : fond blanc, filet rouge en bas, icône, « Hibiscan » en rouge (#e0301e), phrase en orange.
- Écran du code d'accès : logo NPC, « Hibiscan » et la petite phrase.
- L'adresse etiquettes-npc.fcolnet.workers.dev et le nom du fichier local
  `etiquettes-manquantes.html` ne changent pas (habitudes et liens existants).
- Sur iPhone, le nom sous l'icône de l'écran d'accueil ne change pas tout seul : supprimer
  l'icône et la rajouter (Partager › Sur l'écran d'accueil).

## Format physique : planche A4 prédécoupée (mesurée en magasin)
| Élément | Valeur |
|---|---|
| Planche | A4 portrait, **3 colonnes × 7 rangées = 21 étiquettes** prédécoupées |
| Mesures relevées | 1re prédécoupe horizontale à 39 mm du haut ; dernière à 27 mm du bas ; prédécoupes verticales à 69 et 140 mm du bord gauche |
| Grille retenue | colonnes de **70 mm** (x 0 / 70 / 140) ; rangées de **38,5 mm** à partir de y 0,5 mm (prédécoupes à 39, 77,5 … 270 mm) ; bande de 27 mm en bas non utilisée |
| Marge de sécurité | contenu à ≥ 4,5 mm des bords de chaque étiquette (marge non imprimable des imprimantes, surtout en haut de la 1re rangée) |
| Découpe | Aucun trait imprimé (prédécoupe) |
| Calage | Décalage X/Y réglable dans l'appli (Articles → Calage de l'impression, pas de 0,5 mm, mémorisé par appareil) + feuille de test `feuille-de-test-calage.pdf` à superposer à une planche vierge |
| Impression | À 100 %, sans « ajuster à la page » |

## Contenu d'une étiquette
| Zone | Position | Style |
|---|---|---|
| Logo officiel « NOUMÉA PAS CHER » (hibiscus) | x 13,15–53,45 mm, y 4,3–9,7 mm | version signalétique enseigne APOGOTI (fichier .ai) |
| Libellé | x 4,5 mm, y 11–18 mm, 2 lignes max (1re ligne 37 mm, 2e ligne 30 mm pour passer à côté du rectangle jaune) | MAJUSCULES, ~10 pt, réduit si trop long |
| Rectangle jaune (comme en magasin) | x 35,6–65,8 mm, y 15,8–31,4 mm, coins arrondis 1,2 mm | jaune (255, 214, 0), derrière le prix et « XPF » |
| Prix | bord droit à 64,5 mm, y 18,5–25 mm, 27 mm de large au plus | gras 25,5 pt, rouge brun, **sans décimales**, séparateur de milliers (« 5 490 ») |
| Devise « XPF » | sous le prix, bord droit à 64,6 mm | gras 8,5 pt |
| Prix au kg / au litre | sous le rectangle jaune, bord droit à 65,4 mm, ligne de base 34,3 mm, si une contenance est saisie | 6,5 pt (« 1 720 XPF le litre ») |
| Prix barré (promo) | au-dessus du prix, optionnel | 10 pt barré |
| Code-barres EAN-13 + chiffres | bas gauche, si l'EAN existe | x 6,1 mm, y 25 mm, 25,1 × 5,2 mm (module 0,264 mm), chiffres en italique 7,4 pt |
| « Code: » | à la place du code-barres si pas d'EAN | 7,5 pt |
| Code article interne | x 33,3 mm, y 35 mm, 6 chiffres (« 000026 ») | 7,6 pt |
| Référence fournisseur | même ligne que le code article, bord droit à 65,4 mm, 21 mm au plus (« Réf. FAP90163 ») | 6,5 pt, réduite jusqu'à 5 pt puis tronquée « … » |

Positions relevées sur la photo et vérifiées par superposition (`comparaison.png`), écart < 0,5 mm ;
logo, libellé et « XPF » ensuite rentrés de 1 à 2,5 mm pour la marge de sécurité des planches prédécoupées.

## Données nécessaires par produit
`code_interne`, `ean` (optionnel), `libelle` (2 lignes), `prix`, `prix_barre` (optionnel), `contenance` (optionnelle),
`reference` fournisseur (optionnelle, colonne `reference` des deux exports ; aussi utilisable dans la recherche).

## Affichettes A5 et affiches A4 / A3 (podiums, têtes de gondole)
- Choix du **type d'impression** en fin de scan (onglet Liste) : Réglettes, A5, A4 ou A3, puis Portrait ou Paysage
  (l'orientation choisie est retenue, `er_orient`) ;
  un seul format pour toute la liste, mémorisé sur l'appareil (`er_format`). Ordre d'impression = ordre de scan.
- **A5 portrait** : 2 affichettes côte à côte sur un A4 paysage ; **A5 paysage** : 2 affichettes l'une sous
  l'autre sur un A4 portrait. Papier ordinaire, repères de coupe au milieu, impression à 100 %.
- **A4 et A3** (ajout du 28/12/2026) : une affiche par feuille, même mise en page que l'A5 agrandie à la feuille
  (A4 = A5 × √2, A3 = A5 × 2 : logo, libellé, prix, pied, tout est à l'échelle). PDF au format de la feuille
  (A4 ou A3, portrait ou paysage) ; l'A3 demande une imprimante A3. Fichiers `affiches-A4-…pdf` / `affiches-A3-…pdf`.
- Contenu (sans fond jaune) : logo, filet rouge, libellé en gras centré (3 lignes max en portrait, 2 en paysage),
  en promo pastille rouge « PROMO » + ancien prix barré, prix géant rouge brun + « XPF », prix au kg / au litre
  (« Soit 1 720 XPF le litre ») si une contenance est saisie, pied avec code-barres EAN, code article,
  référence fournisseur et date d'impression.
- Aperçu à l'écran identique au PDF (même dessin, rendu en SVG) ; impression directe possible depuis un PC.

## Prix au kg / au litre
- Saisi par l'équipe dans la fiche article (champ « Contenance » : `500 g`, `1,5 L`, `75 cl`, `4 x 125 g`…),
  jamais déduit automatiquement : le CSV superviseur n'a pas de poids/volume net exploitable, et une quantité
  du libellé peut être la taille du contenant (« CUVETTE 6 L »). Une suggestion tirée du libellé est proposée,
  à confirmer d'un geste.
- Prix au kg / au litre = prix affiché (prix promo s'il y en a un) ÷ contenance, arrondi au franc.
- La contenance est mémorisée par article sur l'appareil (`er_um`) et reprise aux scans suivants ;
  elle est incluse dans l'export / import CSV de la liste (colonne `contenance`).

## Promotions (fichier `promo.xls`)
- Fichier promo exporté du système de caisse, lu directement en `.xls` (Excel 97-2003) par l'appli, sans
  bibliothèque externe (lecteur OLE2/BIFF intégré). Un `.csv` avec les mêmes colonnes est aussi accepté.
- Colonnes lues : `code`, `prixpromo`, `prixnormal`, `datedebut`, `datefin`, `promo` (n° d'opération).
  Le prix de revient (`prixrev`) et les autres colonnes ne sont jamais gardés.
- Lignes gardées : opérations en cours, à venir, ou terminées depuis moins de 30 jours, et seulement si
  prix promo < prix normal. Prix promo = prix normal → traité comme un prix normal (ligne ignorée).
- Règle d'affichage : promo active à la date du jour (la plus récente si plusieurs) → prix promo en grand,
  `prixnormal` du fichier promo barré, pastille PROMO sur l'A5, mot PROMO en rouge (Helvetica gras 12 pt,
  X+4,5 / ligne de base Y+23,3) sur la réglette, dans le blanc entre le libellé et le code-barres. Ni date de fin ni n° d'opération sur l'étiquette
  (la caisse applique la promo automatiquement). Sinon prix normal, sans prix barré.
- Dans l'appli seulement : mention « En promo (op. …) jusqu'au … » au scan, et carte « Promos » en haut de
  l'onglet Liste : « Ajouter » met d'un coup tous les articles d'une opération en cours ou à venir dans la liste,
  au prix promo ; « Prix normal » (opération terminée) les remet au prix du jour pour réimprimer.
- Les promos voyagent dans la base chiffrée diffusée aux équipes (bundle `promos`), comme les articles.

## Étiquettes à refaire (onglet Liste)
- À chaque installation d'une base plus récente (zip déposé, CSV ou fichier promo chargé à la main), l'appli compare
  le prix à afficher aujourd'hui (promo comprise) avant et après, article par article, sur l'appareil :
  « Mise à jour du jj/mm : N prix changés » (hausses / baisses) et « N nouveaux articles » (avec un prix).
  Les changements non traités s'additionnent d'une mise à jour à l'autre (on garde le prix d'origine) ; un article
  revenu à son ancien prix sort de la liste. « Ajouter » les met dans la liste au prix du jour et les retire ;
  « Ignorer » efface tout. Stockage IndexedDB `changes`. Message à l'ouverture après une mise à jour.
- Changements datés, d'aujourd'hui à J+7 : jours de début de promo et lendemains de fin de promo, avec le nombre
  d'articles qui entrent en promo / reviennent au prix normal / changent de promo. « Ajouter » met les étiquettes
  au prix de ce jour-là (impression la veille, pose le matin).
- Chaque ligne a « voir la liste » (code, libellé, ancien → nouveau prix, 300 lignes au plus).
- « Tout ajouter » ou « Choisir… » sur chaque ligne et chaque opération promo : fenêtre à cases à cocher (filtre par
  libellé, code, référence, EAN ; tout cocher / décocher sur les lignes filtrées ; « déjà dans la liste » signalé).
  Seuls les articles cochés d'une mise à jour sortent des « prix changés ».

## Modes : étiquettes, ruptures, consulter (casse retirée pour l'instant)
- **Casse / démarque retirée le 21/12/2026** pour garder l'outil simple : le code reste en place,
  désactivé par `CASSE_ON = false` dans `app/index.html` (repasser à `true` pour la remettre). Un appareil
  resté en mode casse repart en mode étiquettes.
- Sélecteur en haut du Scanner (3 modes) et de la Liste (2 listes). Le mode choisi décide de ce que fait chaque bip
  (douchette, photo, saisie). Couleur du bouton de scan propre au mode. Mémorisé (`er_mode`).
- Étiquettes : inchangé. Consulter : prix (promo comprise) et stock, rien n'est ajouté ; raccourcis + Étiquette / + Rupture (+ Casse si réactivée).
- Ruptures (`er_rupt`) : bip = +1 ; liste avec quantité et stock du magasin. Mail en deux parties : « en stock théorique,
  à remonter de la réserve » et « stock à zéro, à commander ou vérifier ».
- Casse / démarque (`er_casse`, désactivée) : motif choisi avant de biper (Cassé, Abîmé, Périmé (DLC), Vol constaté, Autre ; `er_motif`),
  modifiable par ligne ; valeur au prix de vente du jour (jamais le prix de revient). Mail groupé par motif avec totaux.
- Envoi : `mailto:` (adresse mémorisée par liste, `er_mail_rupt` / `er_mail_casse`), corps texte limité à 6 000 caractères ;
  bouton « Fichier » : CSV (partage du téléphone, sinon téléchargement). Après l'envoi, proposition de vider la liste.

## Stocks par magasin
- Source : export superviseur (`art_superviseur.CSV`), colonnes `code`, `site0` (entrepôt), `site1` à `site7` (magasins :
  1 Alma, 2 Ducos, 3 Conception, 4 MotorPool, 5 Apogoti, 6 Qlatin, 7 Gallieni ; `site7` facultatif).
  Chargé dans Articles › « Mon magasin et les stocks », ou automatiquement si le fichier articles contient ces colonnes.
  `article.CSV` (table article) n'a pas de stock.
- Date du stock = date de modification du fichier ; toujours affichée (« stock théorique au … : il a pu bouger depuis »),
  en rouge au-delà de 36 h. Stocks négatifs affichés à 0.
- Magasin de l'appareil (`er_store`) choisi une fois ; noms des sites modifiables par la direction (`er_sites2`), diffusés.
- Onglet « Stocks » : recherche (libellé, code, référence, code-barres ; douchette acceptée) et tableau article × site
  comme dans le programme de gestion (prix, puis le magasin de l'appareil en jaune, l'entrepôt et les autres magasins ;
  0 laissé vide, négatifs en rouge). Option « seulement les articles en stock quelque part » ; 150 lignes au plus.
  Depuis le mode Consulter : « Voir les stocks de tous les magasins ».
- Les stocks voyagent dans la base chiffrée (bundle `stock` : name, date, names, rows `[code, s0…s7]`, articles sans stock omis).

### Étiquettes et stock du magasin
- Magasin choisi et stocks chargés : chaque article du choix (« Choisir… ») et de la liste d'étiquettes affiche
  « stock N » (vert si > 0, gris sinon).
- Cartes Promos et « Étiquettes à refaire » : le bouton principal devient « Ajouter les N en stock » et ne prend que
  les articles en stock dans le magasin (stock théorique > 0) ; le toast indique combien sont laissés de côté.
  « Choisir… » ouvre la liste avec la case « Seulement les articles en stock à … » cochée (décochable).
- Liste d'étiquettes : bandeau « N articles sans stock à … » avec « Les retirer ».
- Sans magasin choisi ou sans stock chargé : comportement d'avant (« Tout ajouter »).

### Réappro en cours et rayons (ajout du 28/12/2026)
- Lus dans l'export superviseur avec les stocks : `en_cde` (en commande), `en_flottant` (flottant, en mer),
  `en_recept` (en réception à l'entrepôt), `famille` / `libfam`, `sfamille` / `libsfam`. Diffusés dans la base chiffrée
  (`stock.inc` = articles avec une quantité en route, `stock.fams` = sous-familles et leurs codes articles).
  Une base plus ancienne sans ces colonnes : rien ne s'affiche.
- **Consulter / scan** : « 🚚 Réappro en cours : » puis une ligne par état (en réception (à l'entrepôt), flottant (en mer), en commande (chez le fournisseur)) ;
  si le magasin et l'entrepôt sont à zéro sans rien en route : « Aucun réapprovisionnement en cours ».
  Le rayon (famille › sous-famille) s'affiche sous le libellé. Pas de date d'arrivée dans l'export.
- **Ruptures** : chaque état sur la ligne ; le mail classe les articles à zéro par état, puis ceux
  sans commande (à commander ou vérifier) ; le CSV a les colonnes en_commande, flottant, en_reception.
- **Onglet Stocks, rayon par rayon** : deux listes (famille, puis sous-famille) ; sans recherche, le tableau montre
  tout le rayon (400 lignes max), trié par libellé ; avec une recherche, elle se limite au rayon. Colonnes Réception,
  Flottant, Commande. Bouton « Étiquettes du rayon… » : liste à cocher, avec le filtre « Seulement les articles en stock à … ».
- Les 3 états du réappro restent toujours séparés (jamais additionnés à l'écran) : **en réception** = à l'entrepôt,
  **flottant** = en mer, **en commande** = commandé chez le fournisseur. Fiche : une ligne par état ; ruptures : « 🚚 flottant 50 · en commande 72 » ;
  tableau des stocks : 3 colonnes Réception / Flottant / Commande ; mail des ruptures : une rubrique par état le plus avancé
  (en réception, puis flottant, puis en commande), puis « aucune commande en cours » ; CSV : 3 colonnes.

### Photos des articles (ajout du 28/12/2026)
- Source : le dossier des photos (`\\10.10.101.52\SMRC_photo`, une photo par article nommée par son code, ex. 000026.jpg),
  choisi depuis l'onglet Articles sur le PC du bureau (carte « Photos des articles »). L'appli fait des vignettes JPEG de 360 px
  max (qualité 0,7) gardées sur ce PC (base IndexedDB `hibiscan-photos`) ; les fois suivantes, seules les photos nouvelles ou
  modifiées (taille + date) sont traitées ; une photo illisible n'est pas retentée tant qu'elle ne change pas.
  Option cochée par défaut : seulement les articles en stock quelque part ou en route.
  Une seule photo par article : celle à son nom exact, sinon la 1re variante (`000026_1.jpg`, `000026-2.jpg`, `000026 (3).jpg`).
  Le dossier réel compte environ 84 000 fichiers : le navigateur met plusieurs minutes à le lister avant que l'appli ne reçoive
  les fichiers ; ensuite barre de progression (cadence, temps restant), écran maintenu allumé, avertissement si l'on ferme
  l'onglet, bouton Arrêter ; relancer avec le même dossier reprend où l'on en était. Résumé du dernier passage dans la carte.
- « Préparer le paquet photos » produit `hibiscan-photos-site.zip`, à déposer sur un 2e Worker **hibiscan-photos**
  (https://hibiscan-photos.fcolnet.workers.dev/) seulement quand les photos changent : la mise à jour quotidienne de la base
  ne transporte pas les photos. Contenu : `photos.json` (version, paquets et leurs codes), `p/<version>/pN.bin`
  (paquets de 24 photos max, regroupées par sous-famille : « HBP1 » + longueur + index JSON + JPEG), `_headers`
  (CORS ouvert, paquets en cache longue durée), `index.html`. Regroupement nécessaire : 20 000 fichiers max par Worker gratuit.
- Côté équipes : `photos.json` lu au démarrage (gardé pour le hors-ligne), paquets chargés à la demande (vignettes visibles
  seulement), gardés par le service worker (cache `hibiscan-photos`, cache d'abord). Vignette dans la fiche (scan,
  Consulter, ruptures), dans le tableau des stocks et dans les listes à cocher ; toucher la photo l'agrandit.
  Pas de photos dans la version locale (fichier HTML). Les photos ne sont pas protégées par le code d'accès.

### iPhone : impression et PDF
- Sur iPhone, ni le téléchargement d'un fichier ni `window.print()` ne marchent de façon fiable (surtout depuis
  l'icône de l'écran d'accueil). Le bouton « 🖨 Imprimer / PDF » prépare le PDF puis propose « Ouvrir » : le menu
  Partager de l'iPhone s'ouvre (Imprimer, Enregistrer dans Fichiers, Mail). Le bouton « Imprimer » du navigateur
  est masqué. Même chemin pour tous les fichiers (CSV, feuille de calage). Android et PC : inchangés.

## Application mobile (`app/`)
- **Articles** : chargement du CSV articles superviseur (séparateur `;` `,` ou tabulation, UTF-8 ou Windows-1252 détectés).
  Les colonnes sont devinées puis confirmées une fois ; le choix est mémorisé. Prix promo inférieur au prix de vente :
  le prix promo s'affiche en gros et le prix de vente est barré. Données stockées sur le téléphone uniquement.
  Deux exports acceptés : « art_superviseur » (prix_vente) ou l'extraction complète de la table « article » (dbf,
  `article.CSV`, prix = `prixvent1`) ; dans ce cas seuls les articles actifs (`sommeil` = F) sont gardés
  (≈ 22 680 sur 110 000) et `prixsolde` n'est pris comme prix barré que si `solde` = T.
- **Scanner** : caméra arrière, EAN-13 / EAN-8 / UPC-A. Lecteur natif du navigateur (Android) ou ZXing (iPhone).
  Bip + vibration ; un produit déjà dans la liste n'est pas ajouté deux fois (bouton « +1 étiquette »).
- **Saisie à la main** : code-barres, code article (avec ou sans zéros) ou recherche par mots du libellé.
  Article absent du fichier : fiche libre (libellé, prix, prix barré, EAN, code).
- **Liste** : quantités, modification, contenance, type d'impression (réglettes / A5 / A4 / A3, portrait ou
  paysage), nombre de feuilles (A4 ou A3), aperçu puis impression ; proposition de vider après impression.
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
- **QR code sur les réglettes (en attente, à reprendre)** : maquettes dans `maquettes-qr/`.
  Variante 1 = QR 14 mm à la place du code-barres (la plus lisible) ; variante 2 = QR 10,6 mm + EAN resserré
  (module 0,19 mm, lecture plus délicate). QR = adresse + code article (mode alphanumérique, ECC M ; générateur
  qrcode-generator 1.4.4, MIT). À trancher : la caisse bipe-t-elle l'EAN des réglettes ? cible du QR (fiche du site
  NPC ou fiche maison client + espace équipe protégé par le code) ? adresse courte NPC ? Ne pas poser en rayon avant
  que la fiche existe.
- Hébergement : Cloudflare Workers (fichiers statiques), https://etiquettes-npc.fcolnet.workers.dev,
  Mise à jour : redéposer le zip produit par l'appli sur le Worker etiquettes-npc (« New deployment »).
- Accès : écran de code dans l'appli (code partagé fixé par la direction, majuscules/minuscules indifférentes,
  saisi une seule fois par appareil, gardé dans `er_code`). La base articles diffusée (`articles.json` ou
  embarquée) est chiffrée avec ce code (format v2 : PBKDF2-SHA256 250 000 itérations, AES-GCM) ; sans le code,
  seuls les fichiers de l'appli sont lisibles, pas les articles. Cloudflare Access (e-mail @smrc.nc + code
  reçu par mail) n'est plus nécessaire et doit être désactivé une fois cette version déposée.
- Changer le code : saisir le nouveau code dans « Préparer la mise à jour pour les équipes », redéposer le zip ;
  chaque appareil redemande le code au lancement suivant.
- Installation sur téléphone : même lien pour iPhone (Safari › Partager › « Sur l'écran d'accueil ») et Android
  (Chrome › ⋮ › « Ajouter à l'écran d'accueil ») ; icônes PNG (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`).
  Fiche équipes avec QR code : `fiche-installation-telephone.pdf`.
- Base articles livrée avec l'appli : `articles.json` à côté de `index.html` sur le site (ou embarquée dans
  `etiquettes-manquantes.html`), colonnes code, ean, lib, lib2, prix, promo, ref uniquement. Au lancement, l'appli
  l'installe si elle est plus récente que la base de l'appareil (la plus récente l'emporte, y compris un CSV chargé à la main).
- Diffusion d'une mise à jour des prix : Articles → charger le nouveau CSV → « Préparer la mise à jour pour les
  équipes » (depuis la version en ligne) → télécharge `etiquettes-npc-site.zip` (à déposer sur Cloudflare) et
  `etiquettes-manquantes.html` (version locale avec articles).
- Les données articles ne sont jamais versionnées : `app/articles.json` est ignoré par git, et la version
  `etiquettes-manquantes.html` du dépôt est livrée sans articles.

## Fichiers
- `gabarit-a4.html` : gabarit de validation, à ouvrir dans un navigateur puis imprimer.
- `gabarit-a4-test.pdf` : la même planche en PDF, pour un test d'impression sur papier.
