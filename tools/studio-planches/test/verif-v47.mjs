// V47 — priorité de format PSD > EPS > PNG > JPEG, et un aperçu malgré tout.
//
// Deux choses se jouent ici, et elles tirent en sens contraire :
//   · le fichier qui part chez InDesign doit être le PSD, qu'InDesign place avec ses
//     calques, sa transparence et son détourage ;
//   · la vignette, le PDF et la planche HTML ont besoin d'une image, et aucun navigateur
//     ne sait décoder un PSD.
// Les contrôles vérifient donc toujours les DEUX : quel fichier est retenu en production
// (matchedFiles) et d'où vient l'aperçu (localBlobs).
//
// Les PSD sont fabriqués ici, octet par octet, avec une vraie miniature JPEG dans la
// ressource 1036 — c'est le seul moyen d'éprouver le lecteur sur autre chose qu'un
// fichier factice qu'il accepterait trop facilement.
import { chromium } from 'playwright-core';
import { EXE } from './chrome.mjs';
const FICHIER = process.argv[2];
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('dialog', d => d.accept(d.type() === 'prompt' ? '2' : ''));
await p.goto('file://' + FICHIER);
for (const lib of process.argv.slice(3)) await p.addScriptTag({ path: lib });
await p.waitForTimeout(400);
const res = [];
const ck = (n, ok, d) => { res.push(ok); console.log((ok ? '  OK   ' : '  ECHEC') + ' | ' + n + (ok ? '' : '  -> ' + d)); };

await p.evaluate(() => {
  const u16 = n => { const a = new Uint8Array(2); new DataView(a.buffer).setUint16(0, n); return a; };
  const u32 = n => { const a = new Uint8Array(4); new DataView(a.buffer).setUint32(0, n); return a; };
  const txt = s => new TextEncoder().encode(s);

  window.__jpeg = async (w, h, couleur) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.fillStyle = couleur; cx.fillRect(0, 0, w, h);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
  };
  window.__fichier = async (nom, w, h, couleur) =>
    new File([await window.__jpeg(w || 400, h || 300, couleur || '#39c')], nom, { type: 'image/jpeg' });

  // Un PSD conforme : en-tête 26 octets, mode colorimétrique vide, ressources image
  // (1005 résolution + éventuellement 1036 miniature JPEG), calques vides, données vides.
  window.__psd = async (nom, w, h, opts) => {
    opts = opts || {};
    const res = [];
    const bloc = (id, data) => {
      res.push(txt('8BIM'), u16(id), u16(0), u32(data.length), data);
      if (data.length % 2) res.push(new Uint8Array(1));   // données complétées à une longueur paire
    };
    const r1005 = new Uint8Array(16); const dv = new DataView(r1005.buffer);
    const dpi = opts.dpi || 72;
    dv.setUint32(0, Math.round(dpi * 65536)); dv.setUint16(4, 1); dv.setUint16(6, 1);
    dv.setUint32(8, Math.round(dpi * 65536)); dv.setUint16(12, 1); dv.setUint16(14, 1);
    bloc(1005, r1005);
    if (opts.miniature !== false) {
      const jpg = new Uint8Array(await (await window.__jpeg(160, 120, opts.couleur || '#c33')).arrayBuffer());
      const tete = new Uint8Array(28); const tv = new DataView(tete.buffer);
      tv.setUint32(0, 1);              // format 1 = JPEG
      tv.setUint32(4, 160); tv.setUint32(8, 120);
      tv.setUint32(12, 160 * 3); tv.setUint32(16, 160 * 120 * 3);
      tv.setUint32(20, jpg.length);    // taille compressée
      tv.setUint16(24, 24); tv.setUint16(26, 1);
      const data = new Uint8Array(28 + jpg.length);
      data.set(tete, 0); data.set(jpg, 28);
      bloc(opts.ancien ? 1033 : 1036, data);
    }
    let tailleRes = 0; for (const r of res) tailleRes += r.length;
    const parts = [
      txt('8BPS'), u16(1), new Uint8Array(6), u16(3), u32(h), u32(w), u16(8), u16(3),
      u32(0),                     // données de mode colorimétrique : aucune
      u32(tailleRes), ...res,
      u32(0),                     // calques et masques : aucun
      u16(0)                      // données image : sans compression
    ];
    return new File([new Blob(parts)], nom, { type: '' });
  };

  window.__eps = (nom, w, h) => new File(
    ['%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 ' + w + ' ' + h + '\n%%EndComments\nshowpage\n'],
    nom, { type: 'application/postscript' });

  window.__semer = async () => {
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
  };
  window.__prod = c => (matchedFiles[c] || {}).name || '—';
});

