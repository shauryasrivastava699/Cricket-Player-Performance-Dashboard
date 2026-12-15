import { ArrowUpDown, CheckCircle2, FilterX, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { VERIFIED_FIVE_PLAYERS } from '../data/sampleIplData';
import {
  InningsRecord,
  PlayerAggregate,
  SeasonAggregate,
} from '../types/cricket';

interface OverviewPageProps {
  players: PlayerAggregate[];
  allPlayersUnfiltered: PlayerAggregate[];
  seasons: SeasonAggregate[];
  filteredRecords: InningsRecord[];
  selectedPlayer: string | null;
  onSelectPlayer: (playerName: string | null) => void;
  onSelectSeason: (season: number) => void;
  onNavigateToInput: () => void;
}

type SortKey = 'totalRuns' | 'battingAverage' | 'strikeRate' | 'wickets' | 'economyRate';

export function OverviewPage({
  players,
  allPlayersUnfiltered,
  seasons,
  filteredRecords,
  selectedPlayer,
  onSelectPlayer,
  onSelectSeason,
  onNavigateToInput,
}: OverviewPageProps) {
  const [sortKey, setSortKey] = useState<SortKey>('totalRuns');
  const [sortAsc, setSortAsc] = useState(false);

  const activePlayerObj = useMemo(
    () => (selectedPlayer ? players.find((p) => p.playerName === selectedPlayer) ?? null : null),
    [players, selectedPlayer]
  );

  const scopeMetrics = useMemo(() => {
    const scopeRecs = selectedPlayer
      ? filteredRecords.filter((r) => r.playerName === selectedPlayer)
      : filteredRecords;

    let runs = 0;
    let inningsBatted = 0;
    let notOuts = 0;
    let validRunsSR = 0;
    let validBallsSR = 0;
    let wickets = 0;
    let runsConceded = 0;
    let ballsBowled = 0;
    let fours = 0;
    let sixes = 0;

    for (const r of scopeRecs) {
      if (r.batted) {
        inningsBatted += 1;
        if (r.notOut) notOuts += 1;
        runs += r.runsScored;
        fours += r.fours;
        sixes += r.sixes;
        if (r.ballsFaced && r.ballsFaced > 0) {
          validRunsSR += r.runsScored;
          validBallsSR += r.ballsFaced;
        }
      }
      if (r.bowled) {
        wickets += r.wicketsTaken;
        runsConceded += r.runsConceded;
        const whole = Math.floor(r.oversBowled);
        const rem = Math.round((r.oversBowled - whole) * 10);
        ballsBowled += whole * 6 + Math.min(rem, 5);
      }
    }

    const dismissals = inningsBatted - notOuts;
    const batAvg = dismissals > 0 ? (runs / dismissals).toFixed(2) : inningsBatted > 0 ? 'Unbeaten' : '—';
    const sr = validBallsSR > 0 ? ((validRunsSR / validBallsSR) * 100).toFixed(2) : '—';
    const econ = ballsBowled > 0 ? ((runsConceded / ballsBowled) * 6).toFixed(2) : '—';

    return {
      runs,
      inningsBatted,
      notOuts,
      batAvg,
      sr,
      wickets,
      econ,
      fours,
      sixes,
      matches: new Set(scopeRecs.map((r) => r.matchId)).size,
    };
  }, [filteredRecords, selectedPlayer]);

  const topBattersChart = useMemo(() => {
    return [...players]
      .filter((p) => p.inningsBatted > 0)
      .sort((a, b) => b.totalRuns - a.totalRuns)
      .slice(0, 7);
  }, [players]);

  const maxRuns = Math.max(...topBattersChart.map((p) => p.totalRuns), 1);
  const maxSeasonRuns = Math.max(...seasons.map((s) => s.totalRuns), 1);

  const sortedLeaderboard = useMemo(() => {
    return [...players].sort((a, b) => {
      const valA = a[sortKey] ?? (sortAsc ? 999999 : -1);
      const valB = b[sortKey] ?? (sortAsc ? 999999 : -1);
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [players, sortKey, sortAsc]);

  const fivePlayerVerifyRows = useMemo(() => {
    return VERIFIED_FIVE_PLAYERS.map((name) => {
      const filteredMatch = players.find((p) => p.playerName === name);
      const baseline = allPlayersUnfiltered.find((p) => p.playerName === name);
      return {
        name,
        filtered: filteredMatch ?? null,
        baseline: baseline ?? null,
      };
    });
  }, [players, allPlayersUnfiltered]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(key === 'economyRate');
    }
  };

  if (filteredRecords.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center flex flex-col items-center gap-3">
        <Info className="w-8 h-8 text-slate-400" />
        <h2 className="text-lg font-semibold text-slate-900">No innings match the active slicers</h2>
        <p className="text-sm text-slate-600 max-w-md">
          Adjust the From/To date range or franchise filters on the left, or log a new match innings for this date window.
        </p>
        <button
          type="button"
          onClick={onNavigateToInput}
          className="mt-2 px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Log Match Innings
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Cross-filter banner when a player is clicked */}
      {activePlayerObj && (
        <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-slate-800">
            <span className="font-medium">Cross-Filtered Player:</span>
            <span className="font-semibold text-slate-900">{activePlayerObj.playerName}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600">{activePlayerObj.team}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600">{activePlayerObj.role}</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectPlayer(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-950 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilterX className="w-3.5 h-3.5" />
            Clear Selection
          </button>
        </div>
      )}

      {/* 4-Column Power BI KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Total Runs Scored</span>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900">
            {scopeMetrics.runs.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5 tabular-nums">
            <span>{scopeMetrics.fours} fours</span>
            <span aria-hidden="true">·</span>
            <span>{scopeMetrics.sixes} sixes</span>
            <span aria-hidden="true">·</span>
            <span>{scopeMetrics.matches} matches</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Batting Average (Not-Out Safe)</span>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900">
            {scopeMetrics.batAvg}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5 tabular-nums">
            <span>{scopeMetrics.inningsBatted} innings</span>
            <span aria-hidden="true">·</span>
            <span>{scopeMetrics.notOuts} not out</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Aggregate Strike Rate</span>
          <div className="text-3xl font-bold font-mono tabular-nums text-amber-600">
            {scopeMetrics.sr}
          </div>
          <div className="text-xs text-slate-500">
            Excludes null/missing balls records
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Total Wickets & Economy</span>
          <div className="text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {scopeMetrics.wickets}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5 tabular-nums">
            <span>Economy {scopeMetrics.econ}</span>
            <span aria-hidden="true">·</span>
            <span>Legal balls normalized</span>
          </div>
        </div>
      </div>

      {/* Main Power BI Visual Row: Horizontal Batters Bar + Season Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Top Batters Cross-Filter Chart */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Top Run Scorers (Click bar to cross-filter)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked with SQL tie detection · Average adjusts for not-out innings
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {topBattersChart.map((p) => {
              const widthPct = Math.max(4, Math.round((p.totalRuns / maxRuns) * 100));
              const isSelected = selectedPlayer === p.playerName;
              const isDimmed = selectedPlayer !== null && !isSelected;

              return (
                <button
                  key={p.playerName}
                  type="button"
                  onClick={() =>
                    onSelectPlayer(isSelected ? null : p.playerName)
                  }
                  className={`group w-full text-left flex items-center gap-3 p-1.5 rounded-lg transition-opacity cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50/80 ring-1 ring-amber-300'
                      : 'hover:bg-slate-50'
                  } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <div className="w-7 text-xs font-mono tabular-nums text-slate-500 shrink-0 text-right">
                    {p.isBattingTied ? `T${p.battingRank}` : `#${p.battingRank}`}
                  </div>
                  <div className="w-36 shrink-0 truncate text-sm font-medium text-slate-800">
                    {p.playerName}
                  </div>
                  <div className="flex-1 h-6 bg-slate-100 rounded-md overflow-hidden relative">
                    <div
                      className={`h-full rounded-md transition-all duration-200 ${
                        isSelected ? 'bg-amber-600' : 'bg-slate-800 group-hover:bg-amber-600'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="w-28 text-right font-mono tabular-nums text-xs shrink-0 text-slate-700">
                    <span className="font-semibold text-slate-900">{p.totalRuns}</span>
                    <span className="text-slate-400 ml-1.5">
                      SR {p.strikeRate ?? 'N/A'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Season Scoring & Strike Rate Trend */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Runs & Strike Rate by Season
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any season column to slice the entire report
            </p>
          </div>

          <div className="flex items-end justify-between gap-3 h-52 pt-4 pb-2 border-b border-slate-100">
            {seasons.map((s) => {
              const barHeightPct = Math.max(12, Math.round((s.totalRuns / maxSeasonRuns) * 100));
              return (
                <button
                  key={s.season}
                  type="button"
                  onClick={() => onSelectSeason(s.season)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer"
                >
                  <span className="text-[11px] font-mono tabular-nums text-slate-600">
                    {s.totalRuns}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      className="w-full bg-slate-800 group-hover:bg-amber-600 rounded-t-md transition-colors duration-150"
                      style={{ height: `${barHeightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-800">
                    {s.season}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-amber-700">
                    SR {s.avgStrikeRate}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Seasons in Date Window</span>
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {seasons.length} active
            </span>
          </div>
        </section>
      </div>

      {/* 5 Sample Players Official Stats Verification Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              5 Core Players — Verified Stats Audit
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Validates runs, not-out batting average, strike rate, and bowling wickets across the active date range
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <span>Formula Verified: Runs / (Inns - NO)</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Player</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-3 text-right">Inns (NO)</th>
                <th className="py-2.5 px-3 text-right">Runs (Active)</th>
                <th className="py-2.5 px-3 text-right">Bat Avg</th>
                <th className="py-2.5 px-3 text-right">Strike Rate</th>
                <th className="py-2.5 px-3 text-right">Wickets</th>
                <th className="py-2.5 px-4 text-right">Dataset Baseline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {fivePlayerVerifyRows.map(({ name, filtered, baseline }) => (
                <tr
                  key={name}
                  onClick={() =>
                    filtered &&
                    onSelectPlayer(selectedPlayer === name ? null : name)
                  }
                  className={`transition-colors ${
                    filtered ? 'cursor-pointer hover:bg-slate-50' : 'opacity-50'
                  } ${selectedPlayer === name ? 'bg-amber-50/70' : ''}`}
                >
                  <td className="py-2.5 px-4 font-medium text-slate-900">{name}</td>
                  <td className="py-2.5 px-3 text-slate-600">{filtered?.team ?? baseline?.team ?? '—'}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {filtered ? `${filtered.inningsBatted} (${filtered.notOuts})` : '0 (0)'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {filtered ? filtered.totalRuns : 0}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {filtered
                      ? filtered.inningsBatted > 0
                        ? filtered.battingAverage ?? 'Unbeaten'
                        : '—'
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {filtered?.strikeRate ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                    {filtered?.wickets ?? 0}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                    {baseline ? `${baseline.totalRuns} runs · ${baseline.wickets} wkts` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Full Sortable Player Leaderboard */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Complete Player Batting & Bowling Leaderboard
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {sortedLeaderboard.length} players in active filter window
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 px-3">Team · Role</th>
                <th className="py-2.5 px-3 text-right">Mat</th>
                <th className="py-2.5 px-3 text-right">Inns (NO)</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('totalRuns')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Runs <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">HS</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('battingAverage')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Avg <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('strikeRate')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    SR <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('wickets')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Wkts <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('economyRate')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Econ <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sortedLeaderboard.map((p) => (
                <tr
                  key={p.playerName}
                  onClick={() =>
                    onSelectPlayer(selectedPlayer === p.playerName ? null : p.playerName)
                  }
                  className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                    selectedPlayer === p.playerName ? 'bg-amber-50/70' : ''
                  }`}
                >
                  <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                    {p.battingRank > 0
                      ? p.isBattingTied
                        ? `T-${p.battingRank}`
                        : `#${p.battingRank}`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                    {p.playerName}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                    {p.team} · {p.role}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {p.matches}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {p.inningsBatted} ({p.notOuts})
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {p.totalRuns}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {p.inningsBatted > 0
                      ? `${p.highestScore}${p.highestScoreNotOut ? '*' : ''}`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {p.inningsBatted > 0 ? p.battingAverage ?? 'Unbeaten' : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {p.strikeRate ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-emerald-700">
                    {p.wickets}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {p.economyRate ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
