import { isRealPhone, waLink } from "./helpers";

/** Minimal PDF writer (no libraries). Lines starting with "## " become bold headings. */
export function makePDF(lines: string[]): Blob {
  const clean = (s: string) =>
    s.replace(/[^\x20-\x7E]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const wrap = (s: string, n: number) => {
    const o: string[] = [];
    while (s.length > n) {
      let i = s.lastIndexOf(" ", n);
      if (i < 20) i = n;
      o.push(s.slice(0, i));
      s = s.slice(i).trim();
    }
    o.push(s);
    return o;
  };
  const pages: string[][] = [];
  let cur: string[] = [];
  let y = 800;
  for (const raw of lines) {
    const head = raw.startsWith("## ");
    const txt = head ? raw.slice(3) : raw;
    const size = head ? 13 : 10;
    const lh = head ? 22 : 14;
    for (const l of head ? [txt] : wrap(txt, 92)) {
      if (y < 60) {
        pages.push(cur);
        cur = [];
        y = 800;
      }
      cur.push(`BT /${head ? "F2" : "F1"} ${size} Tf 50 ${y} Td (${clean(l)}) Tj ET`);
      y -= lh;
    }
  }
  pages.push(cur);

  const o: string[] = [];
  o[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  o[2] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  o[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  o[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
  pages.forEach((p, i) => {
    const c = p.join("\n");
    o[5 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`;
    o[6 + i * 2] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`;
  });
  let out = "%PDF-1.4\n";
  const off: number[] = [];
  for (let i = 1; i < o.length; i++) {
    off[i] = out.length;
    out += `${i} 0 obj\n${o[i]}\nendobj\n`;
  }
  const xr = out.length;
  out += `xref\n0 ${o.length}\n0000000000 65535 f \n`;
  out += off.slice(1).map((x) => `${String(x).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${o.length} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return new Blob([bytes], { type: "application/pdf" });
}

export function downloadPDF(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export interface ShareItem {
  lines: string[];
  fname: string;
  phone?: string;
  msg: string;
  blob?: Blob;
}

/** Phone: opens the share sheet with the PDF attached. Laptop: downloads the PDF and opens the WhatsApp chat. */
export async function sharePDF(c: ShareItem): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = c.blob ?? makePDF(c.lines);
  const file = new File([blob], c.fname, { type: "application/pdf" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: c.msg });
      return "shared";
    }
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") return "cancelled";
  }
  downloadPDF(blob, c.fname);
  const url = c.phone && isRealPhone(c.phone) ? waLink(c.phone, c.msg) : `https://wa.me/?text=${encodeURIComponent(c.msg)}`;
  window.open(url, "_blank");
  return "downloaded";
}
