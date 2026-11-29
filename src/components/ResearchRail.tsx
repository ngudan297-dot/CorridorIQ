import React, { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Layers,
  Loader2,
  Search,
} from 'lucide-react';
import type {
  CorridorDossier,
  MapLayerVisibility,
  SupportedLanguage,
} from '../types/corridor.ts';
import { getMessages } from '../lib/i18n.ts';

interface ResearchRailProps {
  initialCities: string;
  initialTargetHub: string;
  initialKeywords: string;
  isResearching: boolean;
  researchStage: string;
  researchError: string | null;
  activeLayers: MapLayerVisibility;
  savedCorridors: CorridorDossier[];
  activeCorridorId: string;
  language: SupportedLanguage;
  onSelectSavedCorridor: (corridor: CorridorDossier) => void;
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

const QUICK_GLOBAL_EXAMPLES = [
  {
    label: 'Banff – Calgary',
    cities: 'Calgary, Canmore, Banff',
    targetHub: 'Banff Train Station',
    keywords: 'passenger rail, highway congestion, national park visitors',
    prompt: 'Calgary to Banff passenger rail vs highway congestion and park visitors',
  },
  {
    label: 'Florence – Siena',
    cities: 'Florence, Empoli, Siena',
    targetHub: 'Piazza del Campo, Siena',
    keywords: 'regional rail doubling, overtourism, visitor figures',
    prompt: 'Florence to Siena rail upgrades, travel times, and heritage tourism',
  },
];

export const ResearchRail: React.FC<ResearchRailProps> = ({
  initialCities,
  initialTargetHub,
  initialKeywords,
  isResearching,
  researchStage,
  researchError,
  activeLayers,
  savedCorridors,
  activeCorridorId,
  language,
  onSelectSavedCorridor,
  onToggleLayer,
  onSubmitResearch,
  isOpen,
  onToggleOpen,
}) => {
  const msg = getMessages(language).rail;
  const [primaryQuery, setPrimaryQuery] = useState(initialCities);
  const [targetHub, setTargetHub] = useState(initialTargetHub);
  const [keywords, setKeywords] = useState(initialKeywords);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  React.useEffect(() => {
    setPrimaryQuery(initialCities);
    setTargetHub(initialTargetHub);
    setKeywords(initialKeywords);
    setValidationError(null);
  }, [initialCities, initialTargetHub, initialKeywords]);

  const layerOptions: {
    key: keyof MapLayerVisibility;
    label: string;
    swatchClass: string;
  }[] = [
    { key: 'existingRoutes', label: msg.layers.existingRoutes, swatchClass: 'bg-emerald-600' },
    { key: 'plannedProjects', label: msg.layers.plannedProjects, swatchClass: 'bg-amber-600' },
    { key: 'stations', label: msg.layers.stations, swatchClass: 'bg-blue-600' },
    { key: 'destinations', label: msg.layers.destinations, swatchClass: 'bg-rose-600' },
    { key: 'centralityHeatmap', label: msg.layers.centralityHeatmap, swatchClass: 'bg-rose-300' },
    { key: 'reachRings', label: msg.layers.reachRings, swatchClass: 'bg-slate-400' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedQuery = primaryQuery.trim();
    if (!cleanedQuery && !targetHub.trim()) {
      setValidationError(msg.validationError);
      return;
    }
    setValidationError(null);
    onSubmitResearch({
      prompt: cleanedQuery,
      cities: cleanedQuery.includes(',') ? cleanedQuery : cleanedQuery,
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
          aria-label={msg.expandPanel}
          className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg shadow-sm text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
          <span>{msg.title}</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label={msg.title}
      className="w-full lg:w-[320px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full lg:overflow-y-auto z-20"
    >
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          {msg.title}
        </h2>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label={msg.collapsePanel}
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Simplified Intuitive Primary Search */}
      <form onSubmit={handleSubmit} className="p-4 space-y-3 border-b border-slate-200">
        <div>
          <label
            htmlFor="research-primary"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            {msg.primaryLabel}
          </label>
          <div className="relative">
            <input
              id="research-primary"
              type="text"
              value={primaryQuery}
              onChange={(e) => setPrimaryQuery(e.target.value)}
              placeholder={msg.primaryPlaceholder}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>
        </div>

        {/* Progressive Disclosure for Hub & Keywords */}
        <div>
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((s) => !s)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {showAdvanced ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{msg.refineToggle}</span>
          </button>

          {showAdvanced && (
            <div className="mt-2.5 space-y-2.5 pt-2.5 border-t border-slate-100">
              <div>
                <label
                  htmlFor="research-hub"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {msg.hubLabel}
                </label>
                <input
                  id="research-hub"
                  type="text"
                  value={targetHub}
                  onChange={(e) => setTargetHub(e.target.value)}
                  placeholder={msg.hubPlaceholder}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="research-keywords"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {msg.keywordsLabel}
                </label>
                <input
                  id="research-keywords"
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder={msg.keywordsPlaceholder}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
            </div>
          )}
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
              <span>{researchStage || msg.searchingStage}</span>
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{msg.submitButton}</span>
            </>
          )}
        </button>

        <div className="pt-0.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-500">{msg.trySampleLabel}</span>
          {QUICK_GLOBAL_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={isResearching}
              onClick={() => {
                setPrimaryQuery(ex.cities);
                setTargetHub(ex.targetHub);
                setKeywords(ex.keywords);
                setValidationError(null);
              }}
              className="text-[11px] font-medium text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </form>

      {savedCorridors.length > 0 && (
        <div className="p-4 border-b border-slate-200 space-y-2">
          <div className="text-xs font-semibold text-slate-900">
            {msg.savedCorridors} ({savedCorridors.length})
          </div>
          <div className="space-y-1">
            {savedCorridors.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectSavedCorridor(sc)}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors truncate cursor-pointer ${
                  sc.id === activeCorridorId
                    ? 'bg-blue-50 text-blue-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {sc.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clean Plain-Language Map Layers */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <Layers className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>{msg.mapLayersTitle}</span>
        </div>

        <div className="space-y-1">
          {layerOptions.map((layer) => {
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
    </aside>
  );
};
