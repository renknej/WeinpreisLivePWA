import test from "node:test";
import assert from "node:assert/strict";

import {
  classifyChain,
  classifyWineColor,
  dealMatchesQuery,
  estimatePricePerLiter,
  fetchLiveOffers,
  filterOffersByWineColor,
  formatStoreName,
  isChainAllowedInCountry,
  matchOffers,
  NoOffersFoundError,
  offerDisplayName,
  parseBottleVolumeLiters,
  parseJsonLdOffers,
  parseKaufdaSearchJSON,
  parseMarktguruSearchJSON,
  parseOpenPricesJSON,
  resetCredentialCache,
  selectStaticHubOffers,
  sortDeals
} from "../js/wine-service.js";

test("word-boundary wine filter rejects Sekt, sparkling, spritzer, rosé, and non-wine items", () => {
  assert.equal(classifyWineColor("Schweinebraten vom Schopf"), null);
  assert.equal(classifyWineColor("Bio Weinessig Rot 500 ml"), null);
  assert.equal(classifyWineColor("Kernlose Weintrauben rot 500 g"), null);
  assert.equal(classifyWineColor("Kristall Weingläser 6er Set"), null);
  assert.equal(classifyWineColor("Haribo Weingummi 200 g"), null);
  assert.equal(classifyWineColor("Alkoholfreier Rotwein 0,0%"), null);
  // Sparkling wines, Sekt, Prosecco, Hugo, Spritzer & Rosé MUST be rejected even if they name a grape
  assert.equal(classifyWineColor("Fürst von Metternich Riesling Sekt 0,2 l"), null);
  assert.equal(classifyWineColor("Fürst von Metternich Sekt Chardonnay"), null);
  assert.equal(classifyWineColor("Rotkäppchen Trocken 0,75 l"), null);
  assert.equal(classifyWineColor("OPERA Vin mousseux blanc de blanc 0,75 l"), null);
  assert.equal(classifyWineColor("Allini Hugo Versch. Sorten"), null);
  assert.equal(classifyWineColor("Weißweinspritzer 0,75 l"), null);
  assert.equal(classifyWineColor("BARONNE Syrah rosé 0,75 l"), null);
  assert.equal(classifyWineColor("Spätburgunder Weißherbst 0,75 l"), null);
  assert.equal(classifyWineColor("Prosecco DOC Extra Dry"), null);
  assert.equal(classifyWineColor("Côtes de Provence Rosé"), null);
});

test("classifyWineColor detects Red, White and Mixed wines accurately across DE, AT, FR and IT", () => {
  // Red wines
  assert.equal(classifyWineColor("Domäne Wachau Blauer Zweigelt 0,75 l"), "red");
  assert.equal(classifyWineColor("Doppio Passo Primitivo Salento IGT"), "red");
  assert.equal(classifyWineColor("Château Bordeaux Supérieur Vin Rouge 75 cl"), "red");
  assert.equal(classifyWineColor("Chianti Classico DOCG Vino Rosso"), "red");
  assert.equal(classifyWineColor("Baden Spätburgunder trocken"), "red");
  // Cabernet Sauvignon must NEVER become "mixed" (white) because of "sauvignon"
  assert.equal(classifyWineColor("Roche Mazet Cabernet Sauvignon 75 cl"), "red");

  // White wines
  assert.equal(classifyWineColor("Winzer Krems Grüner Veltliner DAC 0,75 l"), "white");
  assert.equal(classifyWineColor("Wegenstein Gemischter Satz 0,75 l"), "white");
  assert.equal(classifyWineColor("Chablis AOP Vin Blanc 75 cl"), "white");
  assert.equal(classifyWineColor("Lugana DOC Vino Bianco"), "white");
  assert.equal(classifyWineColor("Vermentino di Sardegna DOC"), "white");
  assert.equal(classifyWineColor("Mosel Riesling trocken"), "white");

  // Dual marktguru categories ["Rotwein", "Weißwein"] must NOT override clear product text
  assert.equal(classifyWineColor("3Mädlhaus Chardonnay 0,75 l", ["Rotwein", "Weißwein"]), "white");
  assert.equal(
    classifyWineColor("Weingut Scheiblhofer Zweigelt Selection", ["Rotwein", "Weißwein"]),
    "red"
  );

  // Mixed assortment
  assert.equal(classifyWineColor("Winzer Krems Rot- oder Weißwein je 0,75 l"), "mixed");
  assert.equal(classifyWineColor("Qualitätswein versch. Sorten 0,75 l"), "mixed");

  // Category tags from Open Food Facts
  assert.equal(classifyWineColor("Cuvée Prestige", ["en:red-wines"]), "red");
  assert.equal(classifyWineColor("Cuvée Prestige", ["en:white-wines"]), "white");
  assert.equal(classifyWineColor("Cuvée Prestige", ["en:rose-wines"]), null);
});

