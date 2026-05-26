import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { createStripeClient, type StripeEnv } from "@/lib/stripe.server";
import { verifyAdminToken, ADMIN_COOKIE_NAME } from "@/lib/admin-session.server";

const EXPECTED_LOOKUP_KEYS = [
  "pro_monthly",
  "industry_monthly",
  "job_posting_one_time",
  "verified_badge_one_time",
  "newsletter_feature_one_time",
  "extra_vote_one",
  "profile_boost_monthly",
  "event_post_free_one",
  "event_post_pro_extra_one",
  "event_post_industry_extra_one",
] as const;

export type StripePriceCheck = {
  lookup_key: string;
  found: boolean;
  price_id?: string;
  product_id?: string;
  unit_amount?: number | null;
  currency?: string;
  recurring?: string | null;
  active?: boolean;
};

export const adminCheckStripePrices = createServerFn({ method: "POST" })
  .inputValidator((data: { environment: StripeEnv }) => {
    if (data.environment !== "sandbox" && data.environment !== "live") {
      throw new Error("Invalid environment");
    }
    return data;
  })
  .handler(async ({ data }): Promise<{
    environment: StripeEnv;
    results: StripePriceCheck[];
    missing: string[];
  }> => {
    if (!verifyAdminToken(getCookie(ADMIN_COOKIE_NAME))) {
      throw new Error("Unauthorized");
    }

    const stripe = createStripeClient(data.environment);
    const resp = await stripe.prices.list({
      lookup_keys: [...EXPECTED_LOOKUP_KEYS],
      limit: 100,
    });

    const byKey = new Map<string, (typeof resp.data)[number]>();
    for (const p of resp.data) {
      if (p.lookup_key) byKey.set(p.lookup_key, p);
    }

    const results: StripePriceCheck[] = EXPECTED_LOOKUP_KEYS.map((key) => {
      const p = byKey.get(key);
      if (!p) return { lookup_key: key, found: false };
      return {
        lookup_key: key,
        found: true,
        price_id: p.id,
        product_id: typeof p.product === "string" ? p.product : p.product?.id,
        unit_amount: p.unit_amount,
        currency: p.currency,
        recurring: p.recurring?.interval ?? null,
        active: p.active,
      };
    });

    return {
      environment: data.environment,
      results,
      missing: results.filter((r) => !r.found).map((r) => r.lookup_key),
    };
  });
