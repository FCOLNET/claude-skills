# Studio Planches Contacts — journal des versions

## V50 — l'outil n'envoie plus vers un bouton qui n'est pas à l'écran

Signalé à l'usage : « il n'y a plus le *Dossier photos* dans l'outil ».

Il n'avait pas disparu : il avait été **renommé**, et l'outil ne le disait nulle part.
Depuis la V16, le bouton d'import change de nom selon le navigateur.

| navigateur | bouton principal | second bouton |
|---|---|---|
| Chrome, Edge (recherche ciblée disponible) | **🎯 Chercher les photos** | 📁 Tout charger |
| les autres | **📁 Dossier photos** | — |

Le renommage est justifié : sur un partage réseau, la recherche ciblée va chercher les
seules photos des références, là où le chargement complet fait lire au navigateur la
liste entière du dossier — ce qui le fige. Ce qui ne l'était pas, c'est que **trois
textes de l'outil continuaient de nommer « 📁 Dossier photos » en dur** : l'étape 4 de la
fenêtre de commande, l'encart de récupération des photos, et le message « charge d'abord
les photos ». Sous Chrome — le cas de tout le monde ici — ils envoyaient vers un bouton
absent de l'écran.

Ce n'est pas une coquille. Quelqu'un qui cherche un bouton qu'on lui nomme et ne le
trouve pas en conclut que l'outil a perdu une fonction, et s'arrête là.

Le nom du bouton se **demande** désormais (`nomImport()`) au lieu de s'écrire en dur, et
un contrôle vérifie qu'aucun message ne recommence : seules trois lignes du fichier ont
le droit de porter ce texte, et le contrôle les nomme une par une. La notice explique
enfin à quoi sert chacun des deux boutons, et sous quel nom on les trouve.

12 contrôles dédiés, qui lisent le texte **réellement affiché**, dans les deux
navigateurs, en retirant puis en rendant `showDirectoryPicker`.

Régression complète : 315 contrôles, 28 suites.

## V49 — « remplacer » ne veut pas dire la même chose selon la source

Précision venue de l'usage : le serveur `\\10.10.101.52\SMRC_photo` ne contient pas la
même chose que le disque `D:\PHOTOS NPC`. Le disque porte les photos retouchées — PSD,
EPS. Le serveur porte en plus **tout ce qui n'a jamais été retouché**, au mieux en JPEG.
La responsable communication y prend le JPEG, le retravaille, et verse le résultat sur
son disque.

Le travail se fait donc en deux temps : **d'abord le disque, ensuite le serveur pour
combler les trous**. Et c'est précisément là que l'outil piégeait.

Le mode par défaut était **« remplacer »**, et il se choisissait *avant* de désigner la
source. Le second import, celui du serveur, écrasait donc les PSD du disque par des JPEG
bruts — en un clic, sans un mot. La dégradation que la V46 avait été écrite pour
supprimer, réintroduite par le sens inverse du même geste.

Un réglage qui ne connaît pas la source ne peut pas être juste : « remplacer » est le bon
choix en venant du disque 💎, le mauvais en venant du serveur. Le mode par défaut est donc
**« Automatique »**, et il se résout **au moment du clic**, avec la nature de la source :

| source choisie | ce que deviennent les photos déjà posées |
|---|---|
| 💎 marquée haute résolution | remplacées — c'est le passage en haute résolution |
| 📁 ordinaire | conservées ; seules les références encore vides sont servies |

Les deux réglages explicites restent là et gardent le dernier mot, pour les cas où l'on
sait mieux que la règle : « Les garder » même depuis le disque, « Les remplacer » même
depuis un dossier ordinaire.

La case « 💎 haute résolution » de la voie classique joue le même rôle pour un dossier
désigné à l'instant : cochée, il remplace ; décochée, il complète.

11 contrôles dédiés, qui font le trajet complet depuis la fenêtre — c'est le seul moyen de
prouver que le réglage est relu au moment du clic et non figé à l'ouverture.

**Au passage, un contrôle réparé.** « sauvegarde auto plus rapide qu'avant » comparait deux
mesures arrondies à la milliseconde, toutes deux entre 1 et 3 ms : il flanchait au hasard,
« 2 ms contre 2 ms ». Mesuré cinq fois, médiane, décimales gardées, l'écart réel apparaît —
**0,1 ms contre 1,2 ms**. La mesure unique était noyée dans le réchauffement du premier
appel. Un contrôle qui échoue au hasard use la confiance dans toute la suite ; celui-ci
affirme maintenant ce qu'il peut prouver : jamais plus lent.

Régression complète : 303 contrôles, 27 suites.

## V48 — un champ vide doit se voir vide

Signalé à l'usage, et ce n'était pas une panne : tout le code marchait.

Le champ « Dossier des photos sur le serveur » affichait en gris clair, à titre
d'exemple, un chemin complet et plausible — l'adresse réelle du serveur de la maison,
`\\10.10.101.52\SMRC_photo`. Rien à l'écran ne distinguait ce texte grisé d'une valeur
enregistrée. On lisait donc le bon chemin, on cliquait sur « Copier les 73 photos en
local », et une fenêtre modale venait **recouvrir le champ** pour réclamer le chemin
qu'on croyait justement y lire — en le redonnant en exemple, mot pour mot.

Un exemple qui ressemble à une réponse n'est pas un exemple, c'est un piège. Trois
changements :

- **Le texte grisé s'annonce comme tel** : `exemple : \\serveur\dossier-photos`. Une
  forme, plus une adresse. Impossible de la confondre avec une valeur enregistrée.
- **Le dossier habituel se prend en un clic**, juste sous le champ. Il reste proposé,
  jamais imposé : un chemin faux ne provoquerait aucune erreur visible — la copie
  recopierait zéro fichier et la planche resterait vide — donc c'est un geste de la
  personne qui l'engage, pas un préremplissage. Le raccourci disparaît dès que le champ
  est rempli, pour ne pas inviter à écraser une saisie volontaire.
- **Le message reste à côté du champ**, en rouge, au lieu d'une fenêtre qui le masque.
  Et il nomme le malentendu plutôt que de répéter l'ordre incompris : « Ce champ est
  vide : le chemin en gris clair n'est qu'un exemple, pas une valeur enregistrée. »

Au passage, un défaut voisin : l'encart refuse de se reconstruire tant que le focus est
dedans — à raison, pour ne pas effacer une saisie en cours. Mais le signalement place
justement le focus dans le champ ; cliquer le raccourci ensuite remplissait le champ
sans rafraîchir l'encart, et le raccourci restait affiché comme si le clic n'avait rien
fait. Le raccourci rend donc la main avant de reconstruire.

Quand le fichier de planches donne lui-même des chemins photo, rien ne change : le champ
est prérempli avec le premier dossier trouvé, et aucun raccourci ne vient le concurrencer.

23 contrôles dédiés, portant sur ce qui se voit — le texte grisé, la présence du
raccourci, l'absence de fenêtre modale, le message et sa place. Régression complète :
292 contrôles, 26 suites.

## V47 — le bon format part chez InDesign, et la vignette existe quand même

La photothèque contient le même produit en PSD, EPS, PNG et JPEG. L'ordre imposé par la
responsable communication est **PSD > EPS > PNG > JPEG** : le premier qui existe, le JPEG
en dernier recours. C'est le bon ordre, et pas seulement pour la qualité — InDesign place
un PSD nativement, avec ses calques, sa transparence et son détourage.

Jusqu'ici l'outil ignorait purement et simplement les PSD et les EPS : ils étaient filtrés
à l'import, aux trois endroits où un nom de fichier est examiné.

**La difficulté n'est pas la priorité, c'est la conséquence.** Aucun navigateur ne sait
décoder un PSD ni un EPS. Or la vignette, la planche PDF, la planche HTML et le catalogue
web décodent tous. Retenir le PSD et s'arrêter là aurait vidé la planche de contacts de
son contenu. L'outil tient donc **deux fichiers par référence** :

| | fichier | destination |
|---|---|---|
| Production | PSD → EPS → PNG → JPEG | le dossier prod HD, la fusion, demain le lien IDML |
| Aperçu | le meilleur fichier décodable | vignette, PDF, planche HTML, catalogue web |

L'aperçu vient d'un fichier voisin quand le dossier en contient un — un JPEG de 900 px
vaut mieux qu'une miniature. Sinon il est **extrait du PSD lui-même** : Photoshop y range
une miniature JPEG dans la ressource image 1036, et le lecteur ajouté ici la sort sans
décoder l'image, en lisant seulement l'en-tête et les blocs de ressources. Un EPS seul
n'a pas d'aperçu possible — sa vignette interne est une TIFF ou une WMF — et la carte le
dit au lieu de ressembler à une photo manquante.

Le même lecteur donne les dimensions et la résolution du PSD, et le `%%BoundingBox` de
l'EPS donne la taille en points. C'est ce qui permettra, à la version suivante, de poser
un cadre InDesign à la bonne échelle autour d'un fichier que le navigateur n'ouvre pas.

**Le coût de la priorité, et comment il a été ramené.** Savoir si un PSD existe avant de
se contenter d'un JPEG oblige à interroger le partage pour plusieurs extensions. Le
premier jet faisait passer la recherche ciblée de 6 à 42 interrogations pour cinq
références — sur 483 références d'un partage réseau, c'est précisément ce que cette
recherche avait été écrite pour éviter. L'outil apprend donc **quelles extensions existent
réellement dans ce dossier**, et ne sonde plus que celles-là.

