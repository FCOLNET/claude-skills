# Studio Planches Contacts

Outil autonome (un seul fichier HTML) de fabrication des planches contacts catalogue :
structure depuis un export Excel, appariement des photos, édition en place, exports
PDF / HTML / Excel / dossier prod HD.

## Fichiers

| Fichier | Rôle |
|---|---|
| `studio-planches-v50.html` | **version courante**, à utiliser |
| `studio-planches-v11.html` | version d'origine, conservée comme référence |
| `CHANGELOG.md` | ce qui a changé et pourquoi, version par version |
| `test/` | vérifications automatisées (Chromium headless) |
| `indesign/` | prototype du générateur IDML et ses contrôles de conformité |
| `apercu-catalogue-web.png` | rendu du catalogue web généré, sur données d'exemple |

Les versions 12 à 19 ont été retirées de l'arborescence ; elles restent accessibles dans
l'historique git.

## Chaîne d'utilisation

1. **Base articles** — charger l'export complet (tous rayons), avec la colonne
   « Réf. fournisseur » si elle existe. Mémorisée entre les sessions ; la recharger
   pour actualiser les prix.
2. **Structure** — téléverser le fichier de définition des planches. Vérifier la
   correspondance des colonnes, dont « Chemin photo » et « Quantité dispo » si le
   fichier les contient. Pour l'export caisse NPC, la quantité est la colonne
   **`conso`** : elle vaut la somme des stocks des huit sites. Elle s'affiche sur la
   vignette sous le prix — ambre sous 10, rouge à zéro — et part dans les planches
   HTML, le PDF, l'Excel et la fusion InDesign, mais jamais dans le catalogue web.
3. **Photos** — si elles sont sur un partage réseau, utiliser
   « 📋 Copier les N photos en local » : le navigateur se fige à lister un dossier de
   plusieurs milliers de fichiers, il faut donc lui présenter un petit dossier local.
   Si le fichier de planches ne donne pas les chemins, indiquer une fois le dossier
   source dans le champ prévu — le texte grisé n'est qu'un exemple, et le dossier de la
   maison se prend en un clic juste en dessous. Puis sélectionner le dossier local créé.
   **Le bouton d'import change de nom selon le navigateur** : « 🎯 Chercher les photos »
   là où la recherche ciblée existe (Chrome, Edge), où « 📁 Tout charger » devient le
   recours ; « 📁 Dossier photos » ailleurs. Les textes de l'outil nomment toujours
   celui qui est réellement à l'écran.
   **Plusieurs dossiers** (un serveur en basse définition, un disque externe en haute
   résolution) : « 🎯 Chercher les photos » mémorise chaque dossier désigné — nommé,
   marquable 💎 haute résolution, huit au plus — et le repropose d'un clic la session
   suivante, une autorisation suffisant à le rouvrir. Quand des photos sont déjà posées,
   le réglage **Automatique** décide avec la nature de la source : une source 💎 les
   remplace — c'est le passage en haute résolution — une source ordinaire les conserve et
   ne sert que les références encore vides. « Les garder » et « Les remplacer » restent
   disponibles et gardent le dernier mot.
   **Formats** : pour une même référence l'outil retient le **PSD**, sinon l'**EPS**,
   sinon le **PNG**, sinon le **JPEG**. C'est ce fichier-là qui part dans le dossier prod
   HD et dans la fusion — InDesign place un PSD avec ses calques et son détourage. La
   vignette, elle, vient d'un fichier voisin décodable ou, à défaut, de la miniature
   contenue dans le PSD ; un EPS seul n'a pas d'aperçu et la carte l'indique.
4. **Contrôle des fonds** — « 🔍 Fonds photo » classe les visuels en détouré / uni /
   varié et indique la direction graphique atteignable. À faire avant d'arrêter la
   direction artistique.
