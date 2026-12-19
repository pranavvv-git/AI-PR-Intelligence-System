import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import ReviewHistory from './ReviewHistory'

const mockAIReview = {
  _id: 'review-ai-1',
  pullRequestId: 'pr-1',
  reviewType: 'ai' as const,
  summary: 'AI review completed successfully.',
  riskLevel: 'low' as const,
  qualityScore: 95,
  findings: [
    {
      severity: 'high' as const,
      category: 'security',
      title: 'Potential Security Issue',
      description: 'Input validation needs improvement.',
      file: 'src/controllers/user.ts',
      suggestion: 'Validate incoming request data.',
      confidence: 0.95,
      source: 'ai' as const,
    },
  ],
  reviewedAt: '2026-12-19T12:00:00.000Z',
  reviewCoverage: {
    status: 'complete' as const,
    isComplete: true,
    totalFiles: 10,
    reviewedFiles: 10,
    skippedFiles: [],
    totalChunks: 15,
    reviewedChunks: 15,
  },
}

const mockSecurityReview = {
  _id: 'review-security-1',
  pullRequestId: 'pr-1',
  reviewType: 'security' as const,
  summary: 'Security analysis completed.',
  riskLevel: 'medium' as const,
  findings: [],
  reviewedAt: '2026-12-18T12:00:00.000Z',
}

const mockFetch = (response: unknown, ok = true) =>
  vi.fn().mockResolvedValue({
    ok,
    json: async () => response,
  })

