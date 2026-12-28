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

  // ---------- briques communes ----------
  const badge = vue => '<span class="edvb" style="--c:' + VUES[vue][1] + '">' + VUES[vue][0] + '</span>';
  function bars(vue, t, rows, note) {
    const mx = Math.max(1, ...rows.map(r => r.n));
    return '<div class="pan ip"><h3>' + badge(vue) + t + '</h3>' + (note ? '<p class="ednote">' + note + '</p>' : '') + '<div class="hb">' + (rows.length ? rows.map(r => { const k = r.k ? ' data-lk="' + esc(r.k) + '" class="edk" title="Voir les contenus concernés"' : ''; return '<span' + k + '>' + esc(r.l) + '</span><span' + (r.k ? ' data-lk="' + esc(r.k) + '"' : '') + ' class="tr' + (r.k ? ' edk' : '') + '"><i style="width:' + (r.n / mx * 100).toFixed(1) + '%;--c:' + (r.c || 'var(--s1)') + '"></i></span><b' + k + '>' + r.n + '</b>' }).join('') : '<span class="mute">Aucun contenu</span><span></span><b></b>') + '</div></div>';
  }
  const compte = (L, f, ordre, pre, C) => { const m = {}; L.forEach(v => { const k = f(v); m[k] = (m[k] || 0) + 1 }); return (ordre || Object.keys(m).sort((a, b) => m[b] - m[a])).filter(k => m[k]).map(k => ({ l: k, n: m[k], c: (C || CA)[k] || 'var(--s1)', k: pre ? pre + k : '' })) };
  const raison = v => v.dc === 'Retrait' ? 'Retirée ensuite' : v.au === 'Non' ? 'Autorisation refusée' : v.au === 'À demander' ? 'Autorisation à demander' : v.dc === 'En attente' ? 'Décision en attente' : v.dc === 'Non' ? 'Décision finale négative' : 'Autre';
  const tuiles = (vue, k) => '<div class="kpis">' + k.map(([l, n, s, c, lk]) => '<button class="kpi" data-lk="' + esc(lk) + '" title="Voir les contenus concernés" style="--c:' + c + '"><b>' + n + '</b><span>' + badge(vue) + l + '<small>' + s + '</small></span></button>').join('') + '</div>';
  const taille = () => { const W = Math.max(320, ($('#v-edito').clientWidth || 1000) - 36); return { W, WH: W > 1100 ? Math.floor((W - 12) / 2) - 34 : W - 34 } };
  const tx = (a, b) => a.map((n, i) => n != null && b[i] ? Math.round(n / b[i] * 100) : null);
  const a0 = () => A.map(anA).filter(Boolean).sort()[0] || '9999';
  const serieV = (ans, f) => ans.map(y => futur(y) ? null : V.filter(v => annee(v) === y && f(v)).length);
  const serieA = (ans, f) => ans.map(y => futur(y) || y < a0() ? null : A.filter(a => anA(a) === y && f(a)).length); // avant la création de la bibliothèque : pas de point
  const somme = (a, b) => a.map((n, i) => n == null && b[i] == null ? null : (n || 0) + (b[i] || 0));
  const graph = (vue, t, html, large) => '<div class="pan ip' + (large ? ' ewide' : '') + '"><h3>' + badge(vue) + t + '</h3>' + html + '</div>';

  // ---------- vision Vidéos ----------
  function kpisV(L) {
    const seances = new Set(L.map(v => v.dco).filter(Boolean)).size, val = L.filter(v => v.av === 'Validé').length, ok = L.filter(v => v.dc === 'OK').length;
    return tuiles('v', [
      ['Vidéos examinées', L.length, seances + ' séances du comité', TV, 'k:tout'],
      ['Avis favorables', val, pc(val, L.length) + ' des vidéos examinées', 'var(--s6)', 'avis:Validé'],
      ['Décisions OK', ok, pc(ok, L.length) + ' · validées et diffusables', 'var(--s2)', 'dec:OK'],
      ['En attente', L.filter(v => v.dc === 'En attente').length, 'décision non arrêtée', 'var(--s3)', 'dec:En attente'],
      ['Mises en ligne VPS', L.filter(v => v.mel).length, 'date de mise en ligne renseignée', TA, 'k:mel'],
      ['Autorisations à demander', L.filter(v => v.au === 'À demander').length, 'auprès des éditeurs', 'var(--s3)', 'aut:À demander'],
      ['Refusées', L.filter(v => v.dc === 'Non').length, 'décision finale négative', 'var(--red)', 'dec:Non'],
      ['Retraits', L.filter(v => v.dc === 'Retrait').length, 'vidéos retirées', 'var(--sS)', 'dec:Retrait']]);
  }
  function evoV() {
    const { W, WH } = taille(), ans = annees(), cur = F.an ? ans.indexOf(F.an) : -1;
    const exa = serieV(ans, () => true), fav = serieV(ans, v => v.av === 'Validé'), ok = serieV(ans, v => v.dc === 'OK');
    const mel = ans.map(y => futur(y) ? null : V.filter(v => (v.mel || '').startsWith(y)).length);
    const se = [...new Set(V.map(v => v.dco).filter(d => d && (!F.an || d.startsWith(F.an))))].sort(), ses = F.an ? se : se.slice(-12);
    const lab = d => d.slice(8, 10) + '/' + d.slice(5, 7) + (F.an ? '' : '/' + d.slice(2, 4));
    return graph('v', 'par année de comité', X.gLines(ans, [{ l: 'Vidéos examinées', v: exa, c: TV }, { l: 'Avis favorables', v: fav, c: TC }, { l: 'Décisions OK', v: ok, c: 'var(--s3)' }, { l: 'Mises en ligne VPS', v: mel, c: TA }], { w: WH, cur })) +
      graph('v', 'taux de validation par année (%)', X.gLines(ans, [{ l: 'Avis favorables / examinées', v: tx(fav, exa), c: TC }, { l: 'Décisions OK / examinées', v: tx(ok, exa), c: 'var(--s3)' }], { w: WH, cur })) +
      graph('v', F.an ? 'séances du comité en ' + F.an : '12 dernières séances du comité', ses.length ? X.gBars(ses.map(lab), [
        { l: 'Vidéos examinées', v: ses.map(d => V.filter(v => v.dco === d).length), c: TV },
        { l: 'Avis favorables', v: ses.map(d => V.filter(v => v.dco === d && v.av === 'Validé').length), c: TC },
        { l: 'Décisions OK', v: ses.map(d => V.filter(v => v.dco === d && v.dc === 'OK').length), c: 'var(--s3)' }], { w: W - 34, lab: ses.length <= 14 }) : '<p class="ednote">' + (F.an && futur(F.an) ? 'Aucune séance pour l\'instant en ' + F.an + '.' : 'Aucune séance datée.') + '</p>', true);
  }
  function detailV(L) {
    const ecart = L.filter(v => v.av === 'Validé' && v.dc !== 'OK');
    const parAn = {}; L.forEach(v => { const y = annee(v) || '?'; parAn[y] = parAn[y] || { n: 0, ok: 0 }; parAn[y].n++; if (v.dc === 'OK') parAn[y].ok++ });
    const auj = new Date().toISOString().slice(0, 10), dans6 = new Date(Date.now() + 183 * 864e5).toISOString().slice(0, 10);
    const droits = L.filter(v => v.dc === 'OK' && v.fd && v.fd >= auj && v.fd <= dans6).sort((a, b) => a.fd.localeCompare(b.fd));
    return bars('v', 'avis du comité', compte(L, v => v.av, ['Validé', 'Non', 'À soumettre', 'Non renseigné'], 'avis:')) +
      bars('v', 'décision finale', compte(L, v => v.dc, ['OK', 'En attente', 'Non', 'Retrait', 'Non renseigné'], 'dec:')) +
      bars('v', 'écart entre avis du comité et décision finale', compte(ecart, raison, null, 'ec:'), ecart.length + ' vidéos à l\'avis favorable sans décision OK, par motif') +
      bars('v', 'autorisations des éditeurs', compte(L, v => v.au, ['Oui', 'À demander', 'Non', 'Autre', 'Non renseigné'], 'aut:')) +
      bars('v', 'examinées par année de comité', Object.keys(parAn).sort().map(y => ({ l: (y === '?' ? 'Sans date' : y) + ' · ' + parAn[y].ok + ' OK', n: parAn[y].n, c: TV, k: 'an:' + y }))) +
      bars('v', 'principaux éditeurs', grouper(L.map(v => edit(v) ? [edit(v)] : [])).slice(0, 10).map(r => Object.assign(r, { c: TV, k: 'ed:' + r.l }))) +
      bars('v', 'thèmes les plus traités', grouper(L.map(cats)).slice(0, 10).map(r => Object.assign(r, { c: TC, k: 'th:' + r.l }))) +
      '<div class="pan ip"><h3>' + badge('v') + 'droits qui expirent dans les 6 mois</h3>' + (droits.length ? '<div class="edl">' + droits.slice(0, 12).map(v => '<button class="lk" data-ev="' + v.i + '">' + esc(X.fr(v.fd)) + ' · ' + esc(v.lib || v.t) + '</button>').join('') + '</div>' : '<p class="ednote">Aucune vidéo OK dont les droits expirent d\'ici 6 mois.</p>') + '</div>';
  }

  // ---------- vision Affiches ----------
  function kpisA(AA) {
    const val = AA.filter(aVal).length;
    return tuiles('a', [
      ['Affiches déposées', AA.length, F.an ? 'déposées en ' + F.an : 'dans la Bibliothèque Affiche', TA, 'aff:tout'],
      ['Approuvées', val, pc(val, AA.length) + ' des affiches (approuvé ou terminé)', 'var(--s6)', 'aval:'],
      ['Refusées', AA.filter(aRef).length, pc(AA.filter(aRef).length, AA.length) + ' des affiches', 'var(--red)', 'aref:'],
      ['En cours', AA.filter(aEnc).length, 'non démarrées ou en révision', 'var(--s3)', 'aenc:'],
      ['État non renseigné', AA.filter(a => !a.st).length, 'à compléter dans la bibliothèque', 'var(--sS)', 'affst:Non renseigné'],
      ['Affiches vidéo', AA.filter(a => fmt(a).startsWith('Affiche vidéo')).length, 'format MP4', TV, 'afmt:Affiche vidéo (MP4)'],
      ['Autorisations à demander', AA.filter(a => a.au === 'À demander').length, 'auprès des éditeurs', 'var(--s3)', 'aaut:À demander'],
      ['Éditeurs', grouper(AA.map(a => a.ed ? [a.ed] : [])).length, 'éditeurs différents', TC, 'aff:tout']]);
  }
  function evoA() {
    const { W, WH } = taille(), ans = annees(), cur = F.an ? ans.indexOf(F.an) : -1;
    const dep = serieA(ans, () => true), val = serieA(ans, aVal), ref = serieA(ans, aRef);
    const mois = []; if (F.an) for (let m = 1; m <= 12; m++) mois.push(F.an + '-' + String(m).padStart(2, '0')); else { const d = new Date(); for (let k = 11; k >= 0; k--) { const x = new Date(d.getFullYear(), d.getMonth() - k, 1); mois.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')) } }
    const lm = m => ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'][+m.slice(5) - 1] + (F.an ? '' : ' ' + m.slice(2, 4));
    return graph('a', 'par année de dépôt (bibliothèque depuis ' + (a0() === '9999' ? '—' : a0()) + ')', X.gLines(ans, [{ l: 'Affiches déposées', v: dep, c: TA }, { l: 'Approuvées', v: val, c: 'var(--s6)' }, { l: 'Refusées', v: ref, c: 'var(--red)' }], { w: WH, cur })) +
      graph('a', 'taux d\'approbation par année (%)', X.gLines(ans, [{ l: 'Approuvées / déposées', v: tx(val, dep), c: 'var(--s6)' }, { l: 'Refusées / déposées', v: tx(ref, dep), c: 'var(--red)' }], { w: WH, cur })) +
      graph('a', F.an ? 'dépôts par mois en ' + F.an : 'dépôts des 12 derniers mois', X.gBars(mois.map(lm), [
        { l: 'Affiches déposées', v: mois.map(m => A.filter(a => (a.cr || '').startsWith(m)).length), c: TA },
        { l: 'Approuvées', v: mois.map(m => A.filter(a => (a.cr || '').startsWith(m) && aVal(a)).length), c: 'var(--s6)' }], { w: W - 34, lab: true }), true);
  }
  function detailA(AA) {
    return bars('a', 'état', compte(AA, etat, ETATS, 'affst:', AC)) +
      bars('a', 'autorisations des éditeurs', compte(AA, a => a.au, ['Oui', 'À demander', 'Non', 'Autre', 'Non renseigné'], 'aaut:')) +
      bars('a', 'formats', compte(AA, fmt, null, 'afmt:').map(r => Object.assign(r, { c: TA }))) +
      bars('a', 'principaux éditeurs', grouper(AA.map(a => a.ed ? [a.ed] : [])).slice(0, 10).map(r => Object.assign(r, { c: TA, k: 'aed:' + r.l }))) +
      bars('a', 'catégories les plus présentes', grouper(AA.map(a => decoupe(a.cat))).slice(0, 10).map(r => Object.assign(r, { c: TC, k: 'ath:' + r.l })));
  }

  // ---------- vision Vidéos + affiches ----------
  function kpisC(L, AA) {
    const n = L.length + AA.length, val = L.filter(v => v.dc === 'OK').length + AA.filter(aVal).length, ref = L.filter(v => v.dc === 'Non').length + AA.filter(aRef).length;
    const enc = L.filter(v => v.dc === 'En attente').length + AA.filter(aEnc).length, aut = L.filter(v => v.au === 'À demander').length + AA.filter(a => a.au === 'À demander').length;
    const eds = grouper([...L.map(v => edit(v) ? [edit(v)] : []), ...AA.map(a => a.ed ? [a.ed] : [])]).length;
    return tuiles('c', [
      ['Contenus', n, L.length + ' vidéos · ' + AA.length + ' affiches', TC, 'c:tout'],
      ['Validés', val, pc(val, n) + ' · vidéos OK + affiches approuvées', 'var(--s6)', 'c:val'],
      ['Refusés', ref, pc(ref, n) + ' · vidéos non + affiches refusées', 'var(--red)', 'c:ref'],
      ['En cours', enc, 'vidéos en attente + affiches en cours', 'var(--s3)', 'c:enc'],
      ['Part des vidéos', pc(L.length, n), L.length + ' contenus', TV, 'k:tout'],
      ['Part des affiches', pc(AA.length, n), AA.length + ' contenus', TA, 'aff:tout'],
      ['Autorisations à demander', aut, 'vidéos et affiches', 'var(--s3)', 'c:aut'],
      ['Éditeurs', eds, 'éditeurs différents', TC, 'c:tout']]);
  }
  function evoC() {
    const { WH } = taille(), ans = annees(), cur = F.an ? ans.indexOf(F.an) : -1;
    const v = serieV(ans, () => true), a = serieA(ans, () => true), vo = serieV(ans, x => x.dc === 'OK'), ao = serieA(ans, aVal);
    return graph('c', 'contenus par année', X.gLines(ans, [{ l: 'Vidéos examinées', v, c: TV }, { l: 'Affiches déposées', v: a, c: TA }, { l: 'Total', v: somme(v, a), c: TC }], { w: WH, cur })) +
      graph('c', 'contenus validés par année', X.gLines(ans, [{ l: 'Vidéos OK', v: vo, c: TV }, { l: 'Affiches approuvées', v: ao, c: TA }, { l: 'Total validés', v: somme(vo, ao), c: TC }], { w: WH, cur })) +
      graph('c', 'taux de validation par année (%)', X.gLines(ans, [{ l: 'Vidéos', v: tx(vo, v), c: TV }, { l: 'Affiches', v: tx(ao, a), c: TA }, { l: 'Ensemble', v: tx(somme(vo, ao), somme(v, a)), c: TC }], { w: WH, cur }));
  }
  function detailC(L, AA) {
    const two = (t, nv, na, kv, ka) => bars('c', t, [{ l: 'Vidéos', n: nv, c: TV, k: kv }, { l: 'Affiches', n: na, c: TA, k: ka }]);
    return two('répartition des contenus', L.length, AA.length, 'k:tout', 'aff:tout') +
      two('contenus validés', L.filter(v => v.dc === 'OK').length, AA.filter(aVal).length, 'dec:OK', 'aval:') +
      two('contenus refusés', L.filter(v => v.dc === 'Non').length, AA.filter(aRef).length, 'dec:Non', 'aref:') +
      two('contenus en cours', L.filter(v => v.dc === 'En attente').length, AA.filter(aEnc).length, 'dec:En attente', 'aenc:') +
      bars('c', 'principaux éditeurs', grouper([...L.map(v => edit(v) ? [edit(v)] : []), ...AA.map(a => a.ed ? [a.ed] : [])]).slice(0, 10).map(r => Object.assign(r, { c: TC, k: 'ced:' + r.l }))) +
      bars('c', 'thèmes les plus traités', grouper([...L.map(cats), ...AA.map(a => decoupe(a.cat))]).slice(0, 10).map(r => Object.assign(r, { c: TC, k: 'cth:' + r.l })));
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
    const i = k.indexOf(':'), t = k.slice(0, i), x = k.slice(i + 1), L = filtrees(), AA = affiches(), p = per();
    if (t === 'k') return x === 'mel' ? { ti: 'Vidéos mises en ligne VPS' + p, rg: 'Vidéos avec une date « VPS Mise en ligne ».', v: L.filter(v => v.mel) } : { ti: 'Vidéos examinées' + p, rg: 'Vidéos de TB COMITE-EDITORIAL' + (F.an ? ' passées en comité en ' + F.an : '') + '.', v: L };
    if (t === 'avis') return { ti: 'Vidéos · avis du comité : ' + x + p, rg: 'Champ « Avis » (variantes de casse regroupées).', v: L.filter(v => v.av === x) };
    if (t === 'dec') return { ti: 'Vidéos · décision : ' + x + p, rg: 'Champ « DECISIONS » (variantes de casse regroupées).', v: L.filter(v => v.dc === x) };
    if (t === 'aut') return { ti: 'Vidéos · autorisation : ' + x + p, rg: 'Champ « Autorisations ».', v: L.filter(v => v.au === x) };
    if (t === 'ec') return { ti: 'Vidéos à l\'avis favorable sans décision OK : ' + x + p, rg: 'Avis = VALIDE et DECISIONS différent de OK, classées par motif.', v: L.filter(v => v.av === 'Validé' && v.dc !== 'OK' && raison(v) === x) };
    if (t === 'an') return { ti: 'Vidéos passées en comité en ' + x, rg: 'Année de la « DATE Comité ».', v: V.filter(v => annee(v) === x) };
    if (t === 'ed') return { ti: 'Vidéos · éditeur : ' + x + p, rg: 'Champ « VPS Editeur », sinon « Editeurs » (variantes regroupées).', v: L.filter(v => cle(edit(v)) === cle(x)) };
    if (t === 'th') return { ti: 'Vidéos · thème : ' + x + p, rg: 'Champ « VPS Catégories », sinon « Thème » (variantes regroupées).', v: L.filter(v => cats(v).some(c => cle(c) === cle(x))) };
    const AR = 'Bibliothèque Affiche' + (F.an ? ', affiches déposées en ' + F.an : '') + '.';
    if (t === 'aff') return { ti: 'Affiches' + p, rg: AR, a: AA };
    if (t === 'affst') return { ti: 'Affiches · état : ' + x + p, rg: 'Champ « État » · ' + AR, a: AA.filter(a => etat(a) === x) };
    if (t === 'aval') return { ti: 'Affiches approuvées' + p, rg: 'État « Approuvé » ou « Terminé » · ' + AR, a: AA.filter(aVal) };
    if (t === 'aref') return { ti: 'Affiches refusées' + p, rg: 'État « Refusé » · ' + AR, a: AA.filter(aRef) };
    if (t === 'aenc') return { ti: 'Affiches en cours' + p, rg: 'État « Non démarré » ou « Demande de révision » · ' + AR, a: AA.filter(aEnc) };
    if (t === 'aaut') return { ti: 'Affiches · autorisation : ' + x + p, rg: 'Champ « Autorisations » · ' + AR, a: AA.filter(a => a.au === x) };
    if (t === 'afmt') return { ti: 'Affiches · format : ' + x + p, rg: 'Extension du fichier · ' + AR, a: AA.filter(a => fmt(a) === x) };
    if (t === 'aed') return { ti: 'Affiches · éditeur : ' + x + p, rg: 'Champ « Editeurs » (variantes regroupées) · ' + AR, a: AA.filter(a => cle(a.ed) === cle(x)) };
    if (t === 'ath') return { ti: 'Affiches · catégorie : ' + x + p, rg: 'Champ « Catégories » (variantes regroupées) · ' + AR, a: AA.filter(a => decoupe(a.cat).some(c => cle(c) === cle(x))) };
    const CR = 'Vidéos de TB COMITE-EDITORIAL et affiches de la Bibliothèque Affiche.';
    if (t === 'c') {
      const m = { tout: ['Contenus', () => true, () => true], val: ['Contenus validés', v => v.dc === 'OK', aVal], ref: ['Contenus refusés', v => v.dc === 'Non', aRef], enc: ['Contenus en cours', v => v.dc === 'En attente', aEnc], aut: ['Contenus · autorisation à demander', v => v.au === 'À demander', a => a.au === 'À demander'] }[x];
      return m ? { ti: m[0] + p, rg: CR, v: L.filter(m[1]), a: AA.filter(m[2]) } : null;
    }
    if (t === 'ced') return { ti: 'Contenus · éditeur : ' + x + p, rg: CR + ' Variantes d\'écriture regroupées.', v: L.filter(v => cle(edit(v)) === cle(x)), a: AA.filter(a => cle(a.ed) === cle(x)) };
    if (t === 'cth') return { ti: 'Contenus · thème : ' + x + p, rg: CR + ' Variantes d\'écriture regroupées.', v: L.filter(v => cats(v).some(c => cle(c) === cle(x))), a: AA.filter(a => decoupe(a.cat).some(c => cle(c) === cle(x))) };
    return null;
  }
  function panneauListe(s) {
    const tri = (a, b) => String(b.dco).localeCompare(String(a.dco)) || b.num - a.num;
    const rv = (s.v || []).slice().sort(tri).map(v => '<button class="edr" data-ev="' + v.i + '"><span class="d">' + esc(v.dco ? X.fr(v.dco) : '—') + '</span><span class="n"><span class="edtype v">Vidéo</span> ' + esc(v.lib || v.t) + '<small>' + esc([v.t, edit(v)].filter(Boolean).join(' · ')) + '</small></span><span class="tag" style="--c:' + CA[v.dc] + '">' + esc(v.dc) + '</span></button>');
    const ra = (s.a || []).slice().sort((a, b) => String(b.cr).localeCompare(String(a.cr))).map(a => '<a class="edr" target="_blank" rel="noopener" href="' + esc(sur(a.url)) + '"><span class="d">' + esc(X.fr(a.cr)) + '</span><span class="n"><span class="edtype a">Affiche</span> ' + esc(a.t || a.n) + '<small>' + esc([a.ed, fmt(a)].filter(Boolean).join(' · ')) + '</small></span><span class="tag" style="--c:' + (AC[etat(a)] || TA) + '">' + esc(etat(a)) + '</span></a>');
    const n = rv.length + ra.length, both = s.v && s.a;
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
    const K = vu === 'v' ? kpisV(L) : vu === 'a' ? kpisA(AA) : kpisC(L, AA);
    const E = vu === 'v' ? evoV() : vu === 'a' ? evoA() : evoC();
    const D = vu === 'v' ? detailV(L) : vu === 'a' ? detailA(AA) : detailC(L, AA);
    el.innerHTML = '<div class="ind">' + tete +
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
      afficher();
    });
    el.addEventListener('input', e => { if (e.target.id !== 'edq') return; F.q = e.target.value; const t = $('#edtab'); if (t) t.innerHTML = tableau(filtrees()) });
    addEventListener('keydown', e => { if (e.key === 'Escape' && (SEL || LST)) { if (SEL && LST) SEL = null; else { SEL = null; LST = null } afficher() } });
  }

  // page affichée (indicateurs ou suivi) et retour à l'accueil de l'axe (bouton maison)
  const page = p => { if (p !== PAGE) { PAGE = p; SEL = null; LST = null } };
  const accueil = () => { Object.assign(F, { an: '', q: '', dec: '', type: 'tout', vue: 'c' }); SEL = null; LST = null };
  window.EDITO = { init, afficher, page, accueil };
})();
