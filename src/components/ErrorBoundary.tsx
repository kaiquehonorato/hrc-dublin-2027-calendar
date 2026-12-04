import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

/** App-wide safety net: shows a branded panel instead of a blank page. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack)
  }

  private handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-page p-6">
        <div
          role="alert"
          className="max-w-md rounded-lg border border-gold bg-panel p-8 text-center"
        >
          <h1 className="font-sans text-2xl font-semibold text-gold">Something went wrong.</h1>
          <p className="mt-3 text-bone">Please reload the page to continue.</p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 rounded border border-gold px-5 py-2 text-gold hover:bg-gold hover:text-on-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-soft"
          >
            Reload
          </button>
        </div>
      </main>
    )
  }
}
