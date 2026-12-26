// Outils communs aux deux pages de l'atelier : maillage pour three.js, écriture des STL et du zip.
const Coques = (() => {
  const T = window.THREE;
  function geo({ v, f }) {                              // aretes vives nettes, courbes lissees
    const n = f.length / 3, fn = new Float32Array(n * 3), deb = new Uint32Array(v.length / 3 + 1), pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), L = new Float32Array(n);
    for (const i of f) deb[i + 1]++; for (let i = 1; i < deb.length; i++) deb[i] += deb[i - 1]; const pris = deb.slice(), qui = new Uint32Array(f.length);
    for (let t = 0; t < n; t++) { const [a, b, c] = [f[t * 3] * 3, f[t * 3 + 1] * 3, f[t * 3 + 2] * 3], ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; fn[t * 3] = uy * wz - uz * wy; fn[t * 3 + 1] = uz * wx - ux * wz; fn[t * 3 + 2] = ux * wy - uy * wx; L[t] = Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1; for (let k = 0; k < 3; k++) qui[pris[f[t * 3 + k]]++] = t; }
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
      const i = f[t * 3 + k], q = t * 9 + k * 3; let x = 0, y = 0, z = 0;
      for (let j = deb[i]; j < deb[i + 1]; j++) { const o = qui[j]; if ((fn[t * 3] * fn[o * 3] + fn[t * 3 + 1] * fn[o * 3 + 1] + fn[t * 3 + 2] * fn[o * 3 + 2]) / (L[t] * L[o]) > .88) { x += fn[o * 3]; y += fn[o * 3 + 1]; z += fn[o * 3 + 2]; } }
      const m = Math.hypot(x, y, z) || 1; pos[q] = v[i * 3]; pos[q + 1] = v[i * 3 + 1]; pos[q + 2] = v[i * 3 + 2]; nor[q] = x / m; nor[q + 1] = y / m; nor[q + 2] = z / m;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); return g;
  }
  function stl({ v, f }) { const n = f.length / 3, b = new ArrayBuffer(84 + n * 50), d = new DataView(b); d.setUint32(80, n, true); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) d.setFloat32(96 + t * 50 + k * 12 + a * 4, v[f[t * 3 + k] * 3 + a], true); return b; }
  function zip(l) {                                     // archive sans compression
    const tab = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; }), crc = b => { let c = ~0; for (const x of b) c = tab[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
    const out = [], rep = []; let pos = 0; const D = new Date(), jour = (D.getFullYear() - 1980) << 9 | (D.getMonth() + 1) << 5 | D.getDate();
    for (const [n, buf] of l) { const b = new Uint8Array(buf), e = new TextEncoder().encode(n), t = (sig, plus) => { const h = new DataView(new ArrayBuffer(plus ? 46 : 30)); let o = 0; const s = x => { h.setUint16(o, x, true); o += 2; }, i = x => { h.setUint32(o, x, true); o += 4; }; i(sig); if (plus) s(20); s(20); s(2048); s(0); s(0); s(jour); i(crc(b)); i(b.length); i(b.length); s(e.length); s(0); if (plus) { s(0); s(0); s(0); i(0); i(pos); } return h; }; rep.push(t(0x02014b50, 1), e); out.push(t(0x04034b50), e, b); pos += 30 + e.length + b.length; }
    const T2 = rep.reduce((a, x) => a + x.byteLength, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, l.length, true); f.setUint16(10, l.length, true); f.setUint32(12, T2, true); f.setUint32(16, pos, true); return new Blob([...out, ...rep, f], { type: 'application/zip' });
  }
  function donner(b, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  return { geo, stl, zip, donner };
})();
