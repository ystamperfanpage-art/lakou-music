import { useState } from "react";
import { BadgeCheck, Check } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  profile_link: z.string().trim().url().max(255).optional().or(z.literal("")),
  instagram: z.string().trim().max(100).optional(),
  description: z.string().trim().min(20).max(1000),
});

const INCLUDES = [
  "Manual profile review by our team",
  "Gold checkmark badge on your profile",
  "Priority placement in search results",
  "Trusted member status across the network",
];

type Variant = "section" | "card";

export function VerificationCard({ variant = "section" }: { variant?: Variant }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      name: fd.get("v-name"),
      email: fd.get("v-email"),
      profile_link: fd.get("v-link") || "",
      instagram: fd.get("v-ig") || undefined,
      description: fd.get("v-desc"),
    });
    if (!parsed.success) {
      toast.error("Please check your inputs", { description: parsed.error.issues[0]?.message });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("verification_requests").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      profile_link: parsed.data.profile_link || null,
      instagram: parsed.data.instagram ?? null,
      description: parsed.data.description,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Could not submit", { description: error.message });
      return;
    }
    toast.success("Application received", { description: "We'll review and reach out within 5 business days." });
    setOpen(false);
  }

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-gold/40 bg-gradient-to-br from-card via-card to-gold/5 p-8 md:p-10 shadow-gold ${
          variant === "card" ? "" : ""
        }`}
      >
        <div aria-hidden className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-start gap-8">
          <div className="flex-1">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              <BadgeCheck className="h-3.5 w-3.5" /> Verification
            </span>
            <h3 className="mt-5 font-display text-3xl md:text-4xl font-bold">Get Verified</h3>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-bold tracking-tight text-gold">$35</span>
              <span className="text-sm text-muted-foreground">one-time fee</span>
            </div>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-md">
              Stand out as a vetted professional in the Haitian music industry.
            </p>
          </div>

          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-foreground/80">Includes</div>
            <ul className="mt-4 space-y-2.5 text-sm">
              {INCLUDES.map((i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="h-4 w-4 mt-0.5 shrink-0 text-gold" />
                  <span>{i}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => setOpen(true)}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 transition-opacity"
            >
              <BadgeCheck className="h-4 w-4" /> Apply for Verification
            </button>
          </div>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-card border-border rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl flex items-center gap-2">
              <BadgeCheck className="h-6 w-6 text-gold" /> Apply for Verification
            </DialogTitle>
            <DialogDescription>
              Tell us a bit about your work. Reviews take up to 5 business days.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="v-name">Full name *</Label>
              <Input id="v-name" name="v-name" required maxLength={100} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-email">Email *</Label>
              <Input id="v-email" name="v-email" type="email" required maxLength={255} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-link">Profile link <span className="text-muted-foreground font-normal">(website, Spotify, SoundCloud…)</span></Label>
              <Input id="v-link" name="v-link" type="url" maxLength={255} placeholder="https://" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-ig">Instagram handle</Label>
              <Input id="v-ig" name="v-ig" maxLength={100} placeholder="@handle" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-desc">Describe your work *</Label>
              <Textarea
                id="v-desc" name="v-desc" rows={4} required maxLength={1000}
                placeholder="Tell us what you do, your credits, and why you should be verified."
              />
            </div>
            <DialogFooter>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-gold px-4 py-3 font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? "Submitting…" : "Submit application"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
