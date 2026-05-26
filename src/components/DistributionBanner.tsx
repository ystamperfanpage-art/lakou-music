import { Music2, Apple, Droplet, Plus } from "lucide-react";
import { PartnerBadge } from "@/lib/distribution";
import { useDistroLinkProps, type DistroSource } from "@/lib/settings-context";

const PLATFORMS = [
  { icon: Music2, label: "Spotify" },
  { icon: Apple, label: "Apple Music" },
  { icon: Droplet, label: "Tidal" },
  { icon: Plus, label: "15 more platforms" },
];



export function DistributionBanner({ source = "marketplace" }: { source?: DistroSource }) {
  const distroLinkProps = useDistroLinkProps(source);
  return (
    <>
      <div
        className="relative overflow-hidden rounded-xl bg-[#111111] p-6 md:p-8 border-t-4 md:border-t-0 md:border-l-4 border-gold"
      >
        {/* Gold gradient glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-gold/15 via-gold/5 to-transparent"
        />

        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          {/* Left content */}
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">
              Distribution Partner
            </div>
            <h3 className="mt-3 font-display text-2xl md:text-3xl text-foreground leading-tight">
              Get Your Music Heard Everywhere
            </h3>
            <p className="mt-3 text-sm md:text-base text-foreground/70 leading-relaxed">
              Spotify, Apple Music, Tidal, Boomplay, YouTube Music and more — through our official distribution partners.{" "}
              <span className="text-foreground">
                Lakou Music members get exclusive discounted rates not available to the public.
              </span>
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {PLATFORMS.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-background/5 px-3 py-1 text-xs text-foreground/80"
                >
                  <Icon className="h-3.5 w-3.5 text-gold" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Right CTA */}
          <div className="flex flex-col items-start md:items-end shrink-0">
            <div className="flex items-center gap-2">
              <a
                {...distroLinkProps}
                className="inline-flex items-center justify-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 whitespace-nowrap"
              >
                Get Distribution Access
              </a>
              <PartnerBadge />
            </div>
            <p className="mt-2 text-[11px] text-foreground/50">
              Exclusive rates for Lakou Music members only
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
