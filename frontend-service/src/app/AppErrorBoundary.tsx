import { Component, type ReactNode } from 'react'
import { ErrorState } from '../components/feedback/ErrorState'

type AppErrorBoundaryProps = {
  children: ReactNode
}

type AppErrorBoundaryState = {
  failed: boolean
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <ErrorState
          title="Something went wrong"
          message="Reload the page and try again. If this continues, contact your administrator and quote the time of the error."
        />
      )
    }
    return this.props.children
  }
}