Cet apprentissage a d'abord été écrit sur **une seule** référence, et c'était un défaut
grave, trouvé avant la livraison : un vieux produit n'existant qu'en JPEG et placé en tête
de planche suffisait à faire conclure « ce dossier ne contient que des JPEG », donc à
**ignorer tous les PSD du dossier, sans aucun message**. L'import réussissait et livrait
les mauvais fichiers — le pire des cas, puisque rien ne le signalait.

Trois choses le rendent impossible maintenant :

- la palette s'apprend sur **plusieurs références**, jamais sur une seule ;
- un **filet par référence** : si aucun candidat de la palette ne répond, cette
  référence-là est cherchée dans tous les formats, et ce qu'elle révèle élargit la palette ;
- on ne sonde que les formats **meilleurs** que le meilleur déjà trouvé. Les manquer serait
  silencieux ; en manquer un moins bon ne coûte rien, le filet le rattrape. Un PSD trouvé
  arrête l'apprentissage : rien ne peut faire mieux.

Coût : 30 interrogations pour cinq références, dont un apprentissage unique. Le coût par
référence suivante reste d'une interrogation ou deux — et c'est ce coût marginal que le
contrôle mesure désormais, plutôt qu'un total qui mélange les deux. Sur 483 références,
l'apprentissage se dilue : une trentaine d'interrogations en tête, puis le même rythme
qu'avant.

19 contrôles dédiés, dont des PSD fabriqués octet par octet — en-tête, ressource de
résolution, miniature JPEG réelle — parce qu'un fichier factice se serait laissé lire trop
facilement, et deux contrôles permanents qui rejouent exactement le défaut ci-dessus.
Régression complète : 269 contrôles, 25 suites.

**Reste pour la suite :** l'export IDML ré-encode encore les photos en JPEG. Tant qu'il le
fait, c'est un JPEG qui arrive dans InDesign, et la priorité PSD ne sert que le dossier
prod HD et la fusion.

## V46 — plusieurs dossiers de photos, et le droit de repasser par-dessus

Les photos importées arrivaient en résolution insuffisante, et la responsable
communication devait tout réimporter depuis son disque externe `D:\PHOTOS NPC`.

**Première chose à écarter : l'outil ne dégrade pas les photos à l'import.**
`matchedFiles[code]` garde le fichier d'origine — c'est lui que « 🗂 Dossier prod HD » et
la fusion HD écrivent — et seule la copie d'affichage est ramenée à `CACHE_MAX_DIM`. Si
les photos importées sont médiocres, c'est que le dossier parcouru contient des fichiers
médiocres. Le problème n'était donc pas la qualité de l'import, mais l'accès au bon
dossier.

**Le vrai défaut était ailleurs, et il était coûteux.** L'import *sautait* toute
référence qui avait déjà une photo (`if (hit && !matchedFiles[hit.code])`). Repasser le
disque haute résolution par-dessus un import réseau ne changeait donc **rien du tout** :
il fallait repartir d'une planche vide, ce qui est exactement le temps perdu signalé.
« 🎯 Chercher les photos » demande maintenant, quand des photos sont déjà posées, s'il
faut **compléter** les références sans photo ou **remplacer** celles déjà posées. Le
second choix repasse une planche entière en haute résolution sans la refaire. La question
vaut pour les trois voies d'import — recherche ciblée, chargement complet, dépôt de
fichiers sur la page.

**Les sources sont mémorisées.** Aucune API ne permet à un navigateur d'ouvrir
`D:\PHOTOS NPC` par son chemin, et c'est voulu : le dossier doit avoir été désigné dans
une fenêtre de sélection. Mais le handle rendu par `showDirectoryPicker` se range dans
IndexedDB et survit aux sessions — au retour, une seule autorisation à cliquer. L'outil
retient donc jusqu'à huit dossiers, nommés et marquables 💎 haute résolution, et les
repropose d'un clic. Un dossier devenu inaccessible — disque débranché, dossier déplacé —
est signalé comme tel au lieu de lancer un import qui ne trouverait rien, et un
navigateur incapable de mémoriser un handle le dit une fois plutôt que d'oublier en
silence.

**Deux corrections au passage.** Une photo fraîchement importée par-dessus un projet
repris était encore comptée comme « version allégée » par `isHD()`, ce qui faisait
avertir à tort avant un export imprimeur. Et le bouton de recherche ciblée était câblé
par `addEventListener('click', targetedImport)`, qui lui transmettait l'évènement clic en
premier argument — sans effet jusqu'ici, mais le premier argument est désormais le
dossier à parcourir.

16 contrôles dédiés, dont l'écrasement effectif du fichier retenu, le doublon « (1) » qui
ne doit pas prendre la place de la photo principale, et la permission qui n'est pas
redemandée quand elle est déjà accordée. Régression complète : 249 contrôles, 24 suites.

## V45 — un vrai document InDesign, pas un fichier de données

La responsable communication compose chaque bloc à la main : elle retape le prix, la
désignation et la référence, puis réapplique trois typographies. La fusion de données
ne pouvait pas l'en dispenser, et c'est une propriété du format, pas un manque de
l'outil : **le fichier de fusion est du texte nu, la mise en forme vient du gabarit
InDesign**. Une fusion ne fait donc gagner que la frappe.

Un IDML, lui, *est* un document InDesign. « 🅰 Document InDesign (.idml) » produit un
dossier à transmettre : un bloc par produit — cadre photo, prix, désignation, référence —
**déjà habillé et déjà lié à sa photo**, aux pages composées dans la table de travail.
Il ne reste qu'à déplacer.

**La typographie.** Prix en Hiragino Kaku Gothic Std W8 corps 24, le `F` en exposant via
un style de caractère ; désignation en Arial Bold corps 8, affichée en capitales par le
style et non dans la donnée ; référence en DIN Condensed corps 7, zéro de tête conservé.
Le prix s'écrit `1690F` — ni espace de milliers, ni espace avant la devise. Les trois
réglages sont modifiables dans l'outil et retenus d'une session à l'autre ; les styles
sont chaînés, donc la touche Entrée fait passer du prix à la désignation puis à la
référence. Modifier un style modifie tout le document.

**La grille** suit le nombre de produits réellement posés sur la page : le découpage
retenu est celui qui laisse le moins de cases vides au dernier rang. Le bloc est
plafonné et ne s'étire pas pour remplir la page — trois produits ne doivent pas donner
trois cadres d'une demi-page de haut.

**Les photos** sont liées par des chemins relatifs, le document et le dossier `Images`
voyageant ensemble. Elles sont ré-encodées à 1600 px : le canvas produit un JPEG sans
métadonnée de résolution ni rotation EXIF, ce qui rend le calcul d'échelle fiable. Chaque
image est **ajustée sans recadrage** — rien d'un produit ne doit être coupé. Pour
l'impression finale, le dossier prod HD reste la source.

**Comment le format a été obtenu.** Un IDML est une archive de quinze fichiers XML qui se
référencent les uns les autres ; écrit de mémoire, il donne un fichier qu'InDesign refuse
d'ouvrir sans dire pourquoi. Les ressources — designmap, préférences, nuancier, gabarit —
sont donc reprises telles quelles d'un IDML réellement produit par InDesign et embarquées
dans la page ; seuls les pages, les cadres, les textes et les styles sont régénérés. Un
prototype a été soumis à la responsable communication avant le portage : **le fichier
s'ouvre et les polices tombent juste**.

Deux défauts trouvés par la mesure, pas par la relecture. Un prix sans chiffre — « — »,
une cellule vide — ressortait « 0F », parce que le lecteur de nombre ne trouvait rien et
renvoyait zéro. Et JSZip ajoutait dans l'archive des entrées de dossier qu'InDesign
n'écrit jamais : une bibliothèque IDML tierce s'y arrêtait en tentant d'analyser
« Spreads/ » comme un XML.

**Vérifications.** Dix-neuf contrôles sur la V45, dont la relecture du paquet depuis
l'archive produite et non depuis les variables du générateur. Au passage, les suites
cherchent désormais Chromium au lieu de coder son chemin en dur : le numéro de version du
navigateur change avec la machine, et toutes tombaient d'un coup — en silence, un
lancement raté ne produisant aucun contrôle en échec, seulement aucun contrôle.

## V44 — la quantité disponible sur la planche

La planche contact disait quoi et à quel prix, jamais **combien il en reste**. Or c'est
ce qui décide si une référence mérite une pleine page, une vignette, ou pas de place du
tout. La quantité disponible est maintenant lue dans le fichier source et portée de la
vignette jusqu'aux livrables.

**D'où vient le chiffre.** Une ligne « Quantité dispo » s'ajoute aux deux écrans de
correspondance des colonnes — celui des planches et celui de la base articles. La
détection propose d'abord **`conso`**, la colonne consolidée de l'export caisse NPC :
vérifié ligne à ligne sur l'export complet (43 411 références), elle vaut exactement la
somme des stocks des huit sites. Suivent les noms usuels : *stock dispo*, *quantité*,
*qté*, *disponible*. Une colonne vide, un tiret ou un texte ne valent pas zéro : ils
valent « non renseigné », et rien ne s'affiche.

**Où il apparaît.** Sur la vignette de la planche et sur celle de la table de travail,
sous le prix, séparé par un filet — une donnée de gestion ne doit jamais concurrencer le
prix à l'œil. Trois états : au-delà de 10, la couleur de l'outil ; **moins de 10 en
ambre** (une page ne tiendra pas la semaine) ; **zéro en rouge**.

**Où il part.** Planches HTML, PDF (aligné à droite sur la ligne du code, la seule ligne
courte de la carte), Excel — colonne *Quantité dispo* en **nombre**, donc triable et
filtrable — et fusion InDesign, colonne `QuantiteDispo`, documentée dans le LISEZ-MOI.
**Pas dans le catalogue web** : c'est la pièce que voit le client, un stock n'y a pas sa
place. Un contrôle le vérifie.

