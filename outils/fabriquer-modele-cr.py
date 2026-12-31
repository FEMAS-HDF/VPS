# Fabrique « 00- CR VIERGE 2027.docx » : le modèle 2026 de Seb, à l'identique, avec des repères «CLE» aux emplacements à remplir.
# Usage : dézipper le modèle vierge 2026 de Seb (« 00- CR VIERGE 2026.docx », gardé dans SharePoint, jamais dans ce dépôt) dans x/, lancer ce script, rezipper x/ → « 00- CR VIERGE 2027.docx ».
# Les numéros de paragraphes sont ceux du modèle vierge du 12/01/2026 ; chaque emplacement est contrôlé par un assert.
import re, copy, sys
from lxml import etree
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'; w=lambda t:'{%s}%s'%(W,t)
p='x/word/document.xml'
tree=etree.parse(p); root=tree.getroot(); body=root.find(w('body'))
P=list(root.iter(w('p')))
def runs(par): return [r for r in par.iter(w('r'))]
def poser(i, texte, garder_dessins=True):
    par=P[i]
    # dérouler les contrôles de contenu (texte gris « Cliquez ou appuyez ici… »)
    for sdt in list(par.iter(w('sdt'))):
        cont=sdt.find(w('sdtContent'))
        parent=sdt.getparent(); idx=parent.index(sdt)
        for k,ch in enumerate(list(cont)): parent.insert(idx+k, ch)
        parent.remove(sdt)
    R=[r for r in runs(par) if r.find(w('t')) is not None]
    if R:
        r0=R[0]
        for r in R[1:]: r.getparent().remove(r)
        rpr=r0.find(w('rPr'))
        if rpr is not None:
            for st in rpr.findall(w('rStyle')): rpr.remove(st)   # retire le style « texte d'espace réservé » (gris)
        t=r0.find(w('t')); t.text=texte; t.set('{http://www.w3.org/XML/1998/namespace}space','preserve')
    else:
        r=etree.SubElement(par, w('r'))
        ppr=par.find(w('pPr')); mark=ppr.find(w('rPr')) if ppr is not None else None
        if mark is not None:
            rp=copy.deepcopy(mark)
            for c in rp.findall(w('color')):
                if (c.get(w('val')) or '').upper()=='FFFFFF': rp.remove(c)   # texte blanc hérité des bandeaux
            r.append(rp)
        t=etree.SubElement(r, w('t')); t.text=texte; t.set('{http://www.w3.org/XML/1998/namespace}space','preserve')
def texte(i): return ''.join(t.text or '' for t in P[i].iter(w('t')))
def suppr(i): P[i].getparent().remove(P[i])
def remplacer_txt(i, ancien, nouveau):
    # remplace dans le premier run qui contient « ancien » (en gardant dessins et mise en forme)
    for t in P[i].iter(w('t')):
        if ancien in (t.text or ''):
            t.text=t.text.replace(ancien,nouveau); t.set('{http://www.w3.org/XML/1998/namespace}space','preserve'); return True
    # sinon : texte éclaté sur plusieurs runs → fusion dans le premier run de texte
    T=[t for t in P[i].iter(w('t'))]; s=''.join(t.text or '' for t in T)
    assert ancien in s,(i,ancien,s)
    T[0].text=s.replace(ancien,nouveau); T[0].set('{http://www.w3.org/XML/1998/namespace}space','preserve')
    for t in T[1:]: t.text=''
    return True

assert texte(7).strip()=='/ /2026' and texte(10).strip()=='S. PREVOST' and texte(16).startswith('MSP') and 'NUM' in texte(18)
poser(7,'«DATE»'); poser(10,'«INTERVENANT»'); poser(16,'«STRUCTURE»'); poser(18,' NUM «FINESS»')
poser(24,'«ARS»'); poser(26,'«ARS2»')
poser(36,'«INTER»'); poser(38,'«INTER_TEL»'); poser(40,'«INTER_MAIL»')
poser(46,'«LEADER»'); poser(48,'«LEADER_TEL»'); poser(52,'«LEADER_MAIL»')
poser(60,'«MATURITE»'); poser(64,'«ADHESION»'); poser(66,'«OBS»')
assert texte(72).startswith('Accompagnement'); poser(72,'«SERVICE»'); poser(74,'«CONTEXTE»'); poser(80,'«AUTRES»'); poser(82,'«DISPO»')
assert texte(108).startswith('Attendu'); poser(108,'«DESCRIPTIF»')
assert texte(138).startswith('Info Compl'); poser(137,'«VIGILANCE»'); [r.find(w('rPr')).append(etree.Element(w('b'))) for r in P[137].iter(w('r')) if r.find(w('rPr')) is not None]; poser(138,'«INFO»')
assert texte(141).startswith('Configuration'); remplacer_txt(141,'4','«CONFIG»')
assert 'pouces' in texte(148); poser(148,'«NB» écrans affichage dynamique ou Smart TV env. «TAILLE» pouces.')
assert texte(150).startswith('Gamme'); poser(150,'Gamme affichage dynamique LG ou Iiyama. «OPTION»')
assert texte(152).startswith('Pour pilotage'); poser(152,'Pour pilotage centralisé\u00a0:  «BOX» sur raccordement sur RJ45')
assert texte(160).startswith('(Evaluer'); poser(160,'«RECO_COMPL»')
assert texte(170).startswith('Faire'); poser(170,'«DEROULE»')
for i in (174,173,172,171): suppr(i)
assert texte(176).startswith('CR de visite'); poser(176,'«SUIVI»')
# Salles : le premier tableau « Salle » devient le gabarit, le second est retiré
tbls=[t for t in body.iter(w('tbl')) if ''.join(t.itertext()).strip().startswith('Salle')]
assert len(tbls)==2, len(tbls)
g=tbls[0]; cells=g.findall('.//'+w('tc'))
assert len(cells)==3
def cell_poser(tc, txt):
    ps=tc.findall(w('p'))
    for x in ps[1:]: tc.remove(x)
    par=ps[0]
    for r in list(par.findall(w('r'))): par.remove(r)
    r=etree.SubElement(par,w('r')); ppr=par.find(w('pPr')); mark=ppr.find(w('rPr')) if ppr is not None else None
    if mark is not None: r.append(copy.deepcopy(mark))
    t=etree.SubElement(r,w('t')); t.text=txt; t.set('{http://www.w3.org/XML/1998/namespace}space','preserve')
cell_poser(cells[0],'«SALLE_NOM»'); cell_poser(cells[1],'«SALLE_PHOTOS»'); cell_poser(cells[2],'«SALLE_TEXTE»')
# enveloppe du gabarit : repère de début et de fin (paragraphes vides marqués) pour répéter tableau + espacement
t2=tbls[1]
# retirer le second tableau et les paragraphes vides qui le précèdent jusqu'au premier tableau
par=t2.getparent(); i2=par.index(t2); i1=par.index(g)
between=list(par)[i1+1:i2]
for el in between: par.remove(el)
par.remove(t2)
tree.write(p, xml_declaration=True, encoding='UTF-8', standalone=True)
print('ok', len(between),'paragraphes entre les deux salles retirés')
