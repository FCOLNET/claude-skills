# -*- coding: utf-8 -*-
"""Genere un document InDesign (.idml) : un bloc par produit, pose en grille.
Part du squelette d'un IDML reellement produit par InDesign (ressources reprises
telles quelles) et ne regenere que ce qui depend des donnees : pages, blocs, textes.
"""
import os, re, zipfile

PT_MM = 72.0 / 25.4

# ---- gabarit page ----
PAGE_W, PAGE_H = 595.2756, 841.8898      # A4 portrait, en points
MARGE          = 10 * PT_MM              # 10 mm
COLS, RANGS    = 4, 4
GUT_X, GUT_Y   = 13.0, 14.0
H_PHOTO        = 125.0
ECART_PH_TXT   = 3.0
H_TEXTE        = 50.0

# ---- typographie (valeurs validees avec la responsable com) ----
TYPO = {
    'prix':  {'police': 'Hiragino Kaku Gothic Std', 'graisse': 'W8',   'corps': 24},
    'desi':  {'police': 'Arial',                    'graisse': 'Bold', 'corps': 8},
    'ref':   {'police': 'DIN Condensed',            'graisse': 'Bold', 'corps': 7},
}
LAYER = 'ub3'          # couche definie dans le designmap repris
DOM   = '7.5'

def esc(t):
    return (str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'))

def largeur_col():
    return (PAGE_W - 2 * MARGE - (COLS - 1) * GUT_X) / COLS

def h_bloc():
    return H_PHOTO + ECART_PH_TXT + H_TEXTE

def place(i):
    """Position (gauche, haut) du i-eme bloc d'une page, en coordonnees page."""
    c, r = i % COLS, i // COLS
    return (MARGE + c * (largeur_col() + GUT_X),
            MARGE + r * (h_bloc() + GUT_Y))

# ------------------------------------------------------------------ geometrie
def chemin(g, h, d, b):
    """PathGeometry d'un rectangle, en coordonnees planche (y recentre)."""
    pts = [(g, h), (g, b), (d, b), (d, h)]
    lignes = ''.join(
        '<PathPointType Anchor="%.4f %.4f" LeftDirection="%.4f %.4f" '
        'RightDirection="%.4f %.4f"/>' % (x, y, x, y, x, y) for x, y in pts)
    return ('<Properties><PathGeometry><GeometryPathType PathOpen="false">'
            '<PathPointArray>' + lignes +
            '</PathPointArray></GeometryPathType></PathGeometry></Properties>')

HABILLAGE = ('<TextWrapPreference Inverse="false" ApplyToMasterPageOnly="false" '
             'TextWrapSide="BothSides" TextWrapMode="None"><Properties>'
             '<TextWrapOffset Top="0" Left="0" Bottom="0" Right="0"/>'
             '</Properties></TextWrapPreference>')

def cadre_texte(self_id, story_id, g, h, d, b):
    return ('<TextFrame Self="%s" ParentStory="%s" PreviousTextFrame="n" NextTextFrame="n" '
            'ContentType="TextType" ItemLayer="%s" Locked="false" LocalDisplaySetting="Default" '
            'AppliedObjectStyle="ObjectStyle/$ID/[Normal Text Frame]" Visible="true" Name="$ID/" '
            'ItemTransform="1 0 0 1 0 0">%s'
            '<TextFramePreference TextColumnFixedWidth="%.4f" FirstBaselineOffset="CapHeight"/>%s'
            '</TextFrame>' % (self_id, story_id, LAYER, chemin(g, h, d, b), d - g, HABILLAGE))

def cadre_photo(self_id, g, h, d, b, nom):
    return ('<Rectangle Self="%s" ContentType="GraphicType" StoryTitle="$ID/" ItemLayer="%s" '
            'Locked="false" LocalDisplaySetting="Default" '
            'AppliedObjectStyle="ObjectStyle/$ID/[None]" Visible="true" Name="%s" '
            'StrokeWeight="0.25" StrokeColor="Color/Black" FillColor="Swatch/None" '
            'ItemTransform="1 0 0 1 0 0">%s%s'
            '<InCopyExportOption IncludeGraphicProxies="true" IncludeAllResources="false"/>'
            '</Rectangle>' % (self_id, LAYER, esc(nom), chemin(g, h, d, b), HABILLAGE))

# --------------------------------------------------------------------- textes
SANS_CS = 'CharacterStyle/$ID/[No character style]'

def _plage(style_car, contenu):
    return ('<CharacterStyleRange AppliedCharacterStyle="%s">%s</CharacterStyleRange>'
            % (style_car, contenu))

def story(self_id, prix, devise, desi, ref):
    p = []
    p.append('<ParagraphStyleRange AppliedParagraphStyle="ParagraphStyle/Prix">'
             + _plage(SANS_CS, '<Content>%s</Content>' % esc(prix))
             + (_plage('CharacterStyle/Devise', '<Content>%s</Content>' % esc(devise)) if devise else '')
             + _plage(SANS_CS, '<Br/>')
             + '</ParagraphStyleRange>')
    p.append('<ParagraphStyleRange AppliedParagraphStyle="ParagraphStyle/Designation">'
             + _plage(SANS_CS, '<Content>%s</Content><Br/>' % esc(desi))
             + '</ParagraphStyleRange>')
    p.append('<ParagraphStyleRange AppliedParagraphStyle="ParagraphStyle/Reference">'
             + _plage(SANS_CS, '<Content>%s</Content>' % esc(ref))
             + '</ParagraphStyleRange>')
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<idPkg:Story xmlns:idPkg="http://ns.adobe.com/AdobeInDesign/idml/1.0/packaging" '
            'DOMVersion="%s"><Story Self="%s" AppliedTOCStyle="n" TrackChanges="false" '
            'StoryTitle="$ID/" AppliedNamedGrid="n">'
            '<StoryPreference OpticalMarginAlignment="false" OpticalMarginSize="12" '
            'FrameType="TextFrameType" StoryOrientation="Horizontal" '
            'StoryDirection="LeftToRightDirection"/>'
            '<InCopyExportOption IncludeGraphicProxies="true" IncludeAllResources="false"/>'
            '%s</Story></idPkg:Story>' % (DOM, self_id, ''.join(p)))

