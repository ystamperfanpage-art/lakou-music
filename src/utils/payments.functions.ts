import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { type StripeEnv, createStripeClient } from '@/lib/stripe.server';

const VALID_KINDS = new Set([
  'subscription',
  'job_posting',
  'verified_badge',
  'profile_boost',
  'newsletter_feature',
  'extra_votes',
  'event_post',
]);


async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error('Invalid userId');
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0];
      if (options.userId && customer.metadata?.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

/**
 * Authenticated checkout. The userId/email come from the verified Supabase
 * session, never from the client. Optional `kind` and `extraMetadata` are
 * stamped on the session for the webhook to act on.
 */
export const createCheckoutSession = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      priceId: string;
      quantity?: number;
      returnUrl: string;
      environment: StripeEnv;
      kind?: string;
      extraMetadata?: Record<string, string>;
    }) => {
      if (!/^[a-zA-Z0-9_-]+$/.test(data.priceId)) throw new Error('Invalid priceId');
      if (data.kind && !VALID_KINDS.has(data.kind)) throw new Error('Invalid kind');
      return data;
    },
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    const { data: userData } = await supabase.auth.getUser();
    const email = userData?.user?.email ?? undefined;

    const stripe = createStripeClient(data.environment);
    const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
    if (!prices.data.length) throw new Error('Price not found');
    const stripePrice = prices.data[0];
    const isRecurring = stripePrice.type === 'recurring';

    const customerId = await resolveOrCreateCustomer(stripe, { email, userId });

    const baseMeta: Record<string, string> = {
      userId,
      kind: data.kind ?? (isRecurring ? 'subscription' : 'one_time'),
      ...(data.extraMetadata ?? {}),
    };

    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: stripePrice.id, quantity: data.quantity || 1 }],
      mode: isRecurring ? 'subscription' : 'payment',
      ui_mode: 'embedded_page',
      return_url: data.returnUrl,
      customer: customerId,
      metadata: baseMeta,
      ...(isRecurring && { subscription_data: { metadata: { userId } } }),
    } as any).catch((e: any) => {
      console.error('[stripe.createCheckoutSession] failed', { kind: data.kind, priceId: data.priceId, env: data.environment, msg: e?.message, code: e?.code, type: e?.type });
      throw e;
    });

    return session.client_secret;
  });

/**
 * Insert a draft job posting (status='unpaid'), then open a checkout session
 * tied to that row. The webhook flips status to 'active' once payment succeeds.
 */
export const createJobPostingCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      job: {
        title: string;
        category: string;
        budget: string;
        location: string;
        urgent: boolean;
        description: string;
        poster_name: string;
        poster_email: string;
      };
      returnUrl: string;
      environment: StripeEnv;
    }) => data,
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;

    const { data: row, error } = await supabase
      .from('job_postings')
      .insert({
        ...data.job,
        user_id: userId,
        status: 'unpaid',
      })
      .select('id')
      .single();
    if (error || !row) throw new Error(error?.message ?? 'Could not create job draft');

    const stripe = createStripeClient(data.environment);
    const prices = await stripe.prices.list({ lookup_keys: ['job_posting_one_time'] });
    if (!prices.data.length) throw new Error('Job posting price not configured');
    const stripePrice = prices.data[0];

    const { data: userData } = await supabase.auth.getUser();
    const email = userData?.user?.email ?? undefined;
    const customerId = await resolveOrCreateCustomer(stripe, { email, userId });

    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: stripePrice.id, quantity: 1 }],
      mode: 'payment',
      ui_mode: 'embedded_page',
      return_url: data.returnUrl,
      customer: customerId,
      metadata: { userId, kind: 'job_posting', job_id: row.id },
    } as any).catch((e: any) => {
      console.error('[stripe.createJobPostingCheckout] failed', { env: data.environment, msg: e?.message, code: e?.code, type: e?.type });
      throw e;
    });

    // Stash the session id on the draft so we can reconcile if needed.
    await supabase
      .from('job_postings')
      .update({ stripe_session_id: session.id })
      .eq('id', row.id);

    return session.client_secret;
  });

export const createPortalSession = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { returnUrl?: string; environment: StripeEnv }) => data)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: sub, error: subError } = await supabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', userId)
      .eq('environment', data.environment)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (subError || !sub?.stripe_customer_id) throw new Error('No subscription found');

    const stripe = createStripeClient(data.environment);
    const portal = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      ...(data.returnUrl && { return_url: data.returnUrl }),
    });
    return portal.url;
  });
