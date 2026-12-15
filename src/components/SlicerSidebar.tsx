import { Calendar, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { IPL_TEAMS } from '../data/sampleIplData';
import { FilterState, MatchPhase, PlayerRole, RankMode } from '../types/cricket';

interface SlicerSidebarProps {
  filters: FilterState;
  availableSeasons: number[];
  minDate: string;
  maxDate: string;
  totalFilteredRecords: number;
  totalAllRecords: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

export function SlicerSidebar({
  filters,
  availableSeasons,
  minDate,
  maxDate,
  totalFilteredRecords,
  totalAllRecords,
  onChange,
  onReset,
}: SlicerSidebarProps) {
  const hasActiveFilters =
    filters.startDate !== minDate ||
    filters.endDate !== maxDate ||
    filters.season !== 'ALL' ||
    filters.team !== 'ALL' ||
    filters.role !== 'ALL' ||
    filters.phase !== 'ALL' ||
    filters.searchQuery !== '' ||
    filters.selectedPlayer !== null;

  const applyDatePreset = (preset: 'ALL' | '2025' | '2024' | '2023') => {
    if (preset === 'ALL') {
      onChange({
        ...filters,
        startDate: minDate,
        endDate: maxDate,
        season: 'ALL',
      });
    } else if (preset === '2025') {
      onChange({
        ...filters,
        startDate: '2025-01-01',
        endDate: '2025-12-31',
        season: 2025,
      });
    } else if (preset === '2024') {
      onChange({
        ...filters,
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        season: 2024,
      });
    } else if (preset === '2023') {
      onChange({
        ...filters,
        startDate: '2023-01-01',
        endDate: '2023-12-31',
        season: 2023,
      });
    }
  };

  return (
    <aside className="w-full lg:w-[272px] shrink-0 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5 self-start">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
          <SlidersHorizontal className="w-4 h-4 text-amber-600" />
          <span>Power BI Slicers</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Search Slicer */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="slicer-search" className="text-xs font-medium text-slate-600">
          Player, Team, or Venue
        </label>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="slicer-search"
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
            placeholder="Filter player or venue..."
            className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </div>
      </div>

      {/* Date Range Slicer (User Input Date) */}
      <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            Match Date Range
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="slicer-start-date" className="text-[11px] text-slate-500">
              From Date
            </label>
            <input
              id="slicer-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value, season: 'ALL' })
              }
              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="slicer-end-date" className="text-[11px] text-slate-500">
              To Date
            </label>
            <input
              id="slicer-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value, season: 'ALL' })
              }
              className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg">
          {(['ALL', '2025', '2024', '2023'] as const).map((preset) => {
            const active =
              (preset === 'ALL' &&
                filters.startDate === minDate &&
                filters.endDate === maxDate) ||
              (preset !== 'ALL' && String(filters.season) === preset);
            return (
              <button
                key={preset}
                type="button"
                onClick={() => applyDatePreset(preset)}
                className={`py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {preset === 'ALL' ? 'All' : preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* Season & Team Slicers */}
      <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 pt-2 border-t border-slate-100">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="slicer-season" className="text-xs font-medium text-slate-600">
            Season
          </label>
          <select
            id="slicer-season"
            value={filters.season}
            onChange={(e) =>
              onChange({
                ...filters,
                season: e.target.value === 'ALL' ? 'ALL' : Number(e.target.value),
              })
            }
            className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            <option value="ALL">All Seasons ({availableSeasons.length})</option>
            {availableSeasons.map((yr) => (
              <option key={yr} value={yr}>
                IPL {yr}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="slicer-team" className="text-xs font-medium text-slate-600">
            Franchise Team
          </label>
          <select
            id="slicer-team"
            value={filters.team}
            onChange={(e) => onChange({ ...filters, team: e.target.value })}
            className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            <option value="ALL">All Franchises</option>
            {IPL_TEAMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Role & Phase Slicers */}
      <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 pt-2 border-t border-slate-100">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="slicer-role" className="text-xs font-medium text-slate-600">
            Player Role
          </label>
          <select
            id="slicer-role"
            value={filters.role}
            onChange={(e) =>
              onChange({ ...filters, role: e.target.value as PlayerRole | 'ALL' })
            }
            className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            <option value="ALL">All Roles</option>
            <option value="Batter">Batter</option>
            <option value="Bowler">Bowler</option>
            <option value="All-Rounder">All-Rounder</option>
            <option value="Wicketkeeper">Wicketkeeper</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="slicer-phase" className="text-xs font-medium text-slate-600">
            Match Phase
          </label>
          <select
            id="slicer-phase"
            value={filters.phase}
            onChange={(e) =>
              onChange({ ...filters, phase: e.target.value as MatchPhase | 'ALL' })
            }
            className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            <option value="ALL">All Phases</option>
            <option value="League Stage">League Stage</option>
            <option value="Playoffs">Playoffs</option>
            <option value="Final">Final</option>
          </select>
        </div>
      </div>

      {/* SQL Ranking Tie-Handling Mode */}
      <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-100">
        <span className="text-xs font-medium text-slate-600">SQL Tie-Rank Mode</span>
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          {(['DENSE_RANK', 'COMPETITION_RANK'] as RankMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChange({ ...filters, rankMode: mode })}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filters.rankMode === mode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode === 'DENSE_RANK' ? 'Dense (1,2,2,3)' : 'Rank (1,2,2,4)'}
            </button>
          ))}
        </div>
      </div>

      {/* Scope Summary */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span>Active Innings</span>
        <span className="font-mono tabular-nums font-medium text-slate-800">
          {totalFilteredRecords} / {totalAllRecords}
        </span>
      </div>
    </aside>
  );
}
