/**
 * Client-side pure-JS .docx & .txt paragraph extractor (reads word/document.xml
 * directly inside the browser using Web Streams DecompressionStream).
 */
export async function extractDocxParagraphs(file: File): Promise<string[]> {
  if (file.name.toLowerCase().endsWith(".txt")) {
    return (await file.text())
      .split(/\r?\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error("Không phải file .docx hợp lệ.");

  const cdSize = view.getUint32(eocd + 12, true);
  const cdOff = view.getUint32(eocd + 16, true);
  const dec = new TextDecoder("utf-8");
  let ptr = cdOff;
  let xmlBytes: Uint8Array | null = null;

  while (ptr < cdOff + cdSize) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commLen = view.getUint16(ptr + 32, true);
    const localHeaderOff = view.getUint32(ptr + 42, true);

    if (dec.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen)) === "word/document.xml") {
      const dataStart =
        localHeaderOff +
        30 +
        view.getUint16(localHeaderOff + 26, true) +
        view.getUint16(localHeaderOff + 28, true);
      const comp = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) {
        xmlBytes = comp;
      } else if (method === 8 && typeof DecompressionStream !== "undefined") {
        const ab = await new Response(
          new Blob([comp]).stream().pipeThrough(new DecompressionStream("deflate-raw"))
        ).arrayBuffer();
        xmlBytes = new Uint8Array(ab);
      } else {
        throw new Error("Trình duyệt chưa hỗ trợ giải nén deflate-raw cho file .docx.");
      }
      break;
    }
    ptr += 46 + nameLen + extraLen + commLen;
  }

  if (!xmlBytes) throw new Error("Không tìm thấy word/document.xml trong file Word.");
  const doc = new DOMParser().parseFromString(dec.decode(xmlBytes), "application/xml");
  const ps = doc.getElementsByTagNameNS("*", "p");
  const out: string[] = [];
  for (let i = 0; i < ps.length; i++) {
    let text = "";
    const ts = ps[i].getElementsByTagNameNS("*", "t");
    for (let j = 0; j < ts.length; j++) text += ts[j].textContent || "";
    if (text.trim()) out.push(text.trim());
  }
  return out;
}
