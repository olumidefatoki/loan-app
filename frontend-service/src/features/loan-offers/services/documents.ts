import { api } from '../../../services/apiClient'
import type { DownloadedAgreement } from '../types'

function headerValue(headers: unknown, name: string): string | null {
  if (typeof headers !== 'object' || headers === null) {
    return null
  }
  const bag = headers as { get?: (headerName: string) => unknown }
  const fromGet = typeof bag.get === 'function' ? bag.get(name) : undefined
  const raw = fromGet ?? (headers as Record<string, unknown>)[name] ?? (headers as Record<string, unknown>)[name.toLowerCase()]
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null
}

function fileNameFromDisposition(header: string | null, fallback: string): string {
  if (!header) {
    return fallback
  }
  const quoted = /filename="([^"]+)"/.exec(header)
  const plain = /filename=([^;]+)/.exec(header)
  const name = (quoted?.[1] ?? plain?.[1] ?? '').trim()
  return name.length > 0 ? name : fallback
}

export async function sha256Hex(blob: Blob): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    return null
  }
  const bytes = await blob.arrayBuffer()
  const digest = await subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function downloadAgreement(id: string, fileName: string, version?: number, kind?: string): Promise<DownloadedAgreement> {
  const response = await api.get<Blob>(`/api/v1/loan-offers/${id}/agreement/document`, {
    responseType: 'blob',
    params: {
      ...(version == null ? {} : { version }),
      ...(kind ? { kind } : {}),
    },
  })
  return {
    blob: response.data,
    fileName: fileNameFromDisposition(headerValue(response.headers, 'content-disposition'), fileName),
    headerChecksum: headerValue(response.headers, 'x-content-sha256'),
  }
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
