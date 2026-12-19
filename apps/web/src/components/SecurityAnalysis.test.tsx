import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import SecurityAnalysis from './SecurityAnalysis'

const mockReview = {
  summary: 'Potential security vulnerabilities were identified.',
  riskLevel: 'high' as const,
  findings: [
    {
      severity: 'critical' as const,
      category: 'sql_injection',
      title: 'SQL Injection Risk',
      description: 'User input is not safely handled.',
      file: 'src/db/query.ts',
      suggestion: 'Use parameterized queries.',
      confidence: 0.95,
      source: 'ai' as const,
    },
    {
      severity: 'medium' as const,
      category: 'input_validation',
      title: 'Missing Input Validation',
      description: 'Input validation is incomplete.',
      file: 'src/controllers/user.ts',
      suggestion: 'Validate incoming request data.',
      confidence: 0.82,
      source: 'rule-based' as const,
    },
  ],
  analyzedAt: '2026-12-19T10:00:00.000Z',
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

describe('SecurityAnalysis', () => {
  it('renders the initial state without an existing review', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
      />
    )

    expect(screen.getByText('Security Analysis')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    ).toBeInTheDocument()

    expect(screen.queryByText('Overall Security Risk')).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('renders an existing security review and its findings', () => {
    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        initialReview={mockReview}
      />
    )

    expect(screen.getByText('Overall Security Risk')).toBeInTheDocument()
    expect(screen.getByText('high')).toBeInTheDocument()
    expect(
      screen.getByText('Potential security vulnerabilities were identified.')
    ).toBeInTheDocument()

    expect(screen.getByText('2 findings')).toBeInTheDocument()
    expect(screen.getByText('SQL Injection Risk')).toBeInTheDocument()
    expect(screen.getByText('Missing Input Validation')).toBeInTheDocument()
    expect(screen.getByText('AI')).toBeInTheDocument()
    expect(screen.getByText('Rule-based')).toBeInTheDocument()
  })

  it('displays finding details and confidence percentages', () => {
    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        initialReview={mockReview}
      />
    )

    expect(screen.getByText('src/db/query.ts')).toBeInTheDocument()
    expect(screen.getByText('Use parameterized queries.')).toBeInTheDocument()
    expect(screen.getByText('95%')).toBeInTheDocument()

    expect(
      screen.getByText('src/controllers/user.ts')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Validate incoming request data.')
    ).toBeInTheDocument()
    expect(screen.getByText('82%')).toBeInTheDocument()

    expect(screen.getByText('sql injection')).toBeInTheDocument()
    expect(screen.getByText('input validation')).toBeInTheDocument()
  })

  it('displays the empty findings state', () => {
    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        initialReview={{
          ...mockReview,
          riskLevel: 'low',
          findings: [],
        }}
      />
    )

    expect(screen.getByText('0 findings')).toBeInTheDocument()
    expect(
      screen.getByText(
        'No security issues were identified by this analysis.'
      )
    ).toBeInTheDocument()
  })

  it('displays the analysis timestamp', () => {
    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        initialReview={mockReview}
      />
    )

    expect(screen.getByText(/Analyzed on/)).toBeInTheDocument()
  })

  it('successfully runs security analysis', async () => {
    const fetchMock = mockFetch({ securityReview: mockReview })
    const onAnalysisComplete = vi.fn()

    vi.stubGlobal('fetch', fetchMock)

    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        onAnalysisComplete={onAnalysisComplete}
      />
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    )

    expect(
      await screen.findByText('SQL Injection Risk')
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toContain(
      '/pull-requests/repo-1/10/security-analysis'
    )
    expect(fetchMock.mock.calls[0][1]).toEqual({
      method: 'POST',
      credentials: 'include',
    })

    expect(onAnalysisComplete).toHaveBeenCalledTimes(1)
  })

  it('shows the loading state and disables the button', async () => {
    let resolveRequest!: (value: unknown) => void

    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve
        })
    )

    vi.stubGlobal('fetch', fetchMock)

    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
      />
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    )

    const button = screen.getByRole('button', {
      name: 'Analyzing security...',
    })

    expect(button).toBeDisabled()

    resolveRequest({
      ok: true,
      json: async () => ({ securityReview: mockReview }),
    })

    await screen.findByText('SQL Injection Risk')
    expect(button).toBeEnabled()
  })

  it('displays an API error and does not call completion callback', async () => {
    const fetchMock = mockFetch(
      { message: 'Security service unavailable' },
      false
    )
    const onAnalysisComplete = vi.fn()

    vi.stubGlobal('fetch', fetchMock)

    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        onAnalysisComplete={onAnalysisComplete}
      />
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    )

    expect(
      await screen.findByText('Security service unavailable')
    ).toBeInTheDocument()

    expect(onAnalysisComplete).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    ).toBeEnabled()
  })

  it('handles an invalid security analysis response', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch({
        securityReview: {
          summary: 'Invalid review',
          riskLevel: 'high',
        },
      })
    )

    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
      />
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    )

    expect(
      await screen.findByText('Invalid security analysis response')
    ).toBeInTheDocument()
  })

  it('does not make a request when repository ID is missing', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <SecurityAnalysis
        repositoryId=""
        pullNumber={10}
      />
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    )

    await waitFor(() => {
      expect(fetchMock).not.toHaveBeenCalled()
    })

    expect(
      screen.getByRole('button', { name: 'Run Security Analysis' })
    ).toBeEnabled()
  })

  it('runs analysis again when an existing review is present', async () => {
    const fetchMock = mockFetch({ securityReview: mockReview })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <SecurityAnalysis
        repositoryId="repo-1"
        pullNumber={10}
        initialReview={mockReview}
      />
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Run Analysis Again' })
    )

    expect(
      await screen.findByText('SQL Injection Risk')
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
