# Fabrique les visuels du compte rendu (dessins de l'appli, style commun, couleurs ardoise). Usage : python3 outils-visuels.py
from PIL import Image, ImageDraw, ImageFilter
import math, os
S = 3                     # sur-échantillonnage pour des bords nets
W, H = 600, 420
ARD, ARD2, GR, GR2, CL, BL, VE, RO = (47,59,76), (74,88,108), (138,148,163), (196,203,213), (233,236,241), (255,255,255), (94,122,158), (190,70,60)   # VE : accent unique (bleu ardoise), plus de vert : cohérent avec le logo monochrome des documents
def toile(): return Image.new('RGBA', (W*S, H*S), (0,0,0,0))
def ombre(im, boites, r=24, o=22, a=70):
    sh = Image.new('RGBA', im.size, (0,0,0,0)); d = ImageDraw.Draw(sh)
    for b in boites: d.rounded_rectangle([b[0]*S, (b[1]+o/2)*S, b[2]*S, (b[3]+o)*S], r*S, fill=(20,25,35,a))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14*S)))
def D(im): return ImageDraw.Draw(im)
def rr(d, b, r, **k): d.rounded_rectangle([v*S for v in b], r*S, **{x: (y*S if x == 'width' else y) for x, y in k.items()})
def el(d, b, **k): d.ellipse([v*S for v in b], **{x: (y*S if x == 'width' else y) for x, y in k.items()})
def ln(d, pts, **k): d.line([(x*S, y*S) for x, y in pts], **{x: (y*S if x == 'width' else y) for x, y in k.items()})
def poly(d, pts, **k): d.polygon([(x*S, y*S) for x, y in pts], **k)
def fin(im, nom):
    im = im.resize((W, H), Image.LANCZOS)
    b = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()   # rogne le vide autour du dessin
    if b: m = 12; im = im.crop((max(0, b[0]-m), max(0, b[1]-m), min(W, b[2]+m), min(H, b[3]+m)))
    im.save('visuels/' + nom + '.png'); print('visuels/' + nom + '.png', im.size)

def ecran():
    im = toile(); ombre(im, [(60,50,540,350)]); d = D(im)
    rr(d, (60,50,540,350), 18, fill=ARD)
    # dalle : dégradé ardoise clair
    g = Image.new('RGBA', (460*S, 278*S)); dg = ImageDraw.Draw(g)
    for y in range(278*S):
        t = y/(278*S); c = tuple(int(a+(b-a)*t) for a, b in zip((88,104,128), (60,73,94))) + (255,); dg.line([(0,y),(460*S,y)], fill=c)
    dg.polygon([(0,0),(230*S,0),(110*S,278*S),(0,278*S)], fill=(255,255,255,18))
    im.alpha_composite(g, (70*S, 60*S)); d = D(im)
    rr(d, (100,95,300,135), 10, fill=VE)
    for i, w in enumerate((330, 280, 240)): rr(d, (100,155+i*28,100+w,169+i*28), 7, fill=((236,239,243,255),(190,198,210,255),(150,161,178,255))[i])
    el(d, (400,215,470,285), fill=(112,126,148,255)); poly(d, [(426,232),(426,268),(456,250)], fill=BL)
    rr(d, (275,350,325,358), 3, fill=ARD2)
    fin(im, 'ecran')

def mur(d): rr(d, (40,40,170,380), 10, fill=CL); [ln(d, [(40,y),(170,y)], fill=GR2, width=1) for y in range(80,380,40)]

def vesa_articule():
    im = toile(); ombre(im, [(150,170,560,250)], r=10, o=10, a=40); d = D(im); mur(d)
    rr(d, (150,110,205,310), 10, fill=ARD)                                     # platine murale
    for y in (130,290): el(d, (170,y-8,186,y+8), fill=GR)
    ln(d, [(200,180),(320,150)], fill=ARD2, width=22); ln(d, [(320,150),(420,215)], fill=ARD2, width=22)   # bras articulé
    for p in ((200,180),(320,150),(420,215)): el(d, (p[0]-16,p[1]-16,p[0]+16,p[1]+16), fill=ARD); el(d, (p[0]-6,p[1]-6,p[0]+6,p[1]+6), fill=GR2)
    rr(d, (420,120,540,310), 12, fill=ARD)                                      # plaque VESA
    for x in (445,515):
        for y in (145,285): el(d, (x-8,y-8,x+8,y+8), fill=GR2)
    rr(d, (472,190,488,240), 4, fill=VE)
    fin(im, 'vesa-articule')

def vesa_fixe():
    im = toile(); d = D(im); mur(d)
    rr(d, (190,120,250,300), 10, fill=ARD); rr(d, (330,120,390,300), 10, fill=ARD)   # deux rails verticaux
    rr(d, (170,150,410,180), 8, fill=ARD2); rr(d, (170,240,410,270), 8, fill=ARD2)   # traverses
    for x in (220,360):
        for y in (165,255): el(d, (x-8,y-8,x+8,y+8), fill=GR2)
    fin(im, 'vesa-fixe')