# --------------------------------------------------------------------- planche
GRILLE_PAGE = ('<GridDataInformation FontStyle="Regular" PointSize="12" CharacterAki="0" '
               'LineAki="9" HorizontalScale="100" VerticalScale="100" '
               'LineAlignment="LeftOrTopLineJustify" GridAlignment="AlignEmCenter" '
               'CharacterAlignment="AlignEmCenter"><Properties>'
               '<AppliedFont type="string">Minion Pro</AppliedFont>'
               '</Properties></GridDataInformation>')

def spread(spread_id, page_id, numero, objets):
    demi = PAGE_H / 2.0
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<idPkg:Spread xmlns:idPkg="http://ns.adobe.com/AdobeInDesign/idml/1.0/packaging" '
            'DOMVersion="%s"><Spread Self="%s" FlattenerOverride="Default" AllowPageShuffle="true" '
            'ItemTransform="1 0 0 1 0 0" ShowMasterItems="true" PageCount="1" BindingLocation="0" '
            'PageTransitionType="None" PageTransitionDirection="NotApplicable" '
            'PageTransitionDuration="Medium">'
            '<FlattenerPreference LineArtAndTextResolution="300" GradientAndMeshResolution="150" '
            'ClipComplexRegions="false" ConvertAllStrokesToOutlines="false" '
            'ConvertAllTextToOutlines="false"><Properties>'
            '<RasterVectorBalance type="double">50</RasterVectorBalance>'
            '</Properties></FlattenerPreference>'
            '<Page Self="%s" GeometricBounds="0 0 %.4f %.4f" ItemTransform="1 0 0 1 0 %.4f" '
            'Name="%d" AppliedTrapPreset="TrapPreset/$ID/kDefaultTrapStyleName" OverrideList="" '
            'AppliedMaster="n" MasterPageTransform="1 0 0 1 0 0" TabOrder="" '
            'GridStartingPoint="TopLeft" UseMasterGrid="true"><Properties>'
            '<Descriptor type="list"><ListItem type="string"></ListItem>'
            '<ListItem type="enumeration">Arabic</ListItem>'
            '<ListItem type="boolean">true</ListItem><ListItem type="boolean">false</ListItem>'
            '<ListItem type="long">1</ListItem><ListItem type="string"></ListItem></Descriptor>'
            '<PageColor type="enumeration">UseMasterColor</PageColor></Properties>'
            '<MarginPreference ColumnCount="1" ColumnGutter="12" Top="%.4f" Bottom="%.4f" '
            'Left="%.4f" Right="%.4f" ColumnDirection="Horizontal" ColumnsPositions="0 %.4f"/>'
            '%s</Page>%s</Spread></idPkg:Spread>'
            % (DOM, spread_id, page_id, PAGE_H, PAGE_W, -demi, numero,
               MARGE, MARGE, MARGE, MARGE, PAGE_W - 2 * MARGE, GRILLE_PAGE, ''.join(objets)))

