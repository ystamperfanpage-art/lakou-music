import React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Section,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface ContactNotificationProps {
  name?: string
  email?: string
  category?: string
  message?: string
  source?: string
}

const ContactNotificationEmail = ({
  name, email, category, message, source,
}: ContactNotificationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>New inquiry from {name || 'website visitor'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LAKOU MUSIC — INBOX</Text>
        <Heading style={h1}>New {category || 'contact'} inquiry</Heading>
        <Section style={card}>
          <Text style={row}><strong>From:</strong> {name || '—'}</Text>
          <Text style={row}><strong>Email:</strong> {email || '—'}</Text>
          {category && <Text style={row}><strong>Topic:</strong> {category}</Text>}
          {source && <Text style={row}><strong>Source:</strong> {source}</Text>}
        </Section>
        <Heading style={h2}>Message</Heading>
        <Section style={quote}>
          <Text style={quoteText}>{message || '(no message provided)'}</Text>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          Reply directly to this email to respond to the sender.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ContactNotificationEmail,
  subject: (d: Record<string, any>) =>
    `[Lakou Music] New ${d?.category || 'contact'} inquiry${d?.name ? ` — ${d.name}` : ''}`,
  displayName: 'Contact form — admin notification',
  previewData: {
    name: 'Jane Doe', email: 'jane@example.com', category: 'Advertising',
    message: 'I would like to advertise on Lakou Music.', source: '/contact',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: '-apple-system, Segoe UI, Roboto, sans-serif', margin: 0, padding: 0 }
const container = { maxWidth: '600px', margin: '0 auto', padding: '32px 24px' }
const brand = { fontSize: '12px', letterSpacing: '0.3em', color: '#d4af37', fontWeight: 'bold' as const, margin: '0 0 8px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#0a0a0a', margin: '0 0 16px' }
const h2 = { fontSize: '14px', fontWeight: 'bold' as const, color: '#0a0a0a', margin: '20px 0 8px', textTransform: 'uppercase' as const, letterSpacing: '0.08em' }
const card = { backgroundColor: '#fafafa', border: '1px solid #eaeaea', borderRadius: '8px', padding: '16px' }
const row = { fontSize: '14px', color: '#333333', margin: '0 0 6px', lineHeight: '1.5' }
const quote = { borderLeft: '3px solid #d4af37', padding: '8px 16px', backgroundColor: '#fafafa' }
const quoteText = { fontSize: '14px', color: '#222222', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#eaeaea', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#888888' }
