/* Carte : structures éligibles en fond, marqueurs ronds et légende.
   - Fond : MSP et centres de santé des Hauts-de-France (structures.json, extrait de FINESS, données publiques).
     Ceux qui ont déjà une fiche VPS (même numéro FINESS) ne sont pas dessinés : leur marqueur suffit.
   - Marqueur : rond de la couleur de l'étape, filet fin de la même couleur assombrie, halo léger ; pastille rouge = alerte.
   - Légende : en bas à gauche de la carte, avec l'interrupteur du fond (choix gardé dans le navigateur). */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let L = [], pret = false, visible = true;
  try { visible = localStorage.getItem('vps-fond') !== '0' } catch (e) {}

  window.CARTE = {
    // charge structures.json et projette chaque structure sur les deux fonds de carte (région, France)
    async charger(projeter) {
      const j = await (await fetch('structures.json?v=1')).json();
      L = j.structures.map(o => {
        const h = projeter('hdf', o.la, o.lo), f = projeter('fr', o.la, o.lo);
        return Object.assign(o, { x: h ? h[0] : null, y: h ? h[1] : null, fx: f ? f[0] : null, fy: f ? f[1] : null });
      });
      pret = true;
    },
    pret: () => pret,
    visible: () => visible,
    basculer(v) { visible = !!v; try { localStorage.setItem('vps-fond', visible ? '1' : '0') } catch (e) {} },
    // structures sans fiche VPS (suivies = ensemble des numéros FINESS déjà présents dans les fiches)
    sansFiche(suivies) { return L.filter(o => !suivies.has(o.f)) },

    // points du fond (sous les marqueurs) ; s = unités de carte par pixel
    fond(s, geo, suivies) {
      if (!pret || !visible || geo === 'fr') return '';
      const r = 2.6 * s, c = 2.3 * s;
      return '<g class="eli-g">' + L.map((o, k) => {
        if (o.x == null || suivies.has(o.f)) return '';
        return o.t === 'm'
          ? '<circle class="eli" data-k="' + k + '" cx="' + o.x + '" cy="' + o.y + '" r="' + r.toFixed(2) + '"/>'
          : '<rect class="eli cds" data-k="' + k + '" x="' + (o.x - c).toFixed(1) + '" y="' + (o.y - c).toFixed(1) + '" width="' + (2 * c).toFixed(2) + '" height="' + (2 * c).toFixed(2) + '" transform="rotate(45 ' + o.x + ' ' + o.y + ')"/>';
      }).join('') + '</g>';
    },
    texte(k) { const o = L[k]; return o ? o.n + ' · ' + (o.t === 'm' ? 'MSP' : 'Centre de santé') + ' · ' + o.c + ' · pas encore dans VPS' : '' },

    // marqueur rond d'une fiche (x, y : position ; c : couleur ; hi : survolé ou sélectionné ; al : alerte)
    marqueur(r, x, y, s, c, hi, al, etiquette) {
      const z = hi ? 1.35 : 1;
      return '<g class="pin rond' + (hi ? ' hi' : '') + '" data-i="' + r.i + '" transform="translate(' + x + ' ' + y + ') scale(' + (s * z).toFixed(3) + ')">' +
        '<circle class="halo" r="' + (hi ? 10 : 7.5) + '" fill="' + c + '"/>' +
        '<circle class="pt" r="4.6" fill="' + c + '" stroke="color-mix(in srgb,' + c + ' 55%,#000)"/>' +
        (al ? '<circle class="al" cx="4" cy="-4" r="2.3"/>' : '') +
        (etiquette ? '<text x="8" y="4.5">' + esc(etiquette) + '</text>' : '') + '</g>';
    },

    // légende : étapes (couleurs), éligibles sans fiche (interrupteur), pastille d'alerte
    legende(etapes, nbSansFiche) {
      return '<span class="lg-et">' + etapes.map(e => '<span><i style="background:' + e.c + '"></i>' + esc(e.l) + '</span>').join('') + '</span>' +
        '<span class="lg-sep"></span><span><i class="lg-al"></i>alerte</span>' +
        (pret ? '<span class="lg-sep"></span><label class="lg-fond" title="MSP (rond) et centres de santé (losange) des Hauts-de-France, d\'après FINESS"><input type="checkbox" id="lgfond"' + (visible ? ' checked' : '') + '><i class="lg-eli"></i>' + nbSansFiche + ' éligibles sans fiche</label>' : '');
    }
  };
})();
