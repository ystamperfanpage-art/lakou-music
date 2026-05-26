import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, Search, Mail, Pencil, ArrowUpRight, Briefcase, UserPlus, Star, Globe2, Ticket, QrCode } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { PROFILES, JOBS } from "@/lib/mock-data";
import { TypeBadge } from "@/components/TypeBadge";
import { PartnerBadge } from "@/lib/distribution";
import { useDistroLinkProps } from "@/lib/settings-context";
import { useAuth, type Plan } from "@/lib/auth-context";
import { createPortalSession } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { toast } from "sonner";
import { MySnippetCard } from "@/components/MySnippetCard";
import { MyVotesCard } from "@/components/MyVotesCard";
import { getMyHostSummary } from "@/lib/tickets.functions";
import { MyTicketsSection } from "@/components/MyTicketsSection";
import { ArtistEngagementDashboard } from "@/components/insights/ArtistEngagementDashboard";
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Lakou Music" },
      { name: "description", content: "Your Lakou Music member dashboard." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DashboardPage,
});

function DashboardGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login", replace: true });
  }, [loading, user, navigate]);
  if (loading || !user) {
    return <div className="container mx-auto px-4 py-20 text-muted-foreground">Loading…</div>;
  }
  return <>{children}</>;
}

// Mock signed-in member profile (real plan comes from auth context)
const ME = {
  name: "Micheline Blanc",
  firstName: "Micheline",
  type: "Artist" as const,
  location: "Port-au-Prince, HT",
  bio: "Kreyòl singer-songwriter weaving kompa, soul and rasin into intimate, modern records.",
  tags: ["Kompa", "Soul", "Kreyòl"],
};

const PLAN_LABEL: Record<Plan, string> = { free: "Free", pro: "Pro", industry: "Industry" };
const PLAN_PRICE: Record<Plan, string> = { free: "$0 / month", pro: "$15 / month", industry: "$35 / month" };

function DashboardPage() {
  return (
    <DashboardGate>
      <DashboardInner />
    </DashboardGate>
  );
}

