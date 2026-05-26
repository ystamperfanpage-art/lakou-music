import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import {
  Check, ChevronLeft, ChevronRight, Upload, MapPin, Video, HelpCircle,
  Gift, Ticket as TicketIcon, Heart, Plus, Trash2, X, Image as ImageIcon, Tag, Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth, type Plan } from '@/lib/auth-context';
import {
  getMyEventQuota, createEventPostCheckout, submitEvent, EXTRA_PRICE_ID, EXTRA_PRICE_CENTS, FREE_ALLOWANCE,
} from '@/utils/events.functions';
import { saveTicketSetup } from '@/lib/tickets.functions';
import { StripeEmbeddedCheckout } from '@/components/StripeEmbeddedCheckout';
import { PaymentTestModeBanner } from '@/components/PaymentTestModeBanner';

export const Route = createFileRoute('/create-event')({
  head: () => ({
    meta: [
      { title: 'Create Event — Lakou Music' },
      { name: 'description', content: 'Post your event to Lakou Music in a guided step-by-step flow.' },
    ],
  }),
  component: CreateEventPage,
});

const CATEGORIES = [
  'Music Concert', 'Showcase and Talent Show', 'Networking and Industry Event',
  'Workshop and Masterclass', 'Festival', 'Album Release Party',
  'Club Night', 'Cultural Event', 'Other',
] as const;

const TYPE_TO_LEGACY: Record<string, string> = {
  'Music Concert': 'Concert',
  'Showcase and Talent Show': 'Showcase',
  'Networking and Industry Event': 'Networking',
  'Workshop and Masterclass': 'Workshop',
  'Festival': 'Festival',
  'Album Release Party': 'Concert',
  'Club Night': 'Concert',
  'Cultural Event': 'Other',
  'Other': 'Other',
};

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Port-au-Prince', label: 'Haiti Standard Time (HT)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Etc/GMT', label: 'GMT' },
  { value: 'Europe/Paris', label: 'Central European Time' },
];

const COUNTRIES = [
  'Haiti','United States','Canada','France','Dominican Republic','Mexico','Brazil',
  'United Kingdom','Germany','Spain','Italy','Belgium','Switzerland','Netherlands','Other',
];

const SUGGESTED_TAGS = [
  'Kompa','Rasin','Rap Kreyòl','Zouk','Afro-Kompa','Live Music','DJ Set',
  'Networking','Workshop','18+','All Ages','Free Parking','VIP Available','Open Bar',
];

type Performer = { name: string; role: string; profile_link?: string };
type Faq = { question: string; answer: string };
type Tier = { name: string; description: string; price_dollars: string; quantity_total: number; unlimited: boolean };

type TicketMode = 'free' | 'paid' | 'donation';
type LocationType = 'in_person' | 'online' | 'tba';

type WizardState = {
  // step 1
  name: string;
  category: typeof CATEGORIES[number];
  flyer_url: string;
  // step 2
  is_recurring: boolean;
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
  timezone: string;
  recurrence_repeat: 'daily' | 'weekly' | 'monthly' | 'custom';
  recurrence_until: string;
  // step 3
  location_type: LocationType;
  venue: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  address_visibility: 'public' | 'after_purchase';
  online_url: string;
  // step 4
  ticket_mode: TicketMode;
  rsvp_limit: string;
  tiers: Tier[];
  absorb_fees: boolean;
  donation_min: string;
  donation_presets: string;
  // step 5
  description: string;
  tags: string[];
  performers: Performer[];
  additional_images: string[];
  faqs: Faq[];
  contact_email: string;
  external_url: string;
  // step 6
  agreed: boolean;
};

function defaultState(email?: string, name?: string): WizardState {
  return {
    name: '',
    category: 'Music Concert',
    flyer_url: '',
    is_recurring: false,
    start_date: '', start_time: '',
    end_date: '', end_time: '',
    timezone: 'America/New_York',
    recurrence_repeat: 'weekly', recurrence_until: '',
    location_type: 'in_person',
    venue: '', address_line1: '', address_line2: '', city: '', state: '', country: 'Haiti', postal_code: '',
    address_visibility: 'public',
    online_url: '',
    ticket_mode: 'paid',
    rsvp_limit: '',
    tiers: [{ name: 'General Admission', description: '', price_dollars: '20.00', quantity_total: 100, unlimited: false }],
    absorb_fees: true,
    donation_min: '5',
    donation_presets: '5,10,25',
    description: '',
    tags: [],
    performers: [],
    additional_images: [],
    faqs: [],
    contact_email: email || '',
    external_url: '',
    agreed: false,
  };
}

const STEPS = [
  { n: 1, label: 'Basic Info' },
  { n: 2, label: 'Date & Time' },
  { n: 3, label: 'Location' },
  { n: 4, label: 'Tickets' },
  { n: 5, label: 'Details' },
  { n: 6, label: 'Publish' },
];

// ───────── Stripe environment helper ─────────
function getStripeEnv(): 'sandbox' | 'live' {
  const tok = (import.meta as any).env?.VITE_PAYMENTS_CLIENT_TOKEN as string | undefined;
  return tok?.startsWith('pk_live_') ? 'live' : 'sandbox';
}

