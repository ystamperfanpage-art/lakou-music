import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Check, Star } from "lucide-react";
import { VerificationCard } from "@/components/VerificationCard";
import { useAuth } from "@/lib/auth-context";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Lakou Music" },
      { name: "description", content: "Simple plans for every music professional. Free, Pro and Industry tiers — plus add-ons for jobs, profile boosts and newsletter features." },
      { property: "og:title", content: "Lakou Music Pricing" },
      { property: "og:description", content: "Free, Pro and Industry plans for Haitian music professionals." },
    ],
  }),
  component: PricingPage,
});

type Tier = {
  id: "free" | "pro" | "industry"; name: string; price: string; per?: string; tagline: string;
  features: string[]; cta: string; highlight?: boolean; priceId?: string;
};

const TIERS: Tier[] = [
  {
    id: "free", name: "Free", price: "$0", tagline: "Get listed and discovered.",
    features: ["Basic profile", "Searchable in the network", "Apply to opportunities", "Direct contact button", "3 votes per week in the Weekly Challenge", "Extra votes — $1 each", "Event flyer posting — $50 per post"],
    cta: "Start free",
  },
  {
    id: "pro", name: "Pro", price: "$15", per: "/mo", tagline: "For working professionals.",
    features: ["Everything in Free", "Extended bio & skills", "Priority in search results", "Unlimited applications", "Verified badge", "10 votes per week in the Weekly Challenge", "Extra votes — $1 each", "Event flyer posting — 1 free per week (extras $25)"],
    cta: "Go Pro", highlight: true, priceId: "pro_monthly",
  },
  {
    id: "industry", name: "Industry", price: "$35", per: "/mo", tagline: "Top of the network, always.",
    features: ["Everything in Pro", "Gold ⭐ featured placement", "Homepage feature slot", "Monthly newsletter spotlight", "Direct DM inbox", "25 votes per week in the Weekly Challenge", "Extra votes — $1 each", "Event flyer posting — 3 free per week (extras $15)"],
    cta: "Go Industry", priceId: "industry_monthly",
  },
];


type Addon = { name: string; price: string; desc: string; priceId: string; cta?: string; route?: string };
const ADDONS: Addon[] = [
  { name: "Job Posting", price: "$10", desc: "Post a single opportunity to the network.", priceId: "job_posting_one_time", cta: "Post a Job", route: "/jobs" },
  { name: "Verified Badge", price: "$35", desc: "Get the verified badge on your profile instantly.", priceId: "verified_badge_one_time" },
  { name: "Profile Boost", price: "$25/mo", desc: "Pin your profile to the top of the directory for 30 days.", priceId: "profile_boost_monthly" },
  { name: "Newsletter Feature", price: "$50", desc: "Lead spot in the monthly Lakou newsletter.", priceId: "newsletter_feature_one_time" },
];

