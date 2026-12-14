import { useState } from 'react'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { DocumentPanel } from '../components/DocumentPanel'
import { useGuarantorWorkspace } from '../hooks/guarantor-context'
import { GUARANTOR_DOCUMENTS } from '../labels'
import { downloadGuarantorDocument, uploadGuarantorDocument } from '../services/collateralApi'
import type { GuarantorDocumentCode, StoredDocument } from '../types'

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

export function GuarantorDocumentsPage() {
  useDocumentTitle('Guarantor documents')
  const workspace = useGuarantorWorkspace()
  const [uploading, setUploading] = useState(false)

  async function onUpload(documentCode: string, file: File) {
    setUploading(true)
    try {
      await uploadGuarantorDocument(workspace.guarantorId, documentCode as GuarantorDocumentCode, file)
      workspace.refresh()
    } finally {
      setUploading(false)
    }
  }

  async function onDownload(document: StoredDocument) {
    const blob = await downloadGuarantorDocument(workspace.guarantorId, document.id)
    saveBlob(blob, document.fileName?.trim() || 'guarantor-document')
  }

  return (
    <DocumentPanel
      documents={workspace.guarantor.documents ?? []}
      codes={GUARANTOR_DOCUMENTS}
      canUpload={workspace.canManage}
      uploading={uploading}
      onUpload={onUpload}
      onDownload={onDownload}
    />
  )
}
