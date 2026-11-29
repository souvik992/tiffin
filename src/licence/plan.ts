// The Free plan (PosiNext Cloud, 2026-11-29, like Zoho POS's Free): a key with the feature `plan:free`. It bills on one
// PC with the counter, menu, kitchen tickets, stock, reports, payments, GST and online orders (Swiggy, Zomato), but
// leaves out what the paid plans add. What the shop set up before (a trial, a paid plan) keeps working; Free only stops
// adding or changing the paid features.
import { AppError, get } from '../store/db.ts';
import type { Ctx } from '../services/ctx.ts';
import { parseKey } from './key.ts';

export const FREE_FEATURE = 'plan:free';
export type Plan = 'free' | 'full';

/** What the Free plan leaves out, as the owner reads it in the refusal. */
export const PAID_FEATURES = {
  whatsapp: 'Bills on WhatsApp',
  purchases: 'Purchases',
  recipes: 'Recipes (stock used per item)',
  stations: 'More than one prep station',
  managers: 'More than one owner or manager',
} as const;
export type PaidFeature = keyof typeof PAID_FEATURES;

export const planOf = (features: unknown): Plan => (Array.isArray(features) && features.includes(FREE_FEATURE) ? 'free' : 'full');

export function planRequired(feature: PaidFeature): AppError {
  return new AppError('PLAN_REQUIRED', `${PAID_FEATURES[feature]} is not in the Free plan. Choose a plan at portal.posinext.com to use it.`, 403, { feature });
}

/**
 * The plan of the key stored on this PC, read without checking its signature: only for switching something off (the
 * bill's WhatsApp QR), never for allowing anything.
 */
export function storedPlan(ctx: Ctx): Plan {
  const r = get<{ key_text: string | null }>(ctx.db, 'SELECT key_text FROM licence WHERE id = 1');
  const k = r?.key_text ? parseKey(r.key_text) : null;
  return k ? planOf(k.payload.features) : 'full';
}
