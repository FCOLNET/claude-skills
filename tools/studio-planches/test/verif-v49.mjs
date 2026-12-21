// V49 — « remplacer » ne veut pas dire la même chose selon la source.
//
// Le sens de travail réel est à deux temps : d'abord le disque haute résolution, où se
// trouvent les photos retouchées ; puis le serveur, qui contient en plus tout ce qui n'a
// jamais été retouché — au mieux en JPEG. Le second passage sert donc à COMPLÉTER.
//
// Or le mode par défaut était « remplacer », choisi avant de désigner la source. Un
// second import depuis le serveur écrasait donc les PSD du disque par des JPEG bruts,
// en un clic, sans rien dire : exactement la dégradation que la V46 avait été écrite
// pour supprimer, réintroduite par le sens inverse du même geste.
//
// Le mode par défaut est désormais « automatique » et se résout AU MOMENT du clic, avec
// la nature de la source : 💎 remplace, ordinaire complète. Les contrôles vérifient les
// deux sens, et que les deux réglages explicites gardent le dernier mot.
import { chromium } from 'playwright-core';
import { EXE } from './chrome.mjs';
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('dialog', d => d.accept(d.type() === 'prompt' ? '2' : ''));
await p.goto('file://' + process.argv[2]);
for (const lib of process.argv.slice(3)) await p.addScriptTag({ path: lib });
await p.waitForTimeout(400);
const res = [];
const ck = (n, ok, d) => { res.push(ok); console.log((ok ? '  OK   ' : '  ECHEC') + ' | ' + n + (ok ? '' : '  -> ' + d)); };

await p.evaluate(() => {
  const CODES = ['057071', '077323', '083114'];
  window.__photo = async (w, h, nom) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.fillStyle = '#39c'; cx.fillRect(0, 0, w, h);
    return new File([await new Promise(r => cv.toBlob(r, 'image/jpeg', .9))], nom, { type: 'image/jpeg' });
  };
  window.__dossier = fichiers => ({
    name: 'FAUX', kind: 'directory',
    async getFileHandle(n) {
      if (!(n in fichiers)) { const e = new Error('absent'); e.name = 'NotFoundError'; throw e; }
      return { kind: 'file', name: n, getFile: async () => fichiers[n] };
    },
    async queryPermission() { return 'granted'; },
    async requestPermission() { return 'granted'; },
    async *values() { for (const n of Object.keys(fichiers)) yield { kind: 'file', name: n, getFile: async () => fichiers[n] }; }
  });
  // `nServies` références déjà pourvues d'une photo basse définition ; les autres vides.
  // Deux sur trois, pour que « compléter » ait quelque chose à compléter et qu'on voie
  // les deux effets d'un seul coup : ce qui est gardé, et ce qui est servi.
  window.__semer = async (nServies) => {
    resetWorkspace();
    PAGES = [{ pg: 'Jouets', codes: CODES.slice(), pagesContenu: [CODES.slice()] }];
    PRODUCTS = {
      '057071': { lib: 'Coloration', prix: '490 F' },
      '077323': { lib: 'Jouet plongeant', prix: '1 690 F' },
      '083114': { lib: 'Vélo 16 pouces', prix: '14 900 F' }
    };
    for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
    for (const k of Object.keys(localBlobs)) delete localBlobs[k];
    restoredPhotos.clear();
    renderBuilder();
    for (const c of CODES.slice(0, nServies)) {
      matchedFiles[c] = await window.__photo(40, 30, c + '-BASSEDEF.jpg');
      restoredPhotos.add(c);
    }
  };
  window.__noms = () => CODES.map(c => (matchedFiles[c] || {}).name || '—');
  window.__neuf = async () => {
    const f = {};
    for (const c of CODES) f[c + '.jpg'] = await window.__photo(400, 300, c + '.jpg');
    return window.__dossier(f);
  };
  // Parcours complet depuis la fenêtre : c'est le seul moyen de prouver que le réglage
  // est relu au moment du clic, et non figé à l'ouverture.
  window.__parcours = async (hdSource, choix, nServies) => {
    const o = document.getElementById('srcOverlay'); if (o) o.remove();
    await window.__semer(nServies === undefined ? 2 : nServies);
    SOURCES = [{ id: 'z', nom: hdSource ? 'Disque HD' : 'Serveur', hd: hdSource, handle: await window.__neuf() }];
    const vrai = window.sourcesCharger;
    window.sourcesCharger = async () => SOURCES;      // un faux handle ne survit pas à IndexedDB
    try {
      await showSourceChoice();
      const ov = document.getElementById('srcOverlay');
      if (choix) ov.querySelector('input[name="srcMode"][value="' + choix + '"]').checked = true;
      [...ov.querySelectorAll('button')].find(x => x.textContent === 'Chercher ici').click();
      await new Promise(r => setTimeout(r, 900));
    } finally { window.sourcesCharger = vrai; }
    return window.__noms();
  };
});

