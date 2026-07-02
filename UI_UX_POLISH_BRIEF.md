# TableTennisApp — UI/UX Polish Brief

## Context

This is a working, feature-complete React Native + Expo app for table tennis players at FAST-NUCES Islamabad. It was built incrementally across many phases with Claude (Sonnet), and **every feature listed below already works end-to-end** — auth, live scoring, leaderboards, the works. This is not a build-from-scratch request.

**The ask is narrower and more specific: make the existing app _look and feel_ like a premium App Store product, without changing what it does.**

The bar here is high — this should end up looking and feeling like a real, polished, professionally-designed app: proper stat displays (not just numbers in boxes), proper visual hierarchy, proper attention to every screen, not just the ones that are easy to fix. Treat every screen as worth getting right, including the ones that feel like "plumbing" (settings, empty states, loading states) — those are exactly the screens that make an app feel either cheap or considered.

I'm attaching:

1. This codebase as a zip
2. Screenshots of several key screens as currently rendered on a real device — including Login, Signup (both steps), Home, the Live Scorekeeper, Profile, and Leaderboard. Auth screens are a new user's first impression of the app and deserve just as much attention as anything else, even though no functional changes are needed there.

Please actually look at the screenshots before forming opinions from the code alone — the JSX will tell you the structure, but the screenshots will tell you how it actually reads on a real phone screen (spacing, contrast, visual rhythm), which is the thing that actually needs fixing.

## Tech stack (so suggestions stay realistic)

- React Native + Expo (SDK 54), TypeScript, Expo Router (file-based)
- **NativeWind** (Tailwind for RN) — all styling is via `className`, not StyleSheet
- **React Native Reanimated** — already used for entrance animations, the confetti effect, and the point-type bottom sheet
- Supabase backend (not relevant to UI, but explains why some screens have loading states)
- No design system library (no Tamagui, no Gluestack, no shadcn-style component kit) — everything is hand-built with NativeWind classes

## Current design tokens (`tailwind.config.js`)

```js
colors: {
  background: '#09090B',
  card: '#18181B',
  primary: '#22C55E',   // green
  secondary: '#3B82F6', // blue
  accent: '#F97316',    // orange
  danger: '#EF4444',    // red
  muted: '#A1A1AA',
},
borderRadius: {
  card: '20px',
},
```

Dark mode only — there is no light theme, and adding one is explicitly **out of scope** for this pass (it was already considered and intentionally deferred — see "Out of scope" below).

## What exists today (feature inventory — don't rebuild any of this)

- **Auth**: email/password signup (2-step: required fields, then optional profile details), username-based login, forgot password
- **Profile**: avatar with crop, dominant hand, racket setup (readymade vs. custom blade+rubbers), editable later
- **Home dashboard**: animated stat cards (Elo, rank, win rate, streak), quick actions
- **Friends**: search, requests, accepted list
- **Play**: availability toggle, Quick Match starter, format picker (Bo1/Bo3/Bo5)
- **Live Scorekeeper**: large tap-to-score UI, server indicator, undo, point-type bottom sheet, automatic set/match completion
- **Post-Match Summary**: confetti, performance rating, set breakdown, winner/aces/errors stats
- **Head-to-Head**: per-opponent comparison stats on player profile pages
- **Leaderboard**: ranked list with medal styling for top 3, "jump to my rank" pill
- **Statistics**: Elo history line chart, monthly activity bar chart (both hand-built SVG, no charting library), easiest/hardest opponent, record by format
- **Achievements**: unlock grid with lock/unlock animation states
- **Settings**: privacy info, data export, logout
- **Notifications**: in-app feed (friend requests, achievement unlocks)

Component structure: `src/components/{ui,auth,social,profile,match,leaderboard,charts}/` — UI primitives (`Button`, `Input`, `Card`, `Avatar`, `IconButton`, `ChoiceChip`) already exist and are reused across screens.

## What "polish" should actually mean here

Please don't interpret this as "redesign everything from a blank page." The information architecture, navigation flow, and feature set are final and tested. What's being asked for is a **visual and interaction craft pass** on top of working functionality — the kind of pass that turns "a working app" into "an app that feels expensive." Concretely, please look at:

