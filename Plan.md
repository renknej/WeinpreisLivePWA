# Plan: WeinpreisLive (PWA) – Wein-Angebote in deiner Umgebung

## 1. Projektüberblick & Zielsetzung

**WeinpreisLive** (`WeinpreisLivePWA`) ist eine schlanke, rein statische **Progressive Web App (PWA)**, gehostet auf **GitHub Pages** (z. B. `https://renknej.github.io/WeinpreisLivePWA/`). Sie orientiert sich konzeptionell und gestalterisch direkt am bestehenden Schwesterprojekt `renknej/BierpreisLivePWA`:

- **Kein Frontend-Build-Schritt, kein Laufzeit-Backend-Zwang**: Reines HTML5, CSS3 und moderne ES-Module (`type="module"`), installierbar als App auf iOS & Android inkl. Service-Worker-Offline-Shell.
- **Standortbasierte 4-Länder-Abdeckung**: Erkennt automatisch den aktuellen Standort und lädt passende aktuelle Wein-Angebote für **Österreich (AT)**, **Deutschland (DE)**, **Frankreich (FR)** und **Italien (IT)**.
- **Prominenter Auswahlbutton für Rotwein / Weißwein**: Ein Klick/Tap schaltet sowohl die gefilterten Angebote als auch die Farbe des animierten Wein-Hintergrunds sofort und ohne Neuladen um.
- **1-Tap-Navigation zur nächsten Filiale**: Jedes Angebot wird der nächstgelegenen realen Filiale (Supermarkt oder Weinfachhandel) zugeordnet. Ein Tippen auf das Angebot oder den Filial-Header startet direkt die **Navigations-App am Handy** (Apple Karten / Google Maps / Standard-Navi-App).
- **Eigenständiges Repository**: Die Umsetzung erfolgt in einem eigenen neuen Repository (`WeinpreisLivePWA`) getrennt vom aktuellen Workspace.

---

## 2. UI/UX-Design & Animierter Wein-Hintergrund

Das Design folgt dem reduzierten, auf einen Blick erfassbaren Single-Screen-Prinzip von `BierpreisLivePWA`:

### 2.1 Layout-Aufbau

1. **Kopfbereich (Filial-Header & Standort-Badge)**
   - Zeigt die nächstgelegene Filiale für das Top-Angebot: Shop-Icon, Filialname, Straße/Adresse, Luftlinien-Entfernung (`350 m` / `1,4 km`) und Routen-Icon. Tippen öffnet sofort die Navigation.
   - Kompaktes Länder-/Orts-Badge (z. B. `🇦🇹 Wien`, `🇩🇪 Freiburg`, `🇫🇷 Strasbourg`, `🇮🇹 Bozen`). Durch Antippen lässt sich bei abgelehntem GPS oder für die Planung (z. B. Einkauf im Nachbarland) manuell ein Ort/Land wählen.
2. **Rotwein / Weißwein Auswahlbutton (Segmented Control)**
   - Großer, daumenfreundlicher Umschalter prominent oberhalb des Hero-Angebots:
     - `🍷 Rotwein` (`aria-pressed="true/false"`)
     - `🥂 Weißwein` (`aria-pressed="true/false"`)
   - Auswahl wird in `localStorage` (`weinpreislive.wineColor.v1`) gespeichert und sofort ohne Seiten-Reload angewendet.
3. **Hero-Angebot (Zentrum)**
   - Das günstigste aktuelle Angebot der gewählten Weinfarbe:
     - Weinname / Weingut / Rebsorte (große, klare Typografie)
     - Sehr großer Preis (z. B. `3,99 €`)
     - Gebinde- & Literpreis-Badge (z. B. `0,75 l · 5,32 €/l`) sowie optionaler Gültigkeitsbeginn (`ab Do. 28.12.`)
   - Der gesamte Hero-Bereich ist klickbar und startet direkt die Routenführung zum Shop.
