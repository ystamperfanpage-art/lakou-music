import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { type StripeEnv, createStripeClient } from '@/lib/stripe.server';

export type Plan = 'free' | 'pro' | 'industry';

export const FREE_ALLOWANCE: Record<Plan, number> = { free: 0, pro: 1, industry: 3 };
export const EXTRA_PRICE_ID: Record<Plan, string> = {
  free: 'event_post_free_one',
  pro: 'event_post_pro_extra_one',
  industry: 'event_post_industry_extra_one',
};
export const EXTRA_PRICE_CENTS: Record<Plan, number> = { free: 5000, pro: 2500, industry: 1500 };

function mondayUTC(d: Date = new Date()): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = x.getUTCDay(); // 0=Sun..6=Sat
  const diff = (dow + 6) % 7; // back to Monday
  x.setUTCDate(x.getUTCDate() - diff);
  return x.toISOString().slice(0, 10);
}

function nextMondayISO(): string {
  const d = new Date();
  const dow = d.getUTCDay();
  const daysUntilMon = ((1 - dow + 7) % 7) || 7;
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + daysUntilMon));
  return next.toISOString();
}

async function loadPlanAndQuota(supabase: any, userId: string) {
  const [{ data: planRow }, { data: quotaRow }] = await Promise.all([
    supabase.from('member_plans').select('plan').eq('user_id', userId).maybeSingle(),
    supabase.from('event_post_quotas').select('*').eq('user_id', userId).maybeSingle(),
  ]);
  const plan = ((planRow?.plan as Plan) ?? 'free') as Plan;
  const week = mondayUTC();
  const used = quotaRow && quotaRow.week_start === week ? (quotaRow.posts_used as number) : 0;
  const allowance = FREE_ALLOWANCE[plan];
  return { plan, allowance, used, remaining: Math.max(0, allowance - used), week };
}

export const getMyEventQuota = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const q = await loadPlanAndQuota(supabase, userId);
    return { ...q, nextResetISO: nextMondayISO() };
  });

export const getMyEvents = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listLiveEvents = createServerFn({ method: 'GET' }).handler(async () => {
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);
  const { data, error } = await sb
    .from('events')
    .select('id, name, event_type, event_date, end_at, venue, city, country, description, flyer_url, external_link, created_at, ticketing_enabled, category, tags, location_type')
    .eq('status', 'live')
    .gte('event_date', new Date().toISOString())
    .order('event_date', { ascending: true })
    .limit(200);
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const createEventPostCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { priceId: string; returnUrl: string; environment: StripeEnv }) => {
    if (!Object.values(EXTRA_PRICE_ID).includes(data.priceId)) throw new Error('Invalid price');
    return data;
  })
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    const { data: u } = await supabase.auth.getUser();
    const email = u?.user?.email ?? undefined;

    const stripe = createStripeClient(data.environment);
    const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
    if (!prices.data.length) throw new Error('Price not configured');
    const price = prices.data[0];

    // Resolve/create customer with userId metadata
    let customerId: string | undefined;
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${userId}'`,
      limit: 1,
    });
    if (found.data.length) customerId = found.data[0].id;
    else if (email) {
      const list = await stripe.customers.list({ email, limit: 1 });
      if (list.data.length) {
        customerId = list.data[0].id;
        await stripe.customers.update(customerId, {
          metadata: { ...list.data[0].metadata, userId },
        });
      }
    }
    if (!customerId) {
      const c = await stripe.customers.create({
        ...(email && { email }),
        metadata: { userId },
      });
      customerId = c.id;
    }

    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: price.id, quantity: 1 }],
      mode: 'payment',
      ui_mode: 'embedded_page',
      return_url: data.returnUrl,
      customer: customerId,
      metadata: { userId, kind: 'event_post', price_id: data.priceId },
    } as any).catch((e: any) => {
      console.error('[stripe.createEventPostCheckout] failed', { priceId: data.priceId, env: data.environment, msg: e?.message, code: e?.code, type: e?.type });
      throw e;
    });

    return session.client_secret;
  });

const performerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(60),
  profile_link: z.string().url().max(500).optional().nullable().or(z.literal('')),
});

const faqSchema = z.object({
  question: z.string().trim().min(1).max(200),
  answer: z.string().trim().min(1).max(1000),
});

const eventInputSchema = z.object({
  name: z.string().trim().min(1).max(150),
  event_type: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(80).optional().nullable(),
  event_date: z.string().min(1),
  end_at: z.string().optional().nullable(),
  timezone: z.string().trim().max(80).optional().nullable(),
  venue: z.string().trim().min(1).max(150),
  city: z.string().trim().min(1).max(80),
  country: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(2000),
  flyer_url: z.string().url(),
  host_name: z.string().trim().min(1).max(120),
  host_email: z.string().email().max(200),
  contact_email: z.string().email().max(200).optional().nullable().or(z.literal('')),
  external_link: z.string().url().max(500).optional().nullable().or(z.literal('')),
  external_url: z.string().url().max(500).optional().nullable().or(z.literal('')),
  purchaseId: z.string().uuid().optional().nullable(),
  location_type: z.enum(['in_person', 'online', 'tba']).optional().default('in_person'),
  online_url: z.string().url().max(500).optional().nullable().or(z.literal('')),
  address_line1: z.string().max(200).optional().nullable(),
  address_line2: z.string().max(200).optional().nullable(),
  state: z.string().max(80).optional().nullable(),
  postal_code: z.string().max(40).optional().nullable(),
  address_visibility: z.enum(['public', 'after_purchase']).optional().default('public'),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  performers: z.array(performerSchema).max(10).optional().default([]),
  additional_images: z.array(z.string().url()).max(5).optional().default([]),
  faqs: z.array(faqSchema).max(10).optional().default([]),
  absorb_fees: z.boolean().optional().default(true),
  recurrence: z.object({
    repeat: z.enum(['daily', 'weekly', 'monthly', 'custom']),
    until: z.string().optional().nullable(),
  }).optional().nullable(),
});

