import React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Section, Button,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface EventSubmittedProps {
  hostName?: string
  eventName?: string
  eventDate?: string
  venue?: string
  city?: string
}

const EventSubmittedEmail = ({
  hostName, eventName, eventDate, venue, city,
}: EventSubmittedProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your event was submitted to Lakou Music</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LAKOU MUSIC</Text>
        <Heading style={h1}>
          {hostName ? `Mèsi ${hostName}!` : 'Thanks!'}
        </Heading>
        <Text style={text}>
          Your event <strong>{eventName || 'submission'}</strong> has been received and is under review.
          We typically approve events within 24 hours. You'll get another email when it goes live.
        </Text>
        <Section style={card}>
          {eventName && <Text style={row}><strong>Event:</strong> {eventName}</Text>}
          {eventDate && <Text style={row}><strong>Date:</strong> {new Date(eventDate).toLocaleString()}</Text>}
          {venue && <Text style={row}><strong>Venue:</strong> {venue}{city ? `, ${city}` : ''}</Text>}
        </Section>
        <Button href="https://lakoumusic.com/dashboard" style={btn}>Open Dashboard</Button>
        <Hr style={hr} />
        <Text style={footer}>— The Lakou Music Team</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: EventSubmittedEmail,
  subject: 'Your event is under review — Lakou Music',
  displayName: 'Event — host confirmation',
  previewData: {
    hostName: 'Jane', eventName: 'Spring Showcase', eventDate: '2026-06-15T20:00:00Z',
    venue: 'Karibe', city: 'Port-au-Prince',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: '-apple-system, Segoe UI, Roboto, sans-serif', margin: 0, padding: 0 }
const container = { maxWidth: '600px', margin: '0 auto', padding: '32px 24px' }
const brand = { fontSize: '12px', letterSpacing: '0.3em', color: '#d4af37', fontWeight: 'bold' as const, margin: '0 0 8px' }
const h1 = { fontSize: '26px', fontWeight: 'bold' as const, color: '#0a0a0a', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#333333', lineHeight: '1.6', margin: '0 0 20px' }
const card = { backgroundColor: '#fafafa', border: '1px solid #eaeaea', borderRadius: '8px', padding: '16px', margin: '0 0 20px' }
const row = { fontSize: '14px', color: '#333333', margin: '0 0 6px', lineHeight: '1.5' }
const btn = { backgroundColor: '#d4af37', color: '#0a0a0a', padding: '12px 24px', borderRadius: '8px', fontWeight: 'bold' as const, textDecoration: 'none', display: 'inline-block' }
const hr = { borderColor: '#eaeaea', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#888888' }
