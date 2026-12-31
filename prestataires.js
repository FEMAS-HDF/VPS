// Volet « Prestataires » : carte des installateurs, aires d'influence, historique des installations, recherche de proximité.
// Le lien prestataire ↔ structure vient du champ « Prestataire » des fiches (nom ou alias reconnu) : aucune double saisie.
(function () {
  const KM = 0.020538; // kilomètres par unité du fond de carte HDF
  const JAUNE = 'var(--s3)', VERT = 'var(--s6)', TURQ = 'var(--s1)';
  let X = null, P = [], S = [], ORPH = [], SEL = null, FOC = null, HOV = null, T = null, ED = false, MSG = '';
  let VB0 = null, VB = null, ANIM = 0, drag = null, ready = false;
  const F = { q: '', rc: new Set(), el: false, dj: false, lien: true, inst: true };
  const $ = s => document.querySelector(s);
  const sansAcc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").toLowerCase();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM;
  const eur = (n, d) => Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: d || 0 });
  const pl = (n, s) => n + ' ' + s + (n > 1 ? 's' : '');
  const kmT = k => k < 1 ? '< 1 km' : Math.round(k) + ' km';
  const esc = s => X.esc(s);

  /* ---------- rapprochement avec les fiches ---------- */
  function motifs(p) {
    return [p.n, ...String(p.al || '').split(/[;\n]/)].map(a => sansAcc(a).trim()).filter(a => a.length > 2)
      .map(a => new RegExp('(^|[^a-z0-9@])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s-]+/g, '[\\s-]+') + '($|[^a-z0-9])'));
  }
  function quand(r) {
    const j = r.j || {};
    for (const [k, l] of [['Installation', 'installée le'], ['PriseEnMain', 'prise en main le'], ['AttestationEnvoyee', 'attestation du'], ['DevisRecu', 'devis du']]) if (j[k]) return { d: j[k], l };
    const y = (r.y || []).slice().sort().pop();
    return y ? { d: y, l: '' } : { d: '', l: '' };
  }
  // L'avancement n'est volontairement pas montré ici : toute fiche non abandonnée qui cite le prestataire compte
  const garde = r => !/^(Sans suite|Hors Région)$/.test(r.s || '');
  function relier() {
    P.forEach(p => { p.L = []; p.re = motifs(p) }); S = []; ORPH = [];
    X.fiches().forEach(r => {
      if (!r.pr) return;
      if (!garde(r)) return;
      const t = sansAcc(r.pr), qui = P.filter(p => p.re.some(m => m.test(t)));
      const li = (r.lieux || []).filter(l => l.x != null && l.actif !== false);
      const s = { r, w: quand(r), qui, pts: li.length ? li.map(l => ({ x: l.x, y: l.yy, n: l.ne, t: l.n + ' · ' + l.c })) : r.x != null ? [{ x: r.x, y: r.yy, n: r.ne, t: r.t }] : [] };
      s.c = s.pts.length ? { x: s.pts.reduce((a, q) => a + q.x, 0) / s.pts.length, y: s.pts.reduce((a, q) => a + q.y, 0) / s.pts.length } : null;
      if (qui.length) { S.push(s); qui.forEach(p => p.L.push(s)) } else ORPH.push(s);
    });
    P.forEach(p => {
      const prix = p.L.filter(s => +s.r.dv && +s.r.ne);
      p.o = p.x != null ? { x: p.x, y: p.yy } : null;
      const ds = p.o ? p.L.filter(s => s.c).map(s => dist(p.o, s.c)).sort((a, b) => a - b) : [];
      p.k = { ec: p.L.reduce((a, s) => a + (+s.r.ne || 0), 0),
        eur: p.L.reduce((a, s) => a + (+s.r.dv || 0), 0), pe: prix.length ? prix.reduce((a, s) => a + +s.r.dv, 0) / prix.reduce((a, s) => a + +s.r.ne, 0) : 0, np: prix.length,
        med: ds.length ? ds[Math.floor((ds.length - 1) / 2)] : null, max: ds.length ? ds[ds.length - 1] : null };
    });
  }
  const colorer = () => P.slice().sort((a, b) => b.L.length - a.L.length || a.n.localeCompare(b.n)).forEach((p, k) => p.col = p.L.length > 1 && k < PAL.length ? PAL[k] : '#6B7480');
  const NP = 5; // nombre de prestataires reliés à la cible
  const proche = p => p.o ? dist(p.o, T) : Infinity; // distance du siège, à vol d'oiseau
  function visibles() {
    const q = sansAcc(F.q).split(/\s+/).filter(Boolean);
    const v = P.filter(p => (!F.rc.size || F.rc.has(p.rc)) && (!F.el || p.el === 'Oui') && (!F.dj || p.L.length) &&
      (!q.length || q.every(w => sansAcc([p.n, p.pn, p.nm, p.c, p.cp, p.a, p.al, p.mail, p.tel, p.rm, ...p.L.map(s => s.r.t)].join(' ')).includes(w))));
    if (T) { v.forEach(p => p.km = proche(p)); v.sort((a, b) => a.km === b.km ? 0 : a.km - b.km);
      // dans cette vue, chacun des plus proches a sa propre couleur, même ceux d'ordinaire gris
      const top = v.filter(p => p.o).slice(0, NP), libres = PAL2.slice();
      P.forEach(p => { p.tc = ''; p.kmv = false }); top.forEach(p => p.tc = PAL.includes(p.col) ? p.col : libres.shift()); return v }
    return v.sort((a, b) => b.L.length - a.L.length || a.n.localeCompare(b.n));
  }

  /* ---------- carte ---------- */
  const svg = () => $('#psvg');
  const scale = () => { const b = svg().getBoundingClientRect(); return Math.max(VB[2] / b.width, VB[3] / b.height) };
  // Cercles de distance autour d'un point : lecture directe des kilomètres, à la place d'une zone colorée
  function cercles(o, max, sc) {
    const pas = [5, 10, 20, 25, 50].find(k => max / k <= 2.6) || 50, N = Math.max(1, Math.min(3, Math.ceil(max / pas)));
    return Array.from({ length: N }, (_, k) => { const km = pas * (k + 1), r = km / KM;
      return '<circle cx="' + o.x + '" cy="' + o.y + '" r="' + r.toFixed(0) + '" fill="none" stroke="var(--mute)" stroke-width="' + (sc * 1.1).toFixed(2) + '" opacity=".32" pointer-events="none"/><g transform="translate(' + o.x + ' ' + (o.y - r).toFixed(1) + ') scale(' + sc.toFixed(3) + ')" pointer-events="none"><text y="4" text-anchor="middle" font-size="12.5" font-family="Source Sans 3,sans-serif" fill="var(--mute)" style="paint-order:stroke;stroke:var(--pan);stroke-width:5px">' + km + ' km</text></g>' }).join('');
  }
  const txt = (x, y, t, fs, w) => '<text x="' + x + '" y="' + y + '" font-size="' + fs + '" font-family="Source Sans 3,sans-serif" font-weight="' + (w || 400) + '" fill="var(--ink)" style="paint-order:stroke;stroke:var(--pan);stroke-width:3.5px">' + esc(t) + '</text>';
  const ligne = (a, b, c, s, w, op, dash) => '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + c + '" stroke-width="' + (s * w).toFixed(2) + '" opacity="' + op + '"' + (dash ? ' stroke-dasharray="' + (s * 4).toFixed(1) + ' ' + (s * 3).toFixed(1) + '"' : '') + ' pointer-events="none"/>';
  const court = t => t.split(/ [–-] /)[0].replace(/^Maison de santé/, 'MSP');
  function site(s, q, sc, big, nom, coul) {
    const Q = s.qui.slice().sort((a, b) => (b.i === SEL || b.i === HOV) - (a.i === SEL || a.i === HOV)), c1 = coul || (Q[0] ? teinte(Q[0]) : VERT), c2 = !coul && Q[1] && SEL == null && HOV == null ? teinte(Q[1]) : '#fff';
    const hi = FOC === s.r.i, r = big === 2 ? 5.8 : big ? 9.5 : 4.2;
    return '<g class="psite" data-i="' + s.r.i + '" data-t="' + esc(q.t) + '" transform="translate(' + q.x + ' ' + q.y + ') scale(' + (sc * (hi ? 1.35 : 1)).toFixed(3) + ')"><circle r="' + r + '" fill="' + c1 + '" stroke="' + (hi ? 'var(--ink)' : c2) + '" stroke-width="' + (big ? 1.7 : 1.2) + '"/>' +
      (big && big !== 2 && q.n ? '<text y="3.8" text-anchor="middle" font-size="11" font-weight="600" font-family="Source Sans 3,sans-serif" fill="' + '#fff' + '">' + q.n + '</text>' : '') + (nom ? txt(nom === true ? 13 : nom[0], nom === true ? 4 : nom[1], court(s.r.t), 12.5) : '') + '</g>';
  }
  /* ---------- repères des prestataires : un carré à la couleur du prestataire ; une seule étiquette (logo + nom) à la fois, au survol ou à la sélection ---------- */
  const PAL = ['#1F5FE0', '#C2570C', '#0C8F8B', '#7650C8', '#B23A2B', '#3E8A10', '#2790C9', '#8A6A1F'];
  const PAL2 = ['#7A7D12', '#1B3F73', '#7B4B2A', '#1BA37A', '#C79A00']; // couleurs prêtées en recherche de proximité
  const cv = document.createElement('canvas').getContext('2d');
  const larg = (t, f) => { cv.font = f; return cv.measureText(t).width };
  const NOMF = "500 14px 'Source Sans 3',sans-serif";
  const teinte = p => T && p.tc || p.col || JAUNE;
  const logo = p => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.lg || '') ? p.lg : '';
  const RAT = {}; // proportions des logos, mesurées une fois chargés
  function ratio(p) { const u = logo(p); if (!u) return 0; if (!(u in RAT)) { RAT[u] = 0; const im = new Image(); im.onload = () => { RAT[u] = Math.min(3.2, Math.max(.8, im.width / im.height)); dessiner() }; im.src = u } return RAT[u] }
  const HP = 34, nomT = p => T && p.o && !p.kmv ? p.n + ' · ' + kmT(p.km ?? proche(p)) : p.n; // en recherche : nom et distance
  // Une seule étiquette à la fois sur la carte : celle du prestataire survolé ou sélectionné (logo + nom)
  function gabarit(p, hi) {
    if (!hi) return { w: larg(nomT(p), NOMF) + 8, h: 18 };
    const li = ratio(p) * (HP - 10); return { w: 10 + (li ? li + 9 : 0) + larg(nomT(p), NOMF) + 12, h: HP, li, plaq: true };
  }
  function etiquette(p, g, x, y) {
    return '<g pointer-events="none"><rect x="' + x + '" y="' + y + '" width="' + g.w + '" height="' + HP + '" rx="' + HP / 2 + '" fill="' + (g.li ? '#fff' : 'var(--pan)') + '" stroke="' + teinte(p) + '" stroke-width="1.4" style="filter:drop-shadow(0 3px 7px rgba(0,0,0,.25))"/>' +
      (g.li ? '<image href="' + logo(p) + '" x="' + (x + 12) + '" y="' + (y + 5) + '" width="' + g.li + '" height="' + (HP - 10) + '"/>' : '') +
      '<text x="' + (x + 11 + (g.li ? g.li + 9 : 0)) + '" y="' + (y + 21.8) + '" font-size="14" font-weight="500" font-family="Source Sans 3,sans-serif" fill="' + (g.li ? '#16181C' : 'var(--ink)') + '">' + esc(nomT(p)) + '</text></g>';
  }
  // Initiales du prestataire, gravées dans son épingle : IMR → IMR, L'Informatique de l'Artois → IA, Voltadom → Vo
  function initiales(p) {
    const m = p.n.replace(/\(.*?\)/g, ' ').replace(/\b[ld]['’]/gi, ' ').split(/[^\p{L}\p{N}]+/u).filter(w => w && !/^(de|du|des|la|le|les|et|ets)$/i.test(w));
    if (!m.length) return ''; if (m[0].length <= 3 && m[0].length > 1 && m[0] === m[0].toUpperCase() && m.length === 1) return m[0];
    return m.length > 1 ? (m[0][0] + m[1][0]).toUpperCase() : m[0].slice(0, 2);
  }
  // Épingle = implantation du prestataire, la pointe sur l'adresse ; les ronds = les structures où il est allé
  const EPG = 'M0 0C-1.6-6.6-13-12.4-13-23.5a13 13 0 1 1 26 0C13-12.4 1.6-6.6 0 0z';
  const symbole = (p, g, hi) => { const n = p.L.length, k = (n ? .86 : .56) * (hi ? 1.25 : 1), c = n || T && p.tc ? teinte(p) : 'var(--mute)', t = initiales(p);
    return '<circle r="7" fill="transparent"/><g transform="scale(' + k.toFixed(2) + ')"><ellipse cx="1.5" cy=".6" rx="6.5" ry="2.2" fill="#000" opacity=".22"/><g style="filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.35))' + (hi ? ' drop-shadow(0 0 6px ' + c + ')' : '') + '"><path d="' + EPG + '" fill="' + c + '"/><path d="' + EPG + '" fill="url(#pglos)" stroke="rgba(255,255,255,.9)" stroke-width="1.2"/></g>' +
      '<circle cy="-23.5" r="9.3" fill="#fff"/><circle cy="-23.5" r="9.3" fill="none" stroke="#000" stroke-opacity=".14" stroke-width=".8"/>' +
      (n && t ? '<text y="' + (t.length > 2 ? -20.7 : -19.9) + '" text-anchor="middle" font-size="' + (t.length > 2 ? 8 : 10.5) + '" font-weight="500" font-family="Outfit,sans-serif" fill="' + c + '">' + esc(t) + '</text>' : '<circle cy="-23.5" r="3.4" fill="' + c + '"/>') + '</g>' };
  // Place symboles et noms : les plus actifs d'abord, chacun essaie plusieurs positions, un trait relie le nom s'il est écarté
  const ecran = (o, sc) => [(o.x - VB[0] - VB[2] / 2) / sc, (o.y - VB[1] - VB[3] / 2) / sc];
  const pastille = (o, sc, r) => { const [x, y] = ecran(o, sc); return [x - r, y - r, x + r, y + r, null] };
  const touche = (a, b) => a[0] < b[2] + 2 && a[2] > b[0] - 2 && a[1] < b[3] + 2 && a[3] > b[1] - 2;
  function poser(L, sc, opt) {
    const O = L.filter(p => p.o).sort((a, b) => (b.i === SEL) - (a.i === SEL) || (b.i === HOV) - (a.i === HOV) || b.L.length - a.L.length);
    const B = (opt.evite || []).slice(), out = [];
    const bx = svg().getBoundingClientRect(), x0 = VB[0] + VB[2] / 2, y0 = VB[1] + VB[3] / 2, W = bx.width / 2, H = bx.height / 2;
    O.forEach(p => { const g = p.g = gabarit(p, p.i === SEL || p.i === HOV), X1 = p.X = (p.o.x - x0) / sc, Y1 = p.Y = (p.o.y - y0) / sc; B.push([X1 - 12, Y1 - (p.L.length ? 33 : 21), X1 + 12, Y1 + 4, p]) });
    const nE = (opt.evite || []).length; // les nE premiers obstacles sont les points des structures : recouverts en dernier recours
    const libre = (b, p, tout) => !B.some((o, k) => o[4] !== p && (tout || k >= nE) && b[0] < o[2] + 2 && b[2] > o[0] - 2 && b[1] < o[3] + 2 && b[3] > o[1] - 2) && b[0] > -W + 4 && b[2] < W - 4 && b[1] > -H + 4 && b[3] < H - 4;
    O.forEach(p => { const g = p.g, hi = p.i === SEL || p.i === HOV, veut = hi || opt.noms(p); let pos = null;
      if (veut) { const cand = [];
        for (const d of [4, 16, 32, 50, 72, 98]) { const r = 11 + d; cand.push([r, -g.h / 2 - 18], [-r - g.w, -g.h / 2 - 18], [-g.w / 2, r], [-g.w / 2, -r - g.h - 24], [r * .75, r * .75], [r * .75, -r * .75 - g.h], [-r * .75 - g.w, r * .75], [-r * .75 - g.w, -r * .75 - g.h]) }
        const va = tout => c => libre([p.X + c[0], p.Y + c[1], p.X + c[0] + g.w, p.Y + c[1] + g.h], p, tout);
        pos = cand.slice(0, 32).find(va(true)) || cand.find(va(false)) || (hi ? cand[0] : null);
        if (pos) B.push([p.X + pos[0], p.Y + pos[1], p.X + pos[0] + g.w, p.Y + pos[1] + g.h, null]) }
      let t = '';
      if (pos) { const cx = Math.max(pos[0], Math.min(0, pos[0] + g.w)), cy = Math.max(pos[1], Math.min(0, pos[1] + g.h)); if (!g.plaq && Math.hypot(cx, cy) > 32) t += '<line x1="0" y1="0" x2="' + cx + '" y2="' + cy + '" stroke="' + (p.L.length ? teinte(p) : 'var(--mute)') + '" stroke-width="1.4"/>' }
      out.push('<g class="ppin" data-p="' + p.i + '" transform="translate(' + p.o.x + ' ' + p.o.y + ') scale(' + sc.toFixed(3) + ')" style="cursor:pointer" opacity="' + (opt.pale && !hi ? opt.pale : 1) + '">' + t + symbole(p, g, hi) + (pos ? (g.plaq ? etiquette(p, g, pos[0], pos[1]) : txt(pos[0] + 4, pos[1] + 14, nomT(p), 14, 500)) : '') + '</g>') });
    if (opt.boites) opt.boites.push(...B);
    return out.reverse().join('');
  }
  function dessiner() {
    if (!ready || !VB) return; const sc = scale(); if (!isFinite(sc) || !sc) return;
    const v = visibles(), ids = new Set(v.map(p => p.i)), sel = P.find(p => p.i === SEL), big = VB[2] < VB0[2] * .55; let h = '';
    if (T) {
      // Une seule lecture : la cible, et les prestataires les plus proches reliés à elle, chacun à sa couleur
      const top = v.filter(p => p.o).slice(0, NP), reste = v.filter(p => p.o && !top.includes(p));
      h += cercles(T, Math.max(5, ...top.map(p => p.km)), sc) + poser(reste, sc, { noms: () => false, pale: .3 });
      // trame de fond : les structures de ces prestataires et leurs liens, estompés (nets pour le prestataire survolé)
      if (F.inst) top.slice().sort((a, b) => (a.i === HOV || a.i === SEL) - (b.i === HOV || b.i === SEL)).forEach(p => { const hi = p.i === HOV || p.i === SEL, c = teinte(p);
        h += '<g opacity="' + (hi ? .95 : HOV == null ? .6 : .14) + '">' + p.L.map(s => s.pts.map(q => (F.lien ? ligne(p.o, q, c, sc, 1.1, .95, true) : '') + site(s, q, sc, false, false, c)).join('')).join('') + '</g>' });
      // Deux traits, deux sens : plein avec les km = jusqu'au prestataire, à sa couleur ; pointillé fin de la même couleur = structures où il est allé
      const [tx, ty] = ecran(T, sc), tw = larg(T.n, NOMF) / 2, evite = [[tx - 24, ty - 24, tx + 24, ty + 24, null], [tx - tw - 4, ty + 24, tx + tw + 4, ty + 44, null]];
      const epg = top.map(p => { const [x, y] = ecran(p.o, sc); return [x - 13, y - 34, x + 13, y + 4, null] }); let km = '';
      top.forEach(p => { const hi = p.i === HOV || p.i === SEL, op = HOV == null || hi ? 1 : .25, [x, y] = ecran(p.o, sc), t = kmT(p.km), w = larg(t, "500 13px 'Source Sans 3',sans-serif") / 2 + 7;
        h += ligne(T, p.o, teinte(p), sc, hi ? 2.8 : 2.2, op);
        const f = [.5, .62, .38, .74].find(f => { const b = [tx + (x - tx) * f - w, ty + (y - ty) * f - 10, tx + (x - tx) * f + w, ty + (y - ty) * f + 10, null]; return ![...evite, ...epg].some(o => touche(b, o)) && evite.push(b) });
        p.kmv = !!f; // km écrits sur le trait ; sinon (trait trop court) à côté du nom
        if (f) km += '<g transform="translate(' + (T.x + (p.o.x - T.x) * f) + ' ' + (T.y + (p.o.y - T.y) * f) + ') scale(' + sc.toFixed(3) + ')" opacity="' + op + '" pointer-events="none"><rect x="' + -w + '" y="-10" width="' + 2 * w + '" height="20" rx="10" fill="' + teinte(p) + '"/><text y="4.6" text-anchor="middle" font-size="13" font-weight="500" font-family="Source Sans 3,sans-serif" fill="#fff">' + t + '</text></g>' });
      h += km + '<g transform="translate(' + T.x + ' ' + T.y + ') scale(' + sc.toFixed(3) + ')"><circle r="17" fill="var(--pan)" stroke="var(--ink)" stroke-width="1.8"/><path d="M0-22v9M0 22v-9M-22 0h9M22 0h-9" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"/><circle r="4.5" fill="var(--ink)"/>' + txt(-tw, 39, T.n, 14, 600) + '</g>';
      h += poser(top, sc, { noms: () => true, evite });
    } else if (sel) {
      if (sel.o && sel.k.max != null) h += cercles(sel.o, Math.max(4, sel.k.max), sc);
      sel.L.forEach(s => s.pts.forEach(q => { if (sel.o) h += ligne(sel.o, q, teinte(sel), sc, FOC === s.r.i ? 1.8 : 1, FOC === s.r.i ? 1 : .6) }));
            const pts = sel.L.flatMap(s => s.pts), B = [], evite = pts.map(q => pastille(q, sc, 10));
      const plaque = sel.o ? poser([sel], sc, { noms: () => false, evite, boites: B }) : (B.push(...evite), '');
      sel.L.slice().sort((a, b) => (FOC === b.r.i) - (FOC === a.r.i)).map(s => s.pts.map((q, k) => { // nom de la structure seulement s'il a la place
        let nom = false; if (!k) { const [x, y] = ecran(q, sc), w = larg(court(s.r.t), "400 12.5px 'Source Sans 3',sans-serif") + 4;
          for (const [a, b] of [[13, 4], [-13 - w, 4], [-w / 2, 24], [-w / 2, -15]]) { const c = [x + a, y + b - 11, x + a + w, y + b + 4, null]; if (FOC === s.r.i || !B.some(o => touche(c, o))) { nom = [a, b]; B.push(c); break } } }
        return site(s, q, sc, true, nom) }).join('')).reverse().forEach(t => h += t);
      h = poser(v.filter(p => p !== sel), sc, { noms: () => false, pale: .35 }) + h + plaque;
    } else {
      const hov = P.find(p => p.i === HOV && ids.has(p.i));
      if (F.inst) S.filter(s => s.qui.some(p => ids.has(p.i)) && !(hov && s.qui.includes(hov))).forEach(s => {
        if (F.lien) s.qui.filter(p => p.o && ids.has(p.i)).forEach(p => s.pts.forEach(q => h += ligne(p.o, q, teinte(p), sc, .9, hov ? .1 : .45)));
        const t = s.pts.map(q => site(s, q, sc, false, false)).join(''); h += hov ? '<g opacity=".22">' + t + '</g>' : t });
      h += poser(v.filter(p => p !== hov), sc, { noms: () => false, pale: hov ? .3 : 0 });
      if (hov) { const pts = hov.L.flatMap(s => s.pts.map(q => ({ s, q }))).sort((a, b) => a.q.y - b.q.y); // tout ce qui est à lui passe devant, en plus gros
        if (hov.o) pts.forEach(e => h += ligne(hov.o, e.q, teinte(hov), sc, 1.3, .9));
        h += pts.map(e => site(e.s, e.q, sc, 2, false)).join('') + poser([hov], sc, { noms: () => true, evite: pts.map(e => pastille(e.q, sc, 7)) }) }
    }
    $("#pdess").innerHTML = h;
  }
  function setVB() { svg().setAttribute('viewBox', VB.map(x => x.toFixed(1)).join(' ')); dessiner() }
  function vers(B) {
    cancelAnimationFrame(ANIM); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { VB = B; setVB(); return }
    const A = [...VB], t0 = performance.now(), pas = t => { const k = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - k, 3); VB = A.map((a, i) => a + (B[i] - a) * e); svg().setAttribute('viewBox', VB.join(' ')); k < 1 ? ANIM = requestAnimationFrame(pas) : dessiner() }; ANIM = requestAnimationFrame(pas);
  }
  function cadrer(pts) {
    if (!pts.length) return; const b = svg().getBoundingClientRect(), ar = b.height / Math.max(1, b.width), xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const w = Math.max((x1 - x0) * 1.45, (y1 - y0) * 1.45 / ar, VB0[2] * .22), h = w * ar; vers([(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h]);
  }
  function recadrer() {
    const p = P.find(p => p.i === SEL);
    if (T) { const v = visibles().filter(p => p.o).slice(0, NP); cadrer([T, ...v.map(p => p.o), ...(p && p.o ? [p.o] : [])]) }
    else if (p) cadrer([...(p.o ? [p.o] : []), ...p.L.flatMap(s => s.pts)]); else vers([...VB0]);
  }
  const zoom = (f, cx, cy) => { const s = svg(), b = s.getBoundingClientRect(), m = s.createSVGPoint(); m.x = cx ?? b.left + b.width / 2; m.y = cy ?? b.top + b.height / 2; const p = m.matrixTransform(s.getScreenCTM().inverse()), w = Math.min(VB0[2] * 1.3, Math.max(VB0[2] / 30, VB[2] * f)), k = w / VB[2]; VB = [p.x - (p.x - VB[0]) * k, p.y - (p.y - VB[1]) * k, w, VB[3] * k]; setVB() };

  /* ---------- liste ---------- */
  const badge = p => (p.rc ? '<span class="prc ' + esc(p.rc) + '" title="Niveau de recommandation">' + esc(p.rc) + '</span>' : '') + (p.el === 'Oui' ? '<span class="pel" title="Fait aussi l\'électricité">élec</span>' : '');
  const contact = p => [p.pn, p.nm].filter(Boolean).join(' ');
  function rang(p, k) {
    const d = T ? (p.o ? '<b>' + kmT(p.km) + '</b>' : '<b class="mute">—</b>') + (p.L.length ? pl(p.L.length, 'structure') : 'aucune structure') : p.L.length ? '<b>' + pl(p.L.length, 'structure') + '</b>' + (p.k.ec ? pl(p.k.ec, 'écran') : '') : '<b class="mute">—</b>aucune fiche';
    return '<button class="row prow' + (p.i === SEL ? ' sel' : '') + '" data-p="' + p.i + '" style="--c:' + (p.L.length || T && p.tc ? teinte(p) : 'var(--sS)') + '"><span class="n">' + (logo(p) ? '<img class="rlogo" src="' + logo(p) + '" alt="">' : '') + esc(p.n) + badge(p) + '</span><span class="st">' + d + '</span><small>' + (esc([p.c, contact(p)].filter(Boolean).join(' · ')) || 'coordonnées à compléter') + (p.o ? '' : ' · <span class="vide">à localiser</span>') + '</small></button>';
  }
  // Survol sur la carte : la carte du prestataire s'allume dans la liste, les autres s'effacent
  function allumer() {
    const L = $('#plist'); let r = null; L.classList.toggle('foc', HOV != null);
    L.querySelectorAll('.prow').forEach(b => { const on = +b.dataset.p === HOV; b.classList.toggle('hov', on); if (on) r = b });
    if (r) { const a = r.getBoundingClientRect(), b = L.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) L.scrollTop += a.top - b.top - (b.height - a.height) / 2 }
  }
  function liste() {
    const v = visibles(), n = new Set(v.flatMap(p => p.L.map(s => s.r.i))).size;
    $('#plt').textContent = T ? 'Les plus proches' : pl(v.length, 'prestataire'); $('#plh').textContent = T ? 'à vol d\'oiseau' : pl(n, 'structure');
    $('#pchips').innerHTML = ['A', 'B', 'C'].map(k => '<button data-f="rc" data-k="' + k + '" aria-pressed="' + F.rc.has(k) + '">Reco ' + k + '</button>').join('') + '<button data-f="el" aria-pressed="' + F.el + '">Électricien</button><button data-f="dj" aria-pressed="' + F.dj + '">Avec des structures</button>';
    $('#plist').innerHTML = (v.map(rang).join('') || '<p class="empty">' + (P.length ? 'Aucun prestataire pour ces filtres.' : esc(X.erreur() || 'La base des prestataires est vide.')) + '</p>') +
      (P.length && !T && !F.q && !F.rc.size && !F.el && !F.dj && ORPH.length ? '<div class="porph"><h4>À rattacher <span class="mute">' + ORPH.length + '</span></h4><p>Prestataires cités dans une fiche mais absents de la base :</p>' + ORPH.map(s => '<div><b>' + esc(s.r.pr) + '</b><span class="mute">' + esc(s.r.t) + '</span></div>').join('') + '</div>' : '');
    $('#padd').hidden = !X.peutEcrire();
  }

  /* ---------- fiche prestataire ---------- */
  const lien = u => /^https?:\/\//i.test(u || '') ? u : '';
  const CH = [['Title', 'n', 'Société'], ['Prenom', 'pn', 'Prénom'], ['Nom', 'nm', 'Nom'], ['Telephone', 'tel', 'Téléphone'], ['Mail', 'mail', 'Mail'], ['SiteWeb', 'web', 'Site internet'], ['Adresse', 'a', 'Adresse'], ['CodePostal', 'cp', 'Code postal'], ['Commune', 'c', 'Commune'], ['Latitude', 'la', 'Latitude'], ['Longitude', 'lo', 'Longitude'], ['Reco', 'rc', 'Recommandation', ['', 'A', 'B', 'C']], ['Electricien', 'el', 'Électricien', ['', 'Oui', 'Non']], ['Alias', 'al', 'Autres noms (séparés par ;)'], ['Remarque', 'rm', 'Remarque']];
  function formulaire(p) {
    return '<div class="pform">' + CH.map(([k, f, l, o]) => '<label for="pf_' + k + '">' + l + '</label>' + (o ? '<select id="pf_' + k + '">' + o.map(v => '<option' + (v === (p[f] || '') ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>' : '<input id="pf_' + k + '" value="' + esc(p[f] ?? '') + '">')).join('') + '<label for="pf_logo">Logo</label><div class="pfl">' + (logo(p) ? '<img src="' + logo(p) + '" alt=""><button class="lk" id="plrm" type="button">Retirer</button>' : '') + '<input type="file" id="pf_logo" accept="image/png,image/jpeg,image/webp"></div></div><div class="go"><span class="sim">' + (X.demo() ? 'Aperçu : la saisie n\'est pas gardée.' : 'Écrit dans la liste SharePoint.') + '</span><button class="btn neo" id="psave">Enregistrer</button></div>' + (MSG ? '<div class="done-msg">' + MSG + '</div>' : '');
  }
  function annees(p) {
    const Y = {}; p.L.forEach(s => { const y = (s.w.d || '').slice(0, 4) || '0'; (Y[y] = Y[y] || []).push(s) });
    return Object.keys(Y).sort().reverse().map(y => '<div class="py">' + (y === '0' ? 'Sans date' : y) + '<span>' + pl(Y[y].length, 'structure') + ' · ' + pl(Y[y].reduce((a, s) => a + (+s.r.ne || 0), 0), 'écran') + '</span></div>' +
      Y[y].sort((a, b) => String(b.w.d).localeCompare(a.w.d)).map(s => { const r = s.r, av = s.qui.filter(q => q !== p).map(q => q.n), km = p.o && s.c ? kmT(dist(p.o, s.c)) : '';
        return '<div class="ph' + (FOC === r.i ? ' on' : '') + '" data-i="' + r.i + '" role="button" tabindex="0"><div class="pt"><b>' + esc(r.t) + '</b></div><div class="pi">' +
          [r.ne ? pl(+r.ne, 'écran') : '', r.dv ? eur(r.dv) : '', r.dv && r.ne ? eur(r.dv / r.ne) + '/écran' : '', km].filter(Boolean).join(' · ') + '</div><div class="pi mute">' + [s.w.l ? s.w.l + ' ' + X.fr(s.w.d) : '', s.pts.length > 1 ? s.pts.length + ' lieux de diffusion' : '', av.length ? 'avec ' + esc(av.join(', ')) : ''].filter(Boolean).join(' · ') + (X.apercu() ? '' : ' <button class="lk" data-fiche="' + r.i + '">Fiche →</button>') + '</div></div>' }).join('')).join('');
  }
  function fiche() {
    const b = $('#pbub'), g = $('#pgrid'), neuf = SEL === 0, p = neuf ? { n: '', L: [] } : P.find(p => p.i === SEL), av = b.hidden;
    if (!p) { b.hidden = true; g.classList.remove('open') } else {
      b.hidden = false; g.classList.add('open'); b.style.setProperty('--c', p.n ? teinte(p) : JAUNE); const k = p.k, w = lien(p.web);
      b.innerHTML = '<div class="hd"><div class="ht"><h3>' + (neuf ? 'Nouveau prestataire' : esc(p.n)) + '</h3><div class="m">' + badge(p) + ' ' + esc([p.c, p.cp].filter(Boolean).join(' · ')) + '</div></div>' + (!neuf && X.peutEcrire() ? '<div class="hr"><button class="open" id="pedit">' + (ED ? 'Annuler' : 'Modifier') + '</button></div>' : '') + '<button class="x" aria-label="Fermer">×</button></div>' +
        (ED || neuf ? formulaire(p) : (logo(p) ? '<div class="plogo"><img src="' + logo(p) + '" alt="Logo ' + esc(p.n) + '"></div>' : '') + (contact(p) ? '<div class="pct">' + esc(contact(p)) + '</div>' : '') + '<div class="pco">' +
          (p.tel ? '<a href="tel:' + esc(p.tel.replace(/[^\d+]/g, '')) + '">' + X.ti('phone') + esc(p.tel) + '</a>' : '') + (p.mail ? '<a href="mailto:' + esc(p.mail) + '">' + X.ti('mail') + esc(p.mail) + '</a>' : '') + (w ? '<a href="' + esc(w) + '" target="_blank" rel="noopener">↗ ' + esc(w.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')) + '</a>' : '') +
          (!p.tel && !p.mail ? '<span class="vide">Coordonnées à compléter</span>' : '') + (p.a ? '<span class="mute">' + esc(p.a) + '</span>' : '') + (p.rm ? '<span class="prm">' + esc(p.rm) + '</span>' : '') + '</div>' +
          (p.L.length ? '<div class="pk"><div><b>' + p.L.length + '</b>structure' + (p.L.length > 1 ? 's' : '') + '</div><div><b>' + (k.ec || '—') + '</b>écran' + (k.ec > 1 ? 's' : '') + '</div><div><b>' + (k.pe ? eur(k.pe) : '—') + '</b>par écran</div></div>' +
            '<dl><dt>Montant des devis</dt><dd>' + (k.eur ? eur(k.eur) + ' TTC' : '—') + (p.L.some(s => s.qui.length > 1) ? ' <span class="mute">dont chantiers partagés</span>' : '') + '</dd><dt>Aire constatée</dt><dd>' + (k.max == null ? '<span class="vide">siège à localiser</span>' : k.max < 1 ? 'moins de 1 km' : 'jusqu\'à ' + kmT(k.max) + (p.L.length > 2 ? ', la moitié à moins de ' + Math.ceil(k.med) + ' km' : '')) + '</dd></dl>' +
            '<div class="sec"><h4>Ses structures</h4>' + annees(p) + '</div>' : '<div class="sec mute">Aucune fiche ne cite ce prestataire pour l\'instant.</div>'));
    }
    if (av !== b.hidden) requestAnimationFrame(() => { setVB(); recadrer() });
  }
  function choisir(i) { LOGO0 = false; HOV = null; allumer(); SEL = i; FOC = null; ED = false; MSG = ''; const av = $('#pbub').hidden; fiche(); liste(); if (!av) recadrer(); $('#pbub').scrollTop = 0 }
  function fermer() { SEL = null; FOC = null; ED = false; MSG = ''; fiche(); liste(); dessiner() }
  let LOGO0 = false; // logo retiré dans le formulaire
  function reduire(f) { // logo ramené à 240 × 80 px au plus, gardé dans la base
    return new Promise((ok, ko) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = ko; im.onload = () => { const k = Math.min(1, 240 / im.width, 80 / im.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/png')) }; im.src = u });
  }
  async function enregistrer(btn) {
    const p = P.find(p => p.i === SEL) || {}, ch = {};
    CH.forEach(([k, f]) => { const v = $('#pf_' + k).value.trim(), num = k === 'Latitude' || k === 'Longitude'; if (v !== String(p[f] ?? '')) ch[k] = v === '' ? null : num ? Number(v.replace(',', '.')) : v });
    const fl = $('#pf_logo').files[0];
    if (fl) { try { ch.Logo = await reduire(fl) } catch (e) { MSG = ''; btn.closest('.go').insertAdjacentHTML('afterend', '<div class="warn">Image illisible : utilise un PNG ou un JPEG.</div>'); return } } else if (LOGO0) ch.Logo = null;
    if (!$('#pf_Title').value.trim()) { MSG = 'Le nom de la société est nécessaire.'; fiche(); return }
    if ([ch.Latitude, ch.Longitude].some(n => Number.isNaN(n))) { MSG = 'Latitude ou longitude non lisible.'; return void ($('.done-msg') || btn).focus?.() }
    if (!Object.keys(ch).length) { ED = false; fiche(); return }
    btn.disabled = true; btn.textContent = 'Écriture…';
    try { const n = await X.ecrire(p.i || null, ch); const j = P.findIndex(q => q.i === n.i); j < 0 ? P.push(n) : P[j] = n; relier(); colorer(); choisir(n.i) }
    catch (e) { btn.disabled = false; btn.textContent = 'Enregistrer'; MSG = '<b>Écriture impossible</b> : ' + esc(e.message); const m = document.createElement('div'); m.className = 'warn'; m.innerHTML = MSG; btn.closest('.go').after(m) }
  }

  /* ---------- recherche de proximité ---------- */
  function suggestions(q) {
    const n = sansAcc(q).trim(), el = $('#psug'); if (n.length < 2) { el.hidden = true; return }
    const deb = t => { const s = sansAcc(t); return s.startsWith(n) ? 0 : s.split(/[\s'-]+/).some(w => w.startsWith(n)) ? 1 : s.includes(n) ? 2 : 9 };
    const A = X.fiches().filter(r => r.x != null).map(r => ({ k: deb(r.t), t: r.t, s: r.c || '', v: { n: court(r.t), x: r.x, y: r.yy, i: r.i } })).filter(e => e.k < 9).sort((a, b) => a.k - b.k).slice(0, 5);
    const B = Object.entries(X.geo().com).map(([c, a]) => ({ k: deb(a[0]), t: a[0], s: 'commune · ' + c.slice(0, 2), v: { n: a[0], x: a[2], y: a[3] } })).filter(e => e.k < 9).sort((a, b) => a.k - b.k || a.t.length - b.t.length).slice(0, 6);
    SUG = [...A, ...B]; el.hidden = !SUG.length; el.innerHTML = SUG.map((e, i) => '<button data-s="' + i + '"><span>' + esc(e.t) + '</span><small>' + esc(e.s) + '</small></button>').join('');
  }
  let SUG = [];
  function viser(t) { T = t; $('#psug').hidden = true; $('#pnear').value = t ? t.n : ''; $('#pnx').hidden = !t; SEL = null; FOC = null; fiche(); liste(); $('#plist').scrollTop = 0; recadrer(); legende() }
  const legende = () => { $('#pleg').innerHTML = T ? '<i class="q lg"></i>distance jusqu\'au prestataire<i class="q lc"></i>structures où il est allé<i class="q k"></i>prestataire<i class="q v"></i>structure' : '<i class="q k"></i>implantation du prestataire<i class="q v"></i>structure, à la couleur de son prestataire<i class="q o"></i>prestataire sans structure' };

  // Affichage de départ de l'onglet, sans toucher au reste de l'appli
  function reinit() {
    cancelAnimationFrame(ANIM); Object.assign(F, { q: '', rc: new Set(), el: false, dj: false, lien: true, inst: true });
    T = null; SEL = null; FOC = null; HOV = null; ED = false; MSG = ''; LOGO0 = false;
    $('#pq').value = ''; $('#pnear').value = ''; $('#pnx').hidden = true; $('#psug').hidden = true;
    document.querySelectorAll('#pcal [data-c]').forEach(b => b.setAttribute('aria-pressed', 'true'));
    fiche(); liste(); allumer(); legende(); $('#plist').scrollTop = 0; vers([...VB0]);
  }
  function monter() {
    $('#v-presta').innerHTML = '<div class="mapgrid" id="pgrid"><aside class="pan bub" id="pbub" hidden></aside><div class="mapbox" id="pbox"><svg id="psvg" aria-label="Carte des prestataires"><defs><linearGradient id="pglos" x1=".15" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient></defs><g id="pcom"></g><g id="pdep"></g><g id="pdess"></g></svg><div class="uchips" id="pcal"><button data-c="lien" aria-pressed="true" style="--u:var(--s3)"><i></i>Liens</button><button data-c="inst" aria-pressed="true" style="--u:var(--s6)"><i></i>Structures</button></div><button class="phome" id="praz" title="Revenir à l\'affichage de départ de cet onglet" aria-label="Affichage de départ de l\'onglet"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg></button><div class="zoom"><button data-z="+" aria-label="Zoomer">+</button><button data-z="-" aria-label="Dézoomer">−</button><button data-z="0" aria-label="Recentrer">⤢</button></div><div class="mleg pleg" id="pleg"></div><div class="tip" id="ptip" hidden></div></div>' +
      '<aside class="pan side pside"><div class="pnear"><label for="pnear">Trouver un prestataire près de…</label><div class="pin1"><input type="search" id="pnear" placeholder="une équipe ou une commune" autocomplete="off"><button id="pnx" hidden>Effacer</button></div><div class="psug" id="psug" hidden></div></div><div class="lhead"><h3 id="plt"></h3><span class="mute" id="plh"></span><button class="lk" id="padd">+ Ajouter</button></div><input type="search" id="pq" placeholder="Rechercher un nom, une structure…" aria-label="Rechercher un prestataire"><div class="pchips" id="pchips"></div><div class="list" id="plist"></div></aside></div>';
    const G = X.geo(); $('#pcom').innerHTML = Object.entries(G.com).map(([c, a]) => '<path class="com" data-c="' + c + '" d="' + a[1] + '"/>').join(''); $('#pdep').innerHTML = Object.values(G.deps).map(d => '<path class="dep" d="' + d + '"/>').join('');
    const W = G.w * G.k, H = G.h * G.k; VB0 = [-W * .03, -H * .03, W * 1.06, H * 1.06]; VB = [...VB0]; ready = true; legende(); window.CARTE && CARTE.reserverLegende('#pbox');
    const s = svg(), box = $('#pbox'), tip = $('#ptip');
    s.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(ANIM); zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY) }, { passive: false });
    s.addEventListener('pointerdown', e => { cancelAnimationFrame(ANIM); drag = { x: e.clientX, y: e.clientY, v: [...VB], m: false, t: e.target, id: e.pointerId, tch: e.pointerType === 'touch' } });
    s.addEventListener('pointercancel', () => { drag = null; s.classList.remove('drag') });
    window.CARTE && CARTE.tactile(s, box, { lire: () => VB, ecrire: v => { VB = v; s.setAttribute('viewBox', VB.join(' ')) }, fin: () => dessiner(), min: () => VB0[2] / 30, max: () => VB0[2] * 1.3, debut: () => { drag = null; tip.hidden = true } });
    s.addEventListener('pointermove', e => {
      if (drag && drag.tch) { if (!drag.mv && Math.abs(e.clientX - drag.x) > 12 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) { drag.mv = true; window.CARTE && CARTE.indice(box) } return }
      if (drag && (drag.m || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4)) { if (!drag.m) try { s.setPointerCapture(drag.id) } catch (_) { } drag.m = true; s.classList.add('drag'); const k = scale(); VB = [drag.v[0] - (e.clientX - drag.x) * k, drag.v[1] - (e.clientY - drag.y) * k, VB[2], VB[3]]; s.setAttribute('viewBox', VB.join(' ')); tip.hidden = true; return }
      const pi = e.target.closest('.ppin'), si = e.target.closest('.psite'), co = e.target.closest('.com'); let t = '';
      if (pi) t = ''; // la fiche s'allume à côté, dans la liste
      else if (si) { const z = [...S, ...ORPH].find(z => z.r.i === +si.dataset.i); t = si.dataset.t + (z.r.ne ? ' · ' + pl(+z.r.ne, 'écran') : '') + ' · ' + z.qui.map(p => p.n).join(', ') }
      else if (co) t = G.com[co.dataset.c][0] + ' · cliquer pour chercher autour';
      const b = box.getBoundingClientRect(); tip.hidden = !t; if (t) { tip.textContent = t; tip.style.left = Math.min(Math.max(e.clientX - b.left, 110), b.width - 110) + 'px'; tip.style.top = (e.clientY - b.top) + 'px' }
      let h = pi ? +pi.dataset.p : null; if (si) { const z = S.find(z => z.r.i === +si.dataset.i); h = z ? (z.qui.some(p => p.i === HOV) ? HOV : SEL == null && !T ? z.qui[0].i : null) : null }
      if (h !== HOV && !drag) { HOV = h; dessiner(); allumer() }
    });
    s.addEventListener('pointerup', e => { const d = drag; drag = null; s.classList.remove('drag'); if (!d) return; if (e.pointerType === 'touch' && (d.mv || (window.CARTE && CARTE.enGeste()))) return; if (d.m) { dessiner(); return }
      const pi = d.t.closest('.ppin'), si = d.t.closest('.psite'), co = d.t.closest('.com');
      if (pi) choisir(+pi.dataset.p); else if (si) { const z = S.find(z => z.r.i === +si.dataset.i); if (z) { if (!z.qui.some(p => p.i === SEL)) choisir(z.qui[0].i); FOC = z.r.i; fiche(); dessiner(); const l = $('#pbub .ph.on'); if (l) l.scrollIntoView({ block: 'center' }) } }
      else if (SEL != null) fermer(); else if (co) { const a = G.com[co.dataset.c]; viser({ n: a[0], x: a[2], y: a[3] }) } });
    s.addEventListener('pointerleave', () => { tip.hidden = true; if (HOV != null) { HOV = null; dessiner(); allumer() } });
    box.addEventListener('click', e => { const z = e.target.closest('[data-z]'), c = e.target.closest('[data-c]'); if (z) z.dataset.z === '0' ? recadrer() : zoom(z.dataset.z === '+' ? 1 / 1.5 : 1.5); if (c && c.tagName === 'BUTTON') { F[c.dataset.c] = !F[c.dataset.c]; c.setAttribute('aria-pressed', F[c.dataset.c]); dessiner() } });
    $('#plist').addEventListener('click', e => { const b = e.target.closest('.prow'); if (b) choisir(+b.dataset.p) });
    $('#plist').addEventListener('pointerover', e => { const b = e.target.closest('.prow'), h = b ? +b.dataset.p : null; if (h !== HOV) { HOV = h; dessiner() } });
    $('#plist').addEventListener('pointerleave', () => { HOV = null; dessiner() });
    $('#pchips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const f = b.dataset.f; if (f === 'rc') F.rc.has(b.dataset.k) ? F.rc.delete(b.dataset.k) : F.rc.add(b.dataset.k); else F[f] = !F[f]; liste(); dessiner() });
    $('#pq').addEventListener('input', e => { F.q = e.target.value; liste(); dessiner() });
    $('#praz').onclick = reinit;
    $('#padd').onclick = () => choisir(0);
    $('#pnear').addEventListener('input', e => { if (!e.target.value && T) viser(null); else suggestions(e.target.value) });
    $('#pnear').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#psug').hidden && SUG[0]) viser(SUG[0].v); if (e.key === 'Escape') $('#psug').hidden = true });
    $('#psug').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) viser(SUG[+b.dataset.s].v) }); $('#pnx').onclick = () => viser(null);
    document.addEventListener('click', e => { if (!e.target.closest('.pnear')) $('#psug').hidden = true });
    const ligneH = e => { const f = e.target.closest('[data-fiche]'); if (f) { X.ouvrir(+f.dataset.fiche); return } const l = e.target.closest('.ph'); if (l) { FOC = FOC === +l.dataset.i ? null : +l.dataset.i; const y = $('#pbub').scrollTop; fiche(); $('#pbub').scrollTop = y; dessiner() } };
    $('#pbub').addEventListener('click', e => { if (e.target.closest('.x')) fermer(); else if (e.target.id === 'plrm') { LOGO0 = true; const d = e.target.closest('.pfl'); d.querySelector('img').remove(); e.target.remove() } else if (e.target.id === 'pedit') { ED = !ED; LOGO0 = false; MSG = ''; fiche() } else if (e.target.id === 'psave') enregistrer(e.target); else ligneH(e) });
    $('#pbub').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('ph')) ligneH(e) });
    new ResizeObserver(() => { if (VB) setVB() }).observe(box);
  }
  window.PRESTA = {
    init(x, prestas) { X = x; P = prestas || [] },
    trouver(txt) { if (!X) return null; const t = sansAcc(txt); return P.filter(p => motifs(p).some(m => m.test(t))) },
    choisir(i) { SEL = i; T = null },
    afficher() { if (!X || !X.geo()) return; const neuf = !ready; if (neuf) monter(); relier(); colorer(); fiche(); liste(); setVB(); if (SEL != null) requestAnimationFrame(recadrer) }
  };
})();
