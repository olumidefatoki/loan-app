import { Stack, Typography } from '@mui/material'
import type { DocumentRequirement } from '../types'

type DocumentChecklistProps = {
  documents: readonly DocumentRequirement[] | null | undefined
}

export function DocumentChecklist({ documents }: DocumentChecklistProps) {
  const rows = documents ?? []
  if (rows.length === 0) {
    return <Typography color="text.secondary">This product does not list supporting documents.</Typography>
  }
  return (
    <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
      {rows.map((document, index) => {
        const name = document.documentName?.trim() || document.documentCode || 'Document'
        const requirement = document.required ? 'Required' : 'Optional'
        const uploaded = document.uploaded ? 'Uploaded' : 'Not uploaded'
        return (
          <Typography component="li" key={document.documentCode ?? `${name}-${index}`}>
            {name}
            {document.documentCode ? ` (${document.documentCode})` : ''} — {requirement}. {uploaded}.
          </Typography>
        )
      })}
    </Stack>
  )
}