La quantité n'est pas saisissable sur la vignette : elle vient de la base et nulle part
ailleurs. Recharger la base l'actualise sur toutes les planches d'un coup.

Un défaut trouvé en vérifiant : `buildCard` posait la quantité alors que la vignette
n'était pas encore rattachée au document — la recherche par code ne la trouvait pas et
le chiffre n'apparaissait qu'après une seconde action. La vignette est désormais passée
directement.


## V43 — mesurer chez l'utilisateur au lieu de supposer

Le navigateur en cause est **Genspark Browser**, un dérivé de Chromium sous Windows —
identifié par son journal d'installation. Ce journal n'enregistre que les lancements du
navigateur, une ligne chacun, aucune erreur : il ne pouvait rien dire de la page. Or
c'est bien là que se joue la panne, et on ne peut ni l'installer ici ni la reproduire.
D'où cette version : rendre l'outil capable de **dire ce qu'il reçoit**.

**Nouveau bouton 🧪 Test du glisser**, dans la barre de la table de travail. Il ouvre un
bac d'essai de deux vignettes, avec exactement la même prise que les vraies, et compte en
direct ce que le navigateur transmet : `pointerdown`, `pointermove`, `pointerup`,
`pointercancel`, leurs équivalents souris, et tout glisser natif lancé par-dessus. Avec
l'environnement (navigateur, marque déclarée, PointerEvent, zoom, points tactiles, accès
au choix de dossier) et un verdict en clair :

- *le geste est reçu et traité de bout en bout* ;
- *l'appui arrive mais aucun mouvement n'est transmis* — le navigateur ou une extension
  les retient, à essayer dans Chrome ou Edge ;
- *le geste est interrompu par le navigateur avant d'aboutir* ;
- *le navigateur lance son propre glisser par-dessus*.

Un bouton copie le compte rendu : il suffit de le coller dans la conversation.

**Et la prise elle-même est durcie**, contre ce que ce genre de navigateur fait à une
page :

- les écouteurs du geste sont posés en **phase de capture**. Ils passent donc avant tout
  écouteur en phase de bulle, y compris celui d'une couche qui appellerait
  `stopPropagation` sur les mouvements ;
- **filet souris** : si les événements de pointeur n'arrivent jamais, le geste repasse par
  `mousedown`/`mousemove`/`mouseup`. Une seule famille sert à la fois — la première reçue
  gagne — donc aucun risque de déplacement compté deux fois.

Les deux cas sont vérifiés par simulation, puisqu'on ne peut pas installer le navigateur :
une couche qui retient les événements en phase de bulle, et un environnement privé de
`PointerEvent`. Dans les deux, le produit arrive à destination.


## V42 — le déplacement ne dépend plus du navigateur

Signalé en V41 : impossible de faire glisser les vignettes entre elles ni d'une page à
l'autre. Le code du glisser n'avait pas bougé d'un caractère depuis la V39 — vérifié par
comparaison — et de vrais glissers à la souris, mesurés en Chromium, passaient. La panne
ne venait donc pas de la V41 mais du **mécanisme lui-même**, qui reposait sur le
glisser-déposer HTML5 (`draggable` + `dragstart`/`dragover`/`drop`). Celui-ci a trois
défauts ici :

- **il dépend du moteur.** Pour montrer la place prise, l'outil déplaçait en direct le
  bloc glissé pendant le survol. Chromium le tolère ; d'autres navigateurs interrompent
  le geste à cet instant précis.
- **il se dispute le pointeur avec les champs de saisie.** Une vignette déplaçable qui
  contient des champs éditables ne leur donne pas le curseur. Le contournement
  — basculer `draggable=false` au clic, le rétablir au `blur` — laissait la vignette
  **définitivement non déplaçable** quand le clic n'était pas suivi d'un focus.
- **il n'atteint pas ce qui est hors écran.** Avec une sélection réelle, la page visée
  est souvent bien plus bas que la fenêtre, et le geste n'avait nulle part où aller.

Le déplacement repose désormais sur les **événements de pointeur**, identiques sur tous
les navigateurs, souris comme tactile. Plus aucun attribut `draggable`, plus aucun
`dataTransfer` : rien à négocier. Le geste est le même à l'œil près.

- **seuil de 5 px** avant de démarrer : un clic reste un clic, les boutons ✕ 🗑 ⇄ et les
  champs de saisie répondent comme avant ;
- **défilement automatique** près du haut et du bas de la fenêtre, pour atteindre une page
  hors écran. Chaque bord doit d'abord être quitté une fois : attraper une vignette déjà
  posée dans la bande du bas ne fait plus partir le produit tout seul ;
- le bloc déplacé devient transparent au pointage, sinon la zone trouvée sous le curseur
  était toujours la sienne et il ne quittait jamais sa page.

**Et un chemin sans glisser.** Un glisser suppose que le départ et l'arrivée soient
visibles ensemble — sur plusieurs planches et des dizaines de pages, c'est rare. Nouveau
bouton **⇄** sur chaque vignette et sur chaque en-tête de page : il **nomme** la
destination au lieu de la viser. Une liste de toutes les pages (plus le vivier, la
réserve, ou une nouvelle page en fin de planche), un clic, c'est déplacé.

Côté vérifications, deux contrôles lisaient l'attribut `draggable` — l'implémentation,
pas le geste. Réécrits pour mesurer le comportement : la vignette se déplace, le champ
prend le curseur, et rien ne bouge quand le geste part d'un champ. Quatrième fois que
cette leçon revient.


## V41 — la pagination composée arrive jusqu'aux exports

Jusqu'ici, la table de travail servait à **choisir** : on en ressortait avec la bonne
sélection, mais les exports la redécoupaient eux-mêmes en tranches de N produits. Le
travail de voisinage — ce produit à côté de celui-là, cette page qui s'arrête ici — se
perdait au moment de livrer. La V41 fait de la composition la **source de vérité** :
ce qui est composé dans la table de travail est ce qui sort.

Deux parcours communs à tous les exports, `parcoursCompose()` (produit par produit) et
`pagesComposees()` (page par page), remplacent les découpages locaux. Chaque produit
connaît désormais sa planche, sa page dans le catalogue, sa page dans la planche et son
rang dans la page.

**Fusion InDesign.** Trois colonnes nouvelles — `PageCatalogue`, `PageDansPlanche`,
`PositionDansPage` — et les lignes émises page par page, dans l'ordre composé.
`Position` reste le rang dans la planche. Le LISEZ-MOI les documente : la personne qui
fait la maquette sait sur quelle page poser quoi, sans avoir à le déduire.

**Excel.** En-tête complété : *Page catalogue*, *Page dans planche*, *Rang dans page*,
à côté du *N° dans planche*. Largeurs et filtre automatique étendus.

**Dossier prod HD.** Un sous-dossier par page, avec le rang en préfixe :
`PLANCHES_PHOTOS_PAR_PAGE/ÉVEIL/Page 02/03_b3.jpg`. L'imprimeur reçoit la pagination
dans l'arborescence elle-même. Vrai des deux chemins de génération (accès dossier
natif et repli ZIP).

**Catalogue web.** Une grille par page composée, chacune marquée « Page N », et le saut
de page à l'impression posé sur la page — plus sur la planche. Le PDF sorti du
navigateur a donc la pagination voulue.


## V40 — une étape de livraison, avec contrôle avant départ

Une fois la sélection arrêtée dans la table de travail, il fallait en sortir, puis
retrouver les bons boutons dans la barre — un parcours, pas une action. Et rien ne
vérifiait que ce qui partait était complet.

Nouveau bouton **✅ Livrer**, doublé d'un **✅ Valider et livrer** dans la table de travail
qui enregistre la composition, revient aux planches et ouvre la même fenêtre.

**Contrôle avant départ.** La fenêtre commence par le récapitulatif — références,
planches, pages composées, visuels — puis signale ce qui cloche :

- les produits **restés au vivier**, qui ne partiront pas ;
- les références **sans visuel** et **sans prix** ;
- les planches sans pagination attribuée, ou dont la composition en diffère ;
- la réserve, rappelée comme un écart volontaire.

Quand tout est en ordre, elle le dit : « Rien à signaler : chaque référence a un visuel,
un prix et une place. »

**Puis les livrables, rangés par destinataire.** Pour la création : dossier de fusion
InDesign, catalogue web, dossier prod HD. Pour soi : fichier projet `.json`, récapitulatif
Excel, liste des références sans visuel.


## V39 — déplacer une page entière

Les produits se déplaçaient un par un ; les pages, elles, restaient figées dans leur
ordre. On peut désormais **saisir une page par son en-tête** — une poignée `⠿` l'indique —
et la déposer ailleurs dans sa planche, ou dans une autre planche.

Le geste est distinct de celui des produits : le glisser d'une page part de son **titre**,
celui d'un produit de sa **vignette**. Aucune confusion possible, et un produit déposé sur
une page ne déplace jamais la page.

Nouveau bouton **✕** sur chaque page. Son contenu n'est jamais jeté : les produits partent
au vivier, avec confirmation quand la page n'est pas vide.

Comme ailleurs dans la table de travail, c'est l'affichage qui fait foi : déplacer le bloc
suffit, le modèle est relu ensuite. Vérifié qu'aucun produit ne se perd lors d'un
déplacement entre planches.

### Trois leçons de banc de test

Quatre contrôles ont d'abord échoué — tous imputables au test, aucun à l'outil :

