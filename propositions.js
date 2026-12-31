/* Propositions de documents depuis la fiche : compte rendu de visite et certificat (attestation) de conformité.
   L'appli pré-remplit à partir de la fiche, Seb relit et corrige dans la fenêtre, puis crée le Word lui-même
   (bouton « Créer le Word »). Aucune écriture spontanée : rien n'est déposé dans SharePoint par ce module.
   Classement : dossier de l'année « X- AAAA » (année de la date du document), comme les dossiers d'accompagnement.
   window.PROPOSITIONS = { ouvrir(r, genre, suivi) }   genre : 'cr' | 'cert' */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const auj = () => new Date().toISOString().slice(0, 10);
  const frL = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const eur = n => n === '' || n == null || isNaN(+n) ? '' : (+n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const nomCourt = r => String(r.t || '').split(/\s+[–-]\s+/)[0];
  const tel = ct => (String(ct || '').match(/(?:\+33\s?|0)[1-9](?:[\s.]?\d\d){4}/) || [''])[0];
  const contact = ct => String(ct || '').split(/\s+[–-]\s+|\n/)[0].trim();
  const STATUTS = ['Conforme', 'À compléter', 'Non conforme', 'Travaux requis'];

  /* ---------- contenu proposé ---------- */
  const proposerCert = r => {
    const L = (r.lieux || []).filter(l => l.actif !== false);
    const ne = r.ne || L.reduce((a, l) => a + (+l.ne || 0), 0) || '';
    return {
      date: auj(), contact: contact(r.ct), commune: [r.c, r.cp && '(' + r.cp + ')'].filter(Boolean).join(' '),
      structure: nomCourt(r), finess: r.it === 'FINESS' || !r.it ? r.id || '' : '', tel: tel(r.ct),
      localisation: L.length ? L.map((l, k) => 'Site ' + (k + 1) + ' – ' + [l.n, l.a, l.c].filter(Boolean).join(', ') + (l.ne ? ' : ' + l.ne + ' écran' + (l.ne > 1 ? 's' : '') : '')).join(' – ') : '',
      affichage: 'Écran mural',
      fir: ne ? 'La structure sollicite la mobilisation du FIR pour ' + ne + ' forfait' + (ne > 1 ? 's' : '') + ' (1 500 € par écran, soit ' + eur(ne * 1500) + ').' : '',
      prestataire: r.pr || '', devis: '', equipements: '', 
      ht: r.dv ? (Math.round(r.dv / 1.2 * 100) / 100).toFixed(2) : '', ttc: r.dv !== '' && r.dv != null ? String(r.dv) : '',
      delai: 'Installation à programmer avec le prestataire après accord du financement FIR.',
      appareils: ne ? ne + ' écran' + (ne > 1 ? 's' : '') + (L.length > 1 ? ' en multisite' : '') : '',
      referent: 'PREVOST Sébastien'
    };
  };
  const proposerCR = (r, suivi) => {
    const L = (r.lieux || []).filter(l => l.actif !== false);
    return {
      date: (r.j && r.j.VisiteSite) || auj(), structure: nomCourt(r), finess: r.it === 'FINESS' || !r.it ? r.id || '' : '',
      adresse: [r.cp, r.c].filter(Boolean).join(' '), contact: String(r.ct || ''), prestataire: r.pr || '', ars: r.ars || '',
      contexte: [r.ty, r.y && r.y.length ? 'accompagnée depuis ' + r.y[0] : '', L.length > 1 ? L.length + ' sites' : ''].filter(Boolean).join(' · '),
      locaux: (L.length ? L : [{ n: '' }]).map(l => ({ local: [l.n, l.c].filter(Boolean).join(' – '), existant: '', statut: 'À compléter', obs: l.ne ? l.ne + ' écran(s) prévu(s)' : '', reco: '' })),
      vigilance: '', minimale: '', travaux: '',
      plan: String(r.ao || '').split(/\r?\n/).filter(Boolean).join('\n'),
      suivi: (suivi || []).slice(0, 8).join('\n')
    };
  };

  /* ---------- fenêtre ---------- */
  let dlg;
  const champ = (k, l, v, t) => '<label' + (t === 'area' ? ' class="lg"' : '') + '><span>' + l + '</span>' +
    (t === 'area' ? '<textarea data-k="' + k + '" rows="3">' + esc(v) + '</textarea>' : '<input data-k="' + k + '" type="' + (t || 'text') + '" value="' + esc(v) + '">') + '</label>';
  const ligneLocal = x => '<tr>' + ['local', 'existant'].map(k => '<td><input data-l="' + k + '" value="' + esc(x[k]) + '"></td>').join('') +
    '<td><select data-l="statut">' + STATUTS.map(s => '<option' + (s === x.statut ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></td>' +
    ['obs', 'reco'].map(k => '<td><input data-l="' + k + '" value="' + esc(x[k]) + '"></td>').join('') + '<td><button type="button" class="pr-x" title="Retirer la ligne">×</button></td></tr>';

  const formulaire = (genre, P) => genre === 'cert'
    ? '<h3>I. Informations générales</h3><div class="pr-g">' + champ('date', 'Date', P.date, 'date') + champ('contact', 'Contact', P.contact) + champ('commune', 'Commune', P.commune) +
      champ('structure', 'Structure', P.structure) + champ('finess', 'FINESS', P.finess) + champ('tel', 'Téléphone', P.tel) + '</div>' +
      '<h3>II. Projet d\'affichage dynamique</h3>' + champ('localisation', 'Localisation prévue', P.localisation, 'area') +
      '<div class="pr-g">' + champ('affichage', 'Type d\'affichage', P.affichage) + '</div>' + champ('fir', 'À noter (FIR)', P.fir, 'area') +
      '<h3>III. Détails techniques du devis</h3><div class="pr-g">' + champ('prestataire', 'Prestataire', P.prestataire) + champ('devis', 'Devis (n° et date)', P.devis) + '</div>' +
      champ('equipements', 'Équipements (écrans, boîtiers, installation)', P.equipements, 'area') +
      '<div class="pr-g">' + champ('ht', 'Montant HT (€)', P.ht) + champ('ttc', 'Montant TTC (€)', P.ttc) + '</div>' + champ('delai', 'Délai estimé', P.delai, 'area') +
      '<h3>IV. Validation</h3><div class="pr-g">' + champ('appareils', 'Nombre d\'appareils', P.appareils) + champ('referent', 'Référent technique FEMAS', P.referent) + '</div>'
    : '<h3>1. Identité</h3><div class="pr-g">' + champ('structure', 'Structure', P.structure) + champ('finess', 'FINESS', P.finess) + champ('date', 'Date de visite', P.date, 'date') +
      champ('adresse', 'Adresse', P.adresse) + champ('prestataire', 'Prestataire', P.prestataire) + champ('ars', 'Chargé(e) ARS', P.ars) + '</div>' + champ('contact', 'Contact principal', P.contact, 'area') +
      '<h3>2. Contexte et équipe</h3>' + champ('contexte', 'Type, situation immobilière, sites, équipe', P.contexte, 'area') +
      '<h3>3. Observations par local</h3><table class="pr-t"><thead><tr><th>Local / salle</th><th>Installation existante</th><th>Statut</th><th>Observations</th><th>Recommandation</th><th></th></tr></thead><tbody>' +
      P.locaux.map(ligneLocal).join('') + '</tbody></table><button type="button" class="pr-plus">+ Ajouter un local</button>' +
      '<h3>4. Points de vigilance</h3>' + champ('vigilance', 'Un point par ligne', P.vigilance, 'area') +
      '<h3>5. Recommandations techniques</h3><div class="pr-g2">' + champ('minimale', 'Configuration minimale', P.minimale, 'area') + champ('travaux', 'Travaux obligatoires', P.travaux, 'area') + '</div>' +
      '<h3>6. Plan d\'action</h3>' + champ('plan', 'Une étape par ligne', P.plan, 'area') +
      '<h3>7. Suivi</h3>' + champ('suivi', 'Une ligne par événement (date : événement)', P.suivi, 'area');

  const lire = genre => {
    const o = {};
    dlg.querySelectorAll('[data-k]').forEach(x => o[x.dataset.k] = x.value.trim());
    if (genre === 'cr') o.locaux = [...dlg.querySelectorAll('.pr-t tbody tr')].map(tr => { const l = {}; tr.querySelectorAll('[data-l]').forEach(x => l[x.dataset.l] = x.value.trim()); return l }).filter(l => Object.values(l).some(v => v && v !== 'À compléter'));
    return o;
  };

  const nomFichier = (genre, o) => {
    const s = (o.structure || 'structure').toUpperCase().replace(/[\\/:*?"<>|#%&]/g, '').trim();
    return genre === 'cert' ? 'Attestation conformité ' + s + '.docx' : (o.date || auj()).slice(2).replace(/-/g, '') + '-CR ' + s + '.docx';
  };
  const dossierAnnee = o => 'X- ' + (o.date || auj()).slice(0, 4);

  const ouvrir = (r, genre, suivi) => {
    if (!dlg) {
      dlg = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'nv pr' }));
      dlg.addEventListener('click', e => {
        if (e.target.closest('.pr-x')) e.target.closest('tr').remove();
        if (e.target.closest('.pr-plus')) dlg.querySelector('.pr-t tbody').insertAdjacentHTML('beforeend', ligneLocal({ statut: 'À compléter' }));
        if (e.target.closest('[data-pr-fermer]')) dlg.close();
        const b = e.target.closest('[data-pr-creer]');
        if (b) {
          const g = b.dataset.prCreer, o = lire(g), n = nomFichier(g, o);
          const url = URL.createObjectURL(g === 'cert' ? WORD.cert(o) : WORD.cr(o));
          Object.assign(document.createElement('a'), { href: url, download: n }).click();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          dlg.querySelector('.pr-ok').textContent = 'Word créé : ' + n + '. À relire puis à déposer dans le dossier de la structure (' + dossierAnnee(o) + ').';
        }
      });
    }
    const P = genre === 'cert' ? proposerCert(r) : proposerCR(r, suivi);
    dlg.innerHTML = '<h2>Proposition de ' + (genre === 'cert' ? 'certificat de conformité' : 'compte rendu de visite') + '</h2>' +
      '<p>Pré-rempli à partir de la fiche « ' + esc(r.t) + ' ». Relis et corrige : le Word n\'est créé que quand tu cliques, et rien n\'est déposé dans SharePoint.</p>' +
      '<div class="pr-f">' + formulaire(genre, P) + '</div>' +
      '<div class="act"><span class="pr-ok"></span><button type="button" data-pr-fermer>Fermer</button><button type="button" class="btn go" data-pr-creer="' + genre + '">Créer le Word</button></div>';
    dlg.showModal();
  };

  /* ---------- Word ---------- */
  const zip = fichiers => {
    const T = new TextEncoder(), crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 8; k--;) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
    const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 };
    const n = (v, l) => Array.from({ length: l }, (_, i) => (v >>> (8 * i)) & 255);
    const P = [], C = []; let o = 0, cl = 0;
    for (const [k, t] of fichiers) {
      const N = T.encode(k), B = T.encode(t), h = [...n(20, 2), ...n(2048, 2), ...n(0, 2), ...n(0, 2), ...n(33, 2), ...n(crc(B), 4), ...n(B.length, 4), ...n(B.length, 4), ...n(N.length, 2), ...n(0, 2)];
      const L = new Uint8Array([80, 75, 3, 4, ...h, ...N]), D = new Uint8Array([80, 75, 1, 2, ...n(20, 2), ...h, ...n(0, 2), ...n(0, 2), ...n(0, 2), ...n(0, 4), ...n(o, 4), ...N]);
      P.push(L, B); C.push(D); o += L.length + B.length; cl += D.length;
    }
    return new Blob([...P, ...C, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...n(fichiers.length, 2), ...n(fichiers.length, 2), ...n(cl, 4), ...n(o, 4), 0, 0])],
      { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };
  const X = t => String(t ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const R = (t, o = {}) => '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>' + (o.b ? '<w:b/>' : '') + '<w:color w:val="' + (o.c || '1F2933') + '"/><w:sz w:val="' + (o.z || 21) + '"/></w:rPr>' +
    String(t ?? '').split('\n').map(l => '<w:t xml:space="preserve">' + X(l) + '</w:t>').join('<w:br/>') + '</w:r>';
  const Pg = (x, a = 100, b = 0) => '<w:p><w:pPr><w:spacing w:before="' + b + '" w:after="' + a + '"/></w:pPr>' + x + '</w:p>';
  const titre = t => Pg(R(t, { z: 36, c: '1F5E3B' }), 60);
  const sous = t => Pg(R(t, { z: 20, c: '6B7785' }), 240);
  const H = t => Pg(R(t, { z: 25, b: true, c: '1F5E3B' }), 80, 220);
  const lib = (l, v) => Pg(R(l + ' : ', { b: true }) + R(v || '—'), 60);
  const puces = t => String(t || '').split(/\r?\n/).filter(Boolean).map((l, k, a) => Pg(R((a.numeros ? (k + 1) + '. ' : '• ') + l), 50)).join('') || Pg(R('—', { c: '6B7785' }));
  const num = t => String(t || '').split(/\r?\n/).filter(Boolean).map((l, k) => Pg(R((k + 1) + '. ' + l), 50)).join('') || Pg(R('—', { c: '6B7785' }));
  const table = (tete, lignes, larg) => {
    const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="C9D1DA"/>').join('');
    const cel = (t, w, g) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (g ? '<w:shd w:val="clear" w:color="auto" w:fill="EAF4EC"/>' : '') + '</w:tcPr>' + Pg(R(t, { b: g, z: 19 }), 0) + '</w:tc>';
    return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      larg.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>' +
      '<w:tr>' + tete.map((t, i) => cel(t, larg[i], true)).join('') + '</w:tr>' +
      lignes.map(l => '<w:tr>' + l.map((t, i) => cel(t, larg[i])).join('') + '</w:tr>').join('') + '</w:tbl>' + Pg('', 60);
  };
  const doc = corps => {
    const W = 'http://schemas.openxmlformats.org/', O = 'xmlns="' + W + 'package/2006/', E = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return zip([
      ['[Content_Types].xml', E + '<Types ' + O + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', E + '<Relationships ' + O + 'relationships"><Relationship Id="rId1" Type="' + W + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', E + '<w:document xmlns:w="' + W + 'wordprocessingml/2006/main"><w:body>' + corps +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>']
    ]);
  };
  const WORD = {
    cert: o => doc(
      titre('Attestation conformité') + sous('Écrans de prévention – VidéoPrev Santé') +
      Pg(R('Attestation garantissant la conformité technique des installations d\'affichage dynamique soumises par voie de devis. Dans le cadre de l\'« Aide au fonctionnement : information des usagers », les installations techniques doivent être compatibles avec l\'utilisation de la plateforme VidéoPrev Santé. Cette attestation sera demandée par votre chargé(e) de territoire pour constitution de la demande.', { z: 19, c: '4A5563' }), 160) +
      H('I. Informations générales') + table(['Date', 'Contact', 'Commune'], [[frL(o.date), o.contact, o.commune]], [2000, 3800, 3800]) +
      table(['Structure', 'FINESS', 'Téléphone'], [[o.structure, o.finess, o.tel]], [4400, 2600, 2600]) +
      H('II. Informations sur le projet d\'affichage dynamique') +
      lib('1. Objectif principal', 'Amélioration de l\'information des usagers, campagnes de santé publique et promotion de la santé.') +
      lib('2. Localisation prévue', o.localisation) + lib('3. Type d\'affichage dynamique envisagé', o.affichage) + (o.fir ? Pg(R('À NOTER : ', { b: true }) + R(o.fir), 60) : '') +
      H('III. Détails techniques des devis') + lib('4. Entreprise prestataire', [o.prestataire, o.devis && '(devis ' + o.devis + ')'].filter(Boolean).join(' ')) +
      lib('5. Équipements et services fournis', o.equipements) +
      lib('6. Montant total du devis', [o.ht && eur(o.ht) + ' HT', o.ttc && eur(o.ttc) + ' TTC'].filter(Boolean).join(' / ')) +
      lib('7. Conformité avec l\'utilisation de VPS', 'Le prestataire certifie que l\'ensemble des équipements respecte les recommandations.') + lib('8. Délai estimé de réalisation', o.delai) +
      H('IV. Validation de la conformité technique') + lib('Éléments vérifiés avant la signature du devis', 'Respect du cahier des charges initial / compatibilité technique avec les infrastructures existantes.') +
      lib('Nombre d\'appareils envisagé', o.appareils) + lib('Signature de validation par le référent technique FEMAS', 'Nom : ' + o.referent + '          Signature :') +
      H('V. Engagement de la structure') + Pg(R('Je soussigné(e), représentant(e) légal(e) de la structure, certifie que l\'ensemble des informations fournies dans ce document sont exactes et conformes aux exigences de l\'ARS pour le forfait « Aide au fonctionnement : information des usagers ».', { z: 19 }), 80) +
      Pg(R('Nom :') + '<w:r><w:br/></w:r>' + R('Signature :') + '<w:r><w:br/></w:r>' + R('Date :'), 120) +
      H('VI. Suivi et historique') + table(['Étape', 'Date', 'Responsable', 'Commentaires'], [['Validation du devis technique', frL(o.date), 'S.PREVOST', ''], ['Transmission à l\'ARS', '', '', ''], ['Signature charte engagement', '', '', ''], ['Signature CPOM', '', '', ''], ['Installation réalisée', '', '', '']], [3400, 1600, 1800, 2800]) +
      Pg(R('Ce document doit être conservé dans les archives de la structure pour toute vérification ultérieure par l\'ARS ou un autre organisme de contrôle.', { z: 17, c: '6B7785' }), 0)),
    cr: o => doc(
      titre('Compte rendu de visite') + sous([o.structure, o.finess && 'FINESS ' + o.finess, o.adresse, o.date && 'visite du ' + frL(o.date)].filter(Boolean).join(' · ')) +
      lib('Contact principal', o.contact.replace(/\n/g, ' – ')) + lib('Prestataire', o.prestataire) + lib('Chargé(e) ARS', o.ars) +
      H('1. Contexte et équipe') + Pg(R(o.contexte || '—'), 80) +
      H('2. Observations par local / salle') + (o.locaux.length ? table(['Local / salle', 'Installation existante', 'Statut', 'Observations', 'Recommandation'], o.locaux.map(l => [l.local, l.existant, l.statut, l.obs, l.reco]), [1900, 2000, 1300, 2300, 2100]) : Pg(R('—'))) +
      H('3. Points de vigilance') + puces(o.vigilance) +
      H('4. Recommandations techniques') + table(['Configuration minimale', 'Travaux obligatoires'], [[o.minimale || '—', o.travaux || '—']], [4800, 4800]) +
      H('5. Plan d\'action') + num(o.plan) +
      H('6. Suivi') + (String(o.suivi || '').trim() ? table(['Date', 'Événement'], o.suivi.split(/\r?\n/).filter(Boolean).map(l => { const m = l.match(/^\s*(\d\d\/\d\d\/\d\d(?:\d\d)?)\s*[:–-]?\s*(.*)$/); return m ? [m[1], m[2]] : ['', l] }), [1500, 8100]) : Pg(R('—'))))
  };

  window.PROPOSITIONS = { ouvrir, proposerCert, proposerCR, WORD, nomFichier, dossierAnnee };
})();
