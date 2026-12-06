# Frontend_file3 — Auth Screens (Signup v2, Login identifier, Nudge cards)

**Order: F3**
**Goal:** Signup minimum input (2-step, skip), login `identifier` (email ya phone), profile completion + nudge cards.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/features/auth/SignupPage.tsx` | v2 rebuild (2-step) |
| `frontend/src/features/auth/LoginPage.tsx` | identifier field |
| `frontend/src/lib/schemas/auth.ts` | signup v2 + login identifier zod |
| `frontend/src/features/auth/api.ts` | `useJourneys` add nahi (F4) — yahan `useProfileCompletion` hook |
| `frontend/src/features/profile/ProfilePage.tsx` | naye optional fields (activityLevel, injuries, medicalConditions, equipment, workoutDaysPerWeek) |
| `frontend/src/lib/schemas/profile.ts` | mirror backend |
| `frontend/src/components/ui/` | `RadioCard`, `NumberStepper`, `SegmentedControl`, `NudgeCard` (F1) |

## 1. Signup — 2 steps (one screen each, skip allowed)

**Step 1 (required):**
- Name (input)
- Gender (3 `RadioCard`s: Male / Female / Other)
- Contact: **Email ya Mobile** — do input fields, hint "koi ek zaroori hai"; live validation (zod superRefine mirror)
- Password (+ rules hint)

**Step 2 (optional — "Abhi skip karo" prominent):**
- Age (`NumberStepper` 13–100)
- Height cm, Current weight kg
- Activity level (`SegmentedControl`: Sedentary / Light / Moderate / Active / Very active)
- Diet type (SegmentedControl: Veg / Non-veg / Eggetarian / Vegan)
- Allergies (comma text input, existing pattern)
- Injuries / Medical conditions (2 text inputs, comma separated)
- Equipment (multi-select `RadioCard` toggle grid — **chips nahi**, toggle cards)
- Workout days/week (`NumberStepper` 1–7)

Flow: Step 1 submit → `POST /auth/signup` → success → Step 2 shown → submit/skip → `/journey`. (Step 2 save = `PATCH /profile`; skip = seedhar direct navigate.)
- Existing AuthLayout (split + benefits) reuse; right panel benefits text journey-based update.

## 2. Login

- Field label "Email or mobile number" → `identifier`.
- zod: min 1; server 401 generic message wahi.
- Post-login redirect: `/auth/me` ke baad → agar journey nahi (`/journeys/current` null) → `/journey`, warna `/dashboard`. (`useMe` + ek light `useJourneyCurrent` query.)

## 3. Nudge system (client)

- **Naya hook** `frontend/src/features/auth/api.ts` me: `useProfileCompletion()` → `GET /profile/completion` (staleTime 10 min).
- `NudgeCard` usage:
  - Dashboard (F5) + Journey review (F4): completion me `missing` non-empty ho to ek card — "Plan better banane ke liye 2 details add karo" → action opens Profile page (ya inline mini-form).
  - Ek waqt me sirf **1 nudge card** (pehla missing field).
- Nudge kabhi block nahi karta — hamesha dismiss.

## 4. Profile page additions

- Details form me add: activity level (SegmentedControl), injuries, medical conditions (comma inputs), equipment (toggle cards), workout days (stepper).
- Validation mirror backend (B2 rules).

## 5. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | Signup: sirf email | Step 2 dikhe; skip → `/journey` |
| 3 | Signup: dono khali + submit | Client error "Email ya mobile number do" (server error bhi same) |
| 4 | Signup: phone only valid | 201 → step 2 |
| 5 | Step 2 skip button | `/journey` + nudge card baad me |
| 6 | Step 2 fill + save | `PATCH /profile` success toast |
| 7 | Login with phone | 200 → journey ya dashboard |
| 8 | Login wrong creds | Generic error |
| 9 | Profile: equipment toggle cards select | Save hota hai |
| 10 | `useProfileCompletion` empty profile | NudgeCard visible (dashboard F5 me verify) |
| 11 | Playwright existing auth flow (update spec — ab signup 2-step hai) | green |

## 6. Acceptance criteria

- [ ] Signup minimum = 1 screen + optional second; skip bina kisi error ke.
- [ ] Login identifier email/phone dono support.
- [ ] Nudge engine client ready (F4/F5 consume karenge).
- [ ] typecheck/lint/build green.
