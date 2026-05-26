// Color-coded age badge for pending admin items.
// Green: <24h, Yellow: 24–72h, Red: >72h.

export type ReviewAge = {
  label: string;
  className: string;
  hours: number;
};

export function reviewAge(createdAt: string | Date): ReviewAge {
  const created = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const hours = Math.max(0, (Date.now() - created.getTime()) / 3_600_000);

  let label: string;
  if (hours < 1) label = `${Math.round(hours * 60)}m`;
  else if (hours < 24) label = `${Math.round(hours)}h`;
  else label = `${Math.floor(hours / 24)}d`;

  let className: string;
  if (hours < 24) {
    className = "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
  } else if (hours < 72) {
    className = "bg-amber-500/15 text-amber-400 border border-amber-500/30";
  } else {
    className = "bg-rose-500/15 text-rose-400 border border-rose-500/30";
  }

  return { label, className, hours };
}

export function ReviewAgePill({
  createdAt,
  status,
}: {
  createdAt: string | Date;
  status?: string;
}) {
  // Only show colored age for items still awaiting review.
  const isPending = !status || status === "pending";
  if (!isPending) return null;
  const a = reviewAge(createdAt);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${a.className}`}
      title={`Pending for ${a.label}`}
    >
      ⏱ {a.label}
    </span>
  );
}
