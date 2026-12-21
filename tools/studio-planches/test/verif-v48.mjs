// V48 — un champ vide doit se voir vide.
//
// Le défaut corrigé ici n'était pas une panne : tout le code fonctionnait. Le champ
// « Dossier des photos sur le serveur » affichait en gris clair un chemin complet et
// plausible — l'adresse réelle du serveur de la maison — à titre d'exemple. Rien à
// l'écran ne distinguait ce texte grisé d'une valeur enregistrée. On cliquait sur
// « Copier les N photos en local », et une fenêtre modale venait recouvrir le champ
// pour réclamer le chemin qu'on croyait justement y lire.
//
// Les contrôles portent donc sur ce qui se VOIT, pas sur ce qui se calcule :
//   · le texte grisé se lit-il comme un exemple ;
//   · le raccourci est-il proposé, et un seul clic suffit-il ;
//   · le message d'erreur reste-t-il à côté du champ au lieu de le masquer ;
//   · le message nomme-t-il le malentendu, au lieu de répéter l'ordre incompris.
import { chromium } from 'playwright-core';
import { EXE } from './chrome.mjs';
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
// On ENREGISTRE les fenêtres modales au lieu de les avaler : leur absence est
// précisément ce que plusieurs contrôles vérifient.
let dialogs = [];
p.on('dialog', d => { dialogs.push(d.message()); d.accept(''); });
await p.goto('file://' + process.argv[2]);
for (const lib of process.argv.slice(3)) await p.addScriptTag({ path: lib });
await p.waitForTimeout(400);
const res = [];
const ck = (n, ok, d) => { res.push(ok); console.log((ok ? '  OK   ' : '  ECHEC') + ' | ' + n + (ok ? '' : '  -> ' + d)); };

// Prépare une planche dont les photos manquent toutes. `avecChemin` dit combien de
// produits portent un chemin complet : le champ n'apparaît que s'il en manque.
const prep = (avecChemin, memorise) => p.evaluate(async (o) => {
  PAGES = [{ pg: 'TEST', codes: [] }]; PRODUCTS = {};
  for (let i = 0; i < 5; i++) {
    const c = String(105140 + i);
    PAGES[0].codes.push(c);
    PRODUCTS[c] = {
      lib: 'ART ' + i, prix: '990 F', prixInit: '', prixPromo: '', remise: '',
      photo: i < o.avecChemin ? '\\\\SRV\\PHOTOS\\' + c + '.jpg' : ''
    };
  }
  // L'encart refuse de se reconstruire tant que le focus est dedans : sans ce blur,
  // la préparation suivante hériterait silencieusement de l'état du contrôle précédent.
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
  PHOTO_SRC_DIR = o.memorise || '';
  renderBuilder();
  await new Promise(r => setTimeout(r, 60));
}, { avecChemin, memorise });

const lire = () => p.evaluate(() => {
  const i = document.getElementById('photoSrcDir');
  const e = document.getElementById('photoSrcErr');
  const box = document.getElementById('photoFolders');
  const chips = [...box.querySelectorAll('button[data-src]')].map(x => ({ src: x.dataset.src, texte: x.textContent }));
  return {
    champ: !!i,
    placeholder: i ? i.placeholder : null,
    valeur: i ? i.value : null,
    bordure: i ? i.style.borderColor : null,
    erreurVisible: !!(e && e.style.display !== 'none' && e.textContent),
    erreurTexte: e ? e.textContent : '',
    chips,
    srcDir: PHOTO_SRC_DIR
  };
});

// ---- 1. le texte grisé ne doit pas ressembler à une adresse enregistrée ----------
await prep(0, '');
let v = await lire();
ck('le champ dossier est proposé', v.champ, 'absent');
ck('le texte grisé s\'annonce comme un exemple',
  /exemple/i.test(v.placeholder || ''), JSON.stringify(v.placeholder));
ck('le texte grisé ne contient plus d\'adresse serveur réelle',
  !/\d+\.\d+\.\d+\.\d+/.test(v.placeholder || ''), JSON.stringify(v.placeholder));
ck('le champ est bien vide, pas prérempli', v.valeur === '', JSON.stringify(v.valeur));

// ---- 2. le raccourci est offert, et il porte le vrai chemin ---------------------
ck('un raccourci est proposé quand le champ est vide', v.chips.length >= 1, JSON.stringify(v.chips));
ck('le raccourci porte l\'adresse réelle du serveur',
  v.chips.some(c => /10\.10\.101\.52/.test(c.src)), JSON.stringify(v.chips));
ck('le raccourci affiche le chemin qu\'il va poser',
  v.chips.every(c => c.texte.trim() === c.src), JSON.stringify(v.chips));

