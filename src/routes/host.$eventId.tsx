import { createFileRoute, Link, useParams } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Download, QrCode, Ticket, TrendingUp, Wallet, Users, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { getEventAttendees, getMyEventTicketSetup, getMyHostSummary, getMyPayoutHistory } from '@/lib/tickets.functions';
import { EventTicketingEditor } from '@/components/EventTicketingEditor';

export const Route = createFileRoute('/host/$eventId')({
  head: () => ({
    meta: [
      { title: 'Event Sales — Lakou Music' },
      { name: 'robots', content: 'noindex,nofollow' },
    ],
  }),
  component: HostEventPage,
});

const dollars = (c: number) => `$${(c / 100).toFixed(2)}`;

function HostEventPage() {
  const { eventId } = useParams({ from: '/host/$eventId' });
  const { user, loading: authLoading } = useAuth();
  const fetchAttendees = useServerFn(getEventAttendees);
  const fetchSetup = useServerFn(getMyEventTicketSetup);
  const fetchSummary = useServerFn(getMyHostSummary);
  const fetchPayouts = useServerFn(getMyPayoutHistory);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [setup, setSetup] = useState<any>(null);
  const [summary, setSummary] = useState<any | null>(null);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'attendees' | 'tiers'>('overview');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [a, s, allSummary, p] = await Promise.all([
        fetchAttendees({ data: { eventId } }),
        fetchSetup({ data: { eventId } }),
        fetchSummary(),
        fetchPayouts(),
      ]);
      setAttendees(a as any[]);
      setSetup(s);
      setSummary((allSummary as any[]).find((e) => e.id === eventId) ?? null);
      setPayouts((p as any[]).filter((x) => x.event_id === eventId));
    } catch (e: any) {
      setError(e?.message ?? 'Could not load event');
    } finally {
      setLoading(false);
    }
  }, [eventId, fetchAttendees, fetchSetup, fetchSummary, fetchPayouts]);

  useEffect(() => { if (user) void load(); }, [user, load]);

  if (authLoading) return null;
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl">Sign in to view sales</h1>
        <Link to="/login" className="mt-4 inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground">Sign in</Link>
      </div>
    );
  }

  const totalSold = attendees.length;
  const checkedIn = attendees.filter((a) => a.checked_in_at).length;
  const grossCents = attendees.reduce((a, t) => a + (t.price_cents ?? 0), 0);

  const downloadCsv = () => {
    const rows = [
      ['Holder Name', 'Buyer Name', 'Buyer Email', 'Tier', 'Price', 'Purchased', 'Checked In'],
      ...attendees.map((a) => [
        a.holder_name ?? '',
        a.buyer_name ?? '',
        a.buyer_email ?? '',
        a.tier_name ?? '',
        dollars(a.price_cents ?? 0),
        new Date(a.created_at).toISOString(),
        a.checked_in_at ? new Date(a.checked_in_at).toISOString() : '',
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `attendees-${eventId}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="container mx-auto px-4 py-10 max-w-5xl">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-gold hover:underline mb-6">
        <ArrowLeft className="h-3 w-3" /> Dashboard
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-gold">Event Sales Console</div>
          <h1 className="mt-2 font-display text-4xl md:text-5xl">Ticket Sales</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/scan/$eventId" params={{ eventId }}
            className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold/20">
            <QrCode className="h-4 w-4" /> Open scanner
          </Link>
          <button onClick={downloadCsv} disabled={!attendees.length}
            className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <Stat icon={<Ticket className="h-4 w-4" />} label="Tickets sold" value={String(summary?.tickets_sold ?? totalSold)} />
        <Stat icon={<TrendingUp className="h-4 w-4" />} label="Gross revenue" value={dollars(summary?.gross_sales_cents ?? grossCents)} />
        <Stat icon={<Users className="h-4 w-4" />} label="Checked in" value={`${checkedIn} / ${totalSold}`} />
        <Stat icon={<Wallet className="h-4 w-4" />} label="Estimated payout" value={dollars(summary?.balance_cents ?? grossCents)} />
      </div>

      <div className="flex gap-2 border-b border-border mb-6">
        {(['overview', 'attendees', 'tiers'] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-4 py-2 text-sm font-semibold uppercase tracking-wider transition border-b-2 ${
              tab === k ? 'border-gold text-gold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}>
            {k}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-gold/20 bg-gold/5 p-6">
            <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
              <div>
                <h2 className="font-display text-2xl">Payout breakdown</h2>
                <p className="text-xs text-muted-foreground mt-1">Updated automatically as tickets sell.</p>
              </div>
              <PayoutStatusBadge status={summary?.payout_status ?? 'pending'} reason={summary?.on_hold_reason} />
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <Row label="Gross ticket revenue" value={dollars(summary?.gross_sales_cents ?? 0)} />
              <Row label="Tickets sold" value={String(summary?.tickets_sold ?? 0)} />
              <Row label="Refunds deducted" value={`− ${dollars(summary?.refunds_cents ?? 0)}`} muted />
              <Row label="Platform fees (paid by buyer)" value={dollars(summary?.fees_collected_cents ?? 0)} muted />
              <Row label="Already paid out" value={`− ${dollars(summary?.paid_out_cents ?? 0)}`} muted />
              <Row label="Estimated payout owed" value={dollars(summary?.balance_cents ?? 0)} highlight />
            </dl>
            <div className="mt-5 pt-4 border-t border-gold/20 flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-gold" />
              <span className="text-muted-foreground">Expected payout date:</span>
              <span className="font-semibold">
                {summary?.expected_payout_at ? new Date(summary.expected_payout_at).toLocaleDateString() : '—'}
              </span>
            </div>
            {summary?.on_hold_reason && (
              <div className="mt-3 flex items-start gap-2 text-sm text-rose-400">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>This payout is on hold: {summary.on_hold_reason}</span>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-4">
              Lakou Music sends payouts manually via Zelle, PayPal, Cash App, or bank transfer about 7 days after your event ends.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl mb-3">Payment history</h2>
            {payouts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payouts yet. You'll see each transfer here with date, method, and reference.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="text-left py-2">Date</th>
                    <th className="text-left py-2">Method</th>
                    <th className="text-left py-2">Reference</th>
                    <th className="text-right py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((p) => (
                    <tr key={p.id} className="border-t border-border">
                      <td className="py-2">{new Date(p.paid_at).toLocaleDateString()}</td>
                      <td className="py-2 capitalize">{p.method}</td>
                      <td className="py-2 text-muted-foreground">{p.reference || '—'}</td>
                      <td className="py-2 text-right font-semibold text-gold">{dollars(p.amount_cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}


      {tab === 'attendees' && (
        <div className="rounded-2xl border border-border overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading…</div>
          ) : attendees.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">No tickets sold yet.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-background/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left p-3">Attendee</th>
                  <th className="text-left p-3">Tier</th>
                  <th className="text-left p-3">Buyer</th>
                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map((a) => (
                  <tr key={a.ticket_id} className="border-t border-border">
                    <td className="p-3 font-medium">{a.holder_name || a.buyer_name}</td>
                    <td className="p-3 text-muted-foreground">{a.tier_name}</td>
                    <td className="p-3 text-muted-foreground">{a.buyer_email}</td>
                    <td className="p-3">
                      {a.checked_in_at ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Checked in
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'tiers' && (
        <div className="rounded-2xl border border-border bg-card p-6">
          <EventTicketingEditor eventId={eventId} onSaved={load} />
        </div>
      )}
    </section>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
        <span className="text-gold">{icon}</span> {label}
      </div>
      <div className="mt-2 font-display text-2xl">{value}</div>
    </div>
  );
}

function Row({ label, value, muted, highlight }: { label: string; value: string; muted?: boolean; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-1.5 ${highlight ? 'border-t border-gold/30 pt-3 mt-2' : ''}`}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={highlight ? 'font-display text-xl text-gold' : muted ? 'text-muted-foreground' : 'font-semibold'}>{value}</dd>
    </div>
  );
}

function PayoutStatusBadge({ status, reason }: { status: string; reason?: string | null }) {
  const map: Record<string, string> = {
    pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    paid: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    on_hold: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  };
  return (
    <span title={reason ?? ''} className={`inline-flex items-center rounded-full border px-3 py-1 text-xs uppercase tracking-wider ${map[status] ?? ''}`}>
      {status.replace('_', ' ')}
    </span>
  );
}
