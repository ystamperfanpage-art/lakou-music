import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Plan = "free" | "pro" | "industry";

export type Role = "user" | "pro_member" | "industry_member" | "admin";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  plan: Plan | null;
  role: Role;
  roleLabel: string;
  isPaidMember: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshPlan: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function planToRole(plan: Plan | null): Role {
  if (plan === "industry") return "industry_member";
  if (plan === "pro") return "pro_member";
  return "user";
}

export function roleLabelFor(role: Role): string {
  switch (role) {
    case "industry_member": return "Industry Member";
    case "pro_member": return "Pro Member";
    case "admin": return "Admin";
    default: return "User";
  }
}

async function loadPlan(userId: string): Promise<Plan> {
  const { data } = await supabase
    .from("member_plans")
    .select("plan")
    .eq("user_id", userId)
    .maybeSingle();
  return ((data?.plan as Plan) ?? "free") satisfies Plan;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshPlan = async () => {
    const u = session?.user;
    if (!u) {
      setPlan(null);
      return;
    }
    setPlan(await loadPlan(u.id));
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s);
      if (s?.user) {
        setTimeout(() => {
          loadPlan(s.user.id).then(setPlan);
        }, 0);
      } else {
        setPlan(null);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session?.user) {
        loadPlan(data.session.user.id).then(setPlan);
      }
    });

    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const role = planToRole(plan);
  const roleLabel = roleLabelFor(role);
  const isPaidMember = role === "pro_member" || role === "industry_member";

  return (
    <Ctx.Provider
      value={{
        session,
        user: session?.user ?? null,
        plan,
        role,
        roleLabel,
        isPaidMember,
        loading,
        signOut: async () => {
          await supabase.auth.signOut();
        },
        refreshPlan,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

const PLAN_RANK: Record<Plan, number> = { free: 0, pro: 1, industry: 2 };

export function planAtLeast(plan: Plan | null, min: Plan): boolean {
  if (!plan) return false;
  return PLAN_RANK[plan] >= PLAN_RANK[min];
}
