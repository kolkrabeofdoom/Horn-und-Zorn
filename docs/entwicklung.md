# Notizen zur Entwicklung

## Aufbau des Spiels

Reine ES-Module ohne Build-Schritt, alles in `site/js/`:

| Datei | Aufgabe |
|---|---|
| `main.js` | Laden, Menüs, Eingabe, Kamera, Hauptschleife, Wahl der Grafikstufe |
| `fight.js` | Kampfregeln mit festen 60 Schritten pro Sekunde, Spezialangriffe, Finisher, KI |
| `unicorn.js` | Figuren: Materialien, Skelett und inverse Kinematik, Mimik, Haarphysik |
| `anim.js` | Posen, Schläge mit Trefferdaten, Kampfstile, Gangzyklus |
| `stage.js`, `crowd.js` | Arenen und Publikum |
| `fx.js` | Partikel, Schweife, Nachbearbeitung des Bildes |
| `audio.js` | Musikschleifen, erzeugte Geräusche, Ansager |
| `data.js` | Werte und Texte der Figuren und Arenen |

Gezeichnet wird ein Zwischenbild zwischen zwei Kampfschritten, deshalb läuft es auf 75, 144 oder 240 Hz gleichmäßig. Haare rechnen immer nach der fertigen Körperhaltung. Alle Shader werden beim Laden übersetzt, damit im Kampf nichts stockt.

## Figuren neu bauen

```sh
pip install bpy numpy
npm install
tools/figuren-bauen.sh            # alle, oder z. B. tools/figuren-bauen.sh fabulosa
```

`figuren.py` modelliert Körper, Kleidung, Skelett und Mimik. `lod.mjs` ergänzt zwei leichtere Fassungen für Schatten, Spiegelung und Handys. Dieser Schritt ist Pflicht, sonst rechnet das Spiel überall mit voller Feinheit.

## Prüfen

```sh
pip install playwright pillow && playwright install chromium
```

| Aufruf | Was passiert |
|---|---|
| `npm test` | Schnelltest und Tempomessung: Zeichenaufrufe und neu übersetzte Shader pro Angriff (Soll: 0) |
| `python3 test/balance.py 400 0,1,2` | Balance: 400 Matches je Paarung über alle drei KI-Stärken, ohne zu zeichnen, etwa 8 Minuten |
| `python3 test/spam.py 8 2` | Sucht zu starke Einzelattacken: eine Seite wiederholt stur denselben Angriff |
| `python3 test/t4.py` | 90 Kämpfe KI gegen KI in der normalen Schleife, für Stabilität |
| `python3 test/t6.py` | Umarmung, Revanche und ein ganzes Turnier per Tastendruck |
| `python3 test/pops.py` | Sucht Sprünge in den Bewegungen und lose Haare |
| `python3 test/live.py` | Normale Schleife mit Menüs und Einstellungen |
| `python3 test/a1.py hit walk turn` | Bildfolgen von Bewegungen, landen in `/tmp` |
| `npm run paket && python3 test/paket.py` | Baut ZIP und Einzeldatei und startet beide ohne Internet |

Die übrigen Skripte in `test/` machen Kontaktbögen und Nahaufnahmen. In `tools/archiv/` liegen Vorstufen, die nicht mehr gebraucht werden und nicht gepflegt sind.

## Balance

Stand 26.12.2026, gemessen mit 5.940 Matches (15.081 Runden) KI gegen KI über alle Stärken, Messfehler etwa ± 1,4 Punkte:

| Figur | Gewonnene Runden |
|---|---|
| Kropotkina | 51,2 % |
| Fabulosa | 51,1 % |
| Foucorn | 47,9 % |
| Mooswilda | 49,9 % |
| HUF-9000 | 50,3 % |
| Rendite-Rüdiger | 49,6 % |

Regeln, die Endlosschleifen verhindern: Nach Tanzen, Einfrieren und Festhalten ist man kurz immun, ebenso nach vertauschten Richtungen. Wiederholte Spezialangriffe verlieren Schaden und Wirkdauer und brauchen länger. Die KI erkennt Gefahrenzonen (`hz`), Wurzeln (`gr`) und den Strahl (`duck`) je nach Stärke. Die Werte zeigen, wie die KI spielt. Ob sich das unter Menschen genauso verteilt, müssen Menschen herausfinden.

## Online stellen

Jede Änderung in `site/` auf `main` landet automatisch auf GitHub Pages (`.github/workflows/pages.yml`). Von Hand geht es unter Actions, „Spiel online stellen", Run workflow.

## Offen

- **Blender-Export:** `test/dump.py` und `tools/komplett.py` erzeugen die kompletten `.blend`-Dateien. `dump.py` passt seit dem Umbau der Haare auf die Grafikkarte nicht mehr und muss vor dem nächsten Export angepasst werden (Figur mit `raw = true` erzeugen, Haarnetz aus den Knoten berechnen). Die Dateien in `blender/` sind davon nicht betroffen.
- **Browser:** Getestet in Chromium-Browsern. Firefox und Safari fehlen noch.
