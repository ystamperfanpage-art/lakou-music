import { createFileRoute, Link, useParams } from '@tanstack/react-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Calendar, MapPin, ExternalLink, ArrowLeft, Star, Ticket, Clock, Globe, Tag, ChevronDown, Share2 } from 'lucide-react';
import { getEventById } from '@/utils/events.functions';
import { getEventTicketing } from '@/lib/tickets.functions';
import { TicketBuyModal } from '@/components/TicketBuyModal';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/events/$eventId')({
  head: () => ({
    meta: [
      { title: 'Event — Lakou Music' },
      { name: 'description', content: 'Event details on Lakou Music.' },
    ],
  }),
  component: EventDetailPage,
});

type Performer = { name: string; role?: string; image_url?: string };
type Faq = { q: string; a: string };

function fmtDateLong(iso: string, tz?: string | null) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
    timeZone: tz || undefined,
  });
}
function fmtTime(iso: string, tz?: string | null) {
  return new Date(iso).toLocaleString(undefined, {
    hour: 'numeric', minute: '2-digit',
    timeZone: tz || undefined,
  });
}

function EventDetailPage() {
  const { eventId } = useParams({ from: '/events/$eventId' });
  const fetchEvent = useServerFn(getEventById);
  const fetchTicketing = useServerFn(getEventTicketing);
  const [event, setEvent] = useState<any>(null);
  const [ticketing, setTicketing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [buyOpen, setBuyOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    Promise.all([
      fetchEvent({ data: { id: eventId } }).then(setEvent),
      fetchTicketing({ data: { eventId } }).then(setTicketing).catch(() => setTicketing(null)),
    ]).finally(() => setLoading(false));
  }, [eventId, fetchEvent, fetchTicketing]);

  if (loading) return <div className="container mx-auto px-4 py-20 text-muted-foreground">Loading…</div>;
  if (!event) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl mb-4">Event not found</h1>
        <Link to="/events" className="text-gold hover:underline">Back to events</Link>
      </div>
    );
  }

  const performers: Performer[] = Array.isArray(event.performers) ? event.performers : [];
  const faqs: Faq[] = Array.isArray(event.faqs) ? event.faqs : [];
  const tags: string[] = Array.isArray(event.tags) ? event.tags : [];
  const extraImages: string[] = Array.isArray(event.additional_images) ? event.additional_images : [];
  const gallery = [event.flyer_url, ...extraImages].filter(Boolean);

  const isOnline = event.location_type === 'online';
  const isHybrid = event.location_type === 'hybrid';
  const showAddress = event.address_visibility !== 'after_purchase';
  const minPriceCents = ticketing?.tiers?.length
    ? Math.min(...ticketing.tiers.map((t: any) => t.price_cents))
    : null;

  const share = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.share) {
      try { await navigator.share({ title: event.name, url }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
    catch { toast.error('Could not copy'); }
  };

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-gold/15">
        <img
          src={gallery[activeImage] || event.flyer_url}
          alt={`${event.name} cover`}
          className="absolute inset-0 h-full w-full object-cover opacity-30 blur-2xl scale-110"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
        <div className="relative container mx-auto px-4 pt-8 pb-12 max-w-6xl">
          <Link to="/events"
            className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-gold hover:underline mb-6">
            <ArrowLeft className="h-3 w-3" /> All Events
          </Link>

          <div className="grid lg:grid-cols-[1fr_380px] gap-8 lg:gap-12 items-start">
            {/* Left — main content */}
            <div className="space-y-8">
              <div className="rounded-2xl overflow-hidden border border-gold/20 bg-card aspect-[16/9]">
                <img src={gallery[activeImage] || event.flyer_url}
                  alt={`${event.name} flyer`}
                  className="w-full h-full object-cover" />
              </div>
              {gallery.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {gallery.map((src, i) => (
                    <button key={i} onClick={() => setActiveImage(i)}
                      className={cn(
                        'shrink-0 h-16 w-24 rounded-lg overflow-hidden border-2 transition',
                        i === activeImage ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-100',
                      )}>
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider border border-gold/40 bg-gold/10 text-gold">
                    {event.event_type}
                  </span>
                  {event.category && (
                    <span className="rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider border border-border bg-card text-muted-foreground">
                      {event.category}
                    </span>
                  )}
                  {isOnline && (
                    <span className="rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider border border-gold/40 bg-gold/10 text-gold inline-flex items-center gap-1">
                      <Globe className="h-3 w-3" /> Online
                    </span>
                  )}
                  {isHybrid && (
                    <span className="rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider border border-gold/40 bg-gold/10 text-gold">
                      Hybrid
                    </span>
                  )}
                </div>
                <h1 className="font-display text-4xl md:text-6xl font-bold leading-tight">{event.name}</h1>
                <p className="mt-3 text-sm text-muted-foreground">Hosted by <span className="text-foreground font-medium">{event.host_name}</span></p>
              </div>

              {/* Date / Location pills */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-gold/20 bg-card p-5">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gold mb-2">
                    <Calendar className="h-4 w-4" /> Date & Time
                  </div>
                  <div className="text-sm font-medium text-foreground">
                    {fmtDateLong(event.event_date, event.timezone)}
                  </div>
                  {event.end_at && (
                    <div className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Ends {fmtTime(event.end_at, event.timezone)}
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-gold/20 bg-card p-5">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gold mb-2">
                    <MapPin className="h-4 w-4" /> Location
                  </div>
                  {isOnline ? (
                    <div className="text-sm font-medium text-foreground">Online event</div>
                  ) : showAddress ? (
                    <>
                      <div className="text-sm font-medium text-foreground">{event.venue}</div>
                      <div className="text-xs text-muted-foreground mt-1">{event.city}, {event.country}</div>
                    </>
                  ) : (
                    <>
                      <div className="text-sm font-medium text-foreground">{event.city}, {event.country}</div>
                      <div className="text-xs text-muted-foreground mt-1">Exact address shared after ticket purchase</div>
                    </>
                  )}
                </div>
              </div>

              {/* About */}
              <div>
                <h2 className="font-display text-3xl text-gold mb-3">About this event</h2>
                <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                  {event.description}
                </p>
              </div>

              {/* Performers / Lineup */}
              {performers.length > 0 && (
                <div>
                  <h2 className="font-display text-3xl text-gold mb-4">Lineup</h2>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {performers.map((p, i) => (
                      <div key={i} className="rounded-xl border border-gold/15 bg-card p-4 flex items-center gap-3">
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} className="h-14 w-14 rounded-full object-cover border border-gold/30" />
                        ) : (
                          <div className="h-14 w-14 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center font-display text-gold text-xl">
                            {p.name.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground truncate">{p.name}</div>
                          {p.role && <div className="text-xs text-muted-foreground truncate">{p.role}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Map */}
              {!isOnline && showAddress && event.venue && (
                <div>
                  <h2 className="font-display text-3xl text-gold mb-3">Location</h2>
                  <div className="rounded-xl overflow-hidden border border-gold/20 aspect-[16/9]">
                    <iframe
                      title="Event location"
                      src={`https://www.google.com/maps?q=${encodeURIComponent(`${event.venue}, ${event.city}, ${event.country}`)}&output=embed`}
                      className="w-full h-full border-0"
                      loading="lazy"
                    />
                  </div>
                </div>
              )}

              {/* FAQs */}
              {faqs.length > 0 && (
                <div>
                  <h2 className="font-display text-3xl text-gold mb-4">Frequently asked</h2>
                  <div className="space-y-2">
                    {faqs.map((f, i) => (
                      <details key={i} className="group rounded-xl border border-gold/15 bg-card p-4">
                        <summary className="flex items-center justify-between cursor-pointer list-none font-semibold text-foreground">
                          <span>{f.q}</span>
                          <ChevronDown className="h-4 w-4 text-gold transition-transform group-open:rotate-180" />
                        </summary>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{f.a}</p>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-gold/10">
                  <Tag className="h-4 w-4 text-gold" />
                  {tags.map((t, i) => (
                    <span key={i} className="rounded-full px-3 py-0.5 text-xs border border-border bg-card text-muted-foreground">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Right — sticky sidebar */}
            <aside className="lg:sticky lg:top-24 space-y-4">
              <div className="rounded-2xl border border-gold/30 bg-card p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                {ticketing?.enabled && ticketing.tiers?.length > 0 ? (
                  <>
                    <div className="text-xs uppercase tracking-wider text-gold mb-2">Tickets from</div>
                    <div className="font-display text-4xl text-foreground mb-1">
                      {minPriceCents === 0 ? 'Free' : `$${(minPriceCents! / 100).toFixed(2)}`}
                    </div>
                    <div className="text-xs text-muted-foreground mb-5">
                      {ticketing.tiers.length} tier{ticketing.tiers.length === 1 ? '' : 's'} available
                    </div>
                    <button onClick={() => setBuyOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 transition">
                      <Ticket className="h-4 w-4" /> Get Tickets
                    </button>

                    <div className="mt-5 space-y-2 max-h-64 overflow-y-auto pr-1">
                      {ticketing.tiers.map((t: any) => (
                        <div key={t.id} className="rounded-lg border border-gold/15 bg-background/40 p-3 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-foreground font-medium">{t.name}</span>
                            <span className="font-display text-gold">
                              {t.price_cents === 0 ? 'Free' : `$${(t.price_cents / 100).toFixed(2)}`}
                            </span>
                          </div>
                          {t.description && (
                            <div className="text-xs text-muted-foreground mt-1">{t.description}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                ) : event.external_link ? (
                  <>
                    <div className="text-xs uppercase tracking-wider text-gold mb-2">Tickets</div>
                    <div className="text-sm text-muted-foreground mb-5">
                      Tickets and details are handled by the host's site.
                    </div>
                    <a href={event.external_link} target="_blank" rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 transition">
                      More Info <ExternalLink className="h-4 w-4" />
                    </a>
                  </>
                ) : (
                  <>
                    <div className="text-xs uppercase tracking-wider text-gold mb-2">Tickets</div>
                    <div className="text-sm text-muted-foreground">
                      Ticket info coming soon.
                    </div>
                  </>
                )}

                <button onClick={share}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full border border-gold/40 px-6 py-2.5 text-sm font-semibold text-gold hover:bg-gold/10 transition">
                  <Share2 className="h-4 w-4" /> Share event
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 max-w-6xl">
        {ticketing?.enabled && ticketing.event && (
          <TicketBuyModal
            open={buyOpen}
            onClose={() => setBuyOpen(false)}
            event={{ id: ticketing.event.id, name: ticketing.event.name, max_per_order: ticketing.event.max_per_order }}
            tiers={ticketing.tiers}
          />
        )}

        <EventReviews eventId={eventId} />
      </section>
    </>
  );
}

type Review = {
  id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at: string;
};

function EventReviews({ eventId }: { eventId: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('event_reviews')
      .select('id,reviewer_name,rating,comment,created_at')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });
    setReviews((data ?? []) as Review[]);
    setLoading(false);
  }, [eventId]);

  useEffect(() => { void load(); }, [load]);

  const { avg, count } = useMemo(() => {
    if (!reviews.length) return { avg: 0, count: 0 };
    const sum = reviews.reduce((a, r) => a + r.rating, 0);
    return { avg: sum / reviews.length, count: reviews.length };
  }, [reviews]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedComment = comment.trim();
    if (!trimmedName) return toast.error('Please enter your name');
    if (rating < 1 || rating > 5) return toast.error('Please select a star rating');
    if (!trimmedComment) return toast.error('Please write a short review');

    setSubmitting(true);
    const { error } = await supabase.from('event_reviews').insert({
      event_id: eventId,
      reviewer_name: trimmedName.slice(0, 80),
      rating,
      comment: trimmedComment.slice(0, 2000),
    });
    setSubmitting(false);
    if (error) return toast.error('Could not submit review');
    toast.success('Thanks for your review!');
    setName(''); setRating(0); setComment('');
    void load();
  };

  return (
    <div className="mt-16 border-t border-gold/20 pt-10 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-3xl text-gold">Reviews</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {count > 0
              ? <><span className="text-foreground font-semibold">{avg.toFixed(1)}</span> / 5 · {count} review{count === 1 ? '' : 's'}</>
              : 'Be the first to review this event.'}
          </p>
        </div>
        {count > 0 && (
          <div className="flex items-center gap-1">
            {[1,2,3,4,5].map((s) => (
              <Star key={s} className={cn('h-5 w-5', s <= Math.round(avg) ? 'fill-gold text-gold' : 'text-gold/30')} />
            ))}
          </div>
        )}
      </div>

      <form onSubmit={submit}
        className="rounded-2xl border border-gold/20 bg-background/40 p-5 md:p-6 space-y-4">
        <h3 className="font-display text-xl text-gold">Leave a review</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={80}
            className="bg-background/60 border-gold/30 focus-visible:ring-gold/50"
          />
          <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1,2,3,4,5].map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${s} star${s === 1 ? '' : 's'}`}
                onMouseEnter={() => setHover(s)}
                onClick={() => setRating(s)}
                className="p-1"
              >
                <Star className={cn('h-7 w-7 transition-colors',
                  s <= (hover || rating) ? 'fill-gold text-gold' : 'text-gold/30 hover:text-gold/60')} />
              </button>
            ))}
          </div>
        </div>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience…"
          rows={4}
          maxLength={2000}
          className="bg-background/60 border-gold/30 focus-visible:ring-gold/50"
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={submitting}
            className="bg-gold text-gold-foreground hover:bg-gold/90 rounded-full px-6">
            {submitting ? 'Submitting…' : 'Submit Review'}
          </Button>
        </div>
      </form>

      <div className="mt-8 space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading reviews…</p>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reviews yet.</p>
        ) : reviews.map((r) => (
          <article key={r.id}
            className="rounded-2xl border border-gold/15 bg-background/30 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-foreground">{r.reviewer_name}</div>
                <div className="flex items-center gap-0.5 mt-1">
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} className={cn('h-4 w-4',
                      s <= r.rating ? 'fill-gold text-gold' : 'text-gold/25')} />
                  ))}
                </div>
              </div>
              <time className="text-xs text-muted-foreground whitespace-nowrap">
                {new Date(r.created_at).toLocaleDateString(undefined, {
                  month: 'short', day: 'numeric', year: 'numeric',
                })}
              </time>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
              {r.comment}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
