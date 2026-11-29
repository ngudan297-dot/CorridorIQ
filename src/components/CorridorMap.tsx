import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type {
  CorridorDossier,
  CorridorPhaseStatus,
  MapLayerVisibility,
  MapViewportBounds,
  SupportedLanguage,
  TransportMode,
} from '../types/corridor.ts';
import type { YearFilteredCorridor } from '../lib/geospatial.ts';
import { getMessages, translateMode, translateStatus } from '../lib/i18n.ts';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface CorridorMapProps {
  corridor: CorridorDossier;
  filtered: YearFilteredCorridor;
  activeLayers: MapLayerVisibility;
  focusCoord: { coordinates: [number, number]; label: string; nonce: number } | null;
  language: SupportedLanguage;
  onBoundsChange: (bounds: MapViewportBounds) => void;
}

const BASEMAP_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'osm-raster': {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-raster-layer',
      type: 'raster',
      source: 'osm-raster',
      minzoom: 0,
      maxzoom: 19,
      paint: {
        'raster-saturation': -0.78,
        'raster-contrast': -0.06,
        'raster-brightness-min': 0.14,
      },
    },
  ],
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const CorridorMap: React.FC<CorridorMapProps> = ({
  corridor,
  filtered,
  activeLayers,
  focusCoord,
  language,
  onBoundsChange,
}) => {
  const msg = getMessages(language).map;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [cursorCoord, setCursorCoord] = useState<[number, number] | null>(null);

  const onBoundsChangeRef = useRef(onBoundsChange);
  onBoundsChangeRef.current = onBoundsChange;
  const languageRef = useRef<SupportedLanguage>(language);
  languageRef.current = language;

  // Mount MapLibre instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASEMAP_STYLE,
      center: corridor.center,
      zoom: 11,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right'
    );

    const emitBounds = () => {
      const b = map.getBounds();
      onBoundsChangeRef.current({
        west: Number(b.getWest().toFixed(5)),
        south: Number(b.getSouth().toFixed(5)),
        east: Number(b.getEast().toFixed(5)),
        north: Number(b.getNorth().toFixed(5)),
      });
    };

    map.on('load', () => {
      map.addSource('corridor-rings', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addSource('corridor-centrality', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addSource('corridor-existing', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addSource('corridor-planned', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addSource('corridor-stations', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addSource('corridor-destinations', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // 1. Reach rings
      map.addLayer({
        id: 'layer-rings-fill',
        type: 'fill',
        source: 'corridor-rings',
        paint: {
          'fill-color': '#2563eb',
          'fill-opacity': 0.06,
        },
      });
      map.addLayer({
        id: 'layer-rings-line',
        type: 'line',
        source: 'corridor-rings',
        paint: {
          'line-color': '#64748b',
          'line-width': 1.25,
          'line-dasharray': [4, 4],
          'line-opacity': 0.65,
        },
      });

      // 2. Hub centrality / traffic intensity halos
      map.addLayer({
        id: 'layer-centrality-halo',
        type: 'circle',
        source: 'corridor-centrality',
        paint: {
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['get', 'trafficIntensity'],
            40,
            18,
            100,
            42,
          ],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['get', 'trafficIntensity'],
            50,
            '#fbbf24',
            95,
            '#e11d48',
          ],
          'circle-opacity': 0.24,
          'circle-blur': 0.65,
        },
      });

      // 3. Existing operational corridors
      map.addLayer({
        id: 'layer-existing-line',
        type: 'line',
        source: 'corridor-existing',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': [
            'match',
            ['get', 'mode'],
            'highway',
            '#475569',
            'high_speed_rail',
            '#1d4ed8',
            '#059669',
          ],
          'line-width': 4,
          'line-opacity': 0.88,
        },
      });

      // 4. Planned / under-construction projects
      map.addLayer({
        id: 'layer-planned-line',
        type: 'line',
        source: 'corridor-planned',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': [
            'match',
            ['get', 'effectiveStatus'],
            'under_construction',
            '#d97706',
            '#2563eb',
          ],
          'line-width': 4.5,
          'line-dasharray': [2.5, 2],
          'line-opacity': 0.92,
        },
      });

      // 5. Stations & transit hubs
      map.addLayer({
        id: 'layer-stations-circle',
        type: 'circle',
        source: 'corridor-stations',
        paint: {
          'circle-radius': ['match', ['get', 'kind'], 'hub', 7.5, 5.5],
          'circle-color': '#2563eb',
          'circle-stroke-width': 2.2,
          'circle-stroke-color': '#ffffff',
        },
      });

      // 6. Tourism destinations
      map.addLayer({
        id: 'layer-destinations-circle',
        type: 'circle',
        source: 'corridor-destinations',
        paint: {
          'circle-radius': 6.5,
          'circle-color': '#e11d48',
          'circle-stroke-width': 2.2,
          'circle-stroke-color': '#ffffff',
        },
      });

      // Interactive click handlers
      const showPopup = (
        lngLat: maplibregl.LngLatLike,
        title: string,
        subtitle: string,
        detail: string,
        sourceUrl?: string
      ) => {
        popupRef.current?.remove();
        const activeMsg = getMessages(languageRef.current).map;
        const linkHtml = sourceUrl
          ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:600;color:#2563eb;text-decoration:underline;">${escapeHtml(activeMsg.viewCitation)}</a>`
          : '';
        popupRef.current = new maplibregl.Popup({ offset: 12, maxWidth: '280px' })
          .setLngLat(lngLat)
          .setHTML(
            `<div style="padding:10px 12px;">
              <div style="font-size:11px;font-weight:600;color:#64748b;margin-bottom:2px;">${escapeHtml(
                subtitle
              )}</div>
              <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">${escapeHtml(
                title
              )}</div>
              <div style="font-size:12px;color:#334155;line-height:1.45;">${escapeHtml(
                detail
              )}</div>
              ${linkHtml}
            </div>`
          )
          .addTo(map);
      };

      const interactiveLayers = [
        'layer-stations-circle',
        'layer-destinations-circle',
        'layer-existing-line',
        'layer-planned-line',
      ];

      for (const layerId of interactiveLayers) {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      }

      map.on('click', 'layer-stations-circle', (e: maplibregl.MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat || feat.geometry.type !== 'Point') return;
        const p = feat.properties ?? {};
        const activeMsg = getMessages(languageRef.current).map;
        showPopup(
          feat.geometry.coordinates as [number, number],
          String(p.name ?? 'Station'),
          `${activeMsg.centralityLabel} ${p.centralityScore ?? '—'} · ${activeMsg.trafficLabel} ${p.trafficIntensity ?? '—'}`,
          String(p.trafficNote ?? ''),
          p.primarySourceUrl ? String(p.primarySourceUrl) : undefined
        );
      });

      map.on('click', 'layer-destinations-circle', (e: maplibregl.MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat || feat.geometry.type !== 'Point') return;
        const p = feat.properties ?? {};
        showPopup(
          feat.geometry.coordinates as [number, number],
          String(p.name ?? 'Destination'),
          `${p.category ?? 'Landmark'} · ${p.annualVisitorsQuoted ?? ''}`,
          String(p.visitorQuote ?? ''),
          p.primarySourceUrl ? String(p.primarySourceUrl) : undefined
        );
      });

      const handleLineClick = (e: maplibregl.MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const p = feat.properties ?? {};
        const lang = languageRef.current;
        const activeMsg = getMessages(lang).map;
        const modeLabel = translateMode(
          (p.mode as TransportMode) || 'rail',
          lang
        );
        const statusLabel = translateStatus(
          (p.effectiveStatus as CorridorPhaseStatus) || 'planned',
          lang
        );
        showPopup(
          e.lngLat,
          String(p.name ?? 'Corridor'),
          `${modeLabel} · ${statusLabel} (${p.openingYear ?? ''})`,
          `${p.summary ?? ''} ${activeMsg.travelTimeLabel}: ${p.activeTravelMin ?? '—'} min (${p.distanceKm ?? '—'} km).`,
          p.primarySourceUrl ? String(p.primarySourceUrl) : undefined
        );
      };

      map.on('click', 'layer-existing-line', handleLineClick);
      map.on('click', 'layer-planned-line', handleLineClick);

      map.fitBounds(
        [
          [corridor.bbox[0], corridor.bbox[1]],
          [corridor.bbox[2], corridor.bbox[3]],
        ],
        { padding: 54, duration: 0 }
      );

      setMapReady(true);
      emitBounds();
    });

    map.on('moveend', emitBounds);
    map.on('mousemove', (e: maplibregl.MapMouseEvent) => {
      setCursorCoord([
        Number(e.lngLat.lng.toFixed(4)),
        Number(e.lngLat.lat.toFixed(4)),
      ]);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Fit bounds when corridor changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.fitBounds(
      [
        [corridor.bbox[0], corridor.bbox[1]],
        [corridor.bbox[2], corridor.bbox[3]],
      ],
      { padding: 54, duration: 650 }
    );
  }, [corridor.id, corridor.bbox, mapReady]);

  // Smooth fly-to when user clicks a project, station, or destination in the drawer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !focusCoord) return;
    map.flyTo({
      center: focusCoord.coordinates,
      zoom: Math.max(map.getZoom(), 12.5),
      duration: 650,
    });
    popupRef.current?.remove();
    popupRef.current = new maplibregl.Popup({ offset: 12, maxWidth: '240px' })
      .setLngLat(focusCoord.coordinates)
      .setHTML(
        `<div style="padding:8px 10px;font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(
          focusCoord.label
        )}</div>`
      )
      .addTo(map);
  }, [focusCoord, mapReady]);

  // Sync filtered GeoJSON layers & markers whenever year or layer toggles change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const existingProjects = filtered.activeProjects.filter(
      (p) => p.effectiveStatus === 'operational'
    );
    const plannedProjects = filtered.activeProjects.filter(
      (p) => p.effectiveStatus !== 'operational'
    );

    const setSourceData = (
      id: string,
      features: Array<{
        type: 'Feature';
        geometry:
          | { type: 'Point'; coordinates: [number, number] }
          | { type: 'LineString'; coordinates: [number, number][] }
          | { type: 'Polygon'; coordinates: [number, number][][] };
        properties: Record<string, unknown>;
      }>
    ) => {
      const src = map.getSource(id) as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData({
          type: 'FeatureCollection',
          features: features as unknown as Parameters<maplibregl.GeoJSONSource['setData']>[0] extends { features: infer F } ? F : never,
        } as Parameters<maplibregl.GeoJSONSource['setData']>[0]);
      }
    };

    setSourceData(
      'corridor-rings',
      filtered.reachRings.map((r) => ({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: r.coordinates },
        properties: { id: r.id, label: r.label, minutes: r.minutes },
      }))
    );

    setSourceData(
      'corridor-centrality',
      filtered.activeStations.map((s) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: s.coordinates },
        properties: {
          id: s.id,
          name: s.name,
          trafficIntensity: s.trafficIntensity,
          centralityScore: s.centralityScore,
        },
      }))
    );

    setSourceData(
      'corridor-existing',
      existingProjects.map((p) => ({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: p.coordinates },
        properties: {
          id: p.id,
          name: p.name,
          mode: p.mode,
          effectiveStatus: p.effectiveStatus,
          openingYear: p.openingYear,
          activeTravelMin: p.activeTravelMin,
          distanceKm: p.distanceKm,
          summary: p.summary,
          primarySourceUrl: p.sourceUrls[0] ?? '',
        },
      }))
    );

    setSourceData(
      'corridor-planned',
      plannedProjects.map((p) => ({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: p.coordinates },
        properties: {
          id: p.id,
          name: p.name,
          mode: p.mode,
          effectiveStatus: p.effectiveStatus,
          openingYear: p.openingYear,
          activeTravelMin: p.activeTravelMin,
          distanceKm: p.distanceKm,
          summary: p.summary,
          primarySourceUrl: p.sourceUrls[0] ?? '',
        },
      }))
    );

    setSourceData(
      'corridor-stations',
      filtered.activeStations.map((s) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: s.coordinates },
        properties: {
          id: s.id,
          name: s.name,
          kind: s.kind,
          centralityScore: s.centralityScore,
          trafficIntensity: s.trafficIntensity,
          trafficNote: s.trafficNote,
          primarySourceUrl: s.sourceUrls[0] ?? '',
        },
      }))
    );

    setSourceData(
      'corridor-destinations',
      filtered.activeDestinations.map((d) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: d.coordinates },
        properties: {
          id: d.id,
          name: d.name,
          category: d.category,
          annualVisitorsQuoted: d.annualVisitorsQuoted,
          visitorQuote: d.visitorQuote,
          primarySourceUrl: d.sourceUrls[0] ?? '',
        },
      }))
    );

    const setVis = (layerId: string, visible: boolean) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
      }
    };

    setVis('layer-rings-fill', activeLayers.reachRings);
    setVis('layer-rings-line', activeLayers.reachRings);
    setVis('layer-centrality-halo', activeLayers.centralityHeatmap);
    setVis('layer-existing-line', activeLayers.existingRoutes);
    setVis('layer-planned-line', activeLayers.plannedProjects);
    setVis('layer-stations-circle', activeLayers.stations);
    setVis('layer-destinations-circle', activeLayers.destinations);

    // Refresh clean HTML label markers with spatial collision filtering so dense clusters stay readable
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const placedCoords: [number, number][] = [];
    const spanLng = Math.max(0.05, corridor.bbox[2] - corridor.bbox[0]);
    const spanLat = Math.max(0.05, corridor.bbox[3] - corridor.bbox[1]);
    const isClearOfPlaced = (coord: [number, number]) =>
      placedCoords.every(
        (p) =>
          Math.abs(p[0] - coord[0]) / spanLng > 0.16 ||
          Math.abs(p[1] - coord[1]) / spanLat > 0.12
      );

    if (activeLayers.stations) {
      const sortedHubs = [...filtered.activeStations]
        .filter((s) => s.kind === 'hub')
        .sort((a, b) => b.centralityScore - a.centralityScore);

      for (const st of sortedHubs) {
        if (!isClearOfPlaced(st.coordinates)) continue;
        placedCoords.push(st.coordinates);
        const el = document.createElement('div');
        el.className =
          'pointer-events-none px-1.5 py-0.5 rounded bg-white/95 border border-slate-300 text-[10px] font-semibold text-slate-800 shadow-xs whitespace-nowrap max-w-[165px] truncate';
        el.textContent = st.name;
        const marker = new maplibregl.Marker({
          element: el,
          anchor: 'bottom',
          offset: [0, -10],
        })
          .setLngLat(st.coordinates)
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    if (activeLayers.destinations) {
      for (const dest of filtered.activeDestinations.slice(0, 4)) {
        if (!isClearOfPlaced(dest.coordinates)) continue;
        placedCoords.push(dest.coordinates);
        const el = document.createElement('div');
        el.className =
          'pointer-events-none px-1.5 py-0.5 rounded bg-rose-50/95 border border-rose-200 text-[10px] font-semibold text-rose-900 shadow-xs whitespace-nowrap max-w-[165px] truncate';
        el.textContent = dest.name;
        const marker = new maplibregl.Marker({
          element: el,
          anchor: 'top',
          offset: [0, 10],
        })
          .setLngLat(dest.coordinates)
          .addTo(map);
        markersRef.current.push(marker);
      }
    }
  }, [filtered, activeLayers, mapReady]);

  const handleFitBounds = () => {
    mapRef.current?.fitBounds(
      [
        [corridor.bbox[0], corridor.bbox[1]],
        [corridor.bbox[2], corridor.bbox[3]],
      ],
      { padding: 54, duration: 500 }
    );
  };

  return (
    <div
      data-testid="corridor-map-stage"
      data-selected-year={filtered.year}
      data-active-projects={filtered.activeProjects.length}
      className="relative flex-1 h-full min-h-[420px] bg-slate-100 overflow-hidden"
    >
      <div
        ref={containerRef}
        className="w-full h-full cursor-crosshair"
        aria-label={`Interactive MapLibre corridor map for ${corridor.title}`}
      />

      {/* Top-left Stacked Title & Compact Single-Row Legend */}
      <div className="pointer-events-none absolute top-3 left-3 right-16 flex flex-col items-start gap-2 z-10">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-2 shadow-xs max-w-md">
          <h1 className="font-display text-sm font-bold text-slate-900 leading-snug">
            {corridor.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
            <span>
              {msg.targetHub}: {corridor.targetHub}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              {filtered.activeProjects.length} {msg.activeLines}
            </span>
            {cursorCoord && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {cursorCoord[1]}, {cursorCoord[0]}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="pointer-events-auto hidden sm:flex items-center gap-3.5 bg-white/92 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-1.5 text-[11px] text-slate-700 shadow-xs whitespace-nowrap">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" />
            <span>{msg.legend.existing}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" />
            <span>{msg.legend.building}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-blue-600 inline-block" />
            <span>{msg.legend.planned}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            <span>{msg.legend.station}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
            <span>{msg.legend.attraction}</span>
          </span>
        </div>
      </div>

      {/* Top-right Map Zoom & Fit Controls */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label={msg.zoomIn}
          className="w-9 h-9 bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label={msg.zoomOut}
          className="w-9 h-9 bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleFitBounds}
          aria-label={msg.resetView}
          className="w-9 h-9 bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