4. **Weitere Angebote**
   - **Smartphone (Hochformat)**: Horizontale Swipe-Leiste (`scroll-snap-type: x mandatory`) am unteren Rand mit kompakten Karten (Weinname, Preis, Marktname, Distanz, Routen-Icon).
   - **Querformat / Tablet / Desktop (`orientation: landscape` & `min-width: 600px`)**: Zweispaltiges Layout — links das Hero-Angebot, rechts ein scrollbares Grid mit bis zu 24 Angebotskarten.
5. **Kompakte Fußleiste**
   - Sortier-Pills: `Preis` (Flaschenpreis, dann Distanz) | `€/Liter` (Literpreis, dann Flaschenpreis)
   - Optionaler kompakter Rebsorten-/Marken-Filter-Dialog (analog Lieblingsmarke in `BierpreisLivePWA`)
   - `Aktualisieren`-Button mit Lade-Spinner

### 2.2 Animierter Wein-Canvas-Hintergrund (`js/background.js`)

Portierung und Weiterentwicklung von `initBeerBackground` aus `BierpreisLivePWA` zu `initWineBackground(canvas, initialWineColor)`:

- **Sanfter Farb-Übergang**: Beim Wechsel zwischen Rotwein und Weißwein interpoliert der Canvas die Farbverläufe fließend (`lerp` über ca. `450 ms`).
- **Rotwein-Modus (`data-wine="red"`)**:
  - Tiefer Rubin- bis Burgunder-Verlauf (`#8f142a` → `#5c0919` → `#2b030a`).
  - Subtiler vertikaler Glas-Lichtreflex auf der linken Seite.
  - Sanft schwingender Flüssigkeits-Meniskus (leichte Oberflächenwelle im oberen Bereich statt einer dicken Bierschaumkrone) und vereinzelte sehr feine Mikroperlen.
  - **Kontrast**: Helle/weiße Primärtypografie und leicht transparente helle Angebotskarten (`rgba(255, 255, 255, 0.92)`) für optimalen Kontrast (WCAG AA/AAA).
- **Weißwein-Modus (`data-wine="white"`)**:
  - Klarer Gold-/Strohgelb-Verlauf mit frischem Schimmer (`#f6e38d` → `#ddb945` → `#a88019`).
  - Feine, sanft aufsteigende Perlage und heller Glas-Meniskus oben.
  - **Kontrast**: Automatischer Wechsel der CSS-Theme-Variablen auf dunkle weinbraune/anthrazitfarbene Typografie (`#3b2206`, `#5a3812`) für hohe Lesbarkeit im Kopfbereich, kombiniert mit kontrastreichen Badges.
- **Performance & Barrierefreiheit**: Respektiert `prefers-reduced-motion: reduce` (statischer Render-Frame) und pausiert `requestAnimationFrame` bei `document.hidden`.

---

## 3. Standortbestimmung & 4-Länder-Erkennung (`js/location-service.js`)

1. **Geolocation API**:
   - Abfrage über `navigator.geolocation.getCurrentPosition` mit sinnvollem Timeout (~8 s) und Fallback auf gespeicherten letzten Standort bzw. Standard-Standort (Wien `48.2082, 16.3738`, `AT`).
2. **Reverse-Geocoding (OpenStreetMap Nominatim)**:
   - Abruf von `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=...&lon=...`.
   - Extrahiert `address.country_code` (`at`, `de`, `fr`, `it`), `postcode` sowie `city` / `town` / `village`.
3. **Offline-/Grenzregion-Fallback per Polygon**:
   - Grobe Länder-Polygone (Point-in-Polygon) für **Österreich, Deutschland, Frankreich und Italien**, falls Nominatim nicht erreichbar ist.
   - Wichtig zur sauberen Trennung von Grenzregionen mit überlappenden Bounding-Boxes (z. B. Südbaden / Elsass `DE`/`FR`, Tirol / Südtirol `AT`/`IT`, Vorarlberg / Bayern `AT`/`DE`, Nizza / Ligurien `FR`/`IT`).
