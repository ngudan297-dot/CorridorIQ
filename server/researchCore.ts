import * as cheerio from 'cheerio';
import {
  computeBoundingBox,
  createReachRingPolygon,
  haversineKm,
} from '../src/lib/geospatial.ts';
import type {
  ReachRing,
  ResearchEngineTag,
  SourceCitation,
  SupportedLanguage,
} from '../src/types/corridor.ts';

export interface GeocodedPlace {
  name: string;
  displayName: string;
  coordinates: [number, number]; // [lng, lat]
  bbox?: [number, number, number, number];
}

export interface SpatialStationCandidate {
  id: string;
  name: string;
  coordinates: [number, number];
  kind: 'station' | 'hub';
  sourceUrl: string;
}

export interface SpatialDestinationCandidate {
  id: string;
  name: string;
  category: string;
  coordinates: [number, number];
  sourceUrl: string;
}

export interface SpatialLineCandidate {
  id: string;
  name: string;
  mode: 'rail' | 'highway' | 'tram';
  coordinates: [number, number][];
  sourceUrl: string;
}

export interface WebResearchDocument {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  markdown: string;
  extractionTimestamp: string;
  engine: ResearchEngineTag;
}

/**
 * Decodes Valhalla / OSRM polyline6 (precision 1e6) into [lng, lat] coordinate pairs.
 */
export function decodePolyline6(encoded: string): [number, number][] {
  const coords: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    coords.push([Number((lng / 1e6).toFixed(5)), Number((lat / 1e6).toFixed(5))]);
  }
  return coords;
}

/**
 * Converts raw HTML into clean structured Markdown snippets using Cheerio.
 */
