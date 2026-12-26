/**
 * Browser location, 4-country detection (AT, DE, FR, IT), country-validated
 * OpenStreetMap nearby store lookup (supermarkets & wine shops), and native
 * mobile navigation links for WeinpreisLive (PWA).
 */

import {
  classifyChain,
  COUNTRY_META,
  fallbackPostalCode,
  formatStoreName,
  isChainAllowedInCountry,
  normalizeCountry,
  SUPPORTED_COUNTRIES
} from "./wine-service.js";

export const DEFAULT_COUNTRY = "AT";
export const DEFAULT_LATITUDE = COUNTRY_META.AT.defaultLat;
export const DEFAULT_LONGITUDE = COUNTRY_META.AT.defaultLon;
export const DEFAULT_POSTAL_CODE = COUNTRY_META.AT.defaultPostalCode;
export const DEFAULT_CITY = COUNTRY_META.AT.defaultCity;

const AUSTRIA_POLYGON = [
  [9.53, 47.27], [9.56, 47.53], [9.73, 47.545], [9.88, 47.54], [10.05, 47.47], [10.17, 47.3],
  [10.25, 47.28], [10.45, 47.53], [10.63, 47.56], [10.78, 47.52], [10.98, 47.4], [11.25, 47.4],
  [11.4, 47.45], [11.6, 47.58], [12.0, 47.62], [12.2, 47.6], [12.45, 47.67], [12.75, 47.67],
  [12.8, 47.58], [12.92, 47.5], [13.05, 47.5], [13.08, 47.65], [13.0, 47.73], [12.95, 47.78],
  [13.0, 47.86], [12.93, 47.94], [12.75, 48.12], [12.85, 48.2], [13.0, 48.25], [13.42, 48.4],
  [13.44, 48.55], [13.73, 48.52], [13.84, 48.77], [14.05, 48.6], [14.7, 48.58], [15.0, 49.0],
  [15.6, 48.85], [16.1, 48.75], [16.9, 48.62], [17.07, 48.1], [17.17, 48.0], [17.05, 47.7],
  [16.7, 47.6], [16.45, 47.45], [16.5, 47.0], [16.1, 46.85], [15.6, 46.68], [15.0, 46.62],
  [14.5, 46.42], [13.7, 46.52], [12.4, 46.68], [12.15, 47.0], [11.5, 47.0], [10.45, 46.85],
  [10.1, 46.85], [9.6, 47.05]
];

const ITALY_MAINLAND_POLYGON = [
  [6.63, 45.1], [6.85, 45.85], [7.8, 46.0], [8.45, 46.45], [9.2, 46.2], [10.45, 46.85],
  [11.5, 47.05], [12.15, 47.0], [12.4, 46.68], [13.7, 46.52], [13.9, 45.65], [13.5, 45.55],
  [12.3, 45.4], [12.6, 44.0], [14.0, 42.6], [16.1, 41.9], [18.52, 40.1], [18.2, 39.75],
  [16.6, 39.8], [16.1, 37.9], [15.6, 37.9], [15.2, 36.65], [12.4, 37.6], [13.4, 38.2],
  [15.65, 38.25], [15.8, 39.9], [13.9, 41.2], [12.1, 41.8], [10.3, 43.7], [8.9, 44.4],
  [7.6, 43.78], [7.53, 43.79], [7.0, 44.2]
];

const SARDINIA_POLYGON = [
  [8.1, 38.85], [9.85, 38.85], [9.85, 41.32], [8.1, 41.32]
];

const FRANCE_MAINLAND_POLYGON = [
  [-4.8, 48.4], [-1.9, 48.7], [-1.9, 49.7], [0.1, 49.5], [1.6, 50.9], [2.55, 51.09],
  [4.2, 50.0], [6.36, 49.47], [6.7, 49.15], [7.4, 49.05], [8.23, 48.97],
  [7.78, 48.58], [7.63, 48.18], [7.55, 47.58], [7.1, 47.45], [6.8, 47.0],
  [6.0, 46.3], [6.85, 45.85], [6.63, 45.1], [7.0, 44.2], [7.5, 43.78],
  [7.35, 43.6], [6.6, 43.1], [5.3, 43.2], [3.2, 43.25], [3.18, 42.42], [1.7, 42.45], [-1.8, 43.35],
  [-1.2, 45.6], [-2.5, 47.3]
];

