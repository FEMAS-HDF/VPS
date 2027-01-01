// Chargement des fiches depuis la liste SharePoint, par Microsoft Graph, avec le compte de la personne connectée.
// Lecture seule : ce fichier ne contient aucune écriture.
// Mode démo (données fictives) : ajouter ?demo à l'adresse.
(function () {
  const C = window.VPSCONFIG;
  const JALONS = ['PrimoContact', 'VisioPresentation', 'VisiteSite', 'CREnvoye', 'DevisRecu', 'AttestationEnvoyee', 'DepotDS',
    'CPOMSigne', 'Installation', 'PriseEnMain', 'WhatsApp', 'ProcessEnvoye', 'OuvertureDroits'];

  // Date SharePoint (ISO UTC, minuit local converti) → 'AAAA-MM-JJ' en heure locale
  function jour(v) {
    if (!v) return '';
    const d = new Date(v);
    if (isNaN(d)) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Nom de commune normalisé : sans accents ni article de tête (le fond de carte écrit « Portel » pour « Le Portel »)
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(le|la|les|l) /, '');
  // Communes nouvelles absentes du fond de carte : rattachées à la commune historique
  const ALIAS = { 'hesdin la foret': '62447', 'trois rivieres': '80209' };

  // Suivi : texte brut (balises éventuelles retirées), une entrée par ligne datée, les lignes de suite rattachées
  function suivi(note) {
    const txt = String(note || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
    const out = [];
    txt.split(/\r?\n/).forEach(l => {
      const t = l.replace(/\s+$/, '');
      if (!t.trim()) return;
      if (/^\s*\d\d\/\d\d\/\d\d/.test(t) || !out.length) out.push(t.trim());
      else out[out.length - 1] += ' ' + t.trim();
    });
    return { lignes: out, texte: txt };
  }

  function projeter(P, la, lo) {
    const v = [1, lo, la, lo * lo, la * la, lo * la];
    const f = c => c.reduce((a, k, i) => a + k * v[i], 0);
    return [f(P[0]), f(P[1])];
  }

  function versFiche(id, f, ctx) {
    const s = suivi(f.HistoriquePlanner);
    const r = {
      i: +id, t: f.Title || '', s: f.Statut || '', p: f.Parcours || '', ty: f.TypeStructure || '',
      c: f.Commune || '', d: f.Departement || '', cp: f.CodePostal || '', q: f.QuiALaMain || '',
      rel: jour(f.ProchaineRelance), ct: f.ContactPrincipal || '', ars: f.ChargeARS || '', pr: f.Prestataire || '',
      ne: f.NbEcrans != null ? f.NbEcrans : '', dv: f.MontantDevis != null ? f.MontantDevis : '',
      ao: f.ActionsOuvertes || '', ps: f.PointSituation || '',
      un: f.UsageNiveau || '', ud: jour(f.UsageDerniereActivite), us: f.UsageSource || '', uc: f.UsageComptes != null ? f.UsageComptes : '', uk: jour(f.UsageControle), ux: f.UsageDetailComptes || '',
      id: f.Identifiant || f.FINESS || '', it: f.TypeIdentifiant || (f.FINESS ? 'FINESS' : ''),
      y: Array.isArray(f.AnneesAccomp) ? f.AnneesAccomp : (f.AnneesAccomp ? String(f.AnneesAccomp).split(/;#|,\s*/).filter(Boolean) : []),
      ad: f.Adresse || '', ns: s.lignes.length, sv: s.lignes.slice(0, 5), j: {},
      dos: f.DossierSP && f.DossierSP.Url ? f.DossierSP.Url : (typeof f.DossierSP === 'string' ? f.DossierSP : '')
    };
    JALONS.forEach(k => { const d = jour(f[k]); if (d) r.j[k] = d });
    // Commune sur le fond de carte : nom + département
    if (ctx.idx && r.c) {
      const n = norm(r.c), cand = ALIAS[n] ? [ALIAS[n]] : (ctx.idx[n] || []);
      const bon = cand.find(c => !r.d || c.startsWith(r.d)) || (cand.length === 1 ? cand[0] : '');
      if (bon) r.cc = bon;
    }
    const la = +f.Latitude, lo = +f.Longitude;
    if (la && lo && ctx.P) {
      if (ctx.P.hdf) { const [x, y] = projeter(ctx.P.hdf, la, lo); r.x = Math.round(x * 10) / 10; r.yy = Math.round(y * 10) / 10 }
      if (ctx.P.fr) { const [x, y] = projeter(ctx.P.fr, la, lo); r.fx = Math.round(x * 10) / 10; r.fy = Math.round(y * 10) / 10 }
    } else if (r.cc && ctx.geo && ctx.geo.com[r.cc]) {
      r.x = ctx.geo.com[r.cc][2]; r.yy = ctx.geo.com[r.cc][3];
    }
    return { r, texte: s.texte };
  }

  // Session Microsoft gardée pour les écritures
  const S = { app: null, compte: null, ctx: null, demo: false, brut: {} };
  const ITEMS = () => 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/lists/' + C.listId + '/items/';
  async function jetonFrais() {
    try { return (await S.app.acquireTokenSilent({ scopes: C.scopes, account: S.compte })).accessToken }
    catch (e) { await S.app.acquireTokenRedirect({ scopes: C.scopes, account: S.compte }); return null }
  }
  // Appel Graph. Les pannes passagères (réseau coupé, serveur occupé : 429, 502, 503, 504) sont retentées deux fois ;
  // si elles persistent, l'erreur porte « passagere » et l'écriture est mise en attente (voir plus bas).
  const pause = ms => new Promise(r => setTimeout(r, ms));
  async function appel(url, opt) {
    for (let essai = 0; ; essai++) {
      const jeton = await jetonFrais();
      if (!jeton) throw new Error('reconnexion Microsoft nécessaire');
      let rep;
      try { rep = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + jeton, 'Content-Type': 'application/json' }, (opt || {}).headers) })) }
      catch (e) { if (essai < 2) { await pause(essai ? 3000 : 1000); continue } const x = new Error('connexion impossible'); x.passagere = true; throw x }
      if ([429, 502, 503, 504].includes(rep.status)) {
        if (essai < 2) { await pause(Math.min(10, +rep.headers.get('Retry-After') || (essai ? 3 : 1)) * 1000); continue }
        const x = new Error('service Microsoft momentanément indisponible (' + rep.status + ')'); x.passagere = true; throw x;
      }
      const j = rep.status === 204 ? {} : await rep.json().catch(() => ({}));
      if (!rep.ok || j.error) throw new Error((j.error && j.error.message) || ('Graph ' + rep.status));
      return j;
    }
  }

  /* ---------- enregistrement robuste ----------
     - On garde les valeurs lues au chargement (S.brut) : un champ modifié ailleurs entre-temps n'est pas écrasé,
       la valeur déjà enregistrée est gardée et signalée.
     - Une écriture qui échoue pour une raison passagère est mise en file d'attente (aussi gardée dans le navigateur),
       retentée toutes les 30 secondes et dès le retour du réseau ; l'en-tête affiche « Non enregistré ».
     - Rien n'est jamais supprimé ; le Suivi est relu et fusionné juste avant chaque écriture. */
  const CLE_FILE = 'vps-file-ecriture';
  const etat = (texte, alerte) => dispatchEvent(new CustomEvent('vps-etat', { detail: { texte, alerte: !!alerte } }));
  const heure = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const lireFile = () => { try { return JSON.parse(localStorage.getItem(CLE_FILE) || '[]') } catch (e) { return [] } };
  const garderFile = f => { try { f.length ? localStorage.setItem(CLE_FILE, JSON.stringify(f)) : localStorage.removeItem(CLE_FILE) } catch (e) {} };
  let minuterie = null, envoiEnCours = false;
  function planifier() { clearTimeout(minuterie); if (lireFile().length) minuterie = setTimeout(viderFile, 30000) }
  async function viderFile() {
    if (envoiEnCours || S.demo) return;
    const file = lireFile(); if (!file.length) return;
    envoiEnCours = true; etat('Enregistrement…');
    try {
      while (file.length) {
        const e = file[0];
        const res = await ecrireDirect(e.id, e.champs, e.entree);
        file.shift(); garderFile(file);
        if (typeof API.surEnregistre === 'function') API.surEnregistre(res);
      }
      etat('Enregistré à ' + heure());
    } catch (err) {
      if (err.passagere) etat('Non enregistré · nouvel essai dans 30 s', true);
      else { etat('Non enregistré : ' + err.message, true); }
    } finally { envoiEnCours = false; planifier() }
  }
  addEventListener('online', () => viderFile());
  addEventListener('beforeunload', e => { if (lireFile().length && !S.demo) { e.preventDefault(); e.returnValue = '' } });
  const memeValeur = (a, b) => JSON.stringify(a == null || a === '' ? null : a) === JSON.stringify(b == null || b === '' ? null : b);
  async function ecrireDirect(id, champs, entree) {
    const f = Object.assign({}, champs);
    const entrees = [].concat(entree || []).filter(Boolean);
    ['ProchaineRelance'].forEach(k => { if (k in f) f[k] = dateSP(f[k]) });
    ['QuiALaMain'].forEach(k => { if (k in f && !f[k]) f[k] = null });
    const cles = Object.keys(f);
    const avant = await appel(ITEMS() + id + '/fields?$select=' + ['HistoriquePlanner', ...cles].filter((k, i, a) => a.indexOf(k) === i).join(','));
    // champ modifié ailleurs depuis le chargement : on garde la valeur déjà enregistrée
    const conflits = [], brut = S.brut[id];
    if (brut) cles.forEach(k => { if (k !== 'HistoriquePlanner' && !memeValeur(avant[k], brut[k]) && !memeValeur(avant[k], f[k])) { conflits.push(k); delete f[k] } });
    if (entrees.length) f.HistoriquePlanner = entrees.reduce((n, e) => insererSuivi(n, e), avant.HistoriquePlanner);
    if (Object.keys(f).length) await appel(ITEMS() + id + '/fields', { method: 'PATCH', body: JSON.stringify(f) });
    const res = await API.relire(id);
    res.conflits = conflits;
    return res;
  }

  // Date d'une ligne du Suivi « jj/mm/aa : … » → nombre AAAAMMJJ (0 si la ligne n'est pas datée)
  const cle = l => { const m = /^(\d\d)\/(\d\d)\/(\d\d)\s*:/.exec(l || ''); return m ? +('20' + m[3] + m[2] + m[1]) : 0 };
  // Insère une entrée dans le Suivi à sa date : en tête si elle est la plus récente, sans rien effacer
  function insererSuivi(note, entree) {
    const lignes = String(note || '').replace(/\r\n/g, '\n').split('\n');
    if (lignes.length === 1 && !lignes[0].trim()) return entree;
    const k = cle(entree);
    let pos = lignes.findIndex(l => cle(l) && cle(l) <= k);
    if (pos < 0) pos = lignes.length; // plus ancienne que tout : à la fin
    lignes.splice(pos, 0, ...entree.split('\n'));
    return lignes.join('\n');
  }
  // Date AAAA-MM-JJ → valeur de date SharePoint (midi UTC, pour ne jamais changer de jour)
  const dateSP = d => d ? d + 'T12:00:00Z' : null;

  async function graph() {
    const app = new msal.PublicClientApplication({
      auth: { clientId: C.clientId, authority: 'https://login.microsoftonline.com/' + C.tenantId, redirectUri: location.origin + location.pathname.replace(/\/$/, '') }, // sans barre finale, comme dans Entra ID (ex. https://apps.femas-hdf.fr/VPS)
      cache: { cacheLocation: 'localStorage' }
    });
    const retour = await app.handleRedirectPromise();
    // Seuls les comptes de la Fédération (@femas-hdf.fr) sont acceptés : un compte invité ou personnel est refusé
    const ok = a => a && /@femas-hdf\.fr$/i.test(a.username || '');
    const compte = [retour && retour.account, ...app.getAllAccounts()].find(ok);
    if (!compte) {
      const intrus = (retour && retour.account) || app.getAllAccounts()[0];
      if (intrus && !sessionStorage.getItem('vps-relogin')) {
        sessionStorage.setItem('vps-relogin', '1');
        await app.loginRedirect({ scopes: C.scopes, prompt: 'select_account', domainHint: 'femas-hdf.fr' }); return null;
      }
      if (intrus) throw new Error('compte ' + intrus.username + ' refusé : connecte-toi avec ton adresse @femas-hdf.fr');
      await app.loginRedirect({ scopes: C.scopes, prompt: 'select_account', domainHint: 'femas-hdf.fr' }); return null;
    }
    sessionStorage.removeItem('vps-relogin');
    S.app = app; S.compte = compte; setTimeout(() => compterPhotos().then(n => n && viderPhotos()), 3000);
    const jeton = await jetonFrais();
    if (!jeton) return null;
    let url = 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/lists/' + C.listId + '/items?expand=fields&$top=999';
    const lignes = [];
    while (url) {
      const rep = await fetch(url, { headers: { Authorization: 'Bearer ' + jeton } });
      const j = await rep.json();
      if (!rep.ok || j.error) throw new Error((j.error && j.error.message) || ('Graph ' + rep.status));
      lignes.push(...j.value); url = j['@odata.nextLink'];
    }
    // Lieux de diffusion (une adresse = un canal de diffusion), rattachés aux fiches par FicheID. Facultatif : une erreur ici ne bloque pas l'appli.
    let lieux = [];
    if (C.lieuxListId) {
      try {
        let u = 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/lists/' + C.lieuxListId + '/items?expand=fields&$top=999';
        while (u) {
          const rep = await fetch(u, { headers: { Authorization: 'Bearer ' + jeton } });
          const j = await rep.json();
          if (!rep.ok || j.error) { console.warn('VPS lieux de diffusion : lecture impossible', rep.status, j.error && j.error.message); break; }
          lieux.push(...j.value); u = j['@odata.nextLink'];
        }
      } catch (e) { console.warn('VPS lieux de diffusion : erreur', e); lieux = [] }
      console.info('VPS lieux de diffusion chargés :', lieux.length);
    }
    // Prestataires : une erreur ici ne bloque pas l'appli
    let prestas = [];
    if (C.prestaListId) {
      try { prestas = await lirePrestas() }
      catch (e) { console.warn('VPS prestataires : lecture impossible', e); S.prestaErr = 'Base des prestataires illisible : ' + (e.message || e) }
    }
    // Déplacements VPS (fichier JSON du site VPS-shp, tiré des notes de frais) : facultatif
    let depl = null;
    if (C.deplPath) {
      try {
        const rep = await fetch('https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + C.deplPath.split('/').map(encodeURIComponent).join('/') + ':/content', { headers: { Authorization: 'Bearer ' + jeton } });
        if (rep.ok) depl = await rep.json(); else console.warn('VPS déplacements : lecture impossible', rep.status);
      } catch (e) { console.warn('VPS déplacements : erreur', e) }
    }
    return { lignes, lieux, prestas, depl, user: compte.username };
  }

  // Lieu de diffusion → { n, a, cp, c, ne, rm, x, yy, fx, fy }
  function versLieu(f, ctx) {
    const l = { n: f.Title || '', a: f.Adresse || '', cp: f.CodePostal || '', c: f.Commune || '', ne: f.NbEcrans != null ? +f.NbEcrans : '',
      rm: f.Remarque || '', actif: f.Actif !== false };
    const la = +f.Latitude, lo = +f.Longitude;
    if (la && lo && ctx.P) {
      if (ctx.P.hdf) { const [x, y] = projeter(ctx.P.hdf, la, lo); l.x = Math.round(x * 10) / 10; l.yy = Math.round(y * 10) / 10 }
      if (ctx.P.fr) { const [x, y] = projeter(ctx.P.fr, la, lo); l.fx = Math.round(x * 10) / 10; l.fy = Math.round(y * 10) / 10 }
    }
    return l;
  }

  // Axe éditorial : LECTURE SEULE de « TB COMITE-EDITORIAL » (vidéos) et de « Bibliothèque Affiche ».
  // Aucune écriture n'est prévue ni possible depuis ce code : seulement des GET.
  async function lireTout(listId, sel) {
    const L = []; let u = 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/lists/' + listId + '/items?$top=999&expand=fields($select=' + sel + ')';
    while (u) { const j = await appel(u); j.value.forEach(it => L.push({ id: +it.id, web: it.webUrl, cr: it.createdDateTime, f: it.fields || {} })); u = j['@odata.nextLink'] }
    return L;
  }
  const versVideo = ({ id, web, f }) => ({ i: id, web, t: f.Title || '', lib: f['Libell_x00e9_'] || '', th: f['Th_x00e9_me'] || '', ed2: f.Editeurs || '', ed: f.VPS_x0020_Editeur || '',
    an: f['ann_x00e9_e'] || '', dco: jour(f['DATE_x0020_Comit_x00e9__x0020_']), avis: f.Avis_x0020_ || '', aut: f.Autorisations || '', fin: f.Fin_x0020__x0020_de_x0020_DROITS || '',
    dec: f.DECISIONS || '', com: f.Commentaire || '', url: f.URL_x0020_ || '', mel: jour(f.VPS_x0020_Mise_x0020_en_x0020_li), mc: f.VPS_x0020_MOTS_x0020_CLEFS_x0020 || '',
    cat: f['VPS_x0020_Cat_x00e9_gories'] || '', son: f.VPS_x0020_Son || '', st: f.VPS_x0020_SOUS_x0020_TITRE || '', lsf: f.VPS_x0020_LSF || '',
    lien: f.LIEN && f.LIEN.Url ? f.LIEN.Url : '', sens: f.PublicSensible || '', num: +f['IDNum_x00e9_rique'] || 0 });
  const versAffiche = ({ id, web, cr, f }) => ({ i: id, url: web, n: f.FileLeafRef || '', t: f.Title || '', st: f.Status || '', cat: f.Format || '', ed: f.Editeurs || '', aut: f.Autorisations || '', cr: jour(cr), dossier: f.ContentType === 'Dossier' });

  // Base des prestataires : liste SharePoint « Prestataires VPS » (jamais dans ce dépôt public)
  const PITEMS = () => 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/lists/' + C.prestaListId + '/items/';
  const PCHAMPS = ['Title', 'Prenom', 'Nom', 'Telephone', 'Mail', 'SiteWeb', 'Adresse', 'CodePostal', 'Commune', 'Reco', 'Electricien', 'Latitude', 'Longitude', 'Alias', 'Remarque', 'Logo'];
  async function lirePrestas() {
    const L = []; let u = PITEMS() + '?expand=fields&$top=999';
    while (u) { const j = await appel(u); j.value.forEach(it => L.push(Object.assign({}, it.fields, { id: +it.id }))); u = j['@odata.nextLink'] }
    return L;
  }
  // Champs à écrire dans la liste : textes vides → null, GPS en nombres
  function versListe(champs) {
    const f = {};
    Object.entries(champs).forEach(([k, v]) => { if (!PCHAMPS.includes(k)) return;
      if (k === 'Latitude' || k === 'Longitude') f[k] = v === '' || v == null || isNaN(+v) ? null : +v;
      else f[k] = v === '' || v == null ? null : String(v) });
    return f;
  }

  // Prestataire (liste « Prestataires VPS ») → { i, n, pn, nm, tel, mail, web, a, cp, c, la, lo, rc, el, al, rm, x, yy }
  function versPresta(id, f, ctx) {
    const u = v => v && v.Url ? v.Url : (v || '');
    const p = { i: +id, n: f.Title || '', pn: f.Prenom || '', nm: f.Nom || '', tel: f.Telephone || '', mail: f.Mail || '', web: u(f.SiteWeb), a: f.Adresse || '',
      cp: f.CodePostal || '', c: f.Commune || '', la: f.Latitude ?? '', lo: f.Longitude ?? '', rc: f.Reco || '', el: f.Electricien || '', al: f.Alias || '', rm: f.Remarque || '', lg: f.Logo || '' };
    if (+p.la && +p.lo && ctx.P && ctx.P.hdf) { const [x, y] = projeter(ctx.P.hdf, +p.la, +p.lo); p.x = Math.round(x * 10) / 10; p.yy = Math.round(y * 10) / 10 }
    else if (p.c && ctx.idx && ctx.geo) { // sans GPS : centre de la commune
      const cand = ctx.idx[norm(p.c)] || [], cc = cand.find(c => c.startsWith(String(p.cp).slice(0, 2))) || (cand.length === 1 ? cand[0] : '');
      if (cc) { p.x = ctx.geo.com[cc][2]; p.yy = ctx.geo.com[cc][3] }
    }
    return p;
  }

  /* ---------- photos déposées depuis le téléphone ---------- */
  const nomDossier = n => String(n || 'Structure').replace(/["*:<>?\/\\|#%~&{}]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '') || 'Structure';
  const cheminURL = c => c.split('/').map(encodeURIComponent).join('/');
  function baseDossier(url, nom, an) {
    if (url) return 'https://graph.microsoft.com/v1.0/shares/u!' + btoa(unescape(encodeURIComponent(url))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-') + '/driveItem';
    return 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + cheminURL(API.dossierParDefaut(nom, an)) + ':';
  }
  async function envoyerPhoto(x) {
    let cible;
    if (x.url) { const d = await appel(baseDossier(x.url) + '?$select=id,parentReference'); cible = 'https://graph.microsoft.com/v1.0/drives/' + d.parentReference.driveId + '/items/' + d.id + ':/' + cheminURL(x.sous + '/' + x.fichier) }
    else cible = 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + cheminURL(API.dossierParDefaut(x.nom, x.an) + '/' + x.sous + '/' + x.fichier);
    const j = await appel(cible + ':/content?@microsoft.graph.conflictBehavior=rename', { method: 'PUT', body: x.blob, headers: { 'Content-Type': x.blob.type || 'image/jpeg' } });
    return { n: j.name, id: j.id, drive: j.parentReference && j.parentReference.driveId };
  }
  // File d'attente des photos (IndexedDB : les photos survivent à la fermeture de la page)
  let nbPhotosAttente = 0, minPhotos = null;
  const base = () => new Promise((ok, ko) => { const q = indexedDB.open('vps-photos', 1); q.onupgradeneeded = () => q.result.createObjectStore('attente', { autoIncrement: true }); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error) });
  const magasin = async (mode, f) => { const db = await base(); return new Promise((ok, ko) => { const t = db.transaction('attente', mode), st = t.objectStore('attente'), r = f(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error) }) };
  async function photoEnAttente(x) { await magasin('readwrite', st => st.add(x)); await compterPhotos() }
  async function compterPhotos() { try { nbPhotosAttente = await magasin('readonly', st => st.count()) || 0 } catch (_) { nbPhotosAttente = 0 } dispatchEvent(new CustomEvent('vps-photos', { detail: { attente: nbPhotosAttente } })); return nbPhotosAttente }
  function planifierPhotos() { clearTimeout(minPhotos); if (nbPhotosAttente) { etat(nbPhotosAttente + ' photo(s) en attente de réseau', true); minPhotos = setTimeout(viderPhotos, 30000) } }
  let photosEnCours = false;
  async function viderPhotos() {
    if (photosEnCours || S.demo || !S.compte) return;
    photosEnCours = true;
    try {
      const db = await base();
      const tout = await new Promise((ok, ko) => { const L = [], q = db.transaction('attente').objectStore('attente').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { L.push([c.key, c.value]); c.continue() } else ok(L) }; q.onerror = () => ko(q.error) });
      for (const [k, x] of tout) {
        try { const res = await envoyerPhoto(x); await magasin('readwrite', st => st.delete(k)); dispatchEvent(new CustomEvent('vps-photo-deposee', { detail: Object.assign({ avant: x.fichier }, res) })) }
        catch (e) { if (e.passagere) break; console.warn('Photo non déposée', x.fichier, e) }
      }
      if (!(await compterPhotos())) etat('Photos déposées à ' + heure());
    } catch (e) { console.warn(e) } finally { photosEnCours = false; planifierPhotos() }
  }
  addEventListener('online', () => viderPhotos());

  const nomBrouillon = g => g === 'cr' ? 'brouillon-cr.json' : 'brouillon-certificat.json';
  // Adresse d'un fichier dans le dossier de la structure (à compléter par son nom puis ':' ou ':/content')
  const BASES = {};
  async function baseFichiers(url, nom, an) {
    const k = url || ('#' + nom + '|' + an);
    if (!BASES[k]) BASES[k] = url ? appel(baseDossier(url) + '?$select=id,parentReference').then(d => 'https://graph.microsoft.com/v1.0/drives/' + d.parentReference.driveId + '/items/' + d.id + ':/').catch(e => { delete BASES[k]; throw e })
      : Promise.resolve('https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + cheminURL(API.dossierParDefaut(nom, an)) + '/');
    return BASES[k];
  }
  const API = window.VPSDATA = {
    versFiche, suivi, jour, insererSuivi,
    get demo() { return S.demo },
    // Fichiers du dossier SharePoint d'une structure (lien partagé → contenu du dossier)
    // Sans lien sur la fiche : dossier par défaut 02 - ACCOMPAGNEMENTS/X- <année du primo contact>/<structure> (vide s'il n'existe pas)
    async fichiers(url, nom, an) {
      let j;
      try { j = await appel(baseDossier(url, nom, an) + '/children?$select=id,name,webUrl,lastModifiedDateTime,folder,parentReference&$top=200') }
      catch (e) { if (!url && /not found|introuvable|404/i.test(e.message)) return []; throw e }
      return (j.value || []).map(f => ({ n: f.name, url: f.webUrl, d: jour(f.lastModifiedDateTime), dossier: !!f.folder, id: f.id, drive: f.parentReference && f.parentReference.driveId }))
        .sort((a, b) => (b.dossier - a.dossier) || String(b.d).localeCompare(String(a.d)));
    },
    // Photos du dossier SharePoint d'une structure (dossier et sous-dossiers sur deux niveaux), LECTURE SEULE.
    // → [{ n, id, drive, sous, d }] ; le contenu se lit à la demande par image(drive, id).
    // Sans lien de dossier sur la fiche : dossier « 02 - ACCOMPAGNEMENTS/X- <année>/<structure> » du site VPS (vide s'il n'existe pas).
    async photos(url, nom, an) {
      const sel = '?$select=id,name,file,folder,lastModifiedDateTime,parentReference&$top=200';
      const out = [], img = f => f.file && /^image\/(jpeg|png|gif|webp|heic|heif)$/i.test(f.file.mimeType || '') || /\.(jpe?g|png|webp|heic)$/i.test(f.name);
      const tour = async (items, sous, niveau) => {
        for (const f of items) {
          if (img(f)) out.push({ n: f.name, id: f.id, drive: f.parentReference && f.parentReference.driveId, sous, d: jour(f.lastModifiedDateTime) });
          else if (f.folder && niveau < 2 && out.length < 120) {
            const j = await appel('https://graph.microsoft.com/v1.0/drives/' + f.parentReference.driveId + '/items/' + f.id + '/children' + sel);
            await tour(j.value || [], (sous ? sous + ' / ' : '') + f.name, niveau + 1);
          }
        }
      };
      let j;
      try { j = await appel(baseDossier(url, nom, an) + '/children' + sel) } catch (e) { if (!url && /not found|introuvable|404/i.test(e.message)) return out; throw e }
      await tour(j.value || [], '', 0);
      return out;
    },
    // ÉCRITURE, toujours à ton geste : dépose une photo prise ou choisie sur le téléphone dans le dossier de la structure,
    // sous-dossier « Photos visite <date> » (créé au besoin, comme le dossier de la structure s'il n'existe pas).
    // Jamais d'écrasement (un nom déjà pris est renommé). Hors réseau : la photo attend dans le téléphone et part au retour du réseau.
    // → { n (nom final), id, drive } ou { attente: true }
    async deposerPhoto(url, nom, sous, fichier, blob, an) {
      if (S.demo) return { n: fichier, demo: true };
      try { return await envoyerPhoto({ url, nom, sous, fichier, blob, an }) }
      catch (e) { if (!e.passagere) throw e; await photoEnAttente({ url, nom, sous, fichier, blob, an }); planifierPhotos(); return { n: fichier, attente: true } }
    },
    photosEnAttente: () => nbPhotosAttente,
    anDossier: r => ((r && r.j && r.j.PrimoContact) || '').slice(0, 4),
    dossierParDefaut: (nom, an) => '02 - ACCOMPAGNEMENTS/X- ' + (/^\d{4}$/.test(an || '') ? an : new Date().getFullYear()) + '/' + nomDossier(nom),
    // Texte d'un fichier du dossier d'une structure (ex. proposition-cr.json déposée par Claude), LECTURE SEULE ; '' s'il n'existe pas
    async lireTexte(url, nom) {
      const b64 = btoa(unescape(encodeURIComponent(url))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
      const j = await appel('https://graph.microsoft.com/v1.0/shares/u!' + b64 + '/driveItem/children?$select=id,name,parentReference&$top=200');
      const f = (j.value || []).find(x => x.name.toLowerCase() === nom.toLowerCase());
      if (!f) return '';
      return (await this.image(f.parentReference.driveId, f.id)).text();
    },
    // Modèle Word lu dans le site VPS (chemin depuis la racine de la bibliothèque), LECTURE SEULE → octets
    async modele(chemin) {
      if (!chemin) throw new Error('chemin du fichier non renseigné (config.js)');
      const jeton = await jetonFrais();
      if (!jeton) throw new Error('reconnexion Microsoft nécessaire');
      const rep = await fetch('https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + chemin.split('/').map(encodeURIComponent).join('/') + ':/content', { headers: { Authorization: 'Bearer ' + jeton } });
      if (!rep.ok) throw new Error('fichier introuvable dans le site VPS (' + rep.status + ') : ' + chemin);
      return new Uint8Array(await rep.arrayBuffer());
    },
    // ÉCRITURE, au geste de l'utilisateur seulement : dépose un document fabriqué par l'appli (certificat) dans le dossier
    // de la structure, sans jamais écraser (un nom pris est renommé) ; avec pdf, SharePoint en tire aussi le PDF, déposé à côté.
    // → { word: {n, url}, pdf: {n, url} | null, erreurPdf }
    async deposerDocument(url, nom, fichier, blob, pdf, an) {
      const base = url ? await appel(baseDossier(url) + '?$select=id,parentReference').then(d => 'https://graph.microsoft.com/v1.0/drives/' + d.parentReference.driveId + '/items/' + d.id + ':/')
        : 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + cheminURL(API.dossierParDefaut(nom, an)) + '/';
      const mettre = (n, b, type) => appel(base + encodeURIComponent(n) + ':/content?@microsoft.graph.conflictBehavior=rename', { method: 'PUT', body: b, headers: { 'Content-Type': type } });
      const w = await mettre(fichier, blob, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      const out = { word: { n: w.name, url: w.webUrl, id: w.id, drive: w.parentReference && w.parentReference.driveId }, pdf: null };
      if (!pdf) return out;
      // PDF fourni par l'appli (tiré de l'écran) : déposé tel quel à côté du Word
      if (pdf instanceof Blob) { try { const p = await mettre(w.name.replace(/\.docx$/i, '') + '.pdf', pdf, 'application/pdf'); out.pdf = { n: p.name, url: p.webUrl, id: p.id, drive: p.parentReference && p.parentReference.driveId } } catch (e) { out.erreurPdf = e.message || String(e) } return out }
      try {
        const jeton = await jetonFrais();
        let rep = null;
        for (let k = 0; k < 4 && !(rep && rep.ok); k++) { if (k) await pause(2500); rep = await fetch('https://graph.microsoft.com/v1.0/drives/' + w.parentReference.driveId + '/items/' + w.id + '/content?format=pdf', { headers: { Authorization: 'Bearer ' + jeton } }) }
        if (!rep.ok) throw new Error('conversion PDF refusée (' + rep.status + ')');
        const p = await mettre(w.name.replace(/\.docx$/i, '') + '.pdf', await rep.blob(), 'application/pdf');
        out.pdf = { n: p.name, url: p.webUrl, id: p.id, drive: p.parentReference && p.parentReference.driveId };
      } catch (e) { out.erreurPdf = e.message || String(e) }
      return out;
    },
    // Ouvre un fichier du dossier avec le compte connecté à l'appli, sans passer par une appli du téléphone
    // (dont le compte peut être différent) : Word, Excel, PowerPoint convertis en PDF par SharePoint, le reste tel quel.
    // Le fichier est remis au téléphone, qui l'ouvre avec sa visionneuse. LECTURE SEULE.
    async ouvrirLocal(drive, id, nom) {
      const office = /\.(docx?|xlsx?|pptx?|odt|rtf)$/i.test(nom || '');
      const jeton = await jetonFrais();
      if (!jeton) throw new Error('reconnexion Microsoft nécessaire');
      let rep = null;
      for (let k = 0; k < 3 && !(rep && rep.ok); k++) { if (k) await pause(2000); rep = await fetch('https://graph.microsoft.com/v1.0/drives/' + drive + '/items/' + id + '/content' + (office ? '?format=pdf' : ''), { headers: { Authorization: 'Bearer ' + jeton } }) }
      if (!rep.ok) throw new Error('fichier illisible (' + rep.status + ')');
      const b = await rep.blob(), n = office ? String(nom).replace(/\.[^.]+$/, '') + '.pdf' : nom;
      const u = URL.createObjectURL(office ? new Blob([b], { type: 'application/pdf' }) : b);
      Object.assign(document.createElement('a'), { href: u, download: n }).click();
      setTimeout(() => URL.revokeObjectURL(u), 120000);
    },
    // Brouillon d'un document (compte rendu, certificat) gardé dans le dossier de la structure : brouillon-cr.json /
    // brouillon-certificat.json. Lu à l'ouverture de l'onglet (null s'il n'existe pas) ; réécrit à chaque enregistrement
    // (c'est le seul fichier remplacé, sa fonction étant d'être à jour).
    async lireBrouillon(url, nom, an, genre) {
      try { const j = await appel((await baseFichiers(url, nom, an)) + encodeURIComponent(nomBrouillon(genre)) + ':?$select=id,parentReference'); return JSON.parse(await (await this.image(j.parentReference.driveId, j.id)).text()) }
      catch (e) { if (/not found|introuvable|404|itemNotFound/i.test(e.message)) return null; throw e }
    },
    async ecrireBrouillon(url, nom, an, genre, obj) {
      await appel((await baseFichiers(url, nom, an)) + encodeURIComponent(nomBrouillon(genre)) + ':/content?@microsoft.graph.conflictBehavior=replace', { method: 'PUT', body: JSON.stringify(obj), headers: { 'Content-Type': 'application/json' } });
    },
    // Aperçu PDF d'un document NON déposé : le Word est posé dans un dossier de travail du site (config apercuPath,
    // hors du dossier de la structure, remplacé à chaque aperçu), SharePoint le convertit, le PDF est remis à l'écran.
    async apercuPDF(blob, nomFichier) {
      const chemin = (C.apercuPath || '02 - ACCOMPAGNEMENTS/00- MODELES APPLI/Apercus') + '/' + String(nomFichier).replace(/[\\/:*?"<>|#%]/g, ' ');
      const w = await appel('https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/drive/root:/' + cheminURL(chemin) + ':/content?@microsoft.graph.conflictBehavior=replace', { method: 'PUT', body: blob, headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' } });
      await this.ouvrirLocal(w.parentReference.driveId, w.id, w.name);
    },
    async image(drive, id) {
      const jeton = await jetonFrais();
      if (!jeton) throw new Error('reconnexion Microsoft nécessaire');
      const rep = await fetch('https://graph.microsoft.com/v1.0/drives/' + drive + '/items/' + id + '/content', { headers: { Authorization: 'Bearer ' + jeton } });
      if (!rep.ok) throw new Error('photo illisible (' + rep.status + ')');
      return rep.blob();
    },
    // Remplace tout le Suivi, seulement s'il n'a pas changé depuis son chargement dans l'appli
    async remplacerSuivi(id, ancien, nouveau) {
      const avant = await appel(ITEMS() + id + '/fields?$select=HistoriquePlanner');
      const n = t => String(t || '').replace(/\r\n/g, '\n').trim();
      if (n(avant.HistoriquePlanner) !== n(ancien)) throw new Error('le Suivi a été modifié ailleurs entre-temps : recharge la page (F5) et recommence');
      await appel(ITEMS() + id + '/fields', { method: 'PATCH', body: JSON.stringify({ HistoriquePlanner: nouveau }) });
      return this.relire(id);
    },
    // Relit une fiche et la renvoie au format de l'appli
    async relire(id) {
      const j = await appel(ITEMS() + id + '?expand=fields');
      S.brut[+j.id] = j.fields || {};
      return versFiche(j.id, j.fields || {}, S.ctx);
    },
    // Écrit des champs ; si « entree » est donné, l'ajoute au Suivi relu juste avant (rien n'est écrasé)
    async ecrire(id, champs, entree) {
      try { const res = await ecrireDirect(id, champs, entree); etat('Enregistré à ' + heure()); return res }
      catch (err) {
        if (!err.passagere) throw err;
        const file = lireFile(); file.push({ id, champs, entree, t: Date.now() }); garderFile(file);
        etat('Non enregistré · nouvel essai dans 30 s', true); planifier();
        const x = new Error('connexion momentanément indisponible : la modification est gardée et sera enregistrée automatiquement'); x.enAttente = true; throw x;
      }
    },
    enAttente: () => lireFile().length,
    // projection latitude/longitude sur un fond de carte ('hdf' ou 'fr'), pour les modules de carte
    projeter: (zone, la, lo) => (S.ctx && S.ctx.P && S.ctx.P[zone]) ? projeter(S.ctx.P[zone], la, lo) : null,
    // Crée une fiche (bouton « Nouvel accompagnement ») : étape Projet, primo contact du jour, une ligne au Suivi
    async creer(c) {
      const d = new Date(), iso = d.toISOString().slice(0, 10);
      const fr = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getFullYear()).slice(2);
      const f = { Title: String(c.t || '').trim(), Parcours: c.p || 'Financé', Statut: '1- Projet', QuiALaMain: 'Moi',
        PrimoContact: dateSP(iso), HistoriquePlanner: fr + ' : Primo contact' };
      if (c.ty) f.TypeStructure = c.ty;
      if (c.c) f.Commune = String(c.c).trim();
      if (!f.Title) throw new Error('le nom de la structure est obligatoire');
      if (S.demo) return versFiche(Date.now() % 100000, f, S.ctx);
      const j = await appel(ITEMS(), { method: 'POST', body: JSON.stringify({ fields: f }) });
      return this.relire(j.id);
    },
    // Axe éditorial, chargé seulement à l'ouverture de l'onglet (lecture seule)
    async lireEdito() {
      if (S.demo) { const d = await fetch('demo/edito.json').then(r => r.json()); const m = x => ({ id: x.id, web: x.webUrl, cr: x.createdDateTime, f: x.fields }); return { videos: d.videos.map(x => versVideo(m(x))), affiches: d.affiches.map(x => versAffiche(m(x))) } }
      if (!C.editoListId) throw new Error('liste du comité éditorial non configurée');
      const v = await lireTout(C.editoListId, 'Title,Libell_x00e9_,Th_x00e9_me,Editeurs,ann_x00e9_e,DATE_x0020_Comit_x00e9__x0020_,Avis_x0020_,Autorisations,Fin_x0020__x0020_de_x0020_DROITS,DECISIONS,Commentaire,URL_x0020_,VPS_x0020_Mise_x0020_en_x0020_li,VPS_x0020_MOTS_x0020_CLEFS_x0020,VPS_x0020_Editeur,VPS_x0020_Cat_x00e9_gories,VPS_x0020_Son,VPS_x0020_SOUS_x0020_TITRE,VPS_x0020_LSF,LIEN,PublicSensible,IDNum_x00e9_rique');
      let a = [];
      if (C.affichesListId) { try { a = (await lireTout(C.affichesListId, 'FileLeafRef,Title,Status,Format,Editeurs,Autorisations,ContentType')).map(versAffiche).filter(x => !x.dossier && /\.[a-z0-9]{2,5}$/i.test(x.n)) } catch (e) { console.warn('VPS affiches : lecture impossible', e) } }
      // les lignes vides (sans titre ni libellé) sont ignorées
      return { videos: v.map(versVideo).filter(x => x.t || x.lib), affiches: a };
    },
    get prestaErreur() { return S.prestaErr || '' },
    get prestaEcriture() { return S.demo || !!(C.prestaListId && !S.prestaErr) },
    // Crée (id vide) ou modifie un prestataire, puis le renvoie relu
    async ecrirePresta(id, champs) {
      if (S.demo) {
        const n = id || Math.max(0, ...Object.keys(S.dp).map(Number)) + 1;
        S.dp[n] = Object.assign({}, S.dp[n], champs); return versPresta(n, S.dp[n], S.ctx);
      }
      const f = versListe(champs);
      if (id) {
        await appel(PITEMS() + id + '/fields', { method: 'PATCH', body: JSON.stringify(f) });
        const j = await appel(PITEMS() + id + '?expand=fields');
        return versPresta(+j.id, j.fields || {}, S.ctx);
      }
      if (!f.Title) throw new Error('le nom du prestataire est obligatoire');
      Object.keys(f).forEach(k => { if (f[k] == null) delete f[k] }); // création : champs vides omis
      const j = await appel(PITEMS(), { method: 'POST', body: JSON.stringify({ fields: f }) });
      return versPresta(+j.id, j.fields || {}, S.ctx);
    },
    async load(geo) {
      const P = await fetch('proj.json').then(r => r.json()).catch(() => null);
      const idx = {};
      if (geo) Object.entries(geo.com).forEach(([c, a]) => { const k = norm(a[0]); (idx[k] = idx[k] || []).push(c) });
      if (C.apercu || /[?&]demo\b/.test(location.search)) {
        const d = await fetch('demo/fiches.json').then(r => r.json());
        S.demo = true; S.ctx = { P, idx, geo };
        const pr = await fetch('demo/prestataires.json').then(r => r.json()).catch(() => []);
        S.dp = Object.fromEntries(pr.map((f, k) => [k + 1, f]));
        return { fiches: d, journaux: {}, prestas: pr.map((f, k) => versPresta(k + 1, f, S.ctx)), demo: true };
      }
      const g = await graph();
      if (!g) return null; // redirection vers la connexion Microsoft en cours
      const ctx = S.ctx = { P, idx, geo }, fiches = [], journaux = {};
      g.lignes.forEach(l => { const { r, texte } = versFiche(l.id, l.fields || {}, ctx); S.brut[r.i] = l.fields || {}; fiches.push(r); journaux[r.i] = texte });
      if (lireFile().length) setTimeout(viderFile, 1500); // écritures restées en attente lors d'une visite précédente
      const parFiche = {};
      (g.lieux || []).forEach(it => { const f = it.fields || {}; const k = +f.FicheID; if (!k) return; (parFiche[k] = parFiche[k] || []).push(versLieu(f, ctx)) });
      fiches.forEach(r => { if (parFiche[r.i]) r.lieux = parFiche[r.i].sort((a, b) => (a.c + a.n).localeCompare(b.c + b.n)) });
      return { fiches, journaux, prestas: g.prestas.map(f => versPresta(f.id, f, ctx)), depl: g.depl, user: g.user };
    }
  };
})();
