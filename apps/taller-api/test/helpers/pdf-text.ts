import { inflateSync } from 'node:zlib';

/** Extract the WinAnsi text operators emitted by PDFKit's built-in Helvetica fonts. */
export function pdfText(buffer: Buffer): string {
  const lines: string[] = [];
  for (const stream of buffer.toString('latin1').matchAll(/<<([^<>]*?)>>\s*stream\r?\n/g)) {
    if (!stream[1]!.includes('/FlateDecode')) continue;
    const length = Number(stream[1]!.match(/\/Length (\d+)/)![1]);
    const start = stream.index + stream[0].length;
    const content = inflateSync(buffer.subarray(start, start + length)).toString('latin1');
    for (const operator of content.matchAll(/\[([^\]]*)\]\s*TJ/g)) {
      const hex = [...operator[1]!.matchAll(/<([a-f0-9]+)>/gi)].map((part) => part[1]).join('');
      lines.push(new TextDecoder('windows-1252').decode(Buffer.from(hex, 'hex')));
    }
  }
  return lines.join('\n');
}