def box(nom, texte):
    im = toile(); ombre(im, [(120,150,480,300)]); d = D(im)
    rr(d, (120,140,480,290), 30, fill=ARD)
    rr(d, (120,140,480,170), 30, fill=ARD2); rr(d, (120,155,480,175), 0, fill=ARD2)
    el(d, (430,240,446,256), fill=VE)                                          # voyant
    rr(d, (160,250,260,256), 3, fill=GR)
    # connectique à l'arrière (vue sur la tranche)
    for i, (w, c) in enumerate(((44,GR2),(30,GR2),(26,GR2),(18,VE))): rr(d, (170+i*62,300,170+i*62+w,318), 4, fill=c)
    d.text((300*S-len(texte)*13*S/2, 195*S), texte, fill=(255,255,255,210), font=None)
    fin(im, nom)

def brassage():
    im = toile(); ombre(im, [(60,110,540,230)], r=12); d = D(im)
    rr(d, (60,110,540,230), 12, fill=ARD)                                       # panneau de brassage
    for i in range(8):
        x = 95 + i*55; rr(d, (x,140,x+36,176), 5, fill=(30,36,46)); rr(d, (x+10,140,x+26,150), 2, fill=GR)
        el(d, (x+14,190,x+22,198), fill=VE if i in (2,5) else GR)
    # cordon RJ45 qui sort
    ln(d, [(223,176),(223,300),(300,350),(420,350)], fill=(94,122,158), width=10)
    rr(d, (420,332,480,368), 6, fill=(94,122,158)); rr(d, (480,340,500,360), 3, fill=GR2)
    fin(im, 'brassage')

def prise():
    im = toile(); ombre(im, [(190,90,410,310)], r=34); d = D(im)
    rr(d, (190,90,410,310), 34, fill=BL, outline=GR2, width=3)
    el(d, (225,125,375,275), fill=CL, outline=GR2, width=3)
    el(d, (262,190,282,210), fill=ARD); el(d, (318,190,338,210), fill=ARD)    # broches 2P
    rr(d, (293,138,307,160), 4, fill=ARD2)                                     # terre
    # câble
    ln(d, [(410,240),(470,260),(500,320)], fill=ARD2, width=10)
    fin(im, 'prise')

def splitter():
    im = toile(); ombre(im, [(200,150,400,270)]); d = D(im)
    rr(d, (200,150,400,270), 18, fill=ARD)
    el(d, (360,165,374,179), fill=VE)
    ln(d, [(60,210),(200,210)], fill=ARD2, width=12); rr(d, (180,196,206,224), 4, fill=GR2)
    for y in (180,240): ln(d, [(400,210 + (y-210)*0.4),(470,y),(560,y)], fill=ARD2, width=12); rr(d, (394,196+(y-210)*0.4,420,224+(y-210)*0.4), 4, fill=GR2)
    fin(im, 'splitter')

def param():
    im = toile(); d = D(im)
    # engrenage : disque + 8 dents
    cx, cy = 240, 210
    for i in range(8):
        a = i*math.pi/4; ca, sa = math.cos(a), math.sin(a)
        pts = [(cx+ca*r - sa*w, cy+sa*r + ca*w) for r, w in ((70,-20),(118,-16),(118,16),(70,20))]
        poly(d, pts, fill=ARD)
    el(d, (cx-92,cy-92,cx+92,cy+92), fill=ARD); el(d, (cx-36,cy-36,cx+36,cy+36), fill=BL)
    # horloge
    el(d, (330,150,500,320), fill=BL, outline=ARD2, width=10)
    ln(d, [(415,235),(415,180)], fill=ARD, width=9); ln(d, [(415,235),(455,255)], fill=VE, width=9); el(d, (407,227,423,243), fill=ARD)
    fin(im, 'parametrage')

def sansfil():
    im = toile(); d = D(im)
    def barre(cx):
        el(d, (cx-62,148,cx+62,272), outline=RO, width=9); ln(d, [(cx-44,166),(cx+44,254)], fill=RO, width=9)
    # wifi
    cx = 120
    for r in (46,30,14): d.arc([ (cx-r)*S,(212-r)*S,(cx+r)*S,(212+r)*S ], 215, 325, fill=ARD, width=7*S)
    el(d, (cx-6,224,cx+6,236), fill=ARD); barre(cx)
    # bluetooth
    cx = 300; ln(d, [(cx-16,186),(cx+16,214),(cx,232),(cx,170),(cx+16,188),(cx-16,216)], fill=ARD, width=7); barre(cx)
    # clé 4G
    cx = 480; rr(d, (cx-18,170,cx+18,240), 6, fill=ARD); rr(d, (cx-12,240,cx+12,256), 3, fill=GR); d.text(((cx-11)*S,196*S), '4G', fill=BL); barre(cx)
    fin(im, 'sans-fil')

os.makedirs('visuels', exist_ok=True)
ecran(); vesa_articule(); vesa_fixe(); box('box', ''); brassage(); prise(); splitter(); param(); sansfil()