function DashboardInner() {
  const distroLinkProps = useDistroLinkProps("dashboard");
  const matchedJobs = JOBS.slice(0, 3);
  const suggestions = PROFILES.filter((p) => p.name !== ME.name).slice(0, 3);
  const { plan, isPaidMember, roleLabel, user } = useAuth();
  const currentPlan: Plan = plan ?? "free";
  const planLabel = PLAN_LABEL[currentPlan];
  const [portalLoading, setPortalLoading] = useState(false);

  const firstName =
    ((user?.user_metadata as { first_name?: string } | undefined)?.first_name) ||
    user?.email?.split("@")[0] ||
    ME.firstName;

  const handleManagePlan = async () => {
    setPortalLoading(true);
    try {
      const url = await createPortalSession({ data: { environment: getStripeEnvironment(), returnUrl: window.location.href } });
      window.open(url, "_blank");
    } catch (e: any) {
      toast.error("Could not open billing portal", { description: e?.message });
    } finally {
      setPortalLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 md:py-16 max-w-6xl">
      {/* Welcome */}
      <div className="mb-10">
        <div className="text-xs uppercase tracking-[0.25em] text-gold mb-3">
          {isPaidMember ? `${roleLabel} Dashboard` : "My Account"}
        </div>
        <h1 className="font-display text-4xl md:text-5xl tracking-tight">
          Welcome back, <span className="text-gold">{firstName}</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          {isPaidMember
            ? "Here's what's happening with your profile this month."
            : "You're on a free account. Upgrade to Pro or Industry to become a Member and unlock the full platform."}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Card */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-gold to-gold/40 flex items-center justify-center text-2xl font-display font-bold text-gold-foreground">
                {ME.firstName[0]}
              </div>
              <div>
                <div className="font-display text-xl">{ME.name}</div>
                <div className="text-sm text-muted-foreground">{ME.location}</div>
                <div className="mt-2"><TypeBadge type={ME.type} /></div>
              </div>
            </div>
          </div>
          <p className="mt-5 text-sm text-muted-foreground leading-relaxed">{ME.bio}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {ME.tags.map((t) => (
              <span key={t} className="text-xs px-2.5 py-1 rounded-full border border-border bg-background/50 text-muted-foreground">{t}</span>
            ))}
          </div>
          <button className="mt-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold/20 transition">
            <Pencil className="h-4 w-4" /> Edit Profile
          </button>
        </div>

        {/* Plan Card */}
        <div className="rounded-2xl border border-border bg-card p-6 flex flex-col">
          <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Current Plan</div>
          <div className="mt-3 flex items-baseline gap-3">
            <div className="font-display text-4xl text-gold">{planLabel}</div>
            <div className="text-sm text-muted-foreground">{PLAN_PRICE[currentPlan]}</div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground leading-relaxed flex-1">
            {currentPlan === "free"
              ? "You're on the Free plan. Upgrade to Pro for priority search, verified badge and unlimited applications."
              : "Thanks for supporting Lakou Music. Manage your subscription anytime."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {currentPlan === "free" ? (
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90 transition"
              >
                <Star className="h-4 w-4" /> Upgrade to Pro
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleManagePlan}
                disabled={portalLoading}
                className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-accent transition disabled:opacity-50"
              >
                {portalLoading ? "Opening…" : "Manage Plan"}
              </button>
            )}
          </div>
        </div>

        {/* Stats — full width */}
        <div className="md:col-span-2 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl">Your Stats</h2>
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">This month</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Stat icon={<Eye className="h-5 w-5" />} label="Profile Views" value="1,248" delta="+12%" />
            <Stat icon={<Search className="h-5 w-5" />} label="Search Appearances" value="342" delta="+5%" />
            <Stat icon={<Mail className="h-5 w-5" />} label="Contact Requests" value="17" delta="+3" />
          </div>
        </div>

        {/* New Opportunities */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-gold" /> New Opportunities
            </h2>
            <Link to="/jobs" className="text-xs uppercase tracking-[0.2em] text-gold hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {matchedJobs.map((j) => (
              <div key={j.id} className="rounded-xl border border-border/60 p-4 hover:border-gold/40 transition">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold leading-tight">{j.title}</div>
                    <div className="text-xs text-muted-foreground mt-1">{j.company} · {j.location}</div>
                  </div>
                  <div className="text-sm text-gold font-semibold whitespace-nowrap">{j.budget}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Suggested Connections */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-gold" /> Suggested Connections
            </h2>
            <Link to="/directory" className="text-xs uppercase tracking-[0.2em] text-gold hover:underline">Browse all</Link>
          </div>
          <div className="space-y-3">
            {suggestions.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border/60 p-3 hover:border-gold/40 transition">
                <div className="h-11 w-11 rounded-full bg-gradient-to-br from-gold/60 to-gold/20 flex items-center justify-center font-display font-bold text-gold-foreground">
                  {p.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{p.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{p.type} · {p.location}</div>
                </div>
                <button className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10 transition">
                  Connect <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Distribution */}
        <div className="md:col-span-2 rounded-2xl border border-gold/30 bg-gradient-to-br from-[#161616] to-card p-6 relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-gold/10 via-transparent to-transparent" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="max-w-xl">
              <div className="flex items-center gap-2">
                <div className="text-xs uppercase tracking-[0.25em] text-gold flex items-center gap-2">
                  <Globe2 className="h-4 w-4" /> Distribution
                </div>
                <PartnerBadge />
              </div>
              <h2 className="mt-3 font-display text-2xl">Get Your Music on 150+ Platforms</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Exclusive rates for Lakou Music members through our DistroKid partnership.
              </p>
            </div>
            <a
              {...distroLinkProps}
              className="inline-flex items-center justify-center rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 whitespace-nowrap"
            >
              Get Started with Distribution
            </a>
          </div>
        </div>

        {/* Discovery — My Snippet + My Votes */}
        <MySnippetCard />
        <MyVotesCard />


        {/* Engagement Insights */}
        {user && (
          <div className="md:col-span-3">
            <ArtistEngagementDashboard artistId={user.id} artistName={ME.name} />
          </div>
        )}
        {/* My Events */}
        <div className="md:col-span-2 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-2xl">My Events</h2>
            <Link to="/events" className="text-xs uppercase tracking-[0.2em] text-gold hover:underline">
              Post or manage events →
            </Link>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            {currentPlan === "free" && "Free members: $50 per event flyer post."}
            {currentPlan === "pro" && "Pro members: 1 free post per week, resets Monday. Extras $25."}
            {currentPlan === "industry" && "Industry members: 3 free posts per week, resets Monday. Extras $15."}
          </p>
          <MyTicketSales />
        </div>

        {/* My Tickets (buyer view) */}
        <MyTicketsSection />
      </div>
    </div>
  );
}

function MyTicketSales() {
  const fetchSummary = useServerFn(getMyHostSummary);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetchSummary()
      .then((d) => setEvents(Array.isArray(d) ? (d as any[]).filter((e) => e.ticketing_enabled || e.gross_sales_cents > 0) : []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [fetchSummary]);

  if (loading) return null;
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gold/30 bg-gold/5 p-4 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2 text-gold font-semibold"><Ticket className="h-4 w-4" /> Ticket sales</span>
        <p className="mt-2">Enable ticket sales on any event to track attendees, scan tickets at the door, and view your payout balance here.</p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="text-xs uppercase tracking-wider text-gold font-semibold inline-flex items-center gap-2">
        <Ticket className="h-4 w-4" /> Ticket Sales
      </div>
      {events.map((e) => {
        const status = (e.payout_status ?? 'pending') as 'pending' | 'paid' | 'on_hold';
        const statusStyle =
          status === 'paid'
            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            : status === 'on_hold'
            ? 'bg-red-500/15 text-red-400 border-red-500/30'
            : 'bg-gold/15 text-gold border-gold/30';
        const statusLabel = status === 'on_hold' ? 'On Hold' : status === 'paid' ? 'Paid' : 'Pending';
        const expected = e.expected_payout_at ? new Date(e.expected_payout_at) : null;
        return (
          <div key={e.id} className="rounded-xl border border-border bg-background/40 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-semibold">{e.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusStyle}`}>{statusLabel}</span>
                  {expected && status !== 'paid' && (
                    <span>Expected {expected.toLocaleDateString()}</span>
                  )}
                  {e.last_payout_at && (
                    <span>· Last paid {new Date(e.last_payout_at).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link to="/scan/$eventId" params={{ eventId: e.id }} title="Scanner"
                  className="rounded-full border border-gold/40 bg-gold/10 p-2 text-gold hover:bg-gold/20">
                  <QrCode className="h-4 w-4" />
                </Link>
                <Link to="/host/$eventId" params={{ eventId: e.id }}
                  className="rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-gold-foreground hover:opacity-90">
                  Manage
                </Link>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <PayoutCell label="Gross" value={(e.gross_sales_cents ?? 0) / 100} />
              <PayoutCell label="Refunds" value={-((e.refunds_cents ?? 0) / 100)} tone="muted" />
              <PayoutCell label="Fees" value={-((e.fees_collected_cents ?? 0) / 100)} tone="muted" />
              <PayoutCell label="Payout Owed" value={(e.balance_cents ?? 0) / 100} tone="gold" />
            </div>
            {status === 'on_hold' && e.on_hold_reason && (
              <p className="mt-2 text-xs text-red-400">Hold reason: {e.on_hold_reason}</p>
            )}
          </div>
        );
      })}

    </div>
  );
}

function PayoutCell({ label, value, tone }: { label: string; value: number; tone?: 'gold' | 'muted' }) {
  const cls = tone === 'gold' ? 'text-gold' : tone === 'muted' ? 'text-muted-foreground' : 'text-foreground';
  const sign = value < 0 ? '-' : '';
  return (
    <div className="rounded-lg border border-border/50 bg-background/60 p-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`mt-0.5 text-sm font-semibold ${cls}`}>{sign}${Math.abs(value).toFixed(2)}</div>
    </div>
  );
}


function Stat({ icon, label, value, delta }: { icon: React.ReactNode; label: string; value: string; delta: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <span className="text-gold">{icon}</span> {label}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <div className="font-display text-3xl">{value}</div>
        <div className="text-xs text-emerald-400">{delta}</div>
      </div>
    </div>
  );
}
