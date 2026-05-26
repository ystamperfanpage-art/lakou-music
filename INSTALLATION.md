# Lakou Music - Security & Feature Installation Guide

## Phase 1: Security Foundation

###  Already Completed
 Secure admin authentication system (`admin-session.secure.server.ts`)1. 
 Bcrypt password hashing + JWT tokens2. 
 2FA (TOTP) support3. 
 Admin credentials database migration4. 
 Admin audit logging table5. 
 Rate limiting module6. 
 Security fixes documentation7. 

### 
#### Step 1: Install Dependencies
```bash
npm install
# or
bun install
```

#### Step 2: Generate Secrets
```bash
# Generate JWT secret (store safely)
openssl rand -hex 32

# Generate MFA backup secret (optional)
openssl rand -base32 32
```

#### Step 3: Update Environment Variables

Edit `.env.production`:
```bash
# New Security Variables
JWT_SECRET_KEY=<paste-generated-secret-here>
ADMIN_REQUIRE_MFA=false  # Set to 'true' after migration
ADMIN_MFA_SECRET=<optional-backup-code>

# Keep existing variables
SUPABASE_URL=https://vyzejumvtashxextfmrh.supabase.co
SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

# Legacy (to be deprecated)
ADMIN_PASSWORD=<your-current-admin-password>
```

#### Step 4: Deploy Database Migrations
```bash
# Via Supabase CLI
supabase migrations up

# Or manually in Supabase dashboard:
# 1. Go to SQL Editor
# 2. Run supabase/migrations/20260526_create_admin_credentials.sql
```

#### Step 5: Migrate Admin Credentials
```bash
# Create admin user entry
INSERT INTO public.admin_credentials (
  user_id,
  email,
  password_hash,
  role,
  mfa_enabled
) VALUES (
  gen_random_uuid(),
  'admin@lakou.music',
  '$2b$10$...', -- bcrypt hash of your password
  'admin',
  false
);
```

**To generate bcrypt hash:**
```bash
# In Node.js console
const bcrypt = require('bcrypt');
bcrypt.hash('your-password', 10).then(hash => console.log(hash));
```

#### Step 6: Update Admin Login Form
Replace `verifyAdminPassword` calls in `src/routes/admin.tsx`:
```typescript
// Old:
const result = await verifyAdminPassword({ password });

// New:
const result = await verifyAdminPassword({ 
  email: adminEmail,  // Add email
  password 
});

// Check for MFA requirement
if (result.requiresMfa) {
  showMfaPrompt();
}
```

#### Step 7: Test in Development
```bash
npm run dev
# Visit http://localhost:5173/admin
# Test login with new credentials
```

---

## Phase 2: AI & News Features

Coming next:
- [ ] AI artist recommendation engine
- [ ] Music news aggregation
- [ ] News UI on homepage
- [ ] Admin news management

---

## Phase 3: UI/UX Improvements

- [ ] Mobile navigation redesign
- [ ] Desktop dashboard enhancements
- [ ] Loading states & skeleton screens
- [ ] Discovery page improvements

---

## Rollback Plan (if needed)

If something breaks:

1. **Keep legacy admin auth available:**
   - The old `admin-auth.functions.ts` will still work
   - Can revert admin routes to use old functions
   - No data loss (both systems can coexist)

2. **Database rollback:**
   ```sql
   DROP TABLE IF EXISTS public.admin_audit_log;
   DROP TABLE IF EXISTS public.admin_credentials;
   ```

3. **Code rollback:**
   - Git revert to previous commit
   - Keep the new secure files as reference

---

## Security Checklist

Before deploying to production:

- [ ] JWT_SECRET_KEY set and randomized
- [ ] ADMIN_PASSWORD migrated to admin_credentials table
- [ ] All admin users migrated to new auth system
- [ ] 2FA tested and working (optional)
- [ ] Rate limiting enabled on public endpoints
- [ ] Supabase RLS policies verified
- [ ] HTTPS enforced
- [ ] Admin audit logs working
- [ ] Security headers configured (HSTS, CSP, etc.)
- [ ] Dependencies updated and no vulnerabilities

Run security check:
```bash
npm audit
```

---

## Troubleshooting

**Q: Admin login not working**
A: Check that JWT_SECRET_KEY is set and consistent. Clear cookies and try again.

**Q: MFA codes not working**
A: Ensure time is synchronized on server.             time windows in TOTP verification.Allow 

**Q: Rate limiting too aggressive**
A: Adjust limits in `rate-limiter.server.ts` or switch to Redis for production.

---

## Production Recommendations

1. **Use Redis for Rate Limiting:**
   ```bash
   npm install redis ioredis
   ```
   Update `rate-limiter.server.ts` to use Redis backend

2. **Enable 2FA by Default:**
   ```bash
   ADMIN_REQUIRE_MFA=true
   ```

3. **Add IP Whitelisting:**
   Check request IP in admin authentication

4. **Implement Security Headers:**
   - Strict-Transport-Security (HSTS)
   - Content-Security-Policy (CSP)
   - X-Frame-Options: DENY
   - X-Content-Type-Options: nosniff

5. **Set up Monitoring:**
   - Log failed admin logins
   - Alert on multiple failed attempts
   - Monitor admin audit logs for suspicious activity