5. **Table de travail** — « 🗂 Table de travail » : réorganiser la sélection par
   glisser-déposer, tester les voisinages page par page, écarter en réserve
   (récupérable). Trois états : placé, vivier (à poser), réserve (écarté).
   Pour composer de zéro : « ↥ Tout au vivier », puis « ➕ Page » et on dépose.
   « ➕ Article » ajoute une référence à une page donnée ; ✕ met en réserve, 🗑 supprime.
   Le déplacement se fait au doigt ou à la souris, sans dépendre du glisser-déposer du
   navigateur : la fenêtre défile toute seule quand on approche le haut ou le bas, donc
   une page hors écran reste atteignable. Et quand le départ et l'arrivée sont trop
   éloignés pour un geste, **⇄** sur la vignette — ou sur l'en-tête d'une page — nomme la
   destination dans une liste : un clic suffit.
   **🧪 Test du glisser** sert quand le geste ne répond pas : il compte ce que le
   navigateur transmet réellement, rend un verdict en clair et copie le compte rendu.
   Le nombre de produits par page est un **repère**, pas une limite : une page peut en
   compter 10 pour un repère de 9, le compteur passe en ambre. « ⇢ Caler la pagination »
   attribue à la planche le nombre de pages réellement composées.
   Libellé et prix se saisissent directement sur la vignette.
   C'est là que la sélection large devient la sélection finale — **et la pagination
   composée ici est celle qui sort** : fusion InDesign, Excel, dossier prod HD et
   catalogue web reprennent l'ordre et le découpage en pages tels qu'ils ont été calés.
6. **Calage éditorial** — renseigner le nombre de pages de chaque planche et le nombre de
   produits par page : la jauge dit si la sélection tient. Marquer les héros de chaque
   page d'un clic sur le niveau de la vignette.
7. **Livraison** — « ✅ Livrer », ou « ✅ Valider et livrer » depuis la table de travail :
   contrôle avant départ (vivier non placé, visuels et prix manquants, pagination), puis
   les livrables rangés par destinataire.
8. **Exports** — PDF pour validation, dossier prod HD pour l'imprimeur, Excel pour le
   récapitulatif, HTML pour diffusion. Le dossier prod HD range les photos par page —
   `PLANCHES_PHOTOS_PAR_PAGE/<Planche>/Page 02/03_b3.jpg`, le rang en préfixe — et
   l'Excel porte les colonnes *Page catalogue*, *Page dans planche*, *Rang dans page*.
9. **Catalogue web** — « 🛍 Catalogue web » produit le catalogue marchand, au choix en
   fichier unique (visuels incorporés, rien à décompresser) ou en dossier
   `index.html` + `images/` pour une mise en ligne. Imprimable en PDF (Ctrl+P).
   Une archive doit être décompressée avant d'ouvrir la page, sinon les visuels
   manquent — le catalogue le signale lui-même.
10. **Maquette** — deux voies vers InDesign :
   - bouton « ⧉ Copier » sur la vignette, puis Ctrl+V dans Word, InDesign ou PowerPoint —
     méthode fiable, vérifiée de bout en bout ; le glisser-déposer d'une photo est laissé
     au comportement natif du navigateur et transmet la copie d'affichage ;
   - « 🧩 Fusion InDesign » produit un dossier autonome — fichier de fusion, photos et
     mode d'emploi — à transmettre à la personne qui fait la maquette. Les chemins y
     sont relatifs : elle décompresse où elle veut, sans accès au serveur. Les colonnes
     `PageCatalogue`, `PageDansPlanche` et `PositionDansPage` lui donnent la pagination
     composée dans la table de travail ;
   - « 🅰 Document InDesign (.idml) » produit un **document InDesign complet** : un bloc
     par produit, déjà à la bonne typographie et déjà lié à sa photo, aux pages de la
     table de travail. C'est la voie à prendre quand la maquette est composée à la main :
     la fusion ne transporte pas la mise en forme, un IDML si. Le document et le dossier
     `Images` doivent rester côte à côte, les liens étant relatifs. Polices, corps et
     nombre de colonnes sont réglables dans la fenêtre de génération.

## Vérifications

```bash
cd test
npm i playwright-core
node verif-v50.mjs ../studio-planches-v50.html node_modules/xlsx/dist/xlsx.full.min.js node_modules/jszip/dist/jszip.min.js
```

