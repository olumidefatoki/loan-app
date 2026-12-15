import { api } from '../../../services/apiClient'
import { ApiRequestError } from '../../../services/apiError'
import type { ApiSuccess, PageResponse } from '../../../types/api'
import { protectChange, protectConfiguration, protectHealth } from '../privacy'
import type {
  Branch,
  BranchPayload,
  BusinessCalendar,
  CalendarDetail,
  ChangeRequest,
  ConfigPayload,
  ConfigWrite,
  FeatureFlag,
  FlagPayload,
  IntegrationHealth,
  NotificationTemplate,
  OperationalHealth,
  PublicHoliday,
  SystemConfiguration,
  TemplatePayload,
} from '../types'

async function read<T>(request: Promise<{ status: number; data: ApiSuccess<T> }>, fallback: string): Promise<T> {
  const response = await request
  if (!response.data?.success || response.data.data == null) {
    throw new ApiRequestError(response.data?.message || fallback, response.status, response.data?.code ?? 'UNKNOWN', [], response.data?.correlationId)
  }
  return response.data.data
}

function pageOf<T>(page: PageResponse<T>): PageResponse<T> {
  return { ...page, items: page.items ?? [] }
}

function blank(value: string | undefined): string | undefined {
  const text = value?.trim()
  return text ? text : undefined
}

export function listBranches(page: number, size: number): Promise<PageResponse<Branch>> {
  return read(api.get<ApiSuccess<PageResponse<Branch>>>('/api/v1/admin/branches', { params: { page, size } }), 'Branches could not be loaded').then(pageOf)
}

export function saveBranch(body: BranchPayload, id?: string): Promise<Branch> {
  const payload = { ...body, code: body.code.trim().toUpperCase(), countryCode: body.countryCode?.trim().toUpperCase() }
  if (id) {
    return read(api.put<ApiSuccess<Branch>>(`/api/v1/admin/branches/${id}`, payload), 'The branch could not be saved')
  }
  return read(api.post<ApiSuccess<Branch>>('/api/v1/admin/branches', payload), 'The branch could not be saved')
}

export async function removeBranch(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/branches/${id}`)
}

export function listConfigurations(page: number, size: number): Promise<PageResponse<SystemConfiguration>> {
  return read(
    api.get<ApiSuccess<PageResponse<SystemConfiguration>>>('/api/v1/admin/system-configurations', { params: { page, size } }),
    'Configuration could not be loaded',
  ).then((pageResult) => ({ ...pageOf(pageResult), items: pageOf(pageResult).items.map(protectConfiguration) }))
}

export function listChanges(page: number, size: number, status?: string): Promise<PageResponse<ChangeRequest>> {
  const params: Record<string, string | number> = { page, size }
  if (status) {
    params.status = status
  }
  return read(
    api.get<ApiSuccess<PageResponse<ChangeRequest>>>('/api/v1/admin/system-configurations/changes', { params }),
    'Configuration changes could not be loaded',
  ).then((pageResult) => ({ ...pageOf(pageResult), items: pageOf(pageResult).items.map(protectChange) }))
}

export function saveConfiguration(body: ConfigPayload, id?: string): Promise<ConfigWrite> {
  const payload = {
    configKey: body.configKey.trim(),
    configValue: body.configValue,
    valueType: body.valueType,
    description: blank(body.description),
    sensitive: body.sensitive,
  }
  const request = id
    ? api.put<ApiSuccess<ConfigWrite>>(`/api/v1/admin/system-configurations/${id}`, payload)
    : api.post<ApiSuccess<ConfigWrite>>('/api/v1/admin/system-configurations', payload)
  return read(request, 'The configuration could not be saved').then(protectWrite)
}

export function removeConfiguration(id: string): Promise<ConfigWrite> {
  return read(api.delete<ApiSuccess<ConfigWrite>>(`/api/v1/admin/system-configurations/${id}`), 'The configuration could not be removed').then(protectWrite)
}

export function decideChange(id: string, decision: 'approve' | 'reject', reason: string): Promise<ChangeRequest> {
  return read(
    api.post<ApiSuccess<ChangeRequest>>(`/api/v1/admin/system-configurations/changes/${id}/${decision}`, { reason }),
    'The configuration change could not be decided',
  ).then(protectChange)
}

export function listFlags(): Promise<FeatureFlag[]> {
  return read(api.get<ApiSuccess<FeatureFlag[]>>('/api/v1/admin/feature-flags'), 'Feature flags could not be loaded').then((items) => items ?? [])
}

export function saveFlag(body: FlagPayload): Promise<ConfigWrite> {
  return read(
    api.post<ApiSuccess<ConfigWrite>>('/api/v1/admin/feature-flags', {
      flagKey: body.flagKey.trim(),
      enabled: body.enabled,
      description: blank(body.description),
      sensitive: body.sensitive,
    }),
    'The feature flag could not be saved',
  ).then(protectWrite)
}

export async function removeFlag(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/feature-flags/${id}`)
}