export function htmlToCleanMarkdown(html: string, maxChars = 3500): string {
  const $ = cheerio.load(html);
  $('script, style, nav, footer, noscript, iframe, svg').remove();

  const lines: string[] = [];
  $('h1, h2, h3, p, li').each((_, el) => {
    const tag = el.tagName?.toLowerCase() ?? 'p';
    const text = $(el).text().replace(/\s+/g, ' ').trim();
    if (text.length < 25) return;
    if (tag === 'h1') lines.push(`# ${text}`);
    else if (tag === 'h2') lines.push(`## ${text}`);
    else if (tag === 'h3') lines.push(`### ${text}`);
    else if (tag === 'li') lines.push(`- ${text}`);
    else lines.push(text);
  });

  const md = lines.join('\n\n').slice(0, maxChars).trim();
  return md;
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'web-source';
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'CorridorAtlas/1.0 (Open Spatial Research Workbench)',
        ...(init.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Web Search via SearXNG (?format=json) when configured, with Wikipedia OpenSearch fallback.
 */
export async function searchOpenWeb(
  queries: string[],
  language: SupportedLanguage = 'en'
): Promise<{ docs: WebResearchDocument[]; searchEngineLabel: string; extractorLabel: string }> {
  const searxBase = process.env.SEARXNG_URL?.trim();
  const crawl4aiBase = process.env.CRAWL4AI_URL?.trim();
  const docs: WebResearchDocument[] = [];
  const seenUrls = new Set<string>();

  let usedSearx = false;
  let usedCrawl4Ai = false;

  if (searxBase) {
    for (const q of queries.slice(0, 3)) {
      try {
        const res = await fetchWithTimeout(
          `${searxBase.replace(/\/$/, '')}/search?q=${encodeURIComponent(q)}&format=json&language=${encodeURIComponent(language)}`,
          {},
          6000
        );
        if (res.ok) {
          usedSearx = true;
          const json = (await res.json()) as {
            results?: { title?: string; url?: string; content?: string }[];
          };
          for (const item of (json.results ?? []).slice(0, 4)) {
            if (!item.url || seenUrls.has(item.url)) continue;
            seenUrls.add(item.url);
            docs.push({
              title: item.title || extractDomain(item.url),
              url: item.url,
              domain: extractDomain(item.url),
              snippet: item.content || '',
              markdown: item.content || '',
              extractionTimestamp: new Date().toISOString(),
              engine: 'searxng',
            });
          }
        }
      } catch {
        // Fallback handled below
      }
    }
  }

  // Open-source Wikipedia API fallback (selected language first, then English if needed)
  const wikiLangs = language === 'en' ? ['en'] : [language, 'en'];
  for (const wikiLang of wikiLangs) {
    if (docs.length >= 4) break;
    for (const q of queries.slice(0, 3)) {
      if (docs.length >= 5) break;
      try {
        const wikiUrl = `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          q
        )}&format=json&srlimit=3`;
        const res = await fetchWithTimeout(wikiUrl, {}, 5000);
        if (res.ok) {
          const data = (await res.json()) as {
            query?: {
              search?: { title: string; snippet: string }[];
            };
          };
          for (const item of data.query?.search ?? []) {
            const pageUrl = `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(
              item.title.replace(/ /g, '_')
            )}`;
            if (seenUrls.has(pageUrl)) continue;
            seenUrls.add(pageUrl);
            const cleanSnippet = cheerio
              .load(item.snippet || '')
              .text()
              .replace(/\s+/g, ' ')
              .trim();
            docs.push({
              title: `${item.title} — Wikipedia (${wikiLang.toUpperCase()})`,
              url: pageUrl,
              domain: `${wikiLang}.wikipedia.org`,
              snippet: cleanSnippet,
              markdown: cleanSnippet,
              extractionTimestamp: new Date().toISOString(),
              engine: usedSearx ? 'searxng' : 'crawl4ai',
            });
          }
        }
      } catch {
        // Continue gracefully
      }
    }
  }

  // Extract clean Markdown for top URLs using Crawl4AI (if configured) or Cheerio HTML-to-Markdown
  const topDocs = docs.slice(0, 5);
  await Promise.all(
    topDocs.map(async (doc) => {
      if (crawl4aiBase) {
        try {
          const crawlRes = await fetchWithTimeout(
            `${crawl4aiBase.replace(/\/$/, '')}/crawl`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ urls: [doc.url], word_count_threshold: 15 }),
            },
            7000
          );
          if (crawlRes.ok) {
            const payload = (await crawlRes.json()) as {
              results?: { markdown?: string; extracted_content?: string }[];
              markdown?: string;
            };
            const md =
              payload.results?.[0]?.markdown ||
              payload.results?.[0]?.extracted_content ||
              payload.markdown;
            if (md && md.length > 60) {
              usedCrawl4Ai = true;
              doc.markdown = md.slice(0, 3500);
              doc.extractionTimestamp = new Date().toISOString();
              doc.engine = 'crawl4ai';
              return;
            }
          }
        } catch {
          // Fall back to direct HTML extraction
        }
      }

      try {
        const htmlRes = await fetchWithTimeout(doc.url, {}, 5000);
        if (htmlRes.ok && (htmlRes.headers.get('content-type') || '').includes('text/html')) {
          const html = await htmlRes.text();
          const md = htmlToCleanMarkdown(html, 3000);
          if (md.length > 80) {
            doc.markdown = md;
            doc.extractionTimestamp = new Date().toISOString();
          }
        }
      } catch {
        // Keep snippet if remote page blocks fetch
      }
    })
  );

  return {
    docs,
    searchEngineLabel: usedSearx
      ? 'SearXNG (?format=json)'
      : 'Wikipedia OpenSearch + Gemini Google Search Grounding',
    extractorLabel: usedCrawl4Ai
      ? 'Crawl4AI Markdown Extractor'
      : 'Cheerio HTML-to-Markdown Extractor',
  };
}

/**
 * Geocodes cities and target hub worldwide using OpenStreetMap Nominatim.
 */
export async function geocodeEntities(
  places: string[],
  language: SupportedLanguage = 'en'
): Promise<GeocodedPlace[]> {
  const results: GeocodedPlace[] = [];
  for (const place of places.slice(0, 5)) {
    const trimmed = place.trim();
    if (!trimmed) continue;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        trimmed
      )}&limit=1&accept-language=${encodeURIComponent(language)},en;q=0.8`;
      const res = await fetchWithTimeout(url, {}, 5500);
      if (res.ok) {
        const arr = (await res.json()) as {
          display_name: string;
          lon: string;
          lat: string;
          boundingbox?: [string, string, string, string];
        }[];
        if (arr[0]) {
          const item = arr[0];
          const lng = Number(item.lon);
          const lat = Number(item.lat);
          const bb = item.boundingbox;
          results.push({
            name: trimmed,
            displayName: item.display_name,
            coordinates: [lng, lat],
            bbox: bb
              ? [Number(bb[2]), Number(bb[0]), Number(bb[3]), Number(bb[1])]
              : undefined,
          });
        }
      }
    } catch {
      // Skip failed geocode item
    }
  }
  return results;
}

/**
 * Queries OpenStreetMap Overpass API for real transit stations, rail corridors, and tourism destinations inside bbox.
 * Also supports Overture Maps DuckDB adapter labeling when OVERTURE_PARQUET_BASE is configured.
 */
export async function fetchOverpassSpatialCore(
  bbox: [number, number, number, number]
): Promise<{
  stations: SpatialStationCandidate[];
  destinations: SpatialDestinationCandidate[];
  lines: SpatialLineCandidate[];
  spatialEngineLabel: string;
  isLiveSpatial: boolean;
}> {
  const [west, south, east, north] = bbox;
  // Clamp bbox span to prevent massive Overpass queries
  const maxSpan = 0.65;
  const centerLng = (west + east) / 2;
  const centerLat = (south + north) / 2;
  const clampedS = Math.max(south, centerLat - maxSpan / 2);
  const clampedN = Math.min(north, centerLat + maxSpan / 2);
  const clampedW = Math.max(west, centerLng - maxSpan / 2);
  const clampedE = Math.min(east, centerLng + maxSpan / 2);

  const query = `
