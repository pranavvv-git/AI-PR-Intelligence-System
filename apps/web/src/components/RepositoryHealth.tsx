import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { API_URL } from '../config/api';

type Dimension =
  | 'codeQuality'
  | 'prActivity'
  | 'security'
  | 'maintenance';

type Repository = {
  _id: string;
  name: string;
  fullName: string;
};

type HealthData = {
  repository: {
    id: string;
    name: string;
    fullName: string;
    htmlUrl: string;
    githubPushedAt: string | null;
    openIssuesCount: number | null;
    archived: boolean;
  };
  overallScore: number | null;
  status: 'complete' | 'partial' | 'insufficient_data';
  dimensions: Record<Dimension, number | null>;
  availableDimensions: number;
  totalDimensions: number;
  notApplicableDimensions?: Dimension[];
  recommendations: string[];
};

type HistorySnapshot = {
  overallScore: number | null;
  dimensions: Record<Dimension, number | null>;
  status: 'complete' | 'partial' | 'insufficient_data';
  availableDimensions: number;
  totalDimensions: number;
  notApplicableDimensions?: Dimension[];
  snapshotAt: string;
};

type HistoryData = {
  success: boolean;
  repositoryId: string;
  period: string;
  totalSnapshots: number;
  history: HistorySnapshot[];
};

type Props = {
  repositories: Repository[];
};

const dimensionLabels: {
  key: Dimension;
  label: string;
  description: string;
}[] = [
    {
      key: 'codeQuality',
      label: 'Code Quality',
      description: 'Complete AI review scores',
    },
    {
      key: 'prActivity',
      label: 'PR Activity',
      description: 'Recent pull request activity',
    },
    {
      key: 'security',
      label: 'Security',
      description: 'Security review findings',
    },
    {
      key: 'maintenance',
      label: 'Maintenance',
      description: 'Recent repository updates',
    },
  ];

