import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'


export const Route = createFileRoute('/contact')({
  head: () => ({
    meta: [
      { title: 'Contact — Lakou Music' },
      { name: 'description', content: 'Get in touch with the Lakou Music team — advertising, event listings, opportunities, press, and support.' },
    ],
  }),
  component: ContactPage,
})

const CATEGORIES = ['General', 'Advertising', 'Event Inquiry', 'Opportunity', 'Press', 'Support', 'Other'] as const

function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    category: 'General' as (typeof CATEGORIES)[number],
    message: '',
    website: '', // honeypot
  })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, source: '/contact' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error || 'Could not send your message. Please try again.')
        return
      }
      setSent(true)
      toast.success("Message received — we'll be in touch soon.")
      setForm({ name: '', email: '', category: 'General', message: '', website: '' })
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    
      <div className="mx-auto max-w-2xl px-4 py-16">
        <p className="text-xs tracking-[0.3em] text-gold mb-2">LAKOU MUSIC</p>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Contact us</h1>
        <p className="text-muted-foreground mb-8">
          Questions, advertising, event submissions, or opportunities — drop us a note and we'll get back within 1–2 business days.
          You can also reach us directly at{' '}
          <a href="mailto:contact@lakoumusic.com" className="text-gold hover:underline">contact@lakoumusic.com</a>.
        </p>

        {sent ? (
          <div className="rounded-lg border border-gold/40 bg-gold/5 p-6">
            <h2 className="text-lg font-semibold text-foreground mb-2">Mèsi anpil 🙏</h2>
            <p className="text-sm text-muted-foreground">
              We received your message and sent a confirmation to your inbox. Our team will reply soon.
            </p>
            <button
              onClick={() => setSent(false)}
              className="mt-4 text-sm text-gold hover:underline"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {/* Honeypot — hidden from humans */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  required maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email" required maxLength={200}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Topic</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Message</label>
              <textarea
                required minLength={5} maxLength={4000} rows={6}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center rounded-md bg-gold px-6 py-2.5 text-sm font-semibold text-background hover:bg-gold/90 disabled:opacity-60"
            >
              {busy ? 'Sending…' : 'Send message'}
            </button>
          </form>
        )}
      </div>
    
  )
}
