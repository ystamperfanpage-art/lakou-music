import type { ComponentType } from 'react'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

import { template as contactConfirmation } from './contact-confirmation'
import { template as contactNotification } from './contact-notification'
import { template as eventSubmitted } from './event-submitted'
import { template as ticketConfirmation } from './ticket-confirmation'
import { template as ticketHostSale } from './ticket-host-sale'
import { template as adminSubmission } from './admin-submission'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'contact-confirmation': contactConfirmation,
  'contact-notification': contactNotification,
  'event-submitted': eventSubmitted,
  'ticket-confirmation': ticketConfirmation,
  'ticket-host-sale': ticketHostSale,
  'admin-submission': adminSubmission,
}
