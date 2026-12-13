// V45 — l'outil produit un document InDesign (.idml) : un bloc par produit, posé en
// grille, déjà habillé et déjà lié à sa photo.
// Les contrôles portent sur ce qui ferait refuser le fichier par InDesign — structure
// du paquet, références croisées non résolues — et sur ce qui le rendrait faux sans
// qu'il refuse de s'ouvrir : grille hors page, échelle d'image qui recadre, pagination
// ignorée. Le fichier est relu depuis l'archive produite, jamais depuis les variables
// du générateur.
import { chromium } from 'playwright-core';
import { EXE } from './chrome.mjs';
const FICHIER = process.argv[2];
const b = await chromium.launch({ executablePath: EXE });
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('dialog', d => d.accept());
await p.goto('file://' + FICHIER);
// jszip vient d'un CDN : hors ligne on l'injecte depuis le disque, sinon la
// génération échoue pour une raison qui n'a rien à voir avec la V45.
for (const lib of process.argv.slice(3)) await p.addScriptTag({ path: lib });
await p.waitForTimeout(400);
const res = [];
const ck = (n, ok, d) => { res.push(ok); console.log((ok ? '  OK   ' : '  ECHEC') + ' | ' + n + (ok ? '' : '  -> ' + d)); };

// --- 1. les ressources du squelette sont embarquées et analysables -----------
// Elles viennent d'un IDML produit par InDesign. Si l'une manque ou a été tronquée
// au montage, le document sera refusé sans message utile.
const t1 = await p.evaluate(() => {
  const ids = ['idmlDesignmap', 'idmlContainer', 'idmlMetadata', 'idmlGraphic',
    'idmlFonts', 'idmlStyles', 'idmlPreferences', 'idmlMaster'];
  const dp = new DOMParser();
  return ids.map(id => {
    const t = idmlRes(id);
    const d = dp.parseFromString(t, 'application/xml');
    return { id, n: t.length, ok: !d.querySelector('parsererror') };
  });
});
ck('les 8 ressources du squelette sont embarquées et bien formées',
  t1.length === 8 && t1.every(r => r.n > 200 && r.ok),
  JSON.stringify(t1.filter(r => !(r.n > 200 && r.ok))));

// --- 2. le prix se coupe en chiffre et devise --------------------------------
// La maquette veut « 1690F » : pas d'espace de milliers, pas d'espace avant la
// devise, et la devise en exposant — donc deux morceaux, pas une chaîne.
const t2 = await p.evaluate(() => ['1 690 F', '1690 F', '490F', '14 900 F', '', '—']
  .map(v => { const r = idmlPrix(v); return r.chiffre + '|' + r.devise; }));
ck('prix séparé en chiffre et devise',
  JSON.stringify(t2) === JSON.stringify(['1690|F', '1690|F', '490|F', '14900|F', '|', '|']),
  JSON.stringify(t2));

// --- 3. la grille s'adapte, tient dans la page, et ne s'étire pas ------------
// Le bloc est plafonné : une page de trois produits ne doit pas donner trois cadres
// d'une demi-page de haut. On vérifie aussi que le dernier rang est aussi plein que
// possible — c'est le critère qui a fait rejeter la règle précédente.
const t3 = await p.evaluate(() => {
  IDML_TYPO.colonnes = 0;
  return [1, 3, 4, 6, 7, 10, 12, 16, 20, 30].map(n => {
    const g = idmlGrille(n);
    const largeurTotale = g.cols * g.largeur + (g.cols - 1) * IDML_GUT_X + 2 * IDML_MARGE;
    const hauteurTotale = g.rangs * g.hBloc + (g.rangs - 1) * IDML_GUT_Y + 2 * IDML_MARGE;
    return {
      n, cols: g.cols, rangs: g.rangs, trous: g.cols * g.rangs - n,
      tient: g.cols * g.rangs >= n
        && Math.abs(largeurTotale - IDML_A4_L) < 0.01      // la largeur, elle, est pleine
        && hauteurTotale <= IDML_A4_H + 0.01
        && g.hPhoto > 0 && g.hTexte > 0
        && g.hPhoto <= g.largeur * 1.2 + 0.01              // photo à peu près carrée
    };
  });
});
ck('la grille tient dans la page, bloc plafonné, dernier rang le plus plein possible',
  t3.every(r => r.tient && r.trous <= 1)
  && t3.find(r => r.n === 3).cols === 3 && t3.find(r => r.n === 12).cols === 4
  && t3.find(r => r.n === 10).cols === 5,
  JSON.stringify(t3.filter(r => !(r.tient && r.trous <= 1))) + ' ' + JSON.stringify(t3));

