// Onglet « Contenus » : contenus examinés par le comité éditorial (vidéos) et affiches.
// LECTURE SEULE : la liste « TB COMITE-EDITORIAL » et la bibliothèque « Bibliothèque Affiche » ne sont jamais modifiées.
// Les regroupements (casse, accents, variantes d'éditeurs ou de catégories) ne servent qu'à l'affichage.
(function () {
  let X = null, V = [], A = [], ETAT = 'vide', ERR = '', SEL = null, LST = null, LU = 0;
  const F = { an: '', q: '', dec: '', type: 'video' };
  const $ = s => document.querySelector(s);
  const sansAcc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const esc = s => X.esc(s);
  const pc = (n, d) => d ? Math.round(n / d * 100) + ' %' : '—';
  const sur = u => /^https:\/\//i.test(u || '') ? u : '';

  // Valeurs normalisées (affichage seulement)
  const AVIS = v => { const k = sansAcc(v); return k === 'valide' ? 'Validé' : k === 'non' ? 'Non' : k.startsWith('a soumettre') ? 'À soumettre' : 'Non renseigné' };
  const DEC = v => { const k = sansAcc(v); return k === 'ok' ? 'OK' : k === 'non' ? 'Non' : k === 'en attente' ? 'En attente' : k === 'retrait' ? 'Retrait' : 'Non renseigné' };
  const AUT = v => { const k = sansAcc(v); return k === 'oui' ? 'Oui' : k === 'non' ? 'Non' : k === 'a demander' ? 'À demander' : k ? 'Autre' : 'Non renseigné' };
  const CA = { 'Validé': 'var(--s6)', 'OK': 'var(--s6)', 'Oui': 'var(--s6)', 'Non': 'var(--red)', 'En attente': 'var(--s3)', 'À soumettre': 'var(--s3)', 'À demander': 'var(--s3)', 'Retrait': 'var(--sS)', 'Autre': 'var(--s1)', 'Non renseigné': 'var(--sS)' };
  const COLS = ['En attente', 'OK', 'Non', 'Retrait'];
  const AC = { 'Approuvé': 'var(--s6)', 'Terminé': 'var(--s6)', 'Refusé': 'var(--red)', 'Demande de révision': 'var(--s3)', 'Non démarré': 'var(--sS)', 'Non renseigné': 'var(--sS)' };

  // Regroupe des libellés proches (« Santé publique France » / « Santé Publique France ») sous la variante la plus fréquente
  function grouper(listes) {
    const m = new Map();
    listes.forEach(l => l.forEach(v => { const k = sansAcc(v).replace(/[#.]/g, '').trim(); if (!k) return; const e = m.get(k) || { n: 0, var: {} }; e.n++; e.var[v] = (e.var[v] || 0) + 1; m.set(k, e) }));
    return [...m.values()].map(e => ({ l: Object.entries(e.var).sort((a, b) => b[1] - a[1])[0][0], n: e.n })).sort((a, b) => b.n - a.n);
  }
  const cats = v => String(v.cat || v.th || '').split(/[,#;\/]/).map(s => s.trim().replace(/^-+|-+$/g, '').trim()).filter(s => s.length > 1);
  const edit = v => (v.ed || v.ed2 || '').trim();

  function fin(t) { const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(String(t || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : '' }

  async function charger() {
    ETAT = 'charge'; X.redessiner();
    try { const r = await X.lire(); V = r.videos.map(v => Object.assign(v, { av: AVIS(v.avis), dc: DEC(v.dec), au: AUT(v.aut), fd: fin(v.fin) })); A = r.affiches; ETAT = 'ok'; LU = Date.now() }
    catch (e) { ERR = e.message || String(e); ETAT = 'err' }
    X.redessiner();
  }

  const annee = v => (v.dco || '').slice(0, 4);
  const yN = new Date().getFullYear();
  // comme l'onglet Indicateurs : de la 1re année jusqu'à 2027 au moins ; les années à venir restent vides
  function annees() { const d = V.map(annee).filter(Boolean).map(Number); const y0 = d.length ? Math.min(...d) : yN, y1 = Math.max(2027, yN, ...d); const a = []; for (let k = y0; k <= y1; k++) a.push(String(k)); return a }
  const futur = y => +y > yN;
  const filtrees = () => V.filter(v => !F.an || annee(v) === F.an);

  function bars(t, rows, note) {
    const mx = Math.max(1, ...rows.map(r => r.n));
    return '<div class="pan ip"><h3>' + t + '</h3>' + (note ? '<p class="ednote">' + note + '</p>' : '') + '<div class="hb">' + rows.map(r => { const k = r.k ? ' data-lk="' + esc(r.k) + '" class="edk" title="Voir les contenus concernés"' : ''; return '<span' + k + '>' + esc(r.l) + '</span><span' + (r.k ? ' data-lk="' + esc(r.k) + '"' : '') + ' class="tr' + (r.k ? ' edk' : '') + '"><i style="width:' + (r.n / mx * 100).toFixed(1) + '%;--c:' + (r.c || 'var(--s1)') + '"></i></span><b' + k + '>' + r.n + '</b>' }).join('') + '</div></div>';
  }
  const compte = (L, f, ordre, pre) => { const m = {}; L.forEach(v => { const k = f(v); m[k] = (m[k] || 0) + 1 }); return (ordre || Object.keys(m)).filter(k => m[k]).map(k => ({ l: k, n: m[k], c: CA[k], k: pre ? pre + k : '' })) };
  const raison = v => v.dc === 'Retrait' ? 'Retirée ensuite' : v.au === 'Non' ? 'Autorisation refusée' : v.au === 'À demander' ? 'Autorisation à demander' : v.dc === 'En attente' ? 'Décision en attente' : v.dc === 'Non' ? 'Décision finale négative' : 'Autre';
  const cle = t => sansAcc(t).replace(/[#.]/g, '').trim();

  function kpis(L) {
    const seances = new Set(L.map(v => v.dco).filter(Boolean)).size;
    const val = L.filter(v => v.av === 'Validé').length, ok = L.filter(v => v.dc === 'OK').length;
    const aff = F.an ? A.filter(a => (a.cr || '').startsWith(F.an)) : A;
    const k = [
      ['Vidéos examinées', L.length, seances + ' séances du comité', 'var(--s1)', 'k:tout'],
      ['Avis favorables', val, pc(val, L.length) + ' des vidéos examinées', 'var(--s6)', 'avis:Validé'],
      ['Décisions OK', ok, pc(ok, L.length) + ' · validées et diffusables', 'var(--s2)', 'dec:OK'],
      ['En attente', L.filter(v => v.dc === 'En attente').length, 'décision non arrêtée', 'var(--s3)', 'dec:En attente'],
      ['Mises en ligne VPS', L.filter(v => v.mel).length, 'date de mise en ligne renseignée', 'var(--s4)', 'k:mel'],
      ['Autorisations à demander', L.filter(v => v.au === 'À demander').length, 'auprès des éditeurs', 'var(--s3)', 'aut:À demander'],
      ['Retraits', L.filter(v => v.dc === 'Retrait').length, 'contenus retirés', 'var(--sS)', 'dec:Retrait'],
      ['Affiches', aff.length, F.an ? 'déposées en ' + F.an : 'dans la bibliothèque', 'var(--s1)', 'aff:tout']];
    return '<div class="kpis">' + k.map(([l, n, s, c, lk]) => '<button class="kpi" data-lk="' + esc(lk) + '" title="Voir les contenus concernés" style="--c:' + c + '"><b>' + n + '</b><span>' + l + '<small>' + s + '</small></span></button>').join('') + '</div>';
  }

  function grille(L) {
    const val = L.filter(v => v.av === 'Validé'), ecart = val.filter(v => v.dc !== 'OK');
    const raisons = compte(ecart, raison, null, 'ec:');
    const parAn = {}; L.forEach(v => { const y = annee(v) || '?'; parAn[y] = parAn[y] || { n: 0, ok: 0 }; parAn[y].n++; if (v.dc === 'OK') parAn[y].ok++ });
    const ans = Object.keys(parAn).sort();
    const auj = new Date().toISOString().slice(0, 10), dans6 = new Date(Date.now() + 183 * 864e5).toISOString().slice(0, 10);
    const droits = L.filter(v => v.dc === 'OK' && v.fd && v.fd >= auj && v.fd <= dans6).sort((a, b) => a.fd.localeCompare(b.fd));
    const affE = compte(F.an ? A.filter(a => (a.cr || '').startsWith(F.an)) : A, a => a.st || 'Non renseigné', null, 'affst:').map(r => Object.assign(r, { c: AC[r.l] || 'var(--s1)' }));
    return '<div class="igrid">' +
      bars('Avis du comité', compte(L, v => v.av, ['Validé', 'Non', 'À soumettre', 'Non renseigné'], 'avis:')) +
      bars('Décision finale', compte(L, v => v.dc, ['OK', 'En attente', 'Non', 'Retrait', 'Non renseigné'], 'dec:')) +
      bars('Écart entre avis du comité et décision finale', raisons, ecart.length + ' vidéos à l\'avis favorable sans décision OK, par motif') +
      bars('Autorisations des éditeurs', compte(L, v => v.au, ['Oui', 'À demander', 'Non', 'Autre', 'Non renseigné'], 'aut:')) +
      bars('Vidéos examinées par année de comité', ans.map(y => ({ l: (y === '?' ? 'Sans date' : y) + ' · ' + parAn[y].ok + ' OK', n: parAn[y].n, c: 'var(--s1)', k: 'an:' + y }))) +
      bars('Principaux éditeurs', grouper(L.map(v => edit(v) ? [edit(v)] : [])).slice(0, 10).map(r => Object.assign(r, { c: 'var(--s4)', k: 'ed:' + r.l }))) +
      bars('Thèmes les plus traités', grouper(L.map(cats)).slice(0, 10).map(r => Object.assign(r, { c: 'var(--neon)', k: 'th:' + r.l }))) +
      bars('Affiches par état', affE.length ? affE : [{ l: 'Aucune', n: 0 }]) +
      '<div class="pan ip"><h3>Droits qui expirent dans les 6 mois</h3>' + (droits.length ? '<div class="edl">' + droits.slice(0, 12).map(v => '<button class="lk" data-ev="' + v.i + '">' + esc(X.fr(v.fd)) + ' · ' + esc(v.lib || v.t) + '</button>').join('') + '</div>' : '<p class="ednote">Aucune vidéo OK dont les droits expirent d\'ici 6 mois.</p>') + '</div>' +
      '</div>';
  }

  // Courbes d'évolution, avec les mêmes graphiques que l'onglet Indicateurs
  function evolutions() {
    const W = Math.max(320, ($('#v-edito').clientWidth || 1000) - 36), WH = W > 1100 ? Math.floor((W - 12) / 2) - 34 : W - 34;
    const ans = annees(), cur = F.an ? ans.indexOf(F.an) : -1;
    const par = f => ans.map(y => futur(y) ? null : V.filter(v => annee(v) === y && f(v)).length);
    const exa = par(() => true), fav = par(v => v.av === 'Validé'), ok = par(v => v.dc === 'OK');
    const mel = ans.map(y => futur(y) ? null : V.filter(v => (v.mel || '').startsWith(y)).length);
    const a0 = A.map(a => (a.cr || '').slice(0, 4)).filter(Boolean).sort()[0] || '9999';
    const aff = ans.map(y => y < a0 || futur(y) ? null : A.filter(a => (a.cr || '').startsWith(y)).length); // avant la création de la bibliothèque : pas de point
    const tx = (a, b) => a.map((n, i) => n != null && b[i] ? Math.round(n / b[i] * 100) : null);
    // séances : celles de l'année choisie, sinon les 12 dernières
    const se = [...new Set(V.map(v => v.dco).filter(d => d && (!F.an || d.startsWith(F.an))))].sort();
    const ses = F.an ? se : se.slice(-12);
    const lab = d => d.slice(8, 10) + '/' + d.slice(5, 7) + (F.an ? '' : '/' + d.slice(2, 4));
    return '<h2 class="ih">Évolutions</h2><div class="edev">' +
      '<div class="pan ip"><h3>Contenus par année</h3>' + X.gLines(ans, [
        { l: 'Vidéos examinées', v: exa, c: 'var(--s1)' }, { l: 'Avis favorables', v: fav, c: 'var(--neon)' },
        { l: 'Décisions OK', v: ok, c: 'var(--s3)' }, { l: 'Mises en ligne VPS', v: mel, c: 'var(--s4)' },
        { l: 'Affiches déposées (bibliothèque depuis ' + (a0 === '9999' ? '—' : a0) + ')', v: aff, c: 'var(--red)' }], { w: WH, cur }) + '</div>' +
      '<div class="pan ip"><h3>Taux de validation par année (%)</h3>' + X.gLines(ans, [
        { l: 'Avis favorables / vidéos examinées', v: tx(fav, exa), c: 'var(--neon)' },
        { l: 'Décisions OK / vidéos examinées', v: tx(ok, exa), c: 'var(--s3)' }], { w: WH, cur }) + '</div>' +
      '<div class="pan ip ewide"><h3>' + (F.an ? 'Séances du comité en ' + F.an : '12 dernières séances du comité') + '</h3>' + (ses.length ? X.gBars(ses.map(lab), [
        { l: 'Vidéos examinées', v: ses.map(d => V.filter(v => v.dco === d).length), c: 'var(--s1)' },
        { l: 'Avis favorables', v: ses.map(d => V.filter(v => v.dco === d && v.av === 'Validé').length), c: 'var(--neon)' },
        { l: 'Décisions OK', v: ses.map(d => V.filter(v => v.dco === d && v.dc === 'OK').length), c: 'var(--s3)' }], { w: W - 34, lab: ses.length <= 14 }) : '<p class="ednote">' + (F.an && futur(F.an) ? 'Aucune séance pour l\'instant en ' + F.an + '.' : 'Aucune séance datée.') + '</p>') + '</div>' +
      '</div>';
  }

  function tableau(L) {
    const q = sansAcc(F.q).split(' ').filter(Boolean);
    if (F.type === 'affiche') {
      const AA = F.an ? A.filter(a => (a.cr || '').startsWith(F.an)) : A;
      const R = AA.filter(a => !q.length || q.every(w => sansAcc([a.t, a.n, a.ed, a.cat].join(' ')).includes(w)));
      const etat = a => a.st || 'Non renseigné';
      const cols = ['Non démarré', 'Demande de révision', 'Approuvé', 'Terminé', 'Refusé', 'Non renseigné'].filter(c => R.some(a => etat(a) === c));
      return '<div class="kb edkb aff" style="grid-template-columns:repeat(' + Math.max(1, cols.length) + ',minmax(0,1fr))">' + cols.map(c => { const C = R.filter(a => etat(a) === c).sort((a, b) => String(b.cr).localeCompare(String(a.cr)));
        return '<div class="col" style="--c:' + (AC[c] || 'var(--s1)') + '"><h4>' + esc(c) + ' <span class="mute">' + C.length + '</span></h4>' + C.slice(0, 40).map(a => { const ext = (a.n.split('.').pop() || '').toUpperCase();
          return '<a class="card edc" target="_blank" rel="noopener" href="' + esc(sur(a.url)) + '" style="--c:' + (AC[c] || 'var(--s1)') + '"><span class="edtype a">' + (ext === 'MP4' ? 'Affiche vidéo' : 'Affiche') + ' · ' + esc(ext) + '</span><b>' + esc(a.t || a.n.replace(/\.[^.]+$/, '')) + '</b><div class="m">' + esc([a.ed, a.cat].filter(Boolean).join(' · ')) + '</div><div class="r">Déposée le ' + esc(X.fr(a.cr)) + '</div></a>' }).join('') +
          (C.length > 40 ? '<p class="ednote">40 plus récentes sur ' + C.length + '</p>' : '') + '</div>' }).join('') + '</div>';
    }
    const R = L.filter(v => (!F.dec || v.dc === F.dec) && (!q.length || q.every(w => sansAcc([v.t, v.lib, edit(v), v.cat, v.th, v.mc, v.com].join(' ')).includes(w))));
    const tri = (a, b) => String(b.dco).localeCompare(String(a.dco)) || b.num - a.num;
    return '<div class="kb edkb">' + COLS.map(c => { const C = R.filter(v => v.dc === c).sort(tri);
      return '<div class="col" style="--c:' + CA[c] + '"><h4>' + c + ' <span class="mute">' + C.length + '</span></h4>' + C.slice(0, 40).map(v =>
        '<button class="card edc" data-ev="' + v.i + '" style="--c:' + CA[v.dc] + '"><span class="edtype v">Vidéo' + (v.t ? ' · ' + esc(v.t) : '') + '</span><b>' + esc(v.lib || v.t) + '</b><div class="m">' + esc([edit(v), cats(v).slice(0, 2).join(', ')].filter(Boolean).join(' · ')) + '</div><div class="r">' + (v.dco ? 'Comité du ' + esc(X.fr(v.dco)) : 'Sans date de comité') + ' · avis ' + esc(v.av.toLowerCase()) + '</div></button>').join('') +
        (C.length > 40 ? '<p class="ednote">40 plus récentes sur ' + C.length + '</p>' : '') + '</div>' }).join('') + '</div>';
  }

  // Contenus derrière un chiffre (traçabilité, comme dans l'onglet Indicateurs)
  function selection(k) {
    const i = k.indexOf(':'), t = k.slice(0, i), x = k.slice(i + 1), L = filtrees(), per = F.an ? ' · comité ' + F.an : ' · toutes années';
    const aff = F.an ? A.filter(a => (a.cr || '').startsWith(F.an)) : A;
    if (k === 'k:tout') return { ti: 'Vidéos examinées' + per, rg: 'Toutes les vidéos de TB COMITE-EDITORIAL' + (F.an ? ' passées en comité en ' + F.an : '') + '.', v: L };
    if (k === 'k:mel') return { ti: 'Mises en ligne VPS' + per, rg: 'Vidéos avec une date « VPS Mise en ligne ».', v: L.filter(v => v.mel) };
    if (t === 'aff') return { ti: 'Affiches' + (F.an ? ' déposées en ' + F.an : ''), rg: 'Fichiers de la Bibliothèque Affiche.', a: aff };
    if (t === 'affst') return { ti: 'Affiches · état ' + x, rg: 'Champ « État » de la Bibliothèque Affiche.', a: aff.filter(a => (a.st || 'Non renseigné') === x) };
    if (t === 'avis') return { ti: 'Avis du comité : ' + x + per, rg: 'Champ « Avis » (variantes de casse regroupées).', v: L.filter(v => v.av === x) };
    if (t === 'dec') return { ti: 'Décision : ' + x + per, rg: 'Champ « DECISIONS » (variantes de casse regroupées).', v: L.filter(v => v.dc === x) };
    if (t === 'aut') return { ti: 'Autorisation : ' + x + per, rg: 'Champ « Autorisations ».', v: L.filter(v => v.au === x) };
    if (t === 'ec') return { ti: 'Avis favorable sans décision OK : ' + x + per, rg: 'Avis = VALIDE et DECISIONS différent de OK, classées par motif.', v: L.filter(v => v.av === 'Validé' && v.dc !== 'OK' && raison(v) === x) };
    if (t === 'an') return { ti: 'Vidéos passées en comité en ' + x, rg: 'Année de la « DATE Comité ».', v: V.filter(v => annee(v) === x) };
    if (t === 'ed') return { ti: 'Éditeur : ' + x + per, rg: 'Champ « VPS Editeur », sinon « Editeurs » (variantes regroupées).', v: L.filter(v => cle(edit(v)) === cle(x)) };
    if (t === 'th') return { ti: 'Thème : ' + x + per, rg: 'Champ « VPS Catégories », sinon « Thème » (variantes regroupées).', v: L.filter(v => cats(v).some(c => cle(c) === cle(x))) };
    return null;
  }
  function panneauListe(s) {
    const tri = (a, b) => String(b.dco).localeCompare(String(a.dco)) || b.num - a.num;
    const rows = s.a ? s.a.slice().sort((a, b) => String(b.cr).localeCompare(String(a.cr))).map(a => '<a class="edr" target="_blank" rel="noopener" href="' + esc(sur(a.url)) + '"><span class="d">' + esc(X.fr(a.cr)) + '</span><span class="n">' + esc(a.t || a.n) + '<small>' + esc([a.ed, a.st].filter(Boolean).join(' · ')) + '</small></span></a>')
      : s.v.slice().sort(tri).map(v => '<button class="edr" data-ev="' + v.i + '"><span class="d">' + esc(v.dco ? X.fr(v.dco) : '—') + '</span><span class="n">' + esc(v.lib || v.t) + '<small>' + esc([v.t, edit(v)].filter(Boolean).join(' · ')) + '</small></span><span class="tag" style="--c:' + CA[v.dc] + '">' + esc(v.dc) + '</span></button>');
    return '<div class="edf"><div class="edfh"><h3>' + esc(s.ti) + ' <span class="mute">' + rows.length + '</span></h3><button class="btn" id="edclose">Fermer</button></div><p class="ednote">' + esc(s.rg) + (s.a ? ' Un clic ouvre le fichier dans SharePoint.' : ' Un clic ouvre la fiche du contenu.') + '</p><div class="edrs">' + (rows.join('') || '<p class="ednote">Aucun contenu.</p>') + '</div></div>';
  }

  function ficheContenu(v) {
    const L = [['Référence', v.t], ['Éditeur', edit(v)], ['Catégories', v.cat], ['Thème', v.th], ['Mots clefs', v.mc], ['Année de production', v.an],
      ['Comité du', v.dco ? X.fr(v.dco) : ''], ['Avis du comité', v.av], ['Autorisation', v.au + (v.aut && AUT(v.aut) === 'Autre' ? ' (' + v.aut + ')' : '')], ['Décision', v.dc],
      ['Fin des droits', v.fin], ['Mise en ligne VPS', v.mel ? X.fr(v.mel) : ''], ['Son · sous-titres · LSF', [v.son, v.st, v.lsf].filter(Boolean).join(' · ')], ['Public sensible', v.sens], ['Commentaire', v.com]];
    const liens = [sur(v.lien), sur(v.url)].filter(Boolean);
    return '<div class="edf" style="--c:' + CA[v.dc] + '"><div class="edfh"><h3>' + esc(v.lib || v.t) + '</h3><span>' + (LST ? '<button class="btn" id="edback">← Liste</button> ' : '') + '<button class="btn" id="edclose">Fermer</button></span></div>' +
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
    const L = filtrees(), ans = annees();
    const v = SEL && V.find(x => x.i === SEL);
    el.innerHTML = '<div class="ind"><h2 class="ih">Contenus <span class="mute">vidéos du comité éditorial et affiches · lecture seule · lu en direct dans SharePoint à ' + new Date(LU).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</span> <button class="lk" id="edmaj">Actualiser</button></h2>' +
      '<div class="bar edbar"><div class="segb" id="edan"><button data-an="" aria-pressed="' + !F.an + '">Toutes années</button>' + ans.map(y => '<button data-an="' + y + '" aria-pressed="' + (F.an === y) + '">' + y + '</button>').join('') + '</div></div>' +
      kpis(L) + evolutions() + '<h2 class="ih">Détail</h2>' + grille(L) +
      '<h2 class="ih">Tableau de bord des contenus</h2><div class="edtabs"><button data-ty="video" class="v" aria-pressed="' + (F.type === 'video') + '"><b>' + L.length + '</b>Vidéos<small>examinées par le comité éditorial · classées par décision</small></button><button data-ty="affiche" class="a" aria-pressed="' + (F.type === 'affiche') + '"><b>' + (F.an ? A.filter(a => (a.cr || '').startsWith(F.an)).length : A.length) + '</b>Affiches<small>de la Bibliothèque Affiche · classées par état</small></button></div><div class="bar edbar">' +
      (F.type === 'video' ? '<div class="segb" id="eddec"><button data-dec="" aria-pressed="' + !F.dec + '">Toutes décisions</button>' + COLS.map(c => '<button data-dec="' + c + '" aria-pressed="' + (F.dec === c) + '">' + c + '</button>').join('') + '</div>' : '') +
      '<input id="edq" type="search" placeholder="' + (F.type === 'video' ? 'Rechercher une vidéo (titre, éditeur, thème, mot clef)' : 'Rechercher une affiche (titre, éditeur, catégorie)') + '" value="' + esc(F.q) + '"></div>' +
      '<div id="edtab">' + tableau(L) + '</div></div>' + (v ? '<div class="edov" id="edov">' + ficheContenu(v) + '</div>' : LST ? '<div class="edov" id="edov">' + panneauListe(LST) + '</div>' : '');
  }

  function init(ctx) {
    X = ctx;
    const el = $('#v-edito');
    el.addEventListener('click', e => {
      if (e.target.id === 'edmaj') { charger(); return }
      const b = e.target.closest('[data-an],[data-ty],[data-dec],[data-ev],[data-lk],#edclose,#edback,#edov');
      if (!b) return;
      if (b.id === 'edov' && e.target !== b) return;
      if (b.dataset.an !== undefined) F.an = b.dataset.an;
      else if (b.dataset.ty) F.type = b.dataset.ty;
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

  window.EDITO = { init, afficher };
})();
