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
- **Zuganalyse** nach dem Spiel (Bester Zug / Gut / Ungenau / Fehler / Patzer + besserer Zug)
- Profil mit Statistik, Elo-Schätzung, Level, Punkten und Diagrammen
- Sterne & Konfetti bei Sieg
- Alles lokal gespeichert (LocalStorage), läuft komplett offline

## Starten

### Variante A – direkt öffnen (am schnellsten)
`index.html` im Browser öffnen (Doppelklick). Alles funktioniert, nur die Offline-Installation (Service Worker) nicht.

### Variante B – lokaler Server (empfohlen, mit Offline-Modus)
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

### Auf dem Android-Handy testen
1. Handy und PC im selben WLAN.
2. `npm start` auf dem PC ausführen, IP des PCs herausfinden (z. B. `192.168.0.10`).
3. Im Chrome auf dem Handy `http://192.168.0.10:8080` öffnen.
4. Chrome-Menü ⋮ → **„Zum Startbildschirm hinzufügen“**.

> Hinweis: Die volle Offline-Installation als App erfordert HTTPS (z. B. GitHub Pages) oder `localhost`.

### Optional: Als echte Android-App (APK) bauen
Mit [Capacitor](https://capacitorjs.com) (Android Studio nötig):

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
```

```bash
mkdir www && cp -r index.html manifest.json sw.js css js assets www/
```

```bash
npx cap init ChessQueen de.chessqueen.app --web-dir www
```

```bash
npx cap add android && npx cap open android
```

In Android Studio: *Build → Build APK*.

## Dateistruktur

```
index.html          Alle Screens (Start, Spiel, Ergebnis, Eröffnungen, Profil, Einstellungen)
css/style.css       Design (Farbpalette „Wald“), Brett-Themes, 1D/2D/3D-Ansichten
js/app.js           Navigation, Seitenmenü, Einstellungen, Statistik-Diagramme, Konfetti
js/game.js          Spiellogik: Züge, Hinweise, Zurücknehmen, KI-Verzögerung, Eröffnungstrainer, Analyse
js/engine.js        Schach-KI (Alpha-Beta-Suche + Bewertung), Schwierigkeitsstufen
js/board.js         Zeichnet das Brett (1D/2D) und die farbigen Markierungen
js/board3d.js       3D-Ansicht: Figuren-Modelle, Kamera, Tippen per Raycasting, Zug-Animation
js/openings.js      Eröffnungsdaten
js/storage.js       LocalStorage: Einstellungen, Profil, Elo, Punkte, laufende Partie
js/i18n.js          Texte Deutsch / Englisch
js/pieces.js        Figuren-Grafiken (SVG)
js/lib/chess.js     Schachregeln (Bibliothek chess.js)
js/lib/three.min.js 3D-Grafik (Bibliothek three.js)
sw.js, manifest.json  Offline-Modus / PWA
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
