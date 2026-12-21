# Vérifications navigateur

Rejoue dans un vrai navigateur (Chromium headless) les correctifs de chaque version.
Les suites s'exécutent toutes sur la **version courante** : elles servent de tests de
non-régression cumulés.

```bash
npm i playwright-core
node verif-v47.mjs ../studio-planches-v47.html \
     node_modules/xlsx/dist/xlsx.full.min.js node_modules/jszip/dist/jszip.min.js
```

Tout argument placé après le fichier de l'outil est injecté dans la page. C'est ainsi
qu'on fournit `xlsx` et `jszip` en local : la page les charge normalement depuis un CDN,
inaccessible hors ligne. Les messages `ERR_TUNNEL_CONNECTION_FAILED` en fin de sortie
sont donc attendus — ce sont les quatre CDN (xlsx, jszip, jspdf, Google Fonts).

Chromium est localisé par `chrome.mjs` : la variable d'environnement `CHROME` si elle est
donnée, sinon `/opt/pw-browsers`, le cache Playwright, puis les navigateurs du système.
Le chemin n'est plus codé en dur dans les suites — son numéro de version change avec la
machine, et toutes tombaient d'un coup, en silence : un lancement raté ne produit aucun
contrôle en échec, seulement aucun contrôle.

Jouer toutes les suites :

```bash
for f in $(ls verif-v*.mjs | sort -t v -k3 -n); do
  node "$f" ../studio-planches-v47.html \
       node_modules/xlsx/dist/xlsx.full.min.js node_modules/jszip/dist/jszip.min.js
done
```

## Un piège de ces suites : la hauteur de la page

`#worktable` est dans le flux du document. Les contrôles qui simulent un vrai glisser à
la souris (`verif-v39`) exigent que les deux extrémités soient à l'écran en même temps :
quelques lignes de plus dans l'aide en haut de page suffisaient à faire sortir la cible
de la fenêtre, et le contrôle se déclarait « cible hors fenêtre ». Le défilement est donc
appliqué à la **cible**, jamais à la source : `scrollIntoViewIfNeeded` ne fait rien sur
un élément déjà visible, et la source l'est toujours.
