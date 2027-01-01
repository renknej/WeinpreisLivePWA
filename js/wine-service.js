/**
 * Wine offer search, parsing, strict still-wine Red/White classification,
 * country-validated retail chains and store matching for WeinpreisLive (PWA)
 * across Austria (AT), Germany (DE), France (FR) and Italy (IT).
 */

export const SUPPORTED_COUNTRIES = Object.freeze(["AT", "DE", "FR", "IT"]);
export const WINE_COLORS = Object.freeze(["red", "white"]);

export const COUNTRY_META = Object.freeze({
  AT: Object.freeze({
    code: "AT",
    name: "Österreich",
    flag: "🇦🇹",
    defaultCity: "Wien",
    defaultPostalCode: "1010",
    defaultLat: 48.2082,
    defaultLon: 16.3738,
    acceptLanguage: "de-AT,de;q=0.9"
  }),
  DE: Object.freeze({
    code: "DE",
    name: "Deutschland",
    flag: "🇩🇪",
    defaultCity: "München",
    defaultPostalCode: "80331",
    defaultLat: 48.1374,
    defaultLon: 11.5755,
    acceptLanguage: "de-DE,de;q=0.9"
  }),
  FR: Object.freeze({
    code: "FR",
    name: "Frankreich",
    flag: "🇫🇷",
    defaultCity: "Paris",
    defaultPostalCode: "75001",
    defaultLat: 48.8566,
    defaultLon: 2.3522,
    acceptLanguage: "fr-FR,fr;q=0.9,de;q=0.5"
  }),
  IT: Object.freeze({
    code: "IT",
    name: "Italien",
    flag: "🇮🇹",
    defaultCity: "Milano",
    defaultPostalCode: "20121",
    defaultLat: 45.4642,
    defaultLon: 9.19,
    acceptLanguage: "it-IT,it;q=0.9,de;q=0.5"
  })
});

export function normalizeCountry(country) {
  const upper = String(country ?? "").trim().toUpperCase();
  return SUPPORTED_COUNTRIES.includes(upper) ? upper : "AT";
}

export function normalizeWineColor(color) {
  return String(color ?? "").trim().toLowerCase() === "white" ? "white" : "red";
}

export function countryDisplayName(country) {
  return COUNTRY_META[normalizeCountry(country)].name;
}

export function countryFlag(country) {
  return COUNTRY_META[normalizeCountry(country)].flag;
}

export class NoOffersFoundError extends Error {
  constructor(country = "AT", wineColor = "red", favoriteQuery = "") {
    const label = normalizeWineColor(wineColor) === "white" ? "Weißwein" : "Rotwein";
    const trimmedQuery = String(favoriteQuery ?? "").trim();
    const message = trimmedQuery
      ? `Keine aktuellen ${label}-Angebote für „${trimmedQuery}“ in deiner Region (${countryDisplayName(country)}) gefunden.`
      : `Keine aktuellen ${label}-Angebote für deine Region in ${countryDisplayName(country)} gefunden.`;
    super(message);
    this.name = "NoOffersFoundError";
  }
}

// MARK: - Regional hubs (used for snapshots) & curated debug/gustieren locations

export const AT_OFFER_HUBS = Object.freeze([
  Object.freeze({ name: "Wien", lat: 48.2082, lon: 16.3738, zip: "1010" }),
  Object.freeze({ name: "Graz", lat: 47.0707, lon: 15.4395, zip: "8010" }),
  Object.freeze({ name: "Linz", lat: 48.3069, lon: 14.2858, zip: "4020" }),
  Object.freeze({ name: "Salzburg", lat: 47.8095, lon: 13.055, zip: "5020" }),
  Object.freeze({ name: "Innsbruck", lat: 47.2692, lon: 11.4041, zip: "6020" }),
  Object.freeze({ name: "Klagenfurt", lat: 46.6247, lon: 14.3053, zip: "9020" }),
  Object.freeze({ name: "Bregenz", lat: 47.5031, lon: 9.7471, zip: "6900" }),
  Object.freeze({ name: "St. Pölten", lat: 48.2047, lon: 15.6256, zip: "3100" }),
  Object.freeze({ name: "Eisenstadt", lat: 47.845, lon: 16.5189, zip: "7000" })
]);

export const DE_OFFER_HUBS = Object.freeze([
  Object.freeze({ name: "Berlin", lat: 52.52, lon: 13.405, zip: "10115" }),
  Object.freeze({ name: "Hamburg", lat: 53.5511, lon: 9.9937, zip: "20095" }),
  Object.freeze({ name: "München", lat: 48.1374, lon: 11.5755, zip: "80331" }),
  Object.freeze({ name: "Köln", lat: 50.9375, lon: 6.9603, zip: "50667" }),
  Object.freeze({ name: "Frankfurt am Main", lat: 50.1109, lon: 8.6821, zip: "60311" }),
  Object.freeze({ name: "Stuttgart", lat: 48.7758, lon: 9.1829, zip: "70173" }),
  Object.freeze({ name: "Freiburg im Breisgau", lat: 47.999, lon: 7.8421, zip: "79098" }),
  Object.freeze({ name: "Düsseldorf", lat: 51.2277, lon: 6.7735, zip: "40213" }),
  Object.freeze({ name: "Leipzig", lat: 51.3397, lon: 12.3731, zip: "04109" }),
  Object.freeze({ name: "Hannover", lat: 52.3759, lon: 9.732, zip: "30159" }),
  Object.freeze({ name: "Nürnberg", lat: 49.4521, lon: 11.0767, zip: "90402" }),
  Object.freeze({ name: "Bremen", lat: 53.0793, lon: 8.8017, zip: "28195" }),
  Object.freeze({ name: "Dresden", lat: 51.0504, lon: 13.7373, zip: "01067" }),
  Object.freeze({ name: "Dortmund", lat: 51.5136, lon: 7.4653, zip: "44135" }),
  Object.freeze({ name: "Kiel", lat: 54.3233, lon: 10.1228, zip: "24103" }),
  Object.freeze({ name: "Rostock", lat: 54.0924, lon: 12.0991, zip: "18055" })
]);

export const FR_OFFER_HUBS = Object.freeze([
  Object.freeze({ name: "Paris", lat: 48.8566, lon: 2.3522, zip: "75001" }),
  Object.freeze({ name: "Lyon", lat: 45.764, lon: 4.8357, zip: "69001" }),
  Object.freeze({ name: "Marseille", lat: 43.2965, lon: 5.3698, zip: "13001" }),
  Object.freeze({ name: "Toulouse", lat: 43.6047, lon: 1.4442, zip: "31000" }),
  Object.freeze({ name: "Bordeaux", lat: 44.8378, lon: -0.5792, zip: "33000" }),
  Object.freeze({ name: "Nantes", lat: 47.2184, lon: -1.5536, zip: "44000" }),
  Object.freeze({ name: "Strasbourg", lat: 48.5734, lon: 7.7521, zip: "67000" }),
  Object.freeze({ name: "Lille", lat: 50.6292, lon: 3.0573, zip: "59000" }),
  Object.freeze({ name: "Nice", lat: 43.7102, lon: 7.262, zip: "06000" }),
  Object.freeze({ name: "Rennes", lat: 48.1173, lon: -1.6778, zip: "35000" }),
  Object.freeze({ name: "Montpellier", lat: 43.6108, lon: 3.8767, zip: "34000" }),
  Object.freeze({ name: "Dijon", lat: 47.322, lon: 5.0415, zip: "21000" })
]);

export const IT_OFFER_HUBS = Object.freeze([
  Object.freeze({ name: "Milano", lat: 45.4642, lon: 9.19, zip: "20121" }),
  Object.freeze({ name: "Roma", lat: 41.9028, lon: 12.4964, zip: "00184" }),
  Object.freeze({ name: "Napoli", lat: 40.8518, lon: 14.2681, zip: "80134" }),
  Object.freeze({ name: "Torino", lat: 45.0703, lon: 7.6869, zip: "10121" }),
  Object.freeze({ name: "Bologna", lat: 44.4949, lon: 11.3426, zip: "40121" }),
  Object.freeze({ name: "Firenze", lat: 43.7696, lon: 11.2558, zip: "50122" }),
  Object.freeze({ name: "Venezia", lat: 45.4408, lon: 12.3155, zip: "30121" }),
  Object.freeze({ name: "Verona", lat: 45.4384, lon: 10.9916, zip: "37121" }),
  Object.freeze({ name: "Bolzano", lat: 46.4983, lon: 11.3548, zip: "39100" }),
  Object.freeze({ name: "Bari", lat: 41.1171, lon: 16.8719, zip: "70121" }),
  Object.freeze({ name: "Palermo", lat: 38.1157, lon: 13.3615, zip: "90133" }),
  Object.freeze({ name: "Genova", lat: 44.4056, lon: 8.9463, zip: "16121" })
]);

export const HUBS_BY_COUNTRY = Object.freeze({
  AT: AT_OFFER_HUBS,
  DE: DE_OFFER_HUBS,
  FR: FR_OFFER_HUBS,
  IT: IT_OFFER_HUBS
});

/** Curated cities & wine regions for the "Standort wählen (Debug / Gustieren)" picker. */
export const PRESET_LOCATIONS_BY_COUNTRY = Object.freeze({
  AT: Object.freeze([
    ...AT_OFFER_HUBS,
    Object.freeze({ name: "Krems (Wachau)", lat: 48.4092, lon: 15.6142, zip: "3500" }),
    Object.freeze({ name: "Rust (Neusiedlersee)", lat: 47.8007, lon: 16.6756, zip: "7071" }),
    Object.freeze({ name: "Leibnitz (Südsteiermark)", lat: 46.7819, lon: 15.5453, zip: "8430" })
  ]),
  DE: Object.freeze([
    ...DE_OFFER_HUBS,
    Object.freeze({ name: "Würzburg (Franken)", lat: 49.7913, lon: 9.9534, zip: "97070" }),
    Object.freeze({ name: "Trier (Mosel)", lat: 49.7499, lon: 6.6371, zip: "54290" }),
    Object.freeze({ name: "Mainz (Rheinhessen)", lat: 49.9929, lon: 8.2473, zip: "55116" }),
    Object.freeze({ name: "Neustadt a. d. Weinstraße", lat: 49.3544, lon: 8.1364, zip: "67433" })
  ]),
  FR: Object.freeze([
    ...FR_OFFER_HUBS,
    Object.freeze({ name: "Colmar (Elsass)", lat: 48.0794, lon: 7.3585, zip: "68000" }),
    Object.freeze({ name: "Beaune (Burgund)", lat: 47.026, lon: 4.8401, zip: "21200" }),
    Object.freeze({ name: "Avignon (Rhône)", lat: 43.9493, lon: 4.8055, zip: "84000" })
  ]),
  IT: Object.freeze([
    ...IT_OFFER_HUBS,
    Object.freeze({ name: "Meran / Merano", lat: 46.6713, lon: 11.1594, zip: "39012" }),
    Object.freeze({ name: "Alba (Piemont)", lat: 44.7007, lon: 8.0357, zip: "12051" }),
    Object.freeze({ name: "Siena (Toskana)", lat: 43.3188, lon: 11.3308, zip: "53100" })
  ])
});

