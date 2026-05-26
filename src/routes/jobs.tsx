import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { MapPin, Clock, Flame, Plus, CheckCircle2 } from "lucide-react";
import { JOBS, type Job } from "@/lib/mock-data";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth } from "@/lib/auth-context";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { Dialog as CheckoutDialog, DialogContent as CheckoutDialogContent } from "@/components/ui/dialog";

const CATEGORIES = ["Artist", "Producer", "DJ", "Studio", "Videographer", "Promoter", "Manager", "Designer"] as const;

const postSchema = z.object({
  title: z.string().trim().min(1, "Required").max(120),
  category: z.enum(CATEGORIES),
  budget: z.string().trim().min(1, "Required").max(60),
  location: z.string().trim().min(1, "Required").max(120),
  urgent: z.boolean(),
  description: z.string().trim().min(10, "Add a few details").max(2000),
  poster_name: z.string().trim().min(1, "Required").max(100),
  poster_email: z.string().trim().email("Invalid email").max(255),
});

export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { title: "Opportunities — Lakou Music" },
      { name: "description", content: "Paid gigs, sessions, tours and full-time roles across the Haitian music industry — posted by labels, managers and artists." },
      { property: "og:title", content: "Lakou Music Opportunities" },
      { property: "og:description", content: "Where Haitian music professionals get paid." },
    ],
  }),
  component: JobsPage,
});

function JobsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMember = !!user;
  const { t } = useI18n();
  const { openCheckout, closeCheckout, isOpen: checkoutOpen, checkoutElement } = useStripeCheckout();
  const [apply, setApply] = useState<Job | null>(null);
  const [postOpen, setPostOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [category, setCategory] = useState<string>("");

  const tryApply = (j: Job) => {
    if (!isMember) {
      toast.info("Sign in to apply");
      navigate({ to: "/login" });
      return;
    }
    setApply(j);
  };
  const tryPost = () => {
    if (!isMember) {
      toast.info("Sign in to post a job");
      navigate({ to: "/login" });
      return;
    }
    setPostOpen(true);
  };

  const handlePost = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = postSchema.safeParse({
      title: fd.get("title"),
      category,
      budget: fd.get("budget"),
      location: fd.get("location"),
      urgent,
      description: fd.get("description"),
      poster_name: fd.get("poster_name"),
      poster_email: fd.get("poster_email"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form");
      return;
    }
    setSubmitting(true);
    setPostOpen(false);
    openCheckout({
      jobDraft: parsed.data,
      returnUrl: `${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
    });
    setSubmitting(false);
    setSubmitted(true);
  };

  const closePost = () => {
    setPostOpen(false);
    setTimeout(() => {
      setSubmitted(false);
      setUrgent(false);
      setCategory("");
    }, 200);
  };

  return (
    <>
    <PaymentTestModeBanner />
    <section className="container mx-auto px-4 py-16">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <div className="max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Opportunities</div>
          <h1 className="mt-4 font-display text-5xl md:text-6xl font-bold">{t("jobs.title")}</h1>
          <p className="mt-4 text-muted-foreground text-lg">{JOBS.length} active listings — gigs, sessions, tours and full-time roles.</p>
        </div>
        <button
          onClick={tryPost}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 self-start md:self-auto whitespace-nowrap"
        >
          <Plus className="h-4 w-4" /> Post a Job
        </button>
      </div>

      <div className="mt-12 grid gap-5">
        {JOBS.map((j) => (
          <article key={j.id} className="rounded-2xl border border-border bg-card p-7 card-hover-gold">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-gold/30 bg-gold/5 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
                    {j.type}
                  </span>
                  {j.urgent && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-destructive">
                      <Flame className="h-3 w-3" /> Urgent
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">{j.posted}</span>
                </div>
                <h3 className="mt-3 font-display text-2xl md:text-3xl">{j.title}</h3>
                <div className="mt-1 text-sm text-muted-foreground">{j.company}</div>
                <p className="mt-4 text-sm text-muted-foreground max-w-2xl leading-relaxed">{j.description}</p>
                <div className="mt-5 flex flex-wrap gap-5 text-sm">
                  <span className="text-base font-bold text-gold">{j.budget}</span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground"><MapPin className="h-4 w-4" />{j.location}</span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="h-4 w-4" />{j.posted}</span>
                </div>
              </div>
              <button
                onClick={() => tryApply(j)}
                className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 whitespace-nowrap self-start"
              >
                Apply Now
              </button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={!!apply} onOpenChange={(o) => !o && setApply(null)}>
        <DialogContent className="bg-card border-border rounded-2xl">
          {apply && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Apply: {apply.title}</DialogTitle>
                <DialogDescription>{apply.company} · {apply.location}</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  toast.success("Application sent!", { description: "We'll forward your info to the poster." });
                  setApply(null);
                }}
                className="space-y-4"
              >
                <div className="grid gap-2">
                  <Label htmlFor="ap-name">Full name</Label>
                  <Input id="ap-name" required maxLength={100} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="ap-email">Email</Label>
                  <Input id="ap-email" type="email" required maxLength={255} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="ap-msg">Message</Label>
                  <Textarea id="ap-msg" rows={4} maxLength={1000} required placeholder="Why you're a fit, plus links to your work." />
                </div>
                <DialogFooter>
                  <button type="submit" className="w-full rounded-full bg-gold px-4 py-3 font-semibold text-gold-foreground hover:opacity-90">
                    Send application
                  </button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={postOpen} onOpenChange={(o) => (o ? setPostOpen(true) : closePost())}>
        <DialogContent className="bg-card border-border rounded-2xl max-h-[90vh] overflow-y-auto">
          {submitted ? (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="h-14 w-14 text-gold mx-auto" />
              <DialogHeader>
                <DialogTitle className="font-display text-2xl text-center">Opportunity submitted</DialogTitle>
                <DialogDescription className="text-center">
                  Your opportunity has been posted. It will go live within 24 hours after review.
                </DialogDescription>
              </DialogHeader>
              <button
                onClick={closePost}
                className="rounded-full bg-gold px-6 py-2.5 font-semibold text-gold-foreground hover:opacity-90"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Post an opportunity</DialogTitle>
                <DialogDescription>Reach Haitian music professionals across the network.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePost} className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="pj-title">Job title</Label>
                  <Input id="pj-title" name="title" required maxLength={120} />
                </div>
                <div className="grid gap-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="pj-budget">Budget</Label>
                    <Input id="pj-budget" name="budget" required maxLength={60} placeholder="e.g. $500" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pj-location">Location</Label>
                    <Input id="pj-location" name="location" required maxLength={120} placeholder="Port-au-Prince / Remote" />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <Label htmlFor="pj-urgent" className="cursor-pointer">Is this urgent?</Label>
                  <Switch id="pj-urgent" checked={urgent} onCheckedChange={setUrgent} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pj-desc">Job description</Label>
                  <Textarea id="pj-desc" name="description" rows={5} required maxLength={2000} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="pj-name">Your name</Label>
                    <Input id="pj-name" name="poster_name" required maxLength={100} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pj-email">Your email</Label>
                    <Input id="pj-email" name="poster_email" type="email" required maxLength={255} />
                  </div>
                </div>
                <DialogFooter>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-full bg-gold px-4 py-3 font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-60"
                  >
                    {submitting ? "Posting…" : "Post Opportunity — $10"}
                  </button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
    <CheckoutDialog open={checkoutOpen} onOpenChange={(o) => { if (!o) closeCheckout(); }}>
      <CheckoutDialogContent className="max-w-2xl p-0 overflow-hidden">
        <div className="p-2">{checkoutElement}</div>
      </CheckoutDialogContent>
    </CheckoutDialog>
    </>
  );
}
