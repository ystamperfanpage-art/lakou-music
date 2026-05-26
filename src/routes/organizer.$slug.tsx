import { createFileRoute, Link, useParams } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Calendar, MapPin, Ticket, ExternalLink, Globe, Instagram, ArrowLeft } from 'lucide-react';
import { getPublicOrganizerProfile } from '@/lib/organizer.functions';

export const Route = createFileRoute('/organizer/$slug')({
  head: () => ({
    meta: [
      { title: 'Organizer — Lakou Music' },
      { name: 'description', content: 'Events from this Lakou Music organizer.' },
    ],
  }),
  component: PublicOrganizerPage,
});

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function PublicOrganizerPage() {
  const { slug } = useParams({ from: '/organizer/$slug' });
  const fetchProfile = useServerFn(getPublicOrganizerProfile);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile({ data: { slug } }).then(setData).finally(() => setLoading(false));
  }, [slug, fetchProfile]);

  if (loading) return <div className="container mx-auto px-4 py-20 text-muted-foreground">Loading…</div>;

  if (!data) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl mb-4">Organizer not found</h1>
        <p className="text-muted-foreground mb-6">This organizer page is private or doesn't exist.</p>
        <Link to="/events" className="text-gold hover:underline">Browse events</Link>
      </div>
    );
  }

  const { profile, events } = data;
  const instagramUrl = profile.instagram
    ? `https://instagram.com/${profile.instagram.replace(/^@/, '')}`
    : null;

  return (
    <>
      {/* Hero */}
      <section className="border-b border-gold/15 bg-card/30">
        <div className="container mx-auto px-4 py-12 max-w-5xl">
          <Link to="/events"
            className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-gold hover:underline mb-6">
            <ArrowLeft className="h-3 w-3" /> All Events
          </Link>
          <div className="flex flex-col md:flex-row gap-6 md:items-center">
            {profile.photo_url ? (
              <img src={profile.photo_url} alt={profile.display_name}
                className="h-28 w-28 rounded-full object-cover border-2 border-gold/40" />
            ) : (
              <div className="h-28 w-28 rounded-full bg-gold/10 border-2 border-gold/40 flex items-center justify-center font-display text-gold text-5xl">
                {profile.display_name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Organizer</div>
              <h1 className="font-display text-4xl md:text-5xl font-bold">{profile.display_name}</h1>
              {profile.bio && (
                <p className="mt-3 text-sm leading-relaxed text-foreground/85 max-w-2xl whitespace-pre-wrap">{profile.bio}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-3">
                {profile.website && (
                  <a href={profile.website} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10">
                    <Globe className="h-3.5 w-3.5" /> Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {instagramUrl && (
                  <a href={instagramUrl} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-1.5 text-xs font-semibold text-gold hover:bg-gold/10">
                    <Instagram className="h-3.5 w-3.5" /> {profile.instagram}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Events */}
      <section className="container mx-auto px-4 py-12 max-w-5xl">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-display text-3xl text-gold">Upcoming events</h2>
          <span className="text-xs text-muted-foreground">{events.length} event{events.length === 1 ? '' : 's'}</span>
        </div>

        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
            No upcoming events from this organizer yet. Check back soon.
          </div>
        ) : (
          <div className="space-y-4">
            {events.map((e: any) => (
              <Link key={e.id} to="/events/$eventId" params={{ eventId: e.id }}
                className="group block rounded-2xl border border-border bg-card overflow-hidden hover:border-gold/40 transition">
                <div className="grid md:grid-cols-[220px_1fr_auto] gap-4 items-center">
                  <img src={e.flyer_url} alt="" className="h-40 w-full md:h-full md:w-[220px] object-cover" />
                  <div className="px-4 py-4 min-w-0">
                    <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border border-gold/40 bg-gold/10 text-gold">
                      {e.event_type}
                    </span>
                    <h3 className="mt-2 font-display text-2xl group-hover:text-gold transition-colors">{e.name}</h3>
                    <div className="mt-2 text-sm text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-gold" />{fmtDate(e.event_date)}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-gold" />{e.venue} · {e.city}, {e.country}</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground group-hover:opacity-90">
                      {e.ticketing_enabled ? <><Ticket className="h-3.5 w-3.5" /> Get Tickets</> : 'View Event'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
