import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'


export const Route = createFileRoute('/unsubscribe')({
  validateSearch: (s: Record<string, unknown>) => ({ token: (s.token as string) || '' }),
  component: UnsubscribePage,
})

type State =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'already' }
  | { kind: 'ready'; email?: string }
  | { kind: 'busy' }
  | { kind: 'done' }
  | { kind: 'error'; message: string }

function UnsubscribePage() {
  const { token } = Route.useSearch()
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    if (!token) { setState({ kind: 'invalid' }); return }
    ;(async () => {
      try {
        const res = await fetch(`/email/unsubscribe?token=${encodeURIComponent(token)}`)
        const data = await res.json().catch(() => ({}))
        if (res.ok && data?.valid) {
          setState({ kind: 'ready', email: data.email })
        } else if (data?.reason === 'already_used') {
          setState({ kind: 'already' })
        } else {
          setState({ kind: 'invalid' })
        }
      } catch {
        setState({ kind: 'error', message: 'Could not validate link.' })
      }
    })()
  }, [token])

  const confirm = async () => {
    setState({ kind: 'busy' })
    try {
      const res = await fetch('/email/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      if (res.ok) setState({ kind: 'done' })
      else setState({ kind: 'error', message: 'Unsubscribe failed. Please try again.' })
    } catch {
      setState({ kind: 'error', message: 'Network error.' })
    }
  }

  return (
    
      <div className="mx-auto max-w-xl px-4 py-20">
        <p className="text-xs tracking-[0.3em] text-gold mb-2">LAKOU MUSIC</p>
        <h1 className="text-2xl font-bold text-foreground mb-6">Email preferences</h1>

        {state.kind === 'loading' && <p className="text-muted-foreground">Checking link…</p>}
        {state.kind === 'invalid' && (
          <p className="text-muted-foreground">This unsubscribe link is invalid or has expired.</p>
        )}
        {state.kind === 'already' && (
          <p className="text-muted-foreground">You're already unsubscribed. No further emails will be sent.</p>
        )}
        {state.kind === 'ready' && (
          <div>
            <p className="text-muted-foreground mb-6">
              Unsubscribe {state.email ? <strong className="text-foreground">{state.email}</strong> : 'this email'} from Lakou Music emails?
            </p>
            <button
              onClick={confirm}
              className="rounded-md bg-gold px-6 py-2.5 text-sm font-semibold text-background hover:bg-gold/90"
            >
              Confirm unsubscribe
            </button>
          </div>
        )}
        {state.kind === 'busy' && <p className="text-muted-foreground">Processing…</p>}
        {state.kind === 'done' && (
          <p className="text-muted-foreground">You've been unsubscribed. Sorry to see you go.</p>
        )}
        {state.kind === 'error' && <p className="text-destructive">{state.message}</p>}
      </div>
    
  )
}
