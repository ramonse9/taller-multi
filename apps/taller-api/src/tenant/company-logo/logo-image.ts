import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import * as sharpModule from 'sharp';

// Sharp exposes the factory directly to CommonJS; this project's TS resolver reads its ESM types.
const sharp = sharpModule as unknown as typeof sharpModule.default;

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

export async function readLogoDimensions(
  buffer: Buffer,
): Promise<{ width: number; height: number }> {
  const { width, height } = await sharp(buffer, { limitInputPixels: 16_000_000 }).metadata();
  return { width, height };
}

export async function normalizeLogo(buffer?: Buffer): Promise<Buffer> {
  if (!buffer?.length) throw new BadRequestException('Se requiere el archivo logo');
  if (buffer.length > MAX_LOGO_BYTES) throw new PayloadTooLargeException('El máximo es 2 MB');

  // Only hand the three supported raster formats to the decoder.
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const png = buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const webp =
    buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP';
  if (!jpeg && !png && !webp) throw new UnsupportedMediaTypeException('Usa JPG, PNG o WebP');

  try {
    const image = sharp(buffer, { limitInputPixels: 16_000_000, failOn: 'warning' });
    const metadata = await image.metadata();
    if (
      metadata.format !== (jpeg ? 'jpeg' : png ? 'png' : 'webp') ||
      metadata.width > 8192 ||
      metadata.height > 8192 ||
      (metadata.pages ?? 1) > 1
    ) {
      throw new Error('Unsupported image');
    }
    return await image
      .autoOrient()
      .resize(1024, 1024, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .png()
      .toBuffer();
  } catch {
    throw new BadRequestException('El logotipo es inválido o excede las dimensiones permitidas');
  }
}
