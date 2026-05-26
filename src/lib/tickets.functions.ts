import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { type StripeEnv, createStripeClient } from '@/lib/stripe.server';

export const FLAT_FEE_CENTS = 99;
export const FEE_RATE_BPS: Record<'free' | 'pro' | 'industry', number> = {
  free: 500,
  pro: 500,
  industry: 300,
};

const MAX_TIERS = 8;

function getAdminClient() {
  const { createClient } = require('@supabase/supabase-js') as typeof import('@supabase/supabase-js');
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

// ───────────────────────── Public reads ─────────────────────────

export const getEventTicketing = createServerFn({ method: 'GET' })
  .inputValidator((d: { eventId: string }) => {
    z.string().uuid().parse(d.eventId);
    return d;
  })
  .handler(async ({ data }) => {
    const sb = getAdminClient();
    const { data: event } = await sb
      .from('events')
      .select('id, name, ticketing_enabled, tickets_on_sale_at, tickets_off_sale_at, max_tickets_per_order, status, event_date')
      .eq('id', data.eventId)
      .maybeSingle();
    if (!event || event.status !== 'live' || !event.ticketing_enabled) {
      return { enabled: false, tiers: [] as any[], event: null as any };
    }
    const { data: tiers } = await sb
      .from('ticket_tiers')
      .select('id, name, description, price_cents, quantity_total, quantity_sold, sort_order, active')
      .eq('event_id', data.eventId)
      .eq('active', true)
      .order('sort_order', { ascending: true });
    return {
      enabled: true,
      event: {
        id: event.id,
        name: event.name,
        event_date: event.event_date,
        max_per_order: event.max_tickets_per_order,
        on_sale_at: event.tickets_on_sale_at,
        off_sale_at: event.tickets_off_sale_at,
      },
      tiers: (tiers ?? []).map((t: any) => ({
        ...t,
        available: Math.max(0, t.quantity_total - t.quantity_sold),
      })),
    };
  });

// ───────────────────────── Host: tier management ─────────────────────────

const tierSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(200).optional().nullable(),
  price_cents: z.number().int().min(0).max(100000000),
  quantity_total: z.number().int().min(1).max(100000),
  active: z.boolean().default(true),
});

export const saveTicketSetup = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: {
    eventId: string;
    enabled: boolean;
    maxPerOrder?: number;
    tiers: Array<z.infer<typeof tierSchema>>;
  }) => {
    z.string().uuid().parse(d.eventId);
    z.array(tierSchema).max(MAX_TIERS).parse(d.tiers);
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: ev, error: evErr } = await supabase
      .from('events')
      .select('id, user_id')
      .eq('id', data.eventId)
      .maybeSingle();
    if (evErr) throw new Error(evErr.message);
    if (!ev || ev.user_id !== userId) throw new Error('Not your event');

    // Update event flags
    const { error: upErr } = await supabase
      .from('events')
      .update({
        ticketing_enabled: data.enabled,
        max_tickets_per_order: Math.max(1, Math.min(50, data.maxPerOrder ?? 10)),
      })
      .eq('id', data.eventId);
    if (upErr) throw new Error(upErr.message);

    if (!data.enabled) return { ok: true };

    // Load existing tiers
    const { data: existing } = await supabase
      .from('ticket_tiers')
      .select('id, quantity_sold')
      .eq('event_id', data.eventId);
    const existingMap = new Map<string, { quantity_sold: number }>(
      (existing ?? []).map((t: any) => [t.id, { quantity_sold: t.quantity_sold }]),
    );
    const incomingIds = new Set(data.tiers.filter((t) => t.id).map((t) => t.id!));

    // Upserts
    for (let i = 0; i < data.tiers.length; i++) {
      const t = data.tiers[i];
      if (t.id && existingMap.has(t.id)) {
        const sold = existingMap.get(t.id)!.quantity_sold;
        if (t.quantity_total < sold) {
          throw new Error(`Tier "${t.name}" capacity (${t.quantity_total}) can't be below ${sold} already sold.`);
        }
        const { error } = await supabase
          .from('ticket_tiers')
          .update({
            name: t.name,
            description: t.description ?? null,
            price_cents: t.price_cents,
            quantity_total: t.quantity_total,
            sort_order: i,
            active: t.active,
          })
          .eq('id', t.id)
          .eq('event_id', data.eventId);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('ticket_tiers').insert({
          event_id: data.eventId,
          name: t.name,
          description: t.description ?? null,
          price_cents: t.price_cents,
          quantity_total: t.quantity_total,
          sort_order: i,
          active: t.active,
        });
        if (error) throw new Error(error.message);
      }
    }

    // Deactivate removed tiers only if zero sold
    for (const [id, info] of existingMap.entries()) {
      if (incomingIds.has(id)) continue;
      if (info.quantity_sold > 0) {
        await supabase.from('ticket_tiers').update({ active: false }).eq('id', id);
      } else {
        await supabase.from('ticket_tiers').delete().eq('id', id);
      }
    }

    return { ok: true };
  });

