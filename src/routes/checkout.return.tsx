import { createFileRoute, Link } from '@tanstack/react-router';
import { CheckCircle2 } from 'lucide-react';

export const Route = createFileRoute('/checkout/return')({
  validateSearch: (search: Record<string, unknown>): { session_id?: string } => ({
    session_id: typeof search.session_id === 'string' ? search.session_id : undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Payment complete — Lakou Music' },
      { name: 'robots', content: 'noindex,nofollow' },
    ],
  }),
  component: CheckoutReturn,
});

function CheckoutReturn() {
  const { session_id } = Route.useSearch();

  return (
    <section className="container mx-auto px-4 py-20 max-w-xl text-center">
      <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gold/15 text-gold mb-6">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <h1 className="font-display text-4xl md:text-5xl">
        {session_id ? 'Welcome aboard.' : 'Checkout incomplete'}
      </h1>
      <p className="mt-4 text-muted-foreground">
        {session_id
          ? 'Your payment is being processed. Your plan will update on your dashboard within a moment.'
          : 'We did not receive a session. If you were charged, contact support.'}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          Go to dashboard
        </Link>
        <Link
          to="/pricing"
          className="inline-flex items-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-accent"
        >
          View pricing
        </Link>
      </div>
    </section>
  );
}
