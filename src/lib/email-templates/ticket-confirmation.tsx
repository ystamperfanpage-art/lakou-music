import React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Section, Img,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface TicketRow {
  qr_data_url: string
  tier_name: string
  holder_name?: string
  qr_token: string
}

interface TicketConfirmationProps {
  buyerName?: string
  eventName?: string
  eventDate?: string
  venue?: string
  city?: string
  ticketCount?: number
  totalDisplay?: string
  tickets?: TicketRow[]
}

const TicketConfirmationEmail = ({
  buyerName, eventName, eventDate, venue, city, ticketCount, totalDisplay, tickets,
}: TicketConfirmationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your tickets for {eventName ?? 'the event'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LAKOU MUSIC · TICKETS</Text>
        <Heading style={h1}>Thanks, {buyerName || 'friend'}!</Heading>
        <Text style={text}>
          Your tickets for <strong style={gold}>{eventName}</strong> are confirmed.
          Show the QR codes below at the door — each ticket is single-use.
        </Text>

        <Section style={card}>
          {eventDate && <Text style={row}><strong style={goldStrong}>Date:</strong> {new Date(eventDate).toLocaleString()}</Text>}
          {venue && <Text style={row}><strong style={goldStrong}>Venue:</strong> {venue}{city ? `, ${city}` : ''}</Text>}
          <Text style={row}><strong style={goldStrong}>Tickets:</strong> {ticketCount}</Text>
          {totalDisplay && <Text style={row}><strong style={goldStrong}>Total:</strong> {totalDisplay}</Text>}
        </Section>

        {(tickets ?? []).map((t, i) => (
          <Section key={t.qr_token} style={ticketCard}>
            <Text style={ticketLabel}>TICKET {i + 1} OF {ticketCount}</Text>
            <Text style={ticketTier}>{t.tier_name}</Text>
            {t.holder_name && <Text style={ticketHolder}>{t.holder_name}</Text>}
            <Img src={t.qr_data_url} alt={`Ticket QR ${i + 1}`} width="200" height="200" style={qrImg} />
            <Text style={ticketCode}>{t.qr_token.slice(0, 8).toUpperCase()}</Text>
          </Section>
        ))}

        <Hr style={hr} />
        <Text style={footer}>
          Need help? Reply to this email or contact contact@lakoumusic.com.<br/>
          — The Lakou Music Team
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: TicketConfirmationEmail,
  subject: (d: Record<string, any>) => `Your tickets — ${d.eventName ?? 'Lakou Music event'}`,
  displayName: 'Ticket confirmation (buyer)',
  previewData: {
    buyerName: 'Marie', eventName: 'Spring Showcase',
    eventDate: '2026-06-15T20:00:00Z', venue: 'Karibe', city: 'Port-au-Prince',
    ticketCount: 2, totalDisplay: '$43.98',
    tickets: [
      { qr_data_url: '', tier_name: 'General Admission', qr_token: 'abc12345xyz' },
      { qr_data_url: '', tier_name: 'General Admission', qr_token: 'def67890xyz' },
    ],
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#0a0a0a', fontFamily: '-apple-system, Segoe UI, Roboto, sans-serif', margin: 0, padding: 0 }
const container = { maxWidth: '600px', margin: '0 auto', padding: '32px 24px', backgroundColor: '#0a0a0a' }
const brand = { fontSize: '11px', letterSpacing: '0.35em', color: '#d4af37', fontWeight: 'bold' as const, margin: '0 0 12px' }
const h1 = { fontSize: '28px', fontWeight: 'bold' as const, color: '#ffffff', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#cccccc', lineHeight: '1.6', margin: '0 0 20px' }
const gold = { color: '#d4af37' }
const goldStrong = { color: '#d4af37', fontWeight: 'bold' as const }
const card = { backgroundColor: '#141414', border: '1px solid #2a2a2a', borderRadius: '10px', padding: '18px', margin: '0 0 24px' }
const row = { fontSize: '14px', color: '#dddddd', margin: '0 0 6px', lineHeight: '1.6' }
const ticketCard = { backgroundColor: '#141414', border: '1px solid #d4af37', borderRadius: '12px', padding: '20px', margin: '0 0 16px', textAlign: 'center' as const }
const ticketLabel = { fontSize: '10px', letterSpacing: '0.3em', color: '#d4af37', margin: '0 0 6px', textAlign: 'center' as const }
const ticketTier = { fontSize: '20px', fontWeight: 'bold' as const, color: '#ffffff', margin: '0 0 4px', textAlign: 'center' as const }
const ticketHolder = { fontSize: '13px', color: '#aaaaaa', margin: '0 0 12px', textAlign: 'center' as const }
const qrImg = { display: 'block', margin: '12px auto', backgroundColor: '#ffffff', borderRadius: '8px', padding: '8px' }
const ticketCode = { fontFamily: 'monospace', fontSize: '12px', letterSpacing: '0.15em', color: '#888888', margin: '8px 0 0', textAlign: 'center' as const }
const hr = { borderColor: '#2a2a2a', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#888888', lineHeight: '1.6' }