const CORSICA_POLYGON = [
  [8.5, 41.35], [9.6, 41.35], [9.6, 43.05], [8.5, 43.05]
];

const GERMANY_BOUNDS = { minLat: 47.27, maxLat: 55.06, minLon: 5.87, maxLon: 15.04 };
const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";

const CHAIN_SEARCH_TERMS = Object.freeze({
  BILLA: "Billa",
  BILLA_PLUS: "Billa Plus",
  SPAR: "Spar",
  EUROSPAR: "Eurospar",
  INTERSPAR: "Interspar",
  SPAR_GOURMET: "Spar Gourmet",
  HOFER: "Hofer",
  LIDL: "Lidl",
  PENNY: "Penny",
  UNIMARKT: "Unimarkt",
  MPREIS: "MPREIS",
  MAXIMARKT: "Maximarkt",
  SUTTERLUETY: "Sutterlüty",
  ADEG: "ADEG",
  NAH_UND_FRISCH: "Nah & Frisch",
  DENNS: "Denns",
  WEIN_UND_CO: "Wein & Co",
  ALDI: "Aldi",
  EDEKA: "Edeka",
  MARKTKAUF: "Marktkauf",
  REWE: "Rewe",
  KAUFLAND: "Kaufland",
  NETTO: "Netto",
  NORMA: "Norma",
  GLOBUS: "Globus",
  TEGUT: "tegut",
  FAMILA: "famila",
  JACQUES: "Jacques Wein-Depot",
  CARREFOUR: "Carrefour",
  LECLERC: "E.Leclerc",
  INTERMARCHE: "Intermarché",
  SUPER_U: "Super U",
  AUCHAN: "Auchan",
  MONOPRIX: "Monoprix",
  FRANPRIX: "Franprix",
  CASINO: "Casino",
  MATCH: "Match",
  NICOLAS: "Nicolas",
  CONAD: "Conad",
  COOP: "Coop",
  ESSELUNGA: "Esselunga",
  EUROSPIN: "Eurospin",
  DESPAR: "Despar",
  PAM: "Pam",
  BENNET: "Bennet",
  SIGNORVINO: "Signorvino"
});

const ALLOWED_NOMINATIM_SHOP_TYPES = new Set([
  "supermarket",
  "convenience",
  "beverages",
  "wine",
  "alcohol"
]);

const DIRECT_OVERPASS_ENDPOINTS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass-api.de/api/interpreter"
];

const PUBLIC_API_USER_AGENT = "WeinpreisLive/1.0 (Web)";
const NOMINATIM_REQUEST_SPACING_MS = 1050;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const earthRadius = 6_371_000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return earthRadius * 2 * Math.asin(Math.sqrt(a));
}

function pointInPolygon(latitude, longitude, polygon) {
  if (typeof latitude !== "number" || typeof longitude !== "number") return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > latitude !== yj > latitude && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function isInAustria(latitude, longitude) {
  return pointInPolygon(latitude, longitude, AUSTRIA_POLYGON);
}

export function isInItaly(latitude, longitude) {
  return (
    pointInPolygon(latitude, longitude, ITALY_MAINLAND_POLYGON) ||
    pointInPolygon(latitude, longitude, SARDINIA_POLYGON)
  );
}

export function isInFrance(latitude, longitude) {
  return (
    pointInPolygon(latitude, longitude, FRANCE_MAINLAND_POLYGON) ||
    pointInPolygon(latitude, longitude, CORSICA_POLYGON)
  );
}

export function isInGermany(latitude, longitude) {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= GERMANY_BOUNDS.minLat &&
    latitude <= GERMANY_BOUNDS.maxLat &&
    longitude >= GERMANY_BOUNDS.minLon &&
    longitude <= GERMANY_BOUNDS.maxLon &&
    !isInAustria(latitude, longitude) &&
    !isInFrance(latitude, longitude) &&
    !isInItaly(latitude, longitude)
  );
}

/** Best-effort country guess from coordinates alone ("AT", "DE", "FR", "IT" or null). */
export function guessCountry(latitude, longitude) {
  if (isInAustria(latitude, longitude)) return "AT";
  if (isInItaly(latitude, longitude)) return "IT";
  if (isInFrance(latitude, longitude)) return "FR";
  if (isInGermany(latitude, longitude)) return "DE";
  return null;
}