// --- 4. styles : polices, corps, exposant, capitales -------------------------
const t4 = await p.evaluate(() => {
  IDML_TYPO = Object.assign({}, IDML_TYPO_DEFAUT);
  const s = idmlStylesParagraphe() + IDML_STYLE_DEVISE;
  return {
    prix: /ParagraphStyle\/Prix"[^>]*PointSize="24"[^>]*FontStyle="W8"/.test(s)
      && s.includes('<AppliedFont type="string">Hiragino Kaku Gothic Std</AppliedFont>'),
    desi: /ParagraphStyle\/Designation"[^>]*PointSize="8"[^>]*FontStyle="Bold"/.test(s)
      && s.includes('<AppliedFont type="string">Arial</AppliedFont>'),
    ref: /ParagraphStyle\/Reference"[^>]*PointSize="7"/.test(s)
      && s.includes('<AppliedFont type="string">DIN Condensed</AppliedFont>'),
    capitales: /ParagraphStyle\/Designation"[^>]*Capitalization="AllCaps"/.test(s),
    exposant: /CharacterStyle\/Devise"[^>]*Position="Superscript"/.test(s),
    chaine: /Self="ParagraphStyle\/Prix"[^>]*NextStyle="ParagraphStyle\/Designation"/.test(s)
      && /Self="ParagraphStyle\/Designation"[^>]*NextStyle="ParagraphStyle\/Reference"/.test(s)
  };
});
ck('les trois styles portent la typographie validée, chaînés, F en exposant',
  Object.values(t4).every(Boolean), JSON.stringify(t4));

// --- 5. une story : trois paragraphes, la devise dans sa plage ---------------
const t5 = await p.evaluate(() => {
  const s = idmlStory('x1', '1690', 'F', 'Box avec couvercle', '063924');
  const dp = new DOMParser(), d = dp.parseFromString(s, 'application/xml');
  if (d.querySelector('parsererror')) return { err: 'xml' };
  const paras = [...d.getElementsByTagName('ParagraphStyleRange')];
  const devise = [...d.getElementsByTagName('CharacterStyleRange')]
    .find(r => r.getAttribute('AppliedCharacterStyle') === 'CharacterStyle/Devise');
  return {
    ordre: paras.map(x => x.getAttribute('AppliedParagraphStyle')).join(','),
    devise: devise ? devise.textContent : null,
    chiffre: paras[0] ? paras[0].textContent.replace('F', '') : null,
    desi: paras[1] ? paras[1].textContent : null,
    ref: paras[2] ? paras[2].textContent : null
  };
});
ck('story : prix / désignation / référence, la devise seule en style Devise',
  t5.ordre === 'ParagraphStyle/Prix,ParagraphStyle/Designation,ParagraphStyle/Reference'
  && t5.devise === 'F' && t5.chiffre === '1690'
  && t5.desi === 'Box avec couvercle' && t5.ref === '063924', JSON.stringify(t5));

// --- 6. l'image est ajustée sans recadrage, et liée relativement -------------
// Un produit ne doit jamais être coupé : l'échelle est le plus petit des deux
// rapports, et le reste est centré dans le cadre.
const t6 = await p.evaluate(() => {
  const L = 120, H = 100, g = 50, h = -300;
  const cas = [[1600, 1200], [1200, 1600], [500, 500]].map(([iw, ih]) => {
    const x = idmlImage('i1', g, h, L, H, iw, ih, '063924.jpg');
    const m = x.match(/ItemTransform="([\d.]+) 0 0 ([\d.]+) (-?[\d.]+) (-?[\d.]+)"/);
    const s = parseFloat(m[1]), tx = parseFloat(m[3]), ty = parseFloat(m[4]);
    return {
      iw, ih,
      dedans: iw * s <= L + 0.01 && ih * s <= H + 0.01,          // rien n'est coupé
      touche: Math.abs(iw * s - L) < 0.01 || Math.abs(ih * s - H) < 0.01,  // ni trop petit
      centre: Math.abs((tx - g) - (L - iw * s) / 2) < 0.01
        && Math.abs((ty - h) - (H - ih * s) / 2) < 0.01,
      relatif: x.includes('LinkResourceURI="file:Images/063924.jpg"'),
      bornes: x.includes('Right="' + iw + '" Bottom="' + ih + '"')
    };
  });
  return cas;
});
ck('image ajustée au cadre sans recadrage, centrée, liée en relatif',
  t6.every(c => c.dedans && c.touche && c.centre && c.relatif && c.bornes),
  JSON.stringify(t6.filter(c => !(c.dedans && c.touche && c.centre && c.relatif && c.bornes))));

