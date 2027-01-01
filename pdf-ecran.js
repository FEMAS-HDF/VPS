/* PDF tiré de l'écran (31/12/26, choix de Seb : « un rendu proche de ce que j'ai à l'écran »).
   La feuille affichée dans l'onglet (compte rendu ou certificat) est copiée hors écran en mode impression
   (sans boutons, pastilles de réglage ni champs vides), photographiée par html2canvas, puis découpée en pages A4
   par jsPDF, sans couper un bloc quand c'est possible. Le texte du PDF est une image (lisible et imprimable).
   Bibliothèques chargées à la demande : lib/html2canvas.min.js, lib/jspdf.umd.min.js (licences MIT dans lib/).
   window.PDFECRAN = { fabriquer(feuille, { ajout }) → Promise<Blob> }   ajout : HTML ajouté en fin (ex. charte) */
(() => {
  const charge = {};
  const script = src => charge[src] || (charge[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('bibliothèque introuvable : ' + src)); document.head.appendChild(s) }));
  const LARG = 820; // largeur de rendu (px) : proche de la feuille à l'écran

  // Copie « impression » : les réglages disparaissent, les champs deviennent du texte
  function preparer(feuille, ajout, signature) {
    const boite = document.createElement('div');
    boite.className = 'pdf-boite';
    boite.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + LARG + 'px;background:#fff;z-index:-1';
    const c = feuille.cloneNode(true);
    c.classList.add('impr');
    c.querySelectorAll('.reg, .pr-plus, .pr-x, .ph-aj, .vg-x, .nb, .dmenu, button, input[type=file]').forEach(x => x.remove());
    // listes déroulantes → texte
    c.querySelectorAll('select').forEach(sel => { const o = feuille.querySelector('[data-pdfid="' + sel.dataset.pdfid + '"]'); const v = o ? o.options[o.selectedIndex]?.text : sel.value; const sp = document.createElement('span'); sp.className = sel.className + ' sel-txt'; sp.textContent = v || ''; sel.replaceWith(sp) });
    // zones de texte → texte
    c.querySelectorAll('textarea').forEach(t => { const d = document.createElement('div'); d.className = t.className + ' ta-txt'; d.textContent = t.value || ''; if (!t.value) d.classList.add('vide'); t.replaceWith(d) });
    // équipement des salles (cases à cocher) → phrase
    c.querySelectorAll('.s-eq').forEach(e => { const t = e.dataset.txt || ''; e.innerHTML = '<span class="mi">Installation prévue</span> ' + t; });
    c.querySelectorAll('input[type=checkbox], input[type=number]').forEach(x => x.remove());
    c.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
    // rubriques vides : ni valeur ni libellé orphelin (un bloc sans autre texte que ses libellés disparaît)
    c.querySelectorAll('.ed').forEach(x => { if (!x.textContent.trim()) x.remove() });
    c.querySelectorAll('.no-impr').forEach(x => x.remove());
    const lib = n => n.classList.contains('mi') || n.classList.contains('lbl') || n.classList.contains('bl') || (n.tagName === 'SPAN' && !n.className && n.parentElement && n.parentElement.classList.contains('tl'));
    const vide = x => !x.querySelector('img, canvas, svg, .vg') && ![...x.childNodes].some(n => n.nodeType === 3 ? n.textContent.trim() : n.nodeType === 1 && !lib(n) && n.textContent.trim());
    [...c.querySelectorAll('div, p')].reverse().forEach(x => { if (x.parentNode && [...x.children].some(lib) && vide(x)) x.remove() });
    // signature du référent (certificat) à la place de la mention « Signature »
    if (signature) { const l = c.querySelector('.sg .sgl'); if (l) { const i = document.createElement('img'); i.src = signature; i.className = 'sig-img'; l.replaceWith(i) } }
    if (ajout) c.insertAdjacentHTML('beforeend', ajout);
    boite.appendChild(c);
    document.body.appendChild(boite);
    return { boite, c };
  }

  // Coupures possibles : avant chaque bloc de premier niveau, chaque salle, chaque rangée de photos
  function coupures(c) {
    const haut = c.getBoundingClientRect().top, L = new Set([0]);
    c.querySelectorAll(':scope > *, .salles > .salle, .salle .ph, .page2, .page2 > *').forEach(x => L.add(Math.round(x.getBoundingClientRect().top - haut)));
    c.querySelectorAll('.page2').forEach(x => L.add('!' + Math.round(x.getBoundingClientRect().top - haut)));
    return [...L];
  }

  async function fabriquer(feuille, opt = {}) {
    await script('lib/html2canvas.min.js'); await script('lib/jspdf.umd.min.js');
    // repère les listes déroulantes pour retrouver leur valeur affichée
    feuille.querySelectorAll('select').forEach((s, i) => s.dataset.pdfid = i);
    const { boite, c } = preparer(feuille, opt.ajout, opt.signature);
    try {
      await new Promise(r => setTimeout(r, 120));
      await Promise.all([...c.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r })));
      const K = coupures(c), forcees = K.filter(x => typeof x === 'string').map(x => +x.slice(1)), libres = K.filter(x => typeof x === 'number').sort((a, b) => a - b);
      const echelle = 2, toile = await window.html2canvas(c, { scale: echelle, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: LARG });
      const { jsPDF } = window.jspdf, pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
      const mG = 10, mH = 10, mB = 14, mB1 = opt.note ? 26 : mB, largMm = 210 - 2 * mG, pxParMm = c.offsetWidth / largMm, total = c.offsetHeight;
      let debut = 0, n = 0;
      while (debut < total - 4) {
        const hautPage = (297 - mH - (n ? mB : mB1)) * pxParMm;
        let fin = Math.min(total, debut + hautPage);
        const force = forcees.find(f => f > debut + 20 && f < fin);
        if (force) fin = force;
        else if (fin < total) { const cand = libres.filter(x => x > debut + hautPage * 0.35 && x <= fin); if (cand.length) fin = cand[cand.length - 1] }
        const h = fin - debut, tranche = document.createElement('canvas');
        tranche.width = toile.width; tranche.height = Math.ceil(h * echelle);
        const g = tranche.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, tranche.width, tranche.height);
        g.drawImage(toile, 0, Math.floor(debut * echelle), toile.width, tranche.height, 0, 0, tranche.width, tranche.height);
        if (n) pdf.addPage();
        pdf.addImage(tranche.toDataURL('image/jpeg', 0.92), 'JPEG', mG, mH, largMm, h / pxParMm, undefined, 'FAST');
        n++; debut = fin;
      }
      const pages = pdf.getNumberOfPages();
      for (let i = 1; i <= pages; i++) {
        pdf.setPage(i); pdf.setFontSize(7.5); pdf.setTextColor(154, 165, 177);
        pdf.text('VidéoPrev Santé · FEMAS Hauts-de-France', mG, 297 - 7);
        pdf.text('page ' + i + ' / ' + pages, 210 - mG, 297 - 7, { align: 'right' });
        if (opt.note && i === 1) { pdf.setFontSize(6.5); pdf.setDrawColor(227, 232, 239); pdf.line(mG, 297 - 24, 210 - mG, 297 - 24); pdf.text(pdf.splitTextToSize(opt.note, largMm), mG, 297 - 21) }
      }
      return pdf.output('blob');
    } finally { boite.remove() }
  }
  window.PDFECRAN = { fabriquer };
})();