function RepositoryHealth({ repositories }: Props) {
  const [selectedRepo, setSelectedRepo] = useState('');
  const [health, setHealth] = useState<HealthData | null>(null);
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [historyDays, setHistoryDays] = useState<7 | 30>(7);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    if (
      repositories.length > 0 &&
      !repositories.some((repo) => repo._id === selectedRepo)
    ) {
      setSelectedRepo(repositories[0]._id);
    }
  }, [repositories, selectedRepo]);

  useEffect(() => {
    if (!selectedRepo) {
      setHealth(null);
      setHistory([]);
      setError('');
      setHistoryError('');
      return;
    }

    const controller = new AbortController();

    const fetchHealth = async () => {
      setLoading(true);
      setError('');
      setHistoryError('');
      setHealth(null);
      setHistory([]);

      try {
        const healthResponse = await fetch(
          `${API_URL}/repository-health/${selectedRepo}`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        );

        const healthData = await healthResponse.json();

        if (!healthResponse.ok) {
          throw new Error(
            healthData.message || 'Could not fetch repository health'
          );
        }

        setHealth(healthData.health);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Could not fetch repository health'
        );

        setLoading(false);
        return;
      }

      try {
        const historyResponse = await fetch(
          `${API_URL}/repository-health/${selectedRepo}/history?days=${historyDays}`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        );

        const historyData: HistoryData = await historyResponse.json();

        if (!historyResponse.ok) {
          throw new Error(
            'Could not fetch repository health history'
          );
        }

        setHistory(historyData.history || []);
      } catch (err) {
        if (controller.signal.aborted) return;

        setHistoryError(
          err instanceof Error
            ? err.message
            : 'Could not fetch repository health history'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchHealth();

    return () => controller.abort();
  }, [selectedRepo, historyDays]);

  const scoreColor = (score: number | null) => {
    if (score === null) return 'text-neutral-500';
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-amber-400';
    return 'text-red-400';
  };

  const isNotApplicable = (
    dimension: Dimension,
    dimensions: Dimension[] | undefined
  ) => (dimensions ?? []).includes(dimension);

  const validHistory = history.filter(
    (snapshot) => snapshot.overallScore !== null
  );

  const chartPoints = validHistory.map((snapshot, index) => {
    const x =
      validHistory.length === 1
        ? 500
        : 40 + (index * 920) / (validHistory.length - 1);

    const y = 210 - (snapshot.overallScore ?? 0) * 1.8;

    return {
      x,
      y,
      score: snapshot.overallScore ?? 0,
      date: snapshot.snapshotAt,
    };
  });

  const latestScore =
    validHistory.length > 0
      ? validHistory[validHistory.length - 1].overallScore
      : null;

  const previousScore =
    validHistory.length > 1
      ? validHistory[validHistory.length - 2].overallScore
      : null;

  const scoreChange =
    latestScore !== null && previousScore !== null
      ? latestScore - previousScore
      : null;

  if (repositories.length === 0) {
    return (
      <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-10 text-center">
        <ShieldCheck size={30} className="mx-auto text-neutral-500" />

        <h2 className="mt-4 text-sm font-semibold text-white">
          No repositories available
        </h2>

        <p className="mt-2 text-xs text-neutral-500">
          Connect GitHub and sync your repositories to view their health.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">

      <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-5">
        <label
          htmlFor="health-repository"
          className="text-xs text-neutral-400"
        >
          Select repository
        </label>

        <select
          id="health-repository"
          value={selectedRepo}
          onChange={(event) => setSelectedRepo(event.target.value)}
          className="mt-3 w-full rounded-lg border border-white/10 bg-[#171717] px-4 py-3 text-sm text-white outline-none focus:border-white/30 sm:max-w-md"
        >
          {repositories.map((repo) => (
            <option key={repo._id} value={repo._id}>
              {repo.fullName}
            </option>
          ))}
        </select>
      </section>

      {loading && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-white/[0.07] bg-[#101010] p-12 text-sm text-neutral-400">
          <RefreshCw size={17} className="animate-spin" />
          Calculating repository health...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-5 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && health && (
        <>
          <section className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-white/[0.07] bg-[#101010] p-6 lg:col-span-1">
              <div className="flex items-center gap-2 text-neutral-400">
                <ShieldCheck size={17} />
                <span className="text-xs">Overall Health Score</span>
              </div>

              <p
                className={`mt-6 text-5xl font-semibold ${scoreColor(
                  health.overallScore
                )}`}
              >
                {health.overallScore === null
                  ? '--'
                  : health.overallScore}

                <span className="ml-1 text-lg text-neutral-600">
                  /100
                </span>
              </p>

              <p className="mt-4 text-xs text-neutral-500">
                {health.status === 'complete'
                  ? 'All applicable dimensions have available data.'
                  : health.status === 'partial'
                    ? 'Insufficient data for a complete overall score.'
                    : 'Not enough data to calculate repository health.'}
              </p>

              <p className="mt-3 text-[11px] text-neutral-600">
                {health.availableDimensions}/{health.totalDimensions}{' '}
                applicable dimensions available
              </p>

              {(health.notApplicableDimensions?.length ?? 0) > 0 && (
                <p className="mt-2 text-[11px] text-neutral-500">
                  {health.notApplicableDimensions!.length} dimension(s)
                  not applicable
                </p>
              )}
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-[#101010] p-6 lg:col-span-2">
              <h3 className="text-sm font-semibold text-white">
                Repository Information
              </h3>

              <p className="mt-2 text-xs text-neutral-500">
                {health.repository.fullName}
              </p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-neutral-600">
                    Last GitHub push
                  </p>

                  <p className="mt-2 text-sm text-neutral-300">
                    {health.repository.githubPushedAt
                      ? new Date(
                        health.repository.githubPushedAt
                      ).toLocaleDateString()
                      : 'Unavailable'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-600">
                    Open Issues
                  </p>

                  <p className="mt-2 text-sm text-neutral-300">
                    {health.repository.openIssuesCount ?? 'Unavailable'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-neutral-600">
                    Default repository status
                  </p>

                  <p className="mt-2 text-sm text-neutral-300">
                    {health.repository.archived ? 'Archived' : 'Active'}
                  </p>
                </div>

                <div>
                  <a
                    href={health.repository.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-neutral-400 underline hover:text-white"
                  >
                    View on GitHub
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* Repository Health Trend */}
          <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Activity size={17} className="text-neutral-400" />

                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Health Trend
                  </h2>

                  <p className="mt-1 text-xs text-neutral-500">
                    Historical repository health performance
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHistoryDays(7)}
                  className={`rounded-lg px-4 py-2 text-xs transition ${historyDays === 7
                      ? 'bg-white text-black'
                      : 'border border-white/10 text-neutral-400 hover:text-white'
                    }`}
                >
                  7 Days
                </button>

                <button
                  type="button"
                  onClick={() => setHistoryDays(30)}
                  className={`rounded-lg px-4 py-2 text-xs transition ${historyDays === 30
                      ? 'bg-white text-black'
                      : 'border border-white/10 text-neutral-400 hover:text-white'
                    }`}
                >
                  30 Days
                </button>
              </div>
            </div>

            {historyError && (
              <p className="mt-5 text-xs text-red-400">
                {historyError}
              </p>
            )}

            {!historyError && validHistory.length === 0 && (
              <div className="mt-8 rounded-lg border border-white/[0.06] bg-[#141414] px-5 py-12 text-center">
                <Activity
                  size={26}
                  className="mx-auto text-neutral-600"
                />

                <h3 className="mt-4 text-sm font-medium text-white">
                  No health history available
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-neutral-500">
                  Health snapshots will appear here as repository health
                  is tracked over time.
                </p>
              </div>
            )}

            {validHistory.length > 0 && (
              <>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-white/[0.06] bg-[#141414] p-4">
                    <p className="text-xs text-neutral-500">
                      Latest Health Score
                    </p>

                    <p
                      className={`mt-2 text-3xl font-semibold ${scoreColor(
                        latestScore
                      )}`}
                    >
                      {latestScore}
                      <span className="ml-1 text-sm text-neutral-600">
                        /100
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/[0.06] bg-[#141414] p-4">
                    <p className="text-xs text-neutral-500">
                      Score Change
                    </p>

                    {scoreChange === null ? (
                      <p className="mt-3 text-sm text-neutral-400">
                        Waiting for next snapshot
                      </p>
                    ) : (
                      <div className="mt-2 flex items-center gap-2">
                        {scoreChange > 0 ? (
                          <TrendingUp
                            size={22}
                            className="text-emerald-400"
                          />
                        ) : scoreChange < 0 ? (
                          <TrendingDown
                            size={22}
                            className="text-red-400"
                          />
                        ) : (
                          <Minus
                            size={22}
                            className="text-neutral-400"
                          />
                        )}

                        <span
                          className={`text-3xl font-semibold ${scoreChange > 0
                              ? 'text-emerald-400'
                              : scoreChange < 0
                                ? 'text-red-400'
                                : 'text-neutral-400'
                            }`}
                        >
                          {scoreChange > 0 ? '+' : ''}
                          {scoreChange}
                        </span>

                        <span className="text-xs text-neutral-500">
                          points
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-8">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs text-neutral-400">
                      Overall health score
                    </p>

                    <p className="text-[11px] text-neutral-600">
                      {validHistory.length} snapshot(s)
                    </p>
                  </div>

                  <div className="w-full overflow-hidden">
                    <svg
                      viewBox="0 0 1000 240"
                      className="h-auto w-full"
                      role="img"
                      aria-label="Repository health score trend chart"
                    >
                      {[30, 75, 120, 165, 210].map((y) => (
                        <line
                          key={y}
                          x1="40"
                          y1={y}
                          x2="960"
                          y2={y}
                          stroke="rgba(255,255,255,0.08)"
                          strokeDasharray="4 6"
                        />
                      ))}

                      {[100, 75, 50, 25, 0].map((score, index) => (
                        <text
                          key={score}
                          x="25"
                          y={35 + index * 45}
                          fill="#737373"
                          fontSize="12"
                          textAnchor="end"
                        >
                          {score}
                        </text>
                      ))}

                      {chartPoints.length > 1 && (
                        <polyline
                          points={chartPoints
                            .map((point) => `${point.x},${point.y}`)
                            .join(' ')}
                          fill="none"
                          stroke="#a3a3a3"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {chartPoints.map((point, index) => (
                        <g key={`${point.date}-${index}`}>
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="6"
                            fill="#d4d4d4"
                            stroke="#101010"
                            strokeWidth="3"
                          />

                          <text
                            x={point.x}
                            y={point.y - 15}
                            fill="#e5e5e5"
                            fontSize="13"
                            textAnchor="middle"
                          >
                            {point.score}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>

                  <div className="mt-2 flex flex-wrap justify-between gap-2">
                    <span className="text-[11px] text-neutral-500">
                      {new Date(
                        validHistory[0].snapshotAt
                      ).toLocaleDateString()}
                    </span>

                    <span className="text-[11px] text-neutral-500">
                      {new Date(
                        validHistory[validHistory.length - 1].snapshotAt
                      ).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="mt-7 border-t border-white/[0.07] pt-5">
                  <h3 className="text-xs font-semibold text-white">
                    Snapshot History
                  </h3>

                  <div className="mt-4 space-y-3">
                    {[...history].reverse().map((snapshot, index) => (
                      <div
                        key={`${snapshot.snapshotAt}-${index}`}
                        className="flex items-center justify-between gap-4 rounded-lg bg-[#141414] px-4 py-3"
                      >
                        <div>
                          <p className="text-xs text-neutral-300">
                            {new Date(
                              snapshot.snapshotAt
                            ).toLocaleDateString()}
                          </p>

                          <p className="mt-1 text-[11px] text-neutral-600">
                            {snapshot.availableDimensions}/
                            {snapshot.totalDimensions} applicable dimensions
                            available
                          </p>

                          {(snapshot.notApplicableDimensions?.length ?? 0) >
                            0 && (
                              <p className="mt-1 text-[11px] text-neutral-500">
                                {snapshot.notApplicableDimensions!.length}{' '}
                                dimension(s) not applicable
                              </p>
                            )}
                        </div>

                        <span
                          className={`text-sm font-semibold ${scoreColor(
                            snapshot.overallScore
                          )}`}
                        >
                          {snapshot.overallScore === null
                            ? '--'
                            : `${snapshot.overallScore}/100`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center gap-2">
              <Activity size={17} className="text-neutral-400" />

              <h2 className="text-sm font-semibold text-white">
                Health Dimensions
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {dimensionLabels.map((dimension) => {
                const score = health.dimensions[dimension.key];

                const notApplicable = isNotApplicable(
                  dimension.key,
                  health.notApplicableDimensions
                );

                return (
                  <div
                    key={dimension.key}
                    className="rounded-xl border border-white/[0.07] bg-[#101010] p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-medium text-white">
                        {dimension.label}
                      </h3>

                      <span
                        className={`text-xl font-semibold ${scoreColor(score)}`}
                      >
                        {notApplicable
                          ? 'N/A'
                          : score === null
                            ? '--'
                            : score}

                        {score !== null && !notApplicable && (
                          <span className="text-xs text-neutral-600">
                            /100
                          </span>
                        )}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-neutral-500">
                      {dimension.description}
                    </p>

                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                      {score !== null && !notApplicable && (
                        <div
                          className="h-full rounded-full bg-white/70 transition-all"
                          style={{ width: `${score}%` }}
                        />
                      )}
                    </div>

                    {notApplicable ? (
                      <p className="mt-3 text-[11px] text-neutral-500">
                        Not applicable for this repository
                      </p>
                    ) : score === null ? (
                      <p className="mt-3 text-[11px] text-neutral-600">
                        Insufficient data
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-6">
            <div className="flex items-center gap-2">
              <AlertTriangle size={17} className="text-neutral-400" />

              <h2 className="text-sm font-semibold text-white">
                Recommendations
              </h2>
            </div>

            {health.recommendations.length === 0 ? (
              <p className="mt-4 text-xs text-neutral-500">
                No recommendations at this time.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {health.recommendations.map((recommendation, index) => (
                  <li
                    key={index}
                    className="flex gap-3 text-xs leading-6 text-neutral-400"
                  >
                    <span className="text-neutral-600">•</span>
                    {recommendation}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default RepositoryHealth;
