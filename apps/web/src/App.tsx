import { useState } from 'react'
import {
  Activity,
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
  Clock3,
  CheckCircle2,
  AlertTriangle,
  GitBranch,
  Code2,
} from 'lucide-react'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'Pull Requests', icon: GitPullRequest },
  { label: 'Repositories', icon: FolderGit2 },
  { label: 'Code Intelligence', icon: Code2 },
  { label: 'Analytics', icon: ChartNoAxesCombined },
]

function App() {
  const [activePage, setActivePage] = useState('Overview')
  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/[0.07] bg-[#0c111c] lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-white/[0.07] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <ShieldCheck size={23} />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white">AI PR Intelligence</h1>
            <p className="mt-1 text-[11px] text-slate-500">Developer platform</p>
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
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                  activePage === item.label
                    ? 'bg-indigo-500/10 font-medium text-indigo-400'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <item.icon size={18} />
                {item.label}
                {item.label === 'Pull Requests' && (
                  <span className="ml-auto rounded-md bg-white/[0.06] px-2 py-0.5 text-xs text-slate-400">
                    8
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/[0.07] p-4">
          <button type="button" onClick={() => setActivePage('Settings')} className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${activePage === 'Settings' ? 'bg-indigo-500/10 font-medium text-indigo-400' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'}`}>
            <Settings size={18} />
            Settings
          </button>
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500/15 text-sm font-semibold text-indigo-300">
              PT
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white">Developer</p>
              <p className="text-xs text-slate-500">Personal workspace</p>
            </div>
            <ChevronDown size={15} className="text-slate-500" />
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="flex h-20 items-center justify-between border-b border-white/[0.07] px-5 sm:px-8">
          <div>
            <p className="text-xs text-slate-500">Workspace / {activePage}</p>
            <h2 className="mt-1 text-lg font-semibold text-white">{activePage === 'Overview' ? 'Dashboard' : activePage}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="hidden items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 sm:flex">
              <Search size={15} />
              Search
              <span className="ml-3 rounded border border-white/10 px-1.5 py-0.5">/</span>
            </button>
            <button className="rounded-lg border border-white/10 p-2.5 text-slate-400 hover:text-white">
              <Bell size={17} />
            </button>
            <button className="flex items-center gap-2 rounded-lg bg-indigo-500 px-3 py-2.5 text-xs font-medium text-white transition hover:bg-indigo-400">
              <Plus size={15} />
              Connect repository
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-8 p-5 sm:p-8">
          {activePage === 'Overview' ? (
            <>
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm text-slate-400">Your engineering workspace</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                Welcome back, Developer
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Monitor code quality, review activity and release risks.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              System dashboard
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Total Pull Requests', value: '-', note: 'Awaiting GitHub connection', icon: GitPullRequest, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
              { label: 'Reviews Completed', value: '-', note: 'No review data yet', icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
              { label: 'High Risk PRs', value: '-', note: 'Risk analysis pending', icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10' },
              { label: 'Average Review Time', value: '-', note: 'No timing data yet', icon: Clock3, color: 'text-sky-400', bg: 'bg-sky-500/10' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/[0.07] bg-[#101725] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">{stat.label}</p>
                  <div className={`rounded-lg p-2 ${stat.bg} ${stat.color}`}>
                    <stat.icon size={18} />
                  </div>
                </div>
                <p className="mt-5 text-3xl font-semibold text-white">{stat.value}</p>
                <p className="mt-2 text-xs text-slate-500">{stat.note}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-5 xl:grid-cols-3">
            <div className="rounded-xl border border-white/[0.07] bg-[#101725] p-6 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-white">Pull Request Activity</h3>
                  <p className="mt-1 text-xs text-slate-500">Review activity across connected repositories</p>
                </div>
                <Activity size={19} className="text-indigo-400" />
              </div>
              <div className="flex min-h-64 flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400">
                  <ChartNoAxesCombined size={27} />
                </div>
                <p className="mt-4 text-sm font-medium text-slate-300">No activity to display</p>
                <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                  Connect a GitBranch repository to start tracking pull requests and review activity.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-[#101725] p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white">Risk Distribution</h3>
                <ShieldCheck size={19} className="text-emerald-400" />
              </div>
              <div className="flex min-h-64 flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck size={27} />
                </div>
                <p className="mt-4 text-sm font-medium text-slate-300">Awaiting analysis</p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  PR risk insights will appear here after code analysis is available.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-white/[0.07] bg-[#101725]">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
              <div>
                <h3 className="font-semibold text-white">Recent Pull Requests</h3>
                <p className="mt-1 text-xs text-slate-500">Latest activity from your repositories</p>
              </div>
              <button className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
                View all <ArrowUpRight size={14} />
              </button>
            </div>
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-slate-400">
                <GitPullRequest size={23} />
              </div>
              <p className="mt-4 text-sm font-medium text-slate-300">No pull requests yet</p>
              <p className="mt-2 text-xs text-slate-500">
                Your repository pull requests will appear here.
              </p>
              <button className="mt-5 flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:bg-white/[0.05]">
                <GitBranch size={15} />
                Connect GitHub
              </button>
            </div>
          </section>

            </>
          ) : (
            <section className="rounded-xl border border-white/[0.07] bg-[#101725] p-8">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">Workspace</p>
              <h2 className="mt-3 text-2xl font-semibold text-white">{activePage}</h2>
              <p className="mt-2 text-sm text-slate-400">
                {activePage === 'Pull Requests'
                  ? 'Review and inspect pull requests from your connected repositories.'
                  : activePage === 'Repositories'
                    ? 'Manage the GitHub repositories connected to your workspace.'
                    : activePage === 'Code Intelligence'
                      ? 'Explore code quality insights and intelligent analysis.'
                      : activePage === 'Analytics'
                        ? 'Track review activity, code quality and release risk trends.'
                        : 'Manage your workspace preferences and configuration.'}
              </p>
              <div className="mt-8 rounded-lg border border-dashed border-white/10 p-8 text-center">
                <p className="text-sm font-medium text-slate-300">Nothing to display yet</p>
                <p className="mt-2 text-xs text-slate-500">This section will be available as we build the project features.</p>
              </div>
            </section>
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
