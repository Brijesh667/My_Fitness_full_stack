# FitZone Journey Upgrade — Execution Plan (INDEX)

> Folder: `/My_Fitness_full_stack/Plan/`
> Purpose: Agent-ready implementation plan. Har file ek independent unit hai jisme **implementation spec + test cases + acceptance criteria** diye gaye hain.
> Reference: `../project_details.md` (current app ka full snapshot) — agent ko pehle yeh padhna chahiye.

## Execution Order (IMPORTANT — isi sequence me execute karo)

Backend pehle (data + API ready), phir frontend (screens + integration). Har file ke baad uske tests pass karo, tabhi next file start karo.

| # | File | Kya deliver karta hai | Verify command |
|---|---|---|---|
| B1 | `Backend_file1.md` | Models v2 (User, Journey, DailyStat, DietPlan/DietLog slots, Exercise metadata) + seed update | `npm --prefix backend test` |
| B2 | `Backend_file2.md` | Auth v2 (gender, email/phone, identifier login) + Profile + `/profile/completion` nudge API | `npm --prefix backend test` |
| B3 | `Backend_file3.md` | Journey endpoints + deterministic safety checks (weight/BMI/pace/medical rules) | `npm --prefix backend test` |
| B4 | `Backend_file4.md` | RAG journey plan generation (calories, meal split, diet plan, workout plan, citations) + mock provider | `npm --prefix backend test` |
| B5 | `Backend_file5.md` | Diet v2 (4 slots, timestamped entries, totals, balance) | `npm --prefix backend test` |
| B6 | `Backend_file6.md` | Stats (steps/weight) + journey workout plan → WeeklyPlan/session integration | `npm --prefix backend test` |
| B7 | `Backend_file7.md` | Weekly combined progress + diet-health score + RAG suggestions | `npm --prefix backend test` |
| F1 | `Frontend_file1.md` | Foundation: design rules (NO chips), bottom nav, router, shared components, types | `npm --prefix frontend run typecheck` |
| F2 | `Frontend_file2.md` | Landing page (full) | typecheck/lint/build |
| F3 | `Frontend_file3.md` | Auth screens: signup v2 (2-step + skip), login (identifier), nudge cards | typecheck/lint/build |
| F4 | `Frontend_file4.md` | Journey selection → wizard → review → generating screens | typecheck/lint/build |
| F5 | `Frontend_file5.md` | Dashboard (journey banner, calories ring, steps, workout, AI suggestion, nudges) | typecheck/lint/build |
| F6 | `Frontend_file6.md` | Diet page (Today + 4 slots + timestamped entries + balance) | typecheck/lint/build |
| F7 | `Frontend_file7.md` | Workout page (steps card, session flow, week strip) | typecheck/lint/build |
| F8 | `Frontend_file8.md` | Progress page (weekly combined + diet health + suggestions) | typecheck/lint/build |

Final full verification (sab files ke baad):

```bash
npm --prefix backend test
npm --prefix backend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Global Rules (har file me apply)

1. **Existing tests kabhi break nahi hone chahiye** — abhi backend suite green hai (implementation ke saath 129 tests). Naya code ke saath naye tests, purane ko bina wajah change mat karo.
2. **NO TEXT CHIPS** — koi pill/chip UI nahi. Selection ke liye sirf: radio-cards, segmented buttons, steppers, dropdowns, card lists.
3. **StashUI components use karo** — `frontend/` me `node ~/.stashui/stashui.mjs browse/search/view/add` se best-fit component choose karo; existing installed components reuse karo; khud ka twin mat banao.
3. **Mobile-first** — 360px base; desktop par richer 2-column layouts aur bade charts.
4. **RAG grounding** — AI ke saare numbers retrieved chunks se cite hone chahiye (`citations`), kabhi guess nahi.
5. **Deterministic safety checks** — AI call se pehle AND baad me, server-side, always.
6. **Mock mode** — `RAG_MOCK=true` par bina kisi key ke poora flow chalna chahiye (tests isi par chalte hain).
7. Existing code reuse karo (auth, sessions, RAG pipeline, rate limits, UI kit) — scratch se dobara mat likho.
8. Har file ke "Test cases" section me diye gaye cases implement karo, unke output table me diye gaye expected results ke match hone chahiye.

## Notes

- `Plan/` folder git-ignored hai (`.gitignore` me `/Plan/` aur `*.md` rules hain) — yeh local/internal plan hai, commit nahi hoga. Files disk par hain, agent read kar sakta hai.
- `MASTER_PROMPT.md` me copy-paste prompt hai — agent ko woh de do, agent khud is sequence me execute karega.
