import type { ProfileType } from "@/lib/profile-types";

export function TypeBadge({ type }: { type: ProfileType }) {
  return (
    <span className="inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-gold">
      {type}
    </span>
  );
}