// MARK: - Store chains & country-specific validation (AT, DE, FR, IT)

export const CHAIN_DISPLAY_NAMES = Object.freeze({
  // Austria
  BILLA: "BILLA",
  BILLA_PLUS: "BILLA PLUS",
  SPAR: "SPAR",
  EUROSPAR: "EUROSPAR",
  INTERSPAR: "INTERSPAR",
  SPAR_GOURMET: "SPAR-Gourmet",
  NAH_UND_FRISCH: "Nah & Frisch",
  ADEG: "ADEG",
  HOFER: "HOFER",
  LIDL: "Lidl",
  PENNY: "PENNY",
  UNIMARKT: "Unimarkt",
  MPREIS: "MPREIS",
  MAXIMARKT: "Maximarkt",
  SUTTERLUETY: "Sutterlüty",
  DENNS: "Denns BioMarkt",
  WEIN_UND_CO: "Wein & Co",
  // Germany
  ALDI: "ALDI",
  EDEKA: "EDEKA",
  MARKTKAUF: "Marktkauf",
  REWE: "REWE",
  KAUFLAND: "Kaufland",
  NETTO: "Netto",
  NORMA: "NORMA",
  GLOBUS: "Globus",
  TEGUT: "tegut",
  FAMILA: "famila",
  HIT: "HIT",
  V_MARKT: "V-Markt",
  ALNATURA: "Alnatura",
  JACQUES: "Jacques’ Wein-Depot",
  TRINKGUT: "trinkgut",
  GETRAENKE_HOFFMANN: "Getränke Hoffmann",
  HOL_AB: "Hol'ab!",
  FRISTO: "Fristo",
  ROSSMANN: "Rossmann",
  NAHKAUF: "nahkauf",
  COMBI: "Combi",
  MARKANT: "Markant",
  BUDNI: "budni",
  HIEBER: "Hieber",
  KONSUM: "Konsum",
  ALLDRINK: "alldrink",
  GETRAENKEWELT: "Getränkewelt",
  DISKA: "diska",
  CAP: "CAP-Markt",
  WASGAU: "WASGAU",
  SIMMEL: "Simmel",
  // France
  CARREFOUR: "Carrefour",
  LECLERC: "E.Leclerc",
  INTERMARCHE: "Intermarché",
  SUPER_U: "Super U",
  AUCHAN: "Auchan",
  MONOPRIX: "Monoprix",
  FRANPRIX: "Franprix",
  CASINO: "Casino",
  CORA: "Cora",
  MATCH: "Supermarchés Match",
  NICOLAS: "Nicolas",
  BIOCOOP: "Biocoop",
  NATURALIA: "Naturalia",
  GRAND_FRAIS: "Grand Frais",
  NATUREO: "NaturéO",
  COLRUYT: "Colruyt",
  CAVAVIN: "Cavavin",
  // Italy
  CONAD: "Conad",
  COOP: "Coop",
  ESSELUNGA: "Esselunga",
  EUROSPIN: "Eurospin",
  MD: "MD",
  PAM: "Pam",
  DESPAR: "Despar",
  BENNET: "Bennet",
  TIGROS: "Tigros",
  IPER: "Iper",
  IL_GIGANTE: "Il Gigante",
  CRAI: "Crai",
  SIGNORVINO: "Signorvino",
  IPERAL: "Iperal",
  UNES: "Unes",
  ALI: "Alì",
  BASKO: "Basko",
  DECO: "Decò",
  TODIS: "Todis",
  IN_S: "iN's Mercato"
});

/** Strict per-country consumer retail chain allow-list (prevents cross-border spillover like Kaufland in AT). */
export const ALLOWED_CHAINS_BY_COUNTRY = Object.freeze({
  AT: new Set([
    "BILLA", "BILLA_PLUS", "SPAR", "EUROSPAR", "INTERSPAR", "SPAR_GOURMET",
    "HOFER", "LIDL", "PENNY", "ADEG", "NAH_UND_FRISCH", "UNIMARKT",
    "MPREIS", "MAXIMARKT", "SUTTERLUETY", "DENNS", "WEIN_UND_CO"
  ]),
  DE: new Set([
    "REWE", "EDEKA", "MARKTKAUF", "KAUFLAND", "LIDL", "ALDI", "PENNY",
    "NETTO", "NORMA", "GLOBUS", "TEGUT", "FAMILA", "HIT", "V_MARKT",
    "ALNATURA", "DENNS", "JACQUES", "TRINKGUT", "GETRAENKE_HOFFMANN",
    "HOL_AB", "FRISTO", "ROSSMANN", "NAHKAUF", "COMBI", "MARKANT",
    "BUDNI", "HIEBER", "KONSUM", "ALLDRINK", "GETRAENKEWELT", "DISKA",
    "CAP", "WASGAU", "SIMMEL"
  ]),
  FR: new Set([
    "CARREFOUR", "LECLERC", "INTERMARCHE", "SUPER_U", "AUCHAN", "LIDL",
    "ALDI", "MONOPRIX", "FRANPRIX", "CASINO", "CORA", "MATCH", "NICOLAS",
    "BIOCOOP", "NATURALIA", "GRAND_FRAIS", "NATUREO", "NETTO", "COLRUYT",
    "CAVAVIN"
  ]),
  IT: new Set([
    "CONAD", "COOP", "ESSELUNGA", "CARREFOUR", "EUROSPIN", "LIDL", "ALDI",
    "MD", "PENNY", "PAM", "FAMILA", "DESPAR", "EUROSPAR", "INTERSPAR",
    "SPAR", "BENNET", "TIGROS", "IPER", "IL_GIGANTE", "CRAI", "SIGNORVINO",
    "IPERAL", "UNES", "ALI", "BASKO", "DECO", "TODIS", "IN_S"
  ])
});

export function isChainAllowedInCountry(chain, country) {
  if (!chain) return false;
  const set = ALLOWED_CHAINS_BY_COUNTRY[normalizeCountry(country)];
  return Boolean(set && set.has(chain));
}

const WORD_CHARS =
  "A-Za-z0-9äöüÄÖÜßàâæçéèêëîïôœùûüÿÀÂÆÇÉÈÊËÎÏÔŒÙÛÜŸìíòóúÌÍÒÓÚ";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whole-word match supporting German, French and Italian diacritics. */
export function containsWord(text, phrase) {
  if (!text || !phrase) return false;
  const pattern = new RegExp(`(^|[^${WORD_CHARS}])${escapeRegex(phrase)}(?=$|[^${WORD_CHARS}])`, "i");
  return pattern.test(text);
}

