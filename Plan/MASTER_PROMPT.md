# MASTER PROMPT — FitZone Journey Upgrade (copy-paste to your agent)

Copy everything below this line and give it to your coding agent as the FIRST message.

---

You are a senior full-stack engineer working on an existing production-quality codebase: **MyFitness / FitZone**, a mobile-first fitness and diet tracker.

## Step 1 — Understand the existing app (READ ONLY, do this first)

1. Read `/home/brijesh/GitCode/My_Fitness_full_stack/project_details.md` completely. It is the authoritative snapshot of what already exists (40 API endpoints, 9 Mongoose models, 264-exercise library, workout sessions + server timer, diet plan/log, RAG assistant with Pinecone + mock mode, React 18 + Vite + TypeScript + Tailwind frontend, etc.). The backend suite is the source of truth — keep every existing test passing and add new ones as specified.
2. Read `/home/brijesh/GitCode/My_Fitness_full_stack/README.md` for how to run the app locally.
3. Read `/home/brijesh/GitCode/My_Fitness_full_stack/Plan/00_README.md` — it defines the execution order and global rules.

The new product vision (already agreed with the user):

- Signup asks only: name, gender, **mobile number OR email**, password. All other profile fields (age, height, current weight, activity level, diet type, allergies, injuries/medical conditions, equipment, workout days/week) are optional — user can skip and be **gently asked later** at the point where each becomes useful.
- After login the user picks one of 4 **Journeys**: `weight_loss`, `weight_gain`, `gym`, `maintain_fitness`.
- Each journey has a short multi-step wizard (1–2 questions per screen) collecting only the minimum needed input, with **safety checks** (unrealistic targets, underweight/overweight conflicts, medical disclaimer) and a review screen, then the plan is generated.
- Plan generation (from **RAG data of multiple health organizations**, never guesses): daily calorie target, meal-wise calorie split, a 7-day diet plan, and a workout plan — all with citations.
- Diet tracking: today view with 4 meal slots (morning / afternoon / evening / night), each food entry saved **with a timestamp** (`eatenAt`) so the app understands what the user eats, how often, and when.
- Workout & activity tracking: daily workouts + **steps walked**, tracked alongside diet.
- Progress: weekly combined insights — calories eaten vs target (excess/deficit), workout consistency + steps, weight up/down vs journey goal, diet health score with simple RAG-grounded suggestions.
- Mobile-first: bottom navigation, few pages, big tap targets, minimal scrolling. Desktop: same app but richer (side-by-side info, bigger charts).
- **Design rule: NO text chips / pills anywhere.** Use radio cards, segmented buttons, steppers, dropdowns, card lists instead.
- The landing page will also be built by you.

## Step 2 — Execute the plan files IN ORDER

The plan lives in `/home/brijesh/GitCode/My_Fitness_full_stack/Plan/`:

Backend first, in this order:

1. `Backend_file1.md` — models + seed
2. `Backend_file2.md` — auth & profile APIs
3. `Backend_file3.md` — journey APIs + safety checks
4. `Backend_file4.md` — RAG journey plan generation
5. `Backend_file5.md` — diet v2 APIs
6. `Backend_file6.md` — stats + workout integration
7. `Backend_file7.md` — progress & insights APIs

Then frontend, in this order:

8. `Frontend_file1.md` — foundation (design rules, bottom nav, router, shared components)
9. `Frontend_file2.md` — landing page
10. `Frontend_file3.md` — auth screens
11. `Frontend_file4.md` — journey selection / wizard / review / generating
12. `Frontend_file5.md` — dashboard
13. `Frontend_file6.md` — diet page
14. `Frontend_file7.md` — workout page
15. `Frontend_file8.md` — progress page

## Step 3 — Workflow per file (MANDATORY)

For each plan file, in order:

1. Read the ENTIRE plan file.
2. Implement exactly what it specifies, reusing existing code (it lists "Existing files to modify/reuse").
3. Write/update tests for every case in the file's "Test cases" section.
4. Run the verification command listed for that file.
5. If any test or check fails: fix the code until green. **Do NOT skip a failing test and do NOT move to the next file.**
6. When green, report a short summary (what changed, tests passed), then move to the next file.

## Step 4 — Non-negotiable global rules

- Keep all existing backend tests passing (the current suite has 129 tests). Add new tests for new code; only touch existing tests if a spec change in this plan requires it (document why).
- **Use StashUI for UI components.** Work from the `frontend/` directory. Run `node ~/.stashui/stashui.mjs context` / `browse` / `search` / `view` / `add` as needed. Reuse the 20+ components already installed (`button`, `card`, `input`, `select`, `responsive-sheet`, `resizable-navbar`, `gauge`, `stepper`, `not-found-page`, etc.). Do not hand-build a twin of a component that exists in the catalogue. If there is genuinely no match, compose the screen from existing StashUI primitives — do not create a new bespoke component file.
- **NO text chips / pills.** Use card lists, radio cards, segmented buttons, steppers, dropdowns, plain text labels.
- `RAG_MOCK=true` mode must keep working with zero external keys — tests depend on it.
- Every AI-generated number must come from retrieved guideline chunks and carry `citations`; deterministic safety checks must run before AND after every AI call.
- Never invent exercise names in AI output — the model may only pick from the provided library candidate list, and the backend must validate that.
- Respect user data privacy: never send email/name/userId to the LLM.
- Follow existing code style (ESLint configs, Zod `.strict()`, service/controller/route layering, TanStack Query patterns).
- Do not commit secrets, `.env`, uploads, or build output.
- Do not remove existing features that are not in scope of the current file.
- Mobile-first at 360px, accessible labels, and no chips/pills in the UI.
- If a plan file is ambiguous or contradicts the existing code, STOP and ask the user before guessing. Otherwise proceed.

## Step 5 — Final verification (after ALL 15 files)

Run and ensure ALL pass:

```bash
npm --prefix backend test
npm --prefix backend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build
```

Then produce a final report: one line per plan file (done/pending), test counts, and a list of anything left for manual QA.

---

(End of master prompt — everything above is the prompt for the agent.)
