import test from "node:test";
import assert from "node:assert/strict";

import {
  guessCountry,
  navigationUrl,
  parseNominatimResults,
  parseOverpass
} from "../js/location-service.js";

test("guessCountry accurately identifies AT, DE, FR and IT including border cities", () => {
  // Austria
  assert.equal(guessCountry(48.2082, 16.3738), "AT"); // Wien
  assert.equal(guessCountry(47.2692, 11.4041), "AT"); // Innsbruck
  assert.equal(guessCountry(47.8095, 13.055), "AT"); // Salzburg

  // Germany
  assert.equal(guessCountry(48.1374, 11.5755), "DE"); // München
  assert.equal(guessCountry(47.999, 7.8421), "DE"); // Freiburg im Breisgau
  assert.equal(guessCountry(52.52, 13.405), "DE"); // Berlin

  // France
  assert.equal(guessCountry(48.5734, 7.7521), "FR"); // Strasbourg (Rhine border)
  assert.equal(guessCountry(48.8566, 2.3522), "FR"); // Paris
  assert.equal(guessCountry(43.7102, 7.262), "FR"); // Nice

  // Italy
  assert.equal(guessCountry(46.4983, 11.3548), "IT"); // Bolzano / Bozen (South Tyrol)
  assert.equal(guessCountry(45.4642, 9.19), "IT"); // Milano
  assert.equal(guessCountry(41.9028, 12.4964), "IT"); // Roma
});

test("navigationUrl opens Apple Maps on iOS and Google Maps Directions on Android/Desktop", () => {
  const dealWithCoords = {
    storeName: "Carrefour Market",
    storeLatitude: 48.5839,
    storeLongitude: 7.7455
  };

  const iosUrl = navigationUrl(dealWithCoords, {
    cityName: "Strasbourg",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"
  });
  assert.ok(iosUrl.startsWith("https://maps.apple.com/?daddr=48.5839,7.7455"));

  const androidUrl = navigationUrl(dealWithCoords, {
    cityName: "Strasbourg",
    userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9)"
  });
  assert.equal(
    androidUrl,
    "https://www.google.com/maps/dir/?api=1&destination=48.5839,7.7455&travelmode=driving"
  );

  const fallbackDeal = { storeName: "Conad", storeLatitude: null, storeLongitude: null };
  const iosFallback = navigationUrl(fallbackDeal, {
    cityName: "Bolzano",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"
  });
  assert.equal(iosFallback, "https://maps.apple.com/?q=Conad%20Bolzano");

  const androidFallback = navigationUrl(fallbackDeal, {
    cityName: "Bolzano",
    userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9)"
  });
  assert.equal(androidFallback, "https://www.google.com/maps/search/?api=1&query=Conad%20Bolzano");
});

test("parseOverpass extracts country-valid supermarkets & wine shops and ignores foreign border chains", () => {
  const payload = {
    elements: [
      {
        type: "node",
        lat: 48.209,
        lon: 16.375,
        tags: {
          name: "Wein & Co",
          shop: "wine",
          "addr:street": "Jasomirgottstraße",
          "addr:housenumber": "3",
          "addr:postcode": "1010",
          "addr:city": "Wien"
        }
      },
      {
        type: "node",
        lat: 48.2085,
        lon: 16.3745,
        tags: {
          name: "spar",
          shop: "supermarket",
          "addr:street": "Wollzeile",
          "addr:housenumber": "12",
          "addr:postcode": "1010",
          "addr:city": "Wien"
        }
      },
      {
        type: "node",
        lat: 48.2088,
        lon: 16.3748,
        tags: {
          name: "Kaufland",
          shop: "supermarket",
          "addr:street": "Grenzstraße",
          "addr:city": "Freilassing"
        }
      },
      {
        type: "node",
        lat: 48.21,
        lon: 16.376,
        tags: {
          name: "IKEA",
          shop: "supermarket",
          "addr:street": "Testgasse",
          "addr:city": "Wien"
        }
      }
    ]
  };
  const stores = parseOverpass(payload, 48.2082, 16.3738, 6000, "Wien", "AT");
  assert.equal(stores.length, 2);
  assert.equal(stores[0].name, "SPAR");
  assert.equal(stores[1].chain, "WEIN_UND_CO");
  assert.equal(stores[1].address, "Jasomirgottstraße 3, 1010 Wien");
});

test("parseNominatimResults accepts wine shops and supermarkets", () => {
  const stores = parseNominatimResults(
    [
      {
        name: "Nicolas",
        category: "shop",
        type: "wine",
        lat: "48.8570",
        lon: "2.3530",
        address: { road: "Rue de Rivoli", house_number: "42", postcode: "75004", city: "Paris" }
      }
    ],
    48.8566,
    2.3522,
    6000,
    "Paris"
  );
  assert.equal(stores.length, 1);
  assert.equal(stores[0].chain, "NICOLAS");
});
