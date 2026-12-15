import { useMemo, useState } from 'react';
import { InningsRecord, PlayerAggregate } from '../types/cricket';

interface ComparisonPageProps {
  players: PlayerAggregate[];
  filteredRecords: InningsRecord[];
}

export function ComparisonPage({ players, filteredRecords }: ComparisonPageProps) {
  const playerNames = useMemo(() => players.map((p) => p.playerName), [players]);

  const [playerAName, setPlayerAName] = useState<string>(() =>
    playerNames.includes('Virat Kohli') ? 'Virat Kohli' : playerNames[0] ?? ''
  );
  const [playerBName, setPlayerBName] = useState<string>(() =>
    playerNames.includes('Rohit Sharma')
      ? 'Rohit Sharma'
      : playerNames[1] ?? playerNames[0] ?? ''
  );

  const playerA = players.find((p) => p.playerName === playerAName) ?? players[0] ?? null;
  const playerB = players.find((p) => p.playerName === playerBName) ?? players[1] ?? players[0] ?? null;

  const seasonComparison = useMemo(() => {
    if (!playerA || !playerB) return [];
    const seasonSet = new Set<number>();
    const mapA = new Map<number, { runs: number; wickets: number }>();
    const mapB = new Map<number, { runs: number; wickets: number }>();

    for (const r of filteredRecords) {
      if (r.playerName === playerA.playerName) {
        seasonSet.add(r.season);
        const cur = mapA.get(r.season) ?? { runs: 0, wickets: 0 };
        cur.runs += r.batted ? r.runsScored : 0;
        cur.wickets += r.bowled ? r.wicketsTaken : 0;
        mapA.set(r.season, cur);
      } else if (r.playerName === playerB.playerName) {
        seasonSet.add(r.season);
        const cur = mapB.get(r.season) ?? { runs: 0, wickets: 0 };
        cur.runs += r.batted ? r.runsScored : 0;
        cur.wickets += r.bowled ? r.wicketsTaken : 0;
        mapB.set(r.season, cur);
      }
    }

    return Array.from(seasonSet)
      .sort((a, b) => a - b)
      .map((season) => ({
        season,
        aRuns: mapA.get(season)?.runs ?? 0,
        bRuns: mapB.get(season)?.runs ?? 0,
        aWkts: mapA.get(season)?.wickets ?? 0,
        bWkts: mapB.get(season)?.wickets ?? 0,
      }));
  }, [filteredRecords, playerA, playerB]);

  if (!playerA || !playerB) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
        Need at least one player in the active date filter to run comparison.
      </div>
    );
  }

  const comparisonRows: {
    label: string;
    valA: string | number;
    valB: string | number;
    numA: number;
    numB: number;
    lowerIsBetter?: boolean;
  }[] = [
    {
      label: 'Total Runs',
      valA: playerA.totalRuns,
      valB: playerB.totalRuns,
      numA: playerA.totalRuns,
      numB: playerB.totalRuns,
    },
    {
      label: 'Batting Average (Not-Out Adjusted)',
      valA: playerA.inningsBatted > 0 ? playerA.battingAverage ?? 'Unbeaten' : '—',
      valB: playerB.inningsBatted > 0 ? playerB.battingAverage ?? 'Unbeaten' : '—',
      numA: playerA.battingAverage ?? 0,
      numB: playerB.battingAverage ?? 0,
    },
    {
      label: 'Strike Rate',
      valA: playerA.strikeRate ?? '—',
      valB: playerB.strikeRate ?? '—',
      numA: playerA.strikeRate ?? 0,
      numB: playerB.strikeRate ?? 0,
    },
    {
      label: 'Highest Score',
      valA: playerA.inningsBatted > 0 ? `${playerA.highestScore}${playerA.highestScoreNotOut ? '*' : ''}` : '—',
      valB: playerB.inningsBatted > 0 ? `${playerB.highestScore}${playerB.highestScoreNotOut ? '*' : ''}` : '—',
      numA: playerA.highestScore,
      numB: playerB.highestScore,
    },
    {
      label: 'Boundaries (4s / 6s)',
      valA: `${playerA.fours} / ${playerA.sixes}`,
      valB: `${playerB.fours} / ${playerB.sixes}`,
      numA: playerA.fours + playerA.sixes,
      numB: playerB.fours + playerB.sixes,
    },
    {
      label: 'Wickets Taken',
      valA: playerA.wickets,
      valB: playerB.wickets,
      numA: playerA.wickets,
      numB: playerB.wickets,
    },
    {
      label: 'Bowling Economy',
      valA: playerA.economyRate ?? '—',
      valB: playerB.economyRate ?? '—',
      numA: playerA.economyRate ?? 999,
      numB: playerB.economyRate ?? 999,
      lowerIsBetter: true,
    },
  ];

  const maxSeasonRun = Math.max(
    ...seasonComparison.flatMap((s) => [s.aRuns, s.bRuns]),
    1
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Player Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="compare-a" className="text-xs font-medium text-slate-500">
            Player A (Primary Comparison)
          </label>
          <select
            id="compare-a"
            value={playerA.playerName}
            onChange={(e) => setPlayerAName(e.target.value)}
            className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            {playerNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="text-xs text-slate-500 mt-1">
            {playerA.team} · {playerA.role} · {playerA.matches} matches
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="compare-b" className="text-xs font-medium text-slate-500">
            Player B (Benchmark Counterpart)
          </label>
          <select
            id="compare-b"
            value={playerB.playerName}
            onChange={(e) => setPlayerBName(e.target.value)}
            className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          >
            {playerNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="text-xs text-slate-500 mt-1">
            {playerB.team} · {playerB.role} · {playerB.matches} matches
          </div>
        </div>
      </div>

      {/* Head-to-Head Metric Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Head-to-Head KPI Comparison Matrix
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Direct comparison across active date range and slicer constraints
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {comparisonRows.map((row) => {
            const maxVal = Math.max(row.numA === 999 ? 0 : row.numA, row.numB === 999 ? 0 : row.numB, 1);
            const pctA = row.numA === 999 ? 0 : Math.round((row.numA / maxVal) * 100);
            const pctB = row.numB === 999 ? 0 : Math.round((row.numB / maxVal) * 100);
            const aLeads = row.lowerIsBetter ? row.numA < row.numB : row.numA > row.numB;
            const bLeads = row.lowerIsBetter ? row.numB < row.numA : row.numB > row.numA;

            return (
              <div
                key={row.label}
                className="grid grid-cols-12 items-center gap-4 px-5 py-3.5 text-sm"
              >
                <div className="col-span-3 text-right font-mono tabular-nums">
                  <span
                    className={
                      aLeads ? 'font-semibold text-slate-900' : 'text-slate-600'
                    }
                  >
                    {row.valA}
                  </span>
                </div>

                <div className="col-span-6 flex flex-col gap-1.5">
                  <div className="text-center text-xs font-medium text-slate-500">
                    {row.label}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 h-2">
                    <div className="bg-slate-100 rounded-l-full overflow-hidden flex justify-end">
                      <div
                        className="bg-slate-900 h-full rounded-l-full transition-all duration-200"
                        style={{ width: `${pctA}%` }}
                      />
                    </div>
                    <div className="bg-slate-100 rounded-r-full overflow-hidden flex justify-start">
                      <div
                        className="bg-amber-600 h-full rounded-r-full transition-all duration-200"
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="col-span-3 text-left font-mono tabular-nums">
                  <span
                    className={
                      bLeads ? 'font-semibold text-amber-700' : 'text-slate-600'
                    }
                  >
                    {row.valB}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Season-by-Season Run Comparison */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Season-by-Season Runs Comparison
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparing {playerA.playerName} (Dark Slate) vs {playerB.playerName} (Amber)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-slate-900 inline-block" />
              {playerA.playerName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-amber-600 inline-block" />
              {playerB.playerName}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2">
          {seasonComparison.map((sc) => (
            <div
              key={sc.season}
              className="border border-slate-200 rounded-lg p-3.5 flex flex-col gap-2"
            >
              <div className="text-xs font-mono font-semibold text-slate-800">
                IPL {sc.season}
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-slate-600 truncate pr-2">{playerA.playerName.split(' ').pop()}</span>
                  <span className="font-semibold text-slate-900">{sc.aRuns}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-900 rounded-full"
                    style={{ width: `${Math.round((sc.aRuns / maxSeasonRun) * 100)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs font-mono tabular-nums mt-1">
                  <span className="text-slate-600 truncate pr-2">{playerB.playerName.split(' ').pop()}</span>
                  <span className="font-semibold text-amber-700">{sc.bRuns}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full"
                    style={{ width: `${Math.round((sc.bRuns / maxSeasonRun) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
