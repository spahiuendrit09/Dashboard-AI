# Dashboard AI

Schnelles All-in-One **Lern-, Fokus- und Wissens-Dashboard** (Web-App & Android-APK via Capacitor), optimiert für flüssige 60 fps auf Android-Geräten.

Aktuelle Version: **v1.2.0**

## Kernbereiche
- **Home**: Heutige Fokus-Zeit, HTL-Prüfungen & Abgaben mit Countdown/Fortschritt, schnelle To-Dos & tägliche Habits mit Streak.
- **Schule & Wissen**: Active Recall Karteikarten mit 4-stufigem Spaced Repetition (`Nochmal`, `Schwer`, `Gut`, `Leicht`), durchsuchbare & getaggte Lern-Notizen nach Fach, Prüfungs-Countdown mit Fortschritt, Abgaben & Notenrechner.
- **Fokus**: Ablenkungsfreier Pomodoro-Timer (25/5, 50/10, Custom) mit isoliertem Tick-Store (keine App-Re-Renders pro Sekunde), Signalton & aktiven Session-Zielen.
- **KI-Assistent**: Erklärungen, Karteikarten aus Notizen (1-Klick-Import), interaktive Quiz-Fragen & Lernpläne (Multi-Provider: Gemini, OpenAI, Claude, Groq, OpenRouter, Lokal).
- **Musik**: Offline Web-Audio Fokus-Sounds (`Regen`, `Lo-Fi Pad`, `Brown Noise`, `White Noise`) + globaler Mini-Player + Lazy-Loaded Embeds für Spotify, Apple Music, YouTube & YouTube Music.
- **Einstellungen & Extras**: KI-API-Keys, Depot/Watchlist & Börsen-Lexikon, JSON-Backup (Export/Import/Kopieren) und Akzentfarben.

## Android APK (GitHub Release)

Sobald der Code in dein GitHub-Repository **`Dashboard-AI`** gepusht wird, baut GitHub Actions automatisch **`Dashboard-AI.apk`** und veröffentlicht das Release (`.github/workflows/android-apk-release.yml`).

## Lokale Entwicklung & Sync

```bash
npm install
npm run dev
npm run cap:sync
```
