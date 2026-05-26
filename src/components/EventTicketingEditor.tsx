import { useState, useEffect } from 'react';
import { Plus, Trash2, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { useServerFn } from '@tanstack/react-start';
import { saveTicketSetup, getMyEventTicketSetup } from '@/lib/tickets.functions';

type Tier = {
  id?: string;
  name: string;
  description?: string;
  price_dollars: string;
  quantity_total: number;
  active: boolean;
  quantity_sold?: number;
};

export function EventTicketingEditor({ eventId, onSaved }: { eventId: string; onSaved?: () => void }) {
  const fetchSetup = useServerFn(getMyEventTicketSetup);
  const save = useServerFn(saveTicketSetup);
  const [enabled, setEnabled] = useState(false);
  const [maxPer, setMaxPer] = useState(10);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetchSetup({ data: { eventId } })
      .then((res) => {
        setEnabled(!!res.event.ticketing_enabled);
        setMaxPer(res.event.max_tickets_per_order ?? 10);
        setTiers(
          (res.tiers as any[]).map((t) => ({
            id: t.id,
            name: t.name,
            description: t.description ?? '',
            price_dollars: ((t.price_cents as number) / 100).toFixed(2),
            quantity_total: t.quantity_total,
            active: t.active,
            quantity_sold: t.quantity_sold,
          })),
        );
        setLoaded(true);
      })
      .catch((e) => toast.error('Could not load ticket setup', { description: e?.message }));
  }, [eventId, fetchSetup]);

  const addTier = () =>
    setTiers((arr) => [
      ...arr,
      { name: 'General Admission', price_dollars: '20.00', quantity_total: 100, active: true },
    ]);

  const removeTier = (i: number) =>
    setTiers((arr) => arr.filter((_, idx) => idx !== i));

  const update = (i: number, patch: Partial<Tier>) =>
    setTiers((arr) => arr.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  const handleSave = async () => {
    if (enabled && tiers.length === 0) {
      return toast.error('Add at least one ticket tier');
    }
    setBusy(true);
    try {
      await save({
        data: {
          eventId,
          enabled,
          maxPerOrder: maxPer,
          tiers: tiers.map((t) => ({
            id: t.id,
            name: t.name.trim(),
            description: t.description?.trim() || null,
            price_cents: Math.round(parseFloat(t.price_dollars || '0') * 100),
            quantity_total: Math.max(1, Math.floor(t.quantity_total)),
            active: t.active,
          })),
        },
      });
      toast.success('Ticketing saved');
      onSaved?.();
    } catch (e: any) {
      toast.error('Could not save ticketing', { description: e?.message });
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return <div className="p-4 text-sm text-muted-foreground">Loading…</div>;

  return (
    <div className="space-y-5">
      <label className="flex items-center gap-3 rounded-xl border border-gold/30 bg-gold/5 p-4">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="h-5 w-5 accent-[oklch(0.74_0.12_68)]"
        />
        <div>
          <div className="font-semibold inline-flex items-center gap-2">
            <Ticket className="h-4 w-4 text-gold" /> Sell tickets on Lakou Music
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            5% + $0.99 per ticket (3% + $0.99 for Industry members). Buyer pays fee on top — you keep the full ticket price.
          </p>
        </div>
      </label>

      {enabled && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Max tickets per order</span>
              <input
                type="number"
                min={1}
                max={50}
                value={maxPer}
                onChange={(e) => setMaxPer(parseInt(e.target.value || '10', 10))}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="space-y-3">
            {tiers.map((t, i) => (
              <div key={i} className="rounded-xl border border-border bg-background/40 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <input
                    value={t.name}
                    onChange={(e) => update(i, { name: e.target.value })}
                    placeholder="Tier name (e.g. General Admission)"
                    maxLength={80}
                    className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeTier(i)}
                    className="text-muted-foreground hover:text-destructive p-2"
                    title={t.quantity_sold ? 'Hides this tier (existing tickets stay valid)' : 'Remove tier'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  value={t.description ?? ''}
                  onChange={(e) => update(i, { description: e.target.value })}
                  placeholder="Description (optional)"
                  maxLength={200}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Price (USD)</span>
                    <input
                      value={t.price_dollars}
                      onChange={(e) => update(i, { price_dollars: e.target.value })}
                      inputMode="decimal"
                      placeholder="20.00"
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">
                      Quantity{typeof t.quantity_sold === 'number' && t.quantity_sold > 0 ? ` (${t.quantity_sold} sold)` : ''}
                    </span>
                    <input
                      type="number"
                      min={Math.max(1, t.quantity_sold ?? 1)}
                      value={t.quantity_total}
                      onChange={(e) => update(i, { quantity_total: parseInt(e.target.value || '1', 10) })}
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                    />
                  </label>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addTier}
              className="w-full rounded-xl border border-dashed border-gold/40 px-4 py-3 text-sm text-gold hover:bg-gold/5 inline-flex items-center justify-center gap-2"
            >
              <Plus className="h-4 w-4" /> Add ticket tier
            </button>
          </div>
        </>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={busy}
        className="rounded-full bg-gold px-6 py-2.5 font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
      >
        {busy ? 'Saving…' : 'Save ticketing'}
      </button>
    </div>
  );
}
