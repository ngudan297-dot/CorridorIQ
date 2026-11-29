import type {
  CorridorDossier,
  CorridorPhaseStatus,
  FilteredInfrastructureProject,
  InfrastructureProject,
  MapLayerVisibility,
  MapViewportBounds,
  ReachRing,
  StationNode,
  TourismDestination,
  TravelTimeComparison,
} from '../types/corridor.ts';

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function createReachRingPolygon(
  center: [number, number],
  radiusKm: number,
  segments = 48
): [number, number][][] {
  const [lng, lat] = center;
  const latRad = toRad(lat);
  const lngRad = toRad(lng);
  const angularDistance = radiusKm / EARTH_RADIUS_KM;
  const ring: [number, number][] = [];

  for (let i = 0; i < segments; i++) {
    const bearing = (2 * Math.PI * i) / segments;
    const destLat = Math.asin(
      Math.sin(latRad) * Math.cos(angularDistance) +
        Math.cos(latRad) * Math.sin(angularDistance) * Math.cos(bearing)
    );
    const destLng =
      lngRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latRad),
        Math.cos(angularDistance) - Math.sin(latRad) * Math.sin(destLat)
      );
    ring.push([
      Number(toDeg(destLng).toFixed(5)),
      Number(toDeg(destLat).toFixed(5)),
    ]);
  }
  if (ring.length > 0) {
    ring.push([...ring[0]]);
  }
  return [ring];
}

export function computeBoundingBox(
  points: [number, number][]
): [number, number, number, number] {
  if (points.length === 0) {
    return [-9.5, 38.6, -9.0, 38.9];
  }
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [lng, lat] of points) {
    if (lng < west) west = lng;
    if (lat < south) south = lat;
    if (lng > east) east = lng;
    if (lat > north) north = lat;
  }
  const padLng = Math.max(0.03, (east - west) * 0.15);
  const padLat = Math.max(0.03, (north - south) * 0.15);
  return [
    Number((west - padLng).toFixed(4)),
    Number((south - padLat).toFixed(4)),
    Number((east + padLng).toFixed(4)),
    Number((north + padLat).toFixed(4)),
  ];
}

export function getProjectStatusForYear(
  project: Pick<
    InfrastructureProject,
    'kind' | 'announcedYear' | 'constructionStartYear' | 'openingYear'
  >,
  year: number
): CorridorPhaseStatus {
  if (project.kind === 'existing' || year >= project.openingYear) {
    return year >= project.openingYear || project.kind === 'existing'
      ? 'operational'
      : 'upcoming';
  }
  if (year >= project.constructionStartYear) {
    return 'under_construction';
  }
  if (year >= project.announcedYear) {
    return 'planned';
  }
  return 'upcoming';
}

export interface YearFilteredCorridor {
  year: number;
  activeProjects: FilteredInfrastructureProject[];
  upcomingProjects: InfrastructureProject[];
  activeStations: StationNode[];
  activeDestinations: TourismDestination[];
  reachRings: ReachRing[];
  travelComparisons: (TravelTimeComparison & {
    effectiveMinutes: number;
    phaseActive: boolean;
  })[];
  counts: {
    operational: number;
    underConstruction: number;
    planned: number;
    upcomingHidden: number;
  };
}

export function filterCorridorByYear(
  corridor: CorridorDossier,
  year: number
): YearFilteredCorridor {
  const activeProjects: FilteredInfrastructureProject[] = [];
  const upcomingProjects: InfrastructureProject[] = [];
  let operational = 0;
  let underConstruction = 0;
  let planned = 0;

  for (const project of corridor.projects) {
    const status = getProjectStatusForYear(project, year);
    if (status === 'upcoming') {
      upcomingProjects.push(project);
      continue;
    }
    if (status === 'operational') operational += 1;
    if (status === 'under_construction') underConstruction += 1;
    if (status === 'planned') planned += 1;

    activeProjects.push({
      ...project,
      effectiveStatus: status,
      activeTravelMin:
        status === 'operational'
          ? project.futureTravelMin
          : project.currentTravelMin,
    });
  }

  const activeStations = corridor.stations.filter(
    (st) => st.activeFromYear <= year
  );
  const activeDestinations = corridor.destinations.filter(
    (dest) => dest.activeFromYear <= year
  );

  const travelComparisons = corridor.travelComparisons.map((tc) => {
    const phaseActive = year >= tc.openingYear;
    return {
      ...tc,
      phaseActive,
      effectiveMinutes: phaseActive ? tc.futureMinutes : tc.currentMinutes,
    };
  });

  return {
    year,
    activeProjects,
    upcomingProjects,
    activeStations,
    activeDestinations,
    reachRings: corridor.reachRings,
    travelComparisons,
    counts: {
      operational,
      underConstruction,
      planned,
      upcomingHidden: upcomingProjects.length,
    },
  };
}