// --- 1. le bloc des formats est en place ------------------------------------
const t1 = await p.evaluate(() => ({
  fns: ['extDe', 'estOpaque', 'scoreFichier', 'lirePsd', 'lireEps', 'mesurerFichier', 'marquerSansApercu']
    .filter(f => typeof window[f] !== 'function'),
  opaque: estOpaque('a.PSD') && estOpaque('b.eps') && !estOpaque('c.jpg') && !estOpaque('d.png'),
  tete: PHOTO_EXTS[0] === '.psd'
}));
ck('les outils de format existent et le PSD est en tête de la priorité',
  t1.fns.length === 0 && t1.opaque && t1.tete, JSON.stringify(t1));

// --- 2. l'ordre de priorité est bien PSD > EPS > PNG > JPEG -----------------
const t2 = await p.evaluate(() => {
  const s = n => scoreFichier(n);
  return {
    ordre: s('a.psd') < s('a.eps') && s('a.eps') < s('a.png') && s('a.png') < s('a.jpg'),
    jpeg: s('a.jpeg') === s('a.jpg'),
    casse: s('a.PSD') === s('a.psd'),
    inconnu: s('a.tif') > s('a.jpg'),
    doublon: s('077323.psd') < s('077323 (1).psd') && s('077323 (1).psd') < s('077323.eps')
  };
});
ck('priorité PSD > EPS > PNG > JPEG, insensible à la casse, doublon départagé après le format',
  t2.ordre && t2.jpeg && t2.casse && t2.inconnu && t2.doublon, JSON.stringify(t2));

// --- 3. un dossier mélangé : c'est le PSD qui est retenu --------------------
const t3 = await p.evaluate(async () => {
  await window.__semer();
  await ingestFiles([
    await window.__fichier('077323.jpg'),
    await window.__fichier('077323.png'),
    window.__eps('077323.eps', 300, 200),
    await window.__psd('077323.psd', 800, 600)
  ], false);
  return { prod: window.__prod('077323'), apercu: !!localBlobs['077323'] };
});
ck('sur un dossier mélangé, le fichier de production retenu est le PSD',
  t3.prod === '077323.psd' && t3.apercu, JSON.stringify(t3));

// --- 4. la cascade descend format par format --------------------------------
const t4 = await p.evaluate(async () => {
  const cas = async (noms) => {
    await window.__semer();
    const fs = [];
    for (const n of noms) {
      if (n.endsWith('.psd')) fs.push(await window.__psd(n, 400, 300));
      else if (n.endsWith('.eps')) fs.push(window.__eps(n, 300, 200));
      else fs.push(await window.__fichier(n));
    }
    await ingestFiles(fs, false);
    return window.__prod('077323');
  };
  return {
    tout: await cas(['077323.jpg', '077323.png', '077323.eps', '077323.psd']),
    sansPsd: await cas(['077323.jpg', '077323.png', '077323.eps']),
    sansEps: await cas(['077323.jpg', '077323.png']),
    jpegSeul: await cas(['077323.jpg'])
  };
});
ck('la cascade descend PSD → EPS → PNG → JPEG selon ce qui existe',
  t4.tout === '077323.psd' && t4.sansPsd === '077323.eps'
  && t4.sansEps === '077323.png' && t4.jpegSeul === '077323.jpg',
  JSON.stringify(t4));

// --- 5. à format égal, le doublon ne prend pas la place ---------------------
const t5 = await p.evaluate(async () => {
  await window.__semer();
  await ingestFiles([
    await window.__psd('077323 (1).psd', 400, 300),
    await window.__psd('077323.psd', 400, 300)
  ], false);
  return window.__prod('077323');
});
ck('à format égal, « (1) » ne prend pas la place de la photo principale',
  t5 === '077323.psd', String(t5));

// --- 6. le lecteur de PSD lit les dimensions et la résolution ---------------
const t6 = await p.evaluate(async () => {
  const f = await window.__psd('x.psd', 1234, 567, { dpi: 300 });
  const r = await lirePsd(f);
  const pasUnPsd = await lirePsd(await window.__fichier('y.jpg'));
  return { w: r && r.w, h: r && r.h, dpi: r && Math.round(r.dpi), refus: pasUnPsd };
});
ck('lirePsd rend largeur, hauteur et résolution, et refuse ce qui n\'est pas un PSD',
  t6.w === 1234 && t6.h === 567 && t6.dpi === 300 && t6.refus === null, JSON.stringify(t6));

