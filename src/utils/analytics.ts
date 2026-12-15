import {
  DataQualityReport,
  FilterState,
  InningsRecord,
  PlayerAggregate,
  RankMode,
  SeasonAggregate,
} from '../types/cricket';

export function oversToBalls(overs: number): number {
  if (!overs || overs <= 0) return 0;
  const wholeOvers = Math.floor(overs);
  const partialBalls = Math.round((overs - wholeOvers) * 10);
  return wholeOvers * 6 + Math.min(partialBalls, 5);
}

export function ballsToOversDisplay(totalBalls: number): string {
  if (totalBalls <= 0) return '0.0';
  const whole = Math.floor(totalBalls / 6);
  const rem = totalBalls % 6;
  return `${whole}.${rem}`;
}

export function filterInnings(records: InningsRecord[], filters: FilterState): InningsRecord[] {
  return records.filter((rec) => {
    if (filters.startDate && rec.matchDate < filters.startDate) return false;
    if (filters.endDate && rec.matchDate > filters.endDate) return false;
    if (filters.season !== 'ALL' && rec.season !== filters.season) return false;
    if (filters.team !== 'ALL' && rec.team !== filters.team) return false;
    if (filters.role !== 'ALL' && rec.role !== filters.role) return false;
    if (filters.phase !== 'ALL' && rec.phase !== filters.phase) return false;
    if (filters.searchQuery.trim()) {
      const q = filters.searchQuery.toLowerCase().trim();
      const matchPlayer = rec.playerName.toLowerCase().includes(q);
      const matchTeam = rec.team.toLowerCase().includes(q);
      const matchVenue = rec.venue.toLowerCase().includes(q);
      const matchOpponent = rec.opponent.toLowerCase().includes(q);
      if (!matchPlayer && !matchTeam && !matchVenue && !matchOpponent) return false;
    }
    return true;
  });
}

function assignRanks<T>(
  items: T[],
  getValue: (item: T) => number,
  mode: RankMode,
  isQualified: (item: T) => boolean
): Map<T, { rank: number; isTied: boolean }> {
  const result = new Map<T, { rank: number; isTied: boolean }>();
  const qualified = items.filter(isQualified).sort((a, b) => getValue(b) - getValue(a));

  const valueCounts = new Map<number, number>();
  for (const item of qualified) {
    const val = getValue(item);
    valueCounts.set(val, (valueCounts.get(val) ?? 0) + 1);
  }

  let currentRank = 0;
  let lastVal: number | null = null;

  qualified.forEach((item, index) => {
    const val = getValue(item);
    if (mode === 'DENSE_RANK') {
      if (lastVal === null || val !== lastVal) {
        currentRank += 1;
      }
    } else {
      if (lastVal === null || val !== lastVal) {
        currentRank = index + 1;
      }
    }
    lastVal = val;
    result.set(item, {
      rank: currentRank,
      isTied: (valueCounts.get(val) ?? 0) > 1,
    });
  });

  for (const item of items) {
    if (!result.has(item)) {
      result.set(item, { rank: 0, isTied: false });
    }
  }

  return result;
}

