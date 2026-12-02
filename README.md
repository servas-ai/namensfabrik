<div align="center">

# Namensfabrik

**Namen für die neue SERVAS-Suite finden, prüfen und ranken – live, in der Cloud.**

Domains · Markenregister · Firmenbuch · 48 Social-Plattformen · 6 Ranking-Szenarien

![Marken-Test mit Filter](docs/screenshots/marken-test-filter.png)

</div>

---

## Was es kann

| | Bereich | Inhalt |
|---|---|---|
| 🔎 | **Namen** | ~4.600 Namen aus Wortbausteinen mit Bedeutung (DE + EN sprechbar), Hover-Popup mit allen freien Domains und Preisen |
| 🧬 | **Wortfamilien** | passende Produktnamen je Dachname: AccessOne, PC Live, VM Live, Browser Use, Computer Use, Workflows (Fintaro fix) |
| 🏛️ | **Markenarchitektur** | 37 Module mit deutschem Namen, Subdomain (`mail.<name>.ai`), „ersetzt“-Chips (Microsoft-/AT-Welt) und Macro-Abdeckung |
| 🧭 | **Kompass** | Richtung wählen (Deutsch ↔ International, Sachlich ↔ Kunstwort) + Radar mit 9 Dimensionen |
| ✨ | **Kreativ** | Duell, Swipe, Mixer, Galaxie |
| ⚖️ | **Marken-Test** | Marke exakt + ähnlich (TMview), Firmen AT (WKO) + DE/EU (North Data), .ai/.com/.at/.de, Socials, Klang – gewichteter Score |

### Ranking nach Szenarien

Jeder Name bekommt einen Rang in **Dachmarke DACH · International · Rechtssicher · Domain zuerst · Social & Community · Klang & Sinn** – und einen Durchschnitt über alle.

![Szenarien](docs/screenshots/marken-test-szenarien.png)

### Filter

**Muster:** Allgemeiner Name · -bau/-zug · Wort+base · Verb+ify · Kurzes Wort · Kunstwort · Universal  
**Nur:** .ai frei · .ai + .com frei · Socials ≥ 80 % frei · ohne aktive Marke

### Kompass

![Kompass](docs/screenshots/kompass.png)

### Markenarchitektur

![Markenarchitektur](docs/screenshots/markenarchitektur.png)


### Vorschau – Name eingeben, Marke sehen

Schriftzug in 6 Stilen, alle Produkte als **Dachmarke + verständlicher deutscher Name** (Buchhaltung, Mail, Zugang …), App-Mockup, Login (AccessOne) und Domains mit **günstigstem Anbieter + Preis + Link** (Porkbun, Namecheap; Links zu Cloudflare, Spaceship, INWX).

![Vorschau](docs/screenshots/vorschau.png)

## MCP-Server (Suite · Macro · OpenUI)

`server/mcp.mjs` – Streamable HTTP auf `:8091/mcp`, Login per Bearer-Token: mit `ACCESSONE_ISSUER` wird das Token gegen AccessOne/ZITADEL (`/oidc/v1/userinfo`) geprüft, sonst `MCP_TOKEN`.

| Tool | Zweck |
|---|---|
| `status` | Crawler-Status |
| `domains_check` | Domains live + Anbieter/Preise |
| `brand_test` | Marke, Firmen, 48 Socials je Name |
| `ranking` | Bestenliste nach Szenario/Muster |
| `names_list` / `names_add` / `names_remove` | Katalog **live bearbeiten** (Website wird neu gebaut) |
| `shortlist_get` / `shortlist_set` | gemeinsame Shortlist mit Notiz |

---

## Architektur

```mermaid
flowchart LR
  B[Browser] -->|bcli-Tunnel / SSH| S[server.mjs :8090<br/>vmcli-VM namefab]
  S --> DNS[Live-DNS 1.1.1.1 · 8.8.8.8 · 9.9.9.9]
  S --> P[Porkbun-Preise]
  S --> C[brand.mjs Crawler]
  C -->|bcli Cloud-Browser| TM[TMview]
  C --> W[WKO Firmen A–Z]
  C --> N[North Data]
  C --> SH[Sherlock · 48 Plattformen]
  S --> RAM[(RAM /dev/shm/namefab)]
```

- **Alles läuft in der Cloud** (vmcli-VM + bcli), nichts lokal.
- Daten im RAM (`/dev/shm/namefab`), Sicherung alle 2 min auf Platte.
- Antworten > 50 KB werden gzip-komprimiert (3,4 MB → 184 KB).
- **TMview** wird gedrosselt (12 s/Abfrage, 30 min Pause bei Sperre). Bot-Schutz wird **nicht** umgangen.

## API

| Endpoint | Zweck |
|---|---|
| `POST /api/check` | bis 600 Domains live prüfen |
| `POST /api/warm` | Domains im Hintergrund vorwärmen |
| `GET /api/prices` | Porkbun-Preise je TLD |
| `POST /api/brandq` | Namen in den Marken-Crawler |
| `POST /api/socialq` | Social-Neuprüfung (48 Plattformen) |
| `GET /api/brandall` | Status + alle Ergebnisse |

## Starten

```bash
./deploy.sh vm-namefab          # baut index.html und startet den Server auf der VM
bcli tunnel start --session <id> --ports 18090
node qg/qg.mjs out/qg test,komp,arch   # Quality-Gate im bcli-Cloud-Browser
```

## Quality-Gate

Jede UI-Änderung: deployen → Screenshots im **bcli-Cloud-Browser** → selbst prüfen (echte Daten, keine Fehler, kein Overlap) → sonst zurückrollen.

## Grenzen

- Markenprüfung für die meisten Namen offen, solange TMview sperrt → legaler Weg: EUIPO-/ÖPA-Datenexport.
- Sherlock kennt Facebook, Mastodon, Calendly, Notion nicht.
- Echte Fremdlogos werden aus Markenrechtsgründen nicht verwendet.

---

<sub>SERVAS · privat · Strategie: <code>agent-live-status/reports/werkos2/</code></sub>

## Namen beitragen
- KI-Systemprompt: prompts/NAMEN-SYSTEMPROMPT.md (AccessOne = nur ein sicherer Login; .id ist verboten).
- Kandidatenpool erzeugen: node tools/gen-accessone-en.mjs. Das Skript schreibt ausschließlich data/accessone-candidates.txt und verändert den kanonischen Katalog nicht.
- Prompt-Gate: node tools/accessone-prompt-check.mjs validate data/accessone-candidates.txt. Das prüft Format, Domain-Label-Länge (max. 9 Zeichen), Login- und Sicherheitssignal, verbotene Beiklänge, erlaubte TLDs, lokale Premium-/Verfügbarkeitssnapshots und bekannte exakte Marken.
- Einpflegen: node tools/accessone-prompt-check.mjs apply data/accessone-candidates.txt. Es hängt nur neue, gültige und im frischen Snapshot verfügbare, nicht-premium Domains an data/accessone-en.txt an und sortiert data/ALLE-NAMEN.txt eindeutig. .id ist gesperrt. Bei unbekanntem Status ist eine Live-Registrarprüfung nötig; nur danach darf --allow-unverified verwendet werden.
- Danach python3 tools/rank.py ausführen. Die Markenprüfung über TMview bleibt separat und muss die Rate-Limits beachten. Kein Domainkauf und keine Registrierung.
- Wortfluss, Klang und vollständige Markenfreiheit bleiben menschliche Prüfungen; ein fehlender Treffer im lokalen Snapshot ist keine rechtliche Freigabe.