// --- 7. la miniature interne est extraite et réellement décodable -----------
// Une miniature extraite mais indécodable ne vaut rien : on la décode pour de bon.
const t7 = await p.evaluate(async () => {
  const lire = async (opts) => {
    const r = await lirePsd(await window.__psd('x.psd', 800, 600, opts));
    if (!r || !r.thumb) return null;
    const bmp = await createImageBitmap(r.thumb);
    const d = { w: bmp.width, h: bmp.height, type: r.thumb.type };
    bmp.close();
    return d;
  };
  return {
    moderne: await lire({}),
    ancien: await lire({ ancien: true }),      // ressource 1033 des vieux fichiers
    sans: await lire({ miniature: false })
  };
});
ck('la miniature du PSD est extraite, décodable, et son absence est rendue telle quelle',
  t7.moderne && t7.moderne.w === 160 && t7.moderne.h === 120
  && t7.ancien && t7.ancien.w === 160 && t7.sans === null, JSON.stringify(t7));

// --- 8. un PSD seul donne quand même une vignette ---------------------------
// C'est le cas courant de la photothèque : beaucoup de produits n'existent qu'en PSD.
const t8 = await p.evaluate(async () => {
  await window.__semer();
  await ingestFiles([await window.__psd('077323.psd', 2000, 1500, { couleur: '#0a0' })], false);
  const b = localBlobs['077323'];
  if (!b) return { vignette: false };
  const bmp = await createImageBitmap(b);
  const d = { vignette: true, w: bmp.width, h: bmp.height, prod: window.__prod('077323'),
              venuDe: b.apercuDe };
  bmp.close();
  return d;
});
ck('un PSD seul produit une vignette tirée de sa miniature interne',
  t8.vignette && t8.w === 160 && t8.h === 120 && t8.prod === '077323.psd'
  && t8.venuDe === 'miniature PSD', JSON.stringify(t8));

// --- 9. un voisin décodable est préféré à la miniature ----------------------
// La miniature d'un PSD fait 160 px ; un JPEG voisin en fait bien plus. Quand les deux
// existent, l'aperçu doit venir du voisin — sans que le PSD cesse d'être la production.
const t9 = await p.evaluate(async () => {
  await window.__semer();
  await ingestFiles([
    await window.__psd('077323.psd', 2000, 1500),
    await window.__fichier('077323.jpg', 900, 700)
  ], false);
  const b = localBlobs['077323'];
  const bmp = await createImageBitmap(b);
  const d = { prod: window.__prod('077323'), w: bmp.width, venuDe: b.apercuDe };
  bmp.close();
  return d;
});
ck('quand un JPEG voisin existe, l\'aperçu vient de lui et la production reste le PSD',
  t9.prod === '077323.psd' && t9.w > 160 && t9.venuDe === '077323.jpg', JSON.stringify(t9));

// --- 10. un EPS seul : pas d'aperçu, mais le fichier est là et c'est dit ----
const t10 = await p.evaluate(async () => {
  await window.__semer();
  await ingestFiles([window.__eps('077323.eps', 300, 200)], false);
  const carte = cardsOf('077323')[0];
  return {
    prod: window.__prod('077323'),
    apercu: !!localBlobs['077323'],
    dit: carte ? (carte.querySelector('.photo-file') || {}).textContent || '' : '',
    manquante: carte ? carte.classList.contains('missing') : null
  };
});
ck('un EPS sans aperçu est conservé en production et la vignette l\'explique',
  t10.prod === '077323.eps' && !t10.apercu && /EPS sans aperçu/.test(t10.dit)
  && t10.manquante === false, JSON.stringify(t10));

// --- 11. le BoundingBox d'un EPS est lu ------------------------------------
const t11 = await p.evaluate(async () => {
  const r = await lireEps(window.__eps('x.eps', 283, 170));
  const m = await mesurerFichier(await window.__psd('x.psd', 50, 60));
  const rien = await mesurerFichier(await window.__fichier('x.jpg'));
  return { w: r && r.w, h: r && r.h, psd: m && m.w === 50 && m.h === 60, rien };
});
ck('le BoundingBox de l\'EPS est lu et mesurerFichier oriente vers le bon lecteur',
  t11.w === 283 && t11.h === 170 && t11.psd && t11.rien === null, JSON.stringify(t11));

