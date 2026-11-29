import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateVisibleMapToGeoJSON,
  computeBoundingBox,
  createReachRingPolygon,
  filterCorridorByYear,
  getProjectStatusForYear,
  haversineKm,
  validateGeoJSON,
} from './geospatial.ts';
import { PRESET_CORRIDORS } from '../data/presets.ts';

test('haversineKm computes accurate geodesic distance', () => {
  // Lisbon Rossio to Sintra (~22-24 km straight line)
  const km = haversineKm([-9.1406, 38.7145], [-9.3863, 38.7995]);
  assert.ok(km > 20 && km < 26, `Expected 20-26 km, got ${km}`);
});

test('createReachRingPolygon produces closed GeoJSON polygon ring', () => {
  const poly = createReachRingPolygon([-9.3863, 38.7995], 5, 24);
  assert.equal(poly.length, 1);
  assert.equal(poly[0].length, 25);
  assert.deepEqual(poly[0][0], poly[0][poly[0].length - 1]);
});

test('getProjectStatusForYear transitions accurately across lifecycle', () => {
  const planned = {
    kind: 'planned' as const,
    announcedYear: 2022,
    constructionStartYear: 2025,
    openingYear: 2029,
  };
  assert.equal(getProjectStatusForYear(planned, 2020), 'upcoming');
  assert.equal(getProjectStatusForYear(planned, 2023), 'planned');
  assert.equal(getProjectStatusForYear(planned, 2026), 'under_construction');
  assert.equal(getProjectStatusForYear(planned, 2030), 'operational');
});

test('filterCorridorByYear hides future unannounced projects and updates travel time after openingYear', () => {
  const lisbon = PRESET_CORRIDORS[0];
  const early = filterCorridorByYear(lisbon, 2016);
  const late = filterCorridorByYear(lisbon, 2033);

  assert.ok(
    early.activeProjects.length < late.activeProjects.length,
    'Later year should expose newly announced/completed infrastructure'
  );
  assert.ok(early.counts.upcomingHidden > 0);
  assert.equal(late.counts.upcomingHidden, 0);

  const compEarly = early.travelComparisons.find((c) => c.openingYear >= 2028);
  const compLate = late.travelComparisons.find((c) => c.openingYear >= 2028);
  assert.ok(compEarly && compLate);
  assert.equal(compEarly.phaseActive, false);
  assert.equal(compEarly.effectiveMinutes, compEarly.currentMinutes);
  assert.equal(compLate.phaseActive, true);
  assert.equal(compLate.effectiveMinutes, compLate.futureMinutes);
});

test('aggregateVisibleMapToGeoJSON respects activeLayers, bounds, and embeds sourceUrls + extractionTimestamp on every feature', () => {
  const lisbon = PRESET_CORRIDORS[0];
  const allVisible = aggregateVisibleMapToGeoJSON({
    corridor: lisbon,
    selectedYear: 2028,
    activeLayers: {
      existingRoutes: true,
      plannedProjects: true,
      stations: true,
      destinations: true,
      centralityHeatmap: true,
      reachRings: true,
    },
  });

  const validation = validateGeoJSON(allVisible);
  assert.equal(validation.valid, true, validation.errors.join('; '));
  assert.ok(allVisible.features.length >= 6);

  for (const feature of allVisible.features) {
    assert.ok(
      Array.isArray(feature.properties.sourceUrls) &&
        feature.properties.sourceUrls.length > 0,
      `Feature ${feature.id} missing sourceUrls`
    );
    assert.ok(
      !Number.isNaN(Date.parse(feature.properties.extractionTimestamp)),
      `Feature ${feature.id} missing valid extractionTimestamp`
    );
    assert.ok(
      feature.properties.aiSynthesizedMetadata.corridorSummary.length > 10,
      `Feature ${feature.id} missing AI metadata`
    );
  }

  // Layer toggling should exclude stations & destinations when turned off
  const routesOnly = aggregateVisibleMapToGeoJSON({
    corridor: lisbon,
    selectedYear: 2028,
    activeLayers: {
      existingRoutes: true,
      plannedProjects: true,
      stations: false,
      destinations: false,
      centralityHeatmap: false,
      reachRings: false,
    },
  });

  assert.ok(
    routesOnly.features.every((f) => f.properties.featureType === 'route')
  );

  // Bounding box check
  const bbox = computeBoundingBox([
    [-9.3863, 38.7995],
    [-9.1406, 38.7145],
  ]);
  assert.ok(bbox[0] < -9.3863 && bbox[2] > -9.1406);
});
