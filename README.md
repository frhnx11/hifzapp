# Hifz Easy

A cross-platform **Hifz (Qur'an memorization) app** for Muslims, built with Expo, React Native,
and TypeScript. It ships to **Android (Google Play)** first, with **iOS (App Store)** to follow from
the same codebase.

> **Status:** foundation scaffold. Product features — Qur'an text & audio, recitation
> follow-along ("audio detection"), and Hifz training — are added incrementally.

## Tech stack

- **Expo SDK 57** (managed) · **React Native 0.86** · **React 19** · New Architecture
- **Expo Router** — file-based navigation (routes live in `src/app`)
- **TypeScript** in strict mode with `@/*` path aliases
- **ESLint** (flat config) + **Prettier** + **Husky** / **lint-staged** pre-commit hooks
- **Jest** + **React Native Testing Library**
- **EAS Build / Submit** for cloud store releases (no macOS required)

## Requirements

- Node.js 20+ (developed on Node 24)
- npm 10+
- For local runs: the [Expo Go](https://expo.dev/go) app on a device, or an Android emulator

## Getting started

```bash
npm install
npm start        # dev server — press a (Android), or scan the QR in Expo Go
```

> Targets **Android and iOS only** — there is no web build.

## Scripts

| Script                 | What it does                                          |
| ---------------------- | ----------------------------------------------------- |
| `npm start`            | Start the Expo dev server                             |
| `npm run android`      | Start and open on a connected Android device/emulator |
| `npm run ios`          | Start and open on an iOS simulator/device             |
| `npm run typecheck`    | Type-check the project (`tsc --noEmit`)               |
| `npm run lint`         | Lint with ESLint                                      |
| `npm run lint:fix`     | Lint and auto-fix                                     |
| `npm run format`       | Format all files with Prettier                        |
| `npm run format:check` | Verify formatting (used in CI)                        |
| `npm test`             | Run the test suite                                    |
| `npm run test:watch`   | Run tests in watch mode                               |
| `npm run doctor`       | Run `expo-doctor` health checks                       |

## Project structure

```
src/
  app/          # Expo Router routes (_layout.tsx wires providers; index.tsx placeholder)
  components/   # shared components (error-boundary); ui/ for presentational primitives
  features/     # feature modules, added one at a time
  hooks/        # shared hooks (color scheme, …)
  lib/          # low-level utilities (typed env, …)
  services/     # data-access / integration services
  theme/        # design tokens (colors, spacing, radii, typography) + ThemeProvider
  constants/    # non-visual app-wide constants
  types/        # shared TypeScript types
assets/         # icons, splash, images (Qur'an fonts added with that feature)
```

## Configuration & environment

- App config is typed in [`app.config.ts`](./app.config.ts) (store id: `com.hifzapp.app`).
- Copy [`.env.example`](./.env.example) to `.env` for local values. Only `EXPO_PUBLIC_`-prefixed
  variables are bundled into the client — never put secrets there.

## Building & releasing (EAS)

```bash
npm install -g eas-cli
eas login
eas init                                    # link the project (adds the EAS project id)
eas build -p android --profile preview      # internal test APK
eas build -p android --profile production   # Play Store app bundle (AAB)
eas submit -p android --profile production  # upload to Google Play
```

## Quality bar

This project targets production quality throughout: strict typing, linting/formatting enforced on
commit and in CI, tests for non-trivial logic, offline-first and accessible UI. See `MEMORY.md`
in the assistant's project memory for the standing standard.
