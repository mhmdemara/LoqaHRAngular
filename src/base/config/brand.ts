/**
 * Brand access point for TypeScript code (components, charts, print windows).
 *
 * DO NOT put values here: everything comes from src/brand/brand.config.ts
 * (the single brand file) and the tokens generated from it by `npm run brand`.
 *
 * - In SCSS / templates prefer CSS variables:  color: var(--brand-primary)
 * - In TS use these constants only where a real color value is required
 *   (ApexCharts options, print/popup windows, canvas...).
 */
import { BRAND_CONFIG } from 'src/brand/brand.config';
import { BRAND_TOKENS } from 'src/brand/generated/brand.tokens';

const c = BRAND_TOKENS.colors;
const n = BRAND_TOKENS.neutrals;

/** name, texts, contact and asset paths (logos, icons) */
export const BRAND_INFO = {
  name: BRAND_CONFIG.name,
  nameAr: BRAND_CONFIG.nameAr,
  appTitle: BRAND_CONFIG.appTitle,
  contact: BRAND_CONFIG.contact,
};

/** logo / icon paths from brand.config.ts > assets */
export const BRAND_ASSETS = BRAND_CONFIG.assets;

/**
 * For templates: add `readonly brand = BRAND_UI;` to the component, then
 *   <img [src]="brand.logoBilingual" [alt]="brand.fullName" />
 */
export const BRAND_UI = {
  ...BRAND_CONFIG.assets,
  name: BRAND_CONFIG.name,
  nameAr: BRAND_CONFIG.nameAr,
  fullName: `${BRAND_CONFIG.nameAr} ${BRAND_CONFIG.name}`,
};

/** resolved colors with all shades: BRAND_COLORS.primary.main, .dark, .light ... */
export const BRAND_COLORS = c;
export const BRAND_NEUTRALS = n;
export const BRAND_FONTS = BRAND_TOKENS.fonts;

/** short aliases (kept for existing code) */
export const BRAND = {
  name: BRAND_CONFIG.name,
  nameAr: BRAND_CONFIG.nameAr,
  teal: c.primary.main,
  tealDark: c.primary.dark,
  mint: c.secondary.main,
  gold: c.accent.main,
  ink: n.ink,
  wash: n.surfaceSoft,
  primary: c.primary.main,
  secondary: c.secondary.main,
  accent: c.accent.main,
};

/**
 * Categorical chart palette (brand.config.ts > charts.palette).
 * Assign in this fixed order; never cycle. A 7th+ series folds into "Other" (CHART_OTHER).
 */
export const CHART_PALETTE: string[] = [...BRAND_TOKENS.charts.palette];
export const CHART_OTHER: string = BRAND_TOKENS.charts.other;

/** status colors are reserved for state (always shown with a label), never for series */
export const STATUS_COLORS = {
  good: c.success.main,
  warning: c.warning.main,
  critical: c.danger.main,
  neutral: BRAND_TOKENS.charts.other,
};

/** request / workflow status colors used by details pages and timelines */
export const REQUEST_STATUS_COLORS = {
  approved: c.success.main,
  pending: c.warning.main,
  rejected: c.danger.main,
  info: c.primary.main,
  none: n.textSubtle,
};

/** chart axis / grid colors */
export const CHART_UI = {
  text: n.textSubtle,
  label: n.textMuted,
  grid: n.borderSoft,
  surface: n.surface,
};

/** colors for n series: the fixed order, then the "Other" gray */
export function chartColors(count: number): string[] {
  return Array.from({ length: count }, (_, i) => CHART_PALETTE[i] ?? CHART_OTHER);
}