/** Classifies a consumer retailer/store name across AT, DE, FR and IT into a canonical chain key. */
export function classifyChain(rawName) {
  const lower = String(rawName ?? "")
    .toLowerCase()
    .replaceAll("&amp;", "&")
    .replace(/[’‘`]/g, "'")
    .trim();
  if (!lower) return null;

  // Exclude furniture & B2B-only cash-and-carry wholesale
  if (
    lower.includes("möbel") ||
    lower.includes("moebel") ||
    containsWord(lower, "metro") ||
    containsWord(lower, "transgourmet") ||
    containsWord(lower, "handelshof") ||
    containsWord(lower, "jardiland") ||
    containsWord(lower, "botanic")
  ) {
    return null;
  }

  // Austria
  if (
    containsWord(lower, "billa plus") ||
    containsWord(lower, "billaplus") ||
    lower.includes("billa-plus") ||
    containsWord(lower, "merkur")
  ) {
    return "BILLA_PLUS";
  }
  if (containsWord(lower, "billa")) return "BILLA";
  if (containsWord(lower, "spar-gourmet") || containsWord(lower, "spar gourmet")) return "SPAR_GOURMET";
  if (containsWord(lower, "eurospar") || containsWord(lower, "euro spar")) return "EUROSPAR";
  if (containsWord(lower, "interspar") || containsWord(lower, "inter spar")) return "INTERSPAR";
  if (containsWord(lower, "despar")) return "DESPAR";
  if (containsWord(lower, "spar")) return "SPAR";
  if (
    lower.includes("nah & frisch") ||
    lower.includes("nah&frisch") ||
    lower.includes("nah und frisch") ||
    lower.includes("nahfrisch")
  ) {
    return "NAH_UND_FRISCH";
  }
  if (containsWord(lower, "adeg")) return "ADEG";
  if (containsWord(lower, "hofer")) return "HOFER";
  if (containsWord(lower, "unimarkt")) return "UNIMARKT";
  if (containsWord(lower, "mpreis")) return "MPREIS";
  if (containsWord(lower, "maximarkt")) return "MAXIMARKT";
  if (containsWord(lower, "sutterlüty") || containsWord(lower, "sutterluety")) return "SUTTERLUETY";
  if (containsWord(lower, "denns") || lower.includes("denn's")) return "DENNS";
  if (lower.includes("wein & co") || lower.includes("wein&co") || lower.includes("wein und co")) {
    return "WEIN_UND_CO";
  }

  // Pan-European discounters
  if (containsWord(lower, "lidl")) return "LIDL";
  if (containsWord(lower, "penny")) return "PENNY";
  if (containsWord(lower, "aldi")) return "ALDI";

  // Germany
  if (containsWord(lower, "marktkauf")) return "MARKTKAUF";
  if (
    containsWord(lower, "edeka") ||
    containsWord(lower, "e center") ||
    containsWord(lower, "e-center") ||
    lower.includes("nah & gut") ||
    lower.includes("nah und gut")
  ) {
    return "EDEKA";
  }
  if (containsWord(lower, "rewe")) return "REWE";
  if (containsWord(lower, "kaufland")) return "KAUFLAND";
  if (containsWord(lower, "netto")) return "NETTO";
  if (containsWord(lower, "norma")) return "NORMA";
  if (containsWord(lower, "globus")) return "GLOBUS";
  if (containsWord(lower, "tegut")) return "TEGUT";
  if (containsWord(lower, "famila")) return "FAMILA";
  if (containsWord(lower, "alnatura")) return "ALNATURA";
  if (lower.includes("jacques") && (lower.includes("wein") || lower.includes("depot"))) return "JACQUES";
  if (containsWord(lower, "trinkgut")) return "TRINKGUT";
  if (lower.includes("getränke hoffmann") || lower.includes("getraenke hoffmann")) return "GETRAENKE_HOFFMANN";
  if (lower.includes("hol'ab") || lower.includes("hol ab") || lower.includes("holab")) return "HOL_AB";
  if (containsWord(lower, "fristo")) return "FRISTO";
  if (containsWord(lower, "rossmann")) return "ROSSMANN";
  if (containsWord(lower, "nahkauf")) return "NAHKAUF";
  if (containsWord(lower, "combi")) return "COMBI";
  if (containsWord(lower, "markant")) return "MARKANT";
  if (containsWord(lower, "budni") || containsWord(lower, "budnikowsky")) return "BUDNI";
  if (containsWord(lower, "hieber")) return "HIEBER";
  if (containsWord(lower, "konsum")) return "KONSUM";
  if (containsWord(lower, "alldrink")) return "ALLDRINK";
  if (containsWord(lower, "getränkewelt") || containsWord(lower, "getraenkewelt")) return "GETRAENKEWELT";
  if (containsWord(lower, "diska")) return "DISKA";
  if (lower === "cap" || lower.startsWith("cap ") || lower.includes("cap-markt") || lower.includes("cap markt")) {
    return "CAP";
  }
  if (containsWord(lower, "wasgau")) return "WASGAU";
  if (containsWord(lower, "simmel")) return "SIMMEL";
  if (lower.includes("v-markt") || containsWord(lower, "v markt")) return "V_MARKT";
  if (
    lower === "hit" ||
    lower.startsWith("hit ") ||
    lower.startsWith("hit-") ||
    lower.includes("hit markt") ||
    lower.includes("hit-markt") ||
    lower.includes("hit supermarkt")
  ) {
    return "HIT";
  }

  // France
  if (containsWord(lower, "carrefour")) return "CARREFOUR";
  if (containsWord(lower, "leclerc") || lower.includes("e.leclerc") || lower.includes("e leclerc")) {
    return "LECLERC";
  }
  if (containsWord(lower, "intermarché") || containsWord(lower, "intermarche")) return "INTERMARCHE";
  if (
    containsWord(lower, "super u") ||
    containsWord(lower, "hyper u") ||
    containsWord(lower, "u express") ||
    containsWord(lower, "système u") ||
    containsWord(lower, "systeme u") ||
    containsWord(lower, "magasins u")
  ) {
    return "SUPER_U";
  }
  if (containsWord(lower, "auchan")) return "AUCHAN";
  if (containsWord(lower, "monoprix")) return "MONOPRIX";
  if (containsWord(lower, "franprix")) return "FRANPRIX";
  if (containsWord(lower, "casino")) return "CASINO";
  if (containsWord(lower, "cora")) return "CORA";
  if (lower.includes("supermarchés match") || lower.includes("supermarches match") || lower === "match") {
    return "MATCH";
  }
  if (containsWord(lower, "nicolas") && !lower.includes("st nicolas") && !lower.includes("saint-nicolas")) {
    return "NICOLAS";
  }
  if (containsWord(lower, "biocoop")) return "BIOCOOP";
  if (containsWord(lower, "naturalia")) return "NATURALIA";
  if (containsWord(lower, "grand frais")) return "GRAND_FRAIS";
  if (containsWord(lower, "naturéo") || containsWord(lower, "natureo")) return "NATUREO";
  if (containsWord(lower, "colruyt")) return "COLRUYT";
  if (containsWord(lower, "cavavin")) return "CAVAVIN";

  // Italy
  if (containsWord(lower, "conad")) return "CONAD";
  if (containsWord(lower, "esselunga")) return "ESSELUNGA";
  if (containsWord(lower, "eurospin")) return "EUROSPIN";
  if (containsWord(lower, "ipercoop") || containsWord(lower, "unicoop") || lower === "coop" || lower.startsWith("coop ")) {
    return "COOP";
  }
  if (
    lower === "md" ||
    lower.startsWith("md ") ||
    lower.includes("md discount") ||
    lower.includes("md market") ||
    lower.includes("md s.p.a")
  ) {
    return "MD";
  }
  if (containsWord(lower, "panorama") || containsWord(lower, "pam")) return "PAM";
  if (containsWord(lower, "bennet")) return "BENNET";
  if (containsWord(lower, "tigros")) return "TIGROS";
  if (containsWord(lower, "il gigante")) return "IL_GIGANTE";
  if (containsWord(lower, "iperal")) return "IPERAL";
  if (containsWord(lower, "iper")) return "IPER";
  if (containsWord(lower, "crai")) return "CRAI";
  if (containsWord(lower, "signorvino")) return "SIGNORVINO";
  if (containsWord(lower, "unes")) return "UNES";
  if (containsWord(lower, "basko")) return "BASKO";
  if (containsWord(lower, "decò") || lower === "deco" || lower.startsWith("deco ")) return "DECO";
  if (containsWord(lower, "todis")) return "TODIS";
  if (lower.includes("in's mercato") || lower.includes("ins mercato")) return "IN_S";
  if (lower === "alì" || lower === "ali" || lower.startsWith("alì ") || lower.startsWith("ali ")) return "ALI";

  return null;
}

export function chainDisplayName(chain) {
  return chain ? CHAIN_DISPLAY_NAMES[chain] ?? chain : "";
}

const KNOWN_SUBFORMATS = [
  [/carrefour\s+market/i, "Carrefour Market"],
  [/carrefour\s+city/i, "Carrefour City"],
  [/carrefour\s+express/i, "Carrefour Express"],
  [/carrefour\s+contact/i, "Carrefour Contact"],
  [/intermarch[eé]\s+super/i, "Intermarché Super"],
  [/intermarch[eé]\s+hyper/i, "Intermarché Hyper"],
  [/intermarch[eé]\s+express/i, "Intermarché Express"],
  [/intermarch[eé]\s+contact/i, "Intermarché Contact"],
  [/hyper\s+u/i, "Hyper U"],
  [/u\s+express/i, "U Express"],
  [/auchan\s+supermarch[eé]/i, "Auchan Supermarché"],
  [/e\.?\s*center/i, "E center"],
  [/conad\s+superstore/i, "Conad Superstore"],
  [/conad\s+city/i, "Conad City"],
  [/spazio\s+conad/i, "Spazio Conad"],
  [/ipercoop/i, "Ipercoop"]
];

/** Returns a clean, properly capitalized store display name for UI headers and cards. */
export function formatStoreName(chain, rawName = "") {
  const trimmed = String(rawName ?? "").trim();
  if (trimmed) {
    for (const [pattern, label] of KNOWN_SUBFORMATS) {
      if (pattern.test(trimmed)) return label;
    }
  }
  return chain ? chainDisplayName(chain) : trimmed;
}

// MARK: - Formatting helpers

export function formatEuro(value) {
  return `${Number(value).toFixed(2).replace(".", ",")} €`;
}

export function formatPricePerLiter(value) {
  if (value == null || !Number.isFinite(Number(value))) return null;
  return `${Number(value).toFixed(2).replace(".", ",")} €/l`;
}

export function formatDistance(meters) {
  if (meters == null || !Number.isFinite(Number(meters))) return "";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export function offerDisplayName({ brand = "", title = "" }) {
  const trimmedBrand = String(brand).trim();
  const trimmedTitle = String(title).trim();
  if (!trimmedBrand) return trimmedTitle;
  if (!trimmedTitle) return trimmedBrand;
  const normBrand = normalizeQuery(trimmedBrand);
  const normTitle = normalizeQuery(trimmedTitle);
  if (normTitle === normBrand || normTitle.includes(normBrand)) return trimmedTitle;
  return `${trimmedBrand} ${trimmedTitle}`;
}

export function normalizeQuery(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

// MARK: - Strict Still-Wine filtering & Red / White classification

const EXCLUDED_WINE_WORDS = [
  // Sparkling wine / Sekt / Prosecco / Champagne / Frizzante / Mousseux
  "sekt", "winzersekt", "schaumwein", "perlwein", "prosecco", "champagne", "champagner",
  "spumante", "frizzante", "secco", "crémant", "cremant", "cava", "asti", "franciacorta",
  "mousseux", "pétillant", "petillant", "effervescent", "bollicine", "brut", "extra dry",
  "blanquette", "lambrusco", "sparkling",
  // Pure Sekt / Vermouth brands
  "fürst von metternich", "fuerst von metternich", "rotkäppchen", "rotkaeppchen",
  "henkell", "mumm", "hochriegl", "kattus", "schlumberger", "kupferberg",
  "söhnlein", "soehnlein", "freixenet", "martini", "cinzano",
  // Wine cocktails, spritzers, mulled & fortified wines
  "spritzer", "weißweinspritzer", "weissweinspritzer", "gespritzter", "gspritzter",
  "weinschorle", "schorle", "hugo", "lillet", "sangria", "bowle", "sturm",
  "federweißer", "federweisser", "wermut", "vermouth", "portwein", "sherry", "madeira", "marsala",
  "glühwein", "gluehwein", "punsch", "kinderpunsch",
  // Vinegar & cooking
  "essig", "weinessig", "balsamico", "aceto", "vinaigre", "sauce", "soße", "sugo", "senf", "moutarde",
  // Grapes, sweets & food (avoiding substring traps like "Schwein")
  "weintrauben", "tafeltrauben", "trauben", "raisin", "raisins", "uva",
  "weingummi", "fruchtgummi", "haribo", "weinblätter", "weinblaetter",
  "schwein", "schweine", "schweins", "zwiebel", "wurst", "schinken", "fleisch",
  "käse", "kaese", "fromage", "formaggio", "schokolade", "pralinen", "kuchen", "brot",
  // Glassware & appliances
  "weinglas", "weingläser", "weinglaeser", "gläser", "glaeser", "verre", "verres",
  "calice", "calici", "weinregal", "weinkühlschrank", "weinkuehlschrank", "kühlschrank",
  "korkenzieher", "tire-bouchon", "dekantierer", "karaffe",
  // Non-wine drinks & alcohol-free
  "bier", "pils", "weizenbier", "radler", "vodka", "wodka", "whisky", "whiskey",
  "gin", "rum", "likör", "likoer", "schnaps", "grappa", "aperol", "campari",
  "traubensaft", "jus de raisin", "succo d'uva", "alkoholfrei", "sans alcool", "analcolico", "0,0%", "0.0%"
];

const ROSE_WORDS = [
  "rosé", "rosewein", "roséwein", "rosato", "chiaretto", "weißherbst", "weissherbst",
  "schilcher", "gris de gris", "vin rosé", "vino rosato"
];

const RED_EXPLICIT_WORDS = [
  "rotwein", "rotweine", "vin rouge", "vins rouges", "vino rosso", "vini rossi",
  "cuvée rot", "cuvee rot", "tinto", "vino tinto", "rot trocken", "rot halbtrocken",
  "rot lieblich", "red wine"
];

const WHITE_EXPLICIT_WORDS = [
  "weißwein", "weisswein", "weißweine", "weissweine", "vin blanc", "vins blancs",
  "vino bianco", "vini bianchi", "cuvée weiß", "cuvee weiss", "blanco", "vino blanco",
  "weiß trocken", "weiss trocken", "weiß halbtrocken", "white wine"
];

const RED_GRAPES_AND_REGIONS = [
  "zweigelt", "blaufränkisch", "blaufraenkisch", "st. laurent", "sankt laurent",
  "merlot", "cabernet", "cabernet sauvignon", "cabernet franc",
  "pinot noir", "spätburgunder", "spaetburgunder", "blauer burgunder", "blauburgunder",
  "syrah", "shiraz", "primitivo", "negroamaro", "nero d'avola", "nero davola",
  "montepulciano", "sangiovese", "chianti", "brunello", "barolo", "barbaresco",
  "barbera", "valpolicella", "amarone", "ripasso", "lagrein", "vernatsch",
  "kalterersee", "dolcetto", "aglianico", "cannonau", "morellino", "salice salentino",
  "bordeaux supérieur", "bordeaux superieur", "bordeaux rouge", "médoc", "medoc",
  "haut-médoc", "haut-medoc", "saint-émilion", "saint-emilion", "pomerol", "margaux",
  "pauillac", "graves rouge", "côtes du rhône", "cotes du rhone", "châteauneuf-du-pape", "chateauneuf-du-pape",
  "crozes-hermitage", "gigondas", "vacqueyras", "beaujolais", "brouilly", "morgon",
  "bourgogne rouge", "corbières", "corbieres", "minervois", "fitou", "cahors",
  "madiran", "chinon", "bourgueil", "malbec", "tempranillo", "rioja",
  "ribera del duero", "garnacha", "grenache", "carignan", "mourvèdre", "mourvedre",
  "carmenère", "carmenere", "zinfandel", "pinotage", "dornfelder", "trollinger",
  "lemberger", "portugieser", "schwarzriesling", "regent", "roesler"
];

const WHITE_GRAPES_AND_REGIONS = [
  "grüner veltliner", "gruener veltliner", "veltliner", "gemischter satz", "wiener gemischter satz",
  "welschriesling", "riesling", "chardonnay", "sauvignon blanc", "sauvignon gris",
  "pinot grigio", "pinot gris", "grauburgunder", "grauer burgunder",
  "weißburgunder", "weissburgunder", "weißer burgunder", "weisser burgunder",
  "pinot blanc", "pinot bianco", "gelber muskateller", "muskateller", "moscato",
  "müller-thurgau", "mueller-thurgau", "rivaner", "silvaner", "sylvaner",
  "gewürztraminer", "gewuerztraminer", "traminer", "scheurebe", "kerner",
  "neuburger", "rotgipfler", "zierfandler", "bacchus", "gutedel",
  "vermentino", "trebbiano", "verdicchio", "soave", "lugana", "falanghina",
  "fiano", "greco di tufo", "pecorino", "gavi", "arneis", "roero arneis",
  "friulano", "ribolla gialla", "grillo", "catarratto", "inzolia", "passerina",
  "orvieto", "frascati", "custoza", "chablis", "sancerre", "pouilly-fumé",
  "pouilly-fume", "pouilly-fuissé", "pouilly-fuisse", "muscadet", "picpoul",
  "viognier", "chenin", "vouvray", "aligoté", "aligote", "entre-deux-mers",
  "jurançon", "jurancon", "monbazillac", "sauternes", "verdejo", "albariño", "albarino"
];

const GENERIC_WINE_WORDS = [
  "wein", "weine", "qualitätswein", "qualitaetswein", "landwein", "tafelwein", "prädikatswein",
  "vin", "vins", "vino", "vini", "wine", "cuvée", "cuvee"
];

/**
 * Checks whether a text or category list describes an excluded non-still-wine item
 * (Sekt, Prosecco, Champagne, Spritzer, Hugo, vinegar, pork/"Schweinebraten", grapes, glasses).
 */
export function isExcludedWineText(text, categoryTags = []) {
  const tagsStr = Array.isArray(categoryTags) ? categoryTags.join(" ") : "";
  const lower = `${String(text ?? "")} ${tagsStr}`.toLowerCase().trim();
  if (!lower) return true;

  for (const word of EXCLUDED_WINE_WORDS) {
    if (word.length >= 6 && lower.includes(word)) return true;
    if (containsWord(lower, word)) return true;
  }
  return false;
}

/**
 * Classifies an offer into "red", "white", "mixed" (explicit red & white assortment)
 * or null (not a red/white still wine — e.g. Sekt, Prosecco, Rosé, Spritzer).
 *
 * Product text is always evaluated FIRST so dual catalog categories like
 * marktguru's ["Rotwein", "Weißwein"] never turn pure Chardonnay or Zweigelt into "mixed".
 */
export function classifyWineColor(text, categoryTags = []) {
  const rawText = String(text ?? "").trim();
  const tags = Array.isArray(categoryTags) ? categoryTags.map((t) => String(t).toLowerCase()) : [];

  if (!rawText || isExcludedWineText(rawText, tags)) return null;
  const lower = rawText.toLowerCase();

  // Reject pure sparkling/rosé category tags upfront
  const hasSparklingTag = tags.some((t) =>
    t.includes("sparkling") || t.includes("sekt") || t.includes("champagne") || t.includes("prosecco") || t.includes("mousseux")
  );
  if (hasSparklingTag) return null;

  // Reject Rosé before grape checks (so "Syrah rosé" or "Spätburgunder Weißherbst" never leaks)
  const mentionsRose = ROSE_WORDS.some((w) => containsWord(lower, w)) || containsWord(lower, "rose");
  const mentionsExplicitRedOrWhite =
    RED_EXPLICIT_WORDS.some((w) => containsWord(lower, w)) ||
    WHITE_EXPLICIT_WORDS.some((w) => containsWord(lower, w));
  if (mentionsRose && !mentionsExplicitRedOrWhite) return null;

  // Strip "cabernet sauvignon" before checking standalone "sauvignon" as white
  const textWithoutCabSauv = lower.replace(/cabernet[\s-]+sauvignon/gi, "cabernet");

  const textHasRed =
    RED_EXPLICIT_WORDS.some((w) => containsWord(lower, w)) ||
    RED_GRAPES_AND_REGIONS.some((w) => containsWord(lower, w)) ||
    containsWord(lower, "rouge") ||
    containsWord(lower, "rosso") ||
    containsWord(lower, "rot");

  const textHasWhite =
    WHITE_EXPLICIT_WORDS.some((w) => containsWord(lower, w)) ||
    WHITE_GRAPES_AND_REGIONS.some((w) => containsWord(lower, w)) ||
    containsWord(textWithoutCabSauv, "sauvignon") ||
    containsWord(lower, "blanc") ||
    containsWord(lower, "bianco") ||
    containsWord(lower, "weiß") ||
    containsWord(lower, "weiss");

  const tagRed = tags.some((t) =>
    ["en:red-wines", "fr:vins-rouges", "it:vini-rossi", "de:rotweine", "rotwein"].includes(t)
  );
  const tagWhite = tags.some((t) =>
    ["en:white-wines", "fr:vins-blancs", "it:vini-bianchi", "de:weißweine", "weißwein", "weisswein"].includes(t)
  );
  const tagRoseOnly =
    !tagRed &&
    !tagWhite &&
    tags.some((t) => ["en:rose-wines", "fr:vins-roses", "it:vini-rosati", "de:roseweine"].includes(t));
  if (tagRoseOnly) return null;

  const hasWineContext =
    tagRed ||
    tagWhite ||
    tags.some((t) => t.includes("wine") || t.includes("wein") || t.includes("vin")) ||
    GENERIC_WINE_WORDS.some((w) => containsWord(lower, w)) ||
    textHasRed ||
    textHasWhite;

  if (!hasWineContext) return null;

  // 1. Product text is authoritative when it identifies red and/or white
  if (textHasRed && textHasWhite) return "mixed";
  if (textHasRed) return "red";
  if (textHasWhite) return "white";

  // 2. Fall back to single unambiguous category tag (ignore ambiguous dual red+white tags)
  if (tagRed && !tagWhite) return "red";
  if (tagWhite && !tagRed) return "white";

  // 3. Explicit multi-color wine assortments
  if (
    lower.includes("versch. sorten") ||
    lower.includes("verschiedene sorten") ||
    lower.includes("sortiment") ||
    lower.includes("foire aux vins")
  ) {
    return "mixed";
  }

  return null;
}

export function filterOffersByWineColor(offers, wineColor = "red") {
  const target = normalizeWineColor(wineColor);
  return offers.filter((offer) => offer.wineColor === target || offer.wineColor === "mixed");
}

// MARK: - Price & volume parsing

export function parseNumericPrice(raw) {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string") {
    const cleaned = raw.replace(/[€$£]/g, "").replace(/\s+/g, "").replace(",", ".").trim();
    const match = /\d+(?:\.\d+)?/.exec(cleaned);
    if (!match) return null;
    const value = Number.parseFloat(match[0]);
    return Number.isFinite(value) ? value : null;
  }
  return null;
}

function firstDecimal(text) {
  const match = /\d+(?:\.\d+)?/.exec(text);
  return match ? Number.parseFloat(match[0]) : null;
}

export function parsePricePerLiter(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return null;
  const normalized = trimmed.replaceAll(".-", ".00").replaceAll(",", ".");

  const eq = normalized.indexOf("=");
  if (eq >= 0) {
    const leftPart = normalized.slice(0, eq).toLowerCase();
    if (/(?:^|[\s(\d])(?:l|lt|liter|litre|litri)(?:$|[\s)])/.test(leftPart)) {
      const value = firstDecimal(normalized.slice(eq + 1));
      if (value != null && value > 0.5 && value <= 250) return value;
    }
  }
  const lower = normalized.toLowerCase();
  if (/\/\s*(?:1(?:\.0+)?\s*)?(?:l|lt|liter|litre|litri)(?:$|[^a-zäöüß])/.test(lower)) {
    const value = firstDecimal(normalized);
    if (value != null && value > 0.5 && value <= 250) return value;
  }
  return null;
}

/** Extracts total volume in liters from wine descriptions (0,75 l, 75 cl, 750 ml, 6 x 0,75 l, 3 l BiB). */
export function parseBottleVolumeLiters(description) {
  const normalized = String(description ?? "").toLowerCase().replaceAll(",", ".");

  let match = /(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*-?\s*(ml|cl|lt|liter|litre|l)\b/.exec(normalized);
  if (match) {
    const count = Number.parseFloat(match[1]);
    const rawVol = Number.parseFloat(match[2]);
    const unit = match[3];
    const liters = unit === "ml" ? rawVol / 1000 : unit === "cl" ? rawVol / 100 : rawVol;
    const total = count * liters;
    if (Number.isFinite(total) && total >= 0.18 && total <= 30) return total;
  }

  match = /(\d+(?:\.\d+)?)\s*-?\s*(ml|cl|lt|liter|litre|l)(?:$|[^a-zäöüß])/.exec(normalized);
  if (match) {
    const rawVol = Number.parseFloat(match[1]);
    const unit = match[2];
    const liters = unit === "ml" ? rawVol / 1000 : unit === "cl" ? rawVol / 100 : rawVol;
    if (Number.isFinite(liters) && liters >= 0.18 && liters <= 10) return liters;
  }

  return null;
}

export function estimatePricePerLiter(price, description) {
  const volume = parseBottleVolumeLiters(description);
  if (volume == null || volume <= 0) return null;
  const perLiter = price / volume;
  return perLiter > 0.5 && perLiter <= 250 ? perLiter : null;
}

function cleanUnitDescription(description, pricePerLiter, bottleVolumeLiters = null) {
  const parts = [];
  const compact = String(description ?? "").replace(/\s+/g, " ").trim();
  if (compact && compact.length <= 64) {
    const zzglIndex = compact.toLowerCase().indexOf("zzgl.");
    const before = zzglIndex >= 0 ? compact.slice(0, zzglIndex).trim() : compact;
    if (before) parts.push(before);
  } else if (bottleVolumeLiters != null) {
    parts.push(`${String(bottleVolumeLiters).replace(".", ",")} l`);
  }
  if (pricePerLiter != null) {
    const formatted = formatPricePerLiter(pricePerLiter);
    if (formatted && !parts.some((p) => p.includes("€/l"))) parts.push(formatted);
  }
  return parts.join(" · ");
}

function parseIsoInstant(text) {
  if (!text) return null;
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : ms;
}

function randomId(prefix = "wine") {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// MARK: - marktguru credentials & parser (AT / DE)

export const MARKTGURU_FALLBACK_AT = Object.freeze({
  host: "api.marktguru.at",
  apiKey: "pCcm1AVCYa6Gx0ir8zmMbj755T0JDRLjrL4AXZ4n2HQ=",
  clientKey: "WlYazKkEjqWV/8TUtUXp19Ngc535PE/EI8mVGF40gKk="
});

export const MARKTGURU_FALLBACK_DE = Object.freeze({
  host: "api.marktguru.de",
  apiKey: "8Kk+pmbf7TgJ9nVj2cXeA7P5zBGv8iuutVVMRfOfvNE=",
  clientKey: "WU/RH+PMGDi+gkZer3WbMelt6zcYHSTytNB7VpTia90="
});

const MARKTGURU_FALLBACKS = Object.freeze({ AT: MARKTGURU_FALLBACK_AT, DE: MARKTGURU_FALLBACK_DE });
const cachedCredentials = new Map();

export function resetCredentialCache() {
  cachedCredentials.clear();
}

export async function getMarktguruCredentials(fetchImpl = fetch, country = "AT") {
  const cc = normalizeCountry(country);
  if (!MARKTGURU_FALLBACKS[cc]) return null;
  if (cachedCredentials.has(cc)) return cachedCredentials.get(cc);
  const credentials = { ...MARKTGURU_FALLBACKS[cc] };
  try {
    const response = await fetchImpl(`https://${credentials.host}/api/v1/configurations/web`, {
      headers: { "x-apikey": credentials.apiKey },
      cache: "no-store"
    });
    if (response && response.ok) {
      const freshClientKey = response.headers?.get?.("x-clientkey");
      if (freshClientKey) credentials.clientKey = freshClientKey;
    }
  } catch {
    // Use fallback credentials.
  }
  cachedCredentials.set(cc, credentials);
  return credentials;
}

