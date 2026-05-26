import { createFileRoute, Link } from '@tanstack/react-router';
import { useI18n } from '@/lib/i18n';
import { useEffect, useMemo, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Calendar, MapPin, ExternalLink, Ticket, Search, Globe, Sparkles } from 'lucide-react';
import { listLiveEvents } from '@/utils/events.functions';
import { PaymentTestModeBanner } from '@/components/PaymentTestModeBanner';

export const Route = createFileRoute('/events')({
  head: () => ({
    meta: [
      { title: 'Events — Lakou Music' },
      { name: 'description', content: 'Discover Haitian music events posted by the Lakou Music community — concerts, showcases, networking nights and workshops.' },
      { property: 'og:title', content: 'Lakou Music Events' },
      { property: 'og:description', content: 'Where Haitian music gathers.' },
    ],
  }),
  component: EventsPage,
});

type EventRow = {
  id: string;
  name: string;
  event_type: string;
  event_date: string;
  end_at?: string | null;
  venue: string;
  city: string;
  country: string;
  description: string;
  flyer_url: string;
  external_link: string | null;
  created_at: string;
  ticketing_enabled?: boolean;
  category?: string | null;
  tags?: string[] | null;
  location_type?: string | null;
};

const TYPES = ['All', 'Concert', 'Showcase', 'Networking', 'Workshop', 'Festival'] as const;
const DATE_RANGES = ['All Upcoming', 'Today', 'This Week', 'This Month'] as const;
const SORTS = ['Soonest Date', 'Newest Posted'] as const;

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function fmtFeatured(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function EventsPage() {
  const fetchLive = useServerFn(listLiveEvents);
  const { t: tr } = useI18n();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<(typeof TYPES)[number]>('All');
  const [city, setCity] = useState('All');
  const [range, setRange] = useState<(typeof DATE_RANGES)[number]>('All Upcoming');
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Soonest Date');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);

  useEffect(() => {
    fetchLive()
      .then((d) => setEvents(d as EventRow[]))
      .finally(() => setLoading(false));
  }, [fetchLive]);

  const cities = useMemo(
    () => ['All', ...Array.from(new Set(events.map((e) => e.city).filter(Boolean))).sort()],
    [events],
  );

  const filtered = useMemo(() => {
    const now = Date.now();
    const dayEnd = now + 24 * 3600 * 1000;
    const weekEnd = now + 7 * 24 * 3600 * 1000;
    const monthEnd = now + 31 * 24 * 3600 * 1000;
    const q = query.trim().toLowerCase();

    let list = events
      .filter((e) => (type === 'All' ? true : e.event_type === type))
      .filter((e) => (city === 'All' ? true : e.city === city))
      .filter((e) => (onlineOnly ? e.location_type === 'online' || e.location_type === 'hybrid' : true))
      .filter((e) => (freeOnly ? !e.ticketing_enabled : true))
      .filter((e) => {
        const t = new Date(e.event_date).getTime();
        if (range === 'Today') return t <= dayEnd;
        if (range === 'This Week') return t <= weekEnd;
        if (range === 'This Month') return t <= monthEnd;
        return true;
      })
      .filter((e) => {
        if (!q) return true;
        return (
          e.name.toLowerCase().includes(q) ||
          e.description?.toLowerCase().includes(q) ||
          e.city?.toLowerCase().includes(q) ||
          e.venue?.toLowerCase().includes(q) ||
          (e.tags ?? []).some((t) => t.toLowerCase().includes(q))
        );
      });

    if (sort === 'Soonest Date') {
      list = list.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
    } else {
      list = list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return list;
  }, [events, type, city, range, sort, query, onlineOnly, freeOnly]);

  // Featured = soonest upcoming event overall (not affected by filters)
  const featured = useMemo(() => {
    return [...events].sort(
      (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime(),
    )[0];
  }, [events]);

  const activeFiltersCount = [
    type !== 'All',
    city !== 'All',
    range !== 'All Upcoming',
    onlineOnly,
    freeOnly,
    query.trim().length > 0,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setQuery(''); setType('All'); setCity('All');
    setRange('All Upcoming'); setSort('Soonest Date');
    setOnlineOnly(false); setFreeOnly(false);
  };

  return (
    <>
      <PaymentTestModeBanner />

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1920&q=80"
          alt="Concert crowd in dramatic lighting"
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
        />
        <div className="absolute inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.65)' }} />
        <div className="relative container mx-auto px-4 py-24 md:py-32 max-w-4xl text-center">
          <h1 className="font-display text-5xl md:text-7xl font-bold text-foreground">
            {tr("events.title")}
          </h1>
          <p className="mt-5 text-lg md:text-xl text-foreground/80">
            Discover concerts, showcases, networking nights and workshops — posted by the Lakou Music community.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#events-grid"
              className="rounded-full border border-white/40 px-6 py-3 font-semibold text-foreground hover:bg-background/10 transition">
              Browse Events
            </a>
            <Link to="/create-event"
              className="rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 transition">
              Post Your Event
            </Link>
          </div>
        </div>
      </section>

      {/* Featured event banner */}
      {featured && (
        <section className="container mx-auto px-4 -mt-10 md:-mt-16 relative z-10">
          <Link to="/events/$eventId" params={{ eventId: featured.id }}
            className="group block relative overflow-hidden rounded-3xl border border-gold/30 bg-card shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]">
            <div className="grid md:grid-cols-[1fr_1.4fr]">
              <div className="relative h-56 md:h-auto md:min-h-[280px] overflow-hidden">
                <img src={featured.flyer_url} alt={featured.name}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-r from-card via-card/40 to-transparent md:bg-gradient-to-r" />
              </div>
              <div className="p-6 md:p-8 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-gold mb-3">
                  <Sparkles className="h-3.5 w-3.5" /> Featured · Up next
                </div>
                <h2 className="font-display text-3xl md:text-4xl font-bold leading-tight">
                  {featured.name}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-gold" />{fmtFeatured(featured.event_date)}</span>
                  <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-gold" />{featured.city}, {featured.country}</span>
                </div>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground group-hover:opacity-90 transition">
                    {featured.ticketing_enabled ? <><Ticket className="h-4 w-4" /> Get Tickets</> : 'View Event'}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* How it works */}
      <section className="container mx-auto px-4 py-20 max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">How it works</div>
          <h2 className="mt-3 font-display text-3xl md:text-4xl">Two steps. That's it.</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Step n={1} title="Post Your Flyer">
            Upload your event flyer and details. Free members pay $50 per post.
            Pro members get 1 free post per week. Industry members get 3 free posts per week.
          </Step>
          <Step n={2} title="Get Discovered">
            Your event is seen by every Haitian music professional and fan on the Lakou Music network.
          </Step>
        </div>
      </section>

      {/* Filter bar */}
      <section id="events-grid" className="container mx-auto px-4 pb-6 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, venue, city, or tag…"
            className="w-full rounded-full border border-border bg-card pl-11 pr-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/50"
          />
        </div>

        {/* Type chips */}
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => {
            const active = type === t;
            return (
              <button key={t} onClick={() => setType(t)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider border transition ${
                  active
                    ? 'border-gold bg-gold text-gold-foreground'
                    : 'border-border text-muted-foreground hover:border-gold/40 hover:text-foreground'
                }`}>
                {t}
              </button>
            );
          })}
        </div>

        {/* Secondary filters */}
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Select value={city} onChange={setCity} options={cities} label="City" />
            <Select value={range} onChange={(v) => setRange(v as any)} options={DATE_RANGES as any} label="Date" />
            <Select value={sort} onChange={(v) => setSort(v as any)} options={SORTS as any} label="Sort" />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Toggle label="Online" icon={<Globe className="h-3.5 w-3.5" />} active={onlineOnly} onChange={setOnlineOnly} />
            <Toggle label="Free" active={freeOnly} onChange={setFreeOnly} />
            {activeFiltersCount > 0 && (
              <button onClick={resetFilters}
                className="text-xs font-semibold uppercase tracking-wider text-gold hover:underline">
                Clear ({activeFiltersCount})
              </button>
            )}
          </div>
        </div>

        {!loading && (
          <div className="text-xs text-muted-foreground">
            Showing <span className="text-foreground font-semibold">{filtered.length}</span> of {events.length} event{events.length === 1 ? '' : 's'}
          </div>
        )}
      </section>

      {/* Cards */}
      <section className="container mx-auto px-4 pb-20">
        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0,1,2,3,4,5].map((i) => (
              <div key={i} className="h-[380px] rounded-2xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground rounded-2xl border border-dashed border-border">
            <p>No events match those filters yet.</p>
            {activeFiltersCount > 0 && (
              <button onClick={resetFilters}
                className="mt-4 inline-flex items-center rounded-full border border-gold/40 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-gold hover:bg-gold/10">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        )}
      </section>
    </>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-8">
      <div className="font-display text-5xl text-gold">{n}</div>
      <h3 className="mt-3 font-display text-2xl">{title}</h3>
      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{children}</p>
    </div>
  );
}

function Select({ value, onChange, options, label }: {
  value: string; onChange: (v: string) => void; options: readonly string[]; label: string;
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="uppercase tracking-wider text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="rounded-full border border-border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-gold">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

function Toggle({ label, active, onChange, icon }: {
  label: string; active: boolean; onChange: (v: boolean) => void; icon?: React.ReactNode;
}) {
  return (
    <button type="button" onClick={() => onChange(!active)}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
        active
          ? 'border-gold bg-gold/10 text-gold'
          : 'border-border text-muted-foreground hover:border-gold/40 hover:text-foreground'
      }`}>
      {icon}{label}
    </button>
  );
}

function EventCard({ event }: { event: EventRow }) {
  const isOnline = event.location_type === 'online' || event.location_type === 'hybrid';
  const cta = event.ticketing_enabled ? (
    <Link to="/events/$eventId" params={{ eventId: event.id }}
      className="inline-flex items-center gap-1 rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90">
      <Ticket className="h-3.5 w-3.5" /> Buy Tickets
    </Link>
  ) : event.external_link ? (
    <a href={event.external_link} target="_blank" rel="noreferrer"
      className="inline-flex items-center gap-1 rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90">
      More Info <ExternalLink className="h-3.5 w-3.5" />
    </a>
  ) : (
    <Link to="/events/$eventId" params={{ eventId: event.id }}
      className="inline-flex items-center rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90">
      View Event
    </Link>
  );
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-card h-[380px]">
      <Link to="/events/$eventId" params={{ eventId: event.id }} className="absolute inset-0 z-0" aria-label={event.name}>
        <img src={event.flyer_url} alt={`${event.name} flyer`} loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent" />
      </Link>

      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-2">
        <span className="rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider border border-gold/40 bg-black/40 backdrop-blur-sm text-gold">
          {event.event_type}
        </span>
        {isOnline && (
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider border border-gold/40 bg-black/40 backdrop-blur-sm text-gold inline-flex items-center gap-1">
            <Globe className="h-3 w-3" />
          </span>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-5 flex flex-col gap-3">
        <span className="inline-flex items-center gap-1 text-xs text-gold">
          <Calendar className="h-3.5 w-3.5" /> {fmtDate(event.event_date)}
        </span>
        <h3 className="font-display text-2xl md:text-3xl font-bold text-foreground leading-tight line-clamp-2">
          {event.name}
        </h3>
        <div className="inline-flex items-center gap-1 text-sm text-foreground/80">
          <MapPin className="h-4 w-4 text-gold" /> {event.city}, {event.country}
        </div>
        <div className="pt-1 pointer-events-auto">{cta}</div>
      </div>
    </article>
  );
}
