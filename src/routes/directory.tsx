import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { Search, Star, BadgeCheck } from "lucide-react";
import { PROFILES, type Profile } from "@/lib/mock-data";
import directoryHero from "@/assets/directory-hero.png";
import { PROFILE_TYPES, type ProfileType } from "@/lib/profile-types";
import { TypeBadge } from "@/components/TypeBadge";
import { MemberCard } from "@/components/MemberCard";
import { getMemberPhoto, getInitials } from "@/lib/member-photos";
import { ProPaywallModal } from "@/components/ProPaywallModal";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth, planAtLeast } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/directory")({
  head: () => ({
    meta: [
      { title: "Network — Lakou Music" },
      { name: "description", content: "Search the Lakou Music network — artists, producers, studios, labels, DJs, videographers, managers and more across Haiti and the diaspora." },
      { property: "og:title", content: "Lakou Music Network" },
      { property: "og:description", content: "Haiti's professional music network." },
    ],
  }),
  component: DirectoryPage,
});

function DirectoryPage() {
  const navigate = useNavigate();
  const { user, plan } = useAuth();
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ProfileType | "All">("All");
  const [selected, setSelected] = useState<Profile | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const isProMember = !!user && planAtLeast(plan, "pro");
  const handleContact = (p: Profile) => {
    if (!user) {
      toast.info("Sign in to contact members");
      navigate({ to: "/login" });
      return;
    }
    if (!isProMember) {
      setPaywallOpen(true);
      return;
    }
    window.location.href = `mailto:contact@lakoumusic.com?subject=Contact ${p.name}`;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PROFILES.filter((p) => {
      if (filter !== "All" && p.type !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    // featured first
    return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  }, [query, filter]);

  return (
    <section>
      <div className="relative overflow-hidden -mt-px">
        <img
          src={directoryHero}
          alt="Black music industry professionals gathered in a dark room with warm gold lighting and a glowing globe"
          className="absolute inset-0 h-full w-full object-cover object-center"
          loading="eager"
        />
        {/* Center radial darken to suppress baked-in text behind headline */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.1) 70%)" }}
        />
        {/* Edge vignette fading to pure black */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,black_0%,transparent_15%,transparent_85%,black_100%)]" />
        <div className="relative px-6 md:px-12 py-24 md:py-36 text-center">
          <h1
            className="font-display font-bold text-foreground text-5xl md:text-[64px] leading-tight"
            style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
          >
            {t("network.title")}
          </h1>
          <p
            className="mt-5 text-foreground/90 text-base md:text-lg"
            style={{ fontFamily: "'DM Sans', sans-serif", textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
          >
            Haiti's professional music network — search by name, skill or city.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="#network-search"
              className="inline-flex items-center justify-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 transition"
              style={{ backdropFilter: "blur(4px)" }}
            >
              Search the Network
            </a>
            <a
              href="/login"
              className="inline-flex items-center justify-center rounded-full border border-white/70 px-6 py-3 text-sm font-semibold text-foreground hover:bg-background/10 transition"
              style={{ backdropFilter: "blur(4px)", backgroundColor: "rgba(0,0,0,0.3)" }}
            >
              Join Free
            </a>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-16">
      <div id="network-search" className="mt-10 relative scroll-mt-24">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search the network…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-12 h-14 bg-card rounded-full border-border"
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(["All", ...PROFILE_TYPES] as const).map((t) => {
          const active = filter === t;
          return (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider border transition-colors ${
                active
                  ? "bg-gold text-gold-foreground border-gold"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>

      <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {filtered.map((p, i) => (
          <MemberCard key={p.id} profile={p} index={i} onClick={() => setSelected(p)} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-10 text-center text-muted-foreground">No members match your search.</div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="bg-card border-border max-w-lg rounded-2xl p-0 overflow-hidden">
          {selected && (
            <>
              {/* Hero banner */}
              <div className="relative h-[200px] w-full overflow-hidden">
                <MemberHero profile={selected} />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.92) 100%)",
                  }}
                />
                <div className="absolute top-3 left-3 z-10">
                  <span className="inline-flex items-center rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-foreground">
                    {selected.type}
                  </span>
                </div>
                {selected.verified && (
                  <div className="absolute top-3 right-3 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gold text-gold-foreground">
                    <BadgeCheck className="h-4 w-4" />
                  </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 z-10 p-5">
                  <DialogTitle asChild>
                    <h2 className="font-display font-bold text-foreground text-3xl leading-tight">
                      {selected.name}
                    </h2>
                  </DialogTitle>
                  <DialogDescription asChild>
                    <p className="mt-1 text-gold text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                      {selected.type} · {selected.location}
                    </p>
                  </DialogDescription>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gold flex items-center gap-1">
                    <Star className="h-4 w-4 fill-current" /> {selected.rating}
                  </span>
                  <AvailabilityChip status={selected.availability} />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{selected.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.tags.map((t) => (
                    <span key={t} className="text-xs rounded bg-muted px-2 py-1 text-muted-foreground">{t}</span>
                  ))}
                </div>
                <button
                  onClick={() => handleContact(selected)}
                  className="mt-2 inline-flex w-full justify-center items-center gap-2 rounded-full bg-gold px-4 py-3 font-semibold text-gold-foreground hover:opacity-90"
                >
                  Contact {selected.name.split(" ")[0]}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ProPaywallModal open={paywallOpen} onOpenChange={setPaywallOpen} />
      </div>
    </section>
  );
}

function MemberHero({ profile }: { profile: Profile }) {
  const [err, setErr] = useState(false);
  const photo = getMemberPhoto(profile.id, profile.type);
  if (err) {
    return (
      <div
        className="h-full w-full flex items-center justify-center"
        style={{ background: "radial-gradient(ellipse at center, rgba(200,151,42,0.18) 0%, #0d0d0d 65%)" }}
      >
        <span className="font-display font-bold text-gold text-[80px] leading-none">
          {getInitials(profile.name)}
        </span>
      </div>
    );
  }
  return (
    <img
      src={photo}
      alt={profile.name}
      onError={() => setErr(true)}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

function AvailabilityChip({ status }: { status: Profile["availability"] }) {
  const dot =
    status === "Available" ? "bg-emerald-400" :
    status === "Limited" ? "bg-amber-400" :
    "bg-muted-foreground";
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}