# ----------------------------------------------------------------- ressources
def styles_paragraphe():
    def ps(nom, suivant, t, extra=''):
        return ('<ParagraphStyle Self="ParagraphStyle/%s" Name="%s" Imported="false" '
                'NextStyle="ParagraphStyle/%s" KeyboardShortcut="0 0" PointSize="%s" '
                'FontStyle="%s" FillColor="Color/Black" Justification="LeftAlign"%s>'
                '<Properties><BasedOn type="string">$ID/[No paragraph style]</BasedOn>'
                '<PreviewColor type="enumeration">Nothing</PreviewColor>'
                '<AppliedFont type="string">%s</AppliedFont></Properties>'
                '</ParagraphStyle>'
                % (nom, nom, suivant, t['corps'], t['graisse'], extra, t['police']))
    return (ps('Prix', 'Designation', TYPO['prix'])
            + ps('Designation', 'Reference', TYPO['desi'], ' SpaceBefore="2"')
            + ps('Reference', 'Prix', TYPO['ref'], ' SpaceBefore="1"'))

STYLE_DEVISE = ('<CharacterStyle Self="CharacterStyle/Devise" Name="Devise" Imported="false" '
                'KeyboardShortcut="0 0" Position="Superscript"><Properties>'
                '<BasedOn type="string">$ID/[No character style]</BasedOn>'
                '<PreviewColor type="enumeration">Nothing</PreviewColor>'
                '</Properties></CharacterStyle>')

def familles_polices():
    vues, out = set(), []
    for t in TYPO.values():
        cle = (t['police'], t['graisse'])
        if cle in vues:
            continue
        vues.add(cle)
        fam, gr = t['police'], t['graisse']
        complet = '%s %s' % (fam, gr)
        out.append('<FontFamily Self="npcFam%s" Name="%s">'
                   '<Font Self="npcFam%sFontn%s" FontFamily="%s" Name="%s" PostScriptName="%s" '
                   'Status="Installed" FontStyleName="%s" FontType="OpenTypeCFF" WritingScript="0" '
                   'FullName="%s" FullNameNative="%s" FontStyleNameNative="%s" PlatformName="$ID/" '
                   'Version="1.000"/></FontFamily>'
                   % (re.sub(r'\W', '', fam), esc(fam), re.sub(r'\W', '', fam),
                      esc(complet), esc(fam), esc(complet),
                      esc(complet.replace(' ', '')), esc(gr),
                      esc(complet), esc(complet), esc(gr)))
    return ''.join(out)

TAGS = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<idPkg:Tags xmlns:idPkg="http://ns.adobe.com/AdobeInDesign/idml/1.0/packaging" '
        'DOMVersion="%s"><XMLTag Self="XMLTag/Root" Name="Root"><Properties>'
        '<TagColor type="enumeration">LightBlue</TagColor></Properties></XMLTag>'
        '</idPkg:Tags>' % DOM)

BACKING = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
           '<idPkg:BackingStory xmlns:idPkg="http://ns.adobe.com/AdobeInDesign/idml/1.0/packaging" '
           'DOMVersion="%s"><XmlStory Self="u9c" AppliedTOCStyle="n" TrackChanges="false" '
           'StoryTitle="$ID/" AppliedNamedGrid="n">'
           '<ParagraphStyleRange AppliedParagraphStyle="ParagraphStyle/$ID/NormalParagraphStyle">'
           '<CharacterStyleRange AppliedCharacterStyle="CharacterStyle/$ID/[No character style]">'
           '<XMLElement Self="di2" MarkupTag="XMLTag/Root"/>'
           '</CharacterStyleRange></ParagraphStyleRange></XmlStory></idPkg:BackingStory>' % DOM)