export const getMyEventTicketSetup = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => {
    z.string().uuid().parse(d.eventId);
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: ev } = await supabase
      .from('events')
      .select('id, ticketing_enabled, max_tickets_per_order')
      .eq('id', data.eventId)
      .eq('user_id', userId)
      .maybeSingle();
    if (!ev) throw new Error('Not your event');
    const { data: tiers } = await supabase
      .from('ticket_tiers')
      .select('id, name, description, price_cents, quantity_total, quantity_sold, sort_order, active')
      .eq('event_id', data.eventId)
      .order('sort_order', { ascending: true });
    return { event: ev, tiers: tiers ?? [] };
  });

// ───────────────────────── Buyer: checkout ─────────────────────────

const checkoutSchema = z.object({
  eventId: z.string().uuid(),
  items: z
    .array(z.object({ tierId: z.string().uuid(), qty: z.number().int().min(1).max(50) }))
    .min(1)
    .max(MAX_TIERS),
  buyerName: z.string().trim().min(1).max(120),
  buyerEmail: z.string().email().max(200),
  returnUrl: z.string().url(),
  environment: z.enum(['sandbox', 'live']),
});

export const createTicketCheckout = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => checkoutSchema.parse(d))
  .handler(async ({ data }) => {
    const sb = getAdminClient();
    const { data: ev, error: evErr } = await sb
      .from('events')
      .select('id, name, user_id, status, ticketing_enabled, max_tickets_per_order, event_date')
      .eq('id', data.eventId)
      .maybeSingle();
    if (evErr || !ev) throw new Error('Event not found');
    if (ev.status !== 'live' || !ev.ticketing_enabled) throw new Error('Tickets are not on sale');

    // Validate tiers + inventory
    const tierIds = data.items.map((i) => i.tierId);
    const { data: tiers } = await sb
      .from('ticket_tiers')
      .select('id, name, price_cents, quantity_total, quantity_sold, active')
      .eq('event_id', data.eventId)
      .in('id', tierIds);
    if (!tiers || tiers.length !== tierIds.length) throw new Error('Invalid tier selection');

    let subtotalCents = 0;
    let ticketCount = 0;
    const lineDescriptions: Array<{ name: string; qty: number; unit_amount: number }> = [];
    for (const it of data.items) {
      const tier = tiers.find((t: any) => t.id === it.tierId)!;
      if (!tier.active) throw new Error(`Tier "${tier.name}" is no longer available`);
      const remaining = tier.quantity_total - tier.quantity_sold;
      if (it.qty > remaining) throw new Error(`Only ${remaining} left of "${tier.name}"`);
      subtotalCents += tier.price_cents * it.qty;
      ticketCount += it.qty;
      lineDescriptions.push({ name: tier.name, qty: it.qty, unit_amount: tier.price_cents });
    }
    if (ticketCount > (ev.max_tickets_per_order ?? 10)) {
      throw new Error(`Max ${ev.max_tickets_per_order ?? 10} tickets per order`);
    }
    if (subtotalCents === 0) throw new Error('Subtotal cannot be zero for now (free tickets unsupported)');

    // Determine host plan for fee rate
    const { data: planRow } = await sb
      .from('member_plans')
      .select('plan')
      .eq('user_id', ev.user_id)
      .maybeSingle();
    const plan = ((planRow?.plan as 'free' | 'pro' | 'industry') ?? 'free');
    const bps = FEE_RATE_BPS[plan];
    const pctFee = Math.round((subtotalCents * bps) / 10000);
    const flatFee = FLAT_FEE_CENTS * ticketCount;
    const feeCents = pctFee + flatFee;
    const totalCents = subtotalCents + feeCents;
    const hostPayoutCents = subtotalCents;

    // Insert pending order
    const { data: order, error: orderErr } = await sb
      .from('ticket_orders')
      .insert({
        event_id: ev.id,
        host_user_id: ev.user_id,
        buyer_email: data.buyerEmail,
        buyer_name: data.buyerName,
        subtotal_cents: subtotalCents,
        fee_cents: feeCents,
        total_cents: totalCents,
        host_payout_cents: hostPayoutCents,
        fee_rate_bps: bps,
        flat_fee_cents: FLAT_FEE_CENTS,
        ticket_count: ticketCount,
        status: 'pending',
        environment: data.environment,
      })
      .select('id')
      .single();
    if (orderErr || !order) throw new Error(orderErr?.message ?? 'Could not create order');

    // Stripe session with price_data per tier + a single service fee line
    const stripe = createStripeClient(data.environment);
    const line_items: any[] = lineDescriptions.map((l) => ({
      quantity: l.qty,
      price_data: {
        currency: 'usd',
        unit_amount: l.unit_amount,
        product_data: { name: `${ev.name} — ${l.name}` },
      },
    }));
    line_items.push({
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: feeCents,
        product_data: { name: 'Lakou Music service fee' },
      },
    });

    const session = await stripe.checkout.sessions.create({
      line_items,
      mode: 'payment',
      ui_mode: 'embedded_page',
      return_url: data.returnUrl,
      customer_email: data.buyerEmail,
      payment_intent_data: { description: `Tickets — ${ev.name}` },
      metadata: {
        kind: 'ticket_order',
        order_id: order.id,
        event_id: ev.id,
        host_user_id: ev.user_id,
        items: JSON.stringify(data.items),
      },
    } as any).catch((e: any) => {
      console.error('[stripe.createTicketCheckout] failed', { eventId: ev.id, env: data.environment, msg: e?.message, code: e?.code, type: e?.type });
      throw e;
    });

    await sb
      .from('ticket_orders')
      .update({ stripe_session_id: session.id })
      .eq('id', order.id);

    return { clientSecret: session.client_secret, orderId: order.id };
  });

