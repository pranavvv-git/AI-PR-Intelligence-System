
import { useEffect, useState } from 'react'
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

const API_URL = 'http://127.0.0.1:5000/api'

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

interface ReviewHistoryItem {
  _id: string
  pullRequestId: string
  reviewType: 'ai' | 'security'
  summary: string
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  qualityScore?: number
  findings: ReviewFinding[]
  reviewedAt: string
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
      return 'text-red-400 bg-red-500/10 border-red-500/20'
    case 'high':
      return 'text-orange-400 bg-orange-500/10 border-orange-500/20'
    case 'medium':
      return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20'
    case 'low':
      return 'text-green-400 bg-green-500/10 border-green-500/20'
    default:
      return 'text-gray-400 bg-gray-500/10 border-gray-500/20'
  }
}

function getSeverityColor(severity: string) {
  switch (severity) {
    case 'critical':
      return 'text-red-400'
    case 'high':
      return 'text-orange-400'
    case 'medium':
      return 'text-yellow-400'
    case 'low':
      return 'text-green-400'
    default:
      return 'text-gray-400'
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

  const fetchHistory = async (isRefresh = false) => {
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
  }

  useEffect(() => {
    void fetchHistory()
    // Fetch again when the selected repository or PR changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repositoryId, pullNumber])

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
      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <div className="flex items-center gap-3 text-gray-400">
          <RefreshCw size={18} className="animate-spin" />
          <span>Loading review history...</span>
        </div>
      </div>
    )
  }

  return (
    <section className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <History size={19} className="text-blue-400" />
            <h3 className="text-lg font-semibold text-white">
              Review Timeline
            </h3>
          </div>
          <p className="mt-1 text-sm text-gray-400">
            Review history and comparison for PR #{pullNumber}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchHistory(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!error && history.length === 0 && (
        <div className="rounded-lg border border-dashed border-white/10 p-8 text-center">
          <History size={30} className="mx-auto mb-3 text-gray-500" />
          <p className="font-medium text-gray-300">
            No review history yet
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Run an AI or security review to see its history here.
          </p>
        </div>
      )}

      {history.length > 0 && (
        <>
          {previousAIReview &&
            latestAIReview &&
            scoreDifference !== null && (
              <div className="mb-5 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <GitCompareArrows
                    size={18}
                    className="text-blue-400"
                  />
                  <h4 className="font-semibold text-white">
                    AI Review Comparison
                  </h4>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">
                      Previous score
                    </p>
                    <p className="mt-1 text-2xl font-bold text-gray-300">
                      {previousAIReview.qualityScore}/100
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      Latest score
                    </p>
                    <p className="mt-1 text-2xl font-bold text-white">
                      {latestAIReview.qualityScore}/100
                    </p>
                  </div>
                </div>

                <p
                  className={`mt-3 text-sm font-medium ${
                    scoreDifference > 0
                      ? 'text-green-400'
                      : scoreDifference < 0
                        ? 'text-red-400'
                        : 'text-gray-400'
                  }`}
                >
                  {scoreDifference > 0
                    ? `Score improved by ${scoreDifference} points`
                    : scoreDifference < 0
                      ? `Score decreased by ${Math.abs(scoreDifference)} points`
                      : 'No change in quality score'}
                </p>
              </div>
            )}

          <div className="relative space-y-4">
            {history.map((item) => {
              const isExpanded = expandedId === item._id
              const isAI = item.reviewType === 'ai'

              return (
                <div
                  key={item._id}
                  className="relative rounded-lg border border-white/10 bg-[#111827]/70 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`rounded-lg p-2 ${
                          isAI
                            ? 'bg-purple-500/10 text-purple-400'
                            : 'bg-blue-500/10 text-blue-400'
                        }`}
                      >
                        {isAI ? (
                          <Sparkles size={18} />
                        ) : (
                          <ShieldCheck size={18} />
                        )}
                      </div>

                      <div>
                        <h4 className="font-semibold text-white">
                          {isAI ? 'AI Code Review' : 'Security Analysis'}
                        </h4>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          <Clock size={12} />
                          <span>{formatDate(item.reviewedAt)}</span>
                          <span>•</span>
                          <span>
                            {item.findings?.length || 0} findings
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${getRiskColor(
                        item.riskLevel,
                      )}`}
                    >
                      {item.riskLevel} risk
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-6 text-gray-300">
                    {item.summary}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {item.qualityScore !== undefined && (
                        <span className="text-sm text-gray-400">
                          Quality:{' '}
                          <strong className="text-white">
                            {item.qualityScore}/100
                          </strong>
                        </span>
                      )}

                      <span className="text-sm text-gray-400">
                        Findings:{' '}
                        <strong className="text-white">
                          {item.findings?.length || 0}
                        </strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item._id)
                      }
                      className="flex items-center gap-1 text-sm text-blue-400 transition hover:text-blue-300"
                    >
                      {isExpanded ? 'Show less' : 'View details'}
                      {isExpanded ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <h5 className="mb-3 text-sm font-semibold text-white">
                        Review Findings
                      </h5>

                      {item.findings?.length ? (
                        <div className="space-y-3">
                          {item.findings.map((finding, index) => (
                            <div
                              key={`${item._id}-${index}`}
                              className="rounded-lg border border-white/10 bg-black/20 p-3"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-xs font-semibold uppercase ${getSeverityColor(
                                    finding.severity,
                                  )}`}
                                >
                                  {finding.severity}
                                </span>

                                <span className="text-xs text-gray-500">
                                  {finding.category}
                                </span>

                                {finding.source && (
                                  <span className="rounded bg-white/5 px-2 py-0.5 text-xs text-gray-400">
                                    {finding.source}
                                  </span>
                                )}
                              </div>

                              <p className="mt-2 text-sm font-medium text-white">
                                {finding.title}
                              </p>

                              <p className="mt-1 text-sm leading-5 text-gray-400">
                                {finding.description}
                              </p>

                              {finding.file && (
                                <p className="mt-2 break-all text-xs text-blue-300">
                                  File: {finding.file}
                                </p>
                              )}

                              {finding.suggestion && (
                                <p className="mt-2 text-sm text-gray-300">
                                  <span className="font-medium text-gray-200">
                                    Suggestion:{' '}
                                  </span>
                                  {finding.suggestion}
                                </p>
                              )}

                              {finding.confidence !== undefined && (
                                <p className="mt-2 text-xs text-gray-500">
                                  Confidence: {finding.confidence}%
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">
                          No findings in this review.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