test("filterOffersByWineColor keeps matching color and mixed assortments", () => {
  const offers = [
    { id: "1", wineColor: "red" },
    { id: "2", wineColor: "white" },
    { id: "3", wineColor: "mixed" }
  ];
  assert.deepEqual(
    filterOffersByWineColor(offers, "red").map((o) => o.id),
    ["1", "3"]
  );
  assert.deepEqual(
    filterOffersByWineColor(offers, "white").map((o) => o.id),
    ["2", "3"]
  );
});

test("chain classification and country validation reject Kaufland in AT, Bayern in DE, and B2B wholesale", () => {
  assert.equal(classifyChain("BILLA PLUS"), "BILLA_PLUS");
  assert.equal(classifyChain("HOFER"), "HOFER");
  assert.equal(classifyChain("MPREIS"), "MPREIS");
  assert.equal(classifyChain("Maximarkt"), "MAXIMARKT");
  assert.equal(classifyChain("Sutterlüty"), "SUTTERLUETY");
  assert.equal(classifyChain("Wein & Co"), "WEIN_UND_CO");
  assert.equal(classifyChain("REWE"), "REWE");
  assert.equal(classifyChain("E center"), "EDEKA");
  assert.equal(classifyChain("Jacques’ Wein-Depot"), "JACQUES");
  assert.equal(classifyChain("Carrefour Market"), "CARREFOUR");
  assert.equal(classifyChain("E.Leclerc"), "LECLERC");
  assert.equal(classifyChain("Intermarché Super"), "INTERMARCHE");
  assert.equal(classifyChain("Nicolas"), "NICOLAS");
  assert.equal(classifyChain("Conad Superstore"), "CONAD");
  assert.equal(classifyChain("Esselunga"), "ESSELUNGA");
  assert.equal(classifyChain("Ipercoop"), "COOP");
  assert.equal(classifyChain("Eurospin"), "EUROSPIN");
  assert.equal(classifyChain("Signorvino"), "SIGNORVINO");

  // B2B wholesale & non-shop names rejected
  assert.equal(classifyChain("METRO"), null);
  assert.equal(classifyChain("Transgourmet"), null);
  assert.equal(classifyChain("Bayern"), null);

  // Country-specific shop validation
  assert.equal(isChainAllowedInCountry("KAUFLAND", "AT"), false);
  assert.equal(isChainAllowedInCountry("KAUFLAND", "DE"), true);
  assert.equal(isChainAllowedInCountry("REWE", "AT"), false);
  assert.equal(isChainAllowedInCountry("BILLA", "AT"), true);
  assert.equal(isChainAllowedInCountry("MPREIS", "AT"), true);

  // Clean store display names
  assert.equal(formatStoreName("SPAR", "spar"), "SPAR");
  assert.equal(formatStoreName("CARREFOUR", "carrefour market strasbourg"), "Carrefour Market");
  assert.equal(formatStoreName("ADEG", "ADEG Nahversorger"), "ADEG");
});

