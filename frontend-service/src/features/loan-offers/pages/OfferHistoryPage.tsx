import { Alert, Button, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { AuditTimeline } from '../../../components/common/AuditTimeline'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { formErrorMessage } from '../../../utils/forms'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { QueryState } from '../components/QueryState'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'
import { listAgreementVersions, listOfferAudit } from '../services/offerApi'
import { downloadAgreement, saveBlob, sha256Hex } from '../services'
import { downloadIsAuthentic } from '../workflow'

export function OfferHistoryPage() {
  const { offer, canAudit, portal } = useOfferWorkspace()
  const [page, setPage] = useState(0)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const versions = useQuery({
    queryKey: ['loan-offer-agreements', offer.id, offer.offerVersion],
    queryFn: () => listAgreementVersions(offer.id, offer.offerVersion ?? 0),
    enabled: (offer.offerVersion ?? 0) > 0,
  })
  const audit = useQuery({
    queryKey: ['loan-offer-audit', offer.id, page],
    queryFn: () => listOfferAudit(page, 20, offer.id),
    enabled: portal === 'STAFF' && canAudit,
  })

  async function onDownload(version: number | null, checksum: string | null, fileName: string | null) {
    if (version == null || !checksum) {
      setDownloadError('This agreement version has no checksum.')
      return
    }
    setDownloadError(null)
    try {
      const file = await downloadAgreement(offer.id, fileName ?? 'loan-agreement.pdf', version, 'LOAN')
      const digest = await sha256Hex(file.blob)
      if (!downloadIsAuthentic(checksum, file.headerChecksum, digest)) {
        setDownloadError('The file does not match the agreement checksum, so it was not saved.')
        return
      }
      saveBlob(file.blob, file.fileName)
    } catch (error) {
      setDownloadError(formErrorMessage(error, 'The agreement could not be downloaded.'))
    }
  }

  const events = (audit.data?.items ?? []).map((record) => ({
    id: record.id,
    title: labelOf(record.action),
    at: record.occurredAt,
    actor: [record.actor, record.actorRole].filter((part) => part && part.length > 0).join(' · '),
    detail: record.outcome ? `Outcome ${record.outcome}` : null,
  }))

  return (
    <OfferSection
      title="Offer history"
      description="Earlier agreement versions stay available from the offer service. Staff with audit access also see the offer audit trail."
    >
      {downloadError ? <Alert severity="error">{downloadError}</Alert> : null}
      <QueryState
        isLoading={versions.isLoading}
        error={versions.error}
        onRetry={() => void versions.refetch()}
        loadingLabel="Loading agreement history"
      >
        {(versions.data ?? []).length === 0 ? (
          <EmptyState title="No agreement history" description="The offer service has not returned an earlier agreement version." />
        ) : (
          <Stack spacing={2}>
            {(versions.data ?? []).map((item) => (
              <Stack key={`${item.offerVersion}-${item.checksumSha256}`} spacing={1}>
                <Typography variant="h3" component="h2">
                  Version {textOr(item.offerVersion)}
                </Typography>
                <FactList
                  group={`history-${item.offerVersion ?? 'unknown'}`}
                  figures={[
                    { label: 'Checksum', value: textOr(item.checksumSha256) },
                    { label: 'Frozen', value: formatWhen(item.frozenAt) },
                    { label: 'Superseded', value: item.supersededAt ? formatWhen(item.supersededAt) : 'Current' },
                    { label: 'Acceptance', value: item.acceptance?.acceptedAt ? formatWhen(item.acceptance.acceptedAt) : 'Not accepted' },
                    { label: 'Signature provider', value: labelOf(item.acceptance?.signatureProvider) },
                  ]}
                />
                <Button type="button" variant="outlined" onClick={() => void onDownload(item.offerVersion, item.checksumSha256, item.fileName)}>
                  Download this version
                </Button>
              </Stack>
            ))}
          </Stack>
        )}
      </QueryState>
      {portal === 'STAFF' && canAudit ? (
        <QueryState isLoading={audit.isLoading} error={audit.error} onRetry={() => void audit.refetch()} loadingLabel="Loading the offer audit trail">
          <Stack spacing={2}>
            <Typography variant="h3" component="h2">
              Audit trail
            </Typography>
            {audit.data && !audit.data.chainIntact ? <Alert severity="warning">The audit service reported that the hash chain is not intact.</Alert> : null}
            <AuditTimeline events={events} />
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
                Previous
              </Button>
              <Button
                type="button"
                disabled={!audit.data || (page + 1) * audit.data.size >= audit.data.total}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </Stack>
          </Stack>
        </QueryState>
      ) : null}
      {portal === 'STAFF' && !canAudit ? (
        <Alert severity="info">The audit trail requires permission to view audit logs. Agreement versions above still come from the offer service.</Alert>
      ) : null}
    </OfferSection>
  )
}
