import { Alert, Button, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { FileUpload } from '../../../components/forms/FileUpload'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { FactList } from '../components/FactList'
import { evidenceFileError, yesNo } from '../display'
import { collateralErrorText } from '../formErrors'
import { useGuarantorWorkspace } from '../hooks/guarantor-context'
import { uploadGuarantorDocument } from '../services/collateralApi'

export function GuarantorConsentPage() {
  useDocumentTitle('Guarantor consent')
  const workspace = useGuarantorWorkspace()
  const guarantor = workspace.guarantor
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const consentDocument = (guarantor.documents ?? []).find((document) => document.documentCode === 'CONSENT')

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Consent is captured when the guarantor is registered. This screen shows the status returned by the guarantor service. A consent document can be stored alongside that record.
      </Typography>
      <FactList
        group="guarantor-consent"
        figures={[
          { label: 'Consent status', value: guarantor.consentRecorded ? 'Recorded' : 'Not recorded' },
          { label: 'Consent recorded', value: yesNo(guarantor.consentRecorded) },
          { label: 'Approved security', value: yesNo(guarantor.approvedSecurity) },
          { label: 'Consent document', value: consentDocument?.fileName ?? 'Not uploaded' },
        ]}
      />
      {!guarantor.consentRecorded ? (
        <Alert severity="warning">Guarantor consent is not on record. Verification and acceptance stay blocked until consent is recorded.</Alert>
      ) : (
        <Alert severity="success">Guarantor consent is on record.</Alert>
      )}
      {workspace.canManage ? (
        <Stack spacing={1.5}>
          <FileUpload label="Choose consent file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onFile={setFile} />
          <Button
            type="button"
            variant="contained"
            disabled={!file || uploading}
            onClick={() => {
              if (!file) {
                return
              }
              const problem = evidenceFileError(file)
              if (problem) {
                setError(problem)
                return
              }
              setError(null)
              setUploading(true)
              void uploadGuarantorDocument(workspace.guarantorId, 'CONSENT', file)
                .then(() => {
                  workspace.refresh()
                  setFile(null)
                })
                .catch((uploadError: unknown) => {
                  setError(collateralErrorText(uploadError, 'The consent document could not be uploaded.'))
                })
                .finally(() => setUploading(false))
            }}
          >
            {uploading ? 'Uploading…' : 'Upload consent document'}
          </Button>
        </Stack>
      ) : (
        <Typography color="text.secondary">Uploading a consent document requires permission to manage guarantors.</Typography>
      )}
      {error ? (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      ) : null}
    </Stack>
  )
}
