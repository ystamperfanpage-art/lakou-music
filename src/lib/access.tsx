import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useAuth, planAtLeast, type Plan } from "./auth-context";

export function useIsMember() {
  const { user, loading } = useAuth();
  return { isMember: !!user, loading };
}

export function useHasPlan(min: Plan) {
  const { plan, user, loading } = useAuth();
  return { allowed: !!user && planAtLeast(plan, min), loading };
}

export function SignInGate({
  message = "Sign in to continue",
  children,
}: {
  message?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/50 p-8 text-center">
      <Lock className="h-6 w-6 text-gold mx-auto" />
      <p className="mt-3 text-sm text-foreground/80">{message}</p>
      {children}
      <div className="mt-5 flex items-center justify-center gap-3">
        <Link
          to="/login"
          className="inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          Sign in
        </Link>
        <Link
          to="/list-yourself"
          className="inline-flex rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-card"
        >
          Join Free
        </Link>
      </div>
    </div>
  );
}

export function PlanGate({
  min,
  children,
  message,
}: {
  min: Plan;
  children: React.ReactNode;
  message?: string;
}) {
  const { user, plan, loading } = useAuth();
  if (loading) return null;
  if (!user) {
    return <SignInGate message={message ?? "Sign in to access this feature"} />;
  }
  if (!planAtLeast(plan, min)) {
    return (
      <div className="rounded-2xl border border-border bg-card/50 p-8 text-center">
        <Lock className="h-6 w-6 text-gold mx-auto" />
        <p className="mt-3 text-sm text-foreground/80">
          {message ?? `Upgrade to ${min[0].toUpperCase() + min.slice(1)} to unlock this.`}
        </p>
        <Link
          to="/pricing"
          className="mt-5 inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          See plans
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

/** Mask an email when the viewer isn't signed in (or below required plan). */
export function maskEmail(email: string | null | undefined, allowed: boolean): string {
  if (!email) return "—";
  if (allowed) return email;
  const [local, domain] = email.split("@");
  if (!domain) return "•••";
  const head = local.slice(0, 1);
  return `${head}${"•".repeat(Math.max(2, local.length - 1))}@${"•".repeat(3)}.${domain.split(".").pop()}`;
}
