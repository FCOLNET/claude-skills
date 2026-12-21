// V50 — l'outil ne doit pas envoyer vers un bouton absent de l'écran.
//
// Depuis la V16, le bouton d'import change de nom selon le navigateur :
//   · File System Access disponible (Chrome, Edge) → « 🎯 Chercher les photos » apparaît,
//     et « 📁 Dossier photos » est rétrogradé en « 📁 Tout charger » ;
//   · ailleurs → pas de recherche ciblée, et le bouton reprend son nom « 📁 Dossier photos ».
//
// Trois textes de l'outil nommaient « 📁 Dossier photos » en dur. Sous Chrome — le cas de
// tout le monde ici — ils envoyaient donc vers un bouton qui n'existe pas à l'écran. Ce
// n'est pas une faute d'orthographe : quelqu'un qui cherche un bouton qu'on lui nomme et
// ne le trouve pas en conclut que l'outil a perdu une fonction.
//
// Les contrôles lisent le texte RÉELLEMENT affiché, dans les deux navigateurs, en
// retirant puis en rendant showDirectoryPicker.
import { chromium } from 'playwright-core';
import { EXE } from './chrome.mjs';
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('dialog', d => d.accept(''));
await p.goto('file://' + process.argv[2]);
for (const lib of process.argv.slice(3)) await p.addScriptTag({ path: lib });
await p.waitForTimeout(400);
const res = [];
const ck = (n, ok, d) => { res.push(ok); console.log((ok ? '  OK   ' : '  ECHEC') + ' | ' + n + (ok ? '' : '  -> ' + d)); };

// Relève, pour un navigateur donné, le nom des boutons ET les textes qui les nomment.
const releve = (avecFSA) => p.evaluate(async (fsa) => {
  if (!fsa) {
    if (!window.__vraiPicker) window.__vraiPicker = window.showDirectoryPicker;
    delete window.showDirectoryPicker;
  } else if (window.__vraiPicker) {
    window.showDirectoryPicker = window.__vraiPicker;
  }
  setupImportButtons();

  // L'encart « Récupérer les N photos manquantes »
  PAGES = [{ pg: 'TEST', codes: [] }]; PRODUCTS = {};
  for (let i = 0; i < 5; i++) {
    const c = String(105140 + i);
    PAGES[0].codes.push(c);
    PRODUCTS[c] = { lib: 'ART ' + i, prix: '990 F', prixInit: '', prixPromo: '', remise: '', photo: '' };
  }
  for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  PHOTO_SRC_DIR = '';
  renderBuilder();
  await new Promise(r => setTimeout(r, 60));
  const encart = (document.getElementById('photoFolders') || {}).innerText || '';

  // La fenêtre « commande à coller »
  const o0 = document.getElementById('cmdOverlay'); if (o0) o0.remove();
  showCommandOverlay('robocopy "X" "Y" "105140.*"', 5);
  const ov = document.getElementById('cmdOverlay');
  const commande = ov ? ov.innerText : '';
  if (ov) ov.remove();

  return {
    nomImport: nomImport(),
    cible: { cache: document.getElementById('pickTargetedBtn').classList.contains('hidden') },
    pick: document.getElementById('pickBtn').textContent,
    encart, commande,
    // Il y a plusieurs .subhint dans la page : on veut celle qui porte le mode d'emploi.
    notice: ([...document.querySelectorAll('.subhint')]
      .find(x => /Base articles/.test(x.innerText)) || {}).innerText || ''
  };
}, avecFSA);

// ---- 1. navigateur AVEC recherche ciblée (Chrome, Edge : le cas réel) -----------
const a = await releve(true);
ck('avec recherche ciblée, le bouton ciblé est visible', !a.cible.cache, JSON.stringify(a.cible));
ck('avec recherche ciblée, l\'autre bouton s\'appelle « Tout charger »',
  a.pick.includes('Tout charger'), JSON.stringify(a.pick));
ck('nomImport() renvoie le bouton réellement affiché',
  a.nomImport === '🎯 Chercher les photos', JSON.stringify(a.nomImport));
ck('l\'encart de récupération ne nomme pas un bouton absent',
  a.encart.includes('🎯 Chercher les photos') && !a.encart.includes('📁 Dossier photos'),
  JSON.stringify(a.encart.slice(0, 220)));
ck('la fenêtre de commande ne nomme pas un bouton absent',
  a.commande.includes('🎯 Chercher les photos') && !a.commande.includes('📁 Dossier photos'),
  JSON.stringify(a.commande.slice(0, 260)));

// ---- 2. navigateur SANS recherche ciblée -----------------------------------------
const s = await releve(false);
ck('sans recherche ciblée, le bouton ciblé est masqué', s.cible.cache, JSON.stringify(s.cible));
ck('sans recherche ciblée, le bouton reprend le nom « Dossier photos »',
  s.pick.includes('Dossier photos'), JSON.stringify(s.pick));
ck('nomImport() suit le navigateur',
  s.nomImport === '📁 Dossier photos', JSON.stringify(s.nomImport));
ck('l\'encart de récupération nomme alors « Dossier photos »',
  s.encart.includes('📁 Dossier photos') && !s.encart.includes('🎯 Chercher les photos'),
  JSON.stringify(s.encart.slice(0, 220)));
ck('la fenêtre de commande nomme alors « Dossier photos »',
  s.commande.includes('📁 Dossier photos'), JSON.stringify(s.commande.slice(0, 260)));

// ---- 3. la notice explique les deux boutons --------------------------------------
ck('la notice explique à quoi sert chacun des deux boutons',
  /🎯 Chercher les photos/.test(a.notice) && /📁 Tout charger/.test(a.notice)
  && /Dossier photos/.test(a.notice), JSON.stringify(a.notice.slice(0, 200)));

// ---- 4. plus aucun nom de bouton écrit en dur dans un texte visible ---------------
// Le repli de targetedImport est la seule exception légitime : il n'est atteint que
// lorsque la recherche ciblée n'existe pas, donc « Dossier photos » y est exact.
// Trois lignes ont le droit de porter ce texte, et trois seulement :
//   · la définition de nomImport(), qui le renvoie ;
//   · setupImportButtons(), qui pose le libellé du bouton ;
//   · le repli de targetedImport(), atteint uniquement sans recherche ciblée.
// Une quatrième signifierait qu'un message s'est remis à nommer le bouton en dur.
const dur = await p.evaluate(() => {
  const src = [...document.querySelectorAll('script')]
    .map(s => s.textContent).filter(t => t && t.includes('function nomImport')).join('\n');
  return src.split('\n')
    .filter(l => l.includes('📁 Dossier photos') && !l.trim().startsWith('//'))
    .map(l => l.trim().slice(0, 90));
});
ck('aucun message ne nomme le bouton en dur : seules les trois lignes légitimes subsistent',
  dur.length === 3
  && dur.some(l => l.startsWith('return window.showDirectoryPicker'))
  && dur.some(l => l.startsWith("d.textContent="))
  && dur.some(l => /Utilise/.test(l)),
  JSON.stringify(dur));

// On rend le navigateur à son état normal pour ne pas polluer une suite voisine.
await p.evaluate(() => { if (window.__vraiPicker) window.showDirectoryPicker = window.__vraiPicker; setupImportButtons(); });

if (errs.length) console.log('Erreurs JS : ' + errs.join(' | '));
console.log('  info  | ' + res.filter(Boolean).length + ' / ' + res.length + ' contrôles V50');
await b.close();
