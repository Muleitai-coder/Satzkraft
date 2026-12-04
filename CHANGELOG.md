# Versionshistorie

In dieser Datei werden alle nutzerrelevanten Änderungen an Satzkraft dokumentiert. Das Format orientiert sich an „Keep a Changelog“; die Versionsnummern folgen `MAJOR.MINOR.PATCH`.

> Hinweis zur Rückschau: v0.15.0 bis v0.16.0 wurden nachträglich aus dem heute unter `docs/historie/BRIEFING-CODEX-BIS-v0.32.0.md` archivierten Briefing rekonstruiert. Für diese Zwischenstände existieren keine getrennten Git-Tags oder sicher belegten Veröffentlichungstage. Ab v0.17.0 wird jede Version zum Release-Zeitpunkt hier gepflegt.

## [Unreleased]

## [0.41.3] – 2026-12-04

- In der geöffneten Übung steht der Titel vor dem Start, beim Training und bei der Korrektur gleich dicht unter der Kategorie.
- Während der Eingabe eines Satzwerts mit der Bildschirmtastatur verschwindet die Pausenleiste. Die Satzpause läuft weiter. Beim Schließen der Tastatur zeigt die Leiste den aktuellen Stand.
- Der aktive Tab in der Fußleiste erhält eine abgerundete, dezent neongrüne Fläche hinter Symbol und Beschriftung.

## [0.41.2] – 2026-12-04

- Die Wochenbalken füllen sich bei jedem Fortschrittsstand im selben Neongrün wie der aktive Wochentag.
- Training, Pläne und Aktivität teilen sich eine einzige Menüleiste am unteren Bildschirmrand.

## [0.41.1] – 2026-12-04

- Das Home-Bildschirm-Symbol verwendet die aktuellen SK-Bilddateien mit einer eigenen Cache-Adresse.
- Volle und anteilige Wochenbalken zeigen den Trainingsfortschritt in Grün. Die gewählte Woche hat einen separaten Rahmen.
- Beim Öffnen oder Schließen einer Übung behalten benachbarte Satzfelder ihren Inhalt und ihre Darstellung.
- In Pläne und Aktivität bleibt die Fußleiste beim Scrollen und Wechseln auf derselben Höhe wie im Training.

## [0.41.0] – 2026-12-04 · Berlin Neon

- Die bestehende Webadresse öffnet Berlin Neon mit den Bereichen Training, Pläne und Aktivität.
- Beim Wechsel lädt die App im bisherigen Browserprofil den aktiven Plan samt Trainingswerten. Die einmalige Meldung nennt den gefundenen Plan, die Woche und erfasste Workouts und Sätze.
- Die Gesamtbilanz zeigt Workouts, bewegtes Gewicht und Sätze. Die Workoutliste lässt sich nach Woche, Monat, Jahr und Trainingsplan filtern und als detailliertes PDF exportieren.
- Im Programmeditor und in den Aktivitätsfiltern verwenden Auswahlfelder denselben Baustein.


### Hinzugefügt

- Auswertung und Trainingsprotokoll erzeugen eine echte, durchsuchbare PDF lokal auf dem Gerät. Die Datei lässt sich herunterladen oder über das Teilen-Menü sichern; PDF-Erstellung funktioniert auch ohne Browser-Druckdialog und offline.

- Separates Capacitor-iPhone-Projekt für den kostenlosen persönlichen Test per Xcode. Mitgelieferte Offline-Dateien, nativer lokaler Speicher, iOS-Dateifreigabe für Backups, Schutz bei Speicherfehlern und abgebrochener Sicherung sowie Anpassung an Tastatur und Systemleisten.
- Kurze Anleitung zur Einrichtung des Personal Teams und zur physischen Abnahme auf dem iPhone 17 Pro mit iOS 27.0.1. Xcode-Kompilierung, Signierung und Geräteinstallation sind noch offen. Der Pilot wurde ursprünglich mit Web-Stand 0.38.0 begonnen; der aktuelle gemeinsame Quellstand steht im neuesten Releaseabschnitt.

### Korrigiert

- Übungsdetails im Training verwenden die tatsächliche Programmübung und deren gespeicherte Erfassung, auch ohne passende Bibliothekszuordnung. Eindeutige kompatible Aliasse erscheinen wieder im Bibliotheksverlauf; Tauschhistorien werden getrennt gehalten.
- Die letzte Leistung zeigt Zeit und Gewicht gemeinsam sowie ausdrücklich 0 kg beziehungsweise fehlendes Gewicht.
- Der PDF-Knopf erfüllt auch auf schmalen iPhone-Ansichten die Mindestgröße von 44 × 44 Pixeln. Der optionale Browserdruck erhält lesbare Farben im Dunkelmodus und ungekürzte Titel.

- Der Knopf „Zuletzt … Verlauf“ öffnet für alle Übungen wieder dieselbe kompakte Wochenübersicht mit Satzwerten und gegebenenfalls Volumen und Verlaufskurve. Übungsdetails bleiben getrennt über den Übungsnamen erreichbar. Die unterschiedliche Weiterleitung war beim Bibliotheksausbau vor Einführung des Testmodus entstanden.
- „Verlauf“ im Training prüft neben dem Übungsnamen auch Gewichtserfassung und Seitenregel. Beispielsweise öffnen gewichtete „Step Ups“ wieder ihre gespeicherten Satzwerte statt der leeren Detailansicht für „Step-ups“ ohne Gewicht. Bestehende Trainingsdaten bleiben unverändert.
- Xcode-Einrichtung für den Intel-Mac von 2019: Xcode 27 setzt einen Apple-Chip voraus. Die Anleitung verwendet stattdessen Xcode 26.6 Universal und kennzeichnet den Test mit iOS 27.0.1 weiterhin als offen.

## [0.39.0] – 2026-10-25

### Korrigiert

- Beschädigte lokale Trainingsdaten bleiben auch bei Hintergrundwechsel und Schließen erhalten. Ein geschützter Rettungsmodus erlaubt Rohdatenexport und einen ausdrücklich bestätigten Neustart.
- Gelöschte Vorblöcke hinterlassen keine ungültigen Folgeblock-Verweise in unmittelbar erstellten Backups.
- Vollständige Backups können mehr als 50 Programme enthalten. Dateiimport, Textprüfung, Export und neue Speicherstände nutzen ein gemeinsames 20-MB-Limit in UTF-8; rohe Notfallexporte bleiben möglich.
- Wiederherstellung überschreibt den aktuellen Stand erst nach Bestätigung der geprüften Sicherheitskopie. Der Backupstatus spricht präzise von Export.
- Native Pakete werden anhand des aktuellen Quellfingerprints und ihrer Dateihashes auf Aktualität geprüft. Die WKWebView erhält genau einen Erzeugungspfad.

### Geändert

- Gemeinsame Quellbereiche unter `src/` mit abhängigkeitenfreiem Web-Build, zentralen Gestaltungswerten, Architekturprüfung und verbindlichen Entwicklungsregeln. Web und iPhone nutzen dieselbe Grundlage.
- Seitenzoom ist wieder erlaubt; fokussierte Satzfelder bleiben gut lesbar.

## [0.38.0] – 2026-10-22

### Entfernt

- Den gesamten eingebauten Gerätetest: Admin-Einstieg, Testansichten, Geräte-/iOS-Auswahl, Berichte und gesonderten Trainingsmodus. Auch Skript, Offline-Cache-Eintrag und Veröffentlichungsliste sind bereinigt.

### Geändert

- Auch nach einem zuvor aktiven Testmodus öffnet die App den normalen Trainingsbereich. Echte Trainingsdaten bleiben getrennt von ungenutztem altem Testbestand; keine automatische Löschung oder Übernahme. Alte markierte Testbackups werden weiterhin vor einer Wiederherstellung abgelehnt.
- Eine kurze externe Handy-Checkliste ersetzt die Anleitung in der App. Ein separat ausführbarer WebKit-Test mit iPhone-17-Pro-Profil prüft die normale Oberfläche per Touch, reduzierte Höhe, reservierte Bildschirmränder, Offline-Eingaben und Cache-Neustart bei Serverausfall. Das ist keine physische iOS-Abnahme.

### Behoben

- Der im Touch-Test zu schmale Stoppknopf und die übrigen Knöpfe der unteren Trainingsleiste erhalten mindestens 44 px Breite. Satzfelder zeigen beim Eingeben 16 px große Zahlen.

## [0.37.0] – 2026-10-22

### Geändert

- Der geführte Offline-Test zeigt Aufgabe, kurze Stichpunkte und echte Satzfelder gemeinsam. Ein fester Kopf erinnert an die einzutragenden Werte; „Passt · Weiter“ führt direkt zur nächsten Aufgabe, ohne die Anleitung öffnen oder schließen zu müssen.
- Im Testbereich erscheint nur die benötigte Satzzeile. Die Erfassungs-, Speicher- und Timerfunktionen der normalen App bleiben in Verwendung. Bei Zahlenaufgaben wird „Weiter“ erst mit den angegebenen Werten freigegeben; das Ergebnis bestätigt weiterhin der Nutzer selbst.
- Auswahlmöglichkeiten und Berichte liegen im separaten Testmenü. Modell und iOS-Version werden zu Beginn gewählt; weitere Angaben bleiben eingeklappt. Bibliotheksansichten erhalten einen kurzen Aufgabenhinweis.
- Nach einem App-Update führt ein direkter Knopf zum neuen Testlauf. Vorhandene Berichte und echte Trainingsdaten bleiben erhalten.

