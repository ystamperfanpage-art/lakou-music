
-- Extend events table for ticketing
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS ticketing_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tickets_on_sale_at timestamptz,
  ADD COLUMN IF NOT EXISTS tickets_off_sale_at timestamptz,
  ADD COLUMN IF NOT EXISTS max_tickets_per_order integer NOT NULL DEFAULT 10;

-- Ticket tiers
CREATE TABLE IF NOT EXISTS public.ticket_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  quantity_total integer NOT NULL CHECK (quantity_total > 0),
  quantity_sold integer NOT NULL DEFAULT 0 CHECK (quantity_sold >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ticket_tiers_event ON public.ticket_tiers(event_id);
ALTER TABLE public.ticket_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read tiers for live events" ON public.ticket_tiers
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.status = 'live'));

CREATE POLICY "Host read own tiers" ON public.ticket_tiers
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.user_id = auth.uid()));

CREATE POLICY "Service role manages tiers" ON public.ticket_tiers
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Ticket orders
CREATE TABLE IF NOT EXISTS public.ticket_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  host_user_id uuid NOT NULL,
  buyer_user_id uuid,
  buyer_email text NOT NULL,
  buyer_name text NOT NULL,
  subtotal_cents integer NOT NULL,
  fee_cents integer NOT NULL,
  total_cents integer NOT NULL,
  host_payout_cents integer NOT NULL,
  fee_rate_bps integer NOT NULL,
  flat_fee_cents integer NOT NULL DEFAULT 99,
  ticket_count integer NOT NULL,
  stripe_session_id text UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  environment text NOT NULL DEFAULT 'sandbox',
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_ticket_orders_event ON public.ticket_orders(event_id);
CREATE INDEX IF NOT EXISTS idx_ticket_orders_buyer ON public.ticket_orders(buyer_user_id);
CREATE INDEX IF NOT EXISTS idx_ticket_orders_host ON public.ticket_orders(host_user_id);
ALTER TABLE public.ticket_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyer read own orders" ON public.ticket_orders
  FOR SELECT TO authenticated USING (auth.uid() = buyer_user_id);
CREATE POLICY "Host read orders for own events" ON public.ticket_orders
  FOR SELECT TO authenticated USING (auth.uid() = host_user_id);
CREATE POLICY "Service role manages orders" ON public.ticket_orders
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Tickets
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.ticket_orders(id) ON DELETE CASCADE,
  event_id uuid NOT NULL,
  tier_id uuid NOT NULL,
  host_user_id uuid NOT NULL,
  holder_name text,
  qr_token text NOT NULL UNIQUE,
  checked_in_at timestamptz,
  checked_in_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tickets_event ON public.tickets(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_order ON public.tickets(order_id);
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Host read tickets for own events" ON public.tickets
  FOR SELECT TO authenticated USING (auth.uid() = host_user_id);
CREATE POLICY "Buyer read own tickets" ON public.tickets
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.ticket_orders o WHERE o.id = order_id AND o.buyer_user_id = auth.uid()));
CREATE POLICY "Service role manages tickets" ON public.tickets
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Host balances (per event)
CREATE TABLE IF NOT EXISTS public.host_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  balance_cents integer NOT NULL DEFAULT 0,
  paid_out_cents integer NOT NULL DEFAULT 0,
  gross_sales_cents integer NOT NULL DEFAULT 0,
  last_payout_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_id)
);
CREATE INDEX IF NOT EXISTS idx_host_balances_user ON public.host_balances(user_id);
ALTER TABLE public.host_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Host read own balance" ON public.host_balances
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Service role manages balances" ON public.host_balances
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Payouts (admin records)
CREATE TABLE IF NOT EXISTS public.payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  method text NOT NULL,
  reference text,
  notes text,
  paid_by uuid,
  paid_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payouts_user ON public.payouts(user_id);
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Host read own payouts" ON public.payouts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Service role manages payouts" ON public.payouts
  FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- updated_at triggers
CREATE TRIGGER trg_ticket_tiers_updated BEFORE UPDATE ON public.ticket_tiers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_host_balances_updated BEFORE UPDATE ON public.host_balances
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
