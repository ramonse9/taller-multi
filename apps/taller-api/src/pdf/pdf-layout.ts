import { PdfWorkshop } from './pdf-workshop';

const LOGO_SCALE = { small: 0.7, medium: 1.1, large: 1.5 } as const;
const POINTS_PER_PIXEL_AT_150_DPI = 72 / 150;

export class PdfLayout {
  private tableHeader?: () => void;
  private readonly left = 42;
  private readonly width = 528;
  private readonly bottom = 718;

  constructor(
    readonly document: PDFKit.PDFDocument,
    private readonly workshop: PdfWorkshop,
    private readonly generatedAt: Date,
    private readonly logoDimensions: { width: number; height: number } | null,
  ) {
    document.on('pageAdded', () => this.header());
    document.addPage();
  }

  private header(): void {
    const doc = this.document;
    const right = this.left + this.width;
    const logoTop = 32;
    let logoWidth = 0;
    let logoHeight = 0;
    if (this.workshop.logo && this.logoDimensions) {
      const { width, height } = this.logoDimensions;
      const factor = LOGO_SCALE[this.workshop.logoSize];
      const scale = Math.min(
        (96 * factor) / width,
        (56 * factor) / height,
        POINTS_PER_PIXEL_AT_150_DPI,
      );
      const displayedWidth = width * scale;
      const displayedHeight = height * scale;
      try {
        doc.image(this.workshop.logo, right - displayedWidth, logoTop, {
          width: displayedWidth,
          height: displayedHeight,
        });
        logoWidth = displayedWidth;
        logoHeight = displayedHeight;
      } catch {
        // A damaged image must not prevent document generation.
      }
    }
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#17251e');
    const width = logoWidth ? this.width - logoWidth - 18 : this.width;
    const compact = (value: string | null) => value?.replace(/\s+/g, ' ').trim() ?? '';
    doc.text(compact(this.workshop.name), this.left, 34, { width, lineGap: 2 });
    const contacts = [
      this.workshop.contactAddress,
      this.workshop.contactPhone,
      this.workshop.contactEmail,
    ]
      .map(compact)
      .filter(Boolean);
    doc.y += 3;
    doc.font('Helvetica').fontSize(10).fillColor('#516573');
    for (const contact of contacts) doc.text(contact, this.left, doc.y, { width, lineGap: 2 });

    const divider = Math.max(100, doc.y + 12, logoTop + logoHeight + 12);
    doc.moveTo(this.left, divider).lineTo(right, divider).strokeColor('#d5dce3').stroke();
    doc.font('Helvetica').fontSize(10).fillColor('#17251e');
    doc.x = this.left;
    doc.page.margins.top = divider + 16;
    doc.y = doc.page.margins.top;
    this.tableHeader?.();
  }

  pageBreak(): void {
    this.document.addPage();
  }

  section(title: string): void {
    const doc = this.document;
    if (doc.y + 70 > this.bottom) this.pageBreak();
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#17251e');
    this.text(title);
    doc.font('Helvetica').fontSize(10);
  }

  text(value: string): void {
    const doc = this.document;
    doc.text(value, this.left, doc.y, { width: this.width });
    doc.moveDown(0.5);
  }

  money(value: number | string, currency = 'MXN'): string {
    const amount = Number(value);
    if (!Number.isFinite(amount) || value === '') throw new Error('Invalid monetary amount');
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency }).format(amount);
  }

  /** Splits oversized cells into lines, repeating column headings on each page. */
  table(
    headers: string[],
    rows: readonly (readonly string[])[],
    widths = headers.map(() => this.width / headers.length),
  ): void {
    if (!headers.length) return;
    const doc = this.document;
    if (
      widths.length !== headers.length ||
      widths.some((width) => !Number.isFinite(width) || width < 40) ||
      Math.abs(widths.reduce((sum, width) => sum + width, 0) - this.width) > 0.01
    )
      throw new Error('Invalid PDF column widths');
    const wrap = (value: string, column: number): string[] => {
      const lines: string[] = [];
      let line = '';
      for (const character of value.replaceAll('\r', '')) {
        if (character === '\n') {
          lines.push(line);
          line = '';
          continue;
        }
        if (doc.widthOfString(line + character) > widths[column]! - 12) {
          const space = line.lastIndexOf(' ');
          lines.push(space > 0 ? line.slice(0, space) : line);
          line = space > 0 ? line.slice(space + 1) : '';
        }
        line += character;
      }
      lines.push(line);
      return lines;
    };
    doc.font('Helvetica-Bold').fontSize(10);
    const headerLines = headers.map(wrap);
    doc.font('Helvetica');
    const headerHeight = Math.max(...headerLines.map((lines) => lines.length)) * 14 + 12;
    if (headerHeight > 250) throw new Error('PDF column headings are too long');
    const draw = (cells: string[][], count: number, bold: boolean) => {
      const y = doc.y;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      if (bold) doc.rect(this.left, y, this.width, count * 14 + 12).fill('#edf3f0');
      doc.fillColor('#17251e');
      let x = this.left;
      cells.forEach((lines, column) => {
        lines.slice(0, count).forEach((line, index) => {
          doc.text(line, x + 6, y + 6 + index * 14, { lineBreak: false });
        });
        x += widths[column]!;
      });
      doc.y = y + count * 14 + 12;
      doc.moveTo(this.left, doc.y).lineTo(570, doc.y).strokeColor('#d5dce3').stroke();
      doc.x = this.left;
      doc.font('Helvetica');
    };
    const drawHeader = () =>
      draw(headerLines, Math.max(...headerLines.map((lines) => lines.length)), true);
    if (doc.y + headerHeight + 26 > this.bottom) this.pageBreak();
    drawHeader();
    this.tableHeader = drawHeader;
    try {
      for (const row of rows) {
        if (row.length !== headers.length) throw new Error('PDF row has incorrect column count');
        const cells = row.map(wrap);
        let remaining = Math.max(...cells.map((lines) => lines.length));
        while (remaining > 0) {
          const capacity = Math.floor((this.bottom - doc.y - 12) / 14);
          if (capacity < 1) {
            this.pageBreak();
            continue;
          }
          const count = Math.min(capacity, remaining);
          draw(cells, count, false);
          cells.forEach((lines) => lines.splice(0, count));
          remaining -= count;
        }
      }
    } finally {
      this.tableHeader = undefined;
    }
    doc.moveDown();
  }

  finish(): void {
    const doc = this.document;
    const range = doc.bufferedPageRange();
    for (let page = range.start; page < range.start + range.count; page++) {
      doc.switchToPage(page);
      doc.font('Helvetica').fontSize(8).fillColor('#63717d');
      doc.text(
        `Generado ${this.generatedAt.toISOString().replace('T', ' ').slice(0, 19)} UTC`,
        this.left,
        752,
        { lineBreak: false },
      );
      doc.text(`Página ${page + 1} de ${range.count}`, 470, 752, { lineBreak: false });
    }
  }
}
