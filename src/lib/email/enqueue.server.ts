// Server-only helper to enqueue a transactional email without going through
// the auth-protected HTTP endpoint. Used by public form APIs (contact form,
// event submission) where the caller has no Supabase JWT.
import * as React from 'react'
import { render } from '@react-email/components'
import { createClient } from '@supabase/supabase-js'
import { TEMPLATES } from '@/lib/email-templates/registry'

const SITE_NAME = 'Lakou Music'
const SENDER_DOMAIN = 'notify.lakoumusic.com'
const FROM_DOMAIN = 'lakoumusic.com'
const FROM_LOCAL = 'contact'

function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export interface EnqueueParams {
  templateName: string
  recipientEmail: string
  templateData?: Record<string, any>
  idempotencyKey?: string
  replyTo?: string
}

export async function enqueueTransactionalEmail(params: EnqueueParams): Promise<{
  ok: boolean
  reason?: string
  error?: string
}> {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseServiceKey) {
    return { ok: false, error: 'Server configuration error' }
  }

  const template = TEMPLATES[params.templateName]
  if (!template) {
    return { ok: false, error: `Unknown template: ${params.templateName}` }
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  const messageId = crypto.randomUUID()
  const idempotencyKey = params.idempotencyKey || messageId
  const effectiveRecipient = template.to || params.recipientEmail
  if (!effectiveRecipient) {
    return { ok: false, error: 'No recipient' }
  }
  const normalized = effectiveRecipient.toLowerCase()

  // Suppression check
  const { data: suppressed } = await supabase
    .from('suppressed_emails').select('id').eq('email', normalized).maybeSingle()
  if (suppressed) {
    await supabase.from('email_send_log').insert({
      message_id: messageId, template_name: params.templateName,
      recipient_email: effectiveRecipient, status: 'suppressed',
    })
    return { ok: false, reason: 'email_suppressed' }
  }

  // Unsubscribe token (one per email)
  let unsubscribeToken: string
  const { data: existing } = await supabase
    .from('email_unsubscribe_tokens').select('token, used_at')
    .eq('email', normalized).maybeSingle()
  if (existing && !existing.used_at) {
    unsubscribeToken = existing.token
  } else if (!existing) {
    unsubscribeToken = generateToken()
    await supabase.from('email_unsubscribe_tokens').upsert(
      { token: unsubscribeToken, email: normalized },
      { onConflict: 'email', ignoreDuplicates: true },
    )
    const { data: stored } = await supabase
      .from('email_unsubscribe_tokens').select('token').eq('email', normalized).maybeSingle()
    if (!stored) return { ok: false, error: 'Token storage failed' }
    unsubscribeToken = stored.token
  } else {
    return { ok: false, reason: 'email_suppressed' }
  }

  // Render
  const data = params.templateData || {}
  const element = React.createElement(template.component, data)
  const html = await render(element)
  const text = await render(element, { plainText: true })
  const subject = typeof template.subject === 'function'
    ? template.subject(data) : template.subject

  await supabase.from('email_send_log').insert({
    message_id: messageId, template_name: params.templateName,
    recipient_email: effectiveRecipient, status: 'pending',
  })

  const { error: enqErr } = await supabase.rpc('enqueue_email', {
    queue_name: 'transactional_emails',
    payload: {
      message_id: messageId,
      to: effectiveRecipient,
      from: `${SITE_NAME} <${FROM_LOCAL}@${FROM_DOMAIN}>`,
      ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      sender_domain: SENDER_DOMAIN,
      subject,
      html,
      text,
      purpose: 'transactional',
      label: params.templateName,
      idempotency_key: idempotencyKey,
      unsubscribe_token: unsubscribeToken,
      queued_at: new Date().toISOString(),
    },
  })

  if (enqErr) {
    await supabase.from('email_send_log').insert({
      message_id: messageId, template_name: params.templateName,
      recipient_email: effectiveRecipient, status: 'failed',
      error_message: 'Failed to enqueue email',
    })
    return { ok: false, error: 'Enqueue failed' }
  }
  return { ok: true }
}
