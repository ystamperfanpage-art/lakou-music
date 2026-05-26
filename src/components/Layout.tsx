import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Menu, X, Crown } from "lucide-react";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import haitiCulture from "@/assets/haiti-culture.jpg";
import { CookieConsent } from "@/components/CookieConsent";
import { LakouAIChat } from "@/components/LakouAIChat";

const NAV = [
  { to: "/directory", key: "nav.network" },
  { to: "/jobs", key: "nav.opportunities" },
  { to: "/events", key: "nav.events" },
  { to: "/discovery", key: "nav.discovery" },
  { to: "/marketplace", key: "nav.marketplace" },
  { to: "/academy", key: "nav.academy" },
  { to: "/pricing", key: "nav.pricing" },
  { to: "/industry-gaps", key: "nav.industryGaps" },
] as const;

function LakouMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1.75" />
      {/* Stylized L + soundwave bars rising inside the circle */}
      <line x1="11" y1="8" x2="11" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <line x1="11" y1="22" x2="15" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <line x1="17" y1="14" x2="17" y2="18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="20" y1="11" x2="20" y2="21" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="23" y1="13" x2="23" y2="19" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3 group whitespace-nowrap">
      <span style={{ color: "#C8972A" }}>
        <LakouMark className="h-8 w-8 transition-transform group-hover:rotate-6" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display font-bold text-foreground text-lg sm:text-xl tracking-tight">
          LAKOU MUSIC
        </span>
        {!compact && (
          <span
            className="hidden sm:block mt-1 font-sans text-[10px] uppercase tracking-[0.2em] font-light"
            style={{ color: "#C8972A" }}
          >
            HAITI'S PRO MUSIC NETWORK
          </span>
        )}
      </span>
    </Link>
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user, signOut, isPaidMember } = useAuth();
  const { t } = useI18n();

  return (
    <div className="min-h-screen flex flex-col relative z-0 overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-xl">
        <div className="container mx-auto flex h-20 items-center justify-between px-4">
          <Logo />

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = location.pathname === n.to;
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`px-4 py-2 text-sm font-medium tracking-wide transition-colors ${
                    active ? "text-gold" : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  {t(n.key)}
                </Link>
              );
            })}
            <Link
              to="/champions"
              title="See the Hall of Fame"
              aria-label="Hall of Fame"
              className={`px-2 py-2 transition-colors ${location.pathname === "/champions" ? "text-gold" : "text-gold/70 hover:text-gold"}`}
            >
              <Crown className="h-5 w-5" />
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" className="px-4 py-2 text-sm font-medium text-gold hover:opacity-80">
                  {isPaidMember ? t("nav.myDashboard") : t("nav.myAccount")}
                </Link>
                <button
                  onClick={() => signOut()}
                  className="px-3 py-2 text-sm font-medium text-foreground/70 hover:text-foreground"
                >
                  {t("nav.signOut")}
                </button>
              </>
            ) : (
              <Link to="/login" className="px-4 py-2 text-sm font-medium text-gold hover:opacity-80 transition-opacity">
                {t("nav.login")}
              </Link>
            )}
            
          </nav>

          <button
            className="md:hidden p-2 text-foreground"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-border bg-background">
            <nav className="container mx-auto flex flex-col px-4 py-3">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="py-3 text-base font-medium text-foreground/90"
                >
                  {t(n.key)}
                </Link>
              ))}
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setOpen(false)}
                    className="py-3 text-base font-medium text-foreground/90"
                  >
                    {isPaidMember ? t("nav.myDashboard") : t("nav.myAccount")}
                  </Link>
                  <button
                    onClick={() => {
                      setOpen(false);
                      signOut();
                    }}
                    className="py-3 text-left text-base font-medium text-muted-foreground"
                  >
                    {t("nav.signOut")}
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="py-3 text-base font-medium text-foreground/90"
                >
                  {t("nav.login")}
                </Link>
              )}
              <Link
                to="/list-yourself"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground"
              >
                Join Free
              </Link>
            </nav>
          </div>
        )}
        <div className="h-px w-full overflow-hidden bg-border/40">
          <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-gold to-transparent animate-nav-shimmer" />
        </div>
      </header>

      <main key={location.pathname} className="flex-1 relative z-10 animate-page-fade">
        <Outlet />
      </main>

      <footer className="border-t border-border/60 mt-24 relative z-10 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none bg-repeat bg-center"
          style={{ backgroundImage: `url(${haitiCulture})`, backgroundSize: "cover", opacity: 0.06 }}
        />
        <div className="container mx-auto px-4 py-14 grid gap-10 md:grid-cols-5 relative">
          <div className="md:col-span-2">
            <Logo compact />
            <p className="mt-5 max-w-sm text-sm text-muted-foreground leading-relaxed">
              Lakou Music is the professional network for the Haitian music industry — connecting artists, producers, studios, labels and every professional building the sound of Haiti.
            </p>
            <div className="mt-6 text-xs text-muted-foreground">
              <a href="mailto:contact@lakoumusic.com" className="hover:text-foreground">contact@lakoumusic.com</a>
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t("footer.platform")}</div>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/directory" className="hover:text-foreground">{t("nav.network")}</Link></li>
              <li><Link to="/jobs" className="hover:text-foreground">{t("nav.opportunities")}</Link></li>
              <li><Link to="/events" className="hover:text-foreground">{t("nav.events")}</Link></li>
              <li><Link to="/marketplace" className="hover:text-foreground">{t("nav.marketplace")}</Link></li>
              <li><Link to="/academy" className="hover:text-foreground">{t("nav.academy")}</Link></li>
              <li><Link to="/champions" className="hover:text-foreground">Hall of Fame</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t("footer.learn")}</div>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/pricing" className="hover:text-foreground">{t("nav.pricing")}</Link></li>
              <li><Link to="/industry-gaps" className="hover:text-foreground">{t("nav.industryGaps")}</Link></li>
              <li><Link to="/advertise" className="hover:text-foreground">Advertise</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Legal</div>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/terms-of-service" className="hover:text-foreground">Terms of Service</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link to="/privacy-policy" hash="cookies" className="hover:text-foreground">Cookie Policy</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t("footer.join")}</div>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/list-yourself" className="hover:text-foreground">{t("nav.joinFree")}</Link></li>
              <li><Link to="/get-verified" className="hover:text-foreground">{t("network.verified")}</Link></li>
              <li><Link to="/login" className="hover:text-foreground">{t("nav.login")}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground relative space-y-2">
          <div>© {new Date().getFullYear()} Lakou Music · {t("footer.built")} 🇭🇹</div>
          <div>
            By using Lakou Music you agree to our{" "}
            <Link to="/terms-of-service" className="text-gold hover:underline">Terms of Service</Link>
            {" "}and{" "}
            <Link to="/privacy-policy" className="text-gold hover:underline">Privacy Policy</Link>.
          </div>
        </div>
      </footer>

      <CookieConsent />
      <LakouAIChat />
      <Toaster theme="dark" />
    </div>
  );
}