test("bottle volume and price per liter parsing handles 0,75 l, 75 cl, 1,5 l and 6x0,75 l", () => {
  assert.equal(parseBottleVolumeLiters("0,75 l Flasche"), 0.75);
  assert.equal(parseBottleVolumeLiters("75 cl"), 0.75);
  assert.equal(parseBottleVolumeLiters("750 ml"), 0.75);
  assert.equal(parseBottleVolumeLiters("1,5 l Magnum"), 1.5);
  assert.equal(parseBottleVolumeLiters("6 x 0,75 l Karton"), 4.5);

  assert.ok(Math.abs(estimatePricePerLiter(5.99, "0,75 l Flasche") - 7.9866) < 0.01);
  assert.ok(Math.abs(estimatePricePerLiter(27.0, "6 x 0,75 l") - 6.0) < 0.01);
});

test("parsers handle marktguru, kaufDA, JSON-LD and Open Prices payloads", () => {
  const mg = parseMarktguruSearchJSON(
    {
      totalResults: 2,
      results: [
        {
          id: 101,
          price: 4.49,
          brand: { name: "Winzer Krems" },
          product: { name: "Grüner Veltliner" },
          description: "0,75 l Flasche",
          advertisers: [{ name: "BILLA" }],
          categories: [{ name: "Weißwein" }]
        },
        {
          id: 102,
          price: 5.99,
          brand: { name: "Hofstädter" },
          product: { name: "Schweinebraten" },
          description: "1 kg",
          advertisers: [{ name: "BILLA" }]
        }
      ]
    },
    "AT"
  );
  assert.equal(mg.offers.length, 1);
  assert.equal(mg.offers[0].wineColor, "white");
  assert.equal(mg.offers[0].chain, "BILLA");

  const kd = parseKaufdaSearchJSON(
    {
      searchResults: {
        contents: {
          offers: [
            {
              id: "kd1",
              publisherName: "REWE",
              brand: "Doppio Passo",
              title: "Primitivo Salento IGT",
              description: "0,75 l",
              prices: { mainPrice: 5.99 }
            }
          ]
        }
      }
    },
    "DE"
  );
  assert.equal(kd.offers.length, 1);
  assert.equal(kd.offers[0].wineColor, "red");
  assert.equal(kd.offers[0].chain, "REWE");

  const html = `
    <html><body>
      <script type="application/ld+json">
      {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": "Chianti Classico DOCG 75 cl",
        "brand": { "@type": "Brand", "name": "Ruffino" },
        "offers": {
          "@type": "Offer",
          "price": "6.49",
          "seller": { "@type": "Organization", "name": "Conad" }
        }
      }
      </script>
    </body></html>`;
  const ld = parseJsonLdOffers(html, "IT");
  assert.equal(ld.length, 1);
  assert.equal(ld[0].wineColor, "red");
  assert.equal(ld[0].chain, "CONAD");

  const op = parseOpenPricesJSON(
    {
      items: [
        {
          id: 9001,
          price: 4.85,
          currency: "EUR",
          price_is_discounted: true,
          price_without_discount: 6.2,
          date: "2026-12-20",
          product: {
            product_name: "Bordeaux Supérieur",
            brands: "Château Test",
            quantity: "75 cl",
            categories_tags: ["en:wines", "en:red-wines"]
          },
          location: {
            osm_brand: "Carrefour",
            osm_name: "Carrefour",
            osm_address_city: "Strasbourg",
            osm_address_country_code: "FR",
            osm_lat: "48.5839",
            osm_lon: "7.7455"
          }
        }
      ]
    },
    "FR"
  );
  assert.equal(op.length, 1);
  assert.equal(op[0].wineColor, "red");
  assert.equal(op[0].chain, "CARREFOUR");
  assert.equal(op[0].storeLatitude, 48.5839);
});

