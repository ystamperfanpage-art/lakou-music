CREATE TABLE public.ticket_refund_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL,
  order_id uuid NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid,
  buyer_email text NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ticket_refund_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyer reads own refund requests"
  ON public.ticket_refund_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Service role manages refund requests"
  ON public.ticket_refund_requests FOR ALL
  USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
CREATE INDEX idx_refund_requests_user ON public.ticket_refund_requests(user_id);
CREATE INDEX idx_refund_requests_ticket ON public.ticket_refund_requests(ticket_id);