# ----------------------------------------------------------------- assemblage
def construire(produits, squelette, sortie, titre='Planches Contacts'):
    src = {}
    with zipfile.ZipFile(squelette) as z:
        for n in z.namelist():
            src[n] = z.read(n)

    par_page = COLS * RANGS
    pages = [produits[i:i + par_page] for i in range(0, len(produits), par_page)] or [[]]

    spreads, stories, ids_story, ids_page = {}, {}, [], []
    demi = PAGE_H / 2.0
    for ip, lot in enumerate(pages):
        objets = []
        for i, pr in enumerate(lot):
            n = ip * par_page + i
            g, h = place(i)
            d, L = g + largeur_col(), largeur_col()
            ph_h, ph_b = h - demi, h + H_PHOTO - demi
            tx_h = h + H_PHOTO + ECART_PH_TXT - demi
            tx_b = tx_h + H_TEXTE
            sid, tid, rid = 'npcSt%d' % n, 'npcTf%d' % n, 'npcRc%d' % n
            objets.append(cadre_photo(rid, g, ph_h, d, ph_b, 'PHOTO ' + pr['ref']))
            objets.append(cadre_texte(tid, sid, g, tx_h, d, tx_b))
            stories['Stories/Story_%s.xml' % sid] = story(
                sid, pr['prix'], pr.get('devise', 'F'), pr['desi'], pr['ref'])
            ids_story.append(sid)
        pid, spid = 'npcPg%d' % ip, 'npcSp%d' % ip
        ids_page.append(pid)
        spreads['Spreads/Spread_%s.xml' % spid] = spread(spid, pid, ip + 1, objets)

    # --- designmap : on ne touche qu'aux references qui dependent des donnees
    dm = src['designmap.xml'].decode('utf-8')
    dm = re.sub(r'StoryList="[^"]*"', 'StoryList="%s u9c"' % ' '.join(ids_story), dm, count=1)
    dm = re.sub(r'(\t<idPkg:Spread src="[^"]*"/>\n)+',
                ''.join('\t<idPkg:Spread src="%s"/>\n' % k for k in sorted(spreads)), dm, count=1)
    dm = re.sub(r'(\t<idPkg:Story src="[^"]*"/>\n)+',
                ''.join('\t<idPkg:Story src="%s"/>\n' % k for k in sorted(stories)), dm, count=1)
    dm = re.sub(r'<Section ([^>]*)Length="\d+"', r'<Section \1Length="%d"' % len(pages), dm, count=1)
    dm = re.sub(r'(<Section [^>]*)PageStart="[^"]*"', r'\1PageStart="%s"' % ids_page[0], dm, count=1)

    # --- styles : on insere les notres dans les groupes existants
    st = src['Resources/Styles.xml'].decode('utf-8')
    st = st.replace('</RootParagraphStyleGroup>', styles_paragraphe() + '</RootParagraphStyleGroup>', 1)
    st = st.replace('</RootCharacterStyleGroup>', STYLE_DEVISE + '</RootCharacterStyleGroup>', 1)

    # --- polices : on ajoute les familles demandees aux familles existantes
    fo = src['Resources/Fonts.xml'].decode('utf-8')
    fo = fo.replace('<CompositeFont ', familles_polices() + '<CompositeFont ', 1)

    # --- format de page
    pr = src['Resources/Preferences.xml'].decode('utf-8')
    pr = re.sub(r'(<DocumentPreference[^>]*?)PageHeight="[\d.]+"', r'\1PageHeight="%.4f"' % PAGE_H, pr, count=1)
    pr = re.sub(r'(<DocumentPreference[^>]*?)PageWidth="[\d.]+"', r'\1PageWidth="%.4f"' % PAGE_W, pr, count=1)
    pr = re.sub(r'(<DocumentPreference[^>]*?)PagesPerDocument="\d+"', r'\1PagesPerDocument="%d"' % len(pages), pr, count=1)
    pr = re.sub(r'(<DocumentPreference[^>]*?)FacingPages="[a-z]+"', r'\1FacingPages="false"', pr, count=1)

    paquet = {
        'mimetype': b'application/vnd.adobe.indesign-idml-package',
        'designmap.xml': dm.encode('utf-8'),
        'META-INF/container.xml': src['META-INF/container.xml'],
        'META-INF/metadata.xml': src['META-INF/metadata.xml'],
        'Resources/Graphic.xml': src['Resources/Graphic.xml'],
        'Resources/Fonts.xml': fo.encode('utf-8'),
        'Resources/Styles.xml': st.encode('utf-8'),
        'Resources/Preferences.xml': pr.encode('utf-8'),
        'MasterSpreads/MasterSpread_uca.xml': src['MasterSpreads/MasterSpread_uca.xml'],
        'XML/Tags.xml': TAGS.encode('utf-8'),
        'XML/BackingStory.xml': BACKING.encode('utf-8'),
    }
    for k, v in list(spreads.items()) + list(stories.items()):
        paquet[k] = v.encode('utf-8')

    with zipfile.ZipFile(sortie, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr(zipfile.ZipInfo('mimetype'), paquet.pop('mimetype'),
                   compress_type=zipfile.ZIP_STORED)       # doit rester le 1er, non compresse
        z.writestr('designmap.xml', paquet.pop('designmap.xml'))
        for k in sorted(paquet):
            z.writestr(k, paquet[k])
    return len(pages), len(produits)
