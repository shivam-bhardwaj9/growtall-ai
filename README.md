# GrowTall AI — Expo React Native app

The app is now a native React Native application built with Expo and TypeScript. The entry point is `App.tsx`.

## Run it

Requirements: Node.js and npm. Android Studio is not needed to preview the app on a phone.

```powershell
npm install
npm start
```

Install **Expo Go** on an Android phone, then scan the QR code shown by Expo. The computer and phone should be on the same network. For an Android emulator or a locally installed Android toolchain, use `npm run android`.

Run the TypeScript check with:

```powershell
npm run typecheck
```

## Build an APK in the cloud (no Android Studio)

The included `eas.json` configures an installable preview APK and a Play Store Android App Bundle. EAS Build requires an Expo account and an internet connection.

1. Sign up or log in at [expo.dev](https://expo.dev/).
2. From this folder, run `npx eas-cli@latest build:configure` and follow the prompts to link the project.
3. Build an APK with `npx eas-cli@latest build --platform android --profile preview`.
4. Download the APK from the build link EAS prints when the build completes.

For Google Play, use `npx eas-cli@latest build --platform android --profile production` to create an AAB. Review signing, privacy disclosures, target SDK requirements and Play policies before release.

## Features and limitations

- Workout routines with a configurable custom plan, a timer and local daily completion tracking.
- Vegetarian/non-vegetarian meal checklists and local sleep logging.
- Filterable wellness tips and an offline, rule-based coach.
- Profile settings and preferences are stored on the device using AsyncStorage.
- Reminder time is only a saved preference; notifications are not scheduled.
- The Pro screen is a preview; it does not take payments or grant an entitlement.
- The coach is not connected to an AI service. Health content is general information, not medical advice.

The former Capacitor HTML/WebView entry point was replaced by the Expo app. Review `AUDIT_AND_UPGRADE_REPORT.md` for migration details.
