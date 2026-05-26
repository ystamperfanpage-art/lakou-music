import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import {
  Calendar, MapPin, Ticket, TrendingUp, Wallet, Trophy, DollarSign,
  Plus, BarChart3, Settings, ExternalLink, Globe, Copy, CheckCircle2, Eye, EyeOff,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  getMyOrganizerStats, getMyOrganizerProfile, upsertMyOrganizerProfile, slugify,
} from '@/lib/organizer.functions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

export const Route = createFileRoute('/organizer/')({
  head: () => ({
    meta: [
      { title: 'Organizer Dashboard — Lakou Music' },
      { name: 'robots', content: 'noindex,nofollow' },
    ],
  }),
  component: OrganizerDashboardPage,
});

const dollars = (c: number) => `$${(c / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function OrganizerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fetchStats = useServerFn(getMyOrganizerStats);
  const fetchProfile = useServerFn(getMyOrganizerProfile);

  const [stats, setStats] = useState<any | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'upcoming' | 'past' | 'payouts' | 'profile'>('overview');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([fetchStats(), fetchProfile()]);
      setStats(s); setProfile(p);
    } finally { setLoading(false); }
  }, [fetchStats, fetchProfile]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: '/login', replace: true });
      return;
    }
    void load();
  }, [authLoading, user, load, navigate]);

  if (authLoading || !user) return null;


  const t = stats?.totals ?? { events: 0, tickets_sold: 0, gross_cents: 0, fees_cents: 0, paid_cents: 0, balance_cents: 0, avg_ticket_cents: 0 };
  const upcoming = (stats?.upcoming ?? []) as any[];
  const past = (stats?.past ?? []) as any[];
  const payouts = (stats?.payouts ?? []) as any[];

  return (
    <section className="container mx-auto px-4 py-10 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-gold">Lakou Music · Organizer</div>
          <h1 className="mt-2 font-display text-4xl md:text-5xl">Organizer Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">All of your events, sales, and payouts in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {profile?.is_public && profile.slug && (
            <Link to="/organizer/$slug" params={{ slug: profile.slug }}
              className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold/10">
              <Eye className="h-4 w-4" /> View public page
            </Link>
          )}
          <Link to="/create-event"
            className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90">
            <Plus className="h-4 w-4" /> Create new event
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        <Stat icon={<Calendar className="h-4 w-4" />} label="Events hosted" value={String(t.events)} />
        <Stat icon={<Ticket className="h-4 w-4" />} label="Tickets sold" value={t.tickets_sold.toLocaleString()} />
        <Stat icon={<TrendingUp className="h-4 w-4" />} label="Gross revenue" value={dollars(t.gross_cents)} />
        <Stat icon={<DollarSign className="h-4 w-4" />} label="Avg ticket" value={dollars(t.avg_ticket_cents)} />
        <Stat icon={<BarChart3 className="h-4 w-4" />} label="Platform fees" value={dollars(t.fees_cents)} />
        <Stat icon={<Wallet className="h-4 w-4" />} label="Total paid out" value={dollars(t.paid_cents)} />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border mb-6 overflow-x-auto">
        {(['overview', 'upcoming', 'past', 'payouts', 'profile'] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)}
            className={`whitespace-nowrap px-4 py-2 text-sm font-semibold uppercase tracking-wider transition border-b-2 ${
              tab === k ? 'border-gold text-gold' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}>
            {k}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground">Loading…</div>
      ) : (
        <>
          {tab === 'overview' && (
            <OverviewTab stats={stats} onJump={(k) => setTab(k)} />
          )}
          {tab === 'upcoming' && <EventList events={upcoming} emptyText="No upcoming events. Create one to start selling tickets." kind="upcoming" />}
          {tab === 'past' && <EventList events={past} emptyText="No past events yet." kind="past" />}
          {tab === 'payouts' && <PayoutsTable payouts={payouts} />}
          {tab === 'profile' && <ProfileEditor profile={profile} onSaved={() => void load()} />}
        </>
      )}
    </section>
  );
}

