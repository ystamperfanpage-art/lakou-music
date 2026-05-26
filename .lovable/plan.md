# Eventbrite-style Event Flow Rebuild

This is a very large scope (wizard + ticketing + public page + host dashboard + listings + emails + scanner). I'll deliver it in phases so each phase ships working, not as one mega-PR that risks breaking the working `/events` flow already in production.

Before I start, I need one decision from you on scope ordering, then I'll execute without further questions.

---

## What already exists (reusing, not rebuilding)

- `EventPostingForm` (single-page form), `PostEventFlow` (paywall modal), `submitEvent` server fn
- `EventTicketingEditor`, `TicketBuyModal`, `tickets.functions.ts`, ticket QR + email + `/scan/$eventId` route
- `events.$eventId.tsx` public page, `/events` listing, `host.$eventId.tsx` dashboard
- Lovable Cloud Stripe (embedded checkout + webhook at `/api/public/payments/webhook`) — credits `event_post` purchases and ticket sales already work
- `event-flyers` storage bucket, `event_posting_fee`/`event_post_*_extra_one` prices

Most of what you described in steps 4 (tickets), the ticket checkout flow, the email, the scanner, the listings filters, and the host dashboard **already exists** and works. The real gap is the **6-step wizard UI** replacing the single-page form, plus polish on the public page and listings.

I'll reuse all backend infrastructure (server fns, webhook, DB schema, prices) and only build new UI on top.

---

## Phase 1 — Wizard (the core ask)

New full-page route `/create-event` with 6 steps, dark+gold, progress bar, fade transitions, mobile-optimized.

- Replace `PostEventFlow`'s form stage with navigation to `/create-event` (paywall stays as a pre-step)
- New `src/routes/create-event.tsx` — wizard shell with progress bar, Next/Back/Save Draft
- New `src/components/event-wizard/` — one component per step:
  - `Step1BasicInfo.tsx` — name, category dropdown (10 options), flyer upload with drag-drop + live preview
  - `Step2DateTime.tsx` — single/recurring toggle, date/time/timezone, formatted preview
  - `Step3Location.tsx` — In Person / Online / TBA cards, Google Maps embed for address preview (uses existing `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY` if Maps connector exists, otherwise static address)
  - `Step4Tickets.tsx` — Free/Paid/Donation cards, tier builder (reuses `EventTicketingEditor` logic), fee comparison banner, live revenue calculator, absorb-fees toggle
  - `Step5Details.tsx` — rich-ish description (textarea w/ char counter — true rich text needs a heavy editor dep; flagged below), tags multi-select, performers, additional images, FAQ, contact email, external link
  - `Step6Publish.tsx` — preview card + summary + terms + dynamic submit button (free vs $50/$25/$15 paid via existing checkout)
- Draft persistence: `localStorage` keyed by user id (server-side draft table is a future enhancement; flagged)
- Recurring events: UI only in Phase 1 — backend stores them as single events with a `recurrence` JSON note. True multi-instance creation flagged for later.
- Success screen with checkmark animation and 3 action cards

Server changes (small):
- Extend `submitEvent` validator to accept new fields: `category`, `tags[]`, `performers[]`, `additional_images[]`, `faqs[]`, `external_link`, `contact_email`, `location_type`, `online_url`, `address_visibility`
- Migration to add these columns to `events` table (nullable)

## Phase 2 — Ticketing polish (mostly already done)

- Fee comparison banner on Step 4 ✓ (new)
- Live revenue calculator ✓ (new, client-only)
- Stripe Connect onboarding for host payouts — **flagged**: this is a separate large workstream (Stripe Connect Express accounts + onboarding link + payout schedule). Current platform pays hosts manually via the admin payouts page. If you want true Connect, that's a Phase 2.5.
- Absorb fees toggle — add `absorb_fees` boolean to `event_ticket_tiers` if not present; thread through to checkout total

## Phase 3 — Public event page polish

- Reuse `events.$eventId.tsx`, add: hero with gradient + date badge, sticky right-column ticket box on desktop, Google Maps embed, performer cards, photo gallery strip, FAQ accordion, share buttons (Instagram Story card generator flagged as canvas-rendered image), hosted-by card, low-stock + sold-out + pre-sale + waitlist states

## Phase 4 — Listings polish

- `/events` page: featured section (top 2-3 by sales), filter bar (category, city, date range, price range), sort dropdown, low-stock orange indicator

## Phase 5 — Host dashboard polish

- Already exists at `host.$eventId.tsx`. Add: revenue stats row, attendee CSV export, search, manual check-in button, promo asset downloads (flyer + IG story card)

---

## Flagged items (call out now to avoid mid-build surprises)

1. **Stripe Connect** for host payouts — large separate workstream. Current admin-managed payouts keep working.
2. **True rich text editor** — I'll use a styled textarea with markdown support in Phase 1; a real WYSIWYG (tiptap) is a future add if you want.
3. **Recurring events** — UI in Phase 1, multi-instance generation deferred.
4. **Google Maps embed** — needs the Maps connector. If not connected, I'll show a "Connect Google Maps" placeholder and fall back to text address. Tell me if I should connect it.
5. **Instagram Story card generator** — client-side canvas render; will work but isn't pixel-perfect IG-ready.
6. **Server-side drafts** — Phase 1 uses localStorage. Cross-device drafts deferred.

---

## Question before I start

**Should I deliver Phase 1 (the wizard) only in this turn, or attempt Phases 1+3+4 (wizard + public page polish + listings polish)?**

Phase 1 alone is ~10 new files and 1 migration — focused, testable, ships clean.
Phases 1+3+4 is ~20 new/edited files — more visible impact but longer turn with more surface area for bugs.

Phase 2.5 (Stripe Connect) and Phase 5 polish are best as separate follow-ups regardless.