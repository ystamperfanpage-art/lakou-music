import { useState } from 'react';
import { toast } from 'sonner';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { submitEvent } from '@/utils/events.functions';
import { useAuth } from '@/lib/auth-context';

type Props = {
  banner?: string;
  purchaseId?: string;
  onSubmitted: () => void;
};

const TYPES = ['Concert', 'Showcase', 'Networking', 'Workshop', 'Festival', 'Other'] as const;

export function EventPostingForm({ banner, purchaseId, onSubmitted }: Props) {
  const { user } = useAuth();
  const submit = useServerFn(submitEvent);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [flyerUrl, setFlyerUrl] = useState('');
  const [done, setDone] = useState<{ email: string } | null>(null);

  const [form, setForm] = useState({
    name: '',
    event_type: 'Concert' as (typeof TYPES)[number],
    event_date: '',
    event_time: '',
    venue: '',
    city: '',
    country: 'Haiti',
    description: '',
    host_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || '',
    host_email: user?.email || '',
    external_link: '',
  });

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Flyer must be JPG or PNG');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Flyer must be under 5MB');
      return;
    }
    if (!user) {
      toast.error('Sign in first');
      return;
    }
    setUploading(true);
    try {
      const ext = file.type === 'image/png' ? 'png' : 'jpg';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('event-flyers').upload(path, file, {
        contentType: file.type,
      });
      if (error) throw error;
      const { data } = supabase.storage.from('event-flyers').getPublicUrl(path);
      setFlyerUrl(data.publicUrl);
      toast.success('Flyer uploaded');
    } catch (err: any) {
      toast.error('Upload failed', { description: err?.message });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flyerUrl) {
      toast.error('Please upload a flyer');
      return;
    }
    if (!form.event_date || !form.event_time) {
      toast.error('Please select date and time');
      return;
    }
    setBusy(true);
    try {
      const iso = new Date(`${form.event_date}T${form.event_time}:00`).toISOString();
      await submit({
        data: {
          name: form.name,
          event_type: form.event_type,
          event_date: iso,
          venue: form.venue,
          city: form.city,
          country: form.country,
          description: form.description,
          flyer_url: flyerUrl,
          host_name: form.host_name,
          host_email: form.host_email,
          external_link: form.external_link || undefined,
          purchaseId: purchaseId ?? undefined,
        },
      });
      setDone({ email: form.host_email });
      onSubmitted();
    } catch (err: any) {
      toast.error('Could not submit event', { description: err?.message });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="p-8 text-center">
        <div className="text-4xl mb-3">✓</div>
        <h3 className="font-display text-2xl mb-3">Event submitted</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Your event has been submitted and is under review. It will go live within 24 hours.
          We will email you at <span className="text-gold">{done.email}</span> when it is approved.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-6 max-h-[80vh] overflow-y-auto">
      {banner && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {banner}
        </div>
      )}
      <h2 className="font-display text-2xl">Post Your Event</h2>

      <Field label="Event Name">
        <input className={inputCls} required maxLength={150}
          value={form.name} onChange={(e) => set('name', e.target.value)} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Event Type">
          <select className={inputCls} value={form.event_type}
            onChange={(e) => set('event_type', e.target.value as any)}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Venue">
          <input className={inputCls} required maxLength={150}
            value={form.venue} onChange={(e) => set('venue', e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input className={inputCls} type="date" required
            value={form.event_date} onChange={(e) => set('event_date', e.target.value)} />
        </Field>
        <Field label="Time">
          <input className={inputCls} type="time" required
            value={form.event_time} onChange={(e) => set('event_time', e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="City">
          <input className={inputCls} required maxLength={80}
            value={form.city} onChange={(e) => set('city', e.target.value)} />
        </Field>
        <Field label="Country">
          <input className={inputCls} required maxLength={80}
            value={form.country} onChange={(e) => set('country', e.target.value)} />
        </Field>
      </div>

      <Field label={`Description (${form.description.length}/300)`}>
        <textarea className={inputCls + ' min-h-24'} required maxLength={300}
          value={form.description} onChange={(e) => set('description', e.target.value)} />
      </Field>

      <Field label="Event Flyer (JPG/PNG, max 5MB)">
        <input type="file" accept="image/jpeg,image/png" onChange={handleFile}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-sm file:font-semibold file:text-gold-foreground hover:file:opacity-90" />
        {uploading && <p className="text-xs text-muted-foreground mt-1">Uploading…</p>}
        {flyerUrl && (
          <img src={flyerUrl} alt="Flyer preview" className="mt-2 h-32 rounded-lg object-cover" />
        )}
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Host Name">
          <input className={inputCls} required maxLength={120}
            value={form.host_name} onChange={(e) => set('host_name', e.target.value)} />
        </Field>
        <Field label="Host Email">
          <input className={inputCls} type="email" required
            value={form.host_email} onChange={(e) => set('host_email', e.target.value)} />
        </Field>
      </div>

      <Field label="External Link (optional)">
        <input className={inputCls} type="url" placeholder="https://…"
          value={form.external_link} onChange={(e) => set('external_link', e.target.value)} />
      </Field>

      <button type="submit" disabled={busy || uploading || !flyerUrl}
        className="w-full rounded-full bg-gold px-5 py-3 font-semibold text-gold-foreground disabled:opacity-50 hover:opacity-90">
        {busy ? 'Submitting…' : 'Submit Event for Review'}
      </button>
    </form>
  );
}

const inputCls =
  'w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gold';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
