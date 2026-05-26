import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useAuth, type Plan } from '@/lib/auth-context';
import { getMyEventQuota, createEventPostCheckout, FREE_ALLOWANCE } from '@/utils/events.functions';
import { StripeEmbeddedCheckout } from '@/components/StripeEmbeddedCheckout';
import { getStripeEnvironment } from '@/lib/stripe';
import { EventPostingForm } from '@/components/EventPostingForm';
import { toast } from 'sonner';

type Stage =
  | { kind: 'closed' }
  | { kind: 'loading' }
  | { kind: 'upgrade-prompt' } // free
  | { kind: 'pro-extra-prompt' }
  | { kind: 'industry-extra-prompt'; remaining: number }
  | { kind: 'checkout'; priceId: string }
  | { kind: 'form'; banner?: string; purchaseId?: string };

export function PostEventFlow({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, plan } = useAuth();
  const navigate = useNavigate();
  const fetchQuota = useServerFn(getMyEventQuota);
  const checkout = useServerFn(createEventPostCheckout);
  const [stage, setStage] = useState<Stage>({ kind: 'closed' });

  useEffect(() => {
    if (!open) {
      setStage({ kind: 'closed' });
      return;
    }
    if (!user) {
      navigate({ to: '/login', search: { msg: 'Create a free Lakou Music account to post your event.' } as any });
      onClose();
      return;
    }
    setStage({ kind: 'loading' });
    fetchQuota()
      .then((q) => {
        const p: Plan = (plan ?? q.plan) as Plan;
        if (p === 'free') {
          setStage({ kind: 'upgrade-prompt' });
        } else if (p === 'pro') {
          if (q.remaining > 0) {
            setStage({ kind: 'form', banner: 'You have 1 free post available this week.' });
          } else {
            setStage({ kind: 'pro-extra-prompt' });
          }
        } else {
          if (q.remaining > 0) {
            setStage({
              kind: 'form',
              banner: `You have ${q.remaining} of ${FREE_ALLOWANCE.industry} free posts remaining this week.`,
            });
          } else {
            setStage({ kind: 'industry-extra-prompt', remaining: 0 });
          }
        }
      })
      .catch((e) => {
        toast.error('Could not load posting quota', { description: e?.message });
        onClose();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // After checkout return, the URL gets ?session_id=... — detect and resolve purchaseId
  useEffect(() => {
    if (stage.kind !== 'checkout') return;
    const sp = new URLSearchParams(window.location.search);
    const sid = sp.get('session_id');
    if (!sid) return;
    // Poll purchases for the matching session (webhook may take a sec)
    const start = Date.now();
    const tick = async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      const { data } = await supabase
        .from('purchases')
        .select('id, consumed, kind')
        .eq('stripe_session_id', sid)
        .eq('kind', 'event_post')
        .maybeSingle();
      if (data && !data.consumed) {
        const banner = 'Payment received — your event is ready to post.';
        setStage({ kind: 'form', banner, purchaseId: data.id as string });
        // clean URL
        sp.delete('session_id');
        window.history.replaceState({}, '', window.location.pathname + (sp.toString() ? `?${sp}` : ''));
        return;
      }
      if (Date.now() - start < 30_000) setTimeout(tick, 1500);
    };
    tick();
  }, [stage.kind]);

  const startCheckout = async (priceId: string) => {
    setStage({ kind: 'checkout', priceId });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-card border-border">
        {stage.kind === 'loading' && <div className="p-10 text-center text-muted-foreground">Loading…</div>}

        {stage.kind === 'upgrade-prompt' && (
          <UpgradePrompt
            onPay={() => startCheckout('event_post_free_one')}
            onUpgrade={() => { onClose(); navigate({ to: '/pricing' }); }}
          />
        )}

        {stage.kind === 'pro-extra-prompt' && (
          <ExtraPrompt
            title="You have used your free post this week"
            body="Your next free post resets on Monday. Post an additional event now for $25."
            cta="Post Additional Event — $25"
            onPay={() => startCheckout('event_post_pro_extra_one')}
          />
        )}

        {stage.kind === 'industry-extra-prompt' && (
          <ExtraPrompt
            title="You have used all 3 free posts this week"
            body="Your posts reset on Monday. Post an additional event now for $15."
            cta="Post Additional Event — $15"
            onPay={() => startCheckout('event_post_industry_extra_one')}
          />
        )}

        {stage.kind === 'checkout' && (
          <div className="p-2">
            <StripeEmbeddedCheckout
              priceId={stage.priceId}
              kind="event_post"
              returnUrl={`${window.location.origin}${window.location.pathname}?session_id={CHECKOUT_SESSION_ID}&post=1`}
            />
          </div>
        )}

        {stage.kind === 'form' && (
          <EventPostingForm
            banner={stage.banner}
            purchaseId={stage.purchaseId}
            onSubmitted={() => { /* keep dialog open showing confirmation */ }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function UpgradePrompt({ onPay, onUpgrade }: { onPay: () => void; onUpgrade: () => void }) {
  return (
    <div className="p-8">
      <h2 className="font-display text-3xl mb-6">Post Your Event Flyer</h2>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-background/40 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Right Now (Free)</div>
          <div className="mt-2 font-display text-2xl text-gold">$50</div>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            $50 per flyer post. Post twice = $100. Post four times = $200.
          </p>
        </div>
        <div className="rounded-xl border-2 border-gold bg-gold/5 p-5">
          <div className="text-xs uppercase tracking-wider text-gold">With Pro ($15/mo)</div>
          <div className="mt-2 font-display text-2xl text-gold">1 free post / week</div>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Post 4 times a month = $0 extra. Plus verified badge, priority placement, direct contact button.
          </p>
        </div>
      </div>
      <p className="mt-5 font-semibold text-gold">
        Upgrade to Pro and your first month pays for itself after one post.
      </p>
      <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-end items-center">
        <button onClick={onPay}
          className="text-sm rounded-full border border-border px-4 py-2 hover:bg-accent">
          Continue and Pay $50
        </button>
        <button onClick={onUpgrade}
          className="rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90">
          Upgrade to Pro — $15/month
        </button>
      </div>
    </div>
  );
}

function ExtraPrompt({ title, body, cta, onPay }: { title: string; body: string; cta: string; onPay: () => void }) {
  return (
    <div className="p-8 text-center">
      <h2 className="font-display text-2xl mb-3">{title}</h2>
      <p className="text-muted-foreground mb-6">{body}</p>
      <button onClick={onPay}
        className="rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90">
        {cta}
      </button>
    </div>
  );
}
