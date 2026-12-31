/* Documents clés d'une fiche : compte rendu de visite et certificat (attestation) de conformité.
   Repérés par leur nom dans le dossier SharePoint de la structure, affichés en tête des pièces jointes.
   window.DOCSCLES = { trier(fichiers) → {cr:[], cert:[]}, bloc(r, fichiers) → HTML } */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fr = d => d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) + '/' + String(d).slice(2, 4) : '';
  const sans = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const GENRES = [
    { k: 'cr', titre: 'Compte rendu de visite', jalon: 'CREnvoye', verbe: 'envoyé le', re: n => /compte.?rendu|(^|[^a-z])cr([^a-z]|$)/.test(n) && !/vierge/.test(n) },
    { k: 'cert', titre: 'Certificat de conformité', jalon: 'AttestationEnvoyee', verbe: 'envoyé le', re: n => /(attestation|certificat)/.test(n) && /conformit/.test(n) }
  ];
  const base = n => n.replace(/\.[^.]+$/, '');
  const ext = n => (n.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase().slice(0, 4);

  const trier = F => {
    const o = { cr: [], cert: [] };
    for (const f of F || []) {
      if (f.dossier) continue;
      const g = GENRES.find(g => g.re(sans(f.n)));
      if (g) o[g.k].push(f);
    }
    // même nom en Word et en PDF → une seule ligne, le plus récent d'abord
    for (const k in o) {
      const m = new Map();
      for (const f of o[k]) { const b = sans(base(f.n)); (m.get(b) || m.set(b, { n: base(f.n), d: f.d, v: [] }).get(b)).v.push(f); m.get(b).d = [m.get(b).d, f.d].sort().pop(); }
      o[k] = [...m.values()].sort((a, b) => String(b.d).localeCompare(String(a.d)));
    }
    return o;
  };

  const bloc = (r, F) => {
    if (r.p === 'Inscription') return '';
    const T = trier(F), j = r.j || {};
    return '<div class="dcl">' + GENRES.map(g => {
      const L = T[g.k], d = L[0], env = j[g.jalon];
      return '<div class="dc' + (d ? '' : ' vide') + '"><div class="dt"><span>' + g.titre + '</span>' +
        '<button type="button" class="dp" data-prop="' + g.k + '" title="Préparer un ' + (g.k === 'cr' ? 'compte rendu' : 'certificat') + ' à partir de la fiche, à relire avant de créer le Word">Proposer</button>' +
        '</div>' + (env ? '<div class="de">' + g.verbe + ' ' + fr(env) + '</div>' : '') +
        (d ? '<div class="dn" title="' + esc(d.n) + '">' + esc(d.n) + '</div><div class="dv">' +
             d.v.sort((a, b) => ext(b.n) === 'pdf' ? 1 : -1).map(f => '<a class="x ' + esc(ext(f.n)) + '" href="' + esc(f.url || '#') + '" target="_blank" rel="noopener" title="Ouvrir ' + esc(f.n) + '">' + esc(ext(f.n).toUpperCase()) + '</a>').join('') +
             '<span class="dd">' + fr(d.d) + '</span>' + (L.length > 1 ? '<span class="dm">+' + (L.length - 1) + ' autre' + (L.length > 2 ? 's' : '') + '</span>' : '') + '</div>'
           : '<div class="dn mute">Pas encore dans le dossier</div>') +
        '</div>';
    }).join('') + '</div>';
  };

  window.DOCSCLES = { trier, bloc, GENRES };
})();
