export class PdfLayout {
  private tableHeader?: () => void;
  private readonly left = 42;
  private readonly width = 528;
  private readonly bottom = 718;

  constructor(
    readonly document: PDFKit.PDFDocument,
    private readonly companyName: string,
    private readonly logo: Buffer | null,
    private readonly generatedAt: Date,
  ) {
    document.on('pageAdded', () => this.header());
    document.addPage();
  }

  private header(): void {
    const doc = this.document;
    let hasLogo = false;
    if (this.logo) {
      try {
        doc.image(this.logo, 474, 32, { fit: [96, 56], align: 'right', valign: 'center' });
        hasLogo = true;
      } catch {
        // A damaged image must not prevent document generation.
      }
    }
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#17251e');
    const width = hasLogo ? 414 : this.width;
    doc.text(this.companyName, this.left, 34, { width, height: 62 });
    doc.moveTo(this.left, 100).lineTo(570, 100).strokeColor('#d5dce3').stroke();
    doc.font('Helvetica').fontSize(10).fillColor('#17251e');
    doc.x = this.left;
    doc.y = 116;
    this.tableHeader?.();
  }

  pageBreak(): void {
    this.document.addPage();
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
  table(headers: string[], rows: readonly (readonly string[])[]): void {
    if (!headers.length) return;
    const doc = this.document;
    const width = this.width / headers.length;
    if (width < 40) throw new Error('Too many PDF columns');
    const wrap = (value: string): string[] => {
      const lines: string[] = [];
      let line = '';
      for (const character of value.replaceAll('\r', '')) {
        if (character === '\n' || doc.widthOfString(line + character) > width - 12) {
          lines.push(line);
          line = '';
        }
        if (character !== '\n') line += character;
      }
      lines.push(line);
      return lines;
    };
    doc.font('Helvetica').fontSize(10);
    const headerLines = headers.map(wrap);
    const headerHeight = Math.max(...headerLines.map((lines) => lines.length)) * 14 + 12;
    if (headerHeight > 250) throw new Error('PDF column headings are too long');
    const draw = (cells: string[][], count: number, bold: boolean) => {
      const y = doc.y;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      cells.forEach((lines, column) => {
        lines.slice(0, count).forEach((line, index) => {
          doc.text(line, this.left + column * width + 6, y + 6 + index * 14, { lineBreak: false });
        });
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
