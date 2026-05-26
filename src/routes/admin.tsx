import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  verifyAdminPassword,
  checkAdminSession,
  adminLogout,
} from "@/lib/admin-auth.functions";
import {
  adminListSubmissions,
  adminListJobs,
  adminListNewsletter,
  adminListClicks,
  adminListInterviews,
  adminListAdvertisers,
  adminListMembers,
  adminGetSetting,
  adminSetSetting,
  adminUpdateSubmission,
  adminDeleteSubmission,
  adminUpdateJob,
  adminDeleteJob,
  adminSetMemberPlan,
  adminListEvents,
  adminUpdateEventStatus,
  adminDeleteEvent,
  adminListSnippets,
  adminApproveSnippet,
  adminRejectSnippet,
  adminDeleteSnippet,
  adminToggleTopArtist,
  adminExtendSnippet,
  adminGetDiscoverySettings,
  adminUpdateDiscoverySettings,
  adminListAbuseFlags,
  adminMarkAbuseFlagReviewed,
  adminGrantVotes,
  adminListWeeklyArchive,
} from "@/lib/admin-data.functions";
import {
  ShieldAlert,
  CalendarDays,
  Music2,
  Save,
  Search,
  Download,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  Trash2,
  Users,
  Briefcase,
  Mail,
  DollarSign,
  MousePointerClick,
  Mic,
  Megaphone,
  Settings as SettingsIcon,
  LogOut,
  Crown,
  Star,
  Clock,
  Flag,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { ReviewAgePill } from "@/lib/review-age";
import { AdminModerationPanel } from "@/components/insights/AdminModerationPanel";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Lakou Music" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

const PLAN_PRICES: Record<string, number> = { free: 0, pro: 9, industry: 29 };

type SectionKey =
  | "members"
  | "memberAccounts"
  | "jobs"
  | "events"
  | "discovery"
  | "newsletter"
  | "revenue"
  | "clicks"
  | "interviews"
  | "advertisers"
  | "votes"
  | "insights"
  | "settings";

const SECTIONS: { key: SectionKey; label: string; icon: typeof Users }[] = [
  { key: "members", label: "Submissions", icon: Users },
  { key: "memberAccounts", label: "Member Plans", icon: Crown },
  { key: "jobs", label: "Jobs", icon: Briefcase },
  { key: "events", label: "Events", icon: CalendarDays },
  { key: "discovery", label: "Discovery", icon: Music2 },
  { key: "newsletter", label: "Newsletter", icon: Mail },
  { key: "revenue", label: "Revenue", icon: DollarSign },
  { key: "clicks", label: "Distribution Clicks", icon: MousePointerClick },
  { key: "interviews", label: "Interviews", icon: Mic },
  { key: "advertisers", label: "Advertisers", icon: Megaphone },
  { key: "votes", label: "Votes & Abuse", icon: Flag },
  { key: "insights", label: "Engagement Insights", icon: TrendingUp },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

function AdminPage() {
  const navigate = useNavigate();
  const verify = useServerFn(verifyAdminPassword);
  const check = useServerFn(checkAdminSession);
  const logout = useServerFn(adminLogout);

  const [section, setSection] = useState<SectionKey>("members");
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    check()
      .then((r) => setAuthed(r.ok))
      .finally(() => setChecking(false));
  }, [check]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await verify({ data: { password } });
      if (res.ok) {
        setAuthed(true);
      } else {
        toast.error("Access denied");
        navigate({ to: "/" });
      }
    } catch {
      navigate({ to: "/" });
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return <div className="container mx-auto px-4 py-20 text-muted-foreground">Loading…</div>;
  }

  if (!authed) {
    return (
      <div className="container mx-auto max-w-md px-4 py-20">
        <div className="text-center">
          <ShieldAlert className="h-10 w-10 text-gold mx-auto" />
          <h1 className="font-display text-3xl mt-4">Admin access</h1>
          <p className="mt-2 text-muted-foreground text-sm">
            Enter the admin password to continue.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <input
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={submitting || !password}
            className="w-full rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Checking…" : "Enter"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-7xl">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-gold mb-2">Admin</div>
          <h1 className="font-display text-4xl">Dashboard</h1>
        </div>
        <button
          onClick={async () => {
            await logout();
            setAuthed(false);
            toast.success("Signed out of admin");
          }}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-8 border-b border-border pb-2">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const active = section === s.key;
          return (
            <button
              key={s.key}
              onClick={() => setSection(s.key)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-gold text-gold-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-card"
              }`}
            >
              <Icon className="h-4 w-4" />
              {s.label}
            </button>
          );
        })}
        <Link to="/admin/payouts"
          className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-card">
          <DollarSign className="h-4 w-4" /> Payouts
        </Link>
        <Link to="/admin/stripe-diagnostics"
          className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-card">
          <ShieldAlert className="h-4 w-4" /> Stripe Diagnostics
        </Link>
      </div>


      {section === "members" && <SubmissionsSection />}
      {section === "memberAccounts" && <MemberAccountsSection />}
      {section === "jobs" && <JobsSection />}
      {section === "events" && <EventsSection />}
      {section === "discovery" && <DiscoverySection />}
      {section === "newsletter" && <NewsletterSection />}
      {section === "revenue" && <RevenueSection />}
      {section === "clicks" && <ClicksSection />}
      {section === "interviews" && <InterviewsSection />}
      {section === "advertisers" && <AdvertisersSection />}
      {section === "votes" && <VotesSection />}
      {section === "insights" && <AdminModerationPanel />}
      {section === "settings" && <SettingsSection />}
    </div>
  );
}

/* ------------------------- Helpers ------------------------- */

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) {
    toast.info("Nothing to export");
    return;
  }
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function SectionShell({
  title,
  subtitle,
  toolbar,
  children,
}: {
  title: string;
  subtitle?: string;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        {toolbar}
      </div>
      {children}
    </div>
  );
}

/* ------------------------- Submissions ------------------------- */

type Submission = {
  id: string;
  name: string;
  profile_type: string;
  location: string;
  email: string;
  instagram: string | null;
  bio: string | null;
  tags: string[] | null;
  plan: string;
  status: string;
  verified: boolean;
  created_at: string;
};

function SubmissionsSection() {
  const list = useServerFn(adminListSubmissions);
  const update = useServerFn(adminUpdateSubmission);
  const del = useServerFn(adminDeleteSubmission);
  const [rows, setRows] = useState<Submission[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      setRows((await list()) as Submission[]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(t) ||
        r.profile_type.toLowerCase().includes(t) ||
        r.location.toLowerCase().includes(t),
    );
  }, [rows, q]);

  const setStatus = async (id: string, status: string) => {
    await update({ data: { id, patch: { status } } });
    toast.success(`Marked ${status}`);
    refresh();
  };
  const setVerified = async (id: string, verified: boolean) => {
    await update({ data: { id, patch: { verified } } });
    refresh();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this submission?")) return;
    await del({ data: { id } });
    toast.success("Deleted");
    refresh();
  };

  return (
    <SectionShell
      title="Submissions"
      subtitle={`${rows.length} total`}
      toolbar={
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or type"
              className="rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => downloadCsv("members.csv", filtered as unknown as Record<string, unknown>[])}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-card"
          >
            <Download className="h-4 w-4" /> CSV
          </button>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Type</th>
              <th className="px-4 py-3 text-left">Location</th>
              <th className="px-4 py-3 text-left">Plan</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Verified</th>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && !filtered.length && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  No submissions
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-border/60">
                <td className="px-4 py-3">
                  <div className="font-medium">{r.name}</div>
                  <div className="text-xs text-muted-foreground">{r.email}</div>
                </td>
                <td className="px-4 py-3 capitalize">{r.profile_type}</td>
                <td className="px-4 py-3">{r.location}</td>
                <td className="px-4 py-3 capitalize">{r.plan}</td>
                <td className="px-4 py-3 capitalize">
                  <div className="flex items-center gap-2">
                    <span>{r.status}</span>
                    <ReviewAgePill createdAt={r.created_at} status={r.status} />
                  </div>
                </td>
                <td className="px-4 py-3">{r.verified ? "Yes" : "No"}</td>
                <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => setStatus(r.id, "approved")}
                    title="Approve"
                    className="inline-flex p-1.5 hover:text-green-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setStatus(r.id, "rejected")}
                    title="Reject"
                    className="inline-flex p-1.5 hover:text-red-400"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setVerified(r.id, !r.verified)}
                    title="Toggle verified"
                    className="inline-flex p-1.5 hover:text-gold"
                  >
                    <BadgeCheck className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => remove(r.id)}
                    title="Delete"
                    className="inline-flex p-1.5 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Member accounts ------------------------- */

type MemberPlan = { user_id: string; plan: string; updated_at: string };

function MemberAccountsSection() {
  const list = useServerFn(adminListMembers);
  const set = useServerFn(adminSetMemberPlan);
  const [rows, setRows] = useState<MemberPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      setRows((await list()) as MemberPlan[]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = async (user_id: string, plan: "free" | "pro" | "industry") => {
    await set({ data: { user_id, plan } });
    toast.success(`Updated to ${plan}`);
    refresh();
  };

  return (
    <SectionShell title="Member plans" subtitle={`${rows.length} accounts`}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">User ID</th>
              <th className="px-4 py-3 text-left">Plan</th>
              <th className="px-4 py-3 text-left">Updated</th>
              <th className="px-4 py-3 text-right">Change</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && !rows.length && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No members yet
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.user_id} className="border-t border-border/60">
                <td className="px-4 py-3 font-mono text-xs">{r.user_id}</td>
                <td className="px-4 py-3 capitalize">{r.plan}</td>
                <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.updated_at)}</td>
                <td className="px-4 py-3 text-right">
                  <select
                    value={r.plan}
                    onChange={(e) =>
                      change(r.user_id, e.target.value as "free" | "pro" | "industry")
                    }
                    className="rounded border border-border bg-background px-2 py-1 text-xs"
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="industry">Industry</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Jobs ------------------------- */

type Job = {
  id: string;
  title: string;
  category: string;
  budget: string;
  poster_name: string;
  poster_email: string;
  status: string;
  created_at: string;
  location: string;
  description: string;
  urgent: boolean;
};

function JobsSection() {
  const list = useServerFn(adminListJobs);
  const update = useServerFn(adminUpdateJob);
  const del = useServerFn(adminDeleteJob);
  const [rows, setRows] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      setRows((await list()) as Job[]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setStatus = async (id: string, status: string) => {
    await update({ data: { id, status } });
    refresh();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this job?")) return;
    await del({ data: { id } });
    refresh();
  };

  return (
    <SectionShell
      title="Job postings"
      subtitle={`${rows.length} total`}
      toolbar={
        <button
          onClick={() => downloadCsv("jobs.csv", rows as unknown as Record<string, unknown>[])}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-card"
        >
          <Download className="h-4 w-4" /> CSV
        </button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Title</th>
              <th className="px-4 py-3 text-left">Type</th>
              <th className="px-4 py-3 text-left">Budget</th>
              <th className="px-4 py-3 text-left">Poster</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && !rows.length && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No jobs
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border/60">
                <td className="px-4 py-3 font-medium">{r.title}</td>
                <td className="px-4 py-3 capitalize">{r.category}</td>
                <td className="px-4 py-3">{r.budget}</td>
                <td className="px-4 py-3">
                  <div>{r.poster_name}</div>
                  <div className="text-xs text-muted-foreground">{r.poster_email}</div>
                </td>
                <td className="px-4 py-3 capitalize">
                  <div className="flex items-center gap-2">
                    <span>{r.status}</span>
                    <ReviewAgePill createdAt={r.created_at} status={r.status === "unpaid" ? "pending" : r.status} />
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => setStatus(r.id, "live")}
                    title="Approve / Live"
                    className="inline-flex p-1.5 hover:text-green-400"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setStatus(r.id, "rejected")}
                    title="Reject"
                    className="inline-flex p-1.5 hover:text-red-400"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => remove(r.id)}
                    title="Delete"
                    className="inline-flex p-1.5 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Newsletter ------------------------- */

function NewsletterSection() {
  const list = useServerFn(adminListNewsletter);
  const [rows, setRows] = useState<{ id: string; email: string; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    list()
      .then((d) => setRows(d as typeof rows))
      .finally(() => setLoading(false));
  }, [list]);

  return (
    <SectionShell
      title="Newsletter subscribers"
      subtitle={`${rows.length} subscribers`}
      toolbar={
        <button
          onClick={() => downloadCsv("subscribers.csv", rows as unknown as Record<string, unknown>[])}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-card"
        >
          <Download className="h-4 w-4" /> CSV
        </button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Subscribed</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr key={r.id} className="border-t border-border/60">
                  <td className="px-4 py-3">{r.email}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Revenue ------------------------- */

function RevenueSection() {
  const listSubs = useServerFn(adminListSubmissions);
  const listJobs = useServerFn(adminListJobs);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);

  useEffect(() => {
    listSubs().then((d) => setSubs(d as Submission[]));
    listJobs().then((d) => setJobs(d as Job[]));
  }, [listSubs, listJobs]);

  const mrr = useMemo(
    () => subs.reduce((sum, s) => sum + (PLAN_PRICES[s.plan] ?? 0), 0),
    [subs],
  );
  const proCount = subs.filter((s) => s.plan === "pro").length;
  const industryCount = subs.filter((s) => s.plan === "industry").length;
  const liveJobs = jobs.filter((j) => j.status === "live").length;

  return (
    <SectionShell title="Revenue" subtitle="Estimated MRR from member submissions">
      <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Estimated MRR" value={`$${mrr}`} />
        <Stat label="Pro members" value={proCount} />
        <Stat label="Industry members" value={industryCount} />
        <Stat label="Live job postings" value={liveJobs} />
      </div>
    </SectionShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-background p-5">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-3xl">{value}</div>
    </div>
  );
}

/* ------------------------- Distribution clicks ------------------------- */

function ClicksSection() {
  const list = useServerFn(adminListClicks);
  const [rows, setRows] = useState<{ id: string; source: string; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    list()
      .then((d) => setRows(d as typeof rows))
      .finally(() => setLoading(false));
  }, [list]);

  const bySource = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of rows) m[r.source] = (m[r.source] ?? 0) + 1;
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  return (
    <SectionShell title="Distribution clicks" subtitle={`${rows.length} total clicks`}>
      <div className="p-6">
        {loading && <p className="text-muted-foreground text-sm">Loading…</p>}
        {!loading && !bySource.length && (
          <p className="text-muted-foreground text-sm">No clicks yet</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {bySource.map(([src, count]) => (
            <Stat key={src} label={src} value={count} />
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Interviews ------------------------- */

function InterviewsSection() {
  const list = useServerFn(adminListInterviews);
  const [rows, setRows] = useState<
    {
      id: string;
      name: string;
      email: string;
      role: string;
      instagram: string | null;
      message: string;
      created_at: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    list()
      .then((d) => setRows(d as typeof rows))
      .finally(() => setLoading(false));
  }, [list]);

  return (
    <SectionShell title="Lakou Academy interview applications" subtitle={`${rows.length} total`}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Instagram</th>
              <th className="px-4 py-3 text-left">Message</th>
              <th className="px-4 py-3 text-left">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr key={r.id} className="border-t border-border/60 align-top">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs text-muted-foreground">{r.email}</div>
                  </td>
                  <td className="px-4 py-3">{r.role}</td>
                  <td className="px-4 py-3">{r.instagram ?? "—"}</td>
                  <td className="px-4 py-3 max-w-md text-muted-foreground">{r.message}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Advertisers ------------------------- */

function AdvertisersSection() {
  const list = useServerFn(adminListAdvertisers);
  const [rows, setRows] = useState<
    {
      id: string;
      name: string;
      email: string;
      company: string | null;
      budget: string | null;
      message: string;
      created_at: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    list()
      .then((d) => setRows(d as typeof rows))
      .finally(() => setLoading(false));
  }, [list]);

  return (
    <SectionShell title="Advertiser inquiries" subtitle={`${rows.length} total`}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Company</th>
              <th className="px-4 py-3 text-left">Budget</th>
              <th className="px-4 py-3 text-left">Message</th>
              <th className="px-4 py-3 text-left">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr key={r.id} className="border-t border-border/60 align-top">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs text-muted-foreground">{r.email}</div>
                  </td>
                  <td className="px-4 py-3">{r.company ?? "—"}</td>
                  <td className="px-4 py-3">{r.budget ?? "—"}</td>
                  <td className="px-4 py-3 max-w-md text-muted-foreground">{r.message}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.created_at)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </SectionShell>
  );
}

/* ------------------------- Settings ------------------------- */

function SettingsSection() {
  const get = useServerFn(adminGetSetting);
  const set = useServerFn(adminSetSetting);
  const [value, setValue] = useState("");
  const [original, setOriginal] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    get({ data: { key: "distrokid_affiliate_url" } }).then((v) => {
      const s = (v as string | null) ?? "";
      setValue(s);
      setOriginal(s);
    });
  }, [get]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await set({ data: { key: "distrokid_affiliate_url", value } });
      setOriginal(value);
      toast.success("Saved — live across the site");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionShell title="Site Settings" subtitle="Updates apply instantly site-wide.">
      <form onSubmit={save} className="p-6">
        <label className="text-sm font-semibold">Distribution Partner URL</label>
        <p className="text-xs text-muted-foreground mt-1">
          DistroKid affiliate URL used by every distribution button on the site.
        </p>
        <input
          type="url"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://distrokid.com/?via=lakoumusic"
          className="mt-4 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm font-mono"
        />
        <div className="mt-5">
          <button
            type="submit"
            disabled={saving || value === original}
            className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </SectionShell>
  );
}

/* ------------------------- Events ------------------------- */

type EventRow = {
  id: string;
  name: string;
  event_type: string;
  event_date: string;
  venue: string;
  city: string;
  country: string;
  flyer_url: string;
  host_name: string;
  host_email: string;
  external_link: string | null;
  status: string;
  plan_at_post: string;
  posting_fee_cents: number;
  created_at: string;
};

function EventsSection() {
  const list = useServerFn(adminListEvents);
  const update = useServerFn(adminUpdateEventStatus);
  const del = useServerFn(adminDeleteEvent);
  const [rows, setRows] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "live" | "rejected">("pending");

  const refresh = async () => {
    setLoading(true);
    try {
      setRows((await list()) as EventRow[]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter],
  );

  const stats = useMemo(() => {
    const pending = rows.filter((r) => r.status === "pending").length;
    const live = rows.filter((r) => r.status === "live").length;
    const revenue = rows.reduce((sum, r) => sum + (r.posting_fee_cents || 0), 0) / 100;
    const byPlan: Record<string, number> = { free: 0, pro: 0, industry: 0 };
    for (const r of rows) {
      if (r.posting_fee_cents > 0) {
        byPlan[r.plan_at_post] = (byPlan[r.plan_at_post] ?? 0) + r.posting_fee_cents / 100;
      }
    }
    return { pending, live, revenue, byPlan };
  }, [rows]);

  const setStatus = async (id: string, status: "pending" | "live" | "rejected") => {
    await update({ data: { id, status } });
    toast.success(`Marked ${status}`);
    refresh();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this event?")) return;
    await del({ data: { id } });
    toast.success("Deleted");
    refresh();
  };

  return (
    <div className="space-y-6">
      <SectionShell title="Event stats" subtitle="Posting revenue and moderation queue">
        <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Pending review" value={stats.pending} />
          <Stat label="Live events" value={stats.live} />
          <Stat label="Total revenue" value={`$${stats.revenue.toFixed(0)}`} />
          <Stat
            label="Free / Pro / Industry"
            value={`$${stats.byPlan.free}/$${stats.byPlan.pro}/$${stats.byPlan.industry}`}
          />
        </div>
      </SectionShell>

      <SectionShell
        title="Event postings"
        subtitle={`${filtered.length} shown`}
        toolbar={
          <div className="flex items-center gap-2">
            {(["pending", "live", "rejected", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-md px-3 py-1.5 text-xs capitalize ${
                  filter === f
                    ? "bg-gold text-gold-foreground font-semibold"
                    : "border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Flyer</th>
                <th className="px-4 py-3 text-left">Event</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Host</th>
                <th className="px-4 py-3 text-left">Plan / Fee</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              )}
              {!loading && !filtered.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No events
                  </td>
                </tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id} className="border-t border-border/60 align-top">
                  <td className="px-4 py-3">
                    {r.flyer_url ? (
                      <a href={r.flyer_url} target="_blank" rel="noreferrer">
                        <img
                          src={r.flyer_url}
                          alt={r.name}
                          className="h-16 w-16 rounded object-cover"
                        />
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">
                      {r.event_type} · {r.city}, {r.country}
                    </div>
                    {r.external_link && (
                      <a
                        href={r.external_link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-gold underline"
                      >
                        External link
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(r.event_date)}</td>
                  <td className="px-4 py-3">
                    <div>{r.host_name}</div>
                    <div className="text-xs text-muted-foreground">{r.host_email}</div>
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {r.plan_at_post}
                    <div className="text-xs text-muted-foreground">
                      ${(r.posting_fee_cents / 100).toFixed(0)}
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize">
                    <div className="flex items-center gap-2">
                      <span>{r.status}</span>
                      <ReviewAgePill createdAt={r.created_at} status={r.status} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => setStatus(r.id, "live")}
                      title="Approve"
                      className="inline-flex p-1.5 hover:text-green-400"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setStatus(r.id, "rejected")}
                      title="Reject"
                      className="inline-flex p-1.5 hover:text-red-400"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => remove(r.id)}
                      title="Delete"
                      className="inline-flex p-1.5 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionShell>
    </div>
  );
}

/* ------------------------- Discovery ------------------------- */

function DiscoverySection() {
  const list = useServerFn(adminListSnippets);
  const approve = useServerFn(adminApproveSnippet);
  const reject = useServerFn(adminRejectSnippet);
  const del = useServerFn(adminDeleteSnippet);
  const toggleTop = useServerFn(adminToggleTopArtist);
  const extend = useServerFn(adminExtendSnippet);
  const getSettings = useServerFn(adminGetDiscoverySettings);
  const updateSettings = useServerFn(adminUpdateDiscoverySettings);

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "approved" | "kept" | "rejected" | "expired" | "all">("pending");
  const [settings, setSettings] = useState<any>({ top_percent_threshold: 20, min_plays: 50, min_votes: 20 });

  const reload = () =>
    list()
      .then((d) => setRows(d as any[]))
      .finally(() => setLoading(false));

  useEffect(() => {
    reload();
    getSettings().then(setSettings).catch(() => {});
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter]
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { pending: 0, approved: 0, kept: 0, rejected: 0, expired: 0 };
    rows.forEach((r) => { c[r.status] = (c[r.status] || 0) + 1; });
    return c;
  }, [rows]);

  const handleApprove = async (r: any, isTop = false) => {
    try {
      await approve({ data: { id: r.id, isTopArtist: isTop } });
      toast.success("Approved");
      reload();
    } catch (e: any) { toast.error(e?.message); }
  };

  const handleReject = async (r: any) => {
    if (!confirm("Reject this snippet?")) return;
    try { await reject({ data: { id: r.id } }); toast.success("Rejected"); reload(); }
    catch (e: any) { toast.error(e?.message); }
  };

  const handleDelete = async (r: any) => {
    if (!confirm("Delete permanently?")) return;
    try { await del({ data: { id: r.id } }); toast.success("Deleted"); reload(); }
    catch (e: any) { toast.error(e?.message); }
  };

  const handleToggleTop = async (r: any) => {
    try { await toggleTop({ data: { id: r.id, isTopArtist: !r.is_top_artist } }); reload(); }
    catch (e: any) { toast.error(e?.message); }
  };

  const handleExtend = async (r: any) => {
    try { await extend({ data: { id: r.id, days: 7 } }); toast.success("Extended 7 days"); reload(); }
    catch (e: any) { toast.error(e?.message); }
  };

  const saveSettings = async () => {
    try {
      await updateSettings({ data: {
        top_percent_threshold: Number(settings.top_percent_threshold),
        min_plays: Number(settings.min_plays),
        min_votes: Number(settings.min_votes),
      }});
      toast.success("Settings saved");
    } catch (e: any) { toast.error(e?.message); }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {(["pending", "approved", "kept", "rejected", "expired"] as const).map((k) => (
          <div key={k} className="rounded-xl border border-border bg-card p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground capitalize">{k}</div>
            <div className="font-display text-2xl mt-1 text-gold">{counts[k] ?? 0}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card/40 p-5">
        <div className="flex items-center gap-2 mb-3">
          <SettingsIcon className="h-4 w-4 text-gold" />
          <h3 className="font-semibold">Survival Thresholds</h3>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <div className="text-xs text-muted-foreground mb-1">Top % threshold</div>
            <input type="number" value={settings.top_percent_threshold ?? 20}
              onChange={(e) => setSettings({ ...settings, top_percent_threshold: e.target.value })}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <div className="text-xs text-muted-foreground mb-1">Min plays</div>
            <input type="number" value={settings.min_plays ?? 50}
              onChange={(e) => setSettings({ ...settings, min_plays: e.target.value })}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
          </label>
          <label className="block">
            <div className="text-xs text-muted-foreground mb-1">Min votes</div>
            <input type="number" value={settings.min_votes ?? 20}
              onChange={(e) => setSettings({ ...settings, min_votes: e.target.value })}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
          </label>
        </div>
        <button onClick={saveSettings} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-gold-foreground">
          <Save className="h-3.5 w-3.5" /> Save settings
        </button>
      </div>

      <SectionShell
        title="Snippets"
        subtitle={loading ? "Loading…" : `${filtered.length} ${filter} snippets`}
        toolbar={
          <div className="flex flex-wrap gap-1">
            {(["pending", "approved", "kept", "rejected", "expired", "all"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 text-xs rounded-md capitalize ${
                  filter === k ? "bg-gold text-gold-foreground font-semibold" : "text-muted-foreground hover:bg-card"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        }
      >
        <div className="divide-y divide-border">
          {filtered.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-muted-foreground">No snippets here.</div>
          )}
          {filtered.map((r) => (
            <div key={r.id} className="px-6 py-4 flex items-center gap-4">
              {r.photo_url ? (
                <img src={r.photo_url} alt="" className="h-12 w-12 rounded-md object-cover" />
              ) : (
                <div className="h-12 w-12 rounded-md bg-gradient-to-br from-gold/40 to-gold/10" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="font-semibold truncate">{r.track_title}</div>
                  <ReviewAgePill createdAt={r.created_at} status={r.status} />
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {r.artist_name} · {r.genre} · {r.play_count}▶ {r.vote_count}♥ · score {r.survival_score}
                </div>
                <audio src={r.mp3_url} controls className="mt-2 h-8 w-full max-w-xs" />
              </div>
              <div className="flex flex-wrap gap-1">
                {r.status === "pending" && (
                  <>
                    <button onClick={() => handleApprove(r, false)} className="rounded-md bg-emerald-500/15 text-emerald-400 px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button onClick={() => handleApprove(r, true)} className="rounded-md bg-gold/15 text-gold px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5" /> Top Artist
                    </button>
                    <button onClick={() => handleReject(r)} className="rounded-md bg-rose-500/15 text-rose-400 px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
                {(r.status === "approved" || r.status === "kept") && (
                  <>
                    <button onClick={() => handleToggleTop(r)} className={`rounded-md px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 ${r.is_top_artist ? "bg-gold text-gold-foreground" : "bg-gold/15 text-gold"}`}>
                      <Star className="h-3.5 w-3.5" /> {r.is_top_artist ? "Top" : "Make top"}
                    </button>
                    <button onClick={() => handleExtend(r)} className="rounded-md bg-card border border-border px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> +7d
                    </button>
                  </>
                )}
                <button onClick={() => handleDelete(r)} className="rounded-md bg-rose-500/15 text-rose-400 px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionShell>
    </div>
  );
}

/* ------------------------- Votes & Abuse Section ------------------------- */

function VotesSection() {
  const listFlags = useServerFn(adminListAbuseFlags);
  const markReviewed = useServerFn(adminMarkAbuseFlagReviewed);
  const grant = useServerFn(adminGrantVotes);
  const listArchive = useServerFn(adminListWeeklyArchive);

  const [flags, setFlags] = useState<any[]>([]);
  const [archive, setArchive] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [qty, setQty] = useState(1);
  const [granting, setGranting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [f, a] = await Promise.all([listFlags(), listArchive()]);
      setFlags(f);
      setArchive(a);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || qty < 1) return;
    setGranting(true);
    try {
      await grant({ data: { user_id: userId.trim(), qty } });
      toast.success(`Granted ${qty} vote(s)`);
      setUserId("");
      setQty(1);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    } finally {
      setGranting(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionShell
        title="Manual Vote Grant"
        subtitle="Credit votes to a member's wallet (e.g. refund or comp)."
      >
        <form onSubmit={handleGrant} className="flex flex-wrap items-end gap-3 p-4">
          <div className="flex-1 min-w-[260px]">
            <label className="text-xs text-muted-foreground">User ID</label>
            <input
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="uuid"
              className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="w-24">
            <label className="text-xs text-muted-foreground">Qty</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(parseInt(e.target.value || "1", 10))}
              className="mt-1 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={granting || !userId}
            className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-60"
          >
            {granting ? "Granting…" : "Grant votes"}
          </button>
        </form>
      </SectionShell>

      <SectionShell
        title="Abuse Flags"
        subtitle="Members flagged for excessive paid-vote activity."
      >
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading…</div>
        ) : flags.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">No flags. 🎉</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">User / IP</th>
                  <th className="px-4 py-3">Week</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {flags.map((f) => (
                  <tr key={f.id} className="border-b border-border/60">
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(f.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {f.user_id ?? f.voter_ip ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">{f.week_start}</td>
                    <td className="px-4 py-3 text-xs">{f.reason}</td>
                    <td className="px-4 py-3 text-xs">
                      <code className="text-[10px]">{JSON.stringify(f.details)}</code>
                    </td>
                    <td className="px-4 py-3">
                      {f.reviewed ? (
                        <span className="text-xs text-emerald-500">Reviewed</span>
                      ) : (
                        <span className="text-xs text-amber-500">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={async () => {
                          await markReviewed({ data: { id: f.id, reviewed: !f.reviewed } });
                          load();
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        {f.reviewed ? "Unmark" : "Mark reviewed"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionShell>

      <SectionShell
        title="Weekly Challenge Archive"
        subtitle="Past winners and revenue."
      >
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading…</div>
        ) : archive.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">No archived weeks yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Week</th>
                  <th className="px-4 py-3">Winner</th>
                  <th className="px-4 py-3">Winner votes</th>
                  <th className="px-4 py-3">Total votes</th>
                  <th className="px-4 py-3">Paid vote revenue</th>
                </tr>
              </thead>
              <tbody>
                {archive.map((w) => (
                  <tr key={w.id} className="border-b border-border/60">
                    <td className="px-4 py-3 text-xs">{w.week_start} → {w.week_end}</td>
                    <td className="px-4 py-3 inline-flex items-center gap-2">
                      <Trophy className="h-3.5 w-3.5 text-gold" />
                      {w.winner_artist_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">{w.winner_vote_count ?? 0}</td>
                    <td className="px-4 py-3 text-xs">{w.total_votes}</td>
                    <td className="px-4 py-3 text-xs">${((w.total_paid_vote_revenue_cents ?? 0) / 100).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionShell>
    </div>
  );
}
