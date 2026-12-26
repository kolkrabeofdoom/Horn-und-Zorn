# Horn & Zorn

Ein 3D-Prügelspiel mit Einhörnern für den Browser. Sechs Kämpfer:innen, fünf Arenen, null Vernunft. Am Ende darfst du zuschlagen oder umarmen, beides zählt als Finisher.

![Titelbild von Horn & Zorn](docs/titel.jpg)

**[Direkt im Browser spielen](https://kolkrabeofdoom.github.io/Horn-und-Zorn/)**, am besten mit Tastatur oder Gamepad. Der erste Start lädt rund 10 MB, die Musik der Arenen kommt nach und nach dazu. Danach startet das Spiel auch ohne Netz. Chrome, Edge und Verwandte bieten auf dem Titelbild „Als App installieren“ an, dann liegt es wie ein normales Programm auf dem Rechner oder Handy. Ohne Installation gibt es in den Einstellungen einen Schalter für Vollbild.

**[Herunterladen](https://github.com/kolkrabeofdoom/Horn-und-Zorn/releases/latest)** geht auch: `Horn-und-Zorn.html` ist das ganze Spiel in einer einzigen Datei, Doppelklick genügt. Das ZIP ist für alle, die es selbst hosten wollen.

**Achtung, es blitzt:** Superangriffe arbeiten mit Lichtblitzen, Wackeln und Farbsäumen. In den Einstellungen gibt es dagegen den **ruhigen Modus**. Er ist von Anfang an eingeschaltet, wenn dein System auf „Bewegung reduzieren“ steht. Eine medizinische Prüfung ersetzt das nicht: Wer empfindlich auf Lichtblitze reagiert, sollte vorsichtig sein.

## Selbst hosten

Browser verbieten Modulen und Modelldateien den Start per Doppelklick, deshalb braucht der Ordner `site` einen Webserver. Irgendeinen, der Greis im Keller reicht. Der Inhalt von `site` oder des ZIP kommt so, wie er ist, auf den Server, gern auch in ein Unterverzeichnis. Es gibt kein Backend und keine Datenbank. Installieren und ohne Netz starten geht nur über HTTPS.

Zum Ausprobieren auf dem eigenen Rechner:

```sh
git clone https://github.com/kolkrabeofdoom/Horn-und-Zorn.git
cd Horn-und-Zorn
python3 -m http.server 8080 -d site --bind 127.0.0.1
```

Danach <http://localhost:8080> öffnen. Ohne `--bind 127.0.0.1` erreicht das ganze Heimnetz den Server, praktisch fürs Handy auf dem Sofa.

Wer Dateien in `site` ändert, ruft danach einmal `python3 tools/sw.py` auf. Sonst sehen Stammgäste weiter die alte Fassung, und geänderte Skripte in `index.html` blockiert der Browser. Die beiden Pakete aus dem Download baut `npm install && npm run paket` nach `out/`.

Gebraucht wird ein Browser mit WebGL 2 und eingeschalteter Hardwarebeschleunigung. Ohne Grafikkarte läuft automatisch eine Sparfassung. Auf Handys und Tablets misst das Spiel, wie viel Schärfe das Gerät flüssig schafft, und nimmt sich bei Hitze zurück. Wem es trotzdem zu warm in der Hand wird, der stellt unter Einstellungen die Grafik auf „Sparsam“.

## Was das Spiel über dich weiß

Nichts. Keine Cookies, keine Zählpixel, kein Konto. Einstellungen und Siege bleiben im Speicher deines Browsers. Eine Sperre in der Seite verbietet dem Browser, etwas von fremden Servern zu laden oder dorthin zu schicken. Der Ansager nimmt nur Stimmen, die laut Browser auf deinem Gerät liegen, und schweigt, wenn keine deutsche dabei ist. Wer auf GitHub Pages spielt, zeigt GitHub natürlich seine IP-Adresse, wie bei jeder Webseite dort.

## Wer hier wem eine reinhaut

![Alle sechs Figuren nebeneinander](docs/figuren.jpg)

| Figur | Wer ist das? | Spezialangriffe |
|---|---|---|
| **Kropotkina** | Bäckerin, Pogo-Legende, kein Gott, kein Sattel | Eroberung des Brotes, Direkte Aktion, Schwarzer Block |
| **Fabulosa** | Discokönigin im Exil, 140 bpm Ruhepuls | Regenbogenreflux, Glitzerkomet, Discokugel des Schicksals |
| **Foucorn** | Philosoph, Rollkragen, trifft dich zwischen den Zeilen | Panoptikum, Diskursverschiebung, Dekonstruktion |
| **Mooswilda** | Ältestes Wesen des Waldes, kompostiert gründlich | Sporenwolke, Wurzelwerk, Photosynthese |
| **HUF-9000** | Selbst gehostet, quelloffen, leicht gereizt | Ping of Death, Blue Screen, Rollback |
| **Rendite-Rüdiger** | Milliarden-Einhorn, vorbörslich, noch nie Gewinn gemacht | Mieterhöhung, Feindliche Übernahme, Trickle-down |

![Kropotkina tritt Rendite-Rüdiger in der Rossa Straße 161](docs/rossa-strasse.jpg)

## Steuerung

| | Allein | Zu zweit, links | Zu zweit, rechts |
|---|---|---|---|
| Bewegen, springen, ducken | W A S D oder Pfeile | W A S D | Pfeile |
| Schlag, Tritt, Horn | J K L | F G H | 1 2 3 (Ziffernblock) oder , . - |
| Spezial | U | R | 4 oder L |
| Super bei vollem Zorn | I | T | 5 oder Ö |
| Blocken (halten) | Leertaste | Leertaste | 0 oder M |

Jede Figur hat drei Spezialangriffe: Spezial allein, Vor + Spezial und Runter + Spezial. Block + Schlag wirft und geht durch die Deckung. Die komplette Liste samt Combos steht im Spiel unter „Steuerung“.

Gamepads funktionieren auch, in den Menüs wählt A und B geht zurück. Auf dem Handy ist das Steuerkreuz eine einzige Fläche: Wer den Daumen schräg nach oben rutschen lässt, springt nach vorn.

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| `site/` | Das Spiel: HTML, JavaScript-Module, Figuren, Bilder, Musik |
| `blender/` | Die sechs Figuren als fertige `.blend`-Dateien mit Skelett, Mimik und Bewegungen |
| `tools/` | Skripte, die Figuren, Pakete und den Offline-Vorrat bauen |
| `test/` | Automatische Kämpfe, Turnier, Zufallseingaben, Tempomessung, Bildfolgen |
| `docs/` | [Notizen zur Entwicklung](docs/entwicklung.md) und die [Flux-Prompts](docs/flux-prompts.md) |

## Zutaten

- Grafik mit [three.js](https://threejs.org) (MIT), Figuren gepackt mit [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT), Schriften Dela Gothic One und Chakra Petch (SIL OFL). Die Lizenzen liegen bei den Dateien.
- Figuren per Python-Skript in Blender modelliert und mit Skelett versehen.
- Porträts, Titelbild und Kulissen mit FLUX in InvokeAI erzeugt, Musik mit Suno.
- Programmiert zusammen mit Claude.

## Lizenz

| Was | Lizenz | Heißt kurz gesagt |
|---|---|---|
| Programmcode: `site/js`, `site/index.html`, `site/sw.js`, `tools`, `test` | [GNU AGPL 3.0](LICENSE) oder neuer | Nutzen, umbauen, weitergeben, solange der Quellcode offen bleibt. Das gilt auch für veränderte Fassungen, die nur auf einem Server laufen. |
| Bilder, Musik, 3D-Figuren: `site/img`, `site/icons`, `site/music`, `site/models`, `blender`, Bilder in `docs` | [CC BY-NC-SA 4.0](site/lizenzen/CC-BY-NC-SA-4.0.txt) | Teilen und bearbeiten mit Namensnennung und unter derselben Lizenz, aber nicht kommerziell. |
| three.js, meshoptimizer und die Schriften | MIT und SIL OFL | Liegen in `site/lib` und `site/fonts` mit ihren eigenen Lizenzen. |

Wer eine veränderte Fassung online stellt, muss den Spielenden deren Quellcode anbieten. Am einfachsten zeigt dann der Link „Quellcode und Lizenzen“ in den Einstellungen auf das eigene Repo (`site/js/main.js`).

Medien und Programm sind eigenständige Werke, die hier nur zusammen ausgeliefert werden. Als Namensnennung genügt „Horn & Zorn von kolkrabeofdoom“ mit einem Link auf dieses Repo. Bilder und Musik sind mit KI-Werkzeugen entstanden, die Lizenz gilt für sie, soweit daran Rechte bestehen.

Copyright © 2026 kolkrabeofdoom

Kein Einhorn kam zu Schaden, höchstens die Besitzverhältnisse.