export function isCoordinateInBounds(
  coord: [number, number],
  bounds?: MapViewportBounds | null
): boolean {
  if (!bounds) return true;
  const [lng, lat] = coord;
  return (
    lng >= bounds.west &&
    lng <= bounds.east &&
    lat >= bounds.south &&
    lat <= bounds.north
  );
}

export function isLineInBounds(
  coords: [number, number][],
  bounds?: MapViewportBounds | null
): boolean {
  if (!bounds) return true;
  return coords.some((c) => isCoordinateInBounds(c, bounds));
}

export interface AggregatedGeoJSONFeature {
  type: 'Feature';
  id: string;
  geometry:
    | { type: 'Point'; coordinates: [number, number] }
    | { type: 'LineString'; coordinates: [number, number][] }
    | { type: 'Polygon'; coordinates: [number, number][][] };
  properties: {
    id: string;
    featureType: 'route' | 'station' | 'destination' | 'reach_ring';
    name: string;
    category: string;
    statusForYear: string;
    selectedYear: number;
    sourceUrls: string[];
    extractionTimestamp: string;
    aiSynthesizedMetadata: {
      corridorTitle: string;
      corridorSummary: string;
      urbanPlanningTakeaway: string;
      tourismEvolutionTakeaway: string;
      travelTimeMinutes?: number;
      futureTravelTimeMinutes?: number;
      distanceKm?: number;
      visitorFigure?: string;
      centralityScore?: number;
      trafficIntensity?: number;
      engineSummary: string;
    };
  };
}

export interface AggregatedGeoJSONCollection {
  type: 'FeatureCollection';
  metadata: {
    corridorId: string;
    corridorTitle: string;
    targetHub: string;
    selectedYear: number;
    exportedAt: string;
    researchExtractionTimestamp: string;
    featureCount: number;
    sourceUrls: string[];
    aiSummary: string;
    urbanPlanningTakeaways: string[];
    tourismEvolutionTakeaways: string[];
  };
  features: AggregatedGeoJSONFeature[];
}

export function aggregateVisibleMapToGeoJSON(params: {
  corridor: CorridorDossier;
  selectedYear: number;
  activeLayers: MapLayerVisibility;
  mapBounds?: MapViewportBounds | null;
  exportedAt?: string;
}): AggregatedGeoJSONCollection {
  const { corridor, selectedYear, activeLayers, mapBounds } = params;
  const exportedAt = params.exportedAt ?? new Date().toISOString();
  const filtered = filterCorridorByYear(corridor, selectedYear);

  const fallbackUrls = corridor.citations
    .map((c) => c.url)
    .filter((u) => Boolean(u));

  const resolveUrls = (urls: string[]): string[] => {
    const cleaned = urls.filter((u) => typeof u === 'string' && u.length > 0);
    if (cleaned.length > 0) return Array.from(new Set(cleaned));
    return fallbackUrls.length > 0
      ? fallbackUrls
      : ['https://www.openstreetmap.org'];
  };

  const baseAiMeta = {
    corridorTitle: corridor.title,
    corridorSummary: corridor.aiSummary,
    urbanPlanningTakeaway:
      corridor.urbanPlanningTakeaways[0] ?? corridor.aiSummary,
    tourismEvolutionTakeaway:
      corridor.tourismEvolutionTakeaways[0] ?? corridor.aiSummary,
    engineSummary: `${corridor.engineTelemetry.spatialEngine} + ${corridor.engineTelemetry.routingEngine} + ${corridor.engineTelemetry.aiModels.join(', ')}`,
  };

  const features: AggregatedGeoJSONFeature[] = [];

  for (const project of filtered.activeProjects) {
    const isExisting = project.effectiveStatus === 'operational';
    const visibleByLayer = isExisting
      ? activeLayers.existingRoutes
      : activeLayers.plannedProjects;
    if (!visibleByLayer) continue;
    if (!isLineInBounds(project.coordinates, mapBounds)) continue;
    if (project.coordinates.length < 2) continue;

    features.push({
      type: 'Feature',
      id: project.id,
      geometry: {
        type: 'LineString',
        coordinates: project.coordinates,
      },
      properties: {
        id: project.id,
        featureType: 'route',
        name: project.name,
        category: project.mode,
        statusForYear: project.effectiveStatus,
        selectedYear,
        sourceUrls: resolveUrls(project.sourceUrls),
        extractionTimestamp:
          project.extractionTimestamp || corridor.extractionTimestamp,
        aiSynthesizedMetadata: {
          ...baseAiMeta,
          travelTimeMinutes: project.activeTravelMin,
          futureTravelTimeMinutes: project.futureTravelMin,
          distanceKm: project.distanceKm,
        },
      },
    });
  }

  if (activeLayers.stations) {
    for (const station of filtered.activeStations) {
      if (!isCoordinateInBounds(station.coordinates, mapBounds)) continue;
      features.push({
        type: 'Feature',
        id: station.id,
        geometry: {
          type: 'Point',
          coordinates: station.coordinates,
        },
        properties: {
          id: station.id,
          featureType: 'station',
          name: station.name,
          category: station.kind,
          statusForYear: 'operational',
          selectedYear,
          sourceUrls: resolveUrls(station.sourceUrls),
          extractionTimestamp:
            station.extractionTimestamp || corridor.extractionTimestamp,
          aiSynthesizedMetadata: {
            ...baseAiMeta,
            centralityScore: station.centralityScore,
            trafficIntensity: station.trafficIntensity,
          },
        },
      });
    }
  }

  if (activeLayers.destinations) {
    for (const dest of filtered.activeDestinations) {
      if (!isCoordinateInBounds(dest.coordinates, mapBounds)) continue;
      features.push({
        type: 'Feature',
        id: dest.id,
        geometry: {
          type: 'Point',
          coordinates: dest.coordinates,
        },
        properties: {
          id: dest.id,
          featureType: 'destination',
          name: dest.name,
          category: dest.category,
          statusForYear: 'operational',
          selectedYear,
          sourceUrls: resolveUrls(dest.sourceUrls),
          extractionTimestamp:
            dest.extractionTimestamp || corridor.extractionTimestamp,
          aiSynthesizedMetadata: {
            ...baseAiMeta,
            visitorFigure: dest.annualVisitorsQuoted,
          },
        },
      });
    }
  }

  if (activeLayers.reachRings) {
    for (const ring of filtered.reachRings) {
      if (!isCoordinateInBounds(ring.center, mapBounds)) continue;
      if (ring.coordinates.length === 0 || ring.coordinates[0].length < 4) {
        continue;
      }
      features.push({
        type: 'Feature',
        id: ring.id,
        geometry: {
          type: 'Polygon',
          coordinates: ring.coordinates,
        },
        properties: {
          id: ring.id,
          featureType: 'reach_ring',
          name: ring.label,
          category: `${ring.mode}_${ring.minutes}m`,
          statusForYear: 'operational',
          selectedYear,
          sourceUrls: resolveUrls(ring.sourceUrls),
          extractionTimestamp:
            ring.extractionTimestamp || corridor.extractionTimestamp,
          aiSynthesizedMetadata: {
            ...baseAiMeta,
            travelTimeMinutes: ring.minutes,
          },
        },
      });
    }
  }

  const allSourceUrls = Array.from(
    new Set([
      ...fallbackUrls,
      ...features.flatMap((f) => f.properties.sourceUrls),
    ])
  );

  return {
    type: 'FeatureCollection',
    metadata: {
      corridorId: corridor.id,
      corridorTitle: corridor.title,
      targetHub: corridor.targetHub,
      selectedYear,
      exportedAt,
      researchExtractionTimestamp: corridor.extractionTimestamp,
      featureCount: features.length,
      sourceUrls: allSourceUrls,
      aiSummary: corridor.aiSummary,
      urbanPlanningTakeaways: corridor.urbanPlanningTakeaways,
      tourismEvolutionTakeaways: corridor.tourismEvolutionTakeaways,
    },
    features,
  };
}

