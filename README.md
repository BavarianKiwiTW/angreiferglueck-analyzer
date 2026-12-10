# Angreiferglück Analyzer – Die Stämme (de258)

GitHub-Pages-Frontend plus Cloudflare-Worker-Backend. Es werden nur öffentliche Berichte abgerufen; es werden keine Spiel-Logins gespeichert oder benötigt.

## Projektstruktur

- `index.html` – Dashboard, Import, Aggregation und CSV-Export
- `worker/index.js` – ruft öffentliche Berichte der fest eingebauten Welt `de258.die-staemme.de` ab
- `worker/wrangler.toml` – Worker-Konfiguration

## Wichtige Einschränkung zu `[report]…[/report]`

Die offizielle Tribal-Wars-Hilfe beschreibt `[report]code[/report]` als BB-Code, der einen Link zu einem öffentlichen Bericht erzeugt. Das heißt aber nicht automatisch, dass jeder weitergeleitete Code auf `GET /public_report/{code}` abbildbar ist. Für das vom Nutzer gegebene Beispiel existiert zusätzlich eine öffentliche URL mit einer anderen ID. Die App testet die eingefügten Codes direkt als IDs und protokolliert nicht auflösbare IDs. Wenn die Tag-ID nicht direkt als öffentliche URL-ID funktioniert, brauchen wir den vom Spiel erzeugten Ziel-Link oder müssen den internen Weiterleitungsmechanismus separat identifizieren. Es wird keine ID-Zuordnung erfunden.

## 1. GitHub Pages einrichten

1. Repository auf GitHub erstellen.
2. Inhalt dieses Ordners hochladen.
3. In **Settings → Pages** `Deploy from a branch` wählen.
4. Branch `main`, Ordner `/public` auswählen und speichern.
5. Die angezeigte Pages-URL notieren.

## 2. Cloudflare Worker bereitstellen

Voraussetzung: Cloudflare-Konto und Node.js/npm auf dem Rechner.

```bash
cd worker
npx wrangler login
npx wrangler deploy
```

Wrangler zeigt anschließend eine URL ähnlich `https://angreiferglueck-api.DEIN-ACCOUNT.workers.dev`.

Danach in `wrangler.toml` `ALLOWED_ORIGIN` auf die exakte GitHub-Pages-Origin setzen, z. B. `https://DEINNAME.github.io`, und erneut deployen:

```bash
npx wrangler deploy
```

Für einen ersten Funktionstest steht `ALLOWED_ORIGIN = "*"` in der Vorlage. Für den dauerhaften Betrieb bitte auf die eigene Pages-Origin einschränken.

## 3. Dashboard verwenden

1. GitHub-Pages-Seite öffnen.
2. Worker-URL oben eintragen.
3. `[report]…[/report]`-Codes und/oder öffentliche Links einfügen.
4. **Berichte analysieren** drücken.
5. Die Auswertung zeigt Gesamtmittel, Tagesmittel, Mittel je Angreifer und je Verteidiger.
6. CSV exportiert die aggregierten Gruppen, keine Einzelschlachtliste.

## 1.000 Berichte und Limits

Das Frontend teilt 1.000 IDs in Pakete zu je 20 auf. Der Worker akzeptiert höchstens 25 IDs pro Anfrage, damit eine einzelne Ausführung keine große Anzahl ausgehender Abrufe auf einmal auslöst. Das Frontend wartet kurz zwischen Paketen. Spielserver-Ratelimits und Cloudflare-Kontingente gelten trotzdem; bei HTTP 429/5xx bitte später erneut versuchen und die Abrufrate reduzieren.

## Sicherheit

- Der Worker akzeptiert ausschließlich Hex-IDs und baut die Ziel-URL selbst aus dem festgelegten Host zusammen (kein frei wählbarer Proxy / keine SSRF-URL).
- Keine Cookies, Passwörter oder Spiel-Session werden übertragen.
- `ALLOWED_ORIGIN` für den dauerhaften Einsatz auf die eigene Website begrenzen.
- Keine Garantie, dass der Spielserver automatisierte Abrufe erlaubt oder dauerhaft unverändert unterstützt.

## Parser

Der Parser liest das sichtbare Textformat des öffentlichen deutschen Kampfberichts aus: Datum, `Angreiferglück`, `Angreifer: … Herkunft:` und `Verteidiger: … Ziel:`. Bei geänderten Spiel-Templates, ausgeblendeten Berichtsdaten oder nicht öffentlichen Berichten meldet er einen Fehler statt einen Wert zu raten.
