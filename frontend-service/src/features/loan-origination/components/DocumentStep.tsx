import { Alert, Button, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { FileUpload } from '../../../components/forms/FileUpload'
import { applicationErrorText } from '../formErrors'
import { applicationFileError } from '../workflow'
import { DocumentChecklist } from './DocumentChecklist'
import type { ApplicationDocument, DocumentRequirement } from '../types'

type DocumentStepProps = {
  documents: DocumentRequirement[] | null
  files: ApplicationDocument[]
  editable: boolean
  uploadingCode: string | null
  onUpload: (documentCode: string, file: File) => Promise<void>
}

export function DocumentStep({ documents, files, editable, uploadingCode, onUpload }: DocumentStepProps) {
  const rows = documents ?? []

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">
        Required documents follow the product on this draft. PDF, JPEG, and PNG files up to 10 MB are accepted. Uploading again replaces the current file.
      </Typography>
      {rows.length === 0 ? <DocumentChecklist documents={rows} /> : null}
      {rows.map((document, index) => (
        <DocumentRow
          key={document.documentCode ?? `document-${index}`}
          document={document}
          fileName={files.find((file) => file.documentCode === document.documentCode)?.fileName ?? null}
          editable={editable}
          uploading={uploadingCode === document.documentCode}
          onUpload={onUpload}
        />
      ))}
    </Stack>
  )
}

function DocumentRow({
  document,
  fileName,
  editable,
  uploading,
  onUpload,
}: {
  document: DocumentRequirement
  fileName: string | null
  editable: boolean
  uploading: boolean
  onUpload: (documentCode: string, file: File) => Promise<void>
}) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const code = document.documentCode ?? ''
  const name = document.documentName?.trim() || code || 'Document'

  return (
    <Stack spacing={1} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
      <Typography sx={{ fontWeight: 600 }}>
        {name}
        {document.required ? ' · Required' : ' · Optional'}
        {document.uploaded ? ' · Uploaded' : ''}
      </Typography>
      {fileName ? <Typography color="text.secondary">{fileName}</Typography> : null}
      {editable && code ? (
        <>
          <FileUpload label={document.uploaded ? 'Replace file' : 'Choose file'} accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onFile={setFile} />
          <Button
            type="button"
            variant="outlined"
            disabled={!file || uploading}
            onClick={() => {
              if (!file) {
                return
              }
              const problem = applicationFileError(file)
              if (problem) {
                setError(problem)
                return
              }
              setError(null)
              void onUpload(code, file).catch((uploadError: unknown) => {
                setError(applicationErrorText(uploadError, 'The document could not be uploaded.'))
              })
            }}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </>
      ) : null}
      {error ? (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      ) : null}
    </Stack>
  )
}
