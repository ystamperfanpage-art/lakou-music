import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

const slugRegex = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

// ───────── Owner: read own profile ─────────
export const getMyOrganizerProfile = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    // Use admin client so owners can read payout fields (column SELECT is revoked from authenticated role).
    const { data, error } = await supabaseAdmin
      .from('organizer_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

// ───────── Owner: upsert profile ─────────
const upsertSchema = z.object({
  slug: z.string().min(3).max(40).regex(slugRegex, 'Lowercase letters, numbers and dashes only'),
  display_name: z.string().min(1).max(80),
  bio: z.string().max(1000).optional().nullable(),
  photo_url: z.string().url().max(500).optional().nullable(),
  website: z.string().url().max(300).optional().nullable(),
  instagram: z.string().max(80).optional().nullable(),
  is_public: z.boolean(),
  preferred_payout_method: z.enum(['zelle', 'paypal', 'cashapp', 'bank']).optional().nullable(),
  payout_handle: z.string().max(120).optional().nullable(),
});

export const upsertMyOrganizerProfile = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: z.infer<typeof upsertSchema>) => upsertSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // ensure slug is unique (excluding own row)
    const { data: clash } = await supabase
      .from('organizer_profiles')
      .select('user_id')
      .eq('slug', data.slug)
      .maybeSingle();
    if (clash && clash.user_id !== userId) {
      throw new Error('That URL is already taken. Try another.');
    }

    // Use admin client for the upsert + returning row so the .select('*') includes payout fields.
    const { data: row, error } = await supabaseAdmin
      .from('organizer_profiles')
      .upsert(
        {
          user_id: userId,
          slug: data.slug,
          display_name: data.display_name,
          bio: data.bio ?? null,
          photo_url: data.photo_url ?? null,
          website: data.website ?? null,
          instagram: data.instagram ?? null,
          is_public: data.is_public,
          preferred_payout_method: data.preferred_payout_method ?? null,
          payout_handle: data.payout_handle ?? null,
        },
        { onConflict: 'user_id' },
      )
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

// ───────── Owner: aggregate stats ─────────
export const getMyOrganizerStats = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const [eventsRes, balancesRes, payoutsRes] = await Promise.all([
      supabase
        .from('events')
        .select('id, name, event_date, status, ticketing_enabled, flyer_url, venue, city, country')
        .eq('user_id', userId)
        .order('event_date', { ascending: false }),
      supabase
        .from('host_balances')
        .select('event_id, balance_cents, paid_out_cents, gross_sales_cents, refunds_cents, fees_collected_cents')
        .eq('user_id', userId),
      supabase
        .from('payouts')
        .select('id, event_id, amount_cents, method, reference, paid_at, notes')
        .eq('user_id', userId)
        .order('paid_at', { ascending: false }),
    ]);

    const events = (eventsRes.data ?? []) as any[];
    const balances = (balancesRes.data ?? []) as any[];
    const payouts = (payoutsRes.data ?? []) as any[];

    const eventIds = events.map((e) => e.id);
    const ticketCounts = eventIds.length
      ? await supabase.from('tickets').select('event_id').in('event_id', eventIds)
      : { data: [] as any[] };
    const soldByEvent = new Map<string, number>();
    for (const t of ticketCounts.data ?? []) {
      soldByEvent.set(t.event_id, (soldByEvent.get(t.event_id) ?? 0) + 1);
    }

    const balMap = new Map(balances.map((b) => [b.event_id, b]));
    const enriched = events.map((e) => {
      const b: any = balMap.get(e.id) ?? {};
      return {
        ...e,
        tickets_sold: soldByEvent.get(e.id) ?? 0,
        gross_sales_cents: (b.gross_sales_cents as number) ?? 0,
        balance_cents: (b.balance_cents as number) ?? 0,
        paid_out_cents: (b.paid_out_cents as number) ?? 0,
        refunds_cents: (b.refunds_cents as number) ?? 0,
        fees_collected_cents: (b.fees_collected_cents as number) ?? 0,
      };
    });

    const now = Date.now();
    const upcoming = enriched
      .filter((e) => new Date(e.event_date).getTime() >= now && e.status === 'live')
      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
    const past = enriched
      .filter((e) => new Date(e.event_date).getTime() < now)
      .sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());

    const totals = enriched.reduce(
      (acc, e) => {
        acc.tickets += e.tickets_sold;
        acc.gross += e.gross_sales_cents;
        acc.fees += e.fees_collected_cents;
        acc.paid += e.paid_out_cents;
        acc.balance += e.balance_cents;
        return acc;
      },
      { tickets: 0, gross: 0, fees: 0, paid: 0, balance: 0 },
    );

    const eventsWithTickets = enriched.filter((e) => e.tickets_sold > 0);
    const avgTicketCents = eventsWithTickets.length
      ? Math.round(
          eventsWithTickets.reduce((a, e) => a + (e.gross_sales_cents / e.tickets_sold), 0) /
            eventsWithTickets.length,
        )
      : 0;

    const best = enriched.reduce<typeof enriched[number] | null>(
      (acc, e) => (acc && acc.tickets_sold >= e.tickets_sold ? acc : e),
      null,
    );

    return {
      totals: {
        events: enriched.length,
        tickets_sold: totals.tickets,
        gross_cents: totals.gross,
        fees_cents: totals.fees,
        paid_cents: totals.paid,
        balance_cents: totals.balance,
        avg_ticket_cents: avgTicketCents,
      },
      best_event: best,
      upcoming,
      past,
      payouts,
    };
  });

// ───────── Public: organizer page by slug ─────────
export const getPublicOrganizerProfile = createServerFn({ method: 'GET' })
  .inputValidator((d: { slug: string }) => {
    z.string().min(3).max(40).regex(slugRegex).parse(d.slug);
    return d;
  })
  .handler(async ({ data }) => {
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!);

    const { data: profile, error } = await sb
      .from('organizer_profiles')
      .select('slug, display_name, bio, photo_url, website, instagram, user_id')
      .eq('slug', data.slug)
      .eq('is_public', true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!profile) return null;

    const { data: events } = await sb
      .from('events')
      .select('id, name, event_type, event_date, venue, city, country, flyer_url, ticketing_enabled, location_type')
      .eq('user_id', profile.user_id)
      .eq('status', 'live')
      .gte('event_date', new Date().toISOString())
      .order('event_date', { ascending: true })
      .limit(50);

    // strip user_id before returning
    const { user_id: _drop, ...publicProfile } = profile as any;
    return { profile: publicProfile, events: events ?? [] };
  });

export { slugify };
