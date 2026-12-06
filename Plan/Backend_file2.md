# Backend_file2 — Auth v2 (gender + email/phone) & Profile + Nudge API

**Order: B2 (B1 ke baad)**
**Goal:** Signup sirf minimum input (name, gender, mobile OR email, password); login identifier (email ya phone) se; profile ke optional fields + "completion" nudge endpoint.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `backend/src/validators/auth.js` | signup v2 + login identifier schema |
| `backend/src/services/authService.js` | signup/login — phone/email lookup |
| `backend/src/controllers/authController.js` | minor (cookie wahi) |
| `backend/src/validators/profile.js` | B1 me jo fields add hue unke rules |
| `backend/src/services/profileService.js` | naye fields clean/merge |
| `backend/src/routes/profile.js` | naya `GET /profile/completion` |
| `backend/src/controllers/profileController.js` | completion handler |
| `backend/src/services/rateLimitService.js` etc. | unchanged |

## 1. Signup v2

Request body:

```json
{
  "name": "Rahul",
  "gender": "male",
  "email": "rahul@example.com",   // optional
  "phone": "+919876543210",       // optional
  "password": "Secure123"
}
```

Zod rules:

- `name`: trim 2–30 (existing)
- `gender`: enum `['male','female','other','prefer_not_to_say']` — **required**
- `email`: optional; trim, lowercase, email format, ≤100
- `phone`: optional; `^\+?[0-9][0-9\s-]{7,14}$` (8–15 digits); store normalised: `phone.replace(/[\s-]/g, '')`, `+` prefix rakho
- `password`: 8–64, letter + number (existing)
- `.superRefine`: `email` aur `phone` dono khali ho → error `"identifier"` (message: "Email ya mobile number do").
- Duplicate checks: email unique (existing), phone unique (sparse). Duplicate → `409 EMAIL_TAKEN` (same code, message "already in use").

Service changes (`authService.signup`):

- Existing user lookup: `User.findOne({ $or: [{ email }, { phone }] })` (jab bhi values di gayi hon).
- Baaki bcrypt/JWT cookie flow **unchanged** (B2 sirf input widen karta hai).

## 2. Login v2

Request body:

```json
{ "identifier": "rahul@example.com", "password": "..." }
// ya
{ "identifier": "+919876543210", "password": "..." }
```

- `identifier`: trim, min 1, max 100.
- Service: normalise phone-style input; lookup `email === normalized || phone === normalized`.
- Generic `401 INVALID_CREDENTIALS` same as before (enumeration na ho).
- `loginRateLimitService` ke pair key me email ki jagah **identifier** use karo (normalized) — existing behavior preserved, key naming consistent.

## 3. Profile extended fields

`PATCH /api/profile` — `profile` me naye optional fields (zod, B1 validators se):

| Field | Rule |
|---|---|
| `activityLevel` | enum ACTIVITY_LEVELS, nullable |
| `injuries` | string[] ≤10, each 1–30 chars, nullable |
| `medicalConditions` | string[] ≤10, each 1–30 chars, nullable |
| `equipment` | string[] subset of EQUIPMENT, ≤6, nullable |
| `workoutDaysPerWeek` | int 1–7, nullable |

Existing `cleanProfile` me arrays bhi clean karo (`[]` empty array → remove kar do).

## 4. Nudge endpoint — `GET /api/profile/completion`

Response:

```json
{
  "success": true,
  "data": {
    "completionPct": 60,
    "missing": [
      { "field": "heightCm", "label": "Height", "why": "Calorie target sahi calculate karne ke liye", "requiredFor": "plan" },
      { "field": "weightKg", "label": "Current weight", "why": "Weight journey ka base hai", "requiredFor": "journey" }
    ],
    "journey": { "type": null, "status": null }
  }
}
```

Algorithm (pure function, service me, testable):

1. `requiredForJourney(type)`:
   - `weight_loss` / `weight_gain`: `weightKg` (target wizard me liya jata hai, yahan profile wala current weight), `heightCm` (BMI check), `age`, `activityLevel`
   - `gym`: `equipment`, `workoutDaysPerWeek`, `injuries` (optional-but-asked), `activityLevel`
   - `maintain_fitness`: `activityLevel`, `heightCm`, `weightKg`
2. Common plan fields: `heightCm`, `age`, `activityLevel`, `weightKg`, `dietPreference`, `allergies`.
3. Missing = wo fields jo user ne abhi tak set nahi kiye, order me: journey-specific pehle, phir plan fields.
4. `completionPct` = round(filled / total * 100).
5. Frontend is list se ek-ek nudge card dikhayega (kabhi spam nahi — sirf dashboard + wizard review me).

## 5. Test cases — `backend/tests/auth-v2.test.js` + extend `backend/tests/profile.test.js`

| # | Test | Expected |
|---|---|---|
| 1 | Signup sirf phone (no email) | 201, user.phone set, cookie milta hai |
| 2 | Signup sirf email (no phone) | 201 |
| 3 | Signup dono khali | 400, error field `identifier` |
| 4 | Signup invalid phone (`abc`) | 400 |
| 5 | Signup duplicate phone | 409 EMAIL_TAKEN |
| 6 | Login `identifier` = phone | 200, cookie |
| 7 | Login `identifier` = email | 200 |
| 8 | Login unknown identifier | 401 INVALID_CREDENTIALS (message generic) |
| 9 | Profile patch `activityLevel: 'moderately_active'` | 200, public user me value |
| 10 | Profile patch `injuries` array save + empty array → removed | 200; `profile.injuries` undefined after `[]` patch |
| 11 | `GET /profile/completion` naye user (sirf name/gender) | missing me heightCm, age, activityLevel, weightKg hain; completionPct 0–99 |
| 12 | Completion after profile fill | missing khali (journey `null` ho to journey-specific skip), pct 100 |
| 13 | Completion with active `weight_loss` journey | missing me weightKg/heightCm zaroor hain |
| 14 | Existing auth tests (7) + rate limit tests | still green |
| 15 | Login rate limit pair key identifier-based | 5 fail → 429 (existing behavior) |

## 6. Acceptance criteria

- [ ] `npm --prefix backend test` green (existing + new).
- [ ] Signup/login ke purane tests bina change pass hain (email flow backward compatible).
- [ ] Phone/email dono normalize hoke store hote hain.
- [ ] `/profile/completion` frontend ke nudge cards ke liye ready hai.