export function aggregatePlayers(
  records: InningsRecord[],
  rankMode: RankMode = 'DENSE_RANK'
): PlayerAggregate[] {
  const byPlayer = new Map<string, InningsRecord[]>();
  for (const rec of records) {
    const existing = byPlayer.get(rec.playerName);
    if (existing) {
      existing.push(rec);
    } else {
      byPlayer.set(rec.playerName, [rec]);
    }
  }

  const aggregates: PlayerAggregate[] = [];

  for (const [playerName, recs] of byPlayer.entries()) {
    const sortedRecs = [...recs].sort((a, b) => b.matchDate.localeCompare(a.matchDate));
    const latest = sortedRecs[0];

    const distinctMatches = new Set(recs.map((r) => r.matchId)).size;
    let inningsBatted = 0;
    let notOuts = 0;
    let totalRuns = 0;
    let validBallsFaced = 0;
    let validRunsForSR = 0;
    let inningsWithMissingBalls = 0;
    let highestScore = 0;
    let highestScoreNotOut = false;
    let fours = 0;
    let sixes = 0;
    let fifties = 0;
    let hundreds = 0;

    let inningsBowled = 0;
    let totalBallsBowled = 0;
    let runsConceded = 0;
    let wickets = 0;
    let bestBowlingWickets = 0;
    let bestBowlingRuns = 0;

    for (const r of recs) {
      if (r.batted) {
        inningsBatted += 1;
        if (r.notOut) notOuts += 1;
        totalRuns += r.runsScored;
        fours += r.fours;
        sixes += r.sixes;

        if (r.runsScored >= 100) {
          hundreds += 1;
        } else if (r.runsScored >= 50) {
          fifties += 1;
        }

        if (
          r.runsScored > highestScore ||
          (r.runsScored === highestScore && r.notOut && !highestScoreNotOut)
        ) {
          highestScore = r.runsScored;
          highestScoreNotOut = r.notOut;
        }

        if (r.ballsFaced !== null && r.ballsFaced > 0) {
          validBallsFaced += r.ballsFaced;
          validRunsForSR += r.runsScored;
        } else {
          inningsWithMissingBalls += 1;
        }
      }

      if (r.bowled) {
        inningsBowled += 1;
        totalBallsBowled += oversToBalls(r.oversBowled);
        runsConceded += r.runsConceded;
        wickets += r.wicketsTaken;

        if (
          r.wicketsTaken > bestBowlingWickets ||
          (r.wicketsTaken === bestBowlingWickets &&
            r.wicketsTaken > 0 &&
            (bestBowlingRuns === 0 || r.runsConceded < bestBowlingRuns))
        ) {
          bestBowlingWickets = r.wicketsTaken;
          bestBowlingRuns = r.runsConceded;
        }
      }
    }

    const dismissals = inningsBatted - notOuts;
    const battingAverage =
      inningsBatted > 0 && dismissals > 0 ? Number((totalRuns / dismissals).toFixed(2)) : null;

    const strikeRate =
      validBallsFaced > 0 ? Number(((validRunsForSR / validBallsFaced) * 100).toFixed(2)) : null;

    const bowlingAverage =
      wickets > 0 ? Number((runsConceded / wickets).toFixed(2)) : null;

    const economyRate =
      totalBallsBowled > 0 ? Number(((runsConceded / totalBallsBowled) * 6).toFixed(2)) : null;

    aggregates.push({
      playerName,
      team: latest.team,
      role: latest.role,
      matches: distinctMatches,
      inningsBatted,
      notOuts,
      dismissals,
      totalRuns,
      validBallsFaced,
      inningsWithMissingBalls,
      highestScore,
      highestScoreNotOut,
      battingAverage,
      strikeRate,
      fours,
      sixes,
      fifties,
      hundreds,
      inningsBowled,
      totalBallsBowled,
      oversDisplay: ballsToOversDisplay(totalBallsBowled),
      runsConceded,
      wickets,
      bowlingAverage,
      economyRate,
      bestBowlingWickets,
      bestBowlingRuns,
      battingRank: 0,
      bowlingRank: 0,
      isBattingTied: false,
      isBowlingTied: false,
    });
  }

  const batRanks = assignRanks(
    aggregates,
    (p) => p.totalRuns,
    rankMode,
    (p) => p.inningsBatted > 0
  );

  const bowlRanks = assignRanks(
    aggregates,
    (p) => p.wickets,
    rankMode,
    (p) => p.inningsBowled > 0 && p.wickets > 0
  );

  for (const agg of aggregates) {
    const bat = batRanks.get(agg);
    const bowl = bowlRanks.get(agg);
    agg.battingRank = bat?.rank ?? 0;
    agg.isBattingTied = bat?.isTied ?? false;
    agg.bowlingRank = bowl?.rank ?? 0;
    agg.isBowlingTied = bowl?.isTied ?? false;
  }

  return aggregates.sort((a, b) => b.totalRuns - a.totalRuns || b.wickets - a.wickets);
}

export function aggregateBySeason(records: InningsRecord[]): SeasonAggregate[] {
  const bySeason = new Map<number, InningsRecord[]>();
  for (const r of records) {
    const arr = bySeason.get(r.season);
    if (arr) arr.push(r);
    else bySeason.set(r.season, [r]);
  }

  const seasons = Array.from(bySeason.keys()).sort((a, b) => a - b);

  return seasons.map((season) => {
    const recs = bySeason.get(season) ?? [];
    const players = aggregatePlayers(recs, 'DENSE_RANK');
    const totalRuns = recs.reduce((s, r) => s + (r.batted ? r.runsScored : 0), 0);
    const totalWickets = recs.reduce((s, r) => s + (r.bowled ? r.wicketsTaken : 0), 0);

    let validRuns = 0;
    let validBalls = 0;
    for (const r of recs) {
      if (r.batted && r.ballsFaced && r.ballsFaced > 0) {
        validRuns += r.runsScored;
        validBalls += r.ballsFaced;
      }
    }
    const avgStrikeRate = validBalls > 0 ? Number(((validRuns / validBalls) * 100).toFixed(2)) : 0;

    const topBat = [...players]
      .filter((p) => p.inningsBatted > 0)
      .sort((a, b) => b.totalRuns - a.totalRuns)[0];

    const topBowl = [...players]
      .filter((p) => p.wickets > 0)
      .sort((a, b) => b.wickets - a.wickets || (a.economyRate ?? 99) - (b.economyRate ?? 99))[0];

    return {
      season,
      matchesCount: new Set(recs.map((r) => r.matchId)).size,
      totalRuns,
      totalWickets,
      avgStrikeRate,
      topBatter: topBat ? { name: topBat.playerName, runs: topBat.totalRuns, team: topBat.team } : null,
      topBowler: topBowl ? { name: topBowl.playerName, wickets: topBowl.wickets, team: topBowl.team } : null,
    };
  });
}

