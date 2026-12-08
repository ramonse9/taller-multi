import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { OrderQueryDto } from './order.dto';
import { HistoryOrderQueryDto } from './history-order.dto';

describe.each([OrderQueryDto, HistoryOrderQueryDto])('%s general search', (Dto) => {
  it.each([undefined, '', '   ', 'abc', '  abc  ', 'a b', '%_\\', 'A'.repeat(100)])(
    'accepts empty or at least three characters: %p',
    async (search) => {
      const dto = plainToInstance(Dto, search === undefined ? {} : { search });
      expect(await validate(dto)).toEqual([]);
      expect(dto.search).toBe(search?.trim() ?? '');
    },
  );

  it.each(['a', 'ab', '  a  ', ' ab ', '%', '_'])('rejects short text: %p', async (search) => {
    const errors = await validate(plainToInstance(Dto, { search }));
    expect(errors.find((e) => e.property === 'search')?.constraints).toMatchObject({
      matches: 'Escribe al menos 3 caracteres para buscar',
    });
  });

  it.each(['a'.repeat(101), 123, ['abc'], { value: 'abc' }])(
    'retains length/type checks: %p',
    async (search) => {
      expect(
        (await validate(plainToInstance(Dto, { search }))).some((e) => e.property === 'search'),
      ).toBe(true);
    },
  );
});
