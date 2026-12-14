import { useCallback, useEffect, useState } from 'react'
import {
  History,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Clock,
} from 'lucide-react'

import { API_URL } from '../config/api'

interface ReviewFinding {
  severity: 'critical' | 'high' | 'medium' | 'low'
  category: string
  title: string
  description: string
  file: string
  suggestion: string
  confidence?: number
  source?: 'ai' | 'rule-based'
}

interface ReviewCoverage {
  status: 'complete' | 'partial'
  isComplete: boolean
  totalFiles: number
  reviewedFiles: number
  skippedFiles: string[]
  totalChunks: number
  reviewedChunks: number
}

interface ReviewHistoryItem {
  _id: string
  pullRequestId: string
  reviewType: 'ai' | 'security'
  summary: string
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  qualityScore?: number
  findings: ReviewFinding[]
  reviewedAt: string
  reviewCoverage?: ReviewCoverage
}

interface ReviewHistoryResponse {
  success: boolean
  count: number
  history: ReviewHistoryItem[]
  message?: string
}

interface ReviewHistoryProps {
  repositoryId: string
  pullNumber: number
}

function getRiskColor(riskLevel: string) {
  switch (riskLevel) {
    case 'critical':
      return 'border-white/30 bg-white/10 text-white'
    case 'high':
      return 'border-white/20 bg-white/[0.07] text-white'
    case 'medium':
      return 'border-white/15 bg-white/[0.04] text-neutral-300'
    case 'low':
      return 'border-white/10 bg-white/[0.03] text-neutral-400'
    default:
      return 'border-white/10 bg-white/[0.03] text-neutral-400'
  }
}

function getSeverityColor(severity: string) {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'text-white'
    case 'medium':
      return 'text-neutral-300'
    case 'low':
      return 'text-neutral-500'
    default:
      return 'text-neutral-400'
  }
}

function formatDate(date: string) {
  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Unknown date'
  }

  return parsedDate.toLocaleString()
}