// ───────────────────────── Buyer: lookup tickets ─────────────────────────

export const getOrderConfirmation = createServerFn({ method: 'GET' })
  .inputValidator((d: { sessionId: string }) => {
    z.string().min(1).max(300).parse(d.sessionId);
    return d;
  })
  .handler(async ({ data }) => {
    const sb = getAdminClient();
    const { data: order } = await sb
      .from('ticket_orders')
      .select('id, status, buyer_email, buyer_name, ticket_count, total_cents, event_id')
      .eq('stripe_session_id', data.sessionId)
      .maybeSingle();
    if (!order) return null;
    const { data: ev } = await sb
      .from('events')
      .select('name, event_date, venue, city')
      .eq('id', order.event_id)
      .maybeSingle();
    return { order, event: ev };
  });

// ───────────────────────── Host: dashboard ─────────────────────────

export const getMyHostSummary = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: events } = await supabase
      .from('events')
      .select('id, name, event_date, status, ticketing_enabled, flyer_url, venue, city')
      .eq('user_id', userId)
      .order('event_date', { ascending: false });

    const { data: balances } = await supabase
      .from('host_balances')
      .select('event_id, balance_cents, paid_out_cents, gross_sales_cents, refunds_cents, fees_collected_cents, payout_status, expected_payout_at, on_hold_reason, last_payout_at')
      .eq('user_id', userId);

    const eventIds = (events ?? []).map((e: any) => e.id);
    const { data: tixCounts } = eventIds.length
      ? await supabase.from('tickets').select('event_id').in('event_id', eventIds)
      : { data: [] as any[] };
    const soldByEvent = new Map<string, number>();
    for (const t of tixCounts ?? []) {
      soldByEvent.set(t.event_id, (soldByEvent.get(t.event_id) ?? 0) + 1);
    }

    const balMap = new Map((balances ?? []).map((b: any) => [b.event_id, b]));
    return (events ?? []).map((e: any) => {
      const b: any = balMap.get(e.id);
      return {
        ...e,
        balance_cents: (b?.balance_cents as number) ?? 0,
        paid_out_cents: (b?.paid_out_cents as number) ?? 0,
        gross_sales_cents: (b?.gross_sales_cents as number) ?? 0,
        refunds_cents: (b?.refunds_cents as number) ?? 0,
        fees_collected_cents: (b?.fees_collected_cents as number) ?? 0,
        payout_status: (b?.payout_status as string) ?? 'pending',
        expected_payout_at: b?.expected_payout_at ?? (e.event_date ? new Date(new Date(e.event_date).getTime() + 7 * 86400000).toISOString() : null),
        on_hold_reason: b?.on_hold_reason ?? null,
        last_payout_at: b?.last_payout_at ?? null,
        tickets_sold: soldByEvent.get(e.id) ?? 0,
      };
    });
  });

