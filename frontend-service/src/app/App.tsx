import { AppErrorBoundary } from './AppErrorBoundary'
import { AppProviders } from './providers'
import { AppRoutes } from './routes'

export function App() {
  return (
    <AppProviders>
      <AppErrorBoundary>
        <AppRoutes />
      </AppErrorBoundary>
    </AppProviders>
  )
}