export function buildDataQualityReport(
  records: InningsRecord[],
  players: PlayerAggregate[]
): DataQualityReport {
  const missingBallsRecords = records.filter(
    (r) => r.batted && (r.ballsFaced === null || r.ballsFaced <= 0)
  );
  const notOutInningsCount = records.filter((r) => r.batted && r.notOut).length;
  const unbeatenPlayersCount = players.filter(
    (p) => p.inningsBatted > 0 && p.dismissals === 0
  ).length;
  const battingTiesCount = players.filter((p) => p.isBattingTied).length;
  const bowlingTiesCount = players.filter((p) => p.isBowlingTied).length;

  const seenKeys = new Set<string>();
  let duplicateMatchPlayerKeys = 0;
  for (const r of records) {
    const key = `${r.matchId}::${r.playerName}`;
    if (seenKeys.has(key)) duplicateMatchPlayerKeys += 1;
    else seenKeys.add(key);
  }

  return {
    totalRecords: records.length,
    userAddedRecords: records.filter((r) => r.isUserAdded).length,
    notOutInningsCount,
    missingBallsRecords,
    unbeatenPlayersCount,
    battingTiesCount,
    bowlingTiesCount,
    duplicateMatchPlayerKeys,
  };
}

export function recordsToCsv(records: InningsRecord[]): string {
  const headers = [
    'id',
    'match_id',
    'match_date',
    'season',
    'player_name',
    'team',
    'opponent',
    'venue',
    'role',
    'phase',
    'batted',
    'runs_scored',
    'balls_faced',
    'not_out',
    'fours',
    'sixes',
    'bowled',
    'overs_bowled',
    'runs_conceded',
    'wickets_taken',
    'maidens',
  ];
  const escape = (val: string | number | boolean | null | undefined) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = records.map((r) =>
    [
      r.id,
      r.matchId,
      r.matchDate,
      r.season,
      r.playerName,
      r.team,
      r.opponent,
      r.venue,
      r.role,
      r.phase,
      r.batted,
      r.runsScored,
      r.ballsFaced ?? '',
      r.notOut,
      r.fours,
      r.sixes,
      r.bowled,
      r.oversBowled,
      r.runsConceded,
      r.wicketsTaken,
      r.maidens,
    ]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function playersSummaryToCsv(players: PlayerAggregate[]): string {
  const headers = [
    'player_name',
    'team',
    'role',
    'matches',
    'innings_batted',
    'not_outs',
    'dismissals',
    'total_runs',
    'valid_balls_faced',
    'batting_average',
    'strike_rate',
    'highest_score',
    'fours',
    'sixes',
    'fifties',
    'hundreds',
    'innings_bowled',
    'overs',
    'runs_conceded',
    'wickets',
    'bowling_average',
    'economy_rate',
    'batting_rank',
    'bowling_rank',
  ];
  const rows = players.map((p) =>
    [
      `"${p.playerName}"`,
      p.team,
      p.role,
      p.matches,
      p.inningsBatted,
      p.notOuts,
      p.dismissals,
      p.totalRuns,
      p.validBallsFaced,
      p.battingAverage ?? 'Unbeaten',
      p.strikeRate ?? 'N/A',
      `${p.highestScore}${p.highestScoreNotOut ? '*' : ''}`,
      p.fours,
      p.sixes,
      p.fifties,
      p.hundreds,
      p.inningsBowled,
      p.oversDisplay,
      p.runsConceded,
      p.wickets,
      p.bowlingAverage ?? 'N/A',
      p.economyRate ?? 'N/A',
      p.battingRank || 'N/A',
      p.bowlingRank || 'N/A',
    ].join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