function parseMarktguruItem(item, country = "AT") {
  const cc = normalizeCountry(country);
  let publisher = "";
  if (Array.isArray(item.advertisers)) {
    for (const adv of item.advertisers) {
      const name = String(adv?.name ?? "").trim();
      if (name) {
        publisher = name;
        break;
      }
    }
  }
  const chain = classifyChain(publisher);
  if (!isChainAllowedInCountry(chain, cc)) return null;

  const mainPrice = parseNumericPrice(item.price);
  if (mainPrice == null || mainPrice < 0.79 || mainPrice > 199) return null;

  const brand = String(item.brand?.name ?? "").trim();
  const productName = String(item.product?.name ?? "").trim();
  const description = String(item.description ?? "").replace(/\s+/g, " ").trim();
  const catNames = Array.isArray(item.categories)
    ? item.categories.map((c) => String(c?.name ?? "").trim()).filter(Boolean)
    : [];

  const combined = `${brand} ${productName} ${description}`;
  const wineColor = classifyWineColor(combined, catNames);
  if (!wineColor) return null;

  const detectedVol = parseBottleVolumeLiters(`${productName} ${description}`);
  if (detectedVol != null && detectedVol < 0.25) return null;
  const bottleVolumeLiters = detectedVol ?? 0.75;

  const unitShort = String(item.unit?.shortName ?? "").toLowerCase();
  const referencePrice = parseNumericPrice(item.referencePrice);

  let pricePerLiter = null;
  if (["l", "liter", "lt"].includes(unitShort) && referencePrice != null && referencePrice > 0.5) {
    pricePerLiter = referencePrice;
  } else {
    pricePerLiter = estimatePricePerLiter(mainPrice, description) ?? mainPrice / bottleVolumeLiters;
  }

  let validUntilMs = null;
  if (Array.isArray(item.validityDates)) {
    const parsed = item.validityDates.map((v) => parseIsoInstant(v?.to)).filter((ms) => ms != null);
    if (parsed.length > 0) validUntilMs = Math.max(...parsed);
  }

  return {
    id: item.id != null ? `mg-${cc.toLowerCase()}-${item.id}` : randomId("mg"),
    country: cc,
    wineColor,
    brand,
    title: productName || description,
    publisherName: formatStoreName(chain, publisher),
    chain,
    price: mainPrice,
    formattedPrice: formatEuro(mainPrice),
    pricePerLiter,
    bottleVolumeLiters,
    unitDetails: cleanUnitDescription(description, pricePerLiter, bottleVolumeLiters),
    validFrom: null,
    validUntil: validUntilMs != null ? new Date(validUntilMs).toISOString() : null
  };
}

