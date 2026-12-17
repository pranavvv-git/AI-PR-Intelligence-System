import { useCallback, useEffect, useRef, useState } from 'react'
import {
  GitPullRequest,
  RefreshCw,
  ExternalLink,
  GitBranch,
  Sparkles,
  AlertCircle,
  Loader2,
  ShieldAlert,
  Gauge,
} from 'lucide-react'
import SecurityAnalysis from './SecurityAnalysis'
import ReviewHistory from './ReviewHistory'
import { API_URL } from '../config/api'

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
  reviewCoverage: {
    status: 'complete' | 'partial'
    isComplete: boolean
    totalFiles: number
    reviewedFiles: number
    skippedFiles: string[]
    totalChunks: number
    reviewedChunks: number
  }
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

type PRRisk = {
  riskScore: number
  riskLevel: 'low' | 'medium' | 'high' | 'critical' | 'insufficient_data'
  recommendation: 'Safe to Merge' | 'Needs Review' | 'High Risk' | 'Already Merged'
  reviewsAvailable: {
    ai: boolean
    security: boolean
  }
  findingCounts: {
    critical: number
    high: number
    medium: number
    low: number
  }
  reasons: string[]
}

type ReadinessCheck = {
  id: string
  label: string
  status: 'passed' | 'failed' | 'pending' | 'unknown'
  detail: string
}

