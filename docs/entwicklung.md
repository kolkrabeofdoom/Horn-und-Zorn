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

Daneben liegt `site/sw.js`, der Offline-Vorrat (siehe unten).

Gezeichnet wird ein Zwischenbild zwischen zwei Kampfschritten, deshalb läuft es auf 75, 144 oder 240 Hz gleichmäßig. Haare rechnen immer nach der fertigen Körperhaltung. Alle Shader werden beim Laden übersetzt, damit im Kampf nichts stockt. Materialien von Effekten und Arenen gehen über `entsorge` (in `unicorn.js`) in den Müll, nicht über `dispose()`: Sonst vergisst three.js den Shader mit dem letzten Material und übersetzt ihn beim nächsten Angriff neu.

Zwei Regeln in `fight.js`, die man leicht übersieht: Jeder neue Zustand fällt von allein zu Boden, außer er steht in `FLIEGT` und regelt seine Höhe selbst. Und bei der Frage „Und jetzt?“ zählen nur Treffer, die danach begonnen haben (`fin`). Sonst nimmt ein auslaufender Superangriff die Antwort vorweg.

Stoffmuster und Bodenlinien entstehen im Shader. Dort gibt es kleine Helfer, die wissen, wie groß ein Bildpunkt gerade ist: `li` zeichnet eine Linie, die unterhalb der Pixelbreite blasser statt lückenhaft wird, `we` blendet eine Welle aus, bevor sie feiner wird als das Bild. Neue Muster sollten sie benutzen, sonst flimmern sie.

## Figuren neu bauen

```sh
pip install bpy numpy
npm install
tools/figuren-bauen.sh            # alle, oder z. B. tools/figuren-bauen.sh fabulosa
```

`figuren.py` modelliert Körper, Kleidung, Skelett und Mimik. `lod.mjs` ergänzt zwei leichtere Fassungen für Schatten, Spiegelung und Handys. Dieser Schritt ist Pflicht, sonst rechnet das Spiel überall mit voller Feinheit. `packen.mjs` macht die Dateien klein genug fürs Netz: Punkte nach Gebrauch sortieren, Koordinaten auf ein Sechzehntel Millimeter runden, mit meshopt und gzip packen. Aus 25,6 MB werden so 4,7 MB ohne sichtbaren Unterschied. Das Spiel liest auch ungepackte `.glb`-Dateien, zum Ausprobieren reicht also `lod.mjs`. Die gepackten Dateien öffnet nur das Spiel, für Blender gibt es die `.blend`-Dateien. Die entstehen aus dem laufenden Spiel: `python3 test/dump.py fabulosa` schreibt Anbauteile, Mähne und Bewegungen nach `out/`, `python3 tools/komplett.py fabulosa out` baut daraus die Datei.

## Prüfen

```sh
pip install playwright pillow && playwright install chromium
```

| Aufruf | Was passiert |
|---|---|
| `npm test` | Schnelltest, Kampfregeln, Menüs und Tempomessung, etwa zwei Minuten |
| `python3 test/regeln.py` | Randfälle der Kampfregeln: Zeitablauf im Sprung, Wurf bei „Und jetzt?“, Super als letzter Treffer und so weiter. Jeder war einmal ein Fehler |
| `python3 test/menue.py` | Dialoge, Tastatur, Gamepad, Pause, Ton im Hintergrund, ausgefallene Grafikkarte, kaputte Einstellungen |
| `python3 test/affe.py 60 1500` | Der Affe an der Tastatur: 60 Kämpfe und 1.500 Klicks mit Zufallseingaben. Wacht darüber, dass niemand schwebt, hängt oder in einer Sackgasse landet |
| `python3 test/csp.py` | Inhaltsregeln im Ernstfall: Alles läuft, nichts kommt nach draußen. Mit `out/Horn-und-Zorn.html` dahinter prüft es die Einzeldatei |
| `python3 test/touch.py` | Steuerkreuz und Knöpfe mit simulierten Fingern |
| `python3 test/perf.py` | Zeichenaufrufe je Arena, Rechenzeit und neu übersetzte Shader in allen Angriffen (Soll: keine) |
| `python3 test/balance.py 400 0,1,2` | Balance: 400 Matches je Paarung über alle drei KI-Stärken, ohne zu zeichnen, etwa 8 Minuten |
| `python3 test/spam.py 8 2` | Sucht zu starke Einzelattacken: eine Seite wiederholt stur denselben Angriff |
| `python3 test/t4.py` | 90 Kämpfe KI gegen KI in der normalen Schleife, für Stabilität |
| `python3 test/t6.py` | Umarmung, Revanche und ein ganzes Turnier per Tastendruck |
| `python3 test/offline.py` | Offline-Vorrat: erster Besuch, Start ohne Server, Updates beim Laden und mitten im Spiel, falsche Prüfsumme |
| `python3 test/handy.py` | Automatik mit simulierten Handys: Schärfe, Bildtakt, Hitze, schwacher Prozessor |
| `python3 test/vollbild.py` | Schalter für Vollbild: merken, Herausrutschen im Kampf, Esc als Pause, App ohne Schalter |
| `python3 test/blitze.py` | Misst Lichtblitze normal und im ruhigen Modus, etwa 9 Minuten |
| `python3 test/pops.py` | Sucht Sprünge in den Bewegungen und lose Haare |
| `python3 test/live.py` | Normale Schleife mit Menüs und Einstellungen |
| `python3 test/a1.py hit walk turn` | Bildfolgen von Bewegungen, landen in `/tmp` |
| `npm run paket && python3 test/paket.py` | Baut ZIP und Einzeldatei und startet beide ohne Internet |

