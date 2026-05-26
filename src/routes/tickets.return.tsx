import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CheckCircle2, Mail, Ticket, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { getOrderConfirmation, claimMyTickets } from '@/lib/tickets.functions';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/tickets/return')({
  validateSearch: (s: Record<string, unknown>): { session_id?: string } => ({
    session_id: typeof s.session_id === 'string' ? s.session_id : undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Tickets confirmed — Lakou Music' },
      { name: 'robots', content: 'noindex,nofollow' },
    ],
  }),
  component: TicketReturn,
});

function TicketReturn() {
  const { session_id } = Route.useSearch();
  const fetchConfirmation = useServerFn(getOrderConfirmation);
  const claim = useServerFn(claimMyTickets);
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSignup, setShowSignup] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!session_id) { setLoading(false); return; }
    let tries = 0;
    const poll = async () => {
      try {
        const res = await fetchConfirmation({ data: { sessionId: session_id } });
        if (res?.order?.status === 'paid') { setData(res); setLoading(false); return; }
        if (res) setData(res);
      } catch { /* keep polling */ }
      tries++;
      if (tries < 12) setTimeout(poll, 1500);
      else setLoading(false);
    };
    void poll();
  }, [session_id, fetchConfirmation]);

  // Auto-link the order to the user if they're already signed in.
  useEffect(() => {
    if (user && data?.order?.status === 'paid') {
      claim().catch(() => {});
    }
  }, [user, data?.order?.status, claim]);

  const buyerEmail = data?.order?.buyer_email as string | undefined;
  const shouldOfferAccount = !user && buyerEmail && data?.order?.status === 'paid' && !dismissed;

  return (
    <section className="container mx-auto px-4 py-20 max-w-xl text-center">
      <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-gold/15 text-gold mb-6 animate-pulse">
        <CheckCircle2 className="h-12 w-12" />
      </div>
      <h1 className="font-display text-4xl md:text-5xl text-gold">
        {session_id ? 'Tickets Confirmed' : 'Checkout incomplete'}
      </h1>

      {session_id && (
        <>
          <p className="mt-5 text-muted-foreground">
            {data?.order?.status === 'paid'
              ? <>Your {data.order.ticket_count} ticket{data.order.ticket_count === 1 ? '' : 's'} for <span className="text-foreground font-semibold">{data.event?.name}</span> are on their way.</>
              : loading
                ? 'Finalizing your order…'
                : 'We received your payment. Your tickets will arrive by email shortly.'}
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-gold/30 bg-gold/5 px-5 py-3 text-sm">
            <Mail className="h-4 w-4 text-gold" />
            Check your inbox at <span className="font-semibold text-foreground">{buyerEmail ?? 'your email'}</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Each ticket includes a unique QR code for entry.</p>
        </>
      )}

      {shouldOfferAccount && (
        <CreateAccountCTA email={buyerEmail!} onDismiss={() => setDismissed(true)} onOpen={() => setShowSignup(true)} />
      )}

      <div className="mt-10 flex justify-center gap-3">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          <Ticket className="h-4 w-4" /> Browse more events
        </Link>
        <Link
          to="/"
          className="inline-flex items-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-accent"
        >
          Home
        </Link>
      </div>

      {showSignup && buyerEmail && (
        <SignupModal email={buyerEmail} onClose={() => setShowSignup(false)} />
      )}
    </section>
  );
}

function CreateAccountCTA({ email, onOpen, onDismiss }: { email: string; onOpen: () => void; onDismiss: () => void }) {
  return (
    <div className="mt-8 relative rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/10 via-transparent to-gold/5 p-6 text-left">
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold">
        <Sparkles className="h-3.5 w-3.5" /> One-click signup
      </div>
      <h2 className="font-display text-2xl mt-2 text-gold">Create your free Lakou Music account</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Manage your tickets, get event updates, and discover more Haitian music events. We'll use{' '}
        <span className="text-foreground font-semibold">{email}</span> — the same address as your purchase.
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
      >
        <Sparkles className="h-4 w-4" /> Create my free account
      </button>
    </div>
  );
}

function SignupModal({ email, onClose }: { email: string; onClose: () => void }) {
  const navigate = useNavigate();
  const claim = useServerFn(claimMyTickets);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const suggested = useMemo(() => Math.random().toString(36).slice(2, 10) + 'A1', []);

  const handleCreate = async () => {
    const pw = password || suggested;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password: pw,
        options: { emailRedirectTo: `https://lakoumusic.com/dashboard` },
      });
      if (error) throw error;
      // Try claim immediately (works if email confirmation is off)
      try { await claim(); } catch { /* ignored: requires session */ }
      toast.success('Account created', { description: 'Your tickets are now linked. Heading to your dashboard.' });
      onClose();
      navigate({ to: '/dashboard' });
    } catch (e: any) {
      toast.error(e?.message ?? 'Could not create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-gold/40 bg-card p-6 text-left relative" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
        <div className="text-xs uppercase tracking-[0.2em] text-gold inline-flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5" /> One-click signup
        </div>
        <h3 className="font-display text-2xl mt-2 text-gold">Create your account</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          We'll create an account for <span className="text-foreground font-semibold">{email}</span> and link your tickets automatically.
        </p>
        <div className="mt-4">
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Choose a password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            placeholder="Min. 6 characters"
            className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          disabled={loading || password.length < 6}
          onClick={handleCreate}
          className="mt-5 w-full rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Creating account…' : 'Create my free account'}
        </button>
        <p className="mt-3 text-[11px] text-center text-muted-foreground">
          Already have an account? <Link to="/login" className="text-gold underline">Sign in instead</Link>
        </p>
      </div>
    </div>
  );
}
