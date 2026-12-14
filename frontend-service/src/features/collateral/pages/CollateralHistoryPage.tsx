import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { AuditHistory } from '../components/AuditHistory'
import { useCollateralWorkspace } from '../hooks/collateral-context'

export function CollateralHistoryPage() {
  useDocumentTitle('Collateral audit history')
  const workspace = useCollateralWorkspace()
  return <AuditHistory entityType="collateral" entityId={workspace.collateralId} />
}