export default function ReviewHistory({
  repositoryId,
  pullNumber,
}: ReviewHistoryProps) {
  const [history, setHistory] = useState<ReviewHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const fetchHistory = useCallback(async (isRefresh = false) => {
    if (!repositoryId || !pullNumber) {
      setHistory([])
      setLoading(false)
      return
    }

    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const response = await fetch(
        `${API_URL}/pull-requests/${repositoryId}/${pullNumber}/history`,
        {
          method: 'GET',
          credentials: 'include',
        },
      )

      const data = (await response.json()) as ReviewHistoryResponse

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch review history')
      }

      setHistory(
        [...(data.history || [])].sort(
          (a, b) =>
            new Date(b.reviewedAt).getTime() -
            new Date(a.reviewedAt).getTime(),
        ),
      )
    } catch (err) {
      console.error('Review history fetch failed:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load review history',
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [repositoryId, pullNumber])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchHistory()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [fetchHistory])

  const aiReviews = history.filter(
    (item) => item.reviewType === 'ai',
  )

  const latestAIReview = aiReviews[0]
  const previousAIReview = aiReviews[1]

  const scoreDifference =
    latestAIReview?.qualityScore !== undefined &&
    previousAIReview?.qualityScore !== undefined
      ? latestAIReview.qualityScore - previousAIReview.qualityScore
      : null

  if (loading) {
    return (
      <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#0d0d0d] p-6">
        <div className="flex items-center gap-3 text-sm text-neutral-400">
          <RefreshCw size={17} className="animate-spin" />
          Loading review history...
        </div>
      </div>
    )
  }

  return (
    <section className="mt-6 space-y-5 rounded-2xl border border-white/[0.08] bg-[#0d0d0d] p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
            <History size={19} className="text-white" />
          </div>

          <div>
            <h3 className="text-base font-semibold tracking-tight text-white">
              Review Timeline
            </h3>

            <p className="mt-1 text-xs text-neutral-500">
              Review history and comparison for PR #{pullNumber}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchHistory(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-neutral-300 transition hover:border-white/20 hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/[0.04] p-4 text-sm text-neutral-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-white" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {!error && history.length === 0 && (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
          <History size={30} className="mx-auto mb-3 text-neutral-500" />

          <p className="font-medium text-neutral-200">
            No review history yet
          </p>

          <p className="mt-2 text-sm text-neutral-500">
            Run an AI or security review to see its history here.
          </p>
        </div>
      )}

      {history.length > 0 && (
        <>
          {/* AI Review Comparison */}
          {previousAIReview &&
            latestAIReview &&
            scoreDifference !== null && (
              <div className="rounded-xl border border-white/[0.08] bg-[#111111] p-5">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]">
                    <GitCompareArrows
                      size={17}
                      className="text-neutral-200"
                    />
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      AI Review Comparison
                    </h4>

                    <p className="mt-1 text-xs text-neutral-500">
                      Latest review vs previous review
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg border border-white/[0.07] bg-black/30 p-4">
                    <p className="text-xs text-neutral-500">
                      Previous score
                    </p>

                    <p className="mt-2 text-2xl font-semibold text-neutral-400">
                      {previousAIReview.qualityScore}/100
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/[0.07] bg-white/[0.04] p-4">
                    <p className="text-xs text-neutral-500">
                      Latest score
                    </p>

                    <p className="mt-2 text-2xl font-semibold text-white">
                      {latestAIReview.qualityScore}/100
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t border-white/[0.07] pt-4">
                  <p className="text-sm font-medium text-neutral-300">
                    {scoreDifference > 0
                      ? `Score improved by ${scoreDifference} points`
                      : scoreDifference < 0
                        ? `Score decreased by ${Math.abs(scoreDifference)} points`
                        : 'No change in quality score'}
                  </p>
                </div>
              </div>
            )}

          {/* Timeline */}
          <div className="relative space-y-3">
            {history.map((item) => {
              const isExpanded = expandedId === item._id
              const isAI = item.reviewType === 'ai'
              const coverage = item.reviewCoverage

              const hasCompleteCoverage =
                coverage?.isComplete === true &&
                coverage.status === 'complete'

              return (
                <article
                  key={item._id}
                  className="rounded-xl border border-white/[0.08] bg-[#111111] p-4 sm:p-5 transition hover:border-white/15"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-neutral-200">
                        {isAI ? (
                          <Sparkles size={18} />
                        ) : (
                          <ShieldCheck size={18} />
                        )}
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-white">
                          {isAI ? 'AI Code Review' : 'Security Analysis'}
                        </h4>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                          <Clock size={12} />
                          <span>{formatDate(item.reviewedAt)}</span>

                          <span className="text-neutral-700">•</span>

                          <span>
                            {item.findings?.length || 0} findings
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${getRiskColor(
                        item.riskLevel,
                      )}`}
                    >
                      {item.riskLevel} risk
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-neutral-400">
                    {item.summary}
                  </p>

                  {/* AI Review Coverage */}
                  {isAI && (
                    <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/30 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                          Review Coverage
                        </h5>

                        {coverage ? (
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                              hasCompleteCoverage
                                ? 'border-white/20 bg-white/[0.07] text-white'
                                : 'border-amber-500/20 bg-amber-500/[0.07] text-amber-300'
                            }`}
                          >
                            {hasCompleteCoverage
                              ? 'Full review coverage'
                              : 'Partial coverage'}
                          </span>
                        ) : (
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-neutral-400">
                            Coverage unavailable
                          </span>
                        )}
                      </div>

                      {coverage ? (
                        <>
                          <div className="mt-4 grid grid-cols-2 gap-3">
                            <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-3">
                              <p className="text-xs text-neutral-500">
                                Files reviewed
                              </p>

                              <p className="mt-2 text-lg font-semibold text-white">
                                {coverage.reviewedFiles}
                                <span className="ml-1 text-sm font-normal text-neutral-500">
                                  / {coverage.totalFiles}
                                </span>
                              </p>
                            </div>

                            <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] p-3">
                              <p className="text-xs text-neutral-500">
                                Chunks reviewed
                              </p>

                              <p className="mt-2 text-lg font-semibold text-white">
                                {coverage.reviewedChunks}
                                <span className="ml-1 text-sm font-normal text-neutral-500">
                                  / {coverage.totalChunks}
                                </span>
                              </p>
                            </div>
                          </div>

                          {!hasCompleteCoverage && (
                            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] p-3">
                              <AlertCircle
                                size={15}
                                className="mt-0.5 shrink-0 text-amber-300"
                              />

                              <p className="text-xs leading-5 text-amber-200">
                                Incomplete AI review — merge confidence
                                cannot be confirmed until full review
                                coverage is achieved.
                              </p>
                            </div>
                          )}

                          {coverage.skippedFiles?.length > 0 && (
                            <div className="mt-4 border-t border-white/[0.07] pt-3">
                              <p className="text-xs font-medium text-neutral-400">
                                Skipped files ({coverage.skippedFiles.length})
                              </p>

                              <div className="mt-2 space-y-1.5">
                                {coverage.skippedFiles.map((file, index) => (
                                  <p
                                    key={`${item._id}-skipped-${index}`}
                                    className="break-all text-xs text-neutral-500"
                                  >
                                    {file}
                                  </p>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="mt-3 text-xs leading-5 text-neutral-500">
                          Coverage data unavailable for this historical
                          review. Its review completeness cannot be verified.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                    <div className="flex flex-wrap items-center gap-4">
                      {item.qualityScore !== undefined && (
                        <span className="text-xs text-neutral-500">
                          Quality:{' '}
                          <strong className="font-semibold text-neutral-200">
                            {item.qualityScore}/100
                          </strong>
                        </span>
                      )}

                      <span className="text-xs text-neutral-500">
                        Findings:{' '}
                        <strong className="font-semibold text-neutral-200">
                          {item.findings?.length || 0}
                        </strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item._id)
                      }
                      className="flex items-center gap-1.5 text-xs font-medium text-neutral-300 transition hover:text-white"
                    >
                      {isExpanded ? 'Show less' : 'View details'}

                      {isExpanded ? (
                        <ChevronUp size={15} />
                      ) : (
                        <ChevronDown size={15} />
                      )}
                    </button>
                  </div>

                  {/* Expanded Findings */}
                  {isExpanded && (
                    <div className="mt-5 border-t border-white/[0.08] pt-5">
                      <h5 className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                        Review Findings
                      </h5>

                      {item.findings?.length ? (
                        <div className="space-y-3">
                          {item.findings.map((finding, index) => (
                            <div
                              key={`${item._id}-${index}`}
                              className="rounded-xl border border-white/[0.07] bg-black/30 p-4"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-[10px] font-semibold uppercase tracking-wider ${getSeverityColor(
                                    finding.severity,
                                  )}`}
                                >
                                  {finding.severity}
                                </span>

                                <span className="text-xs text-neutral-500">
                                  {finding.category}
                                </span>

                                {finding.source && (
                                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-neutral-400">
                                    {finding.source}
                                  </span>
                                )}
                              </div>

                              <p className="mt-3 text-sm font-semibold text-white">
                                {finding.title}
                              </p>

                              <p className="mt-2 text-sm leading-6 text-neutral-400">
                                {finding.description}
                              </p>

                              {finding.file && (
                                <p className="mt-3 break-all text-xs text-neutral-500">
                                  File: {finding.file}
                                </p>
                              )}

                              {finding.suggestion && (
                                <p className="mt-3 text-sm leading-6 text-neutral-300">
                                  <span className="font-medium text-neutral-200">
                                    Suggestion:{' '}
                                  </span>
                                  {finding.suggestion}
                                </p>
                              )}

                              {finding.confidence !== undefined && (
                                <p className="mt-3 border-t border-white/[0.06] pt-3 text-xs text-neutral-500">
                                  Confidence: {Math.round(finding.confidence * 100)}%
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-neutral-500">
                          No findings in this review.
                        </p>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
