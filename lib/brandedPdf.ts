export interface BrandedDocument {
  academyName: string;
  academyLogo?: string;
  title: string;
  subtitle: string;
  details: [string, string][];
  summary: [string, string][];
  columns: string[];
  rows: { cells: string[]; low?: boolean }[];
  note?: string;
}

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const concatBytes = (...parts: Uint8Array[]) => {
  const output = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  parts.forEach((p) => { output.set(p, at); at += p.length; });
  return output;
};

function svgPage(d: BrandedDocument, rows: BrandedDocument["rows"], page: number, pages: number, first: boolean) {
  const W = 1190, H = 1684, left = 84, right = W - 84;
  const logo = d.academyLogo ? `<image href="${xml(d.academyLogo)}" x="${left}" y="62" width="116" height="116" preserveAspectRatio="xMidYMid meet"/>` : `<circle cx="${left + 58}" cy="120" r="54" fill="#f3ede3"/><text x="${left + 58}" y="133" text-anchor="middle" font-family="Arial" font-size="36" font-weight="700" fill="#5e4c3b">${xml(d.academyName.split(/\s+/).map((x) => x[0]).join("").slice(0, 3).toUpperCase())}</text>`;
  const head = `<rect width="${W}" height="260" fill="#faf7f2"/><rect width="14" height="260" fill="#806448"/>${logo}<text x="${left + 140}" y="105" font-family="Arial" font-size="23" fill="#71665a">OFFICIAL ACADEMY REPORT</text><text x="${left + 140}" y="158" font-family="Arial" font-size="39" font-weight="700" fill="#30271e">${xml(d.academyName)}</text><text x="${left + 140}" y="217" font-family="Arial" font-size="34" font-weight="700" fill="#5e4c3b">${xml(d.title)}</text>`;
  let body = head;
  let y = 310;
  if (first) {
    body += `<text x="${left}" y="${y}" font-family="Arial" font-size="20" fill="#656b7b">${xml(d.subtitle)}</text>`;
    y += 46;
    const detailWidth = (right - left) / Math.max(1, d.details.length);
    d.details.forEach(([k, v], i) => {
      const x = left + i * detailWidth;
      body += `<rect x="${x}" y="${y}" width="${detailWidth - 12}" height="86" rx="13" fill="#f7f7fa" stroke="#e5e6ec"/><text x="${x + 18}" y="${y + 30}" font-family="Arial" font-size="16" fill="#747887">${xml(k)}</text><text x="${x + 18}" y="${y + 61}" font-family="Arial" font-size="20" font-weight="700" fill="#26293b">${xml(v)}</text>`;
    });
    y += 112;
    const summaryWidth = (right - left) / Math.max(1, d.summary.length);
    d.summary.forEach(([k, v], i) => {
      const x = left + i * summaryWidth;
      body += `<rect x="${x}" y="${y}" width="${summaryWidth - 12}" height="104" rx="15" fill="#5e4c3b"/><text x="${x + 20}" y="${y + 37}" font-family="Arial" font-size="17" fill="#f3ede3">${xml(k)}</text><text x="${x + 20}" y="${y + 78}" font-family="Arial" font-size="29" font-weight="700" fill="#ffffff">${xml(v)}</text>`;
    });
    y += 136;
  } else {
    body += `<text x="${left}" y="${y}" font-family="Arial" font-size="20" fill="#656b7b">${xml(d.title)} · ${xml(d.subtitle)}</text>`;
    y += 55;
  }
  const tableTop = y;
  const colW = (right - left) / d.columns.length;
  body += `<rect x="${left}" y="${tableTop}" width="${right - left}" height="54" rx="10" fill="#806448"/>`;
  d.columns.forEach((c, i) => body += `<text x="${left + i * colW + 15}" y="${tableTop + 35}" font-family="Arial" font-size="16" font-weight="700" fill="#ffffff">${xml(c)}</text>`);
  y += 54;
  rows.forEach((r, ri) => {
    const height = 78;
    const fill = r.low ? "#fff0ee" : ri % 2 ? "#ffffff" : "#f7f8fc";
    body += `<rect x="${left}" y="${y}" width="${right - left}" height="${height}" fill="${fill}"/><rect x="${left}" y="${y + height - 1}" width="${right - left}" height="1" fill="#e8e9ef"/>`;
    r.cells.forEach((c, i) => {
      const color = r.low && i > 0 ? "#a63831" : "#303346";
      body += `<text x="${left + i * colW + 15}" y="${y + 32}" font-family="Arial" font-size="16" font-weight="${i === 0 || r.low && i === 2 ? 700 : 400}" fill="${color}">${xml(c.slice(0, 31))}</text>`;
    });
    y += height;
  });
  if (!rows.length) body += `<text x="${left}" y="${y + 35}" font-family="Arial" font-size="18" fill="#656b7b">No records for this period.</text>`;
  if (first && d.note) {
    y += 38;
    body += `<text x="${left}" y="${y}" font-family="Arial" font-size="16" fill="#656b7b">${xml(d.note)}</text>`;
  }
  body += `<line x1="${left}" y1="1600" x2="${right}" y2="1600" stroke="#e5e6ec"/><text x="${left}" y="1635" font-family="Arial" font-size="15" fill="#656b7b">Prepared by ${xml(d.academyName)} · Generated from academy records</text><text x="${right}" y="1635" text-anchor="end" font-family="Arial" font-size="15" fill="#656b7b">Page ${page} of ${pages}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#ffffff"/>${body}</svg>`;
}

async function jpegPage(svg: string): Promise<Uint8Array> {
  const image = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Unable to render PDF page")); image.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = 1190; canvas.height = 1684;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0);
    const data = canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
    const binary = atob(data), bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } finally { URL.revokeObjectURL(url); }
}

export async function makeBrandedPDF(doc: BrandedDocument): Promise<Blob> {
  const pageSize = 11;
  const groups = Array.from({ length: Math.max(1, Math.ceil(doc.rows.length / pageSize)) }, (_, i) => doc.rows.slice(i * pageSize, (i + 1) * pageSize));
  const images = await Promise.all(groups.map((rows, i) => jpegPage(svgPage(doc, rows, i + 1, groups.length, i === 0))));
  const objects: Uint8Array[] = [];
  const enc = (s: string) => new TextEncoder().encode(s);
  const add = (s: string | Uint8Array) => objects.push(typeof s === "string" ? enc(s) : s);
  const kids = images.map((_, i) => `${4 + i * 3} 0 R`).join(" ");
  add(`<< /Type /Catalog /Pages 2 0 R >>`);
  add(`<< /Type /Pages /Kids [${kids}] /Count ${images.length} >>`);
  add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);
  images.forEach((image, i) => {
    const page = 4 + i * 3, content = page + 1, img = page + 2;
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>`);
    const stream = `q 595 0 0 842 0 0 cm /Im0 Do Q`;
    add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    objects.push(concatBytes(enc(`<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`), image, enc("\nendstream")));
  });
  let header = "%PDF-1.4\n";
  const chunks: Uint8Array[] = [enc(header)];
  const offsets: number[] = [0];
  let offset = chunks[0].length;
  objects.forEach((obj, i) => {
    offsets.push(offset);
    const start = enc(`${i + 1} 0 obj\n`), end = enc("\nendobj\n");
    chunks.push(start, obj, end); offset += start.length + obj.length + end.length;
  });
  const xrefOffset = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((x) => xref += `${String(x).padStart(10, "0")} 00000 n \n`);
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(enc(xref));
  const output = concatBytes(...chunks);
  return new Blob([output.buffer as ArrayBuffer], { type: "application/pdf" });
}
