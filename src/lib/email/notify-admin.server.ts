// Fire-and-forget admin notifications for new submissions across the platform.
// Never throws — never blocks the user-facing submission flow.
import { enqueueTransactionalEmail } from './enqueue.server'

export interface AdminNotifyParams {
  kind: string
  title?: string
  submittedBy?: string
  email?: string
  facts?: Array<{ label: string; value: string }>
  idempotencyKey: string
  reviewUrl?: string
}

export async function notifyAdminOfSubmission(params: AdminNotifyParams): Promise<void> {
  try {
    await enqueueTransactionalEmail({
      templateName: 'admin-submission',
      recipientEmail: 'contact@lakoumusic.com',
      idempotencyKey: params.idempotencyKey,
      replyTo: params.email,
      templateData: {
        kind: params.kind,
        title: params.title,
        submittedBy: params.submittedBy,
        email: params.email,
        facts: params.facts,
        reviewUrl: params.reviewUrl || 'https://lakoumusic.com/admin',
      },
    })
  } catch (err) {
    console.error('[notifyAdmin] failed', params.kind, err)
  }
}