// --- 1. les trois réglages, et « automatique » coché par défaut ----------------
const t1 = await p.evaluate(async () => {
  const o = document.getElementById('srcOverlay'); if (o) o.remove();
  await window.__semer(2);
  SOURCES = [];
  await showSourceChoice();
  const ov = document.getElementById('srcOverlay');
  const vals = [...ov.querySelectorAll('input[name="srcMode"]')].map(x => x.value);
  const coche = (ov.querySelector('input[name="srcMode"]:checked') || {}).value;
  const texte = (ov.querySelector('#srcMode') || {}).innerText || '';
  ov.remove();
  return { vals, coche, texte };
});
ck('les trois réglages sont proposés',
  JSON.stringify(t1.vals) === JSON.stringify(['auto', 'completer', 'remplacer']), JSON.stringify(t1.vals));
ck('« automatique » est le réglage par défaut', t1.coche === 'auto', JSON.stringify(t1.coche));
ck('le réglage automatique dit sur quoi il se décide',
  /💎/.test(t1.texte) && /haute résolution/i.test(t1.texte), JSON.stringify(t1.texte.slice(0, 160)));

// --- 2. automatique + source 💎 : la haute résolution prend la place ------------
const t2 = await p.evaluate(() => window.__parcours(true, null));
ck('automatique sur une source 💎 : les photos posées sont remplacées',
  t2.every(n => n.endsWith('.jpg') && !n.includes('BASSEDEF')), JSON.stringify(t2));

// --- 3. automatique + source ordinaire : on complète, on ne dégrade pas ---------
const t3 = await p.evaluate(() => window.__parcours(false, null));
ck('automatique sur une source ordinaire : les photos posées sont conservées',
  t3[0].includes('BASSEDEF') && t3[1].includes('BASSEDEF'), JSON.stringify(t3));
ck('automatique sur une source ordinaire : la référence sans photo est quand même servie',
  t3[2] === '083114.jpg', JSON.stringify(t3));

// --- 4. les réglages explicites gardent le dernier mot -------------------------
const t4 = await p.evaluate(() => window.__parcours(true, 'completer'));
ck('« les garder » l\'emporte sur une source 💎',
  t4[0].includes('BASSEDEF') && t4[1].includes('BASSEDEF') && t4[2] === '083114.jpg', JSON.stringify(t4));

const t5 = await p.evaluate(() => window.__parcours(false, 'remplacer'));
ck('« les remplacer » l\'emporte sur une source ordinaire',
  t5.every(n => !n.includes('BASSEDEF')), JSON.stringify(t5));

// --- 5. la voie « choisir un dossier maintenant » suit la case 💎 ---------------
const t6 = await p.evaluate(async () => {
  const faire = async (coche) => {
    const o = document.getElementById('srcOverlay'); if (o) o.remove();
    await window.__semer(2);
    SOURCES = [];
    const vraiPicker = window.showDirectoryPicker;
    window.showDirectoryPicker = async () => await window.__neuf();
    try {
      await showSourceChoice();
      const ov = document.getElementById('srcOverlay');
      ov.querySelector('#srcMem').checked = false;     // ne pas polluer le registre
      ov.querySelector('#srcHd').checked = coche;
      [...ov.querySelectorAll('button')].find(x => /Choisir le dossier/.test(x.textContent)).click();
      await new Promise(r => setTimeout(r, 900));
    } finally { window.showDirectoryPicker = vraiPicker; }
    return window.__noms();
  };
  return { hd: await faire(true), ordinaire: await faire(false) };
});
ck('un dossier neuf coché 💎 remplace les photos posées',
  t6.hd.every(n => !n.includes('BASSEDEF')), JSON.stringify(t6.hd));
ck('un dossier neuf non coché 💎 complète sans dégrader',
  t6.ordinaire[0].includes('BASSEDEF') && t6.ordinaire[2] === '083114.jpg', JSON.stringify(t6.ordinaire));

// --- 6. sans photo posée, la question ne se pose pas ---------------------------
const t7 = await p.evaluate(async () => {
  const o = document.getElementById('srcOverlay'); if (o) o.remove();
  await window.__semer(0);
  SOURCES = [];
  await showSourceChoice();
  const ov = document.getElementById('srcOverlay');
  const bloc = !!ov.querySelector('#srcMode');
  ov.remove();
  return { bloc };
});
ck('aucune photo posée : le réglage n\'est pas affiché', !t7.bloc, JSON.stringify(t7));

if (errs.length) console.log('Erreurs JS : ' + errs.join(' | '));
console.log('  info  | ' + res.filter(Boolean).length + ' / ' + res.length + ' contrôles V49');
await b.close();
