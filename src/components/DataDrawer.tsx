import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  HardHat,
  MapPin,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  CorridorDossier,
  CorridorPhaseStatus,
  SupportedLanguage,
} from '../types/corridor.ts';
import type {
  AggregatedGeoJSONCollection,
  YearFilteredCorridor,
} from '../lib/geospatial.ts';
import { getMessages, translateMode, translateStatus } from '../lib/i18n.ts';
import { CorridorChat } from './CorridorChat.tsx';

interface DataDrawerProps {
  corridor: CorridorDossier;
  filtered: YearFilteredCorridor;
  selectedYear: number;
  language: SupportedLanguage;
  onChangeYear: (year: number) => void;
  onExportGeoJSON: () => AggregatedGeoJSONCollection;
  onBuildGeoJSON: () => AggregatedGeoJSONCollection;
  onExportJSON: () => void;
  onFocusLocation: (coordinates: [number, number], label: string) => void;
  lastExportSummary: {
    featureCount: number;
    exportedAt: string;
    sampleSourceUrl: string;
  } | null;
  chatMessages: ChatMessage[];
  onAppendChatMessage: (msg: ChatMessage) => void;
  onCloseDrawer: () => void;
}

type DrawerTab = 'overview' | 'projects' | 'chat';

function StatusLabel({
  status,
  language,
}: {
  status: CorridorPhaseStatus;
  language: SupportedLanguage;
}) {
  const label = translateStatus(status, language);
  if (status === 'operational') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'under_construction') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 shrink-0">
        <HardHat className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 shrink-0">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export const DataDrawer: React.FC<DataDrawerProps> = ({
  corridor,
  filtered,
  selectedYear,
  language,
  onChangeYear,
  onExportGeoJSON,
  onBuildGeoJSON,
  onExportJSON,
  onFocusLocation,
  lastExportSummary,
  chatMessages,
  onAppendChatMessage,
  onCloseDrawer,
}) => {
  const msg = getMessages(language).drawer;
  const [activeTab, setActiveTab] = useState<DrawerTab>('overview');
  const [copiedGeo, setCopiedGeo] = useState(false);
  const [showGeoPreview, setShowGeoPreview] = useState(false);

  const bestSavedMinutes = filtered.travelComparisons.reduce((best, tc) => {
    const saved = tc.phaseActive ? tc.currentMinutes - tc.effectiveMinutes : 0;
    return Math.max(best, saved);
  }, 0);

  const topAttraction = filtered.activeDestinations[0]?.annualVisitorsQuoted || '—';

  return (
    <aside
      aria-label="Data, citations, and corridor analysis drawer"
      className="w-full lg:w-[420px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col lg:h-full overflow-hidden z-20"
    >
      {/* Segmented Tab Header */}
      <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div
          role="tablist"
          aria-label="Drawer sections"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {msg.tabSummary}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'projects'}
            onClick={() => setActiveTab('projects')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'projects'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {msg.tabProjects} ({filtered.activeProjects.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chat'}
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {msg.tabChat}
          </button>
        </div>

        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label={msg.closeDrawer}
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Tab 1: Intuitive Summary, Quick Metrics, Travel Time & Citations */}
      {activeTab === 'overview' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* At-a-Glance 3-Metric Strip */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-[11px] text-slate-500">
                {msg.statActiveLines}
              </div>
              <div className="font-mono text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {filtered.activeProjects.length}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">
                {msg.statBestSavings}
              </div>
              <div
                className={`font-mono text-base font-bold tabular-nums mt-0.5 ${
                  bestSavedMinutes > 0 ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {bestSavedMinutes > 0 ? `-${bestSavedMinutes}m` : msg.noSavingsYet}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">
                {msg.statTopAttraction}
              </div>
              <div className="font-mono text-xs font-bold text-rose-700 leading-snug mt-0.5">
                {topAttraction}
              </div>
            </div>
          </div>

          {/* Executive Summary */}
          <section className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">
                {msg.aiSummaryHeading}
              </span>
              <span className="font-mono">{selectedYear}</span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed">
              {corridor.aiSummary}
            </p>
            <div className="space-y-1.5 pt-1">
              <h3 className="text-xs font-semibold text-slate-900">
                {msg.planningHeading}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                {corridor.urbanPlanningTakeaways.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5 pt-1">
              <h3 className="text-xs font-semibold text-slate-900">
                {msg.tourismHeading}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                {corridor.tourismEvolutionTakeaways.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Distance & Travel Time Comparison Table */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900">
              {msg.travelTableHeading} ({selectedYear})
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2 px-2.5">{msg.colPair}</th>
                    <th className="py-2 px-2 text-right">{msg.colDist}</th>
                    <th className="py-2 px-2 text-right">{msg.colNow}</th>
                    <th className="py-2 px-2.5 text-right">{selectedYear}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filtered.travelComparisons.map((tc) => (
                    <tr key={tc.id} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5">
                        <div className="font-medium text-slate-900">
                          {tc.origin} → {tc.destination}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {translateMode(tc.mode, language)} · {msg.opensPrefix}{' '}
                          {tc.openingYear}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-600 whitespace-nowrap">
                        {tc.baselineDistanceKm} km
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-500">
                        {tc.currentMinutes}m
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono font-semibold">
                        <span
                          className={
                            tc.phaseActive ? 'text-emerald-700' : 'text-slate-800'
                          }
                        >
                          {tc.effectiveMinutes}m
                        </span>
                        {tc.phaseActive &&
                          tc.futureMinutes < tc.currentMinutes && (
                            <span className="block text-[10px] text-emerald-600">
                              -{tc.currentMinutes - tc.futureMinutes}m
                            </span>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Quoted Tourism Visitor Figures */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900">
              {msg.visitorsHeading}
            </h3>
            <div className="space-y-2.5">
              {filtered.activeDestinations.map((dest) => (
                <div
                  key={dest.id}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onFocusLocation(dest.coordinates, dest.name)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-blue-700 cursor-pointer text-left"
                    >
                      <MapPin
                        className="w-3 h-3 text-rose-600 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{dest.name}</span>
                    </button>
                    <span className="font-mono text-xs font-semibold text-rose-700 shrink-0">
                      {dest.annualVisitorsQuoted}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 italic leading-relaxed">
                    {dest.visitorQuote}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>{dest.category}</span>
                    {dest.sourceUrls[0] && (
                      <>
                        <span aria-hidden="true">·</span>
                        <a
                          href={dest.sourceUrls[0]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <span>{msg.sourceLink}</span>
                          <ExternalLink
                            className="w-2.5 h-2.5"
                            aria-hidden="true"
                          />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Grounded Citations */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-900">
              {msg.citationsHeading}
            </h3>
            <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {corridor.citations.map((cit) => (
                <li key={cit.id} className="p-3 space-y-1">
                  <a
                    href={cit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <span>{cit.title}</span>
                    <ExternalLink
                      className="w-3 h-3 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cit.snippet}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                    <span>{cit.domain}</span>
                    <span aria-hidden="true">·</span>
                    <span>{cit.extractionTimestamp.slice(0, 19)}Z</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Tab 2: Year-Filtered Projects & GeoJSON/JSON Export */}
      {activeTab === 'projects' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* One-Click Export Panel */}
          <section className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-900">
                {msg.exportHeading}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {msg.exportDescription}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportGeoJSON}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{msg.exportGeoJSON}</span>
              </button>
              <button
                type="button"
                onClick={onExportJSON}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{msg.exportJSON}</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={async () => {
                  const fc = onBuildGeoJSON();
                  await navigator.clipboard?.writeText(
                    JSON.stringify(fc, null, 2)
                  );
                  setCopiedGeo(true);
                  setTimeout(() => setCopiedGeo(false), 1800);
                }}
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-blue-700 cursor-pointer"
              >
                {copiedGeo ? (
                  <Check
                    className="w-3 h-3 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
                <span>{copiedGeo ? msg.copiedGeoJSON : msg.copyGeoJSON}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGeoPreview((p) => !p)}
                className="font-medium text-blue-700 hover:underline cursor-pointer"
              >
                {showGeoPreview ? msg.hideSchema : msg.inspectSchema}
              </button>
            </div>

            {showGeoPreview && (
              <pre className="p-2.5 rounded-md bg-slate-900 text-slate-100 text-[10px] font-mono overflow-x-auto max-h-44">
                {JSON.stringify(onBuildGeoJSON(), null, 2).slice(0, 1400)}...
              </pre>
            )}

            {lastExportSummary && (
              <div
                data-testid="geojson-export-confirmation"
                className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 space-y-0.5 font-mono"
              >
                <div>
                  {lastExportSummary.featureCount} {msg.exportedLabel} (
                  {selectedYear})
                </div>
                <div className="truncate">
                  {msg.sourceAttachedLabel} {lastExportSummary.sampleSourceUrl}
                </div>
              </div>
            )}
          </section>

          {/* Filtered Projects List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                {msg.activeDevsHeading} {selectedYear}
              </h3>
              <span className="font-mono text-xs text-slate-500">
                {filtered.counts.upcomingHidden} {msg.laterHidden}
              </span>
            </div>

            {filtered.activeProjects.length === 0 ? (
              <div className="p-4 rounded-lg border border-slate-200 text-center space-y-2">
                <p className="text-xs text-slate-600">{msg.emptyProjects}</p>
                <button
                  type="button"
                  onClick={() => onChangeYear(corridor.defaultYear)}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 cursor-pointer"
                >
                  {msg.jumpTo} {corridor.defaultYear}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5" data-testid="drawer-projects-list">
                {filtered.activeProjects.map((proj) => (
                  <article
                    key={proj.id}
                    className="p-3 rounded-lg border border-slate-200 bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const mid =
                            proj.coordinates[
                              Math.floor(proj.coordinates.length / 2)
                            ];
                          if (mid) onFocusLocation(mid, proj.name);
                        }}
                        className="text-xs font-semibold text-slate-900 hover:text-blue-700 leading-snug text-left cursor-pointer"
                      >
                        {proj.name}
                      </button>
                      <StatusLabel
                        status={proj.effectiveStatus}
                        language={language}
                      />
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {proj.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                      <span>{translateMode(proj.mode, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {proj.announcedYear}–{proj.openingYear}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {proj.activeTravelMin} min ({proj.distanceKm} km)
                      </span>
                    </div>
                    {proj.sourceUrls[0] && (
                      <div className="text-[11px]">
                        <a
                          href={proj.sourceUrls[0]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <span>{msg.sourceCitation}</span>
                          <ExternalLink
                            className="w-2.5 h-2.5"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Stations & Hub Centrality Table */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-900">
              {msg.hubsHeading}
            </h3>
            <div className="space-y-2">
              {filtered.activeStations.map((st) => (
                <div
                  key={st.id}
                  className="p-2.5 rounded-lg border border-slate-200 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onFocusLocation(st.coordinates, st.name)}
                      className="text-xs font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                    >
                      {st.name}
                    </button>
                    <span className="font-mono text-[11px] text-slate-600">
                      {st.centralityScore}/100 · {st.trafficIntensity}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{st.trafficNote}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Multi-Turn Grounded Gemini Chat */}
      {activeTab === 'chat' && (
        <div className="flex-1 overflow-hidden">
          <CorridorChat
            corridor={corridor}
            selectedYear={selectedYear}
            language={language}
            messages={chatMessages}
            onAppendMessage={onAppendChatMessage}
          />
        </div>
      )}
    </aside>
  );
};