export function listCalendars(): Promise<BusinessCalendar[]> {
  return read(api.get<ApiSuccess<BusinessCalendar[]>>('/api/v1/admin/business-calendars'), 'Calendars could not be loaded').then((items) => items ?? [])
}

export function getCalendar(id: string): Promise<CalendarDetail> {
  return read(api.get<ApiSuccess<CalendarDetail>>(`/api/v1/admin/business-calendars/${id}`), 'The calendar could not be loaded').then((detail) => ({
    calendar: detail.calendar,
    holidays: detail.holidays ?? [],
  }))
}

export function saveCalendar(
  body: { code: string; name: string; timezone?: string; weekendDays?: string; active: boolean },
  id?: string,
): Promise<BusinessCalendar> {
  const payload = { ...body, code: body.code.trim().toUpperCase() }
  if (id) {
    return read(api.put<ApiSuccess<BusinessCalendar>>(`/api/v1/admin/business-calendars/${id}`, payload), 'The calendar could not be saved')
  }
  return read(api.post<ApiSuccess<BusinessCalendar>>('/api/v1/admin/business-calendars', payload), 'The calendar could not be saved')
}

export async function removeCalendar(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/business-calendars/${id}`)
}

export function addHoliday(calendarId: string, holidayDate: string, name: string): Promise<PublicHoliday> {
  return read(
    api.post<ApiSuccess<PublicHoliday>>(`/api/v1/admin/business-calendars/${calendarId}/holidays`, { holidayDate, name }),
    'The holiday could not be added',
  )
}

export async function removeHoliday(calendarId: string, holidayId: string): Promise<void> {
  await api.delete(`/api/v1/admin/business-calendars/${calendarId}/holidays/${holidayId}`)
}

export function getOperationalHealth(): Promise<OperationalHealth> {
  return read(api.get<ApiSuccess<OperationalHealth>>('/api/v1/admin/operations/health'), 'Operational health could not be loaded')
}

export function getIntegrationHealth(): Promise<IntegrationHealth> {
  return read(api.get<ApiSuccess<IntegrationHealth>>('/api/v1/admin/integrations/core-banking/health'), 'Integration status could not be loaded').then(
    protectHealth,
  )
}

export function listTemplates(page: number, size: number): Promise<PageResponse<NotificationTemplate>> {
  return read(
    api.get<ApiSuccess<PageResponse<NotificationTemplate>>>('/api/v1/admin/notification-templates', { params: { page, size } }),
    'Notification templates could not be loaded',
  ).then(pageOf)
}

export function saveTemplate(body: TemplatePayload, id?: string): Promise<NotificationTemplate> {
  const payload = {
    eventType: body.eventType,
    channel: body.channel,
    locale: blank(body.locale) ?? 'en',
    subject: blank(body.subject),
    body: body.body.trim(),
  }
  if (id) {
    return read(api.put<ApiSuccess<NotificationTemplate>>(`/api/v1/admin/notification-templates/${id}`, payload), 'The template could not be revised')
  }
  return read(api.post<ApiSuccess<NotificationTemplate>>('/api/v1/admin/notification-templates', payload), 'The template could not be created')
}

export async function retireTemplate(id: string): Promise<void> {
  await api.delete(`/api/v1/admin/notification-templates/${id}`)
}

function protectWrite(result: ConfigWrite): ConfigWrite {
  return {
    pending: Boolean(result.pending),
    configuration: result.configuration ? protectConfiguration(result.configuration) : null,
    change: result.change ? protectChange(result.change) : null,
    featureFlag: result.featureFlag ?? null,
  }
}
