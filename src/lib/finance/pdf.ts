import { formatMoney, formatPercent } from "@/lib/finance/numbers";

export type ReportSection = {
  heading: string;
  lines: string[];
};

export type ReportChart = {
  title: string;
  rows: { label: string; value: number }[];
};

export type FinancialReport = {
  title: string;
  role: string;
  mode: string;
  generatedAt: string;
  sections: ReportSection[];
  charts?: ReportChart[];
  disclaimer: string;
};

function pdfSafe(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrap(text: string, width = 88): string[] {
  const words = pdfSafe(text).split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > width) {
      if (current) lines.push(current);
      current = word.slice(0, width);
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function buildFinancialPdf(report: FinancialReport): Blob {
  const pages: string[][] = [[]];
  const push = (line: string) => {
    const page = pages[pages.length - 1];
    if (page.length >= 58) pages.push([]);
    pages[pages.length - 1].push(line);
  };

  push("CLINOVA");
  push(report.title);
  push(`Generated ${report.generatedAt}`);
  push(`Role: ${report.role}`);
  push(`Calculator mode: ${report.mode}`);
  push("Demonstration financial projection. Not a record of completed transactions.");
  push("");

  for (const section of report.sections) {
    push(section.heading.toUpperCase());
    for (const line of section.lines) {
      for (const wrapped of wrap(line)) push(wrapped);
    }
    push("");
  }
  for (const wrapped of wrap(report.disclaimer)) push(wrapped);

  const charts = (report.charts ?? []).filter((chart) => chart.rows.length > 0);
  const chartGroups: ReportChart[][] = [];
  for (let index = 0; index < charts.length; index += 3) chartGroups.push(charts.slice(index, index + 3));
  const textPageCount = pages.length;
  const chartPages = chartGroups;
  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
  };

  add("<< /Type /Catalog /Pages 2 0 R >>");
  const totalPages = textPageCount + chartPages.length;
  const pageIds = Array.from({ length: totalPages }, (_, index) => 3 + index * 2);
  const fontId = 3 + totalPages * 2;
  add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>`);

  pages.forEach((lines, index) => {
    const contentId = pageIds[index] + 1;
    const commands = ["BT", "/F1 10 Tf", "50 770 Td", "12 TL"];
    lines.forEach((line, lineIndex) => {
      const font = lineIndex < 2 && index === 0 ? "/F1 14 Tf" : "/F1 10 Tf";
      commands.push(font);
      commands.push(`(${pdfSafe(line)}) Tj`);
      commands.push("T*");
    });
    commands.push("ET");
    commands.push("BT", "/F1 9 Tf", `50 36 Td`, `(Page ${index + 1} of ${totalPages}) Tj`, "ET");
    const stream = commands.join("\n");
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`);
    add(`<< /Length ${byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  });

  chartPages.forEach((group, chartIndex) => {
    const pageIndex = textPageCount + chartIndex;
    const contentId = pageIds[pageIndex] + 1;
    const commands = ["BT", "/F1 16 Tf", "50 750 Td", "(CLINOVA) Tj", "ET"];
    group.forEach((chart, groupIndex) => {
      const top = 720 - groupIndex * 220;
      const max = Math.max(1, ...chart.rows.map((row) => Math.abs(row.value)));
      commands.push("BT", "/F1 13 Tf", `50 ${top} Td`, `(${pdfSafe(chart.title)}) Tj`, "0 -14 Td", "/F1 9 Tf", `(${chart.rows.every((row) => /percent/i.test(row.label)) ? "Projected occupancy figures. Not historical activity." : "Projected figures. Currency values are in PKR. Not historical activity."}) Tj`, "ET");
      chart.rows.slice(0, 4).forEach((row, index) => {
        const y = top - 36 - index * 28;
        const width = Math.max(4, (Math.abs(row.value) / max) * 280);
        commands.push("BT", "/F1 9 Tf", `50 ${y + 12} Td`, `(${pdfSafe(`${row.label}: ${chartValue(row.label, row.value)}`)}) Tj`, "ET");
        commands.push("0.03 0.50 0.47 rg", `50 ${y} ${width.toFixed(1)} 8 re`, "f");
      });
    });
    commands.push("BT", "/F1 9 Tf", "50 36 Td", `(Page ${pageIndex + 1} of ${totalPages}) Tj`, "ET");
    const stream = commands.join("\n");
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`);
    add(`<< /Length ${byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  });

  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function chartValue(label: string, value: number): string {
  if (/percent/i.test(label)) return formatPercent(value).replace(/\u00a0/g, " ");
  return moneyLine("", value);
}

export function moneyLine(label: string, value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return label ? `${label}: Unavailable` : "Unavailable";
  }
  const amount = formatMoney(value).replace(/\u00a0/g, " ");
  return label ? `${label}: ${amount}` : amount;
}
