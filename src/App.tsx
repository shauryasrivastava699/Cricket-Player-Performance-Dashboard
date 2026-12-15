/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FileDown } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArtifactsKitPage } from './components/ArtifactsKitPage';
import { ComparisonPage } from './components/ComparisonPage';
import { DataInputPage } from './components/DataInputPage';
import { DrillDownPage } from './components/DrillDownPage';
import { OverviewPage } from './components/OverviewPage';
import { SlicerSidebar } from './components/SlicerSidebar';
import { SAMPLE_IPL_INNINGS } from './data/sampleIplData';
import { FilterState, InningsRecord } from './types/cricket';
import {
  aggregateBySeason,
  aggregatePlayers,
  buildDataQualityReport,
  filterInnings,
} from './utils/analytics';
import { exportDashboardPdf } from './utils/pdfExporter';

type ReportPage = 'overview' | 'comparison' | 'drilldown' | 'input' | 'artifacts';

const STORAGE_KEY = 'ipl_dashboard_user_records_v1';

export default function App() {
  const [userRecords, setUserRecords] = useState<InningsRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to empty user additions if localStorage is unavailable
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userRecords));
    } catch {
      // Ignore storage quota errors
    }
  }, [userRecords]);

  const allRecords = useMemo(
    () => [...SAMPLE_IPL_INNINGS, ...userRecords],
    [userRecords]
  );

  const { minDate, maxDate, availableSeasons } = useMemo(() => {
    const dates = allRecords.map((r) => r.matchDate).sort();
    const seasons = Array.from(new Set(allRecords.map((r) => r.season))).sort(
      (a, b) => b - a
    );
    return {
      minDate: dates[0] ?? '2021-01-01',
      maxDate: dates[dates.length - 1] ?? '2025-12-31',
      availableSeasons: seasons,
    };
  }, [allRecords]);

  const [activePage, setActivePage] = useState<ReportPage>('overview');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const [filters, setFilters] = useState<FilterState>(() => ({
    startDate: '2021-01-01',
    endDate: '2025-12-31',
    season: 'ALL',
    team: 'ALL',
    role: 'ALL',
    phase: 'ALL',
    searchQuery: '',
    selectedPlayer: null,
    rankMode: 'DENSE_RANK',
  }));

  // Expand endDate automatically if a user logs a future date beyond current filter bound
  const handleAddRecord = (rec: InningsRecord) => {
    setUserRecords((prev) => [rec, ...prev]);
    if (rec.matchDate > filters.endDate) {
      setFilters((f) => ({ ...f, endDate: rec.matchDate }));
    }
    if (rec.matchDate < filters.startDate) {
      setFilters((f) => ({ ...f, startDate: rec.matchDate }));
    }
  };

  const handleImportRecords = (records: InningsRecord[]) => {
    setUserRecords((prev) => [...records, ...prev]);
  };

  const handleDeleteRecord = (id: string) => {
    setUserRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleResetSampleData = () => {
    setUserRecords([]);
    setFilters({
      startDate: '2021-01-01',
      endDate: '2025-12-31',
      season: 'ALL',
      team: 'ALL',
      role: 'ALL',
      phase: 'ALL',
      searchQuery: '',
      selectedPlayer: null,
      rankMode: 'DENSE_RANK',
    });
  };

  const handleResetSlicers = () => {
    setFilters({
      startDate: minDate,
      endDate: maxDate,
      season: 'ALL',
      team: 'ALL',
      role: 'ALL',
      phase: 'ALL',
      searchQuery: '',
      selectedPlayer: null,
      rankMode: filters.rankMode,
    });
  };

  const filteredRecords = useMemo(
    () => filterInnings(allRecords, filters),
    [allRecords, filters]
  );

  const players = useMemo(
    () => aggregatePlayers(filteredRecords, filters.rankMode),
    [filteredRecords, filters.rankMode]
  );

  const allPlayersUnfiltered = useMemo(
    () => aggregatePlayers(allRecords, filters.rankMode),
    [allRecords, filters.rankMode]
  );

  const seasons = useMemo(
    () => aggregateBySeason(filteredRecords),
    [filteredRecords]
  );

  const qualityReport = useMemo(
    () => buildDataQualityReport(filteredRecords, players),
    [filteredRecords, players]
  );

  const handleExportPdf = () => {
    try {
      setIsExportingPdf(true);
      exportDashboardPdf({
        filters,
        filteredRecords,
        players,
        seasons,
        qualityReport,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const navItems: { id: ReportPage; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'comparison', label: 'Comparison' },
    { id: 'drilldown', label: 'Drill-Down' },
    { id: 'input', label: 'Data Input' },
    { id: 'artifacts', label: 'SQL & Power BI' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated cleanly */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActivePage('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            IPL Analytics
          </a>

          <nav
            aria-label="Report Pages"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  className={`py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-slate-900 border-amber-600'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5" />
              {isExportingPdf ? 'Exporting PDF...' : 'Export Dashboard PDF'}
            </button>
          </div>
        </div>

        {/* Mobile Secondary Page Tabs */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                activePage === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Power BI Workspace Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Contextual Workspace Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              IPL Cricket Player Performance Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
              <span className="font-mono tabular-nums">
                {filters.startDate} to {filters.endDate}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {filters.season === 'ALL' ? 'All Seasons' : `IPL ${filters.season}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {filters.team === 'ALL' ? 'All Teams' : filters.team}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {userRecords.length > 0
                  ? `Sample + ${userRecords.length} User Input`
                  : 'Preloaded Sample Dataset'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {activePage !== 'artifacts' && (
            <SlicerSidebar
              filters={filters}
              availableSeasons={availableSeasons}
              minDate={minDate}
              maxDate={maxDate}
              totalFilteredRecords={filteredRecords.length}
              totalAllRecords={allRecords.length}
              onChange={setFilters}
              onReset={handleResetSlicers}
            />
          )}

          <div className="flex-1 min-w-0 w-full">
            {activePage === 'overview' && (
              <OverviewPage
                players={players}
                allPlayersUnfiltered={allPlayersUnfiltered}
                seasons={seasons}
                filteredRecords={filteredRecords}
                selectedPlayer={filters.selectedPlayer}
                onSelectPlayer={(name) =>
                  setFilters((f) => ({ ...f, selectedPlayer: name }))
                }
                onSelectSeason={(season) =>
                  setFilters((f) => ({
                    ...f,
                    season,
                    startDate: `${season}-01-01`,
                    endDate: `${season}-12-31`,
                  }))
                }
                onNavigateToInput={() => setActivePage('input')}
              />
            )}

            {activePage === 'comparison' && (
              <ComparisonPage
                players={players}
                filteredRecords={filteredRecords}
              />
            )}

            {activePage === 'drilldown' && (
              <DrillDownPage
                seasons={seasons}
                filteredRecords={filteredRecords}
                qualityReport={qualityReport}
              />
            )}

            {activePage === 'input' && (
              <DataInputPage
                allRecords={allRecords}
                onAddRecord={handleAddRecord}
                onImportRecords={handleImportRecords}
                onDeleteRecord={handleDeleteRecord}
                onResetSampleData={handleResetSampleData}
              />
            )}

            {activePage === 'artifacts' && (
              <ArtifactsKitPage
                onExportPdf={handleExportPdf}
                isExportingPdf={isExportingPdf}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>IPL Cricket Player Performance Dashboard</span>
          <div className="flex items-center gap-3">
            <span>Vercel-Ready Vite Build · Power BI Star Schema &amp; Oracle SQL</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/shauryasrivastava699/Cricket-Player-Performance-Dashboard"
              target="_blank"
              rel="noreferrer"
              className="text-slate-700 hover:text-amber-700 underline underline-offset-2"
            >
              GitHub Repository
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
