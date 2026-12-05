/** A small, dependency-free PDF writer for official student documents. */
export function simplePdf(title: string, lines: string[]) {
  const safe = (text: string) =>
    text.replace(/[^\x20-\x7E]/g, "").replace(/[()\\]/g, (m) => `\\${m}`);

  const content = [
    "BT",
    "/F1 18 Tf",
    `50 790 Td (${safe(title)}) Tj`,
    "/F1 11 Tf",
  ];
  let y = 752;
  for (const line of lines) {
    content.push(`1 0 0 1 50 ${y} Tm (${safe(line)}) Tj`);
    y -= 22;
  }
  content.push("ET");
  const stream = content.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}

export function pdfResponse(filename: string, title: string, lines: string[]) {
  return new Response(simplePdf(title, lines), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
