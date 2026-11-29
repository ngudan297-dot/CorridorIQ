export type SupportedLanguage =
  | 'en'
  | 'es'
  | 'fr'
  | 'pt'
  | 'de'
  | 'it'
  | 'ja'
  | 'zh';

export type CorridorPhaseStatus =
  | 'operational'
  | 'under_construction'
  | 'planned'
  | 'upcoming';

export type TransportMode =
  | 'rail'
  | 'high_speed_rail'
  | 'metro'
  | 'tram'
  | 'highway'
  | 'cable_car'
  | 'ferry';

export type ResearchEngineTag =
  | 'searxng'
  | 'crawl4ai'
  | 'gemini_grounding'
  | 'overture_osm'
  | 'valhalla'
  | 'curated_atlas';

export interface SourceCitation {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  extractionTimestamp: string;
  engine: ResearchEngineTag;
}

export interface InfrastructureProject {
  id: string;
  name: string;
  mode: TransportMode;
  kind: 'existing' | 'planned';
  announcedYear: number;
  constructionStartYear: number;
  openingYear: number;
  currentTravelMin: number;
  futureTravelMin: number;
  distanceKm: number;
  coordinates: [number, number][];
  summary: string;
  sourceUrls: string[];
  extractionTimestamp: string;
}

export interface FilteredInfrastructureProject extends InfrastructureProject {
  effectiveStatus: CorridorPhaseStatus;
  activeTravelMin: number;
}

export interface StationNode {
  id: string;
  name: string;
  kind: 'station' | 'hub';
  coordinates: [number, number];
  lines: string[];
  dailyRidership?: string;
  centralityScore: number; // 0-100
  trafficIntensity: number; // 0-100
  activeFromYear: number;
  trafficNote: string;
  sourceUrls: string[];
  extractionTimestamp: string;
}

export interface TourismDestination {
  id: string;
  name: string;
  category: string;
  coordinates: [number, number];
  annualVisitorsQuoted: string;
  visitorQuote: string;
  activeFromYear: number;
  sourceUrls: string[];
  extractionTimestamp: string;
}

export interface ReachRing {
  id: string;
  label: string;
  minutes: number;
  mode: 'auto' | 'transit' | 'pedestrian';
  coordinates: [number, number][][];
  center: [number, number];
  sourceUrls: string[];
  extractionTimestamp: string;
}

export interface TravelTimeComparison {
  id: string;
  origin: string;
  destination: string;
  mode: TransportMode;
  baselineDistanceKm: number;
  currentMinutes: number;
  futureMinutes: number;
  openingYear: number;
  congestionNote: string;
  sourceUrls: string[];
  extractionTimestamp: string;
}

export interface EngineStatusSummary {
  searchEngine: string;
  extractorEngine: string;
  spatialEngine: string;
  routingEngine: string;
  aiModels: string[];
  isFallbackSearch?: boolean;
  isLiveSpatial?: boolean;
}

export interface CorridorDossier {
  id: string;
  title: string;
  cities: string[];
  targetHub: string;
  keywords: string[];
  bbox: [number, number, number, number]; // [west, south, east, north]
  center: [number, number]; // [lng, lat]
  minYear: number;
  maxYear: number;
  defaultYear: number;
  extractionTimestamp: string;
  aiSummary: string;
  urbanPlanningTakeaways: string[];
  tourismEvolutionTakeaways: string[];
  projects: InfrastructureProject[];
  stations: StationNode[];
  destinations: TourismDestination[];
  reachRings: ReachRing[];
  travelComparisons: TravelTimeComparison[];
  citations: SourceCitation[];
  engineTelemetry: EngineStatusSummary;
}

export interface MapLayerVisibility {
  existingRoutes: boolean;
  plannedProjects: boolean;
  stations: boolean;
  destinations: boolean;
  centralityHeatmap: boolean;
  reachRings: boolean;
}

export interface MapViewportBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string;
  timestamp: string;
  citations?: { title: string; url: string }[];
}