// ---- 3. le bouton signale SANS fenêtre modale, et à côté du champ ---------------
dialogs = [];
await p.evaluate(() => {
  const btn = [...document.querySelectorAll('#photoFolders button')].find(x => /Copier les/.test(x.textContent));
  btn.click();
});
await p.waitForTimeout(120);
v = await lire();
ck('aucune fenêtre modale ne recouvre le champ', dialogs.length === 0, JSON.stringify(dialogs));
ck('le message s\'affiche sous le champ', v.erreurVisible, 'invisible');
ck('le message nomme le malentendu (un exemple, pas une valeur)',
  /exemple/i.test(v.erreurTexte) && /vide/i.test(v.erreurTexte), JSON.stringify(v.erreurTexte));
ck('le champ est marqué visuellement',
  /179|B3122B|rgb/i.test(v.bordure || ''), JSON.stringify(v.bordure));

// ---- 4. le même signalement pour le bouton .bat ---------------------------------
await prep(0, '');
dialogs = [];
await p.evaluate(() => {
  const btn = [...document.querySelectorAll('#photoFolders button')].find(x => /\.bat/.test(x.textContent));
  btn.click();
});
await p.waitForTimeout(120);
v = await lire();
ck('le bouton .bat signale de la même façon',
  dialogs.length === 0 && v.erreurVisible, JSON.stringify({ dialogs, err: v.erreurVisible }));

// ---- 5. un clic suffit, et la commande se construit ------------------------------
await prep(0, '');
const apres = await p.evaluate(async () => {
  const chip = document.querySelector('#photoFolders button[data-src]');
  chip.click();
  await new Promise(r => setTimeout(r, 80));
  const i = document.getElementById('photoSrcDir');
  const c = buildCopyCommand([...new Set(allCodes())]);
  return {
    valeur: i ? i.value : null,
    srcDir: PHOTO_SRC_DIR,
    memorise: await idbGet('photoSrcDir'),
    commande: !!c,
    dossierDansCommande: c ? c.texte.includes('"\\\\10.10.101.52\\SMRC_photo"') : false,
    chipsRestants: document.querySelectorAll('#photoFolders button[data-src]').length
  };
});
ck('un clic remplit le champ', apres.valeur === '\\\\10.10.101.52\\SMRC_photo', JSON.stringify(apres.valeur));
ck('un clic renseigne le dossier utilisé par la copie',
  apres.srcDir === '\\\\10.10.101.52\\SMRC_photo', JSON.stringify(apres.srcDir));
ck('le dossier choisi est mémorisé', apres.memorise === '\\\\10.10.101.52\\SMRC_photo', JSON.stringify(apres.memorise));
ck('la commande se construit après le clic', apres.commande && apres.dossierDansCommande, JSON.stringify(apres));
ck('les raccourcis disparaissent une fois le champ rempli', apres.chipsRestants === 0, apres.chipsRestants);

// ---- 6. taper dans le champ efface le signalement -------------------------------
await prep(0, '');
await p.evaluate(() => {
  const btn = [...document.querySelectorAll('#photoFolders button')].find(x => /Copier les/.test(x.textContent));
  btn.click();
});
await p.waitForTimeout(100);
await p.fill('#photoSrcDir', '\\\\AUTRE\\PHOTOS');
await p.waitForTimeout(80);
v = await lire();
ck('taper dans le champ efface le message', !v.erreurVisible, JSON.stringify(v.erreurTexte));
ck('taper dans le champ enlève le marquage rouge',
  !/179, 18, 43|B3122B/i.test(v.bordure || ''), JSON.stringify(v.bordure));

// ---- 7. un dossier déjà mémorisé s'affiche comme une valeur, sans raccourcis ------
await prep(0, '\\\\10.10.101.52\\SMRC_photo');
v = await lire();
ck('un dossier mémorisé est affiché dans le champ',
  v.valeur === '\\\\10.10.101.52\\SMRC_photo', JSON.stringify(v.valeur));
ck('aucun raccourci ne vient proposer d\'écraser une saisie', v.chips.length === 0, JSON.stringify(v.chips));

// ---- 8. un dossier lu dans le fichier remplit le champ, sans raccourci ------------
// Quand le fichier de planches donne lui-même des chemins, le champ est prérempli avec
// le premier dossier trouvé. Il n'est donc pas vide, et aucun raccourci n'est proposé :
// l'exemple de la maison n'a pas à venir concurrencer ce que le fichier a fourni.
await prep(2, '');
v = await lire();
ck('un dossier lu dans le fichier source remplit le champ',
  /SRV/.test(v.valeur || ''), JSON.stringify(v.valeur));
ck('aucun raccourci ne concurrence le dossier venu du fichier',
  v.chips.length === 0, JSON.stringify(v.chips));

if (errs.length) console.log('Erreurs JS : ' + errs.join(' | '));
console.log('  info  | ' + res.filter(Boolean).length + ' / ' + res.length + ' contrôles V48');
await b.close();