export function parseMarktguruSearchJSON(data, country = "AT") {
  try {
    const root = typeof data === "string" ? JSON.parse(data) : data;
    if (!root || typeof root !== "object") return { offers: [], totalResults: 0 };
    const totalResults = Number.isFinite(Number(root.totalResults)) ? Number(root.totalResults) : 0;
    if (!Array.isArray(root.results)) return { offers: [], totalResults };
    const offers = [];
    for (const item of root.results) {
      if (!item || typeof item !== "object") continue;
      const parsed = parseMarktguruItem(item, country);
      if (parsed) offers.push(parsed);
    }
    return { offers, totalResults };
  } catch {
    return { offers: [], totalResults: 0 };
  }
}

// MARK: - kaufDA / Bonial parser (DE & FR)

function extractKaufdaBrochureMap(root) {
  const map = new Map();
  const sources = [];
  if (Array.isArray(root?.searchResults?.contents?.brochures)) {
    sources.push(...root.searchResults.contents.brochures);
  }
  if (Array.isArray(root?.brochures?.keyword)) {
    sources.push(...root.brochures.keyword);
  }
  for (const entry of sources) {
    const content = entry?.content ?? entry;
    if (!content || typeof content !== "object") continue;
    const dates = {
      validFrom: content.validFrom || content.publishedFrom || null,
      validUntil: content.validUntil || content.publishedUntil || null
    };
    if (!dates.validFrom && !dates.validUntil) continue;
    if (content.id != null) map.set(String(content.id), dates);
    if (content.contentId != null) map.set(String(content.contentId), dates);
    if (content.legacyId != null) map.set(String(content.legacyId), dates);
  }
  return map;
}

