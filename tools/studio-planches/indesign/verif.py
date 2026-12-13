# -*- coding: utf-8 -*-
"""Controles sur le paquet IDML produit : structure zip, XML bien forme,
references croisees resolues, geometrie dans la page."""
import sys, zipfile, re
import xml.etree.ElementTree as ET

CHEMIN = sys.argv[1]
ko = []
def ck(libelle, ok, detail=''):
    print(('  OK  ' if ok else '  KO  ') + libelle + (('  -> ' + str(detail)) if detail else ''))
    if not ok: ko.append(libelle)

z = zipfile.ZipFile(CHEMIN)
infos = z.infolist()
noms = [i.filename for i in infos]

print('--- paquet ---')
ck('mimetype est la premiere entree', noms[0] == 'mimetype', noms[0])
ck('mimetype non compresse', infos[0].compress_type == zipfile.ZIP_STORED)
ck('mimetype correct',
   z.read('mimetype') == b'application/vnd.adobe.indesign-idml-package')
for n in ('designmap.xml', 'META-INF/container.xml', 'META-INF/metadata.xml',
          'Resources/Graphic.xml', 'Resources/Fonts.xml', 'Resources/Styles.xml',
          'Resources/Preferences.xml', 'XML/Tags.xml', 'XML/BackingStory.xml'):
    ck('present : ' + n, n in noms)

print('--- XML bien forme ---')
arbres = {}
mauvais = []
for n in noms:
    if n == 'mimetype':
        continue
    try:
        arbres[n] = ET.fromstring(z.read(n))
    except ET.ParseError as e:
        mauvais.append('%s : %s' % (n, e))
ck('tous les fichiers XML analysables', not mauvais, mauvais[:3])

print('--- references croisees ---')
dm = z.read('designmap.xml').decode('utf-8')
srcs = re.findall(r'<idPkg:\w+ src="([^"]+)"/>', dm)
manquants = [s for s in srcs if s not in noms]
ck('chaque src du designmap existe dans le paquet', not manquants, manquants)
orphelins = [n for n in noms
             if (n.startswith('Spreads/') or n.startswith('Stories/')
                 or n.startswith('MasterSpreads/')) and n not in srcs]
ck('aucun spread/story absent du designmap', not orphelins, orphelins)

selfs_story = set()
for n in noms:
    if n.startswith('Stories/'):
        selfs_story |= {m for m in re.findall(r'<Story Self="([^"]+)"', z.read(n).decode('utf-8'))}
parents = set()
for n in noms:
    if n.startswith('Spreads/'):
        parents |= set(re.findall(r'ParentStory="([^"]+)"', z.read(n).decode('utf-8')))
ck('chaque ParentStory a sa story', parents <= selfs_story, sorted(parents - selfs_story))
ck('chaque story est utilisee par un cadre', selfs_story <= parents, sorted(selfs_story - parents))

sl = set(re.search(r'StoryList="([^"]*)"', dm).group(1).split())
ck('StoryList couvre les stories', selfs_story <= sl, sorted(selfs_story - sl))

st = z.read('Resources/Styles.xml').decode('utf-8')
ps_def = set(re.findall(r'<ParagraphStyle Self="([^"]+)"', st))
cs_def = set(re.findall(r'<CharacterStyle Self="([^"]+)"', st))
ps_use, cs_use = set(), set()
for n in noms:
    if n.startswith('Stories/') or n == 'XML/BackingStory.xml':
        t = z.read(n).decode('utf-8')
        ps_use |= set(re.findall(r'AppliedParagraphStyle="([^"]+)"', t))
        cs_use |= set(re.findall(r'AppliedCharacterStyle="([^"]+)"', t))
ck('styles de paragraphe appliques tous definis', ps_use <= ps_def, sorted(ps_use - ps_def))
ck('styles de caractere appliques tous definis', cs_use <= cs_def, sorted(cs_use - cs_def))
ck('les 3 styles attendus sont la',
   {'ParagraphStyle/Prix', 'ParagraphStyle/Designation', 'ParagraphStyle/Reference'} <= ps_def)
ck('le style de caractere Devise est la', 'CharacterStyle/Devise' in cs_def)
ck('Devise est bien en exposant',
   bool(re.search(r'<CharacterStyle Self="CharacterStyle/Devise"[^>]*Position="Superscript"', st)))

fo = z.read('Resources/Fonts.xml').decode('utf-8')
fam = set(re.findall(r'<FontFamily Self="[^"]*" Name="([^"]+)"', fo))
voulues = {'Hiragino Kaku Gothic Std', 'Arial', 'DIN Condensed'}
ck('les 3 familles sont declarees', voulues <= fam, sorted(voulues - fam))
polices_appliquees = set(re.findall(r'<AppliedFont type="string">([^<]+)</AppliedFont>', st))
ck('polices des styles toutes declarees',
   voulues <= polices_appliquees, sorted(voulues - polices_appliquees))

print('--- couches et calques ---')
layers = set(re.findall(r'<Layer Self="([^"]+)"', dm))
item_layers = set()
for n in noms:
    if n.startswith('Spreads/'):
        item_layers |= set(re.findall(r'ItemLayer="([^"]+)"', z.read(n).decode('utf-8')))
ck('chaque ItemLayer existe', item_layers <= layers, sorted(item_layers - layers))

print('--- geometrie ---')
pr = z.read('Resources/Preferences.xml').decode('utf-8')
PW = float(re.search(r'PageWidth="([\d.]+)"', pr).group(1))
PH = float(re.search(r'PageHeight="([\d.]+)"', pr).group(1))
ck('format A4 portrait', abs(PW - 595.2756) < .01 and abs(PH - 841.8898) < .01, '%.1f x %.1f' % (PW, PH))
dehors, nb_cadres = [], 0
for n in noms:
    if not n.startswith('Spreads/'):
        continue
    t = z.read(n).decode('utf-8')
    for bloc in re.findall(r'<(?:TextFrame|Rectangle)\b.*?</(?:TextFrame|Rectangle)>', t, re.S):
        nb_cadres += 1
        pts = [(float(a), float(b)) for a, b in
               re.findall(r'Anchor="(-?[\d.e-]+) (-?[\d.e-]+)"', bloc)]
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        if min(xs) < -0.5 or max(xs) > PW + 0.5 or min(ys) < -PH/2 - 0.5 or max(ys) > PH/2 + 0.5:
            dehors.append((n, min(xs), max(xs), min(ys), max(ys)))
ck('tous les cadres tiennent dans la page', not dehors, dehors[:2])
print('      cadres poses : %d' % nb_cadres)

print('--- contenu ---')
textes = []
for n in sorted(noms):
    if n.startswith('Stories/'):
        textes += re.findall(r'<Content>([^<]*)</Content>', z.read(n).decode('utf-8'))
# quatre fragments par produit : chiffre, devise, designation, reference
ck('chaque bloc porte ses quatre fragments de texte',
   len(textes) > 0 and len(textes) % 4 == 0, len(textes))
print('      extrait :', textes[:8])

print()
print('RESULTAT : %d controle(s) en echec' % len(ko))
sys.exit(1 if ko else 0)