Chaque fichier `verif-*.mjs` couvre les correctifs de la version correspondante et
s'exécute sur la version courante — ils servent de tests de non-régression cumulés.
Chromium est cherché automatiquement (`chrome.mjs`) : dans `/opt/pw-browsers`, dans le
cache Playwright, puis parmi les navigateurs du système. La variable `CHROME` force un
chemin précis. Tout argument placé après le fichier de l'outil est injecté dans la page :
c'est ainsi qu'on fournit `xlsx` et `jszip` en local, les CDN n'étant pas joignables hors
ligne.

## Plusieurs projets

Bouton **📁 Projets** : chaque catalogue porte un nom et son propre emplacement en
mémoire. On bascule de l'un à l'autre, on renomme, on crée, on retire de la mémoire.
Le projet en cours est mémorisé avant tout changement.

Mettre un projet de côté et en commencer un autre :

1. **📁 Projets → ➕ Nouveau projet**, on lui donne un nom. L'ancien est rangé tout seul.
2. On travaille sur le nouveau.
3. **📁 Projets → Ouvrir** sur l'ancien pour y revenir.

Pour une mise de côté longue, ou un changement de machine, doubler par un
**💾 Sauvegarder** : la mémoire du navigateur peut être vidée, pas un fichier.

## Sauvegarde et reprise

- **💾 Sauvegarder** produit un `projet-planches-<date>.json` : fichier de travail, à
  rouvrir avec **📂 Ouvrir projet** dans l'outil lui-même. Aucun autre logiciel ne
  l'exploite.
- Il contient planches, pages composées, vivier, réserve, niveaux, prix édités, photos et
  base articles — la reprise sur une autre machine ne demande pas le dossier photos.
- Le rouvrir avec une version **antérieure** à celle qui l'a écrit fait perdre ce que
  cette version ignore ; depuis la V36 l'outil prévient et nomme ce qui est en jeu.
- Une barre de reprise apparaît au démarrage : c'est la sauvegarde automatique en
  IndexedDB, indépendante du `.json`.

## Contraintes connues

- **Chemins réseau.** Un navigateur affiche une image `\\serveur\...` mais ne peut pas
  lire ses octets (`fetch` : TypeError) ni la traiter dans un canvas (SecurityError).
  Or le canvas conditionne le PDF, l'export HTML, le dossier prod HD et la sauvegarde.
  Les photos doivent donc être importées, pas seulement référencées.
- **Quatre CDN** (`xlsx`, `jszip`, `jspdf`, Google Fonts). Hors ligne ou derrière un
  filtrage réseau, la page s'ouvre mais l'import Excel échoue sans message. À embarquer
  dans le fichier si l'outil doit tourner en magasin.
- **Polices InDesign.** Le document nomme les polices ; il ne les embarque pas. Si
  « Hiragino Kaku Gothic Std » ou « DIN Condensed » ne sont pas installées sur le poste
  qui ouvre le fichier, InDesign les signale manquantes. Les noms sont modifiables dans
  la fenêtre de génération.
- **PSD et EPS ne s'affichent pas.** Aucun navigateur ne sait les décoder. L'outil les
  retient comme fichiers de production et fabrique l'aperçu autrement — fichier voisin, ou
  miniature interne du PSD. Un EPS sans voisin décodable n'aura donc pas de vignette, pas
  plus qu'un PSD enregistré sans aperçu (décocher « Aperçus d'image » dans Photoshop) ;
  le fichier part quand même dans les livrables.
- **Aucun chemin en dur.** Un navigateur ne peut pas ouvrir `D:\\PHOTOS NPC` par son
  chemin : le dossier doit avoir été désigné dans une fenêtre de sélection. C'est la
  raison d'être des sources mémorisées, qui ramènent ce geste à un clic d'autorisation.
  La mémorisation repose sur le stockage des handles en IndexedDB ; un navigateur qui
  les refuse le signale, et il faut alors redésigner le dossier à chaque session.
- **`parseRemise` devine** : un nombre ≤ 100 sans devise est lu comme un pourcentage.
  Une remise saisie « 50 F » s'imprime « -50 % ».
- **Navigateurs qui s'interposent.** Un navigateur « agent » ou une extension qui pilote
  la page peut retenir les événements d'entrée. La prise est posée en phase de capture et
  double d'un filet souris, mais si le navigateur ne transmet rien, aucune page n'y peut
  rien : « 🧪 Test du glisser » le dit, et Chrome ou Edge résout le cas.
