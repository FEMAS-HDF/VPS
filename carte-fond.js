/* Carte : structures éligibles en fond, marqueurs ronds et légende.
   - Fond : MSP et centres de santé des Hauts-de-France (structures.json, extrait de FINESS, données publiques).
     Ceux qui ont déjà une fiche VPS (même numéro FINESS) ne sont pas dessinés : leur marqueur suffit.
   - Marqueur : rond de la couleur de l'étape, filet fin de la même couleur assombrie, halo léger ; pastille rouge = alerte.
   - Vue Installations : même marqueur rond, coloré par niveau d'usage ; anneau = installation pas encore au statut Terminé.
   - Option de la carte principale : les installations VPS en carrés, sans distinction d'usage.
   - Légende : en bas à gauche de la carte, avec les interrupteurs (choix gardés dans le navigateur). */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let L = [], pret = false, visible = true, inst = false;
  try { visible = localStorage.getItem('vps-fond') !== '0'; inst = localStorage.getItem('vps-inst') === '1' } catch (e) {}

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
    // option de la carte principale : afficher les installations VPS (carrés), gardée dans le navigateur
    installations: () => inst,
    basculerInstallations(v) { inst = !!v; try { localStorage.setItem('vps-inst', inst ? '1' : '0') } catch (e) {} },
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

    // marqueur rond d'une fiche (x, y : position ; c : couleur ; hi : survolé ou sélectionné ; al : alerte ;
    // creux : anneau au lieu d'un rond plein, pour une installation pas encore au statut Terminé)
    marqueur(r, x, y, s, c, hi, al, etiquette, creux) {
      const z = hi ? 1.35 : 1;
      return '<g class="pin rond' + (hi ? ' hi' : '') + (creux ? ' creux' : '') + '" data-i="' + r.i + '" transform="translate(' + x + ' ' + y + ') scale(' + (s * z).toFixed(3) + ')">' +
        '<circle class="halo" r="' + (hi ? 10 : 7.5) + '" fill="' + c + '"/>' +
        (creux ? '<circle class="pt" r="3.9" fill="var(--pan)" stroke="' + c + '" stroke-width="2.2"/>'
               : '<circle class="pt" r="4.6" fill="' + c + '" stroke="color-mix(in srgb,' + c + ' 55%,#000)"/>') +
        (al ? '<circle class="al" cx="4" cy="-4" r="2.3"/>' : '') +
        (etiquette ? '<text x="8" y="4.5">' + esc(etiquette) + '</text>' : '') + '</g>';
    },

    // marqueur carré d'une installation VPS, sans distinction du niveau d'usage (option de la carte principale)
    // couleur : par défaut vert néon (option de la carte principale) ; vue Installations : couleur d'usage.
    // creux : installation pas encore Terminé (carré vide).
    marqueurInstall(r, x, y, s, hi, etiquette, couleur, creux) {
      const z = hi ? 1.35 : 1;
      return '<g class="pin inst' + (hi ? ' hi' : '') + (creux ? ' creux' : '') + '" data-i="' + r.i + '"' + (couleur ? ' style="--c:' + couleur + '"' : '') + ' transform="translate(' + x + ' ' + y + ') scale(' + (s * z).toFixed(3) + ')">' +
        '<rect class="halo" x="-7.5" y="-7.5" width="15" height="15" rx="4"/><rect class="pt" x="-4.3" y="-4.3" width="8.6" height="8.6" rx="2"/>' +
        (etiquette ? '<text x="8" y="4.5">' + esc(etiquette) + '</text>' : '') + '</g>';
    },

    // légende. o = { pastilles: [{c, l, n?, creux?, carre?}], alerte, nbSansFiche, installations: {n, on} (option de la carte principale) }
    legende(o) {
      const p = x => '<span><i class="' + (x.creux ? 'lg-creux' : '') + (x.carre ? ' lg-carre' : '') + '" style="' + (x.creux ? 'border-color:' : 'background:') + x.c + '"></i>' + esc(x.l) + (x.n != null ? ' <b>' + x.n + '</b>' : '') + '</span>';
      return '<span class="lg-et">' + o.pastilles.map(p).join('') + '</span>' +
        (o.alerte ? '<span class="lg-sep"></span><span><i class="lg-al"></i>alerte</span>' : '') +
        (o.installations ? '<span class="lg-sep"></span><label class="lg-opt" title="Afficher toutes les structures équipées de VPS (Terminé ou installation datée), quel que soit leur usage"><input type="checkbox" id="lginst"' + (o.installations.on ? ' checked' : '') + '><i class="lg-inst"></i>' + o.installations.n + ' installations VPS</label>' : '') +
        (pret ? '<span class="lg-sep"></span><label class="lg-opt" title="MSP (rond) et centres de santé (losange) des Hauts-de-France, d\'après FINESS"><input type="checkbox" id="lgfond"' + (visible ? ' checked' : '') + '><i class="lg-eli"></i>' + o.nbSansFiche + ' éligibles sans fiche</label>' : '');
    },

    /* Écrans tactiles : un doigt fait défiler la page, deux doigts déplacent et zooment la carte.
       o = { lire() → VB, ecrire(VB) (sans redessiner), fin() (redessiner), min, max (largeurs de VB permises, nombre ou fonction),
             debut() (facultatif) }. Un doigt seul qui glisse sur la carte affiche un rappel. */
    tactile(svg, boite, o) {
      if (!svg || svg._tactile) return;
      svg._tactile = true;
      let g = null, fini = 0;
      const mil = t => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
      const ecart = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
      svg.addEventListener('touchstart', e => {
        if (e.touches.length < 2) return;
        e.preventDefault();
        const R = svg.getBoundingClientRect(), v = o.lire(), sc = Math.max(v[2] / R.width, v[3] / R.height), m = mil(e.touches);
        const cx = (R.width * sc - v[2]) / 2, cy = (R.height * sc - v[3]) / 2;
        g = { v, R, sc, cx, cy, d: ecart(e.touches), px: v[0] + (m.x - R.left) * sc - cx, py: v[1] + (m.y - R.top) * sc - cy };
        CARTE._geste = true; o.debut && o.debut();
      }, { passive: false });
      svg.addEventListener('touchmove', e => {
        if (!g || e.touches.length < 2) return;
        e.preventDefault();
        const m = mil(e.touches), v = g.v;
        const lim = k => typeof o[k] === 'function' ? o[k]() : o[k];
        const f = Math.min(lim('max') / v[2], Math.max(lim('min') / v[2], g.d / ecart(e.touches)));
        o.ecrire([g.px - f * ((m.x - g.R.left) * g.sc - g.cx), g.py - f * ((m.y - g.R.top) * g.sc - g.cy), v[2] * f, v[3] * f]);
      }, { passive: false });
      const stop = e => {
        if (!g || e.touches.length >= 2) return;
        g = null; o.fin && o.fin();
        clearTimeout(fini); fini = setTimeout(() => { CARTE._geste = false }, 350);
      };
      svg.addEventListener('touchend', stop); svg.addEventListener('touchcancel', stop);
      boite._indice = boite.querySelector('.carte-indice') || boite.appendChild(Object.assign(document.createElement('div'), { className: 'carte-indice', textContent: 'Utilisez deux doigts pour déplacer la carte' }));
    },
    enGeste() { return !!CARTE._geste; },
    indice(boite) {
      const el = boite && boite._indice;
      if (!el || CARTE._geste) return;
      el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1400);
    },

    /* La légende (.mleg) ne couvre jamais la carte : on mesure sa hauteur et la zone
       dessinée du SVG s'arrête au-dessus (variable CSS --mleg-h, voir carte.css). */
    reserverLegende(boite) {
      const mb = typeof boite === 'string' ? document.querySelector(boite) : boite;
      const lg = mb && mb.querySelector('.mleg');
      if (!lg || mb._reserve) return;
      mb._reserve = true;
      const maj = () => {
        const h = lg.offsetParent && getComputedStyle(lg).display !== 'none' && lg.textContent.trim() ? lg.offsetHeight + 18 : 0;
        if (mb.style.getPropertyValue('--mleg-h') !== h + 'px') { mb.style.setProperty('--mleg-h', h + 'px'); window.dispatchEvent(new Event('resize')); }
      };
      new ResizeObserver(maj).observe(lg);
      new MutationObserver(maj).observe(lg, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      maj();
    }
  };
})();
