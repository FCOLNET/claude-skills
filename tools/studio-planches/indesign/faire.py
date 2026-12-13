# -*- coding: utf-8 -*-
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import idml

PRODUITS = [
    {'prix': '1690',  'desi': 'BOX AVEC COUVERCLE',      'ref': '063924'},
    {'prix': '2990',  'desi': 'TABLE A LANGER PLIANTE',  'ref': '057071'},
    {'prix': '790',   'desi': 'LOT DE 6 ASSIETTES',      'ref': '077323'},
    {'prix': '14900', 'desi': 'VELO ENFANT 16 POUCES',   'ref': '083114'},
    {'prix': '350',   'desi': 'GOBELET PLASTIQUE',       'ref': '089188'},
    {'prix': '4590',  'desi': 'COFFRE A JOUETS EN BOIS', 'ref': '090500'},
]
sq  = '/tmp/claude-0/s/046124622158/scratchpad/ref/sample.idml'
out = '/tmp/claude-0/s/046124622158/scratchpad/planche-contact-NPC.idml'
pages, n = idml.construire(PRODUITS, sq, out)
print('pages : %d | produits : %d | octets : %d' % (pages, n, os.path.getsize(out)))
