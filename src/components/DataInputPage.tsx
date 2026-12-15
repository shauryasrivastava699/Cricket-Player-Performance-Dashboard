import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { IPL_TEAMS, IPL_VENUES } from '../data/sampleIplData';
import { InningsRecord, MatchPhase, PlayerRole } from '../types/cricket';
import { recordsToCsv } from '../utils/analytics';

interface DataInputPageProps {
  allRecords: InningsRecord[];
  onAddRecord: (record: InningsRecord) => void;
  onImportRecords: (records: InningsRecord[]) => void;
  onDeleteRecord: (id: string) => void;
  onResetSampleData: () => void;
}

export function DataInputPage({
  allRecords,
  onAddRecord,
  onImportRecords,
  onDeleteRecord,
  onResetSampleData,
}: DataInputPageProps) {
  const existingPlayers = useMemo(
    () => Array.from(new Set(allRecords.map((r) => r.playerName))).sort(),
    [allRecords]
  );

  const [matchDate, setMatchDate] = useState('2025-05-18');
  const [playerName, setPlayerName] = useState('Virat Kohli');
  const [team, setTeam] = useState('RCB');
  const [opponent, setOpponent] = useState('CSK');
  const [venue, setVenue] = useState(IPL_VENUES[0]);
  const [role, setRole] = useState<PlayerRole>('Batter');
  const [phase, setPhase] = useState<MatchPhase>('League Stage');

  const [batted, setBatted] = useState(true);
  const [runsScored, setRunsScored] = useState('68');
  const [ballsFaced, setBallsFaced] = useState('41');
  const [missingBalls, setMissingBalls] = useState(false);
  const [notOut, setNotOut] = useState(false);
  const [fours, setFours] = useState('7');
  const [sixes, setSixes] = useState('3');

  const [bowled, setBowled] = useState(false);
  const [oversBowled, setOversBowled] = useState('4.0');
  const [runsConceded, setRunsConceded] = useState('24');
  const [wicketsTaken, setWicketsTaken] = useState('2');
  const [maidens, setMaidens] = useState('0');

  const [feedback, setFeedback] = useState<string | null>(null);

  const userAddedRecords = useMemo(
    () =>
      allRecords
        .filter((r) => r.isUserAdded)
        .sort((a, b) => b.matchDate.localeCompare(a.matchDate)),
    [allRecords]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !matchDate) return;

    const seasonYear = Number(matchDate.slice(0, 4)) || 2025;
    const cleanRuns = batted ? Math.max(0, Number(runsScored) || 0) : 0;
    const cleanBalls =
      batted && !missingBalls ? Math.max(1, Number(ballsFaced) || 1) : null;

    const newRecord: InningsRecord = {
      id: `user-${Date.now()}`,
      matchId: `IPL-${seasonYear}-USR-${String(allRecords.length + 1).padStart(2, '0')}`,
      matchDate,
      season: seasonYear,
      playerName: playerName.trim(),
      team,
      opponent,
      venue,
      role,
      phase,
      batted,
      runsScored: cleanRuns,
      ballsFaced: cleanBalls,
      notOut: batted ? notOut : false,
      fours: batted ? Math.max(0, Number(fours) || 0) : 0,
      sixes: batted ? Math.max(0, Number(sixes) || 0) : 0,
      bowled,
      oversBowled: bowled ? Math.max(0, Number(oversBowled) || 0) : 0,
      runsConceded: bowled ? Math.max(0, Number(runsConceded) || 0) : 0,
      wicketsTaken: bowled ? Math.max(0, Number(wicketsTaken) || 0) : 0,
      maidens: bowled ? Math.max(0, Number(maidens) || 0) : 0,
      isUserAdded: true,
      dataQualityNote:
        batted && missingBalls ? 'User logged with missing balls_faced telemetry' : undefined,
    };

    onAddRecord(newRecord);
    setFeedback(
      `Added ${newRecord.playerName} (${newRecord.matchDate}) — all KPIs and PDF report export updated.`
    );
  };

  const handleCsvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setFeedback('CSV must include header row and at least one data row.');
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const parsed: InningsRecord[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const get = (key: string) => {
          const idx = headers.indexOf(key);
          return idx >= 0 ? cols[idx] : '';
        };
        const mDate = get('match_date') || '2025-05-01';
        const pName = get('player_name');
        if (!pName) continue;

        const ballsRaw = get('balls_faced');
        const battedFlag = get('batted') !== 'false';
        const bowledFlag = get('bowled') === 'true';

        parsed.push({
          id: get('id') || `csv-${Date.now()}-${i}`,
          matchId: get('match_id') || `IPL-CSV-${i}`,
          matchDate: mDate,
          season: Number(get('season')) || Number(mDate.slice(0, 4)) || 2025,
          playerName: pName,
          team: get('team') || 'RCB',
          opponent: get('opponent') || 'MI',
          venue: get('venue') || IPL_VENUES[0],
          role: (get('role') as PlayerRole) || 'Batter',
          phase: (get('phase') as MatchPhase) || 'League Stage',
          batted: battedFlag,
          runsScored: Number(get('runs_scored')) || 0,
          ballsFaced: ballsRaw ? Number(ballsRaw) : null,
          notOut: get('not_out') === 'true',
          fours: Number(get('fours')) || 0,
          sixes: Number(get('sixes')) || 0,
          bowled: bowledFlag,
          oversBowled: Number(get('overs_bowled')) || 0,
          runsConceded: Number(get('runs_conceded')) || 0,
          wicketsTaken: Number(get('wickets_taken')) || 0,
          maidens: Number(get('maidens')) || 0,
          isUserAdded: true,
        });
      }

      if (parsed.length > 0) {
        onImportRecords(parsed);
        setFeedback(`Imported ${parsed.length} innings rows from CSV.`);
      } else {
        setFeedback('No valid player rows found in CSV.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadCsv = () => {
    const csv = recordsToCsv(allRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ipl_cleaned_deliveries.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form: Log Match Innings with User Input Date */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Log Match Innings (User Input Date & Stats)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                New entries immediately recalculate Power BI KPIs, rankings, and the downloadable ZIP dataset
              </p>
            </div>
          </div>

          {feedback && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-3.5 py-2.5 rounded-lg">
              {feedback}
            </div>
          )}

          {/* Match Metadata & User Input Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="inp-date" className="text-xs font-medium text-slate-600">
                Match Date (User Input)
              </label>
              <input
                id="inp-date"
                type="date"
                required
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="inp-player" className="text-xs font-medium text-slate-600">
                Player Name
              </label>
              <input
                id="inp-player"
                type="text"
                list="existing-players-list"
                required
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Select or type player"
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
              <datalist id="existing-players-list">
                {existingPlayers.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="inp-role" className="text-xs font-medium text-slate-600">
                Role
              </label>
              <select
                id="inp-role"
                value={role}
                onChange={(e) => setRole(e.target.value as PlayerRole)}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="Batter">Batter</option>
                <option value="Bowler">Bowler</option>
                <option value="All-Rounder">All-Rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="inp-team" className="text-xs font-medium text-slate-600">
                Team
              </label>
              <select
                id="inp-team"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                {IPL_TEAMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="inp-opp" className="text-xs font-medium text-slate-600">
                Opponent
              </label>
              <select
                id="inp-opp"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                {IPL_TEAMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="inp-phase" className="text-xs font-medium text-slate-600">
                Match Phase
              </label>
              <select
                id="inp-phase"
                value={phase}
                onChange={(e) => setPhase(e.target.value as MatchPhase)}
                className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="League Stage">League Stage</option>
                <option value="Playoffs">Playoffs</option>
                <option value="Final">Final</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="inp-venue" className="text-xs font-medium text-slate-600">
              Venue
            </label>
            <select
              id="inp-venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              {IPL_VENUES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* Batting Section */}
          <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={batted}
                onChange={(e) => setBatted(e.target.checked)}
                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              Player Batted in this Match
            </label>

            {batted && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-runs" className="text-xs text-slate-600">
                    Runs Scored
                  </label>
                  <input
                    id="inp-runs"
                    type="number"
                    min={0}
                    value={runsScored}
                    onChange={(e) => setRunsScored(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-balls" className="text-xs text-slate-600">
                    Balls Faced
                  </label>
                  <input
                    id="inp-balls"
                    type="number"
                    min={1}
                    disabled={missingBalls}
                    value={missingBalls ? '' : ballsFaced}
                    placeholder={missingBalls ? 'NULL' : '0'}
                    onChange={(e) => setBallsFaced(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-4s" className="text-xs text-slate-600">
                    Fours (4s)
                  </label>
                  <input
                    id="inp-4s"
                    type="number"
                    min={0}
                    value={fours}
                    onChange={(e) => setFours(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-6s" className="text-xs text-slate-600">
                    Sixes (6s)
                  </label>
                  <input
                    id="inp-6s"
                    type="number"
                    min={0}
                    value={sixes}
                    onChange={(e) => setSixes(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="col-span-2 sm:col-span-4 flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notOut}
                      onChange={(e) => setNotOut(e.target.checked)}
                      className="rounded border-slate-300 text-amber-600"
                    />
                    Not Out (*) — Adjusts Batting Average denominator
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={missingBalls}
                      onChange={(e) => setMissingBalls(e.target.checked)}
                      className="rounded border-slate-300 text-amber-600"
                    />
                    Simulate Missing Balls Data (NULL)
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Bowling Section */}
          <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={bowled}
                onChange={(e) => setBowled(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Player Bowled in this Match
            </label>

            {bowled && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-overs" className="text-xs text-slate-600">
                    Overs (e.g. 3.4)
                  </label>
                  <input
                    id="inp-overs"
                    type="number"
                    step="0.1"
                    min={0}
                    max={4}
                    value={oversBowled}
                    onChange={(e) => setOversBowled(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-rc" className="text-xs text-slate-600">
                    Runs Conceded
                  </label>
                  <input
                    id="inp-rc"
                    type="number"
                    min={0}
                    value={runsConceded}
                    onChange={(e) => setRunsConceded(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-wkts" className="text-xs text-slate-600">
                    Wickets
                  </label>
                  <input
                    id="inp-wkts"
                    type="number"
                    min={0}
                    max={10}
                    value={wicketsTaken}
                    onChange={(e) => setWicketsTaken(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="inp-maidens" className="text-xs text-slate-600">
                    Maidens
                  </label>
                  <input
                    id="inp-maidens"
                    type="number"
                    min={0}
                    max={4}
                    value={maidens}
                    onChange={(e) => setMaidens(e.target.value)}
                    className="px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Innings to Dashboard
            </button>
          </div>
        </form>

        {/* Right Column: CSV Import / Export & User Added Records */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                CSV Dataset Import & Export
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Download the current dataset for Power BI Desktop or upload your own Kaggle/custom CSV rows
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Cleaned CSV
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Import CSV Rows
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </label>

              {userAddedRecords.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onResetSampleData();
                    setFeedback('Restored preloaded IPL sample dataset.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset to Sample Data
                </button>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                User-Entered Innings ({userAddedRecords.length})
              </h3>
            </div>

            {userAddedRecords.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No custom entries logged yet. Use the form on the left with any Match Date to add live innings.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {userAddedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
                        {rec.playerName} · {rec.team} vs {rec.opponent}
                      </div>
                      <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                        {rec.matchDate} ·{' '}
                        {rec.batted
                          ? `${rec.runsScored}${rec.notOut ? '*' : ''} (${
                              rec.ballsFaced ?? 'NULL'
                            }b)`
                          : 'DNB'}
                        {rec.bowled ? ` · ${rec.wicketsTaken}/${rec.runsConceded}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec.id)}
                      aria-label={`Delete ${rec.playerName} entry`}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
