export const PROFILE_TYPES = [
  "Artist",
  "Producer",
  "Studio",
  "DJ",
  "Label",
  "Promoter",
  "Videographer",
  "Photographer",
  "Manager",
  "Distributor",
  "Songwriter",
  "Engineer",
] as const;

export type ProfileType = (typeof PROFILE_TYPES)[number];