## [0.36.0] – 2026-10-22

### Geändert

- Der iPhone-Offline-Test begleitet mit einzelnen Aufgaben, konkreten Testwerten, erwarteten Ergebnissen und einer einfachen Rückfrage nach jeder Durchführung. Online-Vorbereitung und Wiederlade-Vergleich laufen automatisch.
- Direkte Aktionen öffnen Trainingsfelder, Stoppuhr, Übungssuche und Backup-Wiederherstellung. Ein sichtbarer Aufgabenhinweis führt aus dem Training zur Ergebnisfrage zurück. Die Bibliothek beendet zuvor das Testtraining, damit eigene Übungen angelegt werden können.
- Der genaue Aufgabenstand bleibt über App-Neustarts erhalten. Fehler und ausgelassene Schritte werden mit einer Notiz dokumentiert; am Ende folgt ein eigener Abschluss. Geräteverwaltung und technische Details sind eingeklappt.

## [0.35.1] – 2026-10-21

### Geändert

- Der Geräteassistent wird passend zur App-Version geladen, damit nach einem Update keine alte Eingabemaske aus dem Offline-Cache angezeigt wird.
- Im iPhone-Gerätetest lässt sich die installierte iOS-Version direkt auswählen. „Andere Version / Beta“ öffnet eine genaue freie Eingabe; vorhandene Versionsangaben bleiben erhalten.

## [0.35.0] – 2026-10-21

### Hinzugefügt

- Einstellungen → Admin & Tests: geführte Offline-Abnahme mit zehn Schritten auf physischen iPhones; iPhone 17 Pro vorausgewählt, iOS-Version und Safari/Home-Bildschirm-App je Lauf dokumentiert.
- Getrennter Testbereich mit synthetischem Training, eigenem Speicher und eigener Fenstersperre. Der Testmodus übersteht App-Neustarts; echte Trainingsdaten bleiben getrennt. Testbackups sind gegen Verwechslung beim Wiederherstellen markiert.
- Bereitschaftscheck für lokale Speicherung, Offline-Steuerung und Cache; Wiederlade-Prüfpunkte vergleichen Satzwerte und pausiertes Training. Physische Schritte werden bewusst vom Nutzer bestätigt.
- Lokale Geräteübersicht mit Einzelbefunden, JSON-Export und begrenztem Import von Berichten weiterer iPhones. Keine automatische Geräteabnahme oder Übertragung.

## [0.34.0] – 2026-10-13

### Hinzugefügt

- Persönliche Übungsbibliothek mit Erstellen, Auswahl im Programmeditor, eigener Variante integrierter Übungen, Bearbeiten und Archivieren. Vollständige Backups erhalten Definitionen und Verlauf; persönliche Programmdateien enthalten die benötigten Definitionen.
- Vollbild-Übungsdetails mit Technik, letzter Leistung und Verlauf über aktive sowie archivierte Trainingsblöcke.
- Neue Satzprotokolle bewahren den damaligen Übungsnamen und die Erfassungsregeln. Alte Einträge bleiben unbestätigt statt nachträglich geratene Angaben zu erhalten.
- Backup-Schema 5 für vollständige historische Erfassung und persönliche Definitionen; Import vorhandener Schema-4-Backups bleibt erhalten. Unterschiedliche Identitäten, Seiten- und Gewichtskonventionen werden getrennt ausgewertet.

### Behoben

- Zeitübungen mit Gewicht werden in Auswertung und Übungsverlauf als Zeit und Last angezeigt. Sekunden erzeugen kein geschätztes 1RM und zählen nicht zum Wiederholungsvolumen; das Protokoll erhält Minutenformat, kg und gegebenenfalls „je Seite“.
- Gleichnamige Übungen bleiben nach Typ getrennt, auch im Vorblockvergleich. Für Zeit plus Gewicht werden keine eindimensionalen Bestwerte, Prozenttrends oder Abschluss-Highlights erfunden.
- Aktualisierte App-Fenster überschreiben neuere Trainingswerte nicht mehr gegenseitig: Nur ein Fenster darf schreiben; weitere Fenster warten und laden vor einer bewussten Übernahme den aktuellen Stand.
- Fremde Speicheränderungen stoppen verzögerte Saves und Hintergrundspeicherung. Ungespeicherte Werte und Editorentwürfe lassen sich in einer Sicherungsdatei erhalten; Backup-Wiederherstellung und Komplettlöschung verwenden dieselbe Schreibprüfung.
- Fehlgeschlagene Speicherung beendet den Programmeditor nicht als erfolgreich gespeichert und zeigt keinen erfolgreichen Folgeblock-/Blockabschluss. Ohne sichere Fensterkoordination bleiben Schreibvorgänge blockiert.

### Entfernt

- Integrierter KI-Coach mit Frage-Wizard, API-Anbindung an Anthropic und Netlify-Serverfunktion. Die zugehörigen Einstiege in Programmen, Einstellungen und beim Blockabschluss entfallen.
- Gespeicherte Antworten des früheren API-Coachs werden beim Start der aktualisierten App entfernt, sofern der Browserspeicher zugänglich ist. Bereits erstellte Programme, Fortschritt und alte Backups bleiben erhalten und kompatibel.

### Geändert

- Zehn geprüfte Bibliotheksübungen erhalten stabile optionale Zuordnungen. Auswahl, Editor, Programmimport/-export und vollständiges Backup erhalten diese Kennungen, während bisherige Programmpositions-IDs und Trainingswerte bestehen bleiben.
- Unbekannte oder widersprüchliche Übungszuordnungen werden vor Import und Backup-Wiederherstellung erkannt. Im Editor lassen sie sich bewusst lösen oder neu auswählen; freie Namen und alte Pläne ohne Zuordnung bleiben nutzbar.
- Bei einer freien Umbenennung lässt sich die bestehende Zuordnung bewusst behalten oder lösen; Übungstausch und Folgeblock übernehmen die passende Kennung. Alte Programme werden beim Start nicht automatisch umgestellt.
- „ChatGPT & Co.“ bleibt als lokal erzeugter Text mit anschließendem geprüftem JSON-Import verfügbar. Datenschutzhinweise und Veröffentlichungskonfiguration beschreiben jetzt die statische App ohne eigene KI-Anfragen.
- Tests des entfernten Wizards und API-Endpunkts werden durch Prüfungen auf vollständige Entfernung, sichere Altbestandsbereinigung und weiter nutzbare Programme ersetzt.

## [0.33.4] – 2026-10-01

### Behoben

- Zurück-Pfeil und Schließen-X bleiben im Programmeditor sowie in Unteransichten auch beim Scrollen sichtbar und halten auf iPhones dauerhaft Abstand zur Statusleiste beziehungsweise Dynamic Island.
- „Programm bearbeiten“ und „Original ersetzen“: Gewichtete Übungen auf Zeit (z. B. Suitcase Carry, Farmer Carry) werden beim Öffnen, Speichern und Importieren zuverlässig als Zeitübung behandelt. Fehlt in einem kompatiblen KI-Plan die Zeiteinheit, wird sie ergänzt statt den Import abzulehnen.
- Das bloße Öffnen einer Übung gilt nicht mehr als Änderung und löst keine falsche Warnung über ungespeicherte Änderungen aus.

## [0.33.3] – 2026-08-11

### Geändert

- Manuelle Zeitwerte werden jetzt auch auf mobilen Tastaturen zuverlässig wie bei einem Timer von rechts nach links eingegeben: Der Cursor bleibt am Ende, neue oder eingefügte Ziffern schieben die vorhandenen Stellen nach links und die Rücktaste nimmt die letzte Stelle zurück.

## [0.33.2] – 2026-08-11

### Behoben

- Zeitwerte lassen sich wieder ohne Stoppuhr vollständig eintippen. Die App formatiert und speichert den Wert erst beim Bestätigen beziehungsweise Verlassen des Feldes, statt bereits nach der ersten Ziffer das Feld zu füllen oder die Satzpause zu starten.

## [0.33.1] – 2026-08-09

### Geändert

- Der erste Tipp auf `+` in einem leeren Folgesatz übernimmt die zuletzt eingetragenen Wiederholungen beziehungsweise das letzte Gewicht unverändert. Bei gewichteten Übungen werden beide Satzwerte gemeinsam ergänzt; erst weitere Tipps erhöhen den gewählten Wert.
- Der Seitenzoom ist in der App deaktiviert. Satzfelder bleiben mit 16 px Schriftgröße zusätzlich gegen den automatischen iPhone-Fokuszoom abgesichert.

## [0.33.0] – 2026-08-09

### Behoben

