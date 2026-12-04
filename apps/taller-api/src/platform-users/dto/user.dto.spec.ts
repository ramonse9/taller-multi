import { validateSync } from 'class-validator';
import { ChangePasswordDto, CreateUserDto, ResetPasswordDto } from './user.dto';

describe('Política de contraseñas tenant', () => {
  const user = { fullName: 'Usuario de prueba', username: 'prueba', phone: '+526671234567' };

  it.each([
    ['TALLER7', true],
    ['Taller7', true],
    ['taller7', false],
    ['TALLERR', false],
    ['Clave1', false],
    ['Taller12345', true],
    ['Taller12345678', true],
    ['Taller123456789', false],
    ['A! ñ123', true],
    ['Árbol12', false],
    ['Taller٧', false],
  ] as const)('valida %s en alta, cambio y restablecimiento', (password, accepted) => {
    const requests = [
      Object.assign(new CreateUserDto(), user, { password }),
      Object.assign(new ChangePasswordDto(), { currentPassword: 'clave1', newPassword: password }),
      Object.assign(new ResetPasswordDto(), { password }),
    ];
    for (const dto of requests) {
      expect(validateSync(dto).length === 0).toBe(accepted);
    }
  });
});
