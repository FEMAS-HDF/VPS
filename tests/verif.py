"""Contrôle automatique du mode démo (aucune donnée réelle, aucune connexion).

Usage : lancer `python3 -m http.server 5173` dans le dossier du dépôt, puis `python3 tests/verif.py`.
Vérifie, en clair et en sombre, sur ordinateur, tablette et téléphone :
- aucune erreur JavaScript ;
- aucun débordement horizontal de la page ;
- chaque vue affiche du contenu ;
- un clic sur une carte du kanban ouvre la fiche ;
- un clic sur le logo ramène à l'accueil (vue Carte).
Code de sortie 1 en cas de problème.
"""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:5173/?demo'
VUES = ['carte', 'tableau', 'kanban', 'install', 'presta', 'indic', 'edito', 'edsuivi']
TAILLES = [(1600, 1000, 'ordinateur'), (820, 1180, 'tablette'), (390, 844, 'téléphone')]
pb = []

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, nom in TAILLES:
        for theme in ('light', 'dark'):
            pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=theme, is_mobile=w < 900, has_touch=w < 900)
            err = []
            pg.on('pageerror', lambda e: err.append(str(e)))
            for v in VUES:
                pg.goto(f'{URL}#{v}')
                pg.wait_for_timeout(1500)
                sw = pg.evaluate('document.documentElement.scrollWidth')
                if sw > w + 1:
                    pb.append(f'{nom}/{theme}/{v} : la page déborde ({sw} px pour {w})')
                vide = pg.evaluate("(()=>{const s=[...document.querySelectorAll('main section')].find(x=>!x.hidden);return !s||s.innerText.trim().length<20})()")
                if vide:
                    pb.append(f'{nom}/{theme}/{v} : vue vide')
            pg.goto(f'{URL}#kanban'); pg.wait_for_timeout(1500)
            pg.locator('.card').first.click(); pg.wait_for_timeout(800)
            if not pg.evaluate("!document.querySelector('#v-fiche').hidden"):
                pb.append(f'{nom}/{theme} : la fiche ne s\'ouvre pas depuis le kanban')
            pg.click('#logo'); pg.wait_for_timeout(800)
            if not pg.evaluate("!document.querySelector('#v-carte').hidden"):
                pb.append(f'{nom}/{theme} : le logo ne ramène pas à l\'accueil')
            for e in err:
                pb.append(f'{nom}/{theme} : erreur JavaScript : {e}')
            pg.close()
    b.close()

if pb:
    print('\n'.join(pb))
    sys.exit(1)
print('Tout est bon : 3 tailles, 2 ambiances, %d vues.' % len(VUES))
