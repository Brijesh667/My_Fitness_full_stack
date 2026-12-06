# Frontend_file2 — Landing Page

**Order: F2**
**Goal:** Complete public landing page (tum khud content tweak kar sakte ho — structure + slots hum banate hain). Existing landing ko journey-vision ke hisaab se rebuild karo.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/features/landing/LandingPage.tsx` | rebuild (sections neeche) |
| `frontend/src/features/landing/FeatureSection.tsx`, `HowItWorksSection.tsx`, `CtaSection.tsx` | adapt (ya new sections) |
| `frontend/src/components/marketing/*` | reuse navbar/footer |
| `frontend/src/components/ui/card-hover-effect.tsx` | reuse cards (chips nahi) |
| `frontend/src/app/router.tsx` | `/` wahi |

## 1. Sections (top to bottom)

1. **Navbar** (existing MarketingNavbar): Logo · Journeys · Features · How it works · Login · **Start Now** (→ `/signup`; logged-in → `/dashboard`).
2. **Hero** — headline ("Stronger Than Yesterday" / journey-focused tagline), subtext, CTA, phone mockup (`public/landing.webp` reuse ya naya screenshot). Mobile: stacked center; Desktop: text left + image right.
3. **Journeys strip** — 4 bade cards (Weight Loss, Weight Gain, Gym, Maintain) with icon + 1-line + arrow → click = `/signup`. **Cards, chips nahi.**
4. **Features** — 6 hover-cards: Personal plan, Calorie target, Meal-wise split, Diet tracking (timestamps), Workouts + steps, Weekly progress & AI suggestions.
5. **How it works** — 3 steps: 1) Choose journey → 2) Get your plan (RAG-grounded) → 3) Track daily (diet + workouts + steps).
6. **Safety / trust strip** — "Suggestions backed by WHO, ICMR-NIN, FAO, ACSM guidelines. Informational only — not medical advice." (small print + citations note).
7. **CTA section** (existing) — Start now.
8. **Footer** (existing MarketingFooter: contact/GitHub/LinkedIn).

## 2. Copy/structure notes

- Har section ka heading + description prop me rakho (`SECTIONS` const) taaki tum easily edit kar sako.
- Images: existing `landing.webp/png`, `landing1.webp/png` reuse; phone mockup missing ho to simple gradient card placeholder (agent ko instruct: screenshot asset baad me replace ho sakta hai).
- CTA behavior: `useMe()` se logged-in check (existing pattern).

## 3. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | Playwright: `/` open, hero + 4 journey cards visible (mobile 390px) | Visible |
| 3 | Journey card click → `/signup` | URL |
| 4 | Logged-in user par Start Now → `/dashboard` | URL |
| 5 | Navbar anchor links scroll (Journeys/Features/How it works) | Scroll |
| 6 | Desktop viewport: hero 2-column | Manual QA |
| 7 | Koi pill/chip class nahi | Manual QA |

## 4. Acceptance criteria

- [ ] Landing complete, mobile-first, desktop rich.
- [ ] Copy slots easily editable (const object).
- [ ] typecheck/lint/build green.
