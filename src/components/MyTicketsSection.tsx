import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Ticket, CalendarPlus, MapPin, RefreshCw, CheckCircle2, X } from 'lucide-react';
import { toast } from 'sonner';
import { getMyTickets, requestTicketRefund } from '@/lib/tickets.functions';

function formatDate(iso?: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function buildIcs(ev: { name: string; event_date: string; venue?: string; city?: string; country?: string }) {
  const start = new Date(ev.event_date);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const loc = [ev.venue, ev.city, ev.country].filter(Boolean).join(', ');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lakou Music//Tickets//EN',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@lakoumusic.com`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${ev.name}`,
    `LOCATION:${loc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function downloadIcs(ev: any) {
  const blob = new Blob([buildIcs(ev)], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${ev.name.replace(/[^a-z0-9]+/gi, '-')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function MyTicketsSection() {
  const fetchTickets = useServerFn(getMyTickets);
  const submitRefund = useServerFn(requestTicketRefund);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refundTicket, setRefundTicket] = useState<{ id: string; eventName: string } | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    fetchTickets()
      .then((d) => setOrders(Array.isArray(d) ? (d as any[]) : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const handleRefund = async () => {
    if (!refundTicket) return;
    setSubmitting(true);
    try {
      await submitRefund({ data: { ticketId: refundTicket.id, reason: reason.trim() } });
      toast.success('Refund request submitted', { description: 'The host will review and respond by email.' });
      setRefundTicket(null);
      setReason('');
      load();
    } catch (e: any) {
      toast.error(e?.message ?? 'Could not submit refund request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="md:col-span-2 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Loading your tickets…
      </div>
    );
  }
  if (orders.length === 0) return null;

  return (
    <div className="md:col-span-2 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-display text-2xl flex items-center gap-2">
          <Ticket className="h-5 w-5 text-gold" /> My Tickets
        </h2>
        <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {orders.reduce((n, o) => n + o.tickets.length, 0)} ticket{orders.reduce((n, o) => n + o.tickets.length, 0) === 1 ? '' : 's'}
        </span>
      </div>

      <div className="space-y-6">
        {orders.map((o) => o.event && (
          <div key={o.order_id} className="rounded-xl border border-border/70 bg-background/40 overflow-hidden">
            <div className="flex flex-col md:flex-row">
              {o.event.flyer_url && (
                <div className="md:w-48 md:shrink-0 aspect-[3/2] md:aspect-auto bg-black/40">
                  <img src={o.event.flyer_url} alt={o.event.name} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="flex-1 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-xl text-gold">{o.event.name}</div>
                    <div className="text-sm text-muted-foreground mt-1">{formatDate(o.event.event_date)}</div>
                    <div className="text-xs text-muted-foreground inline-flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" />
                      {[o.event.venue, o.event.city, o.event.country].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadIcs(o.event)}
                    className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/20"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" /> Add to calendar
                  </button>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {o.tickets.map((t: any) => (
                    <div key={t.id} className="rounded-lg border border-border bg-card p-3 flex gap-3 items-center">
                      <img src={t.qr_data_url} alt="Ticket QR" className="h-24 w-24 rounded-md bg-white p-1" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs uppercase tracking-wider text-gold font-semibold">{t.tier_name}</div>
                        <div className="text-sm font-semibold truncate">{t.holder_name ?? 'Ticket holder'}</div>
                        {t.checked_in_at ? (
                          <div className="text-xs inline-flex items-center gap-1 text-emerald-400 mt-1">
                            <CheckCircle2 className="h-3 w-3" /> Checked in
                          </div>
                        ) : t.refund_status ? (
                          <div className="text-xs text-amber-400 mt-1 capitalize">Refund: {t.refund_status}</div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRefundTicket({ id: t.id, eventName: o.event.name })}
                            className="text-xs inline-flex items-center gap-1 text-muted-foreground hover:text-gold mt-1"
                          >
                            <RefreshCw className="h-3 w-3" /> Request refund
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {refundTicket && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setRefundTicket(null)}>
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-card p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setRefundTicket(null)} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-display text-xl text-gold">Request a refund</h3>
            <p className="mt-1 text-sm text-muted-foreground">Ticket for <span className="text-foreground font-semibold">{refundTicket.eventName}</span>. The host reviews requests within 3 business days.</p>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tell the host why you'd like a refund…"
              rows={4}
              maxLength={1000}
              className="mt-4 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRefundTicket(null)} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-accent">Cancel</button>
              <button
                type="button"
                disabled={submitting || reason.trim().length < 5}
                onClick={handleRefund}
                className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
