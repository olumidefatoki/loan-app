import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { FileUpload } from '../../../components/forms/FileUpload'
import { evidenceFileError, fileBytes, textOr } from '../display'
import { collateralErrorText } from '../formErrors'
import { labelOf, type Option } from '../labels'
import type { StoredDocument } from '../types'

type DocumentPanelProps = {
  documents: StoredDocument[]
  codes: readonly Option[]
  canUpload: boolean
  uploading: boolean
  onUpload: (documentCode: string, file: File) => Promise<void>
  onDownload: (document: StoredDocument) => Promise<void>
}

export function DocumentPanel({ documents, codes, canUpload, uploading, onUpload, onDownload }: DocumentPanelProps) {
  const [code, setCode] = useState(codes[0]?.value ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <Stack spacing={2}>
      <Typography color="text.secondary">Ownership and supporting files stay in private storage. PDF, JPEG, and PNG files up to 10 MB are accepted.</Typography>
      {documents.length === 0 ? <Typography>No documents have been stored for this record.</Typography> : null}
      {documents.map((document) => (
        <Stack key={document.id} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
          <Stack spacing={0.5}>
            <Typography sx={{ fontWeight: 600 }}>{textOr(document.fileName, 'Document')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {labelOf(document.documentCode)} · {fileBytes(document.sizeBytes)}
            </Typography>
          </Stack>
          <Button type="button" variant="outlined" onClick={() => void onDownload(document).catch((downloadError: unknown) => setError(collateralErrorText(downloadError, 'The document could not be opened.')))}>
            Download
          </Button>
        </Stack>
      ))}
      {canUpload ? (
        <Stack spacing={1.5} component="form" onSubmit={(event) => event.preventDefault()}>
          <TextField select label="Document type" value={code} onChange={(event) => setCode(event.target.value)}>
            {codes.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          <FileUpload label="Choose file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onFile={setFile} />
          <Button
            type="button"
            variant="contained"
            disabled={!file || uploading || code.length === 0}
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
              void onUpload(code, file).catch((uploadError: unknown) => {
                setError(collateralErrorText(uploadError, 'The document could not be uploaded.'))
              })
            }}
          >
            {uploading ? 'Uploading…' : 'Upload document'}
          </Button>
        </Stack>
      ) : (
        <Typography color="text.secondary">Uploading documents requires permission to manage this record.</Typography>
      )}
      {error ? (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      ) : null}
    </Stack>
  )
}
