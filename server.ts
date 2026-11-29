import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PRESET_CORRIDORS } from './src/data/presets.ts';
import {
  buildFallbackCorridorBox,
  computeValhallaCorridorMetrics,
  fetchOverpassSpatialCore,
  geocodeEntities,
  searchOpenWeb,
} from './server/researchCore.ts';
import {
  chatWithCorridorAnalyst,
  gatherSearchGroundedNotes,
  parsePromptLowLatency,
  structureAndSynthesizeCorridor,
} from './server/aiLayer.ts';
import type { ChatMessage, CorridorDossier, SupportedLanguage } from './src/types/corridor.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasGeminiKey: Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
    engines: {
      searxngConfigured: Boolean(process.env.SEARXNG_URL),
      crawl4aiConfigured: Boolean(process.env.CRAWL4AI_URL),
      valhallaUrl:
        process.env.VALHALLA_URL || 'https://valhalla1.openstreetmap.de',
      overtureConfigured: Boolean(process.env.OVERTURE_PARQUET_BASE),
    },
  });
});

app.get('/api/presets', (_req, res) => {
  res.json({ presets: PRESET_CORRIDORS });
});

app.post('/api/research', async (req, res) => {
  try {
    const { prompt, cities, targetHub, keywords, language = 'en' } = req.body as {
      prompt?: string;
      cities?: string;
      targetHub?: string;
      keywords?: string;
      language?: SupportedLanguage;
    };

    if (!prompt?.trim() && !cities?.trim() && !targetHub?.trim()) {
      res.status(400).json({
        error: 'Please enter cities, a central destination, or a corridor research prompt.',
      });
      return;
    }

    // 1. Low-latency query parse (gemini-3.1-flash-lite)
    const intent = await parsePromptLowLatency({
      prompt,
      cities,
      targetHub,
      keywords,
      language,
    });

    // 2. Geocode cities & target hub worldwide via Nominatim + run Open Web Search in parallel
    const geocodeTargets = Array.from(
      new Set([intent.targetHub, ...intent.cities])
    );

    const [geocoded, webResult, groundedResult] = await Promise.all([
      geocodeEntities(geocodeTargets, language),
      searchOpenWeb(intent.searchQueries, language),
      gatherSearchGroundedNotes(intent),
    ]);

    if (geocoded.length === 0) {
      res.status(422).json({
        error: `Could not resolve geographic coordinates for "${intent.cities.join(', ')}". Try including country or region names.`,
      });
      return;
    }

    const bbox = buildFallbackCorridorBox(geocoded);
    const originCoord = geocoded[geocoded.length > 1 ? 1 : 0].coordinates;
    const hubCoord = geocoded[0].coordinates;
    const extractionTimestamp = new Date().toISOString();

    // 3. Query Overpass Spatial Core + Valhalla Routing & Isochrones in parallel
    const [overpassData, valhallaMetrics] = await Promise.all([
      fetchOverpassSpatialCore(bbox),
      computeValhallaCorridorMetrics({
        origin: originCoord,
        hub: hubCoord,
        extractionTimestamp,
      }),
    ]);

    // 4. Structure + High-Thinking Synthesis via gemini-4-hydrogen
    const dossier = await structureAndSynthesizeCorridor({
      intent,
      language,
      geocoded,
      overpassStations: overpassData.stations,
      overpassDestinations: overpassData.destinations,
      overpassLines: overpassData.lines,
      webDocs: webResult.docs,
      groundedNotes: groundedResult.groundedNotes,
      groundedCitations: groundedResult.groundedCitations,
      valhallaMetrics,
      searchEngineLabel: webResult.searchEngineLabel,
      extractorLabel: webResult.extractorLabel,
      spatialEngineLabel: overpassData.spatialEngineLabel,
      isLiveSpatial: overpassData.isLiveSpatial,
    });

    res.json({ dossier });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Corridor research failed unexpectedly.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { messages, corridor, selectedYear, fastMode, language = 'en' } = req.body as {
      messages?: ChatMessage[];
      corridor?: CorridorDossier;
      selectedYear?: number;
      fastMode?: boolean;
      language?: SupportedLanguage;
    };

    if (!messages || messages.length === 0 || !corridor) {
      res.status(400).json({
        error: 'Chat request requires conversation messages and an active corridor dossier.',
      });
      return;
    }

    const result = await chatWithCorridorAnalyst({
      messages,
      corridor,
      selectedYear: selectedYear ?? corridor.defaultYear,
      fastMode: Boolean(fastMode),
      language,
    });

    res.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Corridor chat request failed.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CorridorAtlas server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
