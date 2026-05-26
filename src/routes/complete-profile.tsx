import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/complete-profile")({
  head: () => ({ meta: [{ title: "Complete Your Profile — Lakou Music" }] }),
  component: CompleteProfilePage,
});

const PROFILE_TYPES = [
  "Artist", "Producer", "Studio", "DJ", "Promoter", "Videographer",
  "Label", "Manager", "Photographer", "Distributor", "Songwriter",
  "Engineer", "Other",
];

function CompleteProfilePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [profileType, setProfileType] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [tags, setTags] = useState("");
  const [instagram, setInstagram] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    supabase
      .from("profiles")
      .select("profile_type,location,bio,tags,instagram,photo_url")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setProfileType(data.profile_type ?? "");
        setLocation(data.location ?? "");
        setBio(data.bio ?? "");
        setTags((data.tags ?? []).join(", "));
        setInstagram(data.instagram ?? "");
        setPhotoUrl(data.photo_url ?? "");
      });
  }, [user, loading, navigate]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      if (bio.length > 200) throw new Error("Bio must be 200 characters or fewer");
      const tagsArray = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20);

      const { error } = await supabase
        .from("profiles")
        .update({
          profile_type: profileType || null,
          location: location || null,
          bio: bio || null,
          tags: tagsArray,
          instagram: instagram || null,
          photo_url: photoUrl || null,
          profile_completed: Boolean(profileType && location),
        })
        .eq("user_id", user.id);
      if (error) throw error;
      toast.success("Profile saved");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message ?? "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) return null;

  return (
    <div className="container mx-auto max-w-2xl px-4 py-16">
      <div className="text-xs uppercase tracking-[0.25em] text-gold mb-3">Profile</div>
      <h1 className="font-display text-4xl">Complete your profile</h1>
      <p className="mt-3 text-muted-foreground text-sm">
        Profile and location are required to appear in the Network directory. Everything else is optional.
      </p>

      <form onSubmit={save} className="mt-8 space-y-5">
        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Profile type</label>
          <select
            value={profileType}
            onChange={(e) => setProfileType(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          >
            <option value="">Select…</option>
            {PROFILE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Location (city, country)</label>
          <input
            type="text"
            placeholder="Port-au-Prince, Haiti"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Short bio <span className="normal-case text-muted-foreground/70">({bio.length}/200)</span>
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={200}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Skills / tags (comma separated)</label>
          <input
            type="text"
            placeholder="afrobeats, mixing, vocals"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Instagram handle</label>
          <input
            type="text"
            placeholder="@yourhandle"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Profile photo URL</label>
          <input
            type="url"
            placeholder="https://…"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-3 text-sm"
          />
          <p className="mt-1 text-xs text-muted-foreground">Paste a link for now — direct upload coming soon.</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-gold px-5 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
      </form>
    </div>
  );
}
