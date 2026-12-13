import { Alert, Button, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { EmptyState } from '../../../components/feedback/EmptyState'
import { ErrorState } from '../../../components/feedback/ErrorState'
import { LoadingState } from '../../../components/feedback/LoadingState'
import { FileUpload } from '../../../components/forms/FileUpload'
import { FormSection } from '../../../components/forms/FormSection'
import { formErrorMessage } from '../../../utils/forms'
import { useInvalidateCustomer } from '../hooks/useCustomerBundle'
import { ACCEPTED_DOCUMENT_TYPES, DOCUMENT_MAX_BYTES, formatWhen, labelOf } from '../labels'
import { downloadCustomerDocument, uploadCustomerDocument } from '../services/customerApi'
import type { CustomerDocument, DocumentType } from '../types'
import { OPTIONAL_DOCUMENTS, requiredDocuments } from '../workflow'

type DocumentManagerProps = {
  customerId: string
  customerType: string
  documents: CustomerDocument[]
  loading: boolean
  error: unknown
  onRetry: () => void
  canWrite: boolean
}

function previewable(contentType: string): boolean {
  return contentType === 'application/pdf' || contentType === 'image/jpeg' || contentType === 'image/png'
}

export function DocumentManager({
  customerId,
  customerType,
  documents,
  loading,
  error,
  onRetry,
  canWrite,
}: DocumentManagerProps) {
  const invalidate = useInvalidateCustomer()
  const required = requiredDocuments(customerType)
  const optional = customerType === 'SME' ? OPTIONAL_DOCUMENTS.SME : OPTIONAL_DOCUMENTS.INDIVIDUAL
  const choices = [...required, ...optional]
  const [documentType, setDocumentType] = useState<DocumentType>(required[0] ?? 'IDENTITY')
  const [file, setFile] = useState<File | null>(null)
  const [uploadKey, setUploadKey] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewType, setPreviewType] = useState<string | null>(null)
  const [previewName, setPreviewName] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const upload = useMutation({
    mutationFn: () => {
      if (!file) {
        throw new Error('Choose a document')
      }
      return uploadCustomerDocument(customerId, documentType, file)
    },
    onSuccess: () => {
      setFile(null)
      setUploadKey((current) => current + 1)
      setFormError(null)
      invalidate(customerId)
    },
    onError: (mutationError) => {
      setFormError(formErrorMessage(mutationError, 'The document could not be stored'))
    },
  })

  async function openPreview(document: CustomerDocument) {
    setFormError(null)
    try {
      const blob = await downloadCustomerDocument(customerId, document.id)
      const url = URL.createObjectURL(blob)
      setPreviewUrl((current) => {
        if (current) {
          URL.revokeObjectURL(current)
        }
        return url
      })
      setPreviewType(document.contentType)
      setPreviewName(document.fileName)
    } catch (previewError) {
      setFormError(formErrorMessage(previewError, 'The document could not be opened'))
    }
  }

  return (
    <Stack spacing={2}>
      {formError ? <Alert severity="error">{formError}</Alert> : null}
      {loading ? <LoadingState label="Loading documents" /> : null}
      {error ? (
        <ErrorState title="Documents could not be loaded" message={formErrorMessage(error, 'Try again in a moment.')} onRetry={onRetry} />
      ) : null}
      {!loading && !error && documents.length === 0 ? (
        <EmptyState title="No documents" description="Upload the documents this customer type requires before verification." />
      ) : null}
      {documents.length > 0 ? (
        <Table size="small" aria-label="Customer documents">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>File</TableCell>
              <TableCell>Scan</TableCell>
              <TableCell>Stored</TableCell>
              <TableCell align="right">Preview</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {documents.map((document) => (
              <TableRow key={document.id}>
                <TableCell>{labelOf(document.documentType)}</TableCell>
                <TableCell>{document.fileName}</TableCell>
                <TableCell>{labelOf(document.malwareScanStatus)}</TableCell>
                <TableCell>{formatWhen(document.createdAt)}</TableCell>
                <TableCell align="right">
                  {previewable(document.contentType) ? (
                    <Button type="button" size="small" onClick={() => void openPreview(document)} aria-label={`Preview ${document.fileName}`}>
                      Preview
                    </Button>
                  ) : (
                    '—'
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      {previewUrl && previewType === 'application/pdf' ? (
        <iframe title={previewName ?? 'Document preview'} src={previewUrl} style={{ width: '100%', minHeight: 480, border: 0 }} />
      ) : null}
      {previewUrl && previewType && previewType !== 'application/pdf' ? (
        <img src={previewUrl} alt={previewName ?? 'Document preview'} style={{ maxWidth: 420, maxHeight: 320, objectFit: 'contain' }} />
      ) : null}
      {canWrite ? (
        <FormSection title="Upload a document" description="PDF, JPEG, and PNG files up to 10 MB. The bank scans the file before storing it.">
          <TextField
            select
            label="Document type"
            value={documentType}
            onChange={(event) => setDocumentType(event.target.value as DocumentType)}
          >
            {choices.map((choice) => (
              <MenuItem key={choice} value={choice}>
                {labelOf(choice)}
                {required.includes(choice) ? ' (required)' : ''}
              </MenuItem>
            ))}
          </TextField>
          <FileUpload
            key={uploadKey}
            label="Choose PDF, JPEG, or PNG"
            accept={ACCEPTED_DOCUMENT_TYPES}
            maxBytes={DOCUMENT_MAX_BYTES}
            onFile={setFile}
          />
          <Button type="button" variant="contained" disabled={!file || upload.isPending} onClick={() => upload.mutate()}>
            {upload.isPending ? 'Uploading…' : 'Upload document'}
          </Button>
        </FormSection>
      ) : (
        <Alert severity="info">Document uploads require permission to create customers.</Alert>
      )}
    </Stack>
  )
}