- Eine laufende Trainingszeit wird beim Wechsel in eine andere App oder in den Hintergrund nur noch gespeichert und nicht mehr automatisch pausiert.
- Zusatzgewichtsübungen empfehlen bei bereits eingetragenen 0 kg keine unmögliche Reduktion oder widersprüchliche Verringerung mehr.
- Der Schließen-Button im Warm-up und Cool-down sitzt auf Smartphones mit mehr Abstand zur Oberkante und berücksichtigt die Geräte-Safe-Area.
- Importfehler nennen jetzt den sichtbaren Trainingstag und Übungsnamen statt interner Schlüssel und Positionsnummern. Timer-/Einheitenfehler lassen sich direkt an der betroffenen Übung im Editor prüfen und beheben; technische Details zeigen nur noch den konkreten JSON-Pfad und die Regel statt die Meldung zu wiederholen.
- Importierte Texte und interne Kennungen werden auch in HTML-Attributen vollständig maskiert; zusätzliche Validierungen schützen Programmimporte vor ausführbarem Markup und ungültigen Selektoren.
- „Übung entfernen – nur heute“ bleibt nach einem Neuladen erhalten, gilt ausschließlich im betroffenen Programm und verändert weder Editorentwürfe noch Folgeblöcke oder fremde Programme.
- Satzfelder funktionieren auch mit den im Austauschformat erlaubten Trainingstag-Kennungen mit Bindestrich.
- Die Backup-Wiederherstellung lehnt inkonsistente laufende Trainings, Protokoll-, Satz- und Übungsreferenzen ab. Zu große oder nicht lesbare Dateien werden vor dem Einlesen verständlich abgefangen.
- Laufende KI-Coach-Anfragen werden beim Abbrechen wirklich beendet; veraltete Antworten und automatische Wiederholungen können die aktuelle Ansicht nicht mehr überschreiben. Der Server-Endpunkt verlangt nun ausdrücklich eine erlaubte Browser-Origin.
- Auch nach mehreren Plananpassungen behält der KI-Coach das ursprüngliche Briefing mit Equipment, Ausschlüssen und Beschwerden vollständig bei. Überlange Verläufe und abgeschnittene oder strukturell ungültige Anthropic-Antworten werden nicht mehr still verarbeitet.
- Hängende KI-Coach-Anfragen enden mit einer verständlichen Zeitüberschreitung. Lade-, Erfolgs- und Fehlerzustände werden für Screenreader angekündigt und erhalten nach dem Absenden einen sinnvollen Fokus.
- Dialoge und Vollbildansichten blenden ihre Hintergrundoberflächen jetzt auch für assistive Technik aus. Auswahlzustände in Training, Editor, Einstellungen und KI-Coach werden programmatisch mitgeteilt, und der Fokus bleibt nach einer Auswahl am zugehörigen Bedienelement.
- Die Übungssuche im Editor ist als Tastatur-bedienbare Vorschlagsliste ausgezeichnet. Schlägt das Laden der Bibliothek offline vorübergehend fehl, kann ein späterer Aufruf es erneut versuchen.
- Carry- und Schlittenübungen aus der Übungsbibliothek werden im Editor jetzt wie fachlich vorgesehen mit Gewicht und Zeit angelegt; der einseitige Suitcase Carry erhält zusätzlich automatisch „je Seite“.
- Bekannte Übungstausche werden nur noch angeboten und übernommen, wenn Gewicht, Wiederholungen oder Zeit sowie „je Seite“ zu den vorhandenen Satzfeldern passen. Freie eigene Varianten bleiben möglich.
- Pallof Press, Bird Dog und einbeiniges Wadenheben verwenden in den mitgelieferten Programmen jetzt die zur Übungsbibliothek passenden Gewichts- und Seitenfelder.
- Der KI-Coach lässt bei konkret gewählten Wochentagen nur eine zur Trainingshäufigkeit passende Anzahl zu und löst widersprüchliche Pflicht-/Ausschlusswünsche derselben Bewegung direkt bei der Auswahl auf.
- Kopieraktionen melden Erfolg erst nach einer bestätigten Zwischenablage-Aktion und bieten bei fehlendem Zugriff einen robusten Fallback.
- Der Service Worker fällt bei Zeitüberschreitung und Serverfehlern auf vorhandene Navigationsdaten zurück und räumt nur Satzkraft-eigene Caches auf.
- Der Offline-Cache speichert nur noch die App-Shell und ihre freigegebenen statischen Dateien statt beliebiger gleich-originärer Antworten; die Startseite liegt nicht länger doppelt im Vorab-Cache.

### Geändert

- Wiederholungen, Zeit und Gewicht bleiben auch auf schmalen Smartphones in einer Satzzeile und folgen einem zentrierten Raster aus `SET`, `WDH`/`ZEIT · MIN` und `KG`. Zeitfelder kommen ohne `− / +` aus und enthalten ihre Play-Taste links im Feld. Wiederholungen sind durchgängig auf vier Ziffern, Zeitangaben auf `99:59` und Gewichtseingaben auf 2000 kg mit einer Dezimalstelle begrenzt; Stepper, Programmeditor und Backup-Import wenden dieselben Grenzen an.
- Der zusätzliche Außenabstand zwischen Video/Notiz und Vorgabe entfällt; Verlauf und Satzüberschriften rücken auf 4 px zusammen. Die Karten bleiben dadurch kompakter, ohne Touchziele oder das einzeilige Satzraster zu verkleinern.
- Netlify veröffentlicht nur noch ein aus einer Positivliste erzeugtes `dist/`-Paket; Repository-Dokumente, Testdaten und lokale Arbeitsdateien bleiben außerhalb des öffentlichen Verzeichnisses.
- Das aktive Codex-Briefing wurde auf den verbindlichen Ist-Stand verdichtet. Die vollständige frühere Spezifikations- und Entscheidungshistorie bleibt unter `docs/historie/` erhalten.
- Die Trainingszeit lässt sich nicht mehr versehentlich durch kurzes Antippen pausieren: „Pause“ muss zwei Sekunden gehalten werden und zeigt dabei einen Füllfortschritt; „Weiter“ bleibt ein normaler Tipp.
- In der aktiven Programmkarte steht der Programmbereich immer als Chip rechts neben Tage und Wochen; das Teilen-Symbol ist typografisch an die Textaktionen angepasst. In Übungskarten stehen Menü und Einklapp-Pfeil gemeinsam in einer ruhigen Kopfleiste, während Trainingsgruppe und Übungsname enger zusammenrücken.
- Smartphone-Bedienelemente und gewichtete Satzfelder sind auch bei 320 Pixel Breite ausreichend groß. Dialoge und Vollbildansichten erhalten Fokusführung, Tastaturbedienung und semantische Beschriftungen; Browser-Zoom bleibt möglich.
- Horizontale Geräte-Safe-Areas werden nun auch im Querformat berücksichtigt. Kompakte Editor-Aktionen erreichen mindestens 44 Pixel, und Ruhetage bleiben ohne pauschale Transparenz lesbar.
- Bei aktivierter Einstellung „Bewegung reduzieren“ entfallen auch die rein dekorativen Übergänge in Navigation, Karten und Editor.
- Kontraste im hellen Farbschema, PWA-Metadaten und Sicherheitsheader wurden vereinheitlicht.
- Der KI-Coach erklärt vor dem Absenden den vollständigen Weg über Netlify zu Anthropic. Strukturierte Angaben zu Beschwerden und ihrer Stärke werden nur nach einer eigenen Bestätigung für die aktuelle Coach-Sitzung gesendet und lassen sich vorher aus dem Auftrag entfernen.
- Die Einstellungen erklären lokale Speicherung und KI-Datenfluss. Gespeicherte Coach-Antworten lassen sich getrennt löschen; für alle lokalen Satzkraft-Daten gibt es einen abgesicherten Löschweg mit optionalem vorherigem Trainings-Backup.
- README und Briefing unterscheiden nun eindeutig zwischen lokal gespeicherten Trainingsdaten und bewusst gestarteten Coach-Anfragen. Der im privaten Bekanntenkreis geteilte Link erhält in diesem Stand kein Impressum; vor einer breiteren Veröffentlichung ist die Einordnung erneut zu prüfen.

## [0.32.0] – 2026-07-23

### Behoben

- Gewichtete Übungen auf Zeit (z. B. Suitcase Carry) verloren beim Export ihre Zeit-Einheit, wodurch der anschließende Import oder das Update mit „timerMode benötigt unit:seconds" abgelehnt wurde. Solche Übungen überstehen jetzt Export und Reimport unverändert.
- Beim „Laufenden Programm aktualisieren" führte „Weiter bearbeiten" nach einem Speicherfehler zurück in die Bibliothek statt in den Editor. Jetzt öffnet sich in diesem Fall der Editor mit dem angepassten Programm, sodass sich der beanstandete Punkt direkt korrigieren lässt.

### Hinzugefügt