function parseKaufdaItem(rawEntry, brochureMap, country = "DE") {
  const cc = normalizeCountry(country);
  const item = rawEntry?.content && rawEntry?.type !== "OFFER" ? rawEntry.content : rawEntry;
  if (!item || typeof item !== "object") return null;

  const publisher = String(item.publisherName ?? item.publisher?.name ?? "").trim();
  const chain = classifyChain(publisher);
  if (!isChainAllowedInCountry(chain, cc)) return null;

  const rawBrand = item.brand == null ? "" : String(item.brand).trim();
  const brand = rawBrand.toLowerCase() === "null" ? "" : rawBrand;
  const title = String(item.title ?? "").trim();
  const description = String(item.description ?? item.prices?.description ?? "")
    .replace(/\s+/g, " ")
    .trim();

  const catNames = [];
  if (Array.isArray(item.categoryPaths)) {
    for (const path of item.categoryPaths) {
      if (!Array.isArray(path)) continue;
      for (const node of path) {
        if (node?.name) catNames.push(String(node.name).trim());
      }
    }
  }
  if (Array.isArray(item.categories)) {
    for (const category of item.categories) {
      if (typeof category === "string" && category.trim()) catNames.push(category.trim());
      else if (category?.name) catNames.push(String(category.name).trim());
    }
  }

  const combined = `${brand} ${title} ${description}`;
  const wineColor = classifyWineColor(combined, catNames);
  if (!wineColor) return null;

  const mainPrice = parseNumericPrice(item.prices?.mainPrice ?? item.price);
  if (mainPrice == null || mainPrice < 0.79 || mainPrice > 199) return null;

  const detectedVol = parseBottleVolumeLiters(`${title} ${description}`);
  if (detectedVol != null && detectedVol < 0.25) return null;
  const bottleVolumeLiters = detectedVol ?? 0.75;

  const pricePerLiter =
    parsePricePerLiter(item.prices?.priceByBaseUnit) ??
    estimatePricePerLiter(mainPrice, `${title} ${description}`) ??
    mainPrice / bottleVolumeLiters;

  const parentId = item.parentContent?.id != null ? String(item.parentContent.id) : "";
  const parentLegacyId = item.parentContent?.legacyId != null ? String(item.parentContent.legacyId) : "";
  const brochureDates =
    (parentId ? brochureMap.get(parentId) : null) ??
    (parentLegacyId ? brochureMap.get(parentLegacyId) : null) ??
    null;

  const validFromMs = parseIsoInstant(item.validFrom ?? brochureDates?.validFrom);
  const validUntilMs = parseIsoInstant(item.validUntil ?? brochureDates?.validUntil);

  return {
    id: item.id != null ? `bonial-${cc.toLowerCase()}-${item.id}` : randomId("bonial"),
    country: cc,
    wineColor,
    brand,
    title: title || description,
    publisherName: formatStoreName(chain, publisher),
    chain,
    price: mainPrice,
    formattedPrice: formatEuro(mainPrice),
    pricePerLiter,
    bottleVolumeLiters,
    unitDetails: cleanUnitDescription(description, pricePerLiter, bottleVolumeLiters),
    validFrom: validFromMs != null ? new Date(validFromMs).toISOString() : null,
    validUntil: validUntilMs != null ? new Date(validUntilMs).toISOString() : null
  };
}

export function parseKaufdaSearchJSON(data, country = "DE") {
  try {
    const root = typeof data === "string" ? JSON.parse(data) : data;
    if (!root || typeof root !== "object") return { offers: [], totalResults: 0 };
    const offersRaw =
      root?.searchResults?.contents?.offers ??
      root?.offers?.main?.items ??
      (Array.isArray(root?.offers) ? root.offers : []);
    if (!Array.isArray(offersRaw)) return { offers: [], totalResults: 0 };
    const totalRaw =
      root?.searchResults?.metadata?.contentCount?.offer ??
      root?.offers?.main?.totalItems ??
      offersRaw.length;
    const totalResults = Number.isFinite(Number(totalRaw)) ? Number(totalRaw) : offersRaw.length;
    const brochureMap = extractKaufdaBrochureMap(root);
    const offers = [];
    for (const entry of offersRaw) {
      if (!entry || typeof entry !== "object") continue;
      const parsed = parseKaufdaItem(entry, brochureMap, country);
      if (parsed) offers.push(parsed);
    }
    return { offers, totalResults };
  } catch {
    return { offers: [], totalResults: 0 };
  }
}

// MARK: - JSON-LD Schema.org Product/Offer parser (IT & FR flyer portals)

function flattenJsonLdNodes(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const child of node) flattenJsonLdNodes(child, out);
    return out;
  }
  if (Array.isArray(node["@graph"])) flattenJsonLdNodes(node["@graph"], out);
  if (node["@type"] === "ItemList" && Array.isArray(node.itemListElement)) {
    for (const el of node.itemListElement) flattenJsonLdNodes(el?.item ?? el, out);
  }
  if (node["@type"] === "Product" || (Array.isArray(node["@type"]) && node["@type"].includes("Product"))) {
    out.push(node);
  }
  return out;
}

export function parseJsonLdOffers(html, country = "IT") {
  const cc = normalizeCountry(country);
  const offers = [];
  const text = String(html ?? "");
  const regex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const rawJson = match[1].trim();
    if (!rawJson) continue;
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      continue;
    }
    const products = flattenJsonLdNodes(parsed);
    for (const prod of products) {
      const name = String(prod.name ?? "").trim();
      const brand = typeof prod.brand === "string" ? prod.brand.trim() : String(prod.brand?.name ?? "").trim();
      const description = String(prod.description ?? "").replace(/\s+/g, " ").trim();
      const offerList = Array.isArray(prod.offers) ? prod.offers : prod.offers ? [prod.offers] : [];
      for (const offerNode of offerList) {
        if (!offerNode || typeof offerNode !== "object") continue;
        const price = parseNumericPrice(offerNode.price ?? offerNode.lowPrice);
        if (price == null || price < 0.79 || price > 199) continue;
        const publisher = String(
          offerNode.seller?.name ?? offerNode.offeredBy?.name ?? prod.seller?.name ?? ""
        ).trim();
        const chain = classifyChain(publisher);
        if (!isChainAllowedInCountry(chain, cc)) continue;

        const wineColor = classifyWineColor(`${brand} ${name} ${description}`);
        if (!wineColor) continue;

        const detectedVol = parseBottleVolumeLiters(`${name} ${description}`);
        if (detectedVol != null && detectedVol < 0.25) continue;
        const bottleVolumeLiters = detectedVol ?? 0.75;
        const pricePerLiter = estimatePricePerLiter(price, `${name} ${description}`) ?? price / bottleVolumeLiters;
        const validUntilMs = parseIsoInstant(offerNode.priceValidUntil ?? offerNode.validThrough);

        offers.push({
          id: `ld-${cc.toLowerCase()}-${normalizeQuery(publisher).slice(0, 12)}-${normalizeQuery(name).slice(0, 24)}-${price.toFixed(2)}`,
          country: cc,
          wineColor,
          brand,
          title: name || description,
          publisherName: formatStoreName(chain, publisher),
          chain,
          price,
          formattedPrice: formatEuro(price),
          pricePerLiter,
          bottleVolumeLiters,
          unitDetails: cleanUnitDescription(description, pricePerLiter, bottleVolumeLiters),
          validFrom: null,
          validUntil: validUntilMs != null ? new Date(validUntilMs).toISOString() : null
        });
      }
    }
  }
  return offers;
}

// MARK: - Open Food Facts Open Prices parser (Live CORS for AT, DE, FR, IT)

export function parseOpenPricesJSON(data, country = "FR") {
  try {
    const cc = normalizeCountry(country);
    const root = typeof data === "string" ? JSON.parse(data) : data;
    const items = Array.isArray(root?.items) ? root.items : [];
    const offers = [];
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      if (item.currency && String(item.currency).toUpperCase() !== "EUR") continue;

      const price = parseNumericPrice(item.price);
      if (price == null || price < 0.99 || price > 199) continue;

      const product = item.product ?? {};
      const location = item.location ?? {};
      const itemCc = location.osm_address_country_code
        ? normalizeCountry(location.osm_address_country_code)
        : cc;
      if (itemCc !== cc) continue;

      const publisher = String(location.osm_brand || location.osm_name || "").trim();
      const chain = classifyChain(publisher);
      if (!isChainAllowedInCountry(chain, cc)) continue;

      const brand = String(product.brands ?? "").split(",")[0].trim();
      const title = String(product.product_name || item.product_name || "").trim();
      if (!title && !brand) continue;

      const quantityText =
        String(product.quantity ?? "").trim() ||
        (product.product_quantity && product.product_quantity_unit
          ? `${product.product_quantity} ${product.product_quantity_unit}`
          : "");
      const tags = Array.isArray(product.categories_tags) ? product.categories_tags : [];

      const wineColor = classifyWineColor(`${brand} ${title} ${quantityText}`, tags);
      if (!wineColor) continue;

      const detectedVol = parseBottleVolumeLiters(`${title} ${quantityText}`);
      if (detectedVol != null && detectedVol < 0.25) continue;
      const bottleVolumeLiters = detectedVol ?? 0.75;
      const pricePerLiter = price / bottleVolumeLiters;

      const storeLat = parseNumericPrice(location.osm_lat);
      const storeLon = parseNumericPrice(location.osm_lon);
      const storeCity = String(location.osm_address_city ?? "").trim();
      const cleanStore = formatStoreName(chain, publisher);
      const storeAddress =
        String(location.osm_display_name ?? "").trim() ||
        [cleanStore, storeCity].filter(Boolean).join(", ");

      const discountTag =
        item.price_is_discounted && item.price_without_discount
          ? `Aktion (statt ${formatEuro(item.price_without_discount)})`
          : "";
      const unitDesc = [quantityText || "0,75 l", discountTag].filter(Boolean).join(" · ");

      offers.push({
        id: `op-${item.id ?? randomId("op")}`,
        country: cc,
        wineColor,
        brand,
        title: title || brand,
        publisherName: cleanStore,
        chain,
        price,
        formattedPrice: formatEuro(price),
        pricePerLiter,
        bottleVolumeLiters,
        unitDetails: cleanUnitDescription(unitDesc, pricePerLiter, bottleVolumeLiters),
        validFrom: null,
        validUntil: null,
        storeLatitude: storeLat,
        storeLongitude: storeLon,
        storeNameHint: cleanStore,
        storeAddressHint: storeAddress,
        isDiscounted: Boolean(item.price_is_discounted),
        observedDate: item.date || null
      });
    }
    return offers;
  } catch {
    return [];
  }
}

// MARK: - Postal codes & hubs

const CITY_POSTAL_CODES = {
  AT: {
    wien: "1010", vienna: "1010", graz: "8010", linz: "4020", salzburg: "5020",
    innsbruck: "6020", klagenfurt: "9020", villach: "9500", wels: "4600",
    "st. poelten": "3100", dornbirn: "6850", bregenz: "6900", eisenstadt: "7000",
    krems: "3500", baden: "2500", feldkirch: "6800", kufstein: "6330", rust: "7071", leibnitz: "8430"
  },
  DE: {
    berlin: "10115", hamburg: "20095", muenchen: "80331", munich: "80331",
    koeln: "50667", cologne: "50667", frankfurt: "60311", stuttgart: "70173",
    duesseldorf: "40213", leipzig: "04109", dortmund: "44135", bremen: "28195",
    dresden: "01067", hannover: "30159", nuernberg: "90402", freiburg: "79098",
    karlsruhe: "76133", mainz: "55116", wuerzburg: "97070", trier: "54290",
    neustadt: "67433", konstanz: "78462", kiel: "24103", rostock: "18055"
  },
  FR: {
    paris: "75001", lyon: "69001", marseille: "13001", toulouse: "31000",
    bordeaux: "33000", nantes: "44000", strasbourg: "67000", lille: "59000",
    nice: "06000", rennes: "35000", montpellier: "34000", dijon: "21000",
    colmar: "68000", beaune: "21200", mulhouse: "68100", reims: "51100", avignon: "84000"
  },
  IT: {
    milano: "20121", mailand: "20121", roma: "00184", rom: "00184",
    napoli: "80134", torino: "10121", bologna: "40121", firenze: "50122",
    florenz: "50122", venezia: "30121", venedig: "30121", verona: "37121",
    bolzano: "39100", bozen: "39100", merano: "39012", meran: "39012",
    trento: "38122", alba: "12051", siena: "53100", bari: "70121",
    palermo: "90133", genova: "16121", trieste: "34121"
  }
};

