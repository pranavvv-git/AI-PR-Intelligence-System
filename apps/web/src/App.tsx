import { useEffect, useState } from 'react'
import {
  GitPullRequest,
  LayoutDashboard,
  ShieldCheck,
  FolderGit2,
  ChartNoAxesCombined,
  Settings,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Code2,
  ExternalLink,
  RefreshCw,
  Lock,
  Globe,
  Sparkles,
  ShieldAlert,
  Menu,
  X,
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
  const [, setLoading] = useState(true)
  const [repoLoading, setRepoLoading] = useState(false)
  const [repoError, setRepoError] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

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
        error instanceof Error ? error.message : 'Repository sync failed',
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

  const changePage = (page: string) => {
    setActivePage(page)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isOverview = activePage === 'Overview'

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#080808] text-neutral-200">

      {/* Background atmosphere */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-1/2 h-[650px] w-[900px] -translate-x-1/2 rounded-full bg-white/[0.035] blur-[150px]" />
        <div className="absolute right-[-15%] top-[20%] h-[450px] w-[450px] rounded-full bg-white/[0.018] blur-[150px]" />
      </div>

      {/* Horizontal navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080808]/90 backdrop-blur-2xl">
        <div className="mx-auto flex h-[76px] max-w-[1500px] items-center justify-between gap-5 px-5 sm:px-8">

          {/* Brand */}
          <button
            type="button"
            onClick={() => changePage('Overview')}
            className="flex shrink-0 items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white">
              <ShieldCheck size={19} />
            </div>

            <div className="text-left">
              <p className="text-xs font-semibold tracking-wide text-white sm:text-sm">
                AI PR Intelligence
              </p>
              <p className="mt-0.5 text-[9px] uppercase tracking-[0.17em] text-neutral-600">
                Developer Platform
              </p>
            </div>
          </button>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 xl:flex">
            {navigation.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => changePage(item.label)}
                className={`rounded-lg px-3 py-2.5 text-xs transition duration-200 ${
                  activePage === item.label
                    ? 'bg-white/[0.09] text-white'
                    : 'text-neutral-500 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-3">
            {user && (
              <div className="hidden items-center gap-2 lg:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span className="max-w-[100px] truncate text-xs text-neutral-500">
                  {user.username}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={user ? syncRepositories : connectGitHub}
              disabled={repoLoading}
              className="flex items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 text-xs font-semibold text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
            >
              {user ? (
                <RefreshCw
                  size={14}
                  className={repoLoading ? 'animate-spin' : ''}
                />
              ) : (
                <GitPullRequest size={14} />
              )}

              {repoLoading
                ? 'Syncing...'
                : user
                  ? 'Sync GitHub'
                  : 'Connect GitHub'}
            </button>

            <button
              type="button"
              aria-label="Toggle navigation"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg border border-white/10 p-2 text-neutral-300 xl:hidden"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <nav className="border-t border-white/[0.08] bg-[#0b0b0b] px-5 py-3 xl:hidden">
            <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-2 sm:grid-cols-3">
              {navigation.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => changePage(item.label)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-3 text-left text-xs transition ${
                    activePage === item.label
                      ? 'bg-white/[0.1] text-white'
                      : 'text-neutral-500 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <item.icon size={15} />
                  {item.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => changePage('Settings')}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-xs text-neutral-500 hover:bg-white/[0.04] hover:text-white"
              >
                <Settings size={15} />
                Settings
              </button>
            </div>
          </nav>
        )}

        {/* Compact navigation for medium screens */}
        <nav className="flex gap-1 overflow-x-auto border-t border-white/[0.06] px-4 py-2 xl:hidden">
          {navigation.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => changePage(item.label)}
              className={`shrink-0 rounded-lg px-3 py-2 text-[11px] transition ${
                activePage === item.label
                  ? 'bg-white/[0.1] text-white'
                  : 'text-neutral-500 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main content */}
      <main className="relative mx-auto min-h-screen max-w-[1500px] px-5 sm:px-8">

        {/* Hero */}
        {isOverview && (
          <section className="relative flex min-h-[570px] flex-col justify-center overflow-hidden border-b border-white/[0.07] py-20 sm:min-h-[620px] sm:py-28">

            {/* Abstract light curve atmosphere */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -right-40 top-20 h-[420px] w-[850px] rotate-[-19deg] rounded-[50%] border-t border-white/[0.10] blur-[1px]" />
              <div className="absolute -right-40 top-24 h-[420px] w-[850px] rotate-[-19deg] rounded-[50%] border-t border-white/[0.06] blur-xl" />
              <div className="absolute right-[-10%] top-28 h-[380px] w-[600px] rounded-full bg-white/[0.025] blur-[110px]" />
              <div className="absolute bottom-0 left-0 h-40 w-full bg-gradient-to-t from-[#080808] to-transparent" />
            </div>

            <div className="relative z-10 max-w-4xl">
              <div className="mb-8 inline-flex items-center gap-2 text-xs text-neutral-400">
                <Sparkles size={14} />
                <span>Intelligent Developer Platform</span>
              </div>

              <h1 className="max-w-5xl text-5xl font-semibold leading-[1.08] tracking-[-0.055em] text-white sm:text-6xl lg:text-7xl xl:text-[88px]">
                AI PR Intelligence
                <span className="mt-1 block text-neutral-400">
                  System.
                </span>
              </h1>

              <p className="mt-7 max-w-2xl text-sm leading-7 text-neutral-400 sm:text-base sm:leading-8">
                Understand every pull request. Detect security risks.
                Improve code quality with intelligent analysis built
                for modern software engineering teams.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => changePage('Pull Requests')}
                  className="flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-xs font-semibold text-black transition hover:bg-neutral-200"
                >
                  Explore workspace
                  <ArrowUpRight size={15} />
                </button>

                <button
                  type="button"
                  onClick={user ? syncRepositories : connectGitHub}
                  disabled={repoLoading}
                  className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.035] px-5 py-3 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/[0.07] disabled:opacity-50"
                >
                  {user ? 'Sync repositories' : 'Connect GitHub'}
                  <GitPullRequest size={14} />
                </button>
              </div>
            </div>

            {/* Platform highlights */}
            <div className="relative z-10 mt-20 grid grid-cols-2 gap-6 border-t border-white/[0.08] pt-7 sm:grid-cols-4">
              {[
                { icon: Code2, label: 'AI Code Review' },
                { icon: ShieldAlert, label: 'Security Analysis' },
                { icon: AlertTriangle, label: 'PR Risk Intelligence' },
                { icon: ChartNoAxesCombined, label: 'Engineering Analytics' },
              ].map((feature) => (
                <div
                  key={feature.label}
                  className="flex items-center gap-3 text-neutral-400"
                >
                  <feature.icon size={17} className="shrink-0 text-neutral-300" />
                  <span className="text-xs">{feature.label}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Workspace content */}
        <div className="relative mx-auto max-w-[1400px] space-y-8 py-10 sm:py-12">

          {/* Page heading for inner pages */}
          {!isOverview && (
            <section className="border-b border-white/[0.07] pb-7">
              <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-neutral-600">
                AI PR Intelligence / Workspace
              </p>

              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {activePage}
              </h1>

              <p className="mt-3 text-sm text-neutral-500">
                {activePage === 'Pull Requests'
                  ? 'Review pull requests, analyze code quality and understand release risks.'
                  : activePage === 'Repositories'
                    ? 'Explore and manage your connected GitHub repositories.'
                    : activePage === 'Analytics'
                      ? 'Engineering performance, code quality and security insights.'
                      : 'Intelligent insights for your software engineering workflow.'}
              </p>
            </section>
          )}

          {/* Overview content */}
          {isOverview && (
            <>
              <section>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-600">
                      Your workspace
                    </p>
                    <h2 className="mt-2 text-xl font-semibold text-white">
                      Welcome back, {displayName}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Your developer activity at a glance.
                    </p>
                  </div>

                  <span className="text-[10px] text-neutral-600">
                    {user ? 'GitHub connected' : 'GitHub not connected'}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: 'Repositories',
                      value: repositories.length,
                      icon: FolderGit2,
                      description: 'Synced from GitHub',
                    },
                    {
                      label: 'Total Pull Requests',
                      value: '-',
                      icon: GitPullRequest,
                      description: 'PR overview',
                    },
                    {
                      label: 'Reviews Completed',
                      value: '-',
                      icon: CheckCircle2,
                      description: 'AI review activity',
                    },
                    {
                      label: 'High Risk PRs',
                      value: '-',
                      icon: AlertTriangle,
                      description: 'Risk intelligence',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-white/[0.07] bg-[#101010] p-5 transition hover:border-white/[0.15]"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-neutral-500">
                          {stat.label}
                        </p>
                        <stat.icon size={17} className="text-neutral-400" />
                      </div>

                      <p className="mt-5 text-3xl font-semibold text-white">
                        {stat.value}
                      </p>

                      <p className="mt-2 text-[11px] text-neutral-600">
                        {stat.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Repository preview */}
              <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Connected Repositories
                    </h3>
                    <p className="mt-1 text-xs text-neutral-600">
                      {repositories.length} repositories synced from GitHub
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => changePage('Repositories')}
                    className="flex items-center gap-1.5 text-xs text-neutral-400 transition hover:text-white"
                  >
                    View all
                    <ArrowUpRight size={14} />
                  </button>
                </div>

                {repositories.length === 0 ? (
                  <div className="mt-6 rounded-lg border border-dashed border-white/10 py-12 text-center">
                    <FolderGit2
                      size={27}
                      className="mx-auto text-neutral-600"
                    />
                    <p className="mt-3 text-sm text-neutral-300">
                      No repositories synced yet
                    </p>
                    <p className="mt-2 text-xs text-neutral-600">
                      Connect GitHub to import your repositories.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 grid gap-3 md:grid-cols-2">
                    {repositories.slice(0, 4).map((repo) => (
                      <a
                        key={repo._id}
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-lg border border-white/[0.07] bg-white/[0.015] p-4 transition hover:border-white/20 hover:bg-white/[0.035]"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <FolderGit2
                              size={16}
                              className="shrink-0 text-neutral-500 group-hover:text-white"
                            />
                            <p className="truncate text-sm font-medium text-neutral-200 group-hover:text-white">
                              {repo.name}
                            </p>
                          </div>
                          <ExternalLink
                            size={14}
                            className="shrink-0 text-neutral-600"
                          />
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-5 text-neutral-600">
                          {repo.description || 'No description provided'}
                        </p>
                      </a>
                    ))}
                  </div>
                )}
              </section>

              {/* Error */}
              {repoError && (
                <p className="rounded-lg border border-white/10 bg-white/[0.04] p-3 text-sm text-neutral-300">
                  {repoError}
                </p>
              )}
            </>
          )}

          {/* Repositories */}
          {activePage === 'Repositories' && (
            <section className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#101010]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] p-6">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Your repositories
                  </h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    {repositories.length} repositories synced from GitHub
                  </p>
                </div>

                <button
                  type="button"
                  onClick={syncRepositories}
                  disabled={!user || repoLoading}
                  className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-xs text-neutral-300 transition hover:border-white/25 hover:bg-white/[0.05] disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={repoLoading ? 'animate-spin' : ''}
                  />
                  Sync repositories
                </button>
              </div>

              {repoError && (
                <p className="m-6 rounded-lg border border-white/10 bg-white/[0.04] p-3 text-sm text-neutral-300">
                  {repoError}
                </p>
              )}

              {repoLoading ? (
                <p className="p-12 text-center text-sm text-neutral-500">
                  Syncing repositories...
                </p>
              ) : repositories.length === 0 ? (
                <div className="p-12 text-center">
                  <FolderGit2 size={30} className="mx-auto text-neutral-600" />
                  <p className="mt-3 text-sm text-neutral-300">
                    No repositories found
                  </p>
                  <p className="mt-2 text-xs text-neutral-600">
                    Connect GitHub, then try syncing.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {repositories.map((repo) => (
                    <div
                      key={repo._id}
                      className="flex flex-col justify-between gap-4 p-5 transition hover:bg-white/[0.02] sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <a
                          href={repo.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 text-sm font-medium text-neutral-200 hover:text-white"
                        >
                          <FolderGit2 size={16} className="shrink-0 text-neutral-500" />
                          <span className="truncate">{repo.fullName}</span>
                          <ExternalLink size={13} className="shrink-0 text-neutral-600" />
                        </a>

                        <p className="mt-2 text-xs text-neutral-500">
                          {repo.description || 'No description provided'}
                        </p>

                        <p className="mt-2 text-xs text-neutral-700">
                          Default branch: {repo.defaultBranch || 'Not specified'}
                        </p>
                      </div>

                      <span className="flex w-fit items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-neutral-400">
                        {repo.isPrivate ? <Lock size={12} /> : <Globe size={12} />}
                        {repo.isPrivate ? 'Private' : 'Public'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Pull Requests */}
          {activePage === 'Pull Requests' && (
            <PullRequests repositories={repositories} />
          )}

          {/* Analytics */}
          {activePage === 'Analytics' && <Analytics />}

          {/* Code Intelligence */}
          {activePage === 'Code Intelligence' && (
            <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                  <Code2 size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Code Intelligence
                  </h2>
                  <p className="mt-1 text-xs text-neutral-500">
                    Intelligent code analysis workspace
                  </p>
                </div>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/[0.07] p-5">
                  <Code2 size={19} className="text-neutral-400" />
                  <h3 className="mt-4 text-sm font-medium text-white">
                    AI Code Review
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-neutral-500">
                    Analyze pull requests for code quality and improvement opportunities.
                  </p>
                  <button
                    type="button"
                    onClick={() => changePage('Pull Requests')}
                    className="mt-5 text-xs text-neutral-300 hover:text-white"
                  >
                    Explore pull requests →
                  </button>
                </div>

                <div className="rounded-xl border border-white/[0.07] p-5">
                  <ShieldAlert size={19} className="text-neutral-400" />
                  <h3 className="mt-4 text-sm font-medium text-white">
                    Security Intelligence
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-neutral-500">
                    Review security findings and understand potential risks.
                  </p>
                  <button
                    type="button"
                    onClick={() => changePage('Pull Requests')}
                    className="mt-5 text-xs text-neutral-300 hover:text-white"
                  >
                    Explore security analysis →
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Settings */}
          {activePage === 'Settings' && (
            <section className="rounded-xl border border-white/[0.07] bg-[#101010] p-6">
              <div className="flex items-center gap-3">
                <Settings size={20} className="text-neutral-400" />
                <h2 className="text-lg font-semibold text-white">
                  Workspace Settings
                </h2>
              </div>

              <div className="mt-7 flex items-center justify-between gap-4 rounded-lg border border-white/[0.07] p-4">
                <div>
                  <p className="text-sm font-medium text-white">
                    GitHub Account
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {user ? `Connected as ${user.username}` : 'Not connected'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={user ? syncRepositories : connectGitHub}
                  disabled={repoLoading}
                  className="rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black disabled:opacity-50"
                >
                  {user ? 'Sync account' : 'Connect'}
                </button>
              </div>
            </section>
          )}

          {/* Footer */}
          <footer className="flex flex-col justify-between gap-3 border-t border-white/[0.07] pt-6 text-xs text-neutral-600 sm:flex-row">
            <p>© 2026 AI PR Intelligence System</p>
            <p>Intelligent code review. Safer software delivery.</p>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
