/* Onglets de la fiche (sur le modèle de Facilitation).
   À gauche : Suivi, Structure, Partenaires, Pièces jointes. À droite : Compte rendu, Certificat (vue document).
   Le rendu de la fiche (drawFiche dans index.html) reste inchangé : ce module range ses blocs dans des onglets
   après coup, en déplaçant les nœuds (les écouteurs restent attachés).
   window.FONGLETS = { monter(fiche, r, ctx), fichiers(r, F) }   ctx = { suivi: [lignes] } */
(() => {
  const ONGLETS = [
    { k: 'suivi', t: 'Suivi', blocs: ['Suivi', 'Nouvelle entrée'] },
    { k: 'str', t: 'Structure', blocs: ['La structure'] },
    { k: 'part', t: 'Partenaires', blocs: ['Partenaires'] },
    { k: 'pj', t: 'Pièces jointes', blocs: ['Pièces jointes'] },
    { k: 'cr', t: 'Compte rendu', doc: true },
    { k: 'cert', t: 'Certificat', doc: true }
  ];
  let courant = 'suivi';
  try { courant = localStorage.getItem('vps-onglet') || 'suivi' } catch (_) { }
  const F = {}; // fichiers du dossier SharePoint, par fiche
  let R = null, CTX = {};

  const titre = b => (b.querySelector('h3.pa') || {}).firstChild?.textContent?.trim() || '';

  function monter(fiche, r, ctx) {
    R = r; CTX = ctx || {};
    const duo = fiche.querySelector('.duo.fcols');
    if (!duo) return;
    const blocs = [...duo.querySelectorAll('.pan.blk')];
    const ins = r.p === 'Inscription';
    const L = ONGLETS.filter(o => !(o.doc && ins));
    if (!L.some(o => o.k === courant)) courant = 'suivi';
    const zone = document.createElement('div');
    zone.className = 'fong';
    zone.innerHTML = '<div class="ong" role="tablist">' + L.map(o =>
      '<span class="' + (o.k === courant ? 'on ' : '') + (o.doc ? (o.k === 'cr' ? 'oga' : 'ogb') : '') + '"><button role="tab" data-fo="' + o.k + '" aria-selected="' + (o.k === courant) + '">' +
      o.t + '<i class="st" data-st="' + o.k + '"></i></button></span>').join('') + '</div>' +
      L.map(o => '<div class="fop' + (o.k === 'suivi' ? ' deux' : '') + '" data-fp="' + o.k + '"' + (o.k === courant ? '' : ' hidden') + '></div>').join('');
    duo.replaceWith(zone);
    // Comme Facilitation : onglets juste sous le nom de la structure ; frise des étapes, jalons, alertes et
    // « Où en est-on » rangés en tête de l'onglet Suivi (plus d'informations figées qui prennent l'écran).
    const tete = document.createElement('div'); tete.className = 'tete';
    const sp = zone.querySelector('[data-fp="suivi"]'); sp.before(tete); sp.classList.remove('deux');
    const corps = document.createElement('div'); corps.className = 'deux'; sp.appendChild(corps);
    const avt = fiche.querySelector('.pan.blk.avt'), head = fiche.querySelector('.fhead');
    [fiche.querySelector('.falertes'), head && head.querySelector('.railw'), head && head.querySelector('.jrow'), avt].forEach(x => x && tete.appendChild(x));
    sp.prepend(tete); if (head) head.after(zone);
    for (const o of L) {
      const p = zone.querySelector('[data-fp="' + o.k + '"]');
      if (o.doc) continue;
      for (const n of o.blocs) { const b = blocs.find(x => titre(x) === n); if (b) (o.k === 'suivi' ? p.querySelector('.deux') : p).appendChild(b) }
    }
    nouvelleEntree(zone);
    // l'onglet ouvert reste visible dans la ligne d'onglets (téléphone : la ligne défile)
    { const o = zone.querySelector('.ong .on'), l = zone.querySelector('.ong'); if (o && l && l.scrollWidth > l.clientWidth) l.scrollLeft = o.offsetLeft - 8 }
    zone.addEventListener('click', e => {
      const b = e.target.closest('[data-fo]');
      if (!b) return;
      choisir(zone, b.dataset.fo);
    });
    rafraichir(zone);
    if (L.find(o => o.k === courant).doc) dessinerDoc(zone, courant);
  }

  // Téléphone et tablette : le formulaire « Nouvelle entrée » est masqué sous le Suivi et s'ouvre en pleine page
  // par le bouton « + Nouvelle entrée ». L'état ouvert survit aux redessins de la fiche (choix du type, aperçu) ;
  // après un ajout réussi, il se referme et la confirmation s'affiche en tête du Suivi.
  let NE_OUVERT = false, NE_ENVOI = false;
  function nouvelleEntree(zone) {
    const sp = zone.querySelector('[data-fp="suivi"]'); if (!sp) return;
    const blocs = [...sp.querySelectorAll('.deux > .pan.blk')];
    const ne = blocs.find(x => titre(x) === 'Nouvelle entrée'), sv = blocs.find(x => titre(x) === 'Suivi');
    if (!ne || !sv) return;
    ne.classList.add('ne-bloc');
    const h = ne.querySelector('h3.pa');
    if (h) h.insertAdjacentHTML('beforeend', '<button type="button" class="ne-fermer" aria-label="Fermer">×</button>');
    sv.querySelector('h3.pa')?.insertAdjacentHTML('afterend', '<div class="ne-barre"><button type="button" class="btn go ne-ouvrir">+ Nouvelle entrée</button></div>');
    const ok = ne.querySelector('.done-msg'), txt = ne.querySelector('textarea');
    // Après « Ajouter au Suivi » : refermé si l'ajout est passé (texte vidé), laissé ouvert s'il y a une erreur à lire
    if (NE_ENVOI) { NE_ENVOI = false; if ((!txt || !txt.value.trim()) && !(ok && !/^\s*✓/.test(ok.textContent))) NE_OUVERT = false }
    if (ok && /^\s*✓/.test(ok.textContent)) sv.querySelector('.ne-barre').after(ok.cloneNode(true));
    const ouvrir = v => { NE_OUVERT = v; ne.classList.toggle('ouvert', v); document.documentElement.classList.toggle('ne-plein', v); if (v) ne.scrollTop = 0 };
    ouvrir(NE_OUVERT);
    sv.querySelector('.ne-ouvrir').onclick = () => { ouvrir(true); setTimeout(() => ne.querySelector('textarea, input:not([type=date])')?.focus(), 50) };
    h && (h.querySelector('.ne-fermer').onclick = () => ouvrir(false));
    ne.querySelector('#addl')?.addEventListener('click', () => { NE_ENVOI = true });
  }

  function choisir(zone, k) {
    courant = k;
    try { localStorage.setItem('vps-onglet', k) } catch (_) { }
    zone.querySelectorAll('.ong span').forEach(s => { const on = s.querySelector('[data-fo]').dataset.fo === k; s.classList.toggle('on', on); s.querySelector('button').setAttribute('aria-selected', on) });
    zone.querySelectorAll('[data-fp]').forEach(p => p.hidden = p.dataset.fp !== k);
    if (k === 'cr' || k === 'cert') dessinerDoc(zone, k);
  }

  // Pastilles « fait le … / à faire » sur les onglets Compte rendu et Certificat
  function rafraichir(zone) {
    const r = R, T = window.DOCSCLES ? DOCSCLES.trier(F[r.i]) : { cr: [], cert: [] };
    for (const k of ['cr', 'cert']) {
      const i = zone.querySelector('[data-st="' + k + '"]');
      if (!i) continue;
      const d = T[k][0], env = r.j && r.j[k === 'cr' ? 'CREnvoye' : 'AttestationEnvoyee'];
      i.className = 'st ' + (d ? 'ok' : env ? 'env' : F[r.i] ? 'af' : '');
      i.textContent = d ? '✓' : env ? 'envoyé' : F[r.i] ? 'à faire' : '';
      i.title = d ? 'Déjà dans le dossier : ' + d.n : env ? 'Envoi noté dans la fiche, fichier non retrouvé dans le dossier' : F[r.i] ? 'Pas encore dans le dossier' : '';
    }
  }

  function dessinerDoc(zone, k) {
    const p = zone.querySelector('[data-fp="' + k + '"]');
    if (!p || !window.PROPOSITIONS) return;
    const T = window.DOCSCLES ? DOCSCLES.trier(F[R.i]) : { cr: [], cert: [] };
    PROPOSITIONS.panneau(p, R, k, CTX.suivi || [], { existants: T[k], charge: !!F[R.i], dossier: R.dos });
  }

  // Appelé quand la liste des fichiers du dossier arrive (chargement asynchrone)
  function fichiers(r, liste) {
    F[r.i] = liste || [];
    if (!R || R.i !== r.i) return;
    const zone = document.querySelector('#fiche .fong');
    if (!zone) return;
    rafraichir(zone);
    if (courant === 'cr' || courant === 'cert') dessinerDoc(zone, courant);
  }

  window.FONGLETS = { monter, fichiers, get courant() { return courant } };
})();
