import { createFileRoute, Link, useParams } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Scanner } from '@yudiel/react-qr-scanner';
import { ArrowLeft, CheckCircle2, XCircle, AlertCircle, Camera, RefreshCw } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { checkInTicket } from '@/lib/tickets.functions';

export const Route = createFileRoute('/scan/$eventId')({
  head: () => ({
    meta: [
      { title: 'Door Scanner — Lakou Music' },
      { name: 'robots', content: 'noindex,nofollow' },
    ],
  }),
  component: ScannerPage,
});

type Result = {
  status: 'ok' | 'already_in' | 'invalid' | 'wrong_event';
  holder_name?: string;
  tier_name?: string;
  checked_in_at?: string;
};

function ScannerPage() {
  const { eventId } = useParams({ from: '/scan/$eventId' });
  const { user, loading: authLoading } = useAuth();
  const checkIn = useServerFn(checkInTicket);
  const [active, setActive] = useState(true);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState({ ok: 0, dup: 0, bad: 0 });
  const lastTokenRef = useRef<string>('');
  const cooldownRef = useRef<number>(0);

  const onScan = useCallback(async (codes: { rawValue: string }[]) => {
    if (busy) return;
    const raw = codes[0]?.rawValue?.trim();
    if (!raw) return;
    if (Date.now() < cooldownRef.current) return;
    if (raw === lastTokenRef.current) return;

    lastTokenRef.current = raw;
    cooldownRef.current = Date.now() + 1500;
    setBusy(true);
    try {
      const r = await checkIn({ data: { qrToken: raw, eventId } });
      setResult(r as Result);
      setCount((c) => ({
        ok: c.ok + (r.status === 'ok' ? 1 : 0),
        dup: c.dup + (r.status === 'already_in' ? 1 : 0),
        bad: c.bad + (r.status === 'invalid' || r.status === 'wrong_event' ? 1 : 0),
      }));
    } catch (e: any) {
      setResult({ status: 'invalid' });
    } finally {
      setBusy(false);
      setTimeout(() => { lastTokenRef.current = ''; }, 2500);
    }
  }, [busy, checkIn, eventId]);

  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => setResult(null), 3000);
    return () => clearTimeout(t);
  }, [result]);

  if (authLoading) return null;
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl">Sign in to use the scanner</h1>
        <Link to="/login" className="mt-4 inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground">Sign in</Link>
      </div>
    );
  }

  const banner = result && (
    <div className={`fixed inset-x-0 top-0 z-50 px-4 py-5 text-center text-white ${
      result.status === 'ok' ? 'bg-emerald-600' :
      result.status === 'already_in' ? 'bg-amber-600' :
      'bg-red-600'
    }`}>
      <div className="flex items-center justify-center gap-3 text-xl font-bold">
        {result.status === 'ok' && <CheckCircle2 className="h-6 w-6" />}
        {result.status === 'already_in' && <AlertCircle className="h-6 w-6" />}
        {(result.status === 'invalid' || result.status === 'wrong_event') && <XCircle className="h-6 w-6" />}
        {result.status === 'ok' && 'CHECKED IN'}
        {result.status === 'already_in' && 'ALREADY CHECKED IN'}
        {result.status === 'invalid' && 'INVALID TICKET'}
        {result.status === 'wrong_event' && 'WRONG EVENT'}
      </div>
      {result.holder_name && (
        <div className="mt-1 text-sm opacity-90">{result.holder_name}{result.tier_name ? ` · ${result.tier_name}` : ''}</div>
      )}
    </div>
  );

  return (
    <section className="container mx-auto px-4 py-6 max-w-md">
      {banner}

      <div className="flex items-center justify-between mb-4">
        <Link to="/host/$eventId" params={{ eventId }} className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-gold hover:underline">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <button onClick={() => setActive((a) => !a)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          {active ? <><RefreshCw className="h-3 w-3" /> Pause</> : <><Camera className="h-3 w-3" /> Resume</>}
        </button>
      </div>

      <h1 className="font-display text-3xl text-gold text-center mb-1">Door Scanner</h1>
      <p className="text-center text-xs text-muted-foreground mb-5">Point your camera at the QR code on each ticket</p>

      <div className="rounded-2xl overflow-hidden border-2 border-gold/40 bg-black aspect-square relative">
        {active ? (
          <Scanner
            onScan={onScan}
            onError={() => { /* swallow */ }}
            constraints={{ facingMode: 'environment' }}
            styles={{ container: { width: '100%', height: '100%' }, video: { width: '100%', height: '100%', objectFit: 'cover' } }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
            Scanner paused
          </div>
        )}
        <div className="absolute inset-8 border-2 border-gold rounded-2xl pointer-events-none" />
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-emerald-600/30 bg-emerald-600/10 p-3">
          <div className="text-xs text-emerald-400 uppercase tracking-wider">In</div>
          <div className="font-display text-2xl text-emerald-300">{count.ok}</div>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
          <div className="text-xs text-amber-400 uppercase tracking-wider">Dup</div>
          <div className="font-display text-2xl text-amber-300">{count.dup}</div>
        </div>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
          <div className="text-xs text-red-400 uppercase tracking-wider">Bad</div>
          <div className="font-display text-2xl text-red-300">{count.bad}</div>
        </div>
      </div>
    </section>
  );
}
