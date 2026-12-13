import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { DocumentManager } from '../components/DocumentManager'
import { useCustomerBundle } from '../hooks/useCustomerBundle'

export function CustomerDocumentsPage() {
  useDocumentTitle('Customer documents')
  const bundle = useCustomerBundle({ documents: true })
  if (!bundle.customer || !bundle.customerId) {
    return null
  }
  return (
    <DocumentManager
      customerId={bundle.customerId}
      customerType={bundle.customer.customerType}
      documents={bundle.documents}
      loading={bundle.documentsQuery.isLoading}
      error={bundle.documentsQuery.error}
      onRetry={() => void bundle.documentsQuery.refetch()}
      canWrite={bundle.canWrite}
    />
  )
}
