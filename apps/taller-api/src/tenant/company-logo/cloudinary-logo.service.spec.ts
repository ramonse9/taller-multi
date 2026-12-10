import { BadGatewayException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { PassThrough } from 'node:stream';
import { CloudinaryLogoService } from './cloudinary-logo.service';

describe('CloudinaryLogoService', () => {
  const storage = new CloudinaryLogoService(
    new ConfigService({
      CLOUDINARY_CLOUD_NAME: 'demo',
      CLOUDINARY_API_KEY: 'test-key',
      CLOUDINARY_API_SECRET: 'test-secret',
    }),
  );
  const id = 'taller-multi/company/logos/logo';

  afterEach(() => jest.restoreAllMocks());

  it('uploads the PNG bytes to a new authenticated image and handles a stream failure', async () => {
    const stream = new PassThrough();
    const upload = jest.spyOn(cloudinary.uploader, 'upload_stream').mockReturnValue(stream);
    const bytes = Buffer.from('image');
    const result = storage.upload(id, bytes);
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({
        public_id: id,
        type: 'authenticated',
        resource_type: 'image',
        format: 'png',
        overwrite: false,
      }),
      expect.any(Function),
    );
    expect(stream.read()).toEqual(bytes);
    stream.emit('error', new Error('offline'));
    await expect(result).rejects.toThrow(BadGatewayException);
  });

  it('requests a signed authenticated PNG and only returns its bytes', async () => {
    const bytes = Uint8Array.of(1, 2, 3);
    const download = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(bytes, { headers: { 'Content-Type': 'image/png' } }));
    expect(await storage.read(id)).toEqual(Buffer.from(bytes));
    const requested = download.mock.calls[0]![0];
    if (typeof requested !== 'string') throw new Error('Expected a signed URL');
    const url = new URL(requested);
    expect(url.origin).toBe('https://res.cloudinary.com');
    expect(url.pathname).toMatch(
      /^\/demo\/image\/authenticated\/s--[\w-]+--\/v1\/taller-multi\/company\/logos\/logo\.png$/,
    );
    expect(download.mock.calls[0]![1]?.redirect).toBe('error');
  });

  it('maps provider failures and accepts an already deleted resource', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 404 }));
    await expect(storage.read(id)).rejects.toThrow(BadGatewayException);
    const destroy = jest
      .spyOn(cloudinary.uploader, 'destroy')
      .mockResolvedValueOnce({ result: 'not found' })
      .mockRejectedValueOnce(new Error('offline'));
    await expect(storage.remove(id)).resolves.toBeUndefined();
    expect(destroy).toHaveBeenCalledWith(
      id,
      expect.objectContaining({ type: 'authenticated', invalidate: true }),
    );
    await expect(storage.remove(id)).rejects.toThrow(BadGatewayException);
  });

  it('reports unavailable storage when credentials are missing', async () => {
    const empty = new CloudinaryLogoService(new ConfigService({ CLOUDINARY_API_KEY: '' }));
    await expect(empty.upload(id, Buffer.alloc(1))).rejects.toThrow(ServiceUnavailableException);
  });
});
