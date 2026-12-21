// V46 — plusieurs dossiers de photos : sources mémorisées, et surtout mode « remplacer ».
//
// Le vrai défaut corrigé ici n'est pas l'absence de choix de dossier : c'est que l'import
// SAUTAIT toute référence qui avait déjà une photo. Repasser un dossier haute résolution
// par-dessus un import basse définition ne changeait donc rien, ce qui obligeait à repartir
// d'une planche vide. Les contrôles 2 à 5 portent là-dessus, et ils comparent le FICHIER
// réellement retenu dans matchedFiles — pas un compteur, pas un message à l'écran.
//
// L'API File System Access n'existe pas en navigateur sans interface : on injecte un faux
// dossier qui répond comme un vrai (getFileHandle, values, queryPermission). C'est le
// chemin de code réel qui est exercé, pas une imitation.
import { chromium } from 'playwright-core';
import { EXE } from './chrome.mjs';
const FICHIER = process.argv[2];
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
// demanderMode() passe par prompt() : on répond « 2 » (remplacer) pour exercer ce chemin.
p.on('dialog', d => d.accept(d.type() === 'prompt' ? '2' : ''));
await p.goto('file://' + FICHIER);
for (const lib of process.argv.slice(3)) await p.addScriptTag({ path: lib });
await p.waitForTimeout(400);
const res = [];
const ck = (n, ok, d) => { res.push(ok); console.log((ok ? '  OK   ' : '  ECHEC') + ' | ' + n + (ok ? '' : '  -> ' + d)); };

// Outillage commun injecté une fois : fabrique de photos, faux dossier, semis de planche.
await p.evaluate(() => {
  window.__photo = async (w, h, nom) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.fillStyle = '#39c'; cx.fillRect(0, 0, w, h);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
    return new File([blob], nom, { type: 'image/jpeg' });
  };
  // Un vrai FileSystemDirectoryHandle est clonable par IndexedDB ; un objet porteur de
  // méthodes ne l'est pas. Pour les contrôles de mémorisation on prend donc un substitut
  // sans méthode — la fenêtre de choix ne lit de toute façon que nom, hd et id.
  window.__handlePlat = () => ({ name: 'FAUX', kind: 'directory' });
  // Un faux handle de dossier : même surface que celui de showDirectoryPicker.
  window.__dossier = (fichiers, perm) => ({
    name: 'FAUX', kind: 'directory',
    _demandes: 0,
    async getFileHandle(n) {
      if (!(n in fichiers)) { const e = new Error('absent'); e.name = 'NotFoundError'; throw e; }
      return { kind: 'file', name: n, getFile: async () => fichiers[n] };
    },
    async queryPermission() { return perm === undefined ? 'granted' : perm; },
    async requestPermission() { this._demandes++; return perm === 'prompt' ? 'granted' : 'denied'; },
    async *values() {
      for (const n of Object.keys(fichiers)) {
        yield { kind: 'file', name: n, getFile: async () => fichiers[n] };
      }
    }
  });
  // Trois références sur une planche, chacune déjà servie par une photo « basse def ».
  window.__semer = async (avecPhotos) => {
    resetWorkspace();
    PAGES = [{ pg: 'Jouets', codes: ['057071', '077323', '083114'],
               pagesContenu: [['057071', '077323', '083114']] }];
    PRODUCTS = {
      '057071': { lib: 'Coloration', prix: '490 F' },
      '077323': { lib: 'Jouet plongeant', prix: '1 690 F' },
      '083114': { lib: 'Vélo 16 pouces', prix: '14 900 F' }
    };
    for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
    for (const k of Object.keys(localBlobs)) delete localBlobs[k];
    restoredPhotos.clear();
    renderBuilder();
    if (avecPhotos) {
      for (const c of ['057071', '077323', '083114']) {
        matchedFiles[c] = await window.__photo(40, 30, c + '-BASSEDEF.jpg');
        restoredPhotos.add(c);          // comme après une reprise de projet
      }
    }
  };
  window.__noms = () => ['057071', '077323', '083114']
    .map(c => (matchedFiles[c] || {}).name || '—');
});