4. **Manuelle Standortwahl**:
   - Kompakter Dialog zur Eingabe von Stadt/PLZ oder Auswahl von Land (`AT`, `DE`, `FR`, `IT`) — ideal bei abgelehnter GPS-Freigabe oder zum Vorab-Check im Urlaub/Grenzgebiet.

---

## 4. Datenarchitektur für AT, DE, FR, IT auf GitHub Pages

Da **GitHub Pages** rein statisch hostet (kein eigener Laufzeit-Server/Proxy), setzt die App auf die in `BierpreisLivePWA` bewährte **zweistufige Hybrid-Architektur**:

- **Stufe A – Live-Anfragen direkt im Browser (CORS-offene APIs)**: Sofortige Suche nach Postleitzahl ohne Zwischenserver.
- **Stufe B – Regionalisierte statische JSON-Snapshots (`data/{at,de,fr,it}-offers.json`)**:
  - Ein Node.js-Script (`scripts/update-offers.mjs`) läuft **2× täglich per GitHub Action** (`cron: "15 6,18 * * *"`), fragt Prospekt-/Angebotsquellen serverseitig (ohne CORS-Limit) für regionale Koordinaten-Hubs ab, normalisiert & dedupliziert die Angebote und committet aktualisierte JSON-Dateien ins Repository.
  - Im Browser wählt `wine-service.js` per Haversine-Distanz automatisch alle Angebote der nächstgelegenen Hubs (`≤ 180 km`, mindestens nächster Hub) und filtert abgelaufene Angebote (`validUntil < now`) clientseitig aus.

### 4.1 Quellen & Handelsketten je Land

| Land | Primäre Quelle(n) | Aktualisierung | Typische Handelsketten |
| :--- | :--- | :--- | :--- |
| **Österreich (`AT`)** | **Live per CORS**: `api.marktguru.at/api/v1/offers/search` (4-stellige PLZ, dynamischer `x-clientkey` aus `/api/v1/configurations/web`) + Fallback-Snapshot `data/at-offers.json` | Live + 2× täglich Fallback | BILLA, BILLA PLUS, SPAR, EUROSPAR, INTERSPAR, SPAR Gourmet, HOFER, LIDL, PENNY, ADEG, Nah & Frisch, Unimarkt, Denns, Wein & Co, METRO, Transgourmet |
| **Deutschland (`DE`)** | **Hybrid**: Parallel `api.marktguru.de` (Live per CORS, 5-stellige PLZ) + `data/de-offers.json` aus `kaufda.de/api/search` & `meinprospekt.de/api/search` über **16 Regional-Hubs** (Berlin, Hamburg, München, Köln, Frankfurt, Stuttgart, Freiburg, Düsseldorf, Leipzig, Hannover, Nürnberg, Bremen, Dresden, Dortmund, Kiel, Rostock) | Live + 2× täglich Snapshot | REWE, EDEKA, E center, Marktkauf, Kaufland, Lidl, ALDI Nord/Süd, PENNY, Netto, NORMA, Globus, tegut, famila, HIT, V-Markt, Alnatura, Denns, Jacques’ Wein-Depot, trinkgut, Getränke Hoffmann, Hol'ab!, Fristo |
| **Frankreich (`FR`)** | **Regionaler Snapshot** `data/fr-offers.json` über **12 Regional-Hubs** (Paris, Lyon, Marseille, Toulouse, Bordeaux, Nantes, Strasbourg, Lille, Nice, Rennes, Montpellier, Dijon) aus **Bonial France (`bonial.fr`)** sowie ergänzenden öffentlichen Promo-Feeds großer Ketten (z. B. Lidl.fr, Aldi.fr, Carrefour/Auchan/Intermarché Aktionsseiten) | 2× täglich per GitHub Action | Carrefour, Carrefour Market, E.Leclerc, Intermarché, Super U / Hyper U, Auchan, Lidl, Aldi, Monoprix, Franprix, Casino, Cora, Nicolas |
| **Italien (`IT`)** | **Regionaler Snapshot** `data/it-offers.json` über **12 Regional-Hubs** (Milano, Roma, Napoli, Torino, Bologna, Firenze, Venezia, Verona, Bolzano/Bozen, Bari, Palermo, Genova) aus strukturierten Angebotsdaten (`application/ld+json` Schema.org `Product`/`Offer` & Web-Suchdaten) italienischer Prospektportale (**DoveConviene.it**, **PromoQui.it**, **VolantinoFacile.it**) sowie direkten Supermarkt-Aktionsseiten (Lidl.it, Aldi.it, Eurospin.it, Conad/Esselunga Promo) | 2× täglich per GitHub Action | Conad, Coop / Ipercoop, Esselunga, Carrefour, Eurospin, Lidl, Aldi, MD, Penny, Pam / Panorama, Famila, Despar / Eurospar / Interspar, Bennet, Tigros, Signorvino |