export const getMyPayoutHistory = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: payouts } = await supabase
      .from('payouts')
      .select('id, event_id, amount_cents, method, reference, paid_at, notes')
      .eq('user_id', userId)
      .order('paid_at', { ascending: false })
      .limit(200);
    const eventIds = Array.from(new Set((payouts ?? []).map((p: any) => p.event_id).filter(Boolean)));
    const { data: events } = eventIds.length
      ? await supabase.from('events').select('id, name').in('id', eventIds)
      : { data: [] as any[] };
    const evMap = new Map((events ?? []).map((e: any) => [e.id, e]));
    return (payouts ?? []).map((p: any) => ({ ...p, event_name: evMap.get(p.event_id)?.name ?? '—' }));
  });

export const getEventAttendees = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { eventId: string }) => {
    z.string().uuid().parse(d.eventId);
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: ev } = await supabase
      .from('events')
      .select('id, user_id')
      .eq('id', data.eventId)
      .maybeSingle();
    if (!ev || ev.user_id !== userId) throw new Error('Not your event');

    const { data: tickets } = await supabase
      .from('tickets')
      .select('id, holder_name, checked_in_at, created_at, tier_id, order_id')
      .eq('event_id', data.eventId)
      .order('created_at', { ascending: false });

    const orderIds = Array.from(new Set((tickets ?? []).map((t: any) => t.order_id)));
    const tierIds = Array.from(new Set((tickets ?? []).map((t: any) => t.tier_id)));
    const [{ data: orders }, { data: tiers }] = await Promise.all([
      orderIds.length
        ? supabase.from('ticket_orders').select('id, buyer_name, buyer_email').in('id', orderIds)
        : Promise.resolve({ data: [] as any[] }),
      tierIds.length
        ? supabase.from('ticket_tiers').select('id, name, price_cents').in('id', tierIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);
    const orderMap = new Map((orders ?? []).map((o: any) => [o.id, o]));
    const tierMap = new Map((tiers ?? []).map((t: any) => [t.id, t]));

    return (tickets ?? []).map((t: any) => ({
      ticket_id: t.id,
      holder_name: t.holder_name,
      checked_in_at: t.checked_in_at,
      created_at: t.created_at,
      tier_name: tierMap.get(t.tier_id)?.name ?? 'Ticket',
      price_cents: tierMap.get(t.tier_id)?.price_cents ?? 0,
      buyer_name: orderMap.get(t.order_id)?.buyer_name ?? '',
      buyer_email: orderMap.get(t.order_id)?.buyer_email ?? '',
    }));
  });

// ───────────────────────── Scanner ─────────────────────────