function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { openCheckout, closeCheckout, isOpen, checkoutElement } = useStripeCheckout();

  const handleSelect = (tier: Tier) => {
    if (tier.id === "free") {
      navigate({ to: "/list-yourself" });
      return;
    }
    if (!user) {
      toast.info("Create your account first", { description: "Sign in to subscribe." });
      navigate({ to: "/login" });
      return;
    }
    if (!tier.priceId) return;
    openCheckout({
      priceId: tier.priceId,
      kind: "subscription",
      returnUrl: `${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
    });
  };

  const KIND_BY_PRICE: Record<string, "verified_badge" | "profile_boost" | "newsletter_feature"> = {
    verified_badge_one_time: "verified_badge",
    profile_boost_monthly: "profile_boost",
    newsletter_feature_one_time: "newsletter_feature",
  };

  const handleAddon = (priceId: string) => {
    if (!user) {
      toast.info("Sign in to purchase", { description: "Create your account first." });
      navigate({ to: "/login" });
      return;
    }
    openCheckout({
      priceId,
      kind: KIND_BY_PRICE[priceId],
      returnUrl: `${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
    });
  };

  return (
    <>
      <PaymentTestModeBanner />
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Pricing</div>
        <h1 className="mt-4 font-display text-5xl md:text-6xl font-bold">{t("pricing.title")}</h1>
        <p className="mt-4 text-muted-foreground text-lg">{t("pricing.lead")}</p>
        <p className="mt-3 text-sm text-foreground/80">
          Create a free account to join the community. Upgrade to <span className="text-gold font-semibold">Pro</span> or{" "}
          <span className="text-gold font-semibold">Industry</span> to become a Member and unlock the full platform.
        </p>
      </div>

      <div className="relative mt-14">
        {/* Subtle dark texture behind cards */}
        <div
          aria-hidden
          className="absolute inset-0 -inset-x-4 md:-inset-x-8 -inset-y-6 rounded-3xl overflow-hidden -z-10 opacity-30"
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, oklch(0.74 0.12 68 / 0.18), transparent 50%), radial-gradient(circle at 80% 80%, oklch(0.32 0.05 70 / 0.35), transparent 55%), repeating-linear-gradient(45deg, oklch(0.13 0.005 60 / 0.4) 0 2px, transparent 2px 8px)",
            }}
          />
        </div>
        <div className="grid md:grid-cols-3 gap-5">
        {TIERS.map((t) => (
          <div
            key={t.id}
            className={`relative rounded-2xl bg-card p-8 flex flex-col ${
              t.highlight ? "border-2 border-gold shadow-gold" : "border border-border"
            }`}
          >
            {t.highlight && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-foreground">
                <Star className="h-3 w-3 fill-current" /> Most Popular
              </span>
            )}
            <h3 className="font-display text-3xl font-bold">{t.name}</h3>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-6xl font-bold tracking-tight text-gold">{t.price}</span>
              {t.per && <span className="text-muted-foreground">{t.per}</span>}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{t.tagline}</p>
            <ul className="mt-8 space-y-3 text-sm flex-1">
              {t.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="h-4 w-4 mt-0.5 shrink-0 text-gold" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => handleSelect(t)}
              className={`mt-8 inline-flex justify-center rounded-full px-4 py-3 font-semibold transition-opacity hover:opacity-90 ${
                t.highlight ? "bg-gold text-gold-foreground" : "border border-foreground/30 text-foreground"
              }`}
            >
              {t.cta}
            </button>
          </div>
        ))}
        </div>
      </div>

      <div className="my-20"><div className="divider-gold" /></div>

      <div className="max-w-3xl">
        <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Add-Ons</div>
        <h2 className="mt-4 font-display text-3xl md:text-4xl font-bold">Boost your reach.</h2>
        <p className="mt-3 text-muted-foreground">Pay-as-you-go promotions available on every plan.</p>
      </div>
      <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {ADDONS.map((a) => (
          <div key={a.name} className="rounded-2xl border border-border bg-card p-7 card-hover-gold flex flex-col">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-xl font-bold">{a.name}</h3>
              <span className="text-2xl text-gold font-bold tracking-tight">{a.price}</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed flex-1">{a.desc}</p>
            <button
              type="button"
              onClick={() => {
                if (a.route) {
                  navigate({ to: a.route as any });
                  return;
                }
                handleAddon(a.priceId);
              }}
              className="mt-5 inline-flex justify-center rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold/20 transition"
            >
              {a.cta ?? `Buy ${a.name}`}
            </button>
          </div>
        ))}
      </div>

      <div className="my-20"><div className="divider-gold" /></div>

      <VerificationCard />

      <p className="mt-16 text-xs text-muted-foreground text-center pb-16">
        Cancel anytime from your dashboard.
      </p>
      </section>

      <Dialog open={isOpen} onOpenChange={(o) => { if (!o) closeCheckout(); }}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          <div className="p-2">{checkoutElement}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}