- Übungen, die je Seite ausgeführt werden (z. B. Ausfallschritte, Seitstütz), zeigen jetzt überall „je Seite“ hinter den Wiederholungen – im Training, in der Programmvorschau und im Editor. Die Übungsbibliothek kennzeichnet 22 einseitige Übungen automatisch; im Editor gibt es dafür das Häkchen „Je Seite ausführen“, und KI-Programme können das optionale Feld `perSide` nutzen.
- Kurzhantel-Übungen zeigen im Training einen festen Hinweis: „Trag das Gewicht einer Hantel ein.“ Damit ist klar, dass bei zwei Kurzhanteln nicht beide zusammengezählt werden.
- Die Startgewicht-Hilfe erklärt jetzt, was als Gewicht zählt: Langhantel gesamt inklusive Stange, Kurzhanteln je Hantel, Maschine laut Steckgewicht, Zusatzgewicht nur das Extra.
- Der Scheibenrechner heißt jetzt „Scheiben pro Seite (Langhantel)“, damit „pro Seite“ nicht mit dem Kurzhantel-Thema verwechselt wird.
- Trainings-Update per Import: Wird ein Programm mit gleichem Namen, aber geändertem Inhalt eingefügt (z. B. von einer KI angepasst), bietet die Vorschau jetzt „Laufendes Programm aktualisieren“ an. Fortschritt, Gewichte und Protokoll bleiben erhalten; Übungen werden über Tag und Namen zugeordnet (Bibliotheks-Aliasse eingeschlossen), bei vermuteten Umbenennungen fragt die App nach – wie beim „Original ersetzen“ im Editor.
- Der Programm-Export („Als Text kopieren“ / „Als Datei“) trägt jetzt deine aktuellen Arbeitsgewichte als Startgewichte ein – berechnet wie beim Folgeblock. Eine KI plant damit auf deinem echten Stand statt mit den Werten aus Woche 1. „Link teilen“ bleibt bewusst ohne persönliche Gewichte.
- Beim Import wird eine im JSON vorhandene Kennung übernommen (statt neu vergeben), solange sie nicht mit einem vorhandenen Programm kollidiert. Fehlt sie, wird beim ersten Import eine vergeben. So behält ein Programm seine Identität über Export und Reimport.
- Programme tragen jetzt eine feste Kennung (`code`) und einen Stand (`revision`) im Export. Der Import erkennt daran zuverlässig, zu welchem Programm ein angepasstes JSON gehört – auch wenn eine KI den Namen geändert hat – und meldet sich direkt per Popup: „Update erkannt“ mit den Optionen Aktualisieren, als neues Programm speichern oder erst ansehen. Auch inhaltlich identische Duplikate melden sich jetzt als Popup. Wurde das Programm seit dem Export in der App geändert, warnt die Vorschau vor dem Überschreiben. Kopien, Importe und Folgeblöcke bekommen automatisch eine eigene Kennung; die KI-Anleitung erklärt, dass `code` und `revision` nie verändert werden dürfen.

- Programm-Editor: Im Tab „Details“ lassen sich jetzt der Untertitel (z. B. „Einsteiger“) und der Bereich (z. B. „Ganzkörper“) des Programms festlegen – bisher ging das nur über Import oder KI.
- Programm-Editor: Die Anstrengungs-Auswahl (RIR) einer Woche bietet jetzt auch Bereiche wie „3-4“ oder „4-5“ an – dieselben Werte, die die mitgelieferten Vorlagen nutzen.
- Programm-Editor: Unstimmige Zahlen werden sofort am Feld gemeldet (z. B. „Min. ist größer als Max.“, Pause außerhalb 15–600 Sekunden, Satzzahl außerhalb 1–10) statt erst als Fehlermeldung beim Speichern.

## [0.31.0] – 2026-07-22

### Geändert

