import type { ProfileType } from "./profile-types";

export type Profile = {
  id: string;
  name: string;
  type: ProfileType;
  location: string;
  rating: number;
  availability: "Available" | "Booked" | "Limited";
  bio: string;
  tags: string[];
  featured?: boolean;
  verified?: boolean;
  email?: string;
  instagram?: string;
};

export const PROFILES: Profile[] = [
  { id: "1", name: "Micheline Blanc", type: "Artist", location: "Port-au-Prince, HT", rating: 4.9, availability: "Available", bio: "Kreyòl singer-songwriter weaving kompa, soul and rasin into intimate, modern records.", tags: ["Kompa", "Soul", "Kreyòl"], featured: true, verified: true, instagram: "@michelineblanc" },
  { id: "2", name: "Studio Kapitèn", type: "Studio", location: "Pétion-Ville, HT", rating: 4.9, availability: "Limited", bio: "Boutique recording studio with an SSL console, vintage outboard and an in-house engineer team.", tags: ["Recording", "Mixing", "Live Room"], featured: true, verified: true },
  { id: "3", name: "DJ Solèy", type: "DJ", location: "Miami, FL", rating: 4.8, availability: "Available", bio: "Open-format DJ specializing in kompa, zouk and afrobeats — clubs, weddings and brand activations.", tags: ["Kompa", "Zouk", "Afrobeats"], featured: true, verified: true, instagram: "@djsoley" },
  { id: "4", name: "Kréyòl Sound", type: "Producer", location: "Montréal, QC", rating: 4.9, availability: "Available", bio: "Producer crafting modern kompa-pop and Afro-Caribbean fusion. Beats, full productions and topline collabs.", tags: ["Kompa", "Pop", "Afro-Fusion"], featured: true, verified: true },
  { id: "5", name: "Ayiti Live Events", type: "Promoter", location: "New York, NY", rating: 4.7, availability: "Available", bio: "Concert promoter and event production company routing Haitian artists across the East Coast diaspora.", tags: ["Concerts", "Tours", "Diaspora"], featured: true, verified: true },
  { id: "6", name: "Zoe Visuals", type: "Videographer", location: "Port-au-Prince, HT", rating: 4.8, availability: "Available", bio: "Music video and short film director with cinematic island aesthetics.", tags: ["Music Video", "4K", "Drone"] },
  { id: "7", name: "Lens by Marc", type: "Photographer", location: "Jacmel, HT", rating: 4.9, availability: "Available", bio: "Editorial and album cover photography for the Haitian music industry.", tags: ["Editorial", "Album Art", "Press"] },
  { id: "8", name: "Sandra Pierre Mgmt", type: "Manager", location: "Brooklyn, NY", rating: 4.9, availability: "Limited", bio: "Artist manager and booking agent representing kompa and Afro-Caribbean acts.", tags: ["Booking", "Tour", "Sync"] },
  { id: "9", name: "Frantz Promo", type: "Promoter", location: "Montréal, QC", rating: 4.6, availability: "Available", bio: "Concert promoter routing Haitian artists across Canada and the Northeast.", tags: ["Concerts", "Tours", "Marketing"] },
  { id: "10", name: "Karayib Distro", type: "Distributor", location: "Miami, FL", rating: 4.5, availability: "Available", bio: "Digital distribution and playlist pitching for Caribbean independents.", tags: ["DSP", "Playlists", "Royalties"] },
  { id: "11", name: "Naïka Plume", type: "Songwriter", location: "Port-au-Prince, HT", rating: 4.8, availability: "Available", bio: "Topliner and lyricist writing in Kreyòl, English and French.", tags: ["Topline", "Kreyòl", "Pop"] },
  { id: "12", name: "Reggie Mix", type: "Engineer", location: "Brooklyn, NY", rating: 4.9, availability: "Booked", bio: "Mix engineer for major-label kompa releases. Atmos certified.", tags: ["Mixing", "Atmos", "Mastering"] },
];

export type Job = {
  id: string;
  title: string;
  budget: string;
  location: string;
  type: "Full-time" | "Contract" | "Gig" | "Remote";
  posted: string;
  description: string;
  company: string;
  urgent?: boolean;
};

export const JOBS: Job[] = [
  { id: "j1", title: "Mixing Engineer for Kompa EP", budget: "$1,500 – $3,000", location: "Remote", type: "Contract", posted: "2 days ago", description: "Engineer needed to mix a 6-track Kreyòl kompa EP. Sessions ready in Pro Tools.", company: "Independent Artist", urgent: true },
  { id: "j2", title: "Music Video Director", budget: "$5,000", location: "Port-au-Prince, HT", type: "Gig", posted: "5 days ago", description: "Director for a single's official video. 1-day shoot, locations scouted, treatment open to your vision.", company: "Lakou Records" },
  { id: "j3", title: "Tour DJ — Caribbean Run", budget: "$800 / show", location: "Multi-city", type: "Contract", posted: "1 week ago", description: "10-city tour DJ for a headlining konpa artist. April – June. Travel covered.", company: "Frantz Promo" },
  { id: "j4", title: "A&R Coordinator", budget: "$3,500 / mo", location: "Miami, FL", type: "Full-time", posted: "3 days ago", description: "Scout and develop emerging Haitian artists across kompa, hip-hop and Afro-fusion.", company: "Karayib Distro" },
  { id: "j5", title: "Social Media Designer", budget: "$2,000 / mo", location: "Remote", type: "Remote", posted: "4 days ago", description: "Design IG, TikTok and YouTube assets for an emerging kompa-pop duo.", company: "TchaTcha Music" },
  { id: "j6", title: "Session Drummer — Studio", budget: "$500 / day", location: "Brooklyn, NY", type: "Gig", posted: "1 day ago", description: "Pocket drummer for a 3-day kompa-soul session. Charts provided.", company: "Studio Soley NYC", urgent: true },
  { id: "j7", title: "Brand Partnerships Lead", budget: "$4,500 / mo", location: "Remote", type: "Full-time", posted: "1 week ago", description: "Build sponsorship and sync deals for our roster of Haitian artists.", company: "Sandra Pierre Mgmt" },
];

export const GAPS = [
  { title: "Music Lawyers", desc: "Few specialized attorneys serve Haitian artists for contracts, publishing and sync deals." },
  { title: "Industry Analytics", desc: "No central source of streaming, radio and ticketing data for the Haitian music market." },
  { title: "Music Schools", desc: "Limited formal training in production, engineering, songwriting and the business of music." },
  { title: "Funding & Grants", desc: "Almost no grants or recoupable advances available to independent Haitian artists." },
  { title: "Booking Agents", desc: "Diaspora touring is fragmented — there is room for dedicated agencies routing Haitian acts." },
  { title: "International PR", desc: "Very few publicists pitch Haitian music to global press, playlists and tastemakers." },
];
