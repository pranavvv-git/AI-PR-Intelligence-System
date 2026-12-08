
import { useEffect, useState } from 'react'
import {
  GitPullRequest,
  RefreshCw,
  ExternalLink,
  GitBranch,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Gauge,
} from 'lucide-react'
import SecurityAnalysis from './SecurityAnalysis'
import ReviewHistory from './ReviewHistory'

const API_URL = 'http://127.0.0.1:5000/api'

type Repository = {
  _id: string
  name: string
  fullName: string
}

type Finding = {
  severity: 'critical' | 'high' | 'medium' | 'low'
  category: 'bug' | 'security' | 'performance' | 'quality'
  title: string
  description: string
  file: string
  suggestion: string
}

type AIReviewResult = {
  summary: string
  qualityScore: number
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  findings: Finding[]
  reviewedAt?: string
}

type SecurityReview = {
  summary: string
  riskLevel: 'critical' | 'high' | 'medium' | 'low'
  findings: {
    severity: 'critical' | 'high' | 'medium' | 'low'
    category: string
    title: string
    description: string
    file: string
    suggestion: string
    confidence: number
    source: 'ai' | 'rule-based'
  }[]
  analyzedAt: string
}

type PullRequest = {
  _id: string
  number: number
  title: string
  body?: string
  state: 'open' | 'closed'
  merged: boolean
  author: {
    login: string
    avatarUrl?: string
  }
  htmlUrl: string
  headBranch: string
  baseBranch: string
  githubCreatedAt: string
  githubUpdatedAt: string
  aiReview?: AIReviewResult
  securityReview?: SecurityReview
}

type Props = {
  repositories: Repository[]
}