- je fermais puis rouvrais la table de travail après avoir remonté le décor, ce qui
  resynchronisait le modèle depuis un **affichage périmé**. Chaque scénario part
  maintenant d'une page fraîche ;
- la planche de destination se retrouvait **sous la ligne de flottaison** : le banc
  vérifie désormais que source et cible sont visibles avant de glisser, et rend la main
  avec un message clair sinon ;
- deux contrôles visaient le compteur de page par sa **position** dans l'en-tête ;
  l'ajout de la poignée l'a décalé. Le compteur porte maintenant un nom de classe et les
  tests le désignent par ce nom — même correction que pour les colonnes du fichier de
  fusion en V23.


## V38 — le repère de 9 n'est pas une limite, et l'outil cesse de le faire croire

Sur une planche de 339 références avec **1 page attribuée**, la table de travail pavait
38 pages et les barrait **toutes** de rouge, « ⚠ hors pagination ». L'outil criait
l'erreur là où l'utilisateur était simplement en train de composer.

Le glisser, lui, n'a jamais chassé personne — déposer un dixième produit dans une page de
neuf donnait bien une page de dix. Mais rien ne le disait, et le rouge laissait croire au
refus. C'était un problème de **langage**, pas de mécanique.

**Ce qui change :**

- plus aucune page barrée. Le décalage se dit **une seule fois**, sur l'en-tête de la
  planche : `38 page(s) composée(s) · 1 attribuée` ;
- le compteur d'une page en dépassement passe en **ambre** et non en rouge, avec
  l'infobulle « 2 produits au-delà du repère de 9 — c'est permis, le repère n'est pas une
  limite » ;
- nouveau bouton **⇢ Caler la pagination** : attribue à la planche le nombre de pages
  réellement composées, ce qui résout le décalage d'un clic quand la composition est
  arrêtée ;
- la vue planches emploie le même langage et affiche aussi le nombre de pages composées.

Vérifié : déposer un produit dans une page pleine la fait passer à 10, la page de départ
tombe à 8, et le total reste inchangé — aucune référence n'est chassée ni perdue.

### Une assertion de test qui ne testait rien

Le contrôle « compteur en ambre, pas en rouge » comportait une condition ternaire mal
écrite qui le faisait passer quelle que soit la couleur. Réécrit pour comparer réellement
les deux teintes.


## V37 — plusieurs projets, nommés, qu'on met de côté et qu'on reprend

Mettre un catalogue de côté pour en commencer un autre était possible, mais fragile :

- la reprise automatique n'avait **qu'un seul emplacement** — démarrer un second
  catalogue effaçait la mémoire du premier, sans un mot ;
- tous les fichiers s'appelaient `projet-planches-<date>.json`, si bien que deux projets
  enregistrés le même jour se télescopaient dans le dossier de téléchargements.

Chaque projet porte désormais un **nom**. Il tient son propre emplacement en mémoire, et
le bouton **📁 Projets** affiche celui en cours, liste les autres avec leur date et leurs
compteurs, et permet de basculer, renommer, créer ou retirer de la mémoire.

Le projet en cours est **mémorisé avant tout changement** : on ne quitte jamais un
catalogue sans qu'il soit rangé. Le nom entre dans le fichier `.json`, qui devient
`projet-Catalogue_Jouets-2026-08-31.json`.

La barre de reprise au démarrage nomme le projet retrouvé et, s'il y en a plusieurs,
propose d'ouvrir la liste. Un emplacement unique hérité d'une version antérieure est
migré en projet nommé, sans manipulation.

**Retirer un projet de la mémoire ne touche pas au fichier `.json`** que tu aurais
enregistré : il reste ouvrable par « 📂 Ouvrir projet ». Le message le rappelle.


## V36 — le fichier projet dit avec quelle version il a été écrit

Le fichier de sauvegarde portait `_version: 2` depuis l'origine, alors que le format n'a
cessé de grossir : composition des pages, vivier, réserve, niveaux, nombre de pages par
planche. Une version ancienne de l'outil relisait donc un projet récent en **ignorant
silencieusement** ce qu'elle ne connaissait pas — la composition disparaissait sans le
moindre message.

Le projet porte désormais une version de format tenue à jour et le nom de la version
d'outil qui l'a produit. À l'ouverture d'un projet plus récent, l'outil prévient, **nomme
ce qui risque d'être perdu** — vivier, réserve, composition des pages — et laisse le choix
de continuer ou d'annuler. Un projet plus ancien s'ouvre sans rien demander.

### Rappel d'usage

Le `.json` est un fichier de travail, pas un livrable : il se rouvre avec l'outil lui-même,
bouton **📂 Ouvrir projet**. Il contient tout — planches, pages composées, vivier, réserve,
niveaux, prix édités, photos et base articles — ce qui permet de reprendre sur une autre
machine sans le dossier photos.


## V35 — ajouter, saisir et supprimer depuis la table de travail

La table de travail ne savait que déplacer ce qui existait déjà. Trois manques comblés.

**➕ Article, sur chaque page.** Le code saisi est résolu contre la base articles — code
article, variantes de zéros, référence fournisseur — et la fiche en est reprise. Si
l'article figure déjà sur une planche, au vivier ou en réserve, l'outil le dit et demande
confirmation avant de le faire apparaître à deux endroits. Un champ laissé vide crée une
vignette à remplir de toutes pièces.

**Saisie sur la vignette.** Libellé et prix s'éditent directement dans la table de
travail — sans quoi un article ajouté hors base y serait inutilisable. Un champ éditable
dans un élément déplaçable ne prend pas le curseur : le glisser est suspendu le temps de
la saisie, puis rétabli.

**Deux gestes distincts pour retirer**, et c'est volontaire :

| | |
|---|---|
| **✕** | met en **réserve** — récupérable, la fiche et la photo sont conservées |
| **🗑** | **supprime définitivement**, sur confirmation — plus sur aucune planche, ni au vivier, ni en réserve ; fiche, photo et niveau purgés |

Le compteur de chaque page suit les ajouts et les retraits. Le nombre de produits par page
reste un **repère**, jamais une limite : une page peut en contenir moins, ou davantage —
le compteur passe alors au rouge.


## V34 — composer le catalogue page par page

Cas de départ opposé au précédent : la sélection arrive en **un seul bloc**, sans que le
nombre de pages soit encore décidé. Il faut alors fabriquer les pages au fur et à mesure
et y déposer les produits un par un.

L'outil supposait l'inverse. Une page n'était qu'une **tranche de 9 découpée dans une
liste ordonnée** : elle ne pouvait être ni vide, ni incomplète, et déposer un produit à un
endroit précis n'avait pas de sens.

**Les pages tiennent désormais leur propre contenu.** Une page peut être vide, à moitié
remplie, ou en dépassement — le compteur `4/9` de son en-tête le dit. La liste à plat est
reconstruite après chaque changement, si bien que tout l'aval — exports, capacité,
catalogue web — continue de fonctionner sans rien savoir de cette mécanique.

**Trois états, distincts.** *Placé* : dans une page. *Vivier* : retenu mais pas encore
posé. *Réserve* : écarté. Le vivier est une nouvelle zone verte, la réserve reste la zone
dorée. Le compteur du haut suit les trois.

**Trois boutons pour composer** : `➕ Page` ajoute une page vide à une planche,
`↥ Tout au vivier` vide une planche pour la reprendre de zéro, `➕ Planche` crée un
nouveau groupe. On part donc d'une sélection en vrac et on bâtit.

Un rappel apparaît dans la vue planches tant qu'il reste des produits au vivier : ils
ne figurent sur aucune planche, il ne faut pas les croire perdus.

### Régression trouvée par les tests précédents

Supprimer une vignette dans la **vue planches** laissait le contenu des pages périmé : la
table de travail ressortait des produits supprimés et ignorait les nouveaux. La lecture
des pages est désormais **auto-réparatrice** — ce qui n'existe plus disparaît, ce qui est
nouveau rejoint la dernière page — sans détruire la composition manuelle.

Même mécanisme pour la bascule entre les deux vues : réordonner dans le plan d'ensemble
redistribue les produits en **conservant la taille de chaque page**, au lieu de rendre la
pagination à un découpage automatique.


## V33 — table de travail : la sélection devient mobile

Les planches ne sont pas un état final mais un **vivier** : une sélection large qu'on
affine. Nouveau bouton **🗂 Table de travail**, un espace où la sélection se manipule.

**Écarter n'est pas supprimer.** Un produit sorti part en **réserve**, avec le nom de sa
planche d'origine. Rien n'est perdu, on peut le remettre d'un glisser — un arbitrage doit
pouvoir se rejouer. La réserve est conservée dans la sauvegarde de projet.

**Deux vues, au choix.** *Pages réelles* découpe chaque planche en grilles de 9
emplacements — on voit exactement quels produits seront voisins à l'impression, et les
pages au-delà de la pagination attribuée sont signalées en rouge. *Plan d'ensemble*
affiche tout le groupe d'un bloc, pour un premier dégrossissage.

**Taille réglable** par curseur, de 90 à 260 px : compact pour répartir, grand pour juger
si deux visuels se tiennent côte à côte.

Le glisser fonctionne dans une page, entre pages, entre planches, et depuis ou vers la
réserve. Le niveau héros reste visible pour composer la page.

### Bug d'ordre corrigé

La mise en réserve relisait le modèle depuis l'affichage **avant** de retirer la vignette :
le produit restait dans la planche tout en entrant en réserve. Il aurait été compté deux
fois et serait réapparu au rendu suivant. L'ordre est désormais retirer, relire, ranger.

### Deux échecs de banc de test, pas de l'outil

