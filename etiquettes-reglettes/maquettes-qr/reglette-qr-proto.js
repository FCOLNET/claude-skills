// Prototype réglette avec QR code : variante 1 = QR à la place du code-barres, variante 2 = QR + code-barres resserré.
window.QR_BASE = "HTTPS://ETIQUETTES-NPC.FCOLNET.WORKERS.DEV/P/";
function drawQr(doc, text, x, y, size) {
  const q = qrcode(0, "M"); q.addData(text, "Alphanumeric"); q.make();
  const n = q.getModuleCount(), m = size / n;
  doc.setFillColor(0, 0, 0);
  for (let r = 0; r < n; r++) for (let c = 0; c < n;) {
    if (q.isDark(r, c)) { let w = 1; while (c + w < n && q.isDark(r, c + w)) w++; doc.rect(x + c * m, y + r * m, w * m + 0.01, m + 0.01, "F"); c += w; }
    else c++;
  }
  return { n, m };
}
function drawBars(doc, bits, x, y, mod, h) {
  doc.setFillColor(0, 0, 0);
  for (let i = 0; i < bits.length;) {
    if (bits[i] === "1") { let w = 1; while (bits[i + w] === "1") w++; doc.rect(x + i * mod, y, w * mod, h, "F"); i += w; } else i++;
  }
}
window.QR_INFO = [];
window.buildPdfQr = async function (labels, variant) {
  let src = buildPdf.toString().replace("async function buildPdf(labels)", "async function f(labels)");
  const a = src.indexOf("    // Code-barres ou mention"), b = src.indexOf('doc.text(String(it.code || ""), X + 33.3, Y + 36.65);');
  if (a < 0 || b < 0) throw new Error("repère introuvable");
  const block = variant === 1 ? `
    { const inf = drawQr(doc, QR_BASE + (it.code || it.ean), X + 4.5, Y + 19.6, 14); QR_INFO.push(inf);
      doc.setTextColor(51, 51, 51);
      doc.setFont("helvetica", "bold"); doc.setFontSize(6.5); doc.text("SCANNEZ", X + 20, Y + 23.2);
      doc.setFont("helvetica", "normal"); doc.setFontSize(6); doc.text("pour la fiche", X + 20, Y + 25.7); doc.text("produit", X + 20, Y + 28);
      if (it.ean) { doc.setFont("helvetica", "italic"); doc.setFontSize(6); doc.text(toEan13(it.ean), X + 4.5, Y + 36.3, { charSpace: 0.05 }); }
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.6); doc.setTextColor(51, 51, 51);
      ` : `
    { const bits = it.ean ? barcodeBits(it.ean) : null;
      if (bits) { drawBars(doc, bits, X + 4.8, Y + 20.4, 0.19, 7.6);
        doc.setFont("helvetica", "italic"); doc.setFontSize(6.2); doc.setTextColor(51, 51, 51); doc.text(toEan13(it.ean), X + 4.6, Y + 30.6, { charSpace: 0.05 }); }
      const inf = drawQr(doc, QR_BASE + (it.code || it.ean), X + 24.2, Y + 20.0, 10.6); QR_INFO.push(inf);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.6); doc.setTextColor(51, 51, 51);
      `;
  src = src.slice(0, a) + block + src.slice(b) .replace('doc.text(String(it.code || ""), X + 33.3, Y + 36.65);', 'doc.text(String(it.code || ""), X + 33.3, Y + 36.65); }');
  const f = eval("(" + src + ")");
  return f(labels);
};
