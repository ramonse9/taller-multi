export const WORKSHOP_LOGO_SIZES = ['small', 'medium', 'large'] as const;
export type WorkshopLogoSize = (typeof WORKSHOP_LOGO_SIZES)[number];
