import React, { useState } from 'react';
import { Layers, Search, AlertCircle, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { MapLayerVisibility } from '../types/corridor.ts';

interface ResearchRailProps {
  initialCities: string;
  initialTargetHub: string;
  initialKeywords: string;
  isResearching: boolean;
  researchStage: string;
  researchError: string | null;
  activeLayers: MapLayerVisibility;
  onToggleLayer: (key: keyof MapLayerVisibility) => void;
  onSubmitResearch: (params: {
    prompt: string;
    cities: string;
    targetHub: string;
    keywords: string;
  }) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

const LAYER_OPTIONS: {
  key: keyof MapLayerVisibility;
  label: string;
  swatchClass: string;
}[] = [
  { key: 'existingRoutes', label: 'Existing Roads & Rail', swatchClass: 'bg-emerald-600' },
  { key: 'plannedProjects', label: 'Planned & Active Projects', swatchClass: 'bg-amber-600' },
  { key: 'stations', label: 'Stations & Transit Hubs', swatchClass: 'bg-blue-600' },
  { key: 'destinations', label: 'Tourism Destinations', swatchClass: 'bg-rose-600' },
  { key: 'centralityHeatmap', label: 'Hub Centrality & Traffic', swatchClass: 'bg-rose-300' },
  { key: 'reachRings', label: 'Valhalla Reach Rings', swatchClass: 'bg-slate-400' },
];

export const ResearchRail: React.FC<ResearchRailProps> = ({
  initialCities,
  initialTargetHub,
  initialKeywords,
  isResearching,
  researchStage,
  researchError,
  activeLayers,
  onToggleLayer,
  onSubmitResearch,
  isOpen,
  onToggleOpen,
}) => {
  const [cities, setCities] = useState(initialCities);
  const [targetHub, setTargetHub] = useState(initialTargetHub);
  const [keywords, setKeywords] = useState(initialKeywords);
  const [prompt, setPrompt] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  React.useEffect(() => {
    setCities(initialCities);
    setTargetHub(initialTargetHub);
    setKeywords(initialKeywords);
    setValidationError(null);
  }, [initialCities, initialTargetHub, initialKeywords]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cities.trim() && !targetHub.trim() && !prompt.trim()) {
      setValidationError(
        'Enter at least one city, central hub, or corridor prompt to start spatial research.'
      );
      return;
    }
    setValidationError(null);
    onSubmitResearch({
      prompt: prompt.trim(),
      cities: cities.trim(),
      targetHub: targetHub.trim(),
      keywords: keywords.trim(),
    });
  };

  if (!isOpen) {
    return (
      <div className="absolute top-3 left-3 z-20">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Expand research and layers panel"
          className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg shadow-sm text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
          <span>Research & Layers</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Corridor research controls and map layers"
      className="w-full lg:w-[340px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full lg:overflow-y-auto z-20"
    >
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Global Spatial Research
        </h2>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Collapse research and layers panel"
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-3.5 border-b border-slate-200">
        <div>
          <label
            htmlFor="research-cities"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Cities or Corridor
          </label>
          <input
            id="research-cities"
            type="text"
            value={cities}
            onChange={(e) => setCities(e.target.value)}
            placeholder="e.g. Kyoto, Uji, Nara, Osaka"
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>

        <div>
          <label
            htmlFor="research-hub"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Central Destination / Target Hub
          </label>
          <input
            id="research-hub"
            type="text"
            value={targetHub}
            onChange={(e) => setTargetHub(e.target.value)}
            placeholder="e.g. Sintra Historic Centre"
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>

        <div>
          <label
            htmlFor="research-keywords"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Research Keywords
          </label>
          <input
            id="research-keywords"
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g. rail expansion, congestion, visitor numbers"
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>

        <div>
          <label
            htmlFor="research-prompt"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Natural-Language Brief (Optional)
          </label>
          <textarea
            id="research-prompt"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Compare planned rail upgrades vs current road congestion and tourism pressure"
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 resize-none"
          />
        </div>

        {(validationError || researchError) && (
          <div
            role="alert"
            className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
            <span>{validationError || researchError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isResearching}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {isResearching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{researchStage || 'Researching Corridor...'}</span>
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run Spatial Research</span>
            </>
          )}
        </button>
      </form>

      {/* Map Layers Panel */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <Layers className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>MapLibre Layers</span>
        </div>

        <div className="space-y-1.5">
          {LAYER_OPTIONS.map((layer) => {
            const checked = activeLayers[layer.key];
            return (
              <label
                key={layer.key}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
                  <span
                    className={`w-2.5 h-2.5 rounded-sm shrink-0 ${layer.swatchClass}`}
                    aria-hidden="true"
                  />
                  <span>{layer.label}</span>
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleLayer(layer.key)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Spatial & Research Stack Provenance */}
      <div className="mt-auto p-4 border-t border-slate-200 bg-slate-50/70">
        <p className="text-xs font-semibold text-slate-700 mb-1.5">
          Open Spatial & AI Pipeline
        </p>
        <p className="text-xs text-slate-500 leading-relaxed">
          Combines SearXNG / open-web extraction, OSM Overpass & Overture-compatible geometry, Valhalla routing reach rings, and Gemini synthesis.
        </p>
      </div>
    </aside>
  );
};
