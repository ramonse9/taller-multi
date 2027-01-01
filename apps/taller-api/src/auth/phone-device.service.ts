import { Injectable } from '@nestjs/common';

// Node exposes HTTP header names in lowercase. A repeated hint is ambiguous.
type RequestHeaders = Readonly<Record<string, string | string[] | undefined>>;

const NON_PHONE =
  /\b(?:iPad|iPod|Tablet|Kindle|Silk|Windows|Macintosh|X11|CrOS|Android TV|SmartTV|GoogleTV|TV|Wear OS)\b/i;
const ANDROID_TABLET = /\b(?:SM-[TX]\d+\w*|Nexus (?:7|9|10)|(?:Lenovo )?TB-\w+)\b/i;

/** Classifies the reported browser profile. Headers cannot attest to physical hardware. */
@Injectable()
export class PhoneDeviceService {
  isPhone(headers: RequestHeaders): boolean {
    const agent = headers['user-agent'];
    const mobile = headers['sec-ch-ua-mobile'];
    const platform = headers['sec-ch-ua-platform'];
    const formFactors = headers['sec-ch-ua-form-factors'];

    // Client hints are optional (notably on Safari and Firefox), never sufficient alone.
    if (mobile !== undefined && mobile !== '?1') return false;
    if (formFactors !== undefined && formFactors !== '"Mobile"') return false;
    if (typeof agent !== 'string' || NON_PHONE.test(agent)) return false;

    const profile = /^Mozilla\/5\.0 \(([^()]+)\) (.+)$/i.exec(agent);
    if (!profile) return false;
    const [, device = '', browser = ''] = profile;
    if (/Mozilla\//i.test(browser)) return false;

    if (/^iPhone; CPU iPhone OS [\d_]+ like Mac OS X$/i.test(device)) {
      return (
        (platform === undefined || platform === '"iOS"') &&
        /^AppleWebKit\/\d/i.test(browser) &&
        /\bMobile\/\w+/i.test(browser)
      );
    }

    if (platform !== undefined && platform !== '"Android"') return false;
    if (!/^(?:Linux; (?:U; )?)?Android\b/i.test(device) || ANDROID_TABLET.test(device))
      return false;

    // Android Firefox puts Mobile in the platform, Chromium puts it after the engine.
    if (/^Gecko\/\d/i.test(browser)) {
      return /; Mobile;/i.test(device) && /\bFirefox\/\d/i.test(browser);
    }
    return /^AppleWebKit\/\d/i.test(browser) && /\bMobile\b/i.test(browser);
  }
}