async function fetchWithTimeout(fetchImpl, url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { cache: "no-store", ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function getBrowserPosition({ timeoutMs = 9000 } = {}) {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({ lat: position.coords.latitude, lon: position.coords.longitude });
        },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 300000 }
      );
    } catch {
      resolve(null);
    }
  });
}

export async function reverseGeocodeNominatim(latitude, longitude, fetchImpl = fetch) {
  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(latitude),
    lon: String(longitude),
    "accept-language": "de",
    zoom: "14"
  });
  try {
    const response = await fetchWithTimeout(
      fetchImpl,
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      { headers: { Accept: "application/json", "User-Agent": PUBLIC_API_USER_AGENT } },
      9000
    );
    if (!response || !response.ok) return null;
    const data = await response.json();
    const address = data?.address ?? {};
    const city =
      address.city || address.town || address.village || address.municipality || address.suburb || address.county || "";
    const postalCode = address.postcode || null;
    const countryCode = address.country_code ? String(address.country_code).toUpperCase() : null;
    if (!city) return countryCode ? { city: "", postalCode, countryCode } : null;
    return { city, postalCode, countryCode };
  } catch {
    return null;
  }
}

/**
 * Forward geocodes a user-entered city, postal code, or direct "lat, lon"
 * coordinate pair within AT, DE, FR or IT.
 */
