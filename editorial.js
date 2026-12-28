// Onglet « Contenus » : vidéos examinées par le comité éditorial et affiches.
// LECTURE SEULE : la liste « TB COMITE-EDITORIAL » et la bibliothèque « Bibliothèque Affiche » ne sont jamais modifiées.
// Les regroupements (casse, accents, variantes d'éditeurs ou de catégories) ne servent qu'à l'affichage.
// Trois visions : Vidéos, Affiches, Vidéos + affiches (cumul). Année : comité pour une vidéo, dépôt pour une affiche.
(function () {
  let X = null, V = [], A = [], ETAT = 'vide', ERR = '', SEL = null, LST = null, LU = 0;
  const F = { an: '', q: '', dec: '', type: 'tout', vue: 'c' };
  let PAGE = 'ind'; // 'ind' = indicateurs des contenus, 'suivi' = suivi des contenus (colonnes)
  const $ = s => document.querySelector(s);
  const sansAcc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const esc = s => X.esc(s);
  const pc = (n, d) => d ? Math.round(n / d * 100) + ' %' : '—';
  const sur = u => /^https:\/\//i.test(u || '') ? u : '';

  // Couleurs des types (identiques partout, choix de Seb) : tous les médias bleu, vidéos vert, affiches cyan
  const TV = 'var(--neon)', TA = 'var(--s1)', TC = 'var(--s4)';
  const VUES = { c: ['Tous les médias', TC], v: ['Vidéos', TV], a: ['Affiches', TA] };

  // Valeurs normalisées (affichage seulement)
  const AVIS = v => { const k = sansAcc(v); return k === 'valide' ? 'Validé' : k === 'non' ? 'Non' : k.startsWith('a soumettre') ? 'À soumettre' : 'Non renseigné' };
  const DEC = v => { const k = sansAcc(v); return k === 'ok' ? 'OK' : k === 'non' ? 'Non' : k === 'en attente' ? 'En attente' : k === 'retrait' ? 'Retrait' : 'Non renseigné' };
  const AUT = v => { const k = sansAcc(v); return k === 'oui' ? 'Oui' : k === 'non' ? 'Non' : k === 'a demander' ? 'À demander' : k ? 'Autre' : 'Non renseigné' };
  const CA = { 'Validé': 'var(--s6)', 'OK': 'var(--s6)', 'Oui': 'var(--s6)', 'Non': 'var(--red)', 'En attente': 'var(--s3)', 'À soumettre': 'var(--s3)', 'À demander': 'var(--s3)', 'Retrait': 'var(--sS)', 'Autre': 'var(--s1)', 'Non renseigné': 'var(--sS)' };
  const COLS = ['En attente', 'OK', 'Non', 'Retrait'];
  const AC = { 'Approuvé': 'var(--s6)', 'Terminé': 'var(--s6)', 'Refusé': 'var(--red)', 'Demande de révision': 'var(--s3)', 'Non démarré': 'var(--sS)', 'Non renseigné': 'var(--sS)' };
  const ETATS = ['Non démarré', 'Demande de révision', 'Approuvé', 'Terminé', 'Refusé', 'Non renseigné'];
  // Statut commun aux deux types (vision « tous les médias »)
  const SC = ['En cours', 'Validé', 'Refusé', 'Retrait', 'Non renseigné'];
  const CS = { 'En cours': 'var(--s3)', 'Validé': 'var(--s6)', 'Refusé': 'var(--red)', 'Retrait': 'var(--sS)', 'Non renseigné': 'var(--sS)' };

  const cle = t => sansAcc(t).replace(/[#.]/g, '').trim();
  // Regroupe des libellés proches (« Santé publique France » / « Santé Publique France ») sous la variante la plus fréquente
  function grouper(listes) {
    const m = new Map();
    listes.forEach(l => l.forEach(v => { const k = cle(v); if (!k) return; const e = m.get(k) || { n: 0, var: {} }; e.n++; e.var[v] = (e.var[v] || 0) + 1; m.set(k, e) }));
    return [...m.values()].map(e => ({ l: Object.entries(e.var).sort((a, b) => b[1] - a[1])[0][0], n: e.n })).sort((a, b) => b.n - a.n);
  }
  const decoupe = t => String(t || '').split(/[,#;\/]/).map(s => s.trim().replace(/^-+|-+$/g, '').trim()).filter(s => s.length > 1);
  const cats = v => decoupe(v.cat || v.th);
  const edit = v => (v.ed || v.ed2 || '').trim();
  function fin(t) { const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(String(t || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : '' }

  // Affiches : état, autorisation, format
  const etat = a => a.st || 'Non renseigné';
  const aVal = a => a.st === 'Approuvé' || a.st === 'Terminé', aRef = a => a.st === 'Refusé', aEnc = a => a.st === 'Non démarré' || a.st === 'Demande de révision';
  const fmt = a => { const e = (a.n.split('.').pop() || '').toLowerCase(); return e === 'mp4' ? 'Affiche vidéo (MP4)' : e === 'pdf' ? 'PDF' : /^(jpe?g|png|webp|gif)$/.test(e) ? 'Image' : 'Autre' };

  async function charger() {
    ETAT = 'charge'; X.redessiner();
    try {
      const r = await X.lire();
      V = r.videos.map(v => Object.assign(v, { av: AVIS(v.avis), dc: DEC(v.dec), au: AUT(v.aut), fd: fin(v.fin) }));
      A = r.affiches.map(a => Object.assign(a, { au: AUT(a.aut) }));
      ETAT = 'ok'; LU = Date.now();
    } catch (e) { ERR = e.message || String(e); ETAT = 'err' }
    X.redessiner();
  }

  const annee = v => (v.dco || '').slice(0, 4), anA = a => (a.cr || '').slice(0, 4);
  const yN = new Date().getFullYear();
  // comme l'onglet Indicateurs : de la 1re année jusqu'à 2027 au moins ; les années à venir restent vides
  function annees() { const d = [...V.map(annee), ...A.map(anA)].filter(Boolean).map(Number); const y0 = d.length ? Math.min(...d) : yN, y1 = Math.max(2027, yN, ...d); const a = []; for (let k = y0; k <= y1; k++) a.push(String(k)); return a }
  const futur = y => +y > yN;
  const filtrees = () => V.filter(v => !F.an || annee(v) === F.an);
  const affiches = () => A.filter(a => !F.an || anA(a) === F.an);
  const per = () => F.an ? ' · ' + F.an : ' · toutes années';

  // ---------- trame commune aux trois visions (mêmes blocs, même ordre, mêmes couleurs) ----------
  // Couleur de la vision (bleu, vert, cyan) pour les volumes ; couleurs d'état fixes pour les statuts.
  const badge = vue => '<span class="edvb" style="--c:' + VUES[vue][1] + '">' + VUES[vue][0] + '</span>';
  const SCC = { 'Validé': 'var(--s6)', 'En cours': 'var(--s3)', 'Refusé': 'var(--red)', 'Retrait': 'var(--sS)', 'Non renseigné': 'var(--sS)' };
  const AUC = { 'Oui': 'var(--s6)', 'À demander': 'var(--s3)', 'Non': 'var(--red)', 'Autre': 'var(--sS)', 'Non renseigné': 'var(--sS)' };
  // Règle de couleur (identique dans les trois visions) : couleur de la vision = validé / positif ; gris = volume total ; ambre = en cours ; rouge = refusé
  const S_ = vue => Object.assign({}, SCC, { 'Validé': VUES[vue][1] }), U_ = vue => Object.assign({}, AUC, { 'Oui': VUES[vue][1] });
  const GRIS = 'var(--sS)';
  // Élément commun : une vidéo ou une affiche, avec date, statut, autorisation, éditeur et thèmes
  const itV = v => ({ t: 'v', o: v, d: v.dco || '', s: statV(v), au: v.au, ed: edit(v), th: cats(v) });
  const itA = a => ({ t: 'a', o: a, d: a.cr || '', s: statA(a), au: a.au, ed: a.ed || '', th: decoupe(a.cat) });
  const items = (vue, tous) => { const L = tous ? V : filtrees(), AA = tous ? A : affiches(); return [...(vue !== 'a' ? L.map(itV) : []), ...(vue !== 'v' ? AA.map(itA) : [])] };
  function bars(vue, t, rows, note) {
    const mx = Math.max(1, ...rows.map(r => r.n));
    return '<div class="pan ip"><h3>' + t + '</h3>' + (note ? '<p class="ednote">' + note + '</p>' : '') + '<div class="hb">' + (rows.length ? rows.map(r => { const k = r.k ? ' data-lk="' + esc(r.k) + '" class="edk" title="Voir les contenus concernés"' : ''; return '<span' + k + '>' + esc(r.l) + '</span><span' + (r.k ? ' data-lk="' + esc(r.k) + '"' : '') + ' class="tr' + (r.k ? ' edk' : '') + '"><i style="width:' + (r.n / mx * 100).toFixed(1) + '%;--c:' + (r.c || 'var(--s1)') + '"></i></span><b' + k + '>' + r.n + '</b>' }).join('') : '<span class="mute">Aucun contenu</span><span></span><b></b>') + '</div></div>';
  }
  const compte = (L, f, ordre, pre, C, def) => { const m = {}; L.forEach(v => { const k = f(v); m[k] = (m[k] || 0) + 1 }); return (ordre || Object.keys(m).sort((a, b) => m[b] - m[a])).filter(k => m[k]).map(k => ({ l: k, n: m[k], c: (C && C[k]) || def || 'var(--s1)', k: pre ? pre + k : '' })) };
  const raison = v => v.dc === 'Retrait' ? 'Retirée ensuite' : v.au === 'Non' ? 'Autorisation refusée' : v.au === 'À demander' ? 'Autorisation à demander' : v.dc === 'En attente' ? 'Décision en attente' : v.dc === 'Non' ? 'Décision finale négative' : 'Autre';
  const taille = () => { const W = Math.max(320, ($('#v-edito').clientWidth || 1000) - 36); return { W, WH: W > 1100 ? Math.floor((W - 12) / 2) - 34 : W - 34 } };
  const tx = (a, b) => a.map((n, i) => n != null && b[i] ? Math.round(n / b[i] * 100) : null);
  const graph = (vue, t, html, large) => '<div class="pan ip' + (large ? ' ewide' : '') + '"><h3>' + t + '</h3>' + html + '</div>';
  const NOMS = { c: ['médias', 'Médias'], v: ['vidéos', 'Vidéos'], a: ['affiches', 'Affiches'] };

  // 1. Tuiles : les 8 mêmes chiffres dans le même ordre pour chaque vision
  function kpis(vue) {
    const I = items(vue), n = I.length, c = VUES[vue][1], nm = NOMS[vue];
    const nb = s => I.filter(x => x.s === s).length, val = nb('Validé');
    const eds = grouper(I.map(x => x.ed ? [x.ed] : [])).length;
    const sous = vue === 'c' ? filtrees().length + ' vidéos · ' + affiches().length + ' affiches' : vue === 'v' ? new Set(filtrees().map(v => v.dco).filter(Boolean)).size + ' séances du comité' : 'dans la Bibliothèque Affiche';
    const k = [
      [nm[1] + (vue === 'v' ? ' examinées' : vue === 'a' ? ' déposées' : ''), n, sous, GRIS, 's:*'],
      ['Validés', val, vue === 'v' ? 'décision OK' : vue === 'a' ? 'approuvées ou terminées' : 'vidéos OK + affiches approuvées', c, 's:Validé'],
      ['Taux de validation', pc(val, n), 'validés / ' + nm[0], c, 's:Validé'],
      ['En cours', nb('En cours'), vue === 'v' ? 'décision en attente' : vue === 'a' ? 'non démarrées ou en révision' : 'en attente ou en révision', SCC['En cours'], 's:En cours'],
      ['Refusés', nb('Refusé'), vue === 'v' ? 'décision non' : vue === 'a' ? 'état refusé' : 'vidéos non + affiches refusées', SCC['Refusé'], 's:Refusé'],
      ['Retraits ou sans statut', nb('Retrait') + nb('Non renseigné'), nb('Retrait') + ' retraits · ' + nb('Non renseigné') + ' sans statut', SCC['Retrait'], 's:~'],
      ['Autorisations à demander', I.filter(x => x.au === 'À demander').length, 'auprès des éditeurs', AUC['À demander'], 'au:À demander'],
      ['Éditeurs', eds, 'éditeurs différents', GRIS, 's:*']];
    return '<div class="kpis">' + k.map(([l, v, s, cc, lk]) => '<button class="kpi" data-lk="' + esc(lk) + '" title="Voir les contenus concernés" style="--c:' + cc + '"><b>' + v + '</b><span>' + l + '<small>' + s + '</small></span></button>').join('') + '</div>';
  }

  // 2. Évolutions : les 3 mêmes graphiques pour chaque vision
  function evolutions(vue) {
    const { W, WH } = taille(), ans = annees(), cur = F.an ? ans.indexOf(F.an) : -1, c = VUES[vue][1], I = items(vue, true), nm = NOMS[vue];
    const debut = vue === 'a' ? (A.map(anA).filter(Boolean).sort()[0] || '9999') : '0'; // affiches : pas de point avant la création de la bibliothèque
    const serie = f => ans.map(y => futur(y) || y < debut ? null : I.filter(x => x.d.startsWith(y) && f(x)).length);
    const tot = serie(() => true), val = serie(x => x.s === 'Validé'), ref = serie(x => x.s === 'Refusé'), enc = serie(x => x.s === 'En cours');
    const mois = []; if (F.an) for (let m = 1; m <= 12; m++) mois.push(F.an + '-' + String(m).padStart(2, '0')); else { const d = new Date(); for (let k = 11; k >= 0; k--) { const x = new Date(d.getFullYear(), d.getMonth() - k, 1); mois.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')) } }
    const lm = m => ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'][+m.slice(5) - 1] + (F.an ? '' : ' ' + m.slice(2, 4));
    const parMois = f => mois.map(m => I.filter(x => x.d.startsWith(m) && f(x)).length);
    return graph(vue, nm[0] + ' par année', X.gLines(ans, [{ l: nm[1], v: tot, c: GRIS }, { l: 'Validés', v: val, c }, { l: 'En cours', v: enc, c: SCC['En cours'] }, { l: 'Refusés', v: ref, c: SCC['Refusé'] }], { w: WH, cur })) +
      graph(vue, 'taux par année (%)', X.gLines(ans, [{ l: 'Validés / ' + nm[0], v: tx(val, tot), c }, { l: 'Refusés / ' + nm[0], v: tx(ref, tot), c: SCC['Refusé'] }], { w: WH, cur })) +
      graph(vue, (F.an ? nm[0] + ' par mois en ' + F.an : nm[0] + ' des 12 derniers mois') + ' <span class="mute">(' + (vue === 'v' ? 'mois du comité' : vue === 'a' ? 'mois du dépôt' : 'vidéo : mois du comité · affiche : mois du dépôt') + ')</span>', X.gBars(mois.map(lm), [{ l: nm[1], v: parMois(() => true), c: GRIS }, { l: 'Validés', v: parMois(x => x.s === 'Validé'), c }], { w: W - 34, lab: true }), true);
  }

  // 3. Détail : les 5 mêmes blocs pour chaque vision, puis les blocs propres à la vision
  function detail(vue) {
    const I = items(vue), c = VUES[vue][1], nm = NOMS[vue];
    const parAn = {}; I.forEach(x => { const y = x.d.slice(0, 4) || 'Sans date'; parAn[y] = (parAn[y] || 0) + 1 });
    let h = bars(vue, 'statut', compte(I, x => x.s, ['Validé', 'En cours', 'Refusé', 'Retrait', 'Non renseigné'], 's:', S_(vue))) +
      bars(vue, 'autorisations des éditeurs', compte(I, x => x.au, ['Oui', 'À demander', 'Non', 'Autre', 'Non renseigné'], 'au:', U_(vue))) +
      bars(vue, nm[0] + ' par année', Object.keys(parAn).sort().map(y => ({ l: y, n: parAn[y], c, k: 'y:' + y }))) +
      bars(vue, 'principaux éditeurs', grouper(I.map(x => x.ed ? [x.ed] : [])).slice(0, 10).map(r => Object.assign(r, { c, k: 'ed:' + r.l }))) +
      bars(vue, 'thèmes les plus traités', grouper(I.map(x => x.th)).slice(0, 10).map(r => Object.assign(r, { c, k: 'th:' + r.l })));
    if (vue === 'c') h += bars('c', 'répartition par type', [{ l: 'Vidéos', n: filtrees().length, c: TV, k: 'type:v' }, { l: 'Affiches', n: affiches().length, c: TA, k: 'type:a' }]);
    if (vue === 'v') {
      const L = filtrees(), ecart = L.filter(v => v.av === 'Validé' && v.dc !== 'OK');
      const auj = new Date().toISOString().slice(0, 10), dans6 = new Date(Date.now() + 183 * 864e5).toISOString().slice(0, 10);
      const droits = L.filter(v => v.dc === 'OK' && v.fd && v.fd >= auj && v.fd <= dans6).sort((a, b) => a.fd.localeCompare(b.fd));
      h += bars('v', 'avis du comité', compte(L, v => v.av, ['Validé', 'Non', 'À soumettre', 'Non renseigné'], 'avis:', { 'Validé': c, 'Non': SCC['Refusé'], 'À soumettre': SCC['En cours'], 'Non renseigné': SCC['Non renseigné'] })) +
        bars('v', 'écart entre avis du comité et décision finale', compte(ecart, raison, null, 'ec:', null, c), ecart.length + ' vidéos à l\'avis favorable sans décision OK, par motif') +
        bars('v', 'mises en ligne VPS', [{ l: 'Mises en ligne', n: L.filter(v => v.mel).length, c, k: 'mel:' }]) +
        '<div class="pan ip"><h3>droits qui expirent dans les 6 mois</h3>' + (droits.length ? '<div class="edl">' + droits.slice(0, 12).map(v => '<button class="lk" data-ev="' + v.i + '">' + esc(X.fr(v.fd)) + ' · ' + esc(v.lib || v.t) + '</button>').join('') + '</div>' : '<p class="ednote">Aucune vidéo OK dont les droits expirent d\'ici 6 mois.</p>') + '</div>';
    }
    if (vue === 'a') h += bars('a', 'formats', compte(affiches(), fmt, null, 'fmt:', null, c)) + bars('a', 'état détaillé', compte(affiches(), etat, ETATS, 'etat:', Object.assign({}, AC, { 'Approuvé': c, 'Terminé': c })));
    return h;
  }

  const statV = v => v.dc === 'OK' ? 'Validé' : v.dc === 'Non' ? 'Refusé' : v.dc === 'En attente' ? 'En cours' : v.dc === 'Retrait' ? 'Retrait' : 'Non renseigné';
  const statA = a => aVal(a) ? 'Validé' : aRef(a) ? 'Refusé' : aEnc(a) ? 'En cours' : 'Non renseigné';
  const carteV = v => '<button class="card edc" data-ev="' + v.i + '" style="--c:' + CA[v.dc] + '"><span class="edtype v">Vidéo' + (v.t ? ' · ' + esc(v.t) : '') + '</span><b>' + esc(v.lib || v.t) + '</b><div class="m">' + esc([edit(v), cats(v).slice(0, 2).join(', ')].filter(Boolean).join(' · ')) + '</div><div class="r">' + (v.dco ? 'Comité du ' + esc(X.fr(v.dco)) : 'Sans date de comité') + ' · décision ' + esc(v.dc.toLowerCase()) + '</div></button>';
  const carteA = a => { const ext = (a.n.split('.').pop() || '').toUpperCase(); return '<a class="card edc" target="_blank" rel="noopener" href="' + esc(sur(a.url)) + '" style="--c:' + (AC[etat(a)] || TA) + '"><span class="edtype a">' + (ext === 'MP4' ? 'Affiche vidéo' : 'Affiche') + ' · ' + esc(ext) + '</span><b>' + esc(a.t || a.n.replace(/\.[^.]+$/, '')) + '</b><div class="m">' + esc([a.ed, a.cat].filter(Boolean).join(' · ')) + '</div><div class="r">Déposée le ' + esc(X.fr(a.cr)) + ' · ' + esc(etat(a).toLowerCase()) + '</div></a>' };
  const chercheV = (v, q) => !q.length || q.every(w => sansAcc([v.t, v.lib, edit(v), v.cat, v.th, v.mc, v.com].join(' ')).includes(w));
  const chercheA = (a, q) => !q.length || q.every(w => sansAcc([a.t, a.n, a.ed, a.cat].join(' ')).includes(w));

  // ---------- tableau de bord ----------
  function tableau(L) {
    const q = sansAcc(F.q).split(' ').filter(Boolean);
    if (F.type === 'tout') {
      // tous les médias : vidéos et affiches mêlées, du plus récent au plus ancien, rangées par statut commun
      const R = [...L.filter(v => chercheV(v, q)).map(v => ({ d: v.dco || '', s: statV(v), h: carteV(v) })), ...affiches().filter(a => chercheA(a, q)).map(a => ({ d: a.cr || '', s: statA(a), h: carteA(a) }))];
      const cols = SC.filter(c => R.some(x => x.s === c));
      return '<div class="kb edkb" style="grid-template-columns:repeat(' + Math.max(1, cols.length) + ',minmax(0,1fr))">' + cols.map(c => { const C = R.filter(x => x.s === c).sort((a, b) => b.d.localeCompare(a.d));
        return '<div class="col" style="--c:' + CS[c] + '"><h4>' + c + ' <span class="mute">' + C.length + '</span></h4>' + C.slice(0, 40).map(x => x.h).join('') + (C.length > 40 ? '<p class="ednote">40 plus récents sur ' + C.length + '</p>' : '') + '</div>' }).join('') + '</div>';
    }
    if (F.type === 'affiche') {
      const R = affiches().filter(a => !q.length || q.every(w => sansAcc([a.t, a.n, a.ed, a.cat].join(' ')).includes(w)));
      const cols = ETATS.filter(c => R.some(a => etat(a) === c));
      return '<div class="kb edkb aff" style="grid-template-columns:repeat(' + Math.max(1, cols.length) + ',minmax(0,1fr))">' + cols.map(c => { const C = R.filter(a => etat(a) === c).sort((a, b) => String(b.cr).localeCompare(String(a.cr)));
        return '<div class="col" style="--c:' + (AC[c] || TA) + '"><h4>' + esc(c) + ' <span class="mute">' + C.length + '</span></h4>' + C.slice(0, 40).map(a => { const ext = (a.n.split('.').pop() || '').toUpperCase();
          return '<a class="card edc" target="_blank" rel="noopener" href="' + esc(sur(a.url)) + '" style="--c:' + (AC[c] || TA) + '"><span class="edtype a">' + (ext === 'MP4' ? 'Affiche vidéo' : 'Affiche') + ' · ' + esc(ext) + '</span><b>' + esc(a.t || a.n.replace(/\.[^.]+$/, '')) + '</b><div class="m">' + esc([a.ed, a.cat].filter(Boolean).join(' · ')) + '</div><div class="r">Déposée le ' + esc(X.fr(a.cr)) + '</div></a>' }).join('') +
          (C.length > 40 ? '<p class="ednote">40 plus récentes sur ' + C.length + '</p>' : '') + '</div>' }).join('') + '</div>';
    }
    const R = L.filter(v => (!F.dec || v.dc === F.dec) && (!q.length || q.every(w => sansAcc([v.t, v.lib, edit(v), v.cat, v.th, v.mc, v.com].join(' ')).includes(w))));
    const tri = (a, b) => String(b.dco).localeCompare(String(a.dco)) || b.num - a.num;
    return '<div class="kb edkb">' + COLS.map(c => { const C = R.filter(v => v.dc === c).sort(tri);
      return '<div class="col" style="--c:' + CA[c] + '"><h4>' + c + ' <span class="mute">' + C.length + '</span></h4>' + C.slice(0, 40).map(v =>
        '<button class="card edc" data-ev="' + v.i + '" style="--c:' + CA[v.dc] + '"><span class="edtype v">Vidéo' + (v.t ? ' · ' + esc(v.t) : '') + '</span><b>' + esc(v.lib || v.t) + '</b><div class="m">' + esc([edit(v), cats(v).slice(0, 2).join(', ')].filter(Boolean).join(' · ')) + '</div><div class="r">' + (v.dco ? 'Comité du ' + esc(X.fr(v.dco)) : 'Sans date de comité') + ' · avis ' + esc(v.av.toLowerCase()) + '</div></button>').join('') +
        (C.length > 40 ? '<p class="ednote">40 plus récentes sur ' + C.length + '</p>' : '') + '</div>' }).join('') + '</div>';
  }

  // ---------- traçabilité : contenus derrière un chiffre ----------
  function selection(k) {
    const i = k.indexOf(':'), t = k.slice(0, i), x = k.slice(i + 1), vue = F.vue, I = items(vue), p = per(), nm = NOMS[vue][1];
    const out = (ti, rg, f) => { const R = I.filter(f); return { ti: nm + ' · ' + ti + p, rg, v: R.filter(y => y.t === 'v').map(y => y.o), a: R.filter(y => y.t === 'a').map(y => y.o) } };
    const RG = vue === 'c' ? 'Vidéos de TB COMITE-EDITORIAL et affiches de la Bibliothèque Affiche.' : vue === 'v' ? 'Vidéos de TB COMITE-EDITORIAL.' : 'Affiches de la Bibliothèque Affiche.';
    if (t === 's') return x === '*' ? out('tous', RG, () => true) : x === '~' ? out('retraits ou sans statut', RG, y => y.s === 'Retrait' || y.s === 'Non renseigné') : out('statut ' + x.toLowerCase(), RG + ' Vidéo : décision (OK, en attente, non, retrait) ; affiche : état (approuvé ou terminé, non démarré ou en révision, refusé).', y => y.s === x);
    if (t === 'au') return out('autorisation : ' + x, RG + ' Champ « Autorisations ».', y => y.au === x);
    if (t === 'y') return out('année ' + x, RG + ' Année du comité (vidéo) ou du dépôt (affiche).', y => (y.d.slice(0, 4) || 'Sans date') === x);
    if (t === 'ed') return out('éditeur : ' + x, RG + ' Variantes d\'écriture regroupées.', y => cle(y.ed) === cle(x));
    if (t === 'th') return out('thème : ' + x, RG + ' Variantes d\'écriture regroupées.', y => y.th.some(c => cle(c) === cle(x)));
    if (t === 'type') return out(x === 'v' ? 'vidéos' : 'affiches', RG, y => y.t === x);
    const L = filtrees(), AA = affiches();
    if (t === 'avis') return { ti: 'Vidéos · avis du comité : ' + x + p, rg: 'Champ « Avis » (variantes de casse regroupées).', v: L.filter(v => v.av === x) };
    if (t === 'ec') return { ti: 'Vidéos à l\'avis favorable sans décision OK : ' + x + p, rg: 'Avis = VALIDE et DECISIONS différent de OK, classées par motif.', v: L.filter(v => v.av === 'Validé' && v.dc !== 'OK' && raison(v) === x) };
    if (t === 'mel') return { ti: 'Vidéos mises en ligne VPS' + p, rg: 'Vidéos avec une date « VPS Mise en ligne ».', v: L.filter(v => v.mel) };
    if (t === 'fmt') return { ti: 'Affiches · format : ' + x + p, rg: 'Extension du fichier.', a: AA.filter(a => fmt(a) === x) };
    if (t === 'etat') return { ti: 'Affiches · état : ' + x + p, rg: 'Champ « État » de la Bibliothèque Affiche.', a: AA.filter(a => etat(a) === x) };
    return null;
  }
  function panneauListe(s) {
    const tri = (a, b) => String(b.dco).localeCompare(String(a.dco)) || b.num - a.num;
    const rv = (s.v || []).slice().sort(tri).map(v => '<button class="edr" data-ev="' + v.i + '"><span class="d">' + esc(v.dco ? X.fr(v.dco) : '—') + '</span><span class="n"><span class="edtype v">Vidéo</span> ' + esc(v.lib || v.t) + '<small>' + esc([v.t, edit(v)].filter(Boolean).join(' · ')) + '</small></span><span class="tag" style="--c:' + CA[v.dc] + '">' + esc(v.dc) + '</span></button>');
    const ra = (s.a || []).slice().sort((a, b) => String(b.cr).localeCompare(String(a.cr))).map(a => '<a class="edr" target="_blank" rel="noopener" href="' + esc(sur(a.url)) + '"><span class="d">' + esc(X.fr(a.cr)) + '</span><span class="n"><span class="edtype a">Affiche</span> ' + esc(a.t || a.n) + '<small>' + esc([a.ed, fmt(a)].filter(Boolean).join(' · ')) + '</small></span><span class="tag" style="--c:' + (AC[etat(a)] || TA) + '">' + esc(etat(a)) + '</span></a>');
    const n = rv.length + ra.length, both = rv.length && ra.length;
    return '<div class="edf"><div class="edfh"><h3>' + esc(s.ti) + ' <span class="mute">' + n + '</span></h3><button class="btn" id="edclose">Fermer</button></div><p class="ednote">' + esc(s.rg) + ' Un clic ouvre la fiche de la vidéo ou le fichier de l\'affiche.</p>' +
      (both ? '<p class="ednote">' + rv.length + ' vidéos · ' + ra.length + ' affiches</p>' : '') + '<div class="edrs">' + ([...rv, ...ra].join('') || '<p class="ednote">Aucun contenu.</p>') + '</div></div>';
  }

  function ficheContenu(v) {
    const L = [['Référence', v.t], ['Éditeur', edit(v)], ['Catégories', v.cat], ['Thème', v.th], ['Mots clefs', v.mc], ['Année de production', v.an],
      ['Comité du', v.dco ? X.fr(v.dco) : ''], ['Avis du comité', v.av], ['Autorisation', v.au + (v.aut && AUT(v.aut) === 'Autre' ? ' (' + v.aut + ')' : '')], ['Décision', v.dc],
      ['Fin des droits', v.fin], ['Mise en ligne VPS', v.mel ? X.fr(v.mel) : ''], ['Son · sous-titres · LSF', [v.son, v.st, v.lsf].filter(Boolean).join(' · ')], ['Public sensible', v.sens], ['Commentaire', v.com]];
    const liens = [sur(v.lien), sur(v.url)].filter(Boolean);
    return '<div class="edf" style="--c:' + CA[v.dc] + '"><div class="edfh"><h3><span class="edtype v">Vidéo</span> ' + esc(v.lib || v.t) + '</h3><span>' + (LST ? '<button class="btn" id="edback">← Liste</button> ' : '') + '<button class="btn" id="edclose">Fermer</button></span></div>' +
      '<div class="edst"><span class="tag" style="--c:' + CA[v.av] + '">Avis : ' + esc(v.av) + '</span><span class="tag" style="--c:' + CA[v.dc] + '">Décision : ' + esc(v.dc) + '</span><span class="tag" style="--c:' + CA[v.au] + '">Autorisation : ' + esc(v.au) + '</span></div>' +
      '<div class="edkv">' + L.filter(([, x]) => x && x !== 'Non renseigné').map(([k, x]) => '<span>' + k + '</span><span>' + esc(x) + '</span>').join('') + '</div>' +
      '<div class="go">' + liens.map((u, k) => '<a class="btn" target="_blank" rel="noopener" href="' + esc(u) + '">' + (k ? 'Lien ↗' : 'Voir la vidéo ↗') + '</a>').join(' ') + (sur(v.web) ? ' <a class="btn" target="_blank" rel="noopener" href="' + esc(v.web) + '">Ouvrir dans la liste ↗</a>' : '') + '</div>' +
      '<p class="ednote">Lecture seule : toute modification se fait dans TB COMITE-EDITORIAL.</p></div>';
  }

  function afficher() {
    const el = $('#v-edito'); if (!el) return;
    if (ETAT === 'vide' || (ETAT === 'ok' && Date.now() - LU > 15 * 60e3)) { charger(); return }
    if (ETAT === 'charge') { el.innerHTML = '<div class="ind"><h2 class="ih">Contenus</h2><p class="ednote" style="padding:0 18px">Chargement des contenus…</p></div>'; return }
    if (ETAT === 'err') { el.innerHTML = '<div class="ind"><h2 class="ih">Contenus</h2><p class="ednote" style="padding:0 18px">Contenus illisibles : ' + esc(ERR) + '</p></div>'; return }
    const L = filtrees(), AA = affiches(), ans = annees(), vu = F.vue;
    const v = SEL && V.find(x => x.i === SEL);
    const tete = '<h2 class="ih">' + (PAGE === 'ind' ? 'Indicateurs des contenus' : 'Suivi des contenus') + ' <span class="mute">vidéos du comité éditorial et affiches · lecture seule · lu en direct dans SharePoint à ' + new Date(LU).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</span> <button class="lk" id="edmaj">Actualiser</button></h2>';
    const annees_ = '<div class="segb" id="edan"><button data-an="" aria-pressed="' + !F.an + '">Toutes années</button>' + ans.map(y => '<button data-an="' + y + '" aria-pressed="' + (F.an === y) + '">' + y + '</button>').join('') + '</div>';
    const fiche = v ? '<div class="edov" id="edov">' + ficheContenu(v) + '</div>' : LST ? '<div class="edov" id="edov">' + panneauListe(LST) + '</div>' : '';
    if (PAGE === 'suivi') {
      el.innerHTML = '<div class="ind">' + tete + '<div class="edsticky"><div class="edtabs ed3"><button data-ty="tout" style="--tc:' + TC + '" aria-pressed="' + (F.type === 'tout') + '"><b>' + (L.length + AA.length) + '</b>Tous les médias<small>vidéos et affiches · par statut</small></button><button data-ty="video" class="v" aria-pressed="' + (F.type === 'video') + '"><b>' + L.length + '</b>Vidéos<small>classées par décision du comité</small></button><button data-ty="affiche" class="a" aria-pressed="' + (F.type === 'affiche') + '"><b>' + AA.length + '</b>Affiches<small>classées par état</small></button></div>' +
        '<div class="bar edbar">' + annees_ + (F.type === 'video' ? '<div class="segb" id="eddec"><button data-dec="" aria-pressed="' + !F.dec + '">Toutes décisions</button>' + COLS.map(c => '<button data-dec="' + c + '" aria-pressed="' + (F.dec === c) + '">' + c + '</button>').join('') + '</div>' : '') +
        '<input id="edq" type="search" placeholder="' + (F.type === 'video' ? 'Rechercher une vidéo (titre, éditeur, thème, mot clef)' : F.type === 'affiche' ? 'Rechercher une affiche (titre, éditeur, catégorie)' : 'Rechercher un média (titre, éditeur, thème)') + '" value="' + esc(F.q) + '"></div></div>' +
        '<div id="edtab">' + tableau(L) + '</div></div>' + fiche;
      return;
    }
    const K = kpis(vu), E = evolutions(vu), D = detail(vu);
    el.innerHTML = '<div class="ind edvis" style="--vc:' + VUES[vu][1] + '">' + tete +
      '<div class="edsticky"><div class="edtabs ed3">' + Object.entries(VUES).map(([k, [l, c]]) => '<button data-vue="' + k + '" style="--tc:' + c + '" aria-pressed="' + (vu === k) + '"><b>' + (k === 'v' ? L.length : k === 'a' ? AA.length : L.length + AA.length) + '</b>' + l + '<small>' + (k === 'v' ? 'examinées par le comité éditorial' : k === 'a' ? 'Bibliothèque Affiche' : 'vidéos et affiches') + '</small></button>').join('') + '</div>' +
      '<div class="bar edbar">' + annees_ + '<span class="ednote">Année : du comité pour une vidéo, du dépôt pour une affiche.</span></div></div>' +
      K + '<h2 class="ih">Évolutions ' + badge(vu) + '</h2><div class="edev">' + E + '</div>' + '<h2 class="ih">Détail ' + badge(vu) + '</h2><div class="igrid">' + D + '</div>' +
      '<p class="ednote" style="padding:0 18px">Le suivi contenu par contenu (vidéos par décision, affiches par état) est dans « Suivi des contenus ».</p></div>' + fiche;
  }

  function init(ctx) {
    X = ctx;
    const el = $('#v-edito');
    el.addEventListener('click', e => {
      if (e.target.id === 'edmaj') { charger(); return }
      const b = e.target.closest('[data-an],[data-vue],[data-ty],[data-dec],[data-ev],[data-lk],#edclose,#edback,#edov');
      if (!b) return;
      if (b.id === 'edov' && e.target !== b) return;
      if (b.dataset.an !== undefined) F.an = b.dataset.an;
      else if (b.dataset.vue) { F.vue = b.dataset.vue; F.type = F.vue === 'a' ? 'affiche' : F.vue === 'v' ? 'video' : 'tout' }
      else if (b.dataset.ty) { F.type = b.dataset.ty; F.vue = F.type === 'affiche' ? 'a' : F.type === 'video' ? 'v' : 'c' }
      else if (b.dataset.dec !== undefined) F.dec = b.dataset.dec;
      else if (b.dataset.ev) SEL = +b.dataset.ev;
      else if (b.dataset.lk) { LST = selection(b.dataset.lk); SEL = null }
      else if (b.id === 'edback') SEL = null;
      else { SEL = null; LST = null }
      // changement d'onglet ou d'année : on reste exactement au même endroit de la page
      const garde = b.dataset.vue || b.dataset.ty || b.dataset.an !== undefined;
      const pos = [];
      if (garde) for (let n = el; n; n = n.parentElement) if (n.scrollTop) pos.push([n, n.scrollTop]);
      const sy = scrollY;
      afficher();
      if (garde) { pos.forEach(([n, t]) => { n.scrollTop = t }); if (sy) scrollTo(0, sy) }
    });
    el.addEventListener('input', e => { if (e.target.id !== 'edq') return; F.q = e.target.value; const t = $('#edtab'); if (t) t.innerHTML = tableau(filtrees()) });
    addEventListener('keydown', e => { if (e.key === 'Escape' && (SEL || LST)) { if (SEL && LST) SEL = null; else { SEL = null; LST = null } afficher() } });
  }

  // page affichée (indicateurs ou suivi) et retour à l'accueil de l'axe (bouton maison)
  const page = p => { if (p !== PAGE) { PAGE = p; SEL = null; LST = null } };
  const accueil = () => { Object.assign(F, { an: '', q: '', dec: '', type: 'tout', vue: 'c' }); SEL = null; LST = null };
  window.EDITO = { init, afficher, page, accueil };
})();
