import { DOCUMENT, inject, Injectable } from "@angular/core";

interface NavigatorWithHints extends Navigator {
  readonly userAgentData?: {
    readonly mobile?: boolean;
    readonly platform?: string;
  };
}

const nonPhone =
  /\b(?:iPad|iPod|Tablet|Kindle|Silk|Windows|Macintosh|X11|CrOS|Android TV|SmartTV|GoogleTV|TV|Wear OS)\b/i;
const androidTablet =
  /\b(?:SM-[TX]\d+\w*|Nexus (?:7|9|10)|(?:Lenovo )?TB-\w+)\b/i;

function phonePlatform(agent: string): "Android" | "iOS" | null {
  if (!agent || nonPhone.test(agent)) return null;
  const profile = /^Mozilla\/5\.0 \(([^()]+)\) (.+)$/i.exec(agent);
  if (!profile) return null;
  const [, device, browser] = profile;
  if (/Mozilla\//i.test(browser)) return null;

  if (/^iPhone; CPU iPhone OS [\d_]+ like Mac OS X$/i.test(device)) {
    return /^AppleWebKit\/\d/i.test(browser) && /\bMobile\/\w+/i.test(browser)
      ? "iOS"
      : null;
  }
  if (
    !/^(?:Linux; (?:U; )?)?Android\b/i.test(device) ||
    androidTablet.test(device)
  )
    return null;

  // Firefox puts the phone marker in the platform, Chromium in the browser tokens.
  const mobile = /^Gecko\/\d/i.test(browser)
    ? /; Mobile;/i.test(device) && /\bFirefox\/\d/i.test(browser)
    : /^AppleWebKit\/\d/i.test(browser) && /\bMobile\b/i.test(browser);
  return mobile ? "Android" : null;
}

function hasTouch(view: Window): boolean {
  const points = view.navigator.maxTouchPoints;
  if (points !== undefined) return Number.isInteger(points) && points > 0;
  if (view.matchMedia?.("(any-pointer: coarse)").matches) return true;

  // Only legacy browsers need a screen hint. Rotation and unfolded width must
  // never disqualify a phone that already reports touch capability.
  if (!("ontouchstart" in view) || !view.screen) return false;
  const shortSide = Math.min(view.screen.width, view.screen.height);
  return shortSide > 0 && shortSide <= 600;
}

@Injectable({ providedIn: "root" })
export class PhoneDeviceService {
  private readonly document = inject(DOCUMENT);

  /** Avoid unnecessary location prompts. The API still checks each request. */
  isPhone(): boolean {
    const view = this.document.defaultView;
    if (!view?.navigator) return false;
    const { userAgent, userAgentData, platform }: NavigatorWithHints =
      view.navigator;
    const os = phonePlatform(userAgent);
    if (!os || userAgentData?.mobile === false) return false;
    if (userAgentData?.platform && userAgentData.platform !== os) return false;
    if (
      platform &&
      (os === "iOS"
        ? platform !== "iPhone"
        : !/^(Android|Linux)\b/i.test(platform))
    )
      return false;
    return hasTouch(view);
  }
}