const renderHistory = (history: unknown[], fetchMock?: ReturnType<typeof mockFetch>) => {
  const request = fetchMock || mockFetch({
    success: true,
    count: history.length,
    history,
  })

  vi.stubGlobal('fetch', request)

  render(
    <ReviewHistory
      repositoryId="repo-1"
      pullNumber={10}
    />
  )

  return request
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('ReviewHistory', () => {
  it('renders the loading state initially', () => {
    vi.stubGlobal('fetch', vi.fn())

    render(
      <ReviewHistory repositoryId="repo-1" pullNumber={10} />
    )

    expect(screen.getByText('Loading review history...')).toBeInTheDocument()
  })

  it('fetches review history using the correct endpoint and credentials', async () => {
    const fetchMock = renderHistory([mockAIReview])

    await waitFor(() => {
      expect(screen.getByText('AI Code Review')).toBeInTheDocument()
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/pull-requests/repo-1/10/history'),
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
      })
    )
  })

  it('renders the empty history state', async () => {
    renderHistory([])

    expect(
      await screen.findByText('No review history yet')
    ).toBeInTheDocument()

    expect(
      screen.getByText('Run an AI or security review to see its history here.')
    ).toBeInTheDocument()
  })

  it('renders AI and security reviews in newest-first order', async () => {
    renderHistory([
      mockSecurityReview,
      {
        ...mockAIReview,
        _id: 'review-ai-older',
        reviewedAt: '2026-12-17T12:00:00.000Z',
      },
      mockAIReview,
    ])

    await screen.findAllByText('AI Code Review')

    const reviewCards = screen.getAllByRole('article')

    expect(reviewCards).toHaveLength(3)
    expect(reviewCards[0]).toHaveTextContent('AI Code Review')
    expect(reviewCards[1]).toHaveTextContent('Security Analysis')
    expect(reviewCards[2]).toHaveTextContent('AI Code Review')
  })

  it('shows the AI review comparison when two AI scores exist', async () => {
    renderHistory([
      mockAIReview,
      {
        ...mockAIReview,
        _id: 'review-ai-previous',
        qualityScore: 80,
        reviewedAt: '2026-12-18T12:00:00.000Z',
      },
    ])

    expect(
      await screen.findByText('AI Review Comparison')
    ).toBeInTheDocument()

    expect(screen.getAllByText('80/100')).toHaveLength(2)
    expect(screen.getAllByText('95/100')).toHaveLength(2)
    expect(
      screen.getByText('Score improved by 15 points')
    ).toBeInTheDocument()
  })

  it('shows a decreased score comparison', async () => {
    renderHistory([
      { ...mockAIReview, qualityScore: 70 },
      {
        ...mockAIReview,
        _id: 'review-ai-previous',
        qualityScore: 90,
        reviewedAt: '2026-12-18T12:00:00.000Z',
      },
    ])

    expect(
      await screen.findByText('Score decreased by 20 points')
    ).toBeInTheDocument()
  })

  it('shows no change when AI review scores are equal', async () => {
    renderHistory([
      { ...mockAIReview, qualityScore: 90 },
      {
        ...mockAIReview,
        _id: 'review-ai-previous',
        qualityScore: 90,
        reviewedAt: '2026-12-18T12:00:00.000Z',
      },
    ])

    expect(
      await screen.findByText('No change in quality score')
    ).toBeInTheDocument()
  })

  it('renders complete AI review coverage', async () => {
    renderHistory([mockAIReview])

    expect(
      await screen.findByText('Full review coverage')
    ).toBeInTheDocument()

    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('/ 10')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getByText('/ 15')).toBeInTheDocument()
  })

  it('renders partial coverage and skipped files', async () => {
    const partialReview = {
      ...mockAIReview,
      reviewCoverage: {
        status: 'partial' as const,
        isComplete: false,
        totalFiles: 10,
        reviewedFiles: 8,
        skippedFiles: ['src/legacy.ts', 'src/generated.ts'],
        totalChunks: 12,
        reviewedChunks: 9,
      },
    }

    renderHistory([partialReview])

    expect(
      await screen.findByText('Partial coverage')
    ).toBeInTheDocument()

    expect(screen.getByText('src/legacy.ts')).toBeInTheDocument()
    expect(screen.getByText('src/generated.ts')).toBeInTheDocument()

    expect(
      screen.getByText(/merge confidence cannot be confirmed/)
    ).toBeInTheDocument()
  })

  it('handles unavailable coverage data', async () => {
    const reviewWithoutCoverage = {
      ...mockAIReview,
      reviewCoverage: undefined,
    }

    renderHistory([reviewWithoutCoverage])

    expect(
      await screen.findByText('Coverage unavailable')
    ).toBeInTheDocument()

    expect(
      screen.getByText(/Coverage data unavailable for this historical review/)
    ).toBeInTheDocument()
  })

  it('does not render AI coverage for security reviews', async () => {
    renderHistory([mockSecurityReview])

    expect(
      await screen.findByText('Security Analysis')
    ).toBeInTheDocument()

    expect(screen.queryByText('Review Coverage')).not.toBeInTheDocument()
  })

  it('expands a review and displays finding details', async () => {
    renderHistory([mockAIReview])

    await screen.findAllByText('AI Code Review')

    fireEvent.click(screen.getByRole('button', { name: /View details/ }))

    expect(screen.getByText('Review Findings')).toBeInTheDocument()
    expect(screen.getByText('Potential Security Issue')).toBeInTheDocument()
    expect(screen.getByText('Input validation needs improvement.')).toBeInTheDocument()
    expect(screen.getByText(/File:\s*src\/controllers\/user\.ts/)).toBeInTheDocument()
    expect(screen.getByText('Validate incoming request data.')).toBeInTheDocument()
    expect(screen.getByText(/Confidence:/)).toHaveTextContent(/95\s*%/)
    expect(screen.getByText('ai')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: /Show less/ })
    ).toBeInTheDocument()
  })

  it('collapses expanded review details', async () => {
    renderHistory([mockAIReview])

    await screen.findAllByText('AI Code Review')

    fireEvent.click(screen.getByRole('button', { name: /View details/ }))

    expect(screen.getByText('Review Findings')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Show less/ }))

    expect(screen.queryByText('Review Findings')).not.toBeInTheDocument()
  })

  it('renders the empty findings state when a review is expanded', async () => {
    renderHistory([mockSecurityReview])

    await screen.findByText('Security Analysis')

    fireEvent.click(screen.getByRole('button', { name: /View details/ }))

    expect(
      screen.getByText('No findings in this review.')
    ).toBeInTheDocument()
  })

  it('refreshes review history when Refresh is clicked', async () => {
    const fetchMock = renderHistory([mockAIReview])

    await screen.findAllByText('AI Code Review')

    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })
  })

  it('renders the API error message', async () => {
    const fetchMock = mockFetch(
      {
        success: false,
        message: 'Unable to retrieve review history',
      },
      false
    )

    renderHistory([], fetchMock)

    expect(
      await screen.findByText('Unable to retrieve review history')
    ).toBeInTheDocument()
  })

  it('handles network errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network unavailable'))
    )

    render(
      <ReviewHistory repositoryId="repo-1" pullNumber={10} />
    )

    expect(
      await screen.findByText('Network unavailable')
    ).toBeInTheDocument()
  })

  it('does not fetch when repository ID or pull number is missing', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <ReviewHistory repositoryId="" pullNumber={10} />
    )

    await waitFor(() => {
      expect(screen.queryByText('Loading review history...')).not.toBeInTheDocument()
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })
})



