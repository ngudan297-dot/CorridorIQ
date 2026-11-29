import React, { useMemo, useState } from 'react';
import { PRESET_CORRIDORS } from './data/presets.ts';
import {
  aggregateVisibleMapToGeoJSON,
  filterCorridorByYear,
  validateGeoJSON,
} from './lib/geospatial.ts';
import { runServerlessResearchFallback } from './lib/clientResearchFallback.ts';
import { getInitialLanguage, saveLanguagePreference } from './lib/i18n.ts';
import type {
  ChatMessage,
  CorridorDossier,
  MapLayerVisibility,
  MapViewportBounds,
  SupportedLanguage,
} from './types/corridor.ts';
import { TopBar } from './components/TopBar.tsx';
import { ResearchRail } from './components/ResearchRail.tsx';
import { CorridorMap } from './components/CorridorMap.tsx';
import { TimelineScrubber } from './components/TimelineScrubber.tsx';
import { DataDrawer } from './components/DataDrawer.tsx';

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const STORAGE_KEY = 'corridor-atlas-saved-corridors-v1';

export default function App() {
  const [language, setLanguage] = useState<SupportedLanguage>(() =>
    getInitialLanguage()
  );
  const [corridor, setCorridor] = useState<CorridorDossier>(PRESET_CORRIDORS[0]);
  const [savedCorridors, setSavedCorridors] = useState<CorridorDossier[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CorridorDossier[];
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [selectedYear, setSelectedYear] = useState<number>(
    PRESET_CORRIDORS[0].defaultYear
  );
  const [activeLayers, setActiveLayers] = useState<MapLayerVisibility>({
    existingRoutes: true,
    plannedProjects: true,
    stations: true,
    destinations: true,
    centralityHeatmap: true,
    reachRings: true,
  });
  const [mapBounds, setMapBounds] = useState<MapViewportBounds | null>(null);
  const [focusCoord, setFocusCoord] = useState<{
    coordinates: [number, number];
    label: string;
    nonce: number;
  } | null>(null);
  const [railOpen, setRailOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);

  const [isResearching, setIsResearching] = useState(false);
  const [researchStage, setResearchStage] = useState('');
  const [researchError, setResearchError] = useState<string | null>(null);

  const [chatHistoryByCorridor, setChatHistoryByCorridor] = useState<
    Record<string, ChatMessage[]>
  >({});

  const [lastExportSummary, setLastExportSummary] = useState<{
    featureCount: number;
    exportedAt: string;
    sampleSourceUrl: string;
  } | null>(null);

  const filtered = useMemo(
    () => filterCorridorByYear(corridor, selectedYear),
    [corridor, selectedYear]
  );

  const handleChangeLanguage = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    saveLanguagePreference(nextLang);
  };

  const handleSelectPreset = (preset: CorridorDossier) => {
    setCorridor(preset);
    setSelectedYear(preset.defaultYear);
    setResearchError(null);
    setLastExportSummary(null);
    setFocusCoord(null);
  };

  const handleToggleLayer = (key: keyof MapLayerVisibility) => {
    setActiveLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFocusLocation = (coordinates: [number, number], label: string) => {
    setFocusCoord({ coordinates, label, nonce: Date.now() });
  };

  const handleSubmitResearch = async (params: {
    prompt: string;
    cities: string;
    targetHub: string;
    keywords: string;
  }) => {
    setIsResearching(true);
    setResearchError(null);
    setResearchStage('');

    try {
      let dossier: CorridorDossier | undefined;
      let shouldUseServerless = false;

      try {
        const res = await fetch('/api/research', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...params, language }),
        });
        const contentType = res.headers.get('content-type') || '';
        if (
          res.status === 404 ||
          res.status === 405 ||
          res.status === 501 ||
          !contentType.includes('application/json')
        ) {
          shouldUseServerless = true;
        } else {
          const data = (await res.json()) as {
            dossier?: CorridorDossier;
            error?: string;
          };
          if (!res.ok || data.error || !data.dossier) {
            throw new Error(data.error || 'Spatial research request failed.');
          }
          dossier = data.dossier;
        }
      } catch (fetchErr) {
        if (fetchErr instanceof TypeError) {
          shouldUseServerless = true;
        } else {
          throw fetchErr;
        }
      }

      if (shouldUseServerless) {
        dossier = await runServerlessResearchFallback({ ...params, language });
      }

      if (dossier) {
        setCorridor(dossier);
        setSelectedYear(dossier.defaultYear);
        setLastExportSummary(null);
        setFocusCoord(null);
        setSavedCorridors((prev) => {
          const next = [
            dossier!,
            ...prev.filter((c) => c.id !== dossier!.id),
          ].slice(0, 6);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore quota errors
          }
          return next;
        });
      }
    } catch (err) {
      setResearchError(
        err instanceof Error
          ? err.message
          : 'Research pipeline encountered an unexpected error.'
      );
    } finally {
      setIsResearching(false);
      setResearchStage('');
    }
  };

  const handleBuildGeoJSON = () => {
    return aggregateVisibleMapToGeoJSON({
      corridor,
      selectedYear,
      activeLayers,
      mapBounds,
    });
  };

  const handleExportGeoJSON = () => {
    const fc = handleBuildGeoJSON();
    const validation = validateGeoJSON(fc);
    if (!validation.valid) {
      setResearchError(`GeoJSON validation warning: ${validation.errors[0]}`);
    }
    const slug = corridor.id.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    downloadFile(
      `${slug}-${selectedYear}.geojson`,
      JSON.stringify(fc, null, 2),
      'application/geo+json'
    );
    setLastExportSummary({
      featureCount: fc.features.length,
      exportedAt: fc.metadata.exportedAt,
      sampleSourceUrl:
        fc.features[0]?.properties.sourceUrls[0] ??
        fc.metadata.sourceUrls[0] ??
        'https://www.openstreetmap.org',
    });
    return fc;
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      selectedYear,
      language,
      activeLayers,
      corridor,
      filteredForYear: filtered,
    };
    const slug = corridor.id.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    downloadFile(
      `${slug}-${selectedYear}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const currentChatMessages = chatHistoryByCorridor[corridor.id] ?? [];
  const handleAppendChatMessage = (msg: ChatMessage) => {
    setChatHistoryByCorridor((prev) => ({
      ...prev,
      [corridor.id]: [...(prev[corridor.id] ?? []), msg],
    }));
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 text-slate-900">
      <TopBar
        presets={PRESET_CORRIDORS}
        activeCorridorId={corridor.id}
        onSelectPreset={handleSelectPreset}
        onExportGeoJSON={handleExportGeoJSON}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
        language={language}
        onChangeLanguage={handleChangeLanguage}
      />

      <main className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden relative">
        <ResearchRail
          initialCities={corridor.cities.join(', ')}
          initialTargetHub={corridor.targetHub}
          initialKeywords={corridor.keywords.join(', ')}
          isResearching={isResearching}
          researchStage={researchStage}
          researchError={researchError}
          activeLayers={activeLayers}
          savedCorridors={savedCorridors}
          activeCorridorId={corridor.id}
          language={language}
          onSelectSavedCorridor={handleSelectPreset}
          onToggleLayer={handleToggleLayer}
          onSubmitResearch={handleSubmitResearch}
          isOpen={railOpen}
          onToggleOpen={() => setRailOpen((o) => !o)}
        />

        <div className="relative flex-1 min-h-[480px] lg:min-h-0 flex flex-col overflow-hidden">
          <CorridorMap
            corridor={corridor}
            filtered={filtered}
            activeLayers={activeLayers}
            focusCoord={focusCoord}
            language={language}
            onBoundsChange={setMapBounds}
          />

          {/* Floating Bottom Timeline Scrubber */}
          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex justify-center z-10">
            <div className="pointer-events-auto w-full max-w-2xl">
              <TimelineScrubber
                minYear={corridor.minYear}
                maxYear={corridor.maxYear}
                selectedYear={selectedYear}
                defaultYear={corridor.defaultYear}
                onChangeYear={setSelectedYear}
                language={language}
                counts={filtered.counts}
              />
            </div>
          </div>
        </div>

        {drawerOpen && (
          <DataDrawer
            corridor={corridor}
            filtered={filtered}
            selectedYear={selectedYear}
            language={language}
            onChangeYear={setSelectedYear}
            onExportGeoJSON={handleExportGeoJSON}
            onBuildGeoJSON={handleBuildGeoJSON}
            onExportJSON={handleExportJSON}
            onFocusLocation={handleFocusLocation}
            lastExportSummary={lastExportSummary}
            chatMessages={currentChatMessages}
            onAppendChatMessage={handleAppendChatMessage}
            onCloseDrawer={() => setDrawerOpen(false)}
          />
        )}
      </main>
    </div>
  );
}
