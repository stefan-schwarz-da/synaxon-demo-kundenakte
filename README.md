# Kundenakte der PC-Mentor GmbH

Webanwendung für das Systemhaus: Kunden und Ansprechpartner, Verträge mit Fristen und Erinnerungen, Dokumentablage, Microsoft-CSP-Lizenzabrechnung mit Monatsvergleich, Kundenportal und Newsletter. Design nach pc-mentor.de.

## Was die Anwendung kann

| Bereich | Funktionen |
|---|---|
| **Anmeldung** | Ersteinrichtung, Mitarbeiter per Einladung, Passwort vergessen, Zwei-Faktor-Anmeldung (Authenticator-App, Wiederherstellungscodes) |
| **Kunden** | Liste mit Suche und Statusfilter, Kundenakte mit Reitern, Import aus Excel/CSV, Löschen |
| **Ansprechpartner** | Hauptkontakt, Portalzugang einladen/entfernen, Newsletter-Einwilligung |
| **Verträge** | Laufzeit, Verlängerung, Kündigungsfrist (Tage/Wochen/Monate), berechneter nächster Kündigungstermin, Übersicht aller Termine, Sammelmail ans Team 90/30/14/7/1/0 Tage vorher |
| **Dokumente** | Upload (PDF, Bilder, Office, max. 25 MB) an Kunde oder Vertrag, Freigabe fürs Portal, Download nur über geprüfte Route |
| **Lizenzen (CSP)** | Import der Abrechnung von ALSO oder Wortmann (CSV/XLSX) mit Lieferanten- und Spaltenerkennung, Monatspreisen und Fortschreibung von Jahresverträgen, Kundenzuordnung, Vergleich zum Vormonat (neu/mehr/weniger/entfallen/Preis), Abhaken „abgerechnet“, Export Excel/CSV |
| **Kundenportal** | Verträge, Lizenzbestand mit Veränderung (ohne Preise), freigegebene Dokumente, Passwort ändern |
| **Newsletter** | Editor mit Live-Vorschau, Outlook-taugliche HTML-Mail, Testmail, gedrosselter Versand, Double-Opt-in, Ein-Klick-Abmeldung, Webversion |
| **Verwaltung** | Zugänge, Mailstatus mit Testmail, Protokoll aller wichtigen Vorgänge |

## Technik

Next.js 16 (App Router, Cache Components), SQLite mit Prisma 7 (Treiber libsql), Better Auth (mit Zwei-Faktor-Plugin), Tailwind CSS 4 mit shadcn/ui, zod, ExcelJS, Papa Parse, Nodemailer, Vitest. Betrieb als ein Docker-Container auf Coolify.

## Lokal starten

Voraussetzungen: Node.js 26 und unter Windows die Visual-C++-Laufzeit von Microsoft (`winget install Microsoft.VCRedist.2015+.x64`). Ohne sie lädt der SQLite-Treiber nicht (Fehler 126).

```powershell
copy .env.example .env   # nur beim ersten Mal, dann BETTER_AUTH_SECRET eintragen
npm install
npm run db:deploy        # legt die Datenbankdatei an und spielt Migrationen ein
npm run dev              # http://localhost:3000
```

Beim ersten Aufruf führt die Anwendung auf `/einrichtung` für das erste Mitarbeiterkonto.

Ohne Mail-Einstellungen (`MAIL_TRANSPORT=protokoll`) wird nichts verschickt: Jede Mail landet als `.eml`-Datei unter `data/mails` und lässt sich mit Outlook öffnen. So kann man Einladungen und Newsletter lokal testen.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Prisma-Client erzeugen und Produktiv-Build |
| `npm run typecheck` | Routentypen erzeugen und TypeScript prüfen |
| `npm run lint` | ESLint |
| `npm test` | Tests (Vitest, 74 Tests) |
| `npm run db:migrate` | Neue Migration aus dem Schema erzeugen (Entwicklung) |
| `npm run db:deploy` | Ausstehende Migrationen einspielen |

## Rollen und Zugriffsschutz

Zwei Rollen: `MITARBEITER` (Bereich `/intern`) und `KUNDE` (Bereich `/portal`, nur mit Kundenzuordnung). Niemand kann sich selbst registrieren.

