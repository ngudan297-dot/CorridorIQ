import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileJson,
  HardHat,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  CorridorDossier,
  CorridorPhaseStatus,
} from '../types/corridor.ts';
import type {
  AggregatedGeoJSONCollection,
  YearFilteredCorridor,
} from '../lib/geospatial.ts';
import { CorridorChat } from './CorridorChat.tsx';

interface DataDrawerProps {
  corridor: CorridorDossier;
  filtered: YearFilteredCorridor;
  selectedYear: number;
  onChangeYear: (year: number) => void;
  onExportGeoJSON: () => AggregatedGeoJSONCollection;
  onExportJSON: () => void;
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

function StatusLabel({ status }: { status: CorridorPhaseStatus }) {
  if (status === 'operational') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Operational</span>
      </span>
    );
  }
  if (status === 'under_construction') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
        <HardHat className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Under Construction</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Planned</span>
    </span>
  );
}

export const DataDrawer: React.FC<DataDrawerProps> = ({
  corridor,
  filtered,
  selectedYear,
  onChangeYear,
  onExportGeoJSON,
  onExportJSON,
  lastExportSummary,
  chatMessages,
  onAppendChatMessage,
  onCloseDrawer,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('overview');

  return (
    <aside
      aria-label="Data, citations, and corridor analysis drawer"
      className="w-full lg:w-[430px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col lg:h-full overflow-hidden z-20"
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
            Overview & Citations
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
            Projects ({filtered.activeProjects.length})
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
            Corridor Chat
          </button>
        </div>

        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label="Close data drawer"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Tab 1: Overview, Travel Time Table, Visitor Figures & Citations */}
      {activeTab === 'overview' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* AI Synthesis Summary */}
          <section className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>AI Urban & Tourism Synthesis</span>
              <span className="font-mono">Phase {selectedYear}</span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed">
              {corridor.aiSummary}
            </p>
            <div className="space-y-2 pt-1">
              <h3 className="text-xs font-semibold text-slate-900">
                Urban-Planning Takeaways
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                {corridor.urbanPlanningTakeaways.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2 pt-1">
              <h3 className="text-xs font-semibold text-slate-900">
                Tourism Evolution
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
              Travel Distance & Time Comparison ({selectedYear})
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2 px-2.5">Corridor Pair</th>
                    <th className="py-2 px-2 text-right">Dist</th>
                    <th className="py-2 px-2 text-right">Base</th>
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
                          {tc.mode.replace('_', ' ')} · Opens {tc.openingYear}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-600">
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
              Quoted Tourism Visitor Figures
            </h3>
            <div className="space-y-3">
              {filtered.activeDestinations.map((dest) => (
                <div
                  key={dest.id}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {dest.name}
                    </span>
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
                          <span>Source Link</span>
                          <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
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
              Research Sources & Extraction Timestamps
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
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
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
                Export Map View & Citations
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Aggregates visible nodes, routes, reach rings, AI metadata, source URLs, and extraction timestamps for {selectedYear}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onExportGeoJSON}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export GeoJSON</span>
              </button>
              <button
                type="button"
                onClick={onExportJSON}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export JSON</span>
              </button>
            </div>

            {lastExportSummary && (
              <div
                data-testid="geojson-export-confirmation"
                className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 space-y-0.5 font-mono"
              >
                <div>
                  Exported {lastExportSummary.featureCount} GeoJSON features ({selectedYear})
                </div>
                <div className="truncate">
                  Source attached: {lastExportSummary.sampleSourceUrl}
                </div>
              </div>
            )}
          </section>

          {/* Filtered Projects List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                Active Developments in {selectedYear}
              </h3>
              <span className="font-mono text-xs text-slate-500">
                {filtered.counts.upcomingHidden} later-phase hidden
              </span>
            </div>

            {filtered.activeProjects.length === 0 ? (
              <div className="p-4 rounded-lg border border-slate-200 text-center space-y-2">
                <p className="text-xs text-slate-600">
                  No infrastructure developments were active by {selectedYear}.
                </p>
                <button
                  type="button"
                  onClick={() => onChangeYear(corridor.defaultYear)}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 cursor-pointer"
                >
                  Jump to {corridor.defaultYear}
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
                      <h4 className="text-xs font-semibold text-slate-900 leading-snug">
                        {proj.name}
                      </h4>
                      <StatusLabel status={proj.effectiveStatus} />
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {proj.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                      <span>{proj.mode.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Phase {proj.announcedYear}–{proj.openingYear}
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
                          <span>Source Citation</span>
                          <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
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
              Hub Centrality & Congestion Notes
            </h3>
            <div className="space-y-2">
              {filtered.activeStations.map((st) => (
                <div
                  key={st.id}
                  className="p-2.5 rounded-lg border border-slate-200 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {st.name}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      Centrality {st.centralityScore} · Traffic {st.trafficIntensity}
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
            messages={chatMessages}
            onAppendMessage={onAppendChatMessage}
          />
        </div>
      )}
    </aside>
  );
};
