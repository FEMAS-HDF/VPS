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
      i: String(id), t: f.Title || '', s: f.Statut || '', p: f.Parcours || '', ty: f.TypeStructure || '',
      c: f.Commune || '', d: f.Departement || '', cp: f.CodePostal || '', q: f.QuiALaMain || '',
      rel: jour(f.ProchaineRelance), ct: f.ContactPrincipal || '', ars: f.ChargeARS || '', pr: f.Prestataire || '',
      ne: f.NbEcrans != null ? f.NbEcrans : '', dv: f.MontantDevis != null ? f.MontantDevis : '',
      ao: f.ActionsOuvertes || '', ps: f.PointSituation || '',
      id: f.Identifiant || f.FINESS || '', it: f.TypeIdentifiant || (f.FINESS ? 'FINESS' : ''),
      y: Array.isArray(f.AnneesAccomp) ? f.AnneesAccomp : (f.AnneesAccomp ? String(f.AnneesAccomp).split(/;#|,\s*/).filter(Boolean) : []),
      ns: s.lignes.length, sv: s.lignes.slice(0, 5), j: {},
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

  async function graph() {
    const app = new msal.PublicClientApplication({
      auth: { clientId: C.clientId, authority: 'https://login.microsoftonline.com/' + C.tenantId, redirectUri: location.origin + location.pathname.replace(/\/$/, '') }, // sans barre finale, comme dans Entra ID (ex. https://apps.femas-hdf.fr/VPS) // l'adresse doit figurer telle quelle dans Entra ID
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
    let jeton;
    try { jeton = (await app.acquireTokenSilent({ scopes: C.scopes, account: compte })).accessToken }
    catch (e) { await app.acquireTokenRedirect({ scopes: C.scopes, account: compte }); return null }
    let url = 'https://graph.microsoft.com/v1.0/sites/' + C.siteId + '/lists/' + C.listId + '/items?expand=fields&$top=999';
    const lignes = [];
    while (url) {
      const rep = await fetch(url, { headers: { Authorization: 'Bearer ' + jeton } });
      const j = await rep.json();
      if (!rep.ok || j.error) throw new Error((j.error && j.error.message) || ('Graph ' + rep.status));
      lignes.push(...j.value); url = j['@odata.nextLink'];
    }
    return { lignes, user: compte.username };
  }

  window.VPSDATA = {
    versFiche, suivi, jour,
    async load(geo) {
      const P = await fetch('proj.json').then(r => r.json()).catch(() => null);
      const idx = {};
      if (geo) Object.entries(geo.com).forEach(([c, a]) => { const k = norm(a[0]); (idx[k] = idx[k] || []).push(c) });
      if (/[?&]demo\b/.test(location.search)) {
        const d = await fetch('demo/fiches.json').then(r => r.json());
        return { fiches: d, journaux: {}, demo: true };
      }
      const g = await graph();
      if (!g) return null; // redirection vers la connexion Microsoft en cours
      const ctx = { P, idx, geo }, fiches = [], journaux = {};
      g.lignes.forEach(l => { const { r, texte } = versFiche(l.id, l.fields || {}, ctx); fiches.push(r); journaux[r.i] = texte });
      return { fiches, journaux, user: g.user };
    }
  };
})();
