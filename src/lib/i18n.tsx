import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "kr";

type Dict = Record<string, { en: string; kr: string }>;

export const TRANSLATIONS: Dict = {
  // Nav
  "nav.network": { en: "Network", kr: "Rezo" },
  "nav.opportunities": { en: "Opportunities", kr: "Opòtinite" },
  "nav.events": { en: "Events", kr: "Evènman" },
  "nav.discovery": { en: "Discovery", kr: "Dekouvèt" },
  "nav.marketplace": { en: "Marketplace", kr: "Mache" },
  "nav.academy": { en: "Academy", kr: "Akademi" },
  "nav.pricing": { en: "Pricing", kr: "Pri" },
  "nav.industryGaps": { en: "Industry Gaps", kr: "Espas nan Endistri" },
  "nav.login": { en: "Login", kr: "Konekte" },
  "nav.signOut": { en: "Sign Out", kr: "Dekonekte" },
  "nav.myDashboard": { en: "My Dashboard", kr: "Tablo Mwen" },
  "nav.myAccount": { en: "My Account", kr: "Kont Mwen" },
  "nav.joinFree": { en: "Join Free", kr: "Antre Gratis" },

  // Home
  "home.hero.title": { en: "Where Haitian Music Gets Built.", kr: "Kote Mizik Ayisyen Bati." },
  "home.hero.lead": {
    en: "Connect with artists, producers, studios, labels and every professional powering Haiti's music industry — at home and in the diaspora.",
    kr: "Konekte ak artis, pwodiktè, estidyo, label ak tout pwofesyonèl ki ap bati endistri mizik Ayiti — lakay ak nan dyaspora a.",
  },
  "home.hero.cta1": { en: "Explore the Network", kr: "Eksplore Rezo a" },
  "home.hero.cta2": { en: "Join Free", kr: "Antre Gratis" },
  "home.hero.eyebrow": { en: "Haiti's Professional Music Network", kr: "Rezo Pwofesyonèl Mizik Ayiti" },
  "home.culture.title": { en: "Built From the Culture.", kr: "Bati Soti nan Kilti." },
  "home.culture.lead": {
    en: "Lakou Music exists because Haitian music has always been world class. It just never had the infrastructure to match. Until now.",
    kr: "Lakou Music egziste paske mizik ayisyen toujou te klas mondyal. Li pa t janm gen enfrastrikti ki te match. Jiskaprezan.",
  },
  "home.culture.born": { en: "Born in Haiti", kr: "Fèt ann Ayiti" },
  "home.culture.diaspora": { en: "Built for the Diaspora", kr: "Bati pou Dyaspora a" },

  // Network
  "network.title": { en: "Find Your People.", kr: "Jwenn Moun Ou Yo." },
  "network.search": { en: "Search the network...", kr: "Chèche nan rezo a..." },
  "network.featured": { en: "Featured Member", kr: "Manm Vedèt" },
  "network.available": { en: "Available", kr: "Disponib" },
  "network.busy": { en: "Busy", kr: "Okipe" },
  "network.contact": { en: "Contact", kr: "Kontakte" },
  "network.verified": { en: "Verified", kr: "Verifye" },

  // Discovery
  "discovery.title": { en: "Underground artists. Live, every week.", kr: "Artis souteren. Live, chak semèn." },
  "discovery.lead": {
    en: "30-second snippets from Haitian artists fighting for a permanent spot. Play, vote, share. The industry is watching.",
    kr: "Snippet 30 segonn soti nan artis ayisyen k ap goumen pou yon plas pèmanan. Jwe, vote, pataje. Endistri a ap gade.",
  },
  "discovery.votes": { en: "Votes cast this week", kr: "Vòt yo fè semèn sa a" },
  "discovery.new": { en: "New This Week — Vote to Keep Them", kr: "Nouvo Semèn Sa — Vote pou Kenbe Yo" },
  "discovery.top": { en: "Top Artists — Earned Their Spot", kr: "Pi Bon Artis — Yo Merite Plas Yo" },
  "discovery.last": { en: "Last Chance to Connect — Expiring This Week", kr: "Dènye Chans pou Konekte — Ap Ekspire Semèn Sa" },
  "discovery.play": { en: "Play", kr: "Jwe" },
  "discovery.vote": { en: "Vote", kr: "Vote" },
  "discovery.share": { en: "Share", kr: "Pataje" },
  "discovery.submit": { en: "Submit My Snippet", kr: "Soumèt Snippet Mwen" },

  // Opportunities
  "jobs.title": { en: "Paid work in Haitian music.", kr: "Travay peye nan mizik ayisyen." },
  "jobs.post": { en: "Post a Job", kr: "Poste yon Travay" },
  "jobs.apply": { en: "Apply Now", kr: "Aplike Kounye a" },
  "jobs.urgent": { en: "Urgent", kr: "Ijan" },
  "jobs.remote": { en: "Remote", kr: "Adistans" },
  "jobs.budget": { en: "Budget", kr: "Bidjè" },

  // Events
  "events.title": { en: "Where Haitian Music Gathers.", kr: "Kote Mizik Ayisyen Rasanble." },
  "events.post": { en: "Post Your Event", kr: "Poste Evènman Ou" },
  "events.browse": { en: "Browse Events", kr: "Gade Evènman Yo" },
  "events.learnMore": { en: "Learn More", kr: "Aprann Plis" },

  // Academy
  "academy.title": { en: "Lakou Academy", kr: "Akademi Lakou" },
  "academy.lead": {
    en: "Unfiltered conversations with the people building Haitian music.",
    kr: "Konvèsasyon san filtre ak moun k ap bati mizik ayisyen.",
  },
  "academy.cta1": { en: "Start Watching — Join Pro", kr: "Kòmanse Gade — Rantre Pro" },
  "academy.cta2": { en: "Preview Free Episodes", kr: "Gade Episòd Gratis" },
  "academy.proOnly": { en: "Pro Members Only", kr: "Manm Pro Sèlman" },
  "academy.preview": { en: "Watch Preview", kr: "Gade Apèsi" },
  "academy.apply": { en: "Apply to Be Featured", kr: "Aplike pou Parèt" },

  // Marketplace
  "market.title": { en: "Built by producers.", kr: "Bati pa pwodiktè." },
  "market.lead": { en: "Preview, license and release.", kr: "Apèsi, lisans ak pibliye." },
  "market.sell": { en: "Sell Your Beats on Lakou Music", kr: "Vann Bít Ou sou Lakou Music" },
  "market.buy": { en: "Buy Beat", kr: "Achte Bít" },
  "market.preview": { en: "Preview", kr: "Apèsi" },

  // Pricing
  "pricing.title": { en: "Built for every level of the industry.", kr: "Bati pou tout nivo endistri a." },
  "pricing.lead": {
    en: "Free to start. Upgrade when you are ready to be seen.",
    kr: "Gratis pou kòmanse. Amelyore lè ou prè pou parèt.",
  },
  "pricing.free": { en: "Free", kr: "Gratis" },
  "pricing.popular": { en: "Most Popular", kr: "Pi Popilè" },
  "pricing.cancel": { en: "Cancel anytime", kr: "Anile nenpòt ki lè" },
  "pricing.start": { en: "Get Started Free", kr: "Kòmanse Gratis" },
  "pricing.goPro": { en: "Go Pro", kr: "Ale Pro" },
  "pricing.featured": { en: "Get Featured", kr: "Parèt Vedèt" },

  // Industry gaps
  "gaps.title": { en: "Where the Haitian Music Industry Needs You.", kr: "Kote Endistri Mizik Ayisyen Bezwen Ou." },
  "gaps.open": { en: "Open Opportunity", kr: "Opòtinite Louvri" },
  "gaps.see": { en: "See a gap? Fill it.", kr: "Ou wè yon espas? Ranpli li." },
  "gaps.submit": { en: "Submit Your Service", kr: "Soumèt Sèvis Ou" },

  // Forms
  "form.fullName": { en: "Full Name", kr: "Non Konplè" },
  "form.email": { en: "Email", kr: "Imèl" },
  "form.password": { en: "Password", kr: "Modpas" },
  "form.submit": { en: "Submit", kr: "Soumèt" },
  "form.cancel": { en: "Cancel", kr: "Anile" },
  "form.save": { en: "Save", kr: "Sovegade" },
  "form.upload": { en: "Upload", kr: "Telechaje" },
  "form.choose": { en: "Choose File", kr: "Chwazi Fichye" },
  "form.required": { en: "Required field", kr: "Chan obligatwa" },

  // Footer
  "footer.tagline": { en: "Haiti's Professional Music Network", kr: "Rezo Pwofesyonèl Mizik Ayiti" },
  "footer.built": { en: "Built for the Haitian music community", kr: "Bati pou kominote mizik ayisyen an" },
  "footer.rights": { en: "All rights reserved", kr: "Tout dwa rezève" },
  "footer.privacy": { en: "Privacy Policy", kr: "Politik Konfidansyalite" },
  "footer.terms": { en: "Terms of Service", kr: "Kondisyon Sèvis" },
  "footer.platform": { en: "Platform", kr: "Platfòm" },
  "footer.learn": { en: "Learn", kr: "Aprann" },
  "footer.join": { en: "Join", kr: "Rantre" },
};

type I18nCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof typeof TRANSLATIONS | string) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

const STORAGE_KEY = "lakou.lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    if (typeof document !== "undefined") {
      document.documentElement.lang = "en";
    }
  }, []);

  const setLang = useCallback((_l: Lang) => {
    setLangState("en");
  }, []);

  const t = useCallback((key: string) => {
    const entry = TRANSLATIONS[key];
    if (!entry) return key;
    return entry.en;
  }, []);


  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) {
    // Safe fallback so components don't crash if used outside provider
    return {
      lang: "en" as Lang,
      setLang: () => {},
      t: (k: string) => TRANSLATIONS[k]?.en ?? k,
    };
  }
  return ctx;
}

export function LanguageToggle(_props: { className?: string } = {}) {
  return null;
}

