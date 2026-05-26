import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";

export function ProPaywallModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background border border-gold/30 rounded-2xl shadow-[0_0_60px_-15px_hsl(var(--gold)/0.4)] sm:max-w-md">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
        <div className="flex flex-col items-center text-center pt-2">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
            <Lock className="h-6 w-6 text-gold" />
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">
            Pro membership
          </div>
          <DialogHeader className="mt-3 space-y-2">
            <DialogTitle className="font-display text-3xl text-center">
              This is a Pro feature.
            </DialogTitle>
            <DialogDescription className="text-center text-base text-muted-foreground leading-relaxed">
              Upgrade your membership to contact professionals directly and unlock full profiles.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-7 flex w-full flex-col gap-3">
            <Link
              to="/pricing"
              onClick={() => onOpenChange(false)}
              className="inline-flex w-full items-center justify-center rounded-full bg-gold px-5 py-3 font-semibold text-gold-foreground shadow-[0_8px_30px_-10px_hsl(var(--gold)/0.6)] hover:opacity-90 transition"
            >
              Upgrade to Pro — $15/mo
            </Link>
            <button
              onClick={() => onOpenChange(false)}
              className="inline-flex w-full items-center justify-center rounded-full border border-border px-5 py-3 font-medium text-foreground hover:border-gold/40 hover:text-gold transition"
            >
              Maybe Later
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
