import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/welcome")({
  head: () => ({ meta: [{ title: "Welcome — Lakou Music" }] }),
  component: WelcomePage,
});

function WelcomePage() {
  const { user } = useAuth();
  const [firstName, setFirstName] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    const meta = (user.user_metadata ?? {}) as { first_name?: string };
    if (meta.first_name) {
      setFirstName(meta.first_name);
      return;
    }
    supabase
      .from("profiles")
      .select("first_name")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setFirstName(data?.first_name ?? ""));
  }, [user]);

  return (
    <div className="container mx-auto max-w-lg px-4 py-24 text-center">
      <div className="text-xs uppercase tracking-[0.25em] text-gold mb-4">Account created</div>
      <h1 className="font-display text-4xl">
        Welcome to Lakou Music{firstName ? `, ${firstName}` : ""}.
      </h1>
      <p className="mt-4 text-muted-foreground">
        Your account is ready. Want to be discovered by the industry? Complete your profile so labels,
        managers, promoters and studios across Haiti and the diaspora can find you.
      </p>

      <div className="mt-10 flex flex-col items-center gap-4">
        <Link
          to="/complete-profile"
          className="inline-flex items-center justify-center rounded-full bg-gold px-8 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          Complete my profile
        </Link>
        <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
          Skip for now — explore the platform
        </Link>
      </div>
    </div>
  );
}
