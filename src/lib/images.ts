// Centralized Unsplash image URLs — dark, cinematic, music-industry focused.
// Using stable Unsplash photo IDs (with w= sizing) so images always load.

const u = (id: string, w: number, q = 80) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=${q}`;

// Hero / banners (wide, dark)
export const HERO_STUDIO = u("photo-1598488035139-bdbb2231ce04", 1920); // dark studio mixing console
export const HERO_CROWD = u("photo-1470229722913-7c0e2dbbafd3", 1920);   // dark concert crowd
export const HERO_MIXING_BOARD = u("photo-1520523839897-bd0b52f945a0", 1600); // mixing board dark

// Homepage "How it works" — square thumbs (~600)
export const STEP_LAPTOP = u("photo-1517842645767-c639042777db", 600);   // person on laptop
export const STEP_PRODUCER = u("photo-1571330735066-03aaa9429d89", 600); // producer at desk
export const STEP_STAGE = u("photo-1501386761578-eac5c94b800a", 600);    // artist on stage

// Testimonial avatars — diverse Black professionals (square crop ~200)
export const AVATAR_MAN_1 = u("photo-1531123897727-8f129e1688ce", 240);
export const AVATAR_WOMAN_1 = u("photo-1592621385612-4d7129426394", 240);
export const AVATAR_MAN_2 = u("photo-1507003211169-0a1dd7228f2d", 240);

// Academy guests — dark cinematic portraits of Black professionals (studio lit, dark backgrounds)
export const GUEST_PORTRAITS = [
  u("photo-1507003211169-0a1dd7228f2d", 1000), // Black man, dark studio
  u("photo-1539571696357-5a69c17a67c6", 1000), // Black woman, low light
  u("photo-1531123897727-8f129e1688ce", 1000), // Black man portrait
  u("photo-1592621385612-4d7129426394", 1000), // Black woman, dark
  u("photo-1492562080023-ab3db95bfbce", 1000), // Black man, hat, moody
  u("photo-1463453091185-61582044d556", 1000), // Black man, studio
  u("photo-1521119989659-a83eee488004", 1000), // Black man, profile
  u("photo-1573496359142-b8d87734a5a2", 1000), // Black woman, dark portrait
  u("photo-1506277886164-e25aa3f4ef7f", 1000), // Black man, low key lighting
  u("photo-1542178243-bc20204b769f", 1000), // Black woman portrait dark
];

// Events
export const EVENT_CONCERT = u("photo-1470229722913-7c0e2dbbafd3", 800);
export const EVENT_SHOWCASE = u("photo-1501386761578-eac5c94b800a", 800);
export const EVENT_NETWORKING = u("photo-1556761175-5973dc0f32e7", 800); // professionals talking at a dark networking mixer
export const EVENT_WORKSHOP = u("photo-1493225457124-a3eb161ffa5f", 800);

// Pricing texture — dark abstract
export const TEXTURE_DARK = u("photo-1518609878373-06d740f60d8b", 1600);

// Homepage social-proof strip — music artists / studios / performance (dark, cinematic)
export const STRIP_IMAGES: { src: string; alt: string; width: string }[] = [
  { src: u("photo-1511671782779-c97d3d27a1d4", 800), alt: "Artist performing live on a dark stage", width: "w-[420px]" },
  { src: u("photo-1598653222000-6b7b7a552625", 700), alt: "Producer behind a mixing console", width: "w-[320px]" },
  { src: u("photo-1571330735066-03aaa9429d89", 800), alt: "Studio session at the desk", width: "w-[480px]" },
  { src: u("photo-1493225457124-a3eb161ffa5f", 700), alt: "DJ performing with headphones", width: "w-[360px]" },
  { src: u("photo-1493676304819-0d7a8d026dcf", 800), alt: "Singer at the microphone in low light", width: "w-[400px]" },
  { src: u("photo-1516280440614-37939bbacd81", 800), alt: "Guitarist in a smoky studio", width: "w-[440px]" },
];

// Marketplace beat thumbnails — dark abstract music production / beat maker visuals (square ~200)
export const BEAT_THUMBS = [
  u("photo-1511671782779-c97d3d27a1d4", 240),   // moody stage lights
  u("photo-1598488035139-bdbb2231ce04", 240),   // dark mixing console
  u("photo-1520523839897-bd0b52f945a0", 240),   // glowing knobs
  u("photo-1516280440614-37939bbacd81", 240),   // smoky studio
  u("photo-1471478331149-c72f17e33c73", 240),   // synth keys low light
  u("photo-1493676304819-0d7a8d026dcf", 240),   // mic in low light
  u("photo-1571330735066-03aaa9429d89", 240),   // producer desk dark
  u("photo-1493225457124-a3eb161ffa5f", 240),   // DJ headphones dark
  u("photo-1487180144351-b8472da7d491", 240),   // turntable closeup dark
];
