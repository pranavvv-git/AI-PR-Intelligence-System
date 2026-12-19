import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import RepositoryHealth from './RepositoryHealth'

const repositories = [
  {
    _id: 'repo-1',
    name: 'AI-PR-Intelligence-System',
    fullName: 'pranavvv-git/AI-PR-Intelligence-System',
  },
  {
    _id: 'repo-2',
    name: 'cpp-dsa-journey',
    fullName: 'pranavvv-git/cpp-dsa-journey',
  },
]

const health = {
  repository: {
    id: 'repo-1',
    name: 'AI-PR-Intelligence-System',
    fullName: 'pranavvv-git/AI-PR-Intelligence-System',
    htmlUrl: 'https://github.com/pranavvv-git/AI-PR-Intelligence-System',
    githubPushedAt: '2026-12-18T10:00:00.000Z',
    openIssuesCount: 3,
    archived: false,
  },
  overallScore: 82,
  status: 'complete' as const,
  dimensions: {
    codeQuality: 90,
    prActivity: 80,
    security: 85,
    maintenance: 70,
  },
  availableDimensions: 4,
  totalDimensions: 4,
  notApplicableDimensions: [],
  recommendations: ['Review recent pull request activity.'],
}

const history = {
  success: true,
  repositoryId: 'repo-1',
  period: '7 days',
  totalSnapshots: 2,
  history: [
    {
      overallScore: 75,
      dimensions: health.dimensions,
      status: 'complete' as const,
      availableDimensions: 4,
      totalDimensions: 4,
      snapshotAt: '2026-12-17T10:00:00.000Z',
    },
    {
      overallScore: 82,
      dimensions: health.dimensions,
      status: 'complete' as const,
      availableDimensions: 4,
      totalDimensions: 4,
      snapshotAt: '2026-12-18T10:00:00.000Z',
    },
  ],
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('RepositoryHealth', () => {
  it('shows an empty state when no repositories are available', () => {
    render(<RepositoryHealth repositories={[]} />)

    expect(screen.getByText('No repositories available')).toBeInTheDocument()
    expect(screen.getByText(/Connect GitHub and sync/)).toBeInTheDocument()
  })

  it('loads and displays repository health and history', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ health }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => history,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<RepositoryHealth repositories={repositories} />)

    expect(
      await screen.findByText('Overall Health Score')
    ).toBeInTheDocument()

    expect(screen.getByText('pranavvv-git/AI-PR-Intelligence-System', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getAllByText('82', { selector: 'p' })[0]).toBeInTheDocument()
    expect(screen.getByText('Code Quality')).toBeInTheDocument()
    expect(
      screen.getByText('Review recent pull request activity.')
    ).toBeInTheDocument()
    expect(screen.getByText('Health Trend')).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0][0]).toContain('/repository-health/repo-1')
    expect(fetchMock.mock.calls[1][0]).toContain('/history?days=7')
  })

  it('displays an error when the health API fails', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: 'Repository unavailable' }),
    })

    vi.stubGlobal('fetch', fetchMock)

    render(<RepositoryHealth repositories={repositories} />)

    expect(
      await screen.findByText('Repository unavailable')
    ).toBeInTheDocument()
  })

  it('displays an error when the history API fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ health }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<RepositoryHealth repositories={repositories} />)

    expect(
      await screen.findByText('Could not fetch repository health history')
    ).toBeInTheDocument()

    expect(screen.getByText('Overall Health Score')).toBeInTheDocument()
  })
})



