import { useEffect } from "react";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";

type Option = { qty: number; price: number; label: string; save?: string };

const OPTIONS: Option[] = [
  { qty: 1, price: 1, label: "1 extra vote" },
  { qty: 5, price: 4, label: "5 extra votes", save: "save $1" },
  { qty: 10, price: 8, label: "10 extra votes", save: "save $2" },
];

export function BuyVotesModal({
  open,
  onClose,
  onComplete,
  artistName,
}: {
  open: boolean;
  onClose: () => void;
  onComplete?: () => void;
  artistName?: string;
}) {
  const { openCheckout, closeCheckout, checkoutElement, isOpen } = useStripeCheckout();

  // Notify parent when checkout closes (user finished/cancelled return URL)
  useEffect(() => {
    if (!open) closeCheckout();
  }, [open]);

  if (!open) return null;

  const buy = (qty: number) => {
    openCheckout({
      priceId: "extra_vote_one",
      quantity: qty,
      kind: "extra_votes",
      returnUrl: `${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}&extra_votes=1`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-xl rounded-2xl border border-gold/40 bg-card p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl">{artistName ? `Buy a Vote for ${artistName}` : "Buy Extra Votes"}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              $1 per vote. Payment is processed securely through Stripe.
              {artistName ? ` Your vote will be cast for ${artistName} after purchase.` : ""}
            </p>
          </div>
          <button onClick={onClose} className="text-2xl text-muted-foreground hover:text-foreground">×</button>
        </div>

        {isOpen && checkoutElement ? (
          <div className="mt-5">{checkoutElement}</div>
        ) : (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {OPTIONS.map((o) => (
                <button
                  key={o.qty}
                  onClick={() => buy(o.qty)}
                  className="group rounded-xl border border-gold/40 bg-background/40 p-4 text-left transition hover:bg-gold/10 hover:border-gold"
                >
                  <div className="font-display text-2xl text-gold">${o.price}</div>
                  <div className="text-sm">{o.label}</div>
                  {o.save && <div className="text-[11px] text-gold/80 mt-0.5">{o.save}</div>}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-background/50">
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
