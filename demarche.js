/* Démarche de financement VPS : document de présentation (2 pages, modèle PDF rangé dans SharePoint, jamais dans le dépôt)
   joint aux envois du compte rendu et du certificat.
   window.DEMARCHE = {
     encartHTML() → HTML compatible Outlook (tableaux, styles en ligne) des 6 étapes, à coller dans le corps d'un mail,
     copierEncart() → Promise : met l'encart dans le presse-papiers (HTML + texte brut),
     fichier() → Promise<Blob> : le PDF modèle lu dans SharePoint (LECTURE SEULE)
   } */
(function () {
  const A = '#2F3B4C', G = '#F4F6F9', L = '#D9DFE8', T = '#3A4654', M = '#6B7785';
  const ETAPES = [
    ['Présentation', 'Structure · FEMAS', ''],
    ['Visite sur site', 'FEMAS', 'Compte rendu de visite, recommandations techniques'],
    ['Prestataire et devis', 'Structure · prestataire informatique', 'Devis du prestataire informatique'],
    ['Validation', 'FEMAS · structure', 'Certificat de conformité, charte d’utilisation signée'],
    ['Financement', 'Structure · ARS', 'Dossier de financement, convention (CPOM)'],
    ['Mise en service', 'Prestataire informatique · FEMAS', 'Accès à la plateforme']
  ];
  const F = "font-family:'Source Sans 3',Calibri,Arial,sans-serif;";

  function encartHTML() {
    const lignes = ETAPES.map((e, i) =>
      '<tr>' +
      '<td width="34" valign="top" style="padding:9px 0 9px 14px;border-top:1px solid ' + L + '">' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="22" height="22" align="center" valign="middle" bgcolor="' + A + '" style="width:22px;height:22px;border-radius:11px;background:' + A + ';color:#ffffff;' + F + 'font-size:12px;font-weight:bold;line-height:22px">' + (i + 1) + '</td></tr></table></td>' +
      '<td valign="top" style="padding:9px 10px;border-top:1px solid ' + L + ';' + F + '">' +
      '<div style="font-size:14px;font-weight:bold;color:#1F2933">' + e[0] + '</div>' +
      '<div style="font-size:12px;color:' + M + '">' + e[1] + '</div></td>' +
      '<td valign="top" style="padding:9px 14px 9px 10px;border-top:1px solid ' + L + ';' + F + 'font-size:12.5px;color:' + T + '">' + (e[2] || '<span style="color:' + M + '">—</span>') + '</td>' +
      '</tr>').join('');
    return '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;border-collapse:separate;background:#ffffff;border:1px solid ' + L + ';border-radius:12px">' +
      '<tr><td colspan="3" bgcolor="' + A + '" style="background:' + A + ';padding:10px 14px;border-radius:11px 11px 0 0;' + F + '">' +
      '<span style="font-size:11px;letter-spacing:2px;color:#D6DCE4;font-weight:bold">PROJET AFFICHAGE DYNAMIQUE · VIDÉOPREV SANTÉ</span><br>' +
      '<span style="font-size:16px;color:#ffffff;font-weight:bold">Démarche de financement des écrans</span></td></tr>' +
      '<tr><td colspan="3" bgcolor="' + G + '" style="background:' + G + ';padding:10px 14px;' + F + 'font-size:12.5px;line-height:1.5;color:' + T + '">L’ARS Hauts-de-France finance l’équipement des structures d’exercice coordonné en écrans de prévention. La FEMAS Hauts-de-France accompagne la structure à chaque étape, sans coût pour elle.</td></tr>' +
      '<tr><td colspan="2" style="padding:7px 14px;' + F + 'font-size:10px;letter-spacing:1px;color:' + M + ';font-weight:bold">ÉTAPE</td><td style="padding:7px 14px 7px 10px;' + F + 'font-size:10px;letter-spacing:1px;color:' + M + ';font-weight:bold">DOCUMENTS</td></tr>' +
      lignes + '</table>';
  }
  const encartTexte = () => 'Démarche de financement des écrans (VidéoPrev Santé)\n' + ETAPES.map((e, i) => (i + 1) + '. ' + e[0] + ' (' + e[1] + ')' + (e[2] ? ' : ' + e[2] : '')).join('\n');

  async function copierEncart() {
    const h = encartHTML(), t = encartTexte();
    if (navigator.clipboard && window.ClipboardItem) {
      try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([t], { type: 'text/plain' }) })]); return } catch (_) { }
    }
    // repli : sélection d'un bloc caché puis copie
    const d = Object.assign(document.createElement('div'), { innerHTML: h });
    d.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(d);
    const s = getSelection(), r = document.createRange(); r.selectNodeContents(d); s.removeAllRanges(); s.addRange(r);
    const ok = document.execCommand('copy'); s.removeAllRanges(); d.remove();
    if (!ok) throw new Error('copie refusée par le navigateur');
  }

  async function fichier() {
    const chemin = (window.VPSCONFIG || {}).demarchePath;
    return new Blob([await VPSDATA.modele(chemin)], { type: 'application/pdf' });
  }

  window.DEMARCHE = { encartHTML, copierEncart, fichier, NOM: 'VPS - Démarche de financement.pdf' };
})();
