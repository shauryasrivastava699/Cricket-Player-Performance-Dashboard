import { Check, Copy, FileDown, FileText } from 'lucide-react';
import { useState } from 'react';
import {
  ORACLE_SQL_DDL,
  ORACLE_SQL_LOAD,
  ORACLE_SQL_QUERIES,
  ORACLE_SQL_VIEWS,
  POWERBI_BUILD_GUIDE,
  POWERBI_DAX_MEASURES,
  PROBLEM_STATEMENT_DOC,
  PYTHON_CLEANING_SCRIPT,
  STAR_SCHEMA_DOC,
} from '../data/projectArtifacts';

interface ArtifactsKitPageProps {
  onExportPdf: () => void;
  isExportingPdf: boolean;
}

type ArtifactTab =
  | 'STAR_SCHEMA'
  | 'PYTHON'
  | 'SQL_DDL'
  | 'SQL_QUERIES'
  | 'POWERBI_DAX'
  | 'VERCEL_GUIDE';

export function ArtifactsKitPage({
  onExportPdf,
  isExportingPdf,
}: ArtifactsKitPageProps) {
  const [activeTab, setActiveTab] = useState<ArtifactTab>('STAR_SCHEMA');
  const [copied, setCopied] = useState(false);

  const tabs: { id: ArtifactTab; label: string }[] = [
    { id: 'STAR_SCHEMA', label: 'Star Schema & KPIs' },
    { id: 'PYTHON', label: 'Python Cleaning' },
    { id: 'SQL_DDL', label: 'Oracle SQL DDL & Load' },
    { id: 'SQL_QUERIES', label: 'SQL Ranking & Views' },
    { id: 'POWERBI_DAX', label: 'Power BI DAX & .pbix' },
    { id: 'VERCEL_GUIDE', label: 'Vercel Deploy Guide' },
  ];

  const activeContent = (() => {
    switch (activeTab) {
      case 'STAR_SCHEMA':
        return `${PROBLEM_STATEMENT_DOC}\n\n${STAR_SCHEMA_DOC}`;
      case 'PYTHON':
        return PYTHON_CLEANING_SCRIPT;
      case 'SQL_DDL':
        return `${ORACLE_SQL_DDL}\n\n${ORACLE_SQL_LOAD}`;
      case 'SQL_QUERIES':
        return `${ORACLE_SQL_QUERIES}\n\n${ORACLE_SQL_VIEWS}`;
      case 'POWERBI_DAX':
        return `${POWERBI_DAX_MEASURES}\n\n${POWERBI_BUILD_GUIDE}`;
      case 'VERCEL_GUIDE':
        return `# Direct Vercel Deployment & GitHub Repository Sync

Linked Repository: https://github.com/shauryasrivastava699/Cricket-Player-Performance-Dashboard.git

## Option A — Push to Linked GitHub Repo & Auto-Deploy to Vercel
1. Ensure your local git remote is linked:
   git remote -v
   # origin -> https://github.com/shauryasrivastava699/Cricket-Player-Performance-Dashboard.git
2. Push your committed branch from an authenticated terminal:
   git push -u origin main
3. In Vercel Dashboard -> Add New Project -> Import Cricket-Player-Performance-Dashboard.
4. Framework Preset: Vite (auto-detected via \`vercel.json\`).
5. Build Command: \`npm run build\` | Output Directory: \`dist\`.

## Option B — 1-Minute CLI Deploy to Vercel
   npm install
   npx vercel --prod

## Included PDF Export
Click "Export Dashboard PDF" in the top bar at any time to generate \`IPL_Performance_Dashboard_Report.pdf\` with:
- Active Date Range & Slicer KPIs
- Top Run Scorers Horizontal Bar Graph
- Season Runs (Bars) & Strike Rate (Trend Line) Graph
- Top Wicket-Takers & Bowling Economy Bar Graph
- 5 Core Players Verification Matrix, Leaderboard & Data Quality Audit`;
    }
  })();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* PDF Report Export Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Export Dashboard PDF Report with Performance Graphs
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Generates a landscape PDF report containing your active date-filtered KPIs, Top Run Scorers bar graph, Season Runs &amp; Strike Rate trend chart, Top Bowlers chart, 5-player verification matrix, and Data Quality audit.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExportPdf}
          disabled={isExportingPdf}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileDown className="w-4 h-4" />
          {isExportingPdf ? 'Exporting PDF...' : 'Export Dashboard PDF'}
        </button>
      </section>

      {/* Artifact Code & Architecture Viewer */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Script
              </>
            )}
          </button>
        </div>

        <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 overflow-x-auto bg-white max-h-[560px] overflow-y-auto">
          {activeContent}
        </pre>
      </section>
    </div>
  );
}
