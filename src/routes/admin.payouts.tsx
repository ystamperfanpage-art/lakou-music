import { createFileRoute, Link } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { ArrowLeft, DollarSign, Download, PauseCircle, PlayCircle, Wallet } from 'lucide-react';
import { checkAdminSession } from '@/lib/admin-auth.functions';
import {
  adminListHostsWithBalance,
  adminListPayouts,
  adminRecordPayout,
  adminSetPayoutStatus,
} from '@/lib/tickets.functions';

export const Route = createFileRoute('/admin/payouts')({
  head: () => ({
    meta: [
      { title: 'Payouts — Admin — Lakou Music' },
      { name: 'robots', content: 'noindex,nofollow' },
    ],
  }),
  component: PayoutsPage,
});

const dollars = (c: number) => `$${(c / 100).toFixed(2)}`;
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString() : '—');

function csvEscape(v: any) {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

function statusBadge(s: string) {
  const map: Record<string, string> = {
    pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    paid: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    on_hold: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${map[s] ?? ''}`}>
      {s.replace('_', ' ')}
    </span>
  );
}

function PayoutsPage() {
  const checkSession = useServerFn(checkAdminSession);
  const fetchHosts = useServerFn(adminListHostsWithBalance);
  const fetchPayouts = useServerFn(adminListPayouts);
  const record = useServerFn(adminRecordPayout);
  const setStatus = useServerFn(adminSetPayoutStatus);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [hosts, setHosts] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'on_hold' | 'paid'>('all');
  const [includePaid, setIncludePaid] = useState(false);
  const [active, setActive] = useState<any>(null);
  const [form, setForm] = useState({ amount: '', method: 'zelle', reference: '', notes: '', paidAt: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [h, p] = await Promise.all([fetchHosts({ data: { includePaid } }), fetchPayouts()]);
      setHosts(h as any[]);
      setPayouts(p as any[]);
    } catch (e: any) {
      toast.error('Could not load payouts', { description: e?.message });
    } finally { setLoading(false); }
  }, [fetchHosts, fetchPayouts, includePaid]);

  useEffect(() => {
    checkSession().then((s) => {
      setAuthed(s.ok);
      if (s.ok) void load();
    });
  }, [checkSession, load]);

  if (authed === null) return null;
  if (!authed) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl">Admin access required</h1>
        <Link to="/admin" className="mt-4 inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground">Go to admin login</Link>
      </div>
    );
  }

  const visibleHosts = hosts.filter((h) => filter === 'all' ? true : h.payout_status === filter);

  const openPayout = (h: any) => {
    setActive(h);
    setForm({
      amount: (h.balance_cents / 100).toFixed(2),
      method: 'zelle',
      reference: '',
      notes: '',
      paidAt: new Date().toISOString().slice(0, 10),
    });
  };

  const submit = async () => {
    if (!active) return;
    const cents = Math.round(parseFloat(form.amount || '0') * 100);
    if (!cents || cents > active.balance_cents) {
      return toast.error('Invalid amount');
    }
    setBusy(true);
    try {
      await record({ data: {
        userId: active.user_id, eventId: active.event_id, amountCents: cents,
        method: form.method as any, reference: form.reference || undefined, notes: form.notes || undefined,
        paidAt: form.paidAt ? new Date(form.paidAt + 'T12:00:00Z').toISOString() : undefined,
      }});
      toast.success('Payout recorded');
      setActive(null);
      await load();
    } catch (e: any) {
      toast.error('Failed', { description: e?.message });
    } finally { setBusy(false); }
  };

  const toggleHold = async (h: any) => {
    const goingOnHold = h.payout_status !== 'on_hold';
    const reason = goingOnHold ? window.prompt('Reason for hold (optional)') ?? '' : '';
    try {
      await setStatus({ data: {
        userId: h.user_id, eventId: h.event_id,
        status: goingOnHold ? 'on_hold' : 'pending', reason: reason || undefined,
      }});
      toast.success(goingOnHold ? 'Marked on hold' : 'Returned to pending');
      await load();
    } catch (e: any) {
      toast.error('Failed', { description: e?.message });
    }
  };

  const exportBalancesCsv = () => {
    const rows = [
      ['Event', 'Event Date', 'Host', 'Host Email', 'Gross', 'Refunds', 'Fees Collected', 'Paid Out', 'Balance', 'Status', 'Expected Payout'],
      ...visibleHosts.map((h) => [
        h.event?.name, h.event?.event_date ? new Date(h.event.event_date).toISOString().slice(0,10) : '',
        h.member?.name ?? h.event?.host_name ?? '',
        h.member?.email ?? h.event?.host_email ?? '',
        dollars(h.gross_sales_cents), dollars(h.refunds_cents), dollars(h.fees_collected_cents),
        dollars(h.paid_out_cents), dollars(h.balance_cents),
        h.payout_status, fmtDate(h.expected_payout_at),
      ]),
    ];
    const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `payout-balances-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  };

  const exportPayoutsCsv = () => {
    const rows = [
      ['Date', 'Event', 'Host', 'Host Email', 'Amount', 'Method', 'Reference', 'Notes'],
      ...payouts.map((p) => [
        new Date(p.paid_at).toISOString(),
        p.event_name, p.host_name, p.host_email,
        dollars(p.amount_cents), p.method, p.reference ?? '', p.notes ?? '',
      ]),
    ];
    const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `payouts-history-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  };

  const totalOwed = visibleHosts.filter((h) => h.payout_status !== 'paid').reduce((a, h) => a + h.balance_cents, 0);
  const onHoldCount = hosts.filter((h) => h.payout_status === 'on_hold').length;

  return (
    <section className="container mx-auto px-4 py-10 max-w-6xl">
      <Link to="/admin" className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-gold hover:underline mb-6">
        <ArrowLeft className="h-3 w-3" /> Admin
      </Link>
      <div className="flex items-end justify-between gap-4 mb-8 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-gold">Admin · Manual Payouts</div>
          <h1 className="mt-2 font-display text-4xl">Host Payouts</h1>
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl border border-gold/30 bg-gold/10 px-5 py-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Owed</div>
            <div className="font-display text-2xl text-gold">{dollars(totalOwed)}</div>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-5 py-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">On hold</div>
            <div className="font-display text-2xl text-rose-400">{onHoldCount}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="font-display text-xl inline-flex items-center gap-2"><Wallet className="h-5 w-5 text-gold" /> Event balances</h2>
        <div className="flex flex-wrap gap-2 items-center">
          {(['all','pending','on_hold','paid'] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`rounded-full px-3 py-1 text-xs uppercase tracking-wider border ${
                filter === k ? 'bg-gold text-gold-foreground border-gold' : 'border-border text-muted-foreground hover:border-gold/40'
              }`}>{k.replace('_',' ')}</button>
          ))}
          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground ml-2">
            <input type="checkbox" checked={includePaid} onChange={(e) => setIncludePaid(e.target.checked)} />
            Show fully paid
          </label>
          <button onClick={exportBalancesCsv} className="inline-flex items-center gap-1.5 rounded-full bg-gold/10 border border-gold/40 text-gold px-3 py-1.5 text-xs font-semibold hover:bg-gold/20">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border overflow-hidden mb-12 overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading…</div>
        ) : visibleHosts.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">No matching balances.</div>
        ) : (
          <table className="w-full text-sm min-w-[1000px]">
            <thead className="bg-background/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left p-3">Event / Host</th>
                <th className="text-right p-3">Gross</th>
                <th className="text-right p-3">Refunds</th>
                <th className="text-right p-3">Fees</th>
                <th className="text-right p-3">Paid out</th>
                <th className="text-right p-3">Balance</th>
                <th className="text-left p-3">Expected</th>
                <th className="text-left p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {visibleHosts.map((h) => (
                <tr key={`${h.user_id}-${h.event_id}`} className="border-t border-border align-top">
                  <td className="p-3">
                    <div className="font-medium">{h.event?.name ?? '—'}</div>
                    <div className="text-xs text-muted-foreground">
                      {h.event?.event_date ? new Date(h.event.event_date).toLocaleDateString() : ''} ·{' '}
                      {h.member?.name ?? h.event?.host_name ?? '—'} ({h.member?.email ?? h.event?.host_email ?? ''})
                    </div>
                    {h.on_hold_reason && (
                      <div className="mt-1 text-xs text-rose-400">Hold: {h.on_hold_reason}</div>
                    )}
                  </td>
                  <td className="p-3 text-right text-muted-foreground">{dollars(h.gross_sales_cents)}</td>
                  <td className="p-3 text-right text-muted-foreground">{dollars(h.refunds_cents)}</td>
                  <td className="p-3 text-right text-muted-foreground">{dollars(h.fees_collected_cents)}</td>
                  <td className="p-3 text-right text-muted-foreground">{dollars(h.paid_out_cents)}</td>
                  <td className="p-3 text-right font-bold text-gold">{dollars(h.balance_cents)}</td>
                  <td className="p-3 text-xs text-muted-foreground">{fmtDate(h.expected_payout_at)}</td>
                  <td className="p-3">{statusBadge(h.payout_status)}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button onClick={() => toggleHold(h)} title={h.payout_status === 'on_hold' ? 'Release' : 'Hold'}
                      className="rounded-full border border-border p-1.5 hover:bg-muted mr-1">
                      {h.payout_status === 'on_hold'
                        ? <PlayCircle className="h-4 w-4 text-emerald-400" />
                        : <PauseCircle className="h-4 w-4 text-rose-400" />}
                    </button>
                    <button onClick={() => openPayout(h)} disabled={h.balance_cents <= 0}
                      className="rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-40">
                      Mark paid
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-xl inline-flex items-center gap-2"><DollarSign className="h-5 w-5 text-gold" /> Recent payouts</h2>
        <button onClick={exportPayoutsCsv} disabled={!payouts.length} className="inline-flex items-center gap-1.5 rounded-full bg-gold/10 border border-gold/40 text-gold px-3 py-1.5 text-xs font-semibold hover:bg-gold/20 disabled:opacity-40">
          <Download className="h-3.5 w-3.5" /> Export
        </button>
      </div>
      <div className="rounded-2xl border border-border overflow-hidden">
        {payouts.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">No payouts recorded yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-background/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left p-3">Date</th>
                <th className="text-left p-3">Event</th>
                <th className="text-left p-3">Host</th>
                <th className="text-left p-3">Method</th>
                <th className="text-left p-3">Reference</th>
                <th className="text-right p-3">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="p-3">{new Date(p.paid_at).toLocaleString()}</td>
                  <td className="p-3">{p.event_name}</td>
                  <td className="p-3 text-muted-foreground">{p.host_name || p.host_email}</td>
                  <td className="p-3 capitalize">{p.method}</td>
                  <td className="p-3 text-muted-foreground">{p.reference || '—'}</td>
                  <td className="p-3 text-right font-semibold">{dollars(p.amount_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setActive(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-gold/30 bg-card p-6 space-y-4">
            <h3 className="font-display text-2xl text-gold">Record payout</h3>
            <p className="text-sm text-muted-foreground">{active.event?.name} · Owed {dollars(active.balance_cents)}</p>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Amount (USD)</span>
              <input value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2" inputMode="decimal" />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Payout date</span>
              <input type="date" value={form.paidAt} onChange={(e) => setForm((f) => ({ ...f, paidAt: e.target.value }))}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2" />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Method</span>
              <select value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2">
                <option value="zelle">Zelle</option>
                <option value="bank">Bank transfer</option>
                <option value="paypal">PayPal</option>
                <option value="cashapp">Cash App</option>
                <option value="venmo">Venmo</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Reference / Transaction ID</span>
              <input value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2" />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Notes</span>
              <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={3} className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setActive(null)} className="rounded-full border border-border px-4 py-2 text-sm">Cancel</button>
              <button onClick={submit} disabled={busy} className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50">
                {busy ? 'Recording…' : 'Record payout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
