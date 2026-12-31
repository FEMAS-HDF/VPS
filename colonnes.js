/* Trois blocs réglables (module commun aux applis FEMAS : même fichier dans VPS et Facilitation).
   - Par défaut, les trois blocs de l'écran Carte (gauche, carte, droite) se partagent la largeur en tiers.
   - Deux poignées verticales, dans les espaces entre les blocs, permettent d'ajuster la largeur du bloc de gauche
     et de celui de droite ; la carte prend le reste. Les largeurs sont gardées dans le navigateur.
   - Double-clic sur une poignée : retour aux tiers.
   - Sur tablette et téléphone (écran étroit), les poignées disparaissent et la mise en page de l'appli s'applique.
   Usage : BLOCS.surveiller('.mapgrid', 'vps-colonnes', 1101)   (sélecteur de la grille, clé, largeur mini). */
(function () {
  'use strict';
  const MIN_COTE = 240, MIN_CENTRE = 360;

  function lire(cle) { try { return JSON.parse(localStorage.getItem(cle) || 'null') } catch (e) { return null } }
  function garder(cle, v) { try { v ? localStorage.setItem(cle, JSON.stringify(v)) : localStorage.removeItem(cle) } catch (e) {} }

  function appliquer(g, cle) {
    const v = lire(cle);
    g.style.gridTemplateColumns = v ? v.g + 'px minmax(' + MIN_CENTRE + 'px,1fr) ' + v.d + 'px' : 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)';
  }

  // les trois blocs visibles de la grille (un bloc masqué, comme une fiche fermée, ne compte pas)
  const blocs = g => [...g.children].filter(e => !e.classList.contains('col-poignee') && getComputedStyle(e).display !== 'none' && e.offsetWidth > 0);

  function placer(g) {
    const b = blocs(g), p = g.querySelectorAll(':scope > .col-poignee');
    if (b.length !== 3 || p.length !== 2) return;
    const R = g.getBoundingClientRect();
    const x1 = (b[0].getBoundingClientRect().right + b[1].getBoundingClientRect().left) / 2 - R.left;
    const x2 = (b[1].getBoundingClientRect().right + b[2].getBoundingClientRect().left) / 2 - R.left;
    p[0].style.left = (x1 - 6) + 'px'; p[1].style.left = (x2 - 6) + 'px';
  }

  function attacher(g, cle, minLargeur) {
    if (g._colonnes) return;
    g._colonnes = true;
    if (getComputedStyle(g).position === 'static') g.style.position = 'relative';
    const actif = () => innerWidth >= minLargeur;
    const p = [0, 1].map(k => {
      const h = document.createElement('div');
      h.className = 'col-poignee'; h.dataset.k = k;
      h.title = 'Glisser pour ajuster la largeur · double-clic : trois tiers';
      h.setAttribute('role', 'separator'); h.setAttribute('aria-orientation', 'vertical');
      g.appendChild(h);
      return h;
    });
    const maj = () => {
      const on = actif();
      p.forEach(h => h.hidden = !on);
      if (on) { appliquer(g, cle); requestAnimationFrame(() => placer(g)) } else g.style.gridTemplateColumns = '';
    };
    p.forEach(h => {
      h.addEventListener('pointerdown', e => {
        e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('glisse'); document.body.classList.add('col-glisse');
        const b = blocs(g), R = g.getBoundingClientRect();
        let gl = b[0].getBoundingClientRect().width, dr = b[2].getBoundingClientRect().width;
        const gap = b[1].getBoundingClientRect().left - b[0].getBoundingClientRect().right;
        const bouge = ev => {
          if (h.dataset.k === '0') gl = Math.max(MIN_COTE, Math.min(ev.clientX - R.left - gap / 2, R.width - dr - MIN_CENTRE - 2 * gap));
          else dr = Math.max(MIN_COTE, Math.min(R.right - ev.clientX - gap / 2, R.width - gl - MIN_CENTRE - 2 * gap));
          g.style.gridTemplateColumns = Math.round(gl) + 'px minmax(' + MIN_CENTRE + 'px,1fr) ' + Math.round(dr) + 'px';
          placer(g);
        };
        const fin = () => {
          h.removeEventListener('pointermove', bouge); h.removeEventListener('pointerup', fin); h.removeEventListener('pointercancel', fin);
          h.classList.remove('glisse'); document.body.classList.remove('col-glisse');
          garder(cle, { g: Math.round(gl), d: Math.round(dr) });
          dispatchEvent(new Event('resize')); // la carte se recadre
        };
        h.addEventListener('pointermove', bouge); h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
      });
      h.addEventListener('dblclick', () => { garder(cle, null); maj(); dispatchEvent(new Event('resize')) });
    });
    new ResizeObserver(() => { if (actif()) placer(g) }).observe(g);
    new MutationObserver(() => { if (actif()) requestAnimationFrame(() => placer(g)) }).observe(g, { childList: true, attributes: true, subtree: false, attributeFilter: ['class', 'hidden'] });
    addEventListener('resize', maj);
    maj();
  }

  window.BLOCS = {
    // attache les poignées à la grille dès qu'elle apparaît (y compris si l'écran est redessiné)
    surveiller(selecteur, cle, minLargeur) {
      const scan = () => document.querySelectorAll(selecteur).forEach(g => attacher(g, cle, minLargeur || 1101));
      scan();
      new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
    }
  };
})();
