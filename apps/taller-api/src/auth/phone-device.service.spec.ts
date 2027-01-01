import { PhoneDeviceService } from './phone-device.service';

describe('PhoneDeviceService', () => {
  const service = new PhoneDeviceService();
  const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0';
  const android = `Mozilla/5.0 (Linux; Android 10; K) ${chrome} Mobile Safari/537.36`;
  const firefox = 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0';
  const iphone =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  const safari = `${iphone} Version/18.3 Mobile/15E148 Safari/604.1`;

  it.each([
    ['Chrome en Android con agente reducido', android, 'Android'],
    ['Chrome en Android con modelo', android.replace('10; K', '14; Pixel 8 Pro'), 'Android'],
    ['Firefox en Android', firefox, 'Android'],
    ['Safari en iPhone', safari, 'iOS'],
    ['Chrome en iPhone', `${iphone} CriOS/133.0.6943.84 Mobile/15E148 Safari/604.1`, 'iOS'],
    ['Firefox en iPhone', `${iphone} FxiOS/134.0 Mobile/15E148 Safari/605.1.15`, 'iOS'],
  ])('reconoce %s con y sin indicios adicionales', (_, agent, system) => {
    expect(service.isPhone({ 'user-agent': agent })).toBe(true);
    expect(
      service.isPhone({
        'user-agent': agent,
        'sec-ch-ua-mobile': '?1',
        'sec-ch-ua-platform': `"${system}"`,
        'sec-ch-ua-form-factors': '"Mobile"',
      }),
    ).toBe(true);
  });

  it.each([
    ['Windows', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Safari/537.36`],
    ['Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0'],
    ['ChromeOS', `Mozilla/5.0 (X11; CrOS x86_64 16093.52.0) ${chrome} Safari/537.36`],
    [
      'MacBook o iPad de escritorio',
      safari
        .replace(/iPhone; CPU iPhone OS 18_3_1 like Mac OS X/, 'Macintosh; Intel Mac OS X 10_15_7')
        .replace('Mobile/15E148 ', ''),
    ],
    ['iPad', safari.replace('iPhone; CPU iPhone', 'iPad; CPU')],
    ['iPod touch', safari.replace('iPhone;', 'iPod touch;')],
    ['tablet Android con Chrome', android.replace(' Mobile', '')],
    ['tablet Android con Firefox', firefox.replace('Mobile', 'Tablet')],
    ['tablet con indicador Mobile', android.replace('10; K', '13; Pixel Tablet')],
    ['Galaxy Tab', android.replace('10; K', '13; SM-X700')],
    ['Kindle Fire', android.replace('Chrome', 'Silk')],
    ['Android TV', android.replace('10; K', '11; Android TV')],
    ['Windows Phone con tokens Android', android.replace('Linux;', 'Windows Phone 10.0;')],
    ['dos agentes concatenados', android + ', ' + safari],
    ['sistema desconocido', android.replace('Android', 'Unknown')],
    ['agente incompleto', 'Android Mobile'],
    ['agente vacío', ''],
  ])('rechaza %s aunque se anuncie como móvil', (_, agent) => {
    expect(service.isPhone({ 'user-agent': agent })).toBe(false);
    expect(service.isPhone({ 'user-agent': agent, 'sec-ch-ua-mobile': '?1' })).toBe(false);
  });

  it('exige un único User-Agent reconocible', () => {
    expect(service.isPhone({})).toBe(false);
    expect(service.isPhone({ 'sec-ch-ua-mobile': '?1', 'sec-ch-ua-platform': '"Android"' })).toBe(
      false,
    );
    expect(service.isPhone({ 'user-agent': [android, safari] })).toBe(false);
  });

  it.each(['?0', '', '1', 'true', '?1, ?0', '?1, ?1', 'invalid'])(
    'rechaza Sec-CH-UA-Mobile contradictorio o inválido (%s)',
    (mobile) => {
      expect(service.isPhone({ 'user-agent': android, 'sec-ch-ua-mobile': mobile })).toBe(false);
    },
  );

  it('rechaza indicios repetidos o incompatibles con el teléfono declarado', () => {
    for (const headers of [
      { 'sec-ch-ua-mobile': ['?1', '?1'] },
      { 'sec-ch-ua-platform': '"Windows"' },
      { 'sec-ch-ua-platform': '"iOS"' },
      { 'sec-ch-ua-form-factors': '"Tablet"' },
      { 'sec-ch-ua-form-factors': '"Mobile", "Desktop"' },
    ]) {
      expect(service.isPhone({ 'user-agent': android, ...headers })).toBe(false);
    }
    expect(service.isPhone({ 'user-agent': safari, 'sec-ch-ua-platform': '"Android"' })).toBe(
      false,
    );
  });
});
