import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateVehicleDto, UpdateVehicleDto, VehicleHistoryQueryDto } from './vehicle.dto';

const profile = {
  brandId: '11111111-1111-4111-8111-111111111111',
  modelId: '22222222-2222-4222-8222-222222222222',
  year: 2020,
  color: 'Gris',
};
describe('Vehicle serial capture', () => {
  for (const Dto of [CreateVehicleDto, UpdateVehicleDto] as Array<new () => UpdateVehicleDto>) {
    it(`${Dto.name} normalizes 10/17 characters and keeps empty/omitted semantics`, async () => {
      for (const [value, expected] of [
        ['  jxmn109186  ', 'JXMN109186'],
        [' 1hgbh41jxmn109186 ', '1HGBH41JXMN109186'],
        ['', null],
        ['  ', null],
        [null, null],
        [undefined, undefined],
      ]) {
        const dto = plainToInstance(Dto, {
          ...profile,
          ...(value === undefined ? {} : { numeroSerie: value }),
        });
        expect(await validate(dto)).toEqual([]);
        expect(dto.numeroSerie).toBe(expected);
      }
    });
    it(`${Dto.name} rejects other lengths and prohibited characters`, async () => {
      for (const value of [
        'A'.repeat(9),
        'A'.repeat(11),
        'A'.repeat(16),
        'A'.repeat(18),
        'A'.repeat(6) + ' ' + 'B'.repeat(10),
        'I123456789',
        'O123456789',
        'Q123456789',
        'A1234-6789',
        1234567890,
      ]) {
        expect(
          (await validate(plainToInstance(Dto, { ...profile, numeroSerie: value }))).some(
            (e) => e.property === 'numeroSerie',
          ),
        ).toBe(true);
      }
    });
  }
});

describe('Exact shared history query', () => {
  it('accepts registered series of 10 or 17, not partial searches', async () => {
    for (const serie of ['1234567890', 'ABCDEFG1234567890']) {
      const query = plainToInstance(VehicleHistoryQueryDto, {
        numeroSerie: ` ${serie.toLowerCase()} `,
      });
      expect(await validate(query)).toEqual([]);
      expect(query.numeroSerie).toBe(serie);
    }
    for (const numeroSerie of ['ABC', '12345', '12345678901', '', null]) {
      expect(
        (await validate(plainToInstance(VehicleHistoryQueryDto, { numeroSerie }))).length,
      ).toBeGreaterThan(0);
    }
  });
});