- **Typography** — is there a clear hierarchy, or does everything feel like the same 2-3 font sizes? Real apps usually have more deliberate scale (display/title/body/caption) and weight variation than what's likely here.
- **Spacing rhythm** — consistent padding/gaps vs. ad-hoc numbers scattered per-screen. Does whitespace feel intentional or just "whatever fit"?
- **Card and surface treatment** — right now it's flat `bg-card` rectangles with `rounded-card` (20px) everywhere. Real premium apps usually vary this — subtle borders, layered elevation, maybe selective use of gradients or soft shadows, not every surface looking identical.
- **Color usage discipline** — primary/secondary/accent/danger exist, but are they being used with intention (status, hierarchy, emphasis) or somewhat arbitrarily per-screen?
- **Empty states** — several screens have basic "no data yet" text. These are a real opportunity for personality/illustration/better copy.
- **Micro-interactions** — button press feedback, transitions between screens, loading states. Reanimated is already a dependency; more could be done with it.
- **The Live Scorekeeper specifically** — this is the most-used, highest-stakes screen (used live, at the table, mid-match) and currently the most utilitarian-looking. This screen deserves the most design attention of anything in the app.
- **Visual identity** — does the app currently feel like it has a "voice," or does it read as default-NativeWind-dark-theme? Consider whether the color palette, type choices, and overall mood could be pushed further toward something distinctive (the original product brief referenced Apple Fitness, Linear, Arc Browser, Spotify, Nike Run Club as inspiration — feel free to actually look at what makes those apps feel premium and bring specific, nameable techniques from them, not just vague gestures at "make it nicer").

## A specific, known problem: Home screen duplicates the tab bar

The bottom tab bar already has 5 destinations: Home, Friends, Play, Leaderboard, Profile.

The Home screen currently has a "Quick Actions" row with 4 tiles: Play, Friends, Leaderboard, Profile — i.e. the exact same destinations as the tab bar, minus Home itself (since you're already there). This is genuinely redundant: the same navigation is available one thumb-reach away at all times, so dedicating a whole row of the home screen to re-offering it is wasted space that could be showing actual content instead.

Please fix this. Some directions worth considering (not prescriptive — use your judgment):

- Replace the Quick Actions row with real content: e.g. recent match results, friends currently available to play, an upcoming/in-progress match if one exists, or a richer single "hero" card (today's activity, a call-to-action tied to actual state like "3 friends are free to play right now")
- If a genuine quick-action affordance is still useful, it should do something the tab bar _can't_ — e.g. "Start Quick Match" as a single prominent button (since that's a multi-step action, not just navigation to a tab), not a grid that re-mirrors tab destinations
- Don't just restyle the same 4 redundant tiles to look nicer — the redundancy itself is the problem, not just the visual treatment of it

## A specific, known problem: stat displays feel like raw numbers, not a real stats experience

The user has explicitly asked for "a proper stats table and proper [polish for] each and everything" — the current stat cards (Elo, win rate, streak, rank on Home; the various stat grids on Profile and Match Summary) are functional but visually minimal: a number, a label, a colored box. For an app this data-rich, stats should feel considered — think about real reference points like Apple Fitness' activity rings, Nike Run Club's run summary cards, or a proper sports app's box score, not just numbers in rounded rectangles. This applies across Home, Profile/Statistics, Leaderboard, Post-Match Summary, and Head-to-Head — anywhere numbers are the main content, they deserve real design attention, not just a card wrapper.

## Constraints

- **Don't change the navigation structure, screen list, or any feature behavior.** This is styling/interaction polish, not a feature or IA redesign.
- **Don't introduce a new component library** (Tamagui, Gluestack, etc.) — stay within NativeWind + Reanimated + React Native SVG, which are already proven to work in this exact Expo SDK 54 setup. Introducing a new UI kit would mean re-validating a whole new dependency tree against this specific environment.
- **Light mode is explicitly out of scope.** It was deliberately skipped earlier because a real light theme means redefining every color token and touching every screen — too large for this pass. Please don't propose it as a quick add.
- Keep changes realistic for someone testing on a personal Android/iOS device via Expo Go — no native module additions unless there's a very strong reason, since adding new native dependencies means more setup/testing overhead for the developer.
- This developer is a student building this as a portfolio piece, not a funded startup — recommend real techniques, but be mindful of effort-to-payoff (e.g. "redo every icon as a custom illustration" is probably not worth it; "fix your spacing scale and typography hierarchy" almost certainly is).

## What I'd find most useful as output

Rather than a giant unstructured rewrite, please:

1. Give a short, prioritized list of the highest-impact changes first (the 20% of changes that get 80% of the "feels premium" improvement)
2. For each, be concrete — actual spacing/sizing/color suggestions, not just "improve the spacing"
3. Flag anything where you'd want to see more screenshots before being confident in a recommendation
4. If you do rewrite component code, keep it consistent with the existing patterns in the codebase (NativeWind classes, the existing component prop shapes) rather than introducing a different styling approach partway through the app
