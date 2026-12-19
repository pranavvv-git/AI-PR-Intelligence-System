import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import LandingPage from './LandingPage'

type LandingPageTestProps = ComponentProps<typeof LandingPage>

const createProps = (
  overrides: Partial<LandingPageTestProps> = {},
): LandingPageTestProps => ({
  connected: false,
  syncing: false,
  repositoryCount: 13,
  onConnect: vi.fn(),
  onSync: vi.fn(),
  onExplore: vi.fn(),
  onNavigate: vi.fn(),
  ...overrides,
})

describe('LandingPage', () => {
  it('renders the main landing page content', () => {
    render(<LandingPage {...createProps()} />)

    expect(
      screen.getAllByRole('heading').length,
    ).toBeGreaterThan(0)

    expect(screen.getByText('AI PR Intelligence')).toBeInTheDocument()

    expect(
      screen.getByText('Everything your code review needs.'),
    ).toBeInTheDocument()
  })

  it('displays the repository count', () => {
    render(
      <LandingPage {...createProps({ repositoryCount: 13 })} />,
    )

    expect(screen.getByText('13')).toBeInTheDocument()
  })

  it('shows Connect GitHub when not connected', () => {
    render(<LandingPage {...createProps()} />)

    expect(
      screen.getAllByRole('button', {
        name: /connect github/i,
      }).length,
    ).toBeGreaterThan(0)
  })

  it('calls onExplore when the disconnected workspace CTA is clicked', () => {
    const props = createProps()

    render(<LandingPage {...props} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: /explore workspace/i,
      }),
    )

    expect(props.onExplore).toHaveBeenCalledTimes(1)
    expect(props.onConnect).not.toHaveBeenCalled()
  })

  it('calls onSync when GitHub is already connected', () => {
    const props = createProps({ connected: true })

    render(<LandingPage {...props} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: /sync github repositories/i,
      }),
    )

    expect(props.onSync).toHaveBeenCalledTimes(1)
    expect(props.onConnect).not.toHaveBeenCalled()
  })

  it('shows the syncing label and disables the sync button', () => {
    render(
      <LandingPage {...createProps({ syncing: true })} />,
    )

    expect(
      screen.getByRole('button', {
        name: /syncing repositories/i,
      }),
    ).toBeDisabled()
  })

  it('displays the connected GitHub status', () => {
    render(
      <LandingPage {...createProps({ connected: true })} />,
    )

    expect(
      screen.getByText('GitHub connected'),
    ).toBeInTheDocument()
  })

  it('displays the ready-to-connect status when disconnected', () => {
    render(<LandingPage {...createProps()} />)

    expect(
      screen.getByText('Ready to connect'),
    ).toBeInTheDocument()
  })

  it('calls onExplore from the workspace navigation button', () => {
    const props = createProps()

    render(<LandingPage {...props} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Workspace',
      }),
    )

    expect(props.onExplore).toHaveBeenCalledTimes(1)
  })

  it('uses onNavigate when a feature card is clicked', () => {
    const props = createProps()

    render(<LandingPage {...props} />)

    const heading = screen.getByRole('heading', {
      name: 'Repository Health',
    })

    const featureCard = heading.closest('button')

    expect(featureCard).not.toBeNull()

    fireEvent.click(featureCard!)

    expect(props.onNavigate).toHaveBeenCalledWith(
      'Repository Health',
    )

    expect(props.onExplore).not.toHaveBeenCalled()
  })

  it('falls back to onExplore when onNavigate is not provided', () => {
    const props = createProps({
      onNavigate: undefined,
    })

    render(<LandingPage {...props} />)

    const heading = screen.getByRole('heading', {
      name: 'Engineering Analytics',
    })

    const featureCard = heading.closest('button')

    expect(featureCard).not.toBeNull()

    fireEvent.click(featureCard!)

    expect(props.onExplore).toHaveBeenCalledTimes(1)
  })

  it('opens and closes the mobile navigation menu', () => {
    render(<LandingPage {...createProps()} />)

    const toggle = screen.getByRole('button', {
      name: 'Toggle navigation',
    })

    expect(
      document.querySelector('.landing-mobile-menu'),
    ).not.toBeInTheDocument()

    fireEvent.click(toggle)

    expect(
      document.querySelector('.landing-mobile-menu'),
    ).toBeInTheDocument()

    fireEvent.click(toggle)

    expect(
      document.querySelector('.landing-mobile-menu'),
    ).not.toBeInTheDocument()
  })

  it('closes the mobile menu when a navigation link is clicked', () => {
    render(<LandingPage {...createProps()} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Toggle navigation',
      }),
    )

    const mobileMenu = document.querySelector(
      '.landing-mobile-menu',
    )

    expect(mobileMenu).toBeInTheDocument()

    const featuresLink = mobileMenu?.querySelector(
      'a[href="#features"]',
    )

    expect(featuresLink).not.toBeNull()

    fireEvent.click(featuresLink!)

    expect(
      document.querySelector('.landing-mobile-menu'),
    ).not.toBeInTheDocument()
  })

  it('renders all six feature cards', () => {
    render(<LandingPage {...createProps()} />)

    const features = [
      'AI PR Summary',
      'Security Intelligence',
      'Merge Readiness',
      'Repository Health',
      'Engineering Analytics',
      'Developer-first workflow',
    ]

    features.forEach((feature) => {
      expect(
        screen.getAllByText(feature, {
          exact: false,
        }).length,
      ).toBeGreaterThan(0)
    })
  })

  it('renders all three workflow steps', () => {
    render(<LandingPage {...createProps()} />)

    expect(
      screen.getAllByText('Connect GitHub').length,
    ).toBeGreaterThan(0)

    expect(
      screen.getAllByText('Explore changes').length,
    ).toBeGreaterThan(0)

    expect(
      screen.getAllByText('Make informed decisions').length,
    ).toBeGreaterThan(0)
  })
})
