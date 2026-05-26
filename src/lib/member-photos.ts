import type { ProfileType } from "./profile-types";

const u = (id: string, w = 800, q = 80) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=${q}`;

// Cinematic dark fallback photos keyed by member type
export const TYPE_FALLBACK_PHOTO: Record<ProfileType, string> = {
  Artist: u("photo-1493676304819-0d7a8d026dcf"), // singer at mic, low light
  Producer: u("photo-1598488035139-bdbb2231ce04"), // dark mixing board
  Studio: u("photo-1520523839897-bd0b52f945a0"), // recording booth glowing knobs
  DJ: u("photo-1487180144351-b8472da7d491"), // dark turntable / DJ booth
  Label: u("photo-1556761175-5973dc0f32e7"), // dark boardroom / meeting
  Promoter: u("photo-1470229722913-7c0e2dbbafd3"), // dark concert crowd
  Videographer: u("photo-1500634245200-e5245c7574ef"), // dark camera lens
  Photographer: u("photo-1452780212940-6f5c0d14d848"), // dark camera body
  Manager: u("photo-1444723121867-7a241cacace9"), // city skyline at night
  Distributor: u("photo-1451187580459-43490279c0fa"), // globe / network at night
  Songwriter: u("photo-1471478331149-c72f17e33c73"), // synth keys low light
  Engineer: u("photo-1571330735066-03aaa9429d89"), // producer desk dark
};

// Optional curated portraits for featured artists/producers so the first row pops
export const MEMBER_PHOTO_OVERRIDES: Record<string, string> = {
  "1": u("photo-1539571696357-5a69c17a67c6"), // Micheline Blanc — female singer dark
  "3": u("photo-1493225457124-a3eb161ffa5f"), // DJ Solèy
  "4": u("photo-1492562080023-ab3db95bfbce"), // Kréyòl Sound — producer moody
  "5": u("photo-1501386761578-eac5c94b800a"), // Ayiti Live Events — stage
};

export function getMemberPhoto(id: string, type: ProfileType): string {
  return MEMBER_PHOTO_OVERRIDES[id] ?? TYPE_FALLBACK_PHOTO[type];
}

export function getInitials(name: string): string {
  const parts = name.replace(/[^a-zA-Z\s-]/g, "").split(/[\s-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
