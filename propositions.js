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
  /* Découpe un champ de contact de la fiche en morceaux propres (premier contact seulement, avant « ; ») :
     « Dr Corentin Leroux – c.leroux@x.fr – 06 03 54 18 84 », « Sarah Brière (ARS, Douaisis) – s@ars.fr »,
     « IMC – Informatique Maintenance Conseil (12 chemin au Sac, Santes) – Christophe Goffart, dirigeant – 06… – x@y.fr »
     → { nom, role, tel, mail, org } ; jamais la chaîne brute recopiée dans un seul champ. */
  const coord = (txt, avecOrg) => {
    const brut = String(txt || '').split(/\s*;\s*|\n/)[0].trim(), o = { nom: '', role: '', tel: '', mail: '', org: '' };
    if (!brut) return o;
    const morceaux = brut.split(/\s+[–—-]\s+/).map(x => x.trim()).filter(Boolean), autres = [];
    for (const m of morceaux) {
      if (/@/.test(m) && !o.mail) o.mail = m.replace(/^mail\s*:?\s*/i, '');
      else if (/^(?:t[ée]l\.?\s*:?\s*)?(?:\+33\s?|0)[1-9](?:[\s.]?\d\d){4}$/i.test(m) && !o.tel) o.tel = m.replace(/^t[ée]l\.?\s*:?\s*/i, '');
      else autres.push(m);
    }
    const sansParenth = t => t.replace(/\s*\([^)]*\)/g, '').trim(), parenth = t => (t.match(/\(([^)]+)\)/) || ['', ''])[1];
    if (avecOrg) {
      // prestataire : la société (sigle et nom réunis), puis « Personne, fonction »
      const pers = autres.findIndex((m, k) => k > 0 && (/,/.test(sansParenth(m)) || /^(M\.|Mme|Mr|Dr|Pr)\s/.test(m)));
      const soc = (pers > 0 ? autres.slice(0, pers) : autres.slice(0, 1)).map(sansParenth).join(' – ');
      o.org = soc; const p = pers > 0 ? autres[pers] : '';
      if (p) { const [n, ...r] = sansParenth(p).split(','); o.nom = n.trim(); o.role = r.join(',').trim() || parenth(p) }
    } else {
      const p = autres[0] || '';
      const q = sansParenth(p); o.nom = q.split(',')[0].trim(); o.role = parenth(p) || (q.includes(',') ? q.split(',').slice(1).join(',').trim() : '') || autres.slice(1).map(sansParenth).join(' · ');
    }
    return o;
  };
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
    const salle = n => ({ local: n, equip: window.CRWORD ? CRWORD.EQUIP_DEFAUT() : null, statut: 'À installer', obs: '', photos: [] });
    return {
      etape: r.s || '', type: r.ty || '', commune: [r.cp, r.c].filter(Boolean).join(' '),
      date, intervenant: 'S. PREVOST', structure: nomCourt(r), finess: r.it === 'FINESS' || !r.it ? r.id || '' : '',
      ...(c => ({ ars: c.nom, arsRole: c.role, arsTel: c.tel, arsMail: c.mail }))(coord(r.ars)),
      ...(c => ({ prestataire: c.org || c.nom, prestaNom: c.org ? c.nom : '', prestaRole: c.role, prestaTel: c.tel, prestaMail: c.mail }))(coord(r.pr, true)),
      ...(c => ({ inter: c.nom, interRole: c.role, interTel: c.tel, interMail: c.mail }))(coord(r.ct)),
      adhesion: '', obs: '', service: 'Accompagnement affichage dynamique', contexte: '', autres: '', dispo: '',
      descriptif: 'Attendu : mise en place d\'écrans d\'affichage dynamique à destination des patients au sein de la ' + nomCourt(r) + '.\nVisite de site réalisée le ' + frL(date) + ' pour état des lieux et recommandations techniques.',
      locaux: L.length ? L.flatMap(l => Array.from({ length: Math.max(1, +l.ne || 1) }, (_, k) => salle((l.n || 'Salle') + (+l.ne > 1 ? ' – salle ' + (k + 1) : ''))))
        : Array.from({ length: Math.max(1, +ne || 1) }, (_, k) => salle('Salle ' + (k + 1))),
      materiel: [], refs: {}, petit: [],   // matériel calculé depuis l'équipement des salles (CRWORD.totaux) ; ici seulement splitter et paramétrage
      vigil: ['sacem'], vigilance: '', travaux: [], recoCompl: '',
      deroule: DEROULE_DEFAUT,
      suivi: 'Prévoir suivi devis et recommandation auprès des prestataires avec S. PREVOST'
    };
  };
  const proposerCert = r => {
    const L = (r.lieux || []).filter(l => l.actif !== false), ne = nbEcrans(r);
    return {
      date: auj(), contact: (c => c.nom + (c.role ? ' (' + c.role + ')' : ''))(coord(r.ct)), commune: [r.c, r.cp && '(' + r.cp + ')'].filter(Boolean).join(' '),
      structure: nomCourt(r), finess: r.it === 'FINESS' || !r.it ? r.id || '' : '', tel: coord(r.ct).tel,
      localisation: L.map((l, k) => 'Site ' + (k + 1) + ' – ' + [l.n, l.a, l.c].filter(Boolean).join(', ') + (l.ne ? ' : ' + l.ne + ' écran' + (l.ne > 1 ? 's' : '') : '')).join(' – '),
      affichage: 'Écran mural',
      fir: ne ? 'La structure sollicite la mobilisation du FIR pour ' + ne + ' forfait' + (ne > 1 ? 's' : '') + ' (1 500 € par écran, soit ' + eur(ne * 1500) + ').' : '',
      prestataire: (c => c.org || c.nom)(coord(r.pr, true)), devis: '', equipements: '',
      ht: r.dv !== '' && r.dv != null ? (Math.round(r.dv / 1.2 * 100) / 100).toFixed(2) : '', ttc: r.dv !== '' && r.dv != null ? String(r.dv) : '',
      delai: 'Installation à programmer avec le prestataire après accord du financement FIR.',
      appareils: ne ? ne + ' écran' + (ne > 1 ? 's' : '') + (L.length > 1 ? ' en multisite' : '') : '', referent: 'PREVOST Sébastien',
      representant: '', adresse: [r.ad, [r.cp, r.c].filter(Boolean).join(' ')].filter(Boolean).join(', '), // charte d'engagement (page 2)
      materiel: []   // matériel du DEVIS validé (pas la recommandation du compte rendu) : [{k, taille|variante, n, ref}]
    };
  };

  /* ---------- Vue document ---------- */
  const E = (k, v, cls, ph) => { const t = /\bin\b/.test(cls || '') ? 'span' : 'div'; return '<' + t + ' class="ed ' + (cls || '') + '" contenteditable="true" spellcheck="true" data-k="' + k + '" data-ph="' + esc(ph || '…') + '">' + esc(v) + '</' + t + '>' };
  const champ = (k, v, lib, ph) => '<div class="cf">' + E(k, v, '', ph) + '<span>' + lib + '</span></div>';
  const barre = t => '<div class="bar">' + t + '</div>';
  const vignette = n => '<span class="vg' + (ENVOI[n] ? ' ' + ENVOI[n] : '') + '" data-ph="' + esc(n) + '" title="' + esc(n) + '"><img alt="" data-src="' + esc(n) + '"><button type="button" class="vg-x" title="Retirer">×</button></span>';
  // Une salle : nom, installation prévue, statut, photos en grand (même mise en page que le Word), observations
  const ligne = x => {
    const e = x.equip || (window.CRWORD ? CRWORD.EQUIP_DEFAUT() : {}), C = window.CRWORD, ch = (f, t) => '<label class="eq"><input type="checkbox" data-eq="' + f + '"' + (e[f] ? ' checked' : '') + '>' + t + '</label>';
    return '<div class="salle"><div class="s-tete">' + E('local', x.local, 'nm', 'Salle') +
    '<select data-l="statut" class="st-' + STATUTS.indexOf(x.statut) + '">' + STATUTS.map(s => '<option' + (s === x.statut ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>' +
    '<button type="button" class="pr-x" title="Retirer la salle">×</button></div>' +
    '<div class="s-eq" data-txt="' + esc(C && C.equipTexte ? C.equipTexte(e) : '') + '"><span class="mi">Installation prévue</span>' +
      '<label class="eq"><input type="checkbox" data-eq="ecran"' + (e.ecran ? ' checked' : '') + '><input type="number" inputmode="numeric" min="1" max="20" class="eqn" data-eqv="n" value="' + (+e.n || 1) + '"' + (e.ecran ? '' : ' disabled') + ' title="Nombre d’écrans dans cette salle">écran(s) <select data-eqv="taille"' + (e.ecran ? '' : ' disabled') + '>' + (C ? C.CATALOGUE[0].tailles : ['43']).map(t => '<option' + ((e.taille || '43') === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>"</label>' +
      '<label class="eq">Support <select data-eqv="support">' + [['', 'aucun'], ['articulé', 'articulé'], ['fixe', 'fixe']].map(([v, t]) => '<option value="' + v + '"' + ((e.support || '') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      ch('box', 'Box') + ch('pc', 'Prise secteur') + ch('rj45', 'Prise RJ45') + '</div>' +
    '<div class="ph n' + Math.min(3, (x.photos || []).length) + '">' + (x.photos || []).map(vignette).join('') + '<details class="ph-aj"><summary title="Ajouter des photos">📷</summary><div class="ph-menu"><label class="ph-tel">Prendre une photo<input type="file" accept="image/*" capture="environment" data-tel hidden></label><label class="ph-tel">Choisir dans la galerie<input type="file" accept="image/*" multiple data-tel hidden></label><button type="button" class="ph-plus">Photos du dossier</button></div></details></div>' +
    '<div class="s-obs"><span class="mi">Observations</span>' + E('obs', x.obs, 'in w', 'à compléter') + '</div></div>';
  };

  // Réglage dans le document : pastille à cocher (non imprimée) avec, si cochée, sa quantité
  const puce = (type, k, t, on, titre, extra) => '<label class="pu' + (on ? ' on' : '') + '" title="' + esc(titre || t) + '"><input type="checkbox" data-' + type + '="' + k + '"' + (on ? ' checked' : '') + '>' + esc(t) + (extra || '') + '</label>';
  const qte = (type, k, n, u) => '<span class="qt"><input type="number" inputmode="numeric" min="1" max="99" data-' + type + '="' + k + '" value="' + esc(n || 1) + '">' + (u ? ' ' + u : '') + '</span>';
  const cleRef = m => m.k === 'ecran' ? 'ecran' + m.taille : m.k === 'vesa' ? 'vesa' + m.variante : m.k;
  const ETAPES_CR = ['Projet', 'Accompagnement', 'Avis technique', 'Financement', 'Mise en œuvre', 'Terminé'];
  const vignetteVisuel = k => '<img class="vis" alt="" data-vis="' + k + '">';
  const feuilleCR = P => {
    const C = window.CRWORD || { CATALOGUE: [], VIGILANCES: [], TRAVAUX: [] };
    const iE = (parseInt(P.etape, 10) || 0) - 1;
    const M = C.totaux ? C.totaux(P) : [];
    const nbE = M.filter(m => m.k === 'ecran').reduce((a, m) => a + (+m.n || 0), 0);
    const vigCo = C.VIGILANCES.filter(v => (P.vigil || []).includes(v.k) && v.k !== 'sacem');
    const carte = (role, k, kr, kt, km) => '<div class="c2 ct"><span class="mi">' + role + '</span>' + E(k, P[k], 'nm', 'Nom') + E(kr, P[kr], 'ro', 'Fonction') +
      '<div class="tl"><span>Tél.</span>' + E(kt, P[kt], 'in', '—') + '</div><div class="tl"><span>Mail</span>' + E(km, P[km], 'in', '—') + '</div></div>';
    return '<div class="feuille cr v27">' +
      '<div class="v-tete"><img src="logo-clair.png" alt="VidéoPrev Santé"><span>COMPTE RENDU DE VISITE</span></div>' +
      '<div class="v-lib">PROJET AFFICHAGE DYNAMIQUE</div>' +
      '<div class="v-r1"><div class="c2 id">' + E('structure', P.structure, 'big', 'Structure') + '<div class="sous">' + E('type', P.type, 'in', 'type') + ' · FINESS ' + E('finess', P.finess, 'in', '—') + ' · ' + E('commune', P.commune, 'in', 'commune') + '</div></div>' +
      '<div class="c2 vis-b"><span class="mi">Visite sur site</span>' + E('date', frL(P.date), 'dt', 'jj/mm/aaaa') + E('intervenant', P.intervenant, 'iv') + '</div></div>' +
      '<div class="v-r2">' + carte('Interlocuteur', 'inter', 'interRole', 'interTel', 'interMail') + carte('Chargé(e) de territoire', 'ars', 'arsRole', 'arsTel', 'arsMail') +
      '<div class="c2 ct"><span class="mi">Prestataire</span>' + E('prestataire', P.prestataire, 'nm', 'Société') + E('prestaNom', P.prestaNom, 'ro', 'Contact') + E('prestaRole', P.prestaRole, 'ro', 'Fonction') +
      '<div class="tl"><span>Tél.</span>' + E('prestaTel', P.prestaTel, 'in', '—') + '</div><div class="tl"><span>Mail</span>' + E('prestaMail', P.prestaMail, 'in', '—') + '</div></div></div>' +
      '<div class="c2 ctx" style="margin-bottom:8px"><div><span class="mi">Demande</span>' + E('service', P.service, 'in w', '—') + '</div></div>' +
      '<div class="c2 ctx"><div><span class="mi">Contexte</span>' + E('contexte', P.contexte, 'in w', '—') + '</div><div><span class="mi">Adhésion</span>' + E('adhesion', P.adhesion, 'in', '—') + '</div><div><span class="mi">Observations</span>' + E('obs', P.obs, 'in w', '—') + '</div>' +
      '<div><span class="mi">Demandes particulières</span>' + E('autres', P.autres, 'in w', '—') + '</div><div><span class="mi">Disponibilités pour le suivi</span>' + E('dispo', P.dispo, 'in w', '—') + '</div><p class="nb">Les rubriques vides ne s\'impriment pas.</p></div>' +
      ('<div class="v-frise">' + ETAPES_CR.map((e, k) => '<span role="button" tabindex="0" title="Choisir cette étape pour le compte rendu" data-etp="' + (k + 1) + '" class="' + (k === iE ? 'on' : k < iE ? 'av' : '') + '">' + e + '</span>').join('') + '</div>') +
      '<div class="v-t">Descriptif du projet</div>' + E('descriptif', P.descriptif, 'bloc') +
      // Points de vigilance : pastilles à cocher (réglage, non imprimé) puis l'encart tel qu'il sortira
      '<div class="v-t">Points de vigilance</div>' +
      '<div class="reg"><span class="reg-t">Points fréquents</span>' + C.VIGILANCES.map(v => puce('vig', v.k, v.t.split(' : ')[0].split(' (')[0], (P.vigil || []).includes(v.k), v.t)).join('') + '</div>' +
      '<div class="c2 vig">' + vigCo.map(v => '<div class="vl"><b>!</b>' + esc(v.t) + '</div>').join('') +
      E('vigilance', P.vigilance, 'bloc', 'Autre point, un par ligne') +
      ((P.vigil || []).includes('sansfil') ? '<div class="vl ctr">' + vignetteVisuel('sans-fil') + '</div>' : '') +
      ((P.vigil || []).includes('sacem') ? '<div class="vl sac ctr"><b>Info complémentaire :</b> cotisation SACEM à envisager pour la mise en œuvre.</div>' : '') + '</div>' +
      // Recommandations : cartes calculées depuis les salles, référence modifiable sur la carte ; ajouts en pastilles dessous
      '<div class="v-t">Recommandations techniques pour devis</div>' +
      '<p class="cfg">Configuration <b>' + (nbE ? nbE + ' écran' + (nbE > 1 ? 's' : '') : '…') + '</b><span class="nb"> · calculée depuis l’équipement des salles</span></p>' +
      '<div class="v-mat">' + (M.length ? M.map(m => '<div class="c2 mat">' + vignetteVisuel(imgMat(m, m)) + '<b>' + esc(m.t + (m.taille ? ' ' + m.taille + '"' : '') + (m.variante ? ' ' + m.variante : '')) + '</b><span class="q">' + (m.u === 'h' ? '≈ ' + esc(m.n || 1) + ' h' : '× ' + esc(m.n || 1)) + '</span>' +
        '<textarea class="rf" rows="2" data-refk="' + cleRef(m) + '" placeholder="Référence à préciser" title="Référence transmise au prestataire">' + esc(m.ref || '') + '</textarea><small>' + esc(m.d || '') + '</small></div>').join('') : '<p class="nb">Coche l’équipement dans les salles.</p>') + '</div>' +
      '<div class="reg"><span class="reg-t">Ajouter</span>' + C.CATALOGUE.filter(c => c.k === 'splitter' || c.k === 'param').map(c => { const m = (P.materiel || []).find(x => x.k === c.k);
        return puce('mat', c.k, c.t, !!m, c.d, m ? qte('qte', c.k, m.n, c.u === 'h' ? 'h' : '') : '') }).join('') + '</div>' +
      '<div class="reg"><span class="reg-t">Petit matériel</span>' + C.PETIT.map(c => { const m = (P.petit || []).find(x => x.k === c.k); return puce('pet', c.k, c.t.split(' (')[0], !!m, c.t, m ? qte('pqte', c.k, m.n) : '') }).join('') + '</div>' +
      ((P.petit || []).length ? '<div class="c2 pm"><span class="mi">Petit matériel</span>' + P.petit.map(x => { const c = C.PETIT.find(p => p.k === x.k) || {}; return '<div><b>×' + esc(x.n || 1) + '</b> ' + esc(c.t || x.k) + '</div>' }).join('') + '</div>' : '') +
      '<p><b class="bl">Impératif :</b> planification allumage et extinction, et BOOT sur supports amovibles.</p>' +
      '<div class="reg"><span class="reg-t">Travaux préalables</span>' + C.TRAVAUX.map(t => puce('trav', t.k, t.t.split(' (')[0], (P.travaux || []).includes(t.k), t.t)).join('') + '</div>' +
      (C.TRAVAUX.some(t => (P.travaux || []).includes(t.k)) ? '<ul>' + C.TRAVAUX.filter(t => (P.travaux || []).includes(t.k)).map(t => '<li>' + esc(t.t) + '</li>').join('') + '</ul>' : '') +
      E('recoCompl', P.recoCompl, 'bloc', 'Compléments (options, précisions…)') +
      '<div class="v-t">Proposition de déroulé</div>' + E('deroule', P.deroule, 'bloc num') +
      '<div class="v-t">Suivi</div>' + E('suivi', P.suivi, 'bloc puces') +
      // Les salles en fin de document, quel que soit leur nombre (même ordre que le Word)
      '<div class="v-t">Observations sur site</div>' +
      '<div class="salles">' + P.locaux.map(ligne).join('') + '</div><button type="button" class="pr-plus">+ Ajouter une salle</button>' + '</div>';
  };
  // Colonne « Ajouter au compte rendu » (cases à cocher, comme dans Facilitation)
  const imgMat = (c, m) => c.k === 'vesa' ? 'vesa-' + ((m && m.variante) === 'fixe' ? 'fixe' : 'articule') : c.img;
  const refMat = (c, m) => (m && m.ref) || c.ref || (c.refs && c.refs[(m && (m.taille || m.variante)) || (c.tailles ? '43' : c.variantes ? c.variantes[0] : '')]) || '';
  // Matériel du devis (certificat) : une option par type, taille d'écran et type de support
  const OPTIONS_DEVIS = () => { const C = window.CRWORD; if (!C) return []; const o = [];
    C.CATALOGUE.forEach(c => { if (c.tailles) c.tailles.forEach(t => o.push({ cle: c.k + t, k: c.k, taille: t, t: 'Écran ' + t + '"', u: c.u }));
      else if (c.variantes) c.variantes.forEach(v => o.push({ cle: c.k + v, k: c.k, variante: v, t: 'Support ' + v, u: c.u }));
      else o.push({ cle: c.k, k: c.k, t: c.t, u: c.u }) }); return o };
  const cleCert = m => m.k + (m.taille || m.variante || '');
  const materielDevis = P => { const C = window.CRWORD; if (!C) return [];
    return (P.materiel || []).map(m => { const c = C.CATALOGUE.find(x => x.k === m.k) || {}; return Object.assign({}, c, m, { ref: m.ref != null ? m.ref : (c.ref || (c.refs && c.refs[m.taille || m.variante]) || '') }) }) };
  // Certificat : même charte que le compte rendu ; le matériel vient de l'équipement des salles du compte rendu
  const feuilleCert = P => {
    const C = window.CRWORD || {}, M = materielDevis(P);
    const carte = (role, k1, ph1, k2, ph2, pre2) => '<div class="c2 ct"><span class="mi">' + role + '</span>' + E(k1, P[k1], 'nm', ph1) + '<div class="tl"><span>' + pre2 + '</span>' + E(k2, P[k2], 'in', ph2) + '</div></div>';
    return '<div class="feuille cert v27">' +
      '<div class="v-tete"><img src="logo-clair.png" alt="VidéoPrev Santé"><span>CERTIFICAT DE CONFORMITÉ</span></div>' +
      '<div class="v-lib">PROJET AFFICHAGE DYNAMIQUE</div>' +
      '<p class="nb intro">Attestation garantissant la conformité technique des installations d’affichage dynamique soumises par voie de devis (« Aide au fonctionnement : information des usagers »), demandée par le chargé(e) de territoire.</p>' +
      '<div class="v-r1"><div class="c2 id">' + E('structure', P.structure, 'big', 'Structure') + '<div class="sous">FINESS ' + E('finess', P.finess, 'in', '—') + ' · ' + E('commune', P.commune, 'in', 'commune') + '</div></div>' +
      '<div class="c2 vis-b"><span class="mi">Validation du devis</span>' + E('date', frL(P.date), 'dt', 'jj/mm/aaaa') + '<span class="iv">Référent technique FEMAS</span></div></div>' +
      '<div class="v-r2">' + carte('Contact de la structure', 'contact', 'Nom', 'tel', '—', 'Tél.') + carte('Prestataire', 'prestataire', 'Prestataire', 'devis', 'n° et date', 'Devis') +
      '<div class="c2 pa"><span class="mi">Montant du devis TTC</span>' + E('ttc', P.ttc, 'nm2 mt', '—') + '<span class="mi">HT</span>' + E('ht', P.ht, 'nm2', '—') + '</div></div>' +
      '<div class="v-t">Le projet</div>' +
      '<p class="lig"><span class="mi">Objectif</span> Amélioration de l’information des usagers, campagnes de santé publique et promotion de la santé.</p>' +
      '<p class="lig"><span class="mi">Type d’affichage</span> ' + E('affichage', P.affichage, 'in w', '—') + '</p>' +
      '<p class="lig"><span class="mi">Localisation prévue</span></p>' + E('localisation', P.localisation, 'bloc', 'Sites et nombre d’écrans') +
      '<div class="c2 fir"><b class="bl">Financement FIR</b> ' + E('fir', P.fir, 'in w', '—') + '</div>' +
      '<div class="v-t">Détails techniques du devis</div>' +
      '<div class="reg"><span class="reg-t">Matériel du devis validé</span>' + OPTIONS_DEVIS().map(x => { const m = (P.materiel || []).find(y => cleCert(y) === x.cle);
        return puce('cmat', x.cle, x.t, !!m, x.t, m ? qte('cqte', x.cle, m.n, x.u === 'h' ? 'h' : '') : '') }).join('') + '</div>' +
      (M.length ? '<div class="v-mat q4">' + M.map(m => '<div class="c2 mat">' + vignetteVisuel(imgMat(m, m)) + '<b>' + (m.u === 'h' ? '≈ ' + m.n + ' h ' : '× ' + m.n + ' ') + esc(m.t + (m.taille ? ' ' + m.taille + '"' : '') + (m.variante ? ' ' + m.variante : '')) + '</b>' +
        '<textarea class="rf" rows="2" data-cref="' + cleCert(m) + '" placeholder="Désignation du devis">' + esc(m.ref || '') + '</textarea></div>').join('') + '</div>' : '<p class="nb">Coche le matériel figurant sur le devis validé.</p>') +
      '<p class="lig"><span class="mi">Équipements et services fournis</span></p>' + E('equipements', P.equipements, 'bloc', 'Installation, fixation, câblage, paramétrage…') +
      '<p class="lig"><span class="mi">Délai estimé</span> ' + E('delai', P.delai, 'in w', '—') + '</p>' +
      '<div class="v-t">Validation de la conformité technique</div>' +
      '<p class="lig"><span class="mi">Nombre d’appareils</span> ' + E('appareils', P.appareils, 'in w', '—') + '</p>' +
      '<div class="v-r2 deux"><div class="c2 ct sg"><span class="mi">Référent technique FEMAS</span>' + E('referent', P.referent, 'nm', 'Nom') + '<span class="sgl">Signature</span></div><div class="c2 ct sg"><span class="mi">Engagement de la structure</span><span class="sgl">Nom</span><span class="sgl">Signature et date</span></div></div>' +
      '<div class="v-t">Suivi et historique</div><div class="suivi-c">' + ['Validation du devis technique', 'Transmission à l’ARS', 'Signature de la charte d’engagement', 'Signature du CPOM', 'Installation réalisée'].map((t, k) => '<div class="' + (k ? '' : 'on') + '"><span>' + t + '</span><span>' + (k ? '…' : esc(frL(P.date))) + '</span></div>').join('') + '</div>' +
      // page 2 : charte d'engagement (logos VidéoPrev Santé et ARS)
      '<div class="no-impr"><div class="v-t">Page 2 · Charte d’utilisation des écrans de salle d’attente</div>' +
      '<div class="c2 ctx"><div><span class="mi">Adresse</span>' + E('adresse', P.adresse, 'in w', 'adresse de la structure') + '</div><div><span class="mi">Représentant légal</span>' + E('representant', P.representant, 'in w', 'nom et qualité (ex. Dr X, gérant de la SISA)') + '</div></div>' +
      '<p class="mute" style="font-size:12px;margin:6px 2px">La charte reprend la structure, l’adresse, le FINESS et le représentant ; le texte des engagements est fixe.</p></div></div>';
  };

  /* ---------- État par fiche et par document (gardé pendant la session) ---------- */
  // Brouillon gardé sur l'appareil (localStorage), à chaque saisie : rien n'est perdu si la page se ferme avant « Créer »
  const CLE_B = c => 'vps-brouillon-' + c;
  const lireB = c => { try { return JSON.parse(localStorage.getItem(CLE_B(c)) || 'null') } catch (_) { return null } };
  const ETAT = {};   // « fiche|genre » → { P, source, nouvelle }
  const PHOTOS = {}; // fiche → { liste, urls, blobs }

  async function chargerProposition(r, genre) {
    // Proposition rédigée par Claude et déposée dans le dossier de la structure (si elle existe)
    if (VPSDATA.demo || !r.dos || !VPSDATA.lireTexte) return null;
    try { const t = await VPSDATA.lireTexte(r.dos, genre === 'cr' ? 'proposition-cr.json' : 'proposition-certificat.json'); return t ? JSON.parse(t) : null } catch (_) { return null }
  }

  /* Circuit d'un document (31/12/26, validé avec Seb) : Remplir → Voir → Déposer → corriger et redéposer.
     - Le brouillon s'enregistre tout seul : sur l'appareil tout de suite, dans le dossier de la structure quelques secondes après
       (brouillon-cr.json / brouillon-certificat.json) ; repris à l'ouverture sur n'importe quel appareil (le plus récent gagne).
     - Voir : PDF de ce qui est rempli, sans rien déposer dans le dossier de la structure.
     - Déposer : Word + PDF, nom simple puis v2, v3… (jamais d'écrasement), ligne datée en tête du Suivi.
     - Dernière version : PDF de la dernière version déposée. « Repartir de la fiche » : menu ⋯, avec confirmation. */
  const frJ = () => { const t = new Date(), z = n => String(n).padStart(2, '0'); return z(t.getDate()) + '/' + z(t.getMonth() + 1) + '/' + String(t.getFullYear()).slice(2) };
  const sigDe = P => { try { return JSON.stringify(P) } catch (_) { return '' } };
  const heureC = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const numVersion = n => { const b = String(n).replace(/\.[^.]+$/, ''); let m = / v(\d+)$/i.exec(b); if (m) return +m[1]; m = / (\d+)$/.exec(b); return m ? +m[1] + 1 : 1 };
  // Dernière version déposée parmi les documents de ce genre retrouvés dans le dossier
  const derniereVersion = L => {
    const T = (L || []).map(g => ({ v: numVersion(g.n), n: g.n, d: g.d, pdf: g.v.find(f => /\.pdf$/i.test(f.n)), word: g.v.find(f => /\.docx?$/i.test(f.n)) }));
    return T.sort((a, b) => (b.v - a.v) || String(b.d).localeCompare(String(a.d)))[0] || null;
  };
  function texteEtat(st, dep) {
    const sauve = st.sauve === 'distant' ? 'brouillon enregistré à ' + heureC(st.leDistant || st.le) : st.sauve === 'local' ? 'brouillon gardé sur l’appareil' + (VPSDATA.demo ? ' (démo)' : ', enregistrement…') : st.sauve === 'erreur' ? 'brouillon gardé sur l’appareil seulement (dossier injoignable)' : '';
    const etat = dep ? 'Déposé le ' + frC(dep.d) + ' (v' + dep.v + ')' + (st.sigDepot && st.sigDepot !== sigDe(st.P) ? ' · modifié depuis' : '') : st.le ? 'Brouillon' : 'À faire';
    return etat + (sauve ? ' · ' + sauve : '');
  }
  function panneau(el, r, genre, suivi, ctx) {
    const cle = r.i + '|' + genre;
    const titre = genre === 'cr' ? 'Compte rendu de visite' : 'Certificat de conformité';
    const env = r.j && r.j[genre === 'cr' ? 'CREnvoye' : 'AttestationEnvoyee'];
    if (!ETAT[cle]) { const b = lireB(cle); ETAT[cle] = b && b.P ? Object.assign(b, { sauve: b.sauve || 'local' }) : {}; chargerDistant(el, r, genre, suivi, ctx, cle) }
    const st = ETAT[cle];
    if (st.P && genre === 'cr' && !st.P.etapeChoisie && r.s) st.P.etape = r.s;
    if (!st.P) st.P = genre === 'cr' ? proposerCR(r) : proposerCert(r), st.source = 'fiche';
    const dep = derniereVersion(ctx.existants);
    el.innerHTML = '<div class="dstat' + (dep ? ' ok' : '') + '"><div><b>' + titre + '</b><span class="d-etat">' + esc(texteEtat(st, dep)) + '</span>' + (env ? '<span> · envoi noté le ' + frC(env) + '</span>' : '') + '</div>' +
      '<div class="dact"><span class="pr-ok"></span>' +
      '<button type="button" class="btn" data-apercu title="Le PDF de ce que tu as rempli, sans rien déposer">Voir</button>' +
      '<button type="button" class="btn go" data-deposer title="Word et PDF dans le dossier de la structure, ligne dans le Suivi">Déposer' + (dep ? ' la v' + (dep.v + 1) : '') + '</button>' +
      (dep && (dep.pdf || dep.word) && (dep.pdf || dep.word).id ? '<button type="button" class="btn" data-derniere title="' + esc((dep.pdf || dep.word).n) + '">Dernière version (v' + dep.v + ')</button>' : '') +
      '<details class="dmenu"><summary title="Autres actions">⋯</summary><div><button type="button" data-raz>Repartir de la fiche</button></div></details>' +
      '</div></div>' +
      (genre === 'cr' ? feuilleCR(st.P) : feuilleCert(st.P));
    brancher(el, r, genre, suivi, ctx, cle, dep);
    afficherVisuels(el);
  }
  // À la première ouverture : brouillon du dossier (s'il est plus récent que celui de l'appareil), sinon proposition de Claude
  async function chargerDistant(el, r, genre, suivi, ctx, cle) {
    if (VPSDATA.demo) return;
    const st = ETAT[cle];
    try {
      const d = await VPSDATA.lireBrouillon(r.dos, r.t, VPSDATA.anDossier(r), genre);
      if (d && d.P && (!st.le || (d.le || 0) > st.le)) { Object.assign(st, d, { sauve: 'distant', leDistant: d.le }); garderLocal(cle) }
      else if (d && d.P) { st.sauve = st.le > (d.le || 0) ? 'local' : 'distant'; if (st.sauve === 'local') planifierDistant(r, genre, cle) }
      else if (!st.le) { const p = await chargerProposition(r, genre); if (p) { st.P = Object.assign(st.P || (genre === 'cr' ? proposerCR(r) : proposerCert(r)), p); st.source = 'claude' } }
      else planifierDistant(r, genre, cle);
    } catch (_) { if (st.le) st.sauve = 'erreur' }
    if (el.isConnected) panneau(el, r, genre, suivi, ctx);
  }
  const garderLocal = c => { try { const st = ETAT[c]; localStorage.setItem(CLE_B(c), JSON.stringify({ P: st.P, source: st.source, le: st.le, sigDepot: st.sigDepot, sauve: st.sauve })) } catch (_) { } };
  const minD = {};
  function planifierDistant(r, genre, cle) {
    if (VPSDATA.demo) return;
    clearTimeout(minD[cle]);
    minD[cle] = setTimeout(async () => {
      const st = ETAT[cle], le = st.le;
      try { await VPSDATA.ecrireBrouillon(r.dos, r.t, VPSDATA.anDossier(r), genre, { P: st.P, source: st.source, le, sigDepot: st.sigDepot }); if (st.le === le) { st.sauve = 'distant'; st.leDistant = le } }
      catch (_) { st.sauve = 'erreur'; minD[cle] = setTimeout(() => planifierDistant(r, genre, cle), 30000) }
      garderLocal(cle);
      document.querySelectorAll('.d-etat').forEach(x => { if (x.closest('[data-cle="' + cle + '"]')) x.textContent = texteEtat(st, x.closest('[data-cle]')._dep) });
    }, 3000);
  }

  function lire(el, genre) {
    const o = {};
    [...el.querySelectorAll('.feuille [data-k]')].filter(x => !x.closest('.salle')).forEach(x => o[x.dataset.k] = x.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim());
    if (o.date && /^\d\d\/\d\d\/\d{4}$/.test(o.date)) o.date = o.date.slice(6) + '-' + o.date.slice(3, 5) + '-' + o.date.slice(0, 2);
    if (genre === 'cr') o.locaux = [...el.querySelectorAll('.salles .salle')].map(tr => ({
      local: tr.querySelector('[data-k=local]').innerText.trim(),
      equip: { ecran: tr.querySelector('[data-eq=ecran]').checked, n: Math.max(1, +tr.querySelector('[data-eqv=n]').value || 1), taille: tr.querySelector('[data-eqv=taille]').value, support: tr.querySelector('[data-eqv=support]').value,
        box: tr.querySelector('[data-eq=box]').checked, pc: tr.querySelector('[data-eq=pc]').checked, rj45: tr.querySelector('[data-eq=rj45]').checked },
      statut: tr.querySelector('select').value, obs: tr.querySelector('[data-k=obs]').innerText.trim(),
      photos: [...tr.querySelectorAll('.vg')].map(v => v.dataset.ph)
    }));
    return o;
  }

  function brancher(el, r, genre, suivi, ctx, cle, dep) {
    el.dataset.cle = cle; el._dep = dep;
    const st = ETAT[cle];
    const majEtat = () => { const x = el.querySelector('.d-etat'); if (x) x.textContent = texteEtat(st, dep) };
    const garder = () => { st.P = Object.assign(st.P, lire(el, genre)); st.le = Date.now(); st.sauve = 'local'; garderLocal(cle); planifierDistant(r, genre, cle); majEtat() };
    el.oninput = garder; el.onchange = garder;
    const ok = el.querySelector('.pr-ok'), occupe = (b, t) => { el.querySelectorAll('.dact .btn').forEach(x => x.disabled = !!b); ok.textContent = t || '' };
    const fabriquer = async o => genre === 'cr' ? CRWORD.fabriquer(o, await imagesPour(r, o.locaux), await chargerVisuels(), await logoVPS()) : CRWORD.fabriquerCert(o, await chargerVisuels(), await logoVPS(), await signatureReferent(), await logoARS());
    const telecharger = (blob, n) => { const u = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href: u, download: n }).click(); setTimeout(() => URL.revokeObjectURL(u), 120000) };
    el.querySelector('[data-raz]').onclick = () => {
      if (!confirm('Repartir des informations de la fiche ? Ce que tu as rempli dans ce document sera remplacé.')) return;
      st.P = genre === 'cr' ? proposerCR(r) : proposerCert(r); st.source = 'fiche'; st.le = Date.now(); st.sauve = 'local'; garderLocal(cle); planifierDistant(r, genre, cle); panneau(el, r, genre, suivi, ctx);
    };
    const pdfEcran = async () => {
      if (!window.PDFECRAN) throw new Error('module PDF absent');
      const f = el.querySelector('.feuille');
      if (genre === 'cr') return PDFECRAN.fabriquer(f);
      const sig = await signatureReferent().catch(() => null), ars = await logoARS();
      return PDFECRAN.fabriquer(f, { ajout: charteHTML(st.P, ars), signature: sig ? urlImage(sig) : '', note: NOTE_CERT });
    };
    el.querySelector('[data-apercu]').onclick = async () => {
      garder(); occupe(1, 'Préparation de l’aperçu…');
      try { const pdf = await pdfEcran(); telecharger(pdf, nomFichier(genre, st.P).replace(/\.docx$/i, '.pdf')); occupe(0, '') }
      catch (err) { occupe(0, 'Aperçu impossible : ' + (err.message || err)) }
    };
    const der = el.querySelector('[data-derniere]');
    if (der) der.onclick = async () => { const f = dep.pdf || dep.word; occupe(1, 'Ouverture…'); try { await VPSDATA.ouvrirLocal(f.drive, f.id, f.n); occupe(0, '') } catch (err) { occupe(0, 'Ouverture impossible : ' + (err.message || err)) } };
    el.querySelector('[data-deposer]').onclick = async () => {
      garder(); occupe(1, 'Fabrication…');
      try {
        const o = st.P, blob = await fabriquer(o), pdf = await pdfEcran();
        let n = nomFichier(genre, o);
        if (VPSDATA.demo) { telecharger(pdf, n.replace(/\.docx$/i, '.pdf')); occupe(0, 'Démo : PDF téléchargé. En vrai : Word + PDF déposés dans le dossier, et une ligne dans le Suivi.'); return }
        n = await versionDansDossier(r, n);
        occupe(1, 'Dépôt du Word et du PDF…');
        const d = await VPSDATA.deposerDocument(r.dos, r.t, n, blob, pdf, VPSDATA.anDossier(r));
        const v = numVersion(d.word.n), nom = genre === 'cr' ? 'Compte rendu' : 'Certificat de conformité';
        st.sigDepot = sigDe(o); garderLocal(cle); planifierDistant(r, genre, cle);
        occupe(0, d.pdf ? 'Déposé : ' + d.word.n + ' et son PDF.' : 'Word déposé ; PDF non obtenu (' + (d.erreurPdf || '') + ').');
        // trace datée en tête du Suivi
        try { const res = await VPSDATA.ecrire(r.i, {}, frJ() + ' : ' + nom + ' déposé (v' + v + ')'); if (res && typeof VPSDATA.surEnregistre === 'function') VPSDATA.surEnregistre(res) } catch (_) { }
        rafraichirPJ(r);
      } catch (err) { occupe(0, 'Dépôt impossible : ' + (err.message || err)) }
    };
    el.onchange = ev => {
      const t = ev.target, P = ETAT[cle].P, d = t.dataset;
      if ('tel' in d) { const f = [...t.files]; t.value = ''; t.closest('details').open = false; if (f.length) depuisTelephone(r, t.closest('.salle'), f, () => { garder(); panneau(el, r, genre, suivi, ctx) }); return }
      if (d.cmat || d.cqte || d.cref) { const L = P.materiel = P.materiel || [], k = d.cmat || d.cqte || d.cref, opt = OPTIONS_DEVIS().find(x => x.cle === k); let m = L.find(y => cleCert(y) === k);
        if (d.cmat && !t.checked) P.materiel = L.filter(y => cleCert(y) !== k);
        else { if (!m && opt) { m = { k: opt.k, n: 1 }; if (opt.taille) m.taille = opt.taille; if (opt.variante) m.variante = opt.variante; L.push(m) } if (m && d.cqte) m.n = +t.value || 1; if (m && d.cref) m.ref = t.value.trim() }
        garder(); panneau(el, r, genre, suivi, ctx); return }
      if (d.eq || d.eqv || d.refk) { if (d.refk) { P.refs = P.refs || {}; P.refs[d.refk] = t.value.trim() } garder(); panneau(el, r, genre, suivi, ctx); return }
      if (!(d.mat || d.qte || d.taille || d.variante || d.ref || d.vig || d.trav || d.pet || d.pqte)) { garder(); return }
      if (d.pet || d.pqte) { const k = d.pet || d.pqte, L = P.petit = P.petit || []; let m = L.find(x => x.k === k);
        if (d.pet && !t.checked) P.petit = L.filter(x => x.k !== k); else { if (!m) { m = { k }; L.push(m); t.closest('label').querySelector('[data-pet]').checked = true } m.n = +((t.closest('label').querySelector('[data-pqte]') || {}).value) || m.n || 1 } }
      const k = d.mat || d.qte || d.taille || d.variante || d.ref, M = P.materiel = P.materiel || [];
      const lire1 = lab => ({ n: +(lab.querySelector('[data-qte]') || {}).value || 1, taille: (lab.querySelector('[data-taille]') || {}).value, variante: (lab.querySelector('[data-variante]') || {}).value })
      if (d.mat) { if (t.checked) M.push(Object.assign({ k }, lire1(t.closest('label')))); else P.materiel = M.filter(m => m.k !== k) }
      if (d.qte || d.taille || d.variante || d.ref) { let m = M.find(x => x.k === k); if (!m) { m = Object.assign({ k }, lire1(t.closest('label'))); M.push(m); t.closest('label').querySelector('[data-mat]').checked = true }
        if (d.qte) m.n = +t.value || 1; if (d.taille) { m.taille = t.value; delete m.ref } if (d.variante) { m.variante = t.value; delete m.ref } if (d.ref) m.ref = t.value.trim() }
      if (d.vig) P.vigil = t.checked ? [...new Set([...(P.vigil || []), d.vig])] : (P.vigil || []).filter(x => x !== d.vig);
      if (d.trav) P.travaux = t.checked ? [...new Set([...(P.travaux || []), d.trav])] : (P.travaux || []).filter(x => x !== d.trav);
      garder(); panneau(el, r, genre, suivi, ctx);
    };
    if (genre !== 'cr') return;
    el.onclick = ev => {
      const etp = ev.target.closest('[data-etp]');
      if (etp) { const P = ETAT[cle].P; P.etape = etp.dataset.etp + '- ' + etp.textContent.trim(); P.etapeChoisie = true; garder(); panneau(el, r, genre, suivi, ctx); return }
      if (ev.target.closest('.pr-x')) { ev.target.closest('.salle').remove(); garder() }
      if (ev.target.closest('.pr-plus')) { el.querySelector('.salles').insertAdjacentHTML('beforeend', ligne({ local: 'Salle ' + (el.querySelectorAll('.salle').length + 1), equip: CRWORD.EQUIP_DEFAUT(), statut: 'À installer', obs: '', photos: [] })); garder(); panneau(el, r, genre, suivi, ctx) }
      if (ev.target.closest('.vg-x')) { ev.target.closest('.vg').remove(); garder(); panneau(el, r, genre, suivi, ctx) }
      const p = ev.target.closest('.ph-plus'); if (p) p.closest('details').open = false;
      if (p) choisirPhotos(r, p.closest('.salle'), () => { garder(); panneau(el, r, genre, suivi, ctx) });
    };
    afficherVignettes(el, r);
  }

  /* ---------- Photos du dossier (lecture seule) ---------- */
  async function listePhotos(r) {
    const c = PHOTOS[r.i] || (PHOTOS[r.i] = { liste: null, urls: {}, blobs: {} });
    if (!c.liste) c.liste = VPSDATA.demo ? await demoPhotos(c) : await VPSDATA.photos(r.dos, r.t, VPSDATA.anDossier(r));
    return c;
  }
  // Démo : photos fictives de salles d'attente (dessinées), pour voir la mise en page
  async function demoPhotos(c) {
    const murs = ['#E9E2D6', '#DDE6EE', '#E7EBDD', '#EFE3E3', '#E4E1EC', '#E8E8E8'], noms = ['Accueil', 'Salle d’attente RDC', 'Salle d’attente étage', 'Couloir', 'Salle kiné', 'Baie de brassage'], L = [];
    for (let k = 0; k < murs.length; k++) {
      const n = 'IMG_20261203_' + (101 + k) + '.jpg', cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900;
      const g = cv.getContext('2d'), sol = g.createLinearGradient(0, 640, 0, 900);
      g.fillStyle = murs[k]; g.fillRect(0, 0, 1200, 900);
      sol.addColorStop(0, '#B9A58C'); sol.addColorStop(1, '#8E7A63'); g.fillStyle = sol; g.fillRect(0, 640, 1200, 260);
      g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 630, 1200, 12);
      if (k === 5) { // baie de brassage
        g.fillStyle = '#2F3B4C'; g.fillRect(430, 120, 340, 560); g.fillStyle = '#1C232E';
        for (let i = 0; i < 6; i++) { g.fillRect(460, 160 + i * 80, 280, 50); g.fillStyle = i % 2 ? '#93C01F' : '#5B8FD0'; for (let j = 0; j < 10; j++) g.fillRect(472 + j * 26, 172 + i * 80, 14, 10); g.fillStyle = '#1C232E' }
      } else {
        g.fillStyle = '#F7F9FB'; g.fillRect(780, 150, 300, 260); g.strokeStyle = '#9AA5B1'; g.lineWidth = 10; g.strokeRect(780, 150, 300, 260); g.beginPath(); g.moveTo(930, 150); g.lineTo(930, 410); g.stroke(); // fenêtre
        g.setLineDash([22, 14]); g.strokeStyle = '#2F3B4C'; g.lineWidth = 6; g.strokeRect(170, 170, 420, 250); g.setLineDash([]); // emplacement de l'écran
        g.fillStyle = '#2F3B4C'; g.font = '600 34px sans-serif'; g.fillText('écran prévu', 290, 305);
        for (let i = 0; i < 5; i++) { const x = 90 + i * 210; g.fillStyle = ['#5B6B85', '#7D8AA0', '#4E5D73'][i % 3]; g.fillRect(x, 560, 150, 110); g.fillRect(x, 470, 150, 40); g.fillStyle = '#3A4658'; g.fillRect(x + 10, 670, 14, 60); g.fillRect(x + 126, 670, 14, 60) }
      }
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, 0, 1200, 64); g.fillStyle = '#2F3B4C'; g.font = '600 30px sans-serif'; g.fillText(noms[k] + ' (photo de démo)', 24, 42);
      const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .85));
      c.blobs[n] = b; c.urls[n] = URL.createObjectURL(b); L.push({ n, sous: 'Photos visite (démo)' });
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
  /* ---------- Photos prises ou choisies sur le téléphone : déposées dans le dossier SharePoint (à ton geste) ----------
     Réduites à 2 500 px (JPEG), rangées dans « Photos visite <date> » ; hors réseau elles attendent dans le téléphone. */
  const ENVOI = {};   // nom → 'envoi' | 'attente' | 'err' | 'demo' (absent = déposée)
  const etatVg = (n, e) => { if (e) ENVOI[n] = e; else delete ENVOI[n]; document.querySelectorAll('.vg[data-ph="' + CSS.escape(n) + '"]').forEach(v => { v.classList.remove('envoi', 'attente', 'err', 'demo'); if (e) v.classList.add(e) }) };
  addEventListener('vps-photo-deposee', e => etatVg(e.detail.avant, null));
  async function pourDepot(f) {
    const im = await createImageBitmap(f), k = Math.min(1, 2500 / Math.max(im.width, im.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    let b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .85));
    if (b.size > 3.8e6) b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .7));
    return b;
  }
  async function depuisTelephone(r, salle, fichiers, fini) {
    let c; try { c = await listePhotos(r) } catch (_) { c = PHOTOS[r.i] = PHOTOS[r.i] || { liste: [], urls: {}, blobs: {} }; c.liste = c.liste || [] }
    const z = n => String(n).padStart(2, '0'), t = new Date(), jourT = t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate());
    const marque = jourT.replace(/-/g, '') + '-' + z(t.getHours()) + z(t.getMinutes()) + z(t.getSeconds());
    const local = (salle.querySelector('[data-k=local]').innerText.trim() || 'Salle').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'Salle';
    const sous = 'Photos visite ' + jourT, noms = [];
    for (let k = 0; k < fichiers.length; k++) {
      let b; try { b = await pourDepot(fichiers[k]) } catch (_) { alert('Photo illisible : ' + fichiers[k].name); continue }
      const n = local + '_' + marque + '-' + (k + 1) + '.jpg';
      c.blobs[n] = b; c.urls[n] = URL.createObjectURL(b); c.liste.unshift({ n, sous, d: jourT }); ENVOI[n] = 'envoi'; noms.push([n, b]);
    }
    salle.querySelector('.ph-aj').insertAdjacentHTML('beforebegin', noms.map(([n]) => vignette(n)).join(''));
    fini();
    for (const [n, b] of noms) {
      VPSDATA.deposerPhoto(r.dos, r.t, sous, n, b, VPSDATA.anDossier(r))
        .then(res => etatVg(n, res.demo ? 'demo' : res.attente ? 'attente' : null))
        .catch(err => { etatVg(n, 'err'); console.warn('Photo non déposée', n, err) });
    }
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
        td.querySelector('.ph-aj').insertAdjacentHTML('beforebegin', add.map(vignette).join(''));
        d.close(); fini();
      };
    } catch (err) { d.querySelector('.phg').textContent = 'Dossier illisible : ' + (err.message || err) }
  }
  // Photos pour le Word : recadrées au même format 4:3 (1200 × 900), centrées, pour des rangées régulières
  async function imagesPour(r, locaux) {
    const out = {};
    for (const n of new Set(locaux.flatMap(l => l.photos || []))) {
      const im = await createImageBitmap(await blobPhoto(r, n)), W = 1200, H = 900, k = Math.max(W / im.width, H / im.height);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      cv.getContext('2d').drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
      const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .86));
      out[n] = { data: new Uint8Array(await b.arrayBuffer()), w: W, h: H, type: 'jpg' };
    }
    return out;
  }

  /* Visuels du matériel : dessins de l'appli (dossier visuels/, fabriqués par outils-visuels.py), même style, couleurs ardoise. */
  const NOMS_VISUELS = ['ecran', 'vesa-articule', 'vesa-fixe', 'box', 'brassage', 'prise', 'splitter', 'parametrage', 'sans-fil'];
  const VIS = {};
  const versImage = async u8 => { const b = new Blob([u8], { type: 'image/png' }); const im = await createImageBitmap(b); return { data: u8, w: im.width, h: im.height, type: 'png', url: URL.createObjectURL(b) } };
  async function unVisuel(k) {
    if (!(k in VIS)) VIS[k] = (async () => { try { return await versImage(new Uint8Array(await (await fetch('visuels/' + k + '.png')).arrayBuffer())) } catch (e) { console.warn('Visuel indisponible', k, e); return null } })();
    return VIS[k];
  }
  async function chargerVisuels() { const o = {}; for (const k of NOMS_VISUELS) { const v = await unVisuel(k); if (v) o[k] = v } return o }
  function afficherVisuels(el) { el.querySelectorAll('img[data-vis]').forEach(async i => { const v = await unVisuel(i.dataset.vis); if (v) i.src = v.url; else i.classList.add('absent') }) }
  let LOGO = null;
  async function versionDansDossier(r, n) { try { return nomVersion(n, await VPSDATA.fichiers(r.dos, r.t, VPSDATA.anDossier(r))) } catch (_) { return n } }
  // Après un dépôt : relit le dossier pour les pièces jointes et les pastilles des onglets
  function rafraichirPJ(r) { if (typeof window.rechargerPJ === 'function') window.rechargerPJ(r); else if (window.FONGLETS && VPSDATA.fichiers) VPSDATA.fichiers(r.dos, r.t, VPSDATA.anDossier(r)).then(L => FONGLETS.fichiers(r, L)).catch(() => {}) }
  /* Signature du référent pour le certificat : image sur fond blanc lue dans SharePoint (config signaturePath), détourée ici
     (fond blanc rendu transparent, encre foncée, rognée). Jamais copiée dans le dépôt de code. En démo : signature fictive dessinée. */
  let SIGN = null;
  async function signatureReferent() {
    if (SIGN) return SIGN;
    let im;
    if (VPSDATA.demo) {
      const c = document.createElement('canvas'); c.width = 600; c.height = 200; const g = c.getContext('2d');
      g.strokeStyle = '#222'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 150);
      for (let x = 40; x < 560; x += 8) g.lineTo(x, 110 + Math.sin(x / 23) * 38 * Math.cos(x / 61) - (x - 40) / 12); g.stroke();
      im = await createImageBitmap(c);
    } else im = await createImageBitmap(new Blob([await VPSDATA.modele((window.VPSCONFIG || {}).signaturePath)]));
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let i = 0; i < px.length; i += 4) {
      const l = 255 - (255 - (px[i] + px[i + 1] + px[i + 2]) / 3) * px[i + 3] / 255, a = l > 215 ? 0 : Math.min(255, Math.round((215 - l) * 2.2));
      px[i] = px[i + 1] = px[i + 2] = 25; px[i + 3] = a;
      if (a > 150) { const p = i / 4, x = p % c.width, y = (p / c.width) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    }
    g.putImageData(d, 0, 0);
    if (x1 <= x0) throw new Error('signature illisible');
    const m = 8, w = Math.min(c.width, x1 + m) - Math.max(0, x0 - m), h = Math.min(c.height, y1 + m) - Math.max(0, y0 - m);
    const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, Math.max(0, x0 - m), Math.max(0, y0 - m), w, h, 0, 0, w, h);
    const b = await new Promise(ok => o.toBlob(ok, 'image/png'));
    return SIGN = { data: new Uint8Array(await b.arrayBuffer()), w, h, type: 'png' };
  }
  let LOGO_ARS = null;
  async function logoARS() {
    if (LOGO_ARS) return LOGO_ARS;
    try {
      if (VPSDATA.demo) { const c = document.createElement('canvas'); c.width = 300; c.height = 180; const g = c.getContext('2d'); g.strokeStyle = '#9AA5B1'; g.setLineDash([10, 8]); g.lineWidth = 4; g.strokeRect(4, 4, 292, 172); g.fillStyle = '#6B7785'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('Logo ARS', 150, 105); const b = await new Promise(ok => c.toBlob(ok, 'image/png')); LOGO_ARS = await versImage(new Uint8Array(await b.arrayBuffer())) }
      else LOGO_ARS = await versImage(await VPSDATA.modele((window.VPSCONFIG || {}).logoArsPath));
    } catch (e) { console.warn('Logo ARS indisponible', e) }
    return LOGO_ARS;
  }
  const NOTE_CERT = 'Attestation garantissant la conformité technique des installations d’affichage dynamique soumises par voie de devis, dans le cadre de l’« Aide au fonctionnement : information des usagers ». Les installations doivent être compatibles avec la plateforme VidéoPrev Santé. Cette attestation est demandée par le chargé(e) de territoire pour constituer la demande. Document à conserver dans les archives de la structure pour toute vérification ultérieure par l’ARS ou un autre organisme de contrôle.';
  const urlImage = im => im.url || URL.createObjectURL(new Blob([im.data], { type: 'image/' + (im.type === 'jpg' ? 'jpeg' : 'png') }));
  function charteHTML(P, ars) {
    const ENG = ['Diffuser des messages de prévention et de promotion de la santé provenant de la plateforme VidéoPrev Santé (VPS) mise à disposition par l’ARS Hauts-de-France (https://videoprev.arshdf.fr).',
      'Autrement, ne diffuser que des informations relatives au fonctionnement de la structure ou à l’actualité sanitaire.',
      'Ne pas diffuser de messages à caractère publicitaire (industrie pharmaceutique, commerces locaux…), syndical ou politique.'];
    return '<div class="page2">' +
      '<div class="v-tete"><span class="logos"><img src="logo-clair.png" alt="">' + (ars ? '<img src="' + urlImage(ars) + '" alt="">' : '') + '</span><span>CHARTE D’ENGAGEMENT</span></div>' +
      '<div class="v-r1"><div class="c2 id"><div class="ed big">' + esc(P.structure || '') + '</div><div class="sous">' + esc([P.type, P.finess && 'FINESS ' + P.finess, P.commune].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="c2 vis-b"><span class="mi">Charte</span><div class="ed dt">' + esc(frL(P.date)) + '</div></div></div>' +
      '<div class="v-t">Charte d’utilisation des écrans de salle d’attente</div>' +
      '<p class="ch-p">L’Agence Régionale de Santé des Hauts-de-France finance les écrans de salle d’attente des MSP des Hauts-de-France et met gratuitement à disposition sa plateforme VidéoPrev Santé (VPS) aux structures qui respectent la charte d’utilisation suivante.</p>' +
      '<div class="c2 ch-id"><div><span class="mi">Structure</span><b>' + esc(P.structure || '…') + '</b></div><div><span class="mi">Adresse</span><b>' + esc(P.adresse || P.commune || '…') + '</b></div><div><span class="mi">FINESS</span><b>' + esc(P.finess || '…') + '</b></div></div>' +
      '<p class="ch-p">Le représentant de la structure' + (P.representant ? ', ' + esc(P.representant) + ',' : '') + ' ainsi que ses collaborateurs s’engagent à respecter la charte d’utilisation des écrans de salle d’attente financés par l’Agence Régionale de Santé Hauts-de-France, à savoir :</p>' +
      '<div class="c2 ch-eng">' + ENG.map((t, k) => '<div><b>' + (k + 1) + '</b><span>' + t + '</span></div>').join('') + '</div>' +
      '<div class="ch-sig"><div class="c2 ct sg"><span class="mi">Pour la structure, le représentant légal</span><div class="sig-l"><span>Nom</span><span>Signature</span><span>Date</span></div></div></div>' +
      '</div>';
  }
  async function logoVPS() { if (!LOGO) try { LOGO = await versImage(new Uint8Array(await (await fetch('logo-clair.png')).arrayBuffer())) } catch (_) { } return LOGO }

  const nomFichier = (genre, o) => {
    const s = (o.structure || 'structure').toUpperCase().replace(/[\\/:*?"<>|#%&]/g, '').trim();
    return genre === 'cert' ? 'Attestation conformité ' + s + '.docx' : (o.date || auj()).slice(2).replace(/-/g, '') + '-CR ' + s + '.docx';
  };
  // Versions : la première garde le nom simple, les suivantes « v2 », « v3 »… d'après ce qui est déjà dans le dossier
  // (jamais d'écrasement ; un ancien nom renommé par SharePoint, « … 1.docx », compte aussi).
  const nomVersion = (n, existants) => {
    const base = n.replace(/\.docx$/i, ''), q = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('^' + q + '(?: v(\\d+)| (\\d+))?\\.(docx|pdf)$', 'i');
    const v = (existants || []).map(f => re.exec(f.n || '')).filter(Boolean).map(m => m[1] ? +m[1] : m[2] ? +m[2] + 1 : 1);
    return v.length ? base + ' v' + (Math.max(...v) + 1) + '.docx' : n;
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
  // Document Word : corps, images (photos), en-tête facultatif { logo: {data,w,h}, titre, sous } et pied de page
  const doc = (corps, imgs, tete) => {
    const W = 'http://schemas.openxmlformats.org/', O = 'xmlns="' + W + 'package/2006/', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const ns = 'xmlns:w="' + W + 'wordprocessingml/2006/main" xmlns:r="' + W + 'officeDocument/2006/relationships" xmlns:wp="' + W + 'drawingml/2006/wordprocessingDrawing" xmlns:a="' + W + 'drawingml/2006/main" xmlns:pic="' + W + 'drawingml/2006/picture"';
    const avecTete = !!(tete && tete.logo);
    const entete = avecTete ? H + '<w:hdr ' + ns + '>' +
      '<w:tbl><w:tblPr><w:tblW w:w="9900" w:type="dxa"/><w:tblBorders><w:bottom w:val="single" w:sz="12" w:space="0" w:color="' + VERT + '"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="2000"/><w:gridCol w:w="7900"/></w:tblGrid><w:tr>' +
      '<w:tc><w:tcPr><w:tcW w:w="2000" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + Pg(image(900, Object.assign({}, tete.logo), 2.6).replace('rImg900', 'rLogo'), { a: 60 }) + '</w:tc>' +
      '<w:tc><w:tcPr><w:tcW w:w="7900" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + Pg(R(tete.titre, { z: 30, c: BLEU }), { jc: 'right', a: 0 }) + Pg(R(tete.sous, { z: 17, c: '6B7785' }), { jc: 'right', a: 60 }) + '</w:tc></w:tr></w:tbl>' +
      Pg('', { a: 0 }) + '</w:hdr>' : '';
    const pied = H + '<w:ftr ' + ns + '>' + Pg(R('VidéoPrev Santé · FEMAS Hauts-de-France · page ', { z: 15, c: '8A94A3' }) +
      '<w:r><w:rPr><w:sz w:val="15"/><w:color w:val="8A94A3"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="15"/><w:color w:val="8A94A3"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="15"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>', { jc: 'right', a: 0 }) + '</w:ftr>';
    const relsDoc = imgs.map(i => '<Relationship Id="rImg' + i.id + '" Type="' + W + 'officeDocument/2006/relationships/image" Target="media/photo' + i.id + '.jpg"/>').join('') +
      (avecTete ? '<Relationship Id="rHdr" Type="' + W + 'officeDocument/2006/relationships/header" Target="header1.xml"/>' : '') +
      '<Relationship Id="rFtr" Type="' + W + 'officeDocument/2006/relationships/footer" Target="footer1.xml"/>';
    return zip([
      ['[Content_Types].xml', H + '<Types ' + O + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        (avecTete ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : '') + '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>'],
      ['_rels/.rels', H + '<Relationships ' + O + 'relationships"><Relationship Id="rId1" Type="' + W + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', H + '<Relationships ' + O + 'relationships">' + relsDoc + '</Relationships>'],
      ...(avecTete ? [['word/_rels/header1.xml.rels', H + '<Relationships ' + O + 'relationships"><Relationship Id="rLogo" Type="' + W + 'officeDocument/2006/relationships/image" Target="media/logo.png"/></Relationships>'], ['word/header1.xml', entete], ['word/media/logo.png', tete.logo.data]] : []),
      ['word/footer1.xml', pied],
      ['word/document.xml', H + '<w:document ' + ns + '><w:body>' + corps + '<w:sectPr>' + (avecTete ? '<w:headerReference w:type="default" r:id="rHdr"/>' : '') + '<w:footerReference w:type="default" r:id="rFtr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1900" w:right="1000" w:bottom="1000" w:left="1000" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>'],
      ...imgs.map(i => ['word/media/photo' + i.id + '.jpg', i.data])
    ]);
  };
  // Charte VPS (logo) : bleu et vert
  const BLEU = '22489B', VERT = '7DB928', GRIS = 'F2F4F7';
  const ETAPES = [['1- Projet', 'Projet'], ['2- Accompagnement', 'Accompagnement'], ['3- Avis technique', 'Avis technique'], ['4- Financement', 'Financement'], ['5- Mise en œuvre', 'Mise en œuvre'], ['6- Terminé', 'Terminé']];
  // Cellule de tableau (fond, bordures, largeur) contenant des paragraphes déjà faits
  const tc = (contenu, w, o = {}) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.span ? '<w:gridSpan w:val="' + o.span + '"/>' : '') +
    (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + (o.bd ? '<w:tcBorders>' + o.bd + '</w:tcBorders>' : '') +
    '<w:tcMar><w:top w:w="' + (o.mh ?? 80) + '" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="' + (o.mh ?? 80) + '" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tcMar><w:vAlign w:val="' + (o.v || 'top') + '"/></w:tcPr>' + (contenu || Pg('', { a: 0 })) + '</w:tc>';
  const tbl = (lignes, larg, o = {}) => '<w:tbl><w:tblPr><w:tblW w:w="' + larg.reduce((a, b) => a + b, 0) + '" w:type="dxa"/><w:tblBorders>' +
    ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => '<w:' + k + ' w:val="' + (o.bord ? 'single' : 'nil') + '" w:sz="4" w:space="0" w:color="' + (o.bord || 'FFFFFF') + '"/>').join('') +
    '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + larg.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>' +
    lignes.map(l => '<w:tr>' + l + '</w:tr>').join('') + '</w:tbl>';
  const titreSection = t => Pg(R(t.toUpperCase(), { b: true, z: 20, c: BLEU }), { b: 280, a: 100, bd: undefined }).replace('<w:pPr>', '<w:pPr><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="3" w:color="' + VERT + '"/></w:pBdr>');
  const petit = (t, c) => R(t, { z: 15, c: c || '8A94A3' });
  // Carte contact : rôle en petit, nom en gras, téléphone et courriel
  const carte = (role, nom, fonction, tel, mail) => Pg(petit(role.toUpperCase(), BLEU), { a: 20 }) + Pg(R(nom || '—', { b: true, z: 21 }), { a: 10 }) +
    (fonction ? Pg(R(fonction, { z: 17, c: '4A5563' }), { a: 10 }) : '') + Pg(R([tel, mail].filter(Boolean).join('   ·   ') || ' ', { z: 17, c: '4A5563' }), { a: 0 });

  const WORD = {
    cr: (o, photos = {}, logo) => {
      const imgs = []; let id = 1;
      const cellPhotos = l => (l.photos || []).filter(n => photos[n]).map(n => { const i = Object.assign({ id: id++ }, photos[n]); imgs.push(i); return Pg(image(i.id, i, 3.9), { a: 60, jc: 'center' }) }).join('') || Pg(R(''), { a: 0 });
      const bdCarte = ['top', 'left', 'bottom', 'right'].map(k => '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="D5DBE3"/>').join('');
      // Cartouche : la structure en titre, deux cartes contact, une ligne partenaires ; les rubriques vides ne s'impriment pas
      const ligneInfos = [['Chargé(e) de territoire', o.ars], ['Prestataire', o.prestataire], ['Demande', o.service]].filter(x => x[1]);
      const contexte = [['Maturité / composition', o.maturite], ['Adhésion', o.adhesion], ['Contexte', o.contexte], ['Observations', o.obs], ['Demandes particulières', o.autres], ['Disponibilités pour le suivi', o.dispo]].filter(x => x[1]);
      const cart = tbl([
        tc(Pg(R(o.structure || 'Structure', { b: true, z: 34, c: '1F2933' }), { a: 20 }) + Pg(R([o.type, o.finess && 'FINESS ' + o.finess, o.commune].filter(Boolean).join('   ·   '), { z: 18, c: '4A5563' }), { a: 0 }), 6600, { span: 2, fill: GRIS, mh: 160 }) +
        tc(Pg(petit('VISITE SUR SITE', BLEU), { jc: 'right', a: 20 }) + Pg(R(frL(o.date), { b: true, z: 24 }), { jc: 'right', a: 10 }) + Pg(R(o.intervenant, { z: 17, c: '4A5563' }), { jc: 'right', a: 0 }), 3300, { fill: GRIS, mh: 160, v: 'center' }),
        tc(carte('Interlocuteur', o.inter, o.interRole, o.interTel, o.interMail), 4950, { bd: bdCarte }) + tc(carte('Leader', o.leader, o.leaderRole, o.leaderTel, o.leaderMail), 4950, { span: 2, bd: bdCarte })
      ], [4950, 1650, 3300]);
      const infos = ligneInfos.length ? Pg(ligneInfos.map((x, k) => (k ? R('      ') : '') + petit(x[0] + ' ') + R(x[1], { z: 18, b: true })).join(''), { b: 120, a: 40 }) : '';
      const ctx = contexte.length ? tbl(contexte.map(x => tc(Pg(petit(x[0]), { a: 0 }), 2600) + tc(Pg(R(x[1], { z: 18 }), { a: 0 }), 7300)), [2600, 7300]) : '';
      // Frise des étapes : l'étape en cours en vert, les précédentes en bleu clair
      const iE = ETAPES.findIndex(e => e[0].slice(0, 2) === String(o.etape || '').slice(0, 2));
      const frise = iE < 0 ? '' : Pg('', { a: 60 }) + tbl([ETAPES.map((e, k) => tc(Pg(R(e[1], { z: 15, b: k === iE, c: k === iE ? 'FFFFFF' : k < iE ? BLEU : '8A94A3' }), { jc: 'center', a: 0 }), 1650, { fill: k === iE ? VERT : k < iE ? 'DCE6F5' : GRIS, mh: 50, v: 'center' })).join('')], [1650, 1650, 1650, 1650, 1650, 1650], { bord: 'FFFFFF' });
      const corps = cart + infos + ctx + frise +
        titreSection('Descriptif du projet') + lignes(o.descriptif) +
        titreSection('Observations sur site') +
        tab([['Salle', 'Photos', 'Installation prévue', 'Statut', 'Observations'], ...o.locaux.map(l => [l.local, cellPhotos(l), l.prevu, l.statut, l.obs])], [1500, 2500, 2100, 1300, 2500], { tete: true }) +
        (o.vigilance ? titreSection('Points de vigilance') + lignes(o.vigilance, true) : '') + (o.info ? Pg(R('Info complémentaire : ', { b: true }) + R(o.info), { b: 60 }) : '') +
        titreSection('Recommandations techniques pour devis') +
        Pg(R('Configuration ' + (o.config || '…'), { b: true, z: 21 }), { a: 60 }) +
        Pg(R('• ' + (o.nb || '…') + ' écrans affichage dynamique ou Smart TV env. ' + (o.taille || '…') + ' pouces.'), { a: 30, ind: 280 }) +
        Pg(R('Impératif : planification allumage et extinction et BOOT sur supports amovibles.', { b: true }), { a: 30, ind: 280 }) +
        Pg(R('• Gamme affichage dynamique LG ou Iiyama.' + (o.option ? ' ' + o.option : '')), { a: 30, ind: 280 }) +
        Pg(R('• Pour pilotage centralisé : ' + (o.box || '…') + ' sur raccordement RJ45.'), { a: 30, ind: 280 }) +
        Pg(R('À éviter : les solutions sans fil (Wi-Fi, Bluetooth, clé 4G).', { z: 17, c: '9B2C2C' }), { a: 40, ind: 280 }) +
        lignes(o.recoCompl) +
        titreSection('Proposition de déroulé') + String(o.deroule || '').split(/\r?\n/).filter(x => x.trim()).map((l, k) => Pg(R((k + 1) + '.  ', { b: true, c: BLEU }) + R(l), { a: 40, ind: 280 })).join('') +
        titreSection('Suivi') + lignes(o.suivi, true);
      return doc(corps, imgs, logo ? { logo, titre: 'Compte rendu de visite', sous: 'Affichage dynamique · VidéoPrev Santé' } : null);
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
