/* Compte rendu de visite et certificat de conformité, en vue « document » dans les onglets de la fiche.
   Circuit (décidé avec Seb, 31/12/26) :
   1. Seb dépose dans le dossier SharePoint de la structure : photos, compte rendu Upmeet, notes de visite.
   2. Sur sa demande (« CR/ » + structure), Claude rédige la proposition et la dépose dans ce dossier
      sous le nom « proposition-cr.json » (ou « proposition-certificat.json ») — format : l'objet rendu par
      proposerCR / proposerCert ci-dessous ; les photos sont désignées par leur nom de fichier dans le dossier.
   3. L'onglet affiche la proposition (sinon un pré-remplissage depuis la fiche, avec les textes habituels de Seb),
      Seb corrige directement dans le document, puis crée le Word (« Créer le Word » : téléchargement local).
   Aucune écriture spontanée : ce module n'écrit rien dans SharePoint. Le modèle « 00- CR VIERGE » n'est pas touché.
   Si le document existe déjà dans le dossier, l'onglet le montre et ne propose rien (bouton « Préparer une nouvelle version »).
   Classement par année : dossier « 02 - ACCOMPAGNEMENTS/X- AAAA » (année de la date du document).
   window.PROPOSITIONS = { panneau(el, r, genre, suivi, ctx), proposerCR, proposerCert, WORD } */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const auj = () => new Date().toISOString().slice(0, 10);
  const frL = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const frC = d => d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) + '/' + String(d).slice(2, 4) : '';
  const eur = n => n === '' || n == null || isNaN(+String(n).replace(',', '.')) ? '' : (+String(n).replace(',', '.')).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const nomCourt = r => String(r.t || '').split(/\s+[–-]\s+/)[0];
  const tel = ct => (String(ct || '').match(/(?:\+33\s?|0)[1-9](?:[\s.]?\d\d){4}/) || [''])[0];
  const mail = ct => (String(ct || '').match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [''])[0];
  const nbEcrans = r => r.ne || (r.lieux || []).reduce((a, l) => a + (+l.ne || 0), 0) || '';

  /* ---------- Textes habituels de Seb (repris de ses comptes rendus) ---------- */
  const RECO_DEFAUT = n => [
    'Configuration ' + (n || '…'),
    'L\'implantation de :',
    '➢ ' + (n || '…') + ' écrans affichage dynamique ou Smart TV env. 43 pouces.',
    'Impératif : planification allumage et extinction et BOOT sur supports amovibles. Gamme affichage dynamique LG ou Iiyama.',
    '➢ ' + (n || '…') + ' supports muraux type VESA',
    '➢ Pour pilotage centralisé : ' + (n || '…') + ' Strong Leap S3+ V2 sur raccordement RJ45'
  ].join('\n');
  const DEROULE_DEFAUT = [
    'Faire réaliser un devis sur la base des recommandations ci-dessus',
    'Faire réaliser les devis électriques si nécessaire',
    'Co-validation du devis (financier et technique)',
    'Transfert des éléments au chargé de territoire pour CPOM / Démarches simplifiées',
    'Installation après versement des fonds, ou par anticipation sur trésorerie',
    'Ouverture des accès, selon les choix organisationnels pour le pilotage'
  ].join('\n');
  const STATUTS = ['À installer', 'À confirmer', 'Existant', 'Travaux requis'];

  const proposerCR = r => {
    const L = (r.lieux || []).filter(l => l.actif !== false), ne = nbEcrans(r);
    const ct = String(r.ct || '').split(/\s+[–-]\s+|\n/).map(x => x.trim()).filter(Boolean);
    const date = (r.j && r.j.VisiteSite) || auj();
    const salle = n => ({ local: n, prevu: '1 écran 43" + 1 box + support', statut: 'À installer', obs: '', photos: [] });
    return {
      date, intervenant: 'S. PREVOST', structure: nomCourt(r), finess: r.it === 'FINESS' || !r.it ? r.id || '' : '', ars: r.ars || '',
      inter: ct[0] || '', interTel: tel(r.ct), interMail: mail(r.ct), leader: '', leaderTel: '', leaderMail: '',
      maturite: '', adhesion: '', obs: '', service: 'Accompagnement Affichage dynamique', contexte: '', autres: '', dispo: '',
      descriptif: 'Attendu : mise en place d\'écrans d\'affichage dynamique à destination des patients au sein de la ' + nomCourt(r) + '.\nVisite de site réalisée le ' + frL(date) + ' pour état des lieux et recommandations techniques.',
      locaux: L.length ? L.flatMap(l => Array.from({ length: Math.max(1, +l.ne || 1) }, (_, k) => salle((l.n || 'Salle') + (+l.ne > 1 ? ' – salle ' + (k + 1) : ''))))
        : Array.from({ length: Math.max(1, +ne || 1) }, (_, k) => salle('Salle ' + (k + 1))),
      vigilance: '', info: 'Cotisation SACEM à envisager pour la mise en œuvre.',
      config: String(ne || ''), nb: String(ne || ''), taille: '43', option: '', box: (ne ? ne + ' ' : '') + 'Strong Leap S3+ V2', recoCompl: '(Évaluer variable sur la duplication de signal avec splitter)',
      deroule: DEROULE_DEFAUT,
      suivi: 'Prévoir suivi devis et recommandation auprès des prestataires avec S. PREVOST'
    };
  };
  const proposerCert = r => {
    const L = (r.lieux || []).filter(l => l.actif !== false), ne = nbEcrans(r);
    return {
      date: auj(), contact: String(r.ct || '').split(/\s+[–-]\s+|\n/)[0].trim(), commune: [r.c, r.cp && '(' + r.cp + ')'].filter(Boolean).join(' '),
      structure: nomCourt(r), finess: r.it === 'FINESS' || !r.it ? r.id || '' : '', tel: tel(r.ct),
      localisation: L.map((l, k) => 'Site ' + (k + 1) + ' – ' + [l.n, l.a, l.c].filter(Boolean).join(', ') + (l.ne ? ' : ' + l.ne + ' écran' + (l.ne > 1 ? 's' : '') : '')).join(' – '),
      affichage: 'Écran mural',
      fir: ne ? 'La structure sollicite la mobilisation du FIR pour ' + ne + ' forfait' + (ne > 1 ? 's' : '') + ' (1 500 € par écran, soit ' + eur(ne * 1500) + ').' : '',
      prestataire: r.pr || '', devis: '', equipements: '',
      ht: r.dv !== '' && r.dv != null ? (Math.round(r.dv / 1.2 * 100) / 100).toFixed(2) : '', ttc: r.dv !== '' && r.dv != null ? String(r.dv) : '',
      delai: 'Installation à programmer avec le prestataire après accord du financement FIR.',
      appareils: ne ? ne + ' écran' + (ne > 1 ? 's' : '') + (L.length > 1 ? ' en multisite' : '') : '', referent: 'PREVOST Sébastien'
    };
  };

  /* ---------- Vue document ---------- */
  const E = (k, v, cls, ph) => { const t = /\bin\b/.test(cls || '') ? 'span' : 'div'; return '<' + t + ' class="ed ' + (cls || '') + '" contenteditable="true" spellcheck="true" data-k="' + k + '" data-ph="' + esc(ph || '…') + '">' + esc(v) + '</' + t + '>' };
  const champ = (k, v, lib, ph) => '<div class="cf">' + E(k, v, '', ph) + '<span>' + lib + '</span></div>';
  const barre = t => '<div class="bar">' + t + '</div>';
  const vignette = n => '<span class="vg" data-ph="' + esc(n) + '" title="' + esc(n) + '"><img alt="" data-src="' + esc(n) + '"><button type="button" class="vg-x" title="Retirer">×</button></span>';
  const ligne = x => '<tr><td>' + E('local', x.local, 'l') + '</td><td><div class="ph">' + (x.photos || []).map(vignette).join('') +
    '<button type="button" class="ph-plus" title="Ajouter des photos du dossier">+ photo</button></div></td><td>' + E('prevu', x.prevu, 'l') + '</td>' +
    '<td><select data-l="statut">' + STATUTS.map(s => '<option' + (s === x.statut ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></td>' +
    '<td>' + E('obs', x.obs, 'l', 'Observations') + '</td><td><button type="button" class="pr-x" title="Retirer la salle">×</button></td></tr>';

  const feuilleCR = P => '<div class="feuille cr">' +
    '<div class="fx-t">FICHE ACCOMPAGNEMENT VPS</div>' +
    '<div class="g2">' + champ('date', frL(P.date), 'Date', 'jj/mm/aaaa') + champ('intervenant', P.intervenant, 'Intervenant') + '</div>' +
    '<div class="g2">' + champ('structure', P.structure, 'Structure') + champ('finess', P.finess, 'FINESS') + '</div>' +
    '<div class="g2">' + champ('ars', P.ars, 'Chargé de territoire') + '<div></div></div>' +
    '<div class="fx-s">Informations contact</div>' +
    '<div class="g3">' + champ('inter', P.inter, 'Interlocuteur') + champ('interTel', P.interTel, 'Téléphone') + champ('interMail', P.interMail, '@') + '</div>' +
    '<div class="g3">' + champ('leader', P.leader, 'Leader') + champ('leaderTel', P.leaderTel, 'Téléphone') + champ('leaderMail', P.leaderMail, '@') + '</div>' +
    '<div class="g2">' + champ('maturite', P.maturite, 'Maturité / Compo') + '<div></div></div>' +
    '<div class="g2">' + champ('adhesion', P.adhesion, 'Date adhésion') + champ('obs', P.obs, 'Obs') + '</div>' +
    '<div class="g2">' + champ('service', P.service, 'Demandes de service') + champ('contexte', P.contexte, 'Contexte') + '</div>' +
    '<div class="g2">' + champ('autres', P.autres, 'Demandes autres/spéciales') + champ('dispo', P.dispo, 'Disponibilité pour suivis') + '</div>' +
    '<div class="fx-h">PROJET AFFICHAGE DYNAMIQUE</div>' +
    barre('DESCRIPTIF PROJET') + E('descriptif', P.descriptif, 'bloc') +
    barre('OBSERVATIONS SUR SITE') +
    '<table class="obs"><thead><tr><th>Local / Salle</th><th>Photos</th><th>Installation prévue</th><th>Statut</th><th>Observations</th><th></th></tr></thead><tbody>' +
    P.locaux.map(ligne).join('') + '</tbody></table><button type="button" class="pr-plus">+ Ajouter une salle</button>' +
    barre('POINTS DE VIGILANCE') + E('vigilance', P.vigilance, 'bloc', 'Un point par ligne') +
    '<div class="info"><b>Info complémentaire</b> ' + E('info', P.info, 'in') + '</div>' +
    barre('RECOMMANDATIONS TECHNIQUES POUR DEVIS') +
    '<div class="reco"><p><b>Configuration</b> ' + E('config', P.config, 'in c') + '<span class="ill">illustrations du modèle (solutions sans fil à éviter, option boîtier, support, boîtiers)</span></p>' +
    '<p>L\'implantation de</p><p class="pu">• ' + E('nb', P.nb, 'in c') + ' écrans affichage dynamique ou Smart TV env. ' + E('taille', P.taille, 'in c') + ' pouces.<br><b>Impératif : planification allumage et extinction et BOOT sur supports amovibles</b></p>' +
    '<p>Gamme affichage dynamique LG ou Iiyama. ' + E('option', P.option, 'in', 'option') + '</p>' +
    '<p>Pour pilotage centralisé : ' + E('box', P.box, 'in') + ' sur raccordement sur RJ45</p>' + E('recoCompl', P.recoCompl, 'bloc', 'Compléments (travaux, options…)') + '</div>' +
    barre('PROPOSITION DÉROULÉ') + E('deroule', P.deroule, 'bloc puces') +
    barre('SUIVI') + E('suivi', P.suivi, 'bloc puces') + '</div>';

  const feuilleCert = P => '<div class="feuille cert">' +
    '<div class="ct-t">Attestation conformité</div><div class="ct-s">Écrans de prévention</div>' +
    '<p class="ct-i">Attestation garantissant la conformité technique des installations d\'affichage dynamique soumises par voie de devis. Dans le cadre de l\'« Aide au fonctionnement : information des usagers », les installations techniques doivent être compatibles avec l\'utilisation de la plateforme VidéoPrev Santé.</p>' +
    barre('I. INFORMATIONS GÉNÉRALES') +
    '<div class="g3">' + champ('date', frL(P.date), 'Date') + champ('contact', P.contact, 'Contacts') + champ('commune', P.commune, 'Commune') + '</div>' +
    '<div class="g3">' + champ('structure', P.structure, 'Structure') + champ('finess', P.finess, 'FINESS') + champ('tel', P.tel, 'Téléphone') + '</div>' +
    barre('II. PROJET D\'AFFICHAGE DYNAMIQUE') +
    '<div class="lb">2. Localisation prévue</div>' + E('localisation', P.localisation, 'bloc') +
    '<div class="lb">3. Type d\'affichage dynamique envisagé</div>' + E('affichage', P.affichage, 'bloc') +
    '<div class="lb">À noter</div>' + E('fir', P.fir, 'bloc') +
    barre('III. DÉTAILS TECHNIQUES DES DEVIS') +
    '<div class="g2">' + champ('prestataire', P.prestataire, '4. Entreprise prestataire') + champ('devis', P.devis, 'Devis (n° et date)') + '</div>' +
    '<div class="lb">5. Équipements et services fournis</div>' + E('equipements', P.equipements, 'bloc', 'Écrans (taille, résolution), boîtier de diffusion, installation') +
    '<div class="g2">' + champ('ht', P.ht, '6. Montant HT (€)') + champ('ttc', P.ttc, 'Montant TTC (€)') + '</div>' +
    '<div class="lb">8. Délai estimé de réalisation</div>' + E('delai', P.delai, 'bloc') +
    barre('IV. VALIDATION DE LA CONFORMITÉ TECHNIQUE') +
    '<div class="g2">' + champ('appareils', P.appareils, 'Nombre d\'appareils envisagé') + champ('referent', P.referent, 'Référent technique FEMAS') + '</div></div>';

  /* ---------- État par fiche et par document (gardé pendant la session) ---------- */
  const ETAT = {};   // « fiche|genre » → { P, source, nouvelle }
  const PHOTOS = {}; // fiche → { liste, urls, blobs }

  async function chargerProposition(r, genre) {
    // Proposition rédigée par Claude et déposée dans le dossier de la structure (si elle existe)
    if (VPSDATA.demo || !r.dos || !VPSDATA.lireTexte) return null;
    try { const t = await VPSDATA.lireTexte(r.dos, genre === 'cr' ? 'proposition-cr.json' : 'proposition-certificat.json'); return t ? JSON.parse(t) : null } catch (_) { return null }
  }

  function panneau(el, r, genre, suivi, ctx) {
    const cle = r.i + '|' + genre, ex = (ctx.existants || [])[0];
    const titre = genre === 'cr' ? 'Compte rendu de visite' : 'Certificat de conformité';
    const env = r.j && r.j[genre === 'cr' ? 'CREnvoye' : 'AttestationEnvoyee'];
    let st = ETAT[cle];
    // Déjà dans le dossier : on montre le document, on ne propose rien
    if (ex && !(st && st.nouvelle)) {
      const pdf = f => /\.pdf$/i.test(f.n);
      el.innerHTML = '<div class="dstat ok"><div><b>' + titre + '</b><span>déjà dans le dossier' + (env ? ' · envoyé le ' + frC(env) : '') + '</span></div>' +
        '<div class="dact">' + ex.v.map(f => '<a class="btn" href="' + esc(f.url || '#') + '" target="_blank" rel="noopener">Ouvrir le ' + (pdf(f) ? 'PDF' : 'Word') + '</a>').join('') +
        '<button type="button" class="btn" data-nv>Préparer une nouvelle version</button></div></div>' +
        '<div class="dfic"><b class="x ' + (pdf(ex.v[0]) ? 'pdf' : 'docx') + '">' + (pdf(ex.v[0]) ? 'PDF' : 'DOCX') + '</b><span>' + esc(ex.n) + '</span><span class="mute">' + frC(ex.d) + '</span></div>';
      el.querySelector('[data-nv]').onclick = () => { ETAT[cle] = Object.assign(ETAT[cle] || {}, { nouvelle: true }); panneau(el, r, genre, suivi, ctx) };
      return;
    }
    if (!st || !st.P) {
      st = ETAT[cle] = Object.assign(st || {}, { P: genre === 'cr' ? proposerCR(r) : proposerCert(r), source: 'fiche' });
      chargerProposition(r, genre).then(p => { if (p && ETAT[cle].source === 'fiche') { ETAT[cle].P = Object.assign(ETAT[cle].P, p); ETAT[cle].source = 'claude'; if (el.isConnected) panneau(el, r, genre, suivi, ctx) } });
    }
    el.innerHTML = '<div class="dstat' + (env ? ' env' : '') + '"><div><b>' + titre + '</b><span>' +
      (st.source === 'claude' ? 'proposition rédigée à partir de tes notes et du compte rendu Upmeet' : ex ? 'nouvelle version (« ' + esc(ex.n) + ' » est déjà dans le dossier) · pré-rempli depuis la fiche' : ctx.charge || VPSDATA.demo ? 'pas encore dans le dossier · pré-rempli depuis la fiche' : 'lecture du dossier…') +
      (env ? ' · envoi noté le ' + frC(env) : '') + '</span></div>' +
      '<div class="dact"><span class="pr-ok"></span><button type="button" class="btn" data-raz title="Revenir au pré-remplissage depuis la fiche">Réinitialiser</button><button type="button" class="btn go" data-creer>Créer le Word</button></div></div>' +
      (genre === 'cr' ? feuilleCR(st.P) : feuilleCert(st.P));
    brancher(el, r, genre, suivi, ctx, cle);
  }

  function lire(el, genre) {
    const o = {};
    el.querySelectorAll('.feuille > [data-k], .feuille .cf [data-k], .feuille .info [data-k], .feuille .reco [data-k]').forEach(x => o[x.dataset.k] = x.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim());
    if (o.date && /^\d\d\/\d\d\/\d{4}$/.test(o.date)) o.date = o.date.slice(6) + '-' + o.date.slice(3, 5) + '-' + o.date.slice(0, 2);
    if (genre === 'cr') o.locaux = [...el.querySelectorAll('table.obs tbody tr')].map(tr => ({
      local: tr.querySelector('[data-k=local]').innerText.trim(), prevu: tr.querySelector('[data-k=prevu]').innerText.trim(),
      statut: tr.querySelector('select').value, obs: tr.querySelector('[data-k=obs]').innerText.trim(),
      photos: [...tr.querySelectorAll('.vg')].map(v => v.dataset.ph)
    }));
    return o;
  }

  function brancher(el, r, genre, suivi, ctx, cle) {
    const garder = () => { ETAT[cle].P = Object.assign(ETAT[cle].P, lire(el, genre)) };
    el.oninput = garder; el.onchange = garder;
    el.querySelector('[data-raz]').onclick = () => { delete ETAT[cle].P; ETAT[cle].source = 'fiche'; panneau(el, r, genre, suivi, ctx) };
    el.querySelector('[data-creer]').onclick = async e => {
      garder();
      const o = ETAT[cle].P, b = e.currentTarget, ok = el.querySelector('.pr-ok');
      b.disabled = true; ok.textContent = 'Fabrication…';
      try {
        const imgs = genre === 'cr' ? await imagesPour(r, o.locaux) : {};
        const n = nomFichier(genre, o), url = URL.createObjectURL(genre === 'cr' ? await crDepuisModele(o, imgs).catch(err => { console.warn('Modèle CR indisponible, Word simplifié', err); ok.dataset.simple = '1'; return WORD.cr(o, imgs) }) : WORD.cert(o));
        Object.assign(document.createElement('a'), { href: url, download: n }).click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        ok.textContent = (ok.dataset.simple ? (VPSDATA.demo ? 'Démo : Word simplifié (en vrai, ton modèle 2027) : ' : 'Modèle introuvable, Word simplifié créé : ') : 'Word créé sur ton modèle : ') + n + ' · à déposer dans le dossier (X- ' + (o.date || auj()).slice(0, 4) + ')'; delete ok.dataset.simple;
      } catch (err) { ok.textContent = 'Échec : ' + (err.message || err) }
      b.disabled = false;
    };
    if (genre !== 'cr') return;
    el.onclick = ev => {
      if (ev.target.closest('.pr-x')) { ev.target.closest('tr').remove(); garder() }
      if (ev.target.closest('.pr-plus')) { el.querySelector('table.obs tbody').insertAdjacentHTML('beforeend', ligne({ local: 'Salle', prevu: '1 écran 43" + 1 box + support', statut: 'À installer', obs: '', photos: [] })); garder() }
      if (ev.target.closest('.vg-x')) { ev.target.closest('.vg').remove(); garder() }
      const p = ev.target.closest('.ph-plus');
      if (p) choisirPhotos(r, p.closest('td'), () => { garder(); afficherVignettes(el, r) });
    };
    afficherVignettes(el, r);
  }

  /* ---------- Photos du dossier (lecture seule) ---------- */
  async function listePhotos(r) {
    const c = PHOTOS[r.i] || (PHOTOS[r.i] = { liste: null, urls: {}, blobs: {} });
    if (!c.liste) c.liste = VPSDATA.demo ? await demoPhotos(c) : await VPSDATA.photos(r.dos);
    return c;
  }
  async function demoPhotos(c) {
    const teintes = ['#C9A27E', '#7FA6C9', '#9CC97F', '#C97F9C', '#B0B0B0'], L = [];
    for (let k = 0; k < teintes.length; k++) {
      const n = 'Photo visite ' + (k + 1) + '.jpg', cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
      const g = cv.getContext('2d'); g.fillStyle = teintes[k]; g.fillRect(0, 0, 400, 300); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(40, 60, 140, 180); g.fillRect(230, 90, 130, 80);
      g.fillStyle = '#fff'; g.font = '22px sans-serif'; g.fillText('Salle (démo) ' + (k + 1), 20, 34);
      const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .85));
      c.blobs[n] = b; c.urls[n] = URL.createObjectURL(b); L.push({ n, sous: 'Photos (démo)' });
    }
    return L;
  }
  async function blobPhoto(r, n) {
    const c = await listePhotos(r);
    if (c.blobs[n]) return c.blobs[n];
    const p = c.liste.find(x => x.n === n);
    if (!p) throw new Error('photo introuvable dans le dossier : ' + n);
    const b = await reduire(await VPSDATA.image(p.drive, p.id));
    c.blobs[n] = b; c.urls[n] = URL.createObjectURL(b);
    return b;
  }
  // Réduit une photo à 1400 px (JPEG) pour garder un Word léger
  async function reduire(b) {
    try {
      const im = await createImageBitmap(b), k = Math.min(1, 1400 / Math.max(im.width, im.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      return await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .85));
    } catch (_) { return b }
  }
  function afficherVignettes(el, r) {
    el.querySelectorAll('img[data-src]').forEach(async i => {
      try { await blobPhoto(r, i.dataset.src); i.src = PHOTOS[r.i].urls[i.dataset.src] } catch (_) { const v = i.closest('.vg'); if (v) v.classList.add('err') }
    });
  }
  async function choisirPhotos(r, td, fini) {
    let d = document.querySelector('dialog.phd');
    if (!d) d = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'nv phd' }));
    d.innerHTML = '<h2>Photos du dossier</h2><p>Choisis les photos de cette salle.</p><div class="phg">Lecture du dossier…</div><div class="act"><button type="button" data-x>Annuler</button><button type="button" class="btn go" data-ok>Ajouter</button></div>';
    d.showModal();
    d.querySelector('[data-x]').onclick = () => d.close();
    try {
      const c = await listePhotos(r), g = d.querySelector('.phg');
      if (!c.liste.length) { g.textContent = 'Aucune photo dans le dossier de la structure.'; return }
      const deja = new Set([...td.querySelectorAll('.vg')].map(v => v.dataset.ph));
      g.innerHTML = c.liste.map(p => '<label class="pc"><input type="checkbox" value="' + esc(p.n) + '"' + (deja.has(p.n) ? ' checked disabled' : '') + '><img alt="" data-src="' + esc(p.n) + '"><span>' + esc(p.n) + (p.sous ? '<em>' + esc(p.sous) + '</em>' : '') + '</span></label>').join('');
      g.querySelectorAll('img[data-src]').forEach(async i => { try { await blobPhoto(r, i.dataset.src); i.src = PHOTOS[r.i].urls[i.dataset.src] } catch (_) { } });
      d.querySelector('[data-ok]').onclick = () => {
        const add = [...g.querySelectorAll('input:checked:not(:disabled)')].map(x => x.value);
        td.querySelector('.ph-plus').insertAdjacentHTML('beforebegin', add.map(vignette).join(''));
        d.close(); fini();
      };
    } catch (err) { d.querySelector('.phg').textContent = 'Dossier illisible : ' + (err.message || err) }
  }
  async function imagesPour(r, locaux) {
    const out = {};
    for (const n of new Set(locaux.flatMap(l => l.photos || []))) {
      const b = await blobPhoto(r, n), im = await createImageBitmap(b);
      out[n] = { data: new Uint8Array(await b.arrayBuffer()), w: im.width, h: im.height };
    }
    return out;
  }

  // Compte rendu sur le modèle Word de Seb (« 00- CR VIERGE 2027.docx », repères «CLE»), lu dans SharePoint ; pas de copie dans le dépôt (public)
  let MODELE = null;
  async function crDepuisModele(o, imgs) {
    if (VPSDATA.demo) throw new Error('démo : le modèle Word reste dans SharePoint (dépôt public)');
    if (!MODELE) MODELE = await VPSDATA.modele((window.VPSCONFIG || {}).modeleCR);
    const v = { DATE: frL(o.date), INTERVENANT: o.intervenant, STRUCTURE: o.structure, FINESS: o.finess, ARS: o.ars, ARS2: '',
      INTER: o.inter, INTER_TEL: o.interTel, INTER_MAIL: o.interMail, LEADER: o.leader, LEADER_TEL: o.leaderTel, LEADER_MAIL: o.leaderMail,
      MATURITE: o.maturite, ADHESION: o.adhesion, OBS: o.obs, SERVICE: o.service, CONTEXTE: o.contexte, AUTRES: o.autres, DISPO: o.dispo,
      DESCRIPTIF: o.descriptif, VIGILANCE: o.vigilance, INFO: o.info ? 'Info Complémentaire ' + o.info : '',
      CONFIG: o.config, NB: o.nb, TAILLE: o.taille, OPTION: o.option, BOX: o.box, RECO_COMPL: o.recoCompl, DEROULE: o.deroule, SUIVI: o.suivi };
    const salles = (o.locaux || []).map(l => ({ nom: l.local, texte: [l.prevu, l.statut, l.obs].filter(Boolean).join('\n'), photos: l.photos || [] }));
    return MODELEWORD.remplir(MODELE, v, salles, imgs);
  }

  const nomFichier = (genre, o) => {
    const s = (o.structure || 'structure').toUpperCase().replace(/[\\/:*?"<>|#%&]/g, '').trim();
    return genre === 'cert' ? 'Attestation conformité ' + s + '.docx' : (o.date || auj()).slice(2).replace(/-/g, '') + '-CR ' + s + '.docx';
  };

  /* ---------- Word (fabriqué dans la page, sans bibliothèque) ---------- */
  const zip = fichiers => {
    const T = new TextEncoder(), crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 8; k--;) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
    const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0 };
    const n = (v, l) => Array.from({ length: l }, (_, i) => (v >>> (8 * i)) & 255);
    const P = [], C = []; let o = 0, cl = 0;
    for (const [k, t] of fichiers) {
      const N = T.encode(k), B = typeof t === 'string' ? T.encode(t) : t;
      const h = [...n(20, 2), ...n(2048, 2), ...n(0, 2), ...n(0, 2), ...n(33, 2), ...n(crc(B), 4), ...n(B.length, 4), ...n(B.length, 4), ...n(N.length, 2), ...n(0, 2)];
      const L = new Uint8Array([80, 75, 3, 4, ...h, ...N]), D = new Uint8Array([80, 75, 1, 2, ...n(20, 2), ...h, ...n(0, 2), ...n(0, 2), ...n(0, 2), ...n(0, 4), ...n(o, 4), ...N]);
      P.push(L, B); C.push(D); o += L.length + B.length; cl += D.length;
    }
    return new Blob([...P, ...C, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...n(fichiers.length, 2), ...n(fichiers.length, 2), ...n(cl, 4), ...n(o, 4), 0, 0])],
      { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };
  const X = t => String(t ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const NAVY = '1F2A44';
  const R = (t, o = {}) => '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>' + (o.b ? '<w:b/>' : '') + '<w:color w:val="' + (o.c || '1F2933') + '"/><w:sz w:val="' + (o.z || 19) + '"/></w:rPr>' +
    String(t ?? '').split('\n').map(l => '<w:t xml:space="preserve">' + X(l) + '</w:t>').join('<w:br/>') + '</w:r>';
  const Pg = (x, o = {}) => '<w:p><w:pPr>' +
    (o.bd ? '<w:pBdr><w:top w:val="single" w:sz="6" w:space="2" w:color="' + o.bd + '"/><w:bottom w:val="single" w:sz="6" w:space="2" w:color="' + o.bd + '"/></w:pBdr>' : '') +
    (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') +
    '<w:spacing w:before="' + (o.b || 0) + '" w:after="' + (o.a ?? 80) + '"/>' + (o.ind ? '<w:ind w:left="' + o.ind + '"/>' : '') + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + '</w:pPr>' + x + '</w:p>';
  const barreW = t => Pg(R(t, { c: 'FFFFFF', z: 19 }), { fill: NAVY, b: 240, a: 100 });
  const lignes = (t, puce) => String(t || '').split(/\r?\n/).filter(x => x.trim()).map(l => Pg(R((puce && !/^[•➢\-\d]/.test(l.trim()) ? '• ' : '') + l), { a: 50, ind: puce ? 280 : 0 })).join('') || Pg(R(''), { a: 40 });
  const tab = (rows, larg, opts = {}) => {
    const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => '<w:' + k + ' w:val="' + (opts.sans ? 'nil' : 'single') + '" w:sz="4" w:space="0" w:color="9AA5B1"/>').join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="' + larg.reduce((a, b) => a + b, 0) + '" w:type="dxa"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      larg.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>' +
      rows.map((r, ri) => '<w:tr>' + r.map((c, i) => '<w:tc><w:tcPr><w:tcW w:w="' + larg[i] + '" w:type="dxa"/>' + (opts.tete && ri === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="E6E9EF"/>' : '') + '</w:tcPr>' + (String(c).startsWith('<w:p') ? c : Pg(R(c, { b: opts.tete && ri === 0 }), { a: 0 })) + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>' + Pg('', { a: 60 });
  };
  // Champ façon fiche : valeur en gras, libellé gris en dessous
  const cf = (v, l) => Pg(R(v || ' ', { b: true }), { a: 0 }) + Pg(R(l, { c: '8A94A3', z: 15 }), { a: 60 });
  const image = (id, im, largCm) => {
    const cx = Math.round(largCm * 360000), cy = Math.round(cx * im.h / im.w);
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Photo ' + id + '"/>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="photo' + id + '.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  const doc = (corps, imgs) => {
    const W = 'http://schemas.openxmlformats.org/', O = 'xmlns="' + W + 'package/2006/', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const ns = 'xmlns:w="' + W + 'wordprocessingml/2006/main" xmlns:r="' + W + 'officeDocument/2006/relationships" xmlns:wp="' + W + 'drawingml/2006/wordprocessingDrawing" xmlns:a="' + W + 'drawingml/2006/main" xmlns:pic="' + W + 'drawingml/2006/picture"';
    return zip([
      ['[Content_Types].xml', H + '<Types ' + O + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', H + '<Relationships ' + O + 'relationships"><Relationship Id="rId1" Type="' + W + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', H + '<Relationships ' + O + 'relationships">' + imgs.map(i => '<Relationship Id="rImg' + i.id + '" Type="' + W + 'officeDocument/2006/relationships/image" Target="media/photo' + i.id + '.jpg"/>').join('') + '</Relationships>'],
      ['word/document.xml', H + '<w:document ' + ns + '><w:body>' + corps + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>'],
      ...imgs.map(i => ['word/media/photo' + i.id + '.jpg', i.data])
    ]);
  };
  const WORD = {
    cr: (o, photos = {}) => {
      const imgs = []; let id = 1;
      const cellPhotos = l => (l.photos || []).filter(n => photos[n]).map(n => { const i = Object.assign({ id: id++ }, photos[n]); imgs.push(i); return Pg(image(i.id, i, 4.2), { a: 60, jc: 'center' }) }).join('') || Pg(R(''), { a: 0 });
      const corps =
        Pg(R('FICHE ACCOMPAGNEMENT VPS', { c: 'FFFFFF', z: 20 }), { fill: '7A8599', jc: 'right', a: 160 }) +
        tab([[cf(frL(o.date), 'Date'), cf(o.intervenant, 'Intervenant')], [cf(o.structure, 'Structure'), cf(o.finess, 'FINESS')], [cf(o.ars, 'Chargé de territoire'), cf('', '')]], [4950, 4950], { sans: true }) +
        Pg(R('Informations contact', { b: true }), { jc: 'center', bd: '1F2933', a: 80 }) +
        tab([[cf(o.inter, 'Interlocuteur'), cf(o.interTel, 'Téléphone'), cf(o.interMail, '@')], [cf(o.leader, 'Leader'), cf(o.leaderTel, 'Téléphone'), cf(o.leaderMail, '@')]], [3300, 2600, 4000], { sans: true }) +
        tab([[cf(o.maturite, 'Maturité / Compo'), cf('', '')], [cf(o.adhesion, 'Date adhésion'), cf(o.obs, 'Obs')], [cf(o.service, 'Demandes de service'), cf(o.contexte, 'Contexte')], [cf(o.autres, 'Demandes autres/spéciales'), cf(o.dispo, 'Disponibilité pour suivis')]], [4950, 4950], { sans: true }) +
        Pg(R('PROJET AFFICHAGE DYNAMIQUE', { b: true, z: 24 }), { jc: 'center', bd: '1F2933', b: 200, a: 120 }) +
        barreW('DESCRIPTIF PROJET') + lignes(o.descriptif) +
        barreW('OBSERVATIONS SUR SITE') +
        tab([['Local / Salle', 'Photos', 'Installation prévue', 'Statut', 'Observations'], ...o.locaux.map(l => [l.local, cellPhotos(l), l.prevu, l.statut, l.obs])], [1500, 2600, 2100, 1200, 2500], { tete: true }) +
        barreW('POINTS DE VIGILANCE') + lignes(o.vigilance) + (o.info ? Pg(R('Info complémentaire ', { b: true }) + R(o.info), { b: 80 }) : '') +
        barreW('RECOMMANDATIONS TECHNIQUES POUR DEVIS') + lignes(o.reco) +
        barreW('PROPOSITION DÉROULÉ') + lignes(o.deroule, true) +
        barreW('SUIVI') + lignes(o.suivi, true);
      return doc(corps, imgs);
    },
    cert: o => doc(
      Pg(R('Attestation conformité', { z: 36, c: NAVY }), { a: 40 }) + Pg(R('Écrans de prévention', { z: 22, c: '6B7785' }), { a: 160 }) +
      Pg(R('Attestation garantissant la conformité technique des installations d\'affichage dynamique soumises par voie de devis. Dans le cadre de l\'« Aide au fonctionnement : information des usagers », les installations techniques doivent être compatibles avec l\'utilisation de la plateforme VidéoPrev Santé. Cette attestation sera demandée par votre chargé(e) de territoire pour constitution de la demande.', { z: 18, c: '4A5563' }), { a: 160 }) +
      barreW('I. INFORMATIONS GÉNÉRALES') + tab([[cf(frL(o.date), 'Date'), cf(o.contact, 'Contacts'), cf(o.commune, 'Commune')], [cf(o.structure, 'Structure'), cf(o.finess, 'FINESS'), cf(o.tel, 'Téléphone')]], [2600, 3900, 3400], { sans: true }) +
      barreW('II. INFORMATIONS SUR LE PROJET D\'AFFICHAGE DYNAMIQUE') +
      Pg(R('1. Objectif principal : ', { b: true }) + R('Amélioration de l\'information des usagers, campagnes de santé publique et promotion de la santé.')) +
      Pg(R('2. Localisation prévue : ', { b: true }) + R(o.localisation)) + Pg(R('3. Type d\'affichage dynamique envisagé : ', { b: true }) + R(o.affichage)) +
      (o.fir ? Pg(R('À NOTER ', { b: true }) + R(o.fir)) : '') +
      barreW('III. DÉTAILS TECHNIQUES DES DEVIS') +
      Pg(R('4. Nom de l\'entreprise prestataire : ', { b: true }) + R([o.prestataire, o.devis && '(devis ' + o.devis + ')'].filter(Boolean).join(' '))) +
      Pg(R('5. Description des équipements et services fournis :', { b: true })) + lignes(o.equipements, true) +
      Pg(R('6. Montant total du devis (HT et TTC) : ', { b: true }) + R([o.ht && eur(o.ht) + ' HT', o.ttc && eur(o.ttc) + ' TTC'].filter(Boolean).join(' / '))) +
      Pg(R('7. Conformité avec l\'utilisation de VPS : ', { b: true }) + R('Le prestataire certifie que l\'ensemble des équipements respecte les recommandations.')) +
      Pg(R('8. Délai estimé de réalisation : ', { b: true }) + R(o.delai)) +
      barreW('IV. VALIDATION DE LA CONFORMITÉ TECHNIQUE') +
      Pg(R('1. Éléments vérifiés avant la signature du devis : ', { b: true }) + R('respect du cahier des charges initial / compatibilité technique avec les infrastructures existantes.')) +
      Pg(R('2. Nombre d\'appareils envisagé : ', { b: true }) + R(o.appareils)) +
      Pg(R('Signature de validation par le référent technique FEMAS : ', { b: true }) + R('Nom : ' + o.referent + '          Signature :')) +
      barreW('VI. ENGAGEMENT DE LA STRUCTURE') +
      Pg(R('Je soussigné(e), représentant(e) légal(e) de la structure, certifie que l\'ensemble des informations fournies dans ce document sont exactes et conformes aux exigences de l\'ARS pour le forfait « Aide au fonctionnement : information des usagers ».', { z: 18 })) +
      Pg(R('Nom :\nSignature :\nDate :'), { a: 120 }) +
      barreW('VII. SUIVI ET HISTORIQUE') +
      tab([['Étape', 'Date', 'Responsable', 'Commentaires'], ['Validation du devis technique', frL(o.date), 'S.PREVOST', ''], ['Transmission à l\'ARS', '', '', ''], ['Signature charte engagement', '', '', ''], ['Signature CPOM', '', '', ''], ['Installation réalisée', '', '', '']], [3400, 1600, 1800, 3100], { tete: true }) +
      Pg(R('Ce document doit être conservé dans les archives de la structure pour toute vérification ultérieure par l\'ARS ou un autre organisme de contrôle.', { z: 16, c: '6B7785' }), { a: 0 }), [])
  };

  window.PROPOSITIONS = { panneau, proposerCR, proposerCert, WORD, nomFichier };
})();
