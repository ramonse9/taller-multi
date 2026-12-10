import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class CloudinaryLogoService {
  constructor(private readonly config: ConfigService) {}

  get configured(): boolean {
    return Boolean(
      this.config.get('CLOUDINARY_CLOUD_NAME') &&
      this.config.get('CLOUDINARY_API_KEY') &&
      this.config.get('CLOUDINARY_API_SECRET'),
    );
  }

  assertConfigured(): void {
    if (!this.configured) throw new ServiceUnavailableException('Cloudinary no está configurado');
  }

  private options() {
    this.assertConfigured();
    return {
      cloud_name: this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.getOrThrow<string>('CLOUDINARY_API_KEY'),
      api_secret: this.config.getOrThrow<string>('CLOUDINARY_API_SECRET'),
      resource_type: 'image' as const,
      type: 'authenticated' as const,
      timeout: 20_000,
    };
  }

  async upload(publicId: string, png: Buffer): Promise<void> {
    const options = this.options();
    await new Promise<void>((resolve, reject) => {
      const fail = () => reject(new BadGatewayException('Falló la carga del logotipo'));
      cloudinary.uploader
        .upload_stream(
          {
            ...options,
            public_id: publicId,
            format: 'png',
            overwrite: false,
            disable_promises: true,
          },
          (error, result) => {
            if (
              error ||
              result?.public_id !== publicId ||
              result.format !== 'png' ||
              result.existing
            )
              fail();
            else resolve();
          },
        )
        .on('error', fail)
        .end(png);
    });
  }

  async read(publicId: string): Promise<Buffer> {
    const url = cloudinary.url(publicId, {
      ...this.options(),
      secure: true,
      sign_url: true,
      format: 'png',
    });
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: 'error' });
      if (!response.ok || response.headers.get('content-type') !== 'image/png') {
        await response.body?.cancel();
        throw new Error('Invalid response');
      }
      return Buffer.from(await response.arrayBuffer());
    } catch {
      throw new BadGatewayException('No se pudo recuperar el logotipo');
    }
  }

  async remove(publicId: string): Promise<void> {
    const options = this.options();
    try {
      const response = (await cloudinary.uploader.destroy(publicId, {
        ...options,
        invalidate: true,
      })) as { result?: string };
      if (response.result !== 'ok' && response.result !== 'not found')
        throw new Error('Destroy failed');
    } catch {
      throw new BadGatewayException('No se pudo eliminar el recurso en Cloudinary');
    }
  }
}
