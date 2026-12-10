import { useCallback, useEffect, useState } from 'react'
import {
  RefreshCw,
  GitPullRequest,
  GitMerge,
  CircleDot,
  CheckCircle2,
  ShieldAlert,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react'

const API_URL = 'http://127.0.0.1:5000/api'

type AnalyticsData = {
  success: boolean
  overview: {
    totalPRs: number
    openPRs: number
    mergedPRs: number
    closedPRs: number
  }
  qualityTrends: {
    month: string
    averageScore: number
    reviewCount: number
  }[]
  securityFindings: {
    severity: string
    count: number
  }[]
  riskDistribution: {
    riskLevel: string
    count: number
  }[]
  securityRiskDistribution: {
    riskLevel: string
    count: number
  }[]
  repositoryInsights: {
    repositoryId: string
    repositoryName: string
    totalPRs: number
    openPRs: number
    mergedPRs: number
  }[]
}

const panel =
  'rounded-xl border border-white/[0.07] bg-[#101725] p-5 sm:p-6'

const severityColors: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-amber-400',
  low: 'bg-emerald-500',
}

const riskColors: Record<string, string> = {
  critical: 'text-red-400',
  high: 'text-orange-400',
  medium: 'text-amber-400',
  low: 'text-emerald-400',
}

function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/analytics`, {
        credentials: 'include',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Failed to load analytics')
      }

      if (!result.success) {
        throw new Error(result.message || 'Analytics data unavailable')
      }

      setData(result)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load analytics'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAnalytics()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadAnalytics])

  if (loading && !data) {
    return (
      <div className={`${panel} py-16 text-center`}>
        <RefreshCw className="mx-auto animate-spin text-indigo-400" size={25} />
        <p className="mt-4 text-sm text-slate-400">
          Loading analytics...
        </p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className={panel}>
        <p className="text-sm text-red-400">{error}</p>
        <button
          onClick={loadAnalytics}
          className="mt-4 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-400"
        >
          Try again
        </button>
      </div>
    )
  }

  if (!data) return null

  const overviewCards = [
    {
      label: 'Total Pull Requests',
      value: data.overview.totalPRs,
      icon: GitPullRequest,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10',
    },
    {
      label: 'Open Pull Requests',
      value: data.overview.openPRs,
      icon: CircleDot,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10',
    },
    {
      label: 'Merged Pull Requests',
      value: data.overview.mergedPRs,
      icon: GitMerge,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Closed Pull Requests',
      value: data.overview.closedPRs,
      icon: CheckCircle2,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
    },
  ]

  const maxFindings = Math.max(
    1,
    ...data.securityFindings.map((item) => item.count)
  )

  const maxAIrisks = Math.max(
    1,
    ...data.riskDistribution.map((item) => item.count)
  )

  const maxSecurityRisks = Math.max(
    1,
    ...data.securityRiskDistribution.map((item) => item.count)
  )

  const scores = data.qualityTrends
  const chartWidth = 600
  const chartHeight = 210
  const chartPadding = 35

  const points = scores.map((item, index) => {
    const x =
      chartPadding +
      (index / Math.max(scores.length - 1, 1)) *
        (chartWidth - chartPadding * 2)

    const y =
      chartHeight -
      chartPadding -
      (item.averageScore / 100) *
        (chartHeight - chartPadding * 2)

    return { x, y, ...item }
  })

  const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ')

  const formatMonth = (month: string) => {
    const [year, value] = month.split('-')
    return new Date(Number(year), Number(value) - 1).toLocaleDateString(
      'en-US',
      { month: 'short', year: '2-digit' }
    )
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400">
            Engineering performance overview
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Analytics Dashboard
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Real-time insights from your synced pull requests and AI analysis.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-xs text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh analytics
        </button>
      </section>

      {error && (
        <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {/* PR Overview */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overviewCards.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/[0.07] bg-[#101725] p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">{item.label}</p>
              <div className={`rounded-lg p-2 ${item.bg} ${item.color}`}>
                <item.icon size={18} />
              </div>
            </div>
            <p className="mt-5 text-3xl font-semibold text-white">
              {item.value}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Based on synced repository data
            </p>
          </div>
        ))}
      </section>

      {/* Quality Trends */}
      <section className={panel}>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-400">
            <TrendingUp size={19} />
          </div>
          <div>
            <h3 className="font-semibold text-white">
              Code Quality Trends
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Average AI review quality score by month
            </p>
          </div>
        </div>

        {scores.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No AI quality review data available yet.
          </p>
        ) : (
          <>
            <div className="mt-6 flex items-center gap-3">
              <p className="text-4xl font-semibold text-white">
                {scores[scores.length - 1].averageScore}
              </p>
              <div>
                <p className="text-xs text-slate-400">Latest average score</p>
                <p className="mt-1 text-xs text-indigo-400">
                  {scores[scores.length - 1].reviewCount} review(s)
                </p>
              </div>
            </div>

            <div className="mt-5 w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full"
                role="img"
                aria-label="Monthly AI code quality scores"
              >
                {[0, 25, 50, 75, 100].map((value) => {
                  const y =
                    chartHeight -
                    chartPadding -
                    (value / 100) *
                      (chartHeight - chartPadding * 2)

                  return (
                    <g key={value}>
                      <line
                        x1={chartPadding}
                        y1={y}
                        x2={chartWidth - chartPadding}
                        y2={y}
                        stroke="rgba(148,163,184,0.14)"
                        strokeDasharray="4 5"
                      />
                      <text
                        x="4"
                        y={y + 4}
                        fill="#64748b"
                        fontSize="11"
                      >
                        {value}
                      </text>
                    </g>
                  )
                })}

                {points.length > 1 && (
                  <polyline
                    points={linePoints}
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {points.map((point) => (
                  <g key={point.month}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="5"
                      fill="#818cf8"
                      stroke="#101725"
                      strokeWidth="2"
                    />
                    <text
                      x={point.x}
                      y={chartHeight - 7}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="11"
                    >
                      {formatMonth(point.month)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </>
        )}
      </section>

      {/* Security Findings */}
      <section className={panel}>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-red-500/10 p-2 text-red-400">
            <ShieldAlert size={19} />
          </div>
          <div>
            <h3 className="font-semibold text-white">
              Security Findings
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Findings grouped by severity
            </p>
          </div>
        </div>

        <div className="mt-7 space-y-5">
          {data.securityFindings.map((item) => (
            <div key={item.severity}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm capitalize text-slate-300">
                  {item.severity}
                </span>
                <span className="text-sm font-medium text-white">
                  {item.count}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={`h-full rounded-full ${severityColors[item.severity] || 'bg-slate-500'}`}
                  style={{
                    width: `${(item.count / maxFindings) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Risk Distributions */}
      <section className="grid gap-5 xl:grid-cols-2">
        <div className={panel}>
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-amber-400" size={20} />
            <div>
              <h3 className="font-semibold text-white">
                AI Risk Distribution
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Risk levels from AI code reviews
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {data.riskDistribution.map((item) => (
              <div
                key={item.riskLevel}
                className="flex items-center justify-between gap-4"
              >
                <span
                  className={`text-sm capitalize ${riskColors[item.riskLevel] || 'text-slate-400'}`}
                >
                  {item.riskLevel}
                </span>
                <div className="flex flex-1 items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full ${severityColors[item.riskLevel] || 'bg-slate-500'}`}
                      style={{
                        width: `${(item.count / maxAIrisks) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-6 text-right text-sm text-white">
                    {item.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={panel}>
          <div className="flex items-center gap-3">
            <ShieldAlert className="text-orange-400" size={20} />
            <div>
              <h3 className="font-semibold text-white">
                Security Risk Distribution
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Risk levels from security analysis
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {data.securityRiskDistribution.map((item) => (
              <div
                key={item.riskLevel}
                className="flex items-center justify-between gap-4"
              >
                <span
                  className={`text-sm capitalize ${riskColors[item.riskLevel] || 'text-slate-400'}`}
                >
                  {item.riskLevel}
                </span>
                <div className="flex flex-1 items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full ${severityColors[item.riskLevel] || 'bg-slate-500'}`}
                      style={{
                        width: `${(item.count / maxSecurityRisks) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-6 text-right text-sm text-white">
                    {item.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Repository Insights */}
      <section className={panel}>
        <div>
          <h3 className="font-semibold text-white">
            Repository Insights
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Pull request activity by repository
          </p>
        </div>

        {data.repositoryInsights.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No repository pull request activity available yet.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[550px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-xs text-slate-500">
                  <th className="pb-3 font-medium">Repository</th>
                  <th className="pb-3 text-right font-medium">Total PRs</th>
                  <th className="pb-3 text-right font-medium">Open</th>
                  <th className="pb-3 text-right font-medium">Merged</th>
                </tr>
              </thead>
              <tbody>
                {data.repositoryInsights.map((repo) => (
                  <tr
                    key={repo.repositoryId}
                    className="border-b border-white/[0.05] last:border-0"
                  >
                    <td className="py-4 font-medium text-slate-200">
                      {repo.repositoryName}
                    </td>
                    <td className="py-4 text-right text-white">
                      {repo.totalPRs}
                    </td>
                    <td className="py-4 text-right text-sky-400">
                      {repo.openPRs}
                    </td>
                    <td className="py-4 text-right text-emerald-400">
                      {repo.mergedPRs}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default Analytics