// --- 1. le bloc des sources est bien en place --------------------------------
const t1 = await p.evaluate(() => ({
  sources: Array.isArray(SOURCES),
  fns: ['sourcesCharger', 'sourcesEnregistrer', 'sourceOuvrir', 'demanderMode',
        'showSourceChoice', 'ingestAvecMode', 'nbPhotosPosees']
    .filter(f => typeof window[f] !== 'function')
}));
ck('le registre de sources et ses fonctions existent',
  t1.sources && t1.fns.length === 0, JSON.stringify(t1));

// --- 2. mode « compléter » : on ne touche pas aux photos déjà posées ---------
const t2 = await p.evaluate(async () => {
  await window.__semer(true);
  const hd = {};
  for (const c of ['057071', '077323', '083114']) hd[c + '.jpg'] = await window.__photo(400, 300, c + '.jpg');
  await ingestFiles(Object.values(hd), false);
  return window.__noms();
});
ck('mode « compléter » : les photos déjà posées sont conservées',
  t2.every(n => n.includes('BASSEDEF')), JSON.stringify(t2));

// --- 3. mode « remplacer » : la photo haute résolution prend la place --------
// C'est le contrôle central de la V46. Avant, ce cas renvoyait les trois BASSEDEF.
const t3 = await p.evaluate(async () => {
  await window.__semer(true);
  const hd = [];
  for (const c of ['057071', '077323', '083114']) hd.push(await window.__photo(400, 300, c + '.jpg'));
  await ingestFiles(hd, true);
  return window.__noms();
});
ck('mode « remplacer » : les photos sont écrasées par celles du nouveau dossier',
  t3.length === 3 && t3.every((n, i) => n === ['057071.jpg', '077323.jpg', '083114.jpg'][i]),
  JSON.stringify(t3));

// --- 4. en mode remplacer, « (1) » n'écrase pas la photo principale ----------
// Le tri place « 077323.jpg » avant « 077323 (1).jpg ». Sans garde-fou, la boucle
// d'écrasement laisserait passer la seconde et la planche changerait de photo.
const t4 = await p.evaluate(async () => {
  await window.__semer(true);
  const liste = [
    await window.__photo(400, 300, '077323 (1).jpg'),
    await window.__photo(400, 300, '077323.jpg')
  ];
  await ingestFiles(liste, true);
  return (matchedFiles['077323'] || {}).name;
});
ck('en mode remplacer, un doublon « (1) » n\'écrase pas la photo principale',
  t4 === '077323.jpg', String(t4));

// --- 5. une photo fraîche du disque redevient du HD imprimeur ----------------
// isHD() servait à avertir avant un export HD. Après une reprise de projet puis un
// nouvel import, la référence restait marquée « allégée » alors qu'elle ne l'était plus.
const t5 = await p.evaluate(async () => {
  await window.__semer(true);
  const avant = isHD('077323');
  await ingestFiles([await window.__photo(400, 300, '077323.jpg')], true);
  return { avant, apres: isHD('077323') };
});
ck('après un import frais, la référence est de nouveau reconnue haute résolution',
  t5.avant === false && t5.apres === true, JSON.stringify(t5));

// --- 6. les sources se mémorisent et se relisent -----------------------------
const t6 = await p.evaluate(async () => {
  SOURCES = [{ id: 's1', nom: 'PHOTOS NPC (disque D)', hd: true, handle: window.__handlePlat() }];
  await sourcesEnregistrer();
  SOURCES = [];
  await sourcesCharger();
  return { n: SOURCES.length, nom: (SOURCES[0] || {}).nom, hd: (SOURCES[0] || {}).hd };
});
ck('une source mémorisée est relue avec son nom et son marquage HD',
  t6.n === 1 && t6.nom === 'PHOTOS NPC (disque D)' && t6.hd === true, JSON.stringify(t6));