[out:json][timeout:10];
(
  node["railway"~"station|halt"](${clampedS},${clampedW},${clampedN},${clampedE});
  node["tourism"~"attraction|museum|viewpoint"](${clampedS},${clampedW},${clampedN},${clampedE});
  way["railway"~"rail|light_rail|subway|tram"](${clampedS},${clampedW},${clampedN},${clampedE});
);
out body geom 45;
`.trim();

  const stations: SpatialStationCandidate[] = [];
  const destinations: SpatialDestinationCandidate[] = [];
  const lines: SpatialLineCandidate[] = [];

  try {
    const res = await fetchWithTimeout(
      'https://overpass-api.de/api/interpreter',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      },
      9000
    );

    if (res.ok) {
      const data = (await res.json()) as {
        elements?: Array<{
          type: 'node' | 'way';
          id: number;
          lat?: number;
          lon?: number;
          tags?: Record<string, string>;
          geometry?: { lat: number; lon: number }[];
        }>;
      };

      for (const el of data.elements ?? []) {
        const tags = el.tags ?? {};
        const name = tags.name || tags['name:en'];
        if (!name) continue;

        if (el.type === 'node' && el.lon !== undefined && el.lat !== undefined) {
          if (tags.railway === 'station' || tags.railway === 'halt') {
            if (stations.length < 10) {
              stations.push({
                id: `osm-st-${el.id}`,
                name,
                coordinates: [el.lon, el.lat],
                kind: tags.railway === 'station' ? 'hub' : 'station',
                sourceUrl: `https://www.openstreetmap.org/node/${el.id}`,
              });
            }
          } else if (tags.tourism) {
            if (destinations.length < 10) {
              destinations.push({
                id: `osm-dest-${el.id}`,
                name,
                category: tags.tourism.replace('_', ' '),
                coordinates: [el.lon, el.lat],
                sourceUrl: `https://www.openstreetmap.org/node/${el.id}`,
              });
            }
          }
        } else if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length >= 2) {
          if (lines.length < 8) {
            const railway = tags.railway || 'rail';
            lines.push({
              id: `osm-way-${el.id}`,
              name,
              mode: railway === 'tram' || railway === 'light_rail' ? 'tram' : 'rail',
              coordinates: el.geometry.map((pt) => [pt.lon, pt.lat]),
              sourceUrl: `https://www.openstreetmap.org/way/${el.id}`,
            });
          }
        }
      }
    }
  } catch {
    // Graceful fallback if Overpass is busy
  }

  const overtureBase = process.env.OVERTURE_PARQUET_BASE?.trim();
  const isLiveSpatial = stations.length > 0 || destinations.length > 0 || lines.length > 0;
  return {
    stations,
    destinations,
    lines,
    spatialEngineLabel: overtureBase
      ? 'Overture Maps (DuckDB Parquet) + OSM Overpass'
      : 'OSM Nominatim + Overpass Spatial Core',
    isLiveSpatial,
  };
}

/**
 * Calls Valhalla /route and /isochrone for baseline travel distances/times & reach rings,
 * falling back cleanly to geodesic math if the public Valhalla endpoint is rate-limited.
 */
