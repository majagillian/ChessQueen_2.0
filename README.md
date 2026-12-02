# ♛ ChessQueen

Schach gegen den Computer – **kostenlos, ohne Werbung, offline**.
Mobile Web-App (PWA) für Android im Hochformat. Hauptsprache Deutsch, zusätzlich Englisch.

## Funktionen (MVP)

- 4 Schwierigkeitsstufen (Anfänger, Leicht, Mittel, Schwer)
- Farbe wählen: Weiß, Schwarz oder Zufall
- Ansichten **1D** (flach, Buchstaben), **2D** (klassisch, Koordinaten am Rahmen) und **3D** (echte 3D-Grafik mit three.js: gedrechselte Holzfiguren, Licht & Schatten, **animierte Züge** – der Springer springt wirklich im Bogen)
- 7 Schachbretter (Klassisch, Wald, Holz, Marmor, Ozean, Nacht, Turnier)
- Figurenfarben passen automatisch zum Brett (z. B. Wald = hell-/dunkelgrün, Holz = hell-/dunkelbraun)
- **Eigene Farben** für helle/dunkle Felder, Rahmen, weiße und schwarze Figuren (Einstellungen, mit Vorschau)
- **5 Hinweise pro Spiel** – grün leuchtend markiert
- **Beliebig viele Züge zurücknehmen**
- Gegenzug mit Verzögerung, **5 Sekunden gold markiert**
- Optionale Zugbewertung nach jedem Zug (Einstellungen)
- **Eröffnungstrainer** mit 10 Eröffnungen – nächster Zug blau markiert, Pop-up am Ende
- **Zuganalyse** nach dem Spiel (gründlich, mit Fortschrittsanzeige): Bester Zug / Gut / Ungenau / Fehler / Patzer + besserer Zug
- **Partie nachspielen** Zug für Zug; Antippen eines Zugs zeigt ihn auf dem Brett (rot = gespielt, grün = besser)
- **Bauernumwandlung** mit Auswahl (Dame, Turm, Läufer, Springer)
- Computer rechnet im Hintergrund (Web Worker) – die App bleibt flüssig
- Töne und Vibration (abschaltbar)
- **Installierbar** (PWA) und als **Android-APK**
- Profil mit Statistik, Elo-Schätzung, Level, Punkten, Diagrammen und Liste der letzten Partien
- Sterne & Konfetti bei Sieg
- Alles lokal gespeichert (LocalStorage), läuft komplett offline

## Installieren auf dem Android-Handy

### Variante 1 – als Web-App (empfohlen, am einfachsten)
**Einmalig einrichten (nur der Repo-Besitzer):** Auf GitHub im Repository → **Settings → Pages → Build and deployment → Source: „GitHub Actions“** wählen.
Danach veröffentlicht der Workflow „Web-App veröffentlichen“ die App bei jedem Push automatisch unter:

**https://majagillian.github.io/ChessQueen_2.0/**

Auf dem Handy:
1. Adresse in **Chrome** öffnen.
2. Auf **„📲 App installieren“** tippen (Startseite oder Menü) – oder Chrome-Menü ⋮ → **„App installieren“**.
3. ChessQueen erscheint als App auf dem Startbildschirm und läuft danach auch **offline**.

### Variante 2 – als APK-Datei
Der Workflow „Android-APK bauen“ erzeugt bei jedem Push eine APK:
1. Auf GitHub → **Actions → „Android-APK bauen“** → letzten Lauf öffnen.
2. Unten unter **Artifacts** „ChessQueen-APK“ herunterladen und entpacken.
3. `app-debug.apk` aufs Handy kopieren und öffnen (Installation aus „unbekannten Quellen“ erlauben).

## Lokal starten (Entwicklung)

### Direkt öffnen
`index.html` im Browser öffnen (Doppelklick). Alles funktioniert; die KI rechnet dann ohne Hintergrund-Thread, Installation/Offline sind nur über http(s) möglich.

### Lokaler Server (empfohlen)
Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

```bash
git clone https://github.com/majagillian/ChessQueen_2.0.git
```

```bash
cd ChessQueen_2.0
```

```bash
npm start
```

Dann im Browser <http://localhost:8080> öffnen.

### APK selbst bauen (optional)
Benötigt Android Studio / Android SDK und Java 17:

```bash
mkdir www && cp -r index.html manifest.json sw.js css js assets www/
```

```bash
npm install --no-save @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor/assets@3
```

```bash
npx cap add android && npx capacitor-assets generate --android --assetPath resources && npx cap sync android
```

```bash
cd android && ./gradlew assembleDebug
```

## Dateistruktur

```
index.html          Alle Screens (Start, Spiel, Ergebnis, Eröffnungen, Profil, Einstellungen)
css/style.css       Design (Farbpalette „Wald“), Brett-Themes, 1D/2D/3D-Ansichten
js/app.js           Navigation, Seitenmenü, Einstellungen, Statistik-Diagramme, Konfetti
js/game.js          Spiellogik: Züge, Hinweise, Zurücknehmen, KI-Verzögerung, Eröffnungstrainer, Analyse
js/engine.js        Schach-KI (Alpha-Beta-Suche + Bewertung), Schwierigkeitsstufen, Analyse
js/engine-worker.js KI im Hintergrund-Thread
js/ai.js            Schnittstelle zur KI (Worker oder direkt)
js/sound.js         Töne (WebAudio) und Vibration
js/board.js         Zeichnet das Brett (1D/2D) und die farbigen Markierungen
js/board3d.js       3D-Ansicht: Figuren-Modelle, Kamera, Tippen per Raycasting, Zug-Animation
js/openings.js      Eröffnungsdaten
js/storage.js       LocalStorage: Einstellungen, Profil, Elo, Punkte, laufende Partie
js/i18n.js          Texte Deutsch / Englisch
js/pieces.js        Figuren-Grafiken (SVG)
js/lib/chess.js     Schachregeln (Bibliothek chess.js)
js/lib/three.min.js 3D-Grafik (Bibliothek three.js)
sw.js, manifest.json  Offline-Modus / Installation (PWA)
resources/          Vorlagen für Android-Icons und Startbild
capacitor.config.json  Einstellungen für die Android-App
.github/workflows/  Automatische Veröffentlichung (Pages) und APK-Build
assets/             Schrift Fredoka, App-Icon
```

## Farbmarkierungen

| Farbe | Bedeutung |
|---|---|
| Grün (leuchtend) | Hinweis |
| Gold (pulsierend, 5 s) | Letzter Zug des Computers |
| Blau | Nächster Zug laut Eröffnung |
| Dunkelgrün | Ausgewählte Figur, Punkte = mögliche Züge |
| Rot | König im Schach |

## Lizenzen

- [chess.js](https://github.com/jhlywa/chess.js) – BSD-2-Clause
- [three.js](https://threejs.org) – MIT
- Figuren: Cburnett (Wikimedia Commons) – CC BY-SA 3.0
- Schrift Fredoka – SIL Open Font License