export const checkInTicket = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { qrToken: string; eventId: string }) => {
    z.object({
      qrToken: z.string().min(8).max(128).regex(/^[a-f0-9-]+$/i),
      eventId: z.string().uuid(),
    }).parse(d);
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: ev } = await supabase
      .from('events')
      .select('id, user_id, name')
      .eq('id', data.eventId)
      .maybeSingle();
    if (!ev || ev.user_id !== userId) throw new Error('Not your event');

    const { data: ticket } = await supabase
      .from('tickets')
      .select('id, event_id, holder_name, checked_in_at, order_id, tier_id')
      .eq('qr_token', data.qrToken)
      .maybeSingle();
    if (!ticket) return { status: 'invalid' as const };
    if (ticket.event_id !== data.eventId) return { status: 'wrong_event' as const };

    if (ticket.checked_in_at) {
      const { data: orderRow } = await supabase
        .from('ticket_orders').select('buyer_name').eq('id', ticket.order_id).maybeSingle();
      const { data: tierRow } = await supabase
        .from('ticket_tiers').select('name').eq('id', ticket.tier_id).maybeSingle();
      return {
        status: 'already_in' as const,
        holder_name: ticket.holder_name ?? orderRow?.buyer_name ?? '',
        tier_name: tierRow?.name ?? '',
        checked_in_at: ticket.checked_in_at,
      };
    }

    const { error: upErr } = await supabase
      .from('tickets')
      .update({ checked_in_at: new Date().toISOString(), checked_in_by: userId })
      .eq('id', ticket.id);
    if (upErr) throw new Error(upErr.message);

    const { data: orderRow } = await supabase
      .from('ticket_orders').select('buyer_name').eq('id', ticket.order_id).maybeSingle();
    const { data: tierRow } = await supabase
      .from('ticket_tiers').select('name').eq('id', ticket.tier_id).maybeSingle();
    return {
      status: 'ok' as const,
      holder_name: ticket.holder_name ?? orderRow?.buyer_name ?? '',
      tier_name: tierRow?.name ?? '',
    };
  });

// ───────────────────────── Admin payouts ─────────────────────────

async function assertAdmin() {
  const { getCookie } = await import('@tanstack/react-start/server');
  const { verifyAdminToken, ADMIN_COOKIE_NAME } = await import('@/lib/admin-session.server');
  if (!verifyAdminToken(getCookie(ADMIN_COOKIE_NAME))) {
    throw new Error('Admin auth required');
  }
}

