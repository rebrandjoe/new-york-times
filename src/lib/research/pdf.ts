/**
 * Minimal PDF text extraction for private uploads.
 * Uses a lightweight regex/stream approach for text-bearing PDFs.
 * Scanned/image-only PDFs will yield little text — flagged honestly.
 */

export async function extractTextFromPdfBuffer(buffer: ArrayBuffer): Promise<{
  text: string;
  pageEstimate: number;
  note: string | null;
}> {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength > 8 * 1024 * 1024) {
    return {
      text: "",
      pageEstimate: 0,
      note: "PDF exceeds 8MB Phase 1 limit.",
    };
  }
  const raw = new TextDecoder("latin1").decode(bytes);
  const chunks: string[] = [];
  const re = /\((?:\\.|[^\\)]){2,500}\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const inner = m[0]
      .slice(1, -1)
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "")
      .replace(/\\t/g, " ")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
    if (/[A-Za-z]{3,}/.test(inner)) chunks.push(inner);
  }
  const hexRe = /<([0-9A-Fa-f\s]+)>/g;
  while ((m = hexRe.exec(raw)) !== null) {
    const hex = m[1].replace(/\s/g, "");
    if (hex.length < 8 || hex.length % 2 !== 0) continue;
    let s = "";
    for (let i = 0; i < hex.length; i += 2) {
      const code = parseInt(hex.slice(i, i + 2), 16);
      if (code >= 32 && code < 127) s += String.fromCharCode(code);
    }
    if (/[A-Za-z]{3,}/.test(s)) chunks.push(s);
  }
  const text = chunks.join(" ").replace(/\s+/g, " ").trim().slice(0, 30000);
  const pageEstimate = (raw.match(/\/Type\s*\/Page[^s]/g) || []).length;
  if (!text || text.length < 40) {
    return {
      text: text || "",
      pageEstimate,
      note: "Little extractable text found. The PDF may be scanned images; paste key passages manually.",
    };
  }
  return { text, pageEstimate, note: null };
}