### 4.2 Einheitliches Datenmodell (`NormalizedWineOffer`)

Alle Länder-Provider liefern ein einheitliches Schema:

```json
{
  "id": "kaufda-123456",
  "country": "DE",
  "wineColor": "red",
  "brand": "Doppio Passo",
  "title": "Doppio Passo Primitivo Salento IGT",
  "grapeOrRegion": "Primitivo · Apulien",
  "publisherName": "REWE",
  "chain": "REWE",
  "price": 5.99,
  "formattedPrice": "5,99 €",
  "pricePerLiter": 7.99,
  "bottleVolumeLiters": 0.75,
  "unitDetails": "0,75 l Flasche · 7,99 €/l",
  "validFrom": "2026-12-28T00:00:00.000Z",
  "validUntil": "2027-01-02T23:59:59.000Z",
  "hubs": [2, 5, 15]
}
```

- **Gebinde- & Literpreis-Erkennung**: Standard-Weinflasche `0,75 l`, zusätzlich Erkennung von `1,0 l`, `1,5 l` (Magnum), `3 l` (Bag-in-Box) sowie Kartonangeboten (`6 x 0,75 l`).

---

## 5. Wein-Filterung & Rot-/Weißwein-Klassifizierung (`js/wine-service.js`)

Eine saubere Produktfilterung ist entscheidend, damit ausschließlich echte Weine und die richtige Weinfarbe angezeigt werden:

1. **Wortgrenzen-sicheres Matching (`containsWord`) & Negativliste**:
   - **Wichtige Falle im Deutschen**: Wörter wie *„Schwein“*, *„Schweinefleisch“* oder *„Schweinebraten“* enthalten den Teilstring `wein`. Daher wird strikt mit Wortgrenzen-Regex statt `String.includes("wein")` geprüft.
   - **Ausschlussliste (DE/FR/IT)**: `Weinessig`, `Essig`, `Balsamico`, `vinaigre`, `aceto`, `Weingummi`, `Weintrauben`, `Tafeltrauben`, `raisin`, `uva`, `Weinblätter`, `Weinglas`, `Weingläser`, `verre à vin`, `calice`, `Weinregal`, `Weinkühlschrank`, `Glühwein-Gewürz`, `Zwiebel`, `Kochwein-Sauce`.
   - Optionale Abgrenzung von reinem Sekt/Prosecco/Champagner/Glühwein (Fokus auf Stillwein Rot/Weiß).

