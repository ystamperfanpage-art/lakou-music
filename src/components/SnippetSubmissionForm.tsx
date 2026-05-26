import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  submitSnippet,
  SNIPPET_GENRES,
  SNIPPET_MOODS,
  SNIPPET_LOOKING_FOR,
} from "@/lib/snippets.functions";
import { Music, Upload, Check } from "lucide-react";

async function getMp3Duration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(audio.duration);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read audio metadata"));
    };
    audio.src = url;
  });
}

export function SnippetSubmissionForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const { user } = useAuth();
  const submit = useServerFn(submitSnippet);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const [artistName, setArtistName] = useState(user?.user_metadata?.full_name || "");
  const [trackTitle, setTrackTitle] = useState("");
  const [genre, setGenre] = useState<(typeof SNIPPET_GENRES)[number]>("Kompa");
  const [moods, setMoods] = useState<string[]>([]);
  const [looking, setLooking] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [terms, setTerms] = useState(false);

  const [mp3, setMp3] = useState<{ url: string; path: string; duration: number } | null>(null);
  const [photo, setPhoto] = useState<{ url: string; path: string } | null>(null);
  const [uploadingMp3, setUploadingMp3] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const toggle = (set: React.Dispatch<React.SetStateAction<string[]>>, value: string, max: number) => {
    set((prev) => {
      if (prev.includes(value)) return prev.filter((v) => v !== value);
      if (prev.length >= max) return prev;
      return [...prev, value];
    });
  };

  const onMp3 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.type !== "audio/mpeg" && !file.name.toLowerCase().endsWith(".mp3")) {
      toast.error("MP3 only");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("MP3 must be under 5MB");
      return;
    }
    setUploadingMp3(true);
    try {
      const duration = await getMp3Duration(file);
      if (duration < 15 || duration > 30) {
        toast.error("Your snippet must be between 15 and 30 seconds. Trim your track and try again.");
        setUploadingMp3(false);
        return;
      }
      const path = `${user.id}/${Date.now()}.mp3`;
      const { error } = await supabase.storage.from("snippet-audio").upload(path, file, { contentType: "audio/mpeg" });
      if (error) throw error;
      const { data } = supabase.storage.from("snippet-audio").getPublicUrl(path);
      setMp3({ url: data.publicUrl, path, duration });
      toast.success(`Snippet uploaded (${Math.round(duration)}s)`);
    } catch (err: any) {
      toast.error("Upload failed", { description: err.message });
    } finally {
      setUploadingMp3(false);
    }
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("JPG or PNG only");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Photo must be under 2MB");
      return;
    }
    setUploadingPhoto(true);
    try {
      const ext = file.type === "image/png" ? "png" : "jpg";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("snippet-photos").upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("snippet-photos").getPublicUrl(path);
      setPhoto({ url: data.publicUrl, path });
      toast.success("Photo uploaded");
    } catch (err: any) {
      toast.error("Upload failed", { description: err.message });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mp3) return toast.error("Upload your MP3 snippet first");
    if (!terms) return toast.error("You must agree to the rights confirmation");
    if (!artistName.trim() || !trackTitle.trim()) return toast.error("Artist name and track title required");

    setBusy(true);
    try {
      await submit({
        data: {
          artistName: artistName.trim(),
          trackTitle: trackTitle.trim(),
          genre,
          moodTags: moods as any,
          lookingFor: looking as any,
          bioLine: bio.trim(),
          location: location.trim(),
          mp3Url: mp3.url,
          mp3Path: mp3.path,
          photoUrl: photo?.url ?? null,
          photoPath: photo?.path ?? null,
          durationSeconds: mp3.duration,
        },
      });
      setDone(true);
      onSubmitted?.();
    } catch (err: any) {
      toast.error("Submission failed", { description: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-gold/30 bg-gold/5 p-8 text-center">
        <Check className="mx-auto h-10 w-10 text-gold mb-3" />
        <h3 className="font-display text-2xl text-gold mb-2">Submitted for review</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Your snippet has been submitted for review. Once approved it will appear on the Discovery page and be heard
          by labels, managers, promoters and producers across the network.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-3">
        <Music className="h-6 w-6 text-gold" />
        <h3 className="font-display text-2xl">Submit your 30-second snippet</h3>
      </div>

      <Field label="Upload MP3 (15–30 seconds, max 5MB)">
        <input
          type="file"
          accept="audio/mpeg,.mp3"
          onChange={onMp3}
          disabled={uploadingMp3}
          className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-sm file:font-semibold file:text-gold-foreground hover:file:opacity-90"
        />
        {mp3 && <p className="mt-2 text-xs text-gold">✓ {Math.round(mp3.duration)}s uploaded</p>}
      </Field>

      <Field label="Artist Name">
        <Input value={artistName} onChange={(e) => setArtistName(e.target.value)} maxLength={80} required />
      </Field>

      <Field label="Track Title">
        <Input value={trackTitle} onChange={(e) => setTrackTitle(e.target.value)} maxLength={120} required />
      </Field>

      <Field label="Genre">
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value as any)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {SNIPPET_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </Field>

      <Field label="Mood Tags (pick any that fit)">
        <ChipGroup options={[...SNIPPET_MOODS]} selected={moods} onToggle={(v) => toggle(setMoods, v, 8)} />
      </Field>

      <Field label="What are you looking for?">
        <ChipGroup options={[...SNIPPET_LOOKING_FOR]} selected={looking} onToggle={(v) => toggle(setLooking, v, 6)} />
      </Field>

      <Field label="Short bio line (max 100 characters)">
        <Input value={bio} onChange={(e) => setBio(e.target.value)} maxLength={100} />
      </Field>

      <Field label="Location (city, country)">
        <Input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} placeholder="Port-au-Prince, Haiti" />
      </Field>

      <Field label="Profile Photo (JPG/PNG, max 2MB)">
        <input
          type="file"
          accept="image/jpeg,image/png"
          onChange={onPhoto}
          disabled={uploadingPhoto}
          className="block w-full text-sm file:mr-4 file:rounded-full file:border file:border-gold/40 file:bg-transparent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-gold hover:file:bg-gold/10"
        />
        {photo && <img src={photo.url} alt="" className="mt-2 h-16 w-16 rounded-lg object-cover" />}
      </Field>

      <label className="flex items-start gap-3 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={terms}
          onChange={(e) => setTerms(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[#C8972A]"
        />
        <span>
          I confirm I own all rights to this track and give Lakou Music permission to stream it on this platform for
          promotional purposes only. I retain full ownership at all times and can request removal at any time.
        </span>
      </label>

      <button
        type="submit"
        disabled={busy || uploadingMp3 || uploadingPhoto}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-gold-foreground hover:opacity-90 disabled:opacity-50"
      >
        <Upload className="h-4 w-4" /> {busy ? "Submitting…" : "Submit My Snippet for Review"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />;
}

function ChipGroup({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = selected.includes(o);
        return (
          <button
            type="button"
            key={o}
            onClick={() => onToggle(o)}
            className={`rounded-full border px-3 py-1.5 text-xs transition ${
              active
                ? "border-gold bg-gold text-gold-foreground"
                : "border-border bg-background/40 text-muted-foreground hover:border-gold/40"
            }`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}
