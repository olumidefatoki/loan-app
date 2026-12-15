import { Alert, Button, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { StatusChip } from '../../../components/feedback/StatusChip'
import { formErrorMessage } from '../../../utils/forms'
import { FactList } from '../components/FactList'
import { OfferSection } from '../components/OfferSection'
import { formatWhen, textOr } from '../display'
import { labelOf } from '../labels'
import { useOfferWorkspace } from '../hooks/offer-context'
import { downloadAgreement, saveBlob, sha256Hex } from '../services'
import { checksumsMatch, downloadIsAuthentic } from '../workflow'

export function OfferAgreementPage() {
  const { offer, agreement, agreementLoading, agreementError } = useOfferWorkspace()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<string | null>(null)
  const checksumAgrees =
    !offer.agreementChecksum || !agreement?.checksumSha256 || checksumsMatch(offer.agreementChecksum, agreement.checksumSha256)

  async function onDownload(expected: string | null, fileName: string, version: number | null, kind: string | null) {
    if (!expected) {
      setError('This document has no checksum from the offer service.')
      return
    }
    setError(null)
    setNotice(null)
    setDownloading(kind ?? 'LOAN')
    try {
      const file = await downloadAgreement(offer.id, fileName, version ?? undefined, kind ?? undefined)
      const digest = await sha256Hex(file.blob)
      if (!downloadIsAuthentic(expected, file.headerChecksum, digest)) {
        setError('The file does not match the agreement checksum, so it was not saved.')
        return
      }
      saveBlob(file.blob, file.fileName)
      setNotice(`Saved ${file.fileName}. The file matches checksum ${expected}.`)
    } catch (downloadError) {
      setError(formErrorMessage(downloadError, 'The agreement could not be downloaded.'))
    } finally {
      setDownloading(null)
    }
  }

  return (
    <OfferSection
      title="Loan agreement"
      description="The agreement text and checksum are the versions stored for this offer. The preview is not composed in the browser."
    >
      {agreementLoading ? <LoadingState label="Loading the loan agreement" /> : null}
      {agreementError ? <Alert severity="error">{agreementError}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}
      {notice ? <Alert severity="success">{notice}</Alert> : null}
      {!checksumAgrees ? (
        <Alert severity="error">The offer and the agreement response do not carry the same checksum. Download is held until they match.</Alert>
      ) : null}
      {agreement ? (
        <>
          <FactList
            group="agreement"
            figures={[
              { label: 'Kind', value: labelOf(agreement.kind) },
              { label: 'Offer version', value: textOr(agreement.offerVersion) },
              { label: 'Template version', value: textOr(agreement.templateVersion) },
              { label: 'Checksum', value: textOr(agreement.checksumSha256) },
              { label: 'Integrity', value: textOr(agreement.integrity) },
              { label: 'File name', value: textOr(agreement.fileName) },
              { label: 'Frozen', value: formatWhen(agreement.frozenAt) },
              { label: 'Superseded', value: agreement.supersededAt ? formatWhen(agreement.supersededAt) : 'Current' },
            ]}
          />
          {agreement.signatureDisclaimer ? <Alert severity="info">{agreement.signatureDisclaimer}</Alert> : null}
          {agreement.renderedText ? (
            <Typography component="article" aria-label="Loan agreement" sx={{ whiteSpace: 'pre-wrap' }}>
              {agreement.renderedText}
            </Typography>
          ) : (
            <EmptyState title="No agreement text" description="The offer service did not return the rendered agreement. You can still download the PDF when a checksum is present." />
          )}
          <Button
            type="button"
            variant="contained"
            disabled={!checksumAgrees || !agreement.checksumSha256 || downloading != null}
            onClick={() =>
              void onDownload(agreement.checksumSha256, agreement.fileName ?? 'loan-agreement.pdf', agreement.offerVersion, agreement.kind ?? 'LOAN')
            }
          >
            {downloading === (agreement.kind ?? 'LOAN') ? 'Please wait…' : 'Download agreement'}
          </Button>
          {(agreement.related ?? []).length > 0 ? (
            <Stack spacing={1}>
              <Typography variant="h3" component="h2">
                Related documents
              </Typography>
              {(agreement.related ?? []).map((related) => (
                <Stack key={related.id ?? related.kind} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
                  <Typography sx={{ flex: 1 }}>
                    {labelOf(related.kind)} · {textOr(related.checksumSha256)}
                  </Typography>
                  {related.superseded ? <StatusChip status="SUPERSEDED" /> : null}
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={!related.checksumSha256 || downloading != null}
                    onClick={() =>
                      void onDownload(related.checksumSha256, `${related.kind ?? 'agreement'}.pdf`, agreement.offerVersion, related.kind)
                    }
                  >
                    Download {labelOf(related.kind)}
                  </Button>
                </Stack>
              ))}
            </Stack>
          ) : null}
        </>
      ) : null}
    </OfferSection>
  )
}