type MergeReadiness = {
  status:
  | 'ready'
  | 'needs_attention'
  | 'blocked'
  | 'insufficient_data'
  | 'already_merged'
  canMergeBasedOnAvailableEvidence: boolean
  confidence: 'high' | 'medium' | 'low'
  checks: ReadinessCheck[]
  blockers: string[]
  warnings: string[]
  missingEvidence: string[]
  evaluatedAt: string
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
  const [selectedRepositoryIdState, setSelectedRepositoryIdState] =
    useState('')

  const selectedRepositoryId =
    selectedRepositoryIdState || repositories[0]?._id || ''

  const [pullRequests, setPullRequests] = useState<PullRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [reviewingPR, setReviewingPR] = useState<number | null>(null)

  const [reviewResults, setReviewResults] = useState<
    Record<number, AIReviewResult>
  >({})

  const [historyRefreshVersions, setHistoryRefreshVersions] =
    useState<Record<number, number>>({})

  const [riskResults, setRiskResults] = useState<Record<number, PRRisk>>({})
  const [riskLoading, setRiskLoading] = useState<Record<number, boolean>>({})
  const [readinessResults, setReadinessResults] = useState<
    Record<number, MergeReadiness>
  >({})
  const [readinessLoading, setReadinessLoading] = useState<
    Record<number, boolean>
  >({})
  const [error, setError] = useState('')

  const activeRepositoryIdRef = useRef(selectedRepositoryId)

  const riskRequestSequenceRef = useRef(0)
  const riskRequestIdsRef = useRef<Record<string, number>>({})

  const reviewRequestSequenceRef = useRef(0)
  const activeReviewRequestRef = useRef(0)

  const syncRequestSequenceRef = useRef(0)
  const activeSyncRequestRef = useRef(0)

  const refreshPRRisk = useCallback(
    async (repositoryId: string, pullNumber: number) => {
      if (
        !repositoryId ||
        activeRepositoryIdRef.current !== repositoryId
      ) {
        return
      }

      const requestKey = `${repositoryId}-${pullNumber}`
      const requestId = ++riskRequestSequenceRef.current

      riskRequestIdsRef.current = {
        ...riskRequestIdsRef.current,
        [requestKey]: requestId,
      }

      const isCurrentRequest = () =>
        activeRepositoryIdRef.current === repositoryId &&
        riskRequestIdsRef.current[requestKey] === requestId

      setRiskLoading((previous) => ({
        ...previous,
        [pullNumber]: true,
      }))

      try {
        const response = await fetch(
          `${API_URL}/pull-requests/${repositoryId}/${pullNumber}/risk`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not fetch PR risk')
        }

        if (!data.risk || typeof data.risk.riskScore !== 'number') {
          throw new Error('Invalid PR risk response')
        }

        if (!isCurrentRequest()) return

        setRiskResults((previous) => ({
          ...previous,
          [pullNumber]: data.risk,
        }))
      } catch (err) {
        if (isCurrentRequest()) {
          console.error('PR risk fetch failed:', err)
        }
      } finally {
        if (isCurrentRequest()) {
          setRiskLoading((previous) => ({
            ...previous,
            [pullNumber]: false,
          }))
        }
      }
    },
    []
  )

  const refreshMergeReadiness = useCallback(
    async (repositoryId: string, pullNumber: number) => {
      if (
        !repositoryId ||
        activeRepositoryIdRef.current !== repositoryId
      ) {
        return
      }

      setReadinessLoading((previous) => ({
        ...previous,
        [pullNumber]: true,
      }))

      try {
        const response = await fetch(
          `${API_URL}/pull-requests/${repositoryId}/${pullNumber}/readiness`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not fetch merge readiness')
        }

        if (!data.readiness || !Array.isArray(data.readiness.checks)) {
          throw new Error('Invalid merge readiness response')
        }

        if (activeRepositoryIdRef.current !== repositoryId) return

        setReadinessResults((previous) => ({
          ...previous,
          [pullNumber]: data.readiness,
        }))
      } catch (err) {
        if (activeRepositoryIdRef.current === repositoryId) {
          console.error('Merge readiness fetch failed:', err)
        }
      } finally {
        if (activeRepositoryIdRef.current === repositoryId) {
          setReadinessLoading((previous) => ({
            ...previous,
            [pullNumber]: false,
          }))
        }
      }
    },
    []
  )

  useEffect(() => {
    if (!selectedRepositoryId) return

    const repositoryId = selectedRepositoryId
    let active = true

    activeRepositoryIdRef.current = repositoryId

    const fetchPullRequests = async () => {
      try {
        const response = await fetch(
          `${API_URL}/pull-requests/${repositoryId}`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not fetch pull requests')
        }

        if (!active || activeRepositoryIdRef.current !== repositoryId) {
          return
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
        setRiskResults({})
        setRiskLoading({})
        setReadinessResults({})
        setReadinessLoading({})
        setHistoryRefreshVersions({})

        await Promise.all(
          fetchedPRs.flatMap((pr) => [
            refreshPRRisk(repositoryId, pr.number),
            refreshMergeReadiness(repositoryId, pr.number),
          ])
        )
      } catch (err) {
        if (active && activeRepositoryIdRef.current === repositoryId) {
          setError(
            err instanceof Error ? err.message : 'Something went wrong'
          )
        }
      } finally {
        if (active && activeRepositoryIdRef.current === repositoryId) {
          setLoading(false)
        }
      }
    }

    void fetchPullRequests()

    return () => {
      active = false
    }
  }, [selectedRepositoryId, refreshPRRisk, refreshMergeReadiness])

  const syncPullRequests = async () => {
    const repositoryId = selectedRepositoryId

    if (!repositoryId) return

    const requestId = ++syncRequestSequenceRef.current
    activeSyncRequestRef.current = requestId

    const isCurrentRequest = () =>
      activeRepositoryIdRef.current === repositoryId &&
      activeSyncRequestRef.current === requestId

    setSyncing(true)
    setError('')
    setRiskResults({})
    setRiskLoading({})
    setReadinessResults({})
    setReadinessLoading({})

    try {
      const response = await fetch(
        `${API_URL}/pull-requests/${repositoryId}/sync`,
        {
          method: 'POST',
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Pull request sync failed')
      }

      if (!isCurrentRequest()) return

      const syncedPRs: PullRequest[] = data.pullRequests || []

      setPullRequests(syncedPRs)

      const savedReviews: Record<number, AIReviewResult> = {}

      syncedPRs.forEach((pr) => {
        if (pr.aiReview) {
          savedReviews[pr.number] = pr.aiReview
        }
      })

      setReviewResults(savedReviews)
      setReadinessResults({})
      setReadinessLoading({})
      setHistoryRefreshVersions({})

      await Promise.all(
        syncedPRs.flatMap((pr) => [
          refreshPRRisk(repositoryId, pr.number),
          refreshMergeReadiness(repositoryId, pr.number),
        ])
      )
    } catch (err) {
      if (isCurrentRequest()) {
        setError(
          err instanceof Error ? err.message : 'Pull request sync failed'
        )
      }
    } finally {
      if (isCurrentRequest()) {
        setSyncing(false)
      }
    }
  }

  const runAIReview = async (pullNumber: number) => {
    const repositoryId = selectedRepositoryId

    if (!repositoryId) return

    const requestId = ++reviewRequestSequenceRef.current
    activeReviewRequestRef.current = requestId

    const isCurrentRequest = () =>
      activeRepositoryIdRef.current === repositoryId &&
      activeReviewRequestRef.current === requestId

    setReviewingPR(pullNumber)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/pull-requests/${repositoryId}/${pullNumber}/review`,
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

      if (!isCurrentRequest()) return

      const review: AIReviewResult = data.review

      setReviewResults((previous) => ({
        ...previous,
        [pullNumber]: review,
      }))

      setPullRequests((previous) =>
        previous.map((pr) =>
          pr.number === pullNumber ? { ...pr, aiReview: review } : pr
        )
      )

      await Promise.all([
        refreshPRRisk(repositoryId, pullNumber),
        refreshMergeReadiness(repositoryId, pullNumber),
      ])
    } catch (err) {
      if (isCurrentRequest()) {
        setError(
          err instanceof Error ? err.message : 'Could not complete AI review'
        )
      }
    } finally {
      if (isCurrentRequest()) {
        setReviewingPR(null)
      }
    }
  }

  const handleRepositoryChange = (repositoryId: string) => {
    activeRepositoryIdRef.current = repositoryId

    riskRequestIdsRef.current = {}

    activeReviewRequestRef.current = ++reviewRequestSequenceRef.current
    activeSyncRequestRef.current = ++syncRequestSequenceRef.current

    setSelectedRepositoryIdState(repositoryId)
    setLoading(true)
    setSyncing(false)
    setReviewingPR(null)
    setError('')
    setPullRequests([])
    setReviewResults({})
    setRiskResults({})
    setRiskLoading({})
    setReadinessResults({})
    setReadinessLoading({})
    setHistoryRefreshVersions({})
  }

  const selectedRepository = repositories.find(
    (repo) => repo._id === selectedRepositoryId
  )

  const severityStyles: Record<string, string> = {
    critical: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    high: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    medium: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    low: 'border-slate-500/20 bg-slate-500/10 text-[#c4c4c4]',
  }

  const riskStyles: Record<string, string> = {
    critical: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    high: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    medium: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    low: 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    insufficient_data: 'border-slate-500/30 bg-slate-500/10 text-[#c4c4c4]',
  }

  const recommendationStyles: Record<string, string> = {
    'Safe to Merge': 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    'Needs Review': 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    'High Risk': 'border-white/15 bg-white/[0.06] text-[#c8c8c8]',
    'Already Merged': 'border-white/20 bg-white/[0.08] text-[#a0a0a0]',
  }

  const readinessStyles: Record<string, string> = {
    ready: 'border-white/20 bg-white/[0.08] text-[#e5e5e5]',
    needs_attention: 'border-white/15 bg-white/[0.05] text-[#c8c8c8]',
    blocked: 'border-white/20 bg-white/[0.08] text-[#f5f5f5]',
    insufficient_data: 'border-slate-500/30 bg-slate-500/10 text-[#a0a0a0]',
    already_merged: 'border-white/20 bg-white/[0.08] text-[#a0a0a0]',
  }

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'bg-neutral-200'
    if (score >= 60) return 'bg-neutral-300'
    if (score >= 40) return 'bg-neutral-400'
    return 'bg-neutral-500'
  }

  const getRiskScoreColor = (score: number) => {
    if (score >= 75) return 'bg-neutral-500'
    if (score >= 50) return 'bg-neutral-400'
    if (score >= 25) return 'bg-neutral-300'
    return 'bg-neutral-200'
  }

  return (
    <section className="space-y-7">
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101010] px-6 py-7 sm:px-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/[0.035] blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#858585]">
              Code intelligence / workspace
            </p>

            <h2 className="text-2xl font-semibold tracking-tight text-[#f5f5f5] sm:text-3xl">
              Pull request intelligence
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#929292]">
              Review changes, inspect code quality, and understand merge risk
              from one workspace.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#929292]">
            <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
            GitHub workspace
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-[#f5f5f5]">
            Pull Requests
          </h2>

          <p className="mt-1 text-sm text-[#858585]">
            Track pull requests and analyze code with AI.
          </p>
        </div>

        <button
          onClick={syncPullRequests}
          disabled={!selectedRepositoryId || syncing || loading}
          className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-[#111111] transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing...' : 'Sync Pull Requests'}
        </button>
      </div>

      {repositories.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111111] p-10 text-center">
          <GitPullRequest size={30} className="mx-auto text-[#858585]" />

          <p className="mt-3 text-sm text-[#f5f5f5]">
            No repositories available
          </p>

          <p className="mt-2 text-xs text-[#858585]">
            Connect GitHub and sync your repositories first.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-white/[0.08] bg-[#111111] p-5">
            <label className="mb-2 block text-xs font-medium text-[#a0a0a0]">
              Select repository
            </label>

            <select
              value={selectedRepositoryId}
              onChange={(event) =>
                handleRepositoryChange(event.target.value)
              }
              className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-4 py-3 text-sm text-[#f5f5f5] outline-none focus:border-white/40 sm:max-w-md"
            >
              {repositories.map((repo) => (
                <option key={repo._id} value={repo._id}>
                  {repo.fullName}
                </option>
              ))}
            </select>

            {selectedRepository && (
              <p className="mt-2 text-xs text-[#858585]">
                Showing pull requests for {selectedRepository.fullName}
              </p>
            )}
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] p-3 text-sm text-[#c8c8c8]">
              <AlertCircle size={16} />
              {error}
            </p>
          )}

          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111111]">
            <div className="flex items-center justify-between border-b border-white/[0.08] p-5">
              <div>
                <h3 className="font-semibold text-[#f5f5f5]">
                  Repository Pull Requests
                </h3>

                <p className="mt-1 text-xs text-[#858585]">
                  {pullRequests.length} pull requests found
                </p>
              </div>

              <GitPullRequest size={20} className="text-neutral-200" />
            </div>

            {loading || syncing ? (
              <div className="p-12 text-center text-sm text-[#a0a0a0]">
                {syncing
                  ? 'Syncing from GitHub...'
                  : 'Loading pull requests...'}
              </div>
            ) : pullRequests.length === 0 ? (
              <div className="p-12 text-center">
                <GitPullRequest
                  size={30}
                  className="mx-auto text-[#858585]"
                />

                <p className="mt-3 text-sm text-[#c4c4c4]">
                  No pull requests found
                </p>

                <p className="mt-2 text-xs text-[#858585]">
                  Try syncing this repository to fetch its pull requests.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pullRequests.map((pr) => {
                  const review = reviewResults[pr.number] || pr.aiReview
                  const risk = riskResults[pr.number]
                  const readiness = readinessResults[pr.number]

                  return (
                    <div key={pr._id} className="space-y-5 p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row">
                        <div className="min-w-0">
                          <a
                            href={pr.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2 text-sm font-medium text-[#f5f5f5] hover:text-white"
                          >
                            <GitPullRequest
                              size={17}
                              className={
                                pr.state === 'open'
                                  ? 'text-[#c8c8c8]'
                                  : 'text-[#858585]'
                              }
                            />

                            <span className="break-words">{pr.title}</span>

                            <ExternalLink
                              size={13}
                              className="shrink-0 text-[#858585]"
                            />
                          </a>

                          <p className="mt-2 text-xs text-[#858585]">
                            #{pr.number} opened by {pr.author?.login || 'Unknown'}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#858585]">
                            <GitBranch size={13} />
                            <span>{pr.headBranch}</span>
                            <span>â†’</span>
                            <span>{pr.baseBranch}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] ${pr.merged
                              ? 'border-white/15 bg-white/[0.06] text-[#c8c8c8]'
                              : pr.state === 'open'
                                ? 'border-white/15 bg-white/[0.06] text-[#c8c8c8]'
                                : 'border-slate-500/20 bg-slate-500/10 text-[#a0a0a0]'
                              }`}
                          >
                            {pr.merged
                              ? 'Merged'
                              : pr.state === 'open'
                                ? 'Open'
                                : 'Closed'}
                          </span>

                          <span className="text-[11px] text-[#858585]">
                            Updated {new Date(pr.githubUpdatedAt).toLocaleDateString()}
                          </span>

                          <button
                            onClick={() => runAIReview(pr.number)}
                            disabled={reviewingPR === pr.number || !selectedRepositoryId}
                            className="mt-2 flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-[#e5e5e5] transition hover:bg-white/[0.10] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {reviewingPR === pr.number ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Sparkles size={14} />
                            )}
                            {reviewingPR === pr.number
                              ? 'Reviewing...'
                              : review
                                ? 'Run AI Review Again'
                                : 'Run AI Review'}
                          </button>
                        </div>
                      </div>

                      {review && (
                        <div className="space-y-4">
                          <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-neutral-200">
                                Review Coverage
                              </span>

                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${review.reviewCoverage?.isComplete
                                  ? 'bg-green-500/10 text-green-400'
                                  : 'bg-yellow-500/10 text-yellow-400'
                                  }`}
                              >
                                {review.reviewCoverage?.status ?? 'Unknown'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                              <div>
                                <p className="text-xs text-neutral-500">
                                  Files Reviewed
                                </p>
                                <p className="text-lg font-semibold text-white">
                                  {review.reviewCoverage?.reviewedFiles ?? 0}/
                                  {review.reviewCoverage?.totalFiles ?? 0}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-neutral-500">
                                  Chunks Reviewed
                                </p>
                                <p className="text-lg font-semibold text-white">
                                  {review.reviewCoverage?.reviewedChunks ?? 0}/
                                  {review.reviewCoverage?.totalChunks ?? 0}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-neutral-500">
                                  Skipped Files
                                </p>
                                <p className="text-lg font-semibold text-white">
                                  {review.reviewCoverage?.skippedFiles?.length ?? 0}
                                </p>
                              </div>
                            </div>

                            {!review.reviewCoverage?.isComplete && (
                              <p className="text-xs text-yellow-400">
                                Review incomplete. Zero findings do not prove
                                the entire PR is issue-free.
                              </p>
                            )}
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                              <div className="flex items-center gap-2 text-xs text-[#a0a0a0]">
                                <Gauge size={15} />
                                Code Quality Score
                              </div>

                              <div className="mt-3 flex items-end gap-1">
                                <span className="text-3xl font-semibold text-[#f5f5f5]">
                                  {review.qualityScore}
                                </span>
                                <span className="mb-1 text-sm text-[#858585]">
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

                            <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                              <div className="flex items-center gap-2 text-xs text-[#a0a0a0]">
                                <ShieldAlert size={15} />
                                AI-Estimated PR Risk
                              </div>

                              <div className="mt-4">
                                <span
                                  className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold uppercase ${riskStyles[review.riskLevel] || riskStyles.medium}`}
                                >
                                  {review.riskLevel}
                                </span>
                              </div>

                              <p className="mt-3 text-xs text-[#858585]">
                                AI-estimated risk based on the analyzed diff.
                              </p>
                            </div>
                          </div>

                          <div>
                            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-[#858585]">
                              Summary
                            </p>

                            <p className="text-sm leading-relaxed text-[#c4c4c4]">
                              {review.summary}
                            </p>
                          </div>

                          <div>
                            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[#858585]">
                              Findings ({review.findings.length})
                            </p>

                            {review.findings.length === 0 ? (
                              <p className="text-sm text-[#c8c8c8]">
                                No actionable issues identified in this review.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                {review.findings.map((finding, index) => (
                                  <div
                                    key={`${finding.file}-${index}`}
                                    className="rounded-lg border border-white/[0.08] p-3"
                                  >
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`rounded-full border px-2 py-1 text-[10px] uppercase ${severityStyles[finding.severity] || severityStyles.low}`}
                                      >
                                        {finding.severity}
                                      </span>

                                      <span className="text-xs text-[#a0a0a0]">
                                        {finding.category}
                                      </span>
                                    </div>

                                    <h5 className="mt-2 text-sm font-medium text-[#f5f5f5]">
                                      {finding.title}
                                    </h5>

                                    <p className="mt-1 text-sm text-[#a0a0a0]">
                                      {finding.description}
                                    </p>

                                    <p className="mt-2 break-all text-xs text-neutral-200">
                                      File: {finding.file}
                                    </p>

                                    <p className="mt-2 text-sm text-[#c4c4c4]">
                                      Suggestion: {finding.suggestion}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {review.reviewedAt && (
                            <p className="text-[11px] text-[#858585]">
                              Reviewed on{' '}
                              {new Date(review.reviewedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="space-y-4 rounded-xl border border-white/10 bg-[#0d0d0d] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ShieldAlert
                              size={18}
                              className="text-neutral-200"
                            />

                            <h4 className="font-semibold text-[#f5f5f5]">
                              PR Risk Intelligence
                            </h4>
                          </div>

                          {riskLoading[pr.number] && (
                            <span className="flex items-center gap-2 text-xs text-[#a0a0a0]">
                              <Loader2 size={13} className="animate-spin" />
                              Updating risk...
                            </span>
                          )}
                        </div>

                        {!risk ? (
                          <p className="text-sm text-[#a0a0a0]">
                            {riskLoading[pr.number]
                              ? 'Calculating overall PR risk...'
                              : 'Run AI Review or Security Analysis to calculate PR risk.'}
                          </p>
                        ) : (
                          <>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                                <p className="text-xs text-[#a0a0a0]">
                                  Overall Risk Score
                                </p>

                                <div className="mt-2 flex items-end gap-1">
                                  <span className="text-3xl font-semibold text-[#f5f5f5]">
                                    {risk.riskScore}
                                  </span>
                                  <span className="mb-1 text-sm text-[#858585]">
                                    /100
                                  </span>
                                </div>

                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                                  <div
                                    className={`h-full rounded-full transition-all ${getRiskScoreColor(risk.riskScore)}`}
                                    style={{
                                      width: `${Math.max(0, Math.min(100, risk.riskScore))}%`,
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                                <p className="text-xs text-[#a0a0a0]">
                                  Overall Risk Level
                                </p>

                                <div className="mt-3">
                                  <span
                                    className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold uppercase ${riskStyles[risk.riskLevel] || riskStyles.insufficient_data}`}
                                  >
                                    {risk.riskLevel.replace(/_/g, ' ')}
                                  </span>
                                </div>

                                <p className="mt-3 text-xs text-[#858585]">
                                  Calculated from saved AI and security findings.
                                </p>
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                              <p className="text-xs text-[#a0a0a0]">
                                Merge Recommendation
                              </p>

                              <div className="mt-3">
                                <span
                                  className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold ${recommendationStyles[risk.recommendation] || recommendationStyles['Needs Review']}`}
                                >
                                  {risk.recommendation}
                                </span>
                              </div>

                              <p className="mt-3 text-xs leading-relaxed text-[#858585]">
                                This is an automated assessment, not a guarantee.
                                {risk.recommendation === 'Already Merged'
                                  ? ' This pull request has already been merged.'
                                  : ' Complete human review and required checks before merging.'}
                              </p>
                            </div>

                            <div>
                              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[#858585]">
                                Review Availability
                              </p>

                              <div className="flex flex-wrap gap-2">
                                <span
                                  className={`rounded-full border px-3 py-1.5 text-xs ${risk.reviewsAvailable.ai
                                    ? 'border-white/15 bg-white/[0.06] text-[#c8c8c8]'
                                    : 'border-slate-500/20 bg-slate-500/10 text-[#a0a0a0]'
                                    }`}
                                >
                                  AI Review:{' '}
                                  {risk.reviewsAvailable.ai
                                    ? 'Available'
                                    : 'Not run'}
                                </span>

                                <span
                                  className={`rounded-full border px-3 py-1.5 text-xs ${risk.reviewsAvailable.security
                                    ? 'border-white/15 bg-white/[0.06] text-[#c8c8c8]'
                                    : 'border-slate-500/20 bg-slate-500/10 text-[#a0a0a0]'
                                    }`}
                                >
                                  Security Review:{' '}
                                  {risk.reviewsAvailable.security
                                    ? 'Available'
                                    : 'Not run'}
                                </span>
                              </div>
                            </div>

                            <div>
                              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[#858585]">
                                Finding Breakdown
                              </p>

                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {(
                                  ['critical', 'high', 'medium', 'low'] as const
                                ).map((severity) => (
                                  <div
                                    key={severity}
                                    className="rounded-lg border border-white/[0.08] bg-[#111111] p-3"
                                  >
                                    <p className="text-xs capitalize text-[#a0a0a0]">
                                      {severity}
                                    </p>

                                    <p className="mt-1 text-xl font-semibold text-[#f5f5f5]">
                                      {risk.findingCounts[severity]}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div>
                              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[#858585]">
                                Risk Reasons
                              </p>

                              {risk.reasons.length === 0 ? (
                                <p className="text-sm text-[#a0a0a0]">
                                  No additional risk reasons reported.
                                </p>
                              ) : (
                                <ul className="space-y-2">
                                  {risk.reasons.map((reason, index) => (
                                    <li
                                      key={`${index}-${reason}`}
                                      className="flex gap-2 text-sm leading-relaxed text-[#c4c4c4]"
                                    >
                                      <AlertCircle
                                        size={15}
                                        className="mt-0.5 shrink-0 text-[#c8c8c8]"
                                      />
                                      {reason}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="space-y-4 rounded-xl border border-white/10 bg-[#0d0d0d] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h4 className="font-semibold text-[#f5f5f5]">
                              Merge Readiness
                            </h4>
                            <p className="mt-1 text-xs text-[#858585]">
                              Evidence-based assessment of this pull request.
                            </p>
                          </div>

                          <button
                            onClick={() =>
                              refreshMergeReadiness(
                                selectedRepositoryId,
                                pr.number
                              )
                            }
                            disabled={!!readinessLoading[pr.number]}
                            className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-[#e5e5e5] transition hover:bg-white/[0.10] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <RefreshCw
                              size={13}
                              className={
                                readinessLoading[pr.number]
                                  ? 'animate-spin'
                                  : ''
                              }
                            />
                            Refresh readiness
                          </button>
                        </div>

                        {readinessLoading[pr.number] && !readiness ? (
                          <p className="flex items-center gap-2 text-sm text-[#a0a0a0]">
                            <Loader2 size={15} className="animate-spin" />
                            Evaluating merge readiness...
                          </p>
                        ) : !readiness ? (
                          <p className="text-sm text-[#a0a0a0]">
                            Merge readiness is not available yet. Try refreshing.
                          </p>
                        ) : (
                          <>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                                <p className="text-xs text-[#a0a0a0]">
                                  Readiness Status
                                </p>

                                <span
                                  className={`mt-3 inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold ${readinessStyles[readiness.status] || readinessStyles.insufficient_data}`}
                                >
                                  {readiness.status.replace(/_/g, ' ')}
                                </span>
                              </div>

                              <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                                <p className="text-xs text-[#a0a0a0]">
                                  Evidence Confidence
                                </p>

                                <p className="mt-3 text-lg font-semibold capitalize text-[#f5f5f5]">
                                  {readiness.confidence}
                                </p>
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/[0.08] bg-[#111111] p-4">
                              <p className="text-xs text-[#a0a0a0]">
                                Merge Eligibility Based on Available Evidence
                              </p>

                              <p className="mt-2 text-sm font-medium text-[#e5e5e5]">
                                {readiness.canMergeBasedOnAvailableEvidence
                                  ? 'No known blockers in the available evidence'
                                  : 'Merge is not confirmed by the available evidence'}
                              </p>

                              <p className="mt-2 text-xs leading-relaxed text-[#858585]">
                                This assessment does not perform a merge.
                                Verify GitHub requirements and complete human review.
                              </p>
                            </div>

                            <div>
                              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[#858585]">
                                Readiness Checks ({readiness.checks.length})
                              </p>

                              {readiness.checks.length === 0 ? (
                                <p className="text-sm text-[#a0a0a0]">
                                  No readiness checks were returned.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {readiness.checks.map((check) => (
                                    <div
                                      key={check.id}
                                      className="rounded-lg border border-white/[0.08] bg-[#111111] p-3"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-medium text-[#e5e5e5]">
                                          {check.label}
                                        </p>

                                        <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-1 text-[10px] uppercase text-[#c8c8c8]">
                                          {check.status}
                                        </span>
                                      </div>

                                      <p className="mt-2 text-xs leading-relaxed text-[#a0a0a0]">
                                        {check.detail}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {[
                              {
                                title: 'Blockers',
                                items: readiness.blockers,
                              },
                              {
                                title: 'Warnings',
                                items: readiness.warnings,
                              },
                              {
                                title: 'Missing Evidence',
                                items: readiness.missingEvidence,
                              },
                            ].map((group) => (
                              <div key={group.title}>
                                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[#858585]">
                                  {group.title} ({group.items.length})
                                </p>

                                {group.items.length === 0 ? (
                                  <p className="text-sm text-[#858585]">
                                    None reported.
                                  </p>
                                ) : (
                                  <ul className="space-y-2">
                                    {group.items.map((item, index) => (
                                      <li
                                        key={`${group.title}-${index}`}
                                        className="flex gap-2 text-sm leading-relaxed text-[#c4c4c4]"
                                      >
                                        <AlertCircle
                                          size={14}
                                          className="mt-0.5 shrink-0 text-[#a0a0a0]"
                                        />
                                        {item}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}

                            <p className="text-[11px] text-[#707070]">
                              Evaluated on{' '}
                              {new Date(readiness.evaluatedAt).toLocaleString()}
                            </p>
                          </>
                        )}
                      </div>

                      <SecurityAnalysis
                        key={`${selectedRepositoryId}-${pr.number}`}
                        repositoryId={selectedRepositoryId}
                        pullNumber={pr.number}
                        initialReview={pr.securityReview}
                        onAnalysisComplete={() => {
                          void refreshPRRisk(selectedRepositoryId, pr.number)

                          void refreshMergeReadiness(
                            selectedRepositoryId,
                            pr.number
                          )

                          setHistoryRefreshVersions((previous) => ({
                            ...previous,
                            [pr.number]: (previous[pr.number] || 0) + 1,
                          }))
                        }}
                      />

                      <ReviewHistory
                        key={`${selectedRepositoryId}-${pr.number}-${review?.reviewedAt || 'initial'}-${historyRefreshVersions[pr.number] || 0}`}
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


