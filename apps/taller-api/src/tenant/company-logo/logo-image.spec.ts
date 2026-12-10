import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { MAX_LOGO_BYTES, normalizeLogo } from './logo-image';

// 8 × 4 raster fixtures.
const images = {
  jpeg: '/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAEAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgj/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABykX//Z',
  png: 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAIAAAA8r+mnAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWP4z8CAFWEXJUsCAFpeH+EjhPzsAAAAAElFTkSuQmCC',
  webp: 'UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoIAAQAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=',
};

describe('normalizeLogo', () => {
  it.each(Object.entries(images))(
    'decodes %s and preserves the aspect ratio in a PNG',
    async (_format, data) => {
      const png = await normalizeLogo(Buffer.from(data, 'base64'));
      expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([8, 4]);
    },
  );

  it('rejects truncated pixel data despite having a complete PNG header', async () => {
    const truncated = Buffer.from(images.png, 'base64').subarray(0, 66);
    await expect(normalizeLogo(truncated)).rejects.toThrow(BadRequestException);
  });

  it('rejects missing, non-raster and oversized inputs', async () => {
    await expect(normalizeLogo()).rejects.toThrow(BadRequestException);
    await expect(normalizeLogo(Buffer.from('<svg/>'))).rejects.toThrow(
      UnsupportedMediaTypeException,
    );
    await expect(normalizeLogo(Buffer.alloc(MAX_LOGO_BYTES + 1))).rejects.toThrow(
      PayloadTooLargeException,
    );
  });
});
