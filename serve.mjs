#!/usr/bin/env node
/**
 * Zero-dependency local development server for WeinpreisLive PWA.
 * Serves static files and provides optional same-origin proxies for
 * OpenStreetMap Overpass (/api/stores) and kaufDA (/api/kaufda).
 */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || "127.0.0.1";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

const OVERPASS_ENDPOINTS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass-api.de/api/interpreter"
];

const KAUFDA_ENDPOINTS = [
  "https://www.kaufda.de/api/search",
  "https://www.meinprospekt.de/api/search"
];

async function handleStoresApi(requestUrl, res) {
  const lat = Number(requestUrl.searchParams.get("lat"));
  const lon = Number(requestUrl.searchParams.get("lon"));
  const radius = Math.min(20000, Math.max(500, Math.round(Number(requestUrl.searchParams.get("radius") || 6000))));
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Invalid coordinates" }));
    return;
  }

  const query =
    "[out:json][timeout:20];" +
    'nwr["shop"~"^(supermarket|wine|alcohol|beverages|convenience)$"]' +
    `(around:${radius},${lat},${lon});out center tags 500;`;
  const body = `data=${encodeURIComponent(query)}`;

  try {
    const elements = await Promise.any(
      OVERPASS_ENDPOINTS.map(async (endpoint) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const upstream = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json",
              "User-Agent": "WeinpreisLive/1.0 (Web)"
            },
            body,
            signal: controller.signal
          });
          if (!upstream.ok) throw new Error(`HTTP ${upstream.status}`);
          const data = await upstream.json();
          if (!Array.isArray(data?.elements)) throw new Error("Invalid JSON");
          return data.elements;
        } finally {
          clearTimeout(timer);
        }
      })
    );
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ elements }));
  } catch {
    res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Overpass unavailable" }));
  }
}

async function handleKaufdaApi(requestUrl, res) {
  const q = requestUrl.searchParams.get("q") || "Wein";
  const lat = requestUrl.searchParams.get("lat") || "48.1374";
  const lon = requestUrl.searchParams.get("lon") || "11.5755";
  const params = new URLSearchParams({ query: q, lat, lng: lon, offset: "0", limit: "80" });

  for (const endpoint of KAUFDA_ENDPOINTS) {
    try {
      const upstream = await fetch(`${endpoint}?${params.toString()}`, {
        headers: { Accept: "application/json", "User-Agent": "WeinpreisLive/1.0 (Web)" }
      });
      if (!upstream.ok) continue;
      const text = await upstream.text();
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(text);
      return;
    } catch {
      // Try mirror.
    }
  }
  res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ error: "kaufDA unavailable" }));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || `${HOST}:${PORT}`}`);
  if (url.pathname === "/api/stores") return handleStoresApi(url, res);
  if (url.pathname === "/api/kaufda") return handleKaufdaApi(url, res);

  const relPath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const fullPath = resolve(join(ROOT, normalize(relPath)));
  if (!fullPath.startsWith(ROOT + sep) && fullPath !== ROOT) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const info = await stat(fullPath);
    const target = info.isDirectory() ? join(fullPath, "index.html") : fullPath;
    const data = await readFile(target);
    res.writeHead(200, { "Content-Type": MIME_TYPES[extname(target)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`WeinpreisLive läuft auf http://${HOST}:${PORT}`);
});
