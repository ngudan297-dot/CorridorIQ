import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import type { SupportedLanguage } from '../types/corridor.ts';
import { getMessages } from '../lib/i18n.ts';

interface TimelineScrubberProps {
  minYear: number;
  maxYear: number;
  selectedYear: number;
  defaultYear: number;
  onChangeYear: (year: number) => void;
  language: SupportedLanguage;
  counts: {
    operational: number;
    underConstruction: number;
    planned: number;
    upcomingHidden: number;
  };
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({
  minYear,
  maxYear,
  selectedYear,
  defaultYear,
  onChangeYear,
  language,
  counts,
}) => {
  const [playing, setPlaying] = React.useState(false);
  const msg = getMessages(language).timeline;

  React.useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      onChangeYear(selectedYear >= maxYear ? minYear : selectedYear + 1);
    }, 900);
    return () => clearInterval(timer);
  }, [playing, selectedYear, minYear, maxYear, onChangeYear]);

  const milestones = React.useMemo(() => {
    const span = maxYear - minYear;
    const step = Math.max(1, Math.round(span / 4));
    const vals = new Set<number>([
      minYear,
      minYear + step,
      Math.round((minYear + maxYear) / 2),
      maxYear - step,
      maxYear,
    ]);
    return Array.from(vals)
      .filter((y) => y >= minYear && y <= maxYear)
      .sort((a, b) => a - b);
  }, [minYear, maxYear]);

  const progressPct = Math.max(
    0,
    Math.min(
      100,
      ((selectedYear - minYear) / Math.max(1, maxYear - minYear)) * 100
    )
  );

  return (
    <section
      aria-label={msg.sliderAria}
      className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-md px-4 py-3 w-full max-w-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? msg.pause : msg.play}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            {playing ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
            )}
          </button>

          <div>
            <label
              htmlFor="timeline-year-slider"
              className="text-xs font-medium text-slate-500 block leading-none mb-0.5"
            >
              {msg.phaseYear}
            </label>
            <span
              data-testid="timeline-selected-year"
              className="font-mono text-lg font-semibold text-slate-900 leading-none"
            >
              {selectedYear}
            </span>
          </div>
        </div>

        {/* Clean zero-pill status metadata */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono">
          <span className="text-emerald-700 font-medium">
            {counts.operational} {msg.operational}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 font-medium">
            {counts.underConstruction} {msg.construction}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-blue-700 font-medium">
            {counts.planned} {msg.planned}
          </span>
          {selectedYear !== defaultYear && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onChangeYear(defaultYear);
                }}
                className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-sans font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>
                  {msg.reset} ({defaultYear})
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="relative flex items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 h-1.5 rounded-full bg-blue-600"
          style={{ width: `${progressPct}%` }}
        />
        <input
          id="timeline-year-slider"
          type="range"
          min={minYear}
          max={maxYear}
          step={1}
          value={selectedYear}
          onChange={(e) => {
            setPlaying(false);
            onChangeYear(Number(e.target.value));
          }}
          aria-label={msg.sliderAria}
          className="w-full corridor-slider relative z-10"
        />
      </div>

      <div className="flex items-center justify-between mt-1.5">
        {milestones.map((year) => (
          <button
            key={year}
            type="button"
            onClick={() => {
              setPlaying(false);
              onChangeYear(year);
            }}
            className={`font-mono text-[11px] px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
              selectedYear === year
                ? 'bg-slate-900 text-white font-semibold'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {year}
          </button>
        ))}
      </div>
    </section>
  );
};
