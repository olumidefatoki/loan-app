import { Button, Stack, Typography } from '@mui/material'
import { useEffect, useId, useRef, useState } from 'react'

const SAFE_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024

type FileUploadProps = {
  label?: string
  accept?: string
  maxBytes?: number
  onFile: (file: File | null) => void
}

function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FileUpload({
  label = 'Choose a file',
  accept,
  maxBytes = DEFAULT_MAX_BYTES,
  onFile,
}: FileUploadProps) {
  const inputId = useId()
  const previewRef = useRef<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current)
      }
    }
  }, [])

  function replacePreview(next: string | null) {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
    }
    previewRef.current = next
    setPreviewUrl(next)
  }

  return (
    <Stack spacing={1}>
      <Button variant="outlined" component="label" htmlFor={inputId}>
        {label}
      </Button>
      <input
        id={inputId}
        type="file"
        accept={accept}
        hidden
        onChange={(event) => {
          const next = event.target.files?.[0] ?? null
          if (!next) {
            setFile(null)
            setError(null)
            replacePreview(null)
            onFile(null)
            return
          }
          if (next.size > maxBytes) {
            setFile(null)
            replacePreview(null)
            setError(`The file must be ${formatSize(maxBytes)} or smaller.`)
            onFile(null)
            event.target.value = ''
            return
          }
          setError(null)
          setFile(next)
          replacePreview(SAFE_IMAGE_TYPES.has(next.type) ? URL.createObjectURL(next) : null)
          onFile(next)
        }}
      />
      {file ? (
        <Typography variant="body2">
          {file.name} · {formatSize(file.size)}
        </Typography>
      ) : null}
      {previewUrl ? (
        <img src={previewUrl} alt="" style={{ maxWidth: 240, maxHeight: 160, objectFit: 'contain' }} />
      ) : null}
      {error ? (
        <Typography color="error" variant="body2" role="alert">
          {error}
        </Typography>
      ) : null}
    </Stack>
  )
}
