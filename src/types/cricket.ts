export type PlayerRole = 'Batter' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';

export type MatchPhase = 'League Stage' | 'Playoffs' | 'Final';

export type RankMode = 'DENSE_RANK' | 'COMPETITION_RANK';

export interface InningsRecord {
  id: string;
  matchId: string;
  matchDate: string; // YYYY-MM-DD
  season: number;
  playerName: string;
  team: string;
  opponent: string;
  venue: string;
  role: PlayerRole;
  phase: MatchPhase;
  batted: boolean;
  runsScored: number;
  ballsFaced: number | null; // null represents missing balls data edge case
  notOut: boolean;
  fours: number;
  sixes: number;
  bowled: boolean;
  oversBowled: number; // standard cricket notation e.g. 4.0, 3.4
  runsConceded: number;
  wicketsTaken: number;
  maidens: number;
  isUserAdded?: boolean;
  dataQualityNote?: string;
}

export interface PlayerAggregate {
  playerName: string;
  team: string;
  role: PlayerRole;
  matches: number;
  inningsBatted: number;
  notOuts: number;
  dismissals: number;
  totalRuns: number;
  validBallsFaced: number;
  inningsWithMissingBalls: number;
  highestScore: number;
  highestScoreNotOut: boolean;
  battingAverage: number | null;
  strikeRate: number | null;
  fours: number;
  sixes: number;
  fifties: number;
  hundreds: number;
  inningsBowled: number;
  totalBallsBowled: number;
  oversDisplay: string;
  runsConceded: number;
  wickets: number;
  bowlingAverage: number | null;
  economyRate: number | null;
  bestBowlingWickets: number;
  bestBowlingRuns: number;
  battingRank: number;
  bowlingRank: number;
  isBattingTied: boolean;
  isBowlingTied: boolean;
}

export interface SeasonAggregate {
  season: number;
  matchesCount: number;
  totalRuns: number;
  totalWickets: number;
  avgStrikeRate: number;
  topBatter: { name: string; runs: number; team: string } | null;
  topBowler: { name: string; wickets: number; team: string } | null;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  season: number | 'ALL';
  team: string;
  role: PlayerRole | 'ALL';
  phase: MatchPhase | 'ALL';
  searchQuery: string;
  selectedPlayer: string | null;
  rankMode: RankMode;
}

export interface DataQualityReport {
  totalRecords: number;
  userAddedRecords: number;
  notOutInningsCount: number;
  missingBallsRecords: InningsRecord[];
  unbeatenPlayersCount: number;
  battingTiesCount: number;
  bowlingTiesCount: number;
  duplicateMatchPlayerKeys: number;
}
