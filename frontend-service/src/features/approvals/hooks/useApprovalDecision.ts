import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ApiRequestError } from '../../../services/apiError'
import { formErrorMessage } from '../../../utils/forms'
import { useApprovalWorkspace } from './approval-context'
import {
  approveApproval,
  delegateApproval,
  rejectApproval,
  requestApprovalInformation,
  returnApproval,
} from '../services/approvalApi'
import type { DecisionAction } from '../workflow'
import { isConcurrentConflict } from '../workflow'

type DecisionInput = {
  action: DecisionAction
  reason: string
  delegateUserId?: string
}

export function useApprovalDecision() {
  const { approval, refresh } = useApprovalWorkspace()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: DecisionInput) => {
      if (approval.version == null) {
        return Promise.reject(
          new ApiRequestError('This approval did not include a version, so the decision was not sent.', 0, 'MISSING_VERSION', []),
        )
      }
      const body = { version: approval.version, reason: input.reason.trim() }
      switch (input.action) {
        case 'approve':
          return approveApproval(approval.id, body)
        case 'reject':
          return rejectApproval(approval.id, body)
        case 'return':
          return returnApproval(approval.id, body)
        case 'request-information':
          return requestApprovalInformation(approval.id, body)
        case 'delegate':
          return delegateApproval(approval.id, { ...body, delegateUserId: input.delegateUserId ?? '' })
        default:
          return Promise.reject(new ApiRequestError('Choose a decision', 0, 'UNKNOWN', []))
      }
    },
    onSuccess: (next) => {
      setError(null)
      setSuccess(`The approval service recorded the decision. Status is now ${next.status ?? 'updated'}.`)
      refresh()
    },
  })

  async function submit(input: DecisionInput) {
    setSuccess(null)
    setError(null)
    try {
      await mutation.mutateAsync(input)
    } catch (caught) {
      if (isConcurrentConflict(caught)) {
        refresh()
      }
      const message = formErrorMessage(caught, 'The decision could not be submitted')
      setError(
        isConcurrentConflict(caught)
          ? `${message} The approval was reloaded. Review the latest state before you submit again.`
          : message,
      )
    }
  }

  return { submit, error, success, submitting: mutation.isPending }
}