function PullRequests({ repositories }: Props) {
  const [selectedRepositoryId, setSelectedRepositoryId] = useState('')
  const [pullRequests, setPullRequests] = useState<PullRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [reviewingPR, setReviewingPR] = useState<number | null>(null)
  const [reviewResults, setReviewResults] = useState<
    Record<number, AIReviewResult>
  >({})
  const [error, setError] = useState('')

  useEffect(() => {
    if (repositories.length > 0 && !selectedRepositoryId) {
      setSelectedRepositoryId(repositories[0]._id)
    }
  }, [repositories, selectedRepositoryId])

  useEffect(() => {
    if (!selectedRepositoryId) {
      setPullRequests([])
      setReviewResults({})
      return
    }

    const fetchPullRequests = async () => {
      setLoading(true)
      setError('')

      try {
        const response = await fetch(
          `${API_URL}/pull-requests/${selectedRepositoryId}`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not fetch pull requests')
        }

        const fetchedPRs: PullRequest[] = data.pullRequests || []

        setPullRequests(fetchedPRs)

        const savedReviews: Record<number, AIReviewResult> = {}

        fetchedPRs.forEach((pr) => {
          if (pr.aiReview) {
            savedReviews[pr.number] = pr.aiReview
          }
        })

        setReviewResults(savedReviews)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Something went wrong'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchPullRequests()
  }, [selectedRepositoryId])

  const syncPullRequests = async () => {
    if (!selectedRepositoryId) return

    setSyncing(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/pull-requests/${selectedRepositoryId}/sync`,
        {
          method: 'POST',
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Pull request sync failed')
      }

      const syncedPRs: PullRequest[] = data.pullRequests || []

      setPullRequests(syncedPRs)

      const savedReviews: Record<number, AIReviewResult> = {}

      syncedPRs.forEach((pr) => {
        if (pr.aiReview) {
          savedReviews[pr.number] = pr.aiReview
        }
      })

      setReviewResults(savedReviews)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Pull request sync failed'
      )
    } finally {
      setSyncing(false)
    }
  }

  const runAIReview = async (pullNumber: number) => {
    if (!selectedRepositoryId) return

    setReviewingPR(pullNumber)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/pull-requests/${selectedRepositoryId}/${pullNumber}/review`,
        {
          method: 'POST',
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'AI review failed')
      }

      if (
        !data.review ||
        !Array.isArray(data.review.findings) ||
        typeof data.review.qualityScore !== 'number' ||
        !data.review.riskLevel
      ) {
        throw new Error('Invalid AI review response')
      }

      const review: AIReviewResult = data.review

      setReviewResults((previous) => ({
        ...previous,
        [pullNumber]: review,
      }))

      setPullRequests((previous) =>
        previous.map((pr) =>
          pr.number === pullNumber
            ? { ...pr, aiReview: review }
            : pr
        )
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not complete AI review'
      )
    } finally {
      setReviewingPR(null)
    }
  }

  const selectedRepository = repositories.find(
    (repo) => repo._id === selectedRepositoryId
  )

  const severityStyles: Record<string, string> = {
    critical: 'border-red-500/20 bg-red-500/10 text-red-300',
    high: 'border-orange-500/20 bg-orange-500/10 text-orange-300',
    medium: 'border-yellow-500/20 bg-yellow-500/10 text-yellow-300',
    low: 'border-slate-500/20 bg-slate-500/10 text-slate-300',
  }

  const riskStyles: Record<string, string> = {
    critical: 'border-red-500/30 bg-red-500/10 text-red-300',
    high: 'border-orange-500/30 bg-orange-500/10 text-orange-300',
    medium: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300',
    low: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  }

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'bg-emerald-400'
    if (score >= 60) return 'bg-yellow-400'
    if (score >= 40) return 'bg-orange-400'
    return 'bg-red-400'
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Pull Requests
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track pull requests and analyze code with AI.
          </p>
        </div>

        <button
          onClick={syncPullRequests}
          disabled={!selectedRepositoryId || syncing || loading}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing...' : 'Sync Pull Requests'}
        </button>
      </div>

      {repositories.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#101725] p-10 text-center">
          <GitPullRequest size={30} className="mx-auto text-slate-500" />
          <p className="mt-3 text-sm text-white">
            No repositories available
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Connect GitHub and sync your repositories first.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-white/[0.07] bg-[#101725] p-5">
            <label className="mb-2 block text-xs font-medium text-slate-400">
              Select repository
            </label>

            <select
              value={selectedRepositoryId}
              onChange={(event) => {
                setSelectedRepositoryId(event.target.value)
                setReviewResults({})
              }}
              className="w-full rounded-lg border border-white/10 bg-[#0c111c] px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 sm:max-w-md"
            >
              {repositories.map((repo) => (
                <option key={repo._id} value={repo._id}>
                  {repo.fullName}
                </option>
              ))}
            </select>

            {selectedRepository && (
              <p className="mt-2 text-xs text-slate-500">
                Showing pull requests for {selectedRepository.fullName}
              </p>
            )}
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle size={16} />
              {error}
            </p>
          )}

          <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#101725]">
            <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
              <div>
                <h3 className="font-semibold text-white">
                  Repository Pull Requests
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {pullRequests.length} pull requests found
                </p>
              </div>

              <GitPullRequest size={20} className="text-indigo-400" />
            </div>

            {loading || syncing ? (
              <div className="p-12 text-center text-sm text-slate-400">
                {syncing
                  ? 'Syncing from GitHub...'
                  : 'Loading pull requests...'}
              </div>
            ) : pullRequests.length === 0 ? (
              <div className="p-12 text-center">
                <GitPullRequest
                  size={30}
                  className="mx-auto text-slate-500"
                />
                <p className="mt-3 text-sm text-slate-300">
                  No pull requests found
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Try syncing this repository to fetch its pull requests.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pullRequests.map((pr) => {
                  const review = reviewResults[pr.number] || pr.aiReview

                  return (
                    <div key={pr._id} className="space-y-5 p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row">
                        <div className="min-w-0">
                          <a
                            href={pr.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2 text-sm font-medium text-white hover:text-indigo-400"
                          >
                            <GitPullRequest
                              size={17}
                              className={
                                pr.state === 'open'
                                  ? 'text-emerald-400'
                                  : 'text-purple-400'
                              }
                            />
                            <span className="break-words">{pr.title}</span>
                            <ExternalLink
                              size={13}
                              className="shrink-0 text-slate-500"
                            />
                          </a>

                          <p className="mt-2 text-xs text-slate-500">
                            #{pr.number} opened by {pr.author?.login || 'Unknown'}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <GitBranch size={13} />
                            <span>{pr.headBranch}</span>
                            <span>→</span>
                            <span>{pr.baseBranch}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] ${pr.merged
                                ? 'border-purple-500/20 bg-purple-500/10 text-purple-300'
                                : pr.state === 'open'
                                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                                  : 'border-slate-500/20 bg-slate-500/10 text-slate-400'
                              }`}
                          >
                            {pr.merged
                              ? 'Merged'
                              : pr.state === 'open'
                                ? 'Open'
                                : 'Closed'}
                          </span>

                          <span className="text-[11px] text-slate-500">
                            Updated {new Date(pr.githubUpdatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => runAIReview(pr.number)}
                        disabled={reviewingPR !== null}
                        className="flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-300 transition hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {reviewingPR === pr.number ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Sparkles size={15} />
                        )}
                        {reviewingPR === pr.number
                          ? 'Analyzing code...'
                          : review
                            ? 'Run AI Review Again'
                            : 'Run AI Review'}
                      </button>

                      {review && (
                        <div className="space-y-4 rounded-lg border border-white/[0.08] bg-[#0c111c] p-4">
                          <div className="flex items-center gap-2">
                            <CheckCircle2
                              size={18}
                              className="text-emerald-400"
                            />
                            <h4 className="font-semibold text-white">
                              AI Review Results
                            </h4>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border border-white/[0.07] bg-[#101725] p-4">
                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                <Gauge size={15} />
                                Code Quality Score
                              </div>
                              <div className="mt-3 flex items-end gap-1">
                                <span className="text-3xl font-semibold text-white">
                                  {review.qualityScore}
                                </span>
                                <span className="mb-1 text-sm text-slate-500">
                                  /100
                                </span>
                              </div>
                              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                                <div
                                  className={`h-full rounded-full transition-all ${getScoreColor(review.qualityScore)}`}
                                  style={{
                                    width: `${Math.max(0, Math.min(100, review.qualityScore))}%`,
                                  }}
                                />
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/[0.07] bg-[#101725] p-4">
                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                <ShieldAlert size={15} />
                                PR Risk Assessment
                              </div>
                              <div className="mt-4">
                                <span
                                  className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold uppercase ${riskStyles[review.riskLevel] || riskStyles.medium}`}
                                >
                                  {review.riskLevel}
                                </span>
                              </div>
                              <p className="mt-3 text-xs text-slate-500">
                                AI-estimated risk based on the analyzed diff.
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                              Summary
                            </p>
                            <p className="text-sm leading-relaxed text-slate-300">
                              {review.summary}
                            </p>
                          </div>

                          <div>
                            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                              Findings ({review.findings.length})
                            </p>

                            {review.findings.length === 0 ? (
                              <p className="text-sm text-emerald-300">
                                No actionable issues identified in this review.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                {review.findings.map((finding, index) => (
                                  <div
                                    key={`${finding.file}-${index}`}
                                    className="rounded-lg border border-white/[0.07] p-3"
                                  >
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`rounded-full border px-2 py-1 text-[10px] uppercase ${severityStyles[finding.severity] || severityStyles.low}`}
                                      >
                                        {finding.severity}
                                      </span>
                                      <span className="text-xs text-slate-400">
                                        {finding.category}
                                      </span>
                                    </div>

                                    <h5 className="mt-2 text-sm font-medium text-white">
                                      {finding.title}
                                    </h5>
                                    <p className="mt-1 text-sm text-slate-400">
                                      {finding.description}
                                    </p>
                                    <p className="mt-2 break-all text-xs text-indigo-300">
                                      File: {finding.file}
                                    </p>
                                    <p className="mt-2 text-sm text-slate-300">
                                      Suggestion: {finding.suggestion}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {review.reviewedAt && (
                            <p className="text-[11px] text-slate-500">
                              Reviewed on {new Date(review.reviewedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                      )}

                      <SecurityAnalysis
                        key={`${selectedRepositoryId}-${pr.number}`}
                        repositoryId={selectedRepositoryId}
                        pullNumber={pr.number}
                        initialReview={pr.securityReview}
                      />

                      <ReviewHistory
                        key={`${selectedRepositoryId}-${pr.number}-${review?.reviewedAt || 'initial'}`}
                        repositoryId={selectedRepositoryId}
                        pullNumber={pr.number}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default PullRequests