// --- 7. permission déjà accordée : on ne redemande rien ----------------------
const t7 = await p.evaluate(async () => {
  const d = window.__dossier({}, 'granted');
  const h = await sourceOuvrir({ handle: d });
  return { ouvert: !!h, demandes: d._demandes };
});
ck('une source déjà autorisée est rouverte sans redemander la permission',
  t7.ouvert && t7.demandes === 0, JSON.stringify(t7));

// --- 8. source périmée : disque débranché, dossier déplacé ------------------
const t8 = await p.evaluate(async () => {
  const mort = { name: 'MORT', async queryPermission() { throw new Error('périmé'); } };
  const refuse = window.__dossier({}, 'denied');
  return {
    mort: await sourceOuvrir({ handle: mort }),
    refuse: await sourceOuvrir({ handle: refuse }),
    vide: await sourceOuvrir({})
  };
});
ck('une source périmée ou refusée est détectée au lieu de lancer un import vide',
  t8.mort === null && t8.refuse === null && t8.vide === null, JSON.stringify(t8));

// --- 9. un dossier fourni n'ouvre pas le sélecteur --------------------------
// Toute la mémorisation ne sert à rien si targetedImport redemande le dossier.
const t9 = await p.evaluate(async () => {
  await window.__semer(false);
  let appels = 0;
  window.showDirectoryPicker = async () => { appels++; throw Object.assign(new Error('x'), { name: 'AbortError' }); };
  const d = window.__dossier({
    '057071.jpg': await window.__photo(400, 300, '057071.jpg'),
    '077323.jpg': await window.__photo(400, 300, '077323.jpg'),
    '083114.jpg': await window.__photo(400, 300, '083114.jpg')
  });
  await targetedImport(d, false);
  return { appels, noms: window.__noms() };
});
ck('un dossier déjà ouvert est utilisé tel quel, sans redemander la sélection',
  t9.appels === 0 && t9.noms.every(n => n.endsWith('.jpg') && !n.includes('BASSEDEF')),
  JSON.stringify(t9));

// --- 10. recherche ciblée : le mode décide ce qui est visé ------------------
const t10 = await p.evaluate(async () => {
  const faire = async (remplace) => {
    await window.__semer(true);
    const d = window.__dossier({
      '057071.jpg': await window.__photo(400, 300, '057071.jpg'),
      '077323.jpg': await window.__photo(400, 300, '077323.jpg'),
      '083114.jpg': await window.__photo(400, 300, '083114.jpg')
    });
    await targetedImport(d, remplace);
    return window.__noms();
  };
  return { completer: await faire(false), remplacer: await faire(true) };
});
ck('recherche ciblée : « compléter » ignore les références servies, « remplacer » les reprend',
  t10.completer.every(n => n.includes('BASSEDEF'))
  && t10.remplacer.every(n => !n.includes('BASSEDEF')),
  JSON.stringify(t10));

