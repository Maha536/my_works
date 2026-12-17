# Homestay PG Manager (Flutter)

Offline-first homestay & PG app per **BRD v1.2**.

## Flutter SDK

```powershell
$env:PATH = "C:\Users\DELL\develop\flutter\bin;" + $env:PATH
cd C:\Users\DELL\homestay_pg_app
flutter pub get
flutter run
```

## Sideload APK (release + version bump)

```powershell
powershell -ExecutionPolicy Bypass -File tools\build-apk-local.ps1
```

Writes `dist\homestay-pg-v{version}-c{code}-release.apk` and refreshes `dist\homestay-pg-release.apk` (see `dist\builds.log`).

If Windows blocks `gen_snapshot.exe`, allow `C:\Users\DELL\develop\flutter` in Smart App Control / WDAC.

## Features

- Setup wizard, branches, rooms/beds, tenants (reuse profile by phone)
- Rent ledger (monthly row, partial/paid + justification), payment log for P&L cash basis
- Vacate notice, settlement, configurable deposit suggestion
- Dashboard + vacancy pipeline
- Reports: expenses, other income, P&L (month/quarter/half/year), PDF export
- Encrypted local backup (keep 3), import `.pgbackup`, Google Drive upload (keep 7)
- Manual WhatsApp rent reminders (`wa.me`)

## Google Drive

1. Enable **Google Drive API** in Google Cloud Console.
2. Create **OAuth client — Android** (`com.homestay.pg.homestay_pg_app` + debug/release SHA-1).
3. Create **OAuth client — Web** and copy the client ID.
4. This repo is preconfigured:
   - **Web (in app):** `1065919782668-lbp0coutieliauqh9a1srgb22q00fboi.apps.googleusercontent.com`
   - **Android (Console only):** `1065919782668-gtglslp2525b4enku9hele6coo22qtvk.apps.googleusercontent.com`
   - **SHA-1:** `5B:7C:C3:96:A8:85:C0:A9:90:07:5B:4B:CB:64:1A:B5:30:F7:46:CC`
   - **Package:** `com.homestay.pg.homestay_pg_app`

   `tools\build-apk-local.ps1` passes the Web client ID automatically.

Until consent screen + test users are set, **local backup** still works.

## White-label

Edit `lib/config/brand_config.dart` per client.

## BRD

`C:\Users\DELL\Downloads\BRD_Homestay_PG_v1.1.md` (v1.2 content)
