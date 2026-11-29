import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatMessage,
  CorridorDossier,
  InfrastructureProject,
  SourceCitation,
  StationNode,
  SupportedLanguage,
  TourismDestination,
  TravelTimeComparison,
} from '../src/types/corridor.ts';
import type {
  GeocodedPlace,
  SpatialDestinationCandidate,
  SpatialLineCandidate,
  SpatialStationCandidate,
  WebResearchDocument,
} from './researchCore.ts';
import { computeBoundingBox, haversineKm } from '../src/lib/geospatial.ts';
import { getLanguageEnglishName } from '../src/lib/i18n.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ParsedResearchIntent {
  title: string;
  cities: string[];
  targetHub: string;
  keywords: string[];
  searchQueries: string[];
}

/**
 * Step 1: Low-latency natural-language prompt & keyword parser using gemini-3.1-flash-lite.
 */
export async function parsePromptLowLatency(input: {
  prompt?: string;
  cities?: string;
  targetHub?: string;
  keywords?: string;
  language?: SupportedLanguage;
}): Promise<ParsedResearchIntent> {
  const ai = getAiClient();
  const langName = getLanguageEnglishName(input.language ?? 'en');
  const rawPrompt = [
    input.prompt ? `Prompt: ${input.prompt}` : '',
    input.cities ? `Cities: ${input.cities}` : '',
    input.targetHub ? `Target Hub: ${input.targetHub}` : '',
    input.keywords ? `Keywords: ${input.keywords}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: `Parse this geospatial corridor research request into structured geographic targets and targeted web search queries.\nOutput title in ${langName}.\n\n${rawPrompt}`,
    config: {
      systemInstruction:
        `You are a geospatial research query planner. Return concise, real-world city names, one primary target hub, research keywords, and 3 targeted search queries covering transit projects, travel times/congestion, and tourism visitor figures. Write the title in ${langName}.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          cities: { type: Type.ARRAY, items: { type: Type.STRING } },
          targetHub: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          searchQueries: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'cities', 'targetHub', 'keywords', 'searchQueries'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as ParsedResearchIntent;
  return {
    title: parsed.title || input.cities || 'Global Transit Corridor',
    cities:
      Array.isArray(parsed.cities) && parsed.cities.length > 0
        ? parsed.cities
        : [input.targetHub || 'Paris'],
    targetHub: parsed.targetHub || parsed.cities?.[0] || 'Central Hub',
    keywords:
      Array.isArray(parsed.keywords) && parsed.keywords.length > 0
        ? parsed.keywords
        : ['transit', 'tourism', 'travel time'],
    searchQueries:
      Array.isArray(parsed.searchQueries) && parsed.searchQueries.length > 0
        ? parsed.searchQueries
        : [`${input.cities || input.prompt} transit infrastructure timeline`],
  };
}

/**
 * Step 2a: Google Search Grounding pass via gemini-4-hydrogen to enrich web sources & visitor/project citations.
 */
export async function gatherSearchGroundedNotes(
  intent: ParsedResearchIntent
): Promise<{
  groundedNotes: string;
  groundedCitations: SourceCitation[];
}> {
  const ai = getAiClient();
  const prompt = `Research real transport infrastructure projects (existing and planned rail, metro, tram, highway, cable car), opening timelines (years), baseline vs. future travel times, hub congestion/traffic notes, and quoted tourism visitor figures for:
Corridor: ${intent.title}
Cities: ${intent.cities.join(', ')}
Central Hub: ${intent.targetHub}
Keywords: ${intent.keywords.join(', ')}

Include specific opening years, travel time durations in minutes, and concrete visitor numbers.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const nowIso = new Date().toISOString();
  const chunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const groundedCitations: SourceCitation[] = [];
  const seen = new Set<string>();

  chunks.forEach((chunk, idx) => {
    const web = chunk.web;
    if (!web?.uri || seen.has(web.uri)) return;
    seen.add(web.uri);
    let domain = 'web';
    try {
      domain = new URL(web.uri).hostname.replace(/^www\./, '');
    } catch {
      domain = 'web';
    }
    groundedCitations.push({
      id: `gcit-${idx}-${Date.now()}`,
      title: web.title || domain,
      url: web.uri,
      domain,
      snippet: 'Retrieved via Gemini Google Search Grounding during corridor research.',
      extractionTimestamp: nowIso,
      engine: 'gemini_grounding',
    });
  });

  return {
    groundedNotes: response.text ?? '',
    groundedCitations,
  };
}

/**
 * Step 2b + Step 3: Structure spatial + web findings into projects/stations/destinations/comparisons (gemini-4-hydrogen)
 * and generate deep urban-planning & tourism synthesis using ThinkingLevel.HIGH.
 */
export async function structureAndSynthesizeCorridor(params: {
  intent: ParsedResearchIntent;
  language?: SupportedLanguage;
  geocoded: GeocodedPlace[];
  overpassStations: SpatialStationCandidate[];
  overpassDestinations: SpatialDestinationCandidate[];
  overpassLines: SpatialLineCandidate[];
  webDocs: WebResearchDocument[];
  groundedNotes: string;
  groundedCitations: SourceCitation[];
  valhallaMetrics: {
    distanceKm: number;
    autoMinutes: number;
    routeCoords: [number, number][];
    reachRings: CorridorDossier['reachRings'];
    routingEngineLabel: string;
  };
  searchEngineLabel: string;
  extractorLabel: string;
  spatialEngineLabel: string;
  isLiveSpatial: boolean;
}): Promise<CorridorDossier> {
  const ai = getAiClient();
  const langName = getLanguageEnglishName(params.language ?? 'en');
  const extractionTimestamp = new Date().toISOString();

  const allCitations: SourceCitation[] = [
    ...params.webDocs.map((d, i) => ({
      id: `web-${i}-${Date.now()}`,
      title: d.title,
      url: d.url,
      domain: d.domain,
      snippet: d.snippet || d.markdown.slice(0, 200),
      extractionTimestamp: d.extractionTimestamp,
      engine: d.engine,
    })),
    ...params.groundedCitations,
  ];

  const fallbackSourceUrl =
    allCitations[0]?.url || 'https://www.openstreetmap.org';

  const anchorPoints: [number, number][] = [
    ...params.geocoded.map((g) => g.coordinates),
    ...params.overpassStations.map((s) => s.coordinates),
    ...params.overpassDestinations.map((d) => d.coordinates),
  ];

  const bbox =
    anchorPoints.length > 0
      ? computeBoundingBox(anchorPoints)
      : ([-0.18, 51.45, 0.05, 51.56] as [number, number, number, number]);

  const hubCoord: [number, number] =
    params.geocoded[params.geocoded.length - 1]?.coordinates ||
    params.geocoded[0]?.coordinates ||
    [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];

  const contextPayload = {
    corridor: params.intent,
    geocodedPlaces: params.geocoded,
    osmStations: params.overpassStations.slice(0, 8),
    osmDestinations: params.overpassDestinations.slice(0, 8),
    osmRailLines: params.overpassLines.slice(0, 6).map((l) => ({
      name: l.name,
      mode: l.mode,
      start: l.coordinates[0],
      end: l.coordinates[l.coordinates.length - 1],
      sourceUrl: l.sourceUrl,
    })),
    valhallaBaseline: {
      distanceKm: params.valhallaMetrics.distanceKm,
      autoMinutes: params.valhallaMetrics.autoMinutes,
    },
    extractedWebMarkdown: params.webDocs.slice(0, 5).map((d) => ({
      title: d.title,
      url: d.url,
      markdown: d.markdown.slice(0, 1200),
    })),
    groundedResearchNotes: params.groundedNotes.slice(0, 4500),
    availableSourceUrls: allCitations.map((c) => c.url),
  };

  // Structured JSON extraction via gemini-4-hydrogen
  const structuredResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Extract structured infrastructure projects, transit stations/hubs, tourism destinations with quoted visitor metrics, and travel time comparisons from the spatial + web research below.
Use real coordinates inside bbox [${bbox.join(', ')}] aligned with the geocoded cities and OSM candidates.
Always attach real sourceUrls from availableSourceUrls or OSM URLs.
Write narrative text fields (summary, trafficNote, congestionNote, visitorQuote) in ${langName}, keeping proper place names and mode enum values accurate.

RESEARCH CONTEXT:
${JSON.stringify(contextPayload)}`,
    config: {
      systemInstruction:
        `You are a spatial infrastructure data extractor. Return strictly grounded JSON matching the schema. Write descriptive text (summary, trafficNote, congestionNote, visitorQuote) in ${langName}. Every project needs announcedYear, constructionStartYear, and openingYear (between 2010 and 2036). Include both existing baseline corridors and planned/under-construction upgrades.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          projects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                mode: { type: Type.STRING },
                kind: { type: Type.STRING },
                announcedYear: { type: Type.INTEGER },
                constructionStartYear: { type: Type.INTEGER },
                openingYear: { type: Type.INTEGER },
                currentTravelMin: { type: Type.INTEGER },
                futureTravelMin: { type: Type.INTEGER },
                distanceKm: { type: Type.NUMBER },
                summary: { type: Type.STRING },
                waypoints: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      lng: { type: Type.NUMBER },
                      lat: { type: Type.NUMBER },
                    },
                    required: ['lng', 'lat'],
                  },
                },
                sourceUrls: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'name',
                'mode',
                'kind',
                'announcedYear',
                'constructionStartYear',
                'openingYear',
                'currentTravelMin',
                'futureTravelMin',
                'distanceKm',
                'summary',
                'waypoints',
                'sourceUrls',
              ],
            },
          },
          stations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                kind: { type: Type.STRING },
                lng: { type: Type.NUMBER },
                lat: { type: Type.NUMBER },
                lines: { type: Type.ARRAY, items: { type: Type.STRING } },
                dailyRidership: { type: Type.STRING },
                centralityScore: { type: Type.INTEGER },
                trafficIntensity: { type: Type.INTEGER },
                activeFromYear: { type: Type.INTEGER },
                trafficNote: { type: Type.STRING },
                sourceUrls: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'name',
                'kind',
                'lng',
                'lat',
                'lines',
                'centralityScore',
                'trafficIntensity',
                'activeFromYear',
                'trafficNote',
                'sourceUrls',
              ],
            },
          },
          destinations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                category: { type: Type.STRING },
                lng: { type: Type.NUMBER },
                lat: { type: Type.NUMBER },
                annualVisitorsQuoted: { type: Type.STRING },
                visitorQuote: { type: Type.STRING },
                activeFromYear: { type: Type.INTEGER },
                sourceUrls: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'name',
                'category',
                'lng',
                'lat',
                'annualVisitorsQuoted',
                'visitorQuote',
                'activeFromYear',
                'sourceUrls',
              ],
            },
          },
          travelComparisons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                origin: { type: Type.STRING },
                destination: { type: Type.STRING },
                mode: { type: Type.STRING },
                baselineDistanceKm: { type: Type.NUMBER },
                currentMinutes: { type: Type.INTEGER },
                futureMinutes: { type: Type.INTEGER },
                openingYear: { type: Type.INTEGER },
                congestionNote: { type: Type.STRING },
                sourceUrls: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'origin',
                'destination',
                'mode',
                'baselineDistanceKm',
                'currentMinutes',
                'futureMinutes',
                'openingYear',
                'congestionNote',
                'sourceUrls',
              ],
            },
          },
        },
        required: ['projects', 'stations', 'destinations', 'travelComparisons'],
      },
    },
  });

  const structured = JSON.parse((structuredResponse.text ?? '{}').trim()) as {
    projects?: Array<{
      name: string;
      mode: string;
      kind: string;
      announcedYear: number;
      constructionStartYear: number;
      openingYear: number;
      currentTravelMin: number;
      futureTravelMin: number;
      distanceKm: number;
      summary: string;
      waypoints: { lng: number; lat: number }[];
      sourceUrls: string[];
    }>;
    stations?: Array<{
      name: string;
      kind: string;
      lng: number;
      lat: number;
      lines: string[];
      dailyRidership?: string;
      centralityScore: number;
      trafficIntensity: number;
      activeFromYear: number;
      trafficNote: string;
      sourceUrls: string[];
    }>;
    destinations?: Array<{
      name: string;
      category: string;
      lng: number;
      lat: number;
      annualVisitorsQuoted: string;
      visitorQuote: string;
      activeFromYear: number;
      sourceUrls: string[];
    }>;
    travelComparisons?: Array<{
      origin: string;
      destination: string;
      mode: string;
      baselineDistanceKm: number;
      currentMinutes: number;
      futureMinutes: number;
      openingYear: number;
      congestionNote: string;
      sourceUrls: string[];
    }>;
  };

  const validMode = (m: string): InfrastructureProject['mode'] => {
    const lower = (m || '').toLowerCase();
    if (lower.includes('high')) return 'high_speed_rail';
    if (lower.includes('metro') || lower.includes('subway')) return 'metro';
    if (lower.includes('tram') || lower.includes('light')) return 'tram';
    if (lower.includes('highway') || lower.includes('road')) return 'highway';
    if (lower.includes('cable')) return 'cable_car';
    if (lower.includes('ferry')) return 'ferry';
    return 'rail';
  };

  const projects: InfrastructureProject[] = (structured.projects ?? []).map((p, idx) => {
    const coords: [number, number][] =
      Array.isArray(p.waypoints) && p.waypoints.length >= 2
        ? p.waypoints.map((w) => [w.lng, w.lat])
        : params.valhallaMetrics.routeCoords;
    return {
      id: `proj-live-${idx}-${Date.now()}`,
      name: p.name,
      mode: validMode(p.mode),
      kind: p.kind === 'existing' ? 'existing' : 'planned',
      announcedYear: p.announcedYear || 2020,
      constructionStartYear: p.constructionStartYear || 2023,
      openingYear: p.openingYear || 2028,
      currentTravelMin: p.currentTravelMin || params.valhallaMetrics.autoMinutes,
      futureTravelMin: p.futureTravelMin || Math.max(8, Math.round(params.valhallaMetrics.autoMinutes * 0.72)),
      distanceKm:
        p.distanceKm ||
        (coords.length >= 2
          ? Number(haversineKm(coords[0], coords[coords.length - 1]).toFixed(1))
          : params.valhallaMetrics.distanceKm),
      coordinates: coords,
      summary: p.summary,
      sourceUrls: p.sourceUrls?.length ? p.sourceUrls : [fallbackSourceUrl],
      extractionTimestamp,
    };
  });

  // Ensure baseline Valhalla route appears if Gemini returned no existing routes
  if (!projects.some((p) => p.kind === 'existing') && params.valhallaMetrics.routeCoords.length >= 2) {
    projects.unshift({
      id: `proj-valhalla-base-${Date.now()}`,
      name: `${params.intent.cities[0] || 'Origin'} – ${params.intent.targetHub} Baseline Corridor`,
      mode: 'highway',
      kind: 'existing',
      announcedYear: 2010,
      constructionStartYear: 2012,
      openingYear: 2015,
      currentTravelMin: params.valhallaMetrics.autoMinutes,
      futureTravelMin: params.valhallaMetrics.autoMinutes,
      distanceKm: params.valhallaMetrics.distanceKm,
      coordinates: params.valhallaMetrics.routeCoords,
      summary: `Baseline multimodal arterial corridor computed via ${params.valhallaMetrics.routingEngineLabel}.`,
      sourceUrls: [fallbackSourceUrl],
      extractionTimestamp,
    });
  }

  const stations: StationNode[] = (structured.stations ?? []).map((s, idx) => ({
    id: `st-live-${idx}-${Date.now()}`,
    name: s.name,
    kind: s.kind === 'hub' ? 'hub' : 'station',
    coordinates: [s.lng, s.lat],
    lines: s.lines?.length ? s.lines : ['Regional Rail'],
    dailyRidership: s.dailyRidership,
    centralityScore: Math.max(20, Math.min(100, s.centralityScore || 75)),
    trafficIntensity: Math.max(20, Math.min(100, s.trafficIntensity || 70)),
    activeFromYear: s.activeFromYear || 2015,
    trafficNote: s.trafficNote,
    sourceUrls: s.sourceUrls?.length ? s.sourceUrls : [fallbackSourceUrl],
    extractionTimestamp,
  }));

  const destinations: TourismDestination[] = (structured.destinations ?? []).map((d, idx) => ({
    id: `dest-live-${idx}-${Date.now()}`,
    name: d.name,
    category: d.category || 'Landmark',
    coordinates: [d.lng, d.lat],
    annualVisitorsQuoted: d.annualVisitorsQuoted || 'Reported in citations',
    visitorQuote: d.visitorQuote,
    activeFromYear: d.activeFromYear || 2015,
    sourceUrls: d.sourceUrls?.length ? d.sourceUrls : [fallbackSourceUrl],
    extractionTimestamp,
  }));

  const travelComparisons: TravelTimeComparison[] = (
    structured.travelComparisons ?? []
  ).map((t, idx) => ({
    id: `tc-live-${idx}-${Date.now()}`,
    origin: t.origin,
    destination: t.destination,
    mode: validMode(t.mode),
    baselineDistanceKm: t.baselineDistanceKm || params.valhallaMetrics.distanceKm,
    currentMinutes: t.currentMinutes || params.valhallaMetrics.autoMinutes,
    futureMinutes: t.futureMinutes || Math.max(8, Math.round((t.currentMinutes || params.valhallaMetrics.autoMinutes) * 0.7)),
    openingYear: t.openingYear || 2028,
    congestionNote: t.congestionNote,
    sourceUrls: t.sourceUrls?.length ? t.sourceUrls : [fallbackSourceUrl],
    extractionTimestamp,
  }));

  // Step 3: High-Thinking Urban-Planning & Tourism Synthesis using gemini-4-hydrogen + ThinkingLevel.HIGH (no maxOutputTokens)
  const synthesisResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Synthesize concise, empirical urban-planning and tourism evolution takeaways for ${params.intent.title} based on these extracted infrastructure projects, stations, destinations, and travel time comparisons:\n${JSON.stringify(
      {
        projects: projects.map((p) => ({
          name: p.name,
          kind: p.kind,
          openingYear: p.openingYear,
          currentTravelMin: p.currentTravelMin,
          futureTravelMin: p.futureTravelMin,
        })),
        destinations: destinations.map((d) => ({
          name: d.name,
          annualVisitorsQuoted: d.annualVisitorsQuoted,
        })),
        travelComparisons,
      }
    )}`,
    config: {
      systemInstruction:
        `You are a senior urban transport planner and tourism geographer. Provide one crisp executive summary (2-3 sentences), 2-3 concrete urban-planning takeaways, and 2-3 tourism evolution takeaways grounded strictly in the provided data. Write every output string clearly in ${langName}.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          aiSummary: { type: Type.STRING },
          urbanPlanningTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
          tourismEvolutionTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'aiSummary',
          'urbanPlanningTakeaways',
          'tourismEvolutionTakeaways',
        ],
      },
    },
  });

  const synthesis = JSON.parse((synthesisResponse.text ?? '{}').trim()) as {
    aiSummary?: string;
    urbanPlanningTakeaways?: string[];
    tourismEvolutionTakeaways?: string[];
  };

  const allPoints: [number, number][] = [
    ...stations.map((s) => s.coordinates),
    ...destinations.map((d) => d.coordinates),
    ...projects.flatMap((p) => p.coordinates),
  ];
  const finalBbox = allPoints.length >= 2 ? computeBoundingBox(allPoints) : bbox;
  const years = projects.flatMap((p) => [p.announcedYear, p.openingYear]);
  const minYear = Math.min(2015, ...years);
  const maxYear = Math.max(2034, ...years);

  return {
    id: `corridor-${Date.now()}`,
    title: params.intent.title,
    cities: params.intent.cities,
    targetHub: params.intent.targetHub,
    keywords: params.intent.keywords,
    bbox: finalBbox,
    center: hubCoord,
    minYear,
    maxYear,
    defaultYear: 2026,
    extractionTimestamp,
    aiSummary:
      synthesis.aiSummary ||
      `Spatial and web synthesis completed for ${params.intent.title}.`,
    urbanPlanningTakeaways: synthesis.urbanPlanningTakeaways ?? [],
    tourismEvolutionTakeaways: synthesis.tourismEvolutionTakeaways ?? [],
    projects,
    stations,
    destinations,
    reachRings: params.valhallaMetrics.reachRings,
    travelComparisons,
    citations: allCitations,
    engineTelemetry: {
      searchEngine: params.searchEngineLabel,
      extractorEngine: params.extractorLabel,
      spatialEngine: params.spatialEngineLabel,
      routingEngine: params.valhallaMetrics.routingEngineLabel,
      aiModels: ['gemini-3.1-flash-lite', 'gemini-4-hydrogen (High Thinking)'],
      isFallbackSearch: !process.env.SEARXNG_URL,
      isLiveSpatial: params.isLiveSpatial,
    },
  };
}

/**
 * Step 4: Multi-turn Grounded Corridor Analyst Chatbot using ai.chats.create.
 */
export async function chatWithCorridorAnalyst(params: {
  messages: ChatMessage[];
  corridor: CorridorDossier;
  selectedYear: number;
  fastMode: boolean;
  language?: SupportedLanguage;
}): Promise<{ reply: string; modelUsed: string; citations: { title: string; url: string }[] }> {
  const ai = getAiClient();
  const langName = getLanguageEnglishName(params.language ?? 'en');
  const modelUsed = params.fastMode ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

  const corridorBrief = {
    title: params.corridor.title,
    targetHub: params.corridor.targetHub,
    selectedTimelineYear: params.selectedYear,
    aiSummary: params.corridor.aiSummary,
    projects: params.corridor.projects.map((p) => ({
      name: p.name,
      mode: p.mode,
      kind: p.kind,
      announcedYear: p.announcedYear,
      constructionStartYear: p.constructionStartYear,
      openingYear: p.openingYear,
      currentTravelMin: p.currentTravelMin,
      futureTravelMin: p.futureTravelMin,
      distanceKm: p.distanceKm,
      sourceUrls: p.sourceUrls,
    })),
    stations: params.corridor.stations.map((s) => ({
      name: s.name,
      centralityScore: s.centralityScore,
      trafficIntensity: s.trafficIntensity,
      trafficNote: s.trafficNote,
      dailyRidership: s.dailyRidership,
    })),
    destinations: params.corridor.destinations.map((d) => ({
      name: d.name,
      annualVisitorsQuoted: d.annualVisitorsQuoted,
      visitorQuote: d.visitorQuote,
      sourceUrls: d.sourceUrls,
    })),
    travelComparisons: params.corridor.travelComparisons,
    citations: params.corridor.citations.map((c) => ({ title: c.title, url: c.url })),
  };

  const priorTurns = params.messages.slice(0, -1).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }],
  }));

  const latestUserMsg =
    params.messages[params.messages.length - 1]?.content ||
    'Summarize the key bottlenecks in this corridor.';

  const chat = ai.chats.create({
    model: modelUsed,
    history: priorTurns,
    config: {
      systemInstruction: `You are CorridorAtlas Analyst, an urban transport planner and tourism spatial researcher.
Answer user questions strictly grounded in the current map corridor state and selected timeline year (${params.selectedYear}).
Respond clearly and naturally in ${langName} (unless the user explicitly asks in another language).
Always reference concrete project timelines, travel time deltas, station centrality/congestion notes, and quoted visitor figures with source URLs when relevant.
Keep responses crisp, well-structured, and factual.

CURRENT MAP DATA:
${JSON.stringify(corridorBrief)}`,
      ...(params.fastMode
        ? {}
        : { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }),
    },
  });

  const response = await chat.sendMessage({ message: latestUserMsg });
  const reply = (response.text ?? '').trim();

  return {
    reply: reply || 'No analytical output returned.',
    modelUsed,
    citations: params.corridor.citations
      .slice(0, 4)
      .map((c) => ({ title: c.title, url: c.url })),
  };
}