function CreateEventPage() {
  const { user, plan: ctxPlan, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fetchQuota = useServerFn(getMyEventQuota);
  const checkout = useServerFn(createEventPostCheckout);
  const submit = useServerFn(submitEvent);
  const saveTickets = useServerFn(saveTicketSetup);

  const [stage, setStage] = useState<'loading' | 'paywall' | 'checkout' | 'wizard' | 'submitting' | 'success'>('loading');
  const [step, setStep] = useState(1);
  const [quota, setQuota] = useState<{ plan: Plan; remaining: number; allowance: number } | null>(null);
  const [purchaseId, setPurchaseId] = useState<string | null>(null);
  const [checkoutPrice, setCheckoutPrice] = useState<string | null>(null);
  const [state, setState] = useState<WizardState>(() => defaultState());
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const draftKey = user ? `lm:event-draft:${user.id}` : null;
  const restoredRef = useRef(false);

  // redirect unauth
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: '/login', search: { msg: 'Create a free account to post your event.' } as any });
    }
  }, [authLoading, user, navigate]);

  // hydrate quota + default contact
  useEffect(() => {
    if (!user) return;
    setState((s) => ({
      ...s,
      contact_email: s.contact_email || user.email || '',
    }));
    fetchQuota()
      .then((q) => {
        const p = (ctxPlan ?? q.plan) as Plan;
        setQuota({ plan: p, remaining: q.remaining, allowance: q.allowance });
        // detect return from checkout
        const sp = new URLSearchParams(window.location.search);
        const sid = sp.get('session_id');
        if (sid) {
          pollPurchase(sid).then((pid) => {
            if (pid) {
              setPurchaseId(pid);
              toast.success('Payment received — continue your event posting.');
              setStage('wizard');
              sp.delete('session_id');
              window.history.replaceState({}, '', window.location.pathname);
            } else {
              setStage(decidePaywall(p, q.remaining));
            }
          });
          return;
        }
        setStage(decidePaywall(p, q.remaining));
      })
      .catch((e) => toast.error('Could not load posting quota', { description: e?.message }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // restore draft once
  useEffect(() => {
    if (!draftKey || restoredRef.current) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState((s) => ({ ...s, ...parsed }));
      }
    } catch { /* noop */ }
    restoredRef.current = true;
  }, [draftKey]);

  // autosave
  useEffect(() => {
    if (!draftKey || !restoredRef.current) return;
    try { localStorage.setItem(draftKey, JSON.stringify(state)); } catch { /* noop */ }
  }, [state, draftKey]);

  function decidePaywall(p: Plan, remaining: number): 'wizard' | 'paywall' {
    return remaining > 0 ? 'wizard' : 'paywall';
  }

  async function pollPurchase(sid: string): Promise<string | null> {
    const start = Date.now();
    while (Date.now() - start < 30_000) {
      const { data } = await supabase
        .from('purchases')
        .select('id, consumed, kind')
        .eq('stripe_session_id', sid)
        .eq('kind', 'event_post')
        .maybeSingle();
      if (data && !data.consumed) return data.id as string;
      await new Promise((r) => setTimeout(r, 1500));
    }
    return null;
  }

  const update = <K extends keyof WizardState>(k: K, v: WizardState[K]) =>
    setState((s) => ({ ...s, [k]: v }));

  const goNext = () => {
    const err = validateStep(step, state);
    if (err) return toast.error(err);
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const goBack = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const saveDraft = () => {
    if (!draftKey) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(state));
      toast.success('Draft saved');
    } catch { toast.error('Could not save draft'); }
  };

  async function handleStartCheckout() {
    if (!quota) return;
    const priceId = EXTRA_PRICE_ID[quota.plan];
    setCheckoutPrice(priceId);
    setStage('checkout');
  }

  async function handleSubmit() {
    if (!state.agreed) return toast.error('Please agree to the terms first.');
    if (!user) return;
    const err6 = validateStep(6, state);
    if (err6) return toast.error(err6);
    setStage('submitting');
    try {
      const startISO = isoFromParts(state.start_date, state.start_time, state.timezone);
      const endISO = state.end_date && state.end_time
        ? isoFromParts(state.end_date, state.end_time, state.timezone)
        : null;

      const res = await submit({
        data: {
          name: state.name,
          event_type: TYPE_TO_LEGACY[state.category] || 'Other',
          category: state.category,
          event_date: startISO,
          end_at: endISO || undefined,
          timezone: state.timezone,
          venue: state.location_type === 'in_person' ? state.venue : (state.location_type === 'online' ? 'Online' : 'TBA'),
          city: state.location_type === 'in_person' ? state.city : (state.location_type === 'online' ? 'Online' : 'TBA'),
          country: state.location_type === 'in_person' ? state.country : (state.location_type === 'online' ? 'Online' : 'TBA'),
          description: state.description,
          flyer_url: state.flyer_url,
          host_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Host',
          host_email: user.email!,
          contact_email: state.contact_email || user.email!,
          external_url: state.external_url || undefined,
          location_type: state.location_type,
          online_url: state.online_url || undefined,
          address_line1: state.address_line1 || undefined,
          address_line2: state.address_line2 || undefined,
          state: state.state || undefined,
          postal_code: state.postal_code || undefined,
          address_visibility: state.address_visibility,
          tags: state.tags,
          performers: state.performers.map((p) => ({ name: p.name, role: p.role, profile_link: p.profile_link || '' })),
          additional_images: state.additional_images,
          faqs: state.faqs,
          absorb_fees: state.absorb_fees,
          recurrence: state.is_recurring
            ? { repeat: state.recurrence_repeat, until: state.recurrence_until || null }
            : null,
          purchaseId: purchaseId || undefined,
        } as any,
      });

      // If paid tickets and tiers configured, save them
      if (state.ticket_mode === 'paid' && state.tiers.length) {
        try {
          await saveTickets({
            data: {
              eventId: res.id,
              enabled: true,
              maxPerOrder: 10,
              tiers: state.tiers.map((t) => ({
                name: t.name.trim(),
                description: t.description?.trim() || null,
                price_cents: Math.round(parseFloat(t.price_dollars || '0') * 100),
                quantity_total: t.unlimited ? 100000 : Math.max(1, Math.floor(t.quantity_total)),
                active: true,
              })),
            },
          });
        } catch (e: any) {
          console.error('Tier save failed', e);
        }
      }

      setSubmittedId(res.id);
      if (draftKey) localStorage.removeItem(draftKey);
      setStage('success');
    } catch (e: any) {
      toast.error('Could not submit event', { description: e?.message });
      setStage('wizard');
    }
  }

  if (stage === 'loading' || authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (stage === 'paywall' && quota) {
    return (
      <div className="min-h-screen bg-background">
        <PaymentTestModeBanner />
        <PaywallView plan={quota.plan} onPay={handleStartCheckout} onUpgrade={() => navigate({ to: '/pricing' })} />
      </div>
    );
  }

  if (stage === 'checkout' && checkoutPrice) {
    const returnUrl = `${window.location.origin}/create-event?session_id={CHECKOUT_SESSION_ID}`;
    return (
      <div className="min-h-screen bg-background">
        <PaymentTestModeBanner />
        <div className="container mx-auto max-w-3xl px-4 py-10">
          <h1 className="font-display text-3xl mb-6">Complete your payment</h1>
          <div className="rounded-2xl border border-border bg-card p-4">
            <StripeEmbeddedCheckoutWrapper priceId={checkoutPrice} returnUrl={returnUrl} />
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'success' && submittedId) {
    return (
      <div className="min-h-screen bg-background">
        <SuccessView eventId={submittedId} email={user?.email || ''} onDashboard={() => navigate({ to: '/dashboard' })} />
      </div>
    );
  }

  if (stage === 'submitting') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Submitting your event…
      </div>
    );
  }

  // wizard
  return (
    <div className="min-h-screen bg-background">
      <PaymentTestModeBanner />
      <div className="border-b border-border bg-card/50 sticky top-0 z-30 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-display text-xl text-gold">Create Event</h1>
            <button onClick={saveDraft} className="text-xs text-muted-foreground hover:text-gold">
              Save Draft
            </button>
          </div>
          <ProgressBar step={step} />
        </div>
      </div>

      <main className="container mx-auto px-4 py-8 max-w-4xl animate-fade-in" key={step}>
        {step === 1 && <Step1 state={state} update={update} />}
        {step === 2 && <Step2 state={state} update={update} />}
        {step === 3 && <Step3 state={state} update={update} />}
        {step === 4 && <Step4 state={state} update={update} />}
        {step === 5 && <Step5 state={state} update={update} />}
        {step === 6 && <Step6 state={state} update={update} quota={quota} purchaseId={purchaseId} />}

        <div className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-6">
          <button
            onClick={goBack}
            disabled={step === 1}
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm hover:bg-accent disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
          {step < 6 ? (
            <button
              onClick={goNext}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90"
            >
              {nextLabel(step)} <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!state.agreed}
              className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-40"
            >
              {submitLabel(quota, purchaseId)}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

function nextLabel(step: number) {
  return [
    'Continue to Date and Time',
    'Continue to Location',
    'Continue to Tickets',
    'Continue to Event Details',
    'Review and Publish',
  ][step - 1];
}

function submitLabel(quota: { plan: Plan; remaining: number } | null, purchaseId: string | null) {
  if (purchaseId) return 'Submit for Review';
  if (!quota) return 'Submit for Review';
  if (quota.remaining > 0) return 'Submit for Review — Free';
  const fee = (EXTRA_PRICE_CENTS[quota.plan] / 100).toFixed(0);
  return `Submit and Pay $${fee} Posting Fee`;
}

// ───────── Validation ─────────
function validateStep(step: number, s: WizardState): string | null {
  if (step === 1) {
    if (!s.name.trim()) return 'Event name is required';
    if (s.name.length > 75) return 'Event name max 75 characters';
    if (!s.flyer_url) return 'Upload an event flyer';
  }
  if (step === 2) {
    if (!s.start_date || !s.start_time) return 'Pick a start date and time';
    if (s.end_date && s.end_time) {
      const start = new Date(`${s.start_date}T${s.start_time}`).getTime();
      const end = new Date(`${s.end_date}T${s.end_time}`).getTime();
      if (end < start) return 'End time must be after start time';
    }
  }
  if (step === 3) {
    if (s.location_type === 'in_person') {
      if (!s.venue.trim() || !s.address_line1.trim() || !s.city.trim() || !s.country.trim())
        return 'Fill venue, address, city and country';
    }
    if (s.location_type === 'online' && !s.online_url.trim()) return 'Enter the online event URL';
  }
  if (step === 4) {
    if (s.ticket_mode === 'paid') {
      if (!s.tiers.length) return 'Add at least one ticket tier';
      for (const t of s.tiers) {
        if (!t.name.trim()) return 'Each tier needs a name';
        const price = parseFloat(t.price_dollars);
        if (isNaN(price) || price < 1) return `"${t.name}" price must be at least $1.00`;
        if (!t.unlimited && (!t.quantity_total || t.quantity_total < 1)) return `"${t.name}" needs a quantity`;
      }
    }
  }
  if (step === 5) {
    if (s.description.trim().length < 50) return 'Description must be at least 50 characters';
    if (!s.contact_email.trim()) return 'Contact email is required';
  }
  if (step === 6) {
    if (!s.agreed) return 'Please agree to the terms';
  }
  return null;
}

function isoFromParts(date: string, time: string, _tz: string): string {
  // Browser interprets as local; close enough for v1. TZ is stored separately.
  return new Date(`${date}T${time}:00`).toISOString();
}

// ───────── Progress bar ─────────
function ProgressBar({ step }: { step: number }) {
  const pct = ((step - 1) / (STEPS.length - 1)) * 100;
  return (
    <div className="mt-4">
      <div className="relative h-1.5 w-full rounded-full bg-border overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-gold transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-3 hidden md:flex justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
        {STEPS.map((s) => (
          <div
            key={s.n}
            className={`flex items-center gap-2 ${s.n <= step ? 'text-gold' : ''}`}
          >
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${s.n < step ? 'bg-gold text-gold-foreground' : s.n === step ? 'border-2 border-gold text-gold' : 'border border-border'}`}>
              {s.n < step ? <Check className="h-3 w-3" /> : s.n}
            </span>
            Step {s.n}: {s.label}
          </div>
        ))}
      </div>
      <div className="mt-2 md:hidden text-xs text-muted-foreground">
        Step {step} of {STEPS.length}: <span className="text-gold">{STEPS[step - 1].label}</span>
      </div>
    </div>
  );
}

// ───────── Common UI helpers ─────────
const fieldCls =
  'w-full rounded-lg border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition';

function Label({ children, optional }: { children: React.ReactNode; optional?: boolean }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">
        {children} {optional && <span className="normal-case tracking-normal text-muted-foreground/60">(optional)</span>}
      </span>
    </label>
  );
}

function StepHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <h2 className="font-display text-4xl md:text-5xl text-foreground">{title}</h2>
      {subtitle && <p className="mt-3 text-base text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

// ───────── STEP 1: Basic Info ─────────
function Step1({ state, update }: { state: WizardState; update: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void }) {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!user) return toast.error('Sign in first');
    if (!['image/jpeg', 'image/png'].includes(file.type)) return toast.error('Flyer must be JPG or PNG');
    if (file.size > 10 * 1024 * 1024) return toast.error('Flyer must be under 10MB');
    setUploading(true);
    try {
      const ext = file.type === 'image/png' ? 'png' : 'jpg';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('event-flyers').upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('event-flyers').getPublicUrl(path);
      update('flyer_url', data.publicUrl);
      toast.success('Flyer uploaded');
    } catch (e: any) {
      toast.error('Upload failed', { description: e?.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <StepHeader title="Tell us about your event" subtitle="Start with the basics — you can always edit later." />
      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <Label>Event Name</Label>
            <input
              className={fieldCls}
              maxLength={75}
              placeholder="Name your event"
              value={state.name}
              onChange={(e) => update('name', e.target.value)}
            />
            <div className="mt-1 text-xs text-muted-foreground text-right">{state.name.length}/75</div>
          </div>

          <div>
            <Label>Event Category</Label>
            <select
              className={fieldCls}
              value={state.category}
              onChange={(e) => update('category', e.target.value as any)}
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <Label>Event Flyer</Label>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className={`relative rounded-2xl border-2 border-dashed ${dragOver ? 'border-gold bg-gold/10' : 'border-gold/40 bg-gold/5'} p-8 min-h-[320px] flex flex-col items-center justify-center text-center transition`}
          >
            {state.flyer_url ? (
              <>
                <img src={state.flyer_url} alt="Flyer preview" className="max-h-72 w-auto rounded-lg object-contain" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-4 text-sm text-gold underline"
                >
                  Replace flyer
                </button>
              </>
            ) : (
              <>
                <Upload className="h-10 w-10 text-gold mb-3" />
                <p className="font-display text-xl">Upload your event flyer</p>
                <p className="mt-2 text-sm text-muted-foreground max-w-xs">
                  JPG or PNG — recommended 1920×1080 or vertical 1080×1350 — max 10MB
                </p>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-5 rounded-full bg-gold px-5 py-2.5 font-semibold text-gold-foreground"
                >
                  {uploading ? 'Uploading…' : 'Browse Files'}
                </button>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

// ───────── STEP 2: Date & Time ─────────
function Step2({ state, update }: { state: WizardState; update: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void }) {
  const preview = useMemo(() => {
    if (!state.start_date || !state.start_time) return null;
    try {
      const start = new Date(`${state.start_date}T${state.start_time}`);
      const endStr = state.end_date && state.end_time
        ? new Date(`${state.end_date}T${state.end_time}`).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit' })
        : null;
      const tzLabel = TIMEZONES.find((t) => t.value === state.timezone)?.label || state.timezone;
      const dateStr = start.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      const timeStr = start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      return `${dateStr} — ${timeStr}${endStr ? ` to ${endStr}` : ''} ${tzLabel.match(/\(([^)]+)\)/)?.[1] || ''}`;
    } catch { return null; }
  }, [state.start_date, state.start_time, state.end_date, state.end_time, state.timezone]);

  return (
    <>
      <StepHeader title="When is your event?" />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => update('is_recurring', false)}
            className={`rounded-xl border p-4 text-left transition ${!state.is_recurring ? 'border-gold bg-gold/10' : 'border-border hover:bg-accent'}`}
          >
            <div className="font-semibold">Single Event</div>
            <div className="text-xs text-muted-foreground mt-1">One date and time</div>
          </button>
          <button
            type="button"
            onClick={() => update('is_recurring', true)}
            className={`rounded-xl border p-4 text-left transition ${state.is_recurring ? 'border-gold bg-gold/10' : 'border-border hover:bg-accent'}`}
          >
            <div className="font-semibold">Recurring Event</div>
            <div className="text-xs text-muted-foreground mt-1">Repeats on a schedule</div>
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label>Start Date</Label>
            <input type="date" className={fieldCls} value={state.start_date}
              onChange={(e) => update('start_date', e.target.value)} />
          </div>
          <div>
            <Label>Start Time</Label>
            <input type="time" step={900} className={fieldCls} value={state.start_time}
              onChange={(e) => update('start_time', e.target.value)} />
          </div>
          <div>
            <Label>End Date</Label>
            <input type="date" className={fieldCls} value={state.end_date || state.start_date}
              onChange={(e) => update('end_date', e.target.value)} />
          </div>
          <div>
            <Label>End Time</Label>
            <input type="time" step={900} className={fieldCls} value={state.end_time}
              onChange={(e) => update('end_time', e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Timezone</Label>
          <select className={fieldCls} value={state.timezone} onChange={(e) => update('timezone', e.target.value)}>
            {TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        {state.is_recurring && (
          <div className="rounded-xl border border-gold/30 bg-gold/5 p-5 space-y-4">
            <div className="font-semibold text-gold inline-flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Recurrence
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Repeat</Label>
                <select className={fieldCls} value={state.recurrence_repeat}
                  onChange={(e) => update('recurrence_repeat', e.target.value as any)}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <Label>End of series</Label>
                <input type="date" className={fieldCls} value={state.recurrence_until}
                  onChange={(e) => update('recurrence_until', e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Recurrence creates this as the first occurrence. Additional instances can be added after approval.
            </p>
          </div>
        )}

        {preview && (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Preview</div>
            <div className="mt-1 font-display text-lg text-gold">{preview}</div>
          </div>
        )}
      </div>
    </>
  );
}

// ───────── STEP 3: Location ─────────
function Step3({ state, update }: { state: WizardState; update: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void }) {
  const mapsKey = (import.meta as any).env?.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
  const mapAddr = state.location_type === 'in_person'
    ? [state.address_line1, state.city, state.state, state.country].filter(Boolean).join(', ')
    : '';

  return (
    <>
      <StepHeader title="Where is your event?" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <LocationCard
          icon={<MapPin />} title="In Person" desc="At a physical venue"
          active={state.location_type === 'in_person'}
          onClick={() => update('location_type', 'in_person')}
        />
        <LocationCard
          icon={<Video />} title="Online Event" desc="Zoom, YouTube Live, etc."
          active={state.location_type === 'online'}
          onClick={() => update('location_type', 'online')}
        />
        <LocationCard
          icon={<HelpCircle />} title="To Be Announced" desc="Reveal location later"
          active={state.location_type === 'tba'}
          onClick={() => update('location_type', 'tba')}
        />
      </div>

      {state.location_type === 'in_person' && (
        <div className="mt-8 space-y-4">
          <div>
            <Label>Venue Name</Label>
            <input className={fieldCls} value={state.venue} onChange={(e) => update('venue', e.target.value)} placeholder="e.g. Karibe Convention Center" />
          </div>
          <div>
            <Label>Address Line 1</Label>
            <input className={fieldCls} value={state.address_line1} onChange={(e) => update('address_line1', e.target.value)} />
          </div>
          <div>
            <Label optional>Address Line 2</Label>
            <input className={fieldCls} value={state.address_line2} onChange={(e) => update('address_line2', e.target.value)} />
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <Label>City</Label>
              <input className={fieldCls} value={state.city} onChange={(e) => update('city', e.target.value)} />
            </div>
            <div>
              <Label optional>State / Province</Label>
              <input className={fieldCls} value={state.state} onChange={(e) => update('state', e.target.value)} />
            </div>
            <div>
              <Label optional>Postal Code</Label>
              <input className={fieldCls} value={state.postal_code} onChange={(e) => update('postal_code', e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Country</Label>
            <select className={fieldCls} value={state.country} onChange={(e) => update('country', e.target.value)}>
              {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {mapAddr && (
            <div className="rounded-xl overflow-hidden border border-border bg-card">
              {mapsKey ? (
                <iframe
                  title="Venue location"
                  className="w-full h-64"
                  src={`https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${encodeURIComponent(mapAddr)}`}
                  loading="lazy"
                />
              ) : (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapAddr)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="block p-6 text-center text-gold underline"
                >
                  Open in Google Maps: {mapAddr}
                </a>
              )}
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Display to attendees</div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="radio" name="vis" checked={state.address_visibility === 'public'}
                onChange={() => update('address_visibility', 'public')} className="mt-1 accent-[oklch(0.74_0.12_68)]" />
              <div>
                <div className="text-sm">Show exact address to everyone</div>
                <div className="text-xs text-muted-foreground">Default — makes discovery easier.</div>
              </div>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="radio" name="vis" checked={state.address_visibility === 'after_purchase'}
                onChange={() => update('address_visibility', 'after_purchase')} className="mt-1 accent-[oklch(0.74_0.12_68)]" />
              <div>
                <div className="text-sm">Show only city and country until ticket purchase</div>
                <div className="text-xs text-muted-foreground">Address revealed in ticket email.</div>
              </div>
            </label>
          </div>
        </div>
      )}

      {state.location_type === 'online' && (
        <div className="mt-8">
          <Label>Online Event URL</Label>
          <input className={fieldCls} type="url" placeholder="https://zoom.us/..." value={state.online_url}
            onChange={(e) => update('online_url', e.target.value)} />
          <p className="mt-2 text-xs text-muted-foreground">Sent to ticket holders 1 hour before the event.</p>
        </div>
      )}

      {state.location_type === 'tba' && (
        <div className="mt-8 rounded-xl border border-border bg-card p-6 text-muted-foreground">
          Location will be announced closer to the event.
        </div>
      )}
    </>
  );
}

function LocationCard({ icon, title, desc, active, onClick }: { icon: React.ReactNode; title: string; desc: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-5 text-left transition ${active ? 'border-gold bg-gold/10' : 'border-border hover:bg-accent'}`}
    >
      <div className={`h-9 w-9 rounded-full inline-flex items-center justify-center ${active ? 'bg-gold text-gold-foreground' : 'bg-muted text-muted-foreground'}`}>
        <span className="[&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      </div>
      <div className="mt-3 font-semibold">{title}</div>
      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
    </button>
  );
}

// ───────── STEP 4: Tickets ─────────
function Step4({ state, update }: { state: WizardState; update: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void }) {
  const updateTier = (i: number, patch: Partial<Tier>) =>
    update('tiers', state.tiers.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));
  const addTier = () => {
    if (state.tiers.length >= 10) return toast.error('Maximum 10 tiers');
    update('tiers', [...state.tiers, { name: 'New Tier', description: '', price_dollars: '20.00', quantity_total: 50, unlimited: false }]);
  };
  const removeTier = (i: number) => update('tiers', state.tiers.filter((_, idx) => idx !== i));
  const duplicateTier = (i: number) => {
    if (state.tiers.length >= 10) return toast.error('Maximum 10 tiers');
    update('tiers', [...state.tiers.slice(0, i + 1), { ...state.tiers[i] }, ...state.tiers.slice(i + 1)]);
  };

  const revenue = useMemo(() => {
    if (state.ticket_mode !== 'paid') return { gross: 0, fees: 0, net: 0, totalTickets: 0 };
    let gross = 0, totalTickets = 0;
    for (const t of state.tiers) {
      const p = parseFloat(t.price_dollars || '0');
      const q = t.unlimited ? 0 : t.quantity_total;
      gross += p * q;
      totalTickets += q;
    }
    const fees = totalTickets * (0.05 * (gross / Math.max(1, totalTickets)) + 0.99);
    const net = Math.max(0, gross - fees);
    return { gross, fees, net, totalTickets };
  }, [state.ticket_mode, state.tiers]);

  return (
    <>
      <StepHeader
        title="Set up your tickets"
        subtitle="You keep 95% of every ticket sold. Lakou Music charges only 5% plus $0.99 per ticket — lower than Eventbrite, lower than anyone."
      />

      <div className="rounded-xl border border-gold/30 bg-gradient-to-br from-gold/10 to-transparent p-5 mb-8">
        <div className="text-xs uppercase tracking-wider text-gold font-semibold">The most affordable ticketing for Haitian events</div>
        <div className="mt-3 grid sm:grid-cols-3 gap-3 text-sm">
          <div><span className="text-gold font-semibold">Lakou Music</span><div className="text-xs text-muted-foreground">5% + $0.99 — you keep 95%</div></div>
          <div>Eventbrite<div className="text-xs text-muted-foreground">6.5% + $1.59</div></div>
          <div>Ticketmaster<div className="text-xs text-muted-foreground">up to 25% + fees</div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <TicketModeCard
          icon={<Gift />} title="Free Event" desc="Collect RSVPs at no charge"
          active={state.ticket_mode === 'free'} onClick={() => update('ticket_mode', 'free')} />
        <TicketModeCard
          icon={<TicketIcon />} title="Paid Tickets" desc="Sell tickets and get paid"
          active={state.ticket_mode === 'paid'} onClick={() => update('ticket_mode', 'paid')} />
        <TicketModeCard
          icon={<Heart />} title="Donations" desc="Let people pay what they want"
          active={state.ticket_mode === 'donation'} onClick={() => update('ticket_mode', 'donation')} />
      </div>

      {state.ticket_mode === 'free' && (
        <div className="mt-8 space-y-4">
          <div>
            <Label optional>RSVP Limit</Label>
            <input
              type="number" min={1} className={fieldCls}
              value={state.rsvp_limit} onChange={(e) => update('rsvp_limit', e.target.value)}
              placeholder="Leave blank for unlimited"
            />
          </div>
        </div>
      )}

      {state.ticket_mode === 'paid' && (
        <div className="mt-8 space-y-5">
          {state.tiers.map((t, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <input
                  value={t.name}
                  onChange={(e) => updateTier(i, { name: e.target.value })}
                  className={fieldCls}
                  placeholder="Ticket Type Name (e.g. VIP, Early Bird)"
                />
                <div className="flex gap-1">
                  <button onClick={() => duplicateTier(i)} className="p-2 text-muted-foreground hover:text-gold" title="Duplicate">
                    <Plus className="h-4 w-4" />
                  </button>
                  {state.tiers.length > 1 && (
                    <button onClick={() => removeTier(i)} className="p-2 text-muted-foreground hover:text-destructive" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <Label>Price (USD)</Label>
                  <input
                    inputMode="decimal" className={fieldCls} value={t.price_dollars}
                    onChange={(e) => updateTier(i, { price_dollars: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Quantity Available</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number" min={1} className={fieldCls} value={t.quantity_total}
                      disabled={t.unlimited}
                      onChange={(e) => updateTier(i, { quantity_total: parseInt(e.target.value || '1', 10) })}
                    />
                    <label className="inline-flex items-center gap-2 text-xs whitespace-nowrap">
                      <input type="checkbox" checked={t.unlimited}
                        onChange={(e) => updateTier(i, { unlimited: e.target.checked })}
                        className="accent-[oklch(0.74_0.12_68)]" />
                      Unlimited
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <Label optional>Description (max 100 chars)</Label>
                <textarea
                  maxLength={100} className={`${fieldCls} min-h-[60px]`} value={t.description}
                  onChange={(e) => updateTier(i, { description: e.target.value })}
                  placeholder="e.g. Includes open bar, Meet and greet"
                />
              </div>
            </div>
          ))}

          <button
            onClick={addTier}
            className="w-full rounded-xl border-2 border-dashed border-gold/40 px-4 py-4 text-sm text-gold hover:bg-gold/5 inline-flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" /> Add Another Ticket Type
          </button>

          {revenue.totalTickets > 0 && (
            <div className="rounded-xl border border-gold/30 bg-gold/5 p-5">
              <div className="text-xs uppercase tracking-wider text-gold font-semibold">If this event sells out you will earn approximately</div>
              <div className="mt-2 grid sm:grid-cols-3 gap-3 text-sm">
                <div><div className="text-muted-foreground">Total tickets</div><div className="font-display text-2xl">{revenue.totalTickets}</div></div>
                <div><div className="text-muted-foreground">Gross</div><div className="font-display text-2xl">${revenue.gross.toFixed(0)}</div></div>
                <div><div className="text-muted-foreground">Your payout</div><div className="font-display text-2xl text-gold">${revenue.net.toFixed(0)}</div></div>
              </div>
            </div>
          )}

          <label className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 cursor-pointer">
            <input type="checkbox" checked={state.absorb_fees}
              onChange={(e) => update('absorb_fees', e.target.checked)}
              className="mt-1 accent-[oklch(0.74_0.12_68)]" />
            <div>
              <div className="font-semibold text-sm">I'll absorb the fees</div>
              <div className="text-xs text-muted-foreground">
                {state.absorb_fees
                  ? 'Attendees see the clean ticket price. Fees come out of your payout.'
                  : 'Fees passed to buyer — they see ticket price + service fee at checkout.'}
              </div>
            </div>
          </label>

          <div className="rounded-xl border border-gold/30 bg-gold/5 p-5">
            <div className="font-semibold">Set up payouts to receive your ticket earnings</div>
            <p className="mt-1 text-sm text-muted-foreground">
              Connect your bank details. Lakou Music holds funds in escrow and pays you 48 hours after the event ends.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              You'll be prompted to add payout details before your first event payout — no action needed right now.
            </p>
          </div>
        </div>
      )}

      {state.ticket_mode === 'donation' && (
        <div className="mt-8 space-y-4">
          <div>
            <Label optional>Minimum Donation ($)</Label>
            <input inputMode="decimal" className={fieldCls} value={state.donation_min}
              onChange={(e) => update('donation_min', e.target.value)} />
          </div>
          <div>
            <Label optional>Suggested Amounts (comma-separated)</Label>
            <input className={fieldCls} value={state.donation_presets}
              onChange={(e) => update('donation_presets', e.target.value)} placeholder="5, 10, 25" />
          </div>
        </div>
      )}
    </>
  );
}

function TicketModeCard({ icon, title, desc, active, onClick }: { icon: React.ReactNode; title: string; desc: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-5 text-left transition ${active ? 'border-gold bg-gold/10' : 'border-border hover:bg-accent'}`}
    >
      <div className={`h-9 w-9 rounded-full inline-flex items-center justify-center ${active ? 'bg-gold text-gold-foreground' : 'bg-muted text-muted-foreground'}`}>
        <span className="[&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      </div>
      <div className="mt-3 font-semibold">{title}</div>
      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
    </button>
  );
}

// ───────── STEP 5: Details ─────────
function Step5({ state, update }: { state: WizardState; update: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void }) {
  const { user } = useAuth();
  const [tagInput, setTagInput] = useState('');
  const [uploadingExtra, setUploadingExtra] = useState(false);

  const addTag = (t: string) => {
    const v = t.trim();
    if (!v) return;
    if (state.tags.includes(v)) return;
    if (state.tags.length >= 10) return toast.error('Max 10 tags');
    update('tags', [...state.tags, v]);
    setTagInput('');
  };

  const handleExtra = async (files: FileList | null) => {
    if (!files || !user) return;
    const slots = 5 - state.additional_images.length;
    if (slots <= 0) return toast.error('Max 5 additional images');
    setUploadingExtra(true);
    const uploaded: string[] = [];
    for (const file of Array.from(files).slice(0, slots)) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) continue;
      if (file.size > 5 * 1024 * 1024) continue;
      const ext = file.type === 'image/png' ? 'png' : 'jpg';
      const path = `${user.id}/extra-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('event-flyers').upload(path, file, { contentType: file.type });
      if (!error) {
        const { data } = supabase.storage.from('event-flyers').getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
    }
    update('additional_images', [...state.additional_images, ...uploaded]);
    setUploadingExtra(false);
  };

  return (
    <>
      <StepHeader title="Add more details to your event" subtitle="Help attendees know what to expect." />
      <div className="space-y-7">
        <div>
          <Label>Event Description</Label>
          <textarea
            className={`${fieldCls} min-h-[180px]`} maxLength={2000}
            value={state.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Describe your event — who's performing, what to expect, dress code, age restrictions, parking…"
          />
          <div className="mt-1 text-xs text-muted-foreground text-right">
            {state.description.length}/2000 {state.description.length < 50 && <span className="text-orange-400">— minimum 50 recommended</span>}
          </div>
        </div>

        <div>
          <Label optional>Tags</Label>
          <div className="flex flex-wrap gap-2 mb-3">
            {state.tags.map((t) => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full bg-gold/15 text-gold px-3 py-1 text-xs">
                {t}
                <button onClick={() => update('tags', state.tags.filter((x) => x !== t))}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className={fieldCls} placeholder="Type a tag and press Enter"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput); } }}
            />
            <button onClick={() => addTag(tagInput)} className="rounded-lg bg-gold/20 text-gold px-4 py-3 text-sm font-semibold">
              <Tag className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTED_TAGS.filter((t) => !state.tags.includes(t)).slice(0, 10).map((t) => (
              <button key={t} onClick={() => addTag(t)}
                className="text-xs rounded-full border border-border px-3 py-1 hover:bg-accent">
                + {t}
              </button>
            ))}
          </div>
        </div>

        <PerformersEditor
          performers={state.performers}
          onChange={(p) => update('performers', p)}
        />

        <div>
          <Label optional>Additional Images (up to 5)</Label>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-2 mb-3">
            {state.additional_images.map((url, i) => (
              <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                <img src={url} alt="" className="h-full w-full object-cover" />
                <button onClick={() => update('additional_images', state.additional_images.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {state.additional_images.length < 5 && (
              <label className="aspect-square rounded-lg border-2 border-dashed border-gold/40 flex items-center justify-center cursor-pointer hover:bg-gold/5">
                <input type="file" multiple accept="image/jpeg,image/png" className="hidden"
                  onChange={(e) => handleExtra(e.target.files)} />
                {uploadingExtra ? '…' : <ImageIcon className="h-6 w-6 text-gold" />}
              </label>
            )}
          </div>
        </div>

        <FaqEditor faqs={state.faqs} onChange={(f) => update('faqs', f)} />

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label>Contact Email</Label>
            <input type="email" className={fieldCls} value={state.contact_email}
              onChange={(e) => update('contact_email', e.target.value)} />
          </div>
          <div>
            <Label optional>Event Website or Social Link</Label>
            <input type="url" className={fieldCls} value={state.external_url}
              onChange={(e) => update('external_url', e.target.value)} placeholder="https://…" />
          </div>
        </div>
      </div>
    </>
  );
}

function PerformersEditor({ performers, onChange }: { performers: Performer[]; onChange: (p: Performer[]) => void }) {
  const [draft, setDraft] = useState<Performer>({ name: '', role: 'Headliner', profile_link: '' });
  const [open, setOpen] = useState(false);
  const add = () => {
    if (!draft.name.trim()) return;
    if (performers.length >= 10) return toast.error('Max 10 performers');
    onChange([...performers, draft]);
    setDraft({ name: '', role: 'Headliner', profile_link: '' });
    setOpen(false);
  };
  return (
    <div>
      <Label optional>Featured Artists or Performers</Label>
      <div className="space-y-2 mb-3">
        {performers.map((p, i) => (
          <div key={i} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
            <div>
              <div className="font-semibold">{p.name}</div>
              <div className="text-xs text-muted-foreground">{p.role}{p.profile_link ? ` · ${p.profile_link}` : ''}</div>
            </div>
            <button onClick={() => onChange(performers.filter((_, idx) => idx !== i))}
              className="p-2 text-muted-foreground hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      {open ? (
        <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-3">
          <input className={fieldCls} placeholder="Performer name" value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className={fieldCls} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })}>
              {['Headliner','Supporting Act','DJ','Host','Speaker','Other'].map((r) => <option key={r}>{r}</option>)}
            </select>
            <input className={fieldCls} placeholder="Profile link (optional)" value={draft.profile_link || ''}
              onChange={(e) => setDraft({ ...draft, profile_link: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="text-sm text-muted-foreground">Cancel</button>
            <button onClick={add} className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground">Add performer</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)}
          className="rounded-full border border-gold/40 px-4 py-2 text-sm text-gold hover:bg-gold/5 inline-flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Performer
        </button>
      )}
    </div>
  );
}

function FaqEditor({ faqs, onChange }: { faqs: Faq[]; onChange: (f: Faq[]) => void }) {
  return (
    <div>
      <Label optional>FAQ Section</Label>
      <div className="space-y-2 mb-3">
        {faqs.map((f, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-3 space-y-2">
            <input className={fieldCls} placeholder="Question" value={f.question}
              onChange={(e) => onChange(faqs.map((x, idx) => idx === i ? { ...x, question: e.target.value } : x))} />
            <textarea className={`${fieldCls} min-h-[60px]`} placeholder="Answer" value={f.answer}
              onChange={(e) => onChange(faqs.map((x, idx) => idx === i ? { ...x, answer: e.target.value } : x))} />
            <div className="text-right">
              <button onClick={() => onChange(faqs.filter((_, idx) => idx !== i))}
                className="text-xs text-muted-foreground hover:text-destructive">Remove</button>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => { if (faqs.length >= 10) return toast.error('Max 10 FAQs'); onChange([...faqs, { question: '', answer: '' }]); }}
        className="rounded-full border border-gold/40 px-4 py-2 text-sm text-gold hover:bg-gold/5 inline-flex items-center gap-2">
        <Plus className="h-4 w-4" /> Add FAQ
      </button>
    </div>
  );
}

// ───────── STEP 6: Review ─────────
function Step6({
  state, update, quota, purchaseId,
}: {
  state: WizardState;
  update: <K extends keyof WizardState>(k: K, v: WizardState[K]) => void;
  quota: { plan: Plan; remaining: number } | null;
  purchaseId: string | null;
}) {
  const feeLabel = (() => {
    if (purchaseId) return '$0 — payment already received';
    if (!quota) return '—';
    if (quota.remaining > 0) return '$0 — using a free post';
    return `$${(EXTRA_PRICE_CENTS[quota.plan] / 100).toFixed(0)}`;
  })();

  const tierSummary = state.ticket_mode === 'paid'
    ? `${state.tiers.length} tier${state.tiers.length === 1 ? '' : 's'} — ${
        state.tiers.length
          ? `$${Math.min(...state.tiers.map((t) => parseFloat(t.price_dollars || '0'))).toFixed(0)} – $${Math.max(...state.tiers.map((t) => parseFloat(t.price_dollars || '0'))).toFixed(0)}`
          : '—'
      }`
    : state.ticket_mode === 'free' ? 'Free RSVPs' : 'Donations';

  return (
    <>
      <StepHeader title="Review your event" subtitle="Everything look good? Submit for review and your event will go live within 24 hours." />
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {state.flyer_url && (
            <img src={state.flyer_url} alt="" className="w-full aspect-[4/3] object-cover" />
          )}
          <div className="p-5 space-y-3">
            <div className="font-display text-2xl">{state.name || 'Untitled event'}</div>
            <div className="text-sm text-muted-foreground">
              {state.start_date && state.start_time
                ? new Date(`${state.start_date}T${state.start_time}`).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                : 'Date TBD'}
            </div>
            <div className="text-sm">
              {state.location_type === 'in_person'
                ? `${state.venue}, ${state.city}, ${state.country}`
                : state.location_type === 'online' ? 'Online' : 'Location TBA'}
            </div>
            <div className="text-sm text-muted-foreground line-clamp-4">{state.description.slice(0, 200)}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3 text-sm">
          <Row label="Event Name" value={state.name} />
          <Row label="Category" value={state.category} />
          <Row label="Date" value={state.start_date && state.start_time ? `${state.start_date} at ${state.start_time}` : '—'} />
          <Row label="Timezone" value={TIMEZONES.find((t) => t.value === state.timezone)?.label || state.timezone} />
          <Row label="Location" value={
            state.location_type === 'in_person' ? `${state.venue} · ${state.city}, ${state.country}` :
            state.location_type === 'online' ? 'Online event' : 'TBA'
          } />
          <Row label="Tickets" value={tierSummary} />
          <Row label="Performers" value={state.performers.length ? `${state.performers.length}` : 'None'} />
          <Row label="FAQs" value={state.faqs.length ? `${state.faqs.length}` : 'None'} />
          <Row label="Posting fee" value={feeLabel} highlight />
        </div>
      </div>

      <label className="mt-8 flex items-start gap-3 rounded-xl border border-border bg-card p-4 cursor-pointer">
        <input type="checkbox" checked={state.agreed}
          onChange={(e) => update('agreed', e.target.checked)}
          className="mt-1 accent-[oklch(0.74_0.12_68)]" />
        <div className="text-sm text-muted-foreground leading-relaxed">
          I confirm this event is real and I own the rights to host it. I agree to the{' '}
          <a href="/terms-of-service" className="text-gold underline">Terms of Service</a> and Event Hosting Policy.
          I understand that Lakou Music takes 5% plus $0.99 per ticket sold and that my payout is sent 48 hours after the event ends.
        </div>
      </label>
    </>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-border last:border-0">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={`text-right ${highlight ? 'text-gold font-semibold' : ''}`}>{value || '—'}</span>
    </div>
  );
}

// ───────── Paywall view ─────────
function PaywallView({ plan, onPay, onUpgrade }: { plan: Plan; onPay: () => void; onUpgrade: () => void }) {
  const price = EXTRA_PRICE_CENTS[plan] / 100;
  const isFree = plan === 'free';
  return (
    <div className="container mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl text-foreground">Post Your Event</h1>
      <p className="mt-3 text-muted-foreground">
        {isFree
          ? `Free members pay a one-time $${price.toFixed(0)} flyer post fee. Pro members get 1 free post per week.`
          : `You've used your free posts for this week. Pay $${price.toFixed(0)} to post an additional event now.`}
      </p>

      <div className="mt-8 grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Right now</div>
          <div className="mt-2 font-display text-3xl text-gold">${price.toFixed(0)}</div>
          <p className="mt-2 text-sm text-muted-foreground">Single event post — no commitment.</p>
          <button onClick={onPay}
            className="mt-5 w-full rounded-full bg-gold px-5 py-3 font-semibold text-gold-foreground hover:opacity-90">
            Continue and Pay ${price.toFixed(0)}
          </button>
        </div>
        {isFree && (
          <div className="rounded-2xl border-2 border-gold bg-gold/5 p-6">
            <div className="text-xs uppercase tracking-wider text-gold">With Pro</div>
            <div className="mt-2 font-display text-3xl text-gold">1 free post / week</div>
            <p className="mt-2 text-sm text-muted-foreground">Plus verified badge and priority placement.</p>
            <button onClick={onUpgrade}
              className="mt-5 w-full rounded-full border border-gold text-gold px-5 py-3 font-semibold hover:bg-gold/10">
              Upgrade to Pro — $15/month
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ───────── Stripe embedded checkout wrapper that asks priceId ─────────
function StripeEmbeddedCheckoutWrapper({ priceId, returnUrl }: { priceId: string; returnUrl: string }) {
  return (
    <StripeEmbeddedCheckout
      priceId={priceId}
      kind="event_post"
      returnUrl={returnUrl}
    />
  );
}

// ───────── Success ─────────
function SuccessView({ eventId, email, onDashboard }: { eventId: string; email: string; onDashboard: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="container mx-auto max-w-3xl px-4 py-20 text-center">
      <div className="mx-auto h-20 w-20 rounded-full bg-gold/20 flex items-center justify-center animate-scale-in">
        <Check className="h-10 w-10 text-gold" />
      </div>
      <h1 className="mt-6 font-display text-4xl">Your event has been submitted</h1>
      <p className="mt-3 text-muted-foreground">
        We review events within 24 hours. You'll get an email at <span className="text-gold">{email}</span> when your event is approved and goes live.
      </p>
      <div className="mt-10 grid md:grid-cols-3 gap-3 text-left">
        <ActionCard title="Preview your event" desc="See how it will look once approved."
          onClick={() => navigate({ to: '/host/$eventId', params: { eventId } as any })} />
        <ActionCard title="Set up payouts" desc="Add your bank details for ticket payouts."
          onClick={() => navigate({ to: '/dashboard' })} />
        <ActionCard title="Go to my dashboard" desc="Track the review status of your event."
          onClick={onDashboard} />
      </div>
    </div>
  );
}

function ActionCard({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-2xl border border-border bg-card p-5 hover:border-gold transition text-left">
      <div className="font-semibold">{title}</div>
      <div className="mt-1 text-xs text-muted-foreground">{desc}</div>
    </button>
  );
}
