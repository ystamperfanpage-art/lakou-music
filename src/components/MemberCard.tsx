import { useState } from "react";
import { Star, BadgeCheck } from "lucide-react";
import type { Profile } from "@/lib/mock-data";
import { getMemberPhoto, getInitials } from "@/lib/member-photos";

type Props = {
  profile: Profile;
  onClick: () => void;
  index?: number;
};

export function MemberCard({ profile: p, onClick, index = 0 }: Props) {
  const [imgError, setImgError] = useState(false);
  const photo = getMemberPhoto(p.id, p.type);
  const isFeatured = !!p.featured;
  const isAvailable = p.availability === "Available";
  const isBusy = p.availability === "Booked";

  return (
    <button
      onClick={onClick}
      className={[
        "group relative w-full overflow-hidden rounded-2xl text-left",
        "transition-all duration-300 ease-out",
        "hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-gold",
        isFeatured
          ? "border-[1.5px] border-gold sm:h-[440px] h-[400px]"
          : "border border-transparent hover:border-[1.5px] hover:border-gold h-[420px]",
        "max-sm:h-[380px]",
      ].join(" ")}
      style={{
        ...(isFeatured ? { boxShadow: "0 0 20px rgba(200,151,42,0.2)" } : {}),
        animation: "fadeInUp 0.5s ease forwards",
        animationDelay: `${index * 0.08}s`,
        opacity: 0,
      }}
      onMouseEnter={(e) => {
        if (!isFeatured) {
          (e.currentTarget as HTMLElement).style.boxShadow =
            "0 0 25px rgba(200,151,42,0.3)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isFeatured) {
          (e.currentTarget as HTMLElement).style.boxShadow = "";
        }
      }}
    >
      {/* Photo / initials background */}
      <div className="absolute inset-0 overflow-hidden">
        {!imgError ? (
          <img
            src={photo}
            alt={p.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.08]"
          />
        ) : (
          <div
            className="h-full w-full flex items-center justify-center"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(200,151,42,0.18) 0%, #0d0d0d 65%)",
            }}
          >
            <span className="font-display font-bold text-gold text-[88px] leading-none">
              {getInitials(p.name)}
            </span>
          </div>
        )}
      </div>

      {/* Gradient overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.20) 50%, rgba(0,0,0,0.92) 100%)",
        }}
      />

      {/* Featured ribbon */}
      {isFeatured && (
        <div className="absolute top-3 right-3 z-10 rounded-sm bg-gold px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-gold-foreground shadow">
          Featured
        </div>
      )}

      {/* Top-left: type badge */}
      <div className="absolute top-3 left-3 z-10">
        <span
          className="inline-flex items-center rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-foreground shadow"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          {p.type}
        </span>
      </div>

      {/* Top-right: verified (only when not featured, since ribbon takes that spot) */}
      {p.verified && !isFeatured && (
        <div className="absolute top-3 right-3 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gold text-gold-foreground shadow">
          <BadgeCheck className="h-4 w-4" />
        </div>
      )}

      {/* Hover: View Profile button */}
      <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <span className="rounded-full bg-gold px-5 py-2 text-xs font-bold uppercase tracking-wider text-gold-foreground shadow-lg">
          View Profile
        </span>
      </div>

      {/* Bottom text overlay */}
      <div className="absolute bottom-0 left-0 right-0 z-10 p-5 pb-12">
        <h3
          className="font-display font-bold text-foreground leading-tight"
          style={{ fontSize: "22px" }}
        >
          {p.name}
        </h3>
        <p
          className="mt-1 text-gold text-[12px]"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          {p.type} · {p.location}
        </p>
        <p
          className="mt-1.5 text-foreground/85 text-[12px] truncate"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          {p.bio}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {p.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-gold/40 bg-background/40 px-2 py-0.5 text-[10px] text-foreground/90"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Bottom bar: rating + availability */}
      <div
        className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-2"
        style={{ background: "rgba(0,0,0,0.5)" }}
      >
        <span className="inline-flex items-center gap-1 text-gold text-xs font-semibold">
          <Star className="h-3.5 w-3.5 fill-current" /> {p.rating}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-foreground/90">
          <span
            className={[
              "h-1.5 w-1.5 rounded-full",
              isAvailable
                ? "bg-emerald-400 animate-pulse"
                : isBusy
                ? "bg-red-500"
                : "bg-amber-400",
            ].join(" ")}
          />
          {isAvailable ? "Open" : isBusy ? "Busy" : "Limited"}
        </span>
      </div>
    </button>
  );
}
