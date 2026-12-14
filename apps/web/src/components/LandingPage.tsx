import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  GitPullRequest,
  Code2,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Sparkles,
  GitBranch,
  LockKeyhole,
  ChartNoAxesCombined,
  Zap,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'

type LandingPageProps = {
  connected: boolean
  syncing: boolean
  repositoryCount: number
  onConnect: () => void
  onSync: () => void
  onExplore: () => void
  onNavigate?: (page: string) => void
}

function LandingPage({
  connected,
  syncing,
  repositoryCount,
  onConnect,
  onSync,
  onExplore,
  onNavigate,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleConnect = () => {
    if (connected) {
      onSync()
    } else {
      onConnect()
    }
  }

  const handleFeatureClick = (page: string) => {
    setMobileMenuOpen(false)

    if (onNavigate) {
      onNavigate(page)
    } else {
      onExplore()
    }
  }

  const features = [
    {
      icon: Code2,
      title: 'AI PR Summary',
      description:
        'Understand the purpose and important changes in every pull request.',
      page: 'Pull Requests',
    },
    {
      icon: ShieldAlert,
      title: 'Security Intelligence',
      description:
        'Surface security findings and make potential risks easier to understand.',
      page: 'Pull Requests',
    },
    {
      icon: Activity,
      title: 'Merge Readiness',
      description:
        'Review available evidence before deciding whether a change is ready.',
      page: 'Pull Requests',
    },
    {
      icon: GitBranch,
      title: 'Repository Health',
      description:
        'Track repository quality, activity, and maintenance signals.',
      page: 'Repository Health',
    },
    {
      icon: ChartNoAxesCombined,
      title: 'Engineering Analytics',
      description:
        'Explore engineering activity and quality trends in one place.',
      page: 'Analytics',
    },
    {
      icon: LockKeyhole,
      title: 'Developer-first workflow',
      description:
        'Connect GitHub and bring your repositories into one workspace.',
      page: 'Settings',
    },
  ]

  return (
    <div className="landing-page min-h-screen overflow-hidden text-slate-900">
      <div className="landing-orb landing-orb-one" />
      <div className="landing-orb landing-orb-two" />

      {/* Navigation */}
      <header className="relative z-30 mx-auto max-w-7xl px-5 pt-5 sm:px-8">
        <nav className="landing-nav flex items-center justify-between rounded-2xl px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onExplore}
            className="flex items-center gap-3"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <ShieldCheck size={22} />
            </span>
            <span className="text-left">
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                AI PR Intelligence
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-600">
                Developer Platform
              </span>
            </span>
          </button>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="landing-nav-link">
              Features
            </a>
            <a href="#workflow" className="landing-nav-link">
              How it works
            </a>
            <a href="#platform" className="landing-nav-link">
              Platform
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={onExplore}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:text-blue-700"
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={handleConnect}
              disabled={syncing}
              className="landing-primary-button disabled:opacity-60"
            >
              {connected ? 'Sync GitHub' : 'Connect GitHub'}
              <ArrowUpRight size={15} />
            </button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-xl border border-blue-100 bg-white/80 p-2 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="landing-mobile-menu mt-2 flex flex-col gap-4 rounded-2xl p-5 md:hidden">
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>
              Features
            </a>
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)}>
              How it works
            </a>
            <a href="#platform" onClick={() => setMobileMenuOpen(false)}>
              Platform
            </a>
            <button
              type="button"
              onClick={onExplore}
              className="landing-primary-button justify-center"
            >
              Open workspace <ArrowRight size={16} />
            </button>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-20 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 lg:pb-32 lg:pt-28">
          <div className="relative z-10">
            <div className="landing-eyebrow mb-7 inline-flex items-center gap-2 rounded-full px-4 py-2">
              <Sparkles size={14} className="text-blue-600" />
              Intelligent software engineering
            </div>

            <h1 className="max-w-3xl text-5xl font-bold leading-[1.08] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[70px]">
              Understand every
              <span className="landing-gradient-text block">
                pull request.
              </span>
              Build better software.
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Review code smarter, detect security risks earlier, and
              understand the impact of every change with one intelligent
              developer platform.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleConnect}
                disabled={syncing}
                className="landing-primary-button px-7 py-4 text-sm"
              >
                {syncing
                  ? 'Syncing repositories...'
                  : connected
                    ? 'Sync GitHub repositories'
                    : 'Connect GitHub'}
                <ArrowRight size={17} />
              </button>

              <button
                type="button"
                onClick={onExplore}
                className="landing-secondary-button px-7 py-4 text-sm"
              >
                Explore workspace
                <ArrowUpRight size={16} />
              </button>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600" />
                GitHub integration
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600" />
                Intelligent analysis
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600" />
                Developer focused
              </span>
            </div>
          </div>

          {/* Product visual */}
          <div
            id="platform"
            className="relative mx-auto w-full max-w-[590px] lg:ml-auto"
          >
            <div className="landing-visual-glow" />

            <div className="landing-dashboard-card relative z-10 overflow-hidden rounded-[26px] p-4 sm:p-6">
              <div className="flex items-center justify-between border-b border-blue-100 pb-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <ShieldCheck size={17} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      PR Intelligence
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Developer workspace
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700">
                  ● System ready
                </span>
              </div>

              <div className="py-5">
                <p className="text-xs font-semibold text-slate-500">
                  Repository overview
                </p>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div className="landing-metric">
                    <GitBranch size={17} className="text-blue-600" />
                    <p className="mt-3 text-xl font-bold text-slate-900">
                      {repositoryCount}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Repositories
                    </p>
                  </div>
                  <div className="landing-metric">
                    <GitPullRequest size={17} className="text-indigo-600" />
                    <p className="mt-3 text-xl font-bold text-slate-900">
                      PRs
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Analysis
                    </p>
                  </div>
                  <div className="landing-metric">
                    <ShieldAlert size={17} className="text-emerald-600" />
                    <p className="mt-3 text-xl font-bold text-slate-900">
                      AI
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Insights
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Intelligence modules
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Your code quality toolkit
                    </p>
                  </div>
                  <Sparkles size={17} className="text-blue-500" />
                </div>

                <div className="mt-4 space-y-3">
                  {[
                    {
                      icon: Code2,
                      title: 'AI Code Review',
                      subtitle: 'Understand code changes',
                      color: 'text-blue-600',
                      bg: 'bg-blue-50',
                      page: 'Pull Requests',
                    },
                    {
                      icon: ShieldAlert,
                      title: 'Security Intelligence',
                      subtitle: 'Identify potential risks',
                      color: 'text-violet-600',
                      bg: 'bg-violet-50',
                      page: 'Pull Requests',
                    },
                    {
                      icon: Activity,
                      title: 'Merge Readiness',
                      subtitle: 'Evaluate release confidence',
                      color: 'text-emerald-600',
                      bg: 'bg-emerald-50',
                      page: 'Pull Requests',
                    },
                  ].map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => handleFeatureClick(item.page)}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.bg} ${item.color}`}
                      >
                        <item.icon size={18} />
                      </span>
                      <span>
                        <span className="block text-xs font-semibold text-slate-800">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-[10px] text-slate-400">
                          {item.subtitle}
                        </span>
                      </span>
                      <ArrowUpRight
                        size={15}
                        className="ml-auto text-slate-400"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-blue-50/80 px-4 py-3">
                <span className="text-[11px] font-semibold text-blue-900">
                  Connected developer platform
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-blue-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {connected ? 'GitHub connected' : 'Ready to connect'}
                </span>
              </div>
            </div>

            <div className="landing-float-card landing-float-left">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck size={19} />
              </span>
              <span>
                <span className="block text-xs font-bold text-slate-800">
                  Security insights
                </span>
                <span className="mt-1 block text-[10px] text-slate-500">
                  Risk-aware development
                </span>
              </span>
            </div>

            <div className="landing-float-card landing-float-right">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Zap size={19} />
              </span>
              <span>
                <span className="block text-xs font-bold text-slate-800">
                  AI-powered review
                </span>
                <span className="mt-1 block text-[10px] text-slate-500">
                  Smarter code understanding
                </span>
              </span>
            </div>
          </div>
        </section>

        {/* Feature strip */}
        <section
          id="features"
          className="relative border-y border-blue-100/80 bg-white/45 py-8"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 sm:px-8 md:grid-cols-4">
            {[
              {
                icon: Code2,
                label: 'AI Code Review',
                page: 'Pull Requests',
              },
              {
                icon: ShieldAlert,
                label: 'Security Analysis',
                page: 'Pull Requests',
              },
              {
                icon: GitPullRequest,
                label: 'PR Risk Intelligence',
                page: 'Pull Requests',
              },
              {
                icon: ChartNoAxesCombined,
                label: 'Engineering Analytics',
                page: 'Analytics',
              },
            ].map((feature) => (
              <button
                key={feature.label}
                type="button"
                onClick={() => handleFeatureClick(feature.page)}
                className="flex items-center justify-center gap-3 rounded-lg py-2 text-sm font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
              >
                <feature.icon size={19} className="shrink-0 text-blue-600" />
                {feature.label}
              </button>
            ))}
          </div>
        </section>

        {/* Feature cards */}
        <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
              Built for better engineering
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Everything your code review needs.
            </h2>
            <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">
              Bring code understanding, security awareness, and release
              confidence into one connected workflow.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <button
                key={feature.title}
                type="button"
                onClick={() => handleFeatureClick(feature.page)}
                className="landing-feature-card group w-full cursor-pointer text-left transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-4"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                  <feature.icon size={22} />
                </span>

                <h3 className="mt-6 text-base font-bold text-slate-900">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {feature.description}
                </p>

                <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-blue-600">
                  Explore feature
                  <ArrowRight
                    size={15}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Workflow */}
        <section
          id="workflow"
          className="border-y border-blue-100 bg-white/55 py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                Simple workflow
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                From repository to insight.
              </h2>
            </div>

            <div className="mt-14 grid gap-8 md:grid-cols-3">
              {[
                {
                  number: '01',
                  title: 'Connect GitHub',
                  description:
                    'Authorize your GitHub account and sync your repositories.',
                },
                {
                  number: '02',
                  title: 'Explore changes',
                  description:
                    'Open pull requests and inspect code changes in your workspace.',
                },
                {
                  number: '03',
                  title: 'Make informed decisions',
                  description:
                    'Use review findings and risk insights to guide your workflow.',
                },
              ].map((step) => (
                <div
                  key={step.number}
                  className="border-t-2 border-blue-200 pt-6"
                >
                  <p className="text-sm font-bold text-blue-600">
                    {step.number}
                  </p>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-14 rounded-3xl bg-gradient-to-r from-blue-700 to-indigo-700 px-7 py-12 text-center text-white shadow-xl shadow-blue-900/15 sm:px-12">
              <GitBranch size={30} className="mx-auto" />
              <h2 className="mt-5 text-2xl font-bold sm:text-4xl">
                Bring intelligence to your workflow.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-blue-100">
                Connect your GitHub repositories and explore a smarter way to
                understand software changes.
              </p>
              <button
                type="button"
                onClick={handleConnect}
                disabled={syncing}
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-60"
              >
                {connected ? 'Sync repositories' : 'Connect GitHub'}
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:px-8">
        <p>© 2026 AI PR Intelligence System</p>
        <p>Intelligent code review. Safer software delivery.</p>
      </footer>
    </div>
  )
}

export default LandingPage
