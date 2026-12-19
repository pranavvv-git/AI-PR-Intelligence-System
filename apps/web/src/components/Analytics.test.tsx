import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import Analytics from './Analytics'

const mockAnalyticsData = {
  success: true,
  overview: {
    totalPRs: 12,
    openPRs: 3,
    mergedPRs: 7,
    closedPRs: 2,
  },
  qualityTrends: [
    {
      month: '2026-01',
      averageScore: 78,
      reviewCount: 5,
    },
    {
      month: '2026-02',
      averageScore: 86,
      reviewCount: 8,
    },
  ],
  securityFindings: [
    { severity: 'critical', count: 2 },
    { severity: 'high', count: 4 },
    { severity: 'medium', count: 3 },
    { severity: 'low', count: 1 },
  ],
  riskDistribution: [
    { riskLevel: 'high', count: 2 },
    { riskLevel: 'low', count: 5 },
  ],
  securityRiskDistribution: [
    { riskLevel: 'medium', count: 3 },
    { riskLevel: 'low', count: 4 },
  ],
  repositoryInsights: [
    {
      repositoryId: 'repo-1',
      repositoryName: 'AI-PR-Intelligence-System',
      totalPRs: 12,
      openPRs: 3,
      mergedPRs: 7,
    },
  ],
}

const mockFetch = (response: unknown, ok = true) =>
  vi.fn().mockResolvedValue({
    ok,
    json: async () => response,
  })

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Analytics', () => {
  it('shows the loading state initially', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {}))
    )

    render(<Analytics />)

    expect(screen.getByText('Loading analytics...')).toBeInTheDocument()
  })

  it('loads and displays analytics data successfully', async () => {
    const fetchMock = mockFetch(mockAnalyticsData)
    vi.stubGlobal('fetch', fetchMock)

    render(<Analytics />)

    expect(
      await screen.findByText('Analytics Dashboard')
    ).toBeInTheDocument()

    expect(screen.getByText('Total Pull Requests')).toBeInTheDocument()
    expect(screen.getByText('Open Pull Requests')).toBeInTheDocument()
    expect(screen.getByText('Merged Pull Requests')).toBeInTheDocument()
    expect(screen.getByText('Closed Pull Requests')).toBeInTheDocument()

    expect(screen.getByText('AI-PR-Intelligence-System')).toBeInTheDocument()
    expect(screen.getByText('Code Quality Trends')).toBeInTheDocument()
    expect(screen.getByText('Security Findings')).toBeInTheDocument()
    expect(screen.getByText('AI Risk Distribution')).toBeInTheDocument()
    expect(screen.getByText('Security Risk Distribution')).toBeInTheDocument()
    expect(screen.getByText('Repository Insights')).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toContain('/analytics')
    expect(fetchMock.mock.calls[0][1]).toEqual({
      credentials: 'include',
    })
  })

  it('displays an API error and allows retry', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockAnalyticsData,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<Analytics />)

    expect(
      await screen.findByText('Network unavailable')
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByText('Analytics Dashboard')
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('displays the API error message when the response is unsuccessful', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch(
        { success: false, message: 'Analytics service unavailable' },
        false
      )
    )

    render(<Analytics />)

    expect(
      await screen.findByText('Analytics service unavailable')
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Try again' })
    ).toBeInTheDocument()
  })

  it('handles a successful HTTP response with success false', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch({
        success: false,
        message: 'Analytics data unavailable',
      })
    )

    render(<Analytics />)

    expect(
      await screen.findByText('Analytics data unavailable')
    ).toBeInTheDocument()
  })

  it('displays the empty quality trends state', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch({
        ...mockAnalyticsData,
        qualityTrends: [],
      })
    )

    render(<Analytics />)

    expect(
      await screen.findByText(
        'No AI quality review data available yet.'
      )
    ).toBeInTheDocument()
  })

  it('displays the empty repository insights state', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch({
        ...mockAnalyticsData,
        repositoryInsights: [],
      })
    )

    render(<Analytics />)

    expect(
      await screen.findByText(
        'No repository pull request activity available yet.'
      )
    ).toBeInTheDocument()
  })

  it('handles empty security and risk distributions', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch({
        ...mockAnalyticsData,
        securityFindings: [],
        riskDistribution: [],
        securityRiskDistribution: [],
      })
    )

    render(<Analytics />)

    expect(
      await screen.findByText('Analytics Dashboard')
    ).toBeInTheDocument()

    expect(screen.getByText('Security Findings')).toBeInTheDocument()
    expect(screen.getByText('AI Risk Distribution')).toBeInTheDocument()
    expect(
      screen.getByText('Security Risk Distribution')
    ).toBeInTheDocument()
  })

  it('refreshes analytics when the refresh button is clicked', async () => {
    const fetchMock = mockFetch(mockAnalyticsData)
    vi.stubGlobal('fetch', fetchMock)

    render(<Analytics />)

    await screen.findByText('Analytics Dashboard')

    fireEvent.click(
      screen.getByRole('button', { name: 'Refresh analytics' })
    )

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })
  })
})
