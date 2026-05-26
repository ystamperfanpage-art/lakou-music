import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/advertise")({
  component: AdvertisePage,
  head: () => ({
    meta: [
      { title: "Advertise — Lakou Music" },
      { name: "description", content: "Reach Haiti's professional music community. Advertise on Lakou Music." },
    ],
  }),
});

function AdvertisePage() {
  return (
    <section className="container mx-auto px-4 py-20 max-w-3xl">
      <div className="text-xs uppercase tracking-[0.25em] text-gold mb-4">Advertise</div>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
        Reach the Haitian music industry
      </h1>
      <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
        Lakou Music connects artists, producers, studios, labels and every professional building the
        sound of Haiti. Place your brand in front of a focused, hard-to-reach audience.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border/60 p-6">
          <div className="text-sm uppercase tracking-wider text-gold">Directory placement</div>
          <p className="mt-2 text-sm text-muted-foreground">
            Featured slots inside the Network directory and category pages.
          </p>
        </div>
        <div className="rounded-xl border border-border/60 p-6">
          <div className="text-sm uppercase tracking-wider text-gold">Newsletter sponsor</div>
          <p className="mt-2 text-sm text-muted-foreground">
            Sponsor our weekly drop to thousands of industry professionals.
          </p>
        </div>
        <div className="rounded-xl border border-border/60 p-6">
          <div className="text-sm uppercase tracking-wider text-gold">Academy pre-roll</div>
          <p className="mt-2 text-sm text-muted-foreground">
            Brand integrations across Academy episodes and interviews.
          </p>
        </div>
        <div className="rounded-xl border border-border/60 p-6">
          <div className="text-sm uppercase tracking-wider text-gold">Event partnerships</div>
          <p className="mt-2 text-sm text-muted-foreground">
            Co-present showcases, panels and live experiences.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          to="/contact"
          className="inline-flex items-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          Request media kit
        </Link>
        <Link
          to="/pricing"
          className="inline-flex items-center rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-accent"
        >
          See pricing
        </Link>
      </div>
    </section>
  );
}
