
import { useEffect, useState } from 'react'
import { GitPullRequest, RefreshCw, ExternalLink, GitBranch } from 'lucide-react'

const API_URL = 'http://127.0.0.1:5000/api'

type Repository = {
  _id: string
  name: string
  fullName: string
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
}

type Props = {
  repositories: Repository[]
}

function PullRequests({ repositories }: Props) {
  const [selectedRepositoryId, setSelectedRepositoryId] = useState('')
  const [pullRequests, setPullRequests] = useState<PullRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (repositories.length > 0 && !selectedRepositoryId) {
      setSelectedRepositoryId(repositories[0]._id)
    }
  }, [repositories, selectedRepositoryId])

  useEffect(() => {
    if (!selectedRepositoryId) {
      setPullRequests([])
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

        setPullRequests(data.pullRequests || [])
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

      setPullRequests(data.pullRequests || [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Pull request sync failed'
      )
    } finally {
      setSyncing(false)
    }
  }

  const selectedRepository = repositories.find(
    (repo) => repo._id === selectedRepositoryId
  )

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Pull Requests
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track pull requests from your connected GitHub repositories.
          </p>
        </div>

        <button
          onClick={syncPullRequests}
          disabled={!selectedRepositoryId || syncing || loading}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={syncing ? 'animate-spin' : ''}
          />
          {syncing ? 'Syncing...' : 'Sync Pull Requests'}
        </button>
      </div>

      {repositories.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#101725] p-10 text-center">
          <GitPullRequest
            size={30}
            className="mx-auto text-slate-500"
          />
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
              onChange={(event) =>
                setSelectedRepositoryId(event.target.value)
              }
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
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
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
                {syncing ? 'Syncing from GitHub...' : 'Loading pull requests...'}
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
                {pullRequests.map((pr) => (
                  <div key={pr._id} className="p-5 transition hover:bg-white/[0.02]">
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
                            className={pr.state === 'open' ? 'text-emerald-400' : 'text-purple-400'}
                          />
                          <span className="break-words">
                            {pr.title}
                          </span>
                          <ExternalLink size={13} className="shrink-0 text-slate-500" />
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
                          className={`rounded-full border px-2.5 py-1 text-[11px] ${
                            pr.merged
                              ? 'border-purple-500/20 bg-purple-500/10 text-purple-300'
                              : pr.state === 'open'
                                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
                                : 'border-slate-500/20 bg-slate-500/10 text-slate-400'
                          }`}
                        >
                          {pr.merged ? 'Merged' : pr.state === 'open' ? 'Open' : 'Closed'}
                        </span>

                        <span className="text-[11px] text-slate-500">
                          Updated {new Date(pr.githubUpdatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default PullRequests
