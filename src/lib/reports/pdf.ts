import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatDateShort } from "@/lib/utils";
import type { ReportRecord } from "@/lib/types";

/**
 * Strips characters outside WinAnsi / basic Latin so StandardFonts.Helvetica never throws.
 */
export function normalizeToWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, " ");
}

function wrapText(
  text: string,
  maxWidth: number,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  fontSize: number
): string[] {
  const safe = normalizeToWinAnsi(text || "");
  const paragraphs = safe.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

export async function renderReportPdf(report: ReportRecord): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(normalizeToWinAnsi(report.title));
  pdfDoc.setAuthor("LAUE Civic Intelligence Platform");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (neededHeight: number) => {
    if (y - neededHeight < margin + 24) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  const drawTextLines = (
    text: string,
    opts: { size?: number; bold?: boolean; color?: [number, number, number]; lineHeight?: number } = {}
  ) => {
    const size = opts.size ?? 10.5;
    const font = opts.bold ? fontBold : fontRegular;
    const lineHeight = opts.lineHeight ?? size * 1.45;
    const [r, g, b] = opts.color ?? [0.1, 0.1, 0.12];

    const lines = wrapText(text, contentWidth, font, size);
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (line.trim() !== "") {
        page.drawText(line, {
          x: margin,
          y,
          size,
          font,
          color: rgb(r, g, b),
        });
      }
      y -= lineHeight;
    }
  };

  const drawSectionHeading = (heading: string) => {
    y -= 8;
    ensureSpace(28);
    page.drawText(normalizeToWinAnsi(heading.toUpperCase()), {
      x: margin,
      y,
      size: 9.5,
      font: fontBold,
      color: rgb(0.15, 0.39, 0.92),
    });
    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageWidth - margin, y },
      thickness: 0.75,
      color: rgb(0.88, 0.9, 0.93),
    });
    y -= 14;
  };

  // Header brand bar
  page.drawText("LAUE", {
    x: margin,
    y,
    size: 14,
    font: fontBold,
    color: rgb(0.05, 0.05, 0.07),
  });
  page.drawText("INTERNATIONAL CIVIC INSIGHTS BRIEF", {
    x: margin + 52,
    y: y + 1,
    size: 8.5,
    font: fontBold,
    color: rgb(0.42, 0.45, 0.5),
  });
  y -= 24;

  // Report title
  drawTextLines(report.title, { size: 17, bold: true, lineHeight: 22 });
  y -= 4;

  // Metadata strip
  drawTextLines(
    `Scope: ${report.country_name}${
      report.location && report.location !== report.country_name
        ? ` (${report.location})`
        : ""
    }   |   Period: ${report.reporting_period}   |   Submissions: ${
      report.total_submissions
    }   |   Generated: ${formatDateShort(report.created_at)}`,
    { size: 9, color: [0.38, 0.41, 0.47] }
  );
  y -= 8;

  // Executive Summary
  drawSectionHeading("Executive Summary");
  drawTextLines(report.summary, { size: 10.5 });

  // Key Observations
  if (report.observations) {
    drawSectionHeading("Key Observations");
    drawTextLines(report.observations, { size: 10.5 });
  }

  // Category Breakdown
  const categories = report.report_data?.categoryBreakdown || [];
  drawSectionHeading("Category Distribution");
  if (categories.length === 0) {
    drawTextLines("No category data available for the selected scope.", {
      size: 10,
      color: [0.42, 0.45, 0.5],
    });
  } else {
    for (const item of categories) {
      ensureSpace(16);
      page.drawText(normalizeToWinAnsi(item.name), {
        x: margin,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.1, 0.1, 0.12),
      });
      page.drawText(`${item.count} report(s)`, {
        x: pageWidth - margin - 80,
        y,
        size: 10,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.12),
      });
      y -= 16;
    }
  }

  // Geographic Distribution
  const geo = report.report_data?.geographicBreakdown || [];
  drawSectionHeading("Geographic Distribution");
  if (geo.length === 0) {
    drawTextLines("No geographic records matched this report.", {
      size: 10,
      color: [0.42, 0.45, 0.5],
    });
  } else {
    for (const item of geo) {
      ensureSpace(16);
      page.drawText(normalizeToWinAnsi(item.label), {
        x: margin,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.1, 0.1, 0.12),
      });
      page.drawText(`${item.count} report(s)`, {
        x: pageWidth - margin - 80,
        y,
        size: 10,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.12),
      });
      y -= 16;
    }
  }

  // Recurring Problem Groups
  const groups = report.report_data?.topProblemGroups || [];
  drawSectionHeading("Recurring Problem Groups");
  if (groups.length === 0) {
    drawTextLines("No recurring problem clusters were attached to this slice.", {
      size: 10,
      color: [0.42, 0.45, 0.5],
    });
  } else {
    for (const grp of groups) {
      drawTextLines(
        `- ${grp.title} [${grp.submission_count} report(s) | ${grp.locationLabel}]`,
        { size: 10, bold: true }
      );
      drawTextLines(`  ${grp.summary}`, {
        size: 9.5,
        color: [0.28, 0.31, 0.37],
      });
      y -= 4;
    }
  }

  // Data Limitations
  drawSectionHeading("Data Limitations & Methodology");
  drawTextLines(report.limitations, {
    size: 9.5,
    color: [0.32, 0.35, 0.42],
  });

  // Page footer on all pages
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawText(
      normalizeToWinAnsi(
        `LAUE Civic Platform  |  Status: ${report.status.toUpperCase()}  |  Page ${
          idx + 1
        } of ${pages.length}`
      ),
      {
        x: margin,
        y: 26,
        size: 8,
        font: fontRegular,
        color: rgb(0.5, 0.53, 0.58),
      }
    );
  });

  return pdfDoc.save();
}
