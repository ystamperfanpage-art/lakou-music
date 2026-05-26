import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { enqueueTransactionalEmail } from '@/lib/email/enqueue.server'

const ADMIN_EMAIL = 'contact@lakoumusic.com'

const ContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  category: z.enum(['General', 'Advertising', 'Event Inquiry', 'Opportunity', 'Press', 'Support', 'Other']),
  message: z.string().trim().min(5).max(4000),
  source: z.string().trim().max(120).optional(),
  // Honeypot — bots fill hidden fields; humans don't.
  website: z.string().max(0).optional().or(z.literal('')),
})

// Tiny in-memory rate limiter (best-effort; Workers are short-lived but this
// still catches rapid bursts from a single instance).
const HITS: Map<string, number[]> = new Map()
function tooMany(key: string, limit = 5, windowMs = 60_000): boolean {
  const now = Date.now()
  const arr = (HITS.get(key) || []).filter((t) => now - t < windowMs)
  arr.push(now)
  HITS.set(key, arr)
  return arr.length > limit
}

export const Route = createFileRoute('/api/public/contact')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return Response.json({ error: 'Invalid JSON' }, { status: 400 })
        }

        const parsed = ContactSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { error: 'Invalid input', details: parsed.error.flatten() },
            { status: 400 },
          )
        }
        const data = parsed.data

        // Honeypot — silently accept and drop.
        if (data.website) {
          return Response.json({ ok: true })
        }

        const ip =
          request.headers.get('cf-connecting-ip') ||
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
          'unknown'
        if (tooMany(ip)) {
          return Response.json({ error: 'Too many requests, please slow down.' }, { status: 429 })
        }

        // 1) Notify admin (don't fail the whole request if confirmation fails)
        const adminResult = await enqueueTransactionalEmail({
          templateName: 'contact-notification',
          recipientEmail: ADMIN_EMAIL,
          replyTo: data.email,
          idempotencyKey: `contact-notify-${ip}-${Date.now()}`,
          templateData: {
            name: data.name,
            email: data.email,
            category: data.category,
            message: data.message,
            source: data.source || 'contact form',
          },
        })

        // 2) Confirmation to the submitter
        const userResult = await enqueueTransactionalEmail({
          templateName: 'contact-confirmation',
          recipientEmail: data.email,
          idempotencyKey: `contact-confirm-${data.email}-${Date.now()}`,
          templateData: {
            name: data.name,
            category: data.category,
            message: data.message,
          },
        })

        if (!adminResult.ok && !userResult.ok) {
          console.error('Contact form: both emails failed', { adminResult, userResult })
          return Response.json(
            { error: 'Could not send your message right now. Please try again shortly.' },
            { status: 502 },
          )
        }

        return Response.json({ ok: true })
      },
    },
  },
})
