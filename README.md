# WeinpreisLive – Progressive Web App (PWA)

Aktuelle **Rot- und Weißwein-Angebote** in deiner Umgebung für **Österreich (AT)**, **Deutschland (DE)**, **Frankreich (FR)** und **Italien (IT)** – mit direkter Handy-Navigation zur nächsten Filiale.

Live auf GitHub Pages: **https://renknej.github.io/WeinpreisLivePWA/**

## Funktionen

- **Auswahlbutton für Rotwein & Weißwein**: Ein Tap schaltet sofort die Angebote um und wechselt den animierten Wein-Hintergrund fließend zwischen tiefem Rubinrot und leuchtendem Goldgelb.
- **Standortbasierte 4-Länder-Suche (AT, DE, FR, IT)**: Automatische Standorterkennung per Geolocation + OpenStreetMap Nominatim (inkl. Länder-Polygone für Grenzregionen und manueller Stadt-/Länderwahl).
- **Live-Angebote & regionale Snapshots**:
  - **Österreich (`AT`)**: Live über `marktguru.at`, Open Prices & regionaler Snapshot `data/at-offers.json`.
  - **Deutschland (`DE`)**: Live über `marktguru.de`, Open Prices & 2× täglich aktualisierter `kaufDA`-Snapshot `data/de-offers.json` (16 Regionen).
  - **Frankreich (`FR`)**: Live über Open Prices + 2× täglich aktualisierter regionaler Snapshot `data/fr-offers.json` (12 Regionen).
  - **Italien (`IT`)**: Live über Open Prices + 2× täglich aktualisierter regionaler Snapshot `data/it-offers.json` (12 Regionen).
- **Handy-Navigation bei Klick auf ein Angebot**: Findet die nächstgelegene reale Filiale (Supermarkt oder Weinfachhandel via OpenStreetMap Overpass + Nominatim-Fallback) und öffnet beim Antippen eines Angebots direkt **Apple Karten** (iOS) bzw. **Google Maps / Standard-Navi-App** (Android/Desktop) mit der Route zum Shop.
- **Installierbar & Offline-fähig (PWA)**: Web-Manifest, Service Worker (`sw.js`) und `localStorage`-Cache.

## Lokale Entwicklung & Tests

```bash
npm start          # Lokaler Server auf http://127.0.0.1:5173
npm test           # Unit-Tests (node --test)
npm run update:offers
```