1. `src/proxy.ts` schickt Aufrufe ohne Sitzungs-Cookie zur Anmeldung. Das ist nur Komfort.
2. Jede Datenabfrage und jede Server Action ruft zuerst `requireMitarbeiter()` oder `requireKunde()` aus `src/lib/sitzung.ts` auf. **Neue Abfragen und Actions müssen das ebenfalls tun.**
3. Portal-Abfragen (`src/lib/portal/daten.ts`) filtern immer auf die `kundeId` der Sitzung und laden keine Preise, Notizen oder internen Dokumente.
4. Dokumente gibt es nur über `/api/dokumente/[id]`; die Regel steht in `src/lib/dokumente/zugriff.ts` und ist getestet.

## Mailversand

`MAIL_TRANSPORT` wählt den Weg:

- **graph**: Microsoft 365. In Entra ID eine App-Registrierung anlegen, Anwendungsberechtigung **Mail.Send** (Microsoft Graph) mit Administratorzustimmung, Client-Geheimnis erzeugen. Dann `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `GRAPH_ABSENDER_POSTFACH` setzen. Tipp: Mit einer Exchange-Richtlinie (Application Access Policy bzw. RBAC for Applications) den Versand auf dieses eine Postfach beschränken.
- **smtp**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.
- **protokoll**: nicht senden, nur ablegen (Standard).

Die Nachrichten werden als vollständige MIME-Mail gebaut. So gehen auch über Graph die Kopfzeilen `List-Unsubscribe` und `List-Unsubscribe-Post` mit (Ein-Klick-Abmeldung in Gmail und Outlook).

## Hintergrundaufgaben

Im Serverprozess laufen jede Minute (`src/instrumentation.ts`, `src/lib/hintergrund.ts`):

- **Newsletter-Versand**: höchstens `NEWSLETTER_PRO_MINUTE` Mails pro Minute (Standard 25, Exchange erlaubt 30). Wer sich zwischenzeitlich abmeldet, wird übersprungen. Fehlschläge werden bis zu dreimal wiederholt.
- **Vertragserinnerungen**: täglich zwischen 7 und 19 Uhr alle 15 Minuten geprüft. Jeder Vertrag merkt sich die zuletzt verschickte Stufe, deshalb geht nichts doppelt raus, und nach einer Pause wird Verpasstes nachgeholt.

Mit `HINTERGRUND_AUFGABEN=aus` abschaltbar; dann per `POST /api/cron/newsletter` bzw. `/api/cron/erinnerungen` mit `Authorization: Bearer <CRON_SECRET>` auslösen.

## Lizenzimport (ALSO, Wortmann)

Der Lieferant wird an den Spalten erkannt und lässt sich im Assistenten umstellen. Zuordnung und Preiseinheit werden je Lieferant für den nächsten Import gemerkt (`src/lib/csp/profile.ts`).

- **ALSO Cloud Marketplace** (Microsoft 365, Sophos u. a.): feste Spaltenzuordnung (`AccountId`, `PriceableItemDescription`, `Units`, `CostOfUnit`, `Costs`, `StartDate`, `EndDate`). Beträge stehen in **1/10.000 Euro** (`606000` = 60,60 €). Produktnamen werden gekürzt („Microsoft 365 Business Basic (1 Monat Laufzeit, monatlich)“). Eine `VendorReference` kann mehrere Produkte tragen, deshalb ist der Produktname der Schlüssel.
- **Wortmann (CSP)**: Es lag noch keine echte Datei vor. Die Spaltenerkennung kennt die üblichen deutschen und englischen Spaltennamen, jede Zuordnung lässt sich anpassen.
- **Schlüssel** ist Kunden-ID beim Lieferanten + Artikel. Jede Kunden-ID wird einmal einem Kunden zugeordnet (`/intern/lizenzen/zuordnung`).
- **Anteilige Zeilen**: Gibt es eine Spalte „Zeitraum bis“, zählt der Bestand am Monatsende (Zeilen mit dem spätesten Enddatum). Ein Enddatum am Monatsersten gilt als exklusiv (`01.08.–01.09.` ist ein ganzer Monat). Ohne Datumsspalte wird summiert.
- **Preise je Monat**: Der EK je Einheit wird auf einen Monat umgerechnet. Jahresvorauszahlung 60,60 € → 5,05 €/Monat, Teilmonate werden tageweise hochgerechnet. Rundungsunterschiede bis 2 % gelten nicht als Preisänderung.
- **Jahresverträge** erscheinen bei ALSO nur im Monat der Abrechnung. Sie bleiben bis zum Laufzeitende im Bestand („läuft weiter“) und werden in Folgemonaten nicht als „entfallen“ gemeldet. Nach Laufzeitende ohne neue Zeile entfallen sie.
- **Vergleich** gegen den Bestand des Vormonats, einschließlich fortgeschriebener Jahresverträge. Der erste Monat ist der Ausgangsbestand. Wird ein Monat nachträglich importiert oder gelöscht, werden die Folgemonate neu berechnet.
- **Bitte beim ersten echten Import prüfen**: die Tabelle „Kontrolle: Das kommt heraus“ im Assistenten und die Summen gegen die bisherige Handabrechnung.
- Echte Abrechnungsdateien enthalten Einkaufspreise: **nicht ins Repository legen**, es ist öffentlich. Die Tests nutzen erfundene Werte im ALSO-Format (`src/lib/csp/also.test.ts`).

## Newsletter und Einwilligung

Versendet wird nur an Ansprechpartner mit Status „bestätigt“. Wege dorthin:

1. Selbstanmeldung auf `/newsletter/anmelden` (nur für hinterlegte Ansprechpartner), dann Bestätigungsmail.
2. Auf Wunsch des Kontakts „Bestätigungslink senden“ in der Kundenakte.
3. „Einwilligung erfassen“, wenn sie nachweisbar anders vorliegt (z. B. schriftlich).

Der Bestätigungslink führt auf eine Seite mit Schaltfläche, damit Virenscanner, die Links vorab öffnen, keine Bestätigung auslösen. Alle Schritte stehen mit Zeitpunkt im Protokoll. Bestätigungsmails bitte nicht an alle Kontakte auf Verdacht verschicken: Auch sie brauchen einen Anlass.

## Betrieb auf Coolify

1. Anwendung aus dem Git-Repository anlegen, Build Pack **Dockerfile**, Port **3000**.
2. Persistentes Volume auf `/data` einhängen: Datenbank (`/data/kundenakte.db`), Dokumente (`/data/uploads`), abgelegte Mails (`/data/mails`). **Ohne dieses Volume gehen alle Daten bei jedem Deployment verloren.**
3. Umgebungsvariablen (siehe `.env.example`): mindestens `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (öffentliche Adresse, auch für Links in Mails), für die Ersteinrichtung `EINRICHTUNG_TOKEN`, für den Versand `MAIL_TRANSPORT` und die Graph- oder SMTP-Werte.
4. Healthcheck-Pfad: `/api/health`.
5. Sicherung: das Volume `/data` regelmäßig sichern. Für eine saubere Kopie der laufenden Datenbank `sqlite3 /data/kundenakte.db ".backup ..."` verwenden.

