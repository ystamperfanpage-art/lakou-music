import React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Section,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface AdminSubmissionProps {
  kind?: string
  title?: string
  submittedBy?: string
  email?: string
  facts?: Array<{ label: string; value: string }>
  reviewUrl?: string
}

const AdminSubmissionEmail = ({
  kind, title, submittedBy, email, facts, reviewUrl,
}: AdminSubmissionProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>New {kind || 'submission'}: {title || ''}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LAKOU MUSIC — ADMIN ALERT</Text>
        <Heading style={h1}>New {kind || 'submission'}{title ? `: ${title}` : ''}</Heading>
        <Section style={card}>
          {submittedBy && <Text style={row}><strong>From:</strong> {submittedBy}</Text>}
          {email && <Text style={row}><strong>Email:</strong> {email}</Text>}
          {(facts || []).map((f, i) => (
            <Text key={i} style={row}><strong>{f.label}:</strong> {f.value}</Text>
          ))}
        </Section>
        <Text style={cta}>
          Review at:{' '}
          <a href={reviewUrl || 'https://lakoumusic.com/admin'} style={link}>
            {reviewUrl || 'https://lakoumusic.com/admin'}
          </a>
        </Text>
        <Hr style={hr} />
        <Text style={footer}>Action required within 24 hours.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: AdminSubmissionEmail,
  to: 'contact@lakoumusic.com',
  subject: (d: Record<string, any>) =>
    `[Lakou Admin] New ${d?.kind || 'submission'}${d?.title ? ` — ${d.title}` : ''}`,
  displayName: 'Admin — submission alert',
  previewData: {
    kind: 'snippet', title: 'Tonton Bicha — Lakou Vibes',
    submittedBy: 'Jean Pierre', email: 'jp@example.com',
    facts: [{ label: 'Genre', value: 'Kompa' }, { label: 'Mood', value: 'Smooth' }],
    reviewUrl: 'https://lakoumusic.com/admin',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: '-apple-system, Segoe UI, Roboto, sans-serif', margin: 0, padding: 0 }
const container = { maxWidth: '600px', margin: '0 auto', padding: '32px 24px' }
const brand = { fontSize: '12px', letterSpacing: '0.3em', color: '#d4af37', fontWeight: 'bold' as const, margin: '0 0 8px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#0a0a0a', margin: '0 0 16px' }
const card = { backgroundColor: '#fafafa', border: '1px solid #eaeaea', borderRadius: '8px', padding: '16px' }
const row = { fontSize: '14px', color: '#333', margin: '0 0 6px', lineHeight: '1.5' }
const cta = { fontSize: '14px', color: '#333', margin: '20px 0 0' }
const link = { color: '#d4af37', fontWeight: 'bold' as const, textDecoration: 'none' }
const hr = { borderColor: '#eaeaea', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#888' }