test("selectStaticHubOffers filters by nearest hubs, drops expired deals, Sekt, and foreign chains", () => {
  const snapshot = {
    country: "FR",
    hubs: [
      { name: "Paris", lat: 48.8566, lon: 2.3522 },
      { name: "Nice", lat: 43.7102, lon: 7.262 }
    ],
    offers: [
      {
        id: "paris-active",
        country: "FR",
        wineColor: "red",
        title: "Bordeaux Supérieur Vin Rouge",
        publisherName: "Carrefour",
        chain: "CARREFOUR",
        price: 4.0,
        hubs: [0],
        validUntil: "2099-01-01T00:00:00Z"
      },
      {
        id: "paris-mousseux",
        country: "FR",
        wineColor: "white",
        title: "OPERA Vin mousseux blanc de blanc",
        publisherName: "Carrefour",
        chain: "CARREFOUR",
        price: 2.29,
        hubs: [0],
        validUntil: "2099-01-01T00:00:00Z"
      },
      {
        id: "paris-foreign",
        country: "FR",
        wineColor: "red",
        title: "Zweigelt Rotwein",
        publisherName: "BILLA",
        chain: "BILLA",
        price: 3.0,
        hubs: [0],
        validUntil: "2099-01-01T00:00:00Z"
      },
      {
        id: "nice-active",
        country: "FR",
        wineColor: "white",
        title: "Chablis Vin Blanc",
        publisherName: "Carrefour",
        chain: "CARREFOUR",
        price: 3.5,
        hubs: [1],
        validUntil: "2099-01-01T00:00:00Z"
      },
      {
        id: "paris-expired",
        country: "FR",
        wineColor: "red",
        title: "Merlot Vin Rouge",
        publisherName: "Carrefour",
        chain: "CARREFOUR",
        price: 2.0,
        hubs: [0],
        validUntil: "2020-01-01T00:00:00Z"
      }
    ]
  };
  const nearParis = selectStaticHubOffers(snapshot, 48.86, 2.35, Date.parse("2026-12-26T12:00:00Z"));
  assert.deepEqual(
    nearParis.map((o) => o.id),
    ["paris-active"]
  );
});

test("matchOffers attaches nearest physical store and sorts by price", () => {
  const offers = [
    {
      id: "o1",
      country: "AT",
      wineColor: "red",
      brand: "Lenz Moser",
      title: "Zweigelt",
      publisherName: "BILLA",
      chain: "BILLA",
      price: 4.99,
      formattedPrice: "4,99 €",
      pricePerLiter: 6.65
    },
    {
      id: "o2",
      country: "AT",
      wineColor: "red",
      brand: "Burgenland",
      title: "Blaufränkisch",
      publisherName: "HOFER",
      chain: "HOFER",
      price: 3.49,
      formattedPrice: "3,49 €",
      pricePerLiter: 4.65
    }
  ];
  const stores = [
    { id: "s1", name: "BILLA", address: "Wollzeile 10, 1010 Wien", latitude: 48.208, longitude: 16.376, distanceMeters: 220, chain: "BILLA" },
    { id: "s2", name: "HOFER", address: "Favoritenstraße 5, 1040 Wien", latitude: 48.195, longitude: 16.371, distanceMeters: 900, chain: "HOFER" }
  ];
  const deals = matchOffers(offers, stores, "unit", "Wien");
  assert.equal(deals[0].storeName, "HOFER");
  assert.equal(deals[0].distanceMeters, 900);
  assert.equal(deals[1].storeName, "BILLA");
  assert.equal(deals[1].distanceMeters, 220);
});

test("offerDisplayName avoids duplicating brand names for cleaner mobile titles", () => {
  assert.equal(
    offerDisplayName({ brand: "Mario Collina", title: "Mario Collina Pinot Grigio" }),
    "Mario Collina Pinot Grigio"
  );
  assert.equal(
    offerDisplayName({ brand: "Müller-Thurgau", title: "Pfalz Müller-Thurgau Weißwein" }),
    "Pfalz Müller-Thurgau Weißwein"
  );
  assert.equal(offerDisplayName({ brand: "Domäne Wachau", title: "Zweigelt" }), "Domäne Wachau Zweigelt");
});