// --- 12. aucun appelant ne reçoit jamais un PSD à décoder -------------------
const t12 = await p.evaluate(async () => {
  await window.__semer();
  matchedFiles['077323'] = await window.__psd('077323.psd', 400, 300, { miniature: false });
  delete localBlobs['077323'];
  const w = workFile('077323');
  matchedFiles['083114'] = await window.__fichier('083114.jpg');
  return { psd: w, jpg: (workFile('083114') || {}).name };
});
ck('workFile ne rend jamais un PSD, mais rend bien une image ordinaire',
  t12.psd === null && t12.jpg === '083114.jpg', JSON.stringify(t12));

// --- 13. le presse-papier explique au lieu de planter -----------------------
const t13 = await p.evaluate(async () => {
  await window.__semer();
  matchedFiles['077323'] = await window.__psd('077323.psd', 400, 300, { miniature: false });
  delete localBlobs['077323'];
  try { await copyImageToClipboard('077323'); return { msg: 'aucune erreur' }; }
  catch (e) { return { msg: e.message }; }
});
ck('copier un PSD dans le presse-papier dit pourquoi c\'est impossible et où le récupérer',
  /PSD/.test(t13.msg) && /prod HD/.test(t13.msg), JSON.stringify(t13));

// --- 14. le parcours de dossier remonte un PSD vu après un JPEG -------------
// Le PSD peut apparaître n'importe où dans le parcours. Prendre le premier fichier
// rencontré, comme avant, aurait figé le JPEG.
const t14 = await p.evaluate(async () => {
  await window.__semer();
  const fichiers = {
    '077323.jpg': await window.__fichier('077323.jpg', 900, 700),
    '077323.psd': await window.__psd('077323.psd', 2000, 1500)
  };
  const dir = {
    name: 'FAUX', kind: 'directory',
    // aucune recherche par nom ne doit aboutir : on force le parcours complet
    async getFileHandle() { const e = new Error('absent'); e.name = 'NotFoundError'; throw e; },
    async queryPermission() { return 'granted'; },
    async *values() {
      for (const n of Object.keys(fichiers)) {
        yield { kind: 'file', name: n, getFile: async () => fichiers[n] };
      }
    }
  };
  const apercus = {};
  await scanDirectory(dir, ['077323'], false, apercus);
  return { prod: window.__prod('077323'), apercu: (apercus['077323'] || {}).name };
});
ck('le parcours de dossier retient le PSD même rencontré après le JPEG, et garde le JPEG en aperçu',
  t14.prod === '077323.psd' && t14.apercu === '077323.jpg', JSON.stringify(t14));

// --- 15. les exports gardent l'extension du fichier de production -----------
const t15 = await p.evaluate(async () => {
  await window.__semer();
  matchedFiles['077323'] = await window.__psd('077323.psd', 400, 300);
  matchedFiles['083114'] = window.__eps('083114.eps', 300, 200);
  matchedFiles['057071'] = await window.__fichier('057071.jpg');
  return ['077323', '083114', '057071'].map(c => packImageName(c));
});
ck('le dossier livré nomme chaque photo avec l\'extension de son fichier de production',
  JSON.stringify(t15) === JSON.stringify(['077323.psd', '083114.eps', '057071.jpg']),
  JSON.stringify(t15));

