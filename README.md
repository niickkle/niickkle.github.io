# Google-Sheets-Live-Rangliste

Eine kostenlose, statische Ranglisten-Website für GitHub Pages. Sie liest ein veröffentlichtes Google-Sheets-Tabellenblatt als CSV, sortiert die Anzeige nach Gesamtpunktzahl (absteigend) und aktualisiert sie standardmäßig alle 10 Sekunden.

## 1. Google Sheet vorbereiten

Das Tabellenblatt braucht eine Kopfzeile mit mindestens:
- `Name`
- `Spiel 1`, `Spiel 2`, `Spiel 3` usw.
- optional `Gesamtpunktzahl`

Die Reihenfolge im Google Sheet bleibt unverändert. Die Sortierung findet nur im Browser auf der Website statt. Wenn keine Spalte `Gesamtpunktzahl` vorhanden ist, addiert die Website alle Spalten, deren Überschrift `Spiel` plus Zahl lautet.

## 2. CSV-Link veröffentlichen

1. Öffne dein Google Sheet.
2. Wähle **Datei → Teilen → Im Web veröffentlichen** (je nach Google-Oberfläche kann der Menüpunkt leicht anders heißen).
3. Wähle das Tabellenblatt mit den Punkten, z. B. `Punkte`.
4. Wähle als Format **CSV** und veröffentliche es.
5. Kopiere den erzeugten Link.

**Achtung:** Ein veröffentlichtes Tabellenblatt ist öffentlich lesbar. Verwende darin keine privaten Daten. Für vertrauliche Daten sollte statt der Veröffentlichung eine abgesicherte API oder ein Backend verwendet werden.

## 3. CSV-Link eintragen

Öffne `config.js` und ersetze:

```js
csvUrl: "HIER_DEINEN_GOOGLE_SHEETS_CSV_LINK_EINFUEGEN",
```

durch deinen echten CSV-Link. Die Aktualisierungszeit ist standardmäßig `10000` Millisekunden (= 10 Sekunden).

## 4. Kostenlos mit GitHub Pages veröffentlichen

1. Melde dich bei GitHub an und erstelle ein neues Repository, z. B. `live-rangliste`.
2. Lade `index.html`, `style.css`, `app.js` und `config.js` in das Hauptverzeichnis des Repositorys hoch.
3. Öffne im Repository **Settings → Pages**.
4. Bei **Build and deployment** wähle **Deploy from a branch**.
5. Wähle den Branch `main` und den Ordner `/ (root)`, dann **Save**.
6. Nach dem Veröffentlichen zeigt GitHub Pages die Website-Adresse an.

## Dateien

- `index.html` – Seitenstruktur
- `style.css` – Design und mobile Darstellung
- `app.js` – CSV laden, Rangliste sortieren und alle 10 Sekunden aktualisieren
- `config.js` – Google-Sheets-Link und Aktualisierungsintervall

## Hinweise

- Die Website sortiert bei Gleichstand stabil nach der ursprünglichen Reihenfolge im Sheet.
- Leere Punktfelder zählen als 0.
- Teilnehmer ohne Namen werden nicht angezeigt.
- Die Website muss online sein, damit Besucher die Daten abrufen können.
- Änderungen können je nach Google-Veröffentlichung und Cache mit leichter Verzögerung erscheinen.
