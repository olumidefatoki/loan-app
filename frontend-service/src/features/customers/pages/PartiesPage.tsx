import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { PartyManager } from '../components/PartyManager'
import { useCustomerBundle } from '../hooks/useCustomerBundle'

export function PartiesPage() {
  useDocumentTitle('Directors and beneficial owners')
  const bundle = useCustomerBundle()
  if (!bundle.customer || !bundle.customerId) {
    return null
  }
  return (
    <PartyManager
      customerId={bundle.customerId}
      directors={bundle.customer.directors ?? []}
      owners={bundle.customer.beneficialOwners ?? []}
      canWrite={bundle.canWrite}
    />
  )
}