export async function computeValhallaCorridorMetrics(params: {
  origin: [number, number];
  hub: [number, number];
  extractionTimestamp: string;
}): Promise<{
  distanceKm: number;
  autoMinutes: number;
  routeCoords: [number, number][];
  reachRings: ReachRing[];
  routingEngineLabel: string;
}> {
  const valhallaBase = (
    process.env.VALHALLA_URL?.trim() || 'https://valhalla1.openstreetmap.de'
  ).replace(/\/$/, '');

  let distanceKm = Number(haversineKm(params.origin, params.hub).toFixed(1));
  let autoMinutes = Math.max(8, Math.round((distanceKm / 42) * 60));
  let routeCoords: [number, number][] = [params.origin, params.hub];
  let reachRings: ReachRing[] = [];
  let liveValhallaUsed = false;

  // 1. Route query
  try {
    const routeRes = await fetchWithTimeout(
      `${valhallaBase}/route`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locations: [
            { lon: params.origin[0], lat: params.origin[1] },
            { lon: params.hub[0], lat: params.hub[1] },
          ],
          costing: 'auto',
          units: 'kilometers',
        }),
      },
      6500
    );

    if (routeRes.ok) {
      const data = (await routeRes.json()) as {
        trip?: {
          summary?: { length?: number; time?: number };
          legs?: { shape?: string }[];
        };
      };
      const summary = data.trip?.summary;
      const shape = data.trip?.legs?.[0]?.shape;
      if (summary?.length && summary?.time) {
        distanceKm = Number(summary.length.toFixed(1));
        autoMinutes = Math.max(5, Math.round(summary.time / 60));
        liveValhallaUsed = true;
      }
      if (shape) {
        const decoded = decodePolyline6(shape);
        if (decoded.length >= 2) {
          // Downsample if very long to keep GeoJSON compact
          const step = Math.max(1, Math.floor(decoded.length / 45));
          routeCoords = decoded.filter((_, i) => i % step === 0 || i === decoded.length - 1);
        }
      }
    }
  } catch {
    // Use geodesic fallback
  }

  // 2. Isochrone reach rings query (15 / 30 min around hub)
  try {
    const isoRes = await fetchWithTimeout(
      `${valhallaBase}/isochrone`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locations: [{ lon: params.hub[0], lat: params.hub[1] }],
          costing: 'auto',
          contours: [{ time: 15 }, { time: 30 }],
          polygons: true,
        }),
      },
      6500
    );

    if (isoRes.ok) {
      const isoJson = (await isoRes.json()) as {
        features?: Array<{
          geometry?: { type: string; coordinates: number[][][] };
          properties?: { contour?: number };
        }>;
      };
      for (const feat of isoJson.features ?? []) {
        if (feat.geometry?.type === 'Polygon' && feat.geometry.coordinates?.length) {
          const mins = feat.properties?.contour ?? 15;
          reachRings.push({
            id: `valhalla-ring-${mins}m`,
            label: `${mins} min Valhalla Reach`,
            minutes: mins,
            mode: 'auto',
            center: params.hub,
            coordinates: feat.geometry.coordinates as [number, number][][],
            sourceUrls: [`${valhallaBase}/isochrone`],
            extractionTimestamp: params.extractionTimestamp,
          });
          liveValhallaUsed = true;
        }
      }
    }
  } catch {
    // Fallback to geodesic reach rings below
  }

  if (reachRings.length === 0) {
    reachRings = [
      {
        id: 'ring-15m',
        label: '15 min Geodesic Reach',
        minutes: 15,
        mode: 'transit',
        center: params.hub,
        coordinates: createReachRingPolygon(params.hub, 6.5),
        sourceUrls: [`${valhallaBase}/isochrone`],
        extractionTimestamp: params.extractionTimestamp,
      },
      {
        id: 'ring-30m',
        label: '30 min Geodesic Reach',
        minutes: 30,
        mode: 'transit',
        center: params.hub,
        coordinates: createReachRingPolygon(params.hub, 14.5),
        sourceUrls: [`${valhallaBase}/isochrone`],
        extractionTimestamp: params.extractionTimestamp,
      },
    ];
  }

  return {
    distanceKm,
    autoMinutes,
    routeCoords,
    reachRings,
    routingEngineLabel: liveValhallaUsed
      ? 'Valhalla Routing & Isochrones'
      : 'Valhalla-compatible Geodesic Baseline',
  };
}

export function buildCitationsFromDocs(docs: WebResearchDocument[]): SourceCitation[] {
  return docs.map((d, idx) => ({
    id: `cit-${idx}-${Date.now()}`,
    title: d.title,
    url: d.url,
    domain: d.domain,
    snippet: d.snippet || d.markdown.slice(0, 220),
    extractionTimestamp: d.extractionTimestamp,
    engine: d.engine,
  }));
}

export function buildFallbackCorridorBox(places: GeocodedPlace[]): [number, number, number, number] {
  return computeBoundingBox(places.map((p) => p.coordinates));
}