Beim Start spielt der Container ausstehende Migrationen selbst ein. Es darf immer nur **eine** Instanz laufen (SQLite und Hintergrundaufgaben).

## Hinweise für die Weiterentwicklung

- **Prisma-Version:** `prisma@latest` zeigt derzeit auf eine Vorabversion (8.0.0-rc). Das Projekt nutzt bewusst 7.10.1. Nicht per `npm i prisma@latest` aktualisieren.
- **Nach Schema-Änderungen** `npm run db:migrate` ausführen und den Entwicklungsserver neu starten. Die Anmeldung (Better Auth) wird beim ersten Zugriff erzeugt und im Entwicklungsserver zwischengespeichert; Änderungen an `src/lib/auth.ts` greifen erst nach einem Neustart.
- **Neue Felder am Benutzer** müssen in `src/lib/auth.ts` unter `user.additionalFields` stehen, sonst speichert Better Auth sie nicht.
- **Veraltete Darstellung im Entwicklungsserver:** Server stoppen, Ordner `.next` löschen (`cmd /c rmdir /s /q .next`), neu starten.
- **Der Build muss ohne `.env` und ohne Datenbank laufen** (so baut Coolify). Deshalb gilt: erst `requireMitarbeiter()`/`requireKunde()` bzw. `await headers()`, danach `getDb()` oder `getAuth()`. Prüfen lässt sich das, indem man `.env` kurz umbenennt und `npm run build` startet.
- **Seiten mit Daten brauchen eine Suspense-Grenze.** Jeder Zugriff auf Sitzung, Datenbank, Adresse oder aktuelle Uhrzeit gehört in eine Komponente unterhalb von `<Suspense>`; die vorhandenen Seiten zeigen das Muster.
- **Formulare, die per JavaScript abschicken**, haben `method="post"`. So landen Passwörter nie in der Adresszeile, falls jemand vor dem vollständigen Laden absendet.
- **Warum libsql und nicht better-sqlite3:** Für Node 26 gibt es better-sqlite3 unter Windows nicht fertig gebaut.
- **Logo** wird direkt von pc-mentor.de geladen (`src/lib/marke.ts`). Firmenangaben für Mails und Newsletter-Fuß stehen ebenfalls dort.