Die übrigen Skripte in `test/` machen Kontaktbögen und Nahaufnahmen.

## Sicherheit

- **Inhaltsregeln:** `site/index.html` trägt eine Content-Security-Policy. Erlaubt sind nur eigene Dateien, WebAssembly (zum Entpacken der Figuren) und genau die beiden Skripte, die in der Seite stehen. Deren Prüfsummen schreibt `tools/sw.py`. In der Einzeldatei steckt alles in der Seite, dort ist jede Verbindung gesperrt.
- **Gespeichertes** aus `localStorage` wird beim Start geprüft. Alle Seiten eines `github.io`-Kontos teilen sich diesen Speicher, da kann alles Mögliche drinstehen.
- **Ansager:** nur Stimmen mit `localService`. Chrome und Edge bieten auch solche an, die den Text an Google oder Microsoft schicken.
- **Fremder Code:** nur three.js und meshoptimizer, beide liegen unverändert bei. Neue Fassungen von Hand übernehmen und danach alle Tests laufen lassen.
- **GitHub Actions:** Die Bausteine sind auf eine Prüfsumme festgelegt, jeder Schritt hat nur die Rechte, die er braucht. Zum Aktualisieren die neue Prüfsumme aus dem Repo des Bausteins eintragen.
- **Testserver** lauschen nur auf `127.0.0.1`.

## Balance

Stand 26.12.2026, gemessen mit 5.940 Matches (15.166 Runden) KI gegen KI, Messfehler etwa ± 1,4 Punkte bei den Runden insgesamt und ± 4 bei den Matches je Stärke:

| Figur | Gewonnene Runden | Matches Fohlen | Matches Einhorn | Matches Nachtmahr |
|---|---|---|---|---|
| Kropotkina | 50,4 % | 49 % | 53 % | 50 % |
| Fabulosa | 49,8 % | 50 % | 49 % | 52 % |
| Foucorn | 50,2 % | 52 % | 51 % | 48 % |
| Mooswilda | 48,5 % | 49 % | 46 % | 46 % |
| HUF-9000 | 51,0 % | 54 % | 48 % | 52 % |
| Rendite-Rüdiger | 50,1 % | 47 % | 53 % | 52 % |

Die Grundstärke (`power` in `data.js`) gilt für alle. Dazu kommt `AIK` in `fight.js`: ein Schadensfaktor von höchstens 6 % je Figur und KI-Stärke, der nur wirkt, wenn die KI die Figur steuert. Mooswilda etwa überrollte vorher die schwächste KI und ging gegen die stärkste unter.

Regeln, die Endlosschleifen verhindern: Nach Tanzen, Einfrieren und Festhalten ist man kurz immun, ebenso nach vertauschten Richtungen. Wiederholte Spezialangriffe verlieren Schaden und Wirkdauer und brauchen länger. Die KI erkennt Gefahrenzonen (`hz`), Wurzeln (`gr`) und den Strahl (`duck`) je nach Stärke. Die Werte zeigen, wie die KI spielt. Ob sich das unter Menschen genauso verteilt, müssen Menschen herausfinden.

