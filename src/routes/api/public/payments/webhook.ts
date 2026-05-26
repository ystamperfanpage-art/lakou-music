import { createFileRoute } from '@tanstack/react-router';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { type StripeEnv, createStripeClient, verifyWebhook } from '@/lib/stripe.server';

function db() {
  return supabaseAdmin;
}

function resolvePriceId(item: any): string {
  return item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
}

async function handleSubscriptionCreated(subscription: any, env: StripeEnv) {
  const userId = subscription.metadata?.userId;
  if (!userId) {
    console.error('No userId in subscription metadata');
    return;
  }
  const item = subscription.items?.data?.[0];
  const priceId = resolvePriceId(item);
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await db()
    .from('subscriptions')
    .upsert(
      {
        user_id: userId,
        stripe_subscription_id: subscription.id,
        stripe_customer_id: subscription.customer,
        product_id: productId,
        price_id: priceId,
        status: subscription.status,
        current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
        current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
        cancel_at_period_end: subscription.cancel_at_period_end || false,
        environment: env,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'stripe_subscription_id' },
    );
}

async function handleSubscriptionUpdated(subscription: any, env: StripeEnv) {
  const item = subscription.items?.data?.[0];
  const priceId = resolvePriceId(item);
  const productId = item?.price?.product;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;

  await db()
    .from('subscriptions')
    .update({
      status: subscription.status,
      product_id: productId,
      price_id: priceId,
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      updated_at: new Date().toISOString(),
    })
    .eq('stripe_subscription_id', subscription.id)
    .eq('environment', env);
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  await db()
    .from('subscriptions')
    .update({
      status: 'canceled',
      cancel_at_period_end: true,
      updated_at: new Date().toISOString(),
    })
    .eq('stripe_subscription_id', subscription.id)
    .eq('environment', env);
}

