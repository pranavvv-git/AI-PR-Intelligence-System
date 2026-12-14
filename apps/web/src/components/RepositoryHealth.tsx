import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { API_URL } from '../config/api';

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
  dimensions: {
    codeQuality: number | null;
    prActivity: number | null;
    security: number | null;
    maintenance: number | null;
  };
  availableDimensions: number;
  totalDimensions: number;
  recommendations: string[];
};

type Props = {
  repositories: Repository[];
};

const dimensionLabels = [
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
] as const;

function RepositoryHealth({ repositories }: Props) {
  const [selectedRepo, setSelectedRepo] = useState('');
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
      return;
    }

    const controller = new AbortController();

    const fetchHealth = async () => {
      setLoading(true);
      setError('');
      setHealth(null);

      try {
        const response = await fetch(
          `${API_URL}/repository-health/${selectedRepo}`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || 'Could not fetch repository health'
          );
        }

        setHealth(data.health);
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchHealth();

    return () => controller.abort();
  }, [selectedRepo]);

  const scoreColor = (score: number | null) => {
    if (score === null) return 'text-neutral-500';
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-amber-400';
    return 'text-red-400';
  };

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
                  ? 'All four dimensions have available data.'
                  : health.status === 'partial'
                    ? 'Insufficient data for a complete overall score.'
                    : 'Not enough data to calculate repository health.'}
              </p>

              <p className="mt-3 text-[11px] text-neutral-600">
                {health.availableDimensions}/{health.totalDimensions} dimensions available
              </p>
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
                        {score === null ? '--' : score}

                        {score !== null && (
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
                      {score !== null && (
                        <div
                          className="h-full rounded-full bg-white/70 transition-all"
                          style={{ width: `${score}%` }}
                        />
                      )}
                    </div>

                    {score === null && (
                      <p className="mt-3 text-[11px] text-neutral-600">
                        Insufficient data
                      </p>
                    )}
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