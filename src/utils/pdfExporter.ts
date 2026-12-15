import { jsPDF } from 'jspdf';
import { VERIFIED_FIVE_PLAYERS } from '../data/sampleIplData';
import {
  DataQualityReport,
  FilterState,
  InningsRecord,
  PlayerAggregate,
  SeasonAggregate,
} from '../types/cricket';

interface ExportPdfParams {
  filters: FilterState;
  filteredRecords: InningsRecord[];
  players: PlayerAggregate[];
  seasons: SeasonAggregate[];
  qualityReport: DataQualityReport;
}

export function exportDashboardPdf({
  filters,
  filteredRecords,
  players,
  seasons,
  qualityReport,
}: ExportPdfParams): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = 297;
  const pageH = 210;
  const margin = 14;

  // Scope metrics (honoring selectedPlayer cross-filter if active)
  const scopeRecs = filters.selectedPlayer
    ? filteredRecords.filter((r) => r.playerName === filters.selectedPlayer)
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
  const batAvg =
    dismissals > 0
      ? (runs / dismissals).toFixed(2)
      : inningsBatted > 0
      ? 'Unbeaten'
      : '—';
  const sr =
    validBallsSR > 0 ? ((validRunsSR / validBallsSR) * 100).toFixed(2) : '—';
  const econ =
    ballsBowled > 0 ? ((runsConceded / ballsBowled) * 6).toFixed(2) : '—';
  const matchCount = new Set(scopeRecs.map((r) => r.matchId)).size;

  const drawPageHeader = (subtitle: string, pageNum: number) => {
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageW, 20, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('IPL Cricket Player Performance Dashboard', margin, 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225); // slate-300
    const scopeText = `${filters.startDate} to ${filters.endDate}  |  Season: ${
      filters.season === 'ALL' ? 'All' : filters.season
    }  |  Team: ${filters.team}  |  Role: ${filters.role}${
      filters.selectedPlayer ? `  |  Player: ${filters.selectedPlayer}` : ''
    }`;
    doc.text(scopeText, margin, 15.5);

    doc.setTextColor(245, 158, 11); // amber-500
    doc.setFont('helvetica', 'bold');
    doc.text(`${subtitle} · Page ${pageNum}/2`, pageW - margin, 12, {
      align: 'right',
    });
  };

  // ==================== PAGE 1: KPIs + GRAPHS ====================
  drawPageHeader('Analytics & Graphs', 1);

  // 4 KPI Cards (y = 25..47)
  const kpiW = (pageW - margin * 2 - 12) / 4;
  const kpiY = 25;
  const kpiH = 22;
  const kpis = [
    {
      label: 'Total Runs Scored',
      value: runs.toLocaleString(),
      sub: `${fours} fours · ${sixes} sixes · ${matchCount} matches`,
      color: [15, 23, 42] as [number, number, number],
    },
    {
      label: 'Batting Average (Not-Out Safe)',
      value: batAvg,
      sub: `${inningsBatted} innings · ${notOuts} not out`,
      color: [15, 23, 42] as [number, number, number],
    },
    {
      label: 'Aggregate Strike Rate',
      value: sr,
      sub: 'Excludes null/missing balls records',
      color: [217, 119, 6] as [number, number, number],
    },
    {
      label: 'Total Wickets & Economy',
      value: String(wickets),
      sub: `Economy ${econ} · Legal balls normalized`,
      color: [4, 120, 87] as [number, number, number],
    },
  ];

  kpis.forEach((k, idx) => {
    const x = margin + idx * (kpiW + 4);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, kpiY, kpiW, kpiH, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 4, kpiY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(k.color[0], k.color[1], k.color[2]);
    doc.text(k.value, x + 4, kpiY + 14.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(k.sub, x + 4, kpiY + 19.5);
  });

  // -------- GRAPH 1 (Left): Top Run Scorers Horizontal Bar Chart --------
  const g1X = margin;
  const g1Y = 53;
  const g1W = 138;
  const g1H = 78;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(g1X, g1Y, g1W, g1H, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Top Run Scorers (Batting Graph)', g1X + 4, g1Y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Ranked with SQL tie detection & strike rate annotations', g1X + 4, g1Y + 11.5);

  const topBatters = [...players]
    .filter((p) => p.inningsBatted > 0)
    .sort((a, b) => b.totalRuns - a.totalRuns)
    .slice(0, 7);
  const maxRuns = Math.max(...topBatters.map((p) => p.totalRuns), 1);

  const barAreaX = g1X + 42;
  const barMaxW = 64;
  const startRowY = g1Y + 17;
  const rowStep = 8.2;

  // Vertical subtle gridlines
  doc.setDrawColor(241, 245, 249);
  for (let frac = 0; frac <= 1; frac += 0.25) {
    const gx = barAreaX + barMaxW * frac;
    doc.line(gx, startRowY - 1, gx, startRowY + topBatters.length * rowStep - 2);
  }

  if (topBatters.length === 0) {
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No batting records in selected scope.', g1X + 6, g1Y + 35);
  } else {
    topBatters.forEach((p, idx) => {
      const ry = startRowY + idx * rowStep;
      const bw = Math.max(2, (p.totalRuns / maxRuns) * barMaxW);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const rankLabel = p.isBattingTied ? `T${p.battingRank}` : `#${p.battingRank}`;
      doc.text(rankLabel, g1X + 4, ry + 4);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      const shortName =
        p.playerName.length > 15 ? `${p.playerName.slice(0, 14)}…` : p.playerName;
      doc.text(shortName, g1X + 12, ry + 4);

      // Bar track
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(barAreaX, ry + 0.6, barMaxW, 4.6, 1, 1, 'F');

      // Active bar
      if (
        filters.selectedPlayer === p.playerName ||
        (!filters.selectedPlayer && idx === 0)
      ) {
        doc.setFillColor(217, 119, 6); // amber-600
      } else {
        doc.setFillColor(30, 41, 59); // slate-800
      }
      doc.roundedRect(barAreaX, ry + 0.6, bw, 4.6, 1, 1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${p.totalRuns}  (SR ${p.strikeRate ?? 'N/A'})`,
        barAreaX + barMaxW + 3,
        ry + 4
      );
    });
  }

  // -------- GRAPH 2 (Right): Season Runs (Bars) & Strike Rate (Line) --------
  const g2X = g1X + g1W + 6;
  const g2Y = 53;
  const g2W = pageW - margin - g2X;
  const g2H = 78;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(g2X, g2Y, g2W, g2H, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Season Scoring & Strike Rate Trend', g2X + 4, g2Y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Bars: Total Runs   |   Line: Avg Strike Rate', g2X + 4, g2Y + 11.5);

  const plotX = g2X + 14;
  const plotY = g2Y + 18;
  const plotW = g2W - 24;
  const plotH = 46;
  const plotBottom = plotY + plotH;

  // Horizontal gridlines
  const maxSRuns = Math.max(...seasons.map((s) => s.totalRuns), 100);
  const maxSSR = Math.max(...seasons.map((s) => s.avgStrikeRate), 180);

  doc.setDrawColor(226, 232, 240);
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  for (let i = 0; i <= 4; i++) {
    const gy = plotBottom - (plotH * i) / 4;
    doc.line(plotX, gy, plotX + plotW, gy);
    const valLabel = Math.round((maxSRuns * i) / 4);
    doc.text(String(valLabel), plotX - 2, gy + 1.5, { align: 'right' });
  }

  if (seasons.length > 0) {
    const slotW = plotW / seasons.length;
    const colW = Math.min(14, slotW * 0.52);
    const linePts: { x: number; y: number; sr: number }[] = [];

    seasons.forEach((s, i) => {
      const cx = plotX + slotW * i + slotW / 2;
      const colH = Math.max(2, (s.totalRuns / maxSRuns) * plotH);
      const colY = plotBottom - colH;

      // Season column
      doc.setFillColor(30, 41, 59);
      doc.roundedRect(cx - colW / 2, colY, colW, colH, 1, 1, 'F');

      // Run value above bar
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(15, 23, 42);
      doc.text(String(s.totalRuns), cx, colY - 1.5, { align: 'center' });

      // Season label on X axis
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      doc.text(String(s.season), cx, plotBottom + 5, { align: 'center' });

      const srY = plotBottom - (s.avgStrikeRate / maxSSR) * (plotH * 0.9);
      linePts.push({ x: cx, y: srY, sr: s.avgStrikeRate });
    });

    // Draw Strike Rate Trend Polyline
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.7);
    for (let i = 0; i < linePts.length - 1; i++) {
      doc.line(linePts[i].x, linePts[i].y, linePts[i + 1].x, linePts[i + 1].y);
    }
    doc.setLineWidth(0.2);

    linePts.forEach((pt) => {
      doc.setFillColor(217, 119, 6);
      doc.circle(pt.x, pt.y, 1.4, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(180, 83, 9);
      doc.text(`SR ${pt.sr}`, pt.x, pt.y + 4.2, { align: 'center' });
    });
  }

  // -------- GRAPH 3 (Bottom Full Width): Top Bowlers Wickets & Economy --------
  const g3X = margin;
  const g3Y = 136;
  const g3W = pageW - margin * 2;
  const g3H = 62;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(g3X, g3Y, g3W, g3H, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Top Wicket-Takers & Bowling Economy (Bowling Graph)', g3X + 4, g3Y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Wickets taken and economy rate calculated over exact legal balls bowled',
    g3X + 4,
    g3Y + 11.5
  );

  const topBowlers = [...players]
    .filter((p) => p.wickets > 0)
    .sort(
      (a, b) =>
        b.wickets - a.wickets || (a.economyRate ?? 99) - (b.economyRate ?? 99)
    )
    .slice(0, 5);
  const maxWkts = Math.max(...topBowlers.map((p) => p.wickets), 1);

  if (topBowlers.length === 0) {
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No bowling wicket records in selected scope.', g3X + 6, g3Y + 30);
  } else {
    const bTrackX = g3X + 54;
    const bTrackW = 148;
    const bStartY = g3Y + 17;
    const bStep = 8.4;

    topBowlers.forEach((p, idx) => {
      const ry = bStartY + idx * bStep;
      const bw = Math.max(3, (p.wickets / maxWkts) * bTrackW);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const bRank = p.isBowlingTied ? `T${p.bowlingRank}` : `#${p.bowlingRank}`;
      doc.text(bRank, g3X + 4, ry + 4);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(`${p.playerName} (${p.team})`, g3X + 12, ry + 4);

      doc.setFillColor(241, 245, 249);
      doc.roundedRect(bTrackX, ry + 0.6, bTrackW, 4.6, 1, 1, 'F');

      doc.setFillColor(5, 150, 105); // emerald-600
      doc.roundedRect(bTrackX, ry + 0.6, bw, 4.6, 1, 1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(4, 120, 87);
      doc.text(
        `${p.wickets} wkts  ·  ${p.oversDisplay} ov  ·  Econ ${p.economyRate ?? 'N/A'}`,
        bTrackX + bTrackW + 4,
        ry + 4
      );
    });
  }

  // ==================== PAGE 2: TABLES & DATA QUALITY ====================
  doc.addPage();
  drawPageHeader('Verification Matrix, Leaderboard & Data Quality', 2);

  // Section 1: 5 Core Verified Players Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('5 Core Players — Verified Official Stats Audit', margin, 27);

  const cols5 = [
    { label: 'Player', x: margin + 3, align: 'left' as const },
    { label: 'Team', x: margin + 54, align: 'left' as const },
    { label: 'Inns (NO)', x: margin + 88, align: 'right' as const },
    { label: 'Runs', x: margin + 114, align: 'right' as const },
    { label: 'Bat Avg', x: margin + 146, align: 'right' as const },
    { label: 'Strike Rate', x: margin + 178, align: 'right' as const },
    { label: 'Wickets', x: margin + 210, align: 'right' as const },
    { label: 'Economy', x: margin + 245, align: 'right' as const },
  ];

  let tY = 30;
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, tY, pageW - margin * 2, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  cols5.forEach((c) => doc.text(c.label, c.x, tY + 4.8, { align: c.align }));

  tY += 7;
  VERIFIED_FIVE_PLAYERS.forEach((name, idx) => {
    const p = players.find((pl) => pl.playerName === name);
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, tY, pageW - margin * 2, 6.5, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, tY + 6.5, pageW - margin, tY + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(name, cols5[0].x, tY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(p?.team ?? '—', cols5[1].x, tY + 4.5);
    doc.text(
      p ? `${p.inningsBatted} (${p.notOuts})` : '0 (0)',
      cols5[2].x,
      tY + 4.5,
      { align: 'right' }
    );
    doc.text(String(p?.totalRuns ?? 0), cols5[3].x, tY + 4.5, {
      align: 'right',
    });
    doc.text(
      p
        ? p.inningsBatted > 0
          ? String(p.battingAverage ?? 'Unbeaten')
          : '—'
        : '—',
      cols5[4].x,
      tY + 4.5,
      { align: 'right' }
    );
    doc.text(String(p?.strikeRate ?? '—'), cols5[5].x, tY + 4.5, {
      align: 'right',
    });
    doc.text(String(p?.wickets ?? 0), cols5[6].x, tY + 4.5, {
      align: 'right',
    });
    doc.text(String(p?.economyRate ?? '—'), cols5[7].x, tY + 4.5, {
      align: 'right',
    });

    tY += 6.5;
  });

  // Section 2: Full Leaderboard (Top 10)
  const lbStart = tY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Player Batting & Bowling Leaderboard', margin, lbStart);

  const lbCols = [
    { label: 'Rank', x: margin + 3, align: 'left' as const },
    { label: 'Player', x: margin + 18, align: 'left' as const },
    { label: 'Team · Role', x: margin + 70, align: 'left' as const },
    { label: 'Mat', x: margin + 122, align: 'right' as const },
    { label: 'Inns (NO)', x: margin + 148, align: 'right' as const },
    { label: 'Runs', x: margin + 170, align: 'right' as const },
    { label: 'HS', x: margin + 190, align: 'right' as const },
    { label: 'Avg', x: margin + 212, align: 'right' as const },
    { label: 'SR', x: margin + 232, align: 'right' as const },
    { label: 'Wkts', x: margin + 250, align: 'right' as const },
    { label: 'Econ', x: margin + 266, align: 'right' as const },
  ];

  let ly = lbStart + 3;
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, ly, pageW - margin * 2, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(71, 85, 105);
  lbCols.forEach((c) => doc.text(c.label, c.x, ly + 4.8, { align: c.align }));

  ly += 7;
  const maxRows = Math.min(players.length, 11);
  for (let i = 0; i < maxRows; i++) {
    const p = players[i];
    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, ly, pageW - margin * 2, 6, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, ly + 6, pageW - margin, ly + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    doc.text(
      p.battingRank > 0
        ? p.isBattingTied
          ? `T-${p.battingRank}`
          : `#${p.battingRank}`
        : '—',
      lbCols[0].x,
      ly + 4.2
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(p.playerName, lbCols[1].x, ly + 4.2);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`${p.team} · ${p.role}`, lbCols[2].x, ly + 4.2);
    doc.text(String(p.matches), lbCols[3].x, ly + 4.2, { align: 'right' });
    doc.text(`${p.inningsBatted} (${p.notOuts})`, lbCols[4].x, ly + 4.2, {
      align: 'right',
    });
    doc.setFont('helvetica', 'bold');
    doc.text(String(p.totalRuns), lbCols[5].x, ly + 4.2, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(
      p.inningsBatted > 0
        ? `${p.highestScore}${p.highestScoreNotOut ? '*' : ''}`
        : '—',
      lbCols[6].x,
      ly + 4.2,
      { align: 'right' }
    );
    doc.text(
      p.inningsBatted > 0 ? String(p.battingAverage ?? 'Unbeaten') : '—',
      lbCols[7].x,
      ly + 4.2,
      { align: 'right' }
    );
    doc.text(String(p.strikeRate ?? '—'), lbCols[8].x, ly + 4.2, {
      align: 'right',
    });
    doc.text(String(p.wickets), lbCols[9].x, ly + 4.2, { align: 'right' });
    doc.text(String(p.economyRate ?? '—'), lbCols[10].x, ly + 4.2, {
      align: 'right',
    });

    ly += 6;
  }

  // Section 3: Data Quality Summary Footer Box
  const dqY = Math.max(ly + 6, 174);
  if (dqY + 24 <= pageH) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, dqY, pageW - margin * 2, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Data Quality & Edge-Case Audit Summary', margin + 4, dqY + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Total Audited Innings: ${qualityReport.totalRecords}   |   User-Entered Rows: ${qualityReport.userAddedRecords}   |   Not-Out Innings: ${qualityReport.notOutInningsCount} (${qualityReport.unbeatenPlayersCount} unbeaten)   |   Missing Balls Records Excluded from SR: ${qualityReport.missingBallsRecords.length}   |   Rank Ties: ${
        qualityReport.battingTiesCount + qualityReport.bowlingTiesCount
      }`,
      margin + 4,
      dqY + 13.5
    );
  }

  doc.save('IPL_Performance_Dashboard_Report.pdf');
}
