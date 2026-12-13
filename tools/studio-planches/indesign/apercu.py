# -*- coding: utf-8 -*-
"""Redessine la page a partir des coordonnees lues DANS le paquet IDML
(et non a partir des variables du generateur) : si la grille est fausse,
ca se voit."""
import sys, re, zipfile

src, dest = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(src)
pr = z.read('Resources/Preferences.xml').decode('utf-8')
PW = float(re.search(r'PageWidth="([\d.]+)"', pr).group(1))
PH = float(re.search(r'PageHeight="([\d.]+)"', pr).group(1))

stories = {}
for n in z.namelist():
    if n.startswith('Stories/'):
        t = z.read(n).decode('utf-8')
        sid = re.search(r'<Story Self="([^"]+)"', t).group(1)
        stories[sid] = re.findall(r'<Content>([^<]*)</Content>', t)

spreads = sorted(n for n in z.namelist() if n.startswith('Spreads/'))
pages = []
for n in spreads:
    t = z.read(n).decode('utf-8')
    objets = []
    for bloc in re.findall(r'<(?:TextFrame|Rectangle)\b.*?</(?:TextFrame|Rectangle)>', t, re.S):
        pts = [(float(a), float(b)) for a, b in
               re.findall(r'Anchor="(-?[\d.e-]+) (-?[\d.e-]+)"', bloc)]
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        est_texte = bloc.startswith('<TextFrame')
        sid = re.search(r'ParentStory="([^"]+)"', bloc)
        objets.append({'g': min(xs), 'd': max(xs),
                       'h': min(ys) + PH / 2, 'b': max(ys) + PH / 2,   # retour en coord. page
                       'texte': est_texte,
                       'contenu': stories.get(sid.group(1), []) if sid else []})
    pages.append(objets)

ECH = 1.6
out = []
for ip, objets in enumerate(pages):
    out.append('<svg xmlns="http://www.w3.org/2000/svg" width="%.0f" height="%.0f" '
               'viewBox="0 0 %.2f %.2f" style="background:#fff;border:1px solid #bbb;margin:8px">'
               % (PW * ECH, PH * ECH, PW, PH))
    out.append('<rect x="0" y="0" width="%.2f" height="%.2f" fill="#fff"/>' % (PW, PH))
    for o in objets:
        w, h = o['d'] - o['g'], o['b'] - o['h']
        if o['texte']:
            out.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="none" '
                       'stroke="#39f" stroke-width="0.3" stroke-dasharray="2 2"/>'
                       % (o['g'], o['h'], w, h))
            c = o['contenu']
            if len(c) >= 4:
                out.append('<text x="%.2f" y="%.2f" font-family="Helvetica" font-size="24" '
                           'font-weight="800">%s<tspan font-size="14" dy="-7">%s</tspan></text>'
                           % (o['g'], o['h'] + 19, c[0], c[1]))
                out.append('<text x="%.2f" y="%.2f" font-family="Helvetica" font-size="8" '
                           'font-weight="700">%s</text>' % (o['g'], o['h'] + 33, c[2]))
                out.append('<text x="%.2f" y="%.2f" font-family="Helvetica" font-size="7">%s</text>'
                           % (o['g'], o['h'] + 43, c[3]))
        else:
            out.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="#f4f4f4" '
                       'stroke="#333" stroke-width="0.25"/>' % (o['g'], o['h'], w, h))
            out.append('<text x="%.2f" y="%.2f" font-family="Helvetica" font-size="7" '
                       'fill="#888" text-anchor="middle">photo</text>'
                       % (o['g'] + w / 2, o['h'] + h / 2))
    out.append('</svg>')

open(dest, 'w', encoding='utf-8').write(
    '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#e9e9e9;'
    'display:flex;flex-wrap:wrap">' + ''.join(out) + '</body>')
print('pages dessinees :', len(pages), '| cadres :', sum(len(p) for p in pages))