export function fallbackPostalCode(city, country = "AT") {
  const cc = normalizeCountry(country);
  const table = CITY_POSTAL_CODES[cc] ?? {};
  const normalized = normalizeQuery(city);
  if (table[normalized]) return table[normalized];
  for (const [key, zip] of Object.entries(table)) {
    if (normalized.includes(key)) return zip;
  }
  return COUNTRY_META[cc].defaultPostalCode;
}

export function resolvedPostalCode(postalCode, city, country = "AT") {
  const cc = normalizeCountry(country);
  const trimmed = String(postalCode ?? "").trim();
  const pattern = cc === "AT" ? /^\d{4}$/ : /^\d{5}$/;
  if (pattern.test(trimmed)) return trimmed;
  return fallbackPostalCode(city, cc);
}

function haversineMetersLocal(lat1, lon1, lat2, lon2) {
  const earthRadius = 6_371_000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return earthRadius * 2 * Math.asin(Math.sqrt(a));
}

/**
 * Re-sanitizes an offer (e.g. from static snapshot or localStorage cache) so
 * sparkling wine, rosé, or foreign chains can never slip through.
 */
export function sanitizeOfferForCountry(raw, country) {
  if (!raw || typeof raw !== "object") return null;
  const cc = normalizeCountry(country || raw.country);
  const chain = raw.chain || classifyChain(raw.publisherName);
  if (!isChainAllowedInCountry(chain, cc)) return null;

  const text = `${raw.brand ?? ""} ${raw.title ?? ""} ${raw.unitDetails ?? ""}`;
  if (isExcludedWineText(text)) return null;

  const reclassified = classifyWineColor(text);
  const wineColor = reclassified ?? (["red", "white", "mixed"].includes(raw.wineColor) ? raw.wineColor : null);
  if (!wineColor) return null;

  const vol = raw.bottleVolumeLiters ?? parseBottleVolumeLiters(text);
  if (vol != null && vol < 0.25) return null;

  return {
    ...raw,
    country: cc,
    chain,
    wineColor,
    publisherName: formatStoreName(chain, raw.publisherName)
  };
}

/** Selects non-expired, country-valid offers from a static regional hub snapshot (`data/<cc>-offers.json`). */
export function selectStaticHubOffers(snapshot, latitude, longitude, now = Date.now(), countryOverride = null) {
  if (!snapshot || !Array.isArray(snapshot.offers)) return [];
  const cc = normalizeCountry(countryOverride || snapshot.country || "AT");
  const hubs = Array.isArray(snapshot.hubs) ? snapshot.hubs : [];

  let selectedHubs = null;
  if (hubs.length > 0 && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const distances = hubs.map((hub, index) => ({
      index,
      distance: haversineMetersLocal(latitude, longitude, Number(hub.lat), Number(hub.lon))
    }));
    distances.sort((a, b) => a.distance - b.distance);
    selectedHubs = new Set(distances.filter((d) => d.distance <= 180_000).map((d) => d.index));
    if (selectedHubs.size === 0 && distances.length > 0) {
      selectedHubs.add(distances[0].index);
    }
  }

  const result = [];
  for (const raw of snapshot.offers) {
    if (!raw || typeof raw !== "object") continue;
    if (selectedHubs && Array.isArray(raw.hubs) && raw.hubs.length > 0) {
      if (!raw.hubs.some((idx) => selectedHubs.has(idx))) continue;
    }
    if (raw.validUntil) {
      const ms = Date.parse(raw.validUntil);
      if (!Number.isNaN(ms) && ms < now) continue;
    }
    const { hubs: _hubs, ...rest } = raw;
    const clean = sanitizeOfferForCountry(rest, cc);
    if (clean) result.push(clean);
  }
  return result;
}

// MARK: - Live fetching & deduplication

export const MARKTGURU_WINE_TERMS = Object.freeze([
  "Rotwein",
  "Weißwein",
  "Grüner Veltliner",
  "Zweigelt",
  "Primitivo",
  "Riesling"
]);

export const DE_KAUFDA_WINE_TERMS = Object.freeze([
  "Rotwein",
  "Weißwein",
  "Primitivo",
  "Riesling",
  "Grauburgunder",
  "Merlot"
]);

export const FR_WINE_TERMS = Object.freeze([
  "vin rouge",
  "vin blanc",
  "bordeaux",
  "bourgogne",
  "côtes du rhône",
  "chablis"
]);

export const IT_WINE_TERMS = Object.freeze([
  "vino rosso",
  "vino bianco",
  "chianti",
  "primitivo",
  "montepulciano",
  "pinot grigio"
]);

let kaufdaProxyStatus = null;

export function resetKaufdaProxyCache() {
  kaufdaProxyStatus = null;
}

async function fetchMarktguruTerm(fetchImpl, term, zipCode, credentials, country) {
  const params = new URLSearchParams({
    as: "web",
    q: term,
    zipCode,
    limit: "100",
    offset: "0"
  });
  const url = `https://${credentials.host}/api/v1/offers/search?${params.toString()}`;
  try {
    const response = await fetchImpl(url, {
      cache: "no-store",
      headers: {
        "X-ApiKey": credentials.apiKey,
        "X-ClientKey": credentials.clientKey,
        Accept: "application/json",
        "Accept-Language": COUNTRY_META[country].acceptLanguage
      }
    });
    if (!response || !response.ok) return [];
    const body = await response.json();
    return parseMarktguruSearchJSON(body, country).offers;
  } catch {
    return [];
  }
}

async function fetchStaticSnapshot(fetchImpl, country, latitude, longitude) {
  if (typeof document === "undefined") return [];
  const cc = normalizeCountry(country).toLowerCase();
  try {
    const url = new URL(`data/${cc}-offers.json`, document.baseURI);
    const response = await fetchImpl(url.toString(), {
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!response || !response.ok) return [];
    const snapshot = await response.json();
    return selectStaticHubOffers(snapshot, latitude, longitude, Date.now(), country);
  } catch {
    return [];
  }
}

async function fetchOpenPricesLive(fetchImpl, country, latitude, longitude) {
  const cc = normalizeCountry(country);
  const queries = [];
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const nearby = new URLSearchParams({
      product__categories_tags__contains: "en:wines",
      lat: String(latitude),
      lon: String(longitude),
      radius_km: "60",
      currency: "EUR",
      order_by: "-date",
      size: "60"
    });
    queries.push(`https://prices.openfoodfacts.org/api/v1/prices?${nearby.toString()}`);
  }
  const byCountry = new URLSearchParams({
    product__categories_tags__contains: "en:wines",
    location__osm_address_country_code: cc,
    currency: "EUR",
    order_by: "-date",
    size: "60"
  });
  queries.push(`https://prices.openfoodfacts.org/api/v1/prices?${byCountry.toString()}`);

  const batches = await Promise.all(
    queries.map(async (url) => {
      try {
        const response = await fetchImpl(url, {
          cache: "no-store",
          headers: { Accept: "application/json" }
        });
        if (!response || !response.ok) return [];
        const data = await response.json();
        return parseOpenPricesJSON(data, cc);
      } catch {
        return [];
      }
    })
  );
  return batches.flat();
}

async function fetchKaufdaViaLocalProxy(fetchImpl, lat, lon, favoriteQuery = "") {
  if (typeof document === "undefined" || kaufdaProxyStatus === "unavailable") return [];
  const trimmedQuery = String(favoriteQuery ?? "").trim();
  const terms = trimmedQuery ? [trimmedQuery] : DE_KAUFDA_WINE_TERMS;
  try {
    const buildUrl = (term) => {
      const url = new URL("api/kaufda", document.baseURI);
      url.searchParams.set("q", term);
      url.searchParams.set("lat", String(lat));
      url.searchParams.set("lon", String(lon));
      url.searchParams.set("limit", "80");
      url.searchParams.set("offset", "0");
      return url.toString();
    };
    const first = await fetchImpl(buildUrl(terms[0]), { cache: "no-store", headers: { Accept: "application/json" } });
    if (!first || [403, 404, 405, 501].includes(first.status)) {
      kaufdaProxyStatus = "unavailable";
      return [];
    }
    if (!first.ok) return [];
    kaufdaProxyStatus = "available";
    const firstOffers = parseKaufdaSearchJSON(await first.json(), "DE").offers;
    const rest = await Promise.all(
      terms.slice(1).map(async (term) => {
        try {
          const res = await fetchImpl(buildUrl(term), { cache: "no-store", headers: { Accept: "application/json" } });
          if (!res || !res.ok) return [];
          return parseKaufdaSearchJSON(await res.json(), "DE").offers;
        } catch {
          return [];
        }
      })
    );
    return [...firstOffers, ...rest.flat()];
  } catch {
    return [];
  }
}