Le glisser entre planches semblait ne rien faire : la planche de destination se trouvait
sous la ligne de flottaison et le lâcher se faisait hors de la fenêtre. Même cause que
lors du diagnostic du glisser vers Word. Le banc utilise maintenant une fenêtre assez
haute et une sélection compacte pour que source et cible soient visibles ensemble.


## V32 — retirer les formats « adresse »

La V31 avait fait tomber le cadre gris : avec l'image incorporée dans le format HTML,
Word ne posait plus de cadre vide. Mais il insérait alors le **lien**
`blob:null/ff89486c-…` — il retenait `text/uri-list`, une adresse tout aussi inutilisable
hors du navigateur.

Ces formats sont désormais retirés du glisser (`clearData` sur `text/uri-list`,
`text/plain` et `text/x-moz-url`). Il ne reste que deux choses : le HTML porteur de
l'image incorporée, et le fichier. Word n'a plus d'adresse à préférer.

Vérifié sur un vrai glisser à la souris : les formats transmis se réduisent exactement à
`["text/html", "Files"]`, le HTML contenant l'image en `data:`.

**Confirmé en production** : le glisser-déposer d'une photo vers Word fonctionne.

### Ce que ces six versions ont appris

Le diagnostic a coûté quatre tentatives infructueuses, toutes fondées sur des hypothèses
testées avec des événements **simulés**. Un événement simulé ne contient que ce que le
code lui met ; il ne dit rien de ce que le navigateur fabrique lors d'un vrai glisser.
La cause n'est apparue qu'en déclenchant un glisser à la souris et en inspectant le
contenu réel — et le champ s'est alors réduit en deux coups : cadre vide (HTML pointant
un blob interne), puis lien (adresse préférée au HTML), puis image.

Le contrôle `verif-v30`, qui vérifiait qu'aucun format n'était imposé au navigateur, est
supprimé : cette assertion décrivait une approche abandonnée et ne passait plus que par
l'effet de bord d'un test simulé.


## V31 — la cause du cadre gris, enfin mesurée

Les trois tentatives précédentes reposaient sur des hypothèses, testées avec des
événements **simulés** — lesquels ne disent rien de ce que le navigateur fabrique lors
d'un vrai glisser. En déclenchant un glisser à la souris et en inspectant ce qui part, la
cause apparaît :

```
text/uri-list : blob:null/edfb50c9-…
text/html     : <img src="blob:null/edfb50c9-…">
Files         : un JPEG valide de 17 751 octets,
                nommé « edfb50c9-… », SANS EXTENSION
```

Word retient le format HTML, crée un cadre image, puis tente de charger `blob:null/…` —
une adresse qui n'existe que dans le navigateur. D'où le rectangle gris. Le fichier joint
est bien valide, mais sans extension Word ne l'identifie pas davantage.

**Correction** : le format HTML est remplacé par une version où l'image est
**incorporée** (`data:`), résoluble par n'importe quelle application — c'est exactement ce
qui rend le copier-coller fonctionnel. Les autres formats, dont le fichier, sont
conservés.

L'incorporation demande une lecture asynchrone, impossible pendant `dragstart` qui est
synchrone. L'image est donc préparée **au survol** de la vignette, bien avant que le
glisser ne commence, avec un second déclenchement à l'appui du bouton si le survol a été
trop bref. Le cache est borné à 24 images pour ne pas gonfler la mémoire.

Vérifié sur un **vrai glisser à la souris** : image incorporée, plus aucune adresse
interne au navigateur, fichier joint conservé, libellé échappé, cache borné.

### Deux erreurs de méthode corrigées au passage

Mes premières mesures ne déclenchaient aucun `dragstart` : la vignette se trouvait sous la
ligne de flottaison et le pointeur cliquait dans le vide — `mousedown` ciblait `HTML`.
Le banc de test amène désormais l'élément dans la fenêtre avant de le saisir.

Et un test témoin, sur une page vierge, a montré la différence décisive : glisser une
**image** produit `["text/uri-list","text/html","Files"]`, glisser un **bloc** ne produit
rien. C'est ce témoin qui aurait dû ouvrir le diagnostic.


## V30 — le glisser d'une photo est rendu au navigateur

Trois tentatives ont échoué à faire accepter une promesse de fichier par Word, qui
insérait un cadre gris vide. Explication cohérente avec les trois essais : sous Windows,
une application retient le format le plus « riche » qu'on lui propose. Word préférait donc
la promesse de fichier au bitmap, sans parvenir à la résoudre — la page étant ouverte en
`file://`, contexte où le navigateur ne livre pas ce fichier.

Correction **par soustraction** : l'outil ne propose plus rien du tout au glisser d'une
photo. Le comportement natif reprend la main, celui qui fonctionne partout — glisser une
image depuis une page web vers Word est un cas ordinaire du navigateur.

Contrepartie assumée : c'est la copie d'affichage (1 200 px) qui part, non l'original.
Pour de la pleine résolution il y a « 🗂 Dossier prod HD », « 🧩 Fusion InDesign » et le
bouton de copie.

Le bouton de copie, seule voie vérifiée de bout en bout, passe du symbole `⧉` seul à
**⧉ Copier**, et l'aide de la page le désigne comme la méthode à employer. Une vignette
sans photo continue de déposer son texte.

### Rangement des vérifications

Les contrôles V22 et V29 portaient sur la promesse de fichier, mécanisme abandonné : ils
sont supprimés plutôt que maintenus sur du code mort. Les contrôles V30 vérifient
l'inverse — qu'aucun format n'est imposé au navigateur — et que la copie presse-papier
reste intacte.


## V29 — le glisser vers Word insérait un cadre vide

Word recevait une promesse de fichier qu'il ne savait pas résoudre, et insérait un cadre
gris à la place de la photo. Le copier-coller par le bouton ⧉, lui, fonctionnait.

Cause : depuis la V22, la source du glisser était le **conteneur** de la photo, pas la
photo. Or, quand un simple bloc est à l'origine d'un glisser, le navigateur ne joint
aucune représentation d'image native — seulement la promesse de fichier ajoutée par
l'outil. C'est précisément ce qui distingue ce cas du glisser d'une image depuis un site
web vers Word, qui fonctionne : là, le navigateur joint ses propres formats image.

La source est désormais l'**image** elle-même. Le navigateur joint donc ses formats
natifs — ceux que Word sait coller — et l'outil y **ajoute** la promesse de fichier
nommée et en pleine résolution, pour InDesign et l'Explorateur. Le conteneur ne reste
source que pour une vignette sans photo, où seul le texte a un intérêt.

**Non vérifiable ici** : la réception native, faute d'applications Windows dans
l'environnement de test. Ce qui est vérifié, c'est que la source est bien l'image, que la
promesse porte le fichier pleine résolution, qu'aucun format texte ne vient concurrencer,
et que le gestionnaire du conteneur ne double pas celui de l'image. Le bouton ⧉ reste la
voie garantie.


## V28 — un catalogue web qui ne perd plus ses visuels

La version en dossier (`index.html` + `images/`) est correcte pour une mise en ligne,
mais elle a un piège : sous Windows, double-cliquer sur une archive ouvre un aperçu, et
ouvrir `index.html` depuis cet aperçu n'extrait **que ce fichier**. La page cherche alors
`images/…` à côté d'elle et ne trouve rien — catalogue sans aucun visuel, sans la moindre
explication.

**Fichier unique.** Nouvelle option, proposée en premier : un seul HTML, visuels
incorporés dedans (800 px). Double-clic pour l'ouvrir, rien à décompresser, rien à perdre
en route, envoyable par mail. La version en dossier reste là pour l'hébergement, avec
l'avertissement de décompresser d'abord.

**Le catalogue se diagnostique lui-même.** Si des visuels ne se chargent pas, un bandeau
rouge apparaît en bas de la page et explique quoi faire. Deux filets : une écoute des
erreurs de chargement en phase de capture, et un balayage au chargement complet qui
rattrape les images en chargement différé.

Le premier essai a d'ailleurs montré que ce bandeau ne s'affichait pas : le script était
en fin de page, si bien que **les images du haut avaient déjà échoué avant qu'il ne
s'installe**. Déplacé dans l'en-tête, avant toute image, plus le balayage de rattrapage.

**Garde-fou en amont.** Générer le catalogue sans aucune photo chargée est désormais
refusé avec l'explication, au lieu de produire un catalogue de cadres vides.


## V27 — contrôle des fonds photo et générateur de catalogue web

### 🔍 Contrôle des fonds

Le rendu « type Checkers » repose entièrement sur des visuels détourés ou sur fond blanc :
c'est ce qui autorise la densité, les chevauchements et les pastilles posées sur l'image.
Mélanger détouré et fonds variés ruine la page — c'est le point qui décide de la direction
graphique, avant toute maquette.

Le bouton **🔍 Fonds photo** échantillonne la **bordure** de chaque visuel : un packshot
sur blanc a un pourtour clair et régulier, une photo d'ambiance non. Deux indicateurs
suffisent — luminance moyenne du pourtour et écart-type — pour classer en *fond blanc*,
*fond uni* ou *fond varié*. Les vignettes concernées reçoivent une pastille, et le bilan
donne les proportions avec la direction graphique atteignable :

- 85 % de détourés ou plus → direction du benchmark possible ;
- entre 60 et 85 % → direction mixte, cadres photo pour homogénéiser, détouré réservé aux héros ;
- en dessous → cadres systématiques, ou chantier de détourage sur les héros au minimum.

### 🛍 Catalogue web