2. **Mehrsprachige Farb-Klassifizierung (`classifyWineColor`)**:
   - **Rotwein (`"red"`)**:
     - *Schlagwörter*: `rotwein`, `vin rouge`, `vino rosso`, `tinto`, `cuvée rot`, `rouge`, `rosso`
     - *Rebsorten & Appellationen*: Zweigelt, Blaufränkisch, St. Laurent, Merlot, Cabernet Sauvignon, Cabernet Franc, Pinot Noir, Spätburgunder, Blauer Burgunder, Syrah, Shiraz, Primitivo, Negroamaro, Nero d’Avola, Montepulciano, Sangiovese, Chianti, Brunello, Barolo, Barbaresco, Barbera, Valpolicella, Amarone, Lambrusco, Lagrein, Vernatsch, Bordeaux Rouge, Médoc, Saint-Émilion, Pomerol, Côtes du Rhône, Châteauneuf-du-Pape, Beaujolais, Bourgogne Rouge, Malbec, Tempranillo, Rioja, Garnacha, Grenache, Dornfelder, Trollinger, Lemberger, Portugieser.
   - **Weißwein (`"white"`)**:
     - *Schlagwörter*: `weißwein`, `weisswein`, `vin blanc`, `vino bianco`, `blanco`, `cuvée weiß`, `blanc`, `bianco`
     - *Rebsorten & Appellationen*: Grüner Veltliner, Welschriesling, Riesling, Chardonnay, Sauvignon Blanc, Pinot Grigio, Pinot Gris, Grauburgunder, Weißburgunder, Pinot Blanc, Gelber Muskateller, Moscato, Müller-Thurgau, Rivaner, Silvaner, Gewürztraminer, Traminer, Scheurebe, Neuburger, Vermentino, Trebbiano, Verdicchio, Soave, Lugana, Falanghina, Fiano, Greco di Tufo, Pecorino, Gavi, Arneis, Friulano, Ribolla Gialla, Chablis, Sancerre, Pouilly-Fumé, Muscadet, Viognier, Chenin Blanc, Entre-deux-Mers.
   - **Sortiments-Angebote (`"mixed"`)**:
     - Prospekt-Einträge wie *„Winzer Krems Rot- oder Weißwein je 0,75 l“* oder *„Alle Weine der Marke XY“* werden als `"mixed"` klassifiziert und erscheinen bei beiden Auswahl-Zuständen (**Rotwein** und **Weißwein**), sofern beide Farben enthalten sind.

---

## 6. Filial-Matching & Handy-Navigation (`openShopNavigation`)

### 6.1 Nächste echte Filiale finden (OpenStreetMap)

- **Overpass-Abfrage** (Umkreis zunächst `6 km`, automatische Erweiterung auf `15 km` falls leer):
  ```overpass
  [out:json][timeout:25];
  nwr["shop"~"^(supermarket|wine|alcohol|beverages|convenience)$"](around:6000,LAT,LON);
  out center tags 500;
  ```
  Durch `wine|alcohol` werden neben Supermärkten auch Weinfachgeschäfte (*Wein & Co*, *Jacques’ Wein-Depot*, *Nicolas*, *Signorvino*) gefunden.
- **Ausfallsicherheit**: Paralleler Wettlauf gegen mehrere öffentliche Overpass-Spiegel (`overpass.private.coffee`, `overpass.openstreetmap.fr`, `overpass-api.de`) mit 5 s Timeout; antwortet kein Spiegel, übernimmt automatisch der **Nominatim-Fallback** gezielt für die in den Angeboten vorkommenden Handelsketten.

### 6.2 Direkter Start der Handy-Navigations-App bei Klick auf ein Angebot

Jede Angebotskarte, das Hero-Angebot und der Filial-Header rufen `openShopNavigation(deal)` auf:

- **Mit exakten Filial-Koordinaten (`storeLatitude`, `storeLongitude`)**:
  - **iOS (`iPhone` / `iPad`)**: Öffnet nativ **Apple Karten** direkt in der Routenansicht über den Universal Link:
    `https://maps.apple.com/?daddr=${lat},${lon}&q=${encodeURIComponent(storeName)}&dirflg=d`
  - **Android**: Öffnet über den Android App Link / Google Maps Directions URL direkt die installierte Navigations-App (Google Maps, bzw. bei `geo:`-Fallback Waze/OsmAnd/Standard-Navi):
    `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`
  - **Desktop**: Öffnet Google Maps Routenplanung in einem neuen Tab (`target="_blank"`, `rel="noopener noreferrer"`).
