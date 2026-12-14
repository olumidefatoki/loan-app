import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { AuditHistory } from '../components/AuditHistory'
import { useGuarantorWorkspace } from '../hooks/guarantor-context'

export function GuarantorHistoryPage() {
  useDocumentTitle('Guarantor audit history')
  const workspace = useGuarantorWorkspace()
  return <AuditHistory entityType="guarantor" entityId={workspace.guarantorId} />
}