// --- 11. la fenêtre de choix montre les sources et la voie classique --------
const t11 = await p.evaluate(async () => {
  window.showDirectoryPicker = async () => window.__dossier({});
  await window.__semer(true);            // des photos posées : le choix du mode doit apparaître
  SOURCES = [
    { id: 'a', nom: 'PHOTOS NPC (disque D)', hd: true, handle: window.__handlePlat() },
    { id: 'b', nom: 'Serveur catalogue', hd: false, handle: window.__handlePlat() }
  ];
  await sourcesEnregistrer();
  await showSourceChoice();
  const ov = document.getElementById('srcOverlay');
  const txt = ov ? ov.innerText : '';
  return {
    ouvert: !!ov,
    hd: txt.includes('PHOTOS NPC (disque D)'),
    autre: txt.includes('Serveur catalogue'),
    classique: txt.includes('Choisir un dossier maintenant'),
    memo: !!(ov && ov.querySelector('#srcMem')),
    marqueHd: !!(ov && ov.querySelector('#srcHd')),
    // le mode se choisit dans la fenêtre, pas dans une boîte « tapez 1 ou 2 »
    mode: !!(ov && ov.querySelector('#srcMode')),
    // V49 — le mode par défaut était « remplacer ». Il est passé à « automatique », qui
    // se résout avec la nature de la source : une source 💎 remplace, une source ordinaire
    // complète. « remplacer » en dur dégradait silencieusement une planche déjà servie
    // en haute résolution dès qu'on y ajoutait un dossier ordinaire — le sens de travail
    // réel de la responsable communication. Le comportement « remplacer » lui-même reste
    // vérifié par les contrôles 3, 4, 10 et 15.
    defautAuto: !!(ov && (ov.querySelector('input[name="srcMode"]:checked') || {}).value === 'auto')
  };
});
ck('la fenêtre liste les sources, garde la voie classique et porte le choix du mode',
  t11.ouvert && t11.hd && t11.autre && t11.classique && t11.memo && t11.marqueHd
  && t11.mode && t11.defautAuto,
  JSON.stringify(t11));

// --- 12. oublier une source la retire du registre ---------------------------
const t12 = await p.evaluate(async () => {
  const ov = document.getElementById('srcOverlay');
  const boutons = [...ov.querySelectorAll('button')].filter(b => b.textContent === '🗑');
  const avant = SOURCES.length;
  boutons[0].click();
  await new Promise(r => setTimeout(r, 200));
  return { avant, apres: SOURCES.length, restante: (SOURCES[0] || {}).nom };
});
ck('oublier une source la retire du registre',
  t12.avant === 2 && t12.apres === 1 && t12.restante === 'Serveur catalogue',
  JSON.stringify(t12));

// --- 13. le bouton 🎯 ouvre la fenêtre de choix -----------------------------
// Avant, il appelait targetedImport directement — et addEventListener lui passait
// l'évènement clic, qui deviendrait le dossier à parcourir avec la nouvelle signature.
const t13 = await p.evaluate(async () => {
  const o = document.getElementById('srcOverlay'); if (o) o.remove();
  const btn = document.getElementById('pickTargetedBtn');
  btn.classList.remove('hidden');
  btn.click();
  await new Promise(r => setTimeout(r, 250));
  const ov = document.getElementById('srcOverlay');
  return { ouvert: !!ov, titre: ov ? ov.innerText.includes('Où chercher les photos') : false };
});
ck('le bouton « Chercher les photos » ouvre la fenêtre de choix de source',
  t13.ouvert && t13.titre, JSON.stringify(t13));

// --- 14. mémoriser depuis la fenêtre enregistre nom et marquage -------------
const t14 = await p.evaluate(async () => {
  const o = document.getElementById('srcOverlay'); if (o) o.remove();
  SOURCES = []; await sourcesEnregistrer();
  await window.__semer(false);
  const hd = {
    '057071.jpg': await window.__photo(400, 300, '057071.jpg'),
    '077323.jpg': await window.__photo(400, 300, '077323.jpg'),
    '083114.jpg': await window.__photo(400, 300, '083114.jpg')
  };
  window.showDirectoryPicker = async () => window.__dossier(hd);
  await showSourceChoice();
  const ov = document.getElementById('srcOverlay');
  ov.querySelector('input[type="text"]').value = 'PHOTOS NPC (disque D)';
  [...ov.querySelectorAll('button')].find(b => b.textContent === 'Choisir le dossier…').click();
  await new Promise(r => setTimeout(r, 600));
  return { n: SOURCES.length, nom: (SOURCES[0] || {}).nom, hd: (SOURCES[0] || {}).hd,
           noms: window.__noms() };
});
ck('le dossier désigné est mémorisé sous son nom, marqué HD, et l\'import part',
  t14.n === 1 && t14.nom === 'PHOTOS NPC (disque D)' && t14.hd === true
  && t14.noms.every(n => n.endsWith('.jpg') && !n.includes('BASSEDEF')),
  JSON.stringify(t14));

