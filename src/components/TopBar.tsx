import React from 'react';
import { Download } from 'lucide-react';
import type { CorridorDossier } from '../types/corridor.ts';

interface TopBarProps {
  presets: CorridorDossier[];
  activeCorridorId: string;
  onSelectPreset: (preset: CorridorDossier) => void;
  onExportGeoJSON: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  presets,
  activeCorridorId,
  onSelectPreset,
  onExportGeoJSON,
  drawerOpen,
  onToggleDrawer,
}) => {
  return (
    <header className="h-14 px-5 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0 z-30">
      {/* Zone 1: Single-element Brand Wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          if (presets[0]) onSelectPreset(presets[0]);
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
      >
        CorridorAtlas
      </a>

      {/* Zone 2: Clean single-line navigation links */}
      <nav
        aria-label="Corridor presets and workspace views"
        className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
      >
        {presets.map((preset) => {
          const shortLabel =
            preset.id === 'lisbon-sintra-cascais'
              ? 'Lisbon – Sintra'
              : preset.id === 'kyoto-nara-osaka'
              ? 'Kyoto – Nara'
              : preset.id === 'zermatt-visp-alpine'
              ? 'Zermatt Alpine'
              : preset.cities.slice(0, 2).join(' – ');
          const isActive = preset.id === activeCorridorId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                isActive
                  ? 'text-slate-900 border-blue-600 font-semibold'
                  : 'border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {shortLabel}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onToggleDrawer}
          className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
            drawerOpen
              ? 'text-slate-900 border-slate-400'
              : 'border-transparent hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          {drawerOpen ? 'Hide Data Drawer' : 'Open Data Drawer'}
        </button>
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExportGeoJSON}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export GeoJSON</span>
        </button>
      </div>
    </header>
  );
};
