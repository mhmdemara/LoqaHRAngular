import { BRAND_CONFIG } from 'src/brand/brand.config';
/**
 * LoqaHR landing page settings - edit here, no template changes needed.
 *
 * The pricing table loads the live plans from the API (PublicTenant/plans).
 * FALLBACK_PLANS are shown only when the API is not reachable or returns nothing.
 * >>> The prices below are placeholders: set your real prices before going live. <<<
 */

export type BillingCycle = 'Monthly' | 'Yearly';

export interface LandingPlan {
  id: number | null;
  /** translation key under landing.plans.* when the plan comes from FALLBACK_PLANS */
  key?: string;
  name?: string;
  description?: string;
  /** price per cycle in SAR; null = "contact us" */
  monthlyPrice: number | null;
  yearlyPrice: number | null;
  maxEmployees: number | null;
  maxAdmins: number | null;
  maxTeams: number | null;
  featured?: boolean;
  /** translation keys under landing.planFeatures.* */
  features: string[];
}

export const LANDING_SETTINGS = {
  currency: 'SAR',
  /** free trial length shown in the copy and sent to the backend */
  trialDays: 14,
  /** contact details live in src/brand/brand.config.ts > contact */
  salesEmail: BRAND_CONFIG.contact.salesEmail,
  salesPhone: BRAND_CONFIG.contact.salesPhone,
  /** public careers page pattern: the company code is appended */
  careersPath: '/careers/',
};

export const FALLBACK_PLANS: LandingPlan[] = [
  {
    id: null,
    key: 'starter',
    monthlyPrice: 299,
    yearlyPrice: 2990,
    maxEmployees: 25,
    maxAdmins: 2,
    maxTeams: 5,
    features: ['selfService', 'leaves', 'attendance', 'workflow', 'mobile'],
  },
  {
    id: null,
    key: 'growth',
    monthlyPrice: 799,
    yearlyPrice: 7990,
    maxEmployees: 100,
    maxAdmins: 5,
    maxTeams: 20,
    featured: true,
    features: ['everythingStarter', 'evaluation360', 'recruitment', 'delegation', 'reports'],
  },
  {
    id: null,
    key: 'enterprise',
    monthlyPrice: null,
    yearlyPrice: null,
    maxEmployees: null,
    maxAdmins: null,
    maxTeams: null,
    features: ['everythingGrowth', 'erp', 'sso', 'branches', 'support'],
  },
];
