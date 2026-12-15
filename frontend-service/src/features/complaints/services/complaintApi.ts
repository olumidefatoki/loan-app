import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import type { Complaint, ComplaintActivity, ComplaintActivityBody, ComplaintDetail, SubmitComplaintBody } from '../types'

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>, fallback: string): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(
      response.data?.message || fallback,
      response.status,
      response.data?.code ?? 'UNKNOWN',
      [],
      response.data?.correlationId,
    )
  }
  return response.data.data
}

export function listComplaints(page: number, size: number, status?: string): Promise<PageResponse<Complaint>> {
  const params: Record<string, string | number> = { page, size }
  if (status) {
    params.status = status
  }
  return read(api.get<ApiSuccess<PageResponse<Complaint>>>('/api/v1/complaints', { params }), 'Complaints could not be loaded').then(
    (result) => ({
      ...result,
      items: result.items ?? [],
    }),
  )
}

export function getComplaint(id: string): Promise<ComplaintDetail> {
  return read(api.get<ApiSuccess<ComplaintDetail>>(`/api/v1/complaints/${id}`), 'The complaint could not be loaded').then((detail) => ({
    complaint: detail.complaint,
    activities: detail.activities ?? [],
  }))
}

export function submitComplaint(body: SubmitComplaintBody): Promise<Complaint> {
  return read(api.post<ApiSuccess<Complaint>>('/api/v1/complaints', body), 'The complaint could not be submitted')
}

export function addComplaintActivity(id: string, body: ComplaintActivityBody): Promise<ComplaintActivity> {
  return read(api.post<ApiSuccess<ComplaintActivity>>(`/api/v1/complaints/${id}/activities`, body), 'The complaint update could not be saved')
}
