import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { getStripe, getStripeEnvironment } from '@/lib/stripe';
import { createCheckoutSession, createJobPostingCheckout } from '@/utils/payments.functions';

export interface CheckoutOptions {
  priceId?: string;
  quantity?: number;
  returnUrl?: string;
  kind?: 'subscription' | 'verified_badge' | 'profile_boost' | 'newsletter_feature' | 'extra_votes' | 'event_post';
  extraMetadata?: Record<string, string>;
  // Job posting flow: build a draft + checkout in one call
  jobDraft?: {
    title: string;
    category: string;
    budget: string;
    location: string;
    urgent: boolean;
    description: string;
    poster_name: string;
    poster_email: string;
  };
}

export function StripeEmbeddedCheckout(props: CheckoutOptions) {
  const fetchClientSecret = async (): Promise<string> => {
    const returnUrl = props.returnUrl || window.location.href;
    const environment = getStripeEnvironment();

    let secret: string | null;
    if (props.jobDraft) {
      secret = await createJobPostingCheckout({
        data: { job: props.jobDraft, returnUrl, environment },
      });
    } else {
      if (!props.priceId) throw new Error('Missing priceId');
      const qty = props.quantity ?? 1;
      const meta = { ...(props.extraMetadata ?? {}) };
      if (props.kind === 'extra_votes') meta.qty = String(qty);
      secret = await createCheckoutSession({
        data: {
          priceId: props.priceId,
          quantity: qty,
          returnUrl,
          environment,
          kind: props.kind,
          extraMetadata: meta,
        },
      });
    }
    if (!secret) throw new Error('No client secret returned');
    return secret;
  };


  return (
    <div id="checkout">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