// --- 7. le paquet complet, relu depuis l'archive produite --------------------
const t7 = await p.evaluate(async () => {
  // une photo réelle pour un seul des produits : on veut voir les deux cas
  const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
  const cx = cv.getContext('2d'); cx.fillStyle = '#c33'; cx.fillRect(0, 0, 400, 300);
  const photo = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9));

  resetWorkspace();
  PAGES = [{ pg: 'Jouets', codes: ['057071', '077323', '083114'], pagesContenu: [['057071', '077323'], ['083114']] },
           { pg: 'Maison', codes: ['063924', 'SLOT1'], pagesContenu: [['063924', 'SLOT1']] }];
  PRODUCTS = {
    '057071': { lib: 'Coloration', prix: '490 F' },
    '077323': { lib: 'Jouet plongeant', prix: '1 690 F' },
    '083114': { lib: 'Vélo 16 pouces', prix: '14 900 F' },
    '063924': { lib: 'Box avec couvercle', prix: '2 990 F' }
  };
  for (const k of Object.keys(localBlobs)) delete localBlobs[k];
  for (const k of Object.keys(matchedFiles)) delete matchedFiles[k];
  localBlobs['077323'] = photo;

  const r = await buildIdml(true);
  const z = await JSZip.loadAsync(r.blob);
  const noms = Object.keys(z.files).filter(n => !z.files[n].dir);
  const lire = async n => await z.file(n).async('string');

  const dm = await lire('designmap.xml');
  const dp = new DOMParser();
  const malforme = [];
  for (const n of noms) {
    if (n === 'mimetype') continue;
    const d = dp.parseFromString(await lire(n), 'application/xml');
    if (d.querySelector('parsererror')) malforme.push(n);
  }

  // références croisées
  const selfsStory = new Set(), parents = new Set(), liens = [];
  for (const n of noms) {
    if (n.startsWith('Stories/')) {
      const t = await lire(n);
      (t.match(/<Story Self="([^"]+)"/g) || []).forEach(m => selfsStory.add(m.split('"')[1]));
    }
    if (n.startsWith('Spreads/')) {
      const t = await lire(n);
      (t.match(/ParentStory="([^"]+)"/g) || []).forEach(m => parents.add(m.split('"')[1]));
      (t.match(/LinkResourceURI="([^"]+)"/g) || []).forEach(m => liens.push(m.split('"')[1]));
    }
  }
  const st = await lire('Resources/Styles.xml');
  const psDef = new Set((st.match(/<ParagraphStyle Self="([^"]+)"/g) || []).map(m => m.split('"')[1]));
  const csDef = new Set((st.match(/<CharacterStyle Self="([^"]+)"/g) || []).map(m => m.split('"')[1]));
  const psUse = new Set(), csUse = new Set();
  for (const n of noms) {
    if (!n.startsWith('Stories/') && n !== 'XML/BackingStory.xml') continue;
    const t = await lire(n);
    (t.match(/AppliedParagraphStyle="([^"]+)"/g) || []).forEach(m => psUse.add(m.split('"')[1]));
    (t.match(/AppliedCharacterStyle="([^"]+)"/g) || []).forEach(m => csUse.add(m.split('"')[1]));
  }
  const srcs = (dm.match(/<idPkg:\w+ src="([^"]+)"\/>/g) || []).map(m => m.split('"')[1]);
  const sl = new Set((dm.match(/StoryList="([^"]*)"/) || [, ''])[1].split(/\s+/).filter(Boolean));

  // géométrie relue dans les planches
  const pf = await lire('Resources/Preferences.xml');
  const PW = parseFloat(pf.match(/PageWidth="([\d.]+)"/)[1]);
  const PH = parseFloat(pf.match(/PageHeight="([\d.]+)"/)[1]);
  let cadres = 0, dehors = 0;
  for (const n of noms.filter(x => x.startsWith('Spreads/'))) {
    const t = await lire(n);
    for (const m of t.matchAll(/<(TextFrame|Rectangle)\b[\s\S]*?<\/\1>/g)) {
      cadres++;
      const pts = [...m[0].matchAll(/Anchor="(-?[\d.e-]+) (-?[\d.e-]+)"/g)]
        .map(a => [parseFloat(a[1]), parseFloat(a[2])]);
      const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
      if (Math.min(...xs) < -0.5 || Math.max(...xs) > PW + 0.5
        || Math.min(...ys) < -PH / 2 - 0.5 || Math.max(...ys) > PH / 2 + 0.5) dehors++;
    }
  }
  // mimetype doit etre la premiere entree de l'archive ET ne pas etre compresse.
  // On ne demande pas à JSZip de se relire lui-même : on lit l'en-tête local du
  // premier fichier dans les octets de l'archive produite.
  const tete = new Uint8Array(await r.blob.slice(0, 64).arrayBuffer());
  const u16 = i => tete[i] | (tete[i + 1] << 8);
  const nlen = u16(26);
  const entete = {
    signature: tete[0] === 0x50 && tete[1] === 0x4B && tete[2] === 3 && tete[3] === 4,
    methode: u16(8),                                   // 0 = stocké, 8 = dégonflé
    nom: new TextDecoder().decode(tete.slice(30, 30 + nlen))
  };

  return {
    entete,
    dossiers: Object.keys(z.files).filter(n => z.files[n].dir),
    mimetype: await lire('mimetype'),
    malforme,
    srcsManquants: srcs.filter(s => !noms.includes(s)),
    parentsOrphelins: [...parents].filter(x => !selfsStory.has(x)),
    storiesInutiles: [...selfsStory].filter(x => !parents.has(x)),
    storyListManque: [...selfsStory].filter(x => !sl.has(x)),
    psManquants: [...psUse].filter(x => !psDef.has(x)),
    csManquants: [...csUse].filter(x => !csDef.has(x)),
    pages: r.pages, blocs: r.blocs, nPhotos: r.nPhotos,
    spreads: noms.filter(n => n.startsWith('Spreads/')).length,
    cadres, dehors, liens,
    pagesPref: parseInt(pf.match(/PagesPerDocument="(\d+)"/)[1], 10),
    PW, PH
  };
});
ck('mimetype en première position de l\'archive, non compressé, exact',
  t7.entete.signature && t7.entete.nom === 'mimetype' && t7.entete.methode === 0
  && t7.mimetype === 'application/vnd.adobe.indesign-idml-package',
  JSON.stringify(t7.entete));
ck('tous les XML du paquet sont bien formés', t7.malforme.length === 0, JSON.stringify(t7.malforme));
// Un IDML produit par InDesign ne contient que des fichiers. Une entrée de dossier
// fait trébucher un lecteur qui parcourt l'archive et tente d'analyser « Spreads/ ».
ck('aucune entrée de dossier dans l\'archive', t7.dossiers.length === 0, JSON.stringify(t7.dossiers));
ck('toutes les références croisées sont résolues',
  t7.srcsManquants.length === 0 && t7.parentsOrphelins.length === 0
  && t7.storiesInutiles.length === 0 && t7.storyListManque.length === 0
  && t7.psManquants.length === 0 && t7.csManquants.length === 0,
  JSON.stringify({
    srcs: t7.srcsManquants, orphelins: t7.parentsOrphelins, inutiles: t7.storiesInutiles,
    storyList: t7.storyListManque, ps: t7.psManquants, cs: t7.csManquants
  }));
ck('tous les cadres tiennent dans la page A4',
  t7.dehors === 0 && Math.abs(t7.PW - 595.2756) < 0.01 && Math.abs(t7.PH - 841.8898) < 0.01,
  JSON.stringify({ dehors: t7.dehors, PW: t7.PW, PH: t7.PH }));

// --- 8. la pagination composée dans la table de travail est respectée --------
// Trois pages composées (2 + 1 + 2 produits) : trois planches, cinq blocs, deux
// cadres par bloc. Un découpage par défaut en aurait fait deux planches.
ck('une planche par page composée, un bloc par produit',
  t7.pages === 3 && t7.spreads === 3 && t7.blocs === 5 && t7.cadres === 10,
  JSON.stringify({ pages: t7.pages, spreads: t7.spreads, blocs: t7.blocs, cadres: t7.cadres }));
ck('le nombre de pages est reporté dans les préférences du document',
  t7.pagesPref === 3, String(t7.pagesPref));

// --- 9. les photos : liées quand elles existent, cadre vide sinon ------------
ck('seule la référence qui a une photo porte un lien, et il est relatif',
  t7.nPhotos === 1 && t7.liens.length === 1 && t7.liens[0] === 'file:Images/077323.jpg',
  JSON.stringify({ nPhotos: t7.nPhotos, liens: t7.liens }));

// --- 10. l'emplacement libre donne un bloc vide, pas un bloc fautif ----------
const t10 = await p.evaluate(async () => {
  const r = await buildIdml(false);
  const z = await JSZip.loadAsync(r.blob);
  const textes = [];
  const sto = Object.keys(z.files).filter(x => x.startsWith('Stories/') && !z.files[x].dir).sort();
  for (const n of sto) {
    const t = await z.file(n).async('string');
    textes.push((t.match(/<Content>([^<]*)<\/Content>/g) || [])
      .map(m => m.replace(/<\/?Content>/g, '')).join('¦'));
  }
  return textes;
});
ck('le bloc d\'un emplacement libre ne porte aucun texte',
  t10.length === 5 && t10.filter(t => t === '¦¦').length === 1
  && t10.some(t => t.startsWith('1690¦F¦Jouet plongeant')), JSON.stringify(t10));

// --- 11. le dossier livré : document, images, mode d'emploi ------------------
const t11 = await p.evaluate(async () => {
  const r = await buildIdmlPackage(true);
  const z = await JSZip.loadAsync(r.blob);
  const noms = Object.keys(z.files).filter(n => !z.files[n].dir);
  const racine = noms[0].split('/')[0];
  const lisez = await z.file(noms.find(n => n.endsWith('LISEZ-MOI.txt'))).async('string');
  return {
    noms: noms.map(n => n.replace(racine + '/', '')).sort(),
    unSeulDossier: noms.every(n => n.startsWith(racine + '/')),
    lisezParle: ['Reassocier', 'Ajuster le contenu', 'cote a cote', 'Devise']
      .every(m => lisez.includes(m))
  };
});
ck('le dossier contient le document, ses images et un mode d\'emploi',
  t11.unSeulDossier
  && JSON.stringify(t11.noms) === JSON.stringify(['Images/077323.jpg', 'LISEZ-MOI.txt', 'planches-contacts.idml'])
  && t11.lisezParle, JSON.stringify(t11));

// --- 12. les réglages de typographie se répercutent --------------------------
const t12 = await p.evaluate(async () => {
  IDML_TYPO.prixPolice = 'Helvetica Neue'; IDML_TYPO.prixCorps = 30; IDML_TYPO.colonnes = 2;
  const g = idmlGrille(8);
  const r = await buildIdml(false);
  const z = await JSZip.loadAsync(r.blob);
  const st = await z.file('Resources/Styles.xml').async('string');
  const fo = await z.file('Resources/Fonts.xml').async('string');
  IDML_TYPO = Object.assign({}, IDML_TYPO_DEFAUT);
  return {
    cols: g.cols, rangs: g.rangs,
    corps: /ParagraphStyle\/Prix"[^>]*PointSize="30"/.test(st),
    police: st.includes('<AppliedFont type="string">Helvetica Neue</AppliedFont>'),
    famille: fo.includes('Name="Helvetica Neue"')
  };
});
ck('police, corps et nombre de colonnes suivent les réglages',
  t12.cols === 2 && t12.rangs === 4 && t12.corps && t12.police && t12.famille,
  JSON.stringify(t12));

// --- 13. l'entrée est dans le menu de livraison ------------------------------
const t13 = await p.evaluate(() => {
  document.getElementById('livrerBtn').click();
  const txt = document.body.innerText;
  const ov = document.querySelector('div[style*="position:fixed"]');
  return { menu: txt.includes('Document InDesign (.idml)'), ouvert: !!ov };
});
ck('le menu de livraison propose le document InDesign', t13.menu && t13.ouvert, JSON.stringify(t13));

// --- 14. aucune erreur de page ------------------------------------------------
ck('aucune erreur JavaScript pendant la session', errs.length === 0, errs.slice(0, 3).join(' | '));

const ko = res.filter(x => !x).length;
console.log('\n  ' + (res.length - ko) + ' / ' + res.length + ' contrôle(s) au vert');
await b.close();
process.exit(ko ? 1 : 0);
