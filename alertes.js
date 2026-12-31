/* Alertes calculées sur les fiches — aucune saisie, uniquement des règles écrites sur les jalons datés et les champs.
   Utilisé par la carte (pastille rouge), la liste de droite, le compteur territorial et la fiche.
   Chaque règle a un libellé court (l), une définition (d) et une fonction (t) qui renvoie le texte de l'alerte ou ''.
   Pour ajouter une règle : l'écrire ici, puis la décrire dans docs/donnees.md (section Alertes). */
(function () {
  'use strict';
  const ACTIVES = ['1- Projet', '2- Accompagnement', '3- Avis technique / Prestataires', '4- Financement', '5- Mise en œuvre'];
  const date = (r, k) => (r.j && r.j[k]) ? new Date(r.j[k] + 'T12:00:00') : null;
  const jours = d => Math.floor((Date.now() - d) / 864e5);
  let O = { usage: r => r.un || '' };

  const REGLES = [
    { k: 'relance', l: 'À relancer',
      d: 'Quelqu\'un d\'autre que moi a la main et aucun échange depuis plus de 6 semaines, ou la date de relance est dépassée.',
      t: r => r.rs === 'late' ? 'À relancer' : '' },
    { k: 'devis', l: 'Devis sans attestation',
      d: 'Devis reçu depuis plus de 30 jours et attestation pas encore envoyée (étapes en cours seulement).',
      t: r => { const d = date(r, 'DevisRecu'); return ACTIVES.includes(r.s) && d && !date(r, 'AttestationEnvoyee') && jours(d) > 30 ? 'Devis reçu il y a ' + jours(d) + ' jours, attestation non envoyée' : '' } },
    { k: 'install', l: 'Installation sans prise en main',
      d: 'Écrans installés depuis plus de 21 jours et prise en main pas encore faite.',
      t: r => { const d = date(r, 'Installation'); return (ACTIVES.includes(r.s) || r.s === '6- Terminé') && d && !date(r, 'PriseEnMain') && jours(d) > 21 ? 'Installé il y a ' + jours(d) + ' jours, sans prise en main' : '' } },
    { k: 'usage', l: 'Terminé sans activité',
      d: 'Équipe au statut Terminé dont l\'usage VidéoPrev est Inactif, Jamais utilisé ou Sans compte.',
      t: r => { const u = O.usage(r); return r.s === '6- Terminé' && ['Inactif', 'Jamais utilisé', 'Sans compte'].includes(u) ? 'Terminé sans activité VidéoPrev (' + u.toLowerCase() + ')' : '' } },
    { k: 'vigilance', l: 'Point de vigilance',
      d: 'Ligne des Actions ouvertes qui commence par ⚠.',
      t: r => { const l = String(r.ao || '').split('\n').map(x => x.trim()).find(x => x.startsWith('⚠')); return l ? l.replace(/^⚠\s*/, '') : '' } }
  ];

  window.ALERTES = {
    regles: REGLES,
    init(o) { O = Object.assign(O, o || {}) },
    // toutes les alertes d'une fiche : [{k, l, t}]
    de(r) { return REGLES.map(g => ({ k: g.k, l: g.l, t: g.t(r) })).filter(a => a.t) },
    // alertes autres que la relance (la relance a déjà son propre affichage et son filtre)
    autres(r) { return this.de(r).filter(a => a.k !== 'relance') }
  };
})();
