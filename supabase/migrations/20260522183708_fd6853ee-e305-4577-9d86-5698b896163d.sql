
ALTER TABLE public.host_balances
  ADD COLUMN IF NOT EXISTS payout_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS refunds_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fees_collected_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS on_hold_reason text,
  ADD COLUMN IF NOT EXISTS expected_payout_at timestamp with time zone;

ALTER TABLE public.host_balances
  DROP CONSTRAINT IF EXISTS host_balances_payout_status_check;
ALTER TABLE public.host_balances
  ADD CONSTRAINT host_balances_payout_status_check
  CHECK (payout_status IN ('pending', 'paid', 'on_hold'));

-- Default expected_payout_at = event_date + 7 days for any existing rows
UPDATE public.host_balances hb
SET expected_payout_at = e.event_date + INTERVAL '7 days'
FROM public.events e
WHERE hb.event_id = e.id AND hb.expected_payout_at IS NULL;