export function deduplicateOffers(allOffers) {
  const seenIds = new Set();
  const byKey = new Map();
  const deduplicated = [];

  for (const offer of allOffers) {
    if (!offer || typeof offer !== "object") continue;
    if (seenIds.has(offer.id)) continue;
    seenIds.add(offer.id);

    const retailerKey = offer.chain ?? String(offer.publisherName ?? "").toLowerCase().trim();
    const nameKey = normalizeQuery(offerDisplayName(offer)).replace(/['’‘`]/g, "");
    const key = [retailerKey, nameKey, Number(offer.price).toFixed(2)].join("|");
    const existing = byKey.get(key);
    if (!existing) {
      const entry = { ...offer };
      byKey.set(key, entry);
      deduplicated.push(entry);
    } else {
      if (existing.pricePerLiter == null && offer.pricePerLiter != null) {
        existing.pricePerLiter = offer.pricePerLiter;
      }
      if (offer.unitDetails && (!existing.unitDetails || offer.unitDetails.length > existing.unitDetails.length)) {
        existing.unitDetails = offer.unitDetails;
      }
      if (!existing.validUntil && offer.validUntil) existing.validUntil = offer.validUntil;
      if (!existing.brand && offer.brand) existing.brand = offer.brand;
      if (existing.wineColor === "mixed" && (offer.wineColor === "red" || offer.wineColor === "white")) {
        existing.wineColor = offer.wineColor;
      }
    }
  }
  return deduplicated;
}

/**
 * Concurrently fetches wine offers for AT, DE, FR or IT from live CORS APIs
 * and static regional snapshots (`data/<cc>-offers.json`).
 */
export async function fetchLiveOffers({
  city = "",
  postalCode = "",
  country = "AT",
  favoriteQuery = "",
  latitude = null,
  longitude = null,
  fetchImpl = fetch
} = {}) {
  const cc = normalizeCountry(country);
  const meta = COUNTRY_META[cc];
  const lat = Number.isFinite(latitude) ? latitude : meta.defaultLat;
  const lon = Number.isFinite(longitude) ? longitude : meta.defaultLon;
  const zip = resolvedPostalCode(postalCode, city, cc);
  const trimmedQuery = String(favoriteQuery ?? "").trim();

  const tasks = [
    fetchStaticSnapshot(fetchImpl, cc, lat, lon).catch(() => []),
    fetchOpenPricesLive(fetchImpl, cc, lat, lon).catch(() => [])
  ];

  if (cc === "AT" || cc === "DE") {
    const terms = trimmedQuery ? [trimmedQuery] : [...MARKTGURU_WINE_TERMS];
    tasks.push(
      (async () => {
        const creds = await getMarktguruCredentials(fetchImpl, cc);
        if (!creds) return [];
        const batches = await Promise.all(
          terms.map((term) => fetchMarktguruTerm(fetchImpl, term, zip, creds, cc))
        );
        return batches.flat();
      })().catch(() => [])
    );
  }

  if (cc === "DE") {
    tasks.push(fetchKaufdaViaLocalProxy(fetchImpl, lat, lon, trimmedQuery).catch(() => []));
  }

  const results = await Promise.all(tasks);
  const deduplicated = deduplicateOffers(results.flat());
  return trimmedQuery
    ? deduplicated.filter((offer) => dealMatchesQuery(offer, trimmedQuery))
    : deduplicated;
}

// MARK: - Curated varieties & favorites

export const SUGGESTED_VARIETIES = Object.freeze({
  red: Object.freeze([
    "Zweigelt", "Blaufränkisch", "Primitivo", "Merlot", "Cabernet Sauvignon",
    "Chianti", "Montepulciano", "Spätburgunder", "Pinot Noir", "Syrah",
    "Bordeaux", "Côtes du Rhône", "Rioja", "Barbera", "Lagrein", "Nero d’Avola"
  ]),
  white: Object.freeze([
    "Grüner Veltliner", "Riesling", "Chardonnay", "Sauvignon Blanc",
    "Pinot Grigio", "Grauburgunder", "Weißburgunder", "Gemischter Satz",
    "Welschriesling", "Gelber Muskateller", "Lugana", "Vermentino", "Soave",
    "Chablis", "Sancerre", "Gewürztraminer", "Silvaner"
  ])
});

export function dealMatchesQuery(deal, query) {
  const needle = normalizeQuery(query);
  if (!needle) return false;
  const haystack = normalizeQuery(`${deal?.brand ?? ""} ${deal?.wineName ?? ""} ${deal?.title ?? ""}`);
  return new RegExp(`(^|[^a-z0-9])${escapeRegex(needle)}`).test(haystack);
}

export function collectAvailableVarieties(deals = [], wineColor = "red") {
  const suggested = SUGGESTED_VARIETIES[normalizeWineColor(wineColor)] ?? [];
  const counts = new Map();
  const displayNames = new Map();

  for (const name of suggested) {
    const key = normalizeQuery(name);
    displayNames.set(key, name);
    counts.set(key, 0);
  }

  for (const deal of deals) {
    const haystack = normalizeQuery(`${deal?.brand ?? ""} ${deal?.wineName ?? ""}`);
    for (const key of displayNames.keys()) {
      if (haystack.includes(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }

  return [...displayNames.entries()].map(([key, name]) => ({
    name,
    key,
    count: counts.get(key) ?? 0
  }));
}

// MARK: - Store matching & sorting

function comparePrice(a, b) {
  return Math.round(a * 100) - Math.round(b * 100);
}

export function isCheaperThan(deal, reference, sortMode = "unit") {
  if (!deal || !reference) return false;
  if (sortMode === "liter") {
    if (deal.pricePerLiter == null || reference.pricePerLiter == null) return false;
    return comparePrice(deal.pricePerLiter, reference.pricePerLiter) < 0;
  }
  return comparePrice(deal.price, reference.price) < 0;
}

export function sortDeals(deals, sortMode = "unit", favoriteQuery = "") {
  const trimmedFav = String(favoriteQuery ?? "").trim();
  const filtered = trimmedFav ? deals.filter((deal) => dealMatchesQuery(deal, trimmedFav)) : deals;
  return [...filtered].sort((a, b) => {
    if (sortMode === "liter") {
      const aL = a.pricePerLiter ?? Number.POSITIVE_INFINITY;
      const bL = b.pricePerLiter ?? Number.POSITIVE_INFINITY;
      const diffL = comparePrice(aL, bL);
      if (diffL !== 0) return diffL;
    }
    const diffPrice = comparePrice(a.price, b.price);
    if (diffPrice !== 0) return diffPrice;
    const aDist = a.distanceMeters ?? Number.POSITIVE_INFINITY;
    const bDist = b.distanceMeters ?? Number.POSITIVE_INFINITY;
    return aDist - bDist;
  });
}

export function fallbackAddress(chain, cityName = "") {
  const trimmedCity = String(cityName ?? "").trim();
  if (chain) {
    const name = chainDisplayName(chain);
    return trimmedCity ? `Filialangebot – ${name} (${trimmedCity})` : `Filialangebot – ${name}`;
  }
  return trimmedCity ? `Aktuelles Angebot (${trimmedCity})` : "Aktuelles Prospekt-Angebot";
}

function formatValidFromPrefix(validFrom, now) {
  if (!validFrom) return "";
  const fromMs = parseIsoInstant(validFrom);
  if (fromMs == null || fromMs <= now) return "";
  try {
    const formatted = new Intl.DateTimeFormat("de-DE", {
      day: "2-digit",
      month: "2-digit"
    }).format(new Date(fromMs));
    return `ab ${formatted.endsWith(".") ? formatted : `${formatted}.`}`;
  } catch {
    return "";
  }
}

/**
 * Matches country-validated wine offers to the nearest real physical store for each chain.
 */
export function matchOffers(
  offers,
  nearbyStores = [],
  sortMode = "unit",
  cityName = "",
  favoriteQuery = "",
  userCoords = null,
  country = null
) {
  const now = Date.now();
  const matched = [];

  for (const rawOffer of offers) {
    if (!rawOffer) continue;
    if (rawOffer.validUntil) {
      const ms = Date.parse(rawOffer.validUntil);
      if (!Number.isNaN(ms) && ms < now) continue;
    }
    const offer = sanitizeOfferForCountry(rawOffer, country || rawOffer.country);
    if (!offer) continue;

    const chain = offer.chain;
    const prefix = formatValidFromPrefix(offer.validFrom, now);
    const unitDetails = prefix
      ? offer.unitDetails
        ? `${prefix} · ${offer.unitDetails}`
        : prefix
      : offer.unitDetails || "";

    const matchingStores = nearbyStores.filter(
      (store) => store.chain != null && store.chain === chain
    );

    if (matchingStores.length > 0) {
      const nearest = matchingStores.reduce((best, store) =>
        store.distanceMeters < best.distanceMeters ? store : best
      );
      matched.push({
        id: `${offer.id}-${nearest.id}`,
        country: offer.country,
        wineColor: offer.wineColor,
        brand: offer.brand,
        wineName: offerDisplayName(offer),
        price: offer.price,
        formattedPrice: offer.formattedPrice || formatEuro(offer.price),
        pricePerLiter: offer.pricePerLiter,
        unitDetails,
        storeName: formatStoreName(chain, nearest.name),
        storeAddress: nearest.address,
        distanceMeters: nearest.distanceMeters,
        storeLatitude: nearest.latitude,
        storeLongitude: nearest.longitude,
        validUntil: offer.validUntil
      });
    } else if (
      Number.isFinite(offer.storeLatitude) &&
      Number.isFinite(offer.storeLongitude) &&
      userCoords &&
      Number.isFinite(userCoords.latitude) &&
      Number.isFinite(userCoords.longitude)
    ) {
      const dist = haversineMetersLocal(
        userCoords.latitude,
        userCoords.longitude,
        offer.storeLatitude,
        offer.storeLongitude
      );
      const cleanName = formatStoreName(chain, offer.storeNameHint || offer.publisherName);
      if (dist <= 30_000) {
        matched.push({
          id: offer.id,
          country: offer.country,
          wineColor: offer.wineColor,
          brand: offer.brand,
          wineName: offerDisplayName(offer),
          price: offer.price,
          formattedPrice: offer.formattedPrice || formatEuro(offer.price),
          pricePerLiter: offer.pricePerLiter,
          unitDetails,
          storeName: cleanName,
          storeAddress: offer.storeAddressHint || fallbackAddress(chain, cityName),
          distanceMeters: dist,
          storeLatitude: offer.storeLatitude,
          storeLongitude: offer.storeLongitude,
          validUntil: offer.validUntil
        });
        continue;
      }
      matched.push({
        id: offer.id,
        country: offer.country,
        wineColor: offer.wineColor,
        brand: offer.brand,
        wineName: offerDisplayName(offer),
        price: offer.price,
        formattedPrice: offer.formattedPrice || formatEuro(offer.price),
        pricePerLiter: offer.pricePerLiter,
        unitDetails,
        storeName: cleanName,
        storeAddress: fallbackAddress(chain, cityName),
        distanceMeters: null,
        storeLatitude: null,
        storeLongitude: null,
        validUntil: offer.validUntil
      });
    } else {
      matched.push({
        id: offer.id,
        country: offer.country,
        wineColor: offer.wineColor,
        brand: offer.brand,
        wineName: offerDisplayName(offer),
        price: offer.price,
        formattedPrice: offer.formattedPrice || formatEuro(offer.price),
        pricePerLiter: offer.pricePerLiter,
        unitDetails,
        storeName: formatStoreName(chain, offer.publisherName),
        storeAddress: fallbackAddress(chain, cityName),
        distanceMeters: null,
        storeLatitude: null,
        storeLongitude: null,
        validUntil: offer.validUntil
      });
    }
  }

  return sortDeals(matched, sortMode, favoriteQuery);
}
