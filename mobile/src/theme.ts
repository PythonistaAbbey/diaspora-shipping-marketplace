/**
 * ShipHome mobile design tokens. They match the website redesign (src/app/globals.css):
 * flag colours from the countries the goods come from and go to, on dark glass.
 */
export const C = {
  green: '#008751', // Nigeria
  greenDark: '#006b3f',
  greenDeep: '#052e1f',
  greenBright: '#00a35f',
  gold: '#fcd116', // Ghana
  goldLight: '#ffe066',
  goldDeep: '#f2a900',
  red: '#ce1126', // Ghana / Kenya
  canadaRed: '#d52b1e',
  ukBlue: '#012169',
  saBlue: '#002395',
  saGreen: '#007a4d',
  kenyaRed: '#bb0000',
  ink: '#0b0f14',
  white: '#ffffff',
  text: '#f6f7f9',
  textDim: 'rgba(246,247,249,0.68)',
  textFaint: 'rgba(246,247,249,0.45)',
  glass: 'rgba(255,255,255,0.08)',
  glassStrong: 'rgba(255,255,255,0.14)',
  glassBorder: 'rgba(255,255,255,0.16)',
  glassHighlight: 'rgba(255,255,255,0.28)',
  danger: '#ff6b6b',
  success: '#3ddc97',
} as const;

/** Each country's flag colours, used for stripes, chips and card glows. */
export const FLAGS = {
  NG: { name: 'Nigeria', emoji: '🇳🇬', colors: ['#008751', '#ffffff', '#008751'] },
  GH: { name: 'Ghana', emoji: '🇬🇭', colors: ['#ce1126', '#fcd116', '#006b3f'] },
  ZA: { name: 'South Africa', emoji: '🇿🇦', colors: ['#007a4d', '#fcb514', '#de3831', '#002395'] },
  KE: { name: 'Kenya', emoji: '🇰🇪', colors: ['#000000', '#bb0000', '#006600'] },
  CA: { name: 'Canada', emoji: '🇨🇦', colors: ['#d52b1e', '#ffffff', '#d52b1e'] },
  GB: { name: 'United Kingdom', emoji: '🇬🇧', colors: ['#012169', '#ffffff', '#c8102e'] },
  US: { name: 'United States', emoji: '🇺🇸', colors: ['#b22234', '#ffffff', '#3c3b6e'] },
} as const;

export type CountryCode = keyof typeof FLAGS;
export const ORIGINS = ['NG', 'GH', 'ZA', 'KE'] as const;
export const DESTINATIONS = ['CA', 'GB', 'US'] as const;

/** One band across all the flags, used on hero cards and the tab bar edge. */
export const DIASPORA_GRADIENT = ['#008751', '#fcd116', '#ce1126', '#002395', '#d52b1e'] as const;
export const PRIMARY_GRADIENT = ['#00a35f', '#006b3f'] as const;
export const GOLD_GRADIENT = ['#ffe066', '#f2a900'] as const;

export const R = { sm: 12, md: 18, lg: 26, xl: 34, pill: 999 } as const;
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const CATEGORY_EMOJI: Record<string, string> = {
  'Soup ingredients': '🍲',
  'Grains & flours': '🌾',
  'Seafood (dried)': '🦐',
  Spices: '🧂',
  Sauces: '🫙',
  'Tea & coffee': '🍵',
};
export const emojiFor = (category: string, name = '') => {
  const n = name.toLowerCase();
  if (n.includes('coffee')) return '☕';
  if (/pepper|bonnet|suya|yaji/.test(n)) return '🌶️';
  if (n.includes('tea')) return '🍵';
  return CATEGORY_EMOJI[category] ?? '🛍️';
};
