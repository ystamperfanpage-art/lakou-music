import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { PROFILE_TYPES } from "@/lib/profile-types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { VerificationCard } from "@/components/VerificationCard";
import { DistributionBanner } from "@/components/DistributionBanner";

export const Route = createFileRoute("/list-yourself")({
  head: () => ({
    meta: [
      { title: "Join the Network — Lakou Music" },
      { name: "description", content: "Join Lakou Music — Haiti's professional music network. Free to start, build your profile in minutes." },
      { property: "og:title", content: "Join Lakou Music" },
      { property: "og:description", content: "Free to start. Get discovered." },
    ],
  }),
  component: JoinNetwork,
});

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  profile_type: z.enum(PROFILE_TYPES),
  location: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(500).optional(),
  tags: z.string().trim().max(200).optional(),
  email: z.string().trim().email().max(255),
  instagram: z.string().trim().max(100).optional(),
  plan: z.enum(["free", "pro", "industry"]),
});

const PLANS = [
  { id: "free", label: "Free", price: "$0" },
  { id: "pro", label: "Pro", price: "$15/mo" },
  { id: "industry", label: "Industry", price: "$35/mo" },
] as const;

function JoinNetwork() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [plan, setPlan] = useState<"free" | "pro" | "industry">("free");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      name: fd.get("name"),
      profile_type: fd.get("profile_type"),
      location: fd.get("location"),
      bio: fd.get("bio") || undefined,
      tags: fd.get("tags") || undefined,
      email: fd.get("email"),
      instagram: fd.get("instagram") || undefined,
      plan,
    });
    if (!parsed.success) {
      toast.error("Please check your inputs", { description: parsed.error.issues[0]?.message });
      return;
    }
    setSubmitting(true);
    const tags = parsed.data.tags ? parsed.data.tags.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const { error } = await supabase.from("submissions").insert({
      name: parsed.data.name,
      profile_type: parsed.data.profile_type,
      location: parsed.data.location,
      bio: parsed.data.bio ?? null,
      tags,
      email: parsed.data.email,
      instagram: parsed.data.instagram ?? null,
      plan: parsed.data.plan,
      user_id: user?.id ?? null,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Could not submit", { description: error.message });
      return;
    }
    toast.success("Welcome to Lakou Music!", { description: "We'll review and reach out within 48 hours." });
    setTimeout(() => navigate({ to: "/directory" }), 800);
  }

  return (
    <section className="container mx-auto px-4 py-16">
      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-12">
        <div className="lg:sticky lg:top-28 self-start">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Join the Network</div>
          <h1 className="mt-4 font-display text-5xl md:text-6xl font-bold leading-tight">Claim your place in Haitian music.</h1>
          <p className="mt-5 text-muted-foreground text-lg leading-relaxed">
            Free to start. Build your profile in under five minutes and start getting discovered by labels, managers, studios and clients across the diaspora.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-muted-foreground">
            {["Get listed alongside Haiti's top music professionals", "Apply to paid opportunities the moment they post", "Reviewed and approved within 48 hours"].map((b) => (
              <li key={b} className="flex items-start gap-2"><Check className="h-4 w-4 text-gold mt-0.5 shrink-0" />{b}</li>
            ))}
          </ul>

        </div>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border bg-card p-8">
          <DistributionBanner source="join-page" />
          <div className="grid gap-2">
            <Label htmlFor="name">Full name *</Label>
            <Input id="name" name="name" required maxLength={100} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="profile_type">I am a *</Label>
              <select
                id="profile_type" name="profile_type" required defaultValue="Artist"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {PROFILE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="location">Location *</Label>
              <Input id="location" name="location" required maxLength={100} placeholder="Port-au-Prince, HT" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bio">Short bio</Label>
            <Textarea id="bio" name="bio" rows={4} maxLength={500} placeholder="A few sentences about your work and what you're looking for." />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="tags">Skills & tags <span className="text-muted-foreground font-normal">(comma-separated)</span></Label>
            <Input id="tags" name="tags" maxLength={200} placeholder="Kompa, Mixing, Pro Tools, Live…" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" name="email" type="email" required maxLength={255} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="instagram">Instagram</Label>
              <Input id="instagram" name="instagram" maxLength={100} placeholder="@handle" />
            </div>
          </div>

          <div>
            <Label className="mb-3 block">Choose plan</Label>
            <div className="grid sm:grid-cols-3 gap-3">
              {PLANS.map((p) => {
                const active = plan === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPlan(p.id)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      active ? "border-gold bg-gold/10" : "border-border bg-background hover:border-foreground/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{p.label}</span>
                      {active && <Check className="h-4 w-4 text-gold" />}
                    </div>
                    <div className="mt-1 text-sm text-gold">{p.price}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gold px-4 py-3.5 font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Submitting…" : "Join Lakou Music"}
          </button>
        </form>
      </div>

      <div className="mt-20">
        <VerificationCard />
      </div>
    </section>
  );
}
