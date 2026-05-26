// PartnerBadge — small gold "Partner" pill shown next to affiliate buttons.
// The DistroKid affiliate URL is now stored in the database (app_settings)
// and managed from the /admin page. Use `useDistroLinkProps()` from
// `@/lib/settings-context` to get the live link props.

export function PartnerBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={
        "inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-gold " +
        className
      }
    >
      Partner
    </span>
  );
}
