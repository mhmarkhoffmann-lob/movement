# Movement

![Das Menü mit den Spielen](docs/menue.jpg)

Fünfzehn Bewegungsspiele, acht für ein oder zwei Kinder, vier für bis zu vier Personen und drei für Kleine ab drei Jahren, gesteuert mit dem ganzen Körper: laufen, hüpfen, ducken, boxen, werfen, tanzen, fliegen. Es braucht nur einen Laptop mit Webcam oder ein iPad, am besten am Fernseher. Kein Konto, keine Installation, keine Werbung.

*Fifteen webcam motion games for one to four players that run entirely in the browser. No install, no account, the camera picture never leaves your computer. The games speak German. MIT licensed, contributions welcome.*

## Spielen

**Im Browser (Windows, Mac, iPad):** <https://mhmarkhoffmann-lob.github.io/movement/> in Chrome, Edge, Firefox oder Safari öffnen, am iPad ab iPadOS 16.4. Dann „Kamera einschalten“ klicken und den Zugriff erlauben. Beim ersten Mal lädt das Spiel gut 20 MB für die Bewegungserkennung.

**Auf den Fernseher:** am sichersten per HDMI-Kabel. Kabellos geht es am Mac über das Kontrollzentrum („Bildschirmsynchronisierung“), unter Windows mit `Windows` + `K`. Danach in den Einstellungen des Spiels „Kabellos“ oder „Kabel oder ohne Fernseher“ wählen.