test("matchOffers and sortDeals exclusively return offers matching favoriteQuery and omit cheaper alternatives", () => {
  const offers = [
    {
      id: "o1",
      country: "AT",
      wineColor: "red",
      brand: "Weingut A",
      title: "Blaufränkisch Klassik",
      publisherName: "HOFER",
      chain: "HOFER",
      price: 2.99,
      formattedPrice: "2,99 €",
      pricePerLiter: 3.99
    },
    {
      id: "o2",
      country: "AT",
      wineColor: "red",
      brand: "Domäne Wachau",
      title: "Zweigelt Reserve",
      publisherName: "BILLA",
      chain: "BILLA",
      price: 6.99,
      formattedPrice: "6,99 €",
      pricePerLiter: 9.32
    },
    {
      id: "o3",
      country: "AT",
      wineColor: "red",
      brand: "Lenz Moser",
      title: "Zweigelt Prestige",
      publisherName: "SPAR",
      chain: "SPAR",
      price: 5.49,
      formattedPrice: "5,49 €",
      pricePerLiter: 7.32
    }
  ];

  const byUnit = matchOffers(offers, [], "unit", "Wien", "Zweigelt");
  assert.deepEqual(
    byUnit.map((d) => d.wineName),
    ["Lenz Moser Zweigelt Prestige", "Domäne Wachau Zweigelt Reserve"]
  );

  const byLiter = sortDeals(byUnit, "liter", "Zweigelt");
  assert.deepEqual(
    byLiter.map((d) => d.wineName),
    ["Lenz Moser Zweigelt Prestige", "Domäne Wachau Zweigelt Reserve"]
  );

  const noMatch = matchOffers(offers, [], "unit", "Wien", "Primitivo");
  assert.deepEqual(noMatch, []);
});

test("fetchLiveOffers with favoriteQuery queries only the selected variety and filters out other varieties", async () => {
  resetCredentialCache();
  const requestedUrls = [];
  const mockFetch = async (url) => {
    const urlStr = String(url);
    requestedUrls.push(urlStr);
    if (urlStr.includes("/api/v1/configurations/web")) {
      return { ok: true, headers: { get: () => "mock-client-key" } };
    }
    if (urlStr.includes("/api/v1/offers/search")) {
      return {
        ok: true,
        json: async () => ({
          totalResults: 2,
          results: [
            {
              id: 201,
              price: 2.99,
              brand: { name: "Weingut" },
              product: { name: "Merlot" },
              description: "0,75 l",
              advertisers: [{ name: "HOFER" }],
              categories: [{ name: "Rotwein" }]
            },
            {
              id: 202,
              price: 5.99,
              brand: { name: "Lenz Moser" },
              product: { name: "Zweigelt" },
              description: "0,75 l",
              advertisers: [{ name: "BILLA" }],
              categories: [{ name: "Rotwein" }]
            }
          ]
        })
      };
    }
    return { ok: true, json: async () => ({ items: [] }) };
  };

  const offers = await fetchLiveOffers({
    country: "AT",
    city: "Wien",
    postalCode: "1010",
    favoriteQuery: "Zweigelt",
    fetchImpl: mockFetch
  });

  const mgSearchUrls = requestedUrls.filter((u) => u.includes("/api/v1/offers/search"));
  assert.equal(mgSearchUrls.length, 1);
  assert.equal(new URL(mgSearchUrls[0]).searchParams.get("q"), "Zweigelt");
  assert.deepEqual(
    offers.map((o) => o.title),
    ["Zweigelt"]
  );
  resetCredentialCache();
});

test("NoOffersFoundError includes the selected grape variety when provided", () => {
  const err = new NoOffersFoundError("AT", "red", "Zweigelt");
  assert.match(err.message, /Zweigelt/);
  assert.match(err.message, /Rotwein/);
});

test("dealMatchesQuery avoids cross-variety substring matches like Welschriesling for Riesling", () => {
  assert.equal(dealMatchesQuery({ wineName: "Welschriesling 0,75 l" }, "Riesling"), false);
  assert.equal(dealMatchesQuery({ wineName: "Schwarzriesling trocken" }, "Riesling"), false);
  assert.equal(dealMatchesQuery({ wineName: "Jurtschitsch Bio-Riesling Urgestein" }, "Riesling"), true);
  assert.equal(dealMatchesQuery({ wineName: "Mosel Riesling trocken" }, "Riesling"), true);
  assert.equal(dealMatchesQuery({ wineName: "Grüner Veltliner" }, "Veltlin"), true);
});