Nouveau bouton qui produit le **catalogue marchand** — plus une planche contact, mais le
catalogue tel qu'un client le voit. Il reprend la grammaire du benchmark : couleur
d'univers par planche, sommaire collant, hiérarchie à trois niveaux (le héros occupe
deux colonnes sur deux rangs, la grille dense comble les trous), bloc prix normalisé,
économie affichée **en valeur** plutôt qu'en pourcentage, bandeau de positionnement.

Le bloc prix est repensé pour le XPF : le système de Checkers repose sur un gros nombre
suivi de centimes minuscules, ce qui n'existe pas en franc pacifique. On joue donc sur le
contraste entre les chiffres et la devise, en gardant le prix barré à côté du prix promo.

Livré en dossier — `index.html` + `images/` + mode d'emploi — à mettre en ligne tel quel
ou à ouvrir localement. Le CSS d'impression fait démarrer chaque planche sur une nouvelle
page : `Ctrl+P` donne la version PDF, ce qui couvre la seconde sortie demandée.

### Bug trouvé en regardant le rendu

Le libellé des produits héros s'affichait **en blanc sur blanc**. Collision de noms de
classes : `hero` désignait à la fois le bandeau de titre du catalogue (texte blanc sur
fond sombre) et le niveau de mise en avant des produits ; la carte héros héritait donc
`color:#fff`. Seuls les éléments à couleur explicite — prix promo, pastille économie —
restaient visibles, ce qui rendait le défaut discret : un héros **non promotionnel**
aurait eu son prix invisible aussi.

Corrigé en renommant le bandeau `.entete`, en préfixant les niveaux `n-hero` / `n-petit`,
et en posant la couleur de texte explicitement sur la carte plutôt que de la laisser
s'hériter. Deux contrôles verrouillent désormais ces deux points.


## V26 — capacité des planches et niveau de mise en avant

Deux fonctions au service d'une même question : la sélection tient-elle dans le catalogue,
et qui décide de la hiérarchie de la page.

### Jauge de capacité

Chaque planche porte son **nombre de pages de catalogue**, et un réglage global donne le
**nombre de produits par page** (9 par défaut). L'en-tête de planche affiche en continu
`37 / 36 (+1)` — vert si la planche tombe juste, orange s'il reste des emplacements,
rouge en dépassement.

Un encart de synthèse totalise l'ensemble, et signale deux choses qu'on découvre
habituellement trop tard :

- les planches auxquelles **aucune page n'est attribuée** ;
- le fait qu'un catalogue en piqûre à cheval s'imprime par **cahiers de 4 pages** — 38
  pages attribuées deviennent 40 à l'impression, soit 18 emplacements de plus à répartir.

L'arbitrage de la sélection se fait ainsi sur la planche, en amont, et non au montage.

### Niveau de mise en avant

Chaque vignette porte un niveau — **standard**, **★ héros**, **▪ petit** — que l'on fait
défiler d'un clic. Le héros s'affiche sur deux colonnes et cerclé d'or : la composition de
la page se lit d'un coup d'œil.

Le niveau appartient à la **planche**, non au produit : un même article peut être héros
sur une page et discret sur une autre.

Les colonnes `Niveau` et `PagesPlanche` partent dans l'export de fusion InDesign et dans
l'export Excel. Le graphiste applique un gabarit par niveau au lieu d'arbitrer lui-même la
hiérarchie — c'est-à-dire de faire le merchandising à la place du commerce.

Nombre de pages, niveaux et densité sont conservés dans la sauvegarde de projet.


## V25 — un dossier de fusion autonome, à transmettre tel quel

L'export V23 écrivait des **chemins absolus** vers le partage
(`\\10.10.101.52\SMRC_photo\105143.jpg`). Transmis à quelqu'un qui n'a pas accès à ce
serveur — ou dont les lettres de lecteur diffèrent —, le fichier de fusion ne liait
aucune image. Il ne servait qu'à son auteur.

Le bouton **🧩 Fusion InDesign** ouvre désormais un choix :

| | Contenu | Pour qui |
|---|---|---|
| **Dossier complet, pleine résolution** | fichier de fusion + photos d'origine + mode d'emploi | la personne qui fait la maquette, jusqu'à l'impression |
| **Dossier complet, allégé 2000 px** | idem, photos ramenées à 2 000 px | calage de maquette, envoi par mail |
| **Fichier seul** | sans les photos, chemins absolus | quand la personne accède déjà au dossier photos |

Le dossier livré :

```
FUSION-INDESIGN-2026-08-31/
   fusion-indesign.txt     @Photo = Images\105143.jpg
   LISEZ-MOI.txt           marche à suivre InDesign, description des colonnes
   Images/                 105143.jpg, 105144.png…
```

Les chemins sont **relatifs au fichier de fusion**, qu'InDesign résout depuis son
emplacement : le dossier se décompresse n'importe où et fonctionne. Les images sont
renommées d'après le code article — ce qui les fait correspondre à la colonne `Code` — en
conservant leur extension réelle : une photo `.png` ne devient pas `.jpg`.

Le poids estimé est affiché avant de générer, avec un avertissement au-delà de 400 Mo :
le navigateur assemble l'archive en mémoire et peut ne pas y arriver, d'où la version
allégée.

Vérifié en décompressant l'archive produite : structure, chemins relatifs, absence de tout
chemin serveur résiduel, encodages, et image pleine résolution identique octet pour octet
à la source.


## V24 — le glisser vers Word déposait du texte au lieu de la photo

La V23 joignait au fichier deux formats concurrents : `text/plain` (code · désignation ·
prix) et `text/html`. Word, comme la plupart des traitements de texte, privilégie le
texte dès qu'on lui en propose : il insérait la ligne de texte au lieu de la photo, ou
rien du tout, le HTML pointant vers une URL interne au navigateur qu'une application
native ne sait pas résoudre.

Un glisser depuis la photo ne propose désormais **que le fichier**. Le texte reste
disponible autrement : sélectionner la désignation sur la carte et la glisser. Une
vignette sans photo continue de déposer son texte, seule chose utile dans ce cas.

Le mécanisme lui-même n'était pas en cause : les téléchargements de l'outil — script de
copie, Excel, PDF — empruntent le même type d'URL interne et fonctionnent.

### Seconde voie : copier la photo dans le presse-papier

Pour ne pas dépendre d'un mécanisme que rien ne garantit dans toutes les applications,
un bouton **⧉** apparaît au survol de chaque vignette : il met l'image dans le
presse-papier, et `Ctrl+V` la colle dans Word, InDesign ou PowerPoint.

Le presse-papier de Chrome n'accepte que le PNG en écriture — format sans perte, la
définition est donc conservée — avec un plafond à 3 000 px, au-delà duquel un PNG dépasse
plusieurs dizaines de mégaoctets sans gain visible. Fond blanc appliqué, sans quoi une
image transparente vire au noir dans Word.

Vérifié de bout en bout : une source de 4 000 px est écrite dans le presse-papier en
3 000 × 3 000, puis relue depuis le presse-papier.


## V23 — export « Fusion de données » pour InDesign

Glisser 483 produits un par un n'est pas une méthode. InDesign sait composer les pages
seul à partir d'un fichier source : on place les champs une fois sur un gabarit, et
« Créer un document fusionné » génère tout.

Nouveau bouton **🧩 Fusion InDesign** : une ligne par produit, avec planche, position,
code, référence fournisseur, désignation, prix, prix initial, prix promo, remise,
présence de la photo, et le chemin de l'image dans une colonne `@Photo` — le préfixe `@`
étant ce qui désigne un champ image pour InDesign.

Le chemin de l'image suit trois règles, dans l'ordre : le chemin donné par le fichier
source s'il existe ; sinon le dossier indiqué plus le **nom réel du fichier importé**
(une photo `105143.png` ne devient pas `105143.jpg`) ; sinon le dossier plus le code.
InDesign sait lier une image par chemin réseau, le dossier peut donc rester le partage.

Deux choix de format, contre deux pièges classiques :

- **séparateur tabulation** plutôt que virgule ou point-virgule — les désignations
  contiennent des virgules (`POUSSEUR BÉBÉ, 2 en 1`), et le point-virgule dépend des
  réglages régionaux ;
- **encodage UTF-16 LE avec BOM**, l'« Unicode » qu'InDesign détecte de façon fiable.
  En UTF-8, les accents des désignations ressortent en caractères parasites.

Marche à suivre dans InDesign : Fenêtre → Utilitaires → Fusion de données → Sélectionner
la source de données → placer les champs sur le gabarit → Créer un document fusionné.


## V22 — glisser une vignette vers InDesign, Illustrator ou Word

Les vignettes deviennent glissables hors du navigateur. Le fichier déposé est la
**photo d'origine pleine résolution**, pas la copie de travail : c'est une maquette qui
la reçoit, pas un aperçu. Vérifié — 34 Ko partent là où la copie de travail en pèse 1.

Le mécanisme est le type de presse-papier `DownloadURL` de Chromium, au format
`<mime>:<nom de fichier>:<url>` : pendant le dépôt, le navigateur écrit le fichier sur le
disque et remet un vrai chemin à l'application réceptrice. C'est ce qu'utilisent Google
Drive ou Photopea pour sortir un fichier d'une page web. Sur un navigateur qui l'ignore,
le glisser retombe sans erreur sur le comportement habituel.

Le fichier est nommé pour être reconnaissable en maquette — code + désignation, par
exemple `105143_AXE_GEL_DOUCHE_250ML_AFRICA.jpg`. Deux formats accompagnent le fichier :
`text/plain` (code · désignation · prix) pour un dépôt dans un bloc de texte, et
`text/html` pour les traitements de texte. Une vignette sans photo ne dépose que le texte.

