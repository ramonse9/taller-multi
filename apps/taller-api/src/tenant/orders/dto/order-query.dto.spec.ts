import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { OrderQueryDto } from './order.dto';
import { ClientQueryDto } from '../../clients/dto/client.dto';
import { HistoryOrderQueryDto } from './history-order.dto';

describe.each([OrderQueryDto, HistoryOrderQueryDto, ClientQueryDto])('%s general search', (Dto) => {
  it.each([undefined, '', '   ', 'abc', '  abc  ', 'a b', '%_\\', 'A'.repeat(100)])(
    'accepts empty or short text: %p',
    async (search) => {
      const dto = plainToInstance(Dto as new () => { search: string }, search === undefined ? {} : { search });
      expect(await validate(dto)).toEqual([]);
      expect(dto.search).toBe(search?.trim() ?? '');
    },
  );

  it.each(['a', 'ab', ' a ', ' ab ', '%', '_', 'a'.repeat(101), 123, ['abc'], { value: 'abc' }])(
    'retains length/type checks: %p',
    async (search) => {
      expect(
        (await validate(plainToInstance(Dto as new () => { search: string }, { search }))).some((e) => e.property === 'search'),
      ).toBe(true);
    },
  );
});
