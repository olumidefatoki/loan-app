export type AuditEvent = {
  id: string
  correlationId: string | null
  actorUserId: string | null
  actor: string | null
  actorRole: string | null
  action: string | null
  module: string | null
  entityType: string | null
  entityId: string | null
  outcome: string | null
  ipAddress: string | null
  userAgent: string | null
  chainSeq: number | null
  previousHash: string | null
  recordHash: string | null
  occurredAt: string | null
}

export type AuditLogPage = {
  items: AuditEvent[]
  page: number
  size: number
  total: number
  chainIntact: boolean | null
}

export type AuditQuery = {
  page: number
  size: number
  module?: string
  action?: string
  entityType?: string
  entityId?: string
}
