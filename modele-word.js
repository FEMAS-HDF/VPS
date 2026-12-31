/* Remplissage d'un modèle Word de Seb (ex. « 00- CR VIERGE 2027.docx ») dans la page, sans bibliothèque.
   Le modèle garde toute sa charte (bandeau FEMAS, cadres, illustrations) ; il porte des repères «CLE» aux endroits à remplir :
   - «CLE» dans un paragraphe : remplacé par la valeur ; une valeur sur plusieurs lignes répète le paragraphe (même mise en forme).
   - Bloc répété : le tableau qui contient «SALLE_NOM» est répété pour chaque salle (repères «SALLE_NOM», «SALLE_PHOTOS», «SALLE_TEXTE»).
   - «SALLE_PHOTOS» : remplacé par les photos de la salle (JPEG), ajoutées au fichier.
   Lecture du .docx : DecompressionStream('deflate-raw') ; écriture : CompressionStream('deflate-raw') (navigateurs récents).
   window.MODELEWORD = { remplir(octets, valeurs, salles, photos) → Blob } */
(() => {
  const TE = new TextEncoder(), TD = new TextDecoder();
  const CRC = [...Array(256)].map((_, n) => { let c = n; for (let k = 8; k--;) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 });
  const crc32 = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0 };
  const flux = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());

  // Lecture : répertoire central → { nom: octets décompressés }
  async function lireZip(u8) {
    const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = u8.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('modèle Word illisible');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
    const out = new Map();
    for (let k = 0; k < n; k++) {
      const meth = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const nom = TD.decode(u8.subarray(p + 46, p + 46 + nl));
      const lnl = v.getUint16(off + 26, true), lxl = v.getUint16(off + 28, true), d = u8.subarray(off + 30 + lnl + lxl, off + 30 + lnl + lxl + csize);
      out.set(nom, meth === 0 ? d.slice() : await flux(d, new DecompressionStream('deflate-raw')));
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  // Écriture : XML compressés, images stockées telles quelles
  async function ecrireZip(map) {
    const P = [], C = []; let o = 0, cl = 0;
    const n = (x, l) => Array.from({ length: l }, (_, i) => (x >>> (8 * i)) & 255);
    for (const [nom, data] of map) {
      const N = TE.encode(nom), comp = /\.(xml|rels)$/i.test(nom), D = comp ? await flux(data, new CompressionStream('deflate-raw')) : data;
      const h = [...n(20, 2), ...n(2048, 2), ...n(comp ? 8 : 0, 2), ...n(0, 2), ...n(33, 2), ...n(crc32(data), 4), ...n(D.length, 4), ...n(data.length, 4), ...n(N.length, 2), ...n(0, 2)];
      const L = new Uint8Array([80, 75, 3, 4, ...h, ...N]), Ce = new Uint8Array([80, 75, 1, 2, ...n(20, 2), ...h, ...n(0, 2), ...n(0, 2), ...n(0, 2), ...n(0, 4), ...n(o, 4), ...N]);
      P.push(L, D); C.push(Ce); o += L.length + D.length; cl += Ce.length;
    }
    return new Blob([...P, ...C, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...n(map.size, 2), ...n(map.size, 2), ...n(cl, 4), ...n(o, 4), 0, 0])],
      { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  const X = t => String(t ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Bornes du paragraphe (ou tableau) qui contient la position i
  const debut = (x, i, tag) => { let j = i; for (;;) { j = x.lastIndexOf('<' + tag, j - 1); if (j < 0) return -1; const c = x[j + tag.length + 1]; if (c === ' ' || c === '>') return j } };
  const fin = (x, i, tag) => x.indexOf('</' + tag + '>', i) + tag.length + 3;

  // Remplace un repère : une ligne → dans le texte ; plusieurs lignes → le paragraphe est répété
  function poser(x, cle, valeur) {
    const m = '«' + cle + '»';
    for (let i = x.indexOf(m); i >= 0; i = x.indexOf(m)) {
      const L = String(valeur ?? '').split(/\r?\n/).map(s => s.trimEnd());
      while (L.length > 1 && !L[L.length - 1]) L.pop();
      if (L.length <= 1) { x = x.slice(0, i) + X(L[0] || '') + x.slice(i + m.length); continue }
      const a = debut(x, i, 'w:p'), b = fin(x, i, 'w:p'), par = x.slice(a, b);
      const sansId = q => q.replace(/ w14:(paraId|textId)="[^"]*"/g, '');
      x = x.slice(0, a) + L.map((l, k) => (k ? sansId(par) : par).replace(m, X(l))).join('') + x.slice(b);
    }
    return x;
  }

  const dessin = (rid, id, w, h, largCm) => {
    const cx = Math.round(largCm * 360000), cy = Math.round(cx * h / w);
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + (9000 + id) + '" name="Photo ' + id + '"/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="' + (9000 + id) + '" name="photo' + id + '.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };

  // valeurs : { CLE: texte } ; salles : [{ nom, texte, photos: [noms] }] ; photos : { nom: { data: Uint8Array, w, h } }
  async function remplir(octets, valeurs, salles, photos) {
    const z = await lireZip(octets instanceof Uint8Array ? octets : new Uint8Array(octets));
    let x = TD.decode(z.get('word/document.xml'));
    let rels = TD.decode(z.get('word/_rels/document.xml.rels')), types = TD.decode(z.get('[Content_Types].xml'));
    let id = 0;
    // Salles : répétition du tableau gabarit
    const iS = x.indexOf('«SALLE_NOM»');
    if (iS >= 0) {
      const a = debut(x, iS, 'w:tbl'), b = fin(x, iS, 'w:tbl'), gab = x.slice(a, b);
      const bloc = (salles && salles.length ? salles : [{ nom: '', texte: '', photos: [] }]).map(s => {
        let t = poser(poser(gab, 'SALLE_NOM', s.nom), 'SALLE_TEXTE', s.texte);
        const k = t.indexOf('«SALLE_PHOTOS»');
        if (k >= 0) {
          const pa = debut(t, k, 'w:p'), pb = fin(t, k, 'w:p'), par = t.slice(pa, pb);
          const L = (s.photos || []).filter(n => photos[n]);
          const imgs = L.map(n => {
            id++; const rid = 'rIdApp' + id, f = 'media/appli_photo' + id + '.jpg', ph = photos[n];
            z.set('word/' + f, ph.data);
            rels = rels.replace('</Relationships>', '<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + f + '"/></Relationships>');
            return par.replace(/<w:r>.*?«SALLE_PHOTOS».*?<\/w:r>|<w:r [^>]*>.*?«SALLE_PHOTOS».*?<\/w:r>/s, dessin(rid, id, ph.w, ph.h, 5.2));
          });
          t = t.slice(0, pa) + (imgs.join('') || par.replace('«SALLE_PHOTOS»', '')) + t.slice(pb);
        }
        return t;
      }).map((t, k) => k ? t.replace(/ w14:(paraId|textId)="[^"]*"/g, '') : t).join('<w:p><w:pPr><w:spacing w:before="0" w:after="200"/></w:pPr></w:p>');
      x = x.slice(0, a) + bloc + x.slice(b);
    }
    for (const [k, v] of Object.entries(valeurs)) x = poser(x, k, v);
    x = x.replace(/«[A-Z_0-9]+»/g, ''); // repère sans valeur : vide
    if (id && !/Extension="jpe?g"/i.test(types)) types = types.replace('</Types>', '<Default Extension="jpg" ContentType="image/jpeg"/></Types>');
    if (id && !/Extension="jpg"/i.test(types)) types = types.replace('</Types>', '<Default Extension="jpg" ContentType="image/jpeg"/></Types>');
    z.set('word/document.xml', TE.encode(x));
    z.set('word/_rels/document.xml.rels', TE.encode(rels));
    z.set('[Content_Types].xml', TE.encode(types));
    return ecrireZip(z);
  }

  window.MODELEWORD = { remplir };
})();