**Schritt für Schritt mit Bildern:** Die [Anleitung für Anfänger](https://mhmarkhoffmann-lob.github.io/movement/anleitung.html) zeigt jeden Aufbau: Laptop mit HDMI, MacBook oder Windows kabellos, Chromecast, nur PC, iPad mit und ohne Fernseher, iPhone als Kamera.

**Ohne Internet auf dem Mac:** oben auf „Code“, „Download ZIP“, entpacken und `Movement starten.command` doppelklicken. Beim ersten Mal kann macOS nachfragen: Rechtsklick, dann „Öffnen“. Zum Beenden das Terminalfenster schließen. Auf jedem Rechner mit Python 3 geht auch `python server.py`.

## Sicher spielen

- Schafft rundherum Platz: keine Möbel, Kabel, Glastische oder rutschigen Teppiche. Zwischen zwei Kindern und zum Fernseher braucht es Abstand.
- Barfuß oder mit festen Schuhen, nicht auf Socken.
- Ein Erwachsener bleibt in der Nähe. Macht Pausen, und hört auf, wenn jemandem schwindlig wird.
- Es gibt schnelle Bewegungen und Lichtblitze. Bei fotosensibler Epilepsie bitte nicht spielen.
- Die Nutzung geschieht auf eigene Gefahr, siehe [LICENSE](LICENSE).

## Datenschutz

Die Körpererkennung läuft im Browser auf eurem Gerät. Kamerabilder werden weder gespeichert noch verschickt. Namen, Einstellungen und Bestenliste bleiben im Browser. Die Nutzungsstatistik, die MediaPipe sonst an Google schickt, ist abgeschaltet (`src/pose-core.js`). Beim Spielen über den Link sieht GitHub als Betreiber des Servers wie bei jeder Webseite die IP-Adresse.

## Aufstellen

- Laptop aufgeklappt direkt vor den Fernseher, Kamera auf Bauch- bis Brusthöhe der Kinder.
- Die Kinder stehen nebeneinander, etwa zwei bis drei Meter entfernt, am besten von Kopf bis Fuß im Bild. Ohne Füße geht es auch, dann zählen Arme und Oberkörper.
- Licht von vorne, kein helles Fenster im Rücken. Andere Personen bleiben aus dem Bild.
- Zwischen den Kindern braucht es eine Armlänge Platz.

## Spiele

| Spiel | Bewegungen | Punkte |
| --- | --- | --- |
| Abenteuerlauf | auf der Stelle laufen, hüpfen, ducken, zur Seite | jeder gelaufene Meter, schnell doppelt, mit Vollgas dreifach; Sterne 10, Hindernis 20, genau im Moment 50, dem Verfolger entkommen 200, dazu Zeitbonus; Zusammenstoß minus 100 |
| Pinguin-Bowling | Arm von unten hochschwingen wirft, danach lenken: mit einem Arm zeigen oder sich zur Seite lehnen, die Kugel rollt zu dieser Stelle der Bahn, der Pfeil zeigt sie sofort | je Stern 1, je Pinguin 1, alle mit dem ersten Wurf 20 |
| Monster-Boxen | auf die Zielscheibe boxen, ducken, ausweichen | 10, 25 oder 50 je nach Genauigkeit, Ausweichen 50, ein Treffer des Monsters kostet 30 und ein Herz |
| Möwenjagd | ein ausgestreckter Arm zielt, die freie Hand schwingt schnell hoch oder zur Seite (oder boxt) und wirft den Wasserballon | je Ziel verschieden, Volltreffer und Serien zählen mehr, der Ball kostet Punkte |
| Blitzgleiter | links und rechts lehnen, hüpfen oder Arme hoch, ducken; auf Leuchtkugeln hauen gibt Extras | je Tor 50 bis 100, je schneller die Reaktion, desto mehr; im Turbo 25 je zerschlagenem Tor und 10 je Stern; die letzten 15 Sekunden zählen doppelt; ein Zusammenstoß kostet 20 |
| Beat-Party | boxen, wenn der Handschuh im Ring ankommt, treten, wenn das grüne Schuh-Schild im grünen Rahmen ankommt, beim Strahl die gezeigte Pose halten | 10, 15 oder 20 je nach Takt, ab 12 Treffern in Folge doppelt, ab 30 dreifach; eine gehaltene Pose bringt 10 je Achtel und 40 dazu; der Endspurt zählt doppelt |
| Wolkenjäger | einen Schritt nach links oder rechts gehen steuert das Flugzeug, es schießt von selbst; boxen startet eine Rakete, hüpfen zündet die Superbombe | je Gegner verschieden, Stern 10, Serien 50, Endgegner 300; ein Treffer kostet 30 und ein Herz |
| Klotz-Wumms | einen Arm zur Seite strecken schiebt den Klotz um ein Feld dorthin, gehalten rutscht er weiter; einmal über dem Kopf klatschen dreht ihn um 90 Grad nach rechts, gestrichelte Linien zeigen, wo er landet, ein Sprung schießt ihn nach unten | volle Reihe 100, zwei auf einmal 250, drei 450, Gold 50 extra, Feuerklötze doppelt, Bombe 10 je Feld; kippt der Turm um, kostet das 50 und ein Herz |

### Zu viert

Hinter der Kachel „Zu viert“ warten vier Spiele. Farbalarm, Monster-Stopp und Drachenboot gehen auch zu zweit und zu dritt, das Staffel-Rennen braucht vier.

| Spiel | So geht es | Punkte |
| --- | --- | --- |
| Farbalarm | Wer aufgerufen wird, rennt nach vorne zum Buzzer und zurück: eine Farbe, zwei Farben, alle, Rätsel („Wer hat Flügel?“) und falsche Farben, bei denen niemand rennen darf | je schneller, desto mehr |
| Staffel-Rennen | Zwei gegen zwei: Einer läuft auf der Stelle und hüpft über Hürden, bei „Wechsel!“ geht er zurück und der andere rennt nach vorne | Wechsel, Hürden und Platz |
| Monster-Stopp | Auf der Stelle zur Torte rennen, bei „Stopp!“ einfrieren. Am Ende wacht das Monster auf und alle rennen weg | Torte 150, eingefroren 15, erwischt kostet 20 |
| Drachenboot | Alle paddeln im selben Takt, lehnen sich zum Lenken und ducken sich unter Brücken, am Ende wartet die Riesenkrake | gemeinsamer Takt, Laternen, Ducken |

Jedes dieser Spiele hat zehn Level zum Freispielen, jedes mit eigener Welt und einer neuen Aufgabe. Die Sterne holt die Gruppe zusammen: Es zählt der Durchschnitt aller Punkte, beim Staffel-Rennen die Zeit des schnelleren Teams, beim Drachenboot muss die Krake besiegt sein.

| Level | Farbalarm | Monster-Stopp | Staffel-Rennen | Drachenboot |
| --- | --- | --- | --- | --- |
| 1 | eine Farbe | Rennen und einfrieren | Hürden | Laternen |
| 2 | Rätsel | es blinzelt nur | sechs Abschnitte | Felsen |
| 3 | zwei Farben | es schaut zweimal | Balken zum Ducken | Brücken |
| 4 | falsche Farben | klein machen | Eis | Strömung |
| 5 | der Reihe nach | über Marmelade hüpfen | Turbo-Streifen | Riesen-Enten |
| 6 | das Wort zählt, nicht die Farbe | das Monsterkind passt auf | ungleiche Abschnitte | Wellen |
| 7 | „Alle außer …“ | Nacht | Lavakugel | Nebel |
| 8 | nur hören | leise rennen | Gegenwind | nicht paddeln |
| 9 | merken, dann rennen | Torte zurückbringen | Dreierserien | enge Felsentore |
| 10 | alles auf einmal | alles auf einmal | alles auf einmal | alles auf einmal |

Ziele und Besonderheiten stehen in `src/games/party-levels.js`.

- Stellt euch nebeneinander, etwa drei bis vier Meter von der Kamera, alle ganz im Bild und jeder mit freiem Platz neben sich.
- Der Platz gehört zur Farbe, von links nach rechts: Orange, Grün, Pink, Blau. Rennt gerade nach vorne, nicht quer vor den anderen vorbei.
- Nach vorne heißt gut einen Meter. Haltet Abstand zu Fernseher und Tisch.

Die Regeln stehen in `src/games/party-rules.js`, die Zuordnung der Personen in `src/crew.js`.

Im Abenteuerlauf rollt in den meisten Leveln zwischendurch etwas hinter euch her, dann helfen nur schnelle Beine. Neue Landschaften kommen in `src/games/worlds.js` dazu, neue Figuren in `src/cast.js`.

### Für Kleine ab 3 Jahren

Hinter der Kachel „Für Kleine“ warten drei Spiele ohne Level und ohne Verlieren. Punkte gibt es nur bei Pfützen-Platschen. Jedes braucht nur eine Bewegung, eine Runde dauert ein bis zwei Minuten. Ein bis vier Kinder spielen zusammen: Wer im Bild ist, macht mit, wer wegläuft, fehlt nicht.

| Spiel | So geht es | Abwechslung |
| --- | --- | --- |
| Ballon-Platzen | Die Kinder sehen sich selbst wie im Spiegel. Ballons steigen auf, jede Berührung mit Hand, Kopf oder Fuß lässt sie platzen und spielt den nächsten Ton eines Kinderlieds. In manchen steckt ein Tier. Am Ende kommt der Riesenballon, den alle zusammen kaputt hauen | jede Runde eine andere Welt: Wiese, Unterwasser, Weltraum |
| Fenster putzen | Das Fenster ist voller Schaum, Matsch oder Schnee. Wischen legt ein lustiges Bild frei, hinter dem vierten Fenster steht das Kind selbst mit Krone | sechs Bilder, drei je Runde |
| Pfützen-Platschen | Zu Füßen der Kinder liegen Pfützen. Hineinhüpfen bringt 10 Punkte, hineintreten 5, dann spritzt der ganze Bildschirm voll. Der Frosch zählt doppelt, die goldene Pfütze dreifach. In den letzten 12 Sekunden regnet es, dann ist überall Wasser und alles zählt doppelt. Die Punkte gehören allen zusammen | jede Runde eine andere Welt: Wiese, Limonade im Zuckerland, Dschungel |

- Kleine Kinder stehen am besten gut zwei Meter vor der Kamera. Das Spiel holt sie von selbst näher heran.
- Bei Pfützen-Platschen müssen die Füße im Bild sein, sonst zählen nur deutliche Sprünge. Eine Runde dauert 60 Sekunden, barfuß oder mit festen Schuhen.
- Hängen bleiben kann niemand: Der Schwamm wächst mit der Zeit, und der Riesenballon platzt spätestens nach 22 Sekunden.
- Ein Erwachsener bleibt dabei und startet die Runde.

Regeln in `src/games/ballons-rules.js`, `src/games/fenster-rules.js` und `src/games/pfuetzen-rules.js`, Zuordnung der Kinder und Lupe in `src/crowd.js`. Ein neues Tier kommt in `src/games/klein-tiere.js` dazu, ein neues Bild als `assets/fenster-7.jpg` und in `PICS` in `src/games/fenster.js`.

### Beat-Party

Zehn Level zum Freispielen, jedes mit eigenem Lied, eigener Bühne und einer neuen Aufgabe. Ein Stern (45 % aller Symbole und Posen) öffnet das nächste Level, zwei Sterne gibt es ab 68 %, drei ab 90 %. Eine gehaltene Pose zählt dabei wie drei Symbole. Zu zweit genügt es, wenn einer das Ziel schafft.

| Level | Lied | Schläge pro Minute | Neu |
| --- | --- | --- | --- |
| 1 | Dschungel-Trommeln | 100 | boxen, treten, Pose halten |
| 2 | Korallen-Groove | 106 | Disco-Pose |
| 3 | Zuckerwatte-Pop | 112 | beide Hände zugleich |
| 4 | Elise-Disco (Beethoven, Für Elise) | 118 | ducken |
| 5 | Nordlicht-Beat | 122 | Symbole verschwinden vor dem Ring |
| 6 | Freude-Techno (Beethoven, Ode an die Freude) | 126 | Bomben, nicht hauen (kostet 20 Punkte und die Serie) |
| 7 | Vulkan-Rock | 130 | auf einem Bein stehen, Hand und Fuß zugleich |
| 8 | Gewitter-Drums | 134 | Symbole wechseln die Seite |
| 9 | Weltraum-Beat | 138 | Trommelwirbel |
| 10 | Mega-Party | 142 | alles auf einmal |

Runde Handschuhe sind für die Hände, links rosa, rechts blau. Grüne Schuh-Schilder sind für die Füße. Als Tritt zählt fast alles: Fuß oder Knie heben, nach vorn oder zur Seite treten, aufstampfen, hüpfen. Auf „Leicht“ ist egal, welcher Fuß es war.

Die ersten acht Schläge jedes Lieds sind zum Einspielen. Daraus misst das Spiel, wie verspätet Fernseher und Kamera sind, und gleicht es aus. Sind die Füße nicht im Bild, kommen nur Handschuhe. Auf „Schwer“ muss die richtige Hand treffen und der Takt genauer sitzen. „Arme hoch“ beendet das Spiel während dieser Pose nicht.

Schwierigkeit und Aufgaben stehen in `STAGES` (`src/games/beat-rules.js`), Tempo, Akkorde und Rhythmen in `src/games/beat-music.js`. Daraus rechnet `node tools/lieder.mjs` in wenigen Sekunden die Dateien in `assets/musik` (braucht ffmpeg). Ohne Kamera: Pfeil links und rechts boxen, Komma und Punkt treten, Leertaste hält die Pose; rechts `A` `D`, `Y` `C`, Umschalt links.

### Extras und Endgegner

- **Abenteuerlauf:** Magnet zieht Sterne an, Schild fängt einen Zusammenstoß ab, Turbo macht kurz schneller, Diamanten bringen 100 Punkte. Wer läuft, sammelt einen halben Punkt je Meter, neben der km/h-Anzeige steht ×2 oder ×3, wenn die Beine schnell genug sind. Wer gegen ein Hindernis läuft oder vom Verfolger erwischt wird, verliert 100 Punkte.
- **Pinguin-Bowling:** Pinguin mit Goldkrone 5 Punkte extra, in der letzten Runde der Königspinguin 10, in Level 10 sind es drei. Alle Sterne einer Bahn 5 extra. Der Flammenring macht aus der Kugel eine Feuerkugel. Pinguine fliegen vom Anstoß weg und reißen andere mit: Trifft die Kugel einen von außen, fliegt er quer hinüber und räumt auch den auf der anderen Seite ab („Billard“, 3 extra). Ein geräumter Split bringt 10 extra. Ab Level 4 kommen Felder dazu: Schanze, Turbofeld, Trampolin (die Kugel springt mitten in die Pinguine), Riesenkugel, Flipper-Banden und das Knallfass. Ab Level 25 wird die Bahn mit jedem Level breiter, hinten stehen mehr Pinguine (11 bis 22) und die Kamera schaut weiter von oben. Einige stecken im Eisblock: Der erste Treffer sprengt nur das Eis (1 Punkt), umfallen können sie erst beim nächsten Wurf. Dafür gibt es drei Runden mit je drei Würfen, wer schon im zweiten Wurf abräumt, bekommt 10 extra. Bowling hat 50 Level, ab Level 11 kommen Looping (5, doppelt 10), fahrende Zielscheiben (3, alle zusammen 5 extra), TNT in Mauern und zwischen den Pinguinen, Kettenreaktionen (5), ein Schneeball, der mit jedem Stern wächst, Dreierkugel, Sternenmagnet, Portale, Pendel, das Pinguin-Karussell und Riesenpinguine dazu. Ab dort liegt bei jedem Wurf eine neue Mischung auf der Bahn. Die Bahn wird ab Level 11 mit jedem Level zwei Meter länger, von 66 auf 106 Meter in Level 30, danach je Level einen Meter bis 126, mit bis zu 18 Sternen und mehr Hindernissen und Feldern (`course` in `src/games/bowling-rules.js`). Ab Level 31 kommen die großen Gadgets: Laser (räumt 26 Meter Bahn frei), Goldrausch (Sterne zählen doppelt), Raketenkugel (3, fliegt über alles hinweg), Eisblitz (alles auf der Bahn und die Pinguine frieren ein), Achterbahn und Kanone (je 5, alle Sterne auf dem Weg), Blitzkugel (der Blitz springt auf vier weitere Pinguine), drei Zielraketen und eine Schutzblase für drei Zusammenstöße. Dazu Eistürme zum Umrollen (5), Schiebetore (2 für die Lücke), Drehkreuze, Wirbelwinde (3), tanzende Pinguine und der Mega-Pinguin. Die Physik der Treffer steht in `kick` in `src/games/bowling-rules.js`.
- **Monster-Boxen:** Die Monster greifen in Serien von bis zu vier Schlägen an, springen dauernd umher und täuschen an. Eine Serie kostet höchstens ein Herz. Für kleinere Kinder: Einstellungen, „Boxen: Monster“, „Ruhiger“. Holen sie aus, prallen Schläge ab, dann hilft nur Ducken oder Ausweichen. Dreimal hintereinander ausgewichen bringt ein Herz zurück. Tempo in `src/games/boxing-rules.js`. Zehn Treffer in Folge entzünden die Feuerfäuste, sechs Sekunden zählt alles doppelt. In den letzten 28 Sekunden kommt der Endgegner des Levels, der Sieg bringt 500.
- **Möwenjagd:** Die Goldmöwe verdoppelt acht Sekunden lang die Punkte. In den letzten 17 Sekunden kommt Kapitän Krächz, der Sieg bringt 200.
- **Blitzgleiter:** Zehn Level, jedes mit eigener Welt und eigener Besonderheit, zum Freispielen. Wer das Ziel erreicht, bekommt einen Stern und öffnet das nächste Level, zu zweit genügt es, wenn einer es schafft. In den vier Spielen unten gibt es zwei Sterne beim 1,5-Fachen des Ziels und drei beim Doppelten. Die Level der übrigen Spiele stehen oben bei „Spiele“. Sind alle Herzen weg, kostet das 100 Punkte und es geht weiter. In den Einstellungen lassen sich alle Level öffnen.

  | Level | Welt | Besonderheit | Ziel |
  |---|---|---|---|
  | 1 | Leuchtschlucht | vier Richtungen | 800 |
  | 2 | Wolkenstadt | Slalom | 1200 |
  | 3 | Kristalltunnel | Doppeltore | 1350 |
  | 4 | Korallenmeer | Sterne zeigen den Weg | 1600 |
  | 5 | Lavaschmiede | Tore blinken nur kurz auf | 1700 |
  | 6 | Zuckerland | Tore drehen sich | 1800 |
  | 7 | Neonstadt | Tore springen um, erst gelb, dann grün | 1900 |
  | 8 | Eissturm | Schneesturm, kurze Sicht | 2000 |
  | 9 | Felsenring | Dreierserien | 2200 |
  | 10 | Sonnenpalast | alles auf einmal | 2400 |

  Geschaffte Tore füllen den Balken. Ist er voll, kommen Leuchtkugeln zum Draufhauen, erst der Turbo allein, dann immer zwei zur Wahl. **Turbo** kracht durch die Tore. **Blitz** schleudert den anderen herum, bremst ihn und klaut 30 Punkte. **Klecks** spritzt ihm Farbe aufs Bild (nur zu zweit). **Schild** hält 15 Sekunden und fängt einen Zusammenstoß oder Angriff ab. **Doppelt** verdoppelt 8 Sekunden lang alle Punkte. Ein Angriff bringt 50 Punkte und kostet den anderen nie ein Herz. Allein ist ein Rivale das Ziel. Das Spiel misst nebenbei die Verzögerung von Kamera und Fernseher und zieht sie von der Reaktionszeit ab, der Wert steht in den Einstellungen.
- **Wolkenjäger:** Fünfzig Level zum Freispielen, jedes schwerer als das davor: 50 Sekunden Gegner von oben, danach höchstens 45 Sekunden Endgegner. Alle zehn Level warten mehrere Endgegner nacheinander, für jeden weiteren gibt es 22 Sekunden dazu. Zu zweit fliegen beide im selben Bild und kämpfen als Team. Ein Stern für den besiegten Endgegner, zwei und drei Sterne nach dem Anteil abgeschossener Gegner. Sind alle Herzen weg, kostet das 100 Punkte und das Flugzeug ist nach kurzer Reparatur wieder da.

  Fliegende Geschenke abschießen, die Blase dahinter einsammeln: **Feuerkraft** (fünf Stufen), **Raketen**, **Schild**, **Begleiter**, **Superbombe** und **Herz**, in höheren Leveln dazu **Eiszeit** (alles steht still), **Doppelte Münzen**, **Regenbogen** (breiter Strahl), **Riese** (unverwundbar, rammt alles weg) und **Gewitter**.

  **Gegner:** 49 Arten. Jede der fünfzehn Welten hat eigene Bewohner, von Papageien über Donnerwölkchen bis zu Mondhüpfern. Dazu kommen Gegner mit eigenen Tricks: Gänse, die ohne ihren Anführer durcheinanderfliegen, ein Wolkenexpress voller Münzen, Zauberer, die sich wegzaubern, Glückswürfel, Kuppelwächter, Sanitäter, Tintenspritzer und ein Wolkendrache. Ab Level 4 sind einzelne Gegner etwas Besonderes: Riesen mit Krone, Panzer mit Schildring, Schnelle mit Blitzen, glühende Bomben und goldene Schatzträger. Beim ersten Treffen steht der Name im Bild, das Ergebnis zählt die entdeckten Arten. Verhalten in `src/games/sky-foes.js`, Figuren in `src/games/sky-figures.js`.

  **Werkstatt:** Münzen von abgeschossenen Gegnern und aus Münzbögen bleiben erhalten, auch wenn der Endgegner entkommt. Reichen sie für etwas, öffnet sich vor dem Start die Werkstatt. Gekauftes bleibt für immer, gehört allen Kindern gemeinsam und wirkt von selbst, jedes Teil lässt sich zweimal ausbauen. Wer schon Level geschafft hat, startet mit Münzen dafür.

  | Ausrüstung | Wirkung | ab Level | Münzen je Stufe |
  |---|---|---|---|
  | Bordkanone | Du startest mit mehr Feuerkraft | 1 | 50, 120, 260 |
  | Mini-Raketen | Kleine Raketen fliegen geradeaus | 1 | 70, 170, 360 |
  | Münzmagnet | Zieht Münzen und Extras an | 2 | 60, 140, 310 |
  | Energieschild | Fängt in jedem Level Treffer ab | 3 | 90, 220, 470 |
  | Faustraketen | Boxen startet mehr Raketen | 4 | 90, 220, 470 |
  | Zielraketen | Suchen sich ihr Ziel selbst | 5 | 120, 290, 620 |
  | Bombenkammer | Mehr und stärkere Superbomben | 6 | 110, 260, 570 |
  | Plasmakanone | Große Kugel, trifft alle in der Nähe | 7 | 150, 360, 780 |
  | Begleiter | Kleine Flieger schießen mit | 9 | 150, 360, 780 |
  | Panzerung | Ein Herz mehr | 10 | 160, 380, 830 |
  | Bodenbomben | Treffen Türme und Panzer am Boden | 11 | 150, 360, 780 |
  | Streuraketen | Fliegen wie ein Fächer | 13 | 190, 460, 990 |
  | Laserturm | Zielt von selbst mit Laser | 15 | 210, 500, 1090 |
  | Störsender | Löscht Geschosse, Gegner machen Pause | 17 | 210, 500, 1090 |
  | Dreh-Kanone | Schießt sehr schnell und zielt selbst | 19 | 240, 580, 1250 |
  | Blitzwerfer | Der Blitz springt von Gegner zu Gegner | 21 | 260, 620, 1350 |
  | Reparatur-Roboter | Flickt dir im Flug ein Herz | 23 | 250, 600, 1300 |
  | Pulswelle | Breite Welle, fliegt durch alles durch | 26 | 300, 720, 1560 |
  | Dauerlaser | Dicker Strahl nach vorn | 29 | 340, 820, 1770 |
  | Eiswerfer | Macht alle Gegner langsam | 32 | 330, 790, 1720 |
  | Schwachstellen-Radar | Endgegner verlieren viel mehr Kraft | 35 | 360, 860, 1870 |
  | Zwillingslaser | Zwei dicke Strahlen auf einmal | 38 | 420, 1010, 2180 |
  | Sternensäge | Kreist um dich und zersägt Geschosse | 41 | 440, 1060, 2290 |
  | Sonnenring | Explosion, die alles um dich wegfegt | 44 | 480, 1150, 2500 |

  | Level | Welt | Endgegner | Neu |
  |---|---|---|---|
  | 1 | Inselmeer | Baron Brumm | Geh nach links und rechts, du schießt von selbst |
  | 2 | Dschungelfluss | Käpt’n Käfer | Geschütztürme und Maulwürfe am Boden |
  | 3 | Gewitterfront | Donnerqualle | Gänse im Keil, erwisch den Anführer |
  | 4 | Lavafelder | Magmaul | Schwere Brocken und Bombenballons |
  | 5 | Sternenmeer | Kaiser Komet | Bumerange kommen zurück. Spar dir Superbomben für den Kaiser |
  | 6 | Eisgipfel | Yeti Zapfen | Eisblöcke zerspringen in zwei Splitter |
  | 7 | Wüstensand | Sultan Skorpion | Sandschlangen und der Wolkenexpress |
  | 8 | Lichterstadt | Direktor Blinker | Lichtschranken, flieg durch die Lücke |
  | 9 | Geisterschloss | Graf Flatterzahn | Gespenster und Zauberer, die sich wegzaubern |
  | 10 | Himmelsfestung | Admiral Donnerbart, dann Admiral Donnerbart im Schatten | Glückswürfel. Und der Admiral kommt zweimal |
  | 11 | Korallenriff | Käpt’n Kraken | Fischschwärme und Minenfelder mit Lücke |
  | 12 | Zuckerland | Madame Zuckerguss | Pulverfässer und Wackelpudding, der sich teilt |
  | 13 | Pilzwald | General Pilzkopf | Schildkröten, triff sie offen. Trommler machen alle schneller |
  | 14 | Schrottplanet | Schrauben-Rex | Panzer fahren am Boden |
  | 15 | Mondbasis | Mondauge | Diebische Elstern klauen Münzen |
  | 16 | Nachtinseln | Baron Brumm in Gold | Bienenstöcke, je länger sie leben, desto mehr Bienen |
  | 17 | Abendwald | Käpt’n Käfer in Gold | Jäger schießen Raketen, die dir folgen. Schieß sie ab |
  | 18 | Blitzgebirge | Donnerqualle in Gold | Sanitäter flicken die anderen, schieß sie zuerst ab |
  | 19 | Glutnacht | Magmaul in Gold | Laseraugen zielen auf dich, geh weg vom roten Strich |
  | 20 | Kaiserreich | Mondauge, dann Kaiser Komet in Gold | Zwei Endgegner hintereinander |
  | 21 | Polarlicht | Yeti Zapfen in Gold | Kuppelwächter schützen ihre Freunde, triff den in der Mitte |
  | 22 | Oasenweg | Sultan Skorpion in Gold | Mutterschiffe schicken immer neue Gegner |
  | 23 | Neonnacht | Direktor Blinker in Gold | Blitz-Zwillinge, flieg nicht zwischen ihnen durch |
  | 24 | Spukwald | Graf Flatterzahn in Gold | Überall Gespenster |
  | 25 | Münzgewölbe | Madame Zuckerguss in Gold | Schatzflug: Sammle so viele Münzen, wie du kannst |
  | 26 | Tiefsee | Käpt’n Kraken in Gold | Tintenspritzer nehmen dir die Sicht |
  | 27 | Lakritzberge | Madame Zuckerguss im Schatten | Spreng die Fässer |
  | 28 | Roboterwerk | Schrauben-Rex in Gold | Panzer und Laser |
  | 29 | Kraterfeld | Mondauge in Gold | Felsen und Mutterschiffe |
  | 30 | Admiralsflotte | Schrauben-Rex im Schatten, dann Admiral Donnerbart in Gold | Der Wolkendrache. Triff seinen Kopf |
  | 31 | Eisinseln | Baron Brumm aus Eis | Der Baron friert |
  | 32 | Feuerdschungel | Käpt’n Käfer im Schatten | Alles brennt |
  | 33 | Traumwolken | Donnerqualle im Schatten | Große Schwärme |
  | 34 | Kristallvulkan | Magmaul aus Eis | Heißes Eis |
  | 35 | Milchstraße | Kaiser Komet im Schatten | Schatzflug durch die Sterne |
  | 36 | Schneewüste | Sultan Skorpion aus Eis | Schlangen im Schnee |
  | 37 | Goldstadt | Direktor Blinker im Schatten | Schranken und Laser |
  | 38 | Vampirnacht | Graf Flatterzahn im Schatten | Der Graf hat Hunger |
  | 39 | Giftsumpf | General Pilzkopf in Gold | Zäh und stachelig |
  | 40 | Das große Duell | Käpt’n Kraken im Schatten, dann Yeti Zapfen im Schatten | Zwei starke Endgegner |
  | 41 | Perlenmeer | Käpt’n Kraken aus Eis | Schatzflug im Riff |
  | 42 | Eiscremeberg | Madame Zuckerguss aus Eis | Süß und gefährlich |
  | 43 | Zauberwald | General Pilzkopf im Schatten | Schranken im Wald |
  | 44 | Eisenwüste | Schrauben-Rex aus Eis | Der Boden bebt |
  | 45 | Dunkler Mond | Mondauge im Schatten | Augen überall |
  | 46 | Sternensturm | Kaiser Komet aus Eis | Der Himmel ist voll |
  | 47 | Drachenvulkan | Magmaul im Schatten | Riesen und Laser |
  | 48 | Ewiges Eis | Yeti Zapfen aus Eis | Nichts bleibt ganz |
  | 49 | Letzte Nacht | Graf Flatterzahn aus Eis, dann Direktor Blinker aus Eis | Fast geschafft |
  | 50 | Wolkenkrone | Kaiser Komet in Gold, dann Käpt’n Kraken in Gold, dann Admiral Donnerbart im Schatten | Das große Finale: drei Endgegner |

  Regeln in `src/games/sky-rules.js`, Level in `src/games/sky-stages.js`, Ausrüstung und Preise in `src/games/sky-gear.js`, Welten und Figuren in `src/games/sky-art.js`.

- **Klotz-Wumms:** Zehn Level zum Freispielen, je 120 Sekunden, das Feld ist 7 Felder breit und 16 hoch. Ziel ist eine Zahl voller Reihen, zwei Sterne gibt es beim 1,5-Fachen, drei beim Doppelten. Nach je vier Reihen kommt eine Bombe. Der Rahmen unten zeigt, wo der Klotz landet, das runde Fenster zeigt den nächsten. Sind alle Herzen weg, kostet das 100 Punkte und ein neuer Turm beginnt.

  | Level | Welt | Besonderheit | Reihen |
  |---|---|---|---|
  | 1 | Blumenwiese | kleine Klötze | 3 |
  | 2 | Wolkenburg | längere Klötze | 4 |
  | 3 | Schatzhöhle | Goldklötze | 5 |
  | 4 | Tempelruine | Mauer mit Lücken | 6 |
  | 5 | Eisland | Eis taut erst, dann geht es weg | 7 |
  | 6 | Vulkan | schnelle Feuerklötze | 7 |
  | 7 | Chaos-Labor | von unten schiebt sich eine Reihe nach | 10 |
  | 8 | Zuckerland | dicke Klötze aus fünf Teilen | 9 |
  | 9 | Neonnacht | es ist dunkel | 9 |
  | 10 | Sternenturm | alles auf einmal | 10 |

  Regeln und Steuerung in `src/games/klotz-rules.js`, Welten und Aussehen in `src/games/klotz-art.js`.

Die Ansagen sind Aufnahmen in `assets/stimme/`, die Sätze dazu stehen in `src/voice.js`. Fehlt eine Aufnahme, spricht der Computer.

Die Kraft der Endgegner beim Boxen und bei der Möwenjagd richtet sich danach, wie gut die Kinder vorher getroffen haben.

Vor jedem Spiel wählt ihr „Allein“ oder „Zu zweit“. Allein folgt das Spiel dem Kind, das gewählt hat, auch wenn jemand durchs Bild läuft.

**Zuschauer auf der Couch stören nicht.** Vor dem Start sucht sich das Spiel die Spieler aus: Es zählt, wer steht und vorne ist. Im Kamerabild seht ihr den Namen über dem Kopf. Ist die falsche Person markiert, hebt das Kind, das spielen will, kurz eine Hand. Mit dem Herunterzählen rastet die Zuordnung ein, neben dem Namen erscheint ein Schloss. Danach übernimmt niemand sonst die Figur. Wer kurz aus dem Bild war, wird an Platz, Größe und Kleidung wiedererkannt; dafür merkt sich das Spiel nur die Farben von Oberteil und Hose, bis die Seite geschlossen wird, und schickt nichts weg. Kind tauschen: Das alte geht weg oder setzt sich, das neue stellt sich auf den Platz, nach wenigen Sekunden ist es dran. In den Spielen für Kleine spielt weiter jeder mit, der im Bild ist.

**Aneinander vorbeilaufen ist erlaubt.** Verdeckt ein Kind das andere, geht dessen Figur im Spiel dahinter weiter, und jedes behält seine Figur. In dem kurzen Moment zählen Schläge und Sprünge nicht, damit nichts aus Versehen auslöst. Bei „Zu viert“ gehört die Farbe weiter zum Platz.

**Das Kamera-Symbol neben dem Namen** zeigt, ob ihr im Bild seid: Grün mit Figur heißt erkannt. Orange mit Pfeil heißt, gleich seid ihr draußen. Rot und pulsierend heißt, die Kamera sieht euch nicht, geht in Richtung des Pfeils. In den Spielen für Kleine gibt es ein Symbol für alle.

Schnellere Schritte machen die Figur schneller. Die fünf besten Ergebnisse je Spiel bleiben im Browser gespeichert.

Das kleine Kamerabild unten zeigt, was die Kamera sieht. Grüner Rahmen: alle sind ganz im Bild. Gelber Rahmen: Der Hinweis darüber sagt, was zu tun ist.

## Level

Alle Spiele haben je zehn Level zum Freispielen, Pinguin-Bowling und Wolkenjäger fünfzig, jedes schwerer als das davor, mit eigener Welt, eigenem Musiktempo und einer Besonderheit. Wer das Ziel erreicht, bekommt einen Stern und öffnet das nächste Level, zu zweit genügt es, wenn einer es schafft. Zwei Sterne gibt es beim 1,5-Fachen, drei beim Doppelten. Der Fortschritt bleibt im Browser gespeichert. In den Einstellungen lassen sich alle Level öffnen.

#### Abenteuerlauf

| Level | Ort | Neu dazu | Ziel |
|---|---|---|---|
| 1 | Zuckerwiese | zum Kennenlernen | 900 |
| 2 | Gletscher | Lawine! Lauf schneller | 1150 |
| 3 | Palmental | zwei Hindernisse kurz nacheinander | 1300 |
| 4 | Chaos-Labor | Wände, die hin und her wandern | 1450 |
| 5 | Kristallhöhle | Es ist dunkel. Hindernisse tauchen spät auf | 1600 |
| 6 | Vulkanburg | drei Hindernisse hintereinander | 1800 |
| 7 | Pudermond | Riesensprünge! Hol dir die hohen Sterne | 1950 |
| 8 | Tempelwald | Wächter rollen dir entgegen | 2150 |
| 9 | Asteroidengürtel | Brocken fallen vom Himmel | 2350 |
| 10 | Sternengipfel | Alles auf einmal! | 2550 |

#### Pinguin-Bowling

| Level | Ort | Neu dazu | Ziel |
|---|---|---|---|
| 1 | Polarlicht | zum Kennenlernen | 60 |
| 2 | Winterwald | Roll durch den Feuerring, dann schmelzen Schneemänner | 70 |
| 3 | Zuckerbahn | Zwei Gruppen! Triff einen von außen, dann fliegt er hinüber | 80 |
| 4 | Kristallhöhle | Schanze! Spring über die Schneemänner | 90 |
| 5 | Dschungelbahn | Turbofeld! Und Pinguine rutschen als Zug | 96 |
| 6 | Korallenriff | Trampolin! Spring mitten in die Pinguine | 100 |
| 7 | Weltraumbahn | Riesenkugel! Aber Vorsicht, Strudel | 104 |
| 8 | Neonstadt | Flipper-Banden! Und Mauern mit Lücke | 108 |
| 9 | Lavaschmiede | Knallfass! Triff es, dann fliegen alle | 114 |
| 10 | Sonnenpalast | Alles auf einmal und drei Könige! | 120 |
| 11 | Wolkenschloss | Looping! Roll genau in die Mitte | 145 |
| 12 | Blumenwiese | Zielscheiben fahren über die Bahn. Roll sie um! | 160 |
| 13 | Zirkusarena | TNT sprengt die Mauer. Ziel auf die rote Kiste! | 170 |
| 14 | Sturmgipfel | Schneeball! Er wächst mit jedem Stern | 125 |
| 15 | Zauberlabor | Pinguin-Karussell mit TNT in der Mitte | 160 |
| 16 | Mondschlucht | Dreierkugel! Aus einer werden drei | 130 |
| 17 | Ballonfest | Magnet! Er holt alle Sterne zu dir | 150 |
| 18 | Asteroidenfeld | Portal! Rein und weiter vorne wieder raus | 150 |
| 19 | Vulkanland | Pendel! Schlüpf vorbei, wenn es zur Seite schwingt | 145 |
| 20 | Riesennacht | In der letzten Runde kommt der Riesenpinguin! | 185 |
| 21 | Honigwald | Doppel-Looping! Zweimal rundherum | 225 |
| 22 | Kristallpalast | Kettenreaktion! Eine Kiste zündet die nächste | 210 |
| 23 | Tiefsee | Schneeball und Dreierkugel in der Strömung | 155 |
| 24 | Regenbogenbahn | Magnet, Looping und Schneeball | 200 |
| 25 | Geisterstadt | Portale, Pendel und Mauern | 160 |
| 26 | Wüstensturm | Zielscheiben überall und zwei Riesen | 165 |
| 27 | Sternenhafen | Portal, Doppel-Looping, Strudel | 175 |
| 28 | Drachenschmiede | TNT auf der Bahn und bei den Pinguinen | 230 |
| 29 | Himmelstor | Drei Kugeln, Looping, Pendel, Strömung | 180 |
| 30 | Galaxie-Finale | Alles, was es gibt, und drei Riesen! | 270 |

Ab Level 11 gibt es zwei Sterne beim 1,25-Fachen und drei beim 1,5-Fachen. Die Ziele steigen dort nicht von Zeile zu Zeile, weil auf jeder Bahn anders viel zu holen ist, aber jedes Level verlangt einen größeren Anteil davon.

#### Monster-Boxen

| Level | Ort | Endgegner | Neu dazu | Ziel |
|---|---|---|---|---|
| 1 | Festwiese | Plüschi | zum Kennenlernen | 1800 |
| 2 | Wolkenring | Zottel | Goldene Zielscheiben zählen dreifach | 2000 |
| 3 | Mondschlucht | Rumpel | Stampfer! Hüpf hoch | 2150 |
| 4 | Dschungelring | Knurps | Box die Kokosnüsse weg | 2250 |
| 5 | Blubberlabor | Blubb | Hau die Schutzblase kaputt | 2400 |
| 6 | Eissturm | Frostzahn | Das Monster springt blitzschnell weg | 2500 |
| 7 | Donnerplanet | Donnerbauch | Bei halber Kraft wird es wütend | 2600 |
| 8 | Neonnacht | Grollo | Licht aus! Triff die leuchtende Scheibe | 2700 |
| 9 | Lavaring | Magmaro | Fünf Schläge hintereinander! | 2800 |
| 10 | Königsarena | König Wummbo | König Wummbo kann alles! | 3000 |

#### Möwenjagd

| Level | Ort | Neu dazu | Ziel |
|---|---|---|---|
| 1 | Sonnenstrand | zum Kennenlernen | 700 |
| 2 | Abendbucht | Nicht den Wasserball treffen | 720 |
| 3 | Zuckerküste | Möwen mit Helm zweimal treffen | 740 |
| 4 | Eisbucht | Diebe stürzen herab. Triff sie, bevor sie klauen | 760 |
| 5 | Dschungelbucht | Achtung, ganze Schwärme! | 810 |
| 6 | Feuerinsel | Knallkugeln treffen alles ringsum | 870 |
| 7 | Kristallgrotte | Es ist dunkel. Leuchte die Möwen an | 980 |
| 8 | Neonhafen | Geistermöwen verschwinden immer wieder | 1000 |
| 9 | Sturmküste | Der Wind bläst alles davon | 1010 |
| 10 | Goldküste | Kapitän Krächz bringt seinen Zwilling mit! | 1030 |

Die Werte stehen in `STAGES` in `src/games/run-rules.js`, `bowling-rules.js`, `boxing-stages.js` und `gulls-rules.js`, die gemeinsame Auswahl mit Schlössern und Sternen in `src/stages.js`. Dort steht auch, wie ein neues Spiel zehn Level bekommt.

### Leben und neuer Versuch

Beim Laufen, Boxen, Gleiten, Fliegen und bei Klotz-Wumms gibt es je Level drei Herzen, ein Zusammenstoß oder Treffer kostet eins. Sind alle weg, kostet das 100 Punkte zusätzlich, nach kurzer Pause geht es weiter. Das geht beliebig oft. Der erste Stern füllt die Herzen wieder. In den Einstellungen gibt es auch fünf Herzen oder keine.

Am Ende startet „Nochmal“ dasselbe Level, daneben geht es zum nächsten, sobald es offen ist. Die Bestenliste zeigt, wie viele Versuche es gebraucht hat.

## Zurück ins Menü

Unten rechts auf „Zurück“ klicken, `Esc` drücken oder beide Hände gut zwei Sekunden über dem Kopf halten. Das führt immer genau einen Bildschirm zurück, vom Spiel also zur Levelauswahl und von dort ins Menü. In den Spielen für Kleine geht es nur mit Knopf oder `Esc`, denn kleine Kinder reißen ständig die Arme hoch.

## Musik

Im Hintergrund läuft Klassik in modernen Fassungen, je höher das Level, desto schneller. Jedes Spiel beginnt mit seinem eigenen Stück, danach laufen alle Stücke gemischt durch, auch über Level und Runden hinweg. Keines kommt wieder, bevor alle dran waren. In den Einstellungen lässt sie sich unter „Musik“ gegen die elektronische Musik mit eigenem Stück je Level tauschen.

| Spiel | Beginnt mit |
| --- | --- |
| Menü und Siegerehrung | Vivaldi, Der Frühling |
| Abenteuerlauf | Rossini, Wilhelm Tell |
| Pinguin-Bowling | Strauss, An der schönen blauen Donau |
| Monster-Boxen | Beethoven, 5. Sinfonie |
| Möwenjagd | Joplin, The Entertainer |
| Blitzgleiter | Vivaldi, Der Sommer |
| Wolkenjäger | Wagner, Walkürenritt |
| Klotz-Wumms | Mozart, Rondo alla Turca |
| Farbalarm | Tschaikowsky, Neapolitanischer Tanz |
| Monster-Stopp | Grieg, In der Halle des Bergkönigs |
| Drachenboot | Dvořák, Aus der Neuen Welt |
| Staffel-Rennen | Offenbach, Cancan |
| Fenster putzen | im Wechsel das Kinderlied „Ah, vous dirai-je, Maman“ (Morgen kommt der Weihnachtsmann) nach Mozarts Art und Tschaikowsky, Tanz der Zuckerfee |
| Pfützen-Platschen | Schubert, Die Forelle |

Die Werke sind gemeinfrei. Satz und Klang sind eigener Code ohne fremde Aufnahmen: `node tools/klassik/bauen.mjs` rechnet die Dateien `assets/musik/klassik-*.mp3` und die beiden Beethoven-Lieder von Beat-Party (braucht ffmpeg). Welches Stück wo läuft, steht in `src/klassik.js`.

## Tasten

`1` bis `9` und `0` wählen, `←` und `→` in der Levelauswahl blättern, `Esc` zurück ins Menü, `F` Vollbild, `M` Musik, `X` Messwerte und Skelett einblenden.

Ohne Kamera: links Pfeiltasten, Leertaste (laufen), Enter (werfen, boxen, bei Klotz-Wumms drehen); Möwenjagd und die Spiele für Kleine mit der Maus; rechts `W` `A` `S` `D`, Umschalt links, `E`. Spiele zu viert: `1` bis `4` gedrückt halten (nach vorne), `Q` `W` `E` `R` oder Leertaste (laufen), Enter (paddeln), Pfeiltasten (lehnen, ducken).

## iPhone als Kamera

In den Einstellungen des Spiels lässt sich die Kamera wählen. Während der Mac kabellos spiegelt, muss das iPhone per USB-Kabel am Mac hängen.

## Wenn das Bild ruckelt

Das Spiel schaltet von selbst Auflösung und Lichteffekte herunter. Bleibt es zäh: Einstellungen, „Grafik“, „Schnell“.

## Technik

Reines HTML und JavaScript ohne Bauschritt. `server.py` liefert die Dateien nur auf dem eigenen Rechner aus. Körpererkennung: MediaPipe Pose Landmarker (genaues Modell, auf langsamen Rechnern automatisch das schnelle; zu viert das schnelle auf zwei überlappenden Bildhälften). Grafik: three.js. Physik: Rapier.

## Mitmachen

Fehler und Ideen gern als [Issue](https://github.com/mhmarkhoffmann-lob/movement/issues), Änderungen als Pull Request.

- Starten mit `python3 server.py --kein-browser`, dann <http://localhost:8347> öffnen. Dateien ändern, Seite neu laden, fertig.
- Tests: `node --test tests/*.test.mjs` (Node 22, keine Pakete nötig).
- Ohne Kamera testen: „Ohne Kamera mit Tastatur ansehen“. Mit `X` erscheinen Skelett und Messwerte.
- Nur eigene oder frei lizenzierte Figuren, Bilder und Musik. Bekannte Marken und Filmfiguren nehmen wir nicht auf.
- Mit einem Beitrag stellst du ihn unter die Lizenz dieses Projekts.

## KI-Hinweis

Der Code entstand mit Claude Code. Die Bilder in `assets/` und die Ansagerstimme in `assets/stimme/` sind mit KI erzeugt (Higgsfield, Stimme über ElevenLabs), es spricht kein echter Mensch. Die Musik ist aus eigenem Code berechnet (`tools/lieder.mjs`, `tools/klassik`).

## Lizenz

Code und Musik: [MIT](LICENSE). Für Bilder, Stimme und fremde Bibliotheken siehe [LIZENZEN.md](LIZENZEN.md).