// --- 16. le coût de la priorité est un apprentissage, pas un péage par référence ---
// C'est le contrôle qui décide du sort d'un import réel. Devoir savoir si un PSD existe
// avant de se contenter d'un JPEG oblige à sonder plusieurs extensions ; si ce coût était
// payé sur CHAQUE référence, 483 références sur un partage réseau rendraient la recherche
// ciblée inutilisable — exactement le problème qu'elle avait été écrite pour résoudre.
// On mesure donc le coût marginal : la palette du dossier est apprise une fois, et chaque
// référence suivante doit revenir à une interrogation ou deux.
const t16 = await p.evaluate(async () => {
  const mesure = async (nRefs) => {
    let sondages = 0;
    const presents = new Set();
    const codes = [];
    for (let i = 0; i < nRefs; i++) {
      const c = String(103000 + i);
      codes.push(c); presents.add(c + '.jpg');          // dossier en JPEG seul
    }
    const faire = async nom => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 32;
      return new File([await new Promise(r => cv.toBlob(r, 'image/jpeg'))], nom, { type: 'image/jpeg' });
    };
    window.showDirectoryPicker = async () => ({
      kind: 'directory', name: 'partage',
      async getFileHandle(nom) {
        sondages++;
        if (!presents.has(nom)) { const e = new Error('absent'); e.name = 'NotFoundError'; throw e; }
        return { kind: 'file', name: nom, getFile: () => faire(nom) };
      },
      async *values() { throw new Error('le parcours complet ne doit pas être déclenché'); }
    });
    resetWorkspace();
    PAGES = [{ pg: 'P', codes: codes.slice(), pagesContenu: [codes.slice()] }];
    PRODUCTS = {}; for (const c of codes) PRODUCTS[c] = { lib: '', prix: '' };
    for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
    for (const k of Object.keys(localBlobs)) delete localBlobs[k];
    renderBuilder();
    await targetedImport(null, false);
    return { sondages, servies: codes.filter(c => matchedFiles[c]).length };
  };
  const a = await mesure(5), b = await mesure(25);
  return { a, b, marginal: (b.sondages - a.sondages) / 20 };
});
ck('la palette du dossier est apprise une fois : au plus 2 interrogations par référence ensuite',
  t16.a.servies === 5 && t16.b.servies === 25 && t16.marginal > 0 && t16.marginal <= 2,
  JSON.stringify(t16));

// --- 17. une référence pauvre en tête de planche ne masque pas le dossier ---
// Le pire défaut possible pour cette version, et il était silencieux : la palette
// apprise sur la SEULE première référence servie. Un vieux produit n'existant qu'en
// JPEG, placé en tête, et tous les PSD du dossier devenaient invisibles — l'import
// réussissait et livrait les mauvais fichiers, sans le moindre message.
const t17 = await p.evaluate(async () => {
  const faire = async nom => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 32;
    return new File([await new Promise(r => cv.toBlob(r, 'image/jpeg'))], nom, { type: 'image/jpeg' });
  };
  const monter = (presents) => {
    window.showDirectoryPicker = async () => ({
      kind: 'directory', name: 'D',
      async getFileHandle(n) {
        if (!presents.has(n)) { const e = new Error('absent'); e.name = 'NotFoundError'; throw e; }
        return { kind: 'file', name: n, getFile: () => faire(n) };
      },
      async *values() { for (const n of presents) yield { kind: 'file', name: n, getFile: () => faire(n) }; }
    });
  };
  const jouer = async (codes, presents) => {
    monter(presents);
    resetWorkspace();
    PAGES = [{ pg: 'P', codes: codes.slice(), pagesContenu: [codes.slice()] }];
    PRODUCTS = {}; for (const c of codes) PRODUCTS[c] = { lib: '', prix: '' };
    for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
    for (const k of Object.keys(localBlobs)) delete localBlobs[k];
    renderBuilder();
    await targetedImport(null, false);
    return codes.map(c => (matchedFiles[c] || {}).name || '—');
  };
  // 105143 n'existe qu'en JPEG ; les deux suivantes ont un PSD.
  const tete = await jouer(['105143', '105144', '105145'],
    new Set(['105143.jpg', '105144.psd', '105144.jpg', '105145.psd', '105145.jpg']));
  // Le filet : les cinq premières références n'ont que du JPEG, la sixième un PSD —
  // la palette apprise ne peut pas le contenir, il faut pourtant le trouver.
  const tard = await jouer(['201001', '201002', '201003', '201004', '201005', '201006'],
    new Set(['201001.jpg', '201002.jpg', '201003.jpg', '201004.jpg', '201005.jpg', '201006.psd']));
  return { tete, tard };
});
ck('une référence sans PSD en tête de planche ne masque pas les PSD des suivantes',
  JSON.stringify(t17.tete) === JSON.stringify(['105143.jpg', '105144.psd', '105145.psd']),
  JSON.stringify(t17.tete));
ck('un format absent de la palette apprise est quand même trouvé (filet par référence)',
  t17.tard[5] === '201006.psd' && t17.tard.slice(0, 5).every(n => n.endsWith('.jpg')),
  JSON.stringify(t17.tard));

// --- 18. aucune erreur de page ----------------------------------------------
ck('aucune erreur JavaScript pendant la session', errs.length === 0, errs.slice(0, 3).join(' | '));

const ko = res.filter(x => !x).length;
console.log('\n  ' + (res.length - ko) + ' / ' + res.length + ' contrôle(s) au vert');
await b.close();
process.exit(ko ? 1 : 0);
