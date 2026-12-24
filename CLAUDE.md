# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

TopX is a local-only workout timer (Expo SDK 58, React Native 0.88, TypeScript strict, expo-router). No backend, login or analytics. UI text, comments and test names are in Brazilian Portuguese; keep new code consistent with that.

## Commands

```bash
npm ci                        # node_modules drifts easily; sync it before debugging odd failures
npm test                      # Jest (unit + screen tests)
npx jest modeScreens          # one file; add -t "texto" for one test
npm run typecheck
npm run lint
npx expo-doctor               # dependency versions expected by the SDK
npm run generate-assets       # every PNG in assets/ from assets/icon.svg
```

Local Android build (JDK 17, `ANDROID_HOME`):

```bash
npx expo prebuild -p android --clean --no-install
cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

- `android/` and `ios/` are generated and git-ignored. Never edit them: native settings live in `app.json`. After changing `app.json` or an image, run prebuild again, or the APK keeps the old icon/splash.
- The generated `release` build bundles the JS and is signed with the template's public debug key: fine for installing by USB, not for a store. EAS builds use another key, so one cannot update the other.
- `e2e/` (Detox) is excluded from Jest and `tsc` and does not run today: there is no Detox native setup, script or matching AVD.

## Architecture

### Two workout modes

`Workout.exerciseType` selects the mode. The stored value `'manual-reps'` is legacy; its UI name is "Séries livres" (`src/constants/modes.ts`). Always open a workout through `getWorkoutRoute()`.

| | `pushup` ("Flexão", the Top) | `manual-reps` ("Séries livres") |
|---|---|---|
| Screen | `(auth)/workout.tsx` | `(auth)/workout-manual.tsx` |
| Logic | `generateTimeline` → `TimerEngine` → `computeTimerState`, via `useTimer` | `seriesReducer` in `utils/seriesSession.ts`, via `useSeriesSession` |
| End of a set | by time (`repsPerSet × top`) | only when the user finishes it |

- "Top N" means one rep every N seconds. The Top engine precomputes every event with absolute timestamps, so there is no drift; do not replace it with accumulated intervals.
- Never feed a `manual-reps` workout to the Top timeline: that was the original bug (sets ended on Top time).
- `top` is meaningless for `manual-reps` and stored as `NO_TOP` (0). `normalizeWorkoutMode()` enforces this on every read and write, and gives push-ups a valid Top. Any text showing Top must go through `formatWorkoutSummary` or check the mode.
- The editor keeps one draft of numbers per mode (`utils/editorForm.ts`), so switching modes never carries values over. The number inputs are keyed by mode for the same reason.
- Summary computes duration and reps from the plan for push-ups; "Séries livres" passes the measured `durationMs` and `repsBySet` (`"10,15,8"`) as route params. A set finished with the counter at 0 counts as the planned reps.
- `start: '1'` in the route (`getWorkoutRoute(workout, { startNow: true })`) starts the countdown on mount. Auto-start must fire only once, or it undoes a pause during preparation.
- Leave a workout with `router.dismissTo('/(tabs)')`; `replace` stacks a second home screen. The push-up screen stays mounted under the summary, so its back handler is active only while the workout is in progress.

### Persistence

Workouts (`@topx:workouts`) and history (`topx_history_v1`) are JSON lists in AsyncStorage; settings are in SecureStore with an AsyncStorage fallback.

- Anything that writes must read with `readList` (throws on I/O failure) inside `runExclusive`. The public `loadWorkouts`/`loadHistory` return `[]` on failure, so writing from their result would erase the user's data. Do not nest `runExclusive`: it deadlocks.
- Unreadable JSON is copied to `<key>:corrompido`.
- `useHistory` and `useSettings` hold state per screen, not globally. The history tab stays mounted and reloads on focus.

### Icon and splash

`assets/icon.svg` is the single source. Android only guarantees the central 66/108 circle of the adaptive icon, and Android 12+ crops the splash to a circle, so these layers must have a transparent background and margins (`scripts/generate-assets.js`). `__tests__/branding.test.ts` checks this and that all backgrounds match `Colors.background`.

### Tests

- Native modules and `expo-router` are mocked in `jest.setup.js`; `test-utils/screens.tsx` renders real screens and storage over an in-memory AsyncStorage.
- `@testing-library/react-native` 14: `render` and `fireEvent` are async and must be awaited.

`AUDITORIA.md` has the status of each audit finding.
