# quickPOS for Android (standalone)

The full POS runs on the Android device: the **same backend code as Windows** (`src/`), on Node.js 24 for Android, with
its SQLite database and backups in the app's private storage. No PC needed.

```
APK
├── lib/<abi>/libposnode.so + libraries   Node 24 for Android (Termux nodejs-lts, renamed to lib*.so)
├── assets/pos/app/                        src, contract, templates, android/backend (unpacked once per version)
└── assets/pos/ui/                         the React screens (ui/dist)
```

* `MainActivity` (Java, no libraries) starts `PosBackend`, which runs Node with `android/backend/main.ts`:
  the POS backend (random launch secret) plus a **gatekeeper** (`android/backend/front.ts`) on another loopback port.
* The window loads `http://127.0.0.1:<port>/`. Other apps on the device can reach loopback ports too, so the
  gatekeeper answers only requests carrying the app's private cookie (random per start, in the app's own WebView
  cookie jar). It serves the screens and forwards `/api` with the secret, like the desktop app's `app://` protocol.
* One APK per processor type: `arm64-v8a` (most POS machines), `armeabi-v7a` (older 32-bit ones such as Sunmi V2),
  `x86_64` (emulator). About 33-38 MB each.
* Node and its libraries are pinned with SHA-256 in `node-runtime.json` (`node android/scripts/prepare.ts --lock`
  refreshes it; review the diff before committing). Termux deletes old versions, so we keep our own copy of the pinned
  packages in the GitHub release `android-runtime` (not an app release); builds fall back to it when Termux answers 404.
  After every `--lock` and a normal prepare, run `node android/scripts/prepare.ts --mirror` (needs `gh`) to upload the new pins.

## Build

Needs Node 24, the Android SDK (Android Studio) and Java 17+ (Android Studio's own works).

```
cd ui && npm run build && cd ..
node android/scripts/prepare.ts            # Node runtime (downloaded, checked) + backend + screens
cd android
gradlew.bat assembleDebug                  # Windows (set JAVA_HOME to Android Studio's jbr); ./gradlew on Linux
```

APKs: `android/app/build/outputs/apk/debug/quickPOS-<version>-<abi>-debug.apk`. The version follows
`desktop/package.json`, so Windows and Android builds of one commit carry the same number.

Every push to GitHub builds both (`.github/workflows/build.yml`): tests, the Windows installer and the APKs, as downloads
on the run's page.

## What the app adds on Android

* **Printers** (`PrinterBridge.java`, backend side `src/services/printing/android.ts`, transport `android`, database step 10):
  * Bluetooth printers paired with the device, and the **built-in printer of Sunmi-type POS machines** (a paired
    device named "InnerPrinter", shown as "Built-in printer"). Needs the Nearby devices permission (asked at start).
  * USB printers (USB printer class, and vendor-class printers from known makers: `PRINTER_VENDORS`) through Android's
    USB host API. The first print asks to allow the printer and waits for the answer (45 s), then prints the same job.
    Plugging a printer in offers quickPOS (`res/xml/usb_printers.xml`); "Always" allows it for good.
  * Bluetooth: every paired device that could be a printer (printer-like names first; audio, phones, watches left out).
    Printer setup shows when Bluetooth is off or not allowed, and "Pair a new printer" opens Android's pairing page.
  * LAN (Wi-Fi) printers on port 9100 work as on Windows. **Android 17+** lets an app reach the local network only with
    `ACCESS_LOCAL_NETWORK` (part of Nearby devices; asked at start, and from the Wi-Fi printer step if refused); without
    it every connection to a printer times out. Find printers also searches the addresses the app reports (op "network"),
    since Node's own interface list can be empty inside an app. The backend reaches the bridge on a loopback port with a token.
* **Licence**: release builds are locked until the device has a licence, as in the Windows and Mac apps (30-day trial
  with the portal account, a plan, or a pasted key). The key is bound to the device's ANDROID_ID (`PosBackend.java` passes
  it as `POS_ANDROID_ID`, `src/licence/device.ts`); debug builds are never locked. Links to the portal open in the browser.
* **Phones and tablets**: Android 15+ draws apps edge to edge; `MainActivity.fitSystemBars` keeps the screens clear of the
  status bar, navigation bar and keyboard (red strip on phone-width screens, page colour on tablets).
* **Release**: `npm run release -- --only android` (repository root) builds the signed APKs and uploads the 64-bit and
  32-bit ones to the portal (Client area > Downloads).
  * Not covered: brands whose printer has no Bluetooth or USB side (PAX, some iMin models need their own SDK).
* **Downloads** (CSV reports, the menu template) go to the device's Download folder; **Print / PDF** (reports, bill
  copies) opens Android's print screen, which includes Save as PDF. Screens use `ui/src/lib/android.ts`.
* **Backup copies** on a USB stick or SD card: Settings > Backups > Choose folder (`BackupCopier.java`); new
  backup files are copied every 15 minutes while the app runs, and on "Copy now".
* **Add-ons** (ODS): `npm run build` in `addons/ods` also writes `addons/dist/installers/quickPOS-ODS-<version>.tiffinaddon`
  (the signed package files, zipped). Settings > This device > Add-ons > Install from file (owner) unpacks it into the
  app's `pos-addons` folder (`AddonInstaller.java`) and restarts the POS, whose loader checks the signature, every
  file's fingerprint and the version exactly as on Windows (a changed file switches the add-on off). Remove works the same way.
* **Keeps running in the background** (`PosService.java`, a foreground service with a notification).
* **Release signing**: the key is in `%USERPROFILE%\.tiffinpos\android-signing` (release.jks + release.properties,
  never in the repository). `gradlew assembleRelease` signs with it. On GitHub, add the secrets
  `POS_ANDROID_KEYSTORE_B64` (base64 of release.jks), `POS_ANDROID_KEYSTORE_PASSWORD`, `POS_ANDROID_KEY_ALIAS`,
  `POS_ANDROID_KEY_PASSWORD` and every push builds signed release APKs. `node android/scripts/github-secrets.ts` writes
  the four values into `github-secrets.txt` next to the key (nothing on screen); paste them into GitHub, then delete it. **Back the key up offline**: Android only
  accepts updates signed with the same key.

## Not built yet

* Vendor SDK printers (PAX, some iMin models).
* Tried on a real POS machine (see docs/HARDWARE_TEST_PLAN.md).