function OverviewTab({ stats, onJump }: { stats: any; onJump: (k: 'upcoming' | 'past' | 'payouts' | 'profile') => void }) {
  const upcoming = (stats?.upcoming ?? []).slice(0, 3) as any[];
  const best = stats?.best_event;
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <div className="rounded-2xl border border-gold/20 bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl">Next 3 events</h2>
            <button onClick={() => onJump('upcoming')}
              className="text-xs uppercase tracking-wider text-gold hover:underline">View all →</button>
          </div>
          {upcoming.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No upcoming events. <Link to="/create-event" className="text-gold hover:underline">Create one</Link>.
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((e: any) => <UpcomingRow key={e.id} event={e} />)}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {best && best.tickets_sold > 0 && (
          <div className="rounded-2xl border border-gold/30 bg-gold/5 p-6">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gold mb-3">
              <Trophy className="h-4 w-4" /> Best performing event
            </div>
            <h3 className="font-display text-xl">{best.name}</h3>
            <div className="mt-2 text-sm text-muted-foreground">{best.venue} · {best.city}</div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs uppercase text-muted-foreground">Tickets</dt>
                <dd className="font-display text-2xl text-gold">{best.tickets_sold}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-muted-foreground">Gross</dt>
                <dd className="font-display text-2xl text-gold">{dollars(best.gross_sales_cents)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-display text-xl mb-2">Payout method</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Lakou Music sends manual payouts via Zelle, PayPal, Cash App, or bank transfer about 7 days after each event.
          </p>
          <button onClick={() => onJump('profile')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-sm font-semibold text-gold hover:bg-gold/10">
            <Settings className="h-4 w-4" /> Manage payout preferences
          </button>
        </div>
      </div>
    </div>
  );
}

function UpcomingRow({ event }: { event: any }) {
  const date = new Date(event.event_date);
  return (
    <Link to="/host/$eventId" params={{ eventId: event.id }}
      className="flex items-center gap-4 rounded-xl border border-border bg-background/40 p-3 hover:border-gold/40 transition">
      <img src={event.flyer_url} alt="" className="h-16 w-16 rounded-lg object-cover border border-border" />
      <div className="flex-1 min-w-0">
        <div className="font-semibold truncate">{event.name}</div>
        <div className="text-xs text-muted-foreground inline-flex items-center gap-3 mt-1">
          <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3 text-gold" />{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-gold" />{event.city}</span>
        </div>
      </div>
      <div className="text-right">
        <div className="font-display text-xl text-gold">{event.tickets_sold}</div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">tickets · {dollars(event.gross_sales_cents)}</div>
      </div>
    </Link>
  );
}

function EventList({ events, emptyText, kind }: { events: any[]; emptyText: string; kind: 'upcoming' | 'past' }) {
  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
        {emptyText}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {events.map((e) => (
        <article key={e.id} className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="grid md:grid-cols-[200px_1fr_auto] gap-4 items-center">
            <img src={e.flyer_url} alt="" className="h-32 w-full md:h-full md:w-[200px] object-cover" />
            <div className="px-4 py-3 min-w-0">
              <h3 className="font-display text-2xl">{e.name}</h3>
              <div className="mt-1 text-sm text-muted-foreground inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-gold" />{new Date(e.event_date).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-gold" />{e.venue} · {e.city}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                <span><span className="text-muted-foreground">Sold:</span> <span className="font-semibold">{e.tickets_sold}</span></span>
                <span><span className="text-muted-foreground">Gross:</span> <span className="font-semibold text-gold">{dollars(e.gross_sales_cents)}</span></span>
                <span><span className="text-muted-foreground">Fees:</span> <span className="font-semibold">{dollars(e.fees_collected_cents)}</span></span>
                {kind === 'past' && (
                  <span><span className="text-muted-foreground">Paid out:</span> <span className="font-semibold">{dollars(e.paid_out_cents)}</span></span>
                )}
              </div>
            </div>
            <div className="p-4 flex flex-wrap gap-2 md:flex-col md:items-stretch">
              <Link to="/events/$eventId" params={{ eventId: e.id }}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-gold/40">
                <ExternalLink className="h-3.5 w-3.5" /> Public page
              </Link>
              <Link to="/host/$eventId" params={{ eventId: e.id }}
                className="inline-flex items-center justify-center gap-1 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-gold-foreground hover:opacity-90">
                Manage sales
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function PayoutsTable({ payouts }: { payouts: any[] }) {
  if (payouts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
        No payouts yet. Once your events conclude and payouts are issued, they'll appear here.
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-background/60 text-xs uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="text-left p-3">Date</th>
            <th className="text-left p-3">Event</th>
            <th className="text-left p-3">Method</th>
            <th className="text-left p-3">Reference</th>
            <th className="text-right p-3">Amount</th>
          </tr>
        </thead>
        <tbody>
          {payouts.map((p) => (
            <tr key={p.id} className="border-t border-border">
              <td className="p-3">{new Date(p.paid_at).toLocaleDateString()}</td>
              <td className="p-3">{p.event_name ?? '—'}</td>
              <td className="p-3 capitalize">{p.method}</td>
              <td className="p-3 text-muted-foreground">{p.reference || '—'}</td>
              <td className="p-3 text-right font-semibold text-gold">{dollars(p.amount_cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProfileEditor({ profile, onSaved }: { profile: any; onSaved: () => void }) {
  const upsert = useServerFn(upsertMyOrganizerProfile);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [slug, setSlug] = useState(profile?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!profile?.slug);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [photoUrl, setPhotoUrl] = useState(profile?.photo_url ?? '');
  const [website, setWebsite] = useState(profile?.website ?? '');
  const [instagram, setInstagram] = useState(profile?.instagram ?? '');
  const [isPublic, setIsPublic] = useState(!!profile?.is_public);
  const [payoutMethod, setPayoutMethod] = useState<string>(profile?.preferred_payout_method ?? '');
  const [payoutHandle, setPayoutHandle] = useState(profile?.payout_handle ?? '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slugTouched && displayName) setSlug(slugify(displayName));
  }, [displayName, slugTouched]);

  const publicUrl = useMemo(() => {
    if (typeof window === 'undefined' || !slug) return '';
    return `${window.location.origin}/organizer/${slug}`;
  }, [slug]);

  const copyUrl = async () => {
    if (!publicUrl) return;
    try { await navigator.clipboard.writeText(publicUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { toast.error('Could not copy'); }
  };

  const save = async () => {
    setSaving(true);
    try {
      await upsert({
        data: {
          slug: slug.trim().toLowerCase(),
          display_name: displayName.trim(),
          bio: bio.trim() || null,
          photo_url: photoUrl.trim() || null,
          website: website.trim() || null,
          instagram: instagram.trim() || null,
          is_public: isPublic,
          preferred_payout_method: (payoutMethod || null) as any,
          payout_handle: payoutHandle.trim() || null,
        },
      });
      toast.success('Organizer profile saved');
      onSaved();
    } catch (e: any) {
      toast.error('Could not save', { description: e?.message });
    } finally { setSaving(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div>
          <h2 className="font-display text-2xl">Public organizer page</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Like an Eventbrite organizer profile. Fans can follow you and see all your upcoming events on one page.
          </p>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-gold/20 bg-gold/5 p-4">
          <div>
            <div className="font-semibold inline-flex items-center gap-2">
              {isPublic ? <Eye className="h-4 w-4 text-gold" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
              Make page public
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {isPublic ? 'Anyone can view your page at the URL below.' : 'Your page is hidden from the public.'}
            </div>
          </div>
          <Switch checked={isPublic} onCheckedChange={setIsPublic} />
        </div>

        <Field label="Display name">
          <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} placeholder="Lakou Vibes Collective" />
        </Field>

        <Field label="Public URL">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground whitespace-nowrap">/organizer/</span>
            <Input
              value={slug}
              onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }}
              maxLength={40}
              placeholder="your-name"
            />
            {publicUrl && (
              <button type="button" onClick={copyUrl}
                className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10">
                {copied ? <><CheckCircle2 className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
              </button>
            )}
          </div>
          {publicUrl && <div className="mt-1 text-xs text-muted-foreground truncate">{publicUrl}</div>}
        </Field>

        <Field label="Bio">
          <Textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1000} rows={4}
            placeholder="Tell fans about your events…" />
        </Field>

        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Photo URL">
            <Input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://…" />
          </Field>
          <Field label="Website">
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yoursite.com" />
          </Field>
          <Field label="Instagram handle">
            <Input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourhandle" />
          </Field>
        </div>

        <div className="pt-4 border-t border-border">
          <h3 className="font-display text-xl mb-2">Payout preferences</h3>
          <p className="text-xs text-muted-foreground mb-4">
            We'll use this to send your event payouts. Stripe Connect is not enabled — Lakou Music issues payouts manually.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Preferred method">
              <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50">
                <option value="">—</option>
                <option value="zelle">Zelle</option>
                <option value="paypal">PayPal</option>
                <option value="cashapp">Cash App</option>
                <option value="bank">Bank transfer</option>
              </select>
            </Field>
            <Field label="Handle / email / account">
              <Input value={payoutHandle} onChange={(e) => setPayoutHandle(e.target.value)} placeholder="e.g. you@email.com or $cashtag" />
            </Field>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button onClick={save} disabled={saving || !displayName.trim() || slug.length < 3}
            className="bg-gold text-gold-foreground hover:bg-gold/90 rounded-full px-6">
            {saving ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-gold/20 bg-card p-5">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-gold mb-2">
            <Globe className="h-4 w-4" /> Preview
          </div>
          <div className="flex items-center gap-3">
            {photoUrl ? (
              <img src={photoUrl} alt="" className="h-14 w-14 rounded-full object-cover border border-gold/30" />
            ) : (
              <div className="h-14 w-14 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center font-display text-gold text-xl">
                {(displayName || '?').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-display text-lg truncate">{displayName || 'Your name'}</div>
              <div className="text-xs text-muted-foreground truncate">/organizer/{slug || 'your-name'}</div>
            </div>
          </div>
          {bio && <p className="mt-3 text-xs text-muted-foreground line-clamp-3">{bio}</p>}
        </div>
      </aside>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider">
        <span className="text-gold">{icon}</span>{label}
      </div>
      <div className="mt-2 font-display text-2xl">{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">{label}</span>
      {children}
    </label>
  );
}
