# Frontend_file4 — Journey Selection → Wizard → Review → Generating

**Order: F4**
**Goal:** Journey ka poora onboarding flow: 4 cards selection, per-journey multi-step wizard (1–2 questions/screen), safety review screen, aur AI generation with result preview.

## Existing files to modify/reuse

| File | Action |
|---|---|
| **Naya** `frontend/src/features/journey/api.ts` | `useJourneys`, `useJourneyCurrent`, `useCreateJourney`, `useGenerateJourney`, `useFinishJourney` |
| **Naya** `frontend/src/features/journey/JourneySelectionPage.tsx` | `/journey` |
| **Naya** `frontend/src/features/journey/JourneyStartPage.tsx` | `/journey/start` (wizard) |
| **Naya** `frontend/src/features/journey/JourneyReviewPage.tsx` | `/journey/review` |
| **Naya** `frontend/src/features/journey/JourneyGeneratingPage.tsx` | `/journey/generating` |
| **Naya** `frontend/src/lib/schemas/journey.ts` | client zod (mirror B3) |
| `frontend/src/components/ui/*` (F1) | Wizard, RadioCard, NumberStepper, SegmentedControl |
| `frontend/src/app/router.tsx` | routes (F1 me register hue) |
| `frontend/src/features/auth/api.ts` | `useProfileCompletion` reuse (review pe nudge) |

## 1. API hooks (`features/journey/api.ts`)

| Hook | Endpoint | Notes |
|---|---|---|
| `useJourneyCurrent()` | `GET /journeys/current` | `['journey-current']`, staleTime 5min; login ke baad redirect logic isse |
| `useCreateJourney()` | `POST /journeys` | onSuccess → cache set + navigate review |
| `useGenerateJourney()` | `POST /journeys/generate` | timeout 115s; onSuccess cache invalidation (`journey-current`, `diet-plan`, `plan`) |
| `useFinishJourney()` | `POST /journeys/:id/finish` | Profile/settings se |

## 2. JourneySelectionPage (`/journey`)

- Guard: `useJourneyCurrent` → active/draft journey exist → redirect `/dashboard`.
- Heading "Aaj kya target hai?" + 4 **bade cards** (icon, title, 1-line description, "Start →"). Cards full-width stacked mobile, 2×2 grid desktop.
- Data: `JOURNEY_LABELS`/`JOURNEY_DESCRIPTIONS` (F1).
- Click → sessionStorage ya navigate state me type → `/journey/start?type=weight_loss`.

## 3. JourneyStartPage — wizard (`/journey/start`)

- `Wizard` component (F1) with steps; har screen 1–2 questions.
- Per-type step config (exact — backend B3 mirror):

**weight_loss:** 1) Current weight (kg, stepper) → 2) Target weight (kg, stepper + live hint "safe: ~0.5–1% per week") → 3) Weekly pace (`RadioCard` list: Slow 0.25% · Moderate 0.5% · Aggressive 0.75% · Fast 1%) → 4) Activity level (optional, skip) → 5) Medical/injuries (optional, disclaimer text hamesha visible).

**weight_gain:** same as loss, pace step nahi (fixed moderate), wording "gain".

**gym:** 1) Main goal (`RadioCard`: Muscle gain / Strength / Recomposition) → 2) Workout days/week (`NumberStepper` 2–6) → 3) Equipment (toggle cards grid: Bodyweight, Dumbbells, Barbell, Machines, Resistance bands, Cardio) → 4) Injuries (optional) + disclaimer.

**maintain_fitness:** 1) Focus (`RadioCard`: General fitness / Steps-first / Stay active) → 2) Activity level → 3) Injuries (optional) + disclaimer.

- Har screen: Next (disabled jab required invalid), Back, Skip (jahan optional).
- Last step par "Review my plan" button → local state + `POST /journeys` (draft save) → success → `/journey/review`.

## 4. JourneyReviewPage (`/journey/review`)

- Summary cards: Journey type, har input (label + value rows — plain text, chips nahi), profile snapshot (kya use hoga), `warnings` list (server se), `disclaimers` (hamesha).
- `useProfileCompletion` → missing fields nudge card (F3 component): "Calorie target ke liye height add karo" → inline mini-form ya Profile link.
- Server blockers (422 `UNSAFE_JOURNEY_INPUTS`): red alert card me `blockers` list + suggested fix; user back kare ya journey switch.
- CTA: **"Generate my plan"** → `useGenerateJourney.mutate()` → navigate `/journey/generating`.

## 5. JourneyGeneratingPage (`/journey/generating`)

- Generating state: skeleton/progress message ("Guidelines se aapka plan ban raha hai…").
- Success → **Plan preview** (adopt flow ki tarah):
  - Daily targets (calories + macros + 4-slot split % — mini bar per slot)
  - Steps target + weekly workout days
  - 7-day diet preview (day tabs, slot list, items)
  - Workout preview (day tabs, focus + exercises with sets×reps)
  - Warnings / assumptions / citations list + disclaimer
  - **"Start my journey"** → `POST /journeys/:id` is draft already; yahan sirf confirm → navigate `/dashboard` (journey already `active` server par generate hone se).
- Error handling: 429 (daily limit + wait time), timeout, `AI_INVALID_OUTPUT`, `AI_SAFETY_BLOCKED`, fallback message (`JOURNEY_GENERATION_FALLBACK`).
- Note: generate ne server par hi plan save kiya hai; "Start" sirf UX confirm hai — koi extra API nahi (ya optional `PATCH` future me).

## 6. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | Journey selection: 4 cards visible mobile/desktop | Yes |
| 3 | Card click → `/journey/start?type=weight_loss` | URL |
| 4 | Wizard: loss me 3 required screens, Next disabled until valid | Manual QA |
| 5 | Pace `RadioCard` select | single select |
| 6 | Gym: equipment toggle cards multi-select | multi |
| 7 | Draft POST → review page with warnings/disclaimers | Visible |
| 8 | Server 422 (unrealistic target) | Blockers card + back |
| 9 | Generate (mock mode) → preview with citations + "Start my journey" | Visible |
| 10 | Start → `/dashboard` + journey active | URL |
| 11 | Generating error (timeout mock via network) | Friendly error, quota note |
| 12 | Playwright `e2e/journey.spec.ts` (naya): signup → select loss → wizard → review → generate → dashboard | green |

## 7. Acceptance criteria

- [ ] 4 journeys ka flow end-to-end (mock mode) working.
- [ ] Safety blockers user-friendly dikhte hain.
- [ ] typecheck/lint/build green; naya E2E green.