## Handys

Auf Geräten mit Fingerbedienung gelten eigene Stufen (`LV` in `main.js`): Oben stehen 1,75 Bildpunkte je CSS-Pixel, unten 0,75. Statt MSAA glättet dort der letzte Bildschritt die Kanten nach dem Prinzip von FXAA, das ist bei HDR-Bildern viel billiger und sieht auf feinen Displays besser aus.

- **Beim Laden** misst das Spiel, wie lange ein Bild braucht, und nimmt die schärfste Stufe unter 9 ms. Handys takten erst unter Last hoch, deshalb gibt es vor dem Herunterschalten eine Aufwärmrunde.
- **Vor jedem Kampf** misst es noch mal. Andere Arena, warmes oder abgekühltes Gerät: Es kann eine Stufe hoch oder mehrere herunter gehen.
- **Im Kampf** schaltet es nur herunter, wenn drei Sekunden lang weniger als 54 Bilder ankommen und das wirklich an der Grafikkarte liegt. Bremst der Prozessor, bleibt die Schärfe.
- **In der Pause** wird gar nicht gezeichnet, das Bild steht einfach. Nur nach Änderungen kommt ein neues.
- **Displays mit 120 Hz und mehr** zeigen gleichmäßig jedes zweite Bild. Das hält das Gerät kühl und verhindert, dass Bilder mal eine, mal zwei Runden stehen bleiben.

„Leistung anzeigen“ in den Einstellungen blendet Bilder pro Sekunde und Auflösung ein.

## Ruhiger Modus

`fx.calm` schaltet Bildblitze, Kamerawackeln, Farbsäume, Druckwellen und das Zittern bei Treffern ab und dämpft Lichter, Ringe, Funken, Strahlen und Münzen. Auf dem Titelbild ist er immer an, damit niemand erst durch ein Gewitter zu den Einstellungen muss. Neue Effekte sollten über `fx.flash`, `fx.light`, `fx.ring` und `fx.burst` laufen, dann sind sie automatisch dabei. `test/blitze.py` misst angelehnt an WCAG 2.3.1, ist aber keine medizinische Prüfung. Größter Helligkeitssprung des ganzen Bildes: normal bis zu 17 %, im ruhigen Modus unter 3 %. Fläche mit mehr als drei Blitzen pro Sekunde: normal bis zu 18 %, im ruhigen Modus höchstens 4 %.

## Offline-Vorrat

`site/sw.js` hält jede Datei unter ihrer Prüfsumme vor. Beim Start fragt das Spiel selbst nach einer neuen Fassung, denn der Browser tut das erst, wenn eine Seite zur Ruhe kommt, und ein Spiel kommt nie zur Ruhe. Geholt wird nur, was sich geändert hat. Ist die neue Fassung da, bevor das Laden fertig ist, startet das Spiel gleich mit ihr. Sonst erscheint auf dem Titelbild „Neue Fassung starten“. Welche Fassung läuft, steht unten in den Einstellungen. Stimmt eine Prüfsumme nicht, bleibt alles beim Alten. Die Liste schreibt `python3 tools/sw.py`, beim Bauen der Pakete und auf GitHub passiert das von allein. Lokal ist der Vorrat aus, damit man beim Basteln keine alten Dateien sieht. Mit `?sw` in der Adresse lässt er sich einschalten.

## Online stellen

Vorher die Fassung hochzählen (`npm version 1.0.1 --no-git-tag-version`) und `python3 tools/sw.py` aufrufen, das schreibt die Nummer auch in die Seite. Jede Änderung in `site/` auf `main` landet automatisch auf GitHub Pages (`.github/workflows/pages.yml`). Von Hand geht es unter Actions, „Spiel online stellen“, Run workflow.

Für ein Release: `npm run paket`, dann `gh release create v1.0.1 out/Horn-und-Zorn.html out/horn-und-zorn-webserver.zip`.

## Offen

- **Ruhiger Modus:** Mit Menschen testen, die ihn brauchen.
- **Browser:** Getestet in Chromium-Browsern am Rechner und auf einem Android-Handy. Firefox und Safari fehlen noch.