export async function geocodeCityNominatim(query, countryHint = "", fetchImpl = fetch) {
  const trimmed = String(query ?? "").trim();
  if (!trimmed) return null;

  // Support direct debug coordinate input like "47.0707, 15.4395"
  const coordMatch = /^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/.exec(trimmed);
  if (coordMatch) {
    const lat = Number.parseFloat(coordMatch[1]);
    const lon = Number.parseFloat(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      const rev = await reverseGeocodeNominatim(lat, lon, fetchImpl);
      const rawCc = rev?.countryCode || guessCountry(lat, lon);
      if (!rawCc || !SUPPORTED_COUNTRIES.includes(rawCc)) return null;
      const city = rev?.city || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
      const postalCode = rev?.postalCode || fallbackPostalCode(city, rawCc);
      return { latitude: lat, longitude: lon, city, postalCode, country: rawCc, isManual: true };
    }
  }

  const params = new URLSearchParams({
    format: "jsonv2",
    q: trimmed,
    addressdetails: "1",
    limit: "5",
    countrycodes: countryHint ? countryHint.toLowerCase() : "at,de,fr,it"
  });
  try {
    const response = await fetchWithTimeout(
      fetchImpl,
      `${NOMINATIM_SEARCH_URL}?${params.toString()}`,
      { headers: { Accept: "application/json", "User-Agent": PUBLIC_API_USER_AGENT } },
      9000
    );
    if (!response || !response.ok) return null;
    const items = await response.json();
    if (!Array.isArray(items) || items.length === 0) return null;
    const best = items[0];
    const lat = Number.parseFloat(best.lat);
    const lon = Number.parseFloat(best.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const addr = best.address ?? {};
    const rawCc = addr.country_code ? String(addr.country_code).toUpperCase() : guessCountry(lat, lon);
    const country = SUPPORTED_COUNTRIES.includes(rawCc) ? rawCc : normalizeCountry(countryHint);
    const city =
      addr.city || addr.town || addr.village || addr.municipality || String(best.name || trimmed).trim();
    const postalCode = addr.postcode || fallbackPostalCode(city, country);
    return { latitude: lat, longitude: lon, city, postalCode, country, isManual: true };
  } catch {
    return null;
  }
}

/**
 * Resolves the user's location across AT, DE, FR and IT.
 * Default is always the real GPS position unless manualLocation is set for debugging/gustieren.
 */
export async function resolveLocation({
  geolocate = getBrowserPosition,
  reverseGeocode = reverseGeocodeNominatim,
  manualLocation = null
} = {}) {
  if (
    manualLocation &&
    Number.isFinite(manualLocation.latitude) &&
    Number.isFinite(manualLocation.longitude)
  ) {
    const country = normalizeCountry(manualLocation.country);
    const city = String(manualLocation.city ?? "").trim() || COUNTRY_META[country].defaultCity;
    const postalCode = String(manualLocation.postalCode ?? "").trim() || fallbackPostalCode(city, country);
    return {
      latitude: manualLocation.latitude,
      longitude: manualLocation.longitude,
      city,
      postalCode,
      country,
      usedFallback: false,
      isManual: true
    };
  }

  const safeReverse = async (lat, lon) => {
    try {
      return await reverseGeocode(lat, lon);
    } catch {
      return null;
    }
  };

  const raw = await geolocate();
  let country = null;
  let geocoded = null;
  if (raw != null && typeof raw.lat === "number" && typeof raw.lon === "number") {
    const guessed = guessCountry(raw.lat, raw.lon);
    geocoded = await safeReverse(raw.lat, raw.lon);
    const reported = geocoded?.countryCode ? String(geocoded.countryCode).toUpperCase() : null;
    country = reported
      ? SUPPORTED_COUNTRIES.includes(reported)
        ? reported
        : null
      : guessed;
  }

  const usedFallback = country == null;
  const latitude = usedFallback ? DEFAULT_LATITUDE : raw.lat;
  const longitude = usedFallback ? DEFAULT_LONGITUDE : raw.lon;
  if (usedFallback) {
    country = DEFAULT_COUNTRY;
    geocoded = await safeReverse(latitude, longitude);
  }
  country = normalizeCountry(country);

  const city = String(geocoded?.city ?? "").trim() || COUNTRY_META[country].defaultCity;
  const postalCode = String(geocoded?.postalCode ?? "").trim() || fallbackPostalCode(city, country);

  return { latitude, longitude, city, postalCode, country, usedFallback, isManual: false };
}

// MARK: - Native Mobile Navigation URL

export function navigationUrl(deal, { cityName = "", userAgent = "", maxTouchPoints = 0 } = {}) {
  const ua =
    userAgent || (typeof navigator !== "undefined" ? String(navigator.userAgent ?? "") : "");
  const touchPoints =
    maxTouchPoints || (typeof navigator !== "undefined" ? Number(navigator.maxTouchPoints ?? 0) : 0);
  const isIOS =
    /(iPhone|iPad|iPod)/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1);

  const hasCoords =
    deal?.storeLatitude != null &&
    deal?.storeLongitude != null &&
    Number.isFinite(Number(deal.storeLatitude)) &&
    Number.isFinite(Number(deal.storeLongitude));

  if (hasCoords) {
    const lat = Number(deal.storeLatitude);
    const lon = Number(deal.storeLongitude);
    if (isIOS) {
      const label = encodeURIComponent(String(deal.storeName ?? "Shop"));
      return `https://maps.apple.com/?daddr=${lat},${lon}&q=${label}&dirflg=d`;
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`;
  }

  const trimmedCity = String(cityName ?? "").trim();
  const query = trimmedCity ? `${deal?.storeName ?? ""} ${trimmedCity}`.trim() : String(deal?.storeName ?? "");
  if (isIOS) {
    return `https://maps.apple.com/?q=${encodeURIComponent(query)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function openShopNavigation(deal, cityName = "") {
  const url = navigationUrl(deal, { cityName });
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// MARK: - Country-validated nearby store lookup (Overpass + Nominatim fallback)

function isDepartmentStore(name) {
  const lower = name.toLowerCase();
  const excluded = [
    "kaufhof", "galeria", "saturn", "media markt", "mediamarkt",
    "expert", "ikea", "hornbach", "bauhaus", "toom", "hema",
    "xxxlutz", "lutz", "kika", "forstinger", "lagerhaus", "obi", "leroy merlin"
  ];
  return excluded.some((kw) => lower.includes(kw));
}

function dedupeStores(stores) {
  const seen = new Set();
  const unique = [];
  for (const store of [...stores].sort((a, b) => a.distanceMeters - b.distanceMeters)) {
    const latKey = Math.round(store.latitude * 2000);
    const lonKey = Math.round(store.longitude * 2000);
    const key = `${store.name.toLowerCase()}_${latKey}_${lonKey}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(store);
    }
  }
  return unique;
}

function buildStoreAddress(street, houseNumber, postal, city, fallbackCity) {
  const streetLine = street ? (houseNumber ? `${street} ${houseNumber}` : street) : "";
  const cityLine = [postal, city].filter(Boolean).join(" ");
  if (streetLine && cityLine) return `${streetLine}, ${cityLine}`;
  return streetLine || cityLine || fallbackCity || "";
}

export function parseOverpass(body, centerLat, centerLon, radiusMeters, cityName, country = null) {
  const cc = country ? normalizeCountry(country) : null;
  const result = [];
  try {
    const data = typeof body === "string" ? JSON.parse(body) : body;
    const elements = data?.elements;
    if (!Array.isArray(elements)) return [];

    for (const element of elements) {
      const tags = element?.tags;
      if (!tags) continue;

      if (cc && tags["addr:country"]) {
        const tagCc = String(tags["addr:country"]).trim().toUpperCase();
        if (tagCc.length === 2 && tagCc !== cc) continue;
      }

      const rawName = String(tags.name ?? tags.brand ?? "").trim();
      if (!rawName || isDepartmentStore(rawName)) continue;
      const chain = classifyChain(rawName) || classifyChain(tags.brand);
      if (!chain) continue;
      if (cc && !isChainAllowedInCountry(chain, cc)) continue;

      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;
      if (typeof lat !== "number" || typeof lon !== "number" || Number.isNaN(lat) || Number.isNaN(lon)) {
        continue;
      }

      const distance = haversineMeters(centerLat, centerLon, lat, lon);
      if (distance > radiusMeters) continue;

      const street = String(tags["addr:street"] ?? "").trim();
      const houseNumber = String(tags["addr:housenumber"] ?? "").trim();
      const postal = String(tags["addr:postcode"] ?? "").trim();
      const city = String(tags["addr:city"] ?? "").trim() || cityName;
      const address = buildStoreAddress(street, houseNumber, postal, city, cityName);
      if (!address) continue;

      const cleanName = formatStoreName(chain, rawName);
      result.push({
        id: `${cleanName}-${lat}-${lon}`,
        name: cleanName,
        address,
        latitude: lat,
        longitude: lon,
        distanceMeters: distance,
        chain
      });
    }
  } catch {
    return [];
  }
  return dedupeStores(result);
}

export function parseNominatimResults(results, centerLat, centerLon, radiusMeters, cityName, country = null) {
  const cc = country ? normalizeCountry(country) : null;
  if (!Array.isArray(results)) return [];
  const stores = [];
  for (const item of results) {
    if (!item) continue;
    const rawName = String(item.name ?? "").trim();
    if (!rawName || isDepartmentStore(rawName)) continue;
    if (item.category !== "shop" || !ALLOWED_NOMINATIM_SHOP_TYPES.has(item.type)) continue;
    const chain = classifyChain(rawName);
    if (!chain) continue;
    if (cc && !isChainAllowedInCountry(chain, cc)) continue;

    const addr = item.address ?? {};
    if (cc && addr.country_code && String(addr.country_code).toUpperCase() !== cc) continue;

    const lat = Number.parseFloat(item.lat);
    const lon = Number.parseFloat(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const distance = haversineMeters(centerLat, centerLon, lat, lon);
    if (distance > radiusMeters) continue;

    const address = buildStoreAddress(
      String(addr.road ?? "").trim(),
      String(addr.house_number ?? "").trim(),
      String(addr.postcode ?? "").trim(),
      String(addr.city ?? addr.town ?? addr.village ?? "").trim() || cityName,
      cityName
    );
    if (!address) continue;

    const cleanName = formatStoreName(chain, rawName);
    stores.push({
      id: `${cleanName}-${lat}-${lon}`,
      name: cleanName,
      address,
      latitude: lat,
      longitude: lon,
      distanceMeters: distance,
      chain
    });
  }
  return dedupeStores(stores);
}

async function fetchOverpassViaProxy(fetchImpl, latitude, longitude, radiusMeters) {
  if (typeof document === "undefined" || typeof fetchImpl !== "function") {
    return { proxyAnswered: false, body: null };
  }
  try {
    const url = new URL("api/stores", document.baseURI);
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    url.searchParams.set("radius", String(radiusMeters));
    const response = await fetchWithTimeout(fetchImpl, url.toString(), { headers: { Accept: "application/json" } }, 7000);
    if (!response) return { proxyAnswered: false, body: null };
    if (response.ok) return { proxyAnswered: true, body: await response.text() };
    if ([403, 404, 405, 501].includes(response.status)) return { proxyAnswered: false, body: null };
    return { proxyAnswered: true, body: null };
  } catch {
    return { proxyAnswered: false, body: null };
  }
}

async function fetchOverpassDirect(fetchImpl, latitude, longitude, radiusMeters) {
  const query =
    "[out:json][timeout:20];" +
    'nwr["shop"~"^(supermarket|wine|alcohol|beverages|convenience)$"]' +
    `(around:${radiusMeters},${latitude},${longitude});out center tags 500;`;
  const formBody = `data=${encodeURIComponent(query)}`;
  const controllers = [];

  const attempt = (endpoint) =>
    new Promise((resolve, reject) => {
      const controller = new AbortController();
      controllers.push(controller);
      const timer = setTimeout(() => controller.abort(), 5000);
      Promise.resolve()
        .then(() =>
          fetchImpl(endpoint, {
            method: "POST",
            cache: "no-store",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json",
              "User-Agent": PUBLIC_API_USER_AGENT
            },
            body: formBody,
            signal: controller.signal
          })
        )
        .then(async (response) => {
          if (!response || !response.ok) throw new Error(`Overpass HTTP ${response?.status ?? "err"}`);
          const body = await response.text();
          const data = JSON.parse(body);
          if (!data || !Array.isArray(data.elements)) throw new Error("Invalid Overpass response");
          clearTimeout(timer);
          resolve(body);
        })
        .catch((error) => {
          clearTimeout(timer);
          reject(error);
        });
    });

  try {
    return await Promise.any(DIRECT_OVERPASS_ENDPOINTS.map(attempt));
  } catch {
    return null;
  } finally {
    for (const c of controllers) {
      try {
        c.abort();
      } catch {
        // Ignore already finished controllers.
      }
    }
  }
}

export async function findNearbyStoresViaOverpass(
  latitude,
  longitude,
  cityName,
  fetchImpl = fetch,
  radiusMeters = 6000,
  country = null
) {
  const proxy = await fetchOverpassViaProxy(fetchImpl, latitude, longitude, radiusMeters);
  if (proxy.proxyAnswered) {
    return proxy.body ? parseOverpass(proxy.body, latitude, longitude, radiusMeters, cityName, country) : [];
  }
  const body = await fetchOverpassDirect(fetchImpl, latitude, longitude, radiusMeters);
  if (!body) return [];
  return parseOverpass(body, latitude, longitude, radiusMeters, cityName, country);
}

export async function findNearbyStoresViaNominatim(
  latitude,
  longitude,
  cityName,
  fetchImpl = fetch,
  { chainHints = [], country = null, sleep: sleepImpl = sleep } = {}
) {
  const uniqueTerms = [];
  for (const chain of chainHints) {
    if (country && !isChainAllowedInCountry(chain, country)) continue;
    const term = CHAIN_SEARCH_TERMS[chain];
    if (term && !uniqueTerms.includes(term)) uniqueTerms.push(term);
    if (uniqueTerms.length >= 4) break;
  }
  if (uniqueTerms.length === 0) uniqueTerms.push("supermarket");

  const radiusMeters = 8000;
  const latDelta = radiusMeters / 111_320;
  const lonDelta = radiusMeters / (111_320 * Math.max(0.2, Math.cos((latitude * Math.PI) / 180)));
  const viewbox = [
    (longitude - lonDelta).toFixed(5),
    (latitude + latDelta).toFixed(5),
    (longitude + lonDelta).toFixed(5),
    (latitude - latDelta).toFixed(5)
  ].join(",");

  const collected = [];
  for (let i = 0; i < uniqueTerms.length; i += 1) {
    if (i > 0) await sleepImpl(NOMINATIM_REQUEST_SPACING_MS);
    const params = new URLSearchParams({
      format: "jsonv2",
      q: uniqueTerms[i],
      viewbox,
      bounded: "1",
      addressdetails: "1",
      limit: "15"
    });
    if (country) params.set("countrycodes", normalizeCountry(country).toLowerCase());
    try {
      const response = await fetchWithTimeout(
        fetchImpl,
        `${NOMINATIM_SEARCH_URL}?${params.toString()}`,
        { headers: { Accept: "application/json", "User-Agent": PUBLIC_API_USER_AGENT } },
        8000
      );
      if (!response || !response.ok) return dedupeStores(collected);
      const data = await response.json();
      collected.push(...parseNominatimResults(data, latitude, longitude, radiusMeters, cityName, country));
    } catch {
      return dedupeStores(collected);
    }
  }
  return dedupeStores(collected);
}