export const adminListHostsWithBalance = createServerFn({ method: 'GET' })
  .inputValidator((d: { includePaid?: boolean } | undefined) => d ?? {})
  .handler(async ({ data }) => {
    await assertAdmin();
    const sb = getAdminClient();
    let q = sb
      .from('host_balances')
      .select('user_id, event_id, balance_cents, paid_out_cents, gross_sales_cents, refunds_cents, fees_collected_cents, payout_status, expected_payout_at, on_hold_reason, last_payout_at, updated_at');
    if (!data?.includePaid) q = q.gt('balance_cents', 0);
    const { data: balances } = await q.order('expected_payout_at', { ascending: true, nullsFirst: false });

    const eventIds = Array.from(new Set((balances ?? []).map((b: any) => b.event_id)));
    const userIds = Array.from(new Set((balances ?? []).map((b: any) => b.user_id)));
    const [{ data: events }, { data: submissions }] = await Promise.all([
      eventIds.length
        ? sb.from('events').select('id, name, host_name, host_email, event_date').in('id', eventIds)
        : Promise.resolve({ data: [] as any[] }),
      userIds.length
        ? sb.from('submissions').select('user_id, name, email').in('user_id', userIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);
    const evMap = new Map((events ?? []).map((e: any) => [e.id, e]));
    const subMap = new Map((submissions ?? []).map((s: any) => [s.user_id, s]));
    return (balances ?? []).map((b: any) => ({
      ...b,
      event: evMap.get(b.event_id),
      member: subMap.get(b.user_id),
    }));
  });

export const adminSetPayoutStatus = createServerFn({ method: 'POST' })
  .inputValidator((d: { userId: string; eventId: string; status: 'pending' | 'on_hold'; reason?: string }) => {
    z.object({
      userId: z.string().uuid(),
      eventId: z.string().uuid(),
      status: z.enum(['pending', 'on_hold']),
      reason: z.string().max(500).optional(),
    }).parse(d);
    return d;
  })
  .handler(async ({ data }) => {
    await assertAdmin();
    const sb = getAdminClient();
    const { error } = await sb
      .from('host_balances')
      .update({
        payout_status: data.status,
        on_hold_reason: data.status === 'on_hold' ? (data.reason ?? null) : null,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', data.userId)
      .eq('event_id', data.eventId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminRecordPayout = createServerFn({ method: 'POST' })
  .inputValidator((d: {
    userId: string;
    eventId: string;
    amountCents: number;
    method: string;
    reference?: string;
    notes?: string;
    paidAt?: string;
  }) => {
    z.object({
      userId: z.string().uuid(),
      eventId: z.string().uuid(),
      amountCents: z.number().int().min(1),
      method: z.enum(['zelle', 'bank', 'paypal', 'cashapp', 'venmo', 'other']),
      reference: z.string().max(200).optional(),
      notes: z.string().max(1000).optional(),
      paidAt: z.string().datetime().optional(),
    }).parse(d);
    return d;
  })
  .handler(async ({ data }) => {
    await assertAdmin();
    const sb = getAdminClient();
    const { data: balance } = await sb
      .from('host_balances')
      .select('id, balance_cents, paid_out_cents')
      .eq('user_id', data.userId)
      .eq('event_id', data.eventId)
      .maybeSingle();
    if (!balance) throw new Error('Balance not found');
    if (data.amountCents > balance.balance_cents) {
      throw new Error('Payout exceeds current balance');
    }
    const paidAtIso = data.paidAt ?? new Date().toISOString();
    const { error: pErr } = await sb.from('payouts').insert({
      user_id: data.userId,
      event_id: data.eventId,
      amount_cents: data.amountCents,
      method: data.method,
      reference: data.reference,
      notes: data.notes,
      paid_at: paidAtIso,
    });
    if (pErr) throw new Error(pErr.message);
    const newBalance = balance.balance_cents - data.amountCents;
    await sb
      .from('host_balances')
      .update({
        balance_cents: newBalance,
        paid_out_cents: balance.paid_out_cents + data.amountCents,
        last_payout_at: paidAtIso,
        payout_status: newBalance === 0 ? 'paid' : 'pending',
        on_hold_reason: null,
      })
      .eq('id', balance.id);
    return { ok: true };
  });

export const adminListPayouts = createServerFn({ method: 'GET' })
  .handler(async () => {
    await assertAdmin();
    const sb = getAdminClient();
    const { data } = await sb
      .from('payouts')
      .select('id, user_id, event_id, amount_cents, method, reference, paid_at, notes')
      .order('paid_at', { ascending: false })
      .limit(500);
    const eventIds = Array.from(new Set((data ?? []).map((p: any) => p.event_id).filter(Boolean)));
    const userIds = Array.from(new Set((data ?? []).map((p: any) => p.user_id).filter(Boolean)));
    const [{ data: events }, { data: submissions }] = await Promise.all([
      eventIds.length ? sb.from('events').select('id, name').in('id', eventIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length ? sb.from('submissions').select('user_id, name, email').in('user_id', userIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const evMap = new Map((events ?? []).map((e: any) => [e.id, e]));
    const subMap = new Map((submissions ?? []).map((s: any) => [s.user_id, s]));
    return (data ?? []).map((p: any) => ({
      ...p,
      event_name: evMap.get(p.event_id)?.name ?? '—',
      host_name: subMap.get(p.user_id)?.name ?? '',
      host_email: subMap.get(p.user_id)?.email ?? '',
    }));
  });

// ───────────────────────── Buyer account: claim + my tickets ─────────────────────────

/**
 * Link any past `ticket_orders` purchased with the current user's email
 * (but without a buyer_user_id) to their new account. Safe to call repeatedly.
 */
export const claimMyTickets = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, claims } = context as any;
    const email = (claims?.email as string | undefined)?.toLowerCase();
    if (!email) return { claimed: 0 };
    const sb = getAdminClient();
    const { data: updated } = await sb
      .from('ticket_orders')
      .update({ buyer_user_id: userId })
      .ilike('buyer_email', email)
      .is('buyer_user_id', null)
      .select('id');
    return { claimed: updated?.length ?? 0 };
  });

export const getMyTickets = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, claims } = context as any;
    const sb = getAdminClient();
    const email = (claims?.email as string | undefined)?.toLowerCase();

    // Best-effort auto-claim so newly created accounts see prior purchases.
    if (email) {
      await sb
        .from('ticket_orders')
        .update({ buyer_user_id: userId })
        .ilike('buyer_email', email)
        .is('buyer_user_id', null);
    }

    const { data: orders } = await sb
      .from('ticket_orders')
      .select('id, event_id, buyer_email, ticket_count, total_cents, paid_at, status')
      .eq('buyer_user_id', userId)
      .eq('status', 'paid')
      .order('paid_at', { ascending: false });

    if (!orders || orders.length === 0) return [];

    const orderIds = orders.map((o: any) => o.id);
    const eventIds = Array.from(new Set(orders.map((o: any) => o.event_id)));

    const [{ data: tickets }, { data: events }, { data: refunds }] = await Promise.all([
      sb.from('tickets')
        .select('id, order_id, event_id, tier_id, qr_token, holder_name, checked_in_at')
        .in('order_id', orderIds),
      sb.from('events')
        .select('id, name, event_date, venue, city, country, flyer_url')
        .in('id', eventIds),
      sb.from('ticket_refund_requests')
        .select('ticket_id, status')
        .eq('user_id', userId),
    ]);

    const tierIds = Array.from(new Set((tickets ?? []).map((t: any) => t.tier_id)));
    const { data: tiers } = tierIds.length
      ? await sb.from('ticket_tiers').select('id, name, price_cents').in('id', tierIds)
      : { data: [] as any[] };

    const evMap = new Map((events ?? []).map((e: any) => [e.id, e]));
    const tierMap = new Map((tiers ?? []).map((t: any) => [t.id, t]));
    const refundMap = new Map((refunds ?? []).map((r: any) => [r.ticket_id, r.status]));

    const QRCode: any = await import('qrcode');
    const result: any[] = [];
    for (const o of orders) {
      const ev = evMap.get(o.event_id);
      const orderTickets = (tickets ?? []).filter((t: any) => t.order_id === o.id);
      const withQr: any[] = [];
      for (const t of orderTickets) {
        const qrDataUrl = await QRCode.toDataURL(t.qr_token, {
          margin: 1,
          width: 320,
          color: { dark: '#0a0a0a', light: '#ffffff' },
        });
        withQr.push({
          id: t.id,
          tier_name: tierMap.get(t.tier_id)?.name ?? 'Ticket',
          holder_name: t.holder_name,
          checked_in_at: t.checked_in_at,
          qr_data_url: qrDataUrl,
          refund_status: refundMap.get(t.id) ?? null,
        });
      }
      result.push({
        order_id: o.id,
        purchased_at: o.paid_at,
        total_cents: o.total_cents,
        event: ev ? {
          id: ev.id,
          name: ev.name,
          event_date: ev.event_date,
          venue: ev.venue,
          city: ev.city,
          country: ev.country,
          flyer_url: ev.flyer_url,
        } : null,
        tickets: withQr,
      });
    }
    return result;
  });

export const requestTicketRefund = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { ticketId: string; reason: string }) => {
    z.object({
      ticketId: z.string().uuid(),
      reason: z.string().trim().min(5).max(1000),
    }).parse(d);
    return d;
  })
  .handler(async ({ data, context }) => {
    const { userId, claims } = context as any;
    const sb = getAdminClient();
    const { data: ticket } = await sb
      .from('tickets')
      .select('id, order_id, event_id')
      .eq('id', data.ticketId)
      .maybeSingle();
    if (!ticket) throw new Error('Ticket not found');
    const { data: order } = await sb
      .from('ticket_orders')
      .select('id, buyer_user_id, buyer_email')
      .eq('id', ticket.order_id)
      .maybeSingle();
    if (!order || order.buyer_user_id !== userId) throw new Error('Not your ticket');

    const { data: existing } = await sb
      .from('ticket_refund_requests')
      .select('id')
      .eq('ticket_id', data.ticketId)
      .in('status', ['pending', 'approved'])
      .maybeSingle();
    if (existing) throw new Error('A refund request is already on file for this ticket.');

    const { error } = await sb.from('ticket_refund_requests').insert({
      ticket_id: data.ticketId,
      order_id: order.id,
      event_id: ticket.event_id,
      user_id: userId,
      buyer_email: order.buyer_email ?? (claims?.email ?? ''),
      reason: data.reason,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