export const submitEvent = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => eventInputSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { plan, allowance, used } = await loadPlanAndQuota(supabase, userId);
    const week = mondayUTC();

    let feeCents = 0;
    let purchaseConsumed = false;

    if (used < allowance) {
      const { error: qErr } = await supabase
        .from('event_post_quotas')
        .upsert(
          { user_id: userId, week_start: week, posts_used: used + 1, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' },
        );
      if (qErr) throw new Error(qErr.message);
    } else {
      if (!data.purchaseId) throw new Error('Payment required to post — please pay first.');
      const { data: purchase, error: pErr } = await supabase
        .from('purchases')
        .select('id, kind, consumed, user_id, amount')
        .eq('id', data.purchaseId)
        .eq('user_id', userId)
        .maybeSingle();
      if (pErr || !purchase) throw new Error('Payment not found');
      if (purchase.kind !== 'event_post') throw new Error('Wrong purchase type');
      if (purchase.consumed) throw new Error('This payment has already been used');
      const { error: uErr } = await supabase
        .from('purchases')
        .update({ consumed: true })
        .eq('id', purchase.id);
      if (uErr) throw new Error(uErr.message);
      feeCents = (purchase.amount as number) ?? EXTRA_PRICE_CENTS[plan];
      purchaseConsumed = true;
    }

    const { data: ev, error } = await supabase
      .from('events')
      .insert({
        user_id: userId,
        name: data.name,
        event_type: data.event_type,
        category: data.category ?? data.event_type,
        event_date: data.event_date,
        end_at: data.end_at || null,
        timezone: data.timezone || 'America/New_York',
        venue: data.venue,
        city: data.city,
        country: data.country,
        description: data.description,
        flyer_url: data.flyer_url,
        host_name: data.host_name,
        host_email: data.host_email,
        contact_email: data.contact_email || data.host_email,
        external_link: data.external_link || data.external_url || null,
        external_url: data.external_url || data.external_link || null,
        location_type: data.location_type ?? 'in_person',
        online_url: data.online_url || null,
        address_line1: data.address_line1 || null,
        address_line2: data.address_line2 || null,
        state: data.state || null,
        postal_code: data.postal_code || null,
        address_visibility: data.address_visibility ?? 'public',
        tags: data.tags ?? [],
        performers: data.performers ?? [],
        additional_images: data.additional_images ?? [],
        faqs: data.faqs ?? [],
        absorb_fees: data.absorb_fees ?? true,
        recurrence: data.recurrence ?? null,
        status: 'pending',
        plan_at_post: plan,
        posting_fee_cents: feeCents,
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);

    // Fire-and-forget emails — never fail the event submission if email fails.
    try {
      const { enqueueTransactionalEmail } = await import('@/lib/email/enqueue.server');
      await Promise.allSettled([
        enqueueTransactionalEmail({
          templateName: 'event-submitted',
          recipientEmail: data.host_email,
          idempotencyKey: `event-submitted-${ev.id}`,
          templateData: {
            hostName: data.host_name,
            eventName: data.name,
            eventDate: data.event_date,
            venue: data.venue,
            city: data.city,
          },
        }),
        enqueueTransactionalEmail({
          templateName: 'contact-notification',
          recipientEmail: 'contact@lakoumusic.com',
          replyTo: data.host_email,
          idempotencyKey: `event-notify-${ev.id}`,
          templateData: {
            name: data.host_name,
            email: data.host_email,
            category: 'Event Inquiry',
            message: `New event submitted: "${data.name}"\nType: ${data.event_type}\nDate: ${data.event_date}\nVenue: ${data.venue}, ${data.city}, ${data.country}\n\n${data.description}`,
            source: 'event submission',
          },
        }),
      ]);
    } catch (e) {
      console.error('Event email notify failed', e);
    }

    return { id: ev.id, feeCents, plan, used: used + (purchaseConsumed ? 0 : 1) };
  });

export const deleteMyPendingEvent = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => {
    z.string().uuid().parse(d.id);
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', data.id)
      .eq('user_id', userId)
      .eq('status', 'pending');
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getEventById = createServerFn({ method: 'GET' })
  .inputValidator((d: { id: string }) => {
    z.string().uuid().parse(d.id);
    return d;
  })
  .handler(async ({ data }) => {
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);
    const { data: ev, error } = await sb
      .from('events')
      .select('id, name, event_type, event_date, end_at, venue, city, country, description, flyer_url, external_link, host_name, status, category, tags, performers, additional_images, faqs, location_type, online_url, address_visibility, timezone, absorb_fees')
      .eq('id', data.id)
      .eq('status', 'live')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return ev;
  });
