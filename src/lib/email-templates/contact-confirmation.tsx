import React from 'react'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Hr, Section,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

const SITE_NAME = 'Lakou Music'

interface ContactConfirmationProps {
  name?: string
  category?: string
  message?: string
}

const ContactConfirmationEmail = ({ name, category, message }: ContactConfirmationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>We received your message — {SITE_NAME}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LAKOU MUSIC</Text>
        <Heading style={h1}>
          {name ? `Mèsi, ${name}` : 'Thanks for reaching out'}
        </Heading>
        <Text style={text}>
          We've received your message and our team will get back to you within 1–2 business days.
        </Text>
        {category && (
          <Text style={meta}><strong>Topic:</strong> {category}</Text>
        )}
        {message && (
          <Section style={quote}>
            <Text style={quoteText}>{message}</Text>
          </Section>
        )}
        <Hr style={hr} />
        <Text style={footer}>
          — The {SITE_NAME} Team<br />
          Haiti's Professional Music Network
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ContactConfirmationEmail,
  subject: 'We received your message — Lakou Music',
  displayName: 'Contact form — user confirmation',
  previewData: { name: 'Jane', category: 'General', message: 'Hello, I have a question.' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: '-apple-system, Segoe UI, Roboto, sans-serif', margin: 0, padding: 0 }
const container = { maxWidth: '600px', margin: '0 auto', padding: '32px 24px' }
const brand = { fontSize: '12px', letterSpacing: '0.3em', color: '#d4af37', fontWeight: 'bold' as const, margin: '0 0 8px' }
const h1 = { fontSize: '26px', fontWeight: 'bold' as const, color: '#0a0a0a', margin: '0 0 16px' }
const text = { fontSize: '15px', color: '#333333', lineHeight: '1.6', margin: '0 0 16px' }
const meta = { fontSize: '14px', color: '#555555', margin: '0 0 16px' }
const quote = { borderLeft: '3px solid #d4af37', padding: '8px 16px', margin: '16px 0', backgroundColor: '#fafafa' }
const quoteText = { fontSize: '14px', color: '#444444', lineHeight: '1.5', margin: 0, whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#eaeaea', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#888888', lineHeight: '1.5' }
