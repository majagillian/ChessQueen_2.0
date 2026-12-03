# ♛ ChessQueen

Schach gegen den Computer – **kostenlos, ohne Werbung, offline**.
Mobile Web-App (PWA) für Android im Hochformat. Hauptsprache Deutsch, zusätzlich Englisch.

## Funktionen (MVP)

- **6 realistische Schwierigkeitsstufen** von ca. Elo 800 bis 2400 – mit Testpartien eingemessen (Stockfish-Engine, offline)
- Farbe wählen: Weiß, Schwarz oder Zufall
- Ansichten **1D** (flach, Buchstaben), **2D** (klassisch, Koordinaten am Rahmen) und **3D** (echte 3D-Grafik mit three.js, fast senkrecht von oben für guten Überblick und leichtes Antippen: gedrechselte Holzfiguren, Licht & Schatten, **animierte Züge** – der Springer springt wirklich im Bogen)
- Dunkles, edles Design in Smaragdgrün mit Gold-Akzenten; Navigation über **Tab-Leiste unten** (Start, Spielen, Lernen, Profil, Optionen)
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

## 100 % lokal

ChessQueen braucht **kein Internet** und sendet keine Daten:
- Alle Dateien (Schach-Engine Stockfish, 3D-Grafik, Schrift, Figuren) sind in der App enthalten.
- Statistiken, Einstellungen und laufende Partien liegen nur im Gerät (LocalStorage).
- Es gibt keine Werbung, kein Tracking und keine Anmeldung.

Die **APK** enthält alles und läuft vom ersten Start an ohne Netz.
Die **Web-App** braucht das Internet nur einmal zum Installieren, danach läuft sie offline.

## Installieren auf dem Android-Handy

### Variante 1 – als Web-App (empfohlen, am einfachsten)
**Einmalig einrichten (nur der Repo-Besitzer):** Auf GitHub im Repository → **Settings → Pages → Build and deployment → Source: „GitHub Actions“** wählen.
Danach veröffentlicht der Workflow „Web-App veröffentlichen“ die App bei jedem Push automatisch unter:

**https://majagillian.github.io/ChessQueen_2.0/**

Auf dem Handy:
1. Adresse in **Chrome** öffnen.
2. Auf **„📲 App installieren“** tippen (Startseite) – oder Chrome-Menü ⋮ → **„App installieren“**.
3. ChessQueen erscheint als App auf dem Startbildschirm und läuft danach auch **offline**.

### Variante 2 – als APK-Datei (empfohlen fürs Handy)
**Einfachster Weg:** Auf GitHub → **Releases** → neueste Version → `ChessQueen-v….apk` herunterladen:
https://github.com/majagillian/ChessQueen_2.0/releases/latest

1. Die APK auf dem Handy herunterladen und antippen.
2. Installation aus „unbekannten Quellen“ einmalig erlauben.
3. Fertig – ChessQueen läuft komplett offline.

Neue Version veröffentlichen (Entwickler): Tag pushen, z. B. `git tag v1.0.1 && git push origin v1.0.1` –
der Workflow „Android-APK bauen“ legt dann automatisch ein Release mit der APK an.
Zusätzlich wird bei jedem Push auf `main` eine APK unter **Actions → „Android-APK bauen“ → Artifacts** abgelegt.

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
css/style.css       Design (dunkles Smaragd + Gold), Brett-Themes, 1D/2D/3D-Ansichten
js/app.js           Navigation (Tab-Leiste), Einstellungen, Statistik-Diagramme, Konfetti
js/game.js          Spiellogik: Züge, Hinweise, Zurücknehmen, KI-Verzögerung, Eröffnungstrainer, Analyse
js/levels.js        Schwierigkeitsstufen (Elo + Engine-Einstellungen)
js/stockfish.js     Anbindung der Stockfish-Engine (UCI im Web Worker)
js/lib/stockfish/   Stockfish 19 lite (WASM, GPLv3)
js/engine.js        Eingebaute Ersatz-KI (Alpha-Beta-Suche), falls Stockfish nicht lädt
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

## Schwierigkeitsstufen

| Stufe | Elo (Ziel) | gemessen | Einstellung (Stockfish 19 lite) |
|---|---|---|---|
| Anfänger | 800 | ≈ 785 | Skill Level 0, Suchtiefe 1, 10 % Zufallszüge |
| Leicht | 1100 | ≈ 1120 | Skill Level 0, Suchtiefe 2 |
| Mittel | 1400 | ≈ 1435 | UCI_Elo 1450, 0,5 s pro Zug |
| Schwer | 1700 | ≈ 1700 | UCI_Elo 1700, 0,6 s pro Zug |
| Experte | 2000 | ≈ 1960 | UCI_Elo 2100, 0,8 s pro Zug |
| Meister | 2400 | ≈ 2390 | UCI_Elo 2600, 1 s pro Zug |

**So wurde gemessen:** Jede Stufe hat 30–80 Testpartien (abwechselnd mit Weiß und Schwarz)
gegen das volle Stockfish 19 mit eingebauter Elo-Begrenzung (UCI_Elo, 1 s pro Zug) gespielt.
Aus dem Punkteanteil ergibt sich der Elo-Abstand (Elo-Formel). Die Stufen unter 1320
(Stockfish-Minimum) wurden über eine Kette eingemessen (Anfänger gegen eine Stufe ≈ 1000,
die wiederum gegen Elo 1320). Die abgespeckte Handy-Engine ist schwächer als ihr eingestellter
UCI_Elo-Wert, deshalb weichen die Einstellungen von den Zielwerten ab.

Die Werte sind gemessene Schätzungen mit ca. ±100 Elo Unsicherheit. Sie orientieren sich an
Computer-Ranglisten (CCRL), nicht an offiziellen FIDE-Wertungen. Bei sehr langsamen Handys
kann der Computer auf den oberen Stufen etwas schwächer spielen.

Hinweise und Zuganalyse nutzen Stockfish mit voller Stärke.
Wird die App per Doppelklick (`file://`) geöffnet, kann Stockfish nicht laden – dann spielt die
eingebaute, deutlich schwächere Ersatz-KI und die Elo-Angaben stimmen nicht.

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
- [Stockfish](https://stockfishchess.org) / [stockfish.js](https://github.com/nmrugg/stockfish.js) – GPLv3 (Lizenztext: `js/lib/stockfish/COPYING.txt`). Wer die App weitergibt, muss den Quellcode von Stockfish verfügbar machen – das ist über die verlinkten Projekte erfüllt.
- Figuren: Cburnett (Wikimedia Commons) – CC BY-SA 3.0
- Schrift Fredoka – SIL Open Font License
