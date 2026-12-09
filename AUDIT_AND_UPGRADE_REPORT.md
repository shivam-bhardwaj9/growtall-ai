# GrowTall AI — React Native migration

## What changed

The app interface and interactions were rebuilt as a native Expo/React Native application using TypeScript. `App.tsx` is now the app entry point; the HTML DOM, Tailwind CDN, Chart.js, Lucide web icons, Capacitor WebView, and browser `localStorage` are not used by the new app.

The React Native version includes the five app areas (workouts, meals, sleep, tips and offline coach), selectable routines, a custom workout builder, a workout/rest timer, daily checklist resets, sleep logging/chart, profile preferences, and local persistence through AsyncStorage. The five large embedded web illustrations were replaced with lightweight native exercise illustrations so the native bundle does not inherit the 26 MB HTML file.

## Honest feature boundaries

- The coach uses local keyword rules; there is no AI service or backend.
- Reminder time is saved as a preference; Android notifications are not scheduled.
- The Pro screen is preview-only; there is no billing or purchase.
- Profile, meal, sleep, coach and progress data are stored locally on the device.
- Exercise and wellness information is general and does not promise height increase or replace professional advice.
- A new native app install has its own app storage; existing browser `localStorage` data does not automatically transfer to AsyncStorage.

## Build and verification

Use `npm start` for Expo Go, `npm run typecheck` for TypeScript validation, or EAS Build with the included `eas.json` to produce an APK in the cloud. No Android Studio project or signed APK is included in this source folder. EAS build, physical-device behavior and Play Store compliance must still be verified separately.

The previous Capacitor HTML entry point, web manifest and Capacitor config were removed after the native app bundle passed validation. A new native install has its own app storage; existing browser `localStorage` data does not automatically transfer to AsyncStorage.