**Non vérifié** : la réception effective dans InDesign, faute d'application native dans
l'environnement de test. Ce qui est vérifié, c'est que la page émet bien le fichier
attendu, en pleine résolution et correctement nommé.


## V21 — la copie des photos ne dépend plus d'une colonne facultative

Défaut de conception de la V20 : la seule méthode d'import qui fonctionne sur un partage
réseau — la commande de copie — était construite à partir de la colonne « Chemin photo ».
Un catalogue dont le fichier source ne porte pas cette colonne n'y avait pas droit et
renvoyait vers la fenêtre de sélection, celle qui fait planter le navigateur. Constaté
sur un catalogue de 483 références et un dossier de 17 044 fichiers.

L'encart s'affiche désormais dès qu'il manque des photos, colonne chemin ou non, et
propose un champ **« Dossier des photos sur le serveur »**, saisi une fois puis mémorisé
entre les sessions. Les photos y sont réclamées par leur code article avec un joker
d'extension (`086894.*`), ce qui évite d'avoir à deviner `.jpg`, `.png` ou `.jpeg`.
Quand le fichier source donne les chemins, ils restent prioritaires : le nom exact prime
sur le joker.

**Découpage des commandes.** 483 références tiennent en une commande de 5 553 caractères.
Au-delà de la limite de longueur d'une ligne Windows, la commande est découpée et chaque
morceau est présenté séparément, numéroté, avec son propre bouton de copie et un
avertissement de les coller un par un — vérifié sur 2 000 références : 5 commandes,
chacune exécutable seule.


## V20 — une commande à coller, quand Windows refuse le .bat

Le `.bat` téléchargé est bloqué par le gestionnaire de pièces jointes :
« Vos paramètres de sécurité Internet ont empêché l'ouverture d'un ou de plusieurs
fichiers ». Tout fichier venu d'Internet porte cette marque, et la stratégie en place
interdit d'ouvrir les scripts ainsi marqués. Le contournement manuel existe — clic droit
→ Propriétés → Débloquer — mais il n'est pas toujours autorisé.

Méthode principale désormais : **📋 Copier les N photos en local**. Une fenêtre affiche
la commande, avec la marche à suivre (Windows + R → `cmd` → clic droit pour coller →
Entrée). Rien n'est téléchargé, donc rien n'est marqué ni bloqué.

La commande est assemblée en **une seule ligne** avec `&`. Une zone de texte HTML
normalise les fins de ligne : un CRLF y devient un LF, et coller plusieurs lignes dans
`cmd` devient hasardeux. Au-delà de la limite de longueur de Windows, on repasse à
plusieurs lignes, chacune complète et exécutable séparément.

La commande est présentée dans une zone de texte sélectionnable : si le navigateur refuse
l'accès au presse-papier, `Ctrl+C` reste possible. Le `.bat` demeure disponible en repli,
avec le rappel de la manipulation « Débloquer ».


## V19 — destination du script et conduite à tenir dans la fenêtre Windows

Deux corrections issues de l'usage réel.

**Destination du script de copie.** Elle passe de `%USERPROFILE%\Desktop\PHOTOS_PLANCHES`
à `%USERPROFILE%\PHOTOS_PLANCHES`. Quand OneDrive gère les dossiers du profil — le cas
ici, « OneDrive - SERCOPAC » —, `%USERPROFILE%\Desktop` n'existe plus : le Bureau réel se
trouve sous `OneDrive - <entreprise>\Bureau`. Robocopy aurait créé un dossier fantôme,
invisible sur le Bureau. La racine du profil est toujours locale et toujours présente.

**Conduite à tenir dans la fenêtre de sélection.** Sélectionner « Réseau » dans le volet
de gauche produit « Vous ne pouvez pas ouvrir ce dossier avec ce programme » : c'est un
emplacement virtuel de Windows, pas un dossier. L'encart indique désormais l'ordre des
opérations — script d'abord, sélection du dossier local ensuite — et précise que le
chemin UNC, si on y tient, se colle entier dans le champ « Dossier », jamais en naviguant
par « Réseau ».


## V18 — copier les seules photos utiles au lieu d'ouvrir le dossier entier

Le partage contient 9 011 photos, les planches en utilisent 72. Le navigateur se fige
pendant que Chrome énumère le partage pour construire la sélection — avant que la page
ne reçoive quoi que ce soit.

**Vérifié par élimination**, pour ne pas optimiser le mauvais endroit : une fois les
fichiers remis à la page, le tri de 9 011 noms coûte 11 ms et le traitement complet
4,3 s. Le coût n'est donc pas dans l'outil, et aucun réglage de la page n'y donne accès.

La seule issue est de ne plus présenter le dossier entier. Comme le fichier source donne
les chemins exacts, l'encart propose désormais **📥 Script de copie des N photos** : un
`.bat` qui copie exactement les photos des planches vers `Bureau\PHOTOS_PLANCHES`, puis
ouvre le dossier. Il reste à le sélectionner dans l'outil — 72 fichiers au lieu de 9 011.

Le script utilise `robocopy` avec une liste de noms de fichiers, ce qui évite une
commande par photo ; il est découpé pour rester loin de la limite de longueur d'une
ligne de commande Windows, cite les noms comportant des espaces, et ne contient aucune
commande de suppression ou de synchronisation — il lit le serveur, il n'y écrit rien.
Il est lisible dans le Bloc-notes avant exécution.


## V17 — exploitation de la colonne « chemin photo »

Le fichier de définition des planches contient une colonne du type
`\\10.10.101.52\SMRC_photo\105143.jpg`. Elle est désormais reconnue à l'étape de
correspondance des colonnes (« Chemin photo »).

### Ce que le navigateur refuse

Un chemin réseau ne permet pas de se passer de l'import. Mesuré dans Chromium, page
ouverte en `file://` :

| Opération | Résultat |
|---|---|
| Afficher la photo (`<img src>`) | ✅ fonctionne |
| Lire ses octets (`fetch`) | ❌ `TypeError` |
| La dessiner dans un canvas | ❌ `SecurityError` (canvas *tainted*) |

Le canvas est le passage obligé du PDF, de l'export HTML, du dossier prod HD et de la
sauvegarde de projet. Une planche construite sur les seuls chemins afficherait donc des
vignettes à l'écran et produirait des exports vides.

### Ce que la colonne apporte

- **Appariement exact.** Le nom de fichier annoncé prime sur toutes les heuristiques de
  nommage. Une photo `ref-xyz-99.jpg` rattachée à l'article `105145` est reconnue, ce
  qu'aucune déduction sur le code ou la référence fournisseur ne permettait.
- **Le dossier à sélectionner.** Un encart liste les dossiers attendus, le nombre de
  références de chacun, combien sont servies, et un bouton copie le chemin — les fenêtres
  de sélection Windows acceptent un chemin UNC collé.
- **Recherche ciblée immédiate.** Là où l'API le permet, une seule demande par référence,
  sans phase de reconnaissance de convention.
- **Vignette parlante.** Une référence sans photo affiche le nom du fichier attendu au
  lieu de « clique pour choisir ».
- **Liste des manquants exploitable.** Code, libellé et chemin attendu, collables dans
  Excel.

Le chemin est préservé par `syncProductsFromDOM` et par la sauvegarde de projet : sans
cette précaution il disparaissait à la première sauvegarde, la carte ne l'affichant pas.


## V16 — l'outil s'adapte au navigateur

La recherche ciblée repose sur `showDirectoryPicker` (File System Access API), absente du
navigateur utilisé en production : le bouton affichait une impasse. Il n'apparaît
désormais que là où l'API existe, et « 📁 Dossier photos » redevient la méthode
principale partout ailleurs, sans message la présentant comme un pis-aller.

### Ce qui fige réellement le navigateur

Les deux fenêtres de sélection n'ont pas le même coût, et c'est ce qui avait été confondu :

| Fenêtre | Contenu affiché | Sur un partage réseau |
|---|---|---|
| 🖼 Quelques images (Ctrl+A) | miniatures de chaque photo | **fige le navigateur** — le rendu des miniatures lit les images |
| 📁 Dossier photos | dossiers uniquement, aucune miniature | sûr — seuls les noms sont transmis |

L'appariement ne lit que les noms de fichiers ; seules les photos des références présentes
dans les planches sont réellement ouvertes.

Mesuré sur 9 011 fichiers présentés pour 72 références (données locales, hors latence
réseau) : **4,3 s**, dont l'essentiel est la préparation des 72 photos retenues.
Le tri et l'appariement des 8 939 fichiers non concernés sont négligeables.

L'infobulle et le texte d'aide signalent maintenant le piège du Ctrl+A.


## V15 — lever la confusion entre les deux méthodes d'import

Le bouton « 📁 Dossier (tout) » restait trop proche de « 🎯 Photos (dossier réseau) » :
cliqué par erreur, il déclenche la demande de Chrome « Importer 9 011 fichiers sur ce
site ? », c'est-à-dire la lecture intégrale du partage pour 72 photos utiles.

- étiquettes explicites : **🎯 Chercher les photos** / **📁 Tout charger (lent)** /
  **🖼 Quelques images** ;
- l'ancienne méthode demande confirmation, rappelle le nombre de références réellement
  sans photo et renvoie vers la recherche ciblée.


## V14 — reconnaissance du nommage : code article ou réf. fournisseur

La V13 ne savait aller chercher un fichier que par son code article. Trois défauts
l'empêchaient de faire de même avec un dossier nommé par référence fournisseur.

### 1. La référence brute n'était pas conservée

