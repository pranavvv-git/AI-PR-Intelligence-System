import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react'
import PullRequests from './PullRequests'

const repositories = [
    {
        _id: 'repo-1',
        name: 'AI PR Intelligence System',
        fullName: 'pranavvv-git/AI-PR-Intelligence-System',
    },
]

const mockFetch = (response: unknown, ok = true) =>
    vi.fn().mockResolvedValue({
        ok,
        json: async () => response,
    })

const mockRisk = {
    riskScore: 0,
    riskLevel: 'low',
    recommendation: 'Safe to Merge',
    reviewsAvailable: {
        ai: false,
        security: false,
    },
    findingCounts: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
    },
    reasons: [],
}

const mockReadiness = {
    status: 'insufficient_data',
    canMergeBasedOnAvailableEvidence: false,
    confidence: 'low',
    checks: [],
    blockers: [],
    warnings: [],
    missingEvidence: [],
    evaluatedAt: '2026-12-19T10:00:00.000Z',
}

const mockPullRequest = {
    _id: 'pr-12',
    number: 12,
    title: 'Implement secure pull request analysis',
    state: 'open',
    merged: false,
    author: {
        login: 'test-user',
    },
    htmlUrl: 'https://github.com/example/repo/pull/12',
    headBranch: 'feature/security-analysis',
    baseBranch: 'main',
    githubCreatedAt: '2026-12-18T10:00:00.000Z',
    githubUpdatedAt: '2026-12-19T10:00:00.000Z',
}

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

describe('PullRequests', () => {
    it('shows the empty state when no repositories are available', () => {
        const fetchMock = vi.fn()
        vi.stubGlobal('fetch', fetchMock)

        render(<PullRequests repositories={[]} />)

        expect(
            screen.getByText('No repositories available')
        ).toBeInTheDocument()

        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('fetches pull requests for the initially selected repository', async () => {
        const fetchMock = mockFetch({ pullRequests: [] })
        vi.stubGlobal('fetch', fetchMock)

        render(<PullRequests repositories={repositories} />)

        await waitFor(() => {
            expect(fetchMock).toHaveBeenCalledWith(
                expect.stringContaining('/pull-requests/repo-1'),
                expect.objectContaining({
                    credentials: 'include',
                })
            )
        })
    })

    it('handles a failed pull request API response', async () => {
        const fetchMock = mockFetch(
            { message: 'Unable to load pull requests' },
            false
        )

        vi.stubGlobal('fetch', fetchMock)

        render(<PullRequests repositories={repositories} />)

        expect(
            await screen.findByText('Unable to load pull requests')
        ).toBeInTheDocument()
    })

    it('renders pull request details', async () => {
        const fetchMock = vi.fn().mockImplementation((url: string) => {
            if (url.includes('/risk')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ risk: mockRisk }),
                })
            }

            if (url.includes('/readiness')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ readiness: mockReadiness }),
                })
            }

            return Promise.resolve({
                ok: true,
                json: async () => ({
                    pullRequests: [mockPullRequest],
                }),
            })
        })

        vi.stubGlobal('fetch', fetchMock)

        render(<PullRequests repositories={repositories} />)

        expect(
            await screen.findByText('Implement secure pull request analysis')
        ).toBeInTheDocument()

        expect(
            screen.getByText(/#12 opened by test-user/)
        ).toBeInTheDocument()
    })

    it('runs AI review and renders the review results', async () => {
        const mockReview = {
            summary: 'AI review summary for this pull request.',
            qualityScore: 92,
            riskLevel: 'low',
            findings: [],
            reviewedAt: '2026-12-19T10:00:00.000Z',
            reviewCoverage: {
                status: 'complete',
                isComplete: true,
                totalFiles: 5,
                reviewedFiles: 5,
                skippedFiles: [],
                totalChunks: 5,
                reviewedChunks: 5,
            },
        }

        const fetchMock = vi.fn().mockImplementation((url: string) => {
            if (url.includes('/review')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ review: mockReview }),
                })
            }

            if (url.includes('/risk')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ risk: mockRisk }),
                })
            }

            if (url.includes('/readiness')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ readiness: mockReadiness }),
                })
            }

            return Promise.resolve({
                ok: true,
                json: async () => ({
                    pullRequests: [mockPullRequest],
                }),
            })
        })

        vi.stubGlobal('fetch', fetchMock)

        render(<PullRequests repositories={repositories} />)

        const reviewButton = await screen.findByRole('button', {
            name: 'Run AI Review',
        })

        fireEvent.click(reviewButton)

        await waitFor(() => {
            expect(fetchMock).toHaveBeenCalledWith(
                expect.stringContaining('/pull-requests/repo-1/12/review'),
                expect.objectContaining({
                    method: 'POST',
                    credentials: 'include',
                })
            )
        })

        expect(
            await screen.findByText(
                'AI review summary for this pull request.'
            )
        ).toBeInTheDocument()

        expect(screen.getByText('92')).toBeInTheDocument()
        expect(screen.getByText('complete')).toBeInTheDocument()

        expect(
            screen.getByText(
                'AI-estimated risk based on the analyzed diff.'
            )
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', {
                name: 'Run AI Review Again',
            })
        ).toBeInTheDocument()
    })
})