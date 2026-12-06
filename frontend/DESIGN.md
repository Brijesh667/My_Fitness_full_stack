# FitZone — Design Decisions

## Direction

Mobile-first fitness app for journeys (weight loss, weight gain, gym, maintain). Dark, calm, premium gym-floor aesthetic. One accent: FitZone red `#e11d2e`; cream text `#f7f2e8`; near-black surfaces `#060607` / `#0a0a0c`. Display font: Barlow Condensed (bold/italic). Body: system sans.

## Non-negotiables

- **No text chips or pills anywhere.** Use radio cards, segmented buttons, steppers, dropdowns, card lists, plain text labels.
- 360px mobile base; big tap targets (min 44px); bottom navigation on mobile, top/side navigation on desktop.
- Desktop is richer: side-by-side panels, bigger charts.
- Every AI-generated number carries citations; safety copy is always visible.
- Components come from StashUI where a matching component exists. Do not hand-build a twin.

## StashUI picks

| Need | Pick | Why |
|---|---|---|
| Site header / nav | existing `resizable-navbar` | already installed and matches dark shell |
| Hero / landing | StashUI hero + feature-section + cta-section + footer | catalogue blocks, less custom code |
| Auth form | StashUI auth-form block | one clean form card, mobile-first |
| Journey selection | StashUI radio-group / onboarding | card-based selection, no chips |
| Wizard steps | StashUI stepper + tabs | progress without pills |
| Dashboard stats | StashUI stat-card / dashboard block | consistent metric cards |
| Charts | StashUI chart blocks | Recharts-based, dark theme |
| Empty states | StashUI empty-state | shared catalogue component |
| Sheets/dialogs | existing `responsive-sheet` (Vaul) | already installed |
| Buttons/inputs/selects | existing shadcn-style primitives | already installed, keep consistency |

## Tokens

Use the existing CSS variables in `frontend/src/styles/index.css`. Red accent `#e11d2e`, cream `#f7f2e8`, card `#0a0a0c`, muted text `rgba(247,242,232,0.45)`. Radius 16px for cards, 999px only for primary action buttons (not chips).
