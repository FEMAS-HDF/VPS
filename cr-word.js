/* Compte rendu de visite VPS — modèle 2027 « épuré » (décidé avec Seb le 31/12/26).
   Charte : logo VidéoPrev Santé, bleu du logo #184192, vert du logo en touche seulement, encarts arrondis sur fond léger,
   libellé « PROJET AFFICHAGE DYNAMIQUE », frise des étapes, cartes matériel avec visuels (écran, support VESA, box).
   Fabriqué dans la page, sans bibliothèque. Les encarts sont des cellules de tableau (pas de zones de texte, mal affichées par Word en ligne et les téléphones).
   Les rubriques vides ne s'impriment pas.
   window.CRWORD = { CATALOGUE, VIGILANCES, TRAVAUX, fabriquer(o, photos, visuels, logo) → Blob }
   visuels : { ecran, 'vesa-articule', 'vesa-fixe', box, brassage, prise, splitter, parametrage, 'sans-fil' } → { data, w, h, type } (dessins de l'appli, dossier visuels/, fabriqués par outils-visuels.py) */
(() => {
  // Couleur principale (BLEU) et sa teinte claire : réglables par CRWORD.couleur(fonce, clair)
  let BLEU = '2F3B4C', BLEU_CLAIR = 'EDF0F4'; // ardoise (choix de Seb, 31/12/26)
  const GRIS = 'F4F6F9', GRIS_TXT = '6B7785', ENCRE = '1F2933';

  /* Matériel proposé à cocher dans l'appli (l'image est un des visuels) */
  /* Matériel proposé à cocher (références précises pour les prestataires ; la référence reste modifiable dans l'appli).
     u : unité ; tailles (écran) ou variantes (support articulé / fixe) ; refs : référence selon la taille ou la variante (vide = à préciser). */
  const CATALOGUE = [
    { k: 'ecran', t: 'Écran affichage dynamique', img: 'ecran', u: 'écran', tailles: ['32', '43', '50', '55', '65'],
      refs: { 32: 'Iiyama ProLite LH3275HS-B1AG (Full HD)', 43: 'Iiyama ProLite LH4375UHS-B2AG (4K)' },
      d: 'Gamme affichage dynamique LG ou Iiyama · planification allumage / extinction · BOOT sur support amovible' },
    { k: 'vesa', t: 'Support mural VESA', img: 'vesa', u: 'support', variantes: ['articulé', 'fixe'],
      refs: { 'articulé': 'Bras articulé orientable, compatible VESA 200×200 à 400×400', fixe: 'Support plat fixe (ou inclinable), compatible VESA 200×200 à 400×400' }, d: 'Adapté à la taille et au poids de l’écran' },
    // une seule box désormais (31/12/26) : Strong Leap S3+ V2
    { k: 'leap', t: 'Box Strong Leap S3+ V2', img: 'box', u: 'box', ref: 'Strong Leap S3+ V2', d: 'Pilotage centralisé · raccordement RJ45' },
    { k: 'brassage', t: 'Brassage réseau', img: 'brassage', u: 'prise', ref: 'Câble RJ45 Cat. 6 depuis la baie, prise RJ45 murale, cordon de brassage', d: 'Un port de switch libre par écran' },
    { k: 'elec', t: 'Câblage électrique', img: 'prise', u: 'prise', ref: 'Prise 2P+T derrière chaque écran (2 PC : écran et box)', d: 'Alimentation depuis le tableau électrique' },
    { k: 'splitter', t: 'Splitter HDMI', img: 'splitter', u: 'splitter', ref: 'Splitter HDMI 1 entrée / 2 sorties', d: 'Duplication du signal vers un second écran' },
    { k: 'param', t: 'Temps de paramétrage', img: 'parametrage', u: 'h', ref: 'Box, compte écran et plateforme VidéoPrev Santé', d: 'Par le prestataire, à l’installation' }
  ];
  /* Équipement choisi salle par salle → totaux du matériel (calculés, jamais saisis).
     salle.equip = { ecran: bool, n: nombre d'écrans (1 par défaut ; support, box et prises suivent), taille: '43', support: 'articulé' | 'fixe' | '', box: bool, pc: bool, rj45: bool }
     Matériel saisi à part (non lié à une salle) : splitter, temps de paramétrage (o.materiel) ; références modifiées : o.refs[clé]. */
  const EQUIP_DEFAUT = () => ({ ecran: true, n: 1, taille: '43', support: 'articulé', box: true, pc: true, rj45: true });
  const nb = e => Math.max(1, +e.n || 1);
  const equipTexte = e => { if (!e) return ''; const n = nb(e), x = n > 1 ? n + ' × ' : ''; return [e.ecran && n + ' écran' + (n > 1 ? 's ' : ' ') + (e.taille || '43') + '"', e.support && x + 'support ' + e.support, e.box && x + 'box', e.pc && x + 'prise secteur', e.rj45 && x + 'prise RJ45'].filter(Boolean).join(' · ') || 'rien à installer' };
  function totaux(o) {
    const S = (o.locaux || []).map(l => l.equip).filter(Boolean), refs = o.refs || {}, out = [];
    const c = k => CATALOGUE.find(x => x.k === k);
    const tailles = {}; S.filter(e => e.ecran).forEach(e => { tailles[e.taille || '43'] = (tailles[e.taille || '43'] || 0) + nb(e) });
    Object.keys(tailles).sort((a, b) => a - b).forEach(t => out.push(Object.assign({}, c('ecran'), { taille: t, n: tailles[t], ref: refs['ecran' + t] || c('ecran').refs[t] || '' })));
    ['articulé', 'fixe'].forEach(v => { const n = S.filter(e => e.support === v).reduce((a, e) => a + nb(e), 0); if (n) out.push(Object.assign({}, c('vesa'), { variante: v, n, ref: refs['vesa' + v] || c('vesa').refs[v] })) });
    [['leap', 'box'], ['elec', 'pc'], ['brassage', 'rj45']].forEach(([k, f]) => { const n = S.filter(e => e[f]).reduce((a, e) => a + nb(e), 0); if (n) out.push(Object.assign({}, c(k), { n, ref: refs[k] || c(k).ref })) });
    (o.materiel || []).filter(m => m.k === 'splitter' || m.k === 'param').forEach(m => out.push(Object.assign({}, c(m.k), m, { ref: refs[m.k] || m.ref || c(m.k).ref })));
    return out;
  }
  /* Petit matériel (liste à cocher, avec quantité) */
  const PETIT = [
    { k: 'hdmi', t: 'Câble / raccord HDMI court (0,5 à 1 m)' },
    { k: 'cordon', t: 'Cordon RJ45 Cat. 6 (box ↔ prise)' },
    { k: 'coude', t: 'Adaptateur HDMI coudé (écran plaqué au mur)' },
    { k: 'usb', t: 'Clé USB (BOOT, secours hors connexion)' },
    { k: 'multi', t: 'Multiprise parafoudre ou rallonge' },
    { k: 'goulotte', t: 'Goulotte et passe-câbles' },
    { k: 'visserie', t: 'Chevilles et visserie adaptées au support mural' }
  ];
  /* Points de vigilance fréquents (cochables) */
  const VIGILANCES = [
    { k: 'baie', t: 'Baie de brassage proche de la saturation : vérification par le prestataire réseau' },
    { k: 'uhf', t: 'Prises existantes de type UHF : remplacement par des prises RJ45 à chiffrer' },
    { k: 'sansprise', t: 'Salle sans prise : câblage réseau et alimentation électrique à prévoir' },
    { k: 'cout', t: 'Coût des travaux électriques à mettre en regard du montant du forfait' },
    { k: 'son', t: 'Acoustique des salles : usage du son à confirmer' },
    { k: 'sansfil', t: 'Solutions sans fil à éviter (Wi-Fi, Bluetooth, clé 4G)', img: 'sans-fil' },
    { k: 'sacem', t: 'Cotisation SACEM à envisager pour la mise en œuvre' }
  ];
  /* Travaux préalables fréquents (cochables) */
  const TRAVAUX = [
    { k: 'devisElec', t: 'Faire réaliser un devis électrique' },
    { k: 'rempUhf', t: 'Remplacement des prises UHF par des prises RJ45' },
    { k: 'cablage', t: 'Câblage complet (réseau et électrique) pour la salle sans prise' },
    { k: 'baie', t: 'Vérification et, si besoin, extension de la baie de brassage' }
  ];

  /* ---------- zip ---------- */
  const TE = new TextEncoder();
  const CRC = [...Array(256)].map((_, n) => { let c = n; for (let k = 8; k--;) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
  const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0 };
  const zip = fichiers => {
    const n = (v, l) => Array.from({ length: l }, (_, i) => (v >>> (8 * i)) & 255), P = [], C = []; let o = 0, cl = 0;
    for (const [k, t] of fichiers) {
      const N = TE.encode(k), B = typeof t === 'string' ? TE.encode(t) : t;
      const h = [...n(20, 2), ...n(2048, 2), ...n(0, 2), ...n(0, 2), ...n(33, 2), ...n(crc(B), 4), ...n(B.length, 4), ...n(B.length, 4), ...n(N.length, 2), ...n(0, 2)];
      const L = new Uint8Array([80, 75, 3, 4, ...h, ...N]), D = new Uint8Array([80, 75, 1, 2, ...n(20, 2), ...h, ...n(0, 2), ...n(0, 2), ...n(0, 2), ...n(0, 4), ...n(o, 4), ...N]);
      P.push(L, B); C.push(D); o += L.length + B.length; cl += D.length;
    }
    return new Blob([...P, ...C, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...n(fichiers.length, 2), ...n(fichiers.length, 2), ...n(cl, 4), ...n(o, 4), 0, 0])],
      { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };

  /* ---------- briques WordprocessingML ---------- */
  const X = t => String(t ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const R = (t, o = {}) => '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>' + (o.b ? '<w:b/>' : '') + (o.caps ? '<w:caps/>' : '') +
    '<w:color w:val="' + (o.c || ENCRE) + '"/>' + (o.esp ? '<w:spacing w:val="' + o.esp + '"/>' : '') + '<w:sz w:val="' + (o.z || 19) + '"/>' + (o.fond ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fond + '"/>' : '') + '</w:rPr>' +
    String(t ?? '').split('\n').map(l => '<w:t xml:space="preserve">' + X(l) + '</w:t>').join('<w:br/>') + '</w:r>';
  const P = (x, o = {}) => '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/>' : '') + '<w:spacing w:before="' + (o.b || 0) + '" w:after="' + (o.a ?? 60) + '" w:line="' + (o.l || 264) + '" w:lineRule="auto"/>' +
    (o.ind ? '<w:ind w:left="' + o.ind + '" w:hanging="' + (o.hang || 0) + '"/>' : '') + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + '</w:pPr>' + x + '</w:p>';
  const cm = v => Math.round(v * 360000);
  let ID = 1;
  const image = (rid, wCm, hCm) => { const i = ID++; return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cm(wCm) + '" cy="' + cm(hCm) + '"/><wp:docPr id="' + i + '" name="Image ' + i + '"/>' +
    '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + i + '" name="img' + i + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
    '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cm(wCm) + '" cy="' + cm(hCm) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>' };
  const tw = v => Math.round(v * 567);
  const sep = (after, keep) => '<w:p><w:pPr>' + (keep ? '<w:keepNext/>' : '') + '<w:spacing w:before="0" w:after="' + after + '" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="2"/></w:rPr></w:r></w:p>';
  const espace = cmv => '<w:r><w:rPr><w:sz w:val="4"/></w:rPr><w:t xml:space="preserve">' + ' '.repeat(Math.max(1, Math.round(cmv * 6))) + '</w:t></w:r>';
  const GAP = 0.35, LARGEUR = 17.3; // largeur utile : rien ne dépasse le cadre de la page
  // Fond arrondi d'un encart : forme sans texte, derrière le tableau, ancrée dans le paragraphe qui précède la rangée.
  // Si un lecteur ne dessine pas la forme, seul l'arrondi disparaît : le contenu est dans le tableau.
  const fondArrondi = (xCm, wCm, hCm, q) => {
    const i = ID++, carte = hCm >= 1 && (q.fill === GRIS || q.fill === 'FFFFFF' || (!q.fill && q.bord));
    const coul = carte ? 'FFFFFF' : q.fill, ombre = carte || hCm >= 0.6 && wCm >= 4;
    const fill = coul ? '<a:solidFill><a:srgbClr val="' + coul + '"/></a:solidFill>' : '<a:noFill/>';
    const ln = carte ? '<a:ln w="6350"><a:solidFill><a:srgbClr val="E3E8EF"/></a:solidFill></a:ln>' : q.bord ? '<a:ln w="9525"><a:solidFill><a:srgbClr val="' + q.bord + '"/></a:solidFill></a:ln>' : '<a:ln><a:noFill/></a:ln>';
    const fx = ombre ? '<a:effectLst><a:outerShdw blurRad="' + (carte ? 63500 : 38100) + '" dist="' + (carte ? 19050 : 12700) + '" dir="5400000" algn="t" rotWithShape="0"><a:srgbClr val="1F2933"><a:alpha val="' + (carte ? 16000 : 12000) + '"/></a:srgbClr></a:outerShdw></a:effectLst>' : '';
    return '<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="' + (100 + i) + '" behindDoc="1" locked="1" layoutInCell="1" allowOverlap="1">' +
      '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>' + cm(xCm) + '</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>' + cm(0.04) + '</wp:posOffset></wp:positionV>' +
      '<wp:extent cx="' + cm(wCm) + '" cy="' + cm(hCm) + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="' + i + '" name="Fond ' + i + '"/><wp:cNvGraphicFramePr/>' +
      '<a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cm(wCm) + '" cy="' + cm(hCm) + '"/></a:xfrm>' +
      '<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ' + (q.rayon || 9000) + '"/></a:avLst></a:prstGeom>' + fill + ln + fx + '</wps:spPr><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice></mc:AlternateContent></w:r>';
  };
  /* Encarts : contenu dans des cellules de tableau (affiché et modifiable partout), fond arrondi dessiné derrière.
     Utilisé dans une phrase (pastille), un encart devient du texte surligné de sa couleur. */
  const encart = (contenu, wCm, hCm, o = {}) => ({ encart: true, contenu: contenu || P(''), wCm, hCm, o,
    toString() {
      const runs = (this.contenu.match(/<w:r>[\s\S]*?<\/w:r>/g) || []).join('');
      return runs.replace(/<w:t xml:space="preserve">([^<]*)<\/w:t>/g, (m, t) => '<w:t xml:space="preserve">\u00a0' + t + '\u00a0</w:t>')
        .replace(/<\/w:rPr>/g, this.o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + this.o.fill + '"/></w:rPr>' : '</w:rPr>');
    } });
  // Paragraphe de hauteur fixe pour une illustration (posée en bas, centrée) : les textes dessous s'alignent d'une carte à l'autre
  const zoneImage = (img, hCm) => '<w:p><w:pPr><w:spacing w:before="0" w:after="80" w:line="' + tw(hCm) + '" w:lineRule="atLeast"/><w:jc w:val="center"/></w:pPr>' + img + '</w:p>';
  const RETRAIT = 255; // 0,45 cm, comme le texte des cartes et des barres de titre
  // Texte courant (hors tableaux et hors rangées de photos) : retrait de 0,35 cm, le même que le texte des cartes et des barres de titre
  const alignerHorsPhotos = xml => { let prof = 0; return xml.replace(/<w:tbl>|<\/w:tbl>|<w:p>[\s\S]*?<\/w:p>/g, m => {
    if (m === '<w:tbl>') { prof++; return m } if (m === '</w:tbl>') { prof--; return m }
    if (prof > 0 || m.includes('<pic:pic') || !m.includes('<w:pPr>')) return m;
    if (/<w:ind w:left="(\d+)"/.test(m)) return m.replace(/<w:ind w:left="(\d+)"/, (x, v) => '<w:ind w:left="' + (+v + RETRAIT) + '"');
    return m.replace(/(<w:spacing [^>]*\/>)/, '$1<w:ind w:left="' + RETRAIT + '"/>');
  }) };
  // Marges intérieures des encarts (de l'air) : 0,45 cm sur les côtés, 0,28 cm en haut et en bas, sauf réglage plus large
  const margesH = q => Math.max(q.marge ?? 0.45, q.petit ? 0 : 0.45);
  const margesV = q => Math.max(q.margeH ?? 0.28, q.petit ? 0 : 0.22);
  // Hauteur estimée du contenu d'un encart (cm) : lignes de texte selon la taille et la largeur, images, espacements
  const hauteurContenu = e => {
    if (!e.contenu || e.contenu.includes('<w:tbl>')) return 0;
    const larg = e.wCm - 2 * margesH(e.o); let h = 2 * margesV(e.o);
    for (const p of e.contenu.match(/<w:p>[\s\S]*?<\/w:p>/g) || []) {
      const img = [...p.matchAll(/<wp:extent cx="\d+" cy="(\d+)"/g)].reduce((a, m) => Math.max(a, +m[1] / 360000), 0);
      const zone = (p.match(/w:line="(\d+)" w:lineRule="atLeast"/) || [])[1];
      const apres = +((p.match(/w:after="(\d+)"/) || [])[1] || 0) / 567, avant = +((p.match(/w:before="(\d+)"/) || [])[1] || 0) / 567;
      const tailles = [...p.matchAll(/<w:sz w:val="(\d+)"\/>/g)].map(m => +m[1] / 2), pt = tailles.length ? Math.max(...tailles) : 9.5;
      const texte = (p.match(/<w:t[^>]*>[^<]*<\/w:t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join('');
      const parLigne = Math.max(8, larg / (pt * 0.0353 * 0.47)), lignes = texte.trim() ? Math.max(1, Math.ceil(texte.length / parLigne)) + (p.match(/<w:br\/>/g) || []).length : (img ? 0 : 0.4);
      h += avant + apres + Math.max(img ? img + 0.1 : 0, zone ? +zone / 567 : 0) + lignes * pt * 0.0353 * 1.24;
    }
    return h;
  };
  // Retrait latéral dans une case : appliqué aux paragraphes (et aux tableaux imbriqués) plutôt qu'en marge de cellule,
  // car Word recale tout le tableau d'après la marge de la première case : les textes sortaient du fond arrondi.
  const marger = (xml, m) => { if (!m) return xml; const t = tw(m); let prof = 0;
    return xml.replace(/<w:tbl><w:tblPr>|<\/w:tbl>|<w:p><w:pPr>[\s\S]*?<\/w:pPr>/g, x => {
      if (x === '<w:tbl><w:tblPr>') { prof++; return prof === 1 ? x + '<w:tblInd w:w="' + t + '" w:type="dxa"/>' : x }
      if (x === '</w:tbl>') { prof--; return x }
      if (prof > 0) return x;
      if (/<w:ind /.test(x)) return x.replace(/<w:ind w:left="(\d+)"/, (y, v) => '<w:ind w:left="' + (+v + t) + '" w:right="' + t + '"');
      return x.replace(/(<w:spacing [^>]*\/>)/, '$1<w:ind w:left="' + t + '" w:right="' + t + '"/>');
    }) };
  const rangee = (encarts, o = {}) => {
    let E = encarts.map(e => typeof e === 'object' && e && e.encart ? e : encart(String(e || ''), 4, 0.6));
    const brut = E.reduce((a, e) => a + e.wCm, 0) + GAP * (E.length - 1), k = Math.min(1, LARGEUR / brut);
    E = E.map(e => Object.assign({}, e, { wCm: e.wCm * k }));
    const h = Math.max(...E.map(e => Math.max(e.hCm || 0.5, hauteurContenu(e))));
    const cols = []; E.forEach((e, i) => { if (i) cols.push(GAP); cols.push(e.wCm) });
    const total = cols.reduce((a, b) => a + b, 0);
    const nil = ['top', 'left', 'bottom', 'right'].map(t => '<w:' + t + ' w:val="nil"/>').join('');
    const kp = x => o.keep ? x.replace(/<w:pPr>(?!<w:keepNext\/>)/g, '<w:pPr><w:keepNext/>') : x;
    let x = 0; const fonds = [];
    const cellules = E.map((e, i) => {
      if (i) x += GAP;
      const q = e.o, mH = tw(margesV(q)), m = tw(margesH(q));
      if (q.fill || q.bord) fonds.push(fondArrondi(x, e.wCm, h, q));
      x += e.wCm;
      const tc = '<w:tc><w:tcPr><w:tcW w:w="' + tw(e.wCm) + '" w:type="dxa"/><w:tcBorders>' + nil + '</w:tcBorders>' +
        '<w:tcMar><w:top w:w="' + mH + '" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="' + mH + '" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>' +
        '<w:vAlign w:val="' + (q.v === 'ctr' ? 'center' : 'top') + '"/></w:tcPr>' + kp(marger(e.contenu, m / 567)) + '</w:tc>';
      const vide = '<w:tc><w:tcPr><w:tcW w:w="' + tw(GAP) + '" w:type="dxa"/><w:tcBorders>' + nil + '</w:tcBorders></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p></w:tc>';
      return (i ? vide : '') + tc;
    }).join('');
    // paragraphe d'ancrage des fonds, collé au tableau (hauteur 1 pt)
    const ancre = '<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>' + fonds.join('') + '</w:p>';
    return (o.b ? sep(o.b, true) : '') + ancre +
      '<w:tbl><w:tblPr><w:tblW w:w="' + tw(total) + '" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders>' + nil + '<w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/>' +
      '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>' + cols.map(c => '<w:gridCol w:w="' + tw(c) + '"/>').join('') + '</w:tblGrid>' +
      '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + tw(h) + '" w:hRule="atLeast"/></w:trPr>' + cellules + '</w:tr></w:tbl>' + sep(o.a ?? 140, o.keep);
  };
  // Hauteur estimée d'un texte (cm) : lignes × interligne
  const lignesDe = (t, cars) => String(t || '').split(/\r?\n/).reduce((a, l) => a + Math.max(1, Math.ceil(l.length / cars)), 0);
  const petit = (t, c) => R(t, { z: 14, c: c || GRIS_TXT, caps: true, esp: 10 });
  const titre = (t, droite) => rangee([encart(P(R(t, { b: true, z: 20, c: BLEU, caps: true, esp: 12 }) + (droite ? '<w:r><w:tab/></w:r>' + droite : ''), { a: 0 }).replace('<w:pPr>', '<w:pPr><w:tabs><w:tab w:val="right" w:pos="9300"/></w:tabs>'), 17.3, 0.82, { fill: BLEU_CLAIR, rayon: 50000, v: 'ctr', marge: 0.45, margeH: 0.1, petit: true })], { b: 280, a: 140, keep: true });
  const puces = (L, c) => L.map(l => P(R('•', { b: true, c: c || BLEU }) + R('\t' + l, { z: 19 }), { a: 40, ind: 300, hang: 220 })).join('');

  /* ---------- le document ---------- */
  function fabriquer(o, photos = {}, visuels = {}, logo) {
    ID = 1;
    const medias = [], rel = []; let nR = 1;
    const ajout = (im, nom) => { const rid = 'rM' + (nR++); const ext = im.type === 'jpg' ? 'jpg' : 'png'; medias.push(['word/media/' + nom + '.' + ext, im.data]); rel.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + nom + '.' + ext + '"/>'); return rid };
    const ridVis = {}; const vis = k => visuels[k] ? (ridVis[k] = ridVis[k] || ajout(visuels[k], 'visuel_' + k)) : '';
    const dims = (im, wMax, hMax) => { const k = Math.min(wMax / im.w, hMax / im.h); return [im.w * k, im.h * k] };

    // 1. Libellé et cartouche
    let corps = '';
    const sous = [o.type, o.finess && 'FINESS ' + o.finess, o.commune].filter(Boolean).join('   ·   ');
    corps += rangee([
      encart(P(R(o.structure || 'Structure', { b: true, z: 23 }) + R('     ' + sous, { z: 15, c: GRIS_TXT }), { a: 0 }), 5.65 * 2 + GAP, 1.0, { fill: GRIS, v: 'ctr', marge: 0.45, margeH: 0.1, petit: true }),
      encart(P(petit('Visite' + (o.intervenant ? ' · ' + o.intervenant : '') + '  ', 'D6E0F2') + R(o.date ? o.date.slice(8, 10) + '/' + o.date.slice(5, 7) + '/' + o.date.slice(0, 4) : '', { b: true, z: 20, c: 'FFFFFF' }), { a: 0, jc: 'center' }), 5.65, 1.0, { fill: BLEU, v: 'ctr', marge: 0.25, margeH: 0.1, petit: true })
    ]);
    // 2. Contacts et partenaires
    const carte = (role, nom, fonction, tel, mail) => P(petit(role), { a: 30 }) + P(R(nom || '—', { b: true, z: 21 }), { a: 10 }) + (fonction ? P(R(fonction, { z: 17, c: GRIS_TXT }), { a: 10 }) : '') +
      (tel ? P(R('Tél.  ', { z: 15, c: GRIS_TXT }) + R(tel, { z: 17 }), { a: 0 }) : '') + (mail ? P(R('Mail  ', { z: 15, c: GRIS_TXT }) + R(mail, { z: 17 }), { a: 0 }) : '');
    const part = [['Chargé(e) de territoire', o.ars], ['Prestataire', o.prestataire], ['Demande', o.service]].filter(x => x[1]);
    corps += rangee([
      encart(carte('Interlocuteur', o.inter, o.interRole, o.interTel, o.interMail), 5.65, 2.55, { fill: 'FFFFFF', bord: 'D9DFE8' }),
      encart(carte('Chargé(e) de territoire', o.ars, o.arsRole, o.arsTel, o.arsMail), 5.65, 2.55, { fill: 'FFFFFF', bord: 'D9DFE8' }),
      encart(carte('Prestataire', o.prestataire, [o.prestaNom, o.prestaRole].filter(Boolean).join(', '), o.prestaTel, o.prestaMail), 5.65, 2.55, { fill: 'FFFFFF', bord: 'D9DFE8' })
    ]);
    const ctx = [['Demande', o.service], ['Contexte', o.contexte], ['Adhésion', o.adhesion], ['Observations', o.obs], ['Demandes particulières', o.autres], ['Disponibilités pour le suivi', o.dispo]].filter(x => x[1]);
    if (ctx.length) corps += rangee([encart(ctx.map(x => P(petit(x[0] + '  ') + R(x[1], { z: 18 }), { a: 30 })).join(''), 17.4, 0.45 + ctx.reduce((a, x) => a + lignesDe(x[1], 80), 0) * 0.5, { fill: GRIS, auto: true })]);
    // 4. Descriptif
    if (o.descriptif) corps += titre('Descriptif du projet') + String(o.descriptif).split(/\r?\n/).filter(x => x.trim()).map(l => P(R(l, { z: 20 }), { a: 70, l: 276 })).join('');

    // 6. Points de vigilance (encart gris) ; « sans fil à éviter » montre le visuel
    const vig = VIGILANCES.filter(v => (o.vigil || []).includes(v.k) && v.k !== 'sacem').map(v => v.t).concat(String(o.vigilance || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean));
    const sacem = (o.vigil || []).includes('sacem');
    if (vig.length || sacem) {
      const avecSansFil = (o.vigil || []).includes('sansfil') && visuels['sans-fil'];
      // marqueur « ! » en pastille de la couleur principale, encart gris neutre (plus d'orange)
      const pastille = () => R('!', { b: true, z: 22, c: BLEU });
      let c = vig.map(t => P(pastille() + R('   ' + t, { z: 19 }), { a: 70 })).join('');
      // en bas de l'encart, centrés : la signalétique « sans fil à éviter » puis l'info complémentaire
      if (avecSansFil) { const [w, h] = dims(visuels['sans-fil'], 6, 1.6); c += P(image(vis('sans-fil'), w, h), { b: 120, a: 40, jc: 'center' }) }
      if (sacem) c += P(R('Info complémentaire : ', { b: true, z: 18, c: BLEU }) + R('cotisation SACEM à envisager pour la mise en œuvre.', { z: 18 }), { b: avecSansFil ? 0 : 100, a: 0, jc: 'center' });
      corps += titre('Points de vigilance') + rangee([encart(c, 17.4, 0.5 + vig.reduce((a, t) => a + lignesDe(t, 95), 0) * 0.52 + (sacem ? 0.55 : 0) + (avecSansFil ? 2.0 : 0), { fill: GRIS, bord: 'D9DFE8', auto: true })]);
    }

    // 7. Recommandations techniques : configuration, cartes matériel avec visuels, impératifs, travaux préalables
    const M = (o.locaux || []).some(l => l.equip) ? totaux(o) : (o.materiel || []).map(m => Object.assign({}, CATALOGUE.find(c => c.k === m.k) || {}, m)).filter(m => m.t);
    const nbEcrans = M.filter(m => m.k === 'ecran').reduce((a, m) => a + (+m.n || 0), 0) || o.nb || '';
    corps += titre('Recommandations techniques pour devis', R('Configuration  ', { z: 16, c: GRIS_TXT }) + R(nbEcrans ? nbEcrans + ' écran' + (nbEcrans > 1 ? 's' : '') : '…', { b: true, z: 20, c: BLEU }) + (o.config && o.config !== String(nbEcrans) ? R('  (' + o.config + ')', { z: 15, c: GRIS_TXT }) : ''));
    if (M.length) {
      const imgDe = m => m.k === 'vesa' ? 'vesa-' + (m.variante === 'fixe' ? 'fixe' : 'articule') : m.img;
      const carteM = (m, hRow) => {
        const im = imgDe(m) && visuels[imgDe(m)];
        const [w, h] = im ? dims(im, 2.9, 1.3) : [0, 0];
        const titreM = m.t + (m.taille ? ' ' + m.taille + '"' : '') + (m.variante ? ' ' + m.variante : ''), refM = m.ref || (m.refs && m.refs[m.taille || m.variante]) || 'Référence à préciser';
        const qte = m.n ? (m.u === 'h' ? '≈ ' + m.n + ' h' : '× ' + m.n) : '';
        return encart((im ? zoneImage(image(vis(imgDe(m)), w, h), 1.4) : '') +
          P(R(titreM, { b: true, z: 15 }), { a: 0, jc: 'center' }) + P(R(qte, { b: true, z: 18, c: BLEU }), { a: 0, jc: 'center' }) + P(R(refM, { z: 13, b: true, c: ENCRE }), { a: 0, jc: 'center' }) +
          (m.d ? P(R(m.d, { z: 12, c: GRIS_TXT }), { a: 0, jc: 'center' }) : ''), 4.1, hRow, { fill: GRIS, v: im ? 't' : 'ctr', marge: 0.3, margeH: 0.25, petit: true });
      };
      // même hauteur pour toutes les cartes d'une rangée (5,3 cm s'il y a un visuel)
      const cartes = [];
      for (let i = 0; i < M.length; i += 4) { const rg = M.slice(i, i + 4), hRow = rg.some(m => imgDe(m) && visuels[imgDe(m)]) ? 4.0 : 2.2; cartes.push(rangee(rg.map(m => carteM(m, hRow)), { a: 100 })) }
      corps += cartes.join('');
    }
    const PM = (o.petit || []).map(x => Object.assign({}, PETIT.find(p => p.k === x.k), x)).filter(x => x.t);
    if (PM.length) {
      const moitie = Math.ceil(PM.length / 2), col = L2 => L2.map(x => P(R('×' + (x.n || 1), { b: true, z: 17, c: BLEU }) + R('   ' + x.t, { z: 18 }), { a: 40 })).join('');
      corps += PM.length === 1 ? rangee([encart(P(petit('Petit matériel'), { a: 60 }) + col(PM), 17.4, 1.3, { fill: GRIS })], { a: 120 })
        : rangee([encart(P(petit('Petit matériel'), { a: 60 }) + col(PM.slice(0, moitie)), 8.6, 0.8 + moitie * 0.48, { fill: GRIS }), encart(P(petit(' '), { a: 60 }) + col(PM.slice(moitie)), 8.6, 0.8 + moitie * 0.48, { fill: GRIS })], { a: 120 });
    }
    corps += P(R('Impératif : ', { b: true, z: 19, c: BLEU }) + R('planification allumage et extinction, et BOOT sur supports amovibles.', { z: 19 }), { a: 60 });
    const trav = TRAVAUX.filter(t => (o.travaux || []).includes(t.k)).map(t => t.t);
    if (trav.length) corps += P(R('Travaux préalables', { b: true, z: 19 }), { b: 80, a: 40, keep: true }) + puces(trav);
    if (o.recoCompl) corps += String(o.recoCompl).split(/\r?\n/).filter(x => x.trim()).map(l => P(R(l, { z: 19 }), { a: 40 })).join('');

    // 8. Déroulé et suivi
    const D = String(o.deroule || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (D.length) corps += titre('Proposition de déroulé') + D.map((l, k) => P(encart(P(R(String(k + 1), { b: true, z: 16, c: 'FFFFFF' }), { a: 0, jc: 'center' }), 0.5, 0.5, { fill: BLEU, rayon: 50000, v: 'ctr', marge: 0, margeH: 0 }) + R('   ' + l, { z: 19 }), { a: 70 })).join('');
    const S = String(o.suivi || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (S.length || true) corps += titre('Suivi') + puces(S);
    // Frise des étapes, dans la partie Suivi (après le déroulé et l'énumération du suivi)
    const ETAPES = ['Projet', 'Accompagnement', 'Avis technique', 'Financement', 'Mise en œuvre', 'Terminé'];
    const iE = Math.max(-1, (parseInt(o.etape, 10) || 0) - 1);
    if (iE >= 0) corps += rangee(ETAPES.map((e, k) => encart(P(R(e, { z: 15, b: k === iE, c: k === iE ? 'FFFFFF' : k < iE ? BLEU : '9AA5B1' }), { a: 0, jc: 'center' }), 2.78, 0.62,
      { fill: k === iE ? BLEU : k < iE ? BLEU_CLAIR : GRIS, rayon: 50000, v: 'ctr', marge: 0.05, margeH: 0.03, petit: true })), { b: 80, a: 120 });


    // 9. En fin de document, quel que soit le nombre de salles — Observations sur site : un bloc par salle — nom, statut et installation prévue sur une ligne, photos en grand, observations
    const L = (o.locaux || []).filter(l => l.local || l.prevu || l.obs || (l.photos || []).length);
    if (L.length) {
      const statut = s => { const c = { 'À installer': [BLEU_CLAIR, BLEU], 'À confirmer': ['F1F1EC', '6B6A55'], 'Existant': [GRIS, GRIS_TXT], 'Travaux requis': ['F6E9E7', '8C3B32'] }[s] || [GRIS, GRIS_TXT];
        return encart(P(R(s || '—', { z: 15, b: true, c: c[1] }), { a: 0, jc: 'center' }), 2.4, 0.55, { fill: c[0], rayon: 50000, v: 'ctr', marge: 0.05, margeH: 0.02 }) };
      // le titre reste attaché à la première salle (pas de saut de page forcé)
      corps += titre('Observations sur site');
      L.forEach((l, i) => {
        const ph = (l.photos || []).filter(n => photos[n]);
        // en-tête de la salle : nom et statut (à droite) sur une ligne, installation prévue en dessous ; reste attaché aux photos
        corps += P(R(l.local || 'Salle', { b: true, z: 22 }) + '<w:r><w:tab/></w:r>' + statut(l.statut), { b: i ? 200 : 60, a: 20, keep: true })
          .replace('<w:pPr>', '<w:pPr><w:keepLines/><w:tabs><w:tab w:val="right" w:pos="9880"/></w:tabs>' + (i ? '<w:pBdr><w:top w:val="single" w:sz="4" w:space="10" w:color="D9DFE8"/></w:pBdr>' : ''));
        corps += P(petit('Installation prévue  ') + R(l.equip ? equipTexte(l.equip) : (l.prevu || '—'), { z: 18 }), { a: 40, keep: true });
        // photos : 1 → grande (11 cm), 2 → deux de 8,5 cm, 3 et plus → rangées de trois de 5,6 cm ; rognées au même format 4:3
        if (ph.length) {
          const parLigne = 3, largeur = 5.55; // taille fixe : trois photos par rangée, 5,55 cm, quel que soit leur nombre
          for (let k = 0; k < ph.length; k += parLigne) {
            corps += P(ph.slice(k, k + parLigne).map(n => image(ajout(Object.assign({ type: 'jpg' }, photos[n]), 'photo' + nR), largeur, largeur * 0.75)).join(espace(0.3)), { b: 80, a: 60, jc: parLigne === 1 ? 'left' : 'left', keep: true });
          }
        }
        if (l.obs) corps += P(petit('Observations  ') + R(l.obs, { z: 19 }), { b: 60, a: 120 });
        else corps += P('', { a: 80 });
      });
    }

    return assembler(alignerHorsPhotos(corps), rel, medias, logo, 'COMPTE RENDU DE VISITE');
  }

  /* ---------- assemblage commun (compte rendu, certificat) ---------- */
  function assembler(corps, rel, medias, logo, titreTete, page2, noteBas) {
    if (typeof page2 === 'string') { noteBas = page2; page2 = null }
    // Titre du document (en haut à droite) sur une pastille arrondie ardoise : distingue le compte rendu du certificat d'un coup d'œil
    const largPastille = t => 0.9 + String(t).length * 0.2;
    const pastilleTete = t => { const w = largPastille(t); return fondArrondi(17.47 - w, w, 0.5, { fill: BLEU, rayon: 50000 }).replace('<wp:posOffset>' + cm(0.04) + '</wp:posOffset></wp:positionV>', '<wp:posOffset>' + cm(0.47) + '</wp:posOffset></wp:positionV>').replace('<a:effectLst>', '<a:effectLst>') };
    const dims = (im, wMax, hMax) => { const k = Math.min(wMax / im.w, hMax / im.h); return [im.w * k, im.h * k] };
    const W = 'http://schemas.openxmlformats.org/', O = 'xmlns="' + W + 'package/2006/', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const ns = 'xmlns:w="' + W + 'wordprocessingml/2006/main" xmlns:r="' + W + 'officeDocument/2006/relationships" xmlns:wp="' + W + 'drawingml/2006/wordprocessingDrawing" xmlns:a="' + W + 'drawingml/2006/main" xmlns:pic="' + W + 'drawingml/2006/picture" xmlns:mc="' + W + 'markup-compatibility/2006" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"';
    const ext = logo ? (logo.type === 'jpg' ? 'jpg' : 'png') : '';
    // en-tête : logo(s) à gauche (VidéoPrev Santé, puis ARS pour la charte), libellé au centre, titre du document en pastille à droite
    const fEntete = (titreT, ars) => H + '<w:hdr ' + ns + '>' + P(ars
        // charte : logo ARS à gauche, VidéoPrev Santé au centre
        ? (() => { const [w, h] = dims(ars, 1.65, 0.95); return image('rArs', w, h) })() + '<w:r><w:tab/></w:r>' + (logo ? (() => { const [w, h] = dims(logo, 1.5, 1.1); return image('rLogo', w, h) })() : '') + '<w:r><w:tab/></w:r>'
        : (logo ? (() => { const [w, h] = dims(logo, 1.15, 0.8); return image('rLogo', w, h) })() : '') + '<w:r><w:tab/></w:r>' + R('PROJET AFFICHAGE DYNAMIQUE', { z: 15, c: GRIS_TXT, esp: 30 }) + '<w:r><w:tab/></w:r>' + pastilleTete(titreT) + R(titreT, { b: true, z: 15, c: 'FFFFFF', esp: 16 }), { a: 0 }).replace('<w:pPr>', '<w:pPr><w:tabs><w:tab w:val="center" w:pos="' + (ars ? 4950 : 4300) + '"/><w:tab w:val="center" w:pos="' + Math.round((17.47 - largPastille(titreT) / 2) * 567) + '"/></w:tabs><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="6" w:color="D9DFE8"/></w:pBdr>') + '</w:hdr>';
    const entete = fEntete(titreTete), ars = page2 && page2.logo2, extA = ars ? (ars.type === 'jpg' ? 'jpg' : 'png') : '';
    const fPied = note => H + '<w:ftr ' + ns + '>' + (note ? P(R(note, { z: 13, c: '8A94A3' }), { a: 80, l: 228 }).replace('<w:pPr>', '<w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="E3E8EF"/></w:pBdr>') : '') + P(R('VidéoPrev Santé · FEMAS Hauts-de-France', { z: 14, c: '9AA5B1' }) + '<w:r><w:tab/></w:r>' + R('page ', { z: 14, c: '9AA5B1' }) +
      '<w:r><w:rPr><w:sz w:val="14"/><w:color w:val="9AA5B1"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="14"/><w:color w:val="9AA5B1"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="14"/><w:color w:val="9AA5B1"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>', { a: 0 })
      .replace('<w:pPr>', '<w:pPr><w:tabs><w:tab w:val="right" w:pos="9900"/></w:tabs>') + '</w:ftr>';
    const pied = fPied(noteBas);
    return zip([
      ['[Content_Types].xml', H + '<Types ' + O + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' + (page2 ? '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') + '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>'],
      ['_rels/.rels', H + '<Relationships ' + O + 'relationships"><Relationship Id="rId1" Type="' + W + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', H + '<Relationships ' + O + 'relationships">' + rel.join('') + '<Relationship Id="rHdr" Type="' + W + 'officeDocument/2006/relationships/header" Target="header1.xml"/>' + (page2 ? '<Relationship Id="rHdr2" Type="' + W + 'officeDocument/2006/relationships/header" Target="header2.xml"/><Relationship Id="rFtr2" Type="' + W + 'officeDocument/2006/relationships/footer" Target="footer2.xml"/>' : '') + '<Relationship Id="rFtr" Type="' + W + 'officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>'],
      ['word/_rels/header1.xml.rels', H + '<Relationships ' + O + 'relationships">' + (logo ? '<Relationship Id="rLogo" Type="' + W + 'officeDocument/2006/relationships/image" Target="media/logo.' + ext + '"/>' : '') + '</Relationships>'],
      ['word/header1.xml', entete], ['word/footer1.xml', pied],
      ...(page2 ? [['word/_rels/header2.xml.rels', H + '<Relationships ' + O + 'relationships">' + (logo ? '<Relationship Id="rLogo" Type="' + W + 'officeDocument/2006/relationships/image" Target="media/logo.' + ext + '"/>' : '') + (ars ? '<Relationship Id="rArs" Type="' + W + 'officeDocument/2006/relationships/image" Target="media/logo-ars.' + extA + '"/>' : '') + '</Relationships>'],
        ['word/header2.xml', fEntete(page2.titre, ars)], ['word/footer2.xml', fPied('')]] : []),
      ...(ars ? [['word/media/logo-ars.' + extA, ars.data]] : []),
      ['word/document.xml', H + '<w:document ' + ns + '><w:body>' + corps + (page2 ? '<w:p><w:pPr><w:sectPr><w:headerReference w:type="default" r:id="rHdr"/><w:footerReference w:type="default" r:id="rFtr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1500" w:right="1000" w:bottom="1000" w:left="1000" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr></w:pPr></w:p>' + page2.corps + '<w:sectPr><w:headerReference w:type="default" r:id="rHdr2"/><w:footerReference w:type="default" r:id="rFtr2"/>' : '<w:sectPr><w:headerReference w:type="default" r:id="rHdr"/><w:footerReference w:type="default" r:id="rFtr"/>') + '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1500" w:right="1000" w:bottom="1000" w:left="1000" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>'],
      ...(logo ? [['word/media/logo.' + ext, logo.data]] : []),
      ...medias
    ]);
  }


  /* ---------- Certificat de conformité, même charte que le compte rendu ----------
     o : date, contact, tel, commune, structure, finess, type, localisation, affichage, fir, prestataire, devis, equipements,
         ht, ttc, delai, appareils, referent, materiel [{k, taille|variante, n, ref}] = matériel du DEVIS validé (pas la recommandation) */
  function fabriquerCert(o, visuels = {}, logo, signature, logoArs) {
    const titre = t => rangee([encart(P(R(t, { b: true, z: 19, c: BLEU, caps: true, esp: 12 }), { a: 0 }), 17.4, 0.7, { fill: BLEU_CLAIR, v: 'ctr', marge: 0.45, margeH: 0.08, petit: true })], { b: 170, a: 90, keep: true });
    ID = 1;
    const medias = [], rel = []; let nR = 1;
    const ajout = (im, nom) => { const rid = 'rM' + (nR++); const ext = im.type === 'jpg' ? 'jpg' : 'png'; medias.push(['word/media/' + nom + '.' + ext, im.data]); rel.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + nom + '.' + ext + '"/>'); return rid };
    const ridVis = {}; const vis = k => visuels[k] ? (ridVis[k] = ridVis[k] || ajout(visuels[k], 'visuel_' + k.replace(/[^a-z]/g, ''))) : '';
    const dims = (im, wMax, hMax) => { const k = Math.min(wMax / im.w, hMax / im.h); return [im.w * k, im.h * k] };
    const eur = n => n === '' || n == null || isNaN(+String(n).replace(',', '.')) ? '' : (+String(n).replace(',', '.')).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    const dateFr = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
    let corps = '';
    corps += rangee([
      encart(P(R(o.structure || 'Structure', { b: true, z: 23 }) + R('     ' + [o.type, o.finess && 'FINESS ' + o.finess, o.commune].filter(Boolean).join('   ·   '), { z: 15, c: GRIS_TXT }), { a: 0 }), 5.65 * 2 + GAP, 1.0, { fill: GRIS, v: 'ctr', marge: 0.45, margeH: 0.1, petit: true }),
      encart(P(petit('Devis validé  ', 'D6E0F2') + R(dateFr(o.date), { b: true, z: 20, c: 'FFFFFF' }), { a: 0, jc: 'center' }), 5.65, 1.0, { fill: BLEU, v: 'ctr', marge: 0.25, margeH: 0.1, petit: true })
    ]);
    const carteTxt = (role, l1, l2) => P(petit(role), { a: 30 }) + P(R(l1 || '—', { b: true, z: 21 }), { a: 10 }) + (l2 ? P(R(l2, { z: 17, c: GRIS_TXT }), { a: 0 }) : '');
    corps += rangee([
      encart(carteTxt('Contact de la structure', o.contact, o.tel && 'Tél.  ' + o.tel), 5.65, 1.5, { fill: 'FFFFFF', bord: 'D9DFE8', margeH: 0.2, petit: true }),
      encart(carteTxt('Prestataire', o.prestataire, o.devis && 'Devis ' + o.devis), 5.65, 1.5, { fill: 'FFFFFF', bord: 'D9DFE8', margeH: 0.2, petit: true }),
      encart(P(petit('Montant du devis'), { a: 30 }) + P(R(o.ttc ? eur(o.ttc) : '—', { b: true, z: 28, c: BLEU }), { a: 0 }) + P(R(o.ttc ? 'TTC' + (o.ht ? '   ·   ' + eur(o.ht) + ' HT' : '') : '', { z: 16, c: GRIS_TXT }), { a: 0 }), 5.65, 1.5, { fill: GRIS, margeH: 0.2, petit: true })
    ]);
    // « Le projet » à gauche, carte « Écrans » dans une colonne dédiée à droite, alignée sous la carte « Montant du devis »
    {
      const sites = String(o.localisation || '').split(/\s+–\s+(?=Site \d)|\r?\n/).map(x => x.trim()).filter(Boolean);
      let g = P(petit('Objectif  ') + R('Amélioration de l’information des usagers, campagnes de santé publique et promotion de la santé.', { z: 18 }), { a: 50 });
      if (o.affichage) g += P(petit('Type d’affichage  ') + R(o.affichage, { z: 18 }), { a: 50 });
      if (sites.length) g += P(petit('Localisation prévue'), { b: 30, a: 20 }) + puces(sites);
      if (o.fir) g += P(R('Financement FIR  ', { b: true, z: 18, c: BLEU }) + R(o.fir, { z: 18 }), { b: 40, a: 0 });
      const hG = Math.max(2.3, 0.35 + 1.05) + (o.affichage ? 0.45 : 0) + (sites.length ? 0.5 + sites.length * 0.45 : 0) + (o.fir ? 0.5 + lignesDe(o.fir, 70) * 0.42 : 0);
      const ecr = (o.materiel || []).filter(m => m.k === 'ecran'), nbE = ecr.reduce((a, m) => a + (+m.n || 0), 0) || (+o.appareils || 0);
      const det = ecr.map(m => (m.n || 1) + ' × ' + (m.taille || '') + '"').join('  ·  ');
      // même carte que les tuiles des détails techniques : illustration de l'écran, puis en gras le nombre d'écrans à financer
      const imE = visuels.ecran, [wE, hE] = imE ? dims(imE, 2.9, 1.3) : [0, 0];
      const carteE = (imE ? zoneImage(image(vis('ecran'), wE, hE), 1.35) : '') + P(R(nbE ? String(nbE) : '—', { b: true, z: 36, c: BLEU }), { a: 0, jc: 'center' }) +
        P(R('écran' + (nbE > 1 ? 's' : '') + ' à financer', { b: true, z: 16 }), { a: 10, jc: 'center' }) + (det ? P(R(det, { z: 13, c: GRIS_TXT }), { a: 0, jc: 'center' }) : '');
      const k = Math.min(1, LARGEUR / (5.65 * 3 + 2 * GAP)), wG = (5.65 * 2 + GAP) * k, wD = 5.65 * k, gap = GAP * k, hT = 0.82, hTot = hT + 0.15 + hG;
      const nil = ['top', 'left', 'bottom', 'right'].map(t => '<w:' + t + ' w:val="nil"/>').join('');
      const tc = (w, x, o2 = {}) => '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/>' + (o2.vm ? '<w:vMerge' + (o2.vm === 'go' ? ' w:val="restart"' : '') + '/>' : '') + '<w:tcBorders>' + nil + '</w:tcBorders>' +
        '<w:tcMar><w:top w:w="' + tw(o2.mh ?? 0.06) + '" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="' + tw(o2.mh ?? 0.06) + '" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar><w:vAlign w:val="' + (o2.v || 'top') + '"/></w:tcPr>' + marger(x, o2.m ?? 0.45) + '</w:tc>';
      const vide = tc(gap, P('', { a: 0, l: 20 }), { m: 0, mh: 0 });
      corps += sep(140, true) + '<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>' +
        fondArrondi(0, wG, hT, { fill: BLEU_CLAIR, rayon: 50000 }) + fondArrondi(wG + gap, wD, hTot, { fill: 'FFFFFF' }) + '</w:p>' +
        '<w:tbl><w:tblPr><w:tblW w:w="' + tw(wG + gap + wD) + '" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders>' + nil + '<w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr>' +
        '<w:tblGrid><w:gridCol w:w="' + tw(wG) + '"/><w:gridCol w:w="' + tw(gap) + '"/><w:gridCol w:w="' + tw(wD) + '"/></w:tblGrid>' +
        '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + tw(hT) + '" w:hRule="exact"/></w:trPr>' + tc(wG, P(R('Le projet', { b: true, z: 19, c: BLEU, caps: true, esp: 12 }), { a: 0, keep: true }), { v: 'center' }) + vide + tc(wD, carteE, { vm: 'go', mh: 0.2, m: 0.2, v: 'center' }) + '</w:tr>' +
        '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + tw(hG + 0.15) + '" w:hRule="atLeast"/></w:trPr>' + tc(wG, P('', { a: 0, l: 60 }) + g, { m: 0 }) + vide + tc(wD, P('', { a: 0 }), { vm: 'suite' }) + '</w:tr></w:tbl>' + sep(60);
    }
    corps += titre('Détails techniques du devis');
    // matériel du devis validé (o.materiel), indépendant de la recommandation du compte rendu
    const M = (o.materiel || []).map(m => { const c = CATALOGUE.find(x => x.k === m.k) || {}; return Object.assign({}, c, m, { ref: m.ref != null && m.ref !== '' ? m.ref : (c.ref || (c.refs && c.refs[m.taille || m.variante]) || '') }) }).filter(m => m.t);
    if (M.length) {
      const imgDe = m => m.k === 'vesa' ? 'vesa-' + (m.variante === 'fixe' ? 'fixe' : 'articule') : m.img;
      const carteM = (m, h) => { const im = imgDe(m) && visuels[imgDe(m)], [w, hh] = im ? dims(im, 3.0, 1.25) : [0, 0];
        return encart((im ? zoneImage(image(vis(imgDe(m)), w, hh), 1.35) : '') + P(R((m.u === 'h' ? '≈ ' + m.n + ' h  ' : '× ' + m.n + '  ') + m.t + (m.taille ? ' ' + m.taille + '"' : '') + (m.variante ? ' ' + m.variante : ''), { b: true, z: 16 }), { a: 10, jc: 'center' }) +
          P(R(m.ref || 'Référence à préciser', { z: 14, c: GRIS_TXT }), { a: 0, jc: 'center' }), 4.2, h, { fill: GRIS, v: 't', marge: 0.2, margeH: 0.15, petit: true }) };
      for (let i = 0; i < M.length; i += 4) corps += rangee(M.slice(i, i + 4).map(m => carteM(m, 2.6)), { a: 60 });
    }
    if (o.equipements) corps += P(petit('Équipements et services fournis'), { b: 40, a: 30 }) + puces(String(o.equipements).split(/\r?\n/).map(x => x.trim()).filter(Boolean));
    corps += P(petit('Conformité  ') + R('le prestataire certifie que l’ensemble des équipements respecte les recommandations VidéoPrev Santé.', { z: 19 }), { b: 60, a: 60 });
    if (o.delai) corps += P(petit('Délai estimé  ') + R(o.delai, { z: 19 }), { a: 60 });
    corps += titre('Validation de la conformité technique');
    corps += P(petit('Éléments vérifiés avant signature du devis  ') + R('respect du cahier des charges initial, compatibilité technique avec les infrastructures existantes.', { z: 19 }), { a: 60 });
    if (o.appareils) corps += P(petit('Nombre d’appareils  ') + R(o.appareils, { b: true, z: 20, c: BLEU }), { a: 100 });
    // Encart de signature (les deux identiques) : rôle en haut ; en bas, sur une ligne, Nom · Signature · Date (valeurs au-dessus du filet)
    const blocSig = (role, nom, img, date) => {
      const col = [2.75, 2.95, 1.9], bas = '<w:tcBorders><w:bottom w:val="single" w:sz="4" w:space="0" w:color="C9D1DA"/></w:tcBorders>';
      const cel = (w, x, haut) => '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/>' + (haut ? bas : '') + '<w:vAlign w:val="bottom"/></w:tcPr>' + x + '</w:tc>';
      const val = [P(R(nom || ' ', { b: true, z: 17 }), { a: 30 }), img ? P(img, { a: 20 }) : P(' ', { a: 0 }), P(R(date || ' ', { b: true, z: 17 }), { a: 30 })];
      const lab = ['Nom', 'Signature', 'Date'].map(t => P(petit(t), { b: 40, a: 0 }));
      return P(petit(role), { a: 40 }) + '<w:tbl><w:tblPr><w:tblW w:w="' + tw(7.6) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>' + col.map(c => '<w:gridCol w:w="' + tw(c) + '"/>').join('') + '</w:tblGrid>' +
        '<w:tr><w:trPr><w:trHeight w:val="' + tw(1.15) + '" w:hRule="atLeast"/></w:trPr>' + col.map((c, k) => cel(c, val[k], true)).join('') + '</w:tr>' +
        '<w:tr>' + col.map((c, k) => cel(c, lab[k], false)).join('') + '</w:tr></w:tbl>' + P('', { a: 0 });
    };
    const imgSig = signature ? (() => { const [w, h] = dims(signature, 2.8, 0.95); return image(ajout(signature, 'signature'), w, h) })() : '';
    corps += rangee([
      encart(blocSig('Référent technique FEMAS', o.referent, imgSig, dateFr(o.date)), 8.6, 2.35, { fill: 'FFFFFF', bord: 'D9DFE8' }),
      encart(blocSig('Engagement de la structure (représentant légal)', '', '', ''), 8.6, 2.35, { fill: 'FFFFFF', bord: 'D9DFE8' })
    ], { a: 60 });
    corps += P(R('Le représentant légal certifie que les informations fournies sont exactes et conformes aux exigences de l’ARS pour le forfait « Aide au fonctionnement : information des usagers ».', { z: 15, c: GRIS_TXT }), { a: 120 });
    const etapes = [['Validation du devis technique', dateFr(o.date), 'S. PREVOST'], ['Transmission à l’ARS', '', ''], ['Signature de la charte d’engagement', '', ''], ['Signature du CPOM', '', ''], ['Installation réalisée', '', '']];
    // Un seul tableau, gardé d'un bloc avec son titre : il passe entier à la page suivante plutôt que de se couper
    const ligneSuivi = (e, k) => '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + tw(0.42) + '" w:hRule="atLeast"/></w:trPr>' + [[e[0], 8.9, { b: k === 0, z: 18 }], [e[1] || '…', 3.9, { z: 18, c: e[1] ? ENCRE : '9AA5B1' }], [e[2], 3.9, { z: 16, c: GRIS_TXT }]].map(([t, w, f]) =>
      '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="' + (k === 0 ? BLEU_CLAIR : GRIS) + '"/><w:tcMar><w:top w:w="' + tw(0.04) + '" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="' + tw(0.04) + '" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr>' +
      marger(P(R(t, f), { a: 0, keep: k < etapes.length - 1 }), 0.3) + '</w:tc>').join('') + '</w:tr>';
    const blanc = c => ['top', 'left', 'bottom', 'right', 'insideV'].map(t => '<w:' + t + ' w:val="nil"/>').join('') + '<w:insideH w:val="single" w:sz="12" w:space="0" w:color="FFFFFF"/>';
    const tabSuivi = '<w:tbl><w:tblPr><w:tblW w:w="' + tw(16.7) + '" w:type="dxa"/><w:tblBorders>' + blanc() + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid><w:gridCol w:w="' + tw(8.9) + '"/><w:gridCol w:w="' + tw(3.9) + '"/><w:gridCol w:w="' + tw(3.9) + '"/></w:tblGrid>' +
      '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + tw(0.62) + '" w:hRule="atLeast"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="' + tw(17.4) + '" w:type="dxa"/><w:gridSpan w:val="3"/><w:shd w:val="clear" w:color="auto" w:fill="' + BLEU_CLAIR + '"/><w:vAlign w:val="center"/></w:tcPr>' + marger(P(R('Suivi et historique', { b: true, z: 19, c: BLEU, caps: true, esp: 12 }), { a: 0, keep: true }), 0.3) + '</w:tc></w:tr>' +
      '<w:tr><w:trPr><w:trHeight w:val="' + tw(0.15) + '" w:hRule="exact"/></w:trPr>' + [9.4, 4, 4].map(w => '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/></w:tcPr>' + P('', { a: 0, keep: true }) + '</w:tc>').join('') + '</w:tr>' +
      etapes.map(ligneSuivi).join('') + '</w:tbl>';
    // dans une carte blanche arrondie et ombrée, comme les autres encarts
    corps += rangee([encart(tabSuivi + P('', { a: 0, l: 20 }), 17.3, 4.45, { fill: 'FFFFFF', marge: 0.3, margeH: 0.22 })], { b: 140, a: 60, keep: true });
    // ---------- Page 2 : charte d'utilisation des écrans (même mise en forme ; logos VidéoPrev Santé et ARS dans l'en-tête) ----------
    let c2 = rangee([
      encart(P(R(o.structure || 'Structure', { b: true, z: 23 }) + R('     ' + [o.type, o.finess && 'FINESS ' + o.finess, o.commune].filter(Boolean).join('   ·   '), { z: 15, c: GRIS_TXT }), { a: 0 }), 5.65 * 2 + GAP, 1.0, { fill: GRIS, v: 'ctr', marge: 0.45, margeH: 0.1, petit: true }),
      encart(P(petit('Charte  ', 'D6E0F2') + R(dateFr(o.date), { b: true, z: 20, c: 'FFFFFF' }), { a: 0, jc: 'center' }), 5.65, 1.0, { fill: BLEU, v: 'ctr', marge: 0.25, margeH: 0.1, petit: true })
    ]);
    c2 += titre('Charte d’utilisation des écrans de salle d’attente');
    c2 += P(R('L’Agence Régionale de Santé des Hauts-de-France finance les écrans de salle d’attente des MSP des Hauts-de-France et met gratuitement à disposition sa plateforme VidéoPrev Santé (VPS) aux structures qui respectent la charte d’utilisation suivante.', { z: 19 }), { a: 120, l: 276 });
    const ligneId = (t, v) => P(petit(t + '  ') + R(v || '…', { b: true, z: 19 }), { a: 40 });
    c2 += rangee([encart(ligneId('Structure', o.structure) + ligneId('Adresse', o.adresse || o.commune) + ligneId('FINESS', o.finess), 17.3, 1.75, { fill: 'FFFFFF' })], { a: 140 });
    c2 += P(R('Le représentant de la structure' + (o.representant ? ', ' + o.representant + ',' : '') + ' ainsi que ses collaborateurs s’engagent à respecter la charte d’utilisation des écrans de salle d’attente financés par l’Agence Régionale de Santé Hauts-de-France, à savoir :', { z: 19 }), { a: 100, l: 276 });
    const ENG = ['Diffuser des messages de prévention et de promotion de la santé provenant de la plateforme VidéoPrev Santé (VPS) mise à disposition par l’ARS Hauts-de-France (https://videoprev.arshdf.fr).',
      'Autrement, ne diffuser que des informations relatives au fonctionnement de la structure ou à l’actualité sanitaire.',
      'Ne pas diffuser de messages à caractère publicitaire (industrie pharmaceutique, commerces locaux…), syndical ou politique.'];
    c2 += rangee([encart(ENG.map((t, k) => P(R(String(k + 1), { b: true, z: 18, c: BLEU }) + R('\t' + t, { z: 19 }), { a: 90, ind: 360, hang: 360 })).join(''), 17.3, 0.45 + ENG.reduce((a, t) => a + lignesDe(t, 100), 0) * 0.42 + ENG.length * 0.16, { fill: GRIS, margeH: 0.3 })], { a: 220 });
    c2 += rangee([encart(P(''), 8.6, 2.35), encart(blocSig('Pour la structure, le représentant légal', o.representant, '', ''), 8.6, 2.35, { fill: 'FFFFFF', bord: 'D9DFE8' })], { a: 60 });
    const page2 = { corps: alignerHorsPhotos(c2), titre: 'CHARTE D’ENGAGEMENT', logo2: logoArs };
    return assembler(alignerHorsPhotos(corps), rel, medias, logo, 'CERTIFICAT DE CONFORMITÉ', page2, 'Attestation garantissant la conformité technique des installations d’affichage dynamique soumises par voie de devis, dans le cadre de l’« Aide au fonctionnement : information des usagers ». Les installations doivent être compatibles avec la plateforme VidéoPrev Santé. Cette attestation est demandée par le chargé(e) de territoire pour constituer la demande. Document à conserver dans les archives de la structure pour toute vérification ultérieure par l’ARS ou un autre organisme de contrôle.');
  }

  window.CRWORD = { CATALOGUE, PETIT, VIGILANCES, TRAVAUX, EQUIP_DEFAUT, equipTexte, totaux, fabriquer, fabriquerCert, couleur(f, c) { BLEU = f; BLEU_CLAIR = c } };
})();