- **Fallback ohne zugeordnete Filiale im Suchradius**:
  - Öffnet die Standortsuche der Navigations-App mit `${storeName} ${cityName}` (z. B. `https://www.google.com/maps/search/?api=1&query=...` bzw. `https://maps.apple.com/?q=...`), damit jeder Klick zuverlässig den Weg zum nächsten Shop der Kette zeigt.

---

## 7. Projektstruktur & GitHub-Pages-Deployment

```text
WeinpreisLivePWA/
├── .nojekyll                             # Verhindert Jekyll-Verarbeitung auf GitHub Pages
├── index.html                            # App-Shell mit Rot/Weiß-Auswahl, Hero & Angebotsliste
├── manifest.webmanifest                  # PWA-Manifest (standalone, Wein-Icons, Theme-Color)
├── sw.js                                 # Service Worker (Offline-Shell & Asset-Cache)
├── serve.mjs                             # Optionaler lokaler Dev-Server + Overpass-Proxy
├── package.json                          # Scripts: start, test, update:offers (Node >= 22)
├── css/
│   └── styles.css                        # Red/White Themes, Portrait-Swipe & Landscape-Grid
├── js/
│   ├── app.js                            # State, Rot/Weiß-Toggle, Cache, Handy-Navigation
│   ├── wine-service.js                   # AT/DE/FR/IT Fetching, Wein-Parser, Farb-Klassifizierung
│   ├── location-service.js               # GPS, Nominatim, 4-Länder-Polygone, Overpass-Suche
│   └── background.js                     # Animierter Rotwein-/Weißwein-Canvas-Hintergrund
├── data/
│   ├── at-offers.json                    # Fallback-Snapshot Österreich
│   ├── de-offers.json                    # Regionaler Snapshot Deutschland (16 Hubs)
│   ├── fr-offers.json                    # Regionaler Snapshot Frankreich (12 Hubs)
│   └── it-offers.json                    # Regionaler Snapshot Italien (12 Hubs)
├── scripts/
│   ├── update-offers.mjs                 # Orchestriert Snapshot-Updates (DE, FR, IT, AT)
│   └── providers/
│       ├── kaufda-de.mjs                 # Deutschland: kaufDA / MeinProspekt
│       ├── bonial-fr.mjs                 # Frankreich: Bonial.fr + Ketten-Fallback
│       ├── flyers-it.mjs                 # Italien: DoveConviene / PromoQui JSON-LD + Ketten
│       └── marktguru-at.mjs              # Österreich: marktguru.at Fallback-Snapshot
├── icons/                                # PWA-Icons (192, 512, maskable, apple-touch, favicon)
├── tests/
│   ├── wine-service.test.mjs             # Wortgrenzen-Filter, Rot/Weiß-Klassifizierung, Parser
│   └── location-service.test.mjs         # 4-Länder-Polygone, Overpass/Nominatim, Navi-URLs
└── .github/
    └── workflows/
        ├── deploy-pages.yml              # GitHub Pages Deployment bei Push auf main
        └── update-wine-offers.yml        # Cron (2× täglich): aktualisiert data/*.json
```

### GitHub-Pages-Konfiguration

- Alle Asset-, Daten- und Service-Worker-Pfade werden **strikt relativ** referenziert (`./css/styles.css`, `./js/app.js`, `new URL("data/fr-offers.json", document.baseURI)`), damit die App unter dem GitHub-Pages-Subpfad `https://<user>.github.io/WeinpreisLivePWA/` ohne Pfadanpassung läuft.
- `.github/workflows/update-wine-offers.yml` aktualisiert um 06:15 und 18:15 UTC die regionalen JSON-Snapshots, führt `npm test` aus und pusht nur bei geänderten Daten — was automatisch `deploy-pages.yml` auslöst.

