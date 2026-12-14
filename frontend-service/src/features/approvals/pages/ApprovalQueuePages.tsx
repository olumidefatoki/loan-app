import { ApprovalWorkTable } from '../components/ApprovalWorkTable'

export function PendingApprovalsPage() {
  return (
    <ApprovalWorkTable
      title="My pending approvals"
      description="Open approvals the service assigned to you. Makers are left out of their own requests. Expiry and superseded records are applied before this page is returned."
    />
  )
}

export function ApprovalQueuePage() {
  return (
    <ApprovalWorkTable
      title="Approval queue"
      description="This queue is the open work assigned to you: requests in your branches that match your stage role and delegated limit, plus requests assigned to you."
    />
  )
}