async function activateProfileBoost(userId: string, days: number) {
  const { data: existing } = await db()
    .from('submissions')
    .select('id, boosted_until, user_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const base =
    existing?.boosted_until && new Date(existing.boosted_until) > new Date()
      ? new Date(existing.boosted_until)
      : new Date();
  base.setUTCDate(base.getUTCDate() + days);
  const newUntil = base.toISOString();
  if (existing?.id) {
    await db().from('submissions').update({ boosted_until: newUntil }).eq('id', existing.id);
  }
}

async function markVerified(userId: string) {
  await db().from('submissions').update({ verified: true }).eq('user_id', userId);
}

async function publishJob(jobId: string, sessionId: string) {
  await db()
    .from('job_postings')
    .update({ status: 'active', stripe_session_id: sessionId })
    .eq('id', jobId);

  // Notify admin of paid job posting.
  try {
    const { data: job } = await db()
      .from('job_postings')
      .select('title, category, budget, location, poster_name, poster_email, urgent')
      .eq('id', jobId)
      .maybeSingle();
    if (job) {
      const { notifyAdminOfSubmission } = await import('@/lib/email/notify-admin.server');
      await notifyAdminOfSubmission({
        kind: 'job posting',
        title: job.title as string,
        submittedBy: job.poster_name as string,
        email: job.poster_email as string,
        idempotencyKey: `job-admin-${jobId}`,
        facts: [
          { label: 'Category', value: (job.category as string) || '—' },
          { label: 'Budget', value: (job.budget as string) || '—' },
          { label: 'Location', value: (job.location as string) || '—' },
          { label: 'Urgent', value: job.urgent ? 'Yes' : 'No' },
        ],
      });
    }
  } catch (e) {
    console.error('job admin notify failed', e);
  }
}

async function queueNewsletterFeature(userId: string, sessionId: string) {
  await db().from('newsletter_features').insert({
    user_id: userId,
    stripe_session_id: sessionId,
  });
}

async function recordPurchase(opts: {
  userId: string;
  kind: string;
  session: any;
  env: StripeEnv;
  priceId?: string;
  expiresAt?: string;
}) {
  await db()
    .from('purchases')
    .upsert(
      {
        user_id: opts.userId,
        kind: opts.kind,
        stripe_session_id: opts.session.id,
        stripe_customer_id: opts.session.customer,
        price_id: opts.priceId,
        amount: opts.session.amount_total,
        currency: opts.session.currency,
        status: 'paid',
        metadata: opts.session.metadata ?? {},
        expires_at: opts.expiresAt,
        environment: opts.env,
      },
      { onConflict: 'stripe_session_id' },
    );
}

async function fulfillTicketOrder(session: any, env: StripeEnv) {
  const orderId = session.metadata?.order_id;
  if (!orderId) {
    console.error('ticket_order missing order_id metadata');
    return;
  }
  const { data: order } = await db()
    .from('ticket_orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (!order) {
    console.error('ticket_order: order not found', orderId);
    return;
  }
  if (order.status === 'paid') return; // idempotent

  let items: Array<{ tierId: string; qty: number }> = [];
  try {
    items = JSON.parse(session.metadata?.items ?? '[]');
  } catch {}
  if (!items.length) {
    console.error('ticket_order: no items in metadata');
    return;
  }

  // Generate tickets
  const ticketsToInsert: any[] = [];
  for (const it of items) {
    for (let i = 0; i < it.qty; i++) {
      const qrToken = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
      ticketsToInsert.push({
        order_id: order.id,
        event_id: order.event_id,
        tier_id: it.tierId,
        host_user_id: order.host_user_id,
        qr_token: qrToken,
      });
    }
  }
  const { data: insertedTickets, error: tixErr } = await db()
    .from('tickets')
    .insert(ticketsToInsert)
    .select('id, qr_token, tier_id');
  if (tixErr) {
    console.error('ticket insert failed', tixErr);
    return;
  }

  // Increment tier quantity_sold
  for (const it of items) {
    const { data: tierRow } = await db()
      .from('ticket_tiers').select('quantity_sold').eq('id', it.tierId).maybeSingle();
    if (tierRow) {
      await db()
        .from('ticket_tiers')
        .update({ quantity_sold: (tierRow.quantity_sold as number) + it.qty })
        .eq('id', it.tierId);
    }
  }

  // Mark order paid
  await db()
    .from('ticket_orders')
    .update({ status: 'paid', paid_at: new Date().toISOString(), buyer_user_id: null })
    .eq('id', order.id);

  // Credit host balance
  const { data: bal } = await db()
    .from('host_balances')
    .select('id, balance_cents, gross_sales_cents, fees_collected_cents')
    .eq('user_id', order.host_user_id)
    .eq('event_id', order.event_id)
    .maybeSingle();
  // Resolve expected payout date = event_date + 7 days
  const { data: evDateRow } = await db()
    .from('events').select('event_date').eq('id', order.event_id).maybeSingle();
  const expectedPayoutAt = evDateRow?.event_date
    ? new Date(new Date(evDateRow.event_date as string).getTime() + 7 * 86400000).toISOString()
    : null;
  if (bal) {
    await db()
      .from('host_balances')
      .update({
        balance_cents: (bal.balance_cents as number) + (order.host_payout_cents as number),
        gross_sales_cents: (bal.gross_sales_cents as number) + (order.host_payout_cents as number),
        fees_collected_cents: (bal.fees_collected_cents as number) + (order.fee_cents as number),
        expected_payout_at: expectedPayoutAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', bal.id);
  } else {
    await db().from('host_balances').insert({
      user_id: order.host_user_id,
      event_id: order.event_id,
      balance_cents: order.host_payout_cents,
      gross_sales_cents: order.host_payout_cents,
      fees_collected_cents: order.fee_cents,
      expected_payout_at: expectedPayoutAt,
    });
  }

  // Load event + host for emails
  const { data: ev } = await db()
    .from('events')
    .select('name, event_date, venue, city, host_name, host_email')
    .eq('id', order.event_id)
    .maybeSingle();

  // Generate QR codes (data URLs) and send emails
  try {
    const { enqueueTransactionalEmail } = await import('@/lib/email/enqueue.server');
    const QRCode: any = await import('qrcode');
    const ticketsWithQR = await Promise.all(
      (insertedTickets ?? []).map(async (t: any, i: number) => {
        const { data: tier } = await db()
          .from('ticket_tiers').select('name').eq('id', t.tier_id).maybeSingle();
        const qr_data_url = await (QRCode.default ?? QRCode).toDataURL(t.qr_token, {
          margin: 1,
          color: { dark: '#0a0a0a', light: '#ffffff' },
          width: 256,
        });
        return {
          qr_data_url,
          qr_token: t.qr_token,
          tier_name: (tier?.name as string) ?? `Ticket ${i + 1}`,
        };
      }),
    );

    const totalDisplay = `$${((order.total_cents as number) / 100).toFixed(2)}`;
    const payoutDisplay = `$${((order.host_payout_cents as number) / 100).toFixed(2)}`;

    await Promise.allSettled([
      enqueueTransactionalEmail({
        templateName: 'ticket-confirmation',
        recipientEmail: order.buyer_email as string,
        idempotencyKey: `ticket-confirmation-${order.id}`,
        templateData: {
          buyerName: order.buyer_name,
          eventName: ev?.name,
          eventDate: ev?.event_date,
          venue: ev?.venue,
          city: ev?.city,
          ticketCount: order.ticket_count,
          totalDisplay,
          tickets: ticketsWithQR,
        },
      }),
      ev?.host_email
        ? enqueueTransactionalEmail({
            templateName: 'ticket-host-sale',
            recipientEmail: ev.host_email as string,
            idempotencyKey: `ticket-host-sale-${order.id}`,
            templateData: {
              hostName: ev.host_name,
              eventName: ev.name,
              ticketCount: order.ticket_count,
              totalDisplay,
              payoutDisplay,
              buyerName: order.buyer_name,
              grossDisplay: `$${(((bal?.balance_cents as number) ?? 0) / 100 + (order.host_payout_cents as number) / 100).toFixed(2)}`,
            },
          })
        : Promise.resolve(),
    ]);
  } catch (e) {
    console.error('ticket emails failed', e);
  }
}

async function handleCheckoutCompleted(session: any, env: StripeEnv) {
  if (session.payment_status !== 'paid' && session.status !== 'complete') return;
  const kind = session.metadata?.kind;
  if (kind === 'ticket_order') {
    await fulfillTicketOrder(session, env);
    return;
  }
  const userId = session.metadata?.userId;
  if (!userId || !kind || kind === 'subscription') return; // subscriptions go via customer.subscription.*



  // Look up the line item / price for richer recording
  let priceId: string | undefined;
  try {
    const stripe = createStripeClient(env);
    const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
    priceId = items.data[0]?.price?.lookup_key ?? items.data[0]?.price?.id ?? undefined;
  } catch (e) {
    console.error('Could not list line items', e);
  }

  switch (kind) {
    case 'job_posting': {
      const jobId = session.metadata?.job_id;
      if (jobId) await publishJob(jobId, session.id);
      await recordPurchase({ userId, kind, session, env, priceId });
      break;
    }
    case 'verified_badge': {
      await markVerified(userId);
      await recordPurchase({ userId, kind, session, env, priceId });
      break;
    }
    case 'profile_boost': {
      await activateProfileBoost(userId, 30);
      const expires = new Date();
      expires.setUTCDate(expires.getUTCDate() + 30);
      await recordPurchase({
        userId,
        kind,
        session,
        env,
        priceId,
        expiresAt: expires.toISOString(),
      });
      break;
    }
    case 'newsletter_feature': {
      await queueNewsletterFeature(userId, session.id);
      await recordPurchase({ userId, kind, session, env, priceId });
      break;
    }
    case 'event_post': {
      // Just record the purchase as unconsumed; submitEvent() consumes it on form submit.
      await recordPurchase({ userId, kind, session, env, priceId });
      break;
    }
    case 'extra_votes': {
      const qty = Math.max(1, parseInt(session.metadata?.qty ?? '1', 10) || 1);
      const { error: rpcErr } = await db().rpc('grant_paid_votes', { p_user_id: userId, p_qty: qty });
      if (rpcErr) console.error('grant_paid_votes failed', rpcErr);
      await recordPurchase({ userId, kind, session, env, priceId });
      // Anti-abuse: flag if user spent >$50 on votes this week
      try {
        const weekStart = (() => {
          const d = new Date();
          const dow = d.getUTCDay();
          const back = (dow + 6) % 7;
          return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)).toISOString().slice(0, 10);
        })();
        const { data: spend } = await db()
          .from('purchases')
          .select('amount')
          .eq('user_id', userId)
          .eq('kind', 'extra_votes')
          .gte('created_at', weekStart + 'T00:00:00Z');
        const totalCents = (spend ?? []).reduce((a: number, r: any) => a + (r.amount ?? 0), 0);
        if (totalCents >= 5000) {
          await db().from('vote_abuse_flags').insert({
            user_id: userId,
            week_start: weekStart,
            reason: 'high_weekly_vote_spend',
            details: { total_cents: totalCents },
          });
        }
      } catch (e) {
        console.error('abuse flag check failed', e);
      }
      break;
    }
    default:
      console.log('Unknown one-time kind:', kind);
  }
}


async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);

  switch (event.type) {
    case 'customer.subscription.created':
      await handleSubscriptionCreated(event.data.object, env);
      break;
    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object, env);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object, env);
      break;
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      await handleCheckoutCompleted(event.data.object, env);
      break;
    default:
      console.log('Unhandled event:', event.type);
  }
}

export const Route = createFileRoute('/api/public/payments/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get('env');
        if (rawEnv !== 'sandbox' && rawEnv !== 'live') {
          console.error('Invalid env query parameter:', rawEnv);
          return Response.json({ received: true, ignored: 'invalid env' });
        }
        const env: StripeEnv = rawEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error('Webhook error:', e);
          return new Response('Webhook error', { status: 400 });
        }
      },
    },
  },
});
