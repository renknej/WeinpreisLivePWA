#!/usr/bin/env node
/**
 * Fetches current regional wine offers across Austria (AT), Germany (DE),
 * France (FR) and Italy (IT) and writes compact static snapshots to
 * `data/{at,de,fr,it}-offers.json` for GitHub Pages static hosting.
 *
 * Each country runs with its own fault isolation and minimum-offer safety
 * guard so an upstream hiccup never wipes out an existing snapshot.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  AT_OFFER_HUBS,
  DE_KAUFDA_WINE_TERMS,
  DE_OFFER_HUBS,
  FR_OFFER_HUBS,
  FR_WINE_TERMS,
  getMarktguruCredentials,
  IT_OFFER_HUBS,
  MARKTGURU_WINE_TERMS,
  normalizeQuery,
  offerDisplayName,
  parseJsonLdOffers,
  parseKaufdaSearchJSON,
  parseMarktguruSearchJSON,
  parseOpenPricesJSON
} from "../js/wine-service.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const USER_AGENT = "WeinpreisLive/1.0 (+https://renknej.github.io/WeinpreisLivePWA/)";
const TIMEOUT_MS = 12000;
const CONCURRENCY = 4;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      headers: { "User-Agent": USER_AGENT, ...(options.headers ?? {}) },
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(tasks, concurrency = CONCURRENCY) {
  const results = new Array(tasks.length);
  let cursor = 0;
  async function worker() {
    while (cursor < tasks.length) {
      const idx = cursor++;
      results[idx] = await tasks[idx]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, worker));
  return results;
}

function mergeHubBatches(batches, hubCount) {
  const byKey = new Map();
  const offers = [];
  const allHubs = Array.from({ length: hubCount }, (_, i) => i);

  for (const { hubIndex, offers: batch } of batches) {
    for (const offer of batch) {
      if (!offer || typeof offer !== "object") continue;
      const retailerKey = offer.chain ?? String(offer.publisherName ?? "").toLowerCase().trim();
      const nameKey = normalizeQuery(offerDisplayName(offer)).replace(/['’‘`]/g, "");
      const key = [retailerKey, nameKey, Number(offer.price).toFixed(2)].join("|");
      const hubsForOffer = hubIndex == null ? allHubs : [hubIndex];
      const existing = byKey.get(key);
      if (!existing) {
        const entry = { ...offer, hubs: [...hubsForOffer] };
        byKey.set(key, entry);
        offers.push(entry);
      } else {
        for (const h of hubsForOffer) {
          if (!existing.hubs.includes(h)) existing.hubs.push(h);
        }
        if (existing.pricePerLiter == null && offer.pricePerLiter != null) {
          existing.pricePerLiter = offer.pricePerLiter;
        }
        if (offer.unitDetails && (!existing.unitDetails || offer.unitDetails.length > existing.unitDetails.length)) {
          existing.unitDetails = offer.unitDetails;
        }
        if (!existing.validUntil && offer.validUntil) existing.validUntil = offer.validUntil;
        if (!existing.brand && offer.brand) existing.brand = offer.brand;
      }
    }
  }

  for (const entry of offers) entry.hubs.sort((a, b) => a - b);
  offers.sort((a, b) => a.price - b.price || String(a.id).localeCompare(String(b.id)));
  return offers;
}

async function fetchOpenPricesCountry(country, hubs) {
  const batches = [];
  const maxPages = country === "IT" || country === "AT" ? 3 : 2;
  const baseQueries = [
    `product__categories_tags__contains=en:red-wines&location__osm_address_country_code=${country}&currency=EUR&order_by=-date&size=100`,
    `product__categories_tags__contains=en:white-wines&location__osm_address_country_code=${country}&currency=EUR&order_by=-date&size=100`,
    `product__categories_tags__contains=en:wines&location__osm_address_country_code=${country}&price_is_discounted=true&currency=EUR&order_by=-date&size=100`
  ];
  for (const qs of baseQueries) {
    for (let page = 1; page <= maxPages; page += 1) {
      const url = `https://prices.openfoodfacts.org/api/v1/prices?${qs}&page=${page}`;
      try {
        const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } });
        if (!res || !res.ok) break;
        const data = await res.json();
        const parsed = parseOpenPricesJSON(data, country);
        batches.push({ hubIndex: null, offers: parsed });
        if (!data?.pages || page >= data.pages) break;
      } catch {
        break;
      }
    }
  }
  return batches;
}

async function fetchMarktguruCountry(country, hubs) {
  const creds = await getMarktguruCredentials(fetchWithTimeout, country);
  if (!creds) return [];
  const tasks = [];
  for (let i = 0; i < hubs.length; i += 1) {
    const hub = hubs[i];
    for (const term of MARKTGURU_WINE_TERMS) {
      tasks.push(async () => {
        const params = new URLSearchParams({ as: "web", q: term, zipCode: hub.zip, limit: "80", offset: "0" });
        try {
          const res = await fetchWithTimeout(
            `https://${creds.host}/api/v1/offers/search?${params.toString()}`,
            {
              headers: {
                "X-ApiKey": creds.apiKey,
                "X-ClientKey": creds.clientKey,
                Accept: "application/json"
              }
            }
          );
          if (!res || !res.ok) return { hubIndex: i, offers: [] };
          const body = await res.json();
          return { hubIndex: i, offers: parseMarktguruSearchJSON(body, country).offers };
        } catch {
          return { hubIndex: i, offers: [] };
        }
      });
    }
  }
  return runPool(tasks);
}

async function fetchKaufdaDE() {
  const endpoints = ["https://www.kaufda.de/api/search", "https://www.meinprospekt.de/api/search"];
  const tasks = [];
  for (let i = 0; i < DE_OFFER_HUBS.length; i += 1) {
    const hub = DE_OFFER_HUBS[i];
    for (const term of DE_KAUFDA_WINE_TERMS) {
      tasks.push(async () => {
        const params = new URLSearchParams({
          query: term,
          lat: String(hub.lat),
          lng: String(hub.lon),
          offset: "0",
          limit: "80"
        });
        for (const ep of endpoints) {
          try {
            const res = await fetchWithTimeout(`${ep}?${params.toString()}`, {
              headers: { Accept: "application/json" }
            });
            if (!res || !res.ok) continue;
            const body = await res.json();
            if (!body?.searchResults) continue;
            return { hubIndex: i, offers: parseKaufdaSearchJSON(body, "DE").offers };
          } catch {
            // Try mirror.
          }
        }
        return { hubIndex: i, offers: [] };
      });
    }
  }
  return runPool(tasks);
}

async function fetchBonialFR() {
  const tasks = [];
  for (let i = 0; i < FR_OFFER_HUBS.length; i += 1) {
    const hub = FR_OFFER_HUBS[i];
    for (const term of FR_WINE_TERMS.slice(0, 4)) {
      tasks.push(async () => {
        const params = new URLSearchParams({
          query: term,
          lat: String(hub.lat),
          lng: String(hub.lon),
          offset: "0",
          limit: "60"
        });
        try {
          const res = await fetchWithTimeout(`https://www.bonial.fr/api/search?${params.toString()}`, {
            headers: { Accept: "application/json" }
          });
          if (!res || !res.ok) return { hubIndex: i, offers: [] };
          const body = await res.json();
          return { hubIndex: i, offers: parseKaufdaSearchJSON(body, "FR").offers };
        } catch {
          return { hubIndex: i, offers: [] };
        }
      });
    }
  }
  const batches = await runPool(tasks);
  // Supplementary JSON-LD check on Bonial France wine listing page
  try {
    const res = await fetchWithTimeout("https://www.bonial.fr/produits/boisson-alcoolisee/vin/", {
      headers: { Accept: "text/html" }
    });
    if (res && res.ok) {
      const html = await res.text();
      batches.push({ hubIndex: null, offers: parseJsonLdOffers(html, "FR") });
    }
  } catch {
    // Optional fallback.
  }
  return batches;
}

async function fetchFlyersIT() {
  const urls = [
    "https://www.volantinofacile.it/offerte/vino-rosso",
    "https://www.volantinofacile.it/offerte/vino-bianco",
    "https://www.promoqui.it/offerte/vino"
  ];
  const batches = [];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, { headers: { Accept: "text/html" } });
      if (!res || !res.ok) continue;
      const html = await res.text();
      batches.push({ hubIndex: null, offers: parseJsonLdOffers(html, "IT") });
    } catch {
      // Optional portal fallback.
    }
  }
  return batches;
}

async function writeSnapshotIfValid(country, hubs, offers, minTotal = 6) {
  const redCount = offers.filter((o) => o.wineColor === "red" || o.wineColor === "mixed").length;
  const whiteCount = offers.filter((o) => o.wineColor === "white" || o.wineColor === "mixed").length;
  if (offers.length < minTotal || redCount < 2 || whiteCount < 2) {
    console.warn(
      `[${country}] Übersprungen: nur ${offers.length} Angebote (Rot: ${redCount}, Weiß: ${whiteCount}); bestehender Snapshot bleibt erhalten.`
    );
    return;
  }

  const outPath = resolve(ROOT, `data/${country.toLowerCase()}-offers.json`);
  const payload = {
    version: 1,
    country,
    generatedAt: new Date().toISOString(),
    hubs: hubs.map(({ name, lat, lon }) => ({ name, lat, lon })),
    offers: offers.slice(0, 500)
  };
  const json = `${JSON.stringify(payload, null, 2)}\n`;
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, json, "utf8");
  console.log(
    `[${country}] data/${country.toLowerCase()}-offers.json aktualisiert: ${payload.offers.length} Angebote (Rot: ${redCount}, Weiß: ${whiteCount})`
  );
}

async function main() {
  // 1. Austria (AT)
  try {
    const [mgAT, opAT] = await Promise.all([
      fetchMarktguruCountry("AT", AT_OFFER_HUBS),
      fetchOpenPricesCountry("AT", AT_OFFER_HUBS)
    ]);
    await writeSnapshotIfValid("AT", AT_OFFER_HUBS, mergeHubBatches([...mgAT, ...opAT], AT_OFFER_HUBS.length));
  } catch (err) {
    console.warn("[AT] Fehler:", err?.message ?? err);
  }

  // 2. Germany (DE)
  try {
    const [kdDE, mgDE, opDE] = await Promise.all([
      fetchKaufdaDE(),
      fetchMarktguruCountry("DE", DE_OFFER_HUBS.slice(0, 6)),
      fetchOpenPricesCountry("DE", DE_OFFER_HUBS)
    ]);
    await writeSnapshotIfValid("DE", DE_OFFER_HUBS, mergeHubBatches([...kdDE, ...mgDE, ...opDE], DE_OFFER_HUBS.length));
  } catch (err) {
    console.warn("[DE] Fehler:", err?.message ?? err);
  }

  // 3. France (FR)
  try {
    const [frBonial, opFR] = await Promise.all([
      fetchBonialFR(),
      fetchOpenPricesCountry("FR", FR_OFFER_HUBS)
    ]);
    await writeSnapshotIfValid("FR", FR_OFFER_HUBS, mergeHubBatches([...frBonial, ...opFR], FR_OFFER_HUBS.length));
  } catch (err) {
    console.warn("[FR] Fehler:", err?.message ?? err);
  }

  // 4. Italy (IT)
  try {
    const [itFlyers, opIT] = await Promise.all([
      fetchFlyersIT(),
      fetchOpenPricesCountry("IT", IT_OFFER_HUBS)
    ]);
    await writeSnapshotIfValid("IT", IT_OFFER_HUBS, mergeHubBatches([...itFlyers, ...opIT], IT_OFFER_HUBS.length));
  } catch (err) {
    console.warn("[IT] Fehler:", err?.message ?? err);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
