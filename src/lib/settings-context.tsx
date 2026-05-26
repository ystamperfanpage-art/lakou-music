import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const FALLBACK_DISTRO_URL = "https://distrokid.com/?via=lakoumusic";

type SettingsCtx = {
  distroUrl: string;
  refresh: () => Promise<void>;
};

const Ctx = createContext<SettingsCtx | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [distroUrl, setDistroUrl] = useState<string>(FALLBACK_DISTRO_URL);

  const load = async () => {
    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "distrokid_affiliate_url")
      .maybeSingle();
    if (data?.value) setDistroUrl(data.value);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("app_settings_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return <Ctx.Provider value={{ distroUrl, refresh: load }}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSettings must be used inside SettingsProvider");
  return v;
}

export type DistroSource =
  | "distribution-page"
  | "marketplace"
  | "join-page"
  | "dashboard";

export function buildDistroUrl(baseUrl: string, source?: DistroSource) {
  if (!source) return baseUrl;
  try {
    const url = new URL(baseUrl);
    url.searchParams.set("utm_source", source);
    return url.toString();
  } catch {
    const sep = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${sep}utm_source=${source}`;
  }
}

export function useDistroLinkProps(source?: DistroSource) {
  const { distroUrl } = useSettings();
  return {
    href: buildDistroUrl(distroUrl, source),
    target: "_blank" as const,
    rel: "noopener noreferrer sponsored" as const,
    onClick: () => {
      if (source) {
        // fire-and-forget click log
        supabase.from("distro_clicks").insert({ source }).then(() => {});
      }
    },
  };
}
