import { AlertTriangle, ChevronDown, ChevronRight, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DataQualityReport,
  InningsRecord,
  SeasonAggregate,
} from '../types/cricket';

interface DrillDownPageProps {
  seasons: SeasonAggregate[];
  filteredRecords: InningsRecord[];
  qualityReport: DataQualityReport;
}

export function DrillDownPage({
  seasons,
  filteredRecords,
  qualityReport,
}: DrillDownPageProps) {
  const [expandedSeason, setExpandedSeason] = useState<number | null>(
    seasons[seasons.length - 1]?.season ?? null
  );

  const recordsBySeason = useMemo(() => {
    const map = new Map<number, InningsRecord[]>();
    for (const r of filteredRecords) {
      const list = map.get(r.season);
      if (list) list.push(r);
      else map.set(r.season, [r]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => b.matchDate.localeCompare(a.matchDate));
    }
    return map;
  }, [filteredRecords]);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Performers by Season */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Top Performers by Season (Orange & Purple Cap Leaders)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any season card below to expand match-by-match drill-down innings
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {seasons.map((s) => {
            const isExpanded = expandedSeason === s.season;
            return (
              <button
                key={s.season}
                type="button"
                onClick={() =>
                  setExpandedSeason(isExpanded ? null : s.season)
                }
                className={`text-left border rounded-xl p-4 flex flex-col gap-2.5 transition-colors cursor-pointer ${
                  isExpanded
                    ? 'border-amber-500 bg-amber-50/40'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-mono font-semibold text-slate-900">
                    IPL {s.season}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {s.matchesCount} matches
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500">Top Batter</span>
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {s.topBatter ? s.topBatter.name : '—'}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-amber-700">
                    {s.topBatter ? `${s.topBatter.runs} runs · ${s.topBatter.team}` : '—'}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500">Top Bowler</span>
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {s.topBowler ? s.topBowler.name : '—'}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-emerald-700">
                    {s.topBowler ? `${s.topBowler.wickets} wkts · ${s.topBowler.team}` : '—'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Hierarchical Drill-Down Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Season -&gt; Match Date Drill-Down Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect individual dated innings, not-out markers (*), and missing-balls flags
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {seasons
            .slice()
            .reverse()
            .map((s) => {
              const isOpen = expandedSeason === s.season;
              const rows = recordsBySeason.get(s.season) ?? [];
              return (
                <div key={s.season}>
                  <button
                    type="button"
                    onClick={() => setExpandedSeason(isOpen ? null : s.season)}
                    className="w-full px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      )}
                      <span className="font-mono">IPL {s.season}</span>
                      <span className="text-slate-400 font-normal">·</span>
                      <span className="text-xs font-normal text-slate-500">
                        {rows.length} innings records
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-600">
                      {s.totalRuns} runs · {s.totalWickets} wickets
                    </div>
                  </button>

                  {isOpen && (
                    <div className="overflow-x-auto border-t border-slate-100">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                            <th className="py-2 px-4">Date</th>
                            <th className="py-2 px-3">Player</th>
                            <th className="py-2 px-3">Matchup</th>
                            <th className="py-2 px-3">Phase</th>
                            <th className="py-2 px-3 text-right">Runs</th>
                            <th className="py-2 px-3 text-right">Balls</th>
                            <th className="py-2 px-3 text-right">4s / 6s</th>
                            <th className="py-2 px-4 text-right">Bowling (O-R-W)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {rows.map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="py-2 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                                {r.matchDate}
                              </td>
                              <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                                {r.playerName}
                                {r.isUserAdded && (
                                  <span className="ml-1.5 text-amber-700 font-normal">
                                    (User Input)
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                {r.team} vs {r.opponent}
                              </td>
                              <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                                {r.phase}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                                {r.batted ? `${r.runsScored}${r.notOut ? '*' : ''}` : 'DNB'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {r.batted ? (
                                  r.ballsFaced !== null && r.ballsFaced > 0 ? (
                                    <span className="text-slate-700">{r.ballsFaced}</span>
                                  ) : (
                                    <span className="text-amber-700 font-medium">
                                      Missing
                                    </span>
                                  )
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                                {r.batted ? `${r.fours} / ${r.sixes}` : '—'}
                              </td>
                              <td className="py-2 px-4 text-right font-mono tabular-nums text-emerald-700">
                                {r.bowled
                                  ? `${r.oversBowled.toFixed(1)}-${r.runsConceded}-${r.wicketsTaken}`
                                  : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </section>

      {/* Data Quality & Edge-Case Audit Report */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Data Quality & Edge-Case Audit Report
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated validation for Not-Out innings, Missing Balls telemetry, and SQL Rank Ties
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            <span>0 Divide-by-Zero Errors</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Not-Out Innings</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {qualityReport.notOutInningsCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {qualityReport.unbeatenPlayersCount} unbeaten in scope
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Missing Balls Records</div>
            <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {qualityReport.missingBallsRecords.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Excluded from SR denominator
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Rank Ties Detected</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {qualityReport.battingTiesCount + qualityReport.bowlingTiesCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {qualityReport.battingTiesCount} bat · {qualityReport.bowlingTiesCount} bowl
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Duplicate Match Keys</div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {qualityReport.duplicateMatchPlayerKeys}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Unique (match_id, player)
            </div>
          </div>
        </div>

        {qualityReport.missingBallsRecords.length > 0 && (
          <div className="border border-amber-200 bg-amber-50/50 rounded-lg p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Flagged Records with Missing Balls Telemetry (NULL Safe)</span>
            </div>
            <div className="divide-y divide-amber-200/60 text-xs text-slate-700">
              {qualityReport.missingBallsRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="py-1.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <span>
                    <strong className="text-slate-900">{rec.playerName}</strong> ·{' '}
                    <span className="font-mono">{rec.matchDate}</span> · {rec.matchId}
                  </span>
                  <span className="font-mono tabular-nums text-amber-800">
                    {rec.runsScored}
                    {rec.notOut ? '*' : ''} runs (balls_faced = NULL)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
