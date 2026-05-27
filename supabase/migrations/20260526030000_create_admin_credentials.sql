-- Create secure admin credentials table
CREATE TABLE IF NOT EXISTS public.admin_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  mfa_secret TEXT,
  mfa_enabled BOOLEAN DEFAULT false,
  role TEXT DEFAULT 'admin',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ,
  failed_login_attempts INT DEFAULT 0,
  locked_until TIMESTAMPTZ
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_admin_credentials_email ON public.admin_credentials(email);
CREATE INDEX IF NOT EXISTS idx_admin_credentials_user_id ON public.admin_credentials(user_id);

-- Add comments
COMMENT ON TABLE public.admin_credentials IS 'Stores secure admin authentication data with bcrypt hashed passwords';
COMMENT ON COLUMN public.admin_credentials.password_hash IS 'Bcrypt hashed password (12 rounds in production)';
COMMENT ON COLUMN public.admin_credentials.mfa_secret IS 'TOTP secret for 2FA (base32 encoded)';
COMMENT ON COLUMN public.admin_credentials.failed_login_attempts IS 'Counter for brute force detection';
COMMENT ON COLUMN public.admin_credentials.locked_until IS 'Account locked timestamp after too many failed attempts';

-- Enable RLS
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only service role can read/write (never expose to authenticated users)
DROP POLICY IF EXISTS "admin_credentials_service_role_only" ON public.admin_credentials;
CREATE POLICY "admin_credentials_service_role_only"
  ON public.admin_credentials
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Create admin audit log table
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admin_credentials(user_id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  changes JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for audit queries
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_admin_id ON public.admin_audit_log(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at ON public.admin_audit_log(created_at DESC);

-- Enable RLS on audit log
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only service role can insert, only that admin can read their own logs
DROP POLICY IF EXISTS "admin_audit_log_insert_service_role" ON public.admin_audit_log;
CREATE POLICY "admin_audit_log_insert_service_role"
  ON public.admin_audit_log
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "admin_audit_log_select_own" ON public.admin_audit_log;
CREATE POLICY "admin_audit_log_select_own"
  ON public.admin_audit_log
  FOR SELECT
  USING (admin_id = auth.uid() OR auth.role() = 'service_role');
