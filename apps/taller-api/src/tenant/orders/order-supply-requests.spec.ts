import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { adminSupplyDetails } from './order-supply-requests';

describe('Insumos solicitados en el detalle administrativo', () => {
  it.each([
    [PlatformRole.CompanyAdmin, [], true],
    [PlatformRole.Admin, ['orders.view'], true],
    [PlatformRole.Admin, ['orders.edit'], false],
    [PlatformRole.User, ['orders.view', 'orders.edit'], false],
    [PlatformRole.Worker, [], false],
  ] as const)('aplica los permisos de %s con %j', async (role, permissions, allowed) => {
    const query = jest.fn().mockResolvedValue([]);
    const runner = { manager: { query } } as unknown as QueryRunner;
    const user = { role, permissions: [...permissions] } as AuthenticatedUser;
    const result = await adminSupplyDetails(runner, '"workshop"', user, 'order', 'simple');
    expect(query).toHaveBeenCalledTimes(allowed ? 1 : 0);
    expect(result).toEqual(allowed ? { requestedSupplies: [] } : {});
  });
});
