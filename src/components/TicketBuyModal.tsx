import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Minus, Plus, ShieldCheck, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { getStripe, getStripeEnvironment } from '@/lib/stripe';
import { createTicketCheckout, FLAT_FEE_CENTS } from '@/lib/tickets.functions';

type Tier = {
  id: string;
  name: string;
  description?: string | null;
  price_cents: number;
  available: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  event: { id: string; name: string; max_per_order: number };
  tiers: Tier[];
};

const FEE_BPS_DEFAULT = 500; // shown to buyer as max; actual rate is host-side

export function TicketBuyModal({ open, onClose, event, tiers }: Props) {
  const startCheckout = useServerFn(createTicketCheckout);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [stage, setStage] = useState<'select' | 'pay'>('select');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const items = tiers
    .map((t) => ({ tier: t, qty: qty[t.id] ?? 0 }))
    .filter((x) => x.qty > 0);
  const totalTickets = items.reduce((a, x) => a + x.qty, 0);
  const subtotalCents = items.reduce((a, x) => a + x.tier.price_cents * x.qty, 0);
  const estFeeCents = Math.round((subtotalCents * FEE_BPS_DEFAULT) / 10000) + FLAT_FEE_CENTS * totalTickets;
  const estTotalCents = subtotalCents + estFeeCents;
  const dollars = (c: number) => `$${(c / 100).toFixed(2)}`;

  const setQ = (id: string, max: number, delta: number) =>
    setQty((q) => {
      const cur = q[id] ?? 0;
      const next = Math.max(0, Math.min(max, cur + delta));
      const others = Object.entries(q).reduce((a, [k, v]) => (k === id ? a : a + v), 0);
      if (others + next > event.max_per_order) return q;
      return { ...q, [id]: next };
    });

  const proceedToPay = async () => {
    if (!items.length) return toast.error('Select at least one ticket');
    if (!buyerName.trim()) return toast.error('Please enter your name');
    if (!buyerEmail.trim()) return toast.error('Please enter your email');
    setBusy(true);
    try {
      const res = await startCheckout({
        data: {
          eventId: event.id,
          items: items.map((x) => ({ tierId: x.tier.id, qty: x.qty })),
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim(),
          environment: getStripeEnvironment(),
          returnUrl: `${window.location.origin}/tickets/return?session_id={CHECKOUT_SESSION_ID}`,
        },
      });
      setClientSecret(res.clientSecret);
      setStage('pay');
    } catch (e: any) {
      toast.error('Could not start checkout', { description: e?.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
          setStage('select');
          setClientSecret(null);
          setQty({});
        }
      }}
    >
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-card border-border max-h-[90vh] overflow-y-auto">
        {stage === 'select' && (
          <div className="p-6 space-y-5">
            <header>
              <div className="text-xs uppercase tracking-[0.25em] text-gold flex items-center gap-2">
                <Ticket className="h-3.5 w-3.5" /> Tickets
              </div>
              <h2 className="mt-2 font-display text-2xl md:text-3xl">{event.name}</h2>
            </header>

            <div className="space-y-3">
              {tiers.length === 0 && (
                <p className="text-sm text-muted-foreground">No tickets available yet.</p>
              )}
              {tiers.map((t) => {
                const cur = qty[t.id] ?? 0;
                const soldOut = t.available <= 0;
                return (
                  <div key={t.id} className="rounded-xl border border-gold/20 bg-background/40 p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold">{t.name}</div>
                      {t.description && (
                        <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{t.description}</div>
                      )}
                      <div className="mt-1 font-display text-xl text-gold">{dollars(t.price_cents)}</div>
                      <div className="text-xs text-muted-foreground">
                        {soldOut ? 'Sold out' : `${t.available} left`}
                      </div>
                    </div>
                    {!soldOut && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQ(t.id, t.available, -1)}
                          className="h-9 w-9 rounded-full border border-gold/40 text-gold disabled:opacity-30"
                          disabled={cur === 0}
                        >
                          <Minus className="h-4 w-4 mx-auto" />
                        </button>
                        <span className="w-6 text-center font-semibold">{cur}</span>
                        <button
                          type="button"
                          onClick={() => setQ(t.id, t.available, 1)}
                          className="h-9 w-9 rounded-full border border-gold/40 text-gold disabled:opacity-30"
                          disabled={cur >= t.available}
                        >
                          <Plus className="h-4 w-4 mx-auto" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {totalTickets > 0 && (
              <>
                <div className="rounded-xl bg-background/40 border border-gold/20 p-4 text-sm space-y-1">
                  <Row label="Subtotal" value={dollars(subtotalCents)} />
                  <Row label="Service fee" value={dollars(estFeeCents)} muted />
                  <div className="my-2 h-px bg-gold/20" />
                  <Row label="Total" value={dollars(estTotalCents)} bold />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Your name</span>
                    <input
                      className={inputCls}
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      maxLength={120}
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Email</span>
                    <input
                      className={inputCls}
                      type="email"
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                  Tickets are emailed instantly with a QR code for the door.
                </p>

                <button
                  onClick={proceedToPay}
                  disabled={busy}
                  className="w-full rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground disabled:opacity-50 hover:opacity-90"
                >
                  {busy ? 'Loading checkout…' : `Continue — ${dollars(estTotalCents)}`}
                </button>
              </>
            )}
          </div>
        )}

        {stage === 'pay' && clientSecret && (
          <div className="p-2">
            <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret: () => Promise.resolve(clientSecret) }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const inputCls =
  'mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gold';

function Row({ label, value, muted, bold }: { label: string; value: string; muted?: boolean; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${muted ? 'text-muted-foreground' : ''} ${bold ? 'text-base font-display text-gold' : ''}`}>
      <span>{label}</span>
      <span className={bold ? 'font-bold' : ''}>{value}</span>
    </div>
  );
}