- Die Stufe eines Programms („Art", z. B. Einsteiger) steht jetzt überall als eigene Zeile unter dem Programmnamen statt daneben.
- Alle Übungen der vier Programmvorlagen tragen jetzt einen Technik-Hinweis aus der Übungsbibliothek; „Rudern an niedriger Stange" heißt wie in der Bibliothek „Rudern an der Stange".
- Die eingebaute Anleitung für KI-Programme („ChatGPT & Co.") ist auf den neuesten Stand gebracht: richtiger App-Name und Import-Weg, die Meta-Felder „art" und „bereich" sind mit Grenzen und erlaubten Werten dokumentiert, Warm-up/Cool-down wird erklärt, und das Beispielprogramm zeigt alle Meta-Felder.

- Die Programmvorlagen wiederholen ihre Stufe nicht mehr im Namen: „Gym Ganzkörper“ (Einsteiger), „Gym Ganzkörper“ (Fortgeschritten) und „Calisthenics“ (Einsteiger). Die Stufe steht im Feld „Art“ und auf der Vorlagen-Karte.
- Der graue Art-Untertitel wird nicht mehr angezeigt, wenn der Programmname das Wort bereits enthält – das verhindert Dopplungen wie „Gym Ganzkörper Fortgeschritten · Fortgeschritten“ auch bei importierten oder KI-erstellten Programmen.
- Programmnamen in Überschriften bleiben immer einzeilig; zu lange Namen enden mit „…“ statt umzubrechen.

## [0.30.0] – 2026-07-22

### Geändert

- Die Auswertung ist neu aufgebaut: „Einheiten“, „Trainingszeit“ und „Bewegtes Gewicht“ stehen untereinander in voller Breite. Die Fenster „Fortschritt im Trainingsblock“ und „Letzte Einheiten“ entfallen; der Blockfortschritt steht kompakt in der Einheiten-Kachel.
- „Fortschritt je Übung“: Gleiche Übungen an mehreren Wochentagen werden zu einer gemeinsamen Karte zusammengefasst. Jede Karte zeigt immer zwölf Balkenplätze – ein Balken je Ausführung (bei mehr als zwölf die letzten zwölf), skaliert zwischen schlechtester und bester Ausführung, damit Auf und Ab im Verlauf sichtbar werden; noch offene Plätze erscheinen als graue Stummel. Getauschte Übungen und Deload-Wochen fließen weiterhin nicht ein.
- Das vollständige Trainingsprotokoll ist eine eigene Seite statt eines Aufklapp-Bereichs: mit Zurück-Pfeil, eigenem „Drucken / PDF“-Knopf und passendem PDF-Dateinamen („… – Trainingsprotokoll“). Die Auswertung selbst druckt immer ohne Protokoll.
- Scrollbalken sind in der gesamten App ausgeblendet; Scrollen funktioniert unverändert.

## [0.29.0] – 2026-07-22

### Geändert

- Die Zeile mit dem Wert des anderen Trainingstags heißt jetzt kompakt „Anderer Tag · Mi (W1)“ und bleibt wie die übrige Verlaufszeile immer einzeilig, ohne Zeilenumbruch.
- Aufgeklappte Übungszeilen der Startseite klappen beim Wechsel des Trainingstags oder der Woche automatisch wieder zu.
- Alle Hinweis- und Entscheidungsfenster sowie sämtliche Knöpfe und Eingabefelder verwenden durchgehend die neue App-Schrift des Redesigns.
- Der alte Zwischen-Hub „Neues Programm“ entfällt ersatzlos. Die vier Erstellen-Kacheln führen direkt in ihre Ansicht; Zurück und das Schließen-X führen aus KI-Coach, Import, Manuell und ChatGPT & Co. immer direkt zur Programme-Ansicht.
- Der Programmeditor folgt jetzt vollständig dem neuen Design: Feldbeschriftungen und antippbare Erklärbegriffe als einheitliche Mono-Beschriftungen, Übungs-Metazeilen in der Startseiten-Typografie und ruhige Hinweiskarten statt großer grüner Flächen.
- „Manuell erstellen“: Die Tagesauswahl besteht wieder aus richtigen Auswahl-Chips im neuen Design (die Grundstile fehlten nach dem Redesign), der Hinweistext ist dezent formatiert.
- Die vier Erstellen-Kacheln tragen sprechende Beschreibungen für Screenreader.
- Die automatische Satzpause startet sofort, sobald ein Satz vollständig eingetragen ist – die bisherige Verzögerung von zwei Sekunden entfällt.
- Bei geöffneten Hinweis- und Auswahlfenstern ist der Hintergrund fest gesperrt und scrollt nicht mehr mit; nur der Fensterinhalt bleibt scrollbar.
- „Übungen neu ordnen“ funktioniert jetzt wie in etablierten Trainingsapps: Jede Zeile hat rechts einen Ziehgriff, die Übung wird gehalten und direkt an die neue Position gezogen; die übrigen Zeilen rücken live mit. Die Pfeiltasten verschieben weiterhin je einen Platz.
- Die Aktionsleiste unter „Programm prüfen“ ist eine feste Leiste mit genau zwei Knöpfen: „Speichern & aktivieren“ und „Bearbeiten“. „Nur speichern“ und „Abbrechen“ entfallen; Zurück-Pfeil und X übernehmen das Verwerfen.
- „Programm prüfen“ ist im Stil der Startseite aufgebaut: Kopf mit Programmname und Chips, Trainingstage als aufklappbare Karten mit Übungszeilen samt Kategorie, Sätzen und Pausen sowie eine aufklappbare Wochenstruktur. Die bisherigen Statistik-Kacheln und Doppel-Listen entfallen.
- Jede Programmkarte hat ein Drei-Punkte-Menü direkt neben dem Programmnamen mit „Fortschritt zurücksetzen“ (nur aktives Programm) und „Programm löschen“. Beide Aktionen sind dafür aus dem Editor-Bereich „Details“ ausgezogen – Bearbeiten kümmert sich nur noch um den Plan selbst.
- Die Backup-Erinnerung erscheint als deutliches Hinweisfenster („Zeit für ein Backup“) beim App-Start oder nach dem Trainingsende statt als kleine Karte am Seitenende. Sie kommt nach 14 Tagen seit der letzten Sicherung oder nach fünf neuen Trainings – je nachdem, was zuerst eintritt; „Später“ pausiert wie bisher für sieben Tage.
- Der Überspringen-Hinweis vor dem Trainingsstart ist kurz gefasst: Er nennt nur noch die Anzahl offener Trainings statt einer Auflistung – welche es sind, zeigt die Wochenübersicht ohnehin.
- Verpasste Einheiten blockieren die nächste Woche nicht mehr und lassen sich jederzeit nachholen: Leere Einheiten der direkten Folgewoche sind startbar, und leere oder angebrochene Einheiten aller vergangenen Wochen können nachgeholt beziehungsweise fortgesetzt werden. Nur mehr als eine Woche voraus bleibt gesperrt.

### Behoben

- „Workout bearbeiten“ dimmt die Übungskarten nicht mehr aus; die Bearbeitungsansicht wirkt nicht länger eingegraut.

### Dokumentation

- Neues verbindliches Design-Briefing in `docs/DESIGN-BRIEFING.md`, abgeleitet aus der neuen Startseite (Tokens, Typografie, Komponenten, Interaktionsregeln).

## [0.28.0] – 2026-07-21

### Hinzugefügt

- Jede Übungskarte hat ein Drei-Punkte-Menü mit „Übungen neu ordnen“, „Übung tauschen“, dem Scheibenrechner und „Übung entfernen (nur heute)“.
- Ein Zahnrad oben rechts öffnet die neuen Einstellungen, unter anderem mit der Wahl zwischen dunklem und hellem Farbmodus.
- „Workout bearbeiten“ ersetzt „Training wiederholen“: Änderungen am aktuellen Trainingstag lassen sich mit „Abbrechen“ vollständig verwerfen oder mit „Speichern“ übernehmen.
- Programme kennen die neuen optionalen Felder „art“ und „bereich“ mit fester Bereichsliste. Der Import lehnt ungültige Bereichswerte mit einer klaren Fehlermeldung ab, der Export enthält beide Felder, und die vier mitgelieferten Programmvorlagen sind entsprechend ergänzt.
- Die Einstellungen zeigen unter „Datensicherung“ den Stand der letzten Sicherung und bieten das vollständige Backup direkt zum Herunterladen an.
- Das aktive Programm hat einen Teilen-Knopf: als Text kopieren, als Datei speichern oder als Link teilen – immer ohne den eigenen Fortschritt. Auch die Programmvorlagen lassen sich direkt teilen oder vor dem Laden im Editor öffnen.

### Geändert

- Trainingskarten zeigen keine Trainingsgruppe, Satzanzahl oder separate Zielgewichtszeile mehr. Wiederholungs- beziehungsweise Zeitvorgabe, Pause und die einzelnen Satzfelder reichen als direkte Trainingsinformation; der Scheibenrechner bleibt als Kartenaktion verfügbar. Editor und Programmvorschau zeigen die Trainingsgruppe weiterhin.
- Während eines laufenden Trainings wird die informative Seitenfußzeile mit Versionshinweis, Entwicklerangabe und Hell-/Dunkelmodus ausgeblendet.
- Bestandsnutzer sehen nach dem Design-Update genau einmal einen kurzen Hinweis auf das rundum erneuerte Design mit den wichtigsten Neuerungen und einem direkten Weg zur Versionshistorie. Der Hinweis erscheint nicht während eines laufenden Trainings, eines anstehenden Programm-Imports oder bei einem Daten-Lade-Problem und wird dann beim nächsten ungestörten Start nachgeholt. Wer Satzkraft neu installiert, startet weiterhin ohne Start-Hinweis direkt in der Trainingsansicht.
- Fehlt ein Arbeitsgewicht, zeigt die Trainingskarte nur noch die dezente Aktion „Startgewicht bestimmen“ statt eines zusätzlichen Erklärungshinweises.
- Die zusätzliche Zeile „Arbeitsgewicht“ in Trainingskarten entfällt. Das Zielgewicht steht direkt in den Gewichtsfeldern; fehlt es, übernimmt der erste eingetragene Satz den Arbeitswert, und spätere Sätze verwenden vorrangig das zuletzt tatsächlich verwendete Gewicht.
- Vollständig überarbeitetes Erscheinungsbild: neue Farb- und Typografie-Basis mit Smaragd-Akzent in dunklem und hellem Schema sowie den Schriften Hanken Grotesk und JetBrains Mono. Beide Schriften liegen lokal in der App und werden vom Service Worker mitgespeichert, damit die App offline vollständig nutzbar bleibt.
- Neue Startseite: große Wochenkarte mit Blockfortschritt (z. B. „01/08“), Wochenschiene und kompakte, aufklappbare Übungszeilen.
- Der Trainingskopf zeigt während des Trainings eine Live-Zeitkarte mit der laufenden Trainingszeit.
- Die Auswertung wurde überarbeitet: Prozent-Pillen und Wochen-Balken je Übung ersetzen das bisherige Wochenraster.
- Das Programme-Fenster wurde nach der neuen Design-Vorlage neu aufgebaut.
- Zeiten für Halteübungen wie Plank oder Seitstütz werden im Format Minuten:Sekunden eingegeben.
- Die Backup-Erinnerung erscheint bereits nach drei abgeschlossenen Trainings seit der letzten Sicherung. Die bisherige Regel – Sicherung älter als 14 Tage und mindestens ein neues Training – gilt zusätzlich weiterhin.
- Das Programme-Fenster ist eine Vollbild-Ansicht im Stil der Startseite: oben das aktive Programm mit Wochenstand und „Fortsetzen“, darunter vier Erstellen-Kacheln (KI-Coach, Import, Manuell, ChatGPT & Co.) und die Programmvorlagen als Karten mit Niveau, Ziel, Dauer und den Aktionen „Laden“ und „Bearbeiten“.
- Erstell- und Änderungsdatum eines Programms stehen jetzt im Editor unter Details; dort liegt auch „Fortschritt zurücksetzen“ als abgesicherter Bereich. Die Programmkarten bleiben dadurch aufgeräumt.

### Behoben

- Beim Öffnen eines neuen oder importierten Programms im Editor ist nicht mehr automatisch die erste Übung ausgewählt.
- Die Speicherleiste des Programmeditors deckt auf iPhones auch den Bereich unterhalb der Buttons vollständig ab; die darunterliegende Ansicht scheint nicht mehr durch.

## [0.27.0] – 2026-07-21

### Hinzugefügt

- Kommt dieselbe Übung an mehreren Trainingstagen vor, zeigt die Trainingskarte zusätzlich den jüngsten eingetragenen Wert des anderen Tages. Progression und Zielgewichte bleiben weiterhin pro Trainingstag getrennt.
- Nach einem vollständig beendeten Training fragt Satzkraft für jede getauschte Übung einzeln, ob der Tausch dauerhaft gelten oder nur im gerade beendeten Training bleiben soll. Ist im aktuellen Block keine offene Folgewoche mehr vorhanden, wird ein bestätigter Tausch in den nächsten Folgeblock übernommen.
- Die nächste Trainingswoche zeigt die aus der vorigen Einheit abgeleitete Progressionsempfehlung direkt an der jeweiligen Übung.
- Eine leicht verständliche PDF-Anleitung erklärt den Programmeditor mit seinen Bereichen Training, Wochen und Details.

### Geändert

- Die App öffnet nach dem Update ohne zusätzlichen Start-Hinweis direkt in der Trainingsansicht.
- Beim Tauschen bleibt ein frei bearbeitbares Feld „Ersatzübung“. Während der Eingabe stehen deutsche Datenbanktreffer direkt darunter zur Auswahl; nach der Auswahl bleibt nur der Name im Feld. Ein separater Bereich zeigt zusätzlich genau eine empfohlene Ersatzübung.
- Aktionen auf Programmkarten wie „Bearbeiten“, „Aktivieren“, „Folgeblock starten“, „Archivieren“ und Archivaktionen werden einheitlich als anklickbare Textaktionen ohne Button-Fläche dargestellt.
- Der Hinweis „Arbeitsgewicht noch offen“ steht in Trainingskarten immer unter dem Verlauf und unmittelbar vor den Satzzeilen.
- Zeitvorgaben und protokollierte Zeitwerte werden einheitlich im Format Minuten:Sekunden angezeigt, beispielsweise `1:15 min` statt `75 Sek`.
- Beim Fortsetzen eines unterbrochenen Trainings gilt das dreistündige Sicherheitslimit nur für den aktuell gestarteten Abschnitt. Bereits gespeicherte Abschnitte lösen keinen sofortigen automatischen Stopp mehr aus; beim Wechsel in den Hintergrund wird die Trainingszeit pausiert.
- Die zusätzliche Zeile „Arbeitsgewicht“ in Trainingskarten entfällt. Das Ziel bleibt oben sichtbar; fehlt es, übernimmt der erste eingetragene Satz den Arbeitswert, und spätere Sätze verwenden vorrangig das zuletzt tatsächlich verwendete Gewicht.
- Empfehlungen erscheinen direkt nach den abgeschlossenen Sätzen. In der offenen Folgewoche steht nur ein kompakter Herkunfts- oder Erholungshinweis fest neben der betroffenen kg-, Wiederholungs- oder Zeitvorgabe.
- Die Fußleiste einer abgeschlossenen älteren Einheit enthält nur noch „Werte korrigieren“. Der erklärende Protokollsatz und die redundante Aktion „Diesen Inhalt heute trainieren“ entfallen.
- Direkte Änderungen und die Korrekturansicht erklären vor dem Speichern einheitlich, dass spätere Empfehlungen und Zielwerte neu berechnet werden.
- Übungstausche heißen vor und während des Trainings einheitlich „Übung tauschen“. Eine dauerhafte Entscheidung wird nicht mehr während des Trainings oder gesammelt im Editor verlangt.
- Die automatische Satzpause startet auch nach dem letzten Satz. Der zusätzliche Knopf „Pause starten“ entfällt.
- Trainingskarten, Programmeditor, Programmverwaltung und Erstellen-Auswahl wurden typografisch beruhigt und ausgerichtet. Sichtbare Garmin-Bezeichnungen entfallen; die bisherigen Datenfelder bleiben für kompatible Importe erhalten.
- Bibliotheksvorschauen zeigen Übungen ohne zusätzliche Trainingsgruppen-Zuordnung und ohne redundante Startgewicht-Zählung.

### Behoben

- Auf kleinen Smartphone-Bildschirmen brechen die Protokollaktionen in der unteren Leiste sauber um und werden nicht mehr seitlich abgeschnitten.
- Das Programm „Calisthenics Einstieg“ lässt sich wieder fehlerfrei laden und bis zur Vorschau öffnen.
- Das Umschalten automatischer Wiederholungsbereiche schließt die geöffnete Trainingsgruppe im Editor nicht mehr.
- Beim verzögerten Einklappen einer erledigten Übung bleibt die folgende Karte an ihrer sichtbaren Position.
- Dead Hang sowie reine Zeit- und Körpergewichtsübungen erhalten im Deload keine unlogische Empfehlung für ein reduziertes Gewicht mehr.

### Offen

- Der detaillierte Leitfaden zur Ermittlung des ersten Arbeitsgewichts bleibt eine offene Produktentscheidung; v0.22.1 vereinheitlicht nur die bestehende Hinweisdarstellung.
- Die konkrete Darstellung der einzelnen Tauschentscheidung wird noch mit etablierten Trainingsapps verglichen; der fachliche Zeitpunkt nach Trainingsende und die Einzelentscheidung je Übung stehen bereits fest.
- Für die Wochenplanung bleibt eine Kombination aus verständlichen Vorlagen und frei änderbaren Werten die bevorzugte Richtung. Eine einschränkende feste Datenbank wird erst nach einer eigenen Produktentscheidung umgesetzt.

## [0.26.0] – 2026-07-17

### Hinzugefügt

- Eingebaute Übungsbibliothek: 200 geprüfte Übungen mit sauberen deutschen und englischen Namen – der Editor schlägt beim Tippen passende Übungen vor und füllt Typ, Technik-Hinweis und Ersatzübung automatisch aus.

### Geändert

- Bessere Tauschvorschläge: Beim Übungstausch schlägt Satzkraft gleichwertige Alternativen vor.
- Fortschritte werden über Blöcke hinweg zuverlässiger erkannt, auch wenn Übungen leicht unterschiedlich benannt sind.

## [0.25.0] – 2026-07-17

### Hinzugefügt

- Neue Aktion „Werte korrigieren“: Zahlen abgeschlossener Trainings jederzeit ausbessern oder vergessene Sätze nachtragen – ohne die Trainingszeit zu verändern.

### Geändert

- Dein Protokoll ist jetzt geschützt: Abgeschlossene Trainings bleiben unverändert, Planänderungen gelten ab jetzt und nie rückwirkend.
- Ersetzte Übungen behalten ihre Geschichte: Der Plan zeigt „seit Woche X“ samt Vorgängerin, die Auswertung führt beendete Übungen mit Zeitraum.
- Trainiert wird vorne: Neue Einheiten starten in der aktuellen Woche, Vergessenes aus der Vorwoche lässt sich nachholen.

## [0.24.0] – 2026-07-17

### Hinzugefügt

- Neue Programm-Bibliothek: Vier geprüfte Satzkraft-Programme (Gym Ganzkörper Beginner und Fortgeschritten, Calisthenics-Einstieg, Hybrid) lassen sich mit vollständiger Vorschau und Kalibrier-Anleitung direkt übernehmen.

### Geändert

- Offizielle Satzkraft-Programme sind in der Programmverwaltung gekennzeichnet.

## [0.23.0] – 2026-07-17

### Behoben

- `O3`: Abgeschlossen bleibt abgeschlossen – Tagesanzeige, Wochenbalken, Verpasst-Warnung und Blockabschluss richten sich bei beendeten Einheiten nach dem beim Beenden gespeicherten Abschlussstatus. Nachträgliche Programmänderungen (z. B. eine ergänzte Übung oder erhöhte Satzzahlen) machen fertige Wochen nicht mehr rückwirkend unvollständig und blockieren den Blockabschluss nicht mehr.

### Geändert

- `O6`: Die Wiederholen-Abfrage warnt zusätzlich, wenn spätere Wochen desselben Trainingstags bereits Werte enthalten: Empfehlungen der folgenden Wochen werden aus den neuen Werten neu berechnet; die eingetragenen Werte bleiben unverändert.

### Daten & Kompatibilität

- Keine Formatänderung: Es wird ausschließlich der vorhandene Abschlussstatus gespeicherter Einheiten gelesen. Alte Backups ohne diesen Status laden unverändert und verhalten sich wie bisher; Schema-Version, Austauschformat und Progressionslogik bleiben unverändert.

## [0.22.3] – 2026-07-16

### Behoben

- `FB-20260716-26`: Gehört der laufende Satz-, Pausen- oder Halte-Timer zu einer Übung, sind Satz- und Arbeitsgewichtseingaben aller anderen Übungen konsequent gesperrt. Eine zusätzliche Prüfung im Speicherpfad verhindert auch über bereits fokussierte Eingabefelder fremde Einträge.

### Geändert

- `FB-20260716-27`: Vorgemerkte dauerhafte Übungstausche öffnen nach Trainingsende verpflichtend die Auswahl „Zum Editor“ oder „Vormerkungen verwerfen“. Die frühere Später-Möglichkeit entfällt; beim Verwerfen bleibt das beendete Training protokolliert, zukünftige Einheiten verwenden die Originalübungen.
- `FB-20260716-27`: Der Editor übernimmt alle Vormerkungen gemeinsam, öffnet die erste betroffene Übung und markiert sämtliche betroffenen Übungen gelb, bis die Änderungen übernommen oder verworfen wurden.
- `FB-20260716-28`: Übungsnotizen werden im vollständigen Trainingsprotokoll direkt angezeigt und nicht mehr hinter einer Aufklappaktion verborgen.
- `FB-20260716-28`: Editor-Kopien und ersetzte Programme werden nicht automatisch aktiviert; nach dem Speichern führt der Ablauf zurück in die Programmübersicht. Die ausdrückliche Aktion „Speichern & aktivieren“ für neue Programme bleibt bestehen.
- `FB-20260716-28`: Die Einstellung für den Dunkelmodus steht in der Fußzeile der Hauptseite und nicht mehr innerhalb der Programmverwaltung.

### Daten & Kompatibilität

- Bestehende Tauschprotokolle und Vormerkungen bleiben kompatibel. Bestätigte Vormerkungen werden über die vorhandene stabile Übungszuordnung übernommen; verworfene Vormerkungen ändern ausschließlich zukünftige Einheiten. Datenformat, Schema und Progressionslogik bleiben unverändert.

## [0.22.2] – 2026-07-16

### Geändert

- `FB-20260716-23`: Das Archiv öffnet als eigene Unteransicht mit Zurück-Funktion und sitzt nun in der Kopfzeile der Programmverwaltung; der Dunkelmodus ist in die Fußzeile gewandert. Eine aus dem Archiv geöffnete Auswertung verwendet ebenfalls Zurück statt Schließen.
- `FB-20260716-23`: Programmkarten verzichten auf das redundante Aktiv-Symbol. Vollständig absolvierte Programme erhalten ein goldenes „Abgeschlossen“-Badge, das Erstellungs- oder Änderungsdatum steht ganz rechts und Bearbeiten, Auswertung, Wiederherstellen sowie Archivieren erscheinen als kompakte, zugängliche Textaktionen.
- `FB-20260716-24`: Der Scheibenrechner bietet ausschließlich 10-, 15- und 20-kg-Stangen und zeigt nur das mathematische Gewicht pro Seite; freie Stangengewichte, Scheibenstücklisten und studioabhängige Beladungsvorschläge entfallen.
- `FB-20260716-25`: Eine Übung kann für die ausgewählte Einheit schon vor Trainingsbeginn getauscht und bis zur ersten Satzeingabe wieder auf das Original zurückgesetzt werden. Der dauerhafte Ersatz bleibt an ein laufendes Training und die anschließende bewusste Editor-Aktion gebunden.

## [0.22.1] – 2026-07-16

### Geändert

- `FB-20260716-14`: Ein heutiger Übungstausch kann vor der ersten Satzeingabe wieder auf das Original zurückgesetzt werden; eine zugehörige Vormerkung zur dauerhaften Ersetzung wird dabei ebenfalls entfernt.
- `FB-20260716-15`: Der Scheibenrechner erhält eine klarere visuelle Beladung pro Seite sowie die direkt sichtbare Stangenwahl 10, 15, 20 kg oder eigenes Gewicht.
- `FB-20260716-16`: „Archivieren“ wird in der Programmverwaltung als kleinere, dezente Nebenaktion dargestellt.
- `FB-20260716-17`: Das Erstellungs- beziehungsweise Änderungsdatum wandert als Nebeninformation in die Metazeile bei Tagen und Wochen; dort steht bei vollständig absolvierten Programmen auch „Abgeschlossen“.
- `FB-20260716-18`: Editor-Hinweistexte verwenden eine einheitliche Schriftgröße; der Hinweis zu fehlendem Arbeitsgewicht und die vorhandene Kalibrierinformation werden linksbündig dargestellt.
- `FB-20260716-19`: Nach dem Löschen eines Programms bleibt die App in der Programmverwaltung.
- `FB-20260716-20`: Der Abschluss und das Einklappen einer Übung bleiben ohne sichtbares Springen stabil. Die Vorgabezeile hat keinen Fade-Abschluss mehr und verwendet für die Pause ein zugänglich beschriftetes Uhrsymbol.
- `FB-20260716-21`: Das vollständige Trainingsprotokoll kennzeichnet einen Tausch als „Original → Ersatz“ und zeigt eine vorhandene Übungsnotiz aufklappbar an.

## [0.22.0] – 2026-07-16

### Hinzugefügt

- `FB-20260716-11`: Jede offene Übung kann im laufenden Training vor der ersten Satzeingabe für heute getauscht werden. Ersatzsätze zählen für Einheit, Satzsumme und Gesamtvolumen, bleiben aber aus Progression, Trend und Folgeblock-Empfehlung der Originalübung heraus.
- Dauerhafte Ersetzungen werden während des Trainings nur vorgemerkt. Nach Trainingsende führt eine bewusste Aktion zur richtigen Übung im Editor; erst „Original ersetzen“ ändert das Programm.
- `FB-20260716-12`: Der KI-Coach speichert bereinigte Wizard-Antworten versioniert in einem eigenen lokalen Schlüssel und bietet beim nächsten Start „Übernehmen“ oder „Neu starten“ an.
- Absolvierte Coach-Programme bieten eine direkte Neuplanung mit den gespeicherten Antworten an.

### Daten & Kompatibilität

- Ein heutiger Tausch liegt optional als `swap` an der vorhandenen Log-Zelle; ein abweichendes Arbeitsgewicht bleibt ausschließlich bei der Ersatzübung. Dauerhafte Vormerkungen überstehen „Später“ und einen Neustart. Alte Logs bleiben unverändert gültig, vollständige Backups prüfen die neuen optionalen Werte.
- Coach-Herkunft wird intern als `source:"coach"` erhalten, aber weder Antworten noch Herkunft werden in das Austauschformat einzelner Programme exportiert.

## [0.21.0] – 2026-07-16

### Hinzugefügt

- `FB-20260716-09`: Nach der letzten vollständig absolvierten Einheit erscheint einmalig ein Erfolgsfenster mit Block-Kennzahlen, Verbesserungen sowie direkten Wegen zum Folgeblock und zur Auswertung.
- Absolvierte Programme erhalten einen aus den vorhandenen Satzdaten berechneten Status. Ein Folgeblock übernimmt Aufbau und empfehlenswerte Startgewichte aus der letzten belastbaren Nicht-Deload-Einheit.
- `FB-20260716-10`: Die Programmverwaltung hat ein eigenes schreibgeschütztes Archiv mit vollständiger Auswertung und Wiederherstellung.
- Aktive Folgeblöcke zeigen bei gleichnamigen Übungen den letzten Vergleichswert ihres archivierten Vorblocks.

### Daten & Kompatibilität

- Die optionalen internen Felder `archived`, `parent` und `blockCelebrated` werden normalisiert und in vollständigen Backups geprüft, aber nicht in das Austauschformat einzelner Programme exportiert.

## [0.20.0] – 2026-07-16

### Hinzugefügt

- `FB-20260716-04`: Antippbare Gewichtsziele öffnen einen Scheibenrechner mit Standard-Scheiben und einer pro Übung gespeicherten Stangenauswahl.
- `FB-20260716-05`: Übungsnotizen speichern bis zu 500 Zeichen für Geräte-Einstellungen und Technik-Beobachtungen direkt am lokalen Fortschritt.
- `FB-20260716-06`: Nach dem ersten vollständigen Satz fragt Satzkraft den Browser still nach dauerhaftem Speicher. Eine dezente Backup-Zeile erinnert erst nach 14 Tagen und einer weiteren Einheit; „Später“ pausiert sieben Tage.

### Geändert

- `FB-20260716-07`: Erklärbegriffe im Editor sind selbst antippbar, der Halte-Timer behält durchgehend dieselbe Farbe, wichtige Bedienelemente haben eindeutige zugängliche Namen und die mobile Vorgabezeile zeigt ihre horizontale Scrollbarkeit deutlicher.
- `FB-20260716-08`: Editor-Kopien erhalten automatisch einen eindeutigen Datumsnamen mit Kollisionszähler und bleiben innerhalb des 30-Zeichen-Limits.

### Daten & Kompatibilität

- Die optionalen lokalen Felder `barw` und `notes` werden in Backups validiert und beim Ersetzen eines Programms anhand der stabilen Übungsidentität mitgenommen.

## [0.19.1] – 2026-07-16

### Geändert

- `FB-20260716-13`: Während eines laufenden Trainings ist die Programmverwaltung für strukturelle Änderungen schreibgeschützt. Bearbeiten, Aktivieren, Erstellen/Importieren, Fortschritts-Reset und Backup-Wiederherstellung sind sichtbar deaktiviert.
- Exportieren und Teilen, vollständiger Backup-Download, Auswertung, Theme und Versionshistorie bleiben während des Trainings erreichbar.

### Sicherheit

- Die gesperrten Aktionen prüfen den Trainingszustand zusätzlich in ihren Funktionspfaden. Dadurch können bereits geöffnete oder veraltete Ansichten den Schreibschutz nicht umgehen.

## [0.19.0] – 2026-07-16

### Hinzugefügt

- `FB-20260716-03`: „Original ersetzen“ übernimmt standardmäßig den bisherigen Fortschritt eines bestehenden Programms. Eingetragene Sätze, Trainingsverlauf und manuelle Gewichtsziele bleiben beim Einfügen, Verschieben und Umbenennen von Übungen korrekt zugeordnet.
- Der bisherige vollständige Fortschritts-Reset bleibt im Ersetzen-Dialog als bewusst wählbare Alternative erhalten.

### Geändert

- Gelöschte Übungen verlieren ihre Werte; bei einem Wechsel zwischen Gewichts-, Körpergewichts- und Zeitübung beginnt nur die betroffene Übung neu.
- Beim Kürzen eines Trainingsblocks werden Werte entfallener Wochen entfernt und die aktuelle Woche auf den verbleibenden Bereich begrenzt.
- Die Editor-Hilfe erklärt den Unterschied zwischen „Als Kopie speichern“ und „Original ersetzen“.

### Sicherheit

- Das aktive Programm kann während eines laufenden Trainings nicht ersetzt werden. Der Editor fordert zuerst zum Beenden des Trainings auf.

## [0.18.0] – 2026-07-16

### Hinzugefügt

- `FB-20260715-01`: Zeitübungen unterstützen jetzt die Modi `target` (automatischer Stopp am oberen Ziel) und `max` (manueller Stopp). Der Modus kann im Programmeditor gewählt und im JSON mit `timerMode` importiert/exportiert werden.
- `FB-20260715-07`: Ein Klick auf die Versionsnummer in der Fußzeile öffnet die Versionsübersicht.
- `FB-20260715-09`: Fußbereiche und Versions-Popup nennen Christian Woyack als Entwickler, ohne Adresse oder Kontaktdaten zu veröffentlichen.
- `FB-20260715-11`: Die Versionsübersicht zeigt für Tester und Dritte die vollständige dokumentierte Historie von den frühen Entwicklungsständen bis zur aktuellen unveröffentlichten Testfassung.

### Geändert

- `FB-20260715-02`: Nach vollständig erreichter Zielzeit empfiehlt Satzkraft eine leichte Steigerung von Widerstand, Tempo oder Übungsvariante; die Zeitvorgabe wird nicht endlos verlängert.
- `FB-20260715-03`: Zeitvorgaben ab zwei Minuten werden in Satzfeldern als Minuten mit einer Nachkommastelle angezeigt und eingegeben; intern und in vorhandenen Trainingsdaten bleiben die Werte kompatibel in Sekunden gespeichert.
- `FB-20260715-04`: Die Halte-Timerleiste verwendet nach Erreichen des Zielbereichs einen bernsteinfarbenen Fortschritt und eine kontrastreiche Stopp-Schaltfläche. Das mobile Layout der Leiste wurde entzerrt.
- `FB-20260715-06`: Das bisherige dünne Info-Zeichen wurde durch ein deutliches, gefülltes Info-Symbol ohne umgebenden Kreis ersetzt.
- `FB-20260715-07`: Die Versionsnummer neben der Überschrift „Programme“ wurde entfernt; sie steht nur noch in den Fußbereichen.
- `FB-20260715-10`: Auch der integrierte KI-Coach erhält verbindliche Regeln für `timerMode:"target"` inklusive Sekundenbereich und `timerMode:"max"`. Manuelle Erstellung, Editor und externe KI-Vorlage verwenden dieselben Timer-Modi.

### Behoben

- `FB-20260715-05`: Beim automatischen Einklappen einer erledigten Übung wird die Position der aktuell bearbeiteten Übung erhalten, sodass der Bildschirm nicht mehr springt.
- `FB-20260716-02`: Eine vollständige Backup-Wiederherstellung ersetzt jetzt tatsächlich alle vorhandenen Programme und Fortschrittsdaten. Das Standardprogramm wird nicht mehr ungefragt ergänzt, und ein ausstehender Autosave kann das gerade eingespielte Backup nicht mehr mit dem alten Stand überschreiben.

### Offen

- `FB-20260715-08`: Vorerst wird keine Adresse veröffentlicht. Ein mögliches vollständiges Impressum bleibt bis zur späteren rechtlichen und produktseitigen Entscheidung offen; persönliche Adressdaten stehen nicht im Repository.

### Dokumentation

- Fester Ablauf für neue Fehler und Änderungswünsche im Projektbriefing definiert: strukturierte Aufnahme mit Feedback-ID, Priorisierung, Reproduktion, Umsetzung, Prüfung, Nutzerabnahme und Versionsentscheidung.

## [0.17.0] – 2026-07-15

### Hinzugefügt

- Vollständiges Import-Testprogramm `TESTPROGRAMM-ALLE-SZENARIEN.json` für Gewichte, Körpergewicht, Zusatzgewicht, kurze und lange Timer, eigene Übungsvorgaben sowie Warm-up/Cool-down.
- Automatischer Test, der das vollständige Testprogramm über die echte Programmvalidierung lädt.

### Geändert

- Erledigte Übungen klappen nicht mehr sofort nach dem letzten Satz ein. Sie bleiben bis zu 12 Sekunden offen und klappen früher ein, sobald in einer anderen Übung weitertrainiert wird.
- Zeitübungen verwenden einen Timerknopf direkt im Sekundenfeld; der zusätzliche Startknopf unter den Sätzen wurde entfernt.
- Sätze, Wiederholungsziel, Gewichtsziel und Pause bleiben in der Vorgabezeile zusammen.
- Editor-Übungszeilen zeigen zuerst die Trainingsgruppe und darunter die Parameter, unabhängig von Länge und Satzzeichen des Kategorienamens.
- Aufklapp-Pfeile wurden über die verschiedenen Programm- und Editorbereiche hinweg einheitlich vertikal zentriert.
- Info-Schaltflächen zeigen nur noch ein schlichtes Info-Zeichen ohne Kreis.
- Der Ablauf „Mit ChatGPT & Co. erstellen“ besteht jetzt aus einem freien Trainingswunsch, einem fertigen Kopiertext und einem klar beschriebenen JSON-Import.
- Importhinweise erklären deutlicher, dass die vollständige JSON-Antwort benötigt und vor dem Speichern auf fehlende Felder geprüft wird.
- App-Version und PWA-Cache wurden auf v0.17.0 angehoben.

### Produktentscheidung

- Der KI-Coach bleibt ohne zusätzlichen Beta-Zugangscode. Der zwischenzeitlich erwogene Code-Schutz ist kein Bestandteil dieses Releases.

## [0.16.0] – nachträglich rekonstruiert

### Hinzugefügt

- Beidseitiges Öffnen und Einklappen erledigter Übungskarten im aktiven Training.
- Automatischer Start der Satzpause zwei Sekunden nach einem vervollständigten Satz.
- Hilfetexte und Info-Schaltflächen für Trainingsgruppen, Übungstypen, RIR, Phasen, eigene Vorgaben, Startgewichte und Warm-up/Cool-down.
- Kalibrierungs-Hinweise für importierte Programme ohne voreingestellte Arbeitsgewichte.

### Geändert

- Gewichte und Wiederholungen können sich beim ersten Eintrag sinnvoll gegenseitig ergänzen; 0 kg wird nicht mehr automatisch als Arbeitsgewicht übernommen.
- Während einer Satzpause bleibt die Trainingsansicht scrollbar.
- Lange Zeitvorgaben werden lesbar in Minuten dargestellt, während die Eingabe weiterhin in Sekunden erfolgt.
- Editorbereiche behalten ihren Aufklappzustand nach Änderungen; geöffnete Übungen zeigen keinen irritierenden Verschiebe-Griff.
- Editor-Anleitung und Programmimport wurden für Einsteiger verständlicher formuliert.

## [0.15.4] – nachträglich rekonstruiert

### Geändert

- Plattformabhängige Unicode-Symbole wurden durch ein einheitliches Inline-SVG-Icon-System ersetzt.
- Trainingsrelevante Schriftgrößen wurden moderat verbessert.
- Die Hauptkopfzeile wurde auf „Programme“ und „Auswertung“ reduziert; Version und Theme-Wechsel befinden sich in der Programmverwaltung.
- Satz- und Übungsabschlüsse erhielten dezentes visuelles Feedback.

## [0.15.3] – nachträglich rekonstruiert

### Hinzugefügt

- Geführter Halte-Timer für Zeitübungen mit Zielbereich, Bestwert, Ton/Vibration und Übergang in die Satzpause.
- Kompakte Darstellung erledigter Übungen im laufenden Training.

## [0.15.2] – nachträglich rekonstruiert

### Hinzugefügt

- Dreistufiger Übergabeprozess für die Programmerstellung mit ChatGPT und anderen externen KIs.
- Trainingswissenschaftliche Leitplanken in der exportierten KI-Vorlage.
- Zentraler Bereich „Exportieren & Teilen“ in der Programmverwaltung.

### Geändert

- Erstellen-Hub und Importwege wurden verständlicher benannt und geordnet.

## [0.15.1] – nachträglich rekonstruiert

### Hinzugefügt

- Verständliche Auswahl des Übungstyps anstelle mehrerer voneinander abhängiger Checkboxen.
- Bearbeitung von Warm-up und Cool-down mit Übungsauswahl, Sekunden, Reihenfolge und Undo im Editor.

## [0.15.0] – nachträglich rekonstruiert

### Hinzugefügt

- Direkter Leeren-Button für eingefügtes Programm-JSON.
- Bestwerte und zugehörige Wochen in der Auswertung.
- Verlässlicher direkter Druck/PDF-Export ohne separates Popup.

### Geändert

- Auswertung auf drei zentrale Kennzahlen reduziert; Deload-Wochen verzerren gewichtete Übungstrends nicht mehr.
- Veraltete Importtexte, Editor-Hilfen und die Trainingslegende wurden aktualisiert.
- Doppelte Workout-Steuerung entfernt; die untere Leiste ist die einzige laufende Trainingssteuerung.

## [0.14.1] – 2026-07-13

### Hinzugefügt

- Sicherer visueller Programmeditor mit Kopie-/Ersetzen-Ablauf.
- Vollständige Backups über alle Programme und Trainingsdaten sowie abgesicherte Wiederherstellung.
- Tests für Trainingsdaten, Editor und Backup-Verwaltung.

### Geändert

- PWA-Cache wurde für zuverlässigere Live-Aktualisierungen erneuert.

## Vor v0.14.1

- Aufbau der lokalen Satzkraft-PWA, der Programm- und Trainingslogik sowie der serverseitigen KI-Coach-Funktion.
- Diese frühen Entwicklungsstände hatten keine konsistent gepflegten App-Versionen oder Release-Tags.
