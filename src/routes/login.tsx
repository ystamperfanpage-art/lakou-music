import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign In — Lakou Music" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Signup fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [agree, setAgree] = useState(false);

  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back");
        navigate({ to: "/dashboard" });
        return;
      }

      // Signup validation
      const ageNum = parseInt(age, 10);
      if (!firstName.trim() || !lastName.trim()) throw new Error("First and last name are required");
      if (password.length < 8) throw new Error("Password must be at least 8 characters");
      if (!Number.isFinite(ageNum)) throw new Error("Please enter your age");
      if (ageNum < 16) throw new Error("You must be at least 16 years old to join Lakou Music");
      if (!agree) throw new Error("Please agree to the Terms of Service and Privacy Policy");

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `https://lakoumusic.com/welcome`,
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            age: ageNum,
          },
        },
      });
      if (error) throw error;
      toast.success("Account created");
      navigate({ to: "/welcome" });
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const isSignup = mode === "signup";

  return (
    <div className="container mx-auto max-w-md px-4 py-20">
      <div className="text-xs uppercase tracking-[0.25em] text-gold mb-3">
        {isSignup ? "Create account" : "Sign in"}
      </div>
      <h1 className="font-display text-4xl">
        {isSignup ? "Join Lakou Music" : "Welcome back"}
      </h1>
      <p className="mt-2 text-muted-foreground text-sm">
        {isSignup
          ? "Free account. Upgrade to Pro or Industry anytime to become a Member."
          : "Sign in to your Lakou Music account."}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {isSignup && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground">First name</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground">Last name</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
              />
            </div>
          </div>
        )}

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Password {isSignup && <span className="normal-case text-muted-foreground/70">(min 8 characters)</span>}
          </label>
          <input
            type="password"
            required
            minLength={isSignup ? 8 : 6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
        </div>

        {isSignup && (
          <>
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground">Age</label>
              <input
                type="number"
                required
                min={16}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">You must be at least 16 years old.</p>
            </div>

            <label className="flex items-start gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                required
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-1"
              />
              <span>
                I agree to the{" "}
                <a href="/terms-of-service" target="_blank" rel="noreferrer" className="text-gold hover:underline">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="/privacy-policy" target="_blank" rel="noreferrer" className="text-gold hover:underline">
                  Privacy Policy
                </a>
                .
              </span>
            </label>
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Please wait…" : isSignup ? "Create my account" : "Sign in"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setMode(isSignup ? "login" : "signup")}
        className="mt-6 text-sm text-muted-foreground hover:text-foreground"
      >
        {isSignup ? "Have an account? Sign in" : "No account? Create one"}
      </button>

      <div className="mt-8 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">← Back to home</Link>
      </div>
    </div>
  );
}
