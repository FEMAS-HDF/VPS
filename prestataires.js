// Volet « Prestataires » : carte des installateurs, aires d'influence, historique des installations, recherche de proximité.
// Le lien prestataire ↔ structure vient du champ « Prestataire » des fiches (nom ou alias reconnu) : aucune double saisie.
(function () {
  const KM = 0.020538; // kilomètres par unité du fond de carte HDF
  const JAUNE = 'var(--s3)', VERT = 'var(--s6)', TURQ = 'var(--s1)';
  let X = null, P = [], S = [], ORPH = [], SEL = null, FOC = null, HOV = null, T = null, ED = false, MSG = '';
  let VB0 = null, VB = null, ANIM = 0, drag = null, ready = false;
  const F = { q: '', rc: new Set(), el: false, dj: false, aire: true, inst: true };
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
  const proche = p => { // siège, ou installation la plus proche si elle est plus près
    const a = p.o ? dist(p.o, T) : Infinity, L = p.L.flatMap(s => s.pts.map(q => ({ s, k: dist(q, T) }))).filter(e => e.s.r.i !== T.i).sort((a, b) => a.k - b.k)[0];
    return { a, b: L ? L.k : Infinity, s: L && L.s, m: Math.min(a, L ? L.k : Infinity) };
  };
  function visibles() {
    const q = sansAcc(F.q).split(/\s+/).filter(Boolean);
    const v = P.filter(p => (!F.rc.size || F.rc.has(p.rc)) && (!F.el || p.el === 'Oui') && (!F.dj || p.L.length) &&
      (!q.length || q.every(w => sansAcc([p.n, p.pn, p.nm, p.c, p.cp, p.a, p.al, p.mail, p.tel, p.rm, ...p.L.map(s => s.r.t)].join(' ')).includes(w))));
    if (T) { v.forEach(p => p.T = proche(p)); return v.sort((a, b) => a.T.m - b.T.m) }
    return v.sort((a, b) => b.L.length - a.L.length || a.n.localeCompare(b.n));
  }

  /* ---------- carte ---------- */
  const svg = () => $('#psvg');
  const scale = () => { const b = svg().getBoundingClientRect(); return Math.max(VB[2] / b.width, VB[3] / b.height) };
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y); if (p.length < 3) return p;
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), demi = l => { const h = []; l.forEach(q => { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) }); h.pop(); return h };
    return [...demi(p), ...demi(p.slice().reverse())];
  }
  function aire(p, op) {
    const pts = [...(p.o ? [p.o] : []), ...p.L.flatMap(s => s.pts)]; if (!pts.length || !p.L.length) return '';
    const h = hull(pts); return '<path d="M' + h.map(q => q.x + ' ' + q.y).join('L') + 'Z" fill="' + JAUNE + '" stroke="' + JAUNE + '" stroke-width="' + (7 / KM).toFixed(0) + '" stroke-linejoin="round" stroke-linecap="round" opacity="' + op + '" pointer-events="none"/>';
  }
  const txt = (x, y, t, fs, w) => '<text x="' + x + '" y="' + y + '" font-size="' + fs + '" font-family="Source Sans 3,sans-serif" font-weight="' + (w || 400) + '" fill="var(--ink)" style="paint-order:stroke;stroke:var(--pan);stroke-width:3.5px">' + esc(t) + '</text>';
  const ligne = (a, b, c, s, w, op, dash) => '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + c + '" stroke-width="' + (s * w).toFixed(2) + '" opacity="' + op + '"' + (dash ? ' stroke-dasharray="' + (s * 4).toFixed(1) + ' ' + (s * 3).toFixed(1) + '"' : '') + ' pointer-events="none"/>';
  const court = t => t.split(/ [–-] /)[0].replace(/^Maison de santé/, 'MSP');
  function site(s, q, sc, big, nom) {
    const colle = s.qui.some(p => p.o && Math.hypot(p.o.x - q.x, p.o.y - q.y) < sc * 26); // siège tout proche : étiquette en dessous
    const hi = FOC === s.r.i, r = big ? 9.5 : 4.2;
    return '<g class="psite" data-i="' + s.r.i + '" data-t="' + esc(q.t) + '" transform="translate(' + q.x + ' ' + q.y + ') scale(' + (sc * (hi ? 1.35 : 1)).toFixed(3) + ')"><circle r="' + r + '" fill="' + VERT + '" stroke="' + (hi ? 'var(--ink)' : '#fff') + '" stroke-width="' + (big ? 1.7 : 1.2) + '"/>' +
      (big && q.n ? '<text y="3.8" text-anchor="middle" font-size="11" font-weight="600" font-family="Source Sans 3,sans-serif" fill="#0B1A06">' + q.n + '</text>' : '') + (nom ? txt(colle ? -8 : 13, colle ? 26 : 4, court(s.r.t), 12) : '') + '</g>';
  }
  function marque(p, sc, hi, nom) {
    const n = p.L.length, r = n ? 11 : 7, z = sc * (hi ? 1.3 : 1);
    return '<g class="ppin" data-p="' + p.i + '" transform="translate(' + p.o.x + ' ' + p.o.y + ') scale(' + z.toFixed(3) + ')" style="cursor:pointer;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))"><rect x="' + -r + '" y="' + -r + '" width="' + 2 * r + '" height="' + 2 * r + '" rx="' + (n ? 6 : 4) + '" fill="' + (n ? JAUNE : 'var(--pan)') + '" stroke="' + (hi ? 'var(--ink)' : n ? '#fff' : JAUNE) + '" stroke-width="1.8"/>' +
      (n ? '<text y="4.4" text-anchor="middle" font-size="13" font-weight="600" font-family="Outfit,sans-serif" fill="#1A1200">' + n + '</text>' : '') + (nom ? txt(r + 5, 4.5, p.n, 13, hi ? 600 : 400) : '') + '</g>';
  }
  function dessiner() {
    if (!ready || !VB) return; const sc = scale(); if (!isFinite(sc) || !sc) return;
    const v = visibles(), ids = new Set(v.map(p => p.i)), sel = P.find(p => p.i === SEL), big = VB[2] < VB0[2] * .55; let h = '';
    if (T) {
      const top = v.slice(0, 5);
      top.forEach((p, k) => { const c = p.T.a <= p.T.b ? p.o : p.T.s.c; h += ligne(T, c, k < 3 ? JAUNE : 'var(--mute)', sc, k < 3 ? 1.8 : 1, k < 3 ? .8 : .45, k > 2);
        if (p.T.b < p.T.a && p.T.s) h += site(p.T.s, p.T.s.pts.slice().sort((a, b) => dist(a, T) - dist(b, T))[0], sc, true, big) });
      if (sel) { h = aire(sel, .16) + h }
      h += v.slice().reverse().filter(p => p.o).map(p => marque(p, sc * (top.includes(p) ? 1 : .7), p.i === SEL || p.i === HOV, top.includes(p) || p.i === HOV)).join('');
      h += '<g transform="translate(' + T.x + ' ' + T.y + ') scale(' + sc.toFixed(3) + ')"><circle r="15" fill="' + TURQ + '" opacity=".25"/><circle r="8" fill="' + TURQ + '" stroke="#fff" stroke-width="2"/>' + txt(14, -8, T.n, 14, 600) + '</g>';
    } else if (sel) {
      h += aire(sel, .2);
      sel.L.forEach(s => s.pts.forEach(q => { if (sel.o) h += ligne(sel.o, q, VERT, sc, FOC === s.r.i ? 2.4 : 1.3, FOC === s.r.i ? 1 : .6) }));
      h += v.filter(p => p.o && p !== sel).map(p => '<g opacity=".4">' + marque(p, sc * .65, p.i === HOV, p.i === HOV) + '</g>').join('');
      sel.L.slice().sort((a, b) => (FOC === a.r.i) - (FOC === b.r.i)).forEach(s => s.pts.forEach((q, k) => h += site(s, q, sc, true, !k && (big || sel.L.length < 9))));
      if (sel.o) h += marque(sel, sc, true, true);
    } else {
      if (F.aire) h += v.filter(p => p.L.length).map(p => aire(p, p.i === HOV ? .28 : .09)).join('');
      if (F.inst) S.filter(s => s.qui.some(p => ids.has(p.i))).forEach(s => { s.qui.filter(p => p.o && ids.has(p.i)).forEach(p => s.pts.forEach(q => h += ligne(p.o, q, JAUNE, sc, p.i === HOV ? 1.8 : .9, p.i === HOV ? .95 : .4))); s.pts.forEach(q => h += site(s, q, sc, false, false)) });
      h += v.filter(p => p.o).sort((a, b) => (a.i === HOV) - (b.i === HOV) || a.L.length - b.L.length).map(p => marque(p, sc, p.i === HOV, big || p.i === HOV)).join('');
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
    if (T) { const v = visibles().slice(0, 3); cadrer([T, ...v.map(p => p.T.a <= p.T.b ? p.o : p.T.s.c), ...(p && p.o ? [p.o] : [])]) }
    else if (p) cadrer([...(p.o ? [p.o] : []), ...p.L.flatMap(s => s.pts)]); else vers([...VB0]);
  }
  const zoom = (f, cx, cy) => { const s = svg(), b = s.getBoundingClientRect(), m = s.createSVGPoint(); m.x = cx ?? b.left + b.width / 2; m.y = cy ?? b.top + b.height / 2; const p = m.matrixTransform(s.getScreenCTM().inverse()), w = Math.min(VB0[2] * 1.3, Math.max(VB0[2] / 30, VB[2] * f)), k = w / VB[2]; VB = [p.x - (p.x - VB[0]) * k, p.y - (p.y - VB[1]) * k, w, VB[3] * k]; setVB() };

  /* ---------- liste ---------- */
  const badge = p => (p.rc ? '<span class="prc ' + esc(p.rc) + '" title="Niveau de recommandation">' + esc(p.rc) + '</span>' : '') + (p.el === 'Oui' ? '<span class="pel" title="Fait aussi l\'électricité">élec</span>' : '');
  const contact = p => [p.pn, p.nm].filter(Boolean).join(' ');
  function rang(p, k) {
    const d = T ? '<b>' + kmT(p.T.m) + '</b>' + (p.T.a <= p.T.b ? 'siège' : 'via ' + esc(court(p.T.s.r.t))) : p.L.length ? '<b>' + pl(p.L.length, 'structure') + '</b>' + (p.k.ec ? pl(p.k.ec, 'écran') : '') : '<b class="mute">—</b>aucune fiche';
    return '<button class="row prow' + (p.i === SEL ? ' sel' : '') + '" data-p="' + p.i + '" style="--c:' + (T && k < 3 ? TURQ : p.L.length ? JAUNE : 'var(--sS)') + '"><span class="n">' + esc(p.n) + badge(p) + '</span><span class="st">' + d + '</span><small>' + (esc([p.c, contact(p)].filter(Boolean).join(' · ')) || 'coordonnées à compléter') + (p.o ? '' : ' · <span class="vide">à localiser</span>') + '</small></button>';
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
    return '<div class="pform">' + CH.map(([k, f, l, o]) => '<label for="pf_' + k + '">' + l + '</label>' + (o ? '<select id="pf_' + k + '">' + o.map(v => '<option' + (v === (p[f] || '') ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>' : '<input id="pf_' + k + '" value="' + esc(p[f] ?? '') + '">')).join('') + '</div><div class="go"><span class="sim">' + (X.demo() ? 'Aperçu : la saisie n\'est pas gardée.' : 'Écrit dans la liste SharePoint.') + '</span><button class="btn neo" id="psave">Enregistrer</button></div>' + (MSG ? '<div class="done-msg">' + MSG + '</div>' : '');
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
      b.hidden = false; g.classList.add('open'); b.style.setProperty('--c', JAUNE); const k = p.k, w = lien(p.web);
      b.innerHTML = '<div class="hd"><div class="ht"><h3>' + (neuf ? 'Nouveau prestataire' : esc(p.n)) + '</h3><div class="m">' + badge(p) + ' ' + esc([p.c, p.cp].filter(Boolean).join(' · ')) + '</div></div>' + (!neuf && X.peutEcrire() ? '<div class="hr"><button class="open" id="pedit">' + (ED ? 'Annuler' : 'Modifier') + '</button></div>' : '') + '<button class="x" aria-label="Fermer">×</button></div>' +
        (ED || neuf ? formulaire(p) : (contact(p) ? '<div class="pct">' + esc(contact(p)) + '</div>' : '') + '<div class="pco">' +
          (p.tel ? '<a href="tel:' + esc(p.tel.replace(/[^\d+]/g, '')) + '">' + X.ti('phone') + esc(p.tel) + '</a>' : '') + (p.mail ? '<a href="mailto:' + esc(p.mail) + '">' + X.ti('mail') + esc(p.mail) + '</a>' : '') + (w ? '<a href="' + esc(w) + '" target="_blank" rel="noopener">↗ ' + esc(w.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '')) + '</a>' : '') +
          (!p.tel && !p.mail ? '<span class="vide">Coordonnées à compléter</span>' : '') + (p.a ? '<span class="mute">' + esc(p.a) + '</span>' : '') + (p.rm ? '<span class="prm">' + esc(p.rm) + '</span>' : '') + '</div>' +
          (p.L.length ? '<div class="pk"><div><b>' + p.L.length + '</b>structure' + (p.L.length > 1 ? 's' : '') + '</div><div><b>' + (k.ec || '—') + '</b>écran' + (k.ec > 1 ? 's' : '') + '</div><div><b>' + (k.pe ? eur(k.pe) : '—') + '</b>par écran</div></div>' +
            '<dl><dt>Montant des devis</dt><dd>' + (k.eur ? eur(k.eur) + ' TTC' : '—') + (p.L.some(s => s.qui.length > 1) ? ' <span class="mute">dont chantiers partagés</span>' : '') + '</dd><dt>Aire constatée</dt><dd>' + (k.max == null ? '<span class="vide">siège à localiser</span>' : k.max < 1 ? 'moins de 1 km' : 'jusqu\'à ' + kmT(k.max) + (p.L.length > 2 ? ', la moitié à moins de ' + Math.ceil(k.med) + ' km' : '')) + '</dd></dl>' +
            '<div class="sec"><h4>Ses structures</h4>' + annees(p) + '</div>' : '<div class="sec mute">Aucune fiche ne cite ce prestataire pour l\'instant.</div>'));
    }
    if (av !== b.hidden) requestAnimationFrame(() => { setVB(); recadrer() });
  }
  function choisir(i) { SEL = i; FOC = null; ED = false; MSG = ''; const av = $('#pbub').hidden; fiche(); liste(); if (!av) recadrer(); $('#pbub').scrollTop = 0 }
  function fermer() { SEL = null; FOC = null; ED = false; MSG = ''; fiche(); liste(); dessiner() }
  async function enregistrer(btn) {
    const p = P.find(p => p.i === SEL) || {}, ch = {};
    CH.forEach(([k, f]) => { const v = $('#pf_' + k).value.trim(), num = k === 'Latitude' || k === 'Longitude'; if (v !== String(p[f] ?? '')) ch[k] = v === '' ? null : num ? Number(v.replace(',', '.')) : v });
    if (!$('#pf_Title').value.trim()) { MSG = 'Le nom de la société est nécessaire.'; fiche(); return }
    if ([ch.Latitude, ch.Longitude].some(n => Number.isNaN(n))) { MSG = 'Latitude ou longitude non lisible.'; return void ($('.done-msg') || btn).focus?.() }
    if (!Object.keys(ch).length) { ED = false; fiche(); return }
    btn.disabled = true; btn.textContent = 'Écriture…';
    try { const n = await X.ecrire(p.i || null, ch); const j = P.findIndex(q => q.i === n.i); j < 0 ? P.push(n) : P[j] = n; relier(); choisir(n.i) }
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
  const legende = () => { $('#pleg').innerHTML = T ? '<i class="q t"></i>équipe visée<i class="q j"></i>prestataire<i class="q v"></i>une de ses structures' : '<i class="q j"></i>prestataire (nombre de structures)<i class="q o"></i>aucune structure<i class="q v"></i>structure' };

  function monter() {
    $('#v-presta').innerHTML = '<div class="mapgrid" id="pgrid"><aside class="pan bub" id="pbub" hidden></aside><div class="mapbox" id="pbox"><svg id="psvg" aria-label="Carte des prestataires"><g id="pcom"></g><g id="pdep"></g><g id="pdess"></g></svg><div class="uchips" id="pcal"><button data-c="aire" aria-pressed="true" style="--u:var(--s3)"><i></i>Aires d\'influence</button><button data-c="inst" aria-pressed="true" style="--u:var(--s6)"><i></i>Structures</button></div><div class="zoom"><button data-z="+" aria-label="Zoomer">+</button><button data-z="-" aria-label="Dézoomer">−</button><button data-z="0" aria-label="Recentrer">⤢</button></div><div class="mleg pleg" id="pleg"></div><div class="tip" id="ptip" hidden></div></div>' +
      '<aside class="pan side pside"><div class="pnear"><label for="pnear">Trouver un prestataire près de…</label><div class="pin1"><input type="search" id="pnear" placeholder="une équipe ou une commune" autocomplete="off"><button id="pnx" hidden>Effacer</button></div><div class="psug" id="psug" hidden></div></div><div class="lhead"><h3 id="plt"></h3><span class="mute" id="plh"></span><button class="lk" id="padd">+ Ajouter</button></div><input type="search" id="pq" placeholder="Rechercher un nom, une structure…" aria-label="Rechercher un prestataire"><div class="pchips" id="pchips"></div><div class="list" id="plist"></div></aside></div>';
    const G = X.geo(); $('#pcom').innerHTML = Object.entries(G.com).map(([c, a]) => '<path class="com" data-c="' + c + '" d="' + a[1] + '"/>').join(''); $('#pdep').innerHTML = Object.values(G.deps).map(d => '<path class="dep" d="' + d + '"/>').join('');
    const W = G.w * G.k, H = G.h * G.k; VB0 = [-W * .03, -H * .03, W * 1.06, H * 1.06]; VB = [...VB0]; ready = true; legende();
    const s = svg(), box = $('#pbox'), tip = $('#ptip');
    s.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(ANIM); zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY) }, { passive: false });
    s.addEventListener('pointerdown', e => { cancelAnimationFrame(ANIM); drag = { x: e.clientX, y: e.clientY, v: [...VB], m: false, t: e.target, id: e.pointerId } });
    s.addEventListener('pointermove', e => {
      if (drag && (drag.m || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4)) { if (!drag.m) try { s.setPointerCapture(drag.id) } catch (_) { } drag.m = true; s.classList.add('drag'); const k = scale(); VB = [drag.v[0] - (e.clientX - drag.x) * k, drag.v[1] - (e.clientY - drag.y) * k, VB[2], VB[3]]; s.setAttribute('viewBox', VB.join(' ')); tip.hidden = true; return }
      const pi = e.target.closest('.ppin'), si = e.target.closest('.psite'), co = e.target.closest('.com'); let t = '';
      if (pi) { const p = P.find(p => p.i === +pi.dataset.p); t = p.n + (p.L.length ? ' · ' + pl(p.L.length, 'structure') : ' · aucune structure') }
      else if (si) { const z = [...S, ...ORPH].find(z => z.r.i === +si.dataset.i); t = si.dataset.t + (z.r.ne ? ' · ' + pl(+z.r.ne, 'écran') : '') + ' · ' + z.qui.map(p => p.n).join(', ') }
      else if (co) t = G.com[co.dataset.c][0] + ' · cliquer pour chercher autour';
      const b = box.getBoundingClientRect(); tip.hidden = !t; if (t) { tip.textContent = t; tip.style.left = Math.min(Math.max(e.clientX - b.left, 110), b.width - 110) + 'px'; tip.style.top = (e.clientY - b.top) + 'px' }
      const h = pi ? +pi.dataset.p : null; if (h !== HOV && !drag) { HOV = h; dessiner() }
    });
    s.addEventListener('pointerup', () => { const d = drag; drag = null; s.classList.remove('drag'); if (!d) return; if (d.m) { dessiner(); return }
      const pi = d.t.closest('.ppin'), si = d.t.closest('.psite'), co = d.t.closest('.com');
      if (pi) choisir(+pi.dataset.p); else if (si) { const z = S.find(z => z.r.i === +si.dataset.i); if (z) { if (!z.qui.some(p => p.i === SEL)) choisir(z.qui[0].i); FOC = z.r.i; fiche(); dessiner(); const l = $('#pbub .ph.on'); if (l) l.scrollIntoView({ block: 'center' }) } }
      else if (SEL != null) fermer(); else if (co) { const a = G.com[co.dataset.c]; viser({ n: a[0], x: a[2], y: a[3] }) } });
    s.addEventListener('pointerleave', () => { tip.hidden = true; if (HOV != null) { HOV = null; dessiner() } });
    box.addEventListener('click', e => { const z = e.target.closest('[data-z]'), c = e.target.closest('[data-c]'); if (z) z.dataset.z === '0' ? recadrer() : zoom(z.dataset.z === '+' ? 1 / 1.5 : 1.5); if (c && c.tagName === 'BUTTON') { F[c.dataset.c] = !F[c.dataset.c]; c.setAttribute('aria-pressed', F[c.dataset.c]); dessiner() } });
    $('#plist').addEventListener('click', e => { const b = e.target.closest('.prow'); if (b) choisir(+b.dataset.p) });
    $('#plist').addEventListener('pointerover', e => { const b = e.target.closest('.prow'), h = b ? +b.dataset.p : null; if (h !== HOV) { HOV = h; dessiner() } });
    $('#plist').addEventListener('pointerleave', () => { HOV = null; dessiner() });
    $('#pchips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const f = b.dataset.f; if (f === 'rc') F.rc.has(b.dataset.k) ? F.rc.delete(b.dataset.k) : F.rc.add(b.dataset.k); else F[f] = !F[f]; liste(); dessiner() });
    $('#pq').addEventListener('input', e => { F.q = e.target.value; liste(); dessiner() });
    $('#padd').onclick = () => choisir(0);
    $('#pnear').addEventListener('input', e => { if (!e.target.value && T) viser(null); else suggestions(e.target.value) });
    $('#pnear').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#psug').hidden && SUG[0]) viser(SUG[0].v); if (e.key === 'Escape') $('#psug').hidden = true });
    $('#psug').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) viser(SUG[+b.dataset.s].v) }); $('#pnx').onclick = () => viser(null);
    document.addEventListener('click', e => { if (!e.target.closest('.pnear')) $('#psug').hidden = true });
    const ligneH = e => { const f = e.target.closest('[data-fiche]'); if (f) { X.ouvrir(+f.dataset.fiche); return } const l = e.target.closest('.ph'); if (l) { FOC = FOC === +l.dataset.i ? null : +l.dataset.i; const y = $('#pbub').scrollTop; fiche(); $('#pbub').scrollTop = y; dessiner() } };
    $('#pbub').addEventListener('click', e => { if (e.target.closest('.x')) fermer(); else if (e.target.id === 'pedit') { ED = !ED; MSG = ''; fiche() } else if (e.target.id === 'psave') enregistrer(e.target); else ligneH(e) });
    $('#pbub').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('ph')) ligneH(e) });
    new ResizeObserver(() => { if (VB) setVB() }).observe(box);
  }
  window.PRESTA = {
    init(x, prestas) { X = x; P = prestas || [] },
    trouver(txt) { if (!X) return null; const t = sansAcc(txt); return P.filter(p => motifs(p).some(m => m.test(t))) },
    choisir(i) { SEL = i; T = null },
    afficher() { if (!X || !X.geo()) return; const neuf = !ready; if (neuf) monter(); relier(); fiche(); liste(); setVB(); if (SEL != null) requestAnimationFrame(recadrer) }
  };
})();
