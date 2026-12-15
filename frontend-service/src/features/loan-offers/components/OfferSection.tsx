import { Stack } from '@mui/material'
import type { ReactNode } from 'react'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { PageHeader } from '../../../components/navigation/PageHeader'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { offersHome } from '../access'
import { textOr } from '../display'
import { useOfferWorkspace } from '../hooks/offer-context'

type OfferSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export function OfferSection({ title, description, children }: OfferSectionProps) {
  const { offer, portal } = useOfferWorkspace()
  useDocumentTitle(title)
  const reference = textOr(offer.reference, 'Offer')
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: 'Offers', to: offersHome(portal) },
          { label: reference, to: `${offersHome(portal)}/${offer.id}` },
          { label: title },
        ]}
        actions={offer.status ? <StatusChip status={offer.status} /> : undefined}
      />
      <Stack spacing={2}>{children}</Stack>
    </>
  )
}