À l'import de la base articles, seule la forme normalisée était gardée
(`normFourn` : majuscules, séparateurs supprimés). `ABC-789` devenait la clé `ABC789`.
Cette forme sert à *reconnaître* un nom déjà lu, mais elle ne permet pas de *demander*
un fichier au système : sur le partage, le fichier s'appelle `ABC-789.jpg`.
La référence telle qu'écrite est désormais conservée (`REF_FOURN_RAW`), persistée et
embarquée dans les fichiers projet. Elle sert aussi à l'export Excel, plus lisible.

### 2. Une réf. contenant `/` ne pouvait jamais correspondre

`normFourn` ne retirait que les espaces, points, tirets et soulignés. Une référence
`AXE-GD1/25` donnait la clé `AXEGD1/25` — or la barre oblique est interdite dans un nom
de fichier Windows, donc aucune photo ne pouvait porter ce nom. Toutes les références
contenant `/`, `#`, `+` ou une parenthèse étaient invisibles à l'appariement, y compris
dans l'ancien import de masse. La normalisation retire maintenant tout caractère non
alphanumérique. Les bases déjà en mémoire sont ré-indexées au chargement, sans
manipulation.

### 3. Aucune reconnaissance de la convention du dossier

L'import ciblé essaie désormais, sur les cinq premières références seulement, toutes les
formes de nom possibles : code article, variantes de zéros, référence fournisseur et ses
écritures usuelles (`AXE-GD1/25`, `AXE GD1 25`, `AXE_GD1_25`, `AXEGD125`). Le premier
fichier trouvé fixe la convention — forme **et** extension — et les références suivantes
ne l'essaient plus qu'elle. La convention détectée est affichée à l'écran.

Si aucune forme ne correspond, l'outil ne s'acharne pas référence par référence sur le
partage : il propose directement le parcours du dossier, qui reconnaît les noms
approchants.

Mesuré sur des dossiers factices, 5 références à servir :

| Dossier | Recherches | Fichiers parcourus |
|---|---|---|
| nommé par code article (5 000 fichiers) | 6 | 0 |
| nommé par réf. fournisseur (3 005 fichiers) | 31 | 0 |
| réf. fournisseur écrite avec d'autres séparateurs | 54 | 0 |

**À faire une fois** : recharger la base articles en renseignant la colonne
« Réf. fournisseur ». Les bases déjà mémorisées continuent de fonctionner pour le
parcours, mais la recherche ciblée par référence fournisseur a besoin de l'écriture
d'origine, qui n'était pas conservée avant la V14.

## V13 — « Ne répond pas » à l'import photo

Deux causes distinctes, dont une hors du code.

### 1. Le figeage pendant la sélection : Chrome, pas la page

Le message « Cette page tente d'ouvrir (Ne répond pas) » s'affiche sur la *boîte de
dialogue de sélection*, pendant qu'on coche les fichiers — avant que la page ne reçoive
quoi que ce soit. C'est le navigateur qui interroge chaque fichier du partage
`\\10.10.101.52\ftp_web$` pour construire la sélection. Aucune optimisation du JavaScript
ne peut y remédier : le blocage précède son exécution.

Le seul remède est de ne plus demander de grosse sélection. Nouveau bouton
**🎯 Photos (dossier réseau)** :

1. `showDirectoryPicker()` — on choisit le *dossier*, sans qu'aucun fichier soit énuméré.
2. Pour chaque référence sans photo, le système est interrogé nom par nom
   (`getFileHandle('105143.jpg')`), 8 recherches en parallèle.
3. Le premier succès révèle la convention de nommage du dossier (forme du code +
   extension) ; elle est réessayée en premier pour les références suivantes.
4. Les références introuvables par nom déclenchent, sur confirmation, un parcours
   récursif du dossier — asynchrone et interruptible, contrairement à la fenêtre de
   sélection.

Mesuré sur un dossier factice de 5 000 fichiers, 5 références à servir :
**5 recherches ciblées, 0 fichier énuméré**. L'ancienne méthode reste disponible
(« 📁 Dossier (tout) ») pour un dossier local.

Ajout d'un bouton **✖ Interrompre l'import**, actif sur les deux méthodes.

### 2. Le figeage après l'import : la sauvegarde automatique

Toutes les 3 secondes après une frappe, l'autosave ré-encodait chaque photo en base64
via un canvas. Mesuré sur 100 photos de 1 Mo :

| | Durée | Volume |
|---|---|---|
| V12 — base64 | **6 998 ms** | 113,5 Mo |
| V13 — Blob | **2 ms** | 97,8 Mo |

IndexedDB stocke nativement les `Blob` : la copie de travail y est rangée telle quelle,
sans canvas ni base64. Le plafond de 600 photos, qui abandonnait silencieusement les
images au-delà, n'a plus lieu d'être. Le fichier projet `.json` continue d'utiliser le
base64 — c'est du JSON, il ne peut pas contenir de binaire.

## V12 — lot 1 : corrections

Sept défauts constatés en lecture de code, reproduits en navigateur puis corrigés.
Chaque point ci-dessous a été vérifié avant/après (Chromium, `tools/studio-planches/test/`).

### 1. « Dossier prod HD » livrait des vignettes 1200 px

Depuis la V11, l'import remplaçait le fichier d'origine par la copie de travail réduite
(`matchedFiles[code] = localBlobs[code]`). Les exports imprimeur — dossier prod HD et zip —
lisaient cette copie : l'imprimeur recevait du 1200 px / JPEG 85 %.

Règle posée en V12 :

| Stockage | Contenu | Usage |
|---|---|---|
| `matchedFiles[code]` | fichier d'origine, pleine résolution | dossier prod HD, zip |
| `localBlobs[code]` | copie allégée 1200 px | affichage, PDF, HTML, sauvegarde projet |

Un objet `File` n'est qu'une référence disque/réseau : le conserver ne coûte pas de mémoire,
contrairement aux images décodées. L'extension du fichier écrit suit désormais le type réel
du blob (un contenu JPEG nommé `.png` produisait un fichier illisible).
Un projet rouvert depuis un `.json` contient des images ré-encodées à ~1600 px : ce n'est pas
du HD, l'export le signale avant de partir.

### 2. Un article repris sur deux planches : la 2ᵉ vignette restait vide

`showCardPhoto`, `applyRefToCard`, `setCardImage` et la restauration de projet visaient
`document.querySelector` (singulier) : seule la première vignette du code était servie.
Remplacé par `cardsOf(code)` qui rend toutes les vignettes.

Conséquences traitées au passage : suppression d'une vignette, changement de code et pose
d'une photo ne purgent la fiche produit et la photo que si l'article ne figure plus sur
aucune planche. Chaque vignette connaît sa planche d'appartenance (`card._sec`) au lieu de
chercher la première correspondance dans `PAGES`.

### 3. Reconstruire depuis Excel ne remettait rien à zéro

`buildFromExcel` ne vidait ni `PRODUCTS`, ni `matchedFiles`, ni `localBlobs`, ni `manualSet` :
photos et prix du catalogue précédent ressortaient sur les codes identiques.
Ajout de `resetWorkspace()` (avec libération des URL blob, qui fuyaient à chaque
reconstruction) et d'une confirmation avant d'écraser un montage en cours.

### 4. Deux formats de prix sur une même planche

Le prix issu de l'Excel de structure était stocké brut (`2490`), celui issu de la base
articles passait par `fmtPrix` (`2 490 F`). Les deux sources passent maintenant par `fmtPrix`.

### 5. « Manquants » silencieux en `file://`

`navigator.clipboard` n'existe pas hors contexte sécurisé : exception levée avant l'`alert`,
bouton sans effet ni message. Chaîne de repli : presse-papier → `execCommand('copy')` →
fichier `references-sans-photo.txt` téléchargeable.

### 6. Un libellé contenant `<` ou `"` cassait la vignette

Les vignettes sont construites en `innerHTML` avec interpolation directe. Sur la V11,
`TV 55" LED <SMART> & CO` s'affichait `TV 55" LED  & CO` — le `<SMART>` était avalé comme
une balise, sans erreur visible. Idem pour les titres de planche. Ajout de `esc()` / `escA()`
sur toutes les interpolations (contenu et attributs).

### 7. Lâcher une photo à côté d'une vignette faisait perdre le travail

Le dépôt n'était géré que sur les vignettes ; ailleurs, le navigateur ouvrait l'image et
quittait la page. Le dépôt est maintenant capté sur toute la page et lance l'import de masse,
dossiers compris (parcours récursif via `webkitGetAsEntry`). Ajout d'un `beforeunload`
qui prévient tant qu'un montage n'est pas sauvegardé photos comprises.

---

## Suite prévue

- **Lot 2 — confort de montage** : réordonner et déplacer les vignettes entre planches,
  sommaire, recherche de référence, annuler/rétablir, ajout et suppression de planche.
- **Lot 3 — performance gros volumes** : autosave en `Blob` plutôt qu'en base64
  (aujourd'hui jusqu'à 600 photos ré-encodées toutes les 3 secondes), rendu virtualisé,
  reprise de projet instantanée.
- **Lot 4 — qualité des exports** : PDF paramétrable (colonnes, format de vignette,
  page de garde, pagination), exports HTML et Excel enrichis.

## Points signalés, non traités

- **Dépendance à quatre CDN** (`xlsx`, `jszip`, `jspdf`, Google Fonts). Hors ligne ou
  derrière un filtrage réseau, l'outil se charge mais l'import Excel échoue sans message.
  À embarquer dans le fichier si l'outil doit tourner en magasin.
- **`parseRemise` devine** : un nombre ≤ 100 sans devise est lu comme un pourcentage.
  Une remise saisie « 50 F » s'imprime « -50 % ». À rendre explicite.
