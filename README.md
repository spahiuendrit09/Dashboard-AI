# Dashboard AI

Persönliches KI-Dashboard für **Portfolio & Märkte**, **Tools**, **Schule**, **Library (Aufgaben & Notizen)** und **Search** — mit integriertem **KI-Agenten** (UI-Highlighting, Live-Widgets, Theme/CSS-Studio, Multi-Provider-API).

Aktuelle Version: **v1.1.0** (Habits & Streaks, Prüfungs-Countdown mit Lernplan, Rebalancing-Vorschlag, Watchlist→Portfolio, Sparziel-Tracker, driftfreier Fokus-Timer mit Signalton, erweiterte Filter/Suche & Bugfixes).

## Android APK (GitHub Release)

Dieses Repository enthält eine vollständige **Capacitor Android-Konfiguration** (`capacitor.config.ts`) und einen **GitHub Actions Workflow** (`.github/workflows/android-apk-release.yml`).

Sobald der Code in dein GitHub-Repository **`Dashboard AI`** gepusht wird:
1. GitHub Actions baut die Web-App (`npm run build`).
2. Capacitor erstellt/synchronisiert das Android-Projekt (`android/`).
3. Gradle baut die Datei **`Dashboard-AI.apk`**.
4. Die APK wird automatisch als **GitHub Release** unter **Releases** veröffentlicht (`Dashboard-AI.apk` zum direkten Download).

Du kannst den Build jederzeit auch manuell unter **Actions → Build & Release Android APK → Run workflow** starten.

## Lokale Entwicklung

```bash
npm install
npm run dev
```

## APK lokal synchronisieren

```bash
npm run cap:sync
npm run cap:android
```
