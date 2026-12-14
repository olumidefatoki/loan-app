import { useState } from 'react'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { DocumentPanel } from '../components/DocumentPanel'
import { useCollateralWorkspace } from '../hooks/collateral-context'
import { DOCUMENT_CODES } from '../labels'
import { downloadCollateralDocument, uploadCollateralDocument } from '../services/collateralApi'
import type { CollateralDocumentCode, StoredDocument } from '../types'

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

export function CollateralDocumentsPage() {
  useDocumentTitle('Collateral documents')
  const workspace = useCollateralWorkspace()
  const [uploading, setUploading] = useState(false)

  async function onUpload(documentCode: string, file: File) {
    setUploading(true)
    try {
      await uploadCollateralDocument(workspace.collateralId, documentCode as CollateralDocumentCode, file)
      workspace.refresh()
    } finally {
      setUploading(false)
    }
  }

  async function onDownload(document: StoredDocument) {
    const blob = await downloadCollateralDocument(workspace.collateralId, document.id)
    saveBlob(blob, document.fileName?.trim() || 'collateral-document')
  }

  return (
    <DocumentPanel
      documents={workspace.detail.documents ?? []}
      codes={DOCUMENT_CODES}
      canUpload={workspace.canManage}
      uploading={uploading}
      onUpload={onUpload}
      onDownload={onDownload}
    />
  )
}