export function validateGeoJSON(fc: unknown): {
  valid: boolean;
  errors: string[];
  featureCount: number;
} {
  const errors: string[] = [];
  if (!fc || typeof fc !== 'object') {
    return { valid: false, errors: ['GeoJSON root must be an object'], featureCount: 0 };
  }
  const obj = fc as Partial<AggregatedGeoJSONCollection>;
  if (obj.type !== 'FeatureCollection') {
    errors.push('Root type must be FeatureCollection');
  }
  if (!Array.isArray(obj.features)) {
    errors.push('features must be an array');
    return { valid: false, errors, featureCount: 0 };
  }

  obj.features.forEach((feature, idx) => {
    if (feature.type !== 'Feature') {
      errors.push(`Feature[${idx}] type must be Feature`);
    }
    if (!feature.geometry || !feature.geometry.type) {
      errors.push(`Feature[${idx}] missing geometry`);
    } else if (feature.geometry.type === 'Point') {
      const coords = feature.geometry.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) {
        errors.push(`Feature[${idx}] invalid Point coordinates`);
      }
    } else if (feature.geometry.type === 'LineString') {
      const coords = feature.geometry.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) {
        errors.push(`Feature[${idx}] invalid LineString coordinates`);
      }
    } else if (feature.geometry.type === 'Polygon') {
      const rings = feature.geometry.coordinates;
      if (
        !Array.isArray(rings) ||
        rings.length === 0 ||
        rings[0].length < 4
      ) {
        errors.push(`Feature[${idx}] invalid Polygon coordinates`);
      }
    }

    const props = feature.properties;
    if (!props) {
      errors.push(`Feature[${idx}] missing properties`);
    } else {
      if (!Array.isArray(props.sourceUrls) || props.sourceUrls.length === 0) {
        errors.push(`Feature[${idx}] missing non-empty sourceUrls`);
      }
      if (
        typeof props.extractionTimestamp !== 'string' ||
        Number.isNaN(Date.parse(props.extractionTimestamp))
      ) {
        errors.push(`Feature[${idx}] invalid extractionTimestamp`);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    featureCount: obj.features.length,
  };
}
