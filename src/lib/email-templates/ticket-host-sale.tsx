import React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Section, Button,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface HostSaleProps {
  hostName?: string
  eventName?: string
  ticketCount?: number
  totalDisplay?: string
  payoutDisplay?: string
  buyerName?: string
  totalTicketsSold?: number
  grossDisplay?: string
}

const HostSaleEmail = ({
  hostName, eventName, ticketCount, totalDisplay, payoutDisplay,
  buyerName, totalTicketsSold, grossDisplay,
}: HostSaleProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>New ticket sale — {eventName ?? 'your event'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LAKOU MUSIC · SALE</Text>
        <Heading style={h1}>Cha-ching, {hostName || 'host'}!</Heading>
        <Text style={text}>
          You just sold <strong style={gold}>{ticketCount}</strong> ticket{ticketCount === 1 ? '' : 's'} for <strong style={gold}>{eventName}</strong>{buyerName ? ` to ${buyerName}` : ''}.
        </Text>
        <Section style={card}>
          <Text style={row}><strong style={goldStrong}>Order total:</strong> {totalDisplay}</Text>
          <Text style={row}><strong style={goldStrong}>You earn:</strong> {payoutDisplay}</Text>
          {typeof totalTicketsSold === 'number' && <Text style={row}><strong style={goldStrong}>Total sold so far:</strong> {totalTicketsSold}</Text>}
          {grossDisplay && <Text style={row}><strong style={goldStrong}>Running balance:</strong> {grossDisplay}</Text>}
        </Section>
        <Button href="https://lakoumusic.com/dashboard" style={btn}>Open Dashboard</Button>
        <Hr style={hr} />
        <Text style={footer}>Payouts are processed manually after each event. — The Lakou Music Team</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: HostSaleEmail,
  subject: (d: Record<string, any>) => `Ticket sale: ${d.ticketCount} × ${d.eventName ?? 'event'}`,
  displayName: 'Ticket sale (host)',
  previewData: {
    hostName: 'Jean', eventName: 'Spring Showcase', ticketCount: 2,
    totalDisplay: '$43.98', payoutDisplay: '$40.00', buyerName: 'Marie',
    totalTicketsSold: 24, grossDisplay: '$480.00',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#0a0a0a', fontFamily: '-apple-system, Segoe UI, Roboto, sans-serif', margin: 0, padding: 0 }
const container = { maxWidth: '600px', margin: '0 auto', padding: '32px 24px' }
const brand = { fontSize: '11px', letterSpacing: '0.35em', color: '#d4af37', fontWeight: 'bold' as const, margin: '0 0 12px' }
const h1 = { fontSize: '28px', fontWeight: 'bold' as const, color: '#ffffff', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#cccccc', lineHeight: '1.6', margin: '0 0 20px' }
const gold = { color: '#d4af37' }
const goldStrong = { color: '#d4af37', fontWeight: 'bold' as const }
const card = { backgroundColor: '#141414', border: '1px solid #2a2a2a', borderRadius: '10px', padding: '18px', margin: '0 0 20px' }
const row = { fontSize: '14px', color: '#dddddd', margin: '0 0 8px', lineHeight: '1.6' }
const btn = { backgroundColor: '#d4af37', color: '#0a0a0a', padding: '12px 24px', borderRadius: '999px', fontWeight: 'bold' as const, textDecoration: 'none', display: 'inline-block' }
const hr = { borderColor: '#2a2a2a', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#888888' }
