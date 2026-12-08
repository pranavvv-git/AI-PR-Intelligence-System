
import { useEffect, useState } from 'react'
import {
  GitPullRequest,
  LayoutDashboard,
  ShieldCheck,
  FolderGit2,
  ChartNoAxesCombined,
  Settings,
  Search,
  Bell,
  ChevronDown,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Code2,
  ExternalLink,
  RefreshCw,
  Lock,
  Globe,
} from 'lucide-react'
import PullRequests from './components/PullRequests'
import Analytics from './components/Analytics'

const API_URL = 'http://127.0.0.1:5000/api'

type GitHubUser = {
  username: string
  email?: string
  avatarUrl: string
  githubId: string
}

type Repository = {
  _id: string
  name: string
  fullName: string
  description?: string
  htmlUrl: string
  defaultBranch: string
  isPrivate: boolean
}

const navigation = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Pull Requests', icon: GitPullRequest },
  { label: 'Repositories', icon: FolderGit2 },
  { label: 'Code Intelligence', icon: Code2 },
  { label: 'Analytics', icon: ChartNoAxesCombined },
]

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [user, setUser] = useState<GitHubUser | null>(null)
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [loading, setLoading] = useState(true)
  const [repoLoading, setRepoLoading] = useState(false)
  const [repoError, setRepoError] = useState('')

  const syncRepositories = async () => {
    setRepoLoading(true)
    setRepoError('')

    try {
      const response = await fetch(`${API_URL}/repositories/sync`, {
        method: 'POST',
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Repository sync failed')
      }

      setRepositories(data.repositories || [])
    } catch (error) {
      console.error('Repository sync failed:', error)
      setRepoError(
        error instanceof Error ? error.message : 'Repository sync failed'
      )
    } finally {
      setRepoLoading(false)
    }
  }

  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          credentials: 'include',
        })

        if (!response.ok) {
          setUser(null)
          return
        }

        const data = await response.json()
        setUser(data.user)

        await syncRepositories()
      } catch (error) {
        console.error('Dashboard initialization failed:', error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeDashboard()
  }, [])

  const connectGitHub = () => {
    window.location.href = `${API_URL}/auth/github`
  }

  const displayName = user?.username || 'Developer'

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/[0.07] bg-[#0c111c] lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-white/[0.07] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <ShieldCheck size={23} />
          </div>

          <div>
            <h1 className="text-sm font-semibold text-white">
              AI PR Intelligence
            </h1>
            <p className="mt-1 text-[11px] text-slate-500">
              Developer platform
            </p>
          </div>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setActivePage(item.label)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${activePage === item.label
                    ? 'bg-indigo-500/10 font-medium text-indigo-400'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                  }`}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/[0.07] p-4">
          <button
            type="button"
            onClick={() => setActivePage('Settings')}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
          >
            <Settings size={18} />
            Settings
          </button>

          <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt="GitHub avatar"
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500/15 text-sm font-semibold text-indigo-300">
                PT
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {loading ? 'Loading...' : displayName}
              </p>
              <p className="text-xs text-slate-500">
                {user ? 'GitHub connected' : 'Personal workspace'}
              </p>
            </div>
            <ChevronDown size={15} className="text-slate-500" />
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="flex h-20 items-center justify-between border-b border-white/[0.07] px-5 sm:px-8">
          <div>
            <p className="text-xs text-slate-500">
              Workspace / {activePage}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              {activePage === 'Overview' ? 'Dashboard' : activePage}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button className="hidden items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 sm:flex">
              <Search size={15} />
              Search
            </button>

            <button className="rounded-lg border border-white/10 p-2.5 text-slate-400 hover:text-white">
              <Bell size={17} />
            </button>

            <button
              onClick={user ? syncRepositories : connectGitHub}
              disabled={repoLoading}
              className="flex items-center gap-2 rounded-lg bg-indigo-500 px-3 py-2.5 text-xs font-medium text-white transition hover:bg-indigo-400 disabled:opacity-60"
            >
              {user ? (
                <RefreshCw
                  size={15}
                  className={repoLoading ? 'animate-spin' : ''}
                />
              ) : (
                <Plus size={15} />
              )}

              {repoLoading
                ? 'Syncing...'
                : user
                  ? 'Sync repositories'
                  : 'Connect GitHub'}
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">
          {activePage === 'Overview' && (
            <>
              <section>
                <p className="text-sm text-slate-400">
                  Your engineering workspace
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                  Welcome back, {displayName}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Monitor code quality, review activity and release risks.
                </p>
              </section>

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Repositories',
                    value: repositories.length,
                    icon: FolderGit2,
                    color: 'text-indigo-400',
                    bg: 'bg-indigo-500/10',
                  },
                  {
                    label: 'Total Pull Requests',
                    value: '-',
                    icon: GitPullRequest,
                    color: 'text-sky-400',
                    bg: 'bg-sky-500/10',
                  },
                  {
                    label: 'Reviews Completed',
                    value: '-',
                    icon: CheckCircle2,
                    color: 'text-emerald-400',
                    bg: 'bg-emerald-500/10',
                  },
                  {
                    label: 'High Risk PRs',
                    value: '-',
                    icon: AlertTriangle,
                    color: 'text-amber-400',
                    bg: 'bg-amber-500/10',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/[0.07] bg-[#101725] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-400">{stat.label}</p>
                      <div className={`rounded-lg p-2 ${stat.bg} ${stat.color}`}>
                        <stat.icon size={18} />
                      </div>
                    </div>
                    <p className="mt-5 text-3xl font-semibold text-white">
                      {stat.value}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {stat.label === 'Repositories'
                        ? 'Synced from GitHub'
                        : 'Awaiting integration'}
                    </p>
                  </div>
                ))}
              </section>

              <section className="rounded-xl border border-white/[0.07] bg-[#101725] p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-white">
                      Repository Overview
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Your recently synced repositories
                    </p>
                  </div>
                  <button
                    onClick={() => setActivePage('Repositories')}
                    className="flex items-center gap-1 text-xs text-indigo-400"
                  >
                    View all <ArrowUpRight size={14} />
                  </button>
                </div>

                <div className="mt-6 grid gap-3 md:grid-cols-2">
                  {repositories.slice(0, 4).map((repo) => (
                    <a
                      key={repo._id}
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-4 transition hover:border-indigo-500/40"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-medium text-white">
                          {repo.name}
                        </p>
                        <ExternalLink
                          size={14}
                          className="shrink-0 text-slate-500"
                        />
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                        {repo.description || 'No description provided'}
                      </p>
                    </a>
                  ))}
                </div>

                {repositories.length === 0 && (
                  <div className="py-12 text-center">
                    <FolderGit2
                      size={28}
                      className="mx-auto text-slate-500"
                    />
                    <p className="mt-3 text-sm text-slate-300">
                      No repositories synced yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Connect GitHub or sync your repositories.
                    </p>
                  </div>
                )}
              </section>
            </>
          )}

          {activePage === 'Repositories' && (
            <section className="rounded-xl border border-white/[0.07] bg-[#101725]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] p-6">
                <div>
                  <h3 className="font-semibold text-white">
                    Your repositories
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {repositories.length} repositories synced from GitHub
                  </p>
                </div>
                <button
                  onClick={syncRepositories}
                  disabled={!user || repoLoading}
                  className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/[0.05] disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={repoLoading ? 'animate-spin' : ''}
                  />
                  Sync now
                </button>
              </div>

              {repoError && (
                <p className="m-6 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                  {repoError}
                </p>
              )}

              {repoLoading ? (
                <p className="p-12 text-center text-sm text-slate-400">
                  Syncing repositories...
                </p>
              ) : repositories.length === 0 ? (
                <div className="p-12 text-center">
                  <FolderGit2
                    size={30}
                    className="mx-auto text-slate-500"
                  />
                  <p className="mt-3 text-sm text-slate-300">
                    No repositories found
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Make sure GitHub is connected, then try syncing.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {repositories.map((repo) => (
                    <div
                      key={repo._id}
                      className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <a
                          href={repo.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 text-sm font-medium text-white hover:text-indigo-400"
                        >
                          <FolderGit2
                            size={16}
                            className="shrink-0 text-indigo-400"
                          />
                          <span className="truncate">{repo.fullName}</span>
                          <ExternalLink
                            size={13}
                            className="shrink-0 text-slate-500"
                          />
                        </a>
                        <p className="mt-2 text-xs text-slate-500">
                          {repo.description || 'No description provided'}
                        </p>
                        <p className="mt-2 text-xs text-slate-600">
                          Default branch: {repo.defaultBranch || 'Not specified'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-400">
                          {repo.isPrivate ? (
                            <Lock size={12} />
                          ) : (
                            <Globe size={12} />
                          )}
                          {repo.isPrivate ? 'Private' : 'Public'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activePage === 'Pull Requests' && (
            <PullRequests repositories={repositories} />
          )}

          {activePage === 'Analytics' && <Analytics />}

          {activePage !== 'Overview' &&
            activePage !== 'Repositories' &&
            activePage !== 'Pull Requests' &&
            activePage !== 'Analytics' && (
              <section className="rounded-xl border border-white/[0.07] bg-[#101725] p-8">
                <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
                  Workspace
                </p>
                <h2 className="mt-3 text-2xl font-semibold text-white">
                  {activePage}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  {activePage === 'Code Intelligence'
                    ? 'Explore code quality insights and intelligent analysis.'
                    : 'Manage your workspace preferences.'}
                </p>
                <div className="mt-8 rounded-lg border border-dashed border-white/10 p-8 text-center">
                  <p className="text-sm font-medium text-slate-300">
                    Nothing to display yet
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    This section will be available as we build the project features.
                  </p>
                </div>
              </section>
            )}

          {repoError && activePage === 'Overview' && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {repoError}
            </p>
          )}

          <footer className="flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-5 text-xs text-slate-600 sm:flex-row">
            <p>AI PR Intelligence System</p>
            <p>Code intelligence for safer software delivery</p>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