---

## 8. Umsetzungsphasen (Meilensteine)

1. **Phase 1 – Projekt-Setup, UI-Shell & Wein-Hintergrund**
   - Neues GitHub-Repo `WeinpreisLivePWA` anlegen, `index.html`, `css/styles.css`, `js/background.js` (Rotwein-/Weißwein-Canvas mit weichem Farbwechsel) und den prominenten Rot/Weiß-Auswahlbutton mit Mock-Daten umsetzen.
2. **Phase 2 – Standort, 4-Länder-Erkennung & Handy-Navigation**
   - `js/location-service.js` implementieren: GPS, Nominatim Reverse-Geocoding, 4-Länder-Polygone (`AT`, `DE`, `FR`, `IT`), manueller Orts-/Länder-Fallback, Overpass-Filialsuche (`supermarket|wine|alcohol|beverages|convenience`) + Nominatim-Fallback sowie `openShopNavigation` für iOS, Android und Desktop.
3. **Phase 3 – Angebots-Engine für Österreich & Deutschland**
   - `js/wine-service.js` umsetzen: Live-Abfragen an `marktguru.at` & `marktguru.de`, strikter Wein-Filter (`Schwein`-Schutz, Negativliste), mehrsprachige Rot/Weiß-Klassifizierung, Flaschen-/Literpreis-Parser und `scripts/providers/kaufda-de.mjs` für `data/de-offers.json`.
4. **Phase 4 – Angebots-Snapshots für Frankreich & Italien**
   - Provider `scripts/providers/bonial-fr.mjs` (12 FR-Hubs) und `scripts/providers/flyers-it.mjs` (12 IT-Hubs) implementieren und in `scripts/update-offers.mjs` integrieren — inkl. Sicherheits-Guard (überschreibt bestehenden Snapshot nicht, wenn ein Lauf unter einer Mindestanzahl an Angeboten bleibt).
5. **Phase 5 – PWA, Offline-Modus, Tests & GitHub Pages Go-Live**
   - `manifest.webmanifest`, Wein-App-Icons, `sw.js`, `localStorage`-Offline-Cache pro Land, Unit-Tests (`node --test`), GitHub Actions (`update-wine-offers.yml`, `deploy-pages.yml`) einrichten und auf echtem iPhone & Android testen (GPS, Rot/Weiß-Wechsel, Navigations-App-Start, Offline-Start).

---

## 9. Risiken & Schutzmaßnahmen

- **Anti-Bot-Schutz oder Strukturänderungen bei FR/IT-Prospektportalen**:
  - *Maßnahme*: Pro Land gekapselte Provider-Module mit Fallback auf direkte Supermarkt-Aktionsseiten; der Updater prüft eine Mindestanzahl valider Angebote pro Land, bevor ein bestehender Snapshot überschrieben wird, sodass die App nie leer läuft.
- **Überlastete öffentliche Overpass-Spiegel**:
  - *Maßnahme*: Paralleler Spiegel-Wettlauf mit kurzem Timeout (5 s) und nahtlosem Nominatim-Fallback gezielt für die gefundenen Handelsketten.
- **Fehlklassifizierte Artikel (z. B. Schweinefleisch, Weinessig, Weintrauben, Gläser)**:
  - *Maßnahme*: Striktes Wortgrenzen-Matching (`containsWord`), mehrsprachige Ausschlussliste und automatisierte Unit-Tests mit realen Prospekt-Titeln aus AT, DE, FR und IT.
- **Unterschiedliches Navigations-Verhalten zwischen iOS und Android**:
  - *Maßnahme*: Plattform-spezifische Universal Links (`maps.apple.com` auf iOS, `google.com/maps/dir` auf Android/Desktop) plus Fallback auf Namens-/Ortssuche, wenn keine exakte Filialkoordinate im Radius gefunden wurde.