// --- 15. le mode coché dans la fenêtre est celui qui s'applique --------------
// Tout le reste peut être juste et le réglage rester lettre morte si le bouton radio
// n'est pas relu au moment de lancer. On fait donc le trajet complet, deux fois,
// depuis la fenêtre elle-même.
//
// Une couture nécessaire : la fenêtre relit les sources depuis IndexedDB à son
// ouverture, et un faux dossier porteur de méthodes n'est pas clonable — il ne
// survivrait pas à l'aller-retour, et la source disparaîtrait de la liste. On neutralise
// donc la relecture le temps de ce contrôle. La mémorisation elle-même est couverte
// ailleurs (contrôles 6 et 16).
const t15b = await p.evaluate(async () => {
  const vraiCharger = window.sourcesCharger;
  window.sourcesCharger = async () => SOURCES;
  const parcours = async (choix) => {
    const o = document.getElementById('srcOverlay'); if (o) o.remove();
    await window.__semer(true);
    const hd = {};
    for (const c of ['057071', '077323', '083114']) hd[c + '.jpg'] = await window.__photo(400, 300, c + '.jpg');
    SOURCES = [{ id: 'z', nom: 'Disque HD', hd: true, handle: window.__dossier(hd, 'granted') }];
    await showSourceChoice();
    const ov = document.getElementById('srcOverlay');
    ov.querySelector('input[name="srcMode"][value="' + choix + '"]').checked = true;
    [...ov.querySelectorAll('button')].find(b => b.textContent === 'Chercher ici').click();
    await new Promise(r => setTimeout(r, 900));
    return window.__noms();
  };
  try {
    return { garder: await parcours('completer'), remplacer: await parcours('remplacer') };
  } finally { window.sourcesCharger = vraiCharger; }
});
ck('le mode coché dans la fenêtre décide réellement du sort des photos posées',
  t15b.garder.every(n => n.includes('BASSEDEF'))
  && t15b.remplacer.every(n => !n.includes('BASSEDEF')),
  JSON.stringify(t15b));

// --- 16. une mémorisation impossible est dite, pas avalée --------------------
// Le premier jet avalait l'échec d'écriture (« .catch(()=>{}) ») : les sources
// disparaissaient d'une session à l'autre sans que rien ne l'explique. C'est ce
// silence-là que ce contrôle interdit.
const t15 = await p.evaluate(async () => {
  const vrai = window.alert; const dits = [];
  window.alert = m => dits.push(String(m));
  _sourcesAlerte = false;        // le contrôle 14 a déjà consommé l'avertissement unique
  try {
    // un handle porteur de méthodes : IndexedDB refuse de le cloner
    SOURCES = [{ id: 'x', nom: 'Non clonable', hd: true, handle: window.__dossier({}) }];
    await sourcesEnregistrer();
    await sourcesEnregistrer();  // …et on ne harcèle pas : une fois suffit
    return { dits: dits.length, parle: dits.some(m => m.includes('mémoriser')) };
  } finally { window.alert = vrai; SOURCES = []; }
});
ck('un dossier que le navigateur ne sait pas mémoriser est signalé une fois, pas avalé',
  t15.dits === 1 && t15.parle, JSON.stringify(t15));

// --- 17. aucune erreur de page ----------------------------------------------
ck('aucune erreur JavaScript pendant la session', errs.length === 0, errs.slice(0, 3).join(' | '));

const ko = res.filter(x => !x).length;
console.log('\n  ' + (res.length - ko) + ' / ' + res.length + ' contrôle(s) au vert');
await b.close();
process.exit(ko ? 1 : 0);
