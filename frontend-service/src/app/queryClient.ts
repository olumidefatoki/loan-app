import { QueryClient } from '@tanstack/react-query'
import { ApiRequestError } from '../services/apiError'

const NON_RETRYABLE = new Set([400, 401, 403, 404, 409, 423, 429])

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiRequestError && NON_RETRYABLE.has(error.status)) {
          return false
        }
        return failureCount < 1
      },
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: {
      retry: false,
    },
  },
})